"use client";
/**
 * JavaScript Online Compiler - single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/javascript-compiler/page.tsx
 *
 * Code browser ke andar Web Worker me chalta hai. Koi server ya API route
 * nahi chahiye. Input ke liye require("fs").readFileSync(0) aur readline
 * chalte hain; baaki Node modules aur DOM (document, window) nahi.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Worker (code yahan chalta hai) ───────────── */
const TIME_LIMIT = 10000;

const WORKER_SRC = String.raw`
var send = self.postMessage.bind(self);
var realSet = self.setTimeout.bind(self);
var realClear = self.clearTimeout.bind(self);
var realSetI = self.setInterval.bind(self);
var realClearI = self.clearInterval.bind(self);
var pending = new Set(), size = 0, failed = false, indent = "";

function fmt(v, d, seen) {
  if (typeof v === "string") return d ? "'" + v + "'" : v;
  if (typeof v === "bigint") return v + "n";
  if (typeof v === "function") return "[Function: " + (v.name || "anonymous") + "]";
  if (v === null || typeof v !== "object") return String(v);
  if (v instanceof Error) return v.stack && v.stack.indexOf(v.message) > -1 ? v.stack : v.name + ": " + v.message;
  if (v instanceof Date) return isNaN(v) ? "Invalid Date" : v.toISOString();
  if (v instanceof RegExp) return String(v);
  if (seen.has(v)) return "[Circular]";
  if (d > 3) return Array.isArray(v) ? "[Array]" : "[Object]";
  seen.add(v);
  var f = function (x) { return fmt(x, d + 1, seen); };
  var open = "{", close = "}", items;
  if (Array.isArray(v)) { open = "["; close = "]"; items = v.map(f); }
  else if (v instanceof Map) { open = "Map {"; items = Array.from(v, function (e) { return f(e[0]) + " => " + f(e[1]); }); }
  else if (v instanceof Set) { open = "Set {"; items = Array.from(v, f); }
  else {
    var n = v.constructor && v.constructor.name;
    if (n && n !== "Object") open = n + " {";
    items = Object.keys(v).map(function (k) { return k + ": " + f(v[k]); });
  }
  seen.delete(v);
  if (!items.length) return open + close;
  var one = open + " " + items.join(", ") + " " + close;
  return one.length <= 72 ? one : open + "\n  " + items.join(",\n").replace(/\n/g, "\n  ") + "\n" + close;
}

function write(stream, text) {
  if (size > 100000) return;
  size += text.length;
  send({ type: stream, text: size > 100000 ? "\n[Output bahut lamba hai, baaki hata diya]\n" : text });
}
function line(stream, args) {
  var t = Array.prototype.map.call(args, function (a) { return fmt(a, 0, new Set()); }).join(" ");
  write(stream, indent + t.replace(/\n/g, "\n" + indent) + "\n");
}

var timers = {}, counts = {};
console.log = console.info = console.debug = function () { line("stdout", arguments); };
console.error = console.warn = function () { line("stderr", arguments); };
console.trace = function () { line("stderr", [new Error("Trace").stack]); };
console.group = function () { if (arguments.length) line("stdout", arguments); indent += "  "; };
console.groupEnd = function () { indent = indent.slice(2); };
console.time = function (k) { timers[k || "default"] = performance.now(); };
console.timeEnd = function (k) { k = k || "default"; line("stdout", [k + ": " + (performance.now() - timers[k]).toFixed(3) + "ms"]); };
console.count = function (k) { k = k || "default"; counts[k] = (counts[k] || 0) + 1; line("stdout", [k + ": " + counts[k]]); };
console.assert = function (ok) { if (!ok) line("stderr", ["Assertion failed"].concat([].slice.call(arguments, 1))); };
console.table = function (data) {
  if (!data || typeof data !== "object") return console.log(data);
  var cols = [];
  var rows = Object.keys(data).map(function (k) {
    var v = data[k], r = { "(index)": k };
    if (v && typeof v === "object") Object.keys(v).forEach(function (c) { r[c] = fmt(v[c], 1, new Set()); });
    else r.Values = fmt(v, 1, new Set());
    Object.keys(r).forEach(function (c) { if (cols.indexOf(c) < 0) cols.push(c); });
    return r;
  });
  if (!cols.length) cols = ["(index)"];
  var w = cols.map(function (c) { return rows.reduce(function (m, r) { return Math.max(m, String(r[c] === undefined ? "" : r[c]).length); }, c.length); });
  var row = function (get) { return "| " + cols.map(function (c, i) { return String(get(c)).padEnd(w[i]); }).join(" | ") + " |\n"; };
  var sep = "+" + w.map(function (n) { return "-".repeat(n + 2); }).join("+") + "+\n";
  write("stdout", sep + row(function (c) { return c; }) + sep + rows.map(function (r) { return row(function (c) { return r[c] === undefined ? "" : r[c]; }); }).join("") + sep);
};

function fail(e) { failed = true; line("stderr", [e]); }

self.setTimeout = function (fn, ms) {
  var args = [].slice.call(arguments, 2);
  var id = realSet(function () {
    pending.delete(id);
    try { fn.apply(null, args); } catch (e) { fail(e); }
  }, ms);
  pending.add(id);
  return id;
};
self.clearTimeout = function (id) { pending.delete(id); realClear(id); };
self.setInterval = function (fn, ms) {
  var args = [].slice.call(arguments, 2);
  var id = realSetI(function () {
    try { fn.apply(null, args); } catch (e) { fail(e); self.clearInterval(id); }
  }, ms);
  pending.add(id);
  return id;
};
self.clearInterval = function (id) { pending.delete(id); realClearI(id); };
self.addEventListener("unhandledrejection", function (e) { e.preventDefault(); fail(e.reason); });

self.onmessage = function (ev) {
  var code = ev.data.code, stdin = ev.data.stdin, start = performance.now();
  var lines = stdin.split(/\r?\n/);
  if (lines[lines.length - 1] === "") lines.pop();

  var fs = { readFileSync: function () {
    if (arguments[0] !== 0 && arguments[0] !== "/dev/stdin") throw new Error("Browser me sirf input (stdin) padh sakte hain");
    return stdin;
  } };
  var readline = { createInterface: function () {
    var on = {}, closed = false;
    var rl = {
      on: function (name, fn) { on[name] = fn; return rl; },
      question: function (q, fn) { write("stdout", q); self.setTimeout(function () { fn(lines.shift() || ""); }, 0); },
      close: function () { if (closed) return; closed = true; if (on.close) on.close(); }
    };
    self.setTimeout(function () {
      if (!on.line && !on.close) return;
      while (on.line && lines.length && !closed) on.line(lines.shift());
      rl.close();
    }, 0);
    return rl;
  } };
  var require = function (name) {
    name = name.replace(/^node:/, "");
    if (name === "fs") return fs;
    if (name === "readline") return readline;
    throw new Error("Module '" + name + "' browser me available nahi hai");
  };
  var process = { argv: ["node", "main.js"], env: {}, stdin: {}, stdout: { write: function (t) { write("stdout", String(t)); return true; } } };

  try { new Function("require", "process", code)(require, process); }
  catch (e) { fail(e); }

  (function check() {
    realSet(function () {
      if (pending.size) return check();
      send({ type: "done", failed: failed, time: ((performance.now() - start) / 1000).toFixed(3) });
    }, 20);
  })();
};
`;

