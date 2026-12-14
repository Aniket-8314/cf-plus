# CF+

**Turn Codeforces into a distraction-free competitive programming workspace — problem statement, Monaco editor, offline compiler, diff tester, and one-click submit in one split view.**

CF+ runs entirely inside Chrome on top of `codeforces.com`. Your Codeforces account, rating, submissions, and verdicts stay exactly where they are — **no external servers, no accounts, no tracking.**

![CF+ Split-Pane Workspace](docs/screenshots/ide-workspace.jpg)

> **Latest (`v0.2.0`)**: Added inline **Run** support for **Java, Kotlin, Rust, Go & C#** via Codeforces Custom Test (no submission penalty). See [CHANGELOG.md](CHANGELOG.md).

---

## Why Use CF+?

- **Stay in flow:** Read the statement, write code, run examples, and submit from one tab — no switching between your local IDE, terminal, and browser.
- **Test offline in ~1 second:** Compile C++ / C / Python / JS / Ruby right in your browser via WebAssembly — zero wait for Codeforces submission queues.
- **Practice without spoilers:** Hide ratings/tags while solving, track your upsolve queue, and roll balanced random practice mixes in seconds.

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/ide-workspace.jpg" alt="Split-Pane IDE"><br/>
      <sub><b>Split-Pane IDE</b> — Statement, Monaco Editor &amp; diff runner</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/problemset-explorer.jpg" alt="Problemset Explorer"><br/>
      <sub><b>Problemset Explorer</b> — Fast filters, tags &amp; solve sync</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/snippets-library.jpg" alt="Code Snippets Library"><br/>
      <sub><b>Snippets Library</b> — Inserts helpers right above <code>void solve()</code></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/practice-mix.jpg" alt="Practice Mix"><br/>
      <sub><b>Practice Mix</b> — Roll 3 unsolved problems from your filters</sub>
    </td>
  </tr>
</table>

---

## Features & How They Help

### 1. Split-Pane Problem Workspace
- **Side-by-side statement & Monaco editor:** Drag horizontal or vertical dividers to fit your screen; full VS Code-style syntax highlighting, brackets, and auto-indent.
- **Auto-saved drafts per problem & language:** Switch between C++ and Python or revisit a problem days later without losing a line of code.
- **Built-in solve timer & problem switcher:** Track your solve time per problem and see live contest problem solve counts (`A · 4.2k`) directly in the top bar.

### 2. Instant Test Runner & Diff Debugger
- **Auto-extracted samples with line-by-line diff:** Runs your code against Codeforces examples and highlights **Passed**, **Wrong Answer** (exact expected vs actual diff), **TLE**, or **Runtime Error**.
- **Offline WASM + CF Custom Test:** C++, C, Python, JS, and Ruby compile and run locally in ~1s; **Java, Kotlin, Rust, Go & C#** run your selected case inline via Codeforces Custom Invocation (`/data/customtest`) with zero contest-submission penalty.
- **`Split t` for multi-test-case problems:** Automatically splits a bundled multi-test sample into separate `t = 1` test tabs — making it trivial to isolate which single case is failing.
- **`Run Sample` & persistent `Custom` tests:** Re-run a single selected case instead of everything, or add your own edge cases with optional **Expected Output** verification saved per problem.

### 3. Competitive Programming Ergonomics
- **Smart Code Snippets:** Add DSU, Segment Tree, or your own templates — helper structs/functions automatically insert right above `void solve()` instead of above `#include`.
- **1-click modulo & sample copy:** Automatically detects `10^9+7` (`1000000007`) and `998244353` in statements for instant copying without typos.
- **Permanent statement highlighting:** Highlight key constraints (`n <= 2e5`, "strictly increasing", etc.) directly on the problem statement; saved per problem.
- **Built-in Vim mode & file I/O:** Zero-dependency Normal / Insert / Visual Vim keybindings, plus drag-and-drop upload and `.cpp`/`.py`/`.java` file download.

### 4. Submit, Editorial & Failed-Test Inspector
- **Direct Submit (`Ctrl+Enter`) & live Verdict polling:** Submits using your logged-in Codeforces session and streams judging status in the **Verdict** tab (with a **Copy Code & Open CF Submit** fallback if human verification appears).
- **Failing test debugger:** Inspect your past submissions or recent Accepted solutions, view exact **Input / Your Output / Jury Answer**, and send any failing test straight to **Custom** with one click.
- **Inline Editorial & Notes:** Read the matching problem editorial inside the left pane (behind spoilers) and keep personal Markdown-free scratch notes per problem.

### 5. Spoiler-Free Discovery & Two-Way Navigation
- **10,000+ cached problem explorer (`/problemset`):** Instant `/` search, URL-synced tags (`AND`/`OR`), rating presets, and **Sync Solves** backed by IndexedDB.
- **Focused practice tools:** Filter by `Unsolved / Attempted / Upsolve / Bookmarked`, **Hide Spoilers** (tags & ratings), pick a single **Random** problem, or generate a 3-problem **Mix 3** drill.
- **Contests & Quick-Return Dock:** Clean problem dashboard on `/contest/<id>` & `/gym/<id>`, quick jumps to **Gym / Edu / Ratings / CF Settings** via **CF Pages**, and a floating **Quick-Return Dock** to snap right back to your active problem.

