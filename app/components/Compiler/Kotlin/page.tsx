"use client";
/**
 * Kotlin Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/page.tsx   (Next.js App Router)
 * Kuch aur file ya API route ki zarurat nahi hai. API key bhi nahi chahiye.
 *
 * Code JetBrains ke Kotlin Playground server (api.kotlinlang.org) par chalta hai.
 * Secret/password wala code mat bhejo.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Config ───────────── */
const KOTLIN_API = "https://api.kotlinlang.org";
const FALLBACK_VERSION = "2.4.0"; // version list load na ho to ye use hoga
const TIMEOUT_MS = 45000;

/* ───────────── Types ───────────── */
type RunResult = {
  error?: string;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  ok?: boolean;
  status?: string;
  time?: string;
};

type Diagnostic = {
  severity: string;
  message: string;
  interval?: { start: { line: number; ch: number } } | null;
};

type KotlinException = {
  fullName?: string;
  message?: string | null;
  stackTrace?: { className: string; methodName: string; fileName: string | null; lineNumber: number }[];
  cause?: KotlinException | null;
};

/* ───────────── Kotlin API helpers ───────────── */
let versionCache = "";

async function getVersion(signal: AbortSignal): Promise<string> {
  if (versionCache) return versionCache;
  try {
    const res = await fetch(`${KOTLIN_API}/versions`, { signal });
    if (!res.ok) return FALLBACK_VERSION;
    const list: { version: string; latestStable?: boolean }[] = await res.json();
    const found = list.find((v) => v.latestStable);
    if (!found) return FALLBACK_VERSION;
    versionCache = found.version;
    return versionCache;
  } catch {
    return FALLBACK_VERSION;
  }
}

/*
 * Server stdin nahi leta, isliye Input box ka text main() ke shuru me
 * System.setIn se jod dete hain. Usi line par jodte hain, taaki
 * error ke line number na badlein.
 */
function withStdin(code: string, stdin: string): string {
  if (!stdin) return code;
  const literal = JSON.stringify(stdin.endsWith("\n") ? stdin : stdin + "\n")
    .replace(/\$/g, "\\$")
    .replace(/\\f/g, "\\u000c");
  const setIn = `java.lang.System.setIn(${literal}.byteInputStream()); `;
  const mainStart =
    /^[ \t]*(?:suspend\s+)?fun\s+main\s*\([^)]*\)\s*(?::\s*Unit\s*)?(?:=\s*runBlocking(?:<Unit>)?(?:\([^)]*\))?\s*)?\{/m;
  return code.replace(mainStart, (match) => `${match} ${setIn}`);
}

function decodeHtml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&");
}

function readStream(text: string, tag: "outStream" | "errStream"): string {
  const parts = text.match(new RegExp(`<${tag}>[\\s\\S]*?</${tag}>`, "g")) || [];
  return decodeHtml(parts.map((p) => p.slice(tag.length + 2, -(tag.length + 3))).join(""));
}

function formatException(ex?: KotlinException | null): string {
  if (!ex) return "";
  const lines = [`${ex.fullName || "Exception"}: ${ex.message || ""}`];
  (ex.stackTrace || []).slice(0, 8).forEach((s) => {
    lines.push(`    at ${s.className}.${s.methodName} (${s.fileName || "?"}:${s.lineNumber})`);
  });
  if (ex.cause) lines.push("Caused by: " + formatException(ex.cause));
  return lines.join("\n");
}

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, string> = {
  "Hello World": `fun main() {
    println("Hello, World!")
}
`,
  "Input / Sum": `// Input panel me do numbers likho, jaise: 12 30
fun main() {
    val (a, b) = readln().trim().split(" ").map { it.toInt() }
    println("Sum = \${a + b}")
}
`,
  Fibonacci: `fun main() {
    val n = 10
    var a = 0L
    var b = 1L
    repeat(n) {
        print("$a ")
        val next = a + b
        a = b
        b = next
    }
    println()
}
`,
  "Bubble Sort": `fun bubbleSort(arr: IntArray) {
    for (i in 0 until arr.size - 1) {
        for (j in 0 until arr.size - i - 1) {
            if (arr[j] > arr[j + 1]) {
                val t = arr[j]
                arr[j] = arr[j + 1]
                arr[j + 1] = t
            }
        }
    }
}

fun main() {
    val arr = intArrayOf(64, 34, 25, 12, 22, 11, 90)
    bubbleSort(arr)
    println(arr.joinToString(" "))
}
`,
  "Data Class": `data class Student(val name: String, val marks: Int)

fun main() {
    val students = listOf(
        Student("Aman", 82),
        Student("Riya", 91),
        Student("Kabir", 67)
    )
    val top = students.maxBy { it.marks }
    println("Topper: $top")
    println("Average: \${students.map { it.marks }.average()}")
}
`,
};

