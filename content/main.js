"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  async function init() {
    const route = CF.parseRoute(location.pathname);
    const root = document.documentElement;

    let settings = await CF.storage.getSettings();
    const applyTheme = (theme) => {
      settings.theme = theme;
      root.dataset.cfplusTheme = theme;
      root.style.colorScheme = theme === "espresso" ? "only dark" : "only light";
      try {
        localStorage.setItem("cfplusTheme", theme);
      } catch {
        // ignore
      }
    };

    if (!route) {
      root.classList.remove("cfplus-pending");
      root.dataset.cfplusTheme = settings.theme;
      CF.ui.mountCfBackDock();
      return;
    }

    // Route: Contest/Problemset Submissions Debugger
    if (route.kind === "submissions") {
      const parsedSubs = CF.parseSubmissionsPage(document);
      if (!parsedSubs) {
        root.classList.remove("cfplus-pending");
        return;
      }
      await CF.renderSubmissionsView({ route, parsed: parsedSubs, settings, applyTheme });
      return;
    }

    // Route: Problemset Explorer
    if (route.kind === "problemset") {
      const meta = CF.parseProblemsetMeta(document);
      if (!meta) {
        root.classList.remove("cfplus-pending");
        return;
      }
      await CF.renderProblemsetView({ route, meta, settings, applyTheme });
      return;
    }

    // Route: Contest Problems Dashboard
    if (route.kind === "contest") {
      const parsedContest = CF.parseContestPage(document, route);
      if (!parsedContest) {
        root.classList.remove("cfplus-pending");
        return;
      }
      await CF.renderContestView({ route, parsed: parsedContest, settings, applyTheme });
      return;
    }

    // Route: Split-Pane Problem IDE
    const parsed = CF.parseProblemPage(document, route);
    if (!parsed) {
      root.classList.remove("cfplus-pending");
      return;
    }

    const {
      h,
      icon,
      formatVerdict,
      formatDuration,
      copyText,
      renderRatingChip,
      renderBrand,
      renderCfNavMenu,
      buildLineDiff,
      openBookmarksModal,
      openSubmissionCodeModal,
      openSettingsModal,
      openSnippetsModal,
    } = CF.ui;

    try {
      localStorage.setItem(
        "cfp:lastProblem",
        JSON.stringify({
          url: location.pathname,
          key: `${route.contestId}${route.index}`,
          title: parsed.title,
        })
      );
    } catch {
      // ignore
    }

    let bookmarks = await CF.storage.getBookmarks();
    const customTests = await CF.storage.getCustomTests(route.problemKey);
    const savedNotes = await CF.storage.getNotes(route.problemKey);
    let savedHighlights = await CF.storage.getHighlights(route.problemKey);

    let currentLangId = settings.preferredLang || "cpp";
    let currentOption = settings.preferredOption || CF.getLanguage(currentLangId).defaultOption;
    let currentCode = "";
    let editorReady = false;
    let draftSaveTimer = null;
    let isRunning = false;
    let isSubmitting = false;
    let activeLeftTab = "statement";
    let activeDockTab = "examples";
    let selectedCaseIndex = 0;
    let lastReport = null;
    let customInputVal = parsed.samples[0]?.input || "";
    let customExpectedVal = parsed.samples[0]?.expected || "";
    let customReport = null;
    let submitStatus = null;
    let splitMultiTestMode = false;
    let splitLinesOverride = 0;
    let subcaseReports = new Map();
    let submissionsSubTab = "mine"; // "mine" | "ac"
    let acceptedSubmissions = null;
    let editorialState = { loading: false, loaded: false, data: null, error: "" };
    let cfSubmitMeta = parsed.cfLangOptions.length
      ? { langOptions: parsed.cfLangOptions, csrfToken: parsed.csrfToken }
      : null;
    let cfCustomTestMeta = null;
    let userSubmissions = [];
    let contestProblems = [];
    let tagsRevealed = !settings.hideTags;
    let pollController = null;

    const allCases = () => [
      ...parsed.samples,
      ...customTests.map((c, idx) => ({
        id: c.id || `custom-${idx}`,
        name: c.name || `Custom ${idx + 1}`,
        isSample: false,
        customIdx: idx,
        input: c.input || "",
        expected: c.expected ?? "",
      })),
    ];

    async function getStarterCode(langId) {
      const customTpl = await CF.storage.getTemplate(langId);
      if (customTpl !== null) return customTpl;
      return CF.getLanguage(langId).defaultTemplate;
    }

    async function loadCodeForLanguage(langId) {
      const draft = await CF.storage.getDraft(route.problemKey, langId);
      if (draft && typeof draft.code === "string") {
        return { code: draft.code, fromDraft: true };
      }
      return { code: await getStarterCode(langId), fromDraft: false };
    }

    const initialLoad = await loadCodeForLanguage(currentLangId);
    currentCode = initialLoad.code;

    const syncThemeEverywhere = (theme) => {
      applyTheme(theme);
      if (editorReady) {
        postToEditor({ type: "setTheme", theme });
      }
    };
    syncThemeEverywhere(settings.theme);
    root.classList.remove("cfplus-pending");
    root.classList.add("cfplus-on");

    // --- Editor Iframe & PostMessage Bridge ---
    const editorUrl = chrome.runtime.getURL("editor/editor.html");
    const editorOrigin = new URL(editorUrl).origin;
    const editorFrame = h("iframe", {
      src: editorUrl,
      class: "cfp-editor-frame",
      title: "CF+ Code Editor",
      allow: "clipboard-read; clipboard-write",
    });

    const pendingReqs = new Map();
    let reqSeq = 0;

    function postToEditor(msg) {
      editorFrame.contentWindow?.postMessage(msg, editorOrigin);
    }

    function pushEditorOptions(s) {
      if (!editorReady) return;
      postToEditor({
        type: "setOptions",
        options: {
          theme: s.theme,
          fontSize: s.fontSize,
          tabSize: s.tabSize,
          lineNumbers: s.lineNumbers,
          wordWrap: s.wordWrap,
          minimap: s.minimap,
          vimMode: s.vimMode,
        },
      });
    }

    function getEditorCode() {
      if (!editorReady) return Promise.resolve(currentCode);
      const reqId = ++reqSeq;
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          pendingReqs.delete(reqId);
          resolve(currentCode);
        }, 600);
        pendingReqs.set(reqId, (data) => {
          clearTimeout(timer);
          if (typeof data.code === "string") currentCode = data.code;
          resolve(currentCode);
        });
        postToEditor({ type: "getCode", reqId });
      });
    }

    function runViaEditor(runPayload, onStatus) {
      if (!editorReady) {
        return Promise.resolve({
          supported: false,
          compiled: false,
          diagnostics: "Editor is still loading...",
          cases: [],
        });
      }
      const reqId = ++reqSeq;
      return new Promise((resolve) => {
        pendingReqs.set(reqId, { resolve, onStatus });
        postToEditor({ type: "run", reqId, run: runPayload });
      });
    }

    const vimBadgeEl = h("span", { class: "cfp-vim-pill", hidden: !settings.vimMode }, "VIM: NORMAL");

    window.addEventListener("message", (ev) => {
      if (ev.origin !== editorOrigin || ev.source !== editorFrame.contentWindow) return;
      const d = ev.data;
      if (!d || typeof d !== "object") return;

      if (d.type === "ready") {
        editorReady = true;
        const lang = CF.getLanguage(currentLangId);
        postToEditor({
          type: "init",
          code: currentCode,
          language: lang.monacoLang,
          theme: settings.theme,
          options: {
            theme: settings.theme,
            fontSize: settings.fontSize,
            tabSize: settings.tabSize,
            lineNumbers: settings.lineNumbers,
            wordWrap: settings.wordWrap,
            minimap: settings.minimap,
            vimMode: settings.vimMode,
          },
        });
        return;
      }
      if (d.type === "vimState") {
        vimBadgeEl.hidden = !d.enabled;
        vimBadgeEl.textContent = d.pending ? `VIM: ${d.mode} (${d.pending})` : `VIM: ${d.mode}`;
        return;
      }
      if (d.type === "change") {
        currentCode = d.code ?? "";
        draftNoteEl.textContent = "Saving...";
        clearTimeout(draftSaveTimer);
        draftSaveTimer = setTimeout(async () => {
          await CF.storage.saveDraft(route.problemKey, currentLangId, currentCode);
          draftNoteEl.textContent = "Saved locally";
        }, 350);
        return;
      }
      if (d.type === "cursor") {
        cursorPosEl.textContent = `Ln ${d.line}, Col ${d.col}`;
        return;
      }
      if (d.type === "runShortcut") {
        if (activeDockTab === "custom") void handleRunCustom();
        else void handleRunExamples();
        return;
      }
      if (d.type === "submitShortcut") {
        void handleSubmit();
        return;
      }
      if (d.type === "code") {
        const cb = pendingReqs.get(d.reqId);
        if (typeof cb === "function") {
          pendingReqs.delete(d.reqId);
          cb(d);
        }
        return;
      }
      if (d.type === "runStatus") {
        const entry = pendingReqs.get(d.reqId);
        if (entry && typeof entry.onStatus === "function") {
          entry.onStatus(d.text);
        }
        return;
      }
      if (d.type === "runResult") {
        const entry = pendingReqs.get(d.reqId);
        if (entry && typeof entry.resolve === "function") {
          pendingReqs.delete(d.reqId);
          entry.resolve(d.report);
        }
      }
    });

    // --- Topbar Controls ---
    const switcherEl = h("div", { class: "cfp-switcher cfp-hide-on-focus", hidden: true });
    const rankPillEl = h("span", {
      class: "cfp-rank-pill cfp-hide-on-focus",
      hidden: true,
      title: "Your current contest standing",
    });
    const statusPillEl = h("span", { class: "cfp-chip", hidden: true });

    let timerRunning = false;
    let elapsedSec = 0;
    let timerInterval = null;
    const timerDisplay = h("span", {}, "00:00");
    const timerToggleBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-timer-btn",
        title: "Start / Pause practice timer",
        onClick: () => {
          timerRunning = !timerRunning;
          timerToggleBtn.textContent = timerRunning ? "Pause" : "Start";
          if (timerRunning) {
            timerInterval = setInterval(() => {
              elapsedSec++;
              timerDisplay.textContent = formatDuration(elapsedSec);
            }, 1000);
          } else {
            clearInterval(timerInterval);
          }
        },
      },
      "Start"
    );
    const timerResetBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-timer-btn",
        title: "Reset timer",
        onClick: () => {
          timerRunning = false;
          clearInterval(timerInterval);
          elapsedSec = 0;
          timerDisplay.textContent = "00:00";
          timerToggleBtn.textContent = "Start";
        },
      },
      "Reset"
    );
    const timerWidget = h("div", { class: "cfp-timer" }, timerDisplay, timerToggleBtn, timerResetBtn);

    if (parsed.countdownEl) {
      const cfCountdownText = h("span", { class: "cfp-chip cfp-mono", title: parsed.contestPhase || "Contest countdown" });
      const syncCountdown = () => {
        const t = (parsed.countdownEl.textContent || "").trim();
        if (t) {
          cfCountdownText.textContent = `${parsed.contestPhase ? parsed.contestPhase + " · " : ""}${t}`;
        }
      };
      syncCountdown();
      setInterval(syncCountdown, 1000);
      timerWidget.replaceWith(cfCountdownText);
    }

    let isBookmarked = Boolean(bookmarks[route.problemKey]);
    const bookmarkBtn = h(
      "button",
      {
        type: "button",
        class: `cfp-iconbtn ${isBookmarked ? "is-active" : ""}`,
        title: "Bookmark problem",
        onClick: async () => {
          isBookmarked = await CF.storage.toggleBookmark(route.problemKey, {
            title: parsed.title,
            url: location.pathname,
            rating: parsed.rating,
          });
          bookmarks = await CF.storage.getBookmarks();
          bookmarkBtn.classList.toggle("is-active", isBookmarked);
        },
      },
      icon("star", 15)
    );

    const bookmarksDrawerBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-iconbtn cfp-hide-on-focus",
        title: "Open Saved Bookmarks",
        onClick: () =>
          openBookmarksModal({
            onRemoved: async (removedKey) => {
              bookmarks = await CF.storage.getBookmarks();
              if (removedKey === route.problemKey) {
                isBookmarked = false;
                bookmarkBtn.classList.remove("is-active");
              }
            },
          }),
      },
      icon("bookmark", 15)
    );

    const spoilerBtn = h(
      "button",
      {
        type: "button",
        class: `cfp-iconbtn ${settings.hideTags ? "is-active" : ""}`,
        title: settings.hideTags ? "Spoilers Hidden (click to show tags & rating)" : "Hide Spoilers (tags & rating)",
        onClick: async () => {
          const next = !settings.hideTags;
          settings = await CF.storage.saveSettings({ hideTags: next });
          tagsRevealed = !next;
          spoilerBtn.classList.toggle("is-active", next);
          spoilerBtn.title = next ? "Spoilers Hidden (click to show tags & rating)" : "Hide Spoilers (tags & rating)";
          renderProblemHeaderChips();
          renderInfoTab();
        },
      },
      icon("eyeOff", 15)
    );

    const focusBtn = h(
      "button",
      {
        type: "button",
        class: `cfp-iconbtn ${settings.focusMode ? "is-active" : ""}`,
        title: "Focus Mode (hide topbar distractions)",
        onClick: async () => {
          const next = !settings.focusMode;
          settings = await CF.storage.saveSettings({ focusMode: next });
          appEl.dataset.focus = String(next);
          focusBtn.classList.toggle("is-active", next);
        },
      },
      icon("focus", 15)
    );

    const getThemeMeta = (id) => CF.THEMES.find((t) => t.id === id) || CF.THEMES[0];
    const themeSwatch = h("span", {
      class: "cfp-theme-swatch",
      style: { background: getThemeMeta(settings.theme).swatch },
    });
    const themeLabel = h("span", {}, getThemeMeta(settings.theme).label);
    const updateThemeBtn = (themeId) => {
      const m = getThemeMeta(themeId);
      themeSwatch.style.background = m.swatch;
      themeLabel.textContent = m.label;
    };

    const themeBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
        title: "Cycle color shade (see Settings for all 6 shades)",
        onClick: async () => {
          const idx = CF.THEMES.findIndex((t) => t.id === settings.theme);
          const next = CF.THEMES[(idx + 1) % CF.THEMES.length].id;
          settings = await CF.storage.saveSettings({ theme: next });
          syncThemeEverywhere(next);
          updateThemeBtn(next);
        },
      },
      themeSwatch,
      themeLabel
    );

    const settingsBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-iconbtn",
        title: "Preferences, Vim Mode & Backup",
        onClick: () =>
          openSettingsModal({
            settings,
            onApply: (next) => {
              settings = next;
              syncThemeEverywhere(next.theme);
              pushEditorOptions(next);
              updateThemeBtn(next.theme);
            },
          }),
      },
      icon("settings", 15)
    );

    const topbar = h(
      "header",
      { class: "cfp-topbar" },
      renderBrand({ href: "/problemset", title: "Open CF+ Problemset" }),
      renderCfNavMenu({ contestUrl: route.contestUrl }),
      h("span", { class: "cfp-vsep cfp-hide-on-focus" }),
      h(
        "nav",
        { class: "cfp-crumbs cfp-hide-on-focus" },
        h("a", { href: route.contestUrl }, parsed.contestName),
        h("span", {}, "/"),
        h("span", { class: "cfp-crumb-title" }, parsed.title)
      ),
      switcherEl,
      rankPillEl,
      h("span", { class: "cfp-spacer" }),
      parsed.countdownEl ? h("span") : timerWidget,
      bookmarkBtn,
      bookmarksDrawerBtn,
      spoilerBtn,
      focusBtn,
      themeBtn,
      settingsBtn,
      parsed.loggedIn
        ? h(
            "a",
            {
              href: parsed.profileUrl || `/profile/${encodeURIComponent(parsed.handle)}`,
              class: "cfp-chip cfp-hide-on-focus",
              title: "Open Codeforces Profile",
            },
            h("span", { class: "cfp-link-text" }, parsed.handle)
          )
        : h(
            "a",
            { href: "/enter", class: "cfp-btn cfp-btn-sm cfp-btn-secondary" },
            "Log in"
          )
    );

    // --- Left Pane: Statement / Submissions / Notes / Info ---
    const statementBodyEl = h("div", { class: "cfp-statement-body" });
    statementBodyEl.appendChild(parsed.statementEl);

    function clearHighlightMarks() {
      for (const mark of statementBodyEl.querySelectorAll("mark.cfp-highlight-mark")) {
        const parent = mark.parentNode;
        if (!parent) continue;
        parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
        parent.normalize();
      }
    }

    function applyStatementHighlights() {
      clearHighlightMarks();
      const phrases = (savedHighlights || []).filter((s) => typeof s === "string" && s.length >= 2);
      if (!phrases.length) return;
      const walker = document.createTreeWalker(statementBodyEl, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (p.closest(".MathJax, .mjx-container, script, style, pre, code, mark.cfp-highlight-mark, .sample-test")) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const textNodes = [];
      let curNode;
      while ((curNode = walker.nextNode())) textNodes.push(curNode);

      for (const node of textNodes) {
        const text = node.nodeValue;
        let matchIdx = -1;
        let matchLen = 0;
        for (const ph of phrases) {
          const idx = text.indexOf(ph);
          if (idx !== -1 && (matchIdx === -1 || idx < matchIdx)) {
            matchIdx = idx;
            matchLen = ph.length;
          }
        }
        if (matchIdx === -1) continue;
        const before = text.slice(0, matchIdx);
        const mid = text.slice(matchIdx, matchIdx + matchLen);
        const after = text.slice(matchIdx + matchLen);
        const frag = document.createDocumentFragment();
        if (before) frag.appendChild(document.createTextNode(before));
        const mark = document.createElement("mark");
        mark.className = "cfp-highlight-mark";
        mark.textContent = mid;
        frag.appendChild(mark);
        if (after) frag.appendChild(document.createTextNode(after));
        node.parentNode?.replaceChild(frag, node);
      }
    }
    applyStatementHighlights();

    for (const copier of statementBodyEl.querySelectorAll(".input-output-copier")) {
      copier.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const parent = copier.closest(".input, .output");
        const pre = parent?.querySelector("pre");
        if (pre) void copyText(CF.readPreText(pre), copier);
      });
    }

    const statementRawText = parsed.statementEl.textContent || "";
    const detectedModuli = [];
    if (/10\^9\s*\+\s*7|1[,\s]?000[,\s]?000[,\s]?007|1000000007/.test(statementRawText)) {
      detectedModuli.push({ label: "Copy 10⁹+7", value: "1000000007" });
    }
    if (/998[,\s]?244[,\s]?353|998244353/.test(statementRawText)) {
      detectedModuli.push({ label: "Copy 998244353", value: "998244353" });
    }

    const highlightToolsEl = h("div", { class: "cfp-hl-tools" });
    function renderHighlightTools() {
      highlightToolsEl.replaceChildren(
        ...[
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
              title: "Select any text in the statement, then click Highlight",
              onClick: async () => {
                const sel = window.getSelection();
                const raw = (sel?.toString() || "").replace(/\s+/g, " ").trim();
                if (!raw || raw.length < 2) return;
                if (!savedHighlights.includes(raw)) {
                  savedHighlights = [...savedHighlights, raw];
                  await CF.storage.saveHighlights(route.problemKey, savedHighlights);
                  applyStatementHighlights();
                  renderHighlightTools();
                }
                sel?.removeAllRanges();
              },
            },
            "Highlight"
          ),
          savedHighlights.length
            ? h(
                "button",
                {
                  type: "button",
                  class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                  title: "Clear saved statement highlights",
                  onClick: async () => {
                    savedHighlights = [];
                    await CF.storage.saveHighlights(route.problemKey, []);
                    applyStatementHighlights();
                    renderHighlightTools();
                  },
                },
                `Clear (${savedHighlights.length})`
              )
            : null,
        ].filter(Boolean)
      );
    }
    renderHighlightTools();

    const headerChipsEl = h("div", { class: "cfp-chips" });
    function renderProblemHeaderChips() {
      const blurred = settings.hideTags && !tagsRevealed;
      headerChipsEl.replaceChildren(
        ...[
          renderRatingChip(parsed.rating, blurred),
          parsed.timeLimit ? h("span", { class: "cfp-chip" }, `Time: ${parsed.timeLimit}`) : null,
          parsed.memoryLimit ? h("span", { class: "cfp-chip" }, `Memory: ${parsed.memoryLimit}`) : null,
          parsed.inputFile && parsed.inputFile !== "standard input"
            ? h("span", { class: "cfp-chip" }, `In: ${parsed.inputFile}`)
            : null,
          parsed.outputFile && parsed.outputFile !== "standard output"
            ? h("span", { class: "cfp-chip" }, `Out: ${parsed.outputFile}`)
            : null,
          ...detectedModuli.map((mod) =>
            h(
              "button",
              {
                type: "button",
                class: "cfp-chip cfp-chip-btn",
                title: `Copy ${mod.value}`,
                onClick: (e) => void copyText(mod.value, e.currentTarget),
              },
              mod.label
            )
          ),
        ].filter(Boolean)
      );
    }
    renderProblemHeaderChips();

    const statementPanel = h(
      "div",
      {},
      h(
        "div",
        { class: "cfp-task-head" },
        h(
          "div",
          { class: "cfp-task-title-row" },
          h("h1", { class: "cfp-task-title" }, parsed.title),
          statusPillEl
        ),
        headerChipsEl
      ),
      statementBodyEl
    );

    const submissionsPanel = h("div", { hidden: true });
    const editorialPanel = h("div", { hidden: true });
    const notesPanel = h("div", { hidden: true });
    const infoPanel = h("div", { hidden: true });

    let notesSaveTimer = null;
    const notesArea = h("textarea", {
      class: "cfp-notes-area",
      placeholder: "Write problem ideas, edge cases, complexity notes, or observations... (saved automatically locally)",
      onInput: () => {
        clearTimeout(notesSaveTimer);
        notesSaveTimer = setTimeout(() => {
          void CF.storage.saveNotes(route.problemKey, notesArea.value);
        }, 300);
      },
    });
    notesArea.value = savedNotes;
    notesPanel.append(
      h(
        "div",
        { style: { marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" } },
        h("strong", {}, "Personal Problem Notes"),
        h("span", { class: "cfp-muted" }, "Stored locally in browser")
      ),
      notesArea
    );

    async function renderSubmissionsTab() {
      submissionsPanel.replaceChildren();
      const modeSeg = h(
        "div",
        { class: "cfp-seg" },
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(submissionsSubTab === "mine"),
            onClick: () => {
              submissionsSubTab = "mine";
              void renderSubmissionsTab();
            },
          },
          "My Submissions"
        ),
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(submissionsSubTab === "ac"),
            onClick: () => {
              submissionsSubTab = "ac";
              void renderSubmissionsTab();
            },
          },
          "Accepted Solutions"
        )
      );

      const head = h(
        "div",
        { style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" } },
        modeSeg,
        h(
          "div",
          { style: { display: "flex", gap: "8px" } },
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
              onClick: () => {
                if (submissionsSubTab === "ac") acceptedSubmissions = null;
                void refreshProblemData(true);
                if (submissionsSubTab === "ac") void renderSubmissionsTab();
              },
            },
            "Refresh"
          ),
          h(
            "a",
            { href: route.statusUrl, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" },
            "Open on CF",
            icon("external", 12)
          )
        )
      );
      submissionsPanel.appendChild(head);

      if (submissionsSubTab === "ac") {
        if (route.mode === "gym") {
          submissionsPanel.appendChild(
            h("div", { class: "cfp-banner" }, "Public accepted submissions lookup is not available for Gym problems.")
          );
          return;
        }
        if (acceptedSubmissions === null) {
          submissionsPanel.appendChild(h("div", { class: "cfp-muted" }, "Loading recent accepted solutions..."));
          acceptedSubmissions = await CF.api.getRecentAcceptedForProblem(route.contestId, route.index);
          if (activeLeftTab === "submissions" && submissionsSubTab === "ac") {
            void renderSubmissionsTab();
          }
          return;
        }
        if (!acceptedSubmissions.length) {
          submissionsPanel.appendChild(
            h("div", { class: "cfp-banner" }, "No recent accepted solutions found (or contest is currently private).")
          );
          return;
        }
        const list = h("div", { class: "cfp-subs-list" });
        for (const s of acceptedSubmissions) {
          const author = s.author?.members?.[0]?.handle || "Unknown";
          list.appendChild(
            h(
              "div",
              { class: "cfp-sub-row" },
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", minWidth: "0" } },
                h("strong", {}, author),
                h("span", { class: "cfp-muted" }, s.programmingLanguage || "")
              ),
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px" } },
                h("span", { class: "cfp-mono cfp-muted" }, `${s.timeConsumedMillis ?? 0} ms`),
                h(
                  "button",
                  {
                    type: "button",
                    class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                    onClick: () =>
                      void openSubmissionCodeModal({
                        contestId: route.contestId,
                        submission: s,
                        onLoadCode: (code) => void loadCodeIntoEditor(code),
                        onCopyToCustom: (inp, exp) => copyToCustomInput(inp, exp),
                      }),
                  },
                  "View Code"
                )
              )
            )
          );
        }
        submissionsPanel.appendChild(list);
        return;
      }

      if (!parsed.loggedIn) {
        submissionsPanel.appendChild(
          h("div", { class: "cfp-banner" }, "Log in on Codeforces to view and track your submissions here.")
        );
        return;
      }

      if (!userSubmissions.length) {
        submissionsPanel.appendChild(
          h("div", { class: "cfp-banner" }, "No recent submissions found for this problem.")
        );
        return;
      }

      const list = h("div", { class: "cfp-subs-list" });
      for (const s of userSubmissions) {
        const v = formatVerdict(s);
        list.appendChild(
          h(
            "div",
            { class: "cfp-sub-row" },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              h("span", { class: `cfp-verdict-badge ${v.cls}` }, v.text),
              h("span", { class: "cfp-muted" }, s.programmingLanguage || "")
            ),
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              h(
                "span",
                { class: "cfp-mono cfp-muted" },
                `${s.timeConsumedMillis ?? 0} ms · ${Math.round((s.memoryConsumedBytes ?? 0) / 1024)} KB`
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                  onClick: () =>
                    void openSubmissionCodeModal({
                      contestId: s.contestId,
                      submission: s,
                      onLoadCode: (code) => void loadCodeIntoEditor(code),
                      onCopyToCustom: (inp, exp) => copyToCustomInput(inp, exp),
                    }),
                },
                "View"
              )
            )
          )
        );
      }
      submissionsPanel.appendChild(list);
    }

    async function loadEditorial(tutorialHref) {
      editorialState = { loading: true, loaded: false, data: null, error: "" };
      renderEditorialTab();
      try {
        const data = await CF.api.fetchEditorialSection({
          tutorialUrl: tutorialHref,
          contestId: route.contestId,
          index: route.index,
          title: parsed.title,
        });
        editorialState = { loading: false, loaded: true, data, error: "" };
      } catch (err) {
        editorialState = { loading: false, loaded: true, data: null, error: err.message || "Failed to load editorial" };
      }
      renderEditorialTab();
      window.dispatchEvent(new CustomEvent("cfplus:request-typeset"));
    }

    function renderEditorialTab() {
      editorialPanel.replaceChildren();
      const tutLink = parsed.materials.find((m) => /tutorial|editorial/i.test(m.label));
      const urlInp = h("input", {
        type: "url",
        class: "cfp-input",
        placeholder: "Paste Codeforces blog/editorial URL (e.g. /blog/entry/...)...",
        value: tutLink?.href || "",
      });

      const controls = h(
        "div",
        { style: { display: "flex", gap: "8px", marginBottom: "12px", alignItems: "center" } },
        urlInp,
        h(
          "button",
          {
            type: "button",
            class: "cfp-btn cfp-btn-sm cfp-btn-primary",
            disabled: editorialState.loading,
            onClick: () => {
              if (urlInp.value.trim()) void loadEditorial(urlInp.value.trim());
            },
          },
          editorialState.loading ? "Loading..." : "Load"
        )
      );

      editorialPanel.appendChild(controls);

      if (!editorialState.loaded && !editorialState.loading) {
        if (tutLink) {
          void loadEditorial(tutLink.href);
          return;
        }
        const searchUrl = `https://codeforces.com/search?query=${encodeURIComponent(parsed.contestName + " tutorial")}`;
        editorialPanel.appendChild(
          h(
            "div",
            { class: "cfp-banner" },
            "No tutorial link was listed in this problem's sidebar. ",
            h("a", { href: searchUrl, target: "_blank", style: { textDecoration: "underline", fontWeight: "600" } }, "Search Codeforces for Editorial ↗"),
            " or paste a tutorial blog URL above."
          )
        );
        return;
      }

      if (editorialState.loading) {
        editorialPanel.appendChild(h("div", { class: "cfp-muted" }, "Fetching editorial & wrapping spoilers..."));
        return;
      }

      if (editorialState.error) {
        editorialPanel.appendChild(h("div", { class: "cfp-banner is-error" }, editorialState.error));
        return;
      }

      const d = editorialState.data;
      if (!d || !d.found) {
        editorialPanel.appendChild(h("div", { class: "cfp-banner is-warn" }, "Could not parse editorial content from that blog post."));
        return;
      }

      const headerBar = h(
        "div",
        { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" } },
        h("span", { class: "cfp-muted" }, d.matchedSection ? `Showing section for ${route.index}` : "Showing full blog post"),
        h("a", { href: d.url, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, "Open Blog", icon("external", 12))
      );

      const bodyDiv = h("div", { class: "cfp-editorial-body cfp-statement-body" });
      bodyDiv.innerHTML = d.html;
      editorialPanel.append(headerBar, bodyDiv);
    }

    function renderInfoTab() {
      infoPanel.replaceChildren();
      const blurred = settings.hideTags && !tagsRevealed;
      const revealNotice = blurred
        ? h(
            "div",
            { class: "cfp-banner is-warn", style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
            h("span", {}, "Spoiler-Free mode is active. Rating and tags are hidden."),
            h(
              "button",
              {
                type: "button",
                class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                onClick: () => {
                  tagsRevealed = true;
                  renderProblemHeaderChips();
                  renderInfoTab();
                },
              },
              "Reveal Spoilers"
            )
          )
        : null;

      const tagsRow = h(
        "div",
        { class: "cfp-chips", style: { marginTop: "8px" } },
        renderRatingChip(parsed.rating, blurred),
        ...parsed.tags.map((t) =>
          h("span", { class: `cfp-chip ${blurred ? "is-blurred" : ""}` }, t)
        ),
        parsed.rating === null && !parsed.tags.length && h("span", { class: "cfp-muted" }, "No tags visible for this problem.")
      );

      const materialsBox = h("div", { style: { marginTop: "20px" } }, h("strong", {}, "Contest Materials & Links"));
      const linksList = h("div", { class: "cfp-chips", style: { marginTop: "8px" } });
      for (const m of parsed.materials) {
        linksList.appendChild(
          h("a", { href: m.href, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-secondary" }, m.label, icon("external", 12))
        );
      }
      for (const ct of parsed.contestTabs) {
        if (/status|problems|my/i.test(ct.label)) {
          linksList.appendChild(
            h("a", { href: ct.href, class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, ct.label)
          );
        }
      }
      materialsBox.appendChild(linksList);

      infoPanel.append(
        ...[
          revealNotice,
          h("strong", {}, "Difficulty & Problem Tags"),
          tagsRow,
          materialsBox,
        ].filter(Boolean)
      );
    }

    const leftTabs = [
      { id: "statement", label: "Statement", el: statementPanel },
      { id: "editorial", label: "Editorial", el: editorialPanel },
      { id: "submissions", label: "Submissions", el: submissionsPanel },
      { id: "notes", label: "Notes", el: notesPanel },
      { id: "info", label: "Tags & Info", el: infoPanel },
    ];
    const leftTabButtons = new Map();
    const switchLeftTab = (id) => {
      activeLeftTab = id;
      for (const t of leftTabs) {
        const active = t.id === id;
        t.el.hidden = !active;
        leftTabButtons.get(t.id)?.setAttribute("aria-selected", String(active));
      }
      highlightToolsEl.hidden = id !== "statement";
      if (id === "submissions") void renderSubmissionsTab();
      if (id === "editorial") renderEditorialTab();
      if (id === "info") renderInfoTab();
    };

    const leftTabsBar = h(
      "div",
      { class: "cfp-tabs-bar", role: "tablist" },
      ...leftTabs.map((t) => {
        const btn = h(
          "button",
          {
            type: "button",
            class: "cfp-tab",
            role: "tab",
            "aria-selected": String(t.id === activeLeftTab),
            onClick: () => switchLeftTab(t.id),
          },
          t.label
        );
        leftTabButtons.set(t.id, btn);
        return btn;
      }),
      h("span", { class: "cfp-spacer" }),
      highlightToolsEl
    );

    const statementPane = h(
      "section",
      { class: "cfp-pane cfp-statement-pane" },
      leftTabsBar,
      h("div", { class: "cfp-pane-body" }, statementPanel, editorialPanel, submissionsPanel, notesPanel, infoPanel)
    );

    // --- Right Pane: Editor + Dock ---
    const langSelect = h(
      "select",
      { class: "cfp-select", "aria-label": "Language" },
      ...CF.LANGUAGES.map((l) => h("option", { value: l.id }, l.label))
    );
    langSelect.value = currentLangId;

    const optionSelect = h("select", { class: "cfp-select", "aria-label": "Compiler / Standard" });
    const populateOptions = (langId, preferredOpt) => {
      const lang = CF.getLanguage(langId);
      optionSelect.replaceChildren(
        ...lang.options.map((o) => h("option", { value: o.id }, o.label))
      );
      optionSelect.value = lang.options.some((o) => o.id === preferredOpt)
        ? preferredOpt
        : lang.defaultOption;
      currentOption = optionSelect.value;
    };
    populateOptions(currentLangId, currentOption);

    langSelect.addEventListener("change", async () => {
      currentLangId = langSelect.value;
      const lang = CF.getLanguage(currentLangId);
      populateOptions(currentLangId, lang.defaultOption);
      settings = await CF.storage.saveSettings({
        preferredLang: currentLangId,
        preferredOption: currentOption,
      });
      const loaded = await loadCodeForLanguage(currentLangId);
      currentCode = loaded.code;
      draftNoteEl.textContent = loaded.fromDraft ? "Saved locally" : "Template";
      if (editorReady) {
        postToEditor({
          type: "setLanguage",
          language: lang.monacoLang,
          code: currentCode,
        });
      }
      updateRunBtnTitle(currentLangId);
    });

    optionSelect.addEventListener("change", async () => {
      currentOption = optionSelect.value;
      settings = await CF.storage.saveSettings({ preferredOption: currentOption });
    });

    const draftNoteEl = h("span", {}, initialLoad.fromDraft ? "Saved locally" : "Template");
    const cursorPosEl = h("span", {}, "Ln 1, Col 1");

    const tplDialog = h("dialog", { class: "cfp-dialog" });
    const openTemplateDialog = async () => {
      const lang = CF.getLanguage(currentLangId);
      const curTpl = await getStarterCode(currentLangId);
      const ta = h("textarea", {
        class: "cfp-notes-area",
        style: { minHeight: "240px", marginTop: "10px" },
      });
      ta.value = curTpl;
      tplDialog.replaceChildren(
        h(
          "div",
          { class: "cfp-dialog-head" },
          h("strong", {}, `Starter Template (${lang.label})`),
          h("button", { type: "button", class: "cfp-iconbtn", onClick: () => tplDialog.close() }, "✕")
        ),
        h("div", { class: "cfp-muted" }, "Used whenever you open a fresh problem or click Reset."),
        ta,
        h(
          "div",
          { style: { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" } },
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-secondary",
              onClick: () => {
                ta.value = lang.defaultTemplate;
              },
            },
            "Restore Default"
          ),
          h(
            "button",
            {
              type: "button",
              class: "cfp-btn cfp-btn-primary",
              onClick: async () => {
                await CF.storage.saveTemplate(currentLangId, ta.value);
                tplDialog.close();
              },
            },
            "Save Template"
          )
        )
      );
      tplDialog.showModal();
    };

    const snippetsBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
        title: "Insert competitive programming snippet at cursor",
        onClick: () =>
          openSnippetsModal({
            langId: currentLangId,
            onInsert: (snippetCode) => {
              if (editorReady) postToEditor({ type: "insertSnippet", code: snippetCode });
            },
          }),
      },
      icon("code", 13),
      "Snippets"
    );

    const templateBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
        title: "Edit your default starter template for this language",
        onClick: () => void openTemplateDialog(),
      },
      "Template"
    );

    const resetBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
        title: "Reset editor code to your template",
        onClick: async () => {
          if (!confirm("Reset editor contents to your starter template?")) return;
          const tpl = await getStarterCode(currentLangId);
          currentCode = tpl;
          await CF.storage.clearDraft(route.problemKey, currentLangId);
          draftNoteEl.textContent = "Template";
          if (editorReady) postToEditor({ type: "setCode", code: tpl });
        },
      },
      icon("reset", 13),
      "Reset"
    );

    let isExpanded = false;
    const expandBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-iconbtn",
        title: "Expand / restore editor width",
        onClick: () => {
          isExpanded = !isExpanded;
          appEl.dataset.expanded = String(isExpanded);
          expandBtn.classList.toggle("is-active", isExpanded);
        },
      },
      icon("expand", 14)
    );

    const EXT_BY_LANG = {
      cpp: "cpp",
      c: "c",
      python: "py",
      javascript: "js",
      node: "js",
      java: "java",
      kotlin: "kt",
      csharp: "cs",
      rust: "rs",
      go: "go",
      ruby: "rb",
    };

    async function loadCodeIntoEditor(newCode) {
      currentCode = newCode;
      draftNoteEl.textContent = "Loaded";
      await CF.storage.saveDraft(route.problemKey, currentLangId, newCode);
      if (editorReady) postToEditor({ type: "setCode", code: newCode });
    }

    function copyToCustomInput(inputText, expectedText = "") {
      customInputVal = inputText || "";
      customExpectedVal = expectedText || "";
      customReport = null;
      switchDockTab("custom");
    }

    const copyCodeBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-iconbtn",
        title: "Copy editor source code",
        onClick: async (e) => {
          const btn = e.currentTarget;
          const code = await getEditorCode();
          await navigator.clipboard?.writeText?.(code);
          btn.classList.add("is-active");
          setTimeout(() => btn.classList.remove("is-active"), 1000);
        },
      },
      icon("copy", 14)
    );

    const downloadCodeBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-iconbtn",
        title: "Download solution file",
        onClick: async () => {
          const code = await getEditorCode();
          const ext = EXT_BY_LANG[currentLangId] || "txt";
          const safeKey = String(route.problemKey || "solution").replace(/[^a-zA-Z0-9_-]+/g, "_");
          const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${safeKey}.${ext}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        },
      },
      icon("download", 14)
    );

    const dropOverlayEl = h(
      "div",
      { class: "cfp-drop-overlay", hidden: true },
      "Drop local file to load into editor"
    );

    const editorCard = h(
      "div",
      { class: "cfp-editor-card", style: { position: "relative" } },
      h(
        "div",
        { class: "cfp-editor-toolbar" },
        langSelect,
        optionSelect,
        h("span", { class: "cfp-spacer" }),
        copyCodeBtn,
        downloadCodeBtn,
        snippetsBtn,
        templateBtn,
        resetBtn,
        expandBtn
      ),
      editorFrame,
      dropOverlayEl,
      h(
        "div",
        { class: "cfp-statusbar" },
        vimBadgeEl,
        cursorPosEl,
        h("span", {}, `Spaces: ${settings.tabSize || 4}`),
        h("span", { class: "cfp-draft-note" }, h("span", { class: "cfp-dot" }), draftNoteEl),
        h("span", { class: "cfp-spacer" }),
        h("span", {}, "Drop file to load · Ctrl+' Run · Ctrl+Enter Submit")
      )
    );

    editorCard.addEventListener("dragover", (e) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        dropOverlayEl.hidden = false;
      }
    });
    editorCard.addEventListener("dragleave", (e) => {
      if (!editorCard.contains(e.relatedTarget)) {
        dropOverlayEl.hidden = true;
      }
    });
    editorCard.addEventListener("drop", async (e) => {
      e.preventDefault();
      dropOverlayEl.hidden = true;
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      const text = await file.text();
      await loadCodeIntoEditor(text);
    });

    // --- Bottom Dock ---
    const dockBodyEl = h("div", { class: "cfp-dock-body" });
    const runStatusBadge = h("span", { class: "cfp-muted", style: { marginLeft: "6px" } });

    const getRunBtnTitle = (langId) => {
      const lang = CF.getLanguage(langId);
      return lang.localRun === false
        ? "Run selected case via CF Custom Test — not submitted (Ctrl+')"
        : "Run locally via WASM (Ctrl+')";
    };

    const runBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
        title: getRunBtnTitle(currentLangId),
        onClick: () => {
          if (activeDockTab === "custom") void handleRunCustom();
          else void handleRunExamples();
        },
      },
      icon("play", 12),
      "Run"
    );

    const updateRunBtnTitle = (langId) => {
      runBtn.title = getRunBtnTitle(langId);
    };

    const submitBtn = parsed.loggedIn
      ? h(
          "button",
          {
            type: "button",
            class: "cfp-btn cfp-btn-sm cfp-btn-ac",
            title: "Submit directly to Codeforces (Ctrl+Enter)",
            onClick: () => void handleSubmit(),
          },
          icon("upload", 12),
          "Submit"
        )
      : h(
          "a",
          { href: "/enter", class: "cfp-btn cfp-btn-sm cfp-btn-primary" },
          "Log in to Submit"
        );

    let dockCollapsed = Boolean(settings.dockCollapsed);
    const collapseDockBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-iconbtn",
        title: "Collapse / expand bottom dock",
        onClick: async () => {
          dockCollapsed = !dockCollapsed;
          dockEl.classList.toggle("is-collapsed", dockCollapsed);
          collapseDockBtn.replaceChildren(icon(dockCollapsed ? "chevronUp" : "chevronDown", 14));
          settings = await CF.storage.saveSettings({ dockCollapsed });
        },
      },
      icon(dockCollapsed ? "chevronUp" : "chevronDown", 14)
    );

    const dockTabs = [
      { id: "examples", label: "Examples" },
      { id: "custom", label: "Custom" },
      { id: "submit", label: "Verdict" },
    ];
    const dockTabBtns = new Map();

    const switchDockTab = (id) => {
      activeDockTab = id;
      if (dockCollapsed) {
        dockCollapsed = false;
        dockEl.classList.remove("is-collapsed");
        collapseDockBtn.replaceChildren(icon("chevronDown", 14));
      }
      for (const t of dockTabs) {
        dockTabBtns.get(t.id)?.setAttribute("aria-selected", String(t.id === id));
      }
      renderDockBody();
    };

    const dockHead = h(
      "div",
      { class: "cfp-dock-head" },
      h(
        "div",
        { class: "cfp-tabs-bar", style: { borderBottom: "0", padding: "0", flex: "1" }, role: "tablist" },
        ...dockTabs.map((t) => {
          const b = h(
            "button",
            {
              type: "button",
              class: "cfp-tab",
              role: "tab",
              "aria-selected": String(t.id === activeDockTab),
              onClick: () => switchDockTab(t.id),
            },
            t.label
          );
          dockTabBtns.set(t.id, b);
          return b;
        })
      ),
      runStatusBadge,
      runBtn,
      submitBtn,
      collapseDockBtn
    );

    const dockEl = h(
      "section",
      {
        class: `cfp-dock ${dockCollapsed ? "is-collapsed" : ""}`,
        style: { flexBasis: `${settings.dockHeight || 270}px` },
      },
      dockHead,
      dockBodyEl
    );

    function evaluateCaseStatus(caseItem, caseResult) {
      if (!caseResult) return { state: "idle", label: "" };
      if (caseResult.status === "skipped") return { state: "idle", label: "Skipped" };
      if (caseResult.status === "timeout") return { state: "timeout", label: "Time Limit Exceeded" };
      if (caseResult.status !== "ok") return { state: "error", label: "Runtime Error" };
      if (caseItem.expected !== "" && caseItem.expected !== undefined) {
        const cmp = CF.compareOutputs(caseResult.stdout || "", caseItem.expected);
        return cmp.match
          ? { state: "passed", label: "Passed" }
          : { state: "wrong", label: "Wrong Answer", reason: cmp.reason };
      }
      return { state: "ran", label: "Ran" };
    }

    function buildCustomTestBanner(report) {
      const actionUrl = report.actionUrl || "/problemset/customtest";
      return h(
        "div",
        { class: "cfp-banner is-warn", style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } },
        h("span", {}, report.diagnostics || "Could not run via Codeforces Custom Test."),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px" } },
          report.copyAndOpen &&
            h(
              "button",
              {
                type: "button",
                class: "cfp-btn cfp-btn-sm cfp-btn-primary",
                onClick: async () => {
                  const c = await getEditorCode();
                  try {
                    await navigator.clipboard?.writeText?.(c);
                  } catch {
                    // ignore clipboard restrictions
                  }
                  window.open(actionUrl, "_blank", "noopener");
                },
              },
              report.actionLabel || "Copy Code & Open CF Custom Test",
              icon("external", 12)
            ),
          !report.copyAndOpen &&
            h(
              "a",
              { href: actionUrl, target: actionUrl === "/enter" ? "_self" : "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-secondary" },
              report.actionLabel || "CF Custom Test",
              icon("external", 12)
            )
        )
      );
    }

    function renderExamplesView() {
      const cases = allCases();
      if (selectedCaseIndex >= cases.length) selectedCaseIndex = Math.max(0, cases.length - 1);

      const parts = [];
      if (lastReport?.note) {
        parts.push(h("div", { class: "cfp-muted", style: { marginBottom: "8px" } }, lastReport.note));
      }
      if (lastReport && lastReport.supported === false) {
        parts.push(buildCustomTestBanner(lastReport));
      } else if (lastReport && !lastReport.compiled) {
        parts.push(
          h(
            "div",
            { class: "cfp-banner is-error" },
            h("strong", {}, "Compilation / Runtime Error"),
            h("pre", { class: "cfp-pre" }, lastReport.diagnostics || "Unknown error")
          )
        );
      }

      const pillsRow = h("div", { class: "cfp-case-bar" });
      cases.forEach((c, idx) => {
        const res = lastReport?.cases?.[idx];
        const ev = evaluateCaseStatus(c, res);
        const cls =
          ev.state === "passed"
            ? "is-passed"
            : ev.state === "wrong"
              ? "is-wrong"
              : ev.state === "error"
                ? "is-error"
                : ev.state === "timeout"
                  ? "is-timeout"
                  : "";
        pillsRow.appendChild(
          h(
            "button",
            {
              type: "button",
              class: `cfp-pill ${cls}`,
              "aria-pressed": String(idx === selectedCaseIndex),
              onClick: () => {
                selectedCaseIndex = idx;
                splitMultiTestMode = false;
                splitLinesOverride = 0;
                renderDockBody();
              },
            },
            h("span", { class: "cfp-pill-dot" }),
            c.name
          )
        );
      });

      pillsRow.appendChild(
        h(
          "button",
          {
            type: "button",
            class: "cfp-pill is-add",
            onClick: async () => {
              customTests.push({
                id: `custom-${Date.now()}`,
                name: `Custom ${customTests.length + 1}`,
                input: "",
                expected: "",
              });
              await CF.storage.saveCustomTests(route.problemKey, customTests);
              selectedCaseIndex = allCases().length - 1;
              splitMultiTestMode = false;
              splitLinesOverride = 0;
              lastReport = null;
              renderDockBody();
            },
          },
          "+ Add Case"
        )
      );
      parts.push(pillsRow);

      const cur = cases[selectedCaseIndex];
      if (!cur) {
        parts.push(h("div", { class: "cfp-muted" }, "No sample tests found. Click + Add Case to create one."));
        dockBodyEl.replaceChildren(...parts);
        return;
      }

      // Multi-Test-Case (t) Splitter detection
      const splitInfo = CF.splitMultiTestCase(cur.input, cur.expected, splitLinesOverride);
      if (splitInfo.detectedT >= 2) {
        pillsRow.appendChild(
          h(
            "button",
            {
              type: "button",
              class: `cfp-pill ${splitMultiTestMode ? "is-passed" : ""}`,
              "aria-pressed": String(splitMultiTestMode),
              title: splitMultiTestMode
                ? "Exit Split View and return to full sample"
                : "Split multi-test-case input (t) into individual sub-cases",
              onClick: () => {
                splitMultiTestMode = !splitMultiTestMode;
                renderDockBody();
              },
            },
            splitMultiTestMode ? `Split t (${splitInfo.detectedT}) ✕` : `Split t (${splitInfo.detectedT})`
          )
        );
      }

      pillsRow.appendChild(
        h(
          "button",
          {
            type: "button",
            class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
            style: { marginLeft: "auto", height: "26px" },
            title: `Run only ${cur.name}`,
            onClick: () => void handleRunSingleCase(selectedCaseIndex),
          },
          icon("play", 11),
          `Run ${cur.name}`
        )
      );

      if (splitMultiTestMode && splitInfo.detectedT >= 2) {
        const linesSel = h(
          "select",
          { class: "cfp-select" },
          h("option", { value: "0" }, "Lines/case: Auto"),
          h("option", { value: "1" }, "1 line/case"),
          h("option", { value: "2" }, "2 lines/case"),
          h("option", { value: "3" }, "3 lines/case"),
          h("option", { value: "4" }, "4 lines/case")
        );
        linesSel.value = String(splitLinesOverride);
        linesSel.addEventListener("change", () => {
          splitLinesOverride = Number(linesSel.value);
          renderDockBody();
        });

        parts.push(
          h(
            "div",
            { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "8px" } },
            h(
              "button",
              {
                type: "button",
                class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                onClick: () => {
                  splitMultiTestMode = false;
                  renderDockBody();
                },
              },
              `← Back to ${cur.name}`
            ),
            linesSel,
            h("span", { class: "cfp-muted" }, `Detected t = ${splitInfo.detectedT} sub-cases. Run any sub-case individually (prepends t = 1).`)
          )
        );

        if (!splitInfo.canSplit) {
          parts.push(
            h("div", { class: "cfp-banner is-warn" }, "Variable-length sub-cases could not be auto-split. Choose a fixed Lines/case above or run the full sample.")
          );
        } else {
          const listEl = h("div", { class: "cfp-subcase-list" });
          for (const sub of splitInfo.subcases) {
            const subKey = `${cur.id}#${sub.index}`;
            const subRes = subcaseReports.get(subKey);
            const subEv = subRes ? evaluateCaseStatus({ expected: sub.expected }, subRes) : null;
            listEl.appendChild(
              h(
                "div",
                { class: "cfp-subcase-card" },
                h(
                  "div",
                  { class: "cfp-subcase-head" },
                  h(
                    "span",
                    {},
                    `Sub-case #${sub.index}`,
                    subEv ? ` · ${subEv.label}` : ""
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                      style: { height: "22px", padding: "0 8px", fontSize: "11px" },
                      disabled: isRunning,
                      onClick: () => void handleRunSubcase(subKey, sub.singleInput),
                    },
                    icon("play", 10),
                    `Run #${sub.index}`
                  )
                ),
                h(
                  "div",
                  { class: `cfp-sample-grid ${subRes ? "" : "is-two"}`, style: { padding: "8px" } },
                  h("div", { class: "cfp-io-box" }, h("div", { class: "cfp-io-head" }, "Input (t=1)"), h("pre", { class: "cfp-pre" }, sub.singleInput)),
                  h("div", { class: "cfp-io-box" }, h("div", { class: "cfp-io-head" }, "Expected"), h("pre", { class: "cfp-pre" }, sub.expected || "—")),
                  subRes ? buildOutputBox(subEv, subRes, sub.expected) : null
                )
              )
            );
          }
          parts.push(listEl);
          dockBodyEl.replaceChildren(...parts);
          return;
        }
      }

      const res = lastReport?.cases?.[selectedCaseIndex];
      const ev = evaluateCaseStatus(cur, res);

      if (!cur.isSample) {
        const inpTa = h("textarea", {
          class: "cfp-textarea",
          placeholder: "Custom input...",
          onInput: async () => {
            customTests[cur.customIdx].input = inpTa.value;
            await CF.storage.saveCustomTests(route.problemKey, customTests);
          },
        });
        inpTa.value = cur.input;

        const expTa = h("textarea", {
          class: "cfp-textarea",
          placeholder: "Expected output (optional)...",
          onInput: async () => {
            customTests[cur.customIdx].expected = expTa.value;
            await CF.storage.saveCustomTests(route.problemKey, customTests);
          },
        });
        expTa.value = cur.expected;

        const outBox = res ? buildOutputBox(ev, res, cur.expected) : null;
        parts.push(
          h(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", marginBottom: "8px" } },
            h(
              "button",
              {
                type: "button",
                class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                onClick: async () => {
                  customTests.splice(cur.customIdx, 1);
                  await CF.storage.saveCustomTests(route.problemKey, customTests);
                  lastReport = null;
                  selectedCaseIndex = Math.max(0, selectedCaseIndex - 1);
                  renderDockBody();
                },
              },
              "Delete Case"
            )
          ),
          h(
            "div",
            { class: `cfp-sample-grid ${res ? "" : "is-two"}` },
            h("div", { class: "cfp-io-box" }, h("div", { class: "cfp-io-head" }, "Input"), inpTa),
            h("div", { class: "cfp-io-box" }, h("div", { class: "cfp-io-head" }, "Expected"), expTa),
            outBox
          )
        );
      } else {
        const outBox = res ? buildOutputBox(ev, res, cur.expected) : null;
        parts.push(
          h(
            "div",
            { class: `cfp-sample-grid ${res ? "" : "is-two"}` },
            h(
              "div",
              { class: "cfp-io-box" },
              h(
                "div",
                { class: "cfp-io-head" },
                "Input",
                h(
                  "button",
                  {
                    type: "button",
                    class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                    style: { height: "20px", padding: "0 6px" },
                    onClick: (e) => void copyText(cur.input, e.currentTarget),
                  },
                  "Copy"
                )
              ),
              h("pre", { class: "cfp-pre" }, cur.input)
            ),
            h(
              "div",
              { class: "cfp-io-box" },
              h("div", { class: "cfp-io-head" }, "Expected Output"),
              h("pre", { class: "cfp-pre" }, cur.expected)
            ),
            outBox
          )
        );
      }

      dockBodyEl.replaceChildren(...parts);
    }

    function buildOutputBox(ev, res, expectedText = "") {
      const boxCls =
        ev.state === "passed"
          ? "is-passed"
          : ev.state === "wrong"
            ? "is-wrong"
            : ev.state === "error"
              ? "is-error"
              : ev.state === "timeout"
                ? "is-timeout"
                : "";
      const timeTxt = typeof res.runMs === "number" ? `${res.runMs} ms` : "";
      const bodyNode =
        ev.state === "wrong" && expectedText !== ""
          ? buildLineDiff(res.stdout || "", expectedText)
          : h("pre", { class: "cfp-pre" }, res.stdout || (res.error || res.stderr ? "" : "(empty output)"));

      return h(
        "div",
        { class: `cfp-io-box ${boxCls}` },
        h(
          "div",
          { class: "cfp-io-head" },
          h("span", {}, `Your Output · ${ev.label}`),
          h("span", {}, timeTxt)
        ),
        bodyNode,
        ev.reason && h("div", { class: "cfp-muted", style: { padding: "6px 10px", borderTop: "1px dashed var(--cfp-border)" } }, ev.reason),
        (res.error || res.stderr) &&
          h("pre", { class: "cfp-pre", style: { color: "var(--cfp-danger)", borderTop: "1px dashed var(--cfp-border)" } }, [res.error, res.stderr].filter(Boolean).join("\n"))
      );
    }

    function renderCustomView() {
      const ta = h("textarea", {
        class: "cfp-textarea",
        placeholder: "Paste custom test input...",
        onInput: () => {
          customInputVal = ta.value;
        },
      });
      ta.value = customInputVal;

      const expTa = h("textarea", {
        class: "cfp-textarea",
        placeholder: "Optional expected output (for Passed / Wrong Answer check + diff)...",
        onInput: () => {
          customExpectedVal = expTa.value;
          if (customReport?.compiled) renderCustomView();
        },
      });
      expTa.value = customExpectedVal;

      const cRes = customReport?.cases?.[0];
      const hasExpected = customExpectedVal.trim() !== "";
      const outBox = customReport
        ? customReport.supported === false
          ? buildCustomTestBanner(customReport)
          : !customReport.compiled
            ? h(
                "div",
                { class: "cfp-banner is-error" },
                h("strong", {}, "Compilation Error"),
                h("pre", { class: "cfp-pre" }, customReport.diagnostics || "")
              )
            : cRes
              ? buildOutputBox(
                  evaluateCaseStatus({ expected: hasExpected ? customExpectedVal : "" }, cRes),
                  cRes,
                  hasExpected ? customExpectedVal : ""
                )
              : null
        : null;

      dockBodyEl.replaceChildren(
        h(
          "div",
          {
            class: `cfp-sample-grid ${outBox ? "is-three" : "is-two"}`,
          },
          h(
            "div",
            { class: "cfp-io-box" },
            h(
              "div",
              { class: "cfp-io-head" },
              "Custom Stdin",
              h(
                "button",
                {
                  type: "button",
                  class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                  style: { height: "20px", padding: "0 6px" },
                  onClick: async () => {
                    customTests.push({
                      id: `custom-${Date.now()}`,
                      name: `Custom ${customTests.length + 1}`,
                      input: customInputVal,
                      expected: customExpectedVal,
                    });
                    await CF.storage.saveCustomTests(route.problemKey, customTests);
                    selectedCaseIndex = allCases().length - 1;
                    switchDockTab("examples");
                  },
                },
                "+ Save as Case"
              )
            ),
            ta
          ),
          h(
            "div",
            { class: "cfp-io-box" },
            h("div", { class: "cfp-io-head" }, "Expected Output (Optional)"),
            expTa
          ),
          outBox
        )
      );
    }

    function renderSubmitView() {
      if (!submitStatus) {
        dockBodyEl.replaceChildren(
          h(
            "div",
            { class: "cfp-banner" },
            "Click Submit (or press Ctrl+Enter) to submit your current editor code directly to Codeforces and track the live verdict here."
          )
        );
        return;
      }
      const cls =
        submitStatus.kind === "ac"
          ? "is-ac"
          : submitStatus.kind === "error"
            ? "is-error"
            : submitStatus.kind === "warn"
              ? "is-warn"
              : "";
      dockBodyEl.replaceChildren(
        h(
          "div",
          { class: `cfp-banner ${cls}`, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } },
          h("span", {}, submitStatus.text),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "6px" } },
            submitStatus.copyAndOpen &&
              h(
                "button",
                {
                  type: "button",
                  class: "cfp-btn cfp-btn-sm cfp-btn-primary",
                  onClick: async () => {
                    const c = await getEditorCode();
                    try {
                      await navigator.clipboard?.writeText?.(c);
                    } catch {
                      // ignore clipboard restrictions
                    }
                    window.open(submitStatus.url || route.submitUrl, "_blank", "noopener");
                  },
                },
                "Copy Code & Open CF Submit",
                icon("external", 12)
              ),
            submitStatus.url &&
              h(
                "a",
                { href: submitStatus.url, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-secondary" },
                "Open on CF",
                icon("external", 12)
              )
          )
        )
      );
    }

    function renderDockBody() {
      if (activeDockTab === "examples") renderExamplesView();
      else if (activeDockTab === "custom") renderCustomView();
      else if (activeDockTab === "submit") renderSubmitView();
    }

    // --- Execution Handlers ---
    async function runSingleViaCustomTest(code, stdinText, onStatus) {
      const res = await CF.submit.runCustomTest({
        langId: currentLangId,
        option: currentOption,
        code,
        input: stdinText,
        fallbackCsrf: parsed.csrfToken,
        cachedMeta: cfCustomTestMeta,
        onStatus,
      });

      if (res.ok) {
        cfCustomTestMeta = res.meta || cfCustomTestMeta;
        return {
          compiled: res.compiled,
          diagnostics: res.diagnostics || "",
          cases: res.caseResult ? [res.caseResult] : [],
          viaCustomTest: true,
        };
      }

      if (res.error !== "empty_code") cfCustomTestMeta = null;
      const errMessages = {
        empty_code: "Editor is empty. Write some code before running.",
        login_required: "Log in to Codeforces to run this language via CF Custom Test (does not submit).",
        verification_required:
          "Codeforces requested human verification for Custom Test. Open CF Custom Test to verify in a tab, then click Run again.",
        missing_csrf: "Missing Codeforces CSRF token. Refresh the page and try again.",
        poll_timeout: "Timed out waiting for Codeforces Custom Test output.",
      };
      return {
        supported: false,
        compiled: false,
        customTestError: res.error,
        diagnostics: errMessages[res.error] || res.message || `CF Custom Test error (${res.error}).`,
        copyAndOpen: res.error !== "login_required" && res.error !== "empty_code",
        actionUrl: res.error === "login_required" ? "/enter" : "/problemset/customtest",
        actionLabel:
          res.error === "login_required" ? "Log in to Codeforces" : "Copy Code & Open CF Custom Test",
        cases: [],
      };
    }

    async function handleRunSubcase(subKey, singleInput) {
      if (isRunning) return;
      isRunning = true;
      runBtn.disabled = true;
      runStatusBadge.textContent = "Running sub-case...";

      try {
        const code = await getEditorCode();
        const lang = CF.getLanguage(currentLangId);
        const setStatus = (txt) => {
          runStatusBadge.textContent = txt;
        };
        const report =
          lang.localRun === false
            ? await runSingleViaCustomTest(code, singleInput, setStatus)
            : await runViaEditor(
                {
                  langId: lang.runLangId,
                  option: currentOption,
                  code,
                  inputs: [singleInput],
                },
                setStatus
              );

        if (report.supported === false) {
          lastReport = report;
          runStatusBadge.textContent =
            report.customTestError === "verification_required" ? "Verify on CF" : "Custom Test error";
        } else if (!report.compiled) {
          lastReport = report;
          runStatusBadge.textContent = "Compile error";
        } else if (report.cases?.[0]) {
          subcaseReports.set(subKey, report.cases[0]);
          runStatusBadge.textContent = report.viaCustomTest ? "Sub-case done (CF)" : "Sub-case done";
        }
      } finally {
        isRunning = false;
        runBtn.disabled = false;
        renderDockBody();
      }
    }

    async function handleRunExamples() {
      if (isRunning) return;
      const lang = CF.getLanguage(currentLangId);
      const cases = allCases();
      if (!cases.length) {
        switchDockTab("custom");
        return;
      }
      if (lang.localRun === false) {
        const targetIdx = Math.min(selectedCaseIndex, cases.length - 1);
        await handleRunSingleCase(targetIdx, {
          note:
            cases.length > 1
              ? `Tested ${cases[targetIdx].name} via CF Custom Test (not submitted). Select another sample tab and click Run Sample to test it.`
              : `Tested ${cases[targetIdx].name} via CF Custom Test (not submitted).`,
        });
        return;
      }
      isRunning = true;
      runBtn.disabled = true;
      switchDockTab("examples");
      runStatusBadge.textContent = "Compiling...";

      try {
        const code = await getEditorCode();
        const report = await runViaEditor(
          {
            langId: lang.runLangId,
            option: currentOption,
            code,
            inputs: cases.map((c) => c.input),
          },
          (txt) => {
            runStatusBadge.textContent = txt;
          }
        );

        lastReport = report;

        if (!report.compiled) {
          runStatusBadge.textContent = "Compile error";
        } else {
          let passedCount = 0;
          let checkedCount = 0;
          cases.forEach((c, i) => {
            const ev = evaluateCaseStatus(c, report.cases[i]);
            if (c.expected !== "") {
              checkedCount++;
              if (ev.state === "passed") passedCount++;
            }
          });
          runStatusBadge.textContent =
            checkedCount > 0 ? `${passedCount}/${checkedCount} passed` : `Ran ${cases.length} cases`;
        }
      } finally {
        isRunning = false;
        runBtn.disabled = false;
        renderDockBody();
      }
    }

    async function handleRunSingleCase(caseIdx, opts = {}) {
      if (isRunning) return;
      const lang = CF.getLanguage(currentLangId);
      const cases = allCases();
      const target = cases[caseIdx];
      if (!target) return;
      isRunning = true;
      runBtn.disabled = true;
      switchDockTab("examples");
      runStatusBadge.textContent = `Running ${target.name}...`;

      try {
        const code = await getEditorCode();
        const setStatus = (txt) => {
          runStatusBadge.textContent = txt;
        };
        const report =
          lang.localRun === false
            ? await runSingleViaCustomTest(code, target.input, setStatus)
            : await runViaEditor(
                {
                  langId: lang.runLangId,
                  option: currentOption,
                  code,
                  inputs: [target.input],
                },
                setStatus
              );

        if (report.supported === false) {
          lastReport = report;
          runStatusBadge.textContent =
            report.customTestError === "verification_required" ? "Verify on CF" : "Custom Test error";
        } else if (!report.compiled) {
          lastReport = report;
          runStatusBadge.textContent = "Compile error";
        } else {
          const mergedCases = Array.isArray(lastReport?.cases) ? [...lastReport.cases] : [];
          mergedCases[caseIdx] = report.cases?.[0];
          lastReport = {
            compiled: true,
            cases: mergedCases,
            note:
              opts.note ||
              (report.viaCustomTest ? `Tested ${target.name} via CF Custom Test (not submitted).` : ""),
          };
          const ev = evaluateCaseStatus(target, mergedCases[caseIdx]);
          runStatusBadge.textContent = `${target.name}: ${ev.label}`;
        }
      } finally {
        isRunning = false;
        runBtn.disabled = false;
        renderDockBody();
      }
    }

    async function handleRunCustom() {
      if (isRunning) return;
      const lang = CF.getLanguage(currentLangId);
      isRunning = true;
      runBtn.disabled = true;
      switchDockTab("custom");
      runStatusBadge.textContent = "Running custom...";

      try {
        const code = await getEditorCode();
        const setStatus = (txt) => {
          runStatusBadge.textContent = txt;
        };
        const report =
          lang.localRun === false
            ? await runSingleViaCustomTest(code, customInputVal, setStatus)
            : await runViaEditor(
                {
                  langId: lang.runLangId,
                  option: currentOption,
                  code,
                  inputs: [customInputVal],
                },
                setStatus
              );

        customReport = report;
        if (report.supported === false) {
          runStatusBadge.textContent =
            report.customTestError === "verification_required" ? "Verify on CF" : "Custom Test error";
        } else if (!report.compiled) {
          runStatusBadge.textContent = "Error";
        } else if (customExpectedVal.trim() !== "") {
          const ev = evaluateCaseStatus({ expected: customExpectedVal }, report.cases?.[0]);
          runStatusBadge.textContent = ev.label;
        } else {
          runStatusBadge.textContent = report.viaCustomTest ? "Done (CF Custom Test)" : "Done";
        }
      } finally {
        isRunning = false;
        runBtn.disabled = false;
        renderDockBody();
      }
    }

    async function handleSubmit() {
      if (isSubmitting || !parsed.loggedIn) return;
      isSubmitting = true;
      submitBtn.disabled = true;
      pollController?.abort();
      pollController = new AbortController();

      switchDockTab("submit");
      submitStatus = { kind: "info", text: "Preparing submission..." };
      renderDockBody();

      try {
        const code = await getEditorCode();
        if (!code.trim()) {
          submitStatus = { kind: "error", text: "Cannot submit an empty file." };
          renderDockBody();
          return;
        }

        let metaErr = "";
        if (!cfSubmitMeta || !cfSubmitMeta.langOptions?.length) {
          const meta = await CF.submit.fetchSubmitMetadata(route);
          if (!meta.error) cfSubmitMeta = meta;
          else metaErr = meta.error;
        }

        if (metaErr) {
          submitStatus = {
            kind: metaErr === "verification_required" ? "warn" : "error",
            text:
              metaErr === "verification_required"
                ? "Codeforces requires human verification on the submit page."
                : metaErr === "login_required"
                  ? "Please log in to Codeforces first."
                  : `Could not load submit form (${metaErr}).`,
            url: route.submitUrl,
            copyAndOpen: true,
          };
          renderDockBody();
          return;
        }

        const programTypeId = CF.matchCfProgramTypeId(
          currentLangId,
          currentOption,
          cfSubmitMeta?.langOptions || []
        );

        if (!programTypeId) {
          submitStatus = {
            kind: "warn",
            text: "Could not resolve Codeforces compiler ID automatically. Use Copy Code & Open CF Submit.",
            url: route.submitUrl,
            copyAndOpen: true,
          };
          renderDockBody();
          return;
        }

        const previousTopId = userSubmissions[0]?.id || 0;
        submitStatus = { kind: "info", text: "Submitting solution to Codeforces..." };
        renderDockBody();

        const res = await CF.submit.submitSolution({
          route,
          code,
          programTypeId,
          fallbackCsrf: parsed.csrfToken,
        });

        if (!res.ok) {
          const msgMap = {
            login_required: "Please log in to Codeforces first.",
            verification_required: "Codeforces requires human verification (Turnstile) on the submit page.",
            missing_csrf: "Missing CSRF token — reload the page and try again.",
            cf_rejected: res.message || "Codeforces rejected the submission.",
          };
          submitStatus = {
            kind: res.error === "verification_required" ? "warn" : "error",
            text: msgMap[res.error] || res.message || `Submission error (${res.error}).`,
            url: route.submitUrl,
            copyAndOpen: true,
          };
          renderDockBody();
          return;
        }

        submitStatus = {
          kind: "info",
          text: "Submitted! Polling live verdict...",
          url: route.statusUrl,
        };
        renderDockBody();

        const finalSub = await CF.submit.pollVerdict({
          route,
          handle: parsed.handle,
          previousTopId,
          signal: pollController.signal,
          onUpdate: (sub) => {
            const v = formatVerdict(sub);
            submitStatus = {
              kind: sub.verdict === "OK" ? "ac" : sub.verdict === "TESTING" ? "info" : "error",
              text: `${v.text} · ${sub.timeConsumedMillis ?? 0} ms · ${Math.round((sub.memoryConsumedBytes ?? 0) / 1024)} KB`,
              url: `/contest/${sub.contestId}/submission/${sub.id}`,
            };
            if (activeDockTab === "submit") renderDockBody();
          },
        });

        if (finalSub) {
          void refreshProblemData(true);
        }
      } catch (err) {
        submitStatus = {
          kind: "error",
          text: `Submission failed: ${err?.message || err}`,
          url: route.submitUrl,
          copyAndOpen: true,
        };
        renderDockBody();
      } finally {
        isSubmitting = false;
        submitBtn.disabled = false;
      }
    }

    // --- Split & Dock Drag Resizers ---
    const splitEl = h("div", {
      class: "cfp-split",
      style: {
        gridTemplateColumns: `minmax(280px, ${settings.splitRatio}fr) 8px minmax(320px, ${100 - settings.splitRatio}fr)`,
      },
    });

    const vResizer = h("div", { class: "cfp-resizer", title: "Drag to resize panels" }, h("span"));
    vResizer.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      document.body.classList.add("cfp-dragging");
      const onMove = (ev) => {
        const rect = splitEl.getBoundingClientRect();
        const pct = Math.min(72, Math.max(25, ((ev.clientX - rect.left) / rect.width) * 100));
        settings.splitRatio = Math.round(pct * 10) / 10;
        splitEl.style.gridTemplateColumns = `minmax(280px, ${settings.splitRatio}fr) 8px minmax(320px, ${100 - settings.splitRatio}fr)`;
      };
      const onUp = async () => {
        document.body.classList.remove("cfp-dragging");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        settings = await CF.storage.saveSettings({ splitRatio: settings.splitRatio });
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });

    const hResizer = h("div", { class: "cfp-hresizer", title: "Drag to resize dock" }, h("span"));
    hResizer.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      document.body.classList.add("cfp-dragging-v");
      const colRect = editorCol.getBoundingClientRect();
      const onMove = (ev) => {
        const height = Math.min(colRect.height - 160, Math.max(110, colRect.bottom - ev.clientY));
        settings.dockHeight = Math.round(height);
        dockCollapsed = false;
        dockEl.classList.remove("is-collapsed");
        dockEl.style.flexBasis = `${settings.dockHeight}px`;
      };
      const onUp = async () => {
        document.body.classList.remove("cfp-dragging-v");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        settings = await CF.storage.saveSettings({ dockHeight: settings.dockHeight, dockCollapsed: false });
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });

    const editorCol = h("div", { class: "cfp-editor-col" }, editorCard, hResizer, dockEl);
    splitEl.append(statementPane, vResizer, editorCol);

    const mStmtBtn = h("button", { type: "button", "aria-pressed": "true", onClick: () => setMobileTab("statement") }, "Statement");
    const mCodeBtn = h("button", { type: "button", "aria-pressed": "false", onClick: () => setMobileTab("code") }, "Code & Run");
    const mobileTabs = h("div", { class: "cfp-mobile-tabs" }, mStmtBtn, mCodeBtn);
    function setMobileTab(tab) {
      appEl.dataset.mtab = tab;
      mStmtBtn.setAttribute("aria-pressed", String(tab === "statement"));
      mCodeBtn.setAttribute("aria-pressed", String(tab === "code"));
    }

    const appEl = h(
      "div",
      {
        class: "cfp-app",
        "data-focus": String(Boolean(settings.focusMode)),
        "data-expanded": "false",
        "data-mtab": "statement",
      },
      topbar,
      mobileTabs,
      splitEl,
      tplDialog
    );

    document.body.appendChild(appEl);
    renderDockBody();
    window.dispatchEvent(new CustomEvent("cfplus:request-typeset"));

    window.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "'") {
        e.preventDefault();
        if (activeDockTab === "custom") void handleRunCustom();
        else void handleRunExamples();
      } else if (e.key === "Enter") {
        const tag = document.activeElement?.tagName;
        if (tag === "TEXTAREA" || tag === "INPUT") return;
        e.preventDefault();
        void handleSubmit();
      }
    });

    async function refreshProblemData(bypassCache = false) {
      const [contestRes, allSubs, rankInfo, solveCounts] = await Promise.all([
        route.mode !== "gym" ? CF.api.getContestProblems(route.contestId) : Promise.resolve({ problems: [] }),
        parsed.loggedIn
          ? route.mode === "contest"
            ? CF.api.getContestUserStatus(route.contestId, parsed.handle, 50)
            : CF.api.getUserSubmissions(parsed.handle, 100, bypassCache)
          : Promise.resolve([]),
        parsed.loggedIn && route.mode === "contest"
          ? CF.api.getContestUserRank(route.contestId, parsed.handle)
          : Promise.resolve(null),
        route.mode !== "gym" ? CF.api.getContestSolveCounts(route.contestId) : Promise.resolve({}),
      ]);

      contestProblems = contestRes.problems || [];

      if (rankInfo && rankInfo.rank) {
        rankPillEl.hidden = false;
        rankPillEl.textContent = `Rank #${rankInfo.rank} · ${rankInfo.solvedCount} AC`;
      }

      const statusByIdx = new Map();
      const problemSubs = [];
      for (const s of allSubs) {
        if (String(s.contestId) !== String(route.contestId)) continue;
        const idx = String(s.problem?.index || "").toUpperCase();
        if (idx === route.index) problemSubs.push(s);
        const cur = statusByIdx.get(idx);
        if (s.verdict === "OK") statusByIdx.set(idx, "ac");
        else if (cur !== "ac") statusByIdx.set(idx, "wa");
      }
      userSubmissions = problemSubs;

      const myStatus = statusByIdx.get(route.index);
      if (myStatus === "ac") {
        statusPillEl.hidden = false;
        statusPillEl.className = "cfp-chip is-ac";
        statusPillEl.textContent = "Solved";
      } else if (myStatus === "wa") {
        statusPillEl.hidden = false;
        statusPillEl.className = "cfp-chip is-wa";
        statusPillEl.textContent = "Attempted";
      }

      if (myStatus) {
        void CF.storage.syncUpsolveFromStatus(route.problemKey, myStatus, {
          title: parsed.title,
          url: location.pathname,
          rating: parsed.rating,
        });
      }

      if (contestProblems.length > 0 && contestProblems.length <= 16) {
        switcherEl.hidden = false;
        switcherEl.replaceChildren(
          ...contestProblems.map((p) => {
            const idx = String(p.index).toUpperCase();
            const st = statusByIdx.get(idx);
            const cnt = solveCounts?.[idx];
            const cntText = Number.isFinite(cnt)
              ? cnt >= 1000
                ? `${(cnt / 1000).toFixed(cnt >= 10000 ? 0 : 1)}k`
                : String(cnt)
              : "";
            const cls = [
              "cfp-prob-pill",
              idx === route.index ? "is-current" : "",
              st === "ac" ? "is-ac" : st === "wa" ? "is-wa" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return h(
              "a",
              {
                href: route.buildProblemUrl(p.index),
                class: cls,
                title: `${p.index}. ${p.name}${cntText ? ` (${cnt} solves)` : ""}`,
              },
              cntText ? `${p.index} · ${cntText}` : p.index
            );
          })
        );
      }

      if (activeLeftTab === "submissions") void renderSubmissionsTab();
    }

    void refreshProblemData(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void init(), { once: true });
  } else {
    void init();
  }
})();
