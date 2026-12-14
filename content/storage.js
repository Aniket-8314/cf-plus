"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  const hasChromeStorage = () =>
    typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

  const getRaw = (keys) =>
    new Promise((resolve) => {
      if (hasChromeStorage()) {
        chrome.storage.local.get(keys, (res) => resolve(res || {}));
      } else {
        const out = {};
        if (keys === null) {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith("cfp:")) {
              try {
                out[k.slice(4)] = JSON.parse(localStorage.getItem(k));
              } catch {
                // ignore
              }
            }
          }
          resolve(out);
          return;
        }
        const list = Array.isArray(keys) ? keys : [keys];
        for (const k of list) {
          try {
            const v = localStorage.getItem("cfp:" + k);
            if (v !== null) out[k] = JSON.parse(v);
          } catch {
            // ignore
          }
        }
        resolve(out);
      }
    });

  const setRaw = (obj) =>
    new Promise((resolve) => {
      if (hasChromeStorage()) {
        chrome.storage.local.set(obj, () => resolve());
      } else {
        for (const [k, v] of Object.entries(obj)) {
          try {
            localStorage.setItem("cfp:" + k, JSON.stringify(v));
          } catch {
            // ignore
          }
        }
        resolve();
      }
    });

  const removeRaw = (keys) =>
    new Promise((resolve) => {
      if (hasChromeStorage()) {
        chrome.storage.local.remove(keys, () => resolve());
      } else {
        const list = Array.isArray(keys) ? keys : [keys];
        for (const k of list) localStorage.removeItem("cfp:" + k);
        resolve();
      }
    });

  // IndexedDB cache for large datasets like the 10k+ problemset catalog
  const IDB_NAME = "cfplus-cache";
  const IDB_STORE = "kv";

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("No IDB"));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  CF.idbCache = {
    async get(key, maxAgeMs) {
      try {
        const db = await openIdb();
        return await new Promise((resolve) => {
          const tx = db.transaction(IDB_STORE, "readonly");
          const req = tx.objectStore(IDB_STORE).get(key);
          req.onsuccess = () => {
            const val = req.result;
            if (!val || (maxAgeMs && Date.now() - val.ts > maxAgeMs)) resolve(null);
            else resolve(val.data);
          };
          req.onerror = () => resolve(null);
        });
      } catch {
        return null;
      }
    },
    async set(key, data) {
      try {
        const db = await openIdb();
        await new Promise((resolve) => {
          const tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put({ ts: Date.now(), data }, key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } catch {
        // ignore
      }
    },
  };

  const VALID_THEMES = ["parchment", "espresso"];

  CF.storage = {
    async getSettings() {
      const cached = document.documentElement.dataset.cfplusTheme;
      const valid = VALID_THEMES.includes(cached);
      const defaults = {
        theme: valid ? cached : "parchment",
        themeVersion: 5,
        splitRatio: 45,
        dockHeight: 270,
        dockCollapsed: false,
        hideTags: false,
        focusMode: false,
        preferredLang: "cpp",
        preferredOption: "c++20",
        vimMode: false,
        fontSize: 14,
        tabSize: 4,
        lineNumbers: "on",
        wordWrap: "off",
        minimap: false,
      };
      const res = await getRaw(["cfp_settings"]);
      const saved = res.cfp_settings || {};
      const merged = { ...defaults, ...saved };
      if (merged.themeVersion !== 5 || !VALID_THEMES.includes(merged.theme)) {
        merged.theme = "parchment";
        merged.themeVersion = 5;
      }
      return merged;
    },

    async saveSettings(patch) {
      const cur = await this.getSettings();
      const next = { ...cur, ...patch, themeVersion: 5 };
      await setRaw({ cfp_settings: next });
      if (patch.theme) {
        try {
          localStorage.setItem("cfplusTheme", patch.theme);
          localStorage.setItem("cfplusThemeVer", "5");
        } catch {
          // ignore
        }
      }
      return next;
    },

    async getDraft(problemKey, langId) {
      const key = `draft:${problemKey}:${langId}`;
      const res = await getRaw([key]);
      return res[key] ?? null;
    },

    async saveDraft(problemKey, langId, code) {
      const key = `draft:${problemKey}:${langId}`;
      await setRaw({ [key]: { code, updatedAt: Date.now() } });
    },

    async clearDraft(problemKey, langId) {
      await removeRaw([`draft:${problemKey}:${langId}`]);
    },

    async getTemplate(langId) {
      const key = `template:${langId}`;
      const res = await getRaw([key]);
      return typeof res[key] === "string" ? res[key] : null;
    },

    async saveTemplate(langId, code) {
      await setRaw({ [`template:${langId}`]: code });
    },

    async getCustomSnippets() {
      const res = await getRaw(["cfp_snippets"]);
      return Array.isArray(res.cfp_snippets) ? res.cfp_snippets : [];
    },

    async saveCustomSnippets(list) {
      await setRaw({ cfp_snippets: list });
    },

    async getBookmarks() {
      const res = await getRaw(["cfp_bookmarks"]);
      return res.cfp_bookmarks || {};
    },

    async toggleBookmark(problemKey, meta) {
      const bm = await this.getBookmarks();
      if (bm[problemKey]) {
        delete bm[problemKey];
      } else {
        bm[problemKey] = { ...meta, savedAt: Date.now() };
      }
      await setRaw({ cfp_bookmarks: bm });
      return !!bm[problemKey];
    },

    async getNotes(problemKey) {
      const key = `notes:${problemKey}`;
      const res = await getRaw([key]);
      return typeof res[key] === "string" ? res[key] : "";
    },

    async saveNotes(problemKey, text) {
      await setRaw({ [`notes:${problemKey}`]: text });
    },

    async getCustomTests(problemKey) {
      const key = `tests:${problemKey}`;
      const res = await getRaw([key]);
      return Array.isArray(res[key]) ? res[key] : [];
    },

    async saveCustomTests(problemKey, cases) {
      await setRaw({ [`tests:${problemKey}`]: cases });
    },

    async getHighlights(problemKey) {
      const key = `hl:${problemKey}`;
      const res = await getRaw([key]);
      return Array.isArray(res[key]) ? res[key] : [];
    },

    async saveHighlights(problemKey, list) {
      await setRaw({ [`hl:${problemKey}`]: list });
    },

    async getUpsolveQueue() {
      const res = await getRaw(["cfp_upsolve"]);
      return res.cfp_upsolve || {};
    },

    async setUpsolveItem(problemKey, meta) {
      const q = await this.getUpsolveQueue();
      q[problemKey] = { ...meta, updatedAt: Date.now() };
      await setRaw({ cfp_upsolve: q });
      return q;
    },

    async removeUpsolveItem(problemKey) {
      const q = await this.getUpsolveQueue();
      if (q[problemKey]) {
        delete q[problemKey];
        await setRaw({ cfp_upsolve: q });
      }
      return q;
    },

    async syncUpsolveFromStatus(problemKey, status, meta) {
      if (status === "ac") {
        return this.removeUpsolveItem(problemKey);
      }
      if (status === "wa") {
        const q = await this.getUpsolveQueue();
        if (!q[problemKey]) {
          q[problemKey] = { ...meta, addedAt: Date.now(), updatedAt: Date.now() };
          await setRaw({ cfp_upsolve: q });
        }
        return q;
      }
      return this.getUpsolveQueue();
    },

    async exportAllData() {
      const all = await getRaw(null);
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        data: all,
      };
    },

    async importAllData(payload) {
      if (!payload || typeof payload !== "object" || !payload.data || typeof payload.data !== "object") {
        throw new Error("Invalid CF+ backup file.");
      }
      await setRaw(payload.data);
      if (payload.data.cfp_settings?.theme) {
        try {
          localStorage.setItem("cfplusTheme", payload.data.cfp_settings.theme);
        } catch {
          // ignore
        }
      }
    },
  };
})();
