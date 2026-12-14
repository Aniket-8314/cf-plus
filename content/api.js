"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  const memCache = new Map();
  const API_BASE = "https://codeforces.com/api";

  async function fetchJsonCached(cacheKey, url, ttlMs = 60000) {
    const now = Date.now();
    const hit = memCache.get(cacheKey);
    if (hit && now - hit.ts < ttlMs) return hit.data;

    try {
      const ss = sessionStorage.getItem(cacheKey);
      if (ss) {
        const parsed = JSON.parse(ss);
        if (parsed && now - parsed.ts < ttlMs) {
          memCache.set(cacheKey, parsed);
          return parsed.data;
        }
      }
    } catch {
      // ignore sessionStorage errors
    }

    const resp = await fetch(url, { credentials: "omit" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = await resp.json();
    if (json.status !== "OK") throw new Error(json.comment || "CF API error");

    const entry = { ts: now, data: json.result };
    memCache.set(cacheKey, entry);
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(entry));
    } catch {
      // ignore quota errors
    }
    return json.result;
  }

  CF.api = {
    async getContestProblems(contestId) {
      try {
        const res = await fetchJsonCached(
          `cfp:contest:${contestId}`,
          `${API_BASE}/contest.standings?contestId=${encodeURIComponent(contestId)}&from=1&count=1`,
          120000
        );
        return {
          contest: res.contest || null,
          problems: Array.isArray(res.problems) ? res.problems : [],
        };
      } catch {
        return { contest: null, problems: [] };
      }
    },

    async getUserSubmissions(handle, count = 25, bypassCache = false) {
      if (!handle) return [];
      const url = `${API_BASE}/user.status?handle=${encodeURIComponent(handle)}&from=1&count=${count}`;
      try {
        if (bypassCache) {
          const resp = await fetch(url, { credentials: "omit", cache: "no-store" });
          if (!resp.ok) return [];
          const json = await resp.json();
          return json.status === "OK" && Array.isArray(json.result) ? json.result : [];
        }
        const res = await fetchJsonCached(`cfp:status:${handle}:${count}`, url, 30000);
        return Array.isArray(res) ? res : [];
      } catch {
        return [];
      }
    },

    async getContestUserStatus(contestId, handle, count = 40) {
      if (!handle || !contestId) return [];
      const url = `${API_BASE}/contest.status?contestId=${encodeURIComponent(contestId)}&handle=${encodeURIComponent(handle)}&from=1&count=${count}`;
      try {
        const resp = await fetch(url, { credentials: "omit", cache: "no-store" });
        if (!resp.ok) return [];
        const json = await resp.json();
        return json.status === "OK" && Array.isArray(json.result) ? json.result : [];
      } catch {
        return [];
      }
    },

    /**
     * Fetches the full Codeforces problemset catalog and caches it in IndexedDB for 6 hours.
     */
    async getProblemset(forceRefresh = false) {
      const CACHE_KEY = "problemset_v1";
      const TTL = 6 * 60 * 60 * 1000;
      if (!forceRefresh && CF.idbCache) {
        const cached = await CF.idbCache.get(CACHE_KEY, TTL);
        if (cached && Array.isArray(cached.problems)) return cached;
      }

      const resp = await fetch(`${API_BASE}/problemset.problems`, { credentials: "omit" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      if (json.status !== "OK") throw new Error(json.comment || "Failed to load problemset");

      const statsMap = {};
      for (const st of json.result.problemStatistics || []) {
        statsMap[`${st.contestId}:${String(st.index).toUpperCase()}`] = st.solvedCount || 0;
      }

      const problems = (json.result.problems || []).map((p) => {
        const idx = String(p.index || "").toUpperCase();
        const key = `${p.contestId}:${idx}`;
        return {
          contestId: p.contestId,
          index: idx,
          key,
          name: p.name || "",
          rating: p.rating || null,
          tags: Array.from(new Set(Array.isArray(p.tags) ? p.tags : [])),
          solvedCount: statsMap[key] || 0,
        };
      });

      const out = { problems };
      if (CF.idbCache) void CF.idbCache.set(CACHE_KEY, out);
      return out;
    },

    /**
     * Fetches up to 1000 recent submissions for status badges on Problemset Explorer.
     */
    async getUserStatusMap(handle, forceRefresh = false) {
      if (!handle) return {};
      const CACHE_KEY = `user_status_map:${handle}`;
      const TTL = 10 * 60 * 1000;
      if (!forceRefresh && CF.idbCache) {
        const cached = await CF.idbCache.get(CACHE_KEY, TTL);
        if (cached) return cached;
      }
      const list = await this.getUserSubmissions(handle, 1000, forceRefresh);
      const map = {};
      for (const s of list) {
        if (!s.contestId || !s.problem?.index) continue;
        const key = `${s.contestId}:${String(s.problem.index).toUpperCase()}`;
        if (s.verdict === "OK") {
          map[key] = "ac";
        } else if (map[key] !== "ac") {
          map[key] = "wa";
        }
      }
      if (CF.idbCache && Object.keys(map).length > 0) {
        void CF.idbCache.set(CACHE_KEY, map);
      }
      return map;
    },

    /**
     * Paginates user.status up to 5,000 submissions for complete solved history.
     */
    async syncFullUserStatusMap(handle, onProgress) {
      if (!handle) return {};
      const map = {};
      const pageSize = 1000;
      const maxPages = 5;
      for (let page = 0; page < maxPages; page++) {
        const from = page * pageSize + 1;
        onProgress?.(`Syncing submissions ${from}–${from + pageSize - 1}...`);
        const url = `${API_BASE}/user.status?handle=${encodeURIComponent(handle)}&from=${from}&count=${pageSize}`;
        const resp = await fetch(url, { credentials: "omit", cache: "no-store" });
        if (!resp.ok) break;
        const json = await resp.json();
        if (json.status !== "OK" || !Array.isArray(json.result) || !json.result.length) break;

        for (const s of json.result) {
          if (!s.contestId || !s.problem?.index) continue;
          const key = `${s.contestId}:${String(s.problem.index).toUpperCase()}`;
          if (s.verdict === "OK") map[key] = "ac";
          else if (map[key] !== "ac") map[key] = "wa";
        }

        if (json.result.length < pageSize) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      if (CF.idbCache && Object.keys(map).length > 0) {
        await CF.idbCache.set(`user_status_map:${handle}`, map);
      }
      return map;
    },

    /**
     * Fetches user's live contest rank & solved count via contest.standings.
     */
    async getContestUserRank(contestId, handle) {
      if (!contestId || !handle) return null;
      try {
        const res = await fetchJsonCached(
          `cfp:rank:${contestId}:${handle}`,
          `${API_BASE}/contest.standings?contestId=${encodeURIComponent(contestId)}&handles=${encodeURIComponent(handle)}&showUnofficial=true`,
          45000
        );
        const row = res?.rows?.[0];
        if (!row) return null;
        const solvedCount = (row.problemResults || []).filter((r) => (r.points || 0) > 0).length;
        return {
          rank: row.rank,
          points: row.points,
          penalty: row.penalty,
          solvedCount,
          participantType: row.party?.participantType || "",
        };
      } catch {
        return null;
      }
    },

    /**
     * Fetches recent Accepted submissions for a given problem (for upsolving reference).
     */
    async getRecentAcceptedForProblem(contestId, index) {
      if (!contestId || !index) return [];
      try {
        const res = await fetchJsonCached(
          `cfp:ac_list:${contestId}`,
          `${API_BASE}/contest.status?contestId=${encodeURIComponent(contestId)}&from=1&count=100`,
          60000
        );
        const targetIdx = String(index).toUpperCase();
        const seenAuthors = new Set();
        const out = [];
        for (const s of res || []) {
          if (s.verdict !== "OK") continue;
          if (String(s.problem?.index || "").toUpperCase() !== targetIdx) continue;
          const handle = s.author?.members?.[0]?.handle || "unknown";
          if (seenAuthors.has(handle)) continue;
          seenAuthors.add(handle);
          out.push(s);
          if (out.length >= 20) break;
        }
        return out;
      } catch {
        return [];
      }
    },

    /**
     * Fetches submission source code and judged test details (Input / Output / Answer) from Codeforces.
     */
    async fetchSubmissionSource(contestId, submissionId) {
      try {
        const url = new URL(`/contest/${contestId}/submission/${submissionId}`, location.origin).href;
        const resp = await fetch(url, { credentials: "include" });
        if (!resp.ok) return { ok: false, error: `HTTP ${resp.status}` };
        const html = await resp.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        const srcEl = doc.querySelector("#program-source-text");
        if (!srcEl) {
          return { ok: false, error: "Source code is private or unavailable on this page." };
        }

        const tests = [];
        const testNodes = doc.querySelectorAll(".tests-list .test-for-popup, .roundbox .file");
        for (const tn of testNodes) {
          const infoText = (tn.querySelector(".infoline")?.textContent || "").replace(/\s+/g, " ").trim();
          const input = (tn.querySelector(".input-view pre")?.textContent || "").trimEnd();
          const output = (tn.querySelector(".output-view pre")?.textContent || "").trimEnd();
          const answer = (tn.querySelector(".answer-view pre")?.textContent || "").trimEnd();
          const checker = (tn.querySelector(".checker-comment-view pre")?.textContent || "").trimEnd();
          if (input || output || answer) {
            tests.push({ infoText, input, output, answer, checker });
          }
        }

        return { ok: true, code: srcEl.textContent || "", tests };
      } catch (err) {
        return { ok: false, error: err.message || "Failed to fetch submission" };
      }
    },

    /**
     * Fetches a Codeforces Tutorial blog entry and extracts sections matching the current problem.
     */
    async fetchEditorialSection({ tutorialUrl, contestId, index, title }) {
      const absUrl = new URL(tutorialUrl, location.origin).href;
      const cacheKey = `cfp:editorial:${absUrl}`;
      let html = null;
      try {
        html = sessionStorage.getItem(cacheKey);
      } catch {
        // ignore
      }
      if (!html) {
        const resp = await fetch(absUrl, { credentials: "include" });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        html = await resp.text();
        try {
          if (html.length < 400000) sessionStorage.setItem(cacheKey, html);
        } catch {
          // ignore quota
        }
      }

      const doc = new DOMParser().parseFromString(html, "text/html");
      const content = doc.querySelector(".ttypography");
      if (!content) return { found: false, url: absUrl, html: "" };

      // Clean unsafe elements
      for (const bad of content.querySelectorAll("script, iframe, object, embed")) {
        bad.remove();
      }

      // Convert CF .spoiler blocks into collapsible <details> elements
      for (const sp of content.querySelectorAll(".spoiler")) {
        const titleEl = sp.querySelector(".spoiler-title");
        const bodyEl = sp.querySelector(".spoiler-content");
        const details = doc.createElement("details");
        details.className = "cfp-spoiler-box";
        const summary = doc.createElement("summary");
        summary.textContent = (titleEl?.textContent || "Hint / Solution").trim();
        const inner = doc.createElement("div");
        inner.className = "cfp-spoiler-content";
        if (bodyEl) {
          while (bodyEl.firstChild) inner.appendChild(bodyEl.firstChild);
        }
        details.appendChild(summary);
        details.appendChild(inner);
        sp.replaceWith(details);
      }

      // Attempt to isolate the section for (contestId, index, title)
      const cleanTitle = (title || "").replace(/^[A-Za-z0-9]+\.\s*/, "").trim().toLowerCase();
      const idxUpper = String(index).toUpperCase();
      const problemPattern = new RegExp(
        `(^|\\b)(?:${contestId}${idxUpper}|Problem\\s+${idxUpper}|${idxUpper}\\.)\\b`,
        "i"
      );

      const children = Array.from(content.children);
      let startIdx = -1;
      for (let i = 0; i < children.length; i++) {
        const el = children[i];
        const txt = (el.textContent || "").trim();
        const isHeading = /^H[1-6]$/.test(el.tagName) || (el.tagName === "P" && el.querySelector("b, strong") && txt.length < 140);
        if (!isHeading) continue;
        if (problemPattern.test(txt) || (cleanTitle && txt.toLowerCase().includes(cleanTitle))) {
          startIdx = i;
          break;
        }
      }

      if (startIdx !== -1) {
        const nextProblemPattern = /(^|\b)(?:\d+[A-Z]\d*|Problem\s+[A-Z]\d*|[A-Z]\d*\.\s+\S)/;
        const sectionNodes = [children[startIdx].cloneNode(true)];
        for (let i = startIdx + 1; i < children.length; i++) {
          const el = children[i];
          const txt = (el.textContent || "").trim();
          const isHeading = /^H[1-6]$/.test(el.tagName) || (el.tagName === "P" && el.querySelector("b, strong") && txt.length < 140);
          if (isHeading && nextProblemPattern.test(txt) && !problemPattern.test(txt)) {
            break;
          }
          sectionNodes.push(el.cloneNode(true));
        }
        const wrapper = doc.createElement("div");
        sectionNodes.forEach((n) => wrapper.appendChild(n));
        return { found: true, matchedSection: true, url: absUrl, html: wrapper.innerHTML };
      }

      return { found: true, matchedSection: false, url: absUrl, html: content.innerHTML };
    },

    /**
     * Fetches live per-problem solve counts from /contest/<id> (cached 45s).
     */
    async getContestSolveCounts(contestId) {
      if (!contestId) return {};
      const cacheKey = `cfp:solvecnts:${contestId}`;
      try {
        const ss = sessionStorage.getItem(cacheKey);
        if (ss) {
          const parsed = JSON.parse(ss);
          if (parsed && Date.now() - parsed.ts < 45000) return parsed.data || {};
        }
      } catch {
        // ignore
      }
      try {
        const resp = await fetch(new URL(`/contest/${contestId}`, location.origin).href, {
          credentials: "include",
        });
        if (!resp.ok) return {};
        const html = await resp.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        const out = {};
        for (const tr of doc.querySelectorAll("table.problems tr")) {
          const idLink = tr.querySelector("td.id a");
          if (!idLink) continue;
          const idx = (idLink.textContent || "").trim().toUpperCase();
          const cntLink = tr.querySelector("a[href*='/status/'], td:last-child a");
          const raw = (cntLink?.textContent || "").trim();
          const m = /(\d+)/.exec(raw);
          if (idx && m) out[idx] = Number(m[1]);
        }
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: out }));
        } catch {
          // ignore
        }
        return out;
      } catch {
        return {};
      }
    },
  };
})();
