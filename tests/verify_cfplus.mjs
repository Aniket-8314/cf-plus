import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(__dirname, "..");

// 1. Validate manifest.json and check all referenced files exist
const manifestPath = path.join(extRoot, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.name, "CF+");

for (const cs of manifest.content_scripts) {
  for (const f of [...(cs.js || []), ...(cs.css || [])]) {
    const full = path.join(extRoot, f);
    assert.ok(fs.existsSync(full), `Missing content_script file: ${f}`);
  }
}

for (const rel of [
  "editor/editor.html",
  "editor/clipboard_guard.js",
  "editor/editor.js",
  "editor/cf_enhancer.js",
  "editor/editor.css",
  "editor/editor.worker.js",
  "editor/workers/cpp.js",
  "editor/workers/python.js",
  "editor/workers/js.js",
  "editor/workers/ruby.js",
]) {
  assert.ok(fs.existsSync(path.join(extRoot, rel)), `Missing editor asset: ${rel}`);
}

const editorHtml = fs.readFileSync(path.join(extRoot, "editor/editor.html"), "utf8");
assert.ok(editorHtml.includes("clipboard_guard.js"), "editor.html must load clipboard_guard.js");
assert.ok(editorHtml.includes("cf_enhancer.js"), "editor.html must load cf_enhancer.js");

const editorJs = fs.readFileSync(path.join(extRoot, "editor/editor.js"), "utf8");
assert.ok(!editorJs.includes("https://cses.fi"), "editor.js still references https://cses.fi");
assert.ok(editorJs.includes("__CFEditorEnhancer"), "editor.js missing __CFEditorEnhancer hook");

// 2. Load content scripts in a browser-like VM context with mock localStorage + DOM
const lsStore = new Map();
const mockStorage = {
  get length() {
    return lsStore.size;
  },
  key(i) {
    return Array.from(lsStore.keys())[i] ?? null;
  },
  getItem(k) {
    return lsStore.has(k) ? lsStore.get(k) : null;
  },
  setItem(k, v) {
    lsStore.set(k, String(v));
  },
  removeItem(k) {
    lsStore.delete(k);
  },
};

class MockNode {}
function makeNode(tag) {
  const n = new MockNode();
  Object.assign(n, {
    tagName: tag.toUpperCase(),
    className: "",
    style: {},
    children: [],
    attrs: {},
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    addEventListener() {},
    appendChild(c) {
      this.children.push(c);
      return c;
    },
    append(...cs) {
      cs.forEach((c) => this.appendChild(c));
    },
  });
  return n;
}

const sandbox = {
  window: {},
  Node: MockNode,
  URLSearchParams,
  location: { pathname: "/" },
  localStorage: mockStorage,
  document: {
    documentElement: { dataset: {} },
    createElement: makeNode,
    createElementNS: (_ns, tag) => makeNode(tag),
    createTextNode: (t) => Object.assign(new MockNode(), { textContent: t }),
  },
};
sandbox.window = sandbox;

for (const file of [
  "content/config.js",
  "content/storage.js",
  "content/router.js",
  "content/parser.js",
  "content/submit.js",
  "content/ui.js",
]) {
  const code = fs.readFileSync(path.join(extRoot, file), "utf8");
  vm.runInNewContext(code, sandbox, { filename: file });
}

const CF = sandbox.__CFPlus;

// Test router.js (Focused Problem Solving routes only)
assert.equal(CF.parseRoute("/"), null);
assert.equal(CF.parseRoute("/page/3/"), null);
assert.equal(CF.parseRoute("/profile/tourist"), null);
assert.equal(CF.parseRoute("/contests"), null);
assert.equal(CF.parseRoute("/submissions/tourist"), null);
assert.equal(CF.parseRoute("/contest/2000/standings/page/2/"), null);

const r1 = CF.parseRoute("/problemset/problem/1950/a");
assert.equal(r1.kind, "problem");
assert.equal(r1.mode, "problemset");
assert.equal(r1.problemKey, "1950:A");

const r2 = CF.parseRoute("/contest/2000/problem/B2/");
assert.equal(r2.kind, "problem");
assert.equal(r2.mode, "contest");
assert.equal(r2.index, "B2");

const r3 = CF.parseRoute("/gym/104000/problem/F");
assert.equal(r3.kind, "problem");
assert.equal(r3.mode, "gym");

