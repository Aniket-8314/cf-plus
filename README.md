# CF+ (Codeforces+)

A zero-backend, privacy-first **Manifest V3 Chrome extension** that turns Codeforces into a fast, distraction-free competitive programming IDE — with an embedded Monaco Editor, offline WebAssembly execution, sample/custom diff testing, one-click Codeforces submission, and a spoiler-free Problemset Explorer.

![CF+ Split-Pane Problem Solving Workspace](docs/screenshots/ide-workspace.jpg)

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <strong>Split-Pane IDE &amp; Sample Runner</strong><br/>
      <img src="docs/screenshots/ide-workspace.jpg" alt="CF+ Split-Pane IDE" />
    </td>
    <td width="50%">
      <strong>Spoiler-Free Problemset Explorer</strong><br/>
      <img src="docs/screenshots/problemset-explorer.jpg" alt="CF+ Problemset Explorer" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Code Snippets Library</strong><br/>
      <img src="docs/screenshots/snippets-library.jpg" alt="CF+ Code Snippets Library" />
    </td>
    <td width="50%">
      <strong>Practice Mix (3 Random Unsolved Problems)</strong><br/>
      <img src="docs/screenshots/practice-mix.jpg" alt="CF+ Practice Mix Modal" />
    </td>
  </tr>
</table>

---

## Install & Use (No Build Required)

