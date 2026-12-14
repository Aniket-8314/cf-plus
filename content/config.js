"use strict";
(() => {
  const CF = (window.__CFPlus = window.__CFPlus || {});

  CF.THEMES = [
    { id: "parchment", label: "Warm Cream", swatch: "#FBF8F1", isDark: false },
    { id: "espresso", label: "Slate Dark", swatch: "#1D1D23", isDark: true },
  ];

  CF.getRatingTier = (rating) => {
    const r = Number(rating);
    if (!r || Number.isNaN(r)) return { cls: "cfp-rate-unrated", label: "Unrated" };
    if (r < 1200) return { cls: "cfp-rate-newbie", label: "Newbie" };
    if (r < 1400) return { cls: "cfp-rate-pupil", label: "Pupil" };
    if (r < 1600) return { cls: "cfp-rate-specialist", label: "Specialist" };
    if (r < 1900) return { cls: "cfp-rate-expert", label: "Expert" };
    if (r < 2100) return { cls: "cfp-rate-cm", label: "Candidate Master" };
    if (r < 2400) return { cls: "cfp-rate-master", label: "Master" };
    return { cls: "cfp-rate-gm", label: "Grandmaster" };
  };

  CF.LANGUAGES = [
    {
      id: "cpp",
      label: "C++",
      monacoLang: "cpp",
      runLangId: "cpp",
      localRun: true,
      options: [
        { id: "c++20", label: "C++20 (GNU G++20)", cfMatch: [/g\+\+20/i, /c\+\+20/i] },
        { id: "c++23", label: "C++23 (GNU G++23)", cfMatch: [/g\+\+23/i, /c\+\+23/i] },
        { id: "c++17", label: "C++17 (GNU G++17)", cfMatch: [/g\+\+17/i, /c\+\+17/i] },
        { id: "c++11", label: "C++11 (GNU G++11)", cfMatch: [/g\+\+11/i, /c\+\+11/i] },
      ],
      defaultOption: "c++20",
      defaultTemplate: `#include <bits/stdc++.h>
using namespace std;

void solve() {
    
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    // cin >> t;
    while (t--) {
        solve();
    }
    return 0;
}
`,
    },
    {
      id: "python",
      label: "Python",
      monacoLang: "python",
      runLangId: "python",
      localRun: true,
      options: [
        { id: "pypy", label: "PyPy 3.10 (local: CPython 3.12)", cfMatch: [/pypy\s*3\.10/i, /pypy\s*3/i] },
        { id: "python3", label: "Python 3.13", cfMatch: [/python\s*3/i] },
        { id: "pypy36", label: "PyPy 3.6", cfMatch: [/pypy\s*3\.6/i] },
        { id: "python2", label: "Python 2.7 (submit only)", cfMatch: [/python\s*2/i] },
      ],
      defaultOption: "pypy",
      defaultTemplate: `import sys
input = sys.stdin.readline

def solve():
    pass

def main():
    t = 1
    # t = int(input())
    for _ in range(t):
        solve()

if __name__ == "__main__":
    main()
`,
    },
    {
      id: "node",
      label: "JavaScript",
      monacoLang: "javascript",
      runLangId: "node",
      localRun: true,
      options: [
        { id: "node", label: "Node.js 15.8", cfMatch: [/node\.?js/i] },
        { id: "v8", label: "JavaScript V8 4.8", cfMatch: [/javascript\s*v8/i, /javascript/i] },
      ],
      defaultOption: "node",
      defaultTemplate: `'use strict';
const fs = require('fs');

function solve() {
    const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
    if (!data[0]) return;
    // Write your solution here
}

solve();
`,
    },
    {
      id: "c",
      label: "C",
      monacoLang: "c",
      runLangId: "cpp",
      localRun: true,
      options: [
        { id: "c99", label: "GNU GCC C11", cfMatch: [/gcc.*c11/i, /gnu c/i] },
      ],
      defaultOption: "c99",
      defaultTemplate: `#include <stdio.h>

int main(void) {
    
    return 0;
}
`,
    },
    {
      id: "ruby",
      label: "Ruby",
      monacoLang: "ruby",
      runLangId: "ruby",
      localRun: true,
      options: [
        { id: "ruby3", label: "Ruby 3.2", cfMatch: [/ruby/i] },
      ],
      defaultOption: "ruby3",
      defaultTemplate: `def solve
  
end

solve
`,
    },
    {
      id: "java",
      label: "Java",
      monacoLang: "java",
      runLangId: "java",
      localRun: false,
      options: [
        { id: "java21", label: "Java 21 (64bit)", cfMatch: [/java\s*21/i] },
        { id: "java8", label: "Java 8 (32bit)", cfMatch: [/java\s*8/i, /\bjava\b/i] },
      ],
      defaultOption: "java21",
      defaultTemplate: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        FastScanner fs = new FastScanner(System.in);
        StringBuilder out = new StringBuilder();
        int t = 1;
        // t = fs.nextInt();
        while (t-- > 0) {
            solve(fs, out);
        }
        System.out.print(out);
    }

    static void solve(FastScanner fs, StringBuilder out) throws Exception {
        
    }

    static class FastScanner {
        private final InputStream in;
        private final byte[] buf = new byte[1 << 16];
        private int ptr = 0, len = 0;
        FastScanner(InputStream is) { in = is; }
        private int readByte() throws IOException {
            if (ptr >= len) {
                len = in.read(buf);
                ptr = 0;
                if (len <= 0) return -1;
            }
            return buf[ptr++];
        }
        String next() throws IOException {
            int c;
            while ((c = readByte()) != -1 && c <= 32) {}
            if (c == -1) return null;
            StringBuilder sb = new StringBuilder();
            do {
                sb.append((char) c);
                c = readByte();
            } while (c > 32);
            return sb.toString();
        }
        int nextInt() throws IOException { return Integer.parseInt(next()); }
        long nextLong() throws IOException { return Long.parseLong(next()); }
    }
}
`,
    },
    {
      id: "kotlin",
      label: "Kotlin",
      monacoLang: "java",
      runLangId: "kotlin",
      localRun: false,
      options: [
        { id: "kotlin22", label: "Kotlin 2.2", cfMatch: [/kotlin\s*2\.2/i] },
        { id: "kotlin19", label: "Kotlin 1.9", cfMatch: [/kotlin\s*1\.9/i] },
        { id: "kotlin17", label: "Kotlin 1.7", cfMatch: [/kotlin/i] },
      ],
      defaultOption: "kotlin22",
      defaultTemplate: `import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.StringTokenizer

fun main() {
    val br = BufferedReader(InputStreamReader(System.\`in\`))
    var st = StringTokenizer("")
    fun next(): String {
        while (!st.hasMoreTokens()) {
            st = StringTokenizer(br.readLine() ?: return "")
        }
        return st.nextToken()
    }
    val out = StringBuilder()
    var t = 1
    // t = next().toInt()
    repeat(t) {
        
    }
    print(out)
}
`,
    },
    {
      id: "rust",
      label: "Rust",
      monacoLang: "rust",
      runLangId: "rust",
      localRun: false,
      options: [
        { id: "rust2024", label: "Rust 1.89 (2024)", cfMatch: [/rust.*2024/i] },
        { id: "rust2021", label: "Rust 1.89 (2021)", cfMatch: [/rust.*2021/i, /\brust\b/i] },
      ],
      defaultOption: "rust2024",
      defaultTemplate: `use std::io::{self, Read, Write, BufWriter};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let mut it = input.split_whitespace();
    let stdout = io::stdout();
    let mut out = BufWriter::new(stdout.lock());

    let t: usize = 1;
    // let t: usize = it.next().unwrap().parse().unwrap();
    for _ in 0..t {
        let _ = &mut it;
    }
    out.flush().unwrap();
}
`,
    },
    {
      id: "go",
      label: "Go",
      monacoLang: "plaintext",
      runLangId: "go",
      localRun: false,
      options: [
        { id: "go122", label: "Go 1.22", cfMatch: [/\bgo\b/i] },
      ],
      defaultOption: "go122",
      defaultTemplate: `package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()

	var t = 1
	// fmt.Fscan(in, &t)
	for ; t > 0; t-- {
		_ = in
		fmt.Fprintln(out)
	}
}
`,
    },
    {
      id: "csharp",
      label: "C#",
      monacoLang: "java",
      runLangId: "csharp",
      localRun: false,
      options: [
        { id: "cs13", label: "C# 13 (.NET 9)", cfMatch: [/c#\s*13/i] },
        { id: "cs10", label: "C# 10 (.NET 6)", cfMatch: [/c#\s*10/i] },
        { id: "cs8", label: "C# 8 (.NET Core)", cfMatch: [/c#\s*8/i, /c#/i] },
        { id: "mono", label: "C# Mono 6.8", cfMatch: [/mono/i] },
      ],
      defaultOption: "cs13",
      defaultTemplate: `using System;
using System.IO;
using System.Text;

public class Program
{
    public static void Main()
    {
        var sb = new StringBuilder();
        int t = 1;
        // t = int.Parse(Console.ReadLine()!);
        while (t-- > 0)
        {
            
        }
        Console.Write(sb.ToString());
    }
}
`,
    },
  ];

  CF.SNIPPETS = [
    {
      id: "cpp-dsu",
      lang: "cpp",
      name: "DSU (Disjoint Set Union)",
      code: `struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a; sz[a] += sz[b];
        return true;
    }
};
`,
    },
    {
      id: "cpp-segtree",
      lang: "cpp",
      name: "Iterative Segment Tree (Sum)",
      code: `struct SegTree {
    int n;
    vector<long long> t;
    SegTree(int n) : n(n), t(2 * n, 0) {}
    void update(int p, long long val) {
        for (t[p += n] = val; p > 1; p >>= 1) t[p >> 1] = t[p] + t[p ^ 1];
    }
    long long query(int l, int r) { // [l, r)
        long long res = 0;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if (l & 1) res += t[l++];
            if (r & 1) res += t[--r];
        }
        return res;
    }
};
`,
    },
    {
      id: "cpp-modpow",
      lang: "cpp",
      name: "Modular Exponentiation (modpow)",
      code: `long long modpow(long long a, long long e, long long mod = 1000000007) {
    long long r = 1;
    a %= mod;
    while (e > 0) {
        if (e & 1) r = (r * a) % mod;
        a = (a * a) % mod;
        e >>= 1;
    }
    return r;
}
`,
    },
    {
      id: "cpp-sieve",
      lang: "cpp",
      name: "Sieve of Eratosthenes",
      code: `vector<int> spf;
void build_sieve(int n) {
    spf.assign(n + 1, 0);
    for (int i = 2; i <= n; i++) {
        if (!spf[i]) {
            for (int j = i; j <= n; j += i) {
                if (!spf[j]) spf[j] = i;
            }
        }
    }
}
`,
    },
    {
      id: "py-dsu",
      lang: "python",
      name: "DSU (Python)",
      code: `class DSU:
    def __init__(self, n):
        self.p = list(range(n))
        self.sz = [1] * n
    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]
            x = self.p[x]
        return x
    def unite(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.sz[a] < self.sz[b]:
            a, b = b, a
        self.p[b] = a
        self.sz[a] += self.sz[b]
        return True
`,
    },
    {
      id: "java-dsu",
      lang: "java",
      name: "DSU (Java)",
      code: `static class DSU {
    int[] p, sz;
    DSU(int n) {
        p = new int[n]; sz = new int[n];
        for (int i = 0; i < n; i++) { p[i] = i; sz[i] = 1; }
    }
    int find(int x) { return p[x] == x ? x : (p[x] = find(p[x])); }
    boolean unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) { int t = a; a = b; b = t; }
        p[b] = a; sz[a] += sz[b];
        return true;
    }
}
`,
    },
  ];

  CF.POPULAR_TAGS = [
    "implementation",
    "math",
    "greedy",
    "dp",
    "data structures",
    "brute force",
    "constructive algorithms",
    "graphs",
    "sortings",
    "binary search",
    "dfs and similar",
    "trees",
    "strings",
    "number theory",
    "combinatorics",
    "two pointers",
    "bitmasks",
    "geometry",
    "shortest paths",
    "dsu",
  ];

  CF.getLanguage = (id) => CF.LANGUAGES.find((l) => l.id === id) || CF.LANGUAGES[0];

  CF.matchCfProgramTypeId = (langId, optionId, cfOptions) => {
    if (!Array.isArray(cfOptions) || !cfOptions.length) return null;
    const lang = CF.getLanguage(langId);
    const opt = lang.options.find((o) => o.id === optionId) || lang.options[0];
    if (opt?.cfMatch) {
      for (const re of opt.cfMatch) {
        const hit = cfOptions.find((c) => re.test(c.label));
        if (hit) return hit.value;
      }
    }
    const broad =
      langId === "cpp"
        ? [/g\+\+20/i, /g\+\+23/i, /g\+\+17/i, /g\+\+/i]
        : langId === "python"
          ? [/pypy\s*3/i, /python\s*3/i, /python\s*2/i]
          : langId === "node"
            ? [/node/i, /javascript/i]
            : langId === "c"
              ? [/gcc.*c11/i, /\bc\b/i]
              : langId === "java"
                ? [/java\s*21/i, /java\s*8/i, /\bjava\b/i]
                : langId === "kotlin"
                  ? [/kotlin\s*2/i, /kotlin\s*1\.9/i, /kotlin/i]
                  : langId === "rust"
                    ? [/rust/i]
                    : langId === "go"
                      ? [/\bgo\b/i]
                      : langId === "csharp"
                        ? [/c#\s*13/i, /c#\s*10/i, /c#/i, /mono/i]
                        : [/ruby/i];
    for (const re of broad) {
      const hit = cfOptions.find((c) => re.test(c.label));
      if (hit) return hit.value;
    }
    return null;
  };
})();
