"use client";

import React, { useState, useRef, useCallback } from "react";
// NOTE: reuse the same CSS module as the Java/C editor (class names are generic).
// If you'd rather keep them separate, copy javaeditor.module.css to
// cppeditor.module.css and update this import.
import styles from "@/app/styles/javaeditor.module.css";

// ─── Judge0 CE ───────────────────────────────────────────────────────────────
const JUDGE0_URL  = "https://ce.judge0.com";
const CPP_LANG_ID = 54; // C++ (GCC 9.2.0)

const DEFAULT_CODE = `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;

    // Try editing me!
    int a = 10, b = 20;
    cout << "Sum: " << a + b << endl;

    vector<string> langs = {"C", "C++", "Java"};
    for (const auto& l : langs) {
        cout << l << "\\n";
    }

    return 0;
}`;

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
  "alignas","alignof","and","and_eq","asm","auto","bitand","bitor","bool",
  "break","case","catch","char","char8_t","char16_t","char32_t","class",
  "compl","concept","const","consteval","constexpr","constinit","const_cast",
  "continue","co_await","co_return","co_yield","decltype","default","delete",
  "do","double","dynamic_cast","else","enum","explicit","export","extern",
  "float","for","friend","goto","if","inline","int","long","mutable",
  "namespace","new","noexcept","not","not_eq","operator","or","or_eq",
  "private","protected","public","register","reinterpret_cast","requires",
  "return","short","signed","sizeof","static","static_assert","static_cast",
  "struct","switch","template","this","thread_local","throw","try","typedef",
  "typeid","typename","union","unsigned","using","virtual","void","volatile",
  "wchar_t","while","xor","xor_eq","override","final",
]);
const LITERALS = new Set(["NULL","nullptr","true","false"]);
const BUILTINS = new Set([
  // namespaces / streams
  "std","cout","cin","cerr","clog","endl","ostream","istream","ifstream",
  "ofstream","fstream","stringstream","ostringstream","istringstream",
  // containers & utilities
  "string","vector","map","unordered_map","set","unordered_set","multimap",
  "multiset","list","deque","queue","stack","priority_queue","array","pair",
  "tuple","make_pair","make_tuple","bitset","optional","variant","any",
  "unique_ptr","shared_ptr","weak_ptr","make_unique","make_shared","function",
  "thread","mutex","lock_guard","atomic","chrono",
  // algorithms & helpers
  "sort","find","reverse","swap","min","max","accumulate","count","fill",
  "lower_bound","upper_bound","binary_search","unique","next_permutation",
  "getline","to_string","stoi","stol","stod","move","forward","begin","end",
  "size_t","nullptr_t",
  // C library still common in C++
  "printf","scanf","puts","malloc","free","memcpy","memset","strlen","strcmp",
  "abs","pow","sqrt","floor","ceil","exit","main",
]);

// ─── Syntax Highlighter ──────────────────────────────────────────────────────
function highlight(code: string): string {
  const esc = (s: string) =>
    s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  // true if only spaces/tabs sit between the previous newline and position i
  const atLineStart = (i: number) => {
    let k = i - 1;
    while (k >= 0 && (code[k] === " " || code[k] === "\t")) k--;
    return k < 0 || code[k] === "\n";
  };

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
    // Raw string literal: R"delim( ... )delim"
    if (code[i] === "R" && code[i+1] === '"' && (i === 0 || /\W/.test(code[i-1]))) {
      const open = code.indexOf("(", i + 2);
      if (open !== -1) {
        const delim = code.slice(i + 2, open);
        const closer = ")" + delim + '"';
        let end = code.indexOf(closer, open + 1);
        end = end === -1 ? code.length : end + closer.length;
        result += `<span class="${styles.hStr}">${esc(code.slice(i, end))}</span>`;
        i = end; continue;
      }
    }
    // String
    if (code[i] === '"') {
      let j = i + 1;
      while (j < code.length && code[j] !== '"') { if (code[j] === "\\") j++; j++; }
      j++;
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Char
    if (code[i] === "'") {
      let j = i + 1;
      if (code[j] === "\\") j++;
      j += 2;
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Preprocessor directive (#include, #define, ...) — first non-space on a line
    if (code[i] === "#" && atLineStart(i)) {
      const end = code.indexOf("\n", i);
      const e   = end === -1 ? code.length : end;
      result += `<span class="${styles.hAnnot}">${esc(code.slice(i, e))}</span>`;
      i = e; continue;
    }
    // Number (supports C++14 digit separators like 1'000'000)
    if (/[0-9]/.test(code[i]) && (i === 0 || /\W/.test(code[i-1]))) {
      let j = i;
      while (
        j < code.length &&
        (/[0-9._xXbBfFuUlLa-fA-F]/.test(code[j]) ||
          (code[j] === "'" && /[0-9a-fA-F]/.test(code[j+1] ?? "")))
      ) j++;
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
    // Punctuation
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
const AA_Cpp_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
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
          body: JSON.stringify({ language_id: CPP_LANG_ID, source_code: code, stdin }),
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
    <section className={styles.editor} aria-labelledby="lcppe-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="lcppe-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>⚙️ C++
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
            aria-label="C++ code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 4 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>Powered by Judge0 CE</span>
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
          <textarea
            className={styles.stdinArea}
            value={stdin}
            onChange={e => setStdin(e.target.value)}
            placeholder="Enter input here for cin (one value per line)…"
            aria-label="Program stdin"
            rows={3}
          />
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

export default AA_Cpp_Code_Editor;