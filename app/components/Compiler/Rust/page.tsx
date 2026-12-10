"use client";
/**
 * Rust Online Compiler – single file, paste-and-run.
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
const RUST_LANGUAGE_ID = 73; // 73 = Rust (1.40.0)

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
  "Hello World": `fn main() {
    println!("Hello, World!");
}
`,
  "Input / Sum": `use std::io::{self, Write};

fn main() {
    print!("Enter two numbers: ");
    io::stdout().flush().unwrap();

    let mut line = String::new();
    io::stdin().read_line(&mut line).expect("input read nahi hua");

    let nums: Vec<i32> = line
        .split_whitespace()
        .filter_map(|x| x.parse().ok())
        .collect();

    if nums.len() >= 2 {
        println!("Sum = {}", nums[0] + nums[1]);
    } else {
        println!("Please enter two numbers.");
    }
}
`,
  Fibonacci: `fn main() {
    let n = 10;
    let (mut a, mut b): (u64, u64) = (0, 1);
    for _ in 0..n {
        print!("{} ", a);
        let next = a + b;
        a = b;
        b = next;
    }
    println!();
}
`,
  "Bubble Sort": `fn bubble_sort(arr: &mut [i32]) {
    let n = arr.len();
    for i in 0..n - 1 {
        for j in 0..n - i - 1 {
            if arr[j] > arr[j + 1] {
                arr.swap(j, j + 1);
            }
        }
    }
}

fn main() {
    let mut arr = [64, 34, 25, 12, 22, 11, 90];
    bubble_sort(&mut arr);
    let out: Vec<String> = arr.iter().map(|x| x.to_string()).collect();
    println!("{}", out.join(" "));
}
`,
  Struct: `struct Student {
    name: String,
    marks: u32,
}

fn main() {
    let students = vec![
        Student { name: String::from("Aman"), marks: 82 },
        Student { name: String::from("Riya"), marks: 91 },
        Student { name: String::from("Kabir"), marks: 67 },
    ];

    if let Some(top) = students.iter().max_by_key(|s| s.marks) {
        println!("Topper: {} ({})", top.name, top.marks);
    }

    let total: u32 = students.iter().map(|s| s.marks).sum();
    println!("Average: {:.2}", total as f64 / students.len() as f64);
}
`,
};

const STORE_CODE = "rust-compiler:code";
const STORE_STDIN = "rust-compiler:stdin";

/* ───────────── Monaco theme ───────────── */
function defineTheme(monaco: Monaco) {
  monaco.editor.defineTheme("rust-ore", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6E7099", fontStyle: "italic" },
      { token: "keyword", foreground: "F59E5B" },
      { token: "string", foreground: "7EE0C3" },
      { token: "number", foreground: "FFB27A" },
      { token: "type", foreground: "8FB4FF" },
      { token: "delimiter", foreground: "8A8FB8" },
      { token: "metatag", foreground: "C792EA" },
    ],
    colors: {
      "editor.background": "#0f1114",
      "editor.foreground": "#e2e0f7",
      "editorLineNumber.foreground": "#4a5260",
      "editorLineNumber.activeForeground": "#c9ced8",
      "editor.lineHighlightBackground": "#171a1f",
      "editor.selectionBackground": "#5a3a1c99",
      "editorCursor.foreground": "#f59e5b",
      "editorIndentGuide.background1": "#1e2228",
      "editorWidget.background": "#171a1f",
      "scrollbarSlider.background": "#2a303a66",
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
            language_id: RUST_LANGUAGE_ID,
            stdin,
            cpu_time_limit: 10, // Rust compile hone me time leta hai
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
      document.body.classList.remove("rc-dragging");
    };
    document.body.classList.add("rc-dragging");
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
    <div className="rc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>R</span>
            <div className="brand-text">
              <strong>Rust Compiler</strong>
              <span>Rust 1.40 · online</span>
            </div>
          </div>

          <div className="file-chip">main.rs</div>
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
              defaultLanguage="rust"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              beforeMount={defineTheme}
              onMount={onMount}
              theme="rust-ore"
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
                placeholder={"Enter input for stdin (read_line) here.\nHar read_line() ke liye ek nayi line likho."}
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
                    <p>Compiling… Rust pehli baar thoda time leta hai.</p>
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
          <span className="meta hide-sm">Rust · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .rc) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.rc-dragging { cursor: col-resize; user-select: none; }