### 6. Eye-Friendly Themes
- Switch between **Warm Cream** (`#FBF8F1`, easy on the eyes for long study sessions) and **Slate Dark** (`#171920`) — synced across the UI and Monaco Editor.

---

## Supported Languages

| Language | Monaco & Drafts | Local Browser `Run` | Direct CF `Submit` | Local Runner Notes |
| --- | :---: | :---: | :---: | --- |
| **C++** (`C++20 / 23 / 17 / 11`) | Yes | Yes | Yes | Clang 22 (WASM). First run per C++ standard caches `bits/stdc++.h` (~20–30 s once). |
| **C** (`GNU GCC C11`) | Yes | Yes | Yes | Clang 22 (`-std=c99`). |
| **Python** (`PyPy 3.10 / Python 3`) | Yes | Yes | Yes | Pyodide (CPython 3.12). `Python 2.7` is submit-only. |
| **JavaScript** (`Node.js / V8`) | Yes | Yes | Yes | QuickJS + Node shim (`fs.readFileSync(0)`, `readline`, `process.stdin/stdout`). |
| **Ruby** (`Ruby 3.2`) | Yes | Yes | Yes | `ruby.wasm` 3.2. |
| **Java, Kotlin, Rust, Go, C#** | Yes | CF Custom Test | Yes | Runs the selected case via Codeforces `/problemset/customtest` — **never submits** to the contest. |

> [!NOTE]
> **Local `Run` vs Codeforces Judging:** Local C++ uses Clang + `libc++` (`wasm32-wasip1`) rather than GCC `libstdc++` — exceptions (`try`/`throw`) and `pb_ds` are unavailable, `long` is 32-bit, and deep recursion (~10,000+ levels) can hit browser stack limits. Always **Submit** for the official Codeforces verdict.

---

## Install (No Build Required)

### Option A — Download a Release ZIP *(recommended)*

1. Download `cf-plus-v0.2.0.zip` (or newer) from [**GitHub Releases**](../../releases/latest).
2. Extract it to a permanent folder (for example `Documents/cf-plus`).
3. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
4. Enable **Developer mode** (top-right toggle).
5. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
6. Open <https://codeforces.com/problemset> and start solving.

### Option B — Clone from GitHub

```sh
git clone https://github.com/Aniket-8314/cf-plus.git
```

Load the cloned `cf-plus` folder directly via **Load unpacked** (steps 3–5 above).

> **Updating:** Replace with the newer release ZIP (or run `git pull`) and click **Reload** on CF+ in `chrome://extensions`. Drafts, templates, snippets, notes, and bookmarks stay safe in browser storage.

---

## Keyboard Shortcuts & Quick Actions

| Shortcut / Control | What It Does |
| --- | --- |
| `Ctrl + '` *(or `Cmd + '`)* | Run tests (`Examples` or active `Custom` tab) |
| `Ctrl + Enter` *(or `Cmd + Enter`)* | Submit solution to Codeforces |
| `/` *(on Problemset)* | Focus the problem search bar |
| `Split t` | Split multi-test-case sample input into individual `t = 1` sub-cases |
| `Run Sample` | Run only the currently selected sample or custom case |
| `Drag & drop` on editor | Load a local source file straight into Monaco |
| `Esc` | Close open menus / exit Insert mode in Vim |

---

## Privacy & Permissions

- **Minimal permissions:** Requests only `storage`, active strictly on `https://codeforces.com/*`.
- **Zero backend or telemetry:** No analytics, no external servers — local runs never leave your browser.
- **Local persistence:** Drafts, snippets, templates, highlights, notes, bookmarks, and cached problem lists stay in `chrome.storage.local` and `IndexedDB`.
- **Session-native submits:** Submissions use your existing Codeforces browser session directly; CF+ never accesses or stores credentials.

---

<details>
<summary><b>Architecture & Contributing (For Developers)</b></summary>

| Module | Location | Responsibility |
| --- | --- | --- |
| Views & Workspace | `content/` | Problemset Explorer, Contest Dashboard, Submissions Debugger, Split IDE |
| Parsers & API | `content/parser.js`, `content/api.js` | DOM extraction, IndexedDB catalog cache, editorial & status fetchers |
| Editor & Enhancements | `editor/` | Bundled Monaco Editor (`editor.html`), CF+ themes, Vim mode, snippet placement |
| Offline WASM Runners | `editor/workers/`, `editor/vendor/` | Web Workers for Clang 22, Pyodide, QuickJS, and `ruby.wasm` |
| Direct Submission | `content/submit.js`, `content/page_bridge.js` | MAIN-world token reader, `FormData` submitter, and live verdict poller |
| Automated Tests | `tests/verify_cfplus.mjs` | Node 20+ regression suite (`npm test`) |

No build step is needed: edit files under `content/` or `editor/`, run `npm test`, and click **Reload** in `chrome://extensions`. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and the automated tag-based release process ([`.github/workflows/release.yml`](.github/workflows/release.yml)).

</details>

---

## License

[MIT](LICENSE). CF+ is an independent open-source project and is not affiliated with Codeforces. Bundled runtimes preserve their respective licenses: Clang/LLVM (Apache-2.0 with LLVM exception), Pyodide (MPL-2.0), `ruby.wasm` (MIT), QuickJS (MIT), and Monaco Editor (MIT).
