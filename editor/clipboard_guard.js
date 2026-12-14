"use strict";
(() => {
  // Prevent Monaco's BrowserClipboardService.readResources() from emitting Chrome
  // Permissions-Policy violation errors into chrome://extensions when embedded
  // inside a host document that restricts clipboard-read on subframes.
  try {
    const policy = document.featurePolicy || document.permissionsPolicy;
    const readAllowed = policy && typeof policy.allowsFeature === "function"
      ? policy.allowsFeature("clipboard-read")
      : true;

    if (!readAllowed && navigator.clipboard) {
      const denied = () =>
        Promise.reject(new DOMException("Clipboard read not allowed by host policy", "NotAllowedError"));
      try {
        Object.defineProperty(navigator.clipboard, "read", {
          configurable: true,
          value: denied,
        });
        Object.defineProperty(navigator.clipboard, "readText", {
          configurable: true,
          value: denied,
        });
      } catch {
        // Ignore if navigator.clipboard properties are non-configurable
      }
    }
  } catch {
    // Ignore guard initialization failures
  }
})();