const rPs = CF.parseRoute("/problemset");
assert.equal(rPs.kind, "problemset");
assert.equal(rPs.page, 1);

const rPs2 = CF.parseRoute("/problemset/page/3/");
assert.equal(rPs2.kind, "problemset");
assert.equal(rPs2.page, 3);

const rContest = CF.parseRoute("/contest/2000");
assert.equal(rContest.kind, "contest");
assert.equal(rContest.mode, "contest");
assert.equal(rContest.contestId, "2000");

const rContest2 = CF.parseRoute("/contest/2000/problems/");
assert.equal(rContest2.kind, "contest");

const rSubContestMy = CF.parseRoute("/contest/2000/my");
assert.equal(rSubContestMy.kind, "submissions");
assert.equal(rSubContestMy.mode, "contest_my");
assert.equal(rSubContestMy.contestId, "2000");

const rSubPs = CF.parseRoute("/problemset/status");
assert.equal(rSubPs.kind, "submissions");
assert.equal(rSubPs.mode, "problemset_status");

assert.equal(CF.parseRoute("/ratings"), null);
assert.equal(CF.parseRoute("/enter"), null);

// Test router.js Problemset URL query parsing & building
const pq = CF.parseProblemsetQuery("?tags=dp,greedy,combine-tags-by-or,1200-1800&order=BY_RATING_DESC");
assert.equal(pq.tagCombine, "or");
assert.equal(pq.minRating, "1200");
assert.equal(pq.maxRating, "1800");
assert.equal(pq.sort, "rating_desc");
assert.equal(pq.tags.join(","), "dp,greedy");

const rebuiltQs = CF.buildProblemsetSearch({
  tags: ["dp", "greedy"],
  tagCombine: "or",
  minRating: "1200",
  maxRating: "1800",
  sort: "rating_desc",
});
assert.equal(
  rebuiltQs,
  "?tags=combine-tags-by-or%2Cdp%2Cgreedy%2C1200-1800&order=BY_RATING_DESC"
);
assert.equal(CF.buildProblemsetSearch({ tags: [], tagCombine: "and", minRating: "", maxRating: "", sort: "newest" }), "");

// Test config.js themes, rating tiers, snippets, compiler matching
assert.equal(CF.THEMES.length, 2);
assert.equal(
  CF.THEMES.map((t) => t.id).join(","),
  "parchment,espresso"
);
assert.equal(CF.getRatingTier(800).cls, "cfp-rate-newbie");
assert.equal(CF.getRatingTier(1400).cls, "cfp-rate-specialist");
assert.equal(CF.getRatingTier(1950).cls, "cfp-rate-cm");
assert.equal(CF.getRatingTier(2500).cls, "cfp-rate-gm");
assert.ok(CF.SNIPPETS.length >= 5);

const cfCompilerOptions = [
  { value: "54", label: "GNU G++17 7.3.0" },
  { value: "89", label: "GNU G++20 13.2 (64 bit, winlibs)" },
  { value: "91", label: "GNU G++23 14.2 (64 bit, msys2)" },
  { value: "31", label: "Python 3.12.5" },
  { value: "70", label: "PyPy 3.10 (7.3.15, 64bit)" },
  { value: "55", label: "Node.js 15.8.0 (64bit)" },
  { value: "87", label: "Java 21 64bit" },
  { value: "36", label: "Java 8 32bit" },
  { value: "99", label: "Kotlin 2.2.0" },
  { value: "93", label: "Rust 1.89.0 (2024)" },
  { value: "32", label: "Go 1.22.2" },
  { value: "96", label: "C# 13, .NET SDK 9" },
];
assert.equal(CF.matchCfProgramTypeId("cpp", "c++20", cfCompilerOptions), "89");
assert.equal(CF.matchCfProgramTypeId("cpp", "c++23", cfCompilerOptions), "91");
assert.equal(CF.matchCfProgramTypeId("python", "pypy", cfCompilerOptions), "70");
assert.equal(CF.matchCfProgramTypeId("java", "java21", cfCompilerOptions), "87");
assert.equal(CF.matchCfProgramTypeId("java", "java8", cfCompilerOptions), "36");
assert.equal(CF.matchCfProgramTypeId("kotlin", "kotlin22", cfCompilerOptions), "99");
assert.equal(CF.matchCfProgramTypeId("rust", "rust2024", cfCompilerOptions), "93");
assert.equal(CF.matchCfProgramTypeId("go", "go122", cfCompilerOptions), "32");
assert.equal(CF.matchCfProgramTypeId("csharp", "cs13", cfCompilerOptions), "96");

