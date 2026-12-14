"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  CF.renderProblemsetView = async ({ route, meta, settings, applyTheme }) => {
    const {
      h,
      icon,
      renderRatingChip,
      renderBrand,
      renderCfNavMenu,
      openBookmarksModal,
      openDailyMixModal,
      openSettingsModal,
    } = CF.ui;
    const root = document.documentElement;
    applyTheme(settings.theme);
    root.classList.remove("cfplus-pending");
    root.classList.add("cfplus-on", "cfplus-page-mode");

    let bookmarks = await CF.storage.getBookmarks();
    let upsolveQueue = await CF.storage.getUpsolveQueue();
    let problems = [];
    let allTags = [...CF.POPULAR_TAGS];
    let statusMap = { ...(meta.inlineStatus || {}) };
    let loading = true;
    let loadError = "";
    let showAllTags = false;
    let tagFilterQuery = "";

    const urlQuery = CF.parseProblemsetQuery(location.search);

    const filterState = {
      query: "",
      minRating: urlQuery.minRating || "",
      maxRating: urlQuery.maxRating || "",
      status: "all", // all | unsolved | solved | attempted | bookmarked | upsolve
      tags: new Set(urlQuery.tags || []),
      tagCombine: urlQuery.tagCombine || "and", // and | or
      sort: urlQuery.sort || "newest", // newest | rating_asc | rating_desc | solved_desc
      page: route.page || 1,
      perPage: 50,
    };

    const syncUrlParams = () => {
      try {
        const search = CF.buildProblemsetSearch({
          tags: Array.from(filterState.tags),
          tagCombine: filterState.tagCombine,
          minRating: filterState.minRating,
          maxRating: filterState.maxRating,
          sort: filterState.sort,
        });
        const pagePrefix = filterState.page > 1 ? `/problemset/page/${filterState.page}` : "/problemset";
        const target = `${pagePrefix}${search}`;
        if (location.pathname + location.search !== target) {
          history.replaceState(null, "", target);
        }
      } catch {
        // ignore history errors
      }
    };

    const pageEl = h("div", { class: "cfp-page" });
    const bodyEl = h("main", { class: "cfp-page-body" });
    const listCard = h("div", { class: "cfp-card" });
    const countLabel = h("span", { class: "cfp-muted" });
    const statsStrip = h("div", { class: "cfp-chips" });
    const pagerEl = h("div", { class: "cfp-pager-bar" });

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
        title: "Switch color theme",
        onClick: async () => {
          const idx = CF.THEMES.findIndex((t) => t.id === settings.theme);
          const next = CF.THEMES[(idx + 1) % CF.THEMES.length].id;
          settings = await CF.storage.saveSettings({ theme: next });
          applyTheme(next);
          updateThemeBtn(next);
        },
      },
      themeSwatch,
      themeLabel
    );

    const spoilerBtn = h(
      "button",
      {
        type: "button",
        class: `cfp-btn cfp-btn-sm cfp-btn-ghost ${settings.hideTags ? "is-active" : ""}`,
        onClick: async () => {
          settings = await CF.storage.saveSettings({ hideTags: !settings.hideTags });
          spoilerBtn.classList.toggle("is-active", settings.hideTags);
          spoilerBtn.lastChild.textContent = settings.hideTags ? "Spoilers Hidden" : "Hide Spoilers";
          renderTable();
        },
      },
      icon("eyeOff", 13),
      settings.hideTags ? "Spoilers Hidden" : "Hide Spoilers"
    );

    const topbar = h(
      "header",
      { class: "cfp-topbar" },
      renderBrand({ href: "/problemset", title: "CF+ Problemset" }),
      h("span", { class: "cfp-vsep" }),
      h("a", { href: "/problemset/status", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, "Status"),
      renderCfNavMenu(),
      h("span", { class: "cfp-spacer" }),
      spoilerBtn,
      h(
        "button",
        {
          type: "button",
          class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
          onClick: () =>
            openBookmarksModal({
              onChanged: async () => {
                bookmarks = await CF.storage.getBookmarks();
                upsolveQueue = await CF.storage.getUpsolveQueue();
                renderStats();
                renderTable();
              },
            }),
        },
        icon("bookmark", 13),
        "Bookmarks"
      ),
      themeBtn,
      h(
        "button",
        {
          type: "button",
          class: "cfp-iconbtn",
          title: "CF+ Preferences & Backup",
          onClick: () =>
            openSettingsModal({
              settings,
              onApply: (next) => {
                settings = next;
                applyTheme(next.theme);
                updateThemeBtn(next.theme);
              },
            }),
        },
        icon("settings", 15)
      ),
      meta.loggedIn
        ? h(
            "a",
            {
              href: meta.profileUrl || `/profile/${encodeURIComponent(meta.handle)}`,
              class: "cfp-chip",
              title: "Open Codeforces Profile",
            },
            h("span", { class: "cfp-link-text" }, meta.handle)
          )
        : h("a", { href: "/enter", class: "cfp-btn cfp-btn-sm cfp-btn-secondary" }, "Log in")
    );

    const searchInp = h("input", {
      type: "search",
      class: "cfp-input",
      placeholder: "Search by ID (e.g. 1950A), problem name, or tag... (Press /)",
      onInput: () => {
        filterState.query = searchInp.value;
        filterState.page = 1;
        renderTable();
      },
    });

    const minInp = h("input", {
      type: "number",
      class: "cfp-input cfp-input-num",
      placeholder: "Min *",
      step: "100",
      min: "800",
      max: "3500",
      value: filterState.minRating,
      onInput: () => {
        filterState.minRating = minInp.value;
        filterState.page = 1;
        syncUrlParams();
        renderTable();
      },
    });

    const maxInp = h("input", {
      type: "number",
      class: "cfp-input cfp-input-num",
      placeholder: "Max *",
      step: "100",
      min: "800",
      max: "3500",
      value: filterState.maxRating,
      onInput: () => {
        filterState.maxRating = maxInp.value;
        filterState.page = 1;
        syncUrlParams();
        renderTable();
      },
    });

    const sortSel = h(
      "select",
      { class: "cfp-select", style: { height: "34px" } },
      h("option", { value: "newest" }, "Sort: Newest"),
      h("option", { value: "rating_asc" }, "Sort: Rating ↑"),
      h("option", { value: "rating_desc" }, "Sort: Rating ↓"),
      h("option", { value: "solved_desc" }, "Sort: Most Solved")
    );
    sortSel.value = filterState.sort;
    sortSel.addEventListener("change", () => {
      filterState.sort = sortSel.value;
      filterState.page = 1;
      syncUrlParams();
      renderTable();
    });

    function getFiltered() {
      const q = filterState.query.trim().toLowerCase();
      const minR = filterState.minRating ? Number(filterState.minRating) : null;
      const maxR = filterState.maxRating ? Number(filterState.maxRating) : null;

      let out = problems.filter((p) => {
        const st = statusMap[p.key] || null;
        if (filterState.status === "solved" && st !== "ac") return false;
        if (filterState.status === "unsolved" && st === "ac") return false;
        if (filterState.status === "attempted" && st !== "wa") return false;
        if (filterState.status === "bookmarked" && !bookmarks[p.key]) return false;
        if (filterState.status === "upsolve" && !upsolveQueue[p.key]) return false;

        if (minR !== null && (!p.rating || p.rating < minR)) return false;
        if (maxR !== null && (!p.rating || p.rating > maxR)) return false;

        if (filterState.tags.size > 0) {
          if (filterState.tagCombine === "or") {
            let hit = false;
            for (const t of filterState.tags) {
              if (p.tags.includes(t)) {
                hit = true;
                break;
              }
            }
            if (!hit) return false;
          } else {
            for (const t of filterState.tags) {
              if (!p.tags.includes(t)) return false;
            }
          }
        }

        if (q) {
          const idStr = `${p.contestId}${p.index}`.toLowerCase();
          const keyStr = p.key.toLowerCase();
          const matchText =
            idStr.includes(q) ||
            keyStr.includes(q) ||
            p.name.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchText) return false;
        }
        return true;
      });

      if (filterState.sort === "rating_asc") {
        out = out.slice().sort((a, b) => (a.rating ?? 9999) - (b.rating ?? 9999));
      } else if (filterState.sort === "rating_desc") {
        out = out.slice().sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
      } else if (filterState.sort === "solved_desc") {
        out = out.slice().sort((a, b) => (b.solvedCount || 0) - (a.solvedCount || 0));
      }
      return out;
    }

    function pickUnsolvedSample(n = 3) {
      const list = getFiltered().filter((p) => statusMap[p.key] !== "ac");
      const pool = (list.length ? list : getFiltered()).slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, n);
    }

    const randomBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-primary",
        style: { height: "34px" },
        title: "Open a random unsolved problem matching your current filters",
        onClick: () => {
          const [pick] = pickUnsolvedSample(1);
          if (pick) location.href = `/problemset/problem/${pick.contestId}/${pick.index}`;
        },
      },
      icon("shuffle", 13),
      "Pick Random"
    );

    const dailyMixBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-secondary",
        style: { height: "34px" },
        title: "Generate a 3-problem practice set from your active filters",
        onClick: () =>
          openDailyMixModal({
            picks: pickUnsolvedSample(3),
            hideTags: settings.hideTags,
            onReroll: () => pickUnsolvedSample(3),
          }),
      },
      "Mix 3"
    );

    const statusBtns = new Map();
    const statusBar = h(
      "div",
      { class: "cfp-seg" },
      ...[
        { id: "all", label: "All" },
        { id: "unsolved", label: "Unsolved" },
        { id: "solved", label: "Solved" },
        { id: "attempted", label: "Attempted" },
        { id: "bookmarked", label: "Bookmarked" },
        { id: "upsolve", label: "Upsolve" },
      ].map((st) => {
        const b = h(
          "button",
          {
            type: "button",
            "aria-pressed": String(st.id === filterState.status),
            onClick: () => {
              filterState.status = st.id;
              filterState.page = 1;
              for (const [k, btn] of statusBtns) btn.setAttribute("aria-pressed", String(k === st.id));
              renderTable();
            },
          },
          st.label
        );
        statusBtns.set(st.id, b);
        return b;
      })
    );

    const ratingPresets = h(
      "div",
      { class: "cfp-chips" },
      ...[
        { label: "800–1100", min: 800, max: 1100 },
        { label: "1200–1300", min: 1200, max: 1300 },
        { label: "1400–1500", min: 1400, max: 1500 },
        { label: "1600–1800", min: 1600, max: 1800 },
        { label: "1900–2100", min: 1900, max: 2100 },
        { label: "2200+", min: 2200, max: "" },
        { label: "Clear", min: "", max: "" },
      ].map((p) =>
        h(
          "button",
          {
            type: "button",
            class: "cfp-chip cfp-chip-btn",
            onClick: () => {
              filterState.minRating = p.min === "" ? "" : String(p.min);
              filterState.maxRating = p.max === "" ? "" : String(p.max);
              minInp.value = filterState.minRating;
              maxInp.value = filterState.maxRating;
              filterState.page = 1;
              syncUrlParams();
              renderTable();
            },
          },
          p.label
        )
      )
    );

    const tagSearchInp = h("input", {
      type: "search",
      class: "cfp-input",
      style: { width: "170px", height: "27px", fontSize: "12px" },
      placeholder: "Filter tags...",
      onInput: () => {
        tagFilterQuery = tagSearchInp.value.trim().toLowerCase();
        renderTagBar();
      },
    });

    const combineBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-chip cfp-chip-btn",
        title: "Switch multi-tag matching between AND (all tags) and OR (any tag)",
        onClick: () => {
          filterState.tagCombine = filterState.tagCombine === "and" ? "or" : "and";
          combineBtn.textContent = `Match: ${filterState.tagCombine.toUpperCase()}`;
          filterState.page = 1;
          syncUrlParams();
          renderTable();
        },
      },
      `Match: ${filterState.tagCombine.toUpperCase()}`
    );

    const tagBar = h("div", { class: "cfp-chips" });
    const renderTagBar = () => {
      const matching = tagFilterQuery
        ? allTags.filter((t) => t.toLowerCase().includes(tagFilterQuery))
        : allTags;
      const limit = showAllTags || tagFilterQuery ? matching.length : 18;
      const visible = matching.slice(0, limit);
      for (const sel of filterState.tags) {
        if (!visible.includes(sel)) visible.unshift(sel);
      }

      tagBar.replaceChildren(
        ...[
          tagSearchInp,
          combineBtn,
          ...visible.map((t) => {
            const active = filterState.tags.has(t);
            return h(
              "button",
              {
                type: "button",
                class: `cfp-chip cfp-chip-btn ${active ? "is-selected" : ""}`,
                onClick: () => {
                  if (active) filterState.tags.delete(t);
                  else filterState.tags.add(t);
                  filterState.page = 1;
                  syncUrlParams();
                  renderTagBar();
                  renderTable();
                },
              },
              t
            );
          }),
          !tagFilterQuery && allTags.length > 18
            ? h(
                "button",
                {
                  type: "button",
                  class: "cfp-chip cfp-chip-btn",
                  onClick: () => {
                    showAllTags = !showAllTags;
                    renderTagBar();
                  },
                },
                showAllTags ? "Show fewer" : `+${allTags.length - 18} more tags`
              )
            : null,
          filterState.tags.size > 0
            ? h(
                "button",
                {
                  type: "button",
                  class: "cfp-chip cfp-chip-btn",
                  onClick: () => {
                    filterState.tags.clear();
                    filterState.page = 1;
                    syncUrlParams();
                    renderTagBar();
                    renderTable();
                  },
                },
                "Clear Tags"
              )
            : null,
        ].filter(Boolean)
      );
    };
    renderTagBar();

    const syncSolvesBtn = meta.loggedIn
      ? h(
          "button",
          {
            type: "button",
            class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
            title: "Sync up to 5,000 submissions for full solved history",
            onClick: async () => {
              syncSolvesBtn.disabled = true;
              const orig = syncSolvesBtn.textContent;
              const full = await CF.api.syncFullUserStatusMap(meta.handle, (msg) => {
                syncSolvesBtn.textContent = msg;
              });
              statusMap = { ...full, ...meta.inlineStatus };
              syncSolvesBtn.disabled = false;
              syncSolvesBtn.textContent = orig;
              renderStats();
              renderTable();
            },
          },
          "Sync Solves"
        )
      : null;

    const refreshCatalogBtn = h(
      "button",
      {
        type: "button",
        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
        title: "Refresh problemset catalog from Codeforces API",
        onClick: async () => {
          refreshCatalogBtn.disabled = true;
          refreshCatalogBtn.textContent = "Refreshing...";
          try {
            const psData = await CF.api.getProblemset(true);
            ingestProblemset(psData.problems || []);
          } catch {
            // ignore
          }
          refreshCatalogBtn.disabled = false;
          refreshCatalogBtn.textContent = "Refresh";
          renderTagBar();
          renderTable();
        },
      },
      "Refresh"
    );

    function renderStats() {
      const solvedTotal = Object.values(statusMap).filter((v) => v === "ac").length;
      const upsolveCount = Object.keys(upsolveQueue).length;
      const bmCount = Object.keys(bookmarks).length;

      statsStrip.replaceChildren(
        ...[
          meta.loggedIn ? h("span", { class: "cfp-chip is-ac" }, `Solved: ${solvedTotal}`) : null,
          h(
            "button",
            {
              type: "button",
              class: "cfp-chip cfp-chip-btn",
              onClick: () => openBookmarksModal({ initialTab: "upsolve" }),
            },
            `Upsolve: ${upsolveCount}`
          ),
          h(
            "button",
            {
              type: "button",
              class: "cfp-chip cfp-chip-btn",
              onClick: () => openBookmarksModal({ initialTab: "bookmarks" }),
            },
            `Bookmarks: ${bmCount}`
          ),
          syncSolvesBtn,
          refreshCatalogBtn,
        ].filter(Boolean)
      );
    }

    function renderTable() {
      if (loading) {
        listCard.replaceChildren(
          h("div", { style: { padding: "32px", textAlign: "center" }, class: "cfp-muted" }, "Loading Codeforces problemset catalog...")
        );
        return;
      }
      if (loadError) {
        listCard.replaceChildren(
          h("div", { class: "cfp-banner is-error", style: { margin: "16px" } }, `Failed to load problemset: ${loadError}`)
        );
        return;
      }

      const filtered = getFiltered();
      const totalPages = Math.max(1, Math.ceil(filtered.length / filterState.perPage));
      filterState.page = Math.min(totalPages, Math.max(1, filterState.page));
      const start = (filterState.page - 1) * filterState.perPage;
      const slice = filtered.slice(start, start + filterState.perPage);

      countLabel.textContent = `${filtered.length.toLocaleString()} problems`;

      const headRow = h(
        "div",
        { class: "cfp-ps-head" },
        h("span", {}, ""),
        h("span", {}, "ID"),
        h("span", {}, "Problem"),
        h("span", {}, "Rating"),
        h("span", {}, "Solved"),
        h("span", {}, "")
      );

      const rows = slice.map((p) => {
        const st = statusMap[p.key];
        const isBm = Boolean(bookmarks[p.key]);
        const url = `/problemset/problem/${p.contestId}/${p.index}`;

        const statusDot =
          st === "ac"
            ? h("span", { class: "cfp-ps-status is-ac", title: "Accepted" }, icon("check", 14))
            : st === "wa"
              ? h("span", { class: "cfp-ps-status is-wa", title: "Attempted" }, "•")
              : h("span", { class: "cfp-ps-status" });

        const bmBtn = h(
          "button",
          {
            type: "button",
            class: `cfp-iconbtn ${isBm ? "is-active" : ""}`,
            title: isBm ? "Remove bookmark" : "Bookmark problem",
            onClick: async () => {
              const nowOn = await CF.storage.toggleBookmark(p.key, {
                title: `${p.index}. ${p.name}`,
                url,
                rating: p.rating,
              });
              bookmarks = await CF.storage.getBookmarks();
              bmBtn.classList.toggle("is-active", nowOn);
              renderStats();
            },
          },
          icon("star", 14)
        );

        return h(
          "div",
          { class: "cfp-ps-row" },
          statusDot,
          h(
            "a",
            {
              href: `/contest/${p.contestId}`,
              class: "cfp-ps-id",
              title: `Open Contest ${p.contestId}`,
            },
            h("span", { class: "cfp-ps-id-text" }, `${p.contestId}${p.index}`)
          ),
          h(
            "div",
            { style: { minWidth: "0" } },
            h("a", { href: url, class: "cfp-ps-title" }, h("span", { class: "cfp-link-text" }, p.name)),
            !settings.hideTags &&
              p.tags.length > 0 &&
              h(
                "div",
                { class: "cfp-ps-tags" },
                ...p.tags.slice(0, 5).map((t) =>
                  h(
                    "button",
                    {
                      type: "button",
                      class: `cfp-tag-mini cfp-tag-btn ${filterState.tags.has(t) ? "is-selected" : ""}`,
                      title: `Filter by "${t}"`,
                      onClick: () => {
                        if (filterState.tags.has(t)) filterState.tags.delete(t);
                        else filterState.tags.add(t);
                        filterState.page = 1;
                        syncUrlParams();
                        renderTagBar();
                        renderTable();
                      },
                    },
                    t
                  )
                )
              )
          ),
          h("div", {}, renderRatingChip(p.rating, settings.hideTags) || h("span", { class: "cfp-muted" }, "—")),
          h("span", { class: "cfp-mono cfp-muted" }, p.solvedCount ? `×${p.solvedCount.toLocaleString()}` : "—"),
          bmBtn
        );
      });

      listCard.replaceChildren(
        headRow,
        ...(rows.length
          ? rows
          : [h("div", { style: { padding: "28px", textAlign: "center" }, class: "cfp-muted" }, "No problems match your filters.")])
      );

      const pageJumpInp = h("input", {
        type: "number",
        class: "cfp-input",
        style: { width: "68px", height: "28px", textAlign: "center", fontSize: "12px" },
        min: "1",
        max: String(totalPages),
        value: String(filterState.page),
        onChange: () => {
          const val = Math.min(totalPages, Math.max(1, Number(pageJumpInp.value) || 1));
          filterState.page = val;
          syncUrlParams();
          renderTable();
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
      });

      const perPageSel = h(
        "select",
        { class: "cfp-select" },
        ...[25, 50, 100].map((n) => h("option", { value: String(n) }, `${n} / page`))
      );
      perPageSel.value = String(filterState.perPage);
      perPageSel.addEventListener("change", () => {
        filterState.perPage = Number(perPageSel.value);
        filterState.page = 1;
        renderTable();
      });

      const goPage = (p) => {
        filterState.page = p;
        syncUrlParams();
        renderTable();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };

      pagerEl.replaceChildren(
        h(
          "div",
          { style: { display: "flex", gap: "6px", alignItems: "center" } },
          h("button", { type: "button", class: "cfp-btn cfp-btn-sm cfp-btn-secondary", disabled: filterState.page <= 1, onClick: () => goPage(1) }, "First"),
          h("button", { type: "button", class: "cfp-btn cfp-btn-sm cfp-btn-secondary", disabled: filterState.page <= 1, onClick: () => goPage(filterState.page - 1) }, "← Prev")
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", alignItems: "center" } },
          h("span", { class: "cfp-muted" }, "Page"),
          pageJumpInp,
          h("span", { class: "cfp-mono cfp-muted" }, `/ ${totalPages}`),
          perPageSel
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", alignItems: "center" } },
          h("button", { type: "button", class: "cfp-btn cfp-btn-sm cfp-btn-secondary", disabled: filterState.page >= totalPages, onClick: () => goPage(filterState.page + 1) }, "Next →"),
          h("button", { type: "button", class: "cfp-btn cfp-btn-sm cfp-btn-secondary", disabled: filterState.page >= totalPages, onClick: () => goPage(totalPages) }, "Last")
        )
      );
    }

    const upcomingStrip =
      meta.upcomingContests && meta.upcomingContests.length > 0
        ? h(
            "div",
            { class: "cfp-banner", style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "0" } },
            h("strong", {}, "Upcoming / Running:"),
            ...meta.upcomingContests.slice(0, 3).map((c) =>
              h("a", { href: c.href, class: "cfp-chip cfp-chip-btn" }, c.title)
            )
          )
        : null;

    bodyEl.append(
      ...[
        h(
          "div",
          { class: "cfp-page-head" },
          h(
            "div",
            {},
            h("h1", { class: "cfp-h1" }, "Problemset"),
            h("p", { class: "cfp-muted", style: { marginTop: "4px" } }, "Fast, spoiler-free problem discovery with URL-synced filters and one-click IDE launch.")
          ),
          h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" } }, statsStrip, countLabel)
        ),
        upcomingStrip,
        h(
          "div",
          { class: "cfp-filter-panel" },
          h(
            "div",
            { class: "cfp-filter-row" },
            searchInp,
            minInp,
            maxInp,
            sortSel,
            dailyMixBtn,
            randomBtn
          ),
          h("div", { class: "cfp-filter-row", style: { justifyContent: "space-between" } }, statusBar, ratingPresets),
          tagBar
        ),
        listCard,
        pagerEl,
      ].filter(Boolean)
    );

    pageEl.append(topbar, bodyEl);
    document.body.appendChild(pageEl);
    renderStats();
    renderTable();

    window.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchInp.focus();
      }
    });

    function ingestProblemset(list) {
      problems = list;
      const counts = new Map();
      for (const p of problems) {
        for (const t of p.tags || []) {
          counts.set(t, (counts.get(t) || 0) + 1);
        }
      }
      if (counts.size > 0) {
        allTags = Array.from(counts.entries())
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map((e) => e[0]);
      }
    }

    try {
      const [psData, userMap] = await Promise.all([
        CF.api.getProblemset(false),
        meta.loggedIn ? CF.api.getUserStatusMap(meta.handle, false) : Promise.resolve({}),
      ]);
      ingestProblemset(psData.problems || []);
      statusMap = { ...userMap, ...statusMap };
      loading = false;
    } catch (err) {
      loading = false;
      loadError = err.message || "Network error";
    }
    renderTagBar();
    renderStats();
    renderTable();
  };
})();
