"use client";

import React, { useState, useRef, useCallback } from "react";
// NOTE: same CSS module reuse as the C / Java / JavaScript / Go / Kotlin / Node.js / PHP / React / Ruby / Rust editors.
import styles from "@/app/styles/javaeditor.module.css";

// ─── Judge0 CE ───────────────────────────────────────────────────────────────
const JUDGE0_URL  = "https://ce.judge0.com";
// SQL (SQLite 3.27.2) on Judge0 CE. If this id is ever rejected, check
// https://ce.judge0.com/languages for the current SQL id.
const SQL_LANG_ID = 82;

// Judge0 feeds the script to the sqlite3 command-line tool, so we can prepend
// "dot-commands" to get readable table output (column headers + aligned columns).
const PREAMBLE       = ".headers on\n.mode column\n";
const PREAMBLE_LINES = PREAMBLE.split("\n").length - 1; // = 2

const DEFAULT_CODE = `-- Create a table
CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  marks INTEGER
);

INSERT INTO students (name, marks) VALUES
  ('Aman', 85),
  ('Riya', 92),
  ('Karan', 78);

-- Try editing me!
SELECT id, name, marks
FROM students
WHERE marks > 80
ORDER BY marks DESC;

SELECT COUNT(*) AS total, AVG(marks) AS average
FROM students;
`;

// ─── Types ───────────────────────────────────────────────────────────────────
interface OutputState {
  text: string;
  isError: boolean;
  time: string | null;
  memory: string | null;
  statusLabel: string;
}

type RunStatus = "idle" | "running" | "success" | "error";

// ─── Keywords (SQL is case-insensitive, compared in lowercase) ───────────────
const KEYWORDS = new Set([
  "add","all","alter","and","as","asc","autoincrement","begin","between","by",
  "case","check","collate","column","commit","constraint","create","cross",
  "default","delete","desc","distinct","drop","else","end","escape","except",
  "exists","explain","foreign","from","full","glob","group","having","if","in",
  "index","inner","insert","intersect","into","is","isnull","join","key","left",
  "like","limit","match","natural","not","notnull","null","offset","on","or",
  "order","outer","pragma","primary","references","regexp","rename","replace",
  "right","rollback","select","set","table","then","to","transaction","trigger",
  "union","unique","update","using","values","view","virtual","when","where",
  "with","without","recursive","over","partition","window","returning",
]);
const TYPES = new Set([
  "integer","int","bigint","smallint","tinyint","text","varchar","char",
  "real","double","float","numeric","decimal","boolean","blob","date",
  "datetime","timestamp",
]);
const LITERALS = new Set(["true","false","current_date","current_time","current_timestamp"]);
const BUILTINS = new Set([
  // aggregate
  "count","sum","avg","min","max","total","group_concat",
  // scalar
  "abs","coalesce","ifnull","nullif","iif","length","lower","upper","substr",
  "trim","ltrim","rtrim","round","random","typeof","cast","instr","printf",
  "hex","quote","replace","date","time","datetime","julianday","strftime",
  // window
  "row_number","rank","dense_rank","lag","lead","ntile","first_value","last_value",
]);

