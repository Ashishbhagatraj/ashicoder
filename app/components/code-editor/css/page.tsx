"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
// NOTE: wahi CSS module jo Java / C editor me use ho raha hai (class names generic hain).
// Naye elements (file tabs, preview iframe) ke liye inline styles use kiye hain,
// isliye CSS module me kuch add karne ki zarurat nahi.
import styles from "@/app/styles/javaeditor.module.css";

// ─── Default code ────────────────────────────────────────────────────────────
const DEFAULT_HTML = `<div class="card">
  <input type="checkbox" id="toggle">
  <h1>Hello, CSS!</h1>
  <p>Try changing the color or clamp() values and see the title update</p>
  <label for="toggle" class="btn">Click me</label>
  
</div>`;

const DEFAULT_CSS = `/* Try editing me! */
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, sans-serif;
  background: linear-gradient(135deg, #1e3c72, #2a5298);
}

.card {
  background: #ffffff;
  padding: 28px 32px;
  border-radius: 16px;
  text-align: center;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3);
  max-width: 320px;
}

.card h1 {
  margin: 0 0 8px;
  color: #1e3c72;
  transition: color 0.3s ease;
}

.card p {
  color: #333;
  transition: color 0.3s ease;
}

/* checkbox ko chhupa do */
#toggle {
  position: absolute;
  opacity: 0;
}

#toggle:checked ~ h1 {
  color: crimson;
}

#toggle:checked ~ p {
  color: green;
}

.btn {
  position: relative;
  overflow: hidden;
  display: inline-block;
  margin-top: 14px;
  padding: 13px 34px;
  border-radius: 999px;
  background: linear-gradient(135deg, #ff7a59, #ff3d77);
  color: #fff;
  font-weight: 700;
  letter-spacing: 0.5px;
  cursor: pointer;
  user-select: none;
  box-shadow: 0 8px 20px rgba(255, 61, 119, 0.4);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

/* chamakne wala effect */
.btn::after {
  content: "";
  position: absolute;
  top: 0;
  left: -75%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
  transform: skewX(-20deg);
  transition: left 0.5s ease;
}

.btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 14px 28px rgba(255, 61, 119, 0.5);
}

.btn:hover::after {
  left: 125%;
}

.btn:active {
  transform: translateY(0) scale(0.96);
}

#toggle:checked ~ .btn {
  background: linear-gradient(135deg, #7b5cff, #00c6ff);
  box-shadow: 0 8px 20px rgba(80, 120, 255, 0.45);
}

#toggle:focus-visible ~ .btn {
  outline: 3px solid #1e3c72;
  outline-offset: 3px;
}

@media (max-width: 480px) {
  .card {
    padding: 20px;
  }
}`;

// Jab lesson sirf CSS bhejta hai, tab ye common elements preview me dikhte hain
const SAMPLE_HTML = `<div class="container">
  <h1 id="title" class="title">Main Heading</h1>
  <h2>Sub Heading</h2>
  <p class="text">Ye ek paragraph hai. <a href="#">Ye ek link hai</a> aur <span>ye span hai</span>.</p>
  <div class="box">Box 1</div>
  <div class="box">Box 2</div>
  <ul class="list">
    <li class="item">Item 1</li>
    <li class="item">Item 2</li>
    <li class="item">Item 3</li>
  </ul>
  <input type="text" placeholder="Type here">
  <button class="btn">Button</button>
</div>`;

// Lesson ke code ko HTML aur CSS me baantta hai
function resolveInitial(code?: string, html?: string, css?: string) {
  if (code?.trim()) {
    // "<" se start ho to HTML hai: <style> ka CSS alag tab me daalo
    if (/^\s*</.test(code)) {
      const styleRe = /<style[^>]*>([\s\S]*?)<\/style>/gi;
      const styleText = Array.from(code.matchAll(styleRe), m => m[1].trim()).join("\n\n");
      return { html: code.replace(styleRe, "").trim(), css: styleText };
    }
    return { html: html ?? SAMPLE_HTML, css: code };
  }
  return {
    html: html ?? DEFAULT_HTML,
    css: css ?? (html ? "" : DEFAULT_CSS),
  };
}

// ─── Types ───────────────────────────────────────────────────────────────────
interface OutputState {
  srcDoc: string;
  issues: string[];
  isError: boolean;
  time: string | null;
  size: string | null;
  statusLabel: string;
}

