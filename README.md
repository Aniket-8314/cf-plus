# CF+

**A modern, LeetCode-style interface for [Codeforces](https://codeforces.com/problemset) — with a Monaco code editor, one-click submit, failing test debugger, and a Run button that compiles your code right in the browser.**

CF+ is a free, open-source Chrome extension. It works *on top of* `codeforces.com`: your Codeforces account, submissions and verdicts stay exactly where they are. No servers, no accounts, no tracking.

![CF+ problem-solving workspace](docs/screenshots/ide-workspace.jpg)

<table>
<tr>
<td><img src="docs/screenshots/problemset-explorer.jpg" alt="Problemset Explorer"></td>
<td><img src="docs/screenshots/snippets-library.jpg" alt="Code Snippets Library"></td>
</tr>
<tr>
<td align="center">Problemset Explorer with search, tags, filters and solve sync</td>
<td align="center">Smart Code Snippets inserted right above <code>void solve()</code></td>
</tr>
<tr>
<td colspan="2" align="center">
  <img src="docs/screenshots/practice-mix.jpg" alt="Practice Mix" width="70%"><br/>
  <sub><b>Practice Mix</b> — roll 3 random unsolved problems matching your active filters</sub>
</td>
</tr>
</table>

---

## Features

- **Problemset Explorer:** search 10,000+ cached problems by ID or name (`/`), filter by tags (AND/OR), rating presets, and status (`All` / `Unsolved` / `Solved` / `Attempted` / `Bookmarked` / `Upsolve`), plus **Sync Solves**, **Mix 3**, **Pick Random**, and **Hide Spoilers**.
- **Workspace:** problem statement (with native MathJax formulas, quick `10^9+7` / `998244353` modulo copy, and permanent text highlighting) on the left, [Monaco](https://microsoft.github.io/monaco-editor/) (the VS Code editor) on the right. Resizable horizontally and vertically; drafts save automatically per problem and language.
- **Run:** compiles or interprets your code **inside the browser** and checks it against the statement examples, individual cases (**Run Sample**), multi-test-case splits (**Split `t`**), and saved **Custom** test cases with optional Expected Output diff checking. Passed is green, wrong output shows a line-by-line diff, time limits and runtime errors are surfaced clearly.
- **Submit & Live Verdicts:** one click (or `Ctrl+Enter`) submits using your logged-in Codeforces session and polls the **Verdict** tab live (with a **Copy Code & Open CF Submit** fallback if human verification triggers).
- **Editorial & Failed Test Inspector:** read the problem's editorial inline, compare recent Accepted submissions, and inspect failing test **Input**, **Your Output**, **Jury Answer**, or load a failing input straight into **Custom**.
- **Bookmarks, Upsolve Queue & Notes:** saved locally on your device with JSON export/import backup.
- **Contests & CF Navigation:** clean contest dashboards (`/contest/<id>`, `/gym/<id>`), submission status filtering, a **CF Pages** menu (Contests, Gym, Edu, Ratings, CF Account Settings), and a bottom-right **Quick-Return Dock** to jump right back to your problem or explorer.
- **Warm Cream & Slate Dark themes:** synced cleanly with Monaco Editor on a subtle grid canvas, plus an optional built-in **Vim mode**.
- **Safe:** turns on cleanly only on supported views; you can switch pages via **CF Pages** or leave any unsupported Codeforces page untouched.

### Run: supported languages

| Language | Runs with | Notes |
| --- | --- | --- |
| C++ (`C++11` / `17` / `20` / `23`) | Clang 22 (WebAssembly) | First run per C++ version prepares `bits/stdc++.h` (~20–30 s, cached in IndexedDB after) |
| C (`GNU GCC C11`) | Clang 22 (WebAssembly, `-std=c99`) | |
| Python (`PyPy 3` / `Python 3`) | Pyodide (CPython 3.12) | PyPy isn't available locally; `Python 2.7` is submit-only |
| Ruby (`Ruby 3.2`) | `ruby.wasm` 3.2 | |
| JavaScript (`Node.js` / `V8`) | QuickJS + Node shim | `fs.readFileSync(0)`, `readline`, `process.stdin/stdout`, `console` |

Java (`21` / `8`), Kotlin (`2.2` / `1.9` / `1.7`), Rust (`1.89`), Go (`1.22`), C# (`13` / `10` / `8` / `Mono`), and Python `2.7` have no in-browser runtime yet — Monaco editing, templates, drafts, and **Submit** work as normal (use Codeforces Custom Invocation when local Run isn't available).

> **Local Run is not Codeforces judging.** It uses a different compiler and browser runtime. C++ differences: Clang + libc++ instead of GCC, no `try`/`throw` (`-fno-exceptions`), `long` is 32-bit, no `pb_ds`, and deep recursion (~10,000+ levels) can overflow the browser's stack. Always **Submit** for the official verdict.

---

## Install

### Option A — download a release (recommended, no tools needed)

1. Go to the [Releases](../../releases) page and download `cf-plus-vX.Y.Z.zip`.
2. Unzip it into a folder you'll keep (for example `Documents/cf-plus`).
3. Open `chrome://extensions` in Chrome (or Edge: `edge://extensions`).
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the unzipped folder (the one containing `manifest.json`).
6. Open <https://codeforces.com/problemset> — done.

### Option B — clone from GitHub (no build step)

Requirements: Git (no bundler or Node install needed to run the extension).

```sh
git clone https://github.com/Aniket-8314/cf-plus.git
```

Then load the `cf-plus` folder directly with **Load unpacked** (steps 3–5 above).

To update later: download the newer release ZIP (or run `git pull`), then click the reload icon on CF+ in `chrome://extensions`. Your local drafts, templates, snippets, notes, and bookmarks stay preserved in browser storage.

---

## Usage

| Action | How |
| --- | --- |
| Search problems | Type in the Problemset search box (`/` focuses it) |
| Run on examples or custom input | **Run** button or `Ctrl+'` (`Cmd+'` on macOS) |
| Run a single sample | **Run Sample** inside the selected sample tab |
| Split multi-test-case input | **Split t** button on multi-test sample tabs |
| Add custom test cases | **Custom** tab → **+ Add** (with optional Expected Output diff) |
| Submit to Codeforces | **Submit** button or `Ctrl+Enter` (`Cmd+Enter` on macOS) |
| Insert helper snippets / manage templates | **Snippets** / **Template** in the editor toolbar |
| Load or download code file | Drag and drop a file onto the editor, or click Download |
| Bigger editor | Expand button in the editor toolbar; drag split handles to resize |
| Jump to other Codeforces pages & back | **CF Pages** dropdown, then bottom-right **CF+ Quick-Return Dock** |

---

## Privacy

- The only permission is `storage`, and CF+ only runs on `https://codeforces.com/*`.
- No servers, analytics, or tracking. Your code never leaves your browser during local **Run**.
- Drafts, templates, snippets, notes, bookmarks, highlights, and custom test cases live strictly in `chrome.storage.local` and `IndexedDB`.
- Submissions go directly to Codeforces using your existing browser session. CF+ never sees or stores your password.

---

## How it works

| Part | Where | What it does |
| --- | --- | --- |
| Content scripts & views | `content/` | Builds the CF+ Problemset Explorer, Contest Dashboard, Submissions Debugger, and Split IDE workspace |
| Codeforces parsers & API | `content/parser.js`, `content/api.js` | Extracts statements, samples, editorials, standings/status, and caches the catalog in IndexedDB |
| Editor & Vim/Snippets | `editor/` | Bundled Monaco Editor inside an extension iframe (`editor.html`) with custom CF+ themes, Vim mode, and snippet anchor |
| Run engine | `editor/workers/`, `editor/vendor/` | One Web Worker per language running Clang, Pyodide, QuickJS, and `ruby.wasm` completely offline |
| Submit & Main-World bridge | `content/submit.js`, `content/page_bridge.js` | Reads Codeforces form tokens, submits via `FormData` from your session, and polls live verdicts |

---

## Development

No build step is needed — edit files in `content/` or `editor/`, click **Reload** in `chrome://extensions`, and refresh your Codeforces tab (`Ctrl+Shift+R`).

```sh
npm test    # runs tests/verify_cfplus.mjs (Node 20+ required, zero external npm dependencies)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full directory map, coding guidelines, and release checklist.

### Automated releases

Pushing a version tag (`v*`) triggers [`.github/workflows/release.yml`](.github/workflows/release.yml), which checks JS syntax, runs `npm test`, verifies `manifest.json` and `package.json` versions match the tag, packages `cf-plus-vX.Y.Z.zip` with only the extension files (`manifest.json`, `content/`, `editor/`, `LICENSE`, `README.md`), and publishes a GitHub Release automatically.

---

## Contributing

Issues and pull requests are welcome. Check [CONTRIBUTING.md](CONTRIBUTING.md) and please make sure `npm test` and `node --check` pass before opening a pull request.

## License

[MIT](LICENSE). CF+ is an independent project and is not affiliated with Codeforces. Problem statements and contest materials belong to their respective authors and Codeforces; CF+ renders pages from `codeforces.com` in your browser and does not redistribute them. Bundled runtimes keep their own licenses (Clang/LLVM: Apache-2.0 with LLVM exception; Pyodide: MPL-2.0; `ruby.wasm`: MIT; QuickJS: MIT; Monaco Editor: MIT).
