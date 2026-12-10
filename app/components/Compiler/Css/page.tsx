"use client";
/**
 * CSS Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/css-compiler/page.tsx   (Next.js App Router)
 * Kuch aur file, API route ya Judge0 ki zarurat nahi hai. Sab browser me chalta hai.
 *
 * Do editor tabs hain: index.html (markup) aur style.css (styles).
 * Preview ek sandboxed <iframe> me render hota hai. JavaScript yahan band hai
 * (sandbox me allow-scripts nahi diya), kyunki ye sirf CSS practice ke liye hai.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Types ───────────── */
type Example = { html: string; css: string };
type FileKey = "html" | "css";
type Device = "full" | "tablet" | "mobile";

const DEVICE_WIDTH: Record<Device, string> = {
  full: "100%",
  tablet: "768px",
  mobile: "375px",
};

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, Example> = {
  "Basic Styling": {
    html: `<h1>Hello, CSS!</h1>
<p class="lead">Is paragraph ko style karke dekho.</p>
<p>Ye normal paragraph hai.</p>
<a href="#" class="link">Ek link</a>
`,
    css: `body {
  font-family: system-ui, sans-serif;
  max-width: 520px;
  margin: 40px auto;
  padding: 0 16px;
  line-height: 1.6;
  color: #1f2937;
}

h1 {
  color: #2563eb;
  border-bottom: 3px solid #93c5fd;
  padding-bottom: 8px;
}

.lead {
  font-size: 1.2rem;
  font-weight: 600;
  color: #059669;
}

.link {
  color: #db2777;
  text-decoration: none;
}

.link:hover {
  text-decoration: underline;
}
`,
  },
  "Profile Card": {
    html: `<div class="card">
  <div class="avatar">A</div>
  <h2>Ashish</h2>
  <p>Web Developer</p>
  <button>Follow</button>
</div>
`,
    css: `body {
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
`,
  },
  "Flexbox Layout": {
    html: `<header>My Site</header>
<div class="page">
  <nav>
    <a href="#">Home</a>
    <a href="#">About</a>
    <a href="#">Contact</a>
  </nav>
  <main>
    <div class="box">One</div>
    <div class="box">Two</div>
    <div class="box">Three</div>
    <div class="box">Four</div>
  </main>
</div>
<footer>&copy; 2026</footer>
`,
    css: `* { box-sizing: border-box; margin: 0; }

body {
  font-family: system-ui, sans-serif;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

header, footer { background: #1f2937; color: #fff; padding: 16px 20px; }

.page { flex: 1; display: flex; }

nav { width: 160px; background: #e5e7eb; padding: 16px; }
nav a { display: block; padding: 6px 0; color: #111; text-decoration: none; }

main {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-content: flex-start;
}

.box {
  flex: 1 1 140px;
  padding: 24px;
  border-radius: 10px;
  color: #fff;
  text-align: center;
}

.box:nth-child(1) { background: #ef4444; }
.box:nth-child(2) { background: #f59e0b; }
.box:nth-child(3) { background: #10b981; }
.box:nth-child(4) { background: #3b82f6; }
`,
  },
  "CSS Grid": {
    html: `<div class="gallery">
  <div class="item tall">1</div>
  <div class="item">2</div>
  <div class="item wide">3</div>
  <div class="item">4</div>
  <div class="item">5</div>
  <div class="item">6</div>
</div>
`,
    css: `body {
  margin: 0;
  padding: 24px;
  font-family: system-ui, sans-serif;
  background: #0f172a;
}

.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  grid-auto-rows: 110px;
  gap: 12px;
}

.item {
  display: grid;
  place-items: center;
  font-size: 28px;
  font-weight: 700;
  color: #fff;
  border-radius: 12px;
  background: linear-gradient(135deg, #6366f1, #ec4899);
}

.tall { grid-row: span 2; }
.wide { grid-column: span 2; }
`,
  },
  "Hover & Transition": {
    html: `<div class="wrap">
  <button class="btn">Hover me</button>
  <div class="tile">Tile</div>
</div>
`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #111827;
  font-family: system-ui, sans-serif;
}

.wrap { display: flex; gap: 32px; align-items: center; }

.btn {
  padding: 14px 30px;
  border: 2px solid #38bdf8;
  border-radius: 10px;
  color: #38bdf8;
  background: transparent;
  font-size: 16px;
  cursor: pointer;
  transition: background 0.3s ease, color 0.3s ease, transform 0.2s ease;
}

.btn:hover {
  color: #0b1220;
  background: #38bdf8;
  transform: translateY(-4px);
}

.tile {
  width: 110px;
  height: 110px;
  display: grid;
  place-items: center;
  color: #fff;
  border-radius: 14px;
  background: #f43f5e;
  transition: transform 0.4s ease, border-radius 0.4s ease;
}

.tile:hover {
  transform: rotate(12deg) scale(1.15);
  border-radius: 50%;
}
`,
  },
  "Keyframe Animation": {
    html: `<div class="scene">
  <div class="ball"></div>
  <div class="loader"></div>
</div>
`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #0b1020;
}

.scene { display: flex; gap: 60px; align-items: flex-end; }

.ball {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: #ff7a9c;
  animation: bounce 0.9s ease-in-out infinite alternate;
}

@keyframes bounce {
  from { transform: translateY(0); }
  to   { transform: translateY(-120px); }
}

.loader {
  width: 54px;
  height: 54px;
  border: 6px solid #1e293b;
  border-top-color: #7ee0c3;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
`,
  },
};

