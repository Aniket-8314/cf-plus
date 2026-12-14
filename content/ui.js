"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k.startsWith("on") && typeof v === "function") {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) {
        el.setAttribute(k, "");
      } else {
        el.setAttribute(k, String(v));
      }
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      el.appendChild(
        child instanceof Node ? child : document.createTextNode(String(child))
      );
    }
    return el;
  }

  const SVG_PATHS = {
    play: "M6 4l12 8-12 8V4z",
    upload: "M12 16V4m0 0l-4 4m4-4l4 4M4 17v2a1 1 0 001 1h14a1 1 0 001-1v-2",
    download: "M12 4v12m0 0l-4-4m4 4l4-4M4 17v2a1 1 0 001 1h14a1 1 0 001-1v-2",
    sun: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66l1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14l-1.41-1.41M12 16a4 4 0 100-8 4 4 0 000 8z",
    moon: "M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z",
    star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
    eyeOff: "M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22",
    focus: "M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4",
    expand: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
    reset: "M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5",
    copy: "M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2v-2M10 4h8a2 2 0 012 2v8a2 2 0 01-2 2h-8a2 2 0 01-2-2V6a2 2 0 012-2z",
    zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
    chevronDown: "M6 9l6 6 6-6",
    chevronUp: "M18 15l-6-6-6 6",
    external: "M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3",
    settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z",
    bookmark: "M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z",
    shuffle: "M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
    code: "M16 18l6-6-6-6M8 6l-6 6 6 6",
    search: "M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z",
    check: "M20 6L9 17l-5-5",
  };

  function icon(name, size = 14) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", SVG_PATHS[name] || "");
    svg.appendChild(p);
    return svg;
  }

  function formatVerdict(sub) {
    if (!sub) return { text: "Unknown", cls: "" };
    const v = sub.verdict || "TESTING";
    const passed = sub.passedTestCount ?? 0;
    if (v === "OK") return { text: "Accepted", cls: "is-ac" };
    if (v === "TESTING") {
      return {
        text: passed > 0 ? `Running on test ${passed + 1}` : "In queue / Testing...",
        cls: "is-testing",
      };
    }
    const map = {
      WRONG_ANSWER: `Wrong Answer on test ${passed + 1}`,
      TIME_LIMIT_EXCEEDED: `Time Limit Exceeded on test ${passed + 1}`,
      MEMORY_LIMIT_EXCEEDED: `Memory Limit Exceeded on test ${passed + 1}`,
      RUNTIME_ERROR: `Runtime Error on test ${passed + 1}`,
      COMPILATION_ERROR: "Compilation Error",
      IDLENESS_LIMIT_EXCEEDED: `Idleness Limit Exceeded on test ${passed + 1}`,
      CHALLENGED: "Hacked",
    };
    return { text: map[v] || `${v} (test ${passed + 1})`, cls: "is-wa" };
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = orig;
        }, 1200);
      }
    } catch {
      // ignore clipboard errors
    }
  }

  function renderRatingChip(rating, blurred = false) {
    if (!rating) return null;
    const tier = CF.getRatingTier(rating);
    return h(
      "span",
      {
        class: `cfp-chip cfp-rate-badge ${tier.cls} ${blurred ? "is-blurred" : ""}`,
        title: blurred ? "Spoiler hidden" : `${tier.label} (*${rating})`,
      },
      `*${rating}`
    );
  }

  function tokenize(str) {
    return String(str ?? "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  /**
   * Standard CP token-by-token comparison (whitespace-insensitive).
   */
  CF.compareOutputs = (actual, expected) => {
    const aTokens = tokenize(actual);
    const eTokens = tokenize(expected);
    if (aTokens.length !== eTokens.length) {
      return {
        match: false,
        reason: `Token count mismatch: got ${aTokens.length}, expected ${eTokens.length}`,
      };
    }
    for (let i = 0; i < aTokens.length; i++) {
      if (aTokens[i] !== eTokens[i]) {
        return {
          match: false,
          reason: `Mismatch at token #${i + 1}: got "${aTokens[i]}", expected "${eTokens[i]}"`,
        };
      }
    }
    return { match: true, reason: "" };
  };

  /**
   * Builds a line-by-line diff element comparing actual output vs expected output.
   */
  function buildLineDiff(actual, expected) {
    const aLines = String(actual ?? "").replace(/\r\n?/g, "\n").split("\n");
    const eLines = String(expected ?? "").replace(/\r\n?/g, "\n").split("\n");
    // Trim trailing empty line noise
    while (aLines.length > 1 && aLines[aLines.length - 1] === "") aLines.pop();
    while (eLines.length > 1 && eLines[eLines.length - 1] === "") eLines.pop();

    const maxLen = Math.min(80, Math.max(aLines.length, eLines.length));
    const container = h("div", { class: "cfp-diff-lines" });
    for (let i = 0; i < maxLen; i++) {
      const aLine = aLines[i] ?? "";
      const eLine = eLines[i] ?? "";
      const same = aLine.trim() === eLine.trim();
      container.appendChild(
        h(
          "div",
          { class: `cfp-diff-row ${same ? "is-same" : "is-diff"}` },
          h("span", { class: "cfp-diff-ln" }, String(i + 1)),
          h("span", { class: "cfp-diff-txt" }, aLine || (i >= aLines.length ? "∅ (missing line)" : " "))
        )
      );
    }
    if (Math.max(aLines.length, eLines.length) > 80) {
      container.appendChild(h("div", { class: "cfp-muted", style: { padding: "4px 8px" } }, "... diff truncated after 80 lines"));
    }
    return container;
  }

  function openBookmarksModal({ onRemoved, onChanged, initialTab = "bookmarks" } = {}) {
    let dialog = document.getElementById("cfp-bookmarks-dialog");
    if (!dialog) {
      dialog = h("dialog", { id: "cfp-bookmarks-dialog", class: "cfp-dialog" });
      document.body.appendChild(dialog);
    }

    let activeTab = initialTab; // "bookmarks" | "upsolve"
    let searchQuery = "";

    const render = async () => {
      const [bm, upsolve] = await Promise.all([
        CF.storage.getBookmarks(),
        CF.storage.getUpsolveQueue(),
      ]);
      const sourceMap = activeTab === "upsolve" ? upsolve : bm;
      const entries = Object.entries(sourceMap).sort(
        (a, b) => (b[1].updatedAt || b[1].savedAt || 0) - (a[1].updatedAt || a[1].savedAt || 0)
      );
      const q = searchQuery.trim().toLowerCase();
      const filtered = q
        ? entries.filter(
            ([key, m]) =>
              key.toLowerCase().includes(q) || (m.title || "").toLowerCase().includes(q)
          )
        : entries;

      const listEl = h("div", {
        class: "cfp-subs-list",
        style: { marginTop: "10px", maxHeight: "360px", overflowY: "auto" },
      });

      if (!filtered.length) {
        const emptyMsg =
          activeTab === "upsolve"
            ? entries.length
              ? "No upsolve items match your filter."
              : "Your Upsolve Queue is empty! Attempted problems (WA/TLE) are queued here automatically until you solve them."
            : entries.length
              ? "No bookmarks match your filter."
              : "No bookmarked problems yet. Click the ★ button on any problem to save it here.";
        listEl.appendChild(
          h("div", { style: { padding: "18px", textAlign: "center" }, class: "cfp-muted" }, emptyMsg)
        );
      } else {
        for (const [key, m] of filtered) {
          listEl.appendChild(
            h(
              "div",
              { class: "cfp-sub-row" },
              h(
                "a",
                {
                  href: m.url || "#",
                  style: { display: "flex", alignItems: "center", gap: "8px", flex: "1", minWidth: "0" },
                },
                h("span", { class: "cfp-mono cfp-muted" }, key),
                h(
                  "span",
                  { style: { fontWeight: "600", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                  m.title || key
                ),
                renderRatingChip(m.rating, false)
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                  onClick: async () => {
                    if (activeTab === "upsolve") {
                      await CF.storage.removeUpsolveItem(key);
                      onChanged?.({ tab: "upsolve", key });
                    } else {
                      await CF.storage.toggleBookmark(key, m);
                      onRemoved?.(key);
                      onChanged?.({ tab: "bookmarks", key });
                    }
                    await render();
                  },
                },
                activeTab === "upsolve" ? "Mark Done" : "Remove"
              )
            )
          );
        }
      }

      const searchInp = h("input", {
        type: "search",
        class: "cfp-input",
        placeholder: `Search ${activeTab === "upsolve" ? "upsolve queue" : "bookmarks"} by ID or title...`,
        value: searchQuery,
        onInput: () => {
          searchQuery = searchInp.value;
          void render();
        },
      });

      const tabSeg = h(
        "div",
        { class: "cfp-seg", style: { marginBottom: "10px" } },
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(activeTab === "bookmarks"),
            onClick: () => {
              activeTab = "bookmarks";
              void render();
            },
          },
          `Bookmarks (${Object.keys(bm).length})`
        ),
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(activeTab === "upsolve"),
            onClick: () => {
              activeTab = "upsolve";
              void render();
            },
          },
          `Upsolve Queue (${Object.keys(upsolve).length})`
        )
      );

      dialog.replaceChildren(
        h(
          "div",
          { class: "cfp-dialog-head" },
          h("strong", {}, "Saved Problems & Upsolve Queue"),
          h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
        ),
        tabSeg,
        searchInp,
        listEl
      );
      if (!dialog.open) dialog.showModal();
    };

    void render();
  }

  async function openSubmissionCodeModal({ contestId, submission, onLoadCode, onCopyToCustom }) {
    let dialog = document.getElementById("cfp-subcode-dialog");
    if (!dialog) {
      dialog = h("dialog", { id: "cfp-subcode-dialog", class: "cfp-dialog", style: { width: "min(820px, calc(100vw - 32px))" } });
      document.body.appendChild(dialog);
    }

    const author = submission.author?.members?.[0]?.handle || "Unknown";
    const subUrl = `/contest/${contestId}/submission/${submission.id}`;

    dialog.replaceChildren(
      h(
        "div",
        { class: "cfp-dialog-head" },
        h("strong", {}, `Submission #${submission.id} by ${author}`),
        h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
      ),
      h("div", { class: "cfp-muted" }, `${submission.programmingLanguage || ""} · ${submission.timeConsumedMillis ?? 0} ms · Loading source & tests...`)
    );
    dialog.showModal();

    const res = await CF.api.fetchSubmissionSource(contestId, submission.id);
    if (!res.ok) {
      dialog.replaceChildren(
        h(
          "div",
          { class: "cfp-dialog-head" },
          h("strong", {}, `Submission #${submission.id} by ${author}`),
          h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
        ),
        h("div", { class: "cfp-banner is-warn" }, res.error),
        h(
          "a",
          { href: subUrl, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-primary" },
          "Open Submission on CF",
          icon("external", 12)
        )
      );
      return;
    }

    const tests = Array.isArray(res.tests) ? res.tests : [];
    const testsSection = tests.length
      ? h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" } },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
            h("strong", { style: { fontSize: "13px" } }, `Judged Test Cases (${tests.length})`),
            h("span", { class: "cfp-muted" }, "Inspect failing input, your output & jury answer")
          ),
          ...tests.map((t, idx) => {
            const makeBlock = (label, val, extraBtn) =>
              h(
                "div",
                { class: "cfp-io-block" },
                h(
                  "div",
                  { class: "cfp-io-head" },
                  h("span", {}, label),
                  extraBtn ||
                    h(
                      "button",
                      {
                        type: "button",
                        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                        onClick: (e) => void copyText(val, e.currentTarget),
                      },
                      "Copy"
                    )
                ),
                h("pre", {}, val)
              );

            const copyInputBtn =
              typeof onCopyToCustom === "function" && t.input
                ? h(
                    "button",
                    {
                      type: "button",
                      class: "cfp-btn cfp-btn-sm cfp-btn-primary",
                      onClick: () => {
                        onCopyToCustom(t.input, t.answer || "");
                        dialog.close();
                      },
                    },
                    "Copy Input to Custom"
                  )
                : null;

            return h(
              "div",
              { class: "cfp-test-detail-card" },
              h(
                "div",
                { class: "cfp-test-detail-head" },
                h("strong", { style: { fontSize: "12.5px" } }, t.infoText || `Test #${idx + 1}`),
                copyInputBtn
              ),
              t.input ? makeBlock("Input", t.input) : null,
              t.output || t.answer
                ? h(
                    "div",
                    { class: "cfp-io-grid" },
                    t.output ? makeBlock("Your Output", t.output) : null,
                    t.answer ? makeBlock("Jury Answer", t.answer) : null
                  )
                : null,
              t.checker ? h("div", { class: "cfp-muted", style: { fontSize: "12px", marginTop: "6px" } }, `Checker: ${t.checker}`) : null
            );
          })
        )
      : null;

    dialog.replaceChildren(
      ...[
        h(
          "div",
          { class: "cfp-dialog-head" },
          h("strong", {}, `${author} · ${submission.programmingLanguage || ""} (${submission.timeConsumedMillis ?? 0} ms)`),
          h(
            "div",
            { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
            typeof onLoadCode === "function" && res.code
              ? h(
                  "button",
                  {
                    type: "button",
                    class: "cfp-btn cfp-btn-sm cfp-btn-primary",
                    onClick: () => {
                      onLoadCode(res.code);
                      dialog.close();
                    },
                  },
                  "Load in Editor"
                )
              : null,
            h(
              "button",
              {
                type: "button",
                class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                onClick: (e) => void copyText(res.code, e.currentTarget),
              },
              "Copy Code"
            ),
            h("a", { href: subUrl, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, "Open on CF", icon("external", 12)),
            h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
          )
        ),
        testsSection,
        h("pre", { class: "cfp-code-preview" }, res.code),
      ].filter(Boolean)
    );
  }

  function openSettingsModal({ settings, onApply }) {
    let dialog = document.getElementById("cfp-settings-dialog");
    if (!dialog) {
      dialog = h("dialog", { id: "cfp-settings-dialog", class: "cfp-dialog" });
      document.body.appendChild(dialog);
    }

    let selectedTheme = settings.theme || "parchment";
    const shadeGrid = h("div", { class: "cfp-seg" });

    function renderShadeGrid() {
      shadeGrid.replaceChildren(
        ...CF.THEMES.map((t) =>
          h(
            "button",
            {
              type: "button",
              "aria-pressed": String(selectedTheme === t.id),
              style: { display: "inline-flex", alignItems: "center", gap: "6px" },
              onClick: async () => {
                selectedTheme = t.id;
                renderShadeGrid();
                const updated = await CF.storage.saveSettings({ theme: selectedTheme });
                onApply?.(updated);
              },
            },
            h("span", {
              class: "cfp-theme-swatch",
              style: { background: t.swatch },
            }),
            h("span", {}, t.label)
          )
        )
      );
    }
    renderShadeGrid();

    const fontSel = h(
      "select",
      { class: "cfp-select" },
      ...[12, 13, 13.5, 14, 15, 16, 18].map((sz) => h("option", { value: String(sz) }, `${sz} px`))
    );
    fontSel.value = String(settings.fontSize || 13.5);

    const tabSel = h(
      "select",
      { class: "cfp-select" },
      h("option", { value: "2" }, "2 spaces"),
      h("option", { value: "4" }, "4 spaces")
    );
    tabSel.value = String(settings.tabSize || 4);

    const lineNumSel = h(
      "select",
      { class: "cfp-select" },
      h("option", { value: "on" }, "Standard"),
      h("option", { value: "relative" }, "Relative (Vim)")
    );
    lineNumSel.value = settings.lineNumbers || "on";

    const wrapChk = h("input", { type: "checkbox" });
    wrapChk.checked = settings.wordWrap === "on";

    const minimapChk = h("input", { type: "checkbox" });
    minimapChk.checked = Boolean(settings.minimap);

    const vimChk = h("input", { type: "checkbox" });
    vimChk.checked = Boolean(settings.vimMode);

    const statusMsg = h("div", { class: "cfp-muted", style: { marginTop: "6px" } });

    const fileInput = h("input", {
      type: "file",
      accept: "application/json",
      hidden: true,
      onChange: async () => {
        const f = fileInput.files?.[0];
        if (!f) return;
        try {
          const text = await f.text();
          const payload = JSON.parse(text);
          await CF.storage.importAllData(payload);
          statusMsg.textContent = "Backup imported! Reloading page...";
          setTimeout(() => location.reload(), 700);
        } catch (err) {
          statusMsg.textContent = `Import failed: ${err.message}`;
        }
      },
    });

    const saveNow = async () => {
      const patch = {
        theme: selectedTheme,
        fontSize: Number(fontSel.value),
        tabSize: Number(tabSel.value),
        lineNumbers: lineNumSel.value,
        wordWrap: wrapChk.checked ? "on" : "off",
        minimap: minimapChk.checked,
        vimMode: vimChk.checked,
      };
      const updated = await CF.storage.saveSettings(patch);
      onApply?.(updated);
      dialog.close();
    };

    const row = (label, ctrl, hint = "") =>
      h(
        "div",
        { class: "cfp-setting-row" },
        h("div", {}, h("div", { style: { fontWeight: "600", fontSize: "13px" } }, label), hint && h("div", { class: "cfp-muted" }, hint)),
        ctrl
      );

    dialog.replaceChildren(
      h(
        "div",
        { class: "cfp-dialog-head" },
        h("strong", {}, "CF+ Preferences & Backup"),
        h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
      ),
      h(
        "div",
        { class: "cfp-settings-list" },
        row("Theme", shadeGrid, "Warm Cream or Slate Dark across workspace & Monaco"),
        row("Vim Keybindings", vimChk, "Normal / Insert / Visual mode inside Monaco"),
        row("Editor Font Size", fontSel),
        row("Tab Size", tabSel),
        row("Line Numbers", lineNumSel),
        row("Word Wrap", wrapChk),
        row("Editor Minimap", minimapChk)
      ),
      h(
        "div",
        { class: "cfp-backup-box" },
        h("div", { style: { fontWeight: "600", fontSize: "12.5px", marginBottom: "8px" } }, "Backup & Portability (Drafts, Templates, Notes, Bookmarks)"),
        h(
          "div",
          { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
              onClick: async () => {
                const dump = await CF.storage.exportAllData();
                const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = h("a", {
                  href: url,
                  download: `cfplus-backup-${new Date().toISOString().slice(0, 10)}.json`,
                });
                a.click();
                URL.revokeObjectURL(url);
                statusMsg.textContent = "Backup exported!";
              },
            },
            icon("download", 13),
            "Export JSON"
          ),
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
              onClick: () => fileInput.click(),
            },
            icon("upload", 13),
            "Import JSON"
          ),
          fileInput
        ),
        statusMsg
      ),
      h(
        "div",
        { style: { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "14px" } },
        h("button", { type: "button", class: "cfp-btn cfp-btn-ghost", onClick: () => dialog.close() }, "Cancel"),
        h("button", { type: "button", class: "cfp-btn cfp-btn-primary", onClick: () => void saveNow() }, "Save Changes")
      )
    );
    dialog.showModal();
  }

  function openSnippetsModal({ langId, onInsert }) {
    let dialog = document.getElementById("cfp-snippets-dialog");
    if (!dialog) {
      dialog = h("dialog", { id: "cfp-snippets-dialog", class: "cfp-dialog" });
      document.body.appendChild(dialog);
    }

    const render = async () => {
      const custom = await CF.storage.getCustomSnippets();
      const all = [
        ...CF.SNIPPETS.filter((s) => s.lang === langId || (langId === "c" && s.lang === "cpp")),
        ...custom.map((c, idx) => ({ ...c, isCustom: true, idx })),
      ];

      const listEl = h("div", { class: "cfp-subs-list", style: { marginTop: "10px", maxHeight: "260px", overflowY: "auto" } });
      if (!all.length) {
        listEl.appendChild(h("div", { style: { padding: "14px" }, class: "cfp-muted" }, "No snippets for this language yet. Create one below!"));
      } else {
        for (const s of all) {
          listEl.appendChild(
            h(
              "div",
              { class: "cfp-sub-row" },
              h(
                "div",
                { style: { minWidth: "0", flex: "1" } },
                h("div", { style: { fontWeight: "600" } }, s.name),
                h("div", { class: "cfp-muted cfp-mono", style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, s.code.split("\n")[0])
              ),
              h(
                "div",
                { style: { display: "flex", gap: "6px" } },
                s.isCustom &&
                  h(
                    "button",
                    {
                      type: "button",
                      class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                      onClick: async () => {
                        custom.splice(s.idx, 1);
                        await CF.storage.saveCustomSnippets(custom);
                        await render();
                      },
                    },
                    "Delete"
                  ),
                h(
                  "button",
                  {
                    type: "button",
                    class: "cfp-btn cfp-btn-sm cfp-btn-primary",
                    onClick: () => {
                      onInsert?.(s.code);
                      dialog.close();
                    },
                  },
                  "Insert"
                )
              )
            )
          );
        }
      }

      const nameInp = h("input", { type: "text", class: "cfp-input", placeholder: "New snippet name (e.g. Binary Lifting)..." });
      const codeTa = h("textarea", {
        class: "cfp-notes-area",
        style: { minHeight: "100px", marginTop: "8px" },
        placeholder: "Paste snippet code...",
      });

      dialog.replaceChildren(
        h(
          "div",
          { class: "cfp-dialog-head" },
          h("strong", {}, "Code Snippets Library"),
          h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
        ),
        listEl,
        h(
          "div",
          { style: { marginTop: "14px", paddingTop: "12px", borderTop: "1px solid var(--cfp-border)" } },
          h("div", { style: { fontWeight: "600", fontSize: "12.5px", marginBottom: "8px" } }, "Add Custom Snippet"),
          nameInp,
          codeTa,
          h(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", marginTop: "8px" } },
            h(
              "button",
              {
                type: "button",
                class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                onClick: async () => {
                  if (!nameInp.value.trim() || !codeTa.value.trim()) return;
                  custom.push({
                    id: `custom-${Date.now()}`,
                    lang: langId,
                    name: nameInp.value.trim(),
                    code: codeTa.value,
                  });
                  await CF.storage.saveCustomSnippets(custom);
                  await render();
                },
              },
              "+ Save Snippet"
            )
          )
        )
      );
      if (!dialog.open) dialog.showModal();
    };

    void render();
  }

  function openDailyMixModal({ picks, hideTags, onReroll }) {
    let dialog = document.getElementById("cfp-dailymix-dialog");
    if (!dialog) {
      dialog = h("dialog", { id: "cfp-dailymix-dialog", class: "cfp-dialog" });
      document.body.appendChild(dialog);
    }

    const renderList = (items) => {
      const listEl = h("div", { class: "cfp-subs-list", style: { marginTop: "10px" } });
      if (!items.length) {
        listEl.appendChild(
          h("div", { style: { padding: "18px", textAlign: "center" }, class: "cfp-muted" }, "No unsolved problems matched your current filter.")
        );
      } else {
        for (const p of items) {
          const url = `/problemset/problem/${p.contestId}/${p.index}`;
          listEl.appendChild(
            h(
              "a",
              { href: url, class: "cfp-sub-row" },
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", minWidth: "0" } },
                h("span", { class: "cfp-mono cfp-muted" }, `${p.contestId}${p.index}`),
                h("strong", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, p.name)
              ),
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px" } },
                renderRatingChip(p.rating, hideTags),
                h("span", { class: "cfp-btn cfp-btn-sm cfp-btn-primary" }, "Solve")
              )
            )
          );
        }
      }

      dialog.replaceChildren(
        h(
          "div",
          { class: "cfp-dialog-head" },
          h("strong", {}, "Practice Mix (3 Problems)"),
          h("button", { type: "button", class: "cfp-iconbtn", onClick: () => dialog.close() }, "✕")
        ),
        h("div", { class: "cfp-muted" }, "3 random unsolved problems matching your active filters."),
        listEl,
        h(
          "div",
          { style: { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "14px" } },
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
              onClick: () => renderList(onReroll()),
            },
            icon("shuffle", 12),
            "Re-roll 3"
          ),
          h("button", { type: "button", class: "cfp-btn cfp-btn-sm cfp-btn-ghost", onClick: () => dialog.close() }, "Close")
        )
      );
    };

    renderList(picks);
    if (!dialog.open) dialog.showModal();
  }

  function createBrandMarkSvg() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("viewBox", "0 0 28 28");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");

    // Clean monochrome ascending Codeforces-inspired bars + crisp + mark
    const bar1 = document.createElementNS(NS, "rect");
    bar1.setAttribute("x", "3.5");
    bar1.setAttribute("y", "13");
    bar1.setAttribute("width", "4.5");
    bar1.setAttribute("height", "10.5");
    bar1.setAttribute("rx", "1.5");
    bar1.setAttribute("fill", "currentColor");
    bar1.setAttribute("fill-opacity", "0.55");

    const bar2 = document.createElementNS(NS, "rect");
    bar2.setAttribute("x", "10");
    bar2.setAttribute("y", "7");
    bar2.setAttribute("width", "4.5");
    bar2.setAttribute("height", "16.5");
    bar2.setAttribute("rx", "1.5");
    bar2.setAttribute("fill", "currentColor");

    const bar3 = document.createElementNS(NS, "rect");
    bar3.setAttribute("x", "16.5");
    bar3.setAttribute("y", "15.5");
    bar3.setAttribute("width", "4.5");
    bar3.setAttribute("height", "8");
    bar3.setAttribute("rx", "1.5");
    bar3.setAttribute("fill", "currentColor");
    bar3.setAttribute("fill-opacity", "0.72");

    const plusV = document.createElementNS(NS, "path");
    plusV.setAttribute("d", "M22 4V11M18.5 7.5H25.5");
    plusV.setAttribute("stroke", "currentColor");
    plusV.setAttribute("stroke-width", "2.2");
    plusV.setAttribute("stroke-linecap", "round");

    svg.append(bar1, bar2, bar3, plusV);
    return svg;
  }

  function renderBrand({ href = "/problemset", title = "CF+ Problemset" } = {}) {
    return h(
      "a",
      { href, class: "cfp-brand", title },
      h("span", { class: "cfp-brand-mark" }, createBrandMarkSvg()),
      h(
        "span",
        { class: "cfp-brand-word" },
        h("span", { class: "cfp-brand-name" }, "CF"),
        h("span", { class: "cfp-brand-plus-badge" }, "+")
      )
    );
  }

  function renderCfNavMenu({ contestUrl = "" } = {}) {
    let open = false;
    const pop = h("div", { class: "cfp-navmenu-pop", hidden: true });

    const items = [
      { label: "Problemset Explorer", href: "/problemset", badge: "CF+" },
      { label: "Contests List", href: "/contests", badge: "CF" },
      { label: "Submissions Status", href: "/problemset/status", badge: "CF+" },
      contestUrl ? { label: "Contest Dashboard", href: contestUrl, badge: "CF+" } : null,
      contestUrl ? { label: "Contest Standings", href: `${contestUrl}/standings`, badge: "CF" } : null,
      contestUrl ? { label: "My Contest Submissions", href: `${contestUrl}/my`, badge: "CF+" } : null,
      { sep: true },
      { label: "Gym Contests", href: "/gyms", badge: "CF" },
      { label: "CF Edu Courses", href: "/edu/courses", badge: "CF" },
      { label: "Ratings", href: "/ratings", badge: "CF" },
      { label: "CF Account Settings", href: "/settings/general", badge: "CF" },
      { label: "Codeforces Home", href: "/", badge: "CF" },
    ].filter(Boolean);

    const closeMenu = () => {
      open = false;
      pop.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    };

    pop.replaceChildren(
      ...items.map((it) =>
        it.sep
          ? h("div", { class: "cfp-navmenu-sep" })
          : h(
              "a",
              {
                href: it.href,
                class: "cfp-navmenu-item",
                onClick: () => closeMenu(),
              },
              h("span", {}, it.label),
              h("span", { class: `cfp-navmenu-badge ${it.badge === "CF+" ? "is-cfp" : ""}` }, it.badge)
            )
      )
    );

    const btn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-ghost cfp-navmenu-btn",
        title: "Navigate to Contests, Settings & Codeforces pages",
        "aria-expanded": "false",
        onClick: (e) => {
          e.stopPropagation();
          if (!pop.parentNode) document.body.appendChild(pop);
          open = !open;
          if (open) {
            const rect = btn.getBoundingClientRect();
            const left = Math.min(rect.left, Math.max(8, window.innerWidth - 246));
            pop.style.top = `${Math.round(rect.bottom + 6)}px`;
            pop.style.left = `${Math.round(left)}px`;
          }
          pop.hidden = !open;
          btn.setAttribute("aria-expanded", String(open));
        },
      },
      "CF Pages",
      icon("chevronDown", 12)
    );

    const wrap = h("div", { class: "cfp-navmenu" }, btn);
    document.addEventListener("click", (e) => {
      if (open && !wrap.contains(e.target) && !pop.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && open) closeMenu();
    });
    window.addEventListener("resize", () => {
      if (open) closeMenu();
    });
    return wrap;
  }

  function mountCfBackDock() {
    if (sessionStorage.getItem("cfp:hideBackDock") === "1") return;
    if (document.getElementById("cfp-backdock")) return;

    let lastProb = null;
    try {
      const raw = localStorage.getItem("cfp:lastProblem");
      if (raw) lastProb = JSON.parse(raw);
    } catch {
      // ignore
    }

    const dock = h(
      "div",
      { id: "cfp-backdock", class: "cfp-backdock" },
      h("span", { class: "cfp-brand-mark", style: { width: "24px", height: "24px" } }, createBrandMarkSvg()),
      lastProb?.url
        ? h(
            "a",
            {
              href: lastProb.url,
              class: "cfp-backdock-btn is-primary",
              title: `Resume solving ${lastProb.title || lastProb.key || "problem"} in CF+ IDE`,
            },
            `Resume ${lastProb.key || "Problem"}`
          )
        : null,
      h(
        "a",
        {
          href: "/problemset",
          class: `cfp-backdock-btn ${lastProb?.url ? "" : "is-primary"}`,
          title: "Open CF+ Problemset Explorer",
        },
        "Problemset"
      ),
      h(
        "button",
        {
          type: "button",
          class: "cfp-backdock-close",
          title: "Hide quick return bar",
          onClick: () => {
            sessionStorage.setItem("cfp:hideBackDock", "1");
            dock.remove();
          },
        },
        "✕"
      )
    );
    document.body.appendChild(dock);
  }

  CF.ui = {
    h,
    icon,
    formatVerdict,
    formatDuration,
    copyText,
    renderRatingChip,
    renderBrand,
    renderCfNavMenu,
    mountCfBackDock,
    buildLineDiff,
    openBookmarksModal,
    openDailyMixModal,
    openSubmissionCodeModal,
    openSettingsModal,
    openSnippetsModal,
  };
})();