type RunStatus = "idle" | "running" | "success" | "error";
type FileTab = "html" | "css";

// ─── Highlight helpers ───────────────────────────────────────────────────────
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const span = (cls: string, s: string) => `<span class="${cls}">${esc(s)}</span>`;
const isWord = (c?: string) => !!c && /[\w-]/.test(c);

const VALUE_KW = new Set([
  "none","auto","inherit","initial","unset","flex","grid","block","inline",
  "inline-block","absolute","relative","fixed","sticky","center","solid",
  "dashed","transparent","bold","normal","hidden","visible","pointer","nowrap",
  "wrap","column","row","space-between","flex-start","flex-end","uppercase",
  "underline",
]);

const BOX_RE =
  /^\s*(\/\*[\s\S]*?\*\/\s*)*@(media|supports|layer|container|keyframes|-webkit-keyframes|document)\b/;

// ─── CSS Syntax Highlighter ──────────────────────────────────────────────────
function highlightCss(code: string): string {
  let out = "";
  let i = 0;
  let preludeStart = 0;
  let paren = 0;
  const stack: ("rule" | "box")[] = [];

  while (i < code.length) {
    const c = code[i];
    const n = code[i + 1];

    // Comment
    if (c === "/" && n === "*") {
      let end = code.indexOf("*/", i + 2);
      end = end === -1 ? code.length : end + 2;
      out += span(styles.hCmt, code.slice(i, end));
      i = end; continue;
    }
    // String
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < code.length && code[j] !== c && code[j] !== "\n") {
        if (code[j] === "\\") j++;
        j++;
      }
      if (code[j] === c) j++;
      out += span(styles.hStr, code.slice(i, j));
      i = j; continue;
    }
    // At-rule (@media, @keyframes ...)
    if (c === "@") {
      let j = i + 1;
      while (isWord(code[j])) j++;
      out += span(styles.hAnnot, code.slice(i, j));
      i = j; continue;
    }
    // Braces and semicolon
    if (c === "{") {
      const box = BOX_RE.test(code.slice(preludeStart, i));
      stack.push(box ? "box" : "rule");
      out += span(styles.hPunct, c);
      i++; preludeStart = i; continue;
    }
    if (c === "}") {
      stack.pop();
      out += span(styles.hPunct, c);
      i++; preludeStart = i; continue;
    }
    if (c === ";") {
      out += span(styles.hPunct, c);
      i++; preludeStart = i; continue;
    }

    const inRule = stack[stack.length - 1] === "rule";

    // Number with unit (12px, 1.5rem, 50%, -4px)
    if (
      /[0-9]/.test(c) ||
      (c === "." && /[0-9]/.test(n || "")) ||
      ((c === "-" || c === "+") && /[0-9.]/.test(n || "") && !isWord(code[i - 1]))
    ) {
      let j = i + 1;
      while (j < code.length && /[0-9.]/.test(code[j])) j++;
      while (j < code.length && /[a-zA-Z%]/.test(code[j])) j++;
      out += span(styles.hNum, code.slice(i, j));
      i = j; continue;
    }
    // # : hex color (inside rule) or #id (selector)
    if (c === "#") {
      let j = i + 1;
      if (inRule) {
        while (j < code.length && /[0-9a-fA-F]/.test(code[j])) j++;
        out += span(styles.hNum, code.slice(i, j));
      } else {
        while (isWord(code[j])) j++;
        out += span(styles.hCls, code.slice(i, j));
      }
      i = j; continue;
    }
    // .class selector
    if (c === "." && !inRule && /[a-zA-Z_-]/.test(n || "")) {
      let j = i + 1;
      while (isWord(code[j])) j++;
      out += span(styles.hCls, code.slice(i, j));
      i = j; continue;
    }
    // :hover / ::before (selector side)
    if (c === ":" && !inRule && paren === 0) {
      let j = i + 1;
      if (code[j] === ":") j++;
      while (isWord(code[j])) j++;
      out += span(styles.hLit, code.slice(i, j));
      i = j; continue;
    }
    // Word
    if (/[a-zA-Z_-]/.test(c)) {
      let j = i;
      while (isWord(code[j])) j++;
      const w = code.slice(i, j);
      let k = j;
      while (code[k] === " " || code[k] === "\t") k++;
      const next = code[k];

      if (inRule) {
        const atDeclStart = code.slice(preludeStart, i).trim() === "";
        if (atDeclStart && next === ":") out += span(styles.hBi, w);
        else if (next === "(") out += span(styles.hCls, w);
        else if (w === "important" && code[i - 1] === "!") out += span(styles.hKw, w);
        else if (VALUE_KW.has(w)) out += span(styles.hLit, w);
        else out += esc(w);
      } else if (paren > 0) {
        out += next === ":" ? span(styles.hBi, w) : esc(w);
      } else {
        out += span(styles.hKw, w);
      }
      i = j; continue;
    }

    if (c === "(") paren++;
    if (c === ")") paren = Math.max(0, paren - 1);

    if (/[()[\],:]/.test(c)) out += span(styles.hPunct, c);
    else if (/[>+~*=|^$!/]/.test(c)) out += span(styles.hOp, c);
    else out += esc(c);
    i++;
  }
  return out + "\n";
}

