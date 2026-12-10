"use client";
/**
 * Go Online Compiler – single file, paste-and-run.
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
const GO_LANGUAGE_ID = 60; // 60 = Go (1.13.5)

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
  "Hello World": `package main

import "fmt"

func main() {
	fmt.Println("Hello, World!")
}
`,
  "Input / Sum": `package main

import "fmt"

func main() {
	var a, b int
	fmt.Print("Enter two numbers: ")
	if _, err := fmt.Scan(&a, &b); err != nil {
		fmt.Println("Please enter two numbers.")
		return
	}
	fmt.Printf("Sum = %d\\n", a+b)
}
`,
  Fibonacci: `package main

import "fmt"

func main() {
	n := 10
	var a, b uint64 = 0, 1
	for i := 0; i < n; i++ {
		fmt.Printf("%d ", a)
		a, b = b, a+b
	}
	fmt.Println()
}
`,
  "Bubble Sort": `package main

import "fmt"

func bubbleSort(arr []int) {
	n := len(arr)
	for i := 0; i < n-1; i++ {
		for j := 0; j < n-i-1; j++ {
			if arr[j] > arr[j+1] {
				arr[j], arr[j+1] = arr[j+1], arr[j]
			}
		}
	}
}

func main() {
	arr := []int{64, 34, 25, 12, 22, 11, 90}
	bubbleSort(arr)
	for _, v := range arr {
		fmt.Printf("%d ", v)
	}
	fmt.Println()
}
`,
  Struct: `package main

import "fmt"

type Student struct {
	Name  string
	Marks int
}

func main() {
	students := []Student{
		{"Aman", 82},
		{"Riya", 91},
		{"Kabir", 67},
	}

	top := students[0]
	total := 0
	for _, s := range students {
		total += s.Marks
		if s.Marks > top.Marks {
			top = s
		}
	}

	fmt.Printf("Topper: %s (%d)\\n", top.Name, top.Marks)
	fmt.Printf("Average: %.2f\\n", float64(total)/float64(len(students)))
}
`,
};

const STORE_CODE = "go-compiler:code";
const STORE_STDIN = "go-compiler:stdin";

/* ───────────── Monaco theme ───────────── */
function defineTheme(monaco: Monaco) {
  monaco.editor.defineTheme("go-teal", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6E7099", fontStyle: "italic" },
      { token: "keyword", foreground: "4FC3E8" },
      { token: "string", foreground: "7EE0C3" },
      { token: "number", foreground: "FFB27A" },
      { token: "type", foreground: "8FB4FF" },
      { token: "delimiter", foreground: "8A8FB8" },
      { token: "metatag", foreground: "C792EA" },
    ],
    colors: {
      "editor.background": "#0d1214",
      "editor.foreground": "#e2e0f7",
      "editorLineNumber.foreground": "#4f6874",
      "editorLineNumber.activeForeground": "#c2dbe6",
      "editor.lineHighlightBackground": "#141b20",
      "editor.selectionBackground": "#1c4a5a99",
      "editorCursor.foreground": "#4fc3e8",
      "editorIndentGuide.background1": "#182229",
      "editorWidget.background": "#141b20",
      "scrollbarSlider.background": "#2a3a4466",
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
            language_id: GO_LANGUAGE_ID,
            stdin,
            cpu_time_limit: 10, // Go ka pehla run thoda slow ho sakta hai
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
      document.body.classList.remove("gc-dragging");
    };
    document.body.classList.add("gc-dragging");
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
    <div className="gc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>G</span>
            <div className="brand-text">
              <strong>Go Compiler</strong>
              <span>Go 1.13 · online</span>
            </div>
          </div>

          <div className="file-chip">main.go</div>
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
              defaultLanguage="go"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              beforeMount={defineTheme}
              onMount={onMount}
              theme="go-teal"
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
                placeholder={"Enter input for fmt.Scan() here.\nHar value nayi line me ya space se alag likho."}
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
                    <p>Compiling… Go pehli baar thoda time leta hai.</p>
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
          <span className="meta hide-sm">Go · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .gc) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.gc-dragging { cursor: col-resize; user-select: none; }
