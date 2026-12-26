"use client";
/**
 * Node.js Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/nodejs-compiler/page.tsx   (Next.js App Router)
 * Kuch aur file ya API route ki zarurat nahi hai. API key bhi nahi chahiye.
 *
 * Code Wandbox (wandbox.org) ke sandbox me Node.js par chalta hai.
 * Ye free public service hai: secret/password wala code mat bhejo.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Config ───────────── */
const WANDBOX_URL = "https://wandbox.org/api";
const FALLBACK_COMPILER = "nodejs-20.17.0"; // list load na ho to ye use hoga
const TIMEOUT_MS = 30000;

/* ───────────── Types ───────────── */
type RunResult = {
  error?: string;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  message?: string;
  ok?: boolean;
  status?: string;
  time?: string;
};

/* ───────────── Wandbox helpers ───────────── */
let compilerCache = "";

// Wandbox par available sabse naya stable Node.js dhoondo
async function getNodeCompiler(signal: AbortSignal): Promise<string> {
  if (compilerCache) return compilerCache;
  try {
    const res = await fetch(`${WANDBOX_URL}/list.json`, { signal });
    if (!res.ok) return FALLBACK_COMPILER;
    const list: { name: string }[] = await res.json();
    const names = list
      .map((c) => c.name)
      .filter((n) => /^nodejs-\d+\.\d+\.\d+$/.test(n))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    if (!names.length) return FALLBACK_COMPILER;
    compilerCache = names[0];
    return compilerCache;
  } catch {
    return FALLBACK_COMPILER;
  }
}

// "apple 'do shabd' 42" -> ["apple", "do shabd", "42"]
function splitArgs(text: string): string[] {
  const parts = text.match(/"[^"]*"|'[^']*'|\S+/g) || [];
  return parts.map((p) => p.replace(/^(["'])(.*)\1$/, "$2"));
}

// Arguments ko pehli line par hi jodte hain, taaki error ke line number na badlein
function withArgs(code: string, args: string): string {
  const list = splitArgs(args);
  if (!list.length) return code;
  return `process.argv.splice(2, process.argv.length, ...${JSON.stringify(list)});${code}`;
}

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, string> = {
  "Hello Node": `console.log("Hello from Node.js!");
console.log("Node version :", process.version);
console.log("Platform     :", process.platform);
console.log("Current dir  :", process.cwd());
`,
  "Read stdin": `// Input panel me do numbers likho, jaise: 12 30
const fs = require("fs");

const input = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const a = input[0] || 0;
const b = input[1] || 0;

console.log("Sum = " + (a + b));
console.log("Product = " + (a * b));
`,
  "CLI Arguments": `// Upar "Arguments" box me likho, jaise: apple banana 42
const args = process.argv.slice(2);

console.log("Total arguments:", args.length);
args.forEach((arg, i) => {
  console.log("argv[" + i + "] =", arg, "(" + typeof arg + ")");
});

const numbers = args.map(Number).filter((n) => !Number.isNaN(n));
console.log("Numbers found:", numbers);
`,
  "fs Module": `const fs = require("fs");

try {
  fs.writeFileSync("notes.txt", "Line 1\\nLine 2\\n");
  fs.appendFileSync("notes.txt", "Line 3\\n");

  const text = fs.readFileSync("notes.txt", "utf8");
  console.log("File content:\\n" + text);

  const lines = text.trim().split("\\n");
  console.log("Total lines:", lines.length);
  console.log("Exists?", fs.existsSync("notes.txt"));

  const stat = fs.statSync("notes.txt");
  console.log("Size:", stat.size, "bytes");

  fs.unlinkSync("notes.txt");
  console.log("Exists after delete?", fs.existsSync("notes.txt"));
} catch (err) {
  console.error("File error:", err.message);
}
`,
  "path & os": `const path = require("path");
const os = require("os");

const file = "/home/ashish/projects/app/index.test.js";

console.log("basename :", path.basename(file));
console.log("dirname  :", path.dirname(file));
console.log("extname  :", path.extname(file));
console.log("join     :", path.join("a", "b", "..", "c", "file.txt"));
console.log("parse    :", path.parse(file));

console.log("---");
console.log("platform :", os.platform());
console.log("arch     :", os.arch());
console.log("CPU cores:", os.cpus().length);
console.log("Total RAM:", Math.round(os.totalmem() / 1024 / 1024), "MB");
`,
  Events: `const EventEmitter = require("events");

class Shop extends EventEmitter {
  buy(item, price) {
    console.log("Buying " + item + "...");
    this.emit("purchase", { item: item, price: price });
    if (price > 1000) this.emit("expensive", item);
  }
}

const shop = new Shop();

shop.on("purchase", (order) => {
  console.log("Receipt: " + order.item + " for Rs. " + order.price);
});

shop.once("expensive", (item) => {
  console.log("Warning: " + item + " is expensive!");
});

shop.buy("Mouse", 499);
shop.buy("Monitor", 8999);
shop.buy("Laptop", 54999);
`,
  "Crypto & Buffer": `const crypto = require("crypto");

const text = "Hello Node";

const sha = crypto.createHash("sha256").update(text).digest("hex");
console.log("SHA-256:", sha);

const hmac = crypto.createHmac("sha256", "secret-key").update(text).digest("hex");
console.log("HMAC   :", hmac);

console.log("UUID   :", crypto.randomUUID());

const buf = Buffer.from(text, "utf8");
console.log("Bytes  :", buf);
console.log("Hex    :", buf.toString("hex"));
console.log("Base64 :", buf.toString("base64"));
console.log("Decoded:", Buffer.from(buf.toString("base64"), "base64").toString());
`,
  "Async & util": `const { promisify } = require("util");
const fs = require("fs/promises");

const sleep = promisify(setTimeout);

async function task(name, ms) {
  await sleep(ms);
  console.log("Finished " + name + " after " + ms + "ms");
  return name;
}

async function main() {
  console.time("sequential");
  await task("A", 300);
  await task("B", 300);
  console.timeEnd("sequential");

  console.time("parallel");
  const results = await Promise.all([task("C", 300), task("D", 300)]);
  console.timeEnd("parallel");
  console.log("Results:", results);

  try {
    await fs.readFile("missing-file.txt");
  } catch (err) {
    console.log("Caught:", err.code);
  }
}

main();
`,
};

const STORE_CODE = "nodejs-compiler:code";
const STORE_STDIN = "nodejs-compiler:stdin";
const STORE_ARGS = "nodejs-compiler:args";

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
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editorLineNumber.foreground": "#444b73",
      "editorLineNumber.activeForeground": "#aab2e0",
      "editor.lineHighlightBackground": "#151a30",
      "editor.selectionBackground": "#2c356b99",
      "editorCursor.foreground": "#5ccf5c",
      "editorIndentGuide.background1": "#1d2340",
      "editorWidget.background": "#151a30",
      "scrollbarSlider.background": "#2a315566",
    },
  });
}

