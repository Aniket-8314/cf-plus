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

  function parseCustomTestFormHtml(html, baseUrl) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const form =
      doc.querySelector("form.customtest") ||
      doc.querySelector('form[action*="customtest"]');
    if (!form) {
      const text = (doc.body?.textContent || "").toLowerCase();
      if (/verify you are human|turnstile|cloudflare|just a moment/.test(text)) {
        return { error: "verification_required" };
      }
      if (/enter|login|register/.test(doc.title.toLowerCase()) || doc.querySelector('input[name="handleOrEmail"]')) {
        return { error: "login_required" };
      }
      return { error: "form_not_found" };
    }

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
    const hasTurnstile = Boolean(
      form.querySelector('.cf-turnstile, [name="cf-turnstile-response"]')
    );
    const submitUrl = new URL("/data/customtest", baseUrl || location.origin).href;
    return {
      submitUrl,
      csrfToken,
      langOptions,
      hiddenFields,
      hasTurnstile,
    };
  }

  function parseCustomTestVerdict(data) {
    const verdict = String(data?.verdict || "").trim();
    const stat = String(data?.stat || "").trim();
    const output = String(data?.output ?? "").replace(/\r\n/g, "\n");
    const msMatch = /(\d+)\s*ms/i.exec(stat);
    const runMs = msMatch ? Number(msMatch[1]) : undefined;

    if (
      /COMPILATION_ERROR/i.test(verdict) ||
      /^Invocation failed \[COMPILATION_ERROR\]/i.test(output)
    ) {
      return {
        compiled: false,
        diagnostics: output || "Compilation Error",
        stat,
      };
    }

    if (/TIME_LIMIT/i.test(verdict) || /^Invocation failed \[TIME_LIMIT/i.test(output)) {
      return {
        compiled: true,
        caseResult: {
          status: "timeout",
          stdout: output,
          stderr: "",
          error: stat ? `Time Limit Exceeded (${stat})` : "Time Limit Exceeded",
          runMs,
          stat,
        },
      };
    }

    if (verdict.toUpperCase() === "OK" && !/^Invocation failed \[/i.test(output)) {
      return {
        compiled: true,
        caseResult: {
          status: "ok",
          stdout: output,
          stderr: "",
          error: null,
          runMs,
          stat,
        },
      };
    }

    return {
      compiled: true,
      caseResult: {
        status: "runtime_error",
        stdout: "",
        stderr: "",
        error: [verdict, stat, output].filter(Boolean).join("\n"),
        runMs,
        stat,
      },
    };
  }

  function looksLikeBotCheck(text) {
    return /verify you are human|cf-turnstile|just a moment|performing security verification/i.test(text || "");
  }

  CF.submit = {
    parseCustomTestFormHtml,
    parseCustomTestVerdict,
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

    /**
     * Fetches https://codeforces.com/problemset/customtest to read CSRF, _tta, and live compiler IDs.
     */
    async fetchCustomTestMetadata() {
      const url = new URL("/problemset/customtest", location.origin).href;
      const res = await pageFetch({ url, method: "GET" });
      if (!res.ok) {
        if (res.status === 403 || looksLikeBotCheck(res.html)) return { error: "verification_required" };
        return { error: `http_${res.status}` };
      }
      const parsed = parseCustomTestFormHtml(res.html, res.url || url);
      if (parsed.error) return { error: parsed.error };
      if (parsed.hasTurnstile) return { error: "verification_required" };
      return parsed;
    },

    /**
     * Runs a single test case on Codeforces Custom Invocation (/data/customtest) without submitting.
     */
    async runCustomTest({
      langId,
      option,
      code,
      input = "",
      fallbackCsrf = "",
      cachedMeta = null,
      onStatus,
      signal,
    }) {
      if (!String(code || "").trim()) {
        return { ok: false, error: "empty_code", message: "Editor is empty." };
      }

      onStatus?.("Connecting to CF Custom Test...");
      let meta = cachedMeta;
      if (!meta || !meta.langOptions?.length) {
        meta = await this.fetchCustomTestMetadata();
      }
      if (meta.error) {
        return { ok: false, error: meta.error };
      }
      if (meta.hasTurnstile) {
        return { ok: false, error: "verification_required" };
      }

      const programTypeId = CF.matchCfProgramTypeId(langId, option, meta.langOptions);
      if (!programTypeId) {
        return {
          ok: false,
          error: "compiler_not_found",
          message: "Could not match this language on Codeforces Custom Test.",
        };
      }

      const csrf = meta.csrfToken || fallbackCsrf;
      if (!csrf) {
        return { ok: false, error: "missing_csrf" };
      }

      const tokens = await getMainWorldTokens();
      const fields = {
        ...meta.hiddenFields,
        csrf_token: csrf,
        source: code,
        tabSize: "4",
        programTypeId: String(programTypeId),
        input: String(input ?? ""),
        output: "",
        communityCode: "",
        action: "submitSourceCode",
        sourceCode: code,
      };
      if (tokens.ftaa && !fields.ftaa) fields.ftaa = tokens.ftaa;
      if (tokens.bfaa && !fields.bfaa) fields.bfaa = tokens.bfaa;
      if (tokens.tta && !fields._tta) fields._tta = tokens.tta;

      onStatus?.("Submitting to CF Custom Test...");
      const submitUrl = meta.submitUrl || new URL("/data/customtest", location.origin).href;
      const postRes = await pageFetch({
        url: submitUrl,
        method: "POST",
        fields,
        isMultipart: false,
      });

      const postText = postRes.html || "";
      if (looksLikeBotCheck(postText)) {
        return { ok: false, error: "verification_required" };
      }

      let submitJson = null;
      try {
        submitJson = JSON.parse(postText);
      } catch {
        submitJson = null;
      }

      if (!postRes.ok && !submitJson) {
        return {
          ok: false,
          error: postRes.status === 403 ? "verification_required" : `http_${postRes.status}`,
          message: `Codeforces returned HTTP ${postRes.status}.`,
        };
      }

      const fieldErr =
        submitJson?.error__sourceCode ||
        submitJson?.error__input ||
        submitJson?.error__programTypeId ||
        submitJson?.comment ||
        submitJson?.error;
      if (fieldErr) {
        return { ok: false, error: "cf_rejected", message: String(fieldErr) };
      }

      const submitId = submitJson?.customTestSubmitId;
      if (!submitId) {
        return {
          ok: false,
          error: "cf_rejected",
          message: "Codeforces Custom Test did not return a run ID (try refreshing or opening CF Custom Test).",
        };
      }

      onStatus?.("Running on CF Custom Test...");
      const maxAttempts = 20;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (signal?.aborted) return { ok: false, error: "aborted" };
        await new Promise((r) => setTimeout(r, attempt === 0 ? 750 : 1100));
        if (signal?.aborted) return { ok: false, error: "aborted" };

        const rv = Math.random().toString(36).slice(2, 11);
        const pollUrl = `${submitUrl}?rv=${encodeURIComponent(rv)}`;
        const pollRes = await pageFetch({
          url: pollUrl,
          method: "POST",
          fields: {
            rv,
            communityCode: "",
            action: "getVerdict",
            customTestSubmitId: String(submitId),
            csrf_token: csrf,
          },
          isMultipart: false,
        });

        const pollText = pollRes.html || "";
        if (looksLikeBotCheck(pollText)) {
          return { ok: false, error: "verification_required" };
        }

        let pollJson = null;
        try {
          pollJson = JSON.parse(pollText);
        } catch {
          pollJson = null;
        }
        if (pollJson && pollJson.verdict) {
          return {
            ok: true,
            meta,
            ...parseCustomTestVerdict(pollJson),
          };
        }
      }

      return {
        ok: false,
        error: "poll_timeout",
        message: "Timed out waiting for Codeforces Custom Test output.",
      };
    },
  };
})();