/* ───────────── Types ───────────── */
type RunResult = {
  error?: string;
  stdout: string;
  stderr: string;
  ok: boolean;
  status: string;
  time?: string;
};

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, string> = {
  "Hello World": `console.log("Hello, World!");
`,
  "Input / Sum": `// Input panel me do numbers likho, jaise: 12 30
const input = require("fs").readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const a = input[0] || 0;
const b = input[1] || 0;

console.log("Sum = " + (a + b));
`,
  "Read Lines": `// Input panel me kai lines likho, har line alag se padhi jayegi
const readline = require("readline");
const rl = readline.createInterface({ input: process.stdin });

const lines = [];
rl.on("line", (line) => lines.push(line));

rl.on("close", () => {
  console.log("Total lines: " + lines.length);
  lines.forEach((line, i) => console.log((i + 1) + ": " + line.toUpperCase()));
});
`,
  Fibonacci: `function fibonacci(n) {
  const result = [];
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) {
    result.push(a);
    [a, b] = [b, a + b];
  }
  return result;
}

console.log(fibonacci(10).join(" "));
`,
  "Array Methods": `const students = [
  { name: "Amit",  marks: 82 },
  { name: "Riya",  marks: 95 },
  { name: "Karan", marks: 74 },
  { name: "Sneha", marks: 88 },
];

const toppers = students
  .filter((s) => s.marks >= 80)
  .map((s) => s.name);

const total = students.reduce((sum, s) => sum + s.marks, 0);
const sorted = [...students].sort((x, y) => y.marks - x.marks);

console.log("Toppers:", toppers);
console.log("Average:", total / students.length);
console.log("Rank 1:", sorted[0]);
console.table(students);
`,
  "Async / Await": `function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchUser(id) {
  await wait(300);
  if (id > 3) throw new Error("User " + id + " not found");
  return { id: id, name: "User" + id };
}

async function main() {
  console.log("Start");

  const user = await fetchUser(2);
  console.log("Got:", user);

  try {
    await fetchUser(9);
  } catch (err) {
    console.log("Error caught:", err.message);
  }

  const all = await Promise.all([fetchUser(1), fetchUser(2), fetchUser(3)]);
  console.log("All users:", all.map((u) => u.name).join(", "));
  console.log("End");
}

main();
`,
  "Class & OOP": `class Account {
  #balance = 0;

  constructor(owner) {
    this.owner = owner;
  }

  deposit(amount) {
    if (amount <= 0) throw new Error("Amount must be positive");
    this.#balance += amount;
    return this;
  }

  get balance() {
    return this.#balance;
  }

  toString() {
    return this.owner + " has Rs. " + this.#balance.toFixed(2);
  }
}

class Savings extends Account {
  addInterest(rate) {
    this.deposit(this.balance * rate / 100);
    return this;
  }
}

const acc = new Savings("Ashish");
acc.deposit(2500).addInterest(4);
console.log(String(acc));
`,
};

