"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  CF.renderContestView = async ({ route, parsed, settings, applyTheme }) => {
    const { h, icon, renderRatingChip, renderBrand, renderCfNavMenu, openBookmarksModal, openSettingsModal } = CF.ui;
    const root = document.documentElement;
    applyTheme(settings.theme);
    root.classList.remove("cfplus-pending");
    root.classList.add("cfplus-on", "cfplus-page-mode");

    let bookmarks = await CF.storage.getBookmarks();
    const pageEl = h("div", { class: "cfp-page" });
    const bodyEl = h("main", { class: "cfp-page-body" });
    const listCard = h("div", { class: "cfp-card" });

    let apiMetaByIdx = new Map();
    let statusByIdx = new Map();
    for (const p of parsed.problems) {
      if (p.status) statusByIdx.set(p.index, p.status);
    }

    const getThemeMeta = (id) => CF.THEMES.find((t) => t.id === id) || CF.THEMES[0];
    const themeSwatch = h("span", {
      class: "cfp-theme-swatch",
      style: { background: getThemeMeta(settings.theme).swatch },
    });
    const themeLabel = h("span", {}, getThemeMeta(settings.theme).label);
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
          const m = getThemeMeta(next);
          themeSwatch.style.background = m.swatch;
          themeLabel.textContent = m.label;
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
          renderList();
        },
      },
      icon("eyeOff", 13),
      settings.hideTags ? "Spoilers Hidden" : "Hide Spoilers"
    );

    const countdownChip = parsed.countdownEl
      ? h("span", { class: "cfp-chip cfp-mono" })
      : parsed.contestPhase
        ? h("span", { class: "cfp-chip" }, parsed.contestPhase)
        : null;

    if (parsed.countdownEl && countdownChip) {
      const sync = () => {
        const t = (parsed.countdownEl.textContent || "").trim();
        if (t) countdownChip.textContent = `${parsed.contestPhase ? parsed.contestPhase + " · " : ""}${t}`;
      };
      sync();
      setInterval(sync, 1000);
    }

    const topbar = h(
      "header",
      { class: "cfp-topbar" },
      renderBrand({ href: "/problemset", title: "Go to CF+ Problemset" }),
      h("span", { class: "cfp-vsep" }),
      h("a", { href: "/problemset", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, "Problemset"),
      renderCfNavMenu({ contestUrl: `/contest/${route.contestId}` }),
      h("span", { style: { fontWeight: "600", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, parsed.contestName),
      h("span", { class: "cfp-spacer" }),
      countdownChip,
      spoilerBtn,
      h(
        "button",
        {
          type: "button",
          class: "cfp-btn cfp-btn-sm cfp-btn-ghost",
          onClick: () =>
            openBookmarksModal({
              onRemoved: async () => {
                bookmarks = await CF.storage.getBookmarks();
                renderList();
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
                const m = getThemeMeta(next.theme);
                themeSwatch.style.background = m.swatch;
                themeLabel.textContent = m.label;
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
        : null
    );

    function renderList() {
      const head = h(
        "div",
        { class: "cfp-ps-head" },
        h("span", {}, ""),
        h("span", {}, "#"),
        h("span", {}, "Problem"),
        h("span", {}, "Rating"),
        h("span", {}, "Solves"),
        h("span", {}, "")
      );

      const rows = parsed.problems.map((p) => {
        const apiP = apiMetaByIdx.get(p.index);
        const st = statusByIdx.get(p.index) || p.status;
        const isBm = Boolean(bookmarks[p.key]);
        const rating = apiP?.rating || null;
        const tags = apiP?.tags || [];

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
            onClick: async () => {
              const nowOn = await CF.storage.toggleBookmark(p.key, {
                title: `${p.index}. ${p.name}`,
                url: p.href,
                rating,
              });
              bookmarks = await CF.storage.getBookmarks();
              bmBtn.classList.toggle("is-active", nowOn);
            },
          },
          icon("star", 14)
        );

        return h(
          "div",
          { class: "cfp-ps-row" },
          statusDot,
          h("span", { class: "cfp-mono", style: { fontWeight: "700" } }, p.index),
          h(
            "div",
            { style: { minWidth: "0" } },
            h("a", { href: p.href, class: "cfp-ps-title" }, h("span", { class: "cfp-link-text" }, p.name)),
            h("div", { class: "cfp-muted", style: { fontSize: "11.5px" } }, p.limitsText),
            !settings.hideTags &&
              tags.length > 0 &&
              h(
                "div",
                { class: "cfp-ps-tags" },
                ...tags.slice(0, 5).map((t) => h("span", { class: "cfp-tag-mini" }, t))
              )
          ),
          h("div", {}, renderRatingChip(rating, settings.hideTags) || h("span", { class: "cfp-muted" }, "—")),
          h("span", { class: "cfp-mono cfp-muted" }, p.solvedText || "—"),
          bmBtn
        );
      });

      listCard.replaceChildren(head, ...rows);
    }

    const navChips = h(
      "div",
      { class: "cfp-chips" },
      ...parsed.contestTabs
        .filter((t) => t.href && /\b(status|my|submissions)\b/i.test(t.label))
        .map((t) => h("a", { href: t.href, class: "cfp-btn cfp-btn-sm cfp-btn-secondary" }, t.label)),
      ...parsed.materials.map((m) =>
        h("a", { href: m.href, target: "_blank", class: "cfp-btn cfp-btn-sm cfp-btn-ghost" }, m.label, icon("external", 12))
      )
    );

    bodyEl.append(
      h(
        "div",
        { class: "cfp-page-head" },
        h(
          "div",
          {},
          h("h1", { class: "cfp-h1" }, parsed.contestName),
          h("p", { class: "cfp-muted", style: { marginTop: "4px" } }, `${parsed.problems.length} problems · Click any problem to open the CF+ split-pane IDE`)
        ),
        navChips
      ),
      listCard
    );

    pageEl.append(topbar, bodyEl);
    document.body.appendChild(pageEl);
    renderList();

    if (route.mode === "contest") {
      const [cRes, subs] = await Promise.all([
        CF.api.getContestProblems(route.contestId),
        parsed.loggedIn ? CF.api.getContestUserStatus(route.contestId, parsed.handle, 100) : Promise.resolve([]),
      ]);
      for (const p of cRes.problems || []) {
        apiMetaByIdx.set(String(p.index).toUpperCase(), p);
      }
      for (const s of subs) {
        const idx = String(s.problem?.index || "").toUpperCase();
        if (s.verdict === "OK") statusByIdx.set(idx, "ac");
        else if (statusByIdx.get(idx) !== "ac") statusByIdx.set(idx, "wa");
      }
      renderList();
    }
  };
})();
