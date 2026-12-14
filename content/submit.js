"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  function getMainWorldTokens(timeoutMs = 500) {
    return new Promise((resolve) => {
      const reqId = Math.random().toString(36).slice(2);
      const timer = setTimeout(() => {
        window.removeEventListener("cfplus:response-tokens", onResp);
        resolve({ ftaa: "", bfaa: "", tta: "" });
      }, timeoutMs);

      function onResp(ev) {
        if (ev?.detail?.reqId !== reqId) return;
        clearTimeout(timer);
        window.removeEventListener("cfplus:response-tokens", onResp);
        resolve({
          ftaa: ev.detail.ftaa || "",
          bfaa: ev.detail.bfaa || "",
          tta: ev.detail.tta || "",
        });
      }

      window.addEventListener("cfplus:response-tokens", onResp);
      window.dispatchEvent(new CustomEvent("cfplus:request-tokens", { detail: { reqId } }));
    });
  }

  function mainWorldFetch({ url, method = "GET", fields = null, isMultipart = false, timeoutMs = 15000 }) {
    return new Promise((resolve) => {
      const reqId = Math.random().toString(36).slice(2);
      const timer = setTimeout(() => {
        window.removeEventListener("cfplus:submit-fetch-result", onResp);
        resolve(null);
      }, timeoutMs);

      function onResp(ev) {
        if (ev?.detail?.reqId !== reqId) return;
        clearTimeout(timer);
        window.removeEventListener("cfplus:submit-fetch-result", onResp);
        resolve(ev.detail);
      }

      window.addEventListener("cfplus:submit-fetch-result", onResp);
      window.dispatchEvent(
        new CustomEvent("cfplus:submit-fetch", {
          detail: { reqId, url, method, fields, isMultipart },
        })
      );
    });
  }

  async function pageFetch(opts) {
    const bridgeRes = await mainWorldFetch(opts);
    if (bridgeRes) return bridgeRes;
    // Direct fallback if bridge unavailable
    try {
      const fetchOpts = { method: opts.method || "GET", credentials: "include" };
      if (opts.method === "POST" && opts.fields) {
        if (opts.isMultipart) {
          const fd = new FormData();
          for (const [k, v] of Object.entries(opts.fields)) fd.append(k, String(v ?? ""));
          fd.append("sourceFile", new Blob([], { type: "application/octet-stream" }), "");
          fetchOpts.body = fd;
        } else {
          const params = new URLSearchParams();
          for (const [k, v] of Object.entries(opts.fields)) params.set(k, String(v ?? ""));
          fetchOpts.headers = { "Content-Type": "application/x-www-form-urlencoded" };
          fetchOpts.body = params.toString();
        }
      }
      const resp = await fetch(opts.url, fetchOpts);
      const html = await resp.text();
      return { ok: resp.ok, status: resp.status, url: resp.url, html };
    } catch (err) {
      return { ok: false, status: 0, url: opts.url, html: "", error: String(err?.message || err) };
    }
  }

  function parseSubmitFormHtml(html, baseUrl) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const form =
      doc.querySelector("form.submit-form") ||
      doc.querySelector('form[action*="submit"]');
    if (!form) {
      const text = (doc.body?.textContent || "").toLowerCase();
      if (/enter|login|register/.test(doc.title.toLowerCase()) || doc.querySelector('input[name="handleOrEmail"]')) {
        return { error: "login_required" };
      }
      if (/verify you are human|turnstile|cloudflare|just a moment/.test(text)) {
        return { error: "verification_required" };
      }
      return { error: "form_not_found" };
    }

    const actionAttr = form.getAttribute("action") || baseUrl;
    const actionUrl = new URL(actionAttr, baseUrl || location.origin).href;
    const enctype = (form.getAttribute("enctype") || "multipart/form-data").toLowerCase();
    const csrfInput = form.querySelector('input[name="csrf_token"]');
    const csrfToken =
      csrfInput?.value ||
      doc.querySelector('meta[name="X-Csrf-Token"]')?.getAttribute("content") ||
      "";

    const select = form.querySelector('select[name="programTypeId"]');
    const langOptions = select
      ? Array.from(select.options).map((o) => ({
          value: o.value,
          label: (o.textContent || "").trim(),
        }))
      : [];

    const hiddenFields = {};
    for (const inp of form.querySelectorAll('input[type="hidden"]')) {
      if (inp.name) hiddenFields[inp.name] = inp.value || "";
    }

    const hasProblemCode = Boolean(
      form.querySelector('[name="submittedProblemCode"]')
    );
    const hasProblemIndex = Boolean(
      form.querySelector('[name="submittedProblemIndex"]')
    );
    const hasContestId = Boolean(form.querySelector('[name="contestId"]'));
    const hasTurnstile = Boolean(
      form.querySelector('.cf-turnstile, [name="cf-turnstile-response"]')
    );

    return {
      actionUrl,
      enctype,
      csrfToken,
      langOptions,
      hiddenFields,
      hasProblemCode,
      hasProblemIndex,
      hasContestId,
      hasTurnstile,
    };
  }

  CF.submit = {
    /**
     * Fetches the submit form to discover live Codeforces compiler IDs and CSRF token.
     */
    async fetchSubmitMetadata(route) {
      const candidates = [route.submitUrl];
      if (route.mode === "problemset" && route.contestId) {
        candidates.push(`/contest/${route.contestId}/submit`);
      }

      let lastErr = "form_not_found";
      for (const path of candidates) {
        const url = new URL(path, location.origin).href;
        const res = await pageFetch({ url, method: "GET" });
        if (!res.ok) {
          lastErr = `http_${res.status}`;
          continue;
        }
        const parsed = parseSubmitFormHtml(res.html, res.url || url);
        if (!parsed.error) return parsed;
        lastErr = parsed.error;
        if (lastErr === "login_required") return { error: lastErr };
      }

      // Fallback: check if current problem page already embeds a submit form in #sidebar
      const localForm = document.querySelector('#sidebar form.submit-form, #sidebar form[action*="submit"]');
      if (localForm) {
        const localParsed = parseSubmitFormHtml(
          `<!doctype html><html><body>${localForm.outerHTML}</body></html>`,
          new URL(route.submitUrl, location.origin).href
        );
        if (!localParsed.error) return localParsed;
      }

      return { error: lastErr };
    },

    /**
     * Submits source code to Codeforces using the active authenticated session.
     */
    async submitSolution({ route, code, programTypeId, fallbackCsrf }) {
      const meta = await this.fetchSubmitMetadata(route);
      if (meta.error) {
        return { ok: false, error: meta.error };
      }
      if (meta.hasTurnstile) {
        return { ok: false, error: "verification_required" };
      }

      const tokens = await getMainWorldTokens();
      const csrf = meta.csrfToken || fallbackCsrf;
      if (!csrf) {
        return { ok: false, error: "missing_csrf" };
      }

      const fields = { ...meta.hiddenFields };
      fields.csrf_token = csrf;
      fields.action = meta.hiddenFields.action || "submitSolutionFormSubmitted";
      if (tokens.ftaa && !fields.ftaa) fields.ftaa = tokens.ftaa;
      if (tokens.bfaa && !fields.bfaa) fields.bfaa = tokens.bfaa;
      if (tokens.tta && !fields._tta) fields._tta = tokens.tta;

      if (meta.hasProblemCode) {
        fields.submittedProblemCode = `${route.contestId}${route.index}`;
      }
      if (meta.hasProblemIndex || !meta.hasProblemCode) {
        fields.submittedProblemIndex = route.index;
      }
      if (meta.hasContestId) {
        fields.contestId = route.contestId;
      }
      fields.programTypeId = String(programTypeId);
      fields.source = code;
      fields.tabSize = "4";

      const postUrl = new URL(meta.actionUrl, location.origin);
      if (!postUrl.searchParams.has("csrf_token")) {
        postUrl.searchParams.set("csrf_token", csrf);
      }

      const isMultipart = meta.enctype !== "application/x-www-form-urlencoded";
      const postRes = await pageFetch({
        url: postUrl.href,
        method: "POST",
        fields,
        isMultipart,
      });

      const respText = postRes.html || "";
      const respDoc = new DOMParser().parseFromString(respText, "text/html");

      // Check for validation error messages on the returned page
      const errorSpans = Array.from(
        respDoc.querySelectorAll(".error, span.error, .field-error")
      )
        .map((el) => (el.textContent || "").trim())
        .filter(Boolean);

      if (errorSpans.length > 0) {
        return { ok: false, error: "cf_rejected", message: errorSpans[0] };
      }

      if (/verify you are human|turnstile|just a moment/i.test(respText)) {
        return { ok: false, error: "verification_required" };
      }

      if (!postRes.ok && postRes.status >= 400) {
        return { ok: false, error: `http_${postRes.status}`, message: `Codeforces returned HTTP ${postRes.status}` };
      }

      // Verify redirect away from /submit (or status table present)
      let finalPath = "";
      try {
        finalPath = new URL(postRes.url || "", location.origin).pathname;
      } catch {
        // ignore
      }
      const stillOnSubmitForm =
        /\/submit\/?$/.test(finalPath) ||
        (Boolean(respDoc.querySelector("form.submit-form")) && !respDoc.querySelector("table.status-frame-datatable"));
      if (stillOnSubmitForm) {
        return {
          ok: false,
          error: "cf_rejected",
          message: "Codeforces reloaded the submit page without accepting the submission (try Copy & Open CF Submit).",
        };
      }

      return { ok: true, redirectedUrl: postRes.url };
    },

    /**
     * Polls Codeforces API for the latest submission matching (contestId, index).
     */
    async pollVerdict({ route, handle, previousTopId, onUpdate, signal }) {
      const maxAttempts = 24;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (signal?.aborted) return null;
        await new Promise((r) => setTimeout(r, attempt === 0 ? 1200 : 2200));
        if (signal?.aborted) return null;

        let list = [];
        if (route.mode === "contest") {
          list = await CF.api.getContestUserStatus(route.contestId, handle, 15);
        }
        if (!list.length) {
          list = await CF.api.getUserSubmissions(handle, 15, true);
        }

        const match = list.find(
          (s) =>
            String(s.contestId) === String(route.contestId) &&
            String(s.problem?.index || "").toUpperCase() === route.index &&
            (!previousTopId || s.id > previousTopId)
        );

        if (match) {
          onUpdate(match);
          if (match.verdict && match.verdict !== "TESTING") {
            return match;
          }
        }
      }
      return null;
    },
  };
})();
