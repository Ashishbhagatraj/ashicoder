"use client";
/**
 * HTML Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/html-compiler/page.tsx   (Next.js App Router)
 * Kuch aur file, API route ya Judge0 ki zarurat nahi hai. Sab browser me chalta hai.
 *
 * Preview ek sandboxed <iframe> me render hota hai (allow-same-origin nahi diya gaya),
 * to user ka code tumhari site ka localStorage/cookies nahi padh sakta.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Types ───────────── */
type LogItem = { type: "log" | "info" | "warn" | "error"; text: string };

/* ───────────── Console hook (iframe ke andar inject hota hai) ───────────── */
const HOOK = `<script>(function(){var s=function(a){try{if(typeof a==='string')return a;if(a instanceof Error)return a.stack||a.message;var j=JSON.stringify(a,null,2);return j===undefined?String(a):j}catch(e){return String(a)}};var p=function(t,args){try{parent.postMessage({__cc:1,type:t,text:Array.prototype.map.call(args,s).join(' ')},'*')}catch(e){}};['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){p(k,arguments);o.apply(console,arguments)}});window.addEventListener('error',function(e){p('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')])});window.addEventListener('unhandledrejection',function(e){p('error',['Unhandled promise rejection: '+s(e.reason)])})})();<\/script>`;

