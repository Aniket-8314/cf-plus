# Contributing to CF+

Thanks for helping improve **CF+**! Everything in CF+ runs as a zero-build Manifest V3 Chrome extension — no bundler or external server is required.

## Repository Layout

```text
cf-plus/
├── manifest.json              # MV3 manifest, permissions, content_scripts
├── content/
│   ├── early.js               # document_start theme pre-set & anti-FOUC guard
│   ├── cfplus.css             # Shared CSS design tokens (Warm Cream / Slate Dark)
│   ├── config.js              # Themes, languages, compiler matchers, snippets
│   ├── storage.js             # chrome.storage.local + IndexedDB problemset cache
│   ├── router.js              # URL matcher for Problem IDE, Problemset, Contest, Status
│   ├── parser.js              # Codeforces DOM parsers (problem, samples, contest, status)
│   ├── api.js                 # Codeforces REST API & cached page helpers
│   ├── submit.js              # Main-world FormData submission & live verdict polling
│   ├── page_bridge.js         # MAIN-world bridge (tokens, submit fetch, MathJax typeset)
│   ├── ui.js                  # Shared DOM helper `h`, SVG brand, dialogs, diff viewer
│   ├── problemset_view.js     # /problemset Explorer
│   ├── contest_view.js        # /contest/<id> & /gym/<id> Problem List
│   ├── submissions_view.js    # /contest/<id>/my & /problemset/status Debugger
│   └── main.js                # Entrypoint & full split-pane Problem IDE
├── editor/
│   ├── editor.html            # Sandboxed Monaco + WASM iframe page
│   ├── clipboard_guard.js     # Safe Permissions-Policy guard for Monaco clipboard probe
│   ├── editor.js              # Bundled Monaco & runner worker host
│   ├── cf_enhancer.js         # Custom CF+ Monaco themes, Vim engine, snippet anchor
│   ├── workers/               # Web Workers (cpp, python, js, ruby)
│   └── vendor/                # Offline WASM runtimes (Clang, Pyodide, Ruby)
└── tests/
    └── verify_cfplus.mjs      # Node VM smoke & regression suite
```

## Local Development Workflow

1. Clone the repository and open `chrome://extensions` in Chrome, Edge, or Brave.
2. Enable **Developer mode** and click **Load unpacked**, selecting the repository folder (`cf-plus`).
3. Edit files under `content/` or `editor/`.
4. Run syntax + unit checks:
   ```bash
   npm test
   ```
5. Click **Reload** on CF+ in `chrome://extensions` and hard-refresh the Codeforces tab (`Ctrl+Shift+R`).

## Guidelines

- **No bundler / ES modules in `content/`**: Scripts under `content/` share the `window.__CFPlus` namespace sequentially via `manifest.json`.
- **Safe DOM updates**: Never pass `null` or `false` directly into native `Element.append()` or `Element.replaceChildren()` without `.filter(Boolean)` (native DOM stringifies them into `"null"` / `"false"`). Use `CF.ui.h(...)` or `.filter(Boolean)`.
- **Theme CSS isolation**: Scope component rules inside `.cfp-app`, `.cfp-page`, or `.cfp-dialog` and use CSS custom properties (`--cfp-*`) so both **Warm Cream** and **Slate Dark** stay consistent against Codeforces styles.
- **No external backends**: Keep all execution, storage, and Codeforces requests strictly client-side.

## Releasing a New Version

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml) whenever a `v*` tag is pushed:

1. Update `"version"` in both `manifest.json` and `package.json` (e.g. `0.2.0`), and add release highlights to [`CHANGELOG.md`](CHANGELOG.md).
2. Run `npm test` to confirm all checks pass.
3. Commit and tag the release:
   ```bash
   git commit -am "chore: release v0.2.0"
   git tag -a v0.2.0 -m "CF+ v0.2.0"
   git push origin main --tags
   ```
4. GitHub Actions automatically verifies tests, validates that the tag matches `manifest.json` and `package.json`, builds `cf-plus-v0.2.0.zip`, and publishes the GitHub Release.
