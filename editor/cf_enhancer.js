"use strict";
(() => {
  const host = window.__CFEditorHost;
  if (!host || !host.DC) return;
  const { DC, postToParent } = host;

  // Register CF+ Rosé Cream, Solarized Cream, and Warm Espresso Monaco themes
  DC.defineTheme("cfplus-cream", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "6B1D5C", fontStyle: "bold" },
      { token: "type", foreground: "144D63", fontStyle: "bold" },
      { token: "string", foreground: "1E5C31" },
      { token: "number", foreground: "9A3D08" },
      { token: "comment", foreground: "5E5461", fontStyle: "italic" },
      { token: "keyword.directive", foreground: "8F1D2C", fontStyle: "bold" },
      { token: "delimiter", foreground: "342E3A" },
      { token: "identifier", foreground: "16141A" },
    ],
    colors: {
      "editor.background": "#FAF5EC",
      "editor.foreground": "#16141A",
      "editorGutter.background": "#FAF5EC",
      "editorLineNumber.foreground": "#7B726B",
      "editorLineNumber.activeForeground": "#1F5970",
      "editor.lineHighlightBackground": "#F0E8DA",
      "editor.lineHighlightBorder": "#F0E8DA",
      "editorCursor.foreground": "#1F5970",
      "editor.selectionBackground": "#DFD4C0",
      "editorIndentGuide.background1": "#E3D9C8",
      "editorWidget.background": "#FAF5EC",
      "editorWidget.border": "#D9CEBC",
    },
  });

  DC.defineTheme("cfplus-parchment", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "0F6070", fontStyle: "bold" },
      { token: "type", foreground: "2B5B84" },
      { token: "string", foreground: "2A6F4E" },
      { token: "number", foreground: "9A4E1C" },
      { token: "comment", foreground: "766F66", fontStyle: "italic" },
      { token: "keyword.directive", foreground: "7D3C63" },
      { token: "delimiter", foreground: "46403A" },
      { token: "identifier", foreground: "1E1C1A" },
    ],
    colors: {
      "editor.background": "#FBF8F1",
      "editor.foreground": "#1E1C1A",
      "editorGutter.background": "#FBF8F1",
      "editorLineNumber.foreground": "#8C847A",
      "editorLineNumber.activeForeground": "#0F6070",
      "editor.lineHighlightBackground": "#F2ECE0",
      "editor.lineHighlightBorder": "#F2ECE0",
      "editorCursor.foreground": "#0F6070",
      "editor.selectionBackground": "#DFD7C8",
      "editorIndentGuide.background1": "#E6DFD2",
      "editorWidget.background": "#FBF8F1",
      "editorWidget.border": "#DAD2C2",
    },
  });

  DC.defineTheme("cfplus-espresso", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "7AC4D8" },
      { token: "type", foreground: "92D1B3" },
      { token: "string", foreground: "D4C48E" },
      { token: "number", foreground: "D99B72" },
      { token: "comment", foreground: "7C7D88", fontStyle: "italic" },
      { token: "keyword.directive", foreground: "C59FD6" },
      { token: "delimiter", foreground: "B8B9C4" },
      { token: "identifier", foreground: "ECEBE6" },
    ],
    colors: {
      "editor.background": "#1D1D23",
      "editor.foreground": "#ECEBE6",
      "editorGutter.background": "#1D1D23",
      "editorLineNumber.foreground": "#63646E",
      "editorLineNumber.activeForeground": "#54A8C0",
      "editor.lineHighlightBackground": "#25252D",
      "editor.lineHighlightBorder": "#25252D",
      "editorCursor.foreground": "#54A8C0",
      "editor.selectionBackground": "#313340",
      "editorIndentGuide.background1": "#292A33",
      "editorWidget.background": "#1D1D23",
      "editorWidget.border": "#32333E",
    },
  });

  function mapThemeName(theme) {
    return theme === "espresso" ? "cfplus-espresso" : "cfplus-parchment";
  }

  function isDarkTheme(theme) {
    return theme === "espresso";
  }

  // Lightweight zero-dependency Vim Engine for Monaco
  const vim = {
    enabled: false,
    mode: "NORMAL", // NORMAL | INSERT | VISUAL
    pendingOp: "",
    yankRegister: "",
    yankIsLine: false,
    visualAnchor: null,
    attached: false,
  };

  function emitVimMode() {
    postToParent({
      type: "vimState",
      enabled: vim.enabled,
      mode: vim.enabled ? vim.mode : "OFF",
      pending: vim.pendingOp,
    });
  }

  function setVimMode(mode, ed) {
    vim.mode = mode;
    vim.pendingOp = "";
    if (mode !== "VISUAL") vim.visualAnchor = null;
    if (ed) {
      ed.updateOptions({
        cursorStyle: mode === "INSERT" ? "line" : "block",
      });
    }
    emitVimMode();
  }

  function clampPos(model, line, col) {
    const maxLine = model.getLineCount();
    const l = Math.max(1, Math.min(maxLine, line));
    const maxCol = Math.max(1, model.getLineMaxColumn(l));
    const c = Math.max(1, Math.min(maxCol, col));
    return { lineNumber: l, column: c };
  }

  function moveCursor(ed, line, col) {
    const model = ed.getModel();
    if (!model) return;
    const pos = clampPos(model, line, col);
    if (vim.mode === "VISUAL" && vim.visualAnchor) {
      ed.setSelection({
        startLineNumber: vim.visualAnchor.lineNumber,
        startColumn: vim.visualAnchor.column,
        endLineNumber: pos.lineNumber,
        endColumn: pos.column,
      });
    } else {
      ed.setPosition(pos);
    }
    ed.revealPositionInCenterIfOutsideViewport(pos);
  }

  function attachVim(ed) {
    if (vim.attached) return;
    vim.attached = true;

    ed.onKeyDown((e) => {
      if (!vim.enabled) return;

      const key = e.browserEvent.key;
      const ctrl = e.ctrlKey || e.metaKey;
      const alt = e.altKey;

      // Allow standard Ctrl/Cmd shortcuts (copy, paste, select all, run, submit, undo/redo)
      if (ctrl && key !== "r" && key !== "[") return;
      if (alt) return;

      // Escape returns to NORMAL mode from anywhere
      if (key === "Escape" || (ctrl && key === "[")) {
        e.preventDefault();
        e.stopPropagation();
        if (vim.mode === "INSERT") {
          const pos = ed.getPosition();
          if (pos && pos.column > 1) {
            ed.setPosition({ lineNumber: pos.lineNumber, column: pos.column - 1 });
          }
        }
        setVimMode("NORMAL", ed);
        return;
      }

      if (vim.mode === "INSERT") {
        return; // Let Monaco handle normal typing in INSERT mode
      }

      // NORMAL / VISUAL mode
      const model = ed.getModel();
      const pos = ed.getPosition();
      if (!model || !pos) return;

      // Ignore pure modifier presses
      if (["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab"].includes(key)) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (ctrl && key === "r") {
        ed.trigger("vim", "redo", null);
        return;
      }

      const lineLen = model.getLineLength(pos.lineNumber);
      const maxCol = Math.max(1, lineLen);

      // Handle multi-key sequences (gg, dd, yy, cc)
      if (vim.pendingOp) {
        const op = vim.pendingOp + key;
        vim.pendingOp = "";
        if (op === "gg") {
          moveCursor(ed, 1, 1);
        } else if (op === "dd") {
          vim.yankRegister = model.getLineContent(pos.lineNumber) + "\n";
          vim.yankIsLine = true;
          const totalLines = model.getLineCount();
          const range =
            pos.lineNumber < totalLines
              ? {
                  startLineNumber: pos.lineNumber,
                  startColumn: 1,
                  endLineNumber: pos.lineNumber + 1,
                  endColumn: 1,
                }
              : {
                  startLineNumber: Math.max(1, pos.lineNumber - 1),
                  startColumn:
                    pos.lineNumber > 1 ? model.getLineMaxColumn(pos.lineNumber - 1) : 1,
                  endLineNumber: pos.lineNumber,
                  endColumn: model.getLineMaxColumn(pos.lineNumber),
                };
          ed.executeEdits("vim", [{ range, text: "" }]);
        } else if (op === "yy") {
          vim.yankRegister = model.getLineContent(pos.lineNumber) + "\n";
          vim.yankIsLine = true;
        } else if (op === "cc") {
          vim.yankRegister = model.getLineContent(pos.lineNumber) + "\n";
          vim.yankIsLine = true;
          const indent = model.getLineContent(pos.lineNumber).match(/^\s*/)?.[0] || "";
          ed.executeEdits("vim", [
            {
              range: {
                startLineNumber: pos.lineNumber,
                startColumn: 1,
                endLineNumber: pos.lineNumber,
                endColumn: model.getLineMaxColumn(pos.lineNumber),
              },
              text: indent,
            },
          ]);
          ed.setPosition({ lineNumber: pos.lineNumber, column: indent.length + 1 });
          setVimMode("INSERT", ed);
        }
        emitVimMode();
        return;
      }

      switch (key) {
        case "h":
        case "ArrowLeft":
          moveCursor(ed, pos.lineNumber, pos.column - 1);
          break;
        case "l":
        case "ArrowRight":
          moveCursor(ed, pos.lineNumber, Math.min(maxCol, pos.column + 1));
          break;
        case "j":
        case "ArrowDown":
          moveCursor(ed, pos.lineNumber + 1, pos.column);
          break;
        case "k":
        case "ArrowUp":
          moveCursor(ed, pos.lineNumber - 1, pos.column);
          break;
        case "0":
          moveCursor(ed, pos.lineNumber, 1);
          break;
        case "^": {
          const fc = model.getLineFirstNonWhitespaceColumn(pos.lineNumber) || 1;
          moveCursor(ed, pos.lineNumber, fc);
          break;
        }
        case "$":
          moveCursor(ed, pos.lineNumber, maxCol);
          break;
        case "G":
          moveCursor(ed, model.getLineCount(), 1);
          break;
        case "w": {
          const line = model.getLineContent(pos.lineNumber);
          const rest = line.slice(pos.column);
          const m = rest.match(/^\S*\s+/);
          if (m) moveCursor(ed, pos.lineNumber, pos.column + m[0].length);
          else if (pos.lineNumber < model.getLineCount()) moveCursor(ed, pos.lineNumber + 1, 1);
          else moveCursor(ed, pos.lineNumber, maxCol);
          break;
        }
        case "b": {
          const line = model.getLineContent(pos.lineNumber);
          const left = line.slice(0, Math.max(0, pos.column - 1));
          const m = left.match(/\S+\s*$/);
          if (m) moveCursor(ed, pos.lineNumber, left.length - m[0].length + 1);
          else if (pos.lineNumber > 1) {
            const prevLen = model.getLineMaxColumn(pos.lineNumber - 1);
            moveCursor(ed, pos.lineNumber - 1, prevLen);
          }
          break;
        }
        case "g":
        case "d":
        case "y":
        case "c":
          if (vim.mode === "VISUAL" && (key === "d" || key === "y")) {
            const sel = ed.getSelection();
            if (sel) {
              vim.yankRegister = model.getValueInRange(sel);
              vim.yankIsLine = false;
              if (key === "d") {
                ed.executeEdits("vim", [{ range: sel, text: "" }]);
              }
            }
            setVimMode("NORMAL", ed);
          } else {
            vim.pendingOp = key;
            emitVimMode();
          }
          break;
        case "i":
          setVimMode("INSERT", ed);
          break;
        case "I": {
          const fc = model.getLineFirstNonWhitespaceColumn(pos.lineNumber) || 1;
          ed.setPosition({ lineNumber: pos.lineNumber, column: fc });
          setVimMode("INSERT", ed);
          break;
        }
        case "a":
          ed.setPosition(clampPos(model, pos.lineNumber, pos.column + 1));
          setVimMode("INSERT", ed);
          break;
        case "A":
          ed.setPosition({
            lineNumber: pos.lineNumber,
            column: model.getLineMaxColumn(pos.lineNumber),
          });
          setVimMode("INSERT", ed);
          break;
        case "o": {
          const indent = model.getLineContent(pos.lineNumber).match(/^\s*/)?.[0] || "";
          const endCol = model.getLineMaxColumn(pos.lineNumber);
          ed.executeEdits("vim", [
            {
              range: {
                startLineNumber: pos.lineNumber,
                startColumn: endCol,
                endLineNumber: pos.lineNumber,
                endColumn: endCol,
              },
              text: "\n" + indent,
            },
          ]);
          ed.setPosition({ lineNumber: pos.lineNumber + 1, column: indent.length + 1 });
          setVimMode("INSERT", ed);
          break;
        }
        case "O": {
          const indent = model.getLineContent(pos.lineNumber).match(/^\s*/)?.[0] || "";
          ed.executeEdits("vim", [
            {
              range: {
                startLineNumber: pos.lineNumber,
                startColumn: 1,
                endLineNumber: pos.lineNumber,
                endColumn: 1,
              },
              text: indent + "\n",
            },
          ]);
          ed.setPosition({ lineNumber: pos.lineNumber, column: indent.length + 1 });
          setVimMode("INSERT", ed);
          break;
        }
        case "x":
          if (lineLen > 0) {
            ed.executeEdits("vim", [
              {
                range: {
                  startLineNumber: pos.lineNumber,
                  startColumn: pos.column,
                  endLineNumber: pos.lineNumber,
                  endColumn: Math.min(model.getLineMaxColumn(pos.lineNumber), pos.column + 1),
                },
                text: "",
              },
            ]);
          }
          break;
        case "p": {
          if (!vim.yankRegister) break;
          if (vim.yankIsLine) {
            const endCol = model.getLineMaxColumn(pos.lineNumber);
            const clean = vim.yankRegister.replace(/\n$/, "");
            ed.executeEdits("vim", [
              {
                range: {
                  startLineNumber: pos.lineNumber,
                  startColumn: endCol,
                  endLineNumber: pos.lineNumber,
                  endColumn: endCol,
                },
                text: "\n" + clean,
              },
            ]);
            moveCursor(ed, pos.lineNumber + 1, 1);
          } else {
            const insCol = Math.min(model.getLineMaxColumn(pos.lineNumber), pos.column + 1);
            ed.executeEdits("vim", [
              {
                range: {
                  startLineNumber: pos.lineNumber,
                  startColumn: insCol,
                  endLineNumber: pos.lineNumber,
                  endColumn: insCol,
                },
                text: vim.yankRegister,
              },
            ]);
          }
          break;
        }
        case "u":
          ed.trigger("vim", "undo", null);
          break;
        case "v":
          if (vim.mode === "VISUAL") {
            setVimMode("NORMAL", ed);
          } else {
            vim.visualAnchor = pos;
            setVimMode("VISUAL", ed);
          }
          break;
        case "/":
          ed.trigger("vim", "actions.find", null);
          break;
        default:
          break;
      }
    });
  }

  window.__CFEditorEnhancer = {
    mapThemeName,
    onMessage(e) {
      const ed = host.getEditor();
      if (!e || typeof e !== "object") return;

      if (e.type === "setTheme") {
        DC.setTheme(mapThemeName(e.theme));
        if (ed) {
          ed.updateOptions({
            fontWeight: "400",
          });
        }
      } else if (e.type === "setOptions" && ed) {
        const opts = e.options || {};
        const monacoOpts = {
          fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, monospace",
          fontWeight: "400",
        };
        if (typeof opts.fontSize === "number") {
          monacoOpts.fontSize = opts.fontSize;
          monacoOpts.lineHeight = Math.round(opts.fontSize * 1.62);
        }
        if (typeof opts.tabSize === "number") monacoOpts.tabSize = opts.tabSize;
        if (typeof opts.wordWrap === "string") monacoOpts.wordWrap = opts.wordWrap;
        if (typeof opts.lineNumbers === "string") monacoOpts.lineNumbers = opts.lineNumbers;
        if (typeof opts.minimap === "boolean") monacoOpts.minimap = { enabled: opts.minimap };
        ed.updateOptions(monacoOpts);

        if (typeof opts.vimMode === "boolean") {
          attachVim(ed);
          vim.enabled = opts.vimMode;
          setVimMode(vim.enabled ? "NORMAL" : "INSERT", ed);
        }
      } else if (e.type === "insertSnippet" && ed) {
        const model = ed.getModel();
        const sel = ed.getSelection();
        if (model && sel) {
          const rawCode = String(e.code || "");
          const lineCount = model.getLineCount();

          // Find anchor line: void solve() / def solve / static void solve / int main / fn main
          let solveLine = -1;
          let headerEndLine = 1;
          for (let i = 1; i <= lineCount; i++) {
            const txt = model.getLineContent(i);
            if (/^\s*(?:#include|using\s+namespace|import\b|package\b|use\s+)/.test(txt)) {
              headerEndLine = i;
            }
            if (
              solveLine === -1 &&
              /^\s*(?:(?:static\s+)?(?:void|int|long\s+long|bool|auto)\s+solve\s*\(|def\s+solve\b|function\s+solve\s*\(|fn\s+(?:solve|main)\b|func\s+main\b)/.test(
                txt
              )
            ) {
              solveLine = i;
            }
          }
          if (solveLine === -1) {
            for (let i = 1; i <= lineCount; i++) {
              const txt = model.getLineContent(i);
              if (/^\s*(?:int\s+main\s*\(|public\s+static\s+void\s+main\b|def\s+main\b|func\s+main\b)/.test(txt)) {
                solveLine = i;
                break;
              }
            }
          }

          const isTopLevelSnippet = /^\s*(?:struct|class|template|long\s+long|vector|void|int|bool|def|static\s+class|fn|func)\b/.test(
            rawCode
          );
          const cursorInHeader = sel.startLineNumber <= headerEndLine + 1;

          if (solveLine > 1 && (cursorInHeader || isTopLevelSnippet)) {
            const indentMatch = /^\s*/.exec(model.getLineContent(solveLine));
            const indent = indentMatch ? indentMatch[0] : "";
            const indentedCode = indent
              ? rawCode
                  .split("\n")
                  .map((l) => (l.length ? indent + l : l))
                  .join("\n")
              : rawCode;
            const textToInsert = (indentedCode.endsWith("\n") ? indentedCode : indentedCode + "\n") + "\n";
            const insertRange = {
              startLineNumber: solveLine,
              startColumn: 1,
              endLineNumber: solveLine,
              endColumn: 1,
            };
            ed.executeEdits("cfplus-snippet", [
              { range: insertRange, text: textToInsert, forceMoveMarkers: true },
            ]);
            ed.revealLineInCenterIfOutsideViewport(solveLine);
          } else {
            ed.executeEdits("cfplus-snippet", [
              { range: sel, text: rawCode, forceMoveMarkers: true },
            ]);
          }
          ed.focus();
        }
      }
    },
  };
})();
