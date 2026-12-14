"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  function readPreText(pre) {
    if (!pre) return "";
    const lines = pre.querySelectorAll(".test-example-line");
    if (lines.length > 0) {
      return Array.from(lines)
        .map((el) => (el.textContent || "").replace(/\r/g, ""))
        .join("\n")
        .replace(/^\n+|\n+$/g, "");
    }
    const clone = pre.cloneNode(true);
    for (const br of clone.querySelectorAll("br")) {
      br.replaceWith(document.createTextNode("\n"));
    }
    return (clone.textContent || "")
      .replace(/\r\n?/g, "\n")
      .replace(/^\n+|\n+$/g, "");
  }

  CF.readPreText = readPreText;

  CF.extractSamples = (root = document) => {
    const samples = [];
    const sampleTests = root.querySelectorAll(".sample-tests .sample-test");
    for (const block of sampleTests) {
      const inputs = Array.from(block.querySelectorAll(".input pre"));
      const outputs = Array.from(block.querySelectorAll(".output pre"));
      const count = Math.max(inputs.length, outputs.length);
      for (let i = 0; i < count; i++) {
        samples.push({
          id: `sample-${samples.length + 1}`,
          name: `Sample ${samples.length + 1}`,
          isSample: true,
          input: readPreText(inputs[i]),
          expected: readPreText(outputs[i]),
        });
      }
    }
    return samples;
  };

  /**
   * Splits a multi-test-case sample input (first line = t) into individual sub-cases.
   * Supports fixed line counts, dynamic n-header blocks, or explicit linesPerCase override.
   */
  CF.splitMultiTestCase = (inputText, expectedText = "", linesPerCaseOverride = 0) => {
    const rawLines = String(inputText ?? "")
      .replace(/\r\n?/g, "\n")
      .split("\n");
    while (rawLines.length && rawLines[rawLines.length - 1] === "") rawLines.pop();
    if (rawLines.length < 2) return { detectedT: 0, canSplit: false, subcases: [] };

    const first = rawLines[0].trim();
    if (!/^\d+$/.test(first)) return { detectedT: 0, canSplit: false, subcases: [] };
    const t = Number(first);
    if (t < 2 || t > 500) return { detectedT: t, canSplit: false, subcases: [] };

    const body = rawLines.slice(1);
    let chunks = null;

    if (linesPerCaseOverride > 0) {
      chunks = [];
      for (let i = 0; i < t; i++) {
        const slice = body.slice(i * linesPerCaseOverride, (i + 1) * linesPerCaseOverride);
        if (slice.length) chunks.push(slice);
      }
    } else if (body.length >= t && body.length % t === 0) {
      const k = body.length / t;
      chunks = [];
      for (let i = 0; i < t; i++) {
        chunks.push(body.slice(i * k, (i + 1) * k));
      }
    } else {
      // Try dynamic header n + n following lines (common for array/graph problems)
      const tryDynamic = [];
      let ptr = 0;
      let ok = true;
      for (let i = 0; i < t; i++) {
        if (ptr >= body.length) {
          ok = false;
          break;
        }
        const firstTok = body[ptr].trim().split(/\s+/)[0];
        if (!/^\d+$/.test(firstTok)) {
          ok = false;
          break;
        }
        const n = Number(firstTok);
        if (ptr + 1 + n > body.length) {
          ok = false;
          break;
        }
        tryDynamic.push(body.slice(ptr, ptr + 1 + n));
        ptr += 1 + n;
      }
      if (ok && ptr === body.length) {
        chunks = tryDynamic;
      }
    }

    if (!chunks || !chunks.length) {
      return { detectedT: t, canSplit: false, subcases: [] };
    }

    const expLines = String(expectedText ?? "")
      .replace(/\r\n?/g, "\n")
      .split("\n");
    while (expLines.length && expLines[expLines.length - 1] === "") expLines.pop();
    const canSplitExp = expLines.length > 0 && expLines.length % t === 0;
    const expPerCase = canSplitExp ? expLines.length / t : 0;

    const subcases = chunks.map((lines, idx) => {
      const rawBody = lines.join("\n");
      const exp = canSplitExp
        ? expLines.slice(idx * expPerCase, (idx + 1) * expPerCase).join("\n")
        : "";
      return {
        index: idx + 1,
        rawBody,
        singleInput: `1\n${rawBody}`,
        expected: exp,
      };
    });

    return { detectedT: t, canSplit: true, subcases };
  };

  function stripLabelPrefix(el, selector) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    const label = clone.querySelector(selector);
    if (label) label.remove();
    return (clone.textContent || "").trim();
  }

  function parseAuth(doc) {
    const profileLink = doc.querySelector('#header .lang-chooser a[href^="/profile/"]');
    const handle = profileLink ? (profileLink.textContent || "").trim() : null;
    const profileUrl = profileLink ? profileLink.getAttribute("href") : null;
    const csrfToken =
      doc.querySelector('meta[name="X-Csrf-Token"]')?.getAttribute("content") ||
      doc.querySelector('input[name="csrf_token"]')?.value ||
      "";
    return {
      handle,
      profileUrl,
      loggedIn: Boolean(handle),
      csrfToken,
    };
  }

  CF.parseProblemPage = (doc = document, route) => {
    const stmt =
      doc.querySelector(".problemindexholder .problem-statement") ||
      doc.querySelector(".problem-statement");
    if (!stmt) return null;

    const header = stmt.querySelector(".header");
    const rawTitle = (header?.querySelector(".title")?.textContent || "").trim();
    const timeLimit = stripLabelPrefix(header?.querySelector(".time-limit"), ".property-title");
    const memoryLimit = stripLabelPrefix(header?.querySelector(".memory-limit"), ".property-title");
    const inputFile = stripLabelPrefix(header?.querySelector(".input-file"), ".property-title");
    const outputFile = stripLabelPrefix(header?.querySelector(".output-file"), ".property-title");
    const auth = parseAuth(doc);

    let rating = null;
    const tags = [];
    for (const tagEl of doc.querySelectorAll("#sidebar .tag-box")) {
      const txt = (tagEl.textContent || "").trim();
      if (!txt) continue;
      if (/^\*\d+$/.test(txt)) {
        rating = Number(txt.slice(1));
      } else {
        tags.push(txt);
      }
    }

    const contestLink = doc.querySelector(
      `#sidebar .rtable a[href*="/contest/${route.contestId}"], #sidebar .rtable a[href*="/gym/${route.contestId}"]`
    );
    const contestName = contestLink ? (contestLink.textContent || "").trim() : `Contest ${route.contestId}`;
    const contestPhaseEl = doc.querySelector("#sidebar .contest-state-phase");
    const contestPhase = contestPhaseEl ? (contestPhaseEl.textContent || "").trim() : "";
    const countdownEl = doc.querySelector("#sidebar .countdown");

    const cfLangSelect = doc.querySelector(
      '#sidebar select[name="programTypeId"], form.submit-form select[name="programTypeId"], select[name="programTypeId"]'
    );
    const cfLangOptions = cfLangSelect
      ? Array.from(cfLangSelect.options).map((o) => ({
          value: o.value,
          label: (o.textContent || "").trim(),
        }))
      : [];

    const materials = [];
    for (const a of doc.querySelectorAll("#sidebar .roundbox a")) {
      const text = (a.textContent || "").trim();
      const href = a.getAttribute("href");
      if (!href || !text) continue;
      if (/tutorial|editorial|announcement|statement/i.test(text)) {
        materials.push({ label: text, href });
      }
    }

    const contestTabs = Array.from(doc.querySelectorAll(".second-level-menu-list li a")).map((a) => ({
      label: (a.textContent || "").trim(),
      href: a.getAttribute("href"),
    }));

    const samples = CF.extractSamples(stmt);

    return {
      statementEl: stmt,
      title: rawTitle || `${route.index}. Problem`,
      timeLimit,
      memoryLimit,
      inputFile,
      outputFile,
      ...auth,
      rating,
      tags,
      contestName,
      contestPhase,
      countdownEl,
      cfLangOptions,
      materials,
      contestTabs,
      samples,
    };
  };

  /**
   * Parses /contest/:id or /gym/:id problems table for the Phase 2 Contest Dashboard.
   */
  CF.parseContestPage = (doc = document, route) => {
    const table = doc.querySelector("table.problems");
    if (!table) return null;

    const auth = parseAuth(doc);
    const contestLink = doc.querySelector(
      `#sidebar .rtable a[href*="/${route.mode}/${route.contestId}"]`
    );
    const contestName = contestLink ? (contestLink.textContent || "").trim() : `${route.mode === "gym" ? "Gym" : "Contest"} ${route.contestId}`;
    const contestPhaseEl = doc.querySelector("#sidebar .contest-state-phase");
    const contestPhase = contestPhaseEl ? (contestPhaseEl.textContent || "").trim() : "";
    const countdownEl = doc.querySelector("#sidebar .countdown");

    const problems = [];
    for (const tr of table.querySelectorAll("tr")) {
      const idLink = tr.querySelector("td.id a");
      if (!idLink) continue;
      const index = (idLink.textContent || "").trim().toUpperCase();
      const href = idLink.getAttribute("href") || route.buildProblemUrl(index);
      const nameCell = tr.querySelectorAll("td")[1];
      const nameLink = nameCell?.querySelector("a");
      const name = (nameLink?.textContent || "").trim();
      const limitsEl = nameCell?.querySelector(".notice");
      const limitsText = (limitsEl?.textContent || "").replace(/\s+/g, " ").trim();
      const solvedLink = tr.querySelector("a[href*='/status/'], td:last-child a");
      const solvedText = (solvedLink?.textContent || "").trim();

      let status = null;
      if (tr.classList.contains("accepted-problem")) status = "ac";
      else if (tr.classList.contains("rejected-problem")) status = "wa";

      problems.push({
        index,
        href,
        name,
        limitsText,
        solvedText,
        status,
        key: `${route.mode === "gym" ? "gym:" : ""}${route.contestId}:${index}`,
      });
    }

    if (!problems.length) return null;

    const contestTabs = Array.from(doc.querySelectorAll(".second-level-menu-list li a")).map((a) => ({
      label: (a.textContent || "").trim(),
      href: a.getAttribute("href"),
    }));

    const materials = [];
    for (const a of doc.querySelectorAll("#sidebar .roundbox a")) {
      const text = (a.textContent || "").trim();
      const href = a.getAttribute("href");
      if (href && text && /tutorial|editorial|announcement|statement/i.test(text)) {
        materials.push({ label: text, href });
      }
    }

    return {
      ...auth,
      contestName,
      contestPhase,
      countdownEl,
      problems,
      contestTabs,
      materials,
    };
  };

  /**
   * Parses /problemset meta and inline status markers for Phase 2 Problemset Explorer.
   */
  CF.parseProblemsetMeta = (doc = document) => {
    const table = doc.querySelector("table.problems");
    if (!table) return null;
    const auth = parseAuth(doc);
    const inlineStatus = {};
    for (const tr of table.querySelectorAll("tr")) {
      const link = tr.querySelector("td.id a");
      if (!link) continue;
      const m = /\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/.exec(link.getAttribute("href") || "");
      if (!m) continue;
      const key = `${m[1]}:${m[2].toUpperCase()}`;
      if (tr.classList.contains("accepted-problem")) inlineStatus[key] = "ac";
      else if (tr.classList.contains("rejected-problem")) inlineStatus[key] = "wa";
    }

    const upcomingContests = [];
    for (const box of doc.querySelectorAll("#sidebar .roundbox")) {
      const cap = (box.querySelector(".caption")?.textContent || "").toLowerCase();
      if (!cap.includes("pay attention")) continue;
      for (const a of box.querySelectorAll('a[href*="/contest/"]')) {
        const href = a.getAttribute("href") || "";
        const title = (a.textContent || "").trim();
        if (title && /^\/contest\/\d+\/?$/.test(href)) {
          upcomingContests.push({ title, href });
        }
      }
    }

    return { ...auth, inlineStatus, upcomingContests };
  };

  /**
   * Parses /contest/<id>/my and /problemset/status.
   */
  CF.parseSubmissionsPage = (doc = document) => {
    const table = doc.querySelector("table.status-frame-datatable");
    if (!table) return null;

    const auth = parseAuth(doc);
    const titleEl = doc.querySelector("#pageContent .caption, #pageContent h2, #pageContent h3");
    const pageTitle = (titleEl?.textContent || "").trim() || "Submissions";

    const rows = [];
    for (const tr of table.querySelectorAll("tr[data-submission-id]")) {
      const subId = tr.getAttribute("data-submission-id");
      const tds = Array.from(tr.querySelectorAll("td"));
      if (tds.length < 7) continue;

      const when = (tds[1]?.textContent || "").replace(/\s+/g, " ").trim();
      const whoLink = tds[2]?.querySelector("a");
      const who = (whoLink?.textContent || tds[2]?.textContent || "").trim();
      const whoHref = whoLink?.getAttribute("href") || "#";

      const probLink = tds[3]?.querySelector("a");
      const problemName = (probLink?.textContent || tds[3]?.textContent || "").replace(/\s+/g, " ").trim();
      const problemHref = probLink?.getAttribute("href") || "#";

      let contestId = null;
      let problemIndex = null;
      const pm = /\/(?:contest|problemset\/problem|gym)\/(\d+)\/(?:problem\/)?([A-Za-z0-9]+)/.exec(problemHref);
      if (pm) {
        contestId = pm[1];
        problemIndex = pm[2].toUpperCase();
      }

      const lang = (tds[4]?.textContent || "").trim();
      const verdictCell = tds[5];
      const verdictText = (verdictCell?.textContent || "").replace(/\s+/g, " ").trim();
      const isAc = Boolean(verdictCell?.querySelector(".verdict-accepted")) || /^accepted$/i.test(verdictText);
      const isWaiting = Boolean(verdictCell?.querySelector(".verdict-waiting")) || /queue|running/i.test(verdictText);

      const time = (tds[6]?.textContent || "").replace(/\s+/g, " ").trim();
      const memory = (tds[7]?.textContent || "").replace(/\s+/g, " ").trim();

      rows.push({
        id: subId,
        contestId,
        problemIndex,
        when,
        who,
        whoHref,
        problemName,
        problemHref,
        lang,
        verdictText,
        verdictKind: isAc ? "ac" : isWaiting ? "testing" : "wa",
        time,
        memory,
      });
    }

    const pages = [];
    for (const li of doc.querySelectorAll("#pageContent .pagination ul li")) {
      const a = li.querySelector("a, span");
      if (!a) continue;
      const label = (a.textContent || "").trim();
      const href = a.tagName === "A" ? a.getAttribute("href") : null;
      const active = li.classList.contains("active");
      if (label) pages.push({ label, href, active });
    }

    const subTabs = Array.from(doc.querySelectorAll(".second-level-menu-list li a")).map((a) => ({
      label: (a.textContent || "").trim(),
      href: a.getAttribute("href"),
    }));

    return { ...auth, pageTitle, rows, pages, subTabs };
  };
})();