// ─── Syntax Highlighter ──────────────────────────────────────────────────────
function highlight(code: string): string {
  const esc = (s: string) =>
    s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  let result = "";
  let i = 0;

  while (i < code.length) {
    // Single-line comment  -- ...
    if (code[i] === "-" && code[i+1] === "-") {
      const end = code.indexOf("\n", i);
      const e   = end === -1 ? code.length : end;
      result += `<span class="${styles.hCmt}">${esc(code.slice(i, e))}</span>`;
      i = e; continue;
    }
    // Multi-line comment  /* ... */
    if (code[i] === "/" && code[i+1] === "*") {
      let end = code.indexOf("*/", i+2);
      end = end === -1 ? code.length : end + 2;
      result += `<span class="${styles.hCmt}">${esc(code.slice(i, end))}</span>`;
      i = end; continue;
    }
    // sqlite3 dot-command at line start (.tables  .schema  .mode ...)
    if (code[i] === "." && /[a-z]/i.test(code[i+1] ?? "") && (i === 0 || code[i-1] === "\n")) {
      const end = code.indexOf("\n", i);
      const e   = end === -1 ? code.length : end;
      result += `<span class="${styles.hAnnot}">${esc(code.slice(i, e))}</span>`;
      i = e; continue;
    }
    // String '...'  ('' is an escaped quote, may span lines)
    if (code[i] === "'") {
      let j = i + 1;
      while (j < code.length) {
        if (code[j] === "'") {
          if (code[j+1] === "'") { j += 2; continue; }
          break;
        }
        j++;
      }
      j = Math.min(j + 1, code.length);
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Quoted identifier  "name"  `name`
    if (code[i] === '"' || code[i] === "`") {
      const q = code[i];
      let j = i + 1;
      while (j < code.length && code[j] !== q && code[j] !== "\n") j++;
      j = Math.min(j + 1, code.length);
      result += `<span class="${styles.hCls}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Number
    if (/[0-9]/.test(code[i]) && (i === 0 || /\W/.test(code[i-1]))) {
      let j = i;
      while (j < code.length && /[0-9._xXa-fA-F]/.test(code[j])) j++;
      result += `<span class="${styles.hNum}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Word
    if (/[a-zA-Z_]/.test(code[i])) {
      let j = i;
      while (j < code.length && /\w/.test(code[j])) j++;
      const w  = code.slice(i, j);
      const lw = w.toLowerCase();
      if      (KEYWORDS.has(lw)) result += `<span class="${styles.hKw}">${esc(w)}</span>`;
      else if (TYPES.has(lw))    result += `<span class="${styles.hCls}">${esc(w)}</span>`;
      else if (LITERALS.has(lw)) result += `<span class="${styles.hLit}">${esc(w)}</span>`;
      else if (BUILTINS.has(lw) && code[j] === "(") result += `<span class="${styles.hBi}">${esc(w)}</span>`;
      else result += esc(w);
      i = j; continue;
    }
    // Punctuation / operators
    if (/[{}()[\];,.]/.test(code[i]))
      result += `<span class="${styles.hPunct}">${esc(code[i])}</span>`;
    else if (/[+\-*/%=<>!&|^~?:]/.test(code[i]))
      result += `<span class="${styles.hOp}">${esc(code[i])}</span>`;
    else
      result += esc(code[i]);
    i++;
  }
  return result + "\n";
}

// Error messages from sqlite3 say "near line N" — undo the lines our preamble added.
const fixLines = (s: string) =>
  s.replace(/near line (\d+)/g, (_m, n: string) => `near line ${Math.max(1, Number(n) - PREAMBLE_LINES)}`);

// ─── Component ───────────────────────────────────────────────────────────────
const AA_SQL_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
  const [code,    setCode]    = useState<string>(initialCode);
  const [output,  setOutput]  = useState<OutputState | null>(null);
  const [status,  setStatus]  = useState<RunStatus>("idle");
  const [copied,  setCopied]  = useState<boolean>(false);

  const taRef  = useRef<HTMLTextAreaElement>(null);
  const hlRef  = useRef<HTMLDivElement>(null);
  const lnRef  = useRef<HTMLDivElement>(null);

  const lineCount = code.split("\n").length;

  // ── Scroll sync ──
  const syncScroll = useCallback(() => {
    if (!taRef.current) return;
    if (hlRef.current) {
      hlRef.current.scrollTop  = taRef.current.scrollTop;
      hlRef.current.scrollLeft = taRef.current.scrollLeft;
    }
    if (lnRef.current) lnRef.current.scrollTop = taRef.current.scrollTop;
  }, []);

  // ── Tab key ──
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = taRef.current;
      if (!ta) return;
      const s  = ta.selectionStart;
      const en = ta.selectionEnd;
      const next = code.substring(0, s) + "  " + code.substring(en);
      setCode(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = s + 2;
      });
    }
  };

  // ── Copy ──
  const copyCode = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── Run ──
  const runCode = async () => {
    setStatus("running");
    setOutput(null);
    try {
      const res = await fetch(
        `${JUDGE0_URL}/submissions?base64_encoded=false&wait=false`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language_id: SQL_LANG_ID, source_code: PREAMBLE + code }),
        }
      );
      if (!res.ok) throw new Error("Submission failed. Please try again.");
      const { token } = await res.json();

      let result = null;
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const p = await fetch(
          `${JUDGE0_URL}/submissions/${token}?base64_encoded=false&fields=stdout,stderr,compile_output,status,time,memory`
        );
        result = await p.json();
        if (result.status?.id > 2) break;
      }
      if (!result) throw new Error("Timed out. Try again.");

      const ok = result.status?.id === 3;
      const parts: string[] = [];
      if (result.stdout)         parts.push(String(result.stdout).replace(/\s+$/, ""));
      if (result.stderr)         parts.push(fixLines(String(result.stderr).trim()));
      if (result.compile_output) parts.push(fixLines(String(result.compile_output).trim()));

      setOutput({
        text:
          parts.join("\n\n") ||
          (ok ? "(Statements ran successfully — add a SELECT to see rows.)" : "(No output)"),
        isError: !ok,
        time:        result.time   ? `${result.time}s`                       : null,
        memory:      result.memory ? `${(result.memory / 1024).toFixed(1)} MB` : null,
        statusLabel: result.status?.description ?? "",
      });
      setStatus(ok ? "success" : "error");

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setOutput({
        text: `⚠️ ${msg}`,
        isError: true,
        time: null,
        memory: null,
        statusLabel: "Network Error",
      });
      setStatus("error");
    }
  };

  const resetCode = () => {
    setCode(initialCode);
    setOutput(null);
    setStatus("idle");
  };

  return (
    <section className={styles.editor} aria-labelledby="sqlce-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="sqlce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>🗄️ SQL
          </span>
        </div>
      </div>

      {/* ── Code area ── */}
      <div className={styles.codeArea}>
        {/* Line numbers */}
        <div className={styles.lineNums} ref={lnRef} aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>

        {/* Overlay editor */}
        <div className={styles.editorInner}>
          <div
            ref={hlRef}
            className={styles.highlight}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: highlight(code) }}
          />
          <textarea
            ref={taRef}
            className={styles.textarea}
            value={code}
            onChange={e => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            onScroll={syncScroll}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            aria-label="SQL code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 2 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>SQLite 3 • Fresh empty database on every run</span>
        <span className={styles.hintDivider}>|</span>
        <span>Powered by Judge0 CE</span>
      </div>

      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        <button
          className={`${styles.runBtn} ${status === "running" ? styles.runBusy : ""}`}
          onClick={runCode}
          disabled={status === "running"}
        >
          {status === "running"
            ? <><span className={styles.spinner}/> Running…</>
            : <><span className={styles.playIcon}>▶</span> Run Query</>}
        </button>

        <button
          className={`${styles.iconBtn} ${copied ? styles.iconBtnDone : ""}`}
          onClick={copyCode}
          title="Copy code"
        >
          {copied ? <>✓ Copied!</> : <>⎘ Copy</>}
        </button>

        <button className={styles.iconBtn} onClick={resetCode} title="Reset">
          ↺ Reset
        </button>
      </div>

      {/* ── Output ── */}
      {output && (
        <div
          className={`${styles.outputPanel} ${output.isError ? styles.outErr : styles.outOk}`}
          role="region"
          aria-live="polite"
        >
          <div className={styles.outputHead}>
            <div className={styles.outputLeft}>
              <span className={styles.statusDot}/>
              <span className={styles.statusLabel}>
                {output.isError ? "Error" : "Success"} &mdash; {output.statusLabel}
              </span>
            </div>
            {(output.time || output.memory) && (
              <div className={styles.stats}>
                {output.time   && <span className={styles.stat}><span>⏱</span>{output.time}</span>}
                {output.memory && <span className={styles.stat}><span>💾</span>{output.memory}</span>}
              </div>
            )}
          </div>
          <pre className={styles.outputText}>{output.text}</pre>
        </div>
      )}

    </section>
  );
};

export default AA_SQL_Code_Editor;