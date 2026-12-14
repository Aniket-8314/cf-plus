"use strict";
(() => {
  // Runs in MAIN world to read Codeforces anti-bot tokens (_ftaa / _bfaa)
  // and optionally trigger MathJax re-typesetting when statement nodes move.
  function readTokens() {
    let ftaa = "";
    let bfaa = "";
    let tta = "";
    try {
      ftaa = typeof window._ftaa === "string" ? window._ftaa : "";
      bfaa = typeof window._bfaa === "string" ? window._bfaa : "";
      if (!ftaa) {
        const fEl = document.querySelector('input[name="ftaa"]');
        if (fEl && fEl.value) ftaa = fEl.value;
      }
      if (!bfaa) {
        const bEl = document.querySelector('input[name="bfaa"]');
        if (bEl && bEl.value) bfaa = bEl.value;
      }
      if (typeof window.Codeforces?.tta === "function") {
        tta = String(window.Codeforces.tta() || "");
      } else {
        const tEl = document.querySelector('input[name="_tta"]');
        if (tEl && tEl.value) tta = tEl.value;
      }
    } catch {
      // Ignore cross-frame/access errors
    }
    return { ftaa, bfaa, tta };
  }

  window.addEventListener("cfplus:request-tokens", (ev) => {
    const reqId = ev?.detail?.reqId;
    window.dispatchEvent(
      new CustomEvent("cfplus:response-tokens", {
        detail: { reqId, ...readTokens() },
      })
    );
  });

  window.addEventListener("cfplus:submit-fetch", async (ev) => {
    const { reqId, url, method = "GET", fields = null, isMultipart = false } = ev?.detail || {};
    if (!reqId || !url) return;
    try {
      const opts = { method, credentials: "include" };
      if (method === "POST" && fields) {
        const toks = readTokens();
        const merged = { ...fields };
        if (toks.ftaa && !merged.ftaa) merged.ftaa = toks.ftaa;
        if (toks.bfaa && !merged.bfaa) merged.bfaa = toks.bfaa;
        if (toks.tta && !merged._tta) merged._tta = toks.tta;

        if (isMultipart) {
          const fd = new FormData();
          for (const [k, v] of Object.entries(merged)) {
            fd.append(k, String(v ?? ""));
          }
          if (!Object.prototype.hasOwnProperty.call(merged, "sourceFile")) {
            fd.append("sourceFile", new Blob([], { type: "application/octet-stream" }), "");
          }
          opts.body = fd;
        } else {
          const params = new URLSearchParams();
          for (const [k, v] of Object.entries(merged)) {
            params.set(k, String(v ?? ""));
          }
          opts.headers = { "Content-Type": "application/x-www-form-urlencoded" };
          opts.body = params.toString();
        }
      }
      const resp = await fetch(url, opts);
      const html = await resp.text();
      window.dispatchEvent(
        new CustomEvent("cfplus:submit-fetch-result", {
          detail: { reqId, ok: resp.ok, status: resp.status, url: resp.url, html },
        })
      );
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent("cfplus:submit-fetch-result", {
          detail: { reqId, ok: false, status: 0, url, html: "", error: String(err?.message || err) },
        })
      );
    }
  });

  window.addEventListener("cfplus:request-typeset", () => {
    try {
      const targets = Array.from(
        document.querySelectorAll(".cfp-statement-body, .cfp-editorial-body, .cfp-post-body")
      );
      if (!targets.length) return;
      if (window.MathJax?.Hub?.Queue) {
        for (const el of targets) {
          window.MathJax.Hub.Queue(["Typeset", window.MathJax.Hub, el]);
        }
      } else if (typeof window.MathJax?.typesetPromise === "function") {
        window.MathJax.typesetPromise(targets).catch(() => {});
      }
    } catch {
      // Ignore MathJax errors
    }
  });
})();
