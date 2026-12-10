"use client";

import React, { useState, useRef, useCallback } from "react";
// NOTE: same CSS module reuse as the C / Java / JavaScript / Go / Kotlin / Node.js / PHP / React / Ruby / Rust / SQL editors.
import styles from "@/app/styles/javaeditor.module.css";

// ─── Judge0 CE ───────────────────────────────────────────────────────────────
const JUDGE0_URL    = "https://ce.judge0.com";
// Swift 5.2.3 on Judge0 CE. If this id is ever rejected, check
// https://ce.judge0.com/languages for the current Swift id.
const SWIFT_LANG_ID = 83;

const DEFAULT_CODE = `print("Hello, World!")

// Try editing me!
let a = 10
let b = 20
print("Sum: \\(a + b)")

let nums = [1, 2, 3, 4, 5]
let squares = nums.map { $0 * $0 }
print(squares)

for (i, n) in nums.enumerated() {
    print("\\(i) => \\(n)")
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

// ─── Keywords ────────────────────────────────────────────────────────────────
const KEYWORDS = new Set([
  "actor","any","as","associatedtype","async","await","break","case","catch",
  "class","continue","convenience","default","defer","deinit","do","dynamic",
  "else","enum","extension","fallthrough","fileprivate","final","for","func",
  "get","guard","if","import","in","indirect","infix","init","inout","internal",
  "is","lazy","let","mutating","nonmutating","open","operator","optional",
  "override","postfix","precedencegroup","prefix","private","protocol","public",
  "repeat","required","rethrows","return","set","some","static","struct",
  "subscript","switch","throw","throws","try","typealias","unowned","var",
  "weak","where","while","willSet","didSet",
]);
const LITERALS = new Set(["true","false","nil","self","Self","super"]);
const BUILTINS = new Set([
  // types
  "Int","Int8","Int16","Int32","Int64","UInt","UInt8","UInt16","UInt32","UInt64",
  "Double","Float","Bool","String","Character","Array","Dictionary","Set",
  "Optional","Range","Result","Error","Void","Any","AnyObject","Never",
  // functions / methods
  "print","debugPrint","readLine","min","max","abs","zip","stride","swap",
  "fatalError","precondition","assert","type","map","filter","reduce","sorted",
  "forEach","compactMap","flatMap","enumerated","joined","contains","append",
  "remove","insert","count","isEmpty","first","last","reversed","split",
  "uppercased","lowercased","hasPrefix","hasSuffix","description","init",
  "Foundation","main",
]);

// ─── Syntax Highlighter ──────────────────────────────────────────────────────
function highlight(code: string): string {
  const esc = (s: string) =>
    s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  let result = "";
  let i = 0;

  while (i < code.length) {
    // Single-line comment
    if (code[i] === "/" && code[i+1] === "/") {
      const end = code.indexOf("\n", i);
      const e   = end === -1 ? code.length : end;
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
    // Multi-line string """ ... """
    if (code.startsWith('"""', i)) {
      let end = code.indexOf('"""', i + 3);
      end = end === -1 ? code.length : end + 3;
      result += `<span class="${styles.hStr}">${esc(code.slice(i, end))}</span>`;
      i = end; continue;
    }
    // String "..."  — skips over \( ... ) interpolation so nested quotes/parens are fine
    if (code[i] === '"') {
      let j = i + 1;
      while (j < code.length && code[j] !== '"' && code[j] !== "\n") {
        if (code[j] === "\\" && code[j+1] === "(") {
          let depth = 1;
          j += 2;
          while (j < code.length && depth > 0 && code[j] !== "\n") {
            if (code[j] === "(") depth++;
            else if (code[j] === ")") depth--;
            j++;
          }
          continue;
        }
        if (code[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, code.length);
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Attribute  @objc  @available  @main   /  compiler directive  #if  #warning
    if ((code[i] === "@" || code[i] === "#") && /[a-zA-Z_]/.test(code[i+1] ?? "")) {
      let j = i + 1;
      while (j < code.length && /\w/.test(code[j])) j++;
      result += `<span class="${styles.hAnnot}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Closure shorthand arguments  $0  $1
    if (code[i] === "$" && /[0-9]/.test(code[i+1] ?? "")) {
      let j = i + 1;
      while (j < code.length && /[0-9]/.test(code[j])) j++;
      result += `<span class="${styles.hLit}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Number (1_000, 0xFF, 0b1010, 3.14, 1e5) — stops before ranges (1...5) and methods
    if (/[0-9]/.test(code[i]) && (i === 0 || /\W/.test(code[i-1]))) {
      let j = i;
      while (j < code.length) {
        const c = code[j];
        if (c === ".") {
          if (code[j+1] === "." || /[a-zA-Z_]/.test(code[j+1] ?? "")) break;
          j++; continue;
        }
        if (/[0-9_a-fA-FxXoObB]/.test(c)) { j++; continue; }
        break;
      }
      result += `<span class="${styles.hNum}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Word
    if (/[a-zA-Z_]/.test(code[i])) {
      let j = i;
      while (j < code.length && /\w/.test(code[j])) j++;
      const w = code.slice(i, j);
      if      (KEYWORDS.has(w)) result += `<span class="${styles.hKw}">${esc(w)}</span>`;
      else if (LITERALS.has(w)) result += `<span class="${styles.hLit}">${esc(w)}</span>`;
      else if (BUILTINS.has(w)) result += `<span class="${styles.hBi}">${esc(w)}</span>`;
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
const AA_Swift_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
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
          body: JSON.stringify({ language_id: SWIFT_LANG_ID, source_code: code, stdin }),
        }
      );
      if (!res.ok) throw new Error("Submission failed. Please try again.");
      const { token } = await res.json();

      // Swift compiles slowly, so allow up to ~30s.
      let result = null;
      for (let i = 0; i < 30; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const p = await fetch(
          `${JUDGE0_URL}/submissions/${token}?base64_encoded=false&fields=stdout,stderr,compile_output,status,time,memory`
        );
        result = await p.json();
        if (result.status?.id > 2) break;
      }
      if (!result) throw new Error("Timed out. Try again.");

      // Swift prints compiler *warnings* into compile_output even when the run
      // succeeds, so only the status decides success (3 = Accepted).
      const ok = result.status?.id === 3;
      const parts: string[] = [];
      if (result.stdout)         parts.push(String(result.stdout).trim());
      if (result.stderr)         parts.push((ok ? "[stderr]\n" : "") + String(result.stderr).trim());
      if (result.compile_output) parts.push((ok ? "[compiler warnings]\n" : "") + String(result.compile_output).trim());

      setOutput({
        text: parts.join("\n\n") || "(No output)",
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
    setStdin("");
    setOutput(null);
    setStatus("idle");
  };

  return (
    <section className={styles.editor} aria-labelledby="swce-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="swce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>🐦 Swift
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
            aria-label="Swift code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 4 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>Swift 5.2 • Powered by Judge0 CE</span>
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
                Read input with: readLine() (returns String? — use readLine()!) 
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
            ? <><span className={styles.spinner}/> Compiling…</>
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

export default AA_Swift_Code_Editor;