const STORE_HTML = "css-compiler:html";
const STORE_CSS = "css-compiler:css";
const STORE_AUTO = "css-compiler:auto";

/* ───────────── Preview document ───────────── */
function buildDoc(html: string, css: string) {
  return (
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<base target="_blank"><style>\n' +
    css +
    "\n</style></head><body>\n" +
    html +
    "\n</body></html>"
  );
}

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
      { token: "attribute.name", foreground: "9DB4FF" },
      { token: "attribute.value", foreground: "7EE0C3" },
      { token: "attribute.value.number", foreground: "FFC27A" },
      { token: "attribute.value.unit", foreground: "FFC27A" },
      { token: "metatag", foreground: "C792EA" },
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editorLineNumber.foreground": "#444b73",
      "editorLineNumber.activeForeground": "#aab2e0",
      "editor.lineHighlightBackground": "#151a30",
      "editor.selectionBackground": "#2c356b99",
      "editorCursor.foreground": "#8be36a",
      "editorIndentGuide.background1": "#1d2340",
      "editorWidget.background": "#151a30",
      "scrollbarSlider.background": "#2a315566",
    },
  });
}

/* ───────────── Component ───────────── */
export default function Page() {
  const [html, setHtml] = useState<string>(TEMPLATES["Basic Styling"].html);
  const [css, setCss] = useState<string>(TEMPLATES["Basic Styling"].css);
  const [file, setFile] = useState<FileKey>("css");
  const [doc, setDoc] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const [auto, setAuto] = useState(true);
  const [device, setDevice] = useState<Device>("full");
  const [fontSize, setFontSize] = useState(15);
  const [pane, setPane] = useState<"code" | "output">("code");
  const [split, setSplit] = useState(52);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [isFull, setIsFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [navH, setNavH] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const runRef = useRef<() => void>(() => {});

  useEffect(() => {
    try {
      const h = localStorage.getItem(STORE_HTML);
      const c = localStorage.getItem(STORE_CSS);
      const a = localStorage.getItem(STORE_AUTO);
      if (h !== null) setHtml(h);
      if (c !== null) setCss(c);
      if (a !== null) setAuto(a === "1");
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_HTML, html);
      localStorage.setItem(STORE_CSS, css);
      localStorage.setItem(STORE_AUTO, auto ? "1" : "0");
    } catch {}
  }, [html, css, auto, loaded]);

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

  const render = useCallback(() => {
    setDoc(buildDoc(html, css));
    setRunId((n) => n + 1);
  }, [html, css]);

  const run = useCallback(() => {
    render();
    setPane("output");
  }, [render]);

  runRef.current = run;

  // Auto-run: code badalne ke 400ms baad preview refresh
  useEffect(() => {
    if (!loaded || !auto) return;
    const t = setTimeout(render, 400);
    return () => clearTimeout(t);
  }, [html, css, auto, loaded, render]);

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

  const loadExample = (name: string) => {
    const t = TEMPLATES[name];
    if (!t) return;
    setHtml(t.html);
    setCss(t.css);
  };

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  // Dono files ko ek self-contained index.html me download karo
  const download = () => {
    const url = URL.createObjectURL(new Blob([buildDoc(html, css)], { type: "text/html" }));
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

  const cssLines = css.trim() ? css.split("\n").length : 0;

  return (
    <div className="cc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS_STYLES}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>{"{ }"}</span>
            <div className="brand-text">
              <strong>CSS Compiler</strong>
              <span>HTML + CSS · live</span>
            </div>
          </div>

          <div className="file-chip">style.css</div>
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
              if (e.target.value) loadExample(e.target.value);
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
            <div className="ftabs" role="tablist" aria-label="Files">
              <button role="tab" aria-selected={file === "css"} onClick={() => setFile("css")}>style.css</button>
              <button role="tab" aria-selected={file === "html"} onClick={() => setFile("html")}>index.html</button>
            </div>
            <div className="editor-wrap">
              <Editor
                height="100%"
                path={file === "css" ? "style.css" : "index.html"}
                language={file}
                value={file === "css" ? css : html}
                onChange={(v) => (file === "css" ? setCss(v ?? "") : setHtml(v ?? ""))}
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
                  padding: { top: 14, bottom: 16 },
                  renderLineHighlight: "all",
                  bracketPairColorization: { enabled: true },
                  tabSize: 2,
                  wordWrap: "on",
                //   autoClosingTags: true,
                }}
              />
            </div>
          </section>

          <div className="gutter" onPointerDown={startDrag} role="separator" aria-orientation="vertical" />

          <aside className="side">
            <div className="side-tabs desktop-only" role="group" aria-label="Preview width">
              {(["full", "tablet", "mobile"] as const).map((d) => (
                <button key={d} aria-pressed={device === d} onClick={() => setDevice(d)}>
                  {d === "full" ? "Full" : d === "tablet" ? "Tablet · 768" : "Mobile · 375"}
                </button>
              ))}
            </div>

            <section className="panel preview-panel" aria-label="Live preview">
              <div className="panel-title mobile-only">Preview</div>
              {doc ? (
                <div className="stage" data-device={device}>
                  <iframe
                    key={runId}
                    title="Preview"
                    className="frame"
                    style={{ width: DEVICE_WIDTH[device] }}
                    sandbox="allow-popups"
                    srcDoc={doc}
                  />
                </div>
              ) : (
                <div className="empty">
                  <div className="empty-mark">{"{ }"}</div>
                  <p>Click Run or press <b>Ctrl + Enter</b> to see your page here. With Auto-run on, it updates as you type.</p>
                </div>
              )}
            </section>
          </aside>
        </main>

        {/* Mobile tabs */}
        <nav className="mtabs" aria-label="Panels">
          {([["code", "Code"], ["output", "Preview"]] as const).map(([k, label]) => (
            <button key={k} aria-current={pane === k} onClick={() => setPane(k)}>{label}</button>
          ))}
        </nav>

        {/* Status bar */}
        <footer className="status">
          <span className={`dot ${doc ? "ok" : "idle"}`} aria-hidden />
          <span className="status-text">{doc ? "Rendered" : "Ready"}</span>
          <span className="bar-spacer" />
          <span className="meta">{cssLines} CSS line{cssLines === 1 ? "" : "s"}</span>
          <span className="meta hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
          <span className="meta hide-sm">{file === "css" ? "CSS" : "HTML"} · UTF-8</span>
        </footer>
      </div>
    </div>
  );
}

