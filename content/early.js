"use strict";
(() => {
  const path = location.pathname;
  const isSupportedRoute =
    /^\/problemset\/problem\/\d+\/[A-Za-z0-9]+\/?$/.test(path) ||
    /^\/contest\/\d+\/problem\/[A-Za-z0-9]+\/?$/.test(path) ||
    /^\/gym\/\d+\/problem\/[A-Za-z0-9]+\/?$/.test(path) ||
    /^\/problemset(\/page\/\d+)?\/?$/.test(path) ||
    /^\/(contest|gym)\/\d+(\/problems)?\/?$/.test(path) ||
    /^\/contest\/\d+\/my\/?$/.test(path) ||
    /^\/problemset\/status(?:\/page\/\d+)?\/?$/.test(path);

  if (!isSupportedRoute) return;

  const root = document.documentElement;

  // Ensure <meta name="darkreader-lock"> sits inside <head> as early as possible
  const lockDarkReader = () => {
    const head = document.head;
    if (head && !head.querySelector('meta[name="darkreader-lock"]')) {
      const m = document.createElement("meta");
      m.name = "darkreader-lock";
      head.appendChild(m);
      return true;
    }
    return Boolean(head);
  };
  if (!lockDarkReader()) {
    const obs = new MutationObserver(() => {
      if (lockDarkReader()) obs.disconnect();
    });
    obs.observe(root, { childList: true });
    document.addEventListener("DOMContentLoaded", () => {
      lockDarkReader();
      obs.disconnect();
    }, { once: true });
  }

  let activeTheme = "parchment";
  try {
    const ver = localStorage.getItem("cfplusThemeVer");
    const cachedTheme = localStorage.getItem("cfplusTheme");
    if (ver === "5" && (cachedTheme === "parchment" || cachedTheme === "espresso")) {
      activeTheme = cachedTheme;
    } else {
      localStorage.setItem("cfplusTheme", "parchment");
      localStorage.setItem("cfplusThemeVer", "5");
    }
  } catch {
    // ignore
  }
  root.dataset.cfplusTheme = activeTheme;
  root.style.colorScheme = activeTheme === "espresso" ? "only dark" : "only light";

  root.classList.add("cfplus-pending");
  setTimeout(() => {
    root.classList.remove("cfplus-pending");
  }, 2200);
})();