// ─── HTML Syntax Highlighter ─────────────────────────────────────────────────
function highlightHtml(code: string): string {
  let out = "";
  let i = 0;

  while (i < code.length) {
    const c = code[i];

    if (c === "<") {
      // Comment
      if (code.startsWith("<!--", i)) {
        let end = code.indexOf("-->", i + 4);
        end = end === -1 ? code.length : end + 3;
        out += span(styles.hCmt, code.slice(i, end));
        i = end; continue;
      }
      // <!DOCTYPE ...>
      if (code[i + 1] === "!") {
        let end = code.indexOf(">", i);
        end = end === -1 ? code.length : end + 1;
        out += span(styles.hAnnot, code.slice(i, end));
        i = end; continue;
      }
      // Tag
      if (/[a-zA-Z/]/.test(code[i + 1] || "")) {
        let j = i + 1;
        let open = "<";
        if (code[j] === "/") { open = "</"; j++; }
        out += span(styles.hPunct, open);
        let k = j;
        while (k < code.length && /[\w:-]/.test(code[k])) k++;
        out += span(styles.hKw, code.slice(j, k));
        j = k;

        // Attributes
        while (j < code.length && code[j] !== ">") {
          const a = code[j];
          if (/\s/.test(a)) { out += esc(a); j++; }
          else if (a === "/") { out += span(styles.hPunct, a); j++; }
          else if (a === "=") { out += span(styles.hOp, a); j++; }
          else if (a === '"' || a === "'") {
            let e = j + 1;
            while (e < code.length && code[e] !== a) e++;
            e = Math.min(e + 1, code.length);
            out += span(styles.hStr, code.slice(j, e));
            j = e;
          } else {
            let e = j;
            while (e < code.length && !/[\s=>/]/.test(code[e])) e++;
            if (e === j) e = j + 1;
            out += span(styles.hBi, code.slice(j, e));
            j = e;
          }
        }
        if (code[j] === ">") { out += span(styles.hPunct, ">"); j++; }
        i = j; continue;
      }
    }
    out += esc(c);
    i++;
  }
  return out + "\n";
}