const STORE_CODE = "kotlin-compiler:code";
const STORE_STDIN = "kotlin-compiler:stdin";

/* ───────────── Monaco theme ───────────── */
function defineTheme(monaco: Monaco) {
  monaco.editor.defineTheme("kotlin-dusk", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6E7099", fontStyle: "italic" },
      { token: "keyword", foreground: "B393FF" },
      { token: "string", foreground: "7EE0C3" },
      { token: "number", foreground: "FFB27A" },
      { token: "type", foreground: "8FB4FF" },
      { token: "delimiter", foreground: "8A8FB8" },
      { token: "metatag", foreground: "FF8A8A" },
    ],
    colors: {
      "editor.background": "#0f0d1f",
      "editor.foreground": "#e2e0f7",
      "editorLineNumber.foreground": "#4a4673",
      "editorLineNumber.activeForeground": "#b4aee0",
      "editor.lineHighlightBackground": "#171431",
      "editor.selectionBackground": "#3b2c7099",
      "editorCursor.foreground": "#b393ff",
      "editorIndentGuide.background1": "#201c40",
      "editorWidget.background": "#171431",
      "scrollbarSlider.background": "#2d285566",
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
  const busyRef = useRef(false);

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
      const version = await getVersion(ctrl.signal);
      const res = await fetch(`${KOTLIN_API}/api/${version}/compiler/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          args: "",
          confType: "java",
          files: [{ name: "File.kt", text: withStdin(code, stdin), publicId: "" }],
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const t = await res.text();
        setResult({ error: `Compiler service error (${res.status}). ${t.slice(0, 200)}` });
        return;
      }
      const d = await res.json();
      const diags = Object.values((d.errors || {}) as Record<string, Diagnostic[]>).flat();
      const hasError = diags.some((x) => x.severity === "ERROR");
      const compileOutput = diags
        .map((x) => {
          const at = x.interval ? ` line ${x.interval.start.line + 1}:${x.interval.start.ch + 1}` : "";
          return `${x.severity}${at}: ${x.message}`;
        })
        .join("\n");
      const text: string = d.text || "";
      const stderr = [readStream(text, "errStream"), formatException(d.exception)]
        .filter(Boolean)
        .join("\n");
      const ok = !hasError && !d.exception;
      setResult({
        stdout: readStream(text, "outStream"),
        stderr,
        compileOutput,
        ok,
        status: ok ? "Success" : hasError ? "Compilation error" : "Runtime error",
        time: ((performance.now() - started) / 1000).toFixed(2),
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      setResult({
        error: ctrl.signal.aborted
          ? "45 second me jawab nahi aaya. Code me infinite loop check karo ya dobara Run karo."
          : `Compiler se connect nahi ho paya (${reason}). Internet, ad blocker ya site ki Content-Security-Policy check karo.`,
      });
    } finally {
      window.clearTimeout(timer);
      busyRef.current = false;
      setRunning(false);
    }
  }, [code, stdin]);

  runRef.current = run;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
      document.body.classList.remove("kc-dragging");
    };
    document.body.classList.add("kc-dragging");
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
    ? "Compiling and running"
    : !result
    ? "Ready"
    : result.error
    ? "Request failed"
    : result.status;

  return (
    <div className="kc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>K</span>
            <div className="brand-text">
              <strong>Kotlin Compiler</strong>
              <span>Kotlin · online</span>
            </div>
          </div>

          <div className="file-chip">Main.kt</div>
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
              defaultLanguage="kotlin"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              beforeMount={defineTheme}
              onMount={onMount}
              theme="kotlin-dusk"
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
                    <p>Compiling… Kotlin pehli baar thoda time leta hai.</p>
                  </div>
                )}

                {result?.error && <pre className="out err">{result.error}</pre>}

                {result && !result.error && (
                  <>
                    {result.compileOutput && (<><div className="label err-l">Compilation</div><pre className="out err">{result.compileOutput}</pre></>)}
                    {result.stdout && (<><div className="label">Output</div><pre className="out">{result.stdout}</pre></>)}
                    {result.stderr && (<><div className="label err-l">{ok ? "stderr" : "Runtime error"}</div><pre className="out err">{result.stderr}</pre></>)}
                    {ok && !result.stdout && !result.stderr && (
                      <div className="empty"><p>The program executed successfully, but it didn&apos;t produce any output.</p></div>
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
          <span className="meta hide-sm">Kotlin · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .kc) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.kc-dragging { cursor: col-resize; user-select: none; }
body.kc-dragging .monaco-editor { pointer-events: none; }

.kc {
  --bg: #0b0918; --surface: #0f0d1f; --raised: #171431; --line: #262148;
  --text: #e2e0f7; --muted: #8580ad; --accent: #9b6bff; --accent-2: #7ee0c3;
  --warn: #ffb27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #231a52 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #3a1530 0%, transparent 55%),
    var(--bg);
  -webkit-font-smoothing: antialiased;
}
.kc *, .kc *::before, .kc *::after { box-sizing: border-box; }
.kc button, .kc select, .kc textarea { font: inherit; color: inherit; }
.kc button { cursor: pointer; background: none; border: 0; padding: 0; }
.kc :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.kc .app {
  height: 100%; width: 100%;
  display: flex; flex-direction: column; gap: 10px; padding: 10px;
  padding-top: max(10px, env(safe-area-inset-top));
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}

/* top bar */
.kc .bar {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; flex: none;
  background: color-mix(in srgb, var(--raised) 75%, transparent);
  border: 1px solid var(--line); border-radius: var(--radius);
  backdrop-filter: blur(14px);
}
.kc .bar-spacer { flex: 1; }
.kc .brand { display: flex; align-items: center; gap: 10px; }
.kc .logo {
  width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center;
  font-family: var(--mono); font-weight: 800; font-size: 18px; color: #fff;
  background: linear-gradient(135deg, #7f52ff 0%, #c757bc 55%, #f88909 100%);
  box-shadow: 0 0 22px #7f52ff55;
}
.kc .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.kc .brand-text strong { font-size: 15px; letter-spacing: .2px; }
.kc .brand-text span { font-size: 11px; color: var(--muted); }
.kc .file-chip {
  font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border-radius: 8px;
  background: var(--surface); border: 1px solid var(--line); color: #bdb8ea;
}
.kc .select {
  appearance: none; background: var(--surface); border: 1px solid var(--line);
  border-radius: 9px; padding: 8px 12px; font-size: 13px; color: #cdc9f0;
}
.kc .select option { background: var(--raised); }
.kc .font-ctl { display: flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: var(--surface); }
.kc .font-ctl button { padding: 8px 11px; font-size: 12.5px; color: #cdc9f0; font-family: var(--mono); }
.kc .font-ctl button + button { border-left: 1px solid var(--line); }
.kc .font-ctl button:hover, .kc .icon-btn:hover, .kc .select:hover { background: #1f1b46; }
.kc .icon-btn {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px;
  border: 1px solid var(--line); background: var(--surface); color: #cdc9f0;
}
.kc .run {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
  font-weight: 700; font-size: 14px; color: #fff;
  background: linear-gradient(135deg, #8f63ff, #c0509f);
  box-shadow: 0 6px 22px #8f63ff44, inset 0 1px 0 #ffffff55;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.kc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #8f63ff66, inset 0 1px 0 #ffffff55; }
.kc .run:disabled { filter: saturate(.6) brightness(.85); cursor: progress; }
.kc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000033; }
.kc .spinner {
  width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor;
  border-right-color: transparent; animation: kc-spin .7s linear infinite;
}
.kc .spinner.big { width: 28px; height: 28px; color: var(--accent); }
@keyframes kc-spin { to { transform: rotate(360deg); } }

/* main */
.kc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); }
.kc .panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; min-height: 0; min-width: 0; }
.kc .editor-panel { padding-left: 2px; }
.kc .editor-loading { display: grid; place-items: center; height: 100%; color: var(--muted); font-size: 14px; }
.kc .gutter { cursor: col-resize; position: relative; touch-action: none; }
.kc .gutter::after { content: ""; position: absolute; inset: 20% 3px; border-radius: 4px; background: var(--line); transition: background .15s; }
.kc .gutter:hover::after { background: var(--accent); }

.kc .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; gap: 8px; }
.kc .side-tabs { display: flex; gap: 4px; padding: 4px; background: var(--raised); border: 1px solid var(--line); border-radius: 10px; width: fit-content; }
.kc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.kc .side-tabs button[aria-selected="true"] { background: #2b2556; color: var(--text); }
.kc .side .input-panel, .kc .side .output-panel { grid-row: 2; grid-column: 1; }
.kc .side[data-side="output"] .input-panel { display: none; }
.kc .side[data-side="input"] .output-panel { display: none; }

.kc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.kc .input-panel { display: flex; flex-direction: column; }
.kc .input-panel textarea {
  flex: 1; width: 100%; resize: none; border: 0; outline: 0; background: transparent;
  padding: 14px 16px; font-family: var(--mono); font-size: 14px; line-height: 1.6; color: var(--text);
}
.kc .input-panel textarea::placeholder { color: #544e80; }
.kc .output-panel { display: flex; flex-direction: column; }
.kc .out-scroll { flex: 1; overflow: auto; padding: 14px 16px; }
.kc .label { font-size: 12px; color: var(--muted); margin: 4px 0 6px; }
.kc .label.err-l { color: var(--danger); }
.kc .out { font-family: var(--mono); font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--text); margin: 0 0 14px; }
.kc .out.err { color: #ff9a9a; }
.kc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.kc .empty p { margin: 0; }
.kc .empty b { color: #cdc9f0; font-weight: 600; }
.kc .empty-mark { font-family: var(--mono); font-size: 34px; color: #342d68; }

/* status */
.kc .status {
  flex: none; display: flex; align-items: center; gap: 14px; padding: 7px 14px; font-size: 12.5px; color: var(--muted);
  background: color-mix(in srgb, var(--raised) 75%, transparent); border: 1px solid var(--line); border-radius: 10px;
}
.kc .status-text { color: #cdc9f0; }
.kc .meta { font-family: var(--mono); font-size: 12px; }
.kc .dot { width: 8px; height: 8px; border-radius: 50%; background: #544e80; }
.kc .dot.ok { background: var(--accent-2); box-shadow: 0 0 10px var(--accent-2); }
.kc .dot.bad { background: var(--danger); box-shadow: 0 0 10px var(--danger); }
.kc .dot.busy { background: var(--warn); animation: kc-pulse 1s ease-in-out infinite; }
@keyframes kc-pulse { 50% { opacity: .35; } }

.kc .mtabs, .kc .mobile-only { display: none; }

@media (max-width: 1024px) {
  .kc .brand-text span, .kc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .kc .app { gap: 8px; padding: 8px; }
  .kc .file-chip, .kc .font-ctl, .kc .select, .kc .brand-text, .kc .desktop-only, .kc .hide-sm { display: none; }
  .kc .mobile-only { display: block; }
  .kc .main { display: block; }
  .kc .main > * { height: 100%; }
  .kc .gutter { display: none; }
  .kc .main .editor-panel, .kc .main .side { display: none; }
  .kc .main[data-pane="code"] .editor-panel { display: block; }
  .kc .main[data-pane="input"] .side, .kc .main[data-pane="output"] .side { display: grid; }
  .kc .side { grid-template-rows: minmax(0, 1fr); }
  .kc .side .input-panel, .kc .side .output-panel { grid-row: 1; grid-column: 1; }
  .kc .main[data-pane="input"] .side .output-panel { display: none; }
  .kc .main[data-pane="input"] .side .input-panel { display: flex; }
  .kc .main[data-pane="output"] .side .input-panel { display: none; }
  .kc .main[data-pane="output"] .side .output-panel { display: flex; }
  .kc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .kc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); }
  .kc .mtabs button[aria-current="true"] { background: #2d2760; color: var(--text); }
  .kc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .kc * { animation-duration: .01ms !important; transition: none !important; }
}
`;