body.gc-dragging .monaco-editor { pointer-events: none; }

.gc {
  --bg: #090e11; --surface: #0d1214; --raised: #141b20; --line: #223038;
  --text: #e2e0f7; --muted: #88a0aa; --accent: #00add8; --accent-2: #7ee0c3;
  --warn: #ffb27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #0f2f3a 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #14233a 0%, transparent 55%),
    var(--bg);
  -webkit-font-smoothing: antialiased;
}
.gc *, .gc *::before, .gc *::after { box-sizing: border-box; }
.gc button, .gc select, .gc textarea { font: inherit; color: inherit; }
.gc button { cursor: pointer; background: none; border: 0; padding: 0; }
.gc :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.gc .app {
  height: 100%; width: 100%;
  display: flex; flex-direction: column; gap: 10px; padding: 10px;
  padding-top: max(10px, env(safe-area-inset-top));
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}

/* top bar */
.gc .bar {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; flex: none;
  background: color-mix(in srgb, var(--raised) 75%, transparent);
  border: 1px solid var(--line); border-radius: var(--radius);
  backdrop-filter: blur(14px);
}
.gc .bar-spacer { flex: 1; }
.gc .brand { display: flex; align-items: center; gap: 10px; }
.gc .logo {
  width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center;
  font-family: var(--mono); font-weight: 800; font-size: 18px; color: #03212b;
  background: linear-gradient(135deg, #00add8 0%, #007d9c 100%);
  box-shadow: 0 0 22px #00add855;
}
.gc .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.gc .brand-text strong { font-size: 15px; letter-spacing: .2px; }
.gc .brand-text span { font-size: 11px; color: var(--muted); }
.gc .file-chip {
  font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border-radius: 8px;
  background: var(--surface); border: 1px solid var(--line); color: #bdb8ea;
}
.gc .select {
  appearance: none; background: var(--surface); border: 1px solid var(--line);
  border-radius: 9px; padding: 8px 12px; font-size: 13px; color: #cdc9f0;
}
.gc .select option { background: var(--raised); }
.gc .font-ctl { display: flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: var(--surface); }
.gc .font-ctl button { padding: 8px 11px; font-size: 12.5px; color: #cdc9f0; font-family: var(--mono); }
.gc .font-ctl button + button { border-left: 1px solid var(--line); }
.gc .font-ctl button:hover, .gc .icon-btn:hover, .gc .select:hover { background: #1c2b33; }
.gc .icon-btn {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px;
  border: 1px solid var(--line); background: var(--surface); color: #cdc9f0;
}
.gc .run {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
  font-weight: 700; font-size: 14px; color: #03212b;
  background: linear-gradient(135deg, #00add8, #0089ad);
  box-shadow: 0 6px 22px #00add844, inset 0 1px 0 #ffffff55;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.gc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #00add866, inset 0 1px 0 #ffffff55; }
.gc .run:disabled { filter: saturate(.6) brightness(.85); cursor: progress; }
.gc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000033; }
.gc .spinner {
  width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor;
  border-right-color: transparent; animation: gc-spin .7s linear infinite;
}
.gc .spinner.big { width: 28px; height: 28px; color: var(--accent); }
@keyframes gc-spin { to { transform: rotate(360deg); } }

/* main */
.gc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); }
.gc .panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; min-height: 0; min-width: 0; }
.gc .editor-panel { padding-left: 2px; }
.gc .editor-loading { display: grid; place-items: center; height: 100%; color: var(--muted); font-size: 14px; }
.gc .gutter { cursor: col-resize; position: relative; touch-action: none; }
.gc .gutter::after { content: ""; position: absolute; inset: 20% 3px; border-radius: 4px; background: var(--line); transition: background .15s; }
.gc .gutter:hover::after { background: var(--accent); }

.gc .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; gap: 8px; }
.gc .side-tabs { display: flex; gap: 4px; padding: 4px; background: var(--raised); border: 1px solid var(--line); border-radius: 10px; width: fit-content; }
.gc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.gc .side-tabs button[aria-selected="true"] { background: #1f3440; color: var(--text); }
.gc .side .input-panel, .gc .side .output-panel { grid-row: 2; grid-column: 1; }
.gc .side[data-side="output"] .input-panel { display: none; }
.gc .side[data-side="input"] .output-panel { display: none; }

.gc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.gc .input-panel { display: flex; flex-direction: column; }
.gc .input-panel textarea {
  flex: 1; width: 100%; resize: none; border: 0; outline: 0; background: transparent;
  padding: 14px 16px; font-family: var(--mono); font-size: 14px; line-height: 1.6; color: var(--text);
}
.gc .input-panel textarea::placeholder { color: #4a6470; }
.gc .output-panel { display: flex; flex-direction: column; }
.gc .out-scroll { flex: 1; overflow: auto; padding: 14px 16px; }
.gc .label { font-size: 12px; color: var(--muted); margin: 4px 0 6px; }
.gc .label.err-l { color: var(--danger); }
.gc .out { font-family: var(--mono); font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--text); margin: 0 0 14px; }
.gc .out.err { color: #ff9a9a; }
.gc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.gc .empty p { margin: 0; }
.gc .empty b { color: #cdc9f0; font-weight: 600; }
.gc .empty-mark { font-family: var(--mono); font-size: 34px; color: #2f4652; }

/* status */
.gc .status {
  flex: none; display: flex; align-items: center; gap: 14px; padding: 7px 14px; font-size: 12.5px; color: var(--muted);
  background: color-mix(in srgb, var(--raised) 75%, transparent); border: 1px solid var(--line); border-radius: 10px;
}
.gc .status-text { color: #cdc9f0; }
.gc .meta { font-family: var(--mono); font-size: 12px; }
.gc .dot { width: 8px; height: 8px; border-radius: 50%; background: #4a6470; }
.gc .dot.ok { background: var(--accent-2); box-shadow: 0 0 10px var(--accent-2); }
.gc .dot.bad { background: var(--danger); box-shadow: 0 0 10px var(--danger); }
.gc .dot.busy { background: var(--warn); animation: gc-pulse 1s ease-in-out infinite; }
@keyframes gc-pulse { 50% { opacity: .35; } }

.gc .mtabs, .gc .mobile-only { display: none; }

@media (max-width: 1024px) {
  .gc .brand-text span, .gc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .gc .app { gap: 8px; padding: 8px; }
  .gc .file-chip, .gc .font-ctl, .gc .select, .gc .brand-text, .gc .desktop-only, .gc .hide-sm { display: none; }
  .gc .mobile-only { display: block; }
  .gc .main { display: block; }
  .gc .main > * { height: 100%; }
  .gc .gutter { display: none; }
  .gc .main .editor-panel, .gc .main .side { display: none; }
  .gc .main[data-pane="code"] .editor-panel { display: block; }
  .gc .main[data-pane="input"] .side, .gc .main[data-pane="output"] .side { display: grid; }
  .gc .side { grid-template-rows: minmax(0, 1fr); }
  .gc .side .input-panel, .gc .side .output-panel { grid-row: 1; grid-column: 1; }
  .gc .main[data-pane="input"] .side .output-panel { display: none; }
  .gc .main[data-pane="input"] .side .input-panel { display: flex; }
  .gc .main[data-pane="output"] .side .input-panel { display: none; }
  .gc .main[data-pane="output"] .side .output-panel { display: flex; }
  .gc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .gc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); }
  .gc .mtabs button[aria-current="true"] { background: #1f3440; color: var(--text); }
  .gc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .gc * { animation-duration: .01ms !important; transition: none !important; }
}
`;