// ─── CSS "compiler" checks ───────────────────────────────────────────────────
function lintCss(css: string): string[] {
  const issues: string[] = [];
  const stack: ("rule" | "box" | "skip")[] = [];
  let i = 0;
  let line = 1;
  let buf = "";
  let bufLine = 1;
  let paren = 0;

  const add = (ch: string) => {
    if (buf === "" && /\s/.test(ch)) return;
    if (buf === "") bufLine = line;
    buf += ch;
  };

  const flushDecl = () => {
    const d = buf.trim();
    buf = "";
    if (!d || stack[stack.length - 1] !== "rule") return;
    const idx = d.indexOf(":");
    if (idx < 1) {
      issues.push(`Line ${bufLine}: "${d.slice(0, 30)}" valid declaration nahi hai (":" missing).`);
      return;
    }
    const prop = d.slice(0, idx).trim();
    const val = d.slice(idx + 1).replace(/!\s*important\s*$/i, "").trim();
    if (!val) {
      issues.push(`Line ${bufLine}: "${prop}" ki koi value nahi hai.`);
    } else if (
      !prop.startsWith("-") &&
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      !CSS.supports(prop, val)
    ) {
      issues.push(`Line ${bufLine}: "${prop}: ${val}" invalid hai ya browser support nahi karta.`);
    }
  };

  while (i < css.length) {
    const c = css[i];

    if (c === "\n") line++;

    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end === -1) {
        issues.push(`Line ${line}: comment /* kabhi close nahi hua (*/ missing).`);
        break;
      }
      line += (css.slice(i, end).match(/\n/g) || []).length;
      i = end + 2; continue;
    }

    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c && css[j] !== "\n") {
        if (css[j] === "\\") j++;
        j++;
      }
      if (css[j] !== c) issues.push(`Line ${line}: string close nahi hui (${c} missing).`);
      for (const ch of css.slice(i, j + 1)) add(ch);
      i = j + 1; continue;
    }

    if (c === "(") paren++;
    if (c === ")") paren = Math.max(0, paren - 1);

    if (c === "{") {
      stack.push(
        /@(font-face|property|page|counter-style)\b/.test(buf) ? "skip"
          : BOX_RE.test(buf) ? "box" : "rule"
      );
      buf = "";
    } else if (c === "}") {
      if (stack.length === 0) {
        issues.push(`Line ${line}: extra "}" mila (koi open "{" nahi hai).`);
      } else {
        flushDecl();
        stack.pop();
      }
      buf = "";
    } else if (c === ";" && paren === 0) {
      flushDecl();
    } else {
      add(c);
    }
    i++;
  }

  if (stack.length > 0) {
    issues.push(`${stack.length} closing "}" missing hai.`);
  }
  return issues.slice(0, 8);
}

