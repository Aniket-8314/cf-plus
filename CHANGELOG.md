# Changelog

All notable changes to **CF+** are documented in this file.

## [0.2.0] - 2026-12-15

### Added
- **In-IDE Run for Java, Kotlin, Rust, Go & C#**: Languages without an offline WASM runner now run single cases (active sample, `Split t` sub-case, or Custom test) directly via Codeforces Custom Invocation (`/data/customtest`) with full diff checking, runtime metrics, and zero contest submission penalty.
- Clear fallback banner (`Copy Code & Open CF Custom Test`) when login or Cloudflare human verification is needed.

## [0.1.0] - 2026-12-14

Initial public release of **CF+ (Codeforces+)** as a zero-backend Manifest V3 Chrome extension.

### Added
- **Split-Pane Problem IDE**: Problem statement + native MathJax formulas alongside an embedded **Monaco Editor** and resizable test dock.
- **Offline Local WASM Runner**: Execute **C++** (`C++20 / 23 / 17 / 11`), **C**, **Python 3 / PyPy 3**, **JavaScript**, and **Ruby** locally in Web Workers.
- **Sample & Custom Testing**: Sample extraction, token + line-by-line diff view, **Run Single Case**, **Split `t`** multi-test-case splitter, and persistent custom test cases with Expected Output checking.
- **Submit & Verdict Debugging**: Direct Codeforces submission (`Ctrl+Enter`) across C++, C, Python, Java, Kotlin, Rust, Go, C#, JavaScript, and Ruby, plus live verdict polling, failed test inspector, editorial viewer, and Accepted submissions comparison.
- **Problem Discovery & Contests**: Spoiler-free Problemset Explorer (`/problemset`) with cached IndexedDB catalog, `/` search, URL-synced tags, rating presets, **Mix 3**, **Pick Random**, **Contest Dashboard**, and **CF+ Quick-Return Dock**.
- **Developer Comforts**: **Warm Cream** and **Slate Dark** themes, built-in **Vim mode**, smart helper snippets inserted above `void solve()`, quick modulo copy, statement highlighting, and JSON backup/restore.
