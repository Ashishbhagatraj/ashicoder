"use client";
/**
 * Swift Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/page.tsx   (Next.js App Router)
 * Kuch aur file ya API route ki zarurat nahi hai.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Config ───────────── */
const JUDGE0_URL = "https://ce.judge0.com"; // apna instance ho to yahan badlo
const SWIFT_LANGUAGE_ID = 83; // 83 = Swift (5.2.3)

/* ───────────── Types ───────────── */
type RunResult = {
  error?: string;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  message?: string;
  statusId?: number;
  status?: string;
  time?: string | null;
  memory?: number | null;
};

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, string> = {
  "Hello World": `print("Hello, World!")
`,
  "Input / Sum": `print("Enter two numbers: ")
let parts = (readLine() ?? "").split(separator: " ").compactMap { Int($0) }
if parts.count >= 2 {
    print("Sum = \\(parts[0] + parts[1])")
} else {
    print("Please enter two numbers.")
}
`,
  Fibonacci: `let n = 10
var a = 0
var b = 1
for _ in 0..<n {
    print(a, terminator: " ")
    let next = a + b
    a = b
    b = next
}
print()
`,
  "Bubble Sort": `func bubbleSort(_ arr: inout [Int]) {
    for i in 0..<arr.count - 1 {
        for j in 0..<arr.count - i - 1 {
            if arr[j] > arr[j + 1] {
                arr.swapAt(j, j + 1)
            }
        }
    }
}

var arr = [64, 34, 25, 12, 22, 11, 90]
bubbleSort(&arr)
print(arr.map { String($0) }.joined(separator: " "))
`,
  Struct: `struct Student {
    let name: String
    let marks: Int
}

let students = [
    Student(name: "Aman", marks: 82),
    Student(name: "Riya", marks: 91),
    Student(name: "Kabir", marks: 67),
]
if let top = students.max(by: { $0.marks < $1.marks }) {
    print("Topper: \\(top.name) (\\(top.marks))")
}
let avg = Double(students.map { $0.marks }.reduce(0, +)) / Double(students.count)
print("Average: \\(avg)")
`,
};

const STORE_CODE = "swift-compiler:code";
const STORE_STDIN = "swift-compiler:stdin";