// ─── Build preview document ──────────────────────────────────────────────────
function buildSrcDoc(html: string, css: string): string {
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  const styleTag = `<style>${safeCss}</style>`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, () => `${styleTag}</head>`);
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${styleTag}</head><body>${html}</body></html>`;
}

// ─── Button styles (sirf is editor ke liye) ──────────────────────────────────
const BUTTON_CSS = `
  .aa-btn {
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 9px 18px !important;
    border-radius: 10px !important;
    font-weight: 700 !important;
    cursor: pointer;
    transition: transform .18s ease, box-shadow .18s ease, filter .18s ease !important;
  }
  .aa-btn:hover { transform: translateY(-2px); filter: brightness(1.12); }
  .aa-btn:active { transform: translateY(0) scale(.96); }
  .aa-btn:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
  .aa-run {
    border: 0 !important;
    color: #fff !important;
    background: linear-gradient(135deg, #22c55e, #0ea5e9) !important;
    box-shadow: 0 6px 18px rgba(14,165,233,.35) !important;
  }
  .aa-ghost {
    color: #e2e8f0 !important;
    background: linear-gradient(180deg, #334155, #1e293b) !important;
    border: 1px solid #475569 !important;
    box-shadow: 0 3px 10px rgba(0,0,0,.25) !important;
  }
  .aa-active {
    color: #fff !important;
    background: linear-gradient(135deg, #6366f1, #a855f7) !important;
    border-color: transparent !important;
    box-shadow: 0 6px 16px rgba(139,92,246,.4) !important;
  }
`;

// ─── Component ───────────────────────────────────────────────────────────────
const AA_CSS_Code_Editor = ({
  initialCode,
  initialHtml,
  initialCss,
}: {
  initialCode?: string;
  initialHtml?: string;
  initialCss?: string;
}) => {
  const start = useMemo(
    () => resolveInitial(initialCode, initialHtml, initialCss),
    [initialCode, initialHtml, initialCss]
  );

  const [html,   setHtml]   = useState<string>(start.html);
  const [css,    setCss]    = useState<string>(start.css);
  const [tab,    setTab]    = useState<FileTab>(start.css ? "css" : "html");
  const [output, setOutput] = useState<OutputState | null>(null);
  const [, setStatus] = useState<RunStatus>("idle");
  const [copied, setCopied] = useState<boolean>(false);

  const taRef = useRef<HTMLTextAreaElement>(null);
  const hlRef = useRef<HTMLDivElement>(null);
  const lnRef = useRef<HTMLDivElement>(null);

  const code    = tab === "html" ? html : css;
  const setCode = tab === "html" ? setHtml : setCss;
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
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      runCode();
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
  const execute = useCallback((htmlSrc: string, cssSrc: string) => {
    const t0 = performance.now();
    try {
      const issues = lintCss(cssSrc);
      const srcDoc = buildSrcDoc(htmlSrc, cssSrc);
      const ms = Math.max(1, Math.round(performance.now() - t0));
      const bytes = new TextEncoder().encode(htmlSrc + cssSrc).length;
      const isError = issues.length > 0;

      setOutput({
        srcDoc,
        issues,
        isError,
        time: `${ms}ms`,
        size: `${(bytes / 1024).toFixed(1)} KB`,
        statusLabel: isError
          ? `${issues.length} issue${issues.length > 1 ? "s" : ""} found`
          : "Rendered",
      });
      setStatus(isError ? "error" : "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setOutput({
        srcDoc: "",
        issues: [msg],
        isError: true,
        time: null,
        size: null,
        statusLabel: "Failed",
      });
      setStatus("error");
    }
  }, []);

  const runCode = () => execute(html, css);

  const resetCode = () => {
    setHtml(start.html);
    setCss(start.css);
    execute(start.html, start.css);
  };

  // Page khulte hi (aur topic badalne par) example load karke preview dikhao
  useEffect(() => {
    setHtml(start.html);
    setCss(start.css);
    setTab(start.css ? "css" : "html");
    execute(start.html, start.css);
  }, [start, execute]);

  const tabClass = (active: boolean) =>
    `${styles.iconBtn} aa-btn aa-ghost ${active ? "aa-active" : ""}`;

  return (
    <section className={styles.editor} aria-labelledby="css-ce-heading">
      <style>{BUTTON_CSS}</style>

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="css-ce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>🎨 CSS
          </span>
        </div>
      </div>

      {/* ── File tabs ── */}
      <div
        role="tablist"
        aria-label="Files"
        style={{ display: "flex", gap: 6, padding: "8px 10px 0", flexWrap: "wrap" }}
      >
        <button
          role="tab"
          aria-selected={tab === "html"}
          className={tabClass(tab === "html")}
          onClick={() => setTab("html")}
        >
          index.html
        </button>
        <button
          role="tab"
          aria-selected={tab === "css"}
          className={tabClass(tab === "css")}
          onClick={() => setTab("css")}
        >
          style.css
        </button>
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
            dangerouslySetInnerHTML={{
              __html: tab === "html" ? highlightHtml(code) : highlightCss(code),
            }}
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
            aria-label={tab === "html" ? "HTML code editor" : "CSS code editor"}
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 2 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>Ctrl + Enter = Run</span>
        <span className={styles.hintDivider}>|</span>
        <span>Preview sandboxed hai, scripts band hain</span>
      </div>

      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        <button
          className={`${styles.runBtn} aa-btn aa-run`}
          onClick={runCode}
        >
          <span className={styles.playIcon}>▶</span> Run Code
        </button>

        <button
          className={`${styles.iconBtn} aa-btn aa-ghost ${copied ? "aa-active" : ""}`}
          onClick={copyCode}
          title="Copy current file"
        >
          {copied ? <>✓ Copied!</> : <>⎘ Copy</>}
        </button>

        <button className={`${styles.iconBtn} aa-btn aa-ghost`} onClick={resetCode} title="Reset">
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
                {output.isError ? "Warning" : "Success"} &mdash; {output.statusLabel}
              </span>
            </div>
            {(output.time || output.size) && (
              <div className={styles.stats}>
                {output.time && <span className={styles.stat}><span>⏱</span>{output.time}</span>}
                {output.size && <span className={styles.stat}><span>💾</span>{output.size}</span>}
              </div>
            )}
          </div>

          {output.issues.length > 0 && (
            <pre className={styles.outputText}>{output.issues.join("\n")}</pre>
          )}

          {output.srcDoc && (
            <iframe
              title="CSS preview"
              sandbox=""
              srcDoc={output.srcDoc}
              style={{
                width: "100%",
                height: 340,
                border: 0,
                borderRadius: 8,
                background: "#fff",
                resize: "vertical",
                overflow: "auto",
                marginTop: output.issues.length > 0 ? 10 : 0,
              }}
            />
          )}
        </div>
      )}

    </section>
  );
};

export default AA_CSS_Code_Editor;