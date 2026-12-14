"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  /**
   * Parses Codeforces URLs into problem-solving routes:
   * - kind: "problem" (split-pane IDE)
   * - kind: "problemset" (Problemset Explorer)
   * - kind: "contest" (Contest Problem List)
   * - kind: "submissions" (Contest/Problemset Submissions Debugger)
   */
  CF.parseRoute = (pathname = location.pathname) => {
    let m = /^\/contest\/(\d+)\/my\/?$/.exec(pathname);
    if (m) {
      return {
        kind: "submissions",
        mode: "contest_my",
        contestId: m[1],
        page: 1,
        contestUrl: `/contest/${m[1]}`,
        problemsetUrl: `/problemset`,
      };
    }

    m = /^\/problemset\/status(?:\/page\/(\d+))?\/?$/.exec(pathname);
    if (m) {
      return {
        kind: "submissions",
        mode: "problemset_status",
        page: m[1] ? Number(m[1]) : 1,
        problemsetUrl: `/problemset`,
      };
    }

    m = /^\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)\/?$/.exec(pathname);
    if (m) {
      const contestId = m[1];
      const index = m[2].toUpperCase();
      return {
        kind: "problem",
        mode: "problemset",
        contestId,
        index,
        problemKey: `${contestId}:${index}`,
        contestUrl: `/contest/${contestId}`,
        problemsetUrl: `/problemset`,
        submitUrl: `/problemset/submit`,
        statusUrl: `/problemset/status`,
        buildProblemUrl: (idx) => `/problemset/problem/${contestId}/${idx}`,
      };
    }

    m = /^\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)\/?$/.exec(pathname);
    if (m) {
      const contestId = m[1];
      const index = m[2].toUpperCase();
      return {
        kind: "problem",
        mode: "contest",
        contestId,
        index,
        problemKey: `${contestId}:${index}`,
        contestUrl: `/contest/${contestId}`,
        problemsetUrl: `/problemset`,
        submitUrl: `/contest/${contestId}/submit`,
        statusUrl: `/contest/${contestId}/my`,
        buildProblemUrl: (idx) => `/contest/${contestId}/problem/${idx}`,
      };
    }

    m = /^\/gym\/(\d+)\/problem\/([A-Za-z0-9]+)\/?$/.exec(pathname);
    if (m) {
      const contestId = m[1];
      const index = m[2].toUpperCase();
      return {
        kind: "problem",
        mode: "gym",
        contestId,
        index,
        problemKey: `gym:${contestId}:${index}`,
        contestUrl: `/gym/${contestId}`,
        problemsetUrl: `/gyms`,
        submitUrl: `/gym/${contestId}/submit`,
        statusUrl: `/gym/${contestId}/my`,
        buildProblemUrl: (idx) => `/gym/${contestId}/problem/${idx}`,
      };
    }

    m = /^\/problemset(?:\/page\/(\d+))?\/?$/.exec(pathname);
    if (m) {
      return {
        kind: "problemset",
        page: m[1] ? Number(m[1]) : 1,
        problemsetUrl: `/problemset`,
      };
    }

    m = /^\/(contest|gym)\/(\d+)(?:\/problems)?\/?$/.exec(pathname);
    if (m) {
      const mode = m[1];
      const contestId = m[2];
      return {
        kind: "contest",
        mode,
        contestId,
        contestUrl: `/${mode}/${contestId}`,
        problemsetUrl: mode === "gym" ? `/gyms` : `/problemset`,
        buildProblemUrl: (idx) => `/${mode}/${contestId}/problem/${idx}`,
      };
    }

    return null;
  };

  /**
   * Parses Codeforces /problemset query parameters (?tags=...&order=...).
   */
  CF.parseProblemsetQuery = (search = location.search) => {
    const params = new URLSearchParams(search || "");
    const rawTags = params.get("tags") || "";
    const rawOrder = params.get("order") || "";

    const tags = [];
    let tagCombine = "and";
    let minRating = "";
    let maxRating = "";

    for (const part of rawTags.split(",")) {
      const tok = part.trim();
      if (!tok) continue;
      if (tok === "combine-tags-by-or") {
        tagCombine = "or";
        continue;
      }
      const rangeMatch = /^(\d*)-(\d*)$/.exec(tok);
      if (rangeMatch && (rangeMatch[1] || rangeMatch[2])) {
        if (rangeMatch[1]) minRating = rangeMatch[1];
        if (rangeMatch[2]) maxRating = rangeMatch[2];
        continue;
      }
      if (!tags.includes(tok)) tags.push(tok);
    }

    const orderMap = {
      BY_RATING_DESC: "rating_desc",
      BY_RATING_ASC: "rating_asc",
      BY_SOLVED_DESC: "solved_desc",
    };

    return {
      tags,
      tagCombine,
      minRating,
      maxRating,
      sort: orderMap[rawOrder] || "newest",
    };
  };

  CF.buildProblemsetSearch = ({ tags, tagCombine, minRating, maxRating, sort }) => {
    const params = new URLSearchParams();
    const tagParts = [];
    if (tagCombine === "or" && tags.length > 1) {
      tagParts.push("combine-tags-by-or");
    }
    for (const t of tags) tagParts.push(t);
    if (minRating || maxRating) {
      tagParts.push(`${minRating || ""}-${maxRating || ""}`);
    }
    if (tagParts.length) {
      params.set("tags", tagParts.join(","));
    }
    const revOrder = {
      rating_desc: "BY_RATING_DESC",
      rating_asc: "BY_RATING_ASC",
      solved_desc: "BY_SOLVED_DESC",
    };
    if (revOrder[sort]) {
      params.set("order", revOrder[sort]);
    }
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  };
})();