/* ───────────── Styles (scoped under .cc) ───────────── */
const CSS_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;800&display=swap');

body.cc-dragging { cursor: col-resize; user-select: none; }
body.cc-dragging .monaco-editor, body.cc-dragging .cc iframe { pointer-events: none; }

.cc {
  --bg: #0a0d1a; --surface: #0d1020; --raised: #151a30; --line: #232948;
  --text: #dfe3f7; --muted: #7d86ad; --accent: #8be36a; --accent-2: #7ee0c3;
  --warn: #ffc27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #1a1f45 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #12341c 0%, transparent 55%),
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
  font-family: var(--mono); font-weight: 800; font-size: 13px; letter-spacing: -.5px; color: #08210a;
  background: linear-gradient(135deg, #c4f7a8, #4cc94f); box-shadow: 0 0 22px #4cc94f55;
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
  font-weight: 700; font-size: 14px; color: #08210a;
  background: linear-gradient(135deg, #c4f7a8, #4cc94f);
  box-shadow: 0 6px 22px #4cc94f44, inset 0 1px 0 #ffffff66;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.cc .run:hover { transform: translateY(-1px); box-shadow: 0 10px 28px #4cc94f66, inset 0 1px 0 #ffffff66; }
.cc .run kbd { font-family: var(--mono); font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 5px; background: #00000026; }

/* main */
.cc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); }
.cc .panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; min-height: 0; min-width: 0; }
.cc .editor-panel { display: flex; flex-direction: column; }
.cc .editor-wrap { flex: 1; min-height: 0; padding-left: 2px; }
.cc .editor-loading { display: grid; place-items: center; height: 100%; color: var(--muted); font-size: 14px; }
.cc .ftabs { flex: none; display: flex; gap: 2px; padding: 6px 8px 0; background: var(--raised); border-bottom: 1px solid var(--line); }
.cc .ftabs button {
  font-family: var(--mono); font-size: 12.5px; padding: 8px 14px; color: var(--muted);
  border-radius: 8px 8px 0 0; border: 1px solid transparent; border-bottom: 0;
}
.cc .ftabs button:hover { color: var(--text); }
.cc .ftabs button[aria-selected="true"] { color: var(--text); background: var(--surface); border-color: var(--line); position: relative; top: 1px; }
.cc .gutter { cursor: col-resize; position: relative; touch-action: none; }
.cc .gutter::after { content: ""; position: absolute; inset: 20% 3px; border-radius: 4px; background: var(--line); transition: background .15s; }
.cc .gutter:hover::after { background: var(--accent); }

.cc .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; gap: 8px; }
.cc .side-tabs { display: flex; gap: 4px; padding: 4px; background: var(--raised); border: 1px solid var(--line); border-radius: 10px; width: fit-content; }
.cc .side-tabs button { padding: 6px 14px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.cc .side-tabs button[aria-pressed="true"] { background: #232a52; color: var(--text); }
.cc .side .preview-panel { grid-row: 2; grid-column: 1; }

.cc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.cc .preview-panel { display: flex; flex-direction: column; background: var(--surface); }
.cc .preview-panel .panel-title { padding-bottom: 8px; }
.cc .stage { flex: 1; min-height: 0; display: flex; justify-content: center; background: #fff; overflow: auto; }
.cc .stage[data-device="tablet"], .cc .stage[data-device="mobile"] {
  background:
    repeating-linear-gradient(45deg, #11162b 0 10px, #0f1428 10px 20px);
  padding: 14px 0;
}
.cc .frame { max-width: 100%; height: 100%; border: 0; background: #fff; display: block; }
.cc .stage[data-device="tablet"] .frame, .cc .stage[data-device="mobile"] .frame { border-radius: 10px; box-shadow: 0 10px 40px #00000066; }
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
  .cc .main[data-pane="code"] .editor-panel { display: flex; }
  .cc .main[data-pane="output"] .side { display: grid; }
  .cc .side { grid-template-rows: minmax(0, 1fr); }
  .cc .side .preview-panel { grid-row: 1; }
  .cc .frame { width: 100% !important; }
  .cc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; padding: 4px;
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