/* ───────────── Monaco theme ───────────── */
function defineTheme(monaco: Monaco) {
  monaco.editor.defineTheme("swift-ember", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6E7099", fontStyle: "italic" },
      { token: "keyword", foreground: "FF8A6B" },
      { token: "string", foreground: "7EE0C3" },
      { token: "number", foreground: "FFB27A" },
      { token: "type", foreground: "8FB4FF" },
      { token: "delimiter", foreground: "8A8FB8" },
      { token: "metatag", foreground: "C792EA" },
    ],
    colors: {
      "editor.background": "#110e12",
      "editor.foreground": "#e2e0f7",
      "editorLineNumber.foreground": "#5a4a50",
      "editorLineNumber.activeForeground": "#d9b8b0",
      "editor.lineHighlightBackground": "#1a1519",
      "editor.selectionBackground": "#5a2c1c99",
      "editorCursor.foreground": "#ff8a6b",
      "editorIndentGuide.background1": "#241c20",
      "editorWidget.background": "#1a1519",
      "scrollbarSlider.background": "#3a2a2a66",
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

  const run = useCallback(async () => {
    if (running) return;
    if (!code.trim()) {
      setPane("output");
      setSide("output");
      setResult({ error: "Code khali hai." });
      return;
    }
    setRunning(true);
    setPane("output");
    setSide("output");
    setResult(null);
    try {
      const res = await fetch(
        `${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source_code: code,
            language_id: SWIFT_LANGUAGE_ID,
            stdin,
            cpu_time_limit: 10, // Swift compile hone me time leta hai
            wall_time_limit: 20,
            memory_limit: 512000,
          }),
        }
      );
      if (!res.ok) {
        const t = await res.text();
        setResult({ error: `Compiler service error (${res.status}). ${t.slice(0, 200)}` });
      } else {
        const d = await res.json();
        setResult({
          stdout: d.stdout || "",
          stderr: d.stderr || "",
          compileOutput: d.compile_output || "",
          message: d.message || "",
          statusId: d.status?.id,
          status: d.status?.description || "Unknown",
          time: d.time,
          memory: d.memory,
        });
      }
    } catch {
      setResult({ error: "Compiler se connect nahi ho paya. Internet check karo." });
    } finally {
      setRunning(false);
    }
  }, [code, stdin, running]);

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
      document.body.classList.remove("sc-dragging");
    };
    document.body.classList.add("sc-dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onMount: OnMount = (editor, monaco) => {
    editor.onDidChangeCursorPosition((e) =>
      setCursor({ ln: e.position.lineNumber, col: e.position.column })
    );
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  };

  const ok = !!result && !result.error && result.statusId === 3;
  const tone = running ? "busy" : !result ? "idle" : ok ? "ok" : "bad";
  const statusText = running
    ? "Compiling and running"
    : !result
    ? "Ready"
    : result.error
    ? "Request failed"
    : result.status;

  return (
    <div className="sc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>S</span>
            <div className="brand-text">
              <strong>Swift Compiler</strong>
              <span>Swift 5.2 · online</span>
            </div>
          </div>

          <div className="file-chip">main.swift</div>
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
              defaultLanguage="swift"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              beforeMount={defineTheme}
              onMount={onMount}
              theme="swift-ember"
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
                tabSize: 4,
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
                placeholder={"Enter input for readLine() here.\nHar readLine() ke liye ek nayi line likho."}
                spellCheck={false}
              />
            </section>

            <section className="panel output-panel" aria-label="Program output" aria-live="polite">
              <div className="panel-title mobile-only">Output</div>
              <div className="out-scroll">
                {!result && !running && (
                  <div className="empty">
                    <div className="empty-mark">{"{ }"}</div>
                    <p>Click Run or press <b>Ctrl + Enter</b> to run your code. The output will appear here.</p>
                  </div>
                )}
                {running && (
                  <div className="empty">
                    <span className="spinner big" />
                    <p>Compiling… Swift pehli baar thoda time leta hai.</p>
                  </div>
                )}

                {result?.error && <pre className="out err">{result.error}</pre>}

                {result && !result.error && (
                  <>
                    {result.compileOutput && (<><div className="label err-l">Compilation</div><pre className="out err">{result.compileOutput}</pre></>)}
                    {result.stdout && (<><div className="label">Output</div><pre className="out">{result.stdout}</pre></>)}
                    {result.stderr && (<><div className="label err-l">Runtime error</div><pre className="out err">{result.stderr}</pre></>)}
                    {result.message && <pre className="out err">{result.message}</pre>}
                    {ok && !result.stdout && !result.stderr && (
                      <div className="empty"><p>The program executed successfully, but it didn't produce any output.</p></div>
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
          {result && !result.error && result.time != null && <span className="meta">{result.time}s</span>}
          {result && !result.error && result.memory != null && (
            <span className="meta">{(result.memory / 1024).toFixed(1)} MB</span>
          )}
          <span className="meta hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
          <span className="meta hide-sm">Swift · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .sc) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.sc-dragging { cursor: col-resize; user-select: none; }
body.sc-dragging .monaco-editor { pointer-events: none; }

.sc {
  --bg: #0d0a0b; --surface: #110e12; --raised: #1a1519; --line: #2e2428;
  --text: #e2e0f7; --muted: #9c858a; --accent: #ff7a59; --accent-2: #7ee0c3;
  --warn: #ffb27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #3a1a14 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #1f1a3a 0%, transparent 55%),
    var(--bg);
  -webkit-font-smoothing: antialiased;
}
.sc *, .sc *::before, .sc *::after { box-sizing: border-box; }
.sc button, .sc select, .sc textarea { font: inherit; color: inherit; }
.sc button { cursor: pointer; background: none; border: 0; padding: 0; }
.sc :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.sc .app {
  height: 100%; width: 100%;
  display: flex; flex-direction: column; gap: 10px; padding: 10px;
  padding-top: max(10px, env(safe-area-inset-top));
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}

/* top bar */
.sc .bar {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; flex: none;
  background: color-mix(in srgb, var(--raised) 75%, transparent);
  border: 1px solid var(--line); border-radius: var(--radius);
  backdrop-filter: blur(14px);
}
.sc .bar-spacer { flex: 1; }
.sc .brand { display: flex; align-items: center; gap: 10px; }
.sc .logo {
  width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center;
  font-family: var(--mono); font-weight: 800; font-size: 18px; color: #fff;
  background: linear-gradient(135deg, #ff9a3d 0%, #f05138 100%);
  box-shadow: 0 0 22px #f0513855;
}
.sc .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.sc .brand-text strong { font-size: 15px; letter-spacing: .2px; }
.sc .brand-text span { font-size: 11px; color: var(--muted); }
.sc .file-chip {
  font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border-radius: 8px;
  background: var(--surface); border: 1px solid var(--line); color: #bdb8ea;
}
.sc .select {
  appearance: none; background: var(--surface); border: 1px solid var(--line);
  border-radius: 9px; padding: 8px 12px; font-size: 13px; color: #cdc9f0;
}
.sc .select option { background: var(--raised); }
.sc .font-ctl { display: flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: var(--surface); }
.sc .font-ctl button { padding: 8px 11px; font-size: 12.5px; color: #cdc9f0; font-family: var(--mono); }
.sc .font-ctl button + button { border-left: 1px solid var(--line); }
.sc .font-ctl button:hover, .sc .icon-btn:hover, .sc .select:hover { background: #2a2026; }
.sc .icon-btn {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px;
  border: 1px solid var(--line); background: var(--surface); color: #cdc9f0;
}
.sc .run {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
  font-weight: 700; font-size: 14px; color: #fff;
  background: linear-gradient(135deg, #ff7a45, #f05138);
  box-shadow: 0 6px 22px #f0513844, inset 0 1px 0 #ffffff55;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.sc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #f0513866, inset 0 1px 0 #ffffff55; }
.sc .run:disabled { filter: saturate(.6) brightness(.85); cursor: progress; }
.sc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000033; }
.sc .spinner {
  width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor;
  border-right-color: transparent; animation: sc-spin .7s linear infinite;
}
.sc .spinner.big { width: 28px; height: 28px; color: var(--accent); }
@keyframes sc-spin { to { transform: rotate(360deg); } }

/* main */
.sc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); }
.sc .panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; min-height: 0; min-width: 0; }
.sc .editor-panel { padding-left: 2px; }
.sc .editor-loading { display: grid; place-items: center; height: 100%; color: var(--muted); font-size: 14px; }
.sc .gutter { cursor: col-resize; position: relative; touch-action: none; }
.sc .gutter::after { content: ""; position: absolute; inset: 20% 3px; border-radius: 4px; background: var(--line); transition: background .15s; }
.sc .gutter:hover::after { background: var(--accent); }

.sc .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; gap: 8px; }
.sc .side-tabs { display: flex; gap: 4px; padding: 4px; background: var(--raised); border: 1px solid var(--line); border-radius: 10px; width: fit-content; }
.sc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.sc .side-tabs button[aria-selected="true"] { background: #3a2a2e; color: var(--text); }
.sc .side .input-panel, .sc .side .output-panel { grid-row: 2; grid-column: 1; }
.sc .side[data-side="output"] .input-panel { display: none; }
.sc .side[data-side="input"] .output-panel { display: none; }

.sc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.sc .input-panel { display: flex; flex-direction: column; }
.sc .input-panel textarea {
  flex: 1; width: 100%; resize: none; border: 0; outline: 0; background: transparent;
  padding: 14px 16px; font-family: var(--mono); font-size: 14px; line-height: 1.6; color: var(--text);
}
.sc .input-panel textarea::placeholder { color: #5e4f55; }
.sc .output-panel { display: flex; flex-direction: column; }
.sc .out-scroll { flex: 1; overflow: auto; padding: 14px 16px; }
.sc .label { font-size: 12px; color: var(--muted); margin: 4px 0 6px; }
.sc .label.err-l { color: var(--danger); }
.sc .out { font-family: var(--mono); font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--text); margin: 0 0 14px; }
.sc .out.err { color: #ff9a9a; }
.sc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.sc .empty p { margin: 0; }
.sc .empty b { color: #cdc9f0; font-weight: 600; }
.sc .empty-mark { font-family: var(--mono); font-size: 34px; color: #4a3a40; }

/* status */
.sc .status {
  flex: none; display: flex; align-items: center; gap: 14px; padding: 7px 14px; font-size: 12.5px; color: var(--muted);
  background: color-mix(in srgb, var(--raised) 75%, transparent); border: 1px solid var(--line); border-radius: 10px;
}
.sc .status-text { color: #cdc9f0; }
.sc .meta { font-family: var(--mono); font-size: 12px; }
.sc .dot { width: 8px; height: 8px; border-radius: 50%; background: #5e4f55; }
.sc .dot.ok { background: var(--accent-2); box-shadow: 0 0 10px var(--accent-2); }
.sc .dot.bad { background: var(--danger); box-shadow: 0 0 10px var(--danger); }
.sc .dot.busy { background: var(--warn); animation: sc-pulse 1s ease-in-out infinite; }
@keyframes sc-pulse { 50% { opacity: .35; } }

.sc .mtabs, .sc .mobile-only { display: none; }

@media (max-width: 1024px) {
  .sc .brand-text span, .sc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .sc .app { gap: 8px; padding: 8px; }
  .sc .file-chip, .sc .font-ctl, .sc .select, .sc .brand-text, .sc .desktop-only, .sc .hide-sm { display: none; }
  .sc .mobile-only { display: block; }
  .sc .main { display: block; }
  .sc .main > * { height: 100%; }
  .sc .gutter { display: none; }
  .sc .main .editor-panel, .sc .main .side { display: none; }
  .sc .main[data-pane="code"] .editor-panel { display: block; }
  .sc .main[data-pane="input"] .side, .sc .main[data-pane="output"] .side { display: grid; }
  .sc .side { grid-template-rows: minmax(0, 1fr); }
  .sc .side .input-panel, .sc .side .output-panel { grid-row: 1; grid-column: 1; }
  .sc .main[data-pane="input"] .side .output-panel { display: none; }
  .sc .main[data-pane="input"] .side .input-panel { display: flex; }
  .sc .main[data-pane="output"] .side .input-panel { display: none; }
  .sc .main[data-pane="output"] .side .output-panel { display: flex; }
  .sc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .sc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); }
  .sc .mtabs button[aria-current="true"] { background: #3a2a2e; color: var(--text); }
  .sc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .sc * { animation-duration: .01ms !important; transition: none !important; }
}
`;