// Hook ko <head> ke andar daalte hain, taaki <!DOCTYPE> ke pehle kuch na aaye (quirks mode se bachne ke liye)
function buildDoc(code: string) {
  const head = code.match(/<head[^>]*>/i);
  if (head && head.index !== undefined) {
    const i = head.index + head[0].length;
    return code.slice(0, i) + HOOK + code.slice(i);
  }
  const html = code.match(/<html[^>]*>/i);
  if (html && html.index !== undefined) {
    const i = html.index + html[0].length;
    return code.slice(0, i) + HOOK + code.slice(i);
  }
  const doctype = code.match(/^\s*<!doctype[^>]*>/i);
  if (doctype) {
    return code.slice(0, doctype[0].length) + HOOK + code.slice(doctype[0].length);
  }
  return HOOK + code;
}

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, string> = {
  "Hello Page": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My First Page</title>
</head>
<body>
  <h1>Hello, World!</h1>
  <p>This is my first HTML page.</p>
  <a href="https://example.com" target="_blank">Visit a link</a>
</body>
</html>
`,
  "CSS Card": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Profile Card</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: system-ui, sans-serif;
      background: linear-gradient(135deg, #667eea, #764ba2);
    }
    .card {
      width: 280px;
      padding: 28px;
      border-radius: 18px;
      background: #fff;
      text-align: center;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
    }
    .avatar {
      width: 84px;
      height: 84px;
      margin: 0 auto 14px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 34px;
      color: #fff;
      background: #667eea;
    }
    .card h2 { margin: 0 0 4px; }
    .card p  { margin: 0 0 18px; color: #666; }
    .card button {
      padding: 10px 22px;
      border: 0;
      border-radius: 999px;
      color: #fff;
      background: #764ba2;
      cursor: pointer;
    }
    .card button:hover { background: #5d3a85; }
  </style>
</head>
<body>
  <div class="card">
    <div class="avatar">A</div>
    <h2>Ashish</h2>
    <p>Web Developer</p>
    <button>Follow</button>
  </div>
</body>
</html>
`,
  "JS Counter": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Counter</title>
  <style>
    body { font-family: system-ui, sans-serif; text-align: center; padding-top: 60px; }
    #count { font-size: 64px; margin: 20px 0; }
    button { font-size: 20px; padding: 8px 20px; margin: 0 6px; cursor: pointer; }
  </style>
</head>
<body>
  <h1>Counter</h1>
  <div id="count">0</div>
  <button id="dec">-</button>
  <button id="inc">+</button>

  <script>
    let count = 0;
    const el = document.getElementById("count");

    function update() {
      el.textContent = count;
      console.log("Count is now " + count);
    }

    document.getElementById("inc").addEventListener("click", function () { count++; update(); });
    document.getElementById("dec").addEventListener("click", function () { count--; update(); });
  </script>
</body>
</html>
`,
  "Form": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Signup Form</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f3f4f6; display: grid; place-items: center; min-height: 100vh; margin: 0; }
    form { background: #fff; padding: 28px; border-radius: 14px; width: 300px; box-shadow: 0 8px 24px rgba(0,0,0,.1); }
    label { display: block; font-size: 14px; margin: 12px 0 4px; }
    input, select { width: 100%; padding: 9px; border: 1px solid #d1d5db; border-radius: 8px; box-sizing: border-box; }
    button { margin-top: 18px; width: 100%; padding: 10px; border: 0; border-radius: 8px; background: #2563eb; color: #fff; font-size: 15px; cursor: pointer; }
  </style>
</head>
<body>
  <form id="signup">
    <h2>Sign up</h2>
    <label for="name">Name</label>
    <input id="name" required />
    <label for="email">Email</label>
    <input id="email" type="email" required />
    <label for="course">Course</label>
    <select id="course">
      <option>HTML</option>
      <option>CSS</option>
      <option>JavaScript</option>
    </select>
    <button type="submit">Register</button>
  </form>

  <script>
    document.getElementById("signup").addEventListener("submit", function (e) {
      e.preventDefault();
      console.log("Name:", document.getElementById("name").value);
      console.log("Email:", document.getElementById("email").value);
      console.log("Course:", document.getElementById("course").value);
    });
  </script>
</body>
</html>
`,
  "Flexbox Layout": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Flexbox Layout</title>
  <style>
    * { box-sizing: border-box; margin: 0; }
    body { font-family: system-ui, sans-serif; min-height: 100vh; display: flex; flex-direction: column; }
    header, footer { background: #1f2937; color: #fff; padding: 16px 20px; }
    .page { flex: 1; display: flex; }
    nav { width: 160px; background: #e5e7eb; padding: 16px; }
    nav a { display: block; padding: 6px 0; color: #111; text-decoration: none; }
    main { flex: 1; padding: 20px; display: flex; flex-wrap: wrap; gap: 14px; align-content: flex-start; }
    .box { flex: 1 1 140px; padding: 24px; border-radius: 10px; color: #fff; text-align: center; }
    .box:nth-child(1) { background: #ef4444; }
    .box:nth-child(2) { background: #f59e0b; }
    .box:nth-child(3) { background: #10b981; }
    .box:nth-child(4) { background: #3b82f6; }
  </style>
</head>
<body>
  <header>My Site</header>
  <div class="page">
    <nav><a href="#">Home</a><a href="#">About</a><a href="#">Contact</a></nav>
    <main>
      <div class="box">One</div>
      <div class="box">Two</div>
      <div class="box">Three</div>
      <div class="box">Four</div>
    </main>
  </div>
  <footer>&copy; 2026</footer>
</body>
</html>
`,
  "Canvas Animation": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Canvas</title>
  <style>
    body { margin: 0; background: #0b1020; display: grid; place-items: center; min-height: 100vh; }
    canvas { background: #11172e; border-radius: 12px; }
  </style>
</head>
<body>
  <canvas id="c" width="420" height="300"></canvas>

  <script>
    const canvas = document.getElementById("c");
    const ctx = canvas.getContext("2d");
    let x = 40, y = 60, dx = 3, dy = 2.4;

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fillStyle = "#ff7a9c";
      ctx.fill();

      x += dx;
      y += dy;
      if (x < 20 || x > canvas.width - 20) dx = -dx;
      if (y < 20 || y > canvas.height - 20) dy = -dy;

      requestAnimationFrame(frame);
    }
    frame();
    console.log("Animation started");
  </script>
</body>
</html>
`,
};

const STORE_CODE = "html-compiler:code";
const STORE_AUTO = "html-compiler:auto";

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
      { token: "tag", foreground: "FF9A5C" },
      { token: "attribute.name", foreground: "FFC27A" },
      { token: "attribute.value", foreground: "7EE0C3" },
      { token: "metatag", foreground: "C792EA" },
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editorLineNumber.foreground": "#444b73",
      "editorLineNumber.activeForeground": "#aab2e0",
      "editor.lineHighlightBackground": "#151a30",
      "editor.selectionBackground": "#2c356b99",
      "editorCursor.foreground": "#ff9a5c",
      "editorIndentGuide.background1": "#1d2340",
      "editorWidget.background": "#151a30",
      "scrollbarSlider.background": "#2a315566",
    },
  });
}

/* ───────────── Component ───────────── */
export default function Page() {
  const [code, setCode] = useState<string>(TEMPLATES["Hello Page"]);
  const [doc, setDoc] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [auto, setAuto] = useState(true);
  const [fontSize, setFontSize] = useState(15);
  const [pane, setPane] = useState<"code" | "output" | "console">("code");
  const [side, setSide] = useState<"output" | "console">("output");
  const [split, setSplit] = useState(52);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [isFull, setIsFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [navH, setNavH] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const runRef = useRef<() => void>(() => {});

  useEffect(() => {
    try {
      const c = localStorage.getItem(STORE_CODE);
      const a = localStorage.getItem(STORE_AUTO);
      if (c) setCode(c);
      if (a !== null) setAuto(a === "1");
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_CODE, code);
      localStorage.setItem(STORE_AUTO, auto ? "1" : "0");
    } catch {}
  }, [code, auto, loaded]);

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

  // iframe se aane wale console messages
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data;
      if (!d || d.__cc !== 1) return;
      setLogs((prev) => [...prev.slice(-199), { type: d.type, text: String(d.text) }]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const render = useCallback(() => {
    setLogs([]);
    setDoc(buildDoc(code));
    setRunId((n) => n + 1);
  }, [code]);

  const run = useCallback(() => {
    if (!code.trim()) {
      setLogs([]);
      setDoc(null);
      return;
    }
    render();
    setPane("output");
    setSide("output");
  }, [code, render]);

  runRef.current = run;

  // Auto-run: code badalne ke 700ms baad preview refresh
  useEffect(() => {
    if (!loaded || !auto) return;
    if (!code.trim()) {
      setDoc(null);
      return;
    }
    const t = setTimeout(render, 700);
    return () => clearTimeout(t);
  }, [code, auto, loaded, render]);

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

  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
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

  const errCount = logs.filter((l) => l.type === "error").length;
  const tone = !doc ? "idle" : errCount > 0 ? "bad" : "ok";
  const statusText = !doc
    ? "Ready"
    : errCount > 0
    ? `${errCount} JS error${errCount > 1 ? "s" : ""}`
    : "Rendered";

  return (
    <div className="cc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>{"</>"}</span>
            <div className="brand-text">
              <strong>HTML Compiler</strong>
              <span>HTML · CSS · JS · live</span>
            </div>
          </div>

          <div className="file-chip">index.html</div>
          <div className="bar-spacer" />

          <label className="auto-chip" title="Type karte hi preview refresh ho">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            <span>Auto-run</span>
          </label>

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

          <button className="icon-btn" onClick={download} aria-label="Download index.html" title="Download index.html">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" /></svg>
          </button>

          <button className="icon-btn" onClick={toggleFull} aria-label="Toggle full screen" title="Full screen">
            {isFull ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
            )}
          </button>

          <button className="run" onClick={run}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>
            <span>Run</span>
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
              defaultLanguage="html"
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
                // autoClosingTags: true,
              }}
            />
          </section>

          <div className="gutter" onPointerDown={startDrag} role="separator" aria-orientation="vertical" />

          <aside className="side" data-side={side}>
            <div className="side-tabs desktop-only" role="tablist">
              <button role="tab" aria-selected={side === "output"} onClick={() => setSide("output")}>Preview</button>
              <button role="tab" aria-selected={side === "console"} onClick={() => setSide("console")}>
                Console{logs.length > 0 && <span className={`badge ${errCount ? "badge-err" : ""}`}>{logs.length}</span>}
              </button>
            </div>

            <section className="panel preview-panel" aria-label="Live preview">
              <div className="panel-title mobile-only">Preview</div>
              {doc ? (
                <iframe
                  key={runId}
                  ref={frameRef}
                  title="Preview"
                  className="frame"
                  sandbox="allow-scripts allow-modals allow-forms allow-popups"
                  srcDoc={doc}
                />
              ) : (
                <div className="empty">
                  <div className="empty-mark">{"</>"}</div>
                  <p>Click Run or press <b>Ctrl + Enter</b> to see your page here. With Auto-run on, it updates as you type.</p>
                </div>
              )}
            </section>

            <section className="panel console-panel" aria-label="Console" aria-live="polite">
              <div className="panel-title mobile-only">Console</div>
              <div className="out-scroll">
                {logs.length === 0 ? (
                  <div className="empty">
                    <p>Your <b>console.log()</b> output and JavaScript errors will appear here.</p>
                  </div>
                ) : (
                  <>
                    <button className="clear-btn" onClick={() => setLogs([])}>Clear</button>
                    {logs.map((l, i) => (
                      <pre key={i} className={`log log-${l.type}`}>{l.text}</pre>
                    ))}
                  </>
                )}
              </div>
            </section>
          </aside>
        </main>

        {/* Mobile tabs */}
        <nav className="mtabs" aria-label="Panels">
          {([["code", "Code"], ["output", "Preview"], ["console", "Console"]] as const).map(([k, label]) => (
            <button
              key={k}
              aria-current={pane === k}
              onClick={() => {
                setPane(k);
                if (k !== "code") setSide(k);
              }}
            >
              {label}
              {k === "console" && logs.length > 0 && <span className={`badge ${errCount ? "badge-err" : ""}`}>{logs.length}</span>}
            </button>
          ))}
        </nav>

        {/* Status bar */}
        <footer className="status">
          <span className={`dot ${tone}`} aria-hidden />
          <span className="status-text">{statusText}</span>
          <span className="bar-spacer" />
          {logs.length > 0 && <span className="meta">{logs.length} log{logs.length > 1 ? "s" : ""}</span>}
          <span className="meta hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
          <span className="meta hide-sm">HTML · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .cc) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.cc-dragging { cursor: col-resize; user-select: none; }
body.cc-dragging .monaco-editor, body.cc-dragging .cc iframe { pointer-events: none; }

.cc {
  --bg: #0a0d1a; --surface: #0d1020; --raised: #151a30; --line: #232948;
  --text: #dfe3f7; --muted: #7d86ad; --accent: #ff9a5c; --accent-2: #7ee0c3;
  --warn: #ffc27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #1a1f45 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #3a1c10 0%, transparent 55%),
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
  font-family: var(--mono); font-weight: 800; font-size: 13px; letter-spacing: -.5px; color: #2a1004;
  background: linear-gradient(135deg, #ffc08f, #ff7a33); box-shadow: 0 0 22px #ff7a3355;
}
.cc .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.cc .brand-text strong { font-size: 15px; letter-spacing: .2px; }
.cc .brand-text span { font-size: 11px; color: var(--muted); }
.cc .file-chip {
  font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border-radius: 8px;
  background: var(--surface); border: 1px solid var(--line); color: #b9c1ea;
}
.cc .auto-chip {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 11px; border-radius: 9px;
  font-size: 13px; color: #c9d0f0; background: var(--surface); border: 1px solid var(--line); cursor: pointer; user-select: none;
}
.cc .auto-chip input { accent-color: var(--accent); margin: 0; cursor: pointer; }
.cc .select {
  appearance: none; background: var(--surface); border: 1px solid var(--line);
  border-radius: 9px; padding: 8px 12px; font-size: 13px; color: #c9d0f0;
}
.cc .select option { background: var(--raised); }
.cc .font-ctl { display: flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: var(--surface); }
.cc .font-ctl button { padding: 8px 11px; font-size: 12.5px; color: #c9d0f0; font-family: var(--mono); }
.cc .font-ctl button + button { border-left: 1px solid var(--line); }
.cc .font-ctl button:hover, .cc .icon-btn:hover, .cc .select:hover, .cc .auto-chip:hover { background: #1b2140; }
.cc .icon-btn {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px;
  border: 1px solid var(--line); background: var(--surface); color: #c9d0f0;
}
.cc .run {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
  font-weight: 700; font-size: 14px; color: #2a1004;
  background: linear-gradient(135deg, #ffc08f, #ff7a33);
  box-shadow: 0 6px 22px #ff7a3344, inset 0 1px 0 #ffffff66;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.cc .run:hover { transform: translateY(-1px); box-shadow: 0 10px 28px #ff7a3366, inset 0 1px 0 #ffffff66; }
.cc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000026; }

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
.cc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); display: inline-flex; align-items: center; gap: 7px; }
.cc .side-tabs button[aria-selected="true"] { background: #232a52; color: var(--text); }
.cc .side .preview-panel, .cc .side .console-panel { grid-row: 2; grid-column: 1; }
.cc .side[data-side="output"] .console-panel { display: none; }
.cc .side[data-side="console"] .preview-panel { display: none; }

.cc .badge {
  font-family: var(--mono); font-size: 10.5px; line-height: 1; padding: 3px 6px; border-radius: 999px;
  background: #2c356b; color: #dfe3f7;
}
.cc .badge-err { background: #7a2530; color: #ffd5d5; }

.cc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.cc .preview-panel { display: flex; flex-direction: column; background: #fff; }
.cc .preview-panel .panel-title { background: var(--surface); padding-bottom: 8px; }
.cc .preview-panel .empty { background: var(--surface); flex: 1; }
.cc .frame { flex: 1; width: 100%; height: 100%; border: 0; background: #fff; display: block; }

.cc .console-panel { display: flex; flex-direction: column; }
.cc .out-scroll { flex: 1; overflow: auto; padding: 12px 14px; position: relative; }
.cc .clear-btn {
  position: sticky; top: 0; float: right; z-index: 1; font-size: 12px; padding: 4px 10px; border-radius: 7px;
  background: var(--raised); border: 1px solid var(--line); color: #c9d0f0;
}
.cc .clear-btn:hover { background: #1b2140; }
.cc .log {
  font-family: var(--mono); font-size: 13.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word;
  margin: 0; padding: 6px 4px; border-bottom: 1px solid #1a2040; color: var(--text);
}
.cc .log-info { color: #9db4ff; }
.cc .log-warn { color: var(--warn); }
.cc .log-error { color: #ff9a9a; }
.cc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.cc .empty p { margin: 0; }
.cc .empty b { color: #c9d0f0; font-weight: 600; }
.cc .empty-mark { font-family: var(--mono); font-size: 34px; color: #2e3763; }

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

.cc .mtabs, .cc .mobile-only { display: none; }

@media (max-width: 1024px) {
  .cc .brand-text span, .cc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .cc .app { gap: 8px; padding: 8px; }
  .cc .file-chip, .cc .font-ctl, .cc .select, .cc .brand-text, .cc .desktop-only, .cc .hide-sm, .cc .auto-chip span { display: none; }
  .cc .auto-chip { padding: 9px; }
  .cc .mobile-only { display: block; }
  .cc .main { display: block; }
  .cc .main > * { height: 100%; }
  .cc .gutter { display: none; }
  .cc .main .editor-panel, .cc .main .side { display: none; }
  .cc .main[data-pane="code"] .editor-panel { display: block; }
  .cc .main[data-pane="output"] .side, .cc .main[data-pane="console"] .side { display: grid; }
  .cc .side { grid-template-rows: minmax(0, 1fr); }
  .cc .side .preview-panel, .cc .side .console-panel { grid-row: 1; grid-column: 1; }
  .cc .main[data-pane="output"] .side .console-panel { display: none; }
  .cc .main[data-pane="output"] .side .preview-panel { display: flex; }
  .cc .main[data-pane="console"] .side .preview-panel { display: none; }
  .cc .main[data-pane="console"] .side .console-panel { display: flex; }
  .cc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .cc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
  .cc .mtabs button[aria-current="true"] { background: #262d58; color: var(--text); }
  .cc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .cc * { animation-duration: .01ms !important; transition: none !important; }
}
`;