// Test storage.js export/import backup & theme migration
await CF.storage.saveSettings({ theme: "parchment", vimMode: true, fontSize: 15 });
await CF.storage.saveNotes("1950:A", "Use greedy sorting");
const dump = await CF.storage.exportAllData();
assert.equal(dump.version, 1);
assert.equal(dump.data.cfp_settings.theme, "parchment");
assert.equal(dump.data.cfp_settings.vimMode, true);
assert.equal(dump.data["notes:1950:A"], "Use greedy sorting");

lsStore.clear();
await CF.storage.importAllData(dump);
const restoredSettings = await CF.storage.getSettings();
assert.equal(restoredSettings.theme, "parchment");
assert.equal(restoredSettings.vimMode, true);
assert.equal(await CF.storage.getNotes("1950:A"), "Use greedy sorting");

// Test compareOutputs & ui.js buildLineDiff
assert.equal(CF.compareOutputs("1  2\n3\n", "1 2 3").match, true);
assert.equal(CF.compareOutputs("1 2", "1 3").match, false);

const diffEl = CF.ui.buildLineDiff("1\n5\n", "1\n2\n");
assert.equal(diffEl.children.length, 2);
assert.ok(diffEl.children[0].className.includes("is-same"));
assert.ok(diffEl.children[1].className.includes("is-diff"));

// Test parser.js readPreText & splitMultiTestCase
const mockLinePre = {
  querySelectorAll(sel) {
    if (sel === ".test-example-line") {
      return [{ textContent: "3" }, { textContent: "1 2 3" }];
    }
    return [];
  },
};
assert.equal(CF.readPreText(mockLinePre), "3\n1 2 3");

const fixedSplit = CF.splitMultiTestCase("3\n1 2\n3 4\n5 6\n", "YES\nNO\nYES\n");
assert.equal(fixedSplit.detectedT, 3);
assert.equal(fixedSplit.canSplit, true);
assert.equal(fixedSplit.subcases.length, 3);
assert.equal(fixedSplit.subcases[1].singleInput, "1\n3 4");
assert.equal(fixedSplit.subcases[1].expected, "NO");

const dynSplit = CF.splitMultiTestCase("2\n2\na\nb\n1\nc\n", "1\n2\n");
assert.equal(dynSplit.canSplit, true);
assert.equal(dynSplit.subcases[0].singleInput, "1\n2\na\nb");
assert.equal(dynSplit.subcases[1].singleInput, "1\n1\nc");

// Test storage.js upsolve queue auto-sync & statement highlights
await CF.storage.syncUpsolveFromStatus("1950:B", "wa", { title: "B. Test", url: "/problemset/problem/1950/B" });
let uq = await CF.storage.getUpsolveQueue();
assert.ok(uq["1950:B"]);
await CF.storage.syncUpsolveFromStatus("1950:B", "ac", { title: "B. Test" });
uq = await CF.storage.getUpsolveQueue();
assert.equal(uq["1950:B"], undefined);

await CF.storage.saveHighlights("1950:A", ["strictly increasing", "modulo 998244353"]);
const hl = await CF.storage.getHighlights("1950:A");
assert.equal(hl.length, 2);
assert.equal(hl[0], "strictly increasing");

// Test ui.js brand emblem & navigation helpers
assert.equal(typeof CF.ui.renderBrand, "function");
assert.equal(typeof CF.ui.renderCfNavMenu, "function");
assert.equal(typeof CF.ui.mountCfBackDock, "function");
const brandEl = CF.ui.renderBrand({ href: "/problemset" });
assert.equal(brandEl.attrs.href, "/problemset");
assert.equal(brandEl.className, "cfp-brand");

assert.equal(typeof CF.submit.fetchSubmitMetadata, "function");
assert.equal(typeof CF.submit.submitSolution, "function");
assert.equal(typeof CF.submit.pollVerdict, "function");

console.log("ALL CF+ TESTS PASSED");