body.rc-dragging .monaco-editor { pointer-events: none; }

.rc {
  --bg: #0b0d10; --surface: #0f1114; --raised: #171a1f; --line: #272c33;
  --text: #e2e0f7; --muted: #8b929c; --accent: #f0883e; --accent-2: #7ee0c3;
  --warn: #ffb27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #3a2210 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #14233a 0%, transparent 55%),
    var(--bg);
  -webkit-font-smoothing: antialiased;
}
.rc *, .rc *::before, .rc *::after { box-sizing: border-box; }
.rc button, .rc select, .rc textarea { font: inherit; color: inherit; }
.rc button { cursor: pointer; background: none; border: 0; padding: 0; }
.rc :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.rc .app {
  height: 100%; width: 100%;
  display: flex; flex-direction: column; gap: 10px; padding: 10px;
  padding-top: max(10px, env(safe-area-inset-top));
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}

/* top bar */
.rc .bar {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; flex: none;
  background: color-mix(in srgb, var(--raised) 75%, transparent);
  border: 1px solid var(--line); border-radius: var(--radius);
  backdrop-filter: blur(14px);
}
.rc .bar-spacer { flex: 1; }
.rc .brand { display: flex; align-items: center; gap: 10px; }
.rc .logo {
  width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center;
  font-family: var(--mono); font-weight: 800; font-size: 18px; color: #fff;
  background: linear-gradient(135deg, #f0883e 0%, #b7410e 100%);
  box-shadow: 0 0 22px #f0883e55;
}
.rc .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.rc .brand-text strong { font-size: 15px; letter-spacing: .2px; }
.rc .brand-text span { font-size: 11px; color: var(--muted); }
.rc .file-chip {
  font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border-radius: 8px;
  background: var(--surface); border: 1px solid var(--line); color: #bdb8ea;
}
.rc .select {
  appearance: none; background: var(--surface); border: 1px solid var(--line);
  border-radius: 9px; padding: 8px 12px; font-size: 13px; color: #cdc9f0;
}
.rc .select option { background: var(--raised); }
.rc .font-ctl { display: flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: var(--surface); }
.rc .font-ctl button { padding: 8px 11px; font-size: 12.5px; color: #cdc9f0; font-family: var(--mono); }
.rc .font-ctl button + button { border-left: 1px solid var(--line); }
.rc .font-ctl button:hover, .rc .icon-btn:hover, .rc .select:hover { background: #232830; }
.rc .icon-btn {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px;
  border: 1px solid var(--line); background: var(--surface); color: #cdc9f0;
}
.rc .run {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
  font-weight: 700; font-size: 14px; color: #fff;
  background: linear-gradient(135deg, #f0883e, #c4501a);
  box-shadow: 0 6px 22px #f0883e44, inset 0 1px 0 #ffffff55;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.rc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #f0883e66, inset 0 1px 0 #ffffff55; }
.rc .run:disabled { filter: saturate(.6) brightness(.85); cursor: progress; }
.rc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000033; }
.rc .spinner {
  width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor;
  border-right-color: transparent; animation: rc-spin .7s linear infinite;
}
.rc .spinner.big { width: 28px; height: 28px; color: var(--accent); }
@keyframes rc-spin { to { transform: rotate(360deg); } }

/* main */
.rc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); }
.rc .panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; min-height: 0; min-width: 0; }
.rc .editor-panel { padding-left: 2px; }
.rc .editor-loading { display: grid; place-items: center; height: 100%; color: var(--muted); font-size: 14px; }
.rc .gutter { cursor: col-resize; position: relative; touch-action: none; }
.rc .gutter::after { content: ""; position: absolute; inset: 20% 3px; border-radius: 4px; background: var(--line); transition: background .15s; }
.rc .gutter:hover::after { background: var(--accent); }

.rc .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; gap: 8px; }
.rc .side-tabs { display: flex; gap: 4px; padding: 4px; background: var(--raised); border: 1px solid var(--line); border-radius: 10px; width: fit-content; }
.rc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.rc .side-tabs button[aria-selected="true"] { background: #2b323c; color: var(--text); }
.rc .side .input-panel, .rc .side .output-panel { grid-row: 2; grid-column: 1; }
.rc .side[data-side="output"] .input-panel { display: none; }
.rc .side[data-side="input"] .output-panel { display: none; }

.rc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.rc .input-panel { display: flex; flex-direction: column; }
.rc .input-panel textarea {
  flex: 1; width: 100%; resize: none; border: 0; outline: 0; background: transparent;
  padding: 14px 16px; font-family: var(--mono); font-size: 14px; line-height: 1.6; color: var(--text);
}
.rc .input-panel textarea::placeholder { color: #4f5663; }
.rc .output-panel { display: flex; flex-direction: column; }
.rc .out-scroll { flex: 1; overflow: auto; padding: 14px 16px; }
.rc .label { font-size: 12px; color: var(--muted); margin: 4px 0 6px; }
.rc .label.err-l { color: var(--danger); }
.rc .out { font-family: var(--mono); font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--text); margin: 0 0 14px; }
.rc .out.err { color: #ff9a9a; }
.rc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.rc .empty p { margin: 0; }
.rc .empty b { color: #cdc9f0; font-weight: 600; }
.rc .empty-mark { font-family: var(--mono); font-size: 34px; color: #3a424d; }

/* status */
.rc .status {
  flex: none; display: flex; align-items: center; gap: 14px; padding: 7px 14px; font-size: 12.5px; color: var(--muted);
  background: color-mix(in srgb, var(--raised) 75%, transparent); border: 1px solid var(--line); border-radius: 10px;
}
.rc .status-text { color: #cdc9f0; }
.rc .meta { font-family: var(--mono); font-size: 12px; }
.rc .dot { width: 8px; height: 8px; border-radius: 50%; background: #4f5663; }
.rc .dot.ok { background: var(--accent-2); box-shadow: 0 0 10px var(--accent-2); }
.rc .dot.bad { background: var(--danger); box-shadow: 0 0 10px var(--danger); }
.rc .dot.busy { background: var(--warn); animation: rc-pulse 1s ease-in-out infinite; }
@keyframes rc-pulse { 50% { opacity: .35; } }

.rc .mtabs, .rc .mobile-only { display: none; }

@media (max-width: 1024px) {
  .rc .brand-text span, .rc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .rc .app { gap: 8px; padding: 8px; }
  .rc .file-chip, .rc .font-ctl, .rc .select, .rc .brand-text, .rc .desktop-only, .rc .hide-sm { display: none; }
  .rc .mobile-only { display: block; }
  .rc .main { display: block; }
  .rc .main > * { height: 100%; }
  .rc .gutter { display: none; }
  .rc .main .editor-panel, .rc .main .side { display: none; }
  .rc .main[data-pane="code"] .editor-panel { display: block; }
  .rc .main[data-pane="input"] .side, .rc .main[data-pane="output"] .side { display: grid; }
  .rc .side { grid-template-rows: minmax(0, 1fr); }
  .rc .side .input-panel, .rc .side .output-panel { grid-row: 1; grid-column: 1; }
  .rc .main[data-pane="input"] .side .output-panel { display: none; }
  .rc .main[data-pane="input"] .side .input-panel { display: flex; }
  .rc .main[data-pane="output"] .side .input-panel { display: none; }
  .rc .main[data-pane="output"] .side .output-panel { display: flex; }
  .rc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .rc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); }
  .rc .mtabs button[aria-current="true"] { background: #2b323c; color: var(--text); }
  .rc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .rc * { animation-duration: .01ms !important; transition: none !important; }
}
`;