/* ───────────── Component ───────────── */
export default function Page() {
  const [code, setCode] = useState<string>(TEMPLATES["Hello Node"]);
  const [stdin, setStdin] = useState("");
  const [args, setArgs] = useState("");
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
  const busyRef = useRef(false);

  useEffect(() => {
    try {
      const c = localStorage.getItem(STORE_CODE);
      const i = localStorage.getItem(STORE_STDIN);
      const a = localStorage.getItem(STORE_ARGS);
      if (c) setCode(c);
      if (i) setStdin(i);
      if (a) setArgs(a);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_CODE, code);
      localStorage.setItem(STORE_STDIN, stdin);
      localStorage.setItem(STORE_ARGS, args);
    } catch {}
  }, [code, stdin, args, loaded]);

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

  const run = useCallback(async () => {
    if (busyRef.current) return;
    setPane("output");
    setSide("output");
    if (!code.trim()) {
      setResult({ error: "Code khali hai." });
      return;
    }
    busyRef.current = true;
    setRunning(true);
    setResult(null);

    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const started = performance.now();

    try {
      const compiler = await getNodeCompiler(ctrl.signal);
      const res = await fetch(`${WANDBOX_URL}/compile.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compiler, code: withArgs(code, args), stdin }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const t = await res.text();
        setResult({ error: `Compiler service error (${res.status}). ${t.slice(0, 200)}` });
        return;
      }
      const d = await res.json();
      const ok = String(d.status) === "0" && !d.signal;
      setResult({
        stdout: d.program_output || "",
        stderr: d.program_error || "",
        compileOutput: d.compiler_error || "",
        message: d.signal ? `Program band kar diya gaya: ${d.signal} (time ya memory limit)` : "",
        ok,
        status: ok ? "Success" : d.signal ? "Killed" : `Exit code ${d.status}`,
        time: ((performance.now() - started) / 1000).toFixed(2),
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      setResult({
        error: ctrl.signal.aborted
          ? "30 second me jawab nahi aaya. Code me infinite loop check karo ya dobara Run karo."
          : `Compiler se connect nahi ho paya (${reason}). Internet, ad blocker ya site ki Content-Security-Policy check karo.`,
      });
    } finally {
      window.clearTimeout(timer);
      busyRef.current = false;
      setRunning(false);
    }
  }, [code, stdin, args]);

  runRef.current = run;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Editor ke andar Monaco khud handle karta hai
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.defaultPrevented) {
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

  const ok = !!result && !result.error && !!result.ok;
  const tone = running ? "busy" : !result ? "idle" : ok ? "ok" : "bad";
  const statusText = running
    ? "Running"
    : !result
    ? "Ready"
    : result.error
    ? "Request failed"
    : result.status;

  return (
    <div className="cc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>N</span>
            <div className="brand-text">
              <strong>Node.js Compiler</strong>
              <span>Node.js · online</span>
            </div>
          </div>

          <div className="file-chip">index.js</div>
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
              <div className="panel-title mobile-only">Input</div>
              <div className="args-row">
                <label htmlFor="node-args">Arguments</label>
                <input
                  id="node-args"
                  value={args}
                  onChange={(e) => setArgs(e.target.value)}
                  placeholder="process.argv.slice(2), jaise: apple 42"
                  spellCheck={false}
                  autoComplete="off"
                />
              </div>
              <textarea
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder={"Enter input for readline or fs.readFileSync(0) here (stdin).\nProvide each value on a new line or separate them with spaces."}
                spellCheck={false}
              />
            </section>

            <section className="panel output-panel" aria-label="Program output" aria-live="polite">
              <div className="panel-title mobile-only">Output</div>
              <div className="out-scroll">
                {!result && !running && (
                  <div className="empty">
                    <div className="empty-mark">node index.js</div>
                    <p>Click Run or press <b>Ctrl + Enter</b> to run your code. The output will appear here.</p>
                    <p className="hint">Code online sandbox me chalta hai, isliye password ya secret key mat likho. Lambe chalne wale server yahan nahi chalenge.</p>
                  </div>
                )}
                {running && (
                  <div className="empty"><span className="spinner big" /><p>Running...</p></div>
                )}

                {result?.error && <pre className="out err">{result.error}</pre>}

                {result && !result.error && (
                  <>
                    {result.compileOutput && (<><div className="label err-l">Error</div><pre className="out err">{result.compileOutput}</pre></>)}
                    {result.stdout && (<><div className="label">Output</div><pre className="out">{result.stdout}</pre></>)}
                    {result.stderr && (<><div className="label err-l">{ok ? "stderr" : "Runtime error"}</div><pre className="out err">{result.stderr}</pre></>)}
                    {result.message && <pre className="out err">{result.message}</pre>}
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
          {result && !result.error && result.time && <span className="meta">{result.time}s</span>}
          <span className="meta hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
          <span className="meta hide-sm">Node.js · UTF-8</span>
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
  --text: #dfe3f7; --muted: #7d86ad; --accent: #5ccf5c; --accent-2: #7ee0c3;
  --warn: #ffc27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #1a1f45 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #0f3320 0%, transparent 55%),
    var(--bg);
  -webkit-font-smoothing: antialiased;
}
.cc *, .cc *::before, .cc *::after { box-sizing: border-box; }
.cc button, .cc select, .cc textarea, .cc input { font: inherit; color: inherit; }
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
  font-family: var(--mono); font-weight: 800; font-size: 18px; color: #06200a;
  background: linear-gradient(135deg, #a6f0a0, #339933); box-shadow: 0 0 22px #33993355;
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
  font-weight: 700; font-size: 14px; color: #06200a;
  background: linear-gradient(135deg, #a6f0a0, #339933);
  box-shadow: 0 6px 22px #33993344, inset 0 1px 0 #ffffff66;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.cc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #33993366, inset 0 1px 0 #ffffff66; }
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
.cc .args-row {
  flex: none; display: flex; align-items: center; gap: 10px; padding: 10px 14px;
  border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--raised) 60%, transparent);
}
.cc .args-row label { font-size: 12px; color: var(--muted); white-space: nowrap; }
.cc .args-row input {
  flex: 1; min-width: 0; border: 1px solid var(--line); border-radius: 8px; background: var(--surface);
  padding: 7px 10px; font-family: var(--mono); font-size: 13px; color: var(--text); outline: 0;
}
.cc .args-row input:focus { border-color: var(--accent); }
.cc .args-row input::placeholder { color: #4d5580; }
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
.cc .empty .hint { font-size: 12.5px; color: #5d668f; max-width: 380px; }
.cc .empty b { color: #c9d0f0; font-weight: 600; }
.cc .empty-mark { font-family: var(--mono); font-size: 26px; color: #2e3763; }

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