1. Download the extension:
   - **Recommended (Release ZIP)**: Download `cf-plus-v*.zip` from [GitHub Releases](https://github.com/Aniket-8314/cf-plus/releases/latest) and extract it into a folder.
   - **Or clone `main`**: `git clone https://github.com/Aniket-8314/cf-plus.git`
2. Open Chrome, Edge, or Brave and go to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted `cf-plus` folder (the folder containing `manifest.json`).
5. Open [Codeforces Problemset](https://codeforces.com/problemset) or any Codeforces problem page.

> **Updating**: Download the newer release ZIP (or `git pull`), overwrite the folder, and click the **Reload** icon on CF+ in `chrome://extensions`. Your drafts, templates, snippets, notes, and settings stay preserved in browser storage.

---

## Key Features

### Problem-Solving Split IDE (`/problemset/problem/*`, `/contest/*/problem/*`, `/gym/*/problem/*`)
- **Split-Pane Workspace**: Resizable statement view (with native MathJax formulas) alongside **Monaco Editor** and a collapsible bottom test dock.
- **100% Local Offline Execution (WASM)**: Run **C++20 / C++23 / C++17 / C++11** (Clang + libc++ WASM with `<bits/stdc++.h>`), **C**, **Python 3 / PyPy 3** (Pyodide), **JavaScript**, and **Ruby** directly inside Web Workers — zero server latency.
- **Smart Sample & Custom Runner**:
  - Auto-extracts Codeforces `.sample-test` cases with token comparison and **line-by-line diff view**.
  - **Run This**: Run a single selected sample/custom case instead of all cases.
  - **Multi-Test-Case (`t`) Splitter (`Split t`)**: Splits multi-test-case sample inputs into individual sub-cases (`t = 1`).
  - **Custom Tab**: Test custom inputs with optional **Expected Output** diff checking and save custom cases per problem.
- **Statement & Editor Helpers**:
  - **Quick Modulo Copy**: Detects `10^9+7` (`1000000007`) and `998244353` from statements for 1-click copy.
  - **Statement Text Highlighter**: Highlight key constraints permanently per problem (`Highlight` / `Clear`).
  - **Editor Toolbar**: Copy code, download solution file (`.cpp`, `.java`, `.py`, `.rs`, `.kt`, `.go`, `.cs`, `.js`, `.c`, `.rb`), and drag-and-drop local source files into the editor.
  - **Smart Snippets**: Top-level helper snippets (`DSU`, etc.) automatically insert above `void solve()`, right below `#include` / `using namespace`.
- **Editorial, Submissions & Debugging**:
  - **Editorial & Spoiler Blocks**: Extracts the matching problem section from Codeforces tutorial blogs inside the left pane.
  - **Submissions & Failed Test Inspector**: Inspect your submissions and recent Accepted solutions; view failing test **Input**, **Your Output**, **Jury Answer**, **Copy Input to Custom**, and **Load in Editor**.
  - **Direct Submit & Live Verdict Polling**: Submit with `Ctrl+Enter` using your logged-in Codeforces session and watch live verdicts in the **Verdict** tab (with a **Copy Code & Open CF Submit** fallback if human verification is requested).

### Focused Problem Discovery & Navigation
- **Problemset Explorer (`/problemset`)**: Cached 10,000+ problem catalog (`IndexedDB`) with `/` instant search, URL-synced tags & sorting, rating presets, `Unsolved / Solved / Attempted / Bookmarked / Upsolve` filters, **Sync Solves**, **Mix 3**, **Pick Random**, and **Hide Spoilers**.
- **Contest Dashboard (`/contest/<id>`, `/gym/<id>`)**: Clean problem table with live solved/attempted status and IDE topbar switcher showing per-problem solve counts (`A · 4.2k`).
- **Submissions Status (`/contest/<id>/my`, `/problemset/status`)**: Filter submissions by verdict or problem and inspect failing test cases.
- **Two-Way Navigation**: Jump to **Contests**, **Gym**, **Edu**, **Ratings**, or **CF Account Settings** via the **CF Pages** menu — and return anytime with the bottom-right **CF+ Quick-Return Dock** (**Resume `<Problem>`** / **Problemset**).

### Themes, Vim & Preferences
- **2 Clean Themes**: **Warm Cream** (default, `#FBF8F1`) and **Slate Dark** (`#171920`) on a subtle architectural grid canvas, synced with Monaco Editor.
- **Built-In Vim Mode**: Zero-dependency Normal / Insert / Visual Vim keybindings (`h/j/k/l`, `w/b`, `0/^/$`, `gg/G`, `i/a/o/O`, `dd/yy/cc/x/p/u`, `v`, `/`, `Esc`).
- **JSON Backup & Restore**: Export and import all drafts, templates, snippets, notes, bookmarks, highlights, and custom test cases.

---

## Supported Languages

| Language | Monaco Highlighting & Drafts | Local WASM `Run` | Direct CF `Submit` |
| :--- | :---: | :---: | :---: |
| **C++** (`C++20`, `C++23`, `C++17`, `C++11`) | Yes | Yes (Clang WASM) | Yes |
| **C** (`GNU GCC C11`) | Yes | Yes (Clang WASM) | Yes |
| **Python** (`PyPy 3`, `Python 3`, `Python 2.7`) | Yes | Yes (Pyodide 3.12)* | Yes |
| **JavaScript** (`Node.js`, `V8`) | Yes | Yes (QuickJS) | Yes |
| **Ruby** (`Ruby 3.2`) | Yes | Yes (Ruby WASM) | Yes |
| **Java** (`Java 21`, `Java 8`) | Yes | — (Use CF Custom Test) | Yes |
| **Kotlin** (`2.2`, `1.9`, `1.7`) | Yes | — | Yes |
| **Rust** (`1.89` 2024/2021) | Yes | — | Yes |
| **Go** (`Go 1.22`) | Yes | — | Yes |
| **C#** (`13`, `10`, `8`, `Mono`) | Yes | — | Yes |

\* `Python 2.7` uses Submit-only on Codeforces; local runs execute on Pyodide 3.12.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + '` / `Cmd + '` | Run local tests (`Examples` or `Custom`) |
| `Ctrl + Enter` / `Cmd + Enter` | Submit solution to Codeforces |
| `/` (on Problemset) | Focus problem search bar |
| `Esc` | Close menus / return to Vim Normal mode |

---

## Troubleshooting

- **Slate Dark looks washed out or light**: Pause any external browser dark-mode extension (e.g., Dark Reader, Night Eye, or browser Auto-Dark flags) on `codeforces.com` so it does not double-invert **CF+**'s native theme.
- **Direct Submit asks for verification**: Cloudflare Turnstile checks require user interaction — click the **Copy Code & Open CF Submit** button shown in the **Verdict** tab.

---

## Privacy

- All drafts, settings, templates, snippets, highlights, notes, and custom tests live strictly locally in `chrome.storage.local` and browser `IndexedDB`.
- CF+ makes zero external analytics or backend calls — network requests go only to `codeforces.com` using your existing browser session.

---

## Contributing & Testing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the codebase map and development workflow.

```bash
npm test
```

Licensed under the [MIT License](LICENSE).
