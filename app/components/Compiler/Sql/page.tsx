"use client";
/**
 * SQL Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/sql-compiler/page.tsx   (Next.js App Router)
 * Kuch aur file ya API route ki zarurat nahi hai.
 *
 * Engine: SQLite (Judge0 CE). Har Run par fresh in-memory database banta hai,
 * to CREATE TABLE + INSERT + SELECT ek hi script me likho.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── Config ───────────── */
const JUDGE0_URL = "https://ce.judge0.com"; // apna instance ho to yahan badlo
const SQL_LANGUAGE_ID = 82; // 82 = SQL (SQLite 3.27.2) on Judge0 CE

// Output ko table jaisa dikhane ke liye har run se pehle ye 2 lines judti hain.
// Error me "near line N" aata hai, uska N isi hisaab se wapas adjust hota hai.
const PRELUDE = ".headers on\n.mode column\n";
const PRELUDE_LINES = 2;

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
  "Basic SELECT": `CREATE TABLE students (
    id     INTEGER PRIMARY KEY,
    name   TEXT NOT NULL,
    course TEXT,
    marks  INTEGER
);

INSERT INTO students (name, course, marks) VALUES
    ('Amit',  'Python', 82),
    ('Riya',  'Java',   95),
    ('Karan', 'Python', 74),
    ('Sneha', 'SQL',    88);

SELECT * FROM students;

SELECT name, marks
FROM students
WHERE marks >= 80
ORDER BY marks DESC;
`,
  "Create & Update": `CREATE TABLE products (
    id    INTEGER PRIMARY KEY,
    title TEXT,
    price REAL,
    stock INTEGER DEFAULT 0
);

INSERT INTO products (title, price, stock) VALUES
    ('Keyboard', 799.00, 25),
    ('Mouse',    399.50, 40),
    ('Monitor', 8999.00,  6);

UPDATE products SET price = price * 0.90 WHERE stock > 20;
DELETE FROM products WHERE stock < 10;

SELECT * FROM products;
`,
  "JOIN": `CREATE TABLE departments (id INTEGER PRIMARY KEY, dept_name TEXT);
CREATE TABLE employees (
    id      INTEGER PRIMARY KEY,
    name    TEXT,
    salary  INTEGER,
    dept_id INTEGER REFERENCES departments(id)
);

INSERT INTO departments VALUES (1, 'Engineering'), (2, 'HR'), (3, 'Sales');
INSERT INTO employees VALUES
    (1, 'Ashish', 70000, 1),
    (2, 'Pooja',  52000, 2),
    (3, 'Rahul',  64000, 1),
    (4, 'Meera',  48000, NULL);

-- INNER JOIN
SELECT e.name, d.dept_name, e.salary
FROM employees e
INNER JOIN departments d ON e.dept_id = d.id;

-- LEFT JOIN: department na ho tab bhi employee dikhega
SELECT e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id;
`,
  "GROUP BY": `CREATE TABLE orders (
    id       INTEGER PRIMARY KEY,
    customer TEXT,
    amount   INTEGER
);

INSERT INTO orders (customer, amount) VALUES
    ('Amit', 1200), ('Riya', 800), ('Amit', 450),
    ('Karan', 2000), ('Riya', 300), ('Amit', 150);

SELECT customer,
       COUNT(*)    AS total_orders,
       SUM(amount) AS total_spent,
       AVG(amount) AS avg_order
FROM orders
GROUP BY customer
HAVING SUM(amount) > 1000
ORDER BY total_spent DESC;
`,
  "Window Function": `CREATE TABLE sales (
    region TEXT,
    month  TEXT,
    amount INTEGER
);

INSERT INTO sales VALUES
    ('North', 'Jan', 100), ('North', 'Feb', 140), ('North', 'Mar', 90),
    ('South', 'Jan', 80),  ('South', 'Feb', 120), ('South', 'Mar', 160);

SELECT region, month, amount,
       SUM(amount) OVER (PARTITION BY region ORDER BY month) AS running_total,
       RANK()      OVER (PARTITION BY region ORDER BY amount DESC) AS rank_in_region
FROM sales;
`,
  "CTE": `CREATE TABLE emp (name TEXT, salary INTEGER, dept TEXT);
INSERT INTO emp VALUES
    ('Ashish', 70000, 'IT'), ('Rahul', 64000, 'IT'),
    ('Pooja',  52000, 'HR'), ('Meera', 48000, 'HR'),
    ('Kabir',  90000, 'IT');

WITH dept_avg AS (
    SELECT dept, AVG(salary) AS avg_salary
    FROM emp
    GROUP BY dept
)
SELECT e.name, e.dept, e.salary, d.avg_salary
FROM emp e
JOIN dept_avg d ON e.dept = d.dept
WHERE e.salary > d.avg_salary;
`,
  "Show Tables": `CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE);
CREATE TABLE posts (id INTEGER PRIMARY KEY, user_id INTEGER, body TEXT);

-- Database ki saari tables
SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view');

-- Kisi table ka structure
PRAGMA table_info(users);
`,
};

