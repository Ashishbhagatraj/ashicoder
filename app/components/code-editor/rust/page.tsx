"use client";

import React, { useState, useRef, useCallback } from "react";
// NOTE: same CSS module reuse as the C / Java / JavaScript / Go / Kotlin / Node.js / PHP / React / Ruby editors.
import styles from "@/app/styles/javaeditor.module.css";

// ─── Judge0 CE ───────────────────────────────────────────────────────────────
const JUDGE0_URL   = "https://ce.judge0.com";
// Rust 1.40.0 on Judge0 CE. If this id is ever rejected, check
// https://ce.judge0.com/languages for the current Rust id.
const RUST_LANG_ID = 73;

const DEFAULT_CODE = `fn main() {
    println!("Hello, World!");

    // Try editing me!
    let a = 10;
    let b = 20;
    println!("Sum: {}", a + b);

    let nums = vec![1, 2, 3, 4, 5];
    let squares: Vec<i32> = nums.iter().map(|n| n * n).collect();
    println!("{:?}", squares);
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
  "as","async","await","break","const","continue","crate","dyn","else","enum",
  "extern","fn","for","if","impl","in","let","loop","match","mod","move","mut",
  "pub","ref","return","static","struct","super","trait","type","unsafe","use",
  "where","while",
]);
const LITERALS = new Set(["true","false","self","Self","None"]);
const BUILTINS = new Set([
  // primitive types
  "i8","i16","i32","i64","i128","isize","u8","u16","u32","u64","u128","usize",
  "f32","f64","bool","char","str",
  // std types / enums / traits
  "String","Vec","Option","Some","Result","Ok","Err","Box","Rc","Arc","RefCell",
  "Cell","Mutex","HashMap","HashSet","BTreeMap","BTreeSet","VecDeque","Ordering",
  "Default","Clone","Copy","Debug","Display","Iterator","From","Into","PartialEq",
  "PartialOrd","Eq","Ord","Drop","Send","Sync","Sized",
  // common modules / functions / methods
  "std","io","fmt","collections","stdin","stdout","read_line","lines","trim",
  "parse","unwrap","expect","unwrap_or","iter","map","filter","collect","fold",
  "sum","len","push","pop","insert","get","contains","to_string","clone","main",
]);

// ─── Syntax Highlighter ──────────────────────────────────────────────────────
function highlight(code: string): string {
  const esc = (s: string) =>
    s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  let result = "";
  let i = 0;

  while (i < code.length) {
    // Single-line comment (also /// and //! doc comments)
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
    // Attribute:  #[derive(Debug)]   #![allow(unused)]
    if (code[i] === "#" && (code[i+1] === "[" || (code[i+1] === "!" && code[i+2] === "["))) {
      let end = code.indexOf("]", i);
      end = end === -1 ? code.length : end + 1;
      result += `<span class="${styles.hAnnot}">${esc(code.slice(i, end))}</span>`;
      i = end; continue;
    }
    // Raw string:  r"..."   r#"..."#
    if (code[i] === "r" && !/\w/.test(code[i-1] ?? "")) {
      const m = /^r(#*)"/.exec(code.slice(i, i + 12));
      if (m) {
        const close = '"' + m[1];
        let end = code.indexOf(close, i + m[0].length);
        end = end === -1 ? code.length : end + close.length;
        result += `<span class="${styles.hStr}">${esc(code.slice(i, end))}</span>`;
        i = end; continue;
      }
    }
    // String "..."  (may span lines)
    if (code[i] === '"') {
      let j = i + 1;
      while (j < code.length && code[j] !== '"') {
        if (code[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, code.length);
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Char literal 'a' '\n'  — or a lifetime 'a  'static
    if (code[i] === "'") {
      const m = /^'(\\(?:x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]+\}|.)|[^\\'\n])'/.exec(code.slice(i, i + 14));
      if (m) {
        result += `<span class="${styles.hStr}">${esc(m[0])}</span>`;
        i += m[0].length; continue;
      }
      let j = i + 1;
      while (j < code.length && /\w/.test(code[j])) j++;
      result += `<span class="${styles.hAnnot}">${esc(code.slice(i, j))}</span>`;
      i = Math.max(j, i + 1); continue;
    }
    // Number (1_000, 0xff, 3.14f64, 10u8) — stops before ranges (1..5) and methods (1.max(2))
    if (/[0-9]/.test(code[i]) && (i === 0 || /\W/.test(code[i-1]))) {
      let j = i;
      while (j < code.length) {
        const c = code[j];
        if (c === ".") {
          if (code[j+1] === "." || /[a-zA-Z_]/.test(code[j+1] ?? "")) break;
          j++; continue;
        }
        if (/[0-9_a-zA-Z]/.test(c)) { j++; continue; }
        break;
      }
      result += `<span class="${styles.hNum}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Word (macros end with !  e.g. println!)
    if (/[a-zA-Z_]/.test(code[i])) {
      let j = i;
      while (j < code.length && /\w/.test(code[j])) j++;
      const w = code.slice(i, j);
      if (code[j] === "!" && code[j+1] !== "=" && /^[a-z_]/.test(w)) {
        result += `<span class="${styles.hBi}">${esc(w)}!</span>`;
        i = j + 1; continue;
      }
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
const AA_Rust_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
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
          body: JSON.stringify({ language_id: RUST_LANG_ID, source_code: code, stdin }),
        }
      );
      if (!res.ok) throw new Error("Submission failed. Please try again.");
      const { token } = await res.json();

      // Rust compiles slowly, so allow up to ~30s.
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

      // Rust prints compiler *warnings* into compile_output even when the run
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
    <section className={styles.editor} aria-labelledby="rsce-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="rsce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>🦀 Rust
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
            aria-label="Rust code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 4 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>Rust 1.40 • Powered by Judge0 CE</span>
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
                Read input with: std::io::stdin().read_line(&amp;mut s)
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

export default AA_Rust_Code_Editor;