const STORE_CODE = "javascript-compiler:code";
const STORE_STDIN = "javascript-compiler:stdin";

/* ───────────── Monaco theme ───────────── */
function defineTheme(monaco: Monaco) {
  monaco.editor.defineTheme("midnight-ink", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6B7399", fontStyle: "italic" },
      { token: "keyword", foreground: "FF7A9C" },
      { token: "string", foreground: "7EE0C3" },
      { token: "number", foreground: "FFC27A" },
      { token: "type", foreground: "9DB4FF" },
      { token: "delimiter", foreground: "8A92B8" },
      { token: "regexp", foreground: "FFC27A" },
      { token: "identifier", foreground: "DFE3F7" },
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editorLineNumber.foreground": "#444b73",
      "editorLineNumber.activeForeground": "#aab2e0",
      "editor.lineHighlightBackground": "#151a30",
      "editor.selectionBackground": "#2c356b99",
      "editorCursor.foreground": "#f7df1e",
      "editorIndentGuide.background1": "#1d2340",
      "editorWidget.background": "#151a30",
      "scrollbarSlider.background": "#2a315566",
    },
  });
}

/* ───────────── Component ───────────── */
export default function Page() {
  const [code, setCode] = useState<string>(TEMPLATES["Hello World"]);
  const [stdin, setStdin] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [fontSize, setFontSize] = useState(15);
  const [pane, setPane] = useState<"code" | "input" | "output">("code");
  const [side, setSide] = useState<"input" | "output">("output");
  const [split, setSplit] = useState(58);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [isFull, setIsFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [navH, setNavH] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const runRef = useRef<() => void>(() => {});
  const stopRef = useRef<() => void>(() => {});

  useEffect(() => {
    try {
      const c = localStorage.getItem(STORE_CODE);
      const i = localStorage.getItem(STORE_STDIN);
      if (c) setCode(c);
      if (i) setStdin(i);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_CODE, code);
      localStorage.setItem(STORE_STDIN, stdin);
    } catch {}
  }, [code, stdin, loaded]);

  useEffect(() => {
    const onFs = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Site ke navbar ki height naap lo, taaki compiler uske niche fit ho
  useEffect(() => {
    const nav = document.querySelector("nav.navbar") as HTMLElement | null;
    if (!nav) return;
    const measure = () => setNavH(Math.max(0, Math.ceil(nav.getBoundingClientRect().bottom)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const run = useCallback(() => {
    if (running) return;
    setPane("output");
    setSide("output");
    if (!code.trim()) {
      setResult({ error: "Code khali hai.", stdout: "", stderr: "", ok: false, status: "Empty" });
      return;
    }
    setRunning(true);
    setResult(null);

    let stdout = "";
    let stderr = "";
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
    const worker = new Worker(url);

    const finish = (ok: boolean, status: string, time?: string) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      stopRef.current = () => {};
      setResult({ stdout, stderr, ok, status, time });
      setRunning(false);
    };
    const timer = window.setTimeout(() => {
      stderr += "Time limit (10s) cross ho gayi. Infinite loop check karo.\n";
      finish(false, "Time Limit Exceeded");
    }, TIME_LIMIT);
    stopRef.current = () => {
      clearTimeout(timer);
      worker.terminate();
    };

    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === "stdout") stdout += m.text;
      else if (m.type === "stderr") stderr += m.text;
      else if (m.type === "done") finish(!m.failed, m.failed ? "Error" : "Accepted", m.time);
    };
    worker.onerror = (e) => {
      stderr += (e.message || "Worker start nahi hua") + "\n";
      finish(false, "Error");
    };
    worker.postMessage({ code, stdin });
  }, [code, stdin, running]);

  // Page band hone par chalta hua worker band karo
  useEffect(() => () => stopRef.current(), []);

  runRef.current = run;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const el = mainRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => {
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setSplit(Math.min(80, Math.max(30, pct)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.classList.remove("cc-dragging");
    };
    document.body.classList.add("cc-dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onMount: OnMount = (editor, monaco) => {
    editor.onDidChangeCursorPosition((e) =>
      setCursor({ ln: e.position.lineNumber, col: e.position.column })
    );
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  };

  const ok = !!result?.ok;
  const tone = running ? "busy" : !result ? "idle" : ok ? "ok" : "bad";
  const statusText = running ? "Running" : !result ? "Ready" : result.status;

  return (
    <div className="cc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>JS</span>
            <div className="brand-text">
              <strong>JavaScript Compiler</strong>
              <span>Browser · online</span>
            </div>
          </div>

          <div className="file-chip">main.js</div>
          <div className="bar-spacer" />

          <select
            className="select"
            aria-label="Load example"
            value=""
            onChange={(e) => {
              if (e.target.value) setCode(TEMPLATES[e.target.value]);
            }}
          >
            <option value="">Examples</option>
            {Object.keys(TEMPLATES).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>

          <div className="font-ctl" role="group" aria-label="Font size">
            <button onClick={() => setFontSize((s) => Math.max(11, s - 1))} aria-label="Smaller text">A−</button>
            <button onClick={() => setFontSize((s) => Math.min(26, s + 1))} aria-label="Larger text">A+</button>
          </div>

          <button className="icon-btn" onClick={toggleFull} aria-label="Toggle full screen" title="Full screen">
            {isFull ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
            )}
          </button>

          <button className="run" onClick={run} disabled={running}>
            {running ? (
              <span className="spinner" aria-hidden />
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>
            )}
            <span>{running ? "Running" : "Run"}</span>
            <kbd>Ctrl ↵</kbd>
          </button>
        </header>

        {/* Main */}
        <main
          className="main"
          ref={mainRef}
          style={{ ["--split" as string]: `${split}%` }}
          data-pane={pane}
        >
          <section className="panel editor-panel" aria-label="Code editor">
            <Editor
              height="100%"
              defaultLanguage="javascript"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              beforeMount={defineTheme}
              onMount={onMount}
              theme="midnight-ink"
              loading={<div className="editor-loading">Loading editor…</div>}
              options={{
                fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
                fontSize,
                fontLigatures: true,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                cursorSmoothCaretAnimation: "on",
                cursorBlinking: "smooth",
                padding: { top: 16, bottom: 16 },
                renderLineHighlight: "all",
                bracketPairColorization: { enabled: true },
                tabSize: 2,
                wordWrap: "on",
              }}
            />
          </section>

          <div className="gutter" onPointerDown={startDrag} role="separator" aria-orientation="vertical" />

          <aside className="side" data-side={side}>
            <div className="side-tabs desktop-only" role="tablist">
              <button role="tab" aria-selected={side === "output"} onClick={() => setSide("output")}>Output</button>
              <button role="tab" aria-selected={side === "input"} onClick={() => setSide("input")}>Input</button>
            </div>

            <section className="panel input-panel" aria-label="Program input">
              <div className="panel-title mobile-only">Input (stdin)</div>
              <textarea
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder={"Enter input for readline or fs.readFileSync(0) here.\nProvide each value on a new line or separate them with spaces."}
                spellCheck={false}
              />
            </section>

            <section className="panel output-panel" aria-label="Program output" aria-live="polite">
              <div className="panel-title mobile-only">Output</div>
              <div className="out-scroll">
                {!result && !running && (
                  <div className="empty">
                    <div className="empty-mark">console.log()</div>
                    <p>Click Run or press <b>Ctrl + Enter</b> to run your code. The output will appear here.</p>
                    <p className="hint">Code Web Worker me chalta hai, to document aur alert yahan nahi chalte. DOM ke liye HTML compiler use karo.</p>
                  </div>
                )}
                {running && (
                  <div className="empty"><span className="spinner big" /><p>Running...</p></div>
                )}

                {result?.error && <pre className="out err">{result.error}</pre>}

                {result && !result.error && (
                  <>
                    {result.stdout && (<><div className="label">Output</div><pre className="out">{result.stdout}</pre></>)}
                    {result.stderr && (<><div className="label err-l">Error</div><pre className="out err">{result.stderr}</pre></>)}
                    {ok && !result.stdout && !result.stderr && (
                      <div className="empty"><p>The program executed successfully, but it didn&apos;t produce any output. Use console.log() to print something.</p></div>
                    )}
                  </>
                )}
              </div>
            </section>
          </aside>
        </main>

        {/* Mobile tabs */}
        <nav className="mtabs" aria-label="Panels">
          {([["code", "Code"], ["input", "Input"], ["output", "Output"]] as const).map(([k, label]) => (
            <button key={k} aria-current={pane === k} onClick={() => setPane(k)}>{label}</button>
          ))}
        </nav>

        {/* Status bar */}
        <footer className="status">
          <span className={`dot ${tone}`} aria-hidden />
          <span className="status-text">{statusText}</span>
          <span className="bar-spacer" />
          {result?.time && <span className="meta">{result.time}s</span>}
          <span className="meta hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
          <span className="meta hide-sm">JavaScript · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .cc) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.cc-dragging { cursor: col-resize; user-select: none; }
body.cc-dragging .monaco-editor { pointer-events: none; }

.cc {
  --bg: #0a0d1a; --surface: #0d1020; --raised: #151a30; --line: #232948;
  --text: #dfe3f7; --muted: #7d86ad; --accent: #f7df1e; --accent-2: #7ee0c3;
  --warn: #ffc27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #1a1f45 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #3a3208 0%, transparent 55%),
    var(--bg);
  -webkit-font-smoothing: antialiased;
}
.cc *, .cc *::before, .cc *::after { box-sizing: border-box; }
.cc button, .cc select, .cc textarea { font: inherit; color: inherit; }
.cc button { cursor: pointer; background: none; border: 0; padding: 0; }
.cc :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.cc .app {
  height: 100%; width: 100%;
  display: flex; flex-direction: column; gap: 10px; padding: 10px;
  padding-top: max(10px, env(safe-area-inset-top));
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}

/* top bar */
.cc .bar {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; flex: none;
  background: color-mix(in srgb, var(--raised) 75%, transparent);
  border: 1px solid var(--line); border-radius: var(--radius);
  backdrop-filter: blur(14px);
}
.cc .bar-spacer { flex: 1; }
.cc .brand { display: flex; align-items: center; gap: 10px; }
.cc .logo {
  width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center;
  font-family: var(--mono); font-weight: 800; font-size: 14px; letter-spacing: -.3px; color: #2b2400;
  background: linear-gradient(135deg, #fff08a, #f7c600); box-shadow: 0 0 22px #f7c60055;
}
.cc .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.cc .brand-text strong { font-size: 15px; letter-spacing: .2px; }
.cc .brand-text span { font-size: 11px; color: var(--muted); }
.cc .file-chip {
  font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border-radius: 8px;
  background: var(--surface); border: 1px solid var(--line); color: #b9c1ea;
}
.cc .select {
  appearance: none; background: var(--surface); border: 1px solid var(--line);
  border-radius: 9px; padding: 8px 12px; font-size: 13px; color: #c9d0f0;
}
.cc .select option { background: var(--raised); }
.cc .font-ctl { display: flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: var(--surface); }
.cc .font-ctl button { padding: 8px 11px; font-size: 12.5px; color: #c9d0f0; font-family: var(--mono); }
.cc .font-ctl button + button { border-left: 1px solid var(--line); }
.cc .font-ctl button:hover, .cc .icon-btn:hover, .cc .select:hover { background: #1b2140; }
.cc .icon-btn {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px;
  border: 1px solid var(--line); background: var(--surface); color: #c9d0f0;
}
.cc .run {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
  font-weight: 700; font-size: 14px; color: #2b2400;
  background: linear-gradient(135deg, #fff08a, #f7c600);
  box-shadow: 0 6px 22px #f7c60044, inset 0 1px 0 #ffffff66;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.cc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #f7c60066, inset 0 1px 0 #ffffff66; }
.cc .run:disabled { filter: saturate(.6) brightness(.85); cursor: progress; }
.cc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000026; }
.cc .spinner {
  width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor;
  border-right-color: transparent; animation: cc-spin .7s linear infinite;
}
.cc .spinner.big { width: 28px; height: 28px; color: var(--accent); }
@keyframes cc-spin { to { transform: rotate(360deg); } }

/* main */
.cc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); }
.cc .panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; min-height: 0; min-width: 0; }
.cc .editor-panel { padding-left: 2px; }
.cc .editor-loading { display: grid; place-items: center; height: 100%; color: var(--muted); font-size: 14px; }
.cc .gutter { cursor: col-resize; position: relative; touch-action: none; }
.cc .gutter::after { content: ""; position: absolute; inset: 20% 3px; border-radius: 4px; background: var(--line); transition: background .15s; }
.cc .gutter:hover::after { background: var(--accent); }

.cc .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; gap: 8px; }
.cc .side-tabs { display: flex; gap: 4px; padding: 4px; background: var(--raised); border: 1px solid var(--line); border-radius: 10px; width: fit-content; }
.cc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.cc .side-tabs button[aria-selected="true"] { background: #232a52; color: var(--text); }
.cc .side .input-panel, .cc .side .output-panel { grid-row: 2; grid-column: 1; }
.cc .side[data-side="output"] .input-panel { display: none; }
.cc .side[data-side="input"] .output-panel { display: none; }

.cc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.cc .input-panel { display: flex; flex-direction: column; }
.cc .input-panel textarea {
  flex: 1; width: 100%; resize: none; border: 0; outline: 0; background: transparent;
  padding: 14px 16px; font-family: var(--mono); font-size: 14px; line-height: 1.6; color: var(--text);
}
.cc .input-panel textarea::placeholder { color: #4d5580; }
.cc .output-panel { display: flex; flex-direction: column; }
.cc .out-scroll { flex: 1; overflow: auto; padding: 14px 16px; }
.cc .label { font-size: 12px; color: var(--muted); margin: 4px 0 6px; }
.cc .label.err-l { color: var(--danger); }
.cc .out { font-family: var(--mono); font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--text); margin: 0 0 14px; }
.cc .out.err { color: #ff9a9a; }
.cc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.cc .empty p { margin: 0; }
.cc .empty .hint { font-size: 12.5px; color: #5d668f; max-width: 360px; }
.cc .empty b { color: #c9d0f0; font-weight: 600; }
.cc .empty-mark { font-family: var(--mono); font-size: 28px; color: #2e3763; }

/* status */
.cc .status {
  flex: none; display: flex; align-items: center; gap: 14px; padding: 7px 14px; font-size: 12.5px; color: var(--muted);
  background: color-mix(in srgb, var(--raised) 75%, transparent); border: 1px solid var(--line); border-radius: 10px;
}
.cc .status-text { color: #c9d0f0; }
.cc .meta { font-family: var(--mono); font-size: 12px; }
.cc .dot { width: 8px; height: 8px; border-radius: 50%; background: #4d5580; }
.cc .dot.ok { background: var(--accent-2); box-shadow: 0 0 10px var(--accent-2); }
.cc .dot.bad { background: var(--danger); box-shadow: 0 0 10px var(--danger); }
.cc .dot.busy { background: var(--warn); animation: cc-pulse 1s ease-in-out infinite; }
@keyframes cc-pulse { 50% { opacity: .35; } }

.cc .mtabs, .cc .mobile-only { display: none; }

@media (max-width: 1024px) {
  .cc .brand-text span, .cc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .cc .app { gap: 8px; padding: 8px; }
  .cc .file-chip, .cc .font-ctl, .cc .select, .cc .brand-text, .cc .desktop-only, .cc .hide-sm { display: none; }
  .cc .mobile-only { display: block; }
  .cc .main { display: block; }
  .cc .main > * { height: 100%; }
  .cc .gutter { display: none; }
  .cc .main .editor-panel, .cc .main .side { display: none; }
  .cc .main[data-pane="code"] .editor-panel { display: block; }
  .cc .main[data-pane="input"] .side, .cc .main[data-pane="output"] .side { display: grid; }
  .cc .side { grid-template-rows: minmax(0, 1fr); }
  .cc .side .input-panel, .cc .side .output-panel { grid-row: 1; grid-column: 1; }
  .cc .main[data-pane="input"] .side .output-panel { display: none; }
  .cc .main[data-pane="input"] .side .input-panel { display: flex; }
  .cc .main[data-pane="output"] .side .input-panel { display: none; }
  .cc .main[data-pane="output"] .side .output-panel { display: flex; }
  .cc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .cc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); }
  .cc .mtabs button[aria-current="true"] { background: #262d58; color: var(--text); }
  .cc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .cc * { animation-duration: .01ms !important; transition: none !important; }
}
`;