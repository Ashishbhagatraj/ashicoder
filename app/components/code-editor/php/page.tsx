"use client";

import React, { useState, useRef, useCallback } from "react";
// NOTE: same CSS module reuse as the C / Java / JavaScript / Go / Kotlin / Node.js editors (class names are generic).
import styles from "@/app/styles/javaeditor.module.css";

// ─── Judge0 CE ───────────────────────────────────────────────────────────────
const JUDGE0_URL  = "https://ce.judge0.com";
// PHP 7.4.1 on Judge0 CE. Newer PHP (8.x) may be available under a different id:
// check https://ce.judge0.com/languages and change PHP_LANG_ID if you want it.
const PHP_LANG_ID = 68;

const DEFAULT_CODE = `<?php

echo "Hello, World!\\n";

// Try editing me!
$a = 10;
$b = 20;
echo "Sum: " . ($a + $b) . "\\n";

$nums = [1, 2, 3, 4, 5];
$squares = array_map(fn($n) => $n * $n, $nums);
echo implode(", ", $squares) . "\\n";

foreach ($nums as $i => $n) {
    echo "$i => $n\\n";
}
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

// ─── Keywords (PHP keywords are case-insensitive, compared in lowercase) ─────
const KEYWORDS = new Set([
  "abstract","and","array","as","break","callable","case","catch","class",
  "clone","const","continue","declare","default","do","echo","else","elseif",
  "empty","enddeclare","endfor","endforeach","endif","endswitch","endwhile",
  "enum","extends","final","finally","fn","for","foreach","function","global",
  "goto","if","implements","include","include_once","instanceof","insteadof",
  "interface","isset","list","match","namespace","new","or","print","private",
  "protected","public","readonly","require","require_once","return","static",
  "switch","throw","trait","try","unset","use","var","while","xor","yield",
]);
const LITERALS = new Set(["null","true","false","self","parent","this"]);
const BUILTINS = new Set([
  // output / debug
  "printf","sprintf","print_r","var_dump","var_export","die","exit","fprintf",
  // strings
  "strlen","strtolower","strtoupper","ucfirst","ucwords","trim","ltrim","rtrim",
  "str_repeat","str_replace","str_contains","str_pad","strpos","strrev",
  "substr","explode","implode","number_format","nl2br","htmlspecialchars",
  // arrays
  "count","array_map","array_filter","array_reduce","array_keys","array_values",
  "array_merge","array_push","array_pop","array_shift","array_slice",
  "array_sum","array_unique","array_reverse","in_array","array_search",
  "sort","rsort","usort","ksort","asort","range","compact",
  // math
  "abs","ceil","floor","round","sqrt","pow","max","min","rand","mt_rand","intdiv",
  // types / json
  "intval","floatval","strval","is_int","is_string","is_array","is_numeric",
  "gettype","json_encode","json_decode",
  // io
  "fgets","fscanf","file_get_contents","fopen","fclose","STDIN","STDOUT","STDERR",
  "readline","trim","date","time","microtime","PHP_EOL","PHP_VERSION",
]);

// ─── Syntax Highlighter ──────────────────────────────────────────────────────
function highlight(code: string): string {
  const esc = (s: string) =>
    s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  let result = "";
  let i = 0;

  while (i < code.length) {
    // PHP open / close tags
    if (code.startsWith("<?php", i) || code.startsWith("<?=", i)) {
      const len = code.startsWith("<?php", i) ? 5 : 3;
      result += `<span class="${styles.hAnnot}">${esc(code.slice(i, i + len))}</span>`;
      i += len; continue;
    }
    if (code.startsWith("?>", i)) {
      result += `<span class="${styles.hAnnot}">?&gt;</span>`;
      i += 2; continue;
    }
    // Single-line comment: // or #  (but not #[ attribute)
    if ((code[i] === "/" && code[i+1] === "/") ||
        (code[i] === "#" && code[i+1] !== "[")) {
      let e = i;
      while (e < code.length && code[e] !== "\n" && !code.startsWith("?>", e)) e++;
      result += `<span class="${styles.hCmt}">${esc(code.slice(i, e))}</span>`;
      i = e; continue;
    }
    // Multi-line comment
    if (code[i] === "/" && code[i+1] === "*") {
      let end = code.indexOf("*/", i+2);
      end = end === -1 ? code.length : end + 2;
      result += `<span class="${styles.hCmt}">${esc(code.slice(i, end))}</span>`;
      i = end; continue;
    }
    // Strings: "..." and '...' (both may span lines in PHP)
    if (code[i] === '"' || code[i] === "'") {
      const q = code[i];
      let j = i + 1;
      while (j < code.length && code[j] !== q) {
        if (code[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, code.length);
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Variable ($name, $this, $$dyn)
    if (code[i] === "$" && /[a-zA-Z_$]/.test(code[i+1] ?? "")) {
      let j = i + 1;
      while (j < code.length && /[\w$]/.test(code[j])) j++;
      result += `<span class="${styles.hLit}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Number
    if (/[0-9]/.test(code[i]) && (i === 0 || /\W/.test(code[i-1]))) {
      let j = i;
      while (j < code.length && /[0-9._xXbBa-fA-F]/.test(code[j])) j++;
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
      else if (LITERALS.has(lw)) result += `<span class="${styles.hLit}">${esc(w)}</span>`;
      else if (BUILTINS.has(w) || BUILTINS.has(lw)) result += `<span class="${styles.hBi}">${esc(w)}</span>`;
      else if (/^[A-Z]/.test(w)) result += `<span class="${styles.hCls}">${esc(w)}</span>`;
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

// ─── Component ───────────────────────────────────────────────────────────────
const AA_PHP_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
  const [code,      setCode]      = useState<string>(initialCode);
  const [stdin,     setStdin]     = useState<string>("");
  const [stdinOpen, setStdinOpen] = useState<boolean>(false);
  const [output,    setOutput]    = useState<OutputState | null>(null);
  const [status,    setStatus]    = useState<RunStatus>("idle");
  const [copied,    setCopied]    = useState<boolean>(false);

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
      const next = code.substring(0, s) + "    " + code.substring(en);
      setCode(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = s + 4;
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
          body: JSON.stringify({ language_id: PHP_LANG_ID, source_code: code, stdin }),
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

      const isError =
        result.status?.id !== 3 || !!result.stderr || !!result.compile_output;

      setOutput({
        text: (
          result.stdout ||
          result.compile_output ||
          result.stderr ||
          "(No output)"
        ).trim(),
        isError,
        time:        result.time   ? `${result.time}s`                       : null,
        memory:      result.memory ? `${(result.memory / 1024).toFixed(1)} MB` : null,
        statusLabel: result.status?.description ?? "",
      });
      setStatus(isError ? "error" : "success");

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
    setStdin("");
    setOutput(null);
    setStatus("idle");
  };

  return (
    <section className={styles.editor} aria-labelledby="phpce-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="phpce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>🐘 PHP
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
            aria-label="PHP code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 4 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>PHP 7.4 • Powered by Judge0 CE</span>
      </div>

      {/* ── Stdin ── */}
      <div className={styles.stdinBlock}>
        <button
          className={styles.stdinToggle}
          onClick={() => setStdinOpen(o => !o)}
          aria-expanded={stdinOpen}
        >
          <span className={`${styles.arrow} ${stdinOpen ? styles.arrowDown : ""}`}>›</span>
          Standard Input (stdin)
          {stdin && <span className={styles.stdinDot}/>}
        </button>
        {stdinOpen && (
          <>
            <textarea
              className={styles.stdinArea}
              value={stdin}
              onChange={e => setStdin(e.target.value)}
              placeholder="Enter input here (one value per line)…"
              aria-label="Program stdin"
              rows={3}
            />
            <div className={styles.hintBar}>
              <span>
                Read input with: trim(fgets(STDIN)) or file_get_contents(&quot;php://stdin&quot;)
              </span>
            </div>
          </>
        )}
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
            : <><span className={styles.playIcon}>▶</span> Run Code</>}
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

export default AA_PHP_Code_Editor;