const STORE_CODE = "sql-compiler:code";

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
      { token: "operator", foreground: "8A92B8" },
      { token: "predefined", foreground: "9DB4FF" },
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editorLineNumber.foreground": "#444b73",
      "editorLineNumber.activeForeground": "#aab2e0",
      "editor.lineHighlightBackground": "#151a30",
      "editor.selectionBackground": "#2c356b99",
      "editorCursor.foreground": "#5fd4f4",
      "editorIndentGuide.background1": "#1d2340",
      "editorWidget.background": "#151a30",
      "scrollbarSlider.background": "#2a315566",
    },
  });
}

// SQLite error me "near line N" ko user ke code ke hisaab se wapas theek karo
function fixLineNumbers(text: string) {
  return text.replace(/near line (\d+)/g, (_, n) => `near line ${Math.max(1, Number(n) - PRELUDE_LINES)}`);
}

/* ───────────── Component ───────────── */
export default function Page() {
  const [code, setCode] = useState<string>(TEMPLATES["Basic SELECT"]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [fontSize, setFontSize] = useState(15);
  const [pane, setPane] = useState<"code" | "output">("code");
  const [split, setSplit] = useState(55);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [isFull, setIsFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [navH, setNavH] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const runRef = useRef<() => void>(() => {});

  useEffect(() => {
    try {
      const c = localStorage.getItem(STORE_CODE);
      if (c) setCode(c);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_CODE, code);
    } catch {}
  }, [code, loaded]);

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
      setResult({ error: "Query khali hai." });
      return;
    }
    setRunning(true);
    setPane("output");
    setResult(null);
    try {
      const res = await fetch(
        `${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source_code: PRELUDE + code,
            language_id: SQL_LANGUAGE_ID,
            cpu_time_limit: 5,
            memory_limit: 128000,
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
          stderr: fixLineNumbers(d.stderr || ""),
          compileOutput: fixLineNumbers(d.compile_output || ""),
          message: d.message || "",
          statusId: d.status?.id,
          status: d.status?.description || "Unknown",
          time: d.time,
          memory: d.memory,
        });
      }
    } catch {
      setResult({ error: "Server se connect nahi ho paya. Internet check karo." });
    } finally {
      setRunning(false);
    }
  }, [code, running]);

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

  // SQLite CLI error aane par bhi exit code 0 deta hai, isliye stderr bhi dekhte hain
  const hasErr = !!result && !result.error && !!(result.stderr || result.compileOutput || result.message);
  const ok = !!result && !result.error && result.statusId === 3 && !hasErr;
  const tone = running ? "busy" : !result ? "idle" : ok ? "ok" : "bad";
  const statusText = running
    ? "Running query"
    : !result
    ? "Ready"
    : result.error
    ? "Request failed"
    : hasErr && result.statusId === 3
    ? "SQL error"
    : result.status;

  return (
    <div className="cc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>SQL</span>
            <div className="brand-text">
              <strong>SQL Compiler</strong>
              <span>SQLite · online</span>
            </div>
          </div>

          <div className="file-chip">query.sql</div>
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
          <section className="panel editor-panel" aria-label="SQL editor">
            <Editor
              height="100%"
              defaultLanguage="sql"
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
                tabSize: 4,
                wordWrap: "on",
              }}
            />
          </section>

          <div className="gutter" onPointerDown={startDrag} role="separator" aria-orientation="vertical" />

          <aside className="side">
            <section className="panel output-panel" aria-label="Query output" aria-live="polite">
              <div className="panel-title">Result</div>
              <div className="out-scroll">
                {!result && !running && (
                  <div className="empty">
                    <div className="empty-mark">SELECT *</div>
                    <p>Click Run or press <b>Ctrl + Enter</b> to execute your query. The result will appear here.</p>
                    <p className="hint">Har run par database fresh banta hai, to CREATE TABLE, INSERT aur SELECT ek hi script me likho.</p>
                  </div>
                )}
                {running && (
                  <div className="empty"><span className="spinner big" /><p>Running query...</p></div>
                )}

                {result?.error && <pre className="out err">{result.error}</pre>}

                {result && !result.error && (
                  <>
                    {result.stdout && (<><div className="label">Output</div><pre className="out">{result.stdout}</pre></>)}
                    {result.compileOutput && (<><div className="label err-l">Error</div><pre className="out err">{result.compileOutput}</pre></>)}
                    {result.stderr && (<><div className="label err-l">Error</div><pre className="out err">{result.stderr}</pre></>)}
                    {result.message && <pre className="out err">{result.message}</pre>}
                    {ok && !result.stdout && (
                      <div className="empty"><p>The query ran successfully, but it didn&apos;t return any rows. Statements like CREATE, INSERT and UPDATE don&apos;t print anything. Add a SELECT to see data.</p></div>
                    )}
                  </>
                )}
              </div>
            </section>
          </aside>
        </main>

        {/* Mobile tabs */}
        <nav className="mtabs" aria-label="Panels">
          {([["code", "Query"], ["output", "Result"]] as const).map(([k, label]) => (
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
          <span className="meta hide-sm">SQL · UTF-8</span>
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
  --text: #dfe3f7; --muted: #7d86ad; --accent: #5fd4f4; --accent-2: #7ee0c3;
  --warn: #ffc27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #14284a 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #0f2d36 0%, transparent 55%),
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
  font-family: var(--mono); font-weight: 800; font-size: 11px; letter-spacing: -.3px; color: #04202c;
  background: linear-gradient(135deg, #9eeaff, #3fb7ff); box-shadow: 0 0 22px #3fb7ff55;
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
  font-weight: 700; font-size: 14px; color: #04202c;
  background: linear-gradient(135deg, #9eeaff, #3fb7ff);
  box-shadow: 0 6px 22px #3fb7ff44, inset 0 1px 0 #ffffff66;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.cc .run:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px #3fb7ff66, inset 0 1px 0 #ffffff66; }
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

.cc .side { display: grid; grid-template-rows: minmax(0, 1fr); min-height: 0; min-width: 0; }

.cc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.cc .output-panel { display: flex; flex-direction: column; }
.cc .out-scroll { flex: 1; overflow: auto; padding: 14px 16px; }
.cc .label { font-size: 12px; color: var(--muted); margin: 4px 0 6px; }
.cc .label.err-l { color: var(--danger); }
.cc .out { font-family: var(--mono); font-size: 14px; line-height: 1.6; white-space: pre; color: var(--text); margin: 0 0 14px; overflow-x: auto; }
.cc .out.err { color: #ff9a9a; white-space: pre-wrap; word-break: break-word; }
.cc .empty {
  height: 100%; min-height: 160px; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; text-align: center; color: var(--muted); font-size: 14px; padding: 20px;
}
.cc .empty p { margin: 0; }
.cc .empty .hint { font-size: 12.5px; color: #5d668f; max-width: 360px; }
.cc .empty b { color: #c9d0f0; font-weight: 600; }
.cc .empty-mark { font-family: var(--mono); font-size: 30px; color: #2e3763; }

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

.cc .mtabs { display: none; }

@media (max-width: 1024px) {
  .cc .brand-text span, .cc .run kbd { display: none; }
}

@media (max-width: 760px) {
  .cc .app { gap: 8px; padding: 8px; }
  .cc .file-chip, .cc .font-ctl, .cc .select, .cc .brand-text, .cc .hide-sm { display: none; }
  .cc .main { display: block; }
  .cc .main > * { height: 100%; }
  .cc .gutter { display: none; }
  .cc .main .editor-panel, .cc .main .side { display: none; }
  .cc .main[data-pane="code"] .editor-panel { display: block; }
  .cc .main[data-pane="output"] .side { display: grid; }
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