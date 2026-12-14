"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  function matchVerdictFilter(verdictText, verdictKind, filter) {
    if (filter === "all") return true;
    const t = String(verdictText || "").toLowerCase();
    if (filter === "ac") return verdictKind === "ac" || t.includes("accepted") || t.includes("ok");
    if (filter === "wa") return t.includes("wrong answer");
    if (filter === "tle") return t.includes("time limit");
    if (filter === "re") return t.includes("runtime error");
    if (filter === "ce") return t.includes("compilation error");
    return true;
  }

  CF.renderSubmissionsView = async ({ route, parsed, settings, applyTheme }) => {
    const { h, icon, renderBrand, renderCfNavMenu, openBookmarksModal, openSettingsModal, openSubmissionCodeModal } = CF.ui;
    const root = document.documentElement;
    applyTheme(settings.theme);
    root.classList.remove("cfplus-pending");
    root.classList.add("cfplus-on", "cfplus-page-mode");

    let verdictFilter = "all";
    let queryFilter = "";

    const pageEl = h("div", { class: "cfp-page" });
    const bodyEl = h("main", { class: "cfp-page-body" });
    const listCard = h("div", { class: "cfp-card" });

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

    const topbar = h(
      "header",
      { class: "cfp-topbar" },
      renderBrand({ href: "/problemset", title: "Go to CF+ Problemset" }),
      h("span", { class: "cfp-vsep" }),
      h("a", { href: "/problemset", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, "Problemset"),
      route.contestId
        ? h("a", { href: `/contest/${route.contestId}`, class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, `Contest #${route.contestId}`)
        : null,
      renderCfNavMenu({ contestUrl: route.contestId ? `/contest/${route.contestId}` : "" }),
      h("span", { class: "cfp-spacer" }),
      h(
        "button",
        {
          type: "button",
          class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
          onClick: () => openBookmarksModal(),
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
      parsed.loggedIn
        ? h(
            "a",
            {
              href: parsed.profileUrl || `/profile/${encodeURIComponent(parsed.handle)}`,
              class: "cfp-chip",
              title: "Open Codeforces Profile",
            },
            h("span", { class: "cfp-link-text" }, parsed.handle)
          )
        : h("a", { href: "/enter", class: "cfp-btn cfp-btn-sm cfp-btn-secondary" }, "Log in")
    );

    const subTabsRow = parsed.subTabs?.length
      ? h(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
          ...parsed.subTabs.map((t) =>
            h("a", { href: t.href, class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, t.label)
          )
        )
      : null;

    const searchInp = h("input", {
      type: "search",
      class: "cfp-input",
      placeholder: "Filter by problem, handle, or language...",
      style: { maxWidth: "300px" },
      onInput: (e) => {
        queryFilter = e.currentTarget.value.trim().toLowerCase();
        renderRows();
      },
    });

    const verdictSeg = h("div", { class: "cfp-seg" });
    const verdictOptions = [
      ["all", "All"],
      ["ac", "Accepted"],
      ["wa", "Wrong Answer"],
      ["tle", "TLE"],
      ["re", "Runtime Error"],
      ["ce", "Compile Error"],
    ];

    function renderVerdictSeg() {
      verdictSeg.replaceChildren(
        ...verdictOptions.map(([val, label]) =>
          h(
            "button",
            {
              type: "button",
              class: "cfp-seg-btn",
              "aria-pressed": String(verdictFilter === val),
              onClick: () => {
                verdictFilter = val;
                renderVerdictSeg();
                renderRows();
              },
            },
            label
          )
        )
      );
    }
    renderVerdictSeg();

    const countEl = h("span", { class: "cfp-muted", style: { fontSize: "12.5px" } });

    function openModalForRow(row) {
      if (!row.contestId || !row.id) return;
      openSubmissionCodeModal({
        contestId: row.contestId,
        submission: {
          id: Number(row.id) || row.id,
          author: { members: [{ handle: row.who || "Unknown" }] },
          programmingLanguage: row.lang || "",
          timeConsumedMillis: parseInt(row.time, 10) || 0,
        },
      });
    }

    function renderRows() {
      const filtered = parsed.rows.filter((r) => {
        if (!matchVerdictFilter(r.verdictText, r.verdictKind, verdictFilter)) return false;
        if (queryFilter) {
          const hay = `${r.problemName} ${r.who} ${r.lang} ${r.verdictText} ${r.id}`.toLowerCase();
          if (!hay.includes(queryFilter)) return false;
        }
        return true;
      });

      countEl.textContent = `Showing ${filtered.length} of ${parsed.rows.length} on page`;

      if (!filtered.length) {
        listCard.replaceChildren(
          h(
            "div",
            { style: { padding: "22px", textAlign: "center" } },
            h("span", { class: "cfp-muted" }, "No submissions match your current filters.")
          )
        );
        return;
      }

      const tbl = h(
        "table",
        { class: "cfp-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", {}, "#"),
            h("th", {}, "When"),
            h("th", {}, "Who"),
            h("th", {}, "Problem"),
            h("th", {}, "Lang"),
            h("th", {}, "Verdict"),
            h("th", {}, "Time / Mem"),
            h("th", {}, "")
          )
        ),
        h(
          "tbody",
          {},
          ...filtered.map((r) => {
            const verdictCls =
              r.verdictKind === "ac" ? "is-ac" : r.verdictKind === "testing" ? "is-testing" : "is-wa";
            return h(
              "tr",
              {},
              h(
                "td",
                { class: "cfp-mono" },
                r.contestId && r.id
                  ? h(
                      "button",
                      {
                        type: "button",
                        class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
                        onClick: () => openModalForRow(r),
                      },
                      r.id
                    )
                  : r.id
              ),
              h("td", { class: "cfp-muted", style: { fontSize: "12px", whiteSpace: "nowrap" } }, r.when),
              h("td", { style: { fontWeight: "600" } }, r.who),
              h(
                "td",
                {},
                r.problemHref
                  ? h("a", { href: r.problemHref, style: { fontWeight: "600" } }, r.problemName)
                  : r.problemName
              ),
              h("td", { class: "cfp-muted", style: { fontSize: "12px" } }, r.lang),
              h("td", {}, h("span", { class: `cfp-verdict ${verdictCls}` }, r.verdictText)),
              h(
                "td",
                { class: "cfp-mono cfp-muted", style: { fontSize: "12px", whiteSpace: "nowrap" } },
                [r.time, r.memory].filter(Boolean).join(" · ")
              ),
              h(
                "td",
                { style: { textAlign: "right" } },
                r.contestId && r.id
                  ? h(
                      "button",
                      {
                        type: "button",
                        class: "cfp-btn cfp-btn-sm cfp-btn-secondary",
                        onClick: () => openModalForRow(r),
                      },
                      "Inspect"
                    )
                  : null
              )
            );
          })
        )
      );

      listCard.replaceChildren(h("div", { style: { overflowX: "auto" } }, tbl));
    }

    const pagerEl = parsed.pages?.length
      ? h(
          "div",
          { class: "cfp-pager" },
          ...parsed.pages.map((p) =>
            p.active
              ? h("span", { class: "cfp-btn cfp-btn-sm cfp-btn-primary" }, p.label)
              : h("a", { href: p.href, class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, p.label)
          )
        )
      : null;

    const headingTitle =
      route.mode === "contest_my" && route.contestId
        ? `Contest ${route.contestId} · My Submissions`
        : parsed.pageTitle || "Submissions Status";

    bodyEl.append(
      ...[
        h(
          "div",
          { class: "cfp-hero" },
          h(
            "div",
            {},
            h("h1", { class: "cfp-h1" }, headingTitle),
            h(
              "p",
              { class: "cfp-muted", style: { marginTop: "4px" } },
              "Click any submission or Inspect to view source code and judged/failing test cases."
            )
          ),
          countEl
        ),
        subTabsRow,
        h(
          "div",
          { class: "cfp-filter-panel" },
          h("div", { class: "cfp-filter-row" }, searchInp, verdictSeg)
        ),
        listCard,
        pagerEl,
      ].filter(Boolean)
    );

    pageEl.append(topbar, bodyEl);
    document.body.appendChild(pageEl);
    renderRows();
  };
})();
