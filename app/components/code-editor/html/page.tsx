"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
// NOTE: wahi CSS module jo Java / C / CSS editor me use ho raha hai (class names generic hain).
// Naye elements (preview iframe, console) ke liye inline styles use kiye hain,
// isliye CSS module me kuch add karne ki zarurat nahi.
import styles from "@/app/styles/javaeditor.module.css";

// ─── Default code ────────────────────────────────────────────────────────────
const DEFAULT_CODE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My Page</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      display: grid;
      place-items: center;
      min-height: 100vh;
      margin: 0;
      background: #f4f6fb;
    }
    .box {
      background: #fff;
      padding: 24px 32px;
      border-radius: 14px;
      text-align: center;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
    }
    button {
      padding: 10px 20px;
      border: 0;
      border-radius: 999px;
      background: #e44d26;
      color: #fff;
      font-weight: 700;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="box">
    <h1>Hello, HTML!</h1>
    <p>Clicks: <b id="count">0</b></p>
    <button id="btn">Click me</button>
  </div>

  <script>
    // Try editing me! console.log ka output neeche Console me dikhega.
    var n = 0;
    document.getElementById("btn").addEventListener("click", function () {
      n++;
      document.getElementById("count").textContent = n;
      console.log("Button clicked " + n + " time(s)");
    });
  </script>
</body>
</html>`;

// ─── Types ───────────────────────────────────────────────────────────────────
interface OutputState {
  srcDoc: string;
  notice: string | null;
  size: string | null;
}

interface LogLine {
  type: string;
  text: string;
}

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

// ─── JavaScript Syntax Highlighter (<script> ke andar ke liye) ───────────────
const JS_KW = new Set([
  "var","let","const","function","return","if","else","for","while","do","switch",
  "case","break","continue","new","delete","typeof","instanceof","in","of","class",
  "extends","super","this","import","export","from","default","try","catch","finally",
  "throw","async","await","yield","void","static","get","set",
]);
const JS_LIT = new Set(["true","false","null","undefined","NaN","Infinity"]);
const JS_BI = new Set([
  "console","document","window","Math","JSON","Array","Object","String","Number",
  "Boolean","Promise","Date","RegExp","Map","Set","setTimeout","setInterval",
  "clearTimeout","clearInterval","fetch","parseInt","parseFloat","alert",
  "localStorage","requestAnimationFrame",
]);

function highlightJs(code: string): string {
  let out = "";
  let i = 0;

  while (i < code.length) {
    const c = code[i];
    const n = code[i + 1];

    if (c === "/" && n === "/") {
      const end = code.indexOf("\n", i);
      const e = end === -1 ? code.length : end;
      out += span(styles.hCmt, code.slice(i, e));
      i = e; continue;
    }
    if (c === "/" && n === "*") {
      let end = code.indexOf("*/", i + 2);
      end = end === -1 ? code.length : end + 2;
      out += span(styles.hCmt, code.slice(i, end));
      i = end; continue;
    }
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
    if (c === "`") {
      let j = i + 1;
      while (j < code.length && code[j] !== "`") {
        if (code[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, code.length);
      out += span(styles.hStr, code.slice(i, j));
      i = j; continue;
    }
    if (/[0-9]/.test(c) && !/[\w$]/.test(code[i - 1] || "")) {
      let j = i;
      while (j < code.length && /[0-9a-fA-FxX._]/.test(code[j])) j++;
      out += span(styles.hNum, code.slice(i, j));
      i = j; continue;
    }
    if (/[a-zA-Z_$]/.test(c)) {
      let j = i;
      while (j < code.length && /[\w$]/.test(code[j])) j++;
      const w = code.slice(i, j);
      if (JS_KW.has(w)) out += span(styles.hKw, w);
      else if (JS_LIT.has(w)) out += span(styles.hLit, w);
      else if (JS_BI.has(w)) out += span(styles.hBi, w);
      else if (/^[A-Z]/.test(w)) out += span(styles.hCls, w);
      else out += esc(w);
      i = j; continue;
    }
    if (/[{}()[\];,.]/.test(c)) out += span(styles.hPunct, c);
    else if (/[+\-*/%=<>!&|^~?:]/.test(c)) out += span(styles.hOp, c);
    else out += esc(c);
    i++;
  }
  return out + "\n";
}

// ─── HTML Syntax Highlighter (<style> aur <script> ke andar CSS / JS bhi) ────
function highlightHtml(code: string): string {
  let out = "";
  let i = 0;
  const lower = code.toLowerCase();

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
        let closing = false;
        if (code[j] === "/") { open = "</"; closing = true; j++; }
        out += span(styles.hPunct, open);
        let k = j;
        while (k < code.length && /[\w:-]/.test(code[k])) k++;
        const name = code.slice(j, k);
        out += span(styles.hKw, name);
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

        // <style> / <script> ke andar ka content alag highlighter se
        const lname = name.toLowerCase();
        if (!closing && (lname === "style" || lname === "script")) {
          let end = lower.indexOf("</" + lname, j);
          if (end === -1) end = code.length;
          const inner = code.slice(j, end);
          out += (lname === "style" ? highlightCss(inner) : highlightJs(inner)).slice(0, -1);
          j = end;
        }
        i = j; continue;
      }
    }
    out += esc(c);
    i++;
  }
  return out + "\n";
}

// ─── Preview document (console capture bridge ke saath) ──────────────────────
function bridgeScript(runId: number): string {
  const js = [
    "(function(){var id=" + runId + ";",
    "function send(t,x){try{parent.postMessage({__ce:id,type:t,text:x},'*')}catch(e){}}",
    "function fmt(v){if(typeof v==='string')return v;if(v instanceof Error)return v.stack||String(v);",
    "try{var s=JSON.stringify(v,null,2);return s===undefined?String(v):s}catch(e){return String(v)}}",
    "['log','info','warn','error','debug'].forEach(function(k){var o=console[k];",
    "console[k]=function(){send(k,[].slice.call(arguments).map(fmt).join(' '));o.apply(console,arguments)}});",
    "window.addEventListener('error',function(e){send('error',e.message+(e.lineno?' (line '+e.lineno+')':''))});",
    "window.addEventListener('unhandledrejection',function(e){send('error','Unhandled promise rejection: '+fmt(e.reason))});",
    "})();",
  ].join("");
  return "<script>" + js + "</script>";
}

function buildSrcDoc(html: string, runId: number): string {
  const bridge = bridgeScript(runId);
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + bridge);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => m + "<head>" + bridge + "</head>");
  return (
    '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    bridge + "</head><body>" + html + "</body></html>"
  );
}

// ─── Component ───────────────────────────────────────────────────────────────
const AA_HTML_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
  const [code,      setCode]      = useState<string>(initialCode);
  const [output,    setOutput]    = useState<OutputState | null>(null);
  const [logs,      setLogs]      = useState<LogLine[]>([]);
  const [runKey,    setRunKey]    = useState<number>(0);
  const [rendering, setRendering] = useState<boolean>(false);
  const [loadMs,    setLoadMs]    = useState<number | null>(null);
  const [copied,    setCopied]    = useState<boolean>(false);

  const taRef     = useRef<HTMLTextAreaElement>(null);
  const hlRef     = useRef<HTMLDivElement>(null);
  const lnRef     = useRef<HTMLDivElement>(null);
  const frameRef  = useRef<HTMLIFrameElement>(null);
  const runIdRef  = useRef<number>(0);
  const startRef  = useRef<number>(0);

  const lineCount = code.split("\n").length;

  // ── Preview iframe se console messages lo ──
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (ev.source !== frameRef.current?.contentWindow) return;
      const d = ev.data;
      if (!d || typeof d !== "object" || d.__ce !== runIdRef.current) return;
      setLogs(prev => [...prev.slice(-199), { type: String(d.type), text: String(d.text) }]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // ── Scroll sync ──
  const syncScroll = useCallback(() => {
    if (!taRef.current) return;
    if (hlRef.current) {
      hlRef.current.scrollTop  = taRef.current.scrollTop;
      hlRef.current.scrollLeft = taRef.current.scrollLeft;
    }
    if (lnRef.current) lnRef.current.scrollTop = taRef.current.scrollTop;
  }, []);

  // ── Tab key / Ctrl+Enter ──
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = taRef.current;
      if (!ta) return;
      const s  = ta.selectionStart;
      const en = ta.selectionEnd;
      setCode(code.substring(0, s) + "  " + code.substring(en));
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
  const runCode = () => {
    setLogs([]);
    setLoadMs(null);
    if (!code.trim()) {
      setOutput({ srcDoc: "", notice: "Code khali hai.", size: null });
      setRendering(false);
      return;
    }
    const id = ++runIdRef.current;
    startRef.current = performance.now();
    setRunKey(id);
    setRendering(true);
    setOutput({
      srcDoc: buildSrcDoc(code, id),
      notice: null,
      size: `${(new TextEncoder().encode(code).length / 1024).toFixed(1)} KB`,
    });
  };

  const resetCode = () => {
    setCode(initialCode);
    setOutput(null);
    setLogs([]);
    setRendering(false);
    setLoadMs(null);
  };

  const errCount = logs.filter(l => l.type === "error").length;
  const isError  = !!output?.notice || errCount > 0;
  const statusLabel = output?.notice
    ? output.notice
    : rendering
    ? "Rendering…"
    : errCount > 0
    ? `${errCount} error${errCount > 1 ? "s" : ""} in console`
    : "Rendered";

  return (
    <section className={styles.editor} aria-labelledby="html-ce-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="html-ce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>🌐 HTML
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
            dangerouslySetInnerHTML={{ __html: highlightHtml(code) }}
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
            aria-label="HTML code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 2 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>Ctrl + Enter = Run</span>
        <span className={styles.hintDivider}>|</span>
        <span>CSS + JS chalte hain, preview sandboxed hai</span>
      </div>

      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        <button
          className={`${styles.runBtn} ${rendering ? styles.runBusy : ""}`}
          onClick={runCode}
          disabled={rendering}
        >
          {rendering
            ? <><span className={styles.spinner}/> Rendering…</>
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
          className={`${styles.outputPanel} ${isError ? styles.outErr : styles.outOk}`}
          role="region"
          aria-live="polite"
        >
          <div className={styles.outputHead}>
            <div className={styles.outputLeft}>
              <span className={styles.statusDot}/>
              <span className={styles.statusLabel}>
                {isError ? "Warning" : "Success"} &mdash; {statusLabel}
              </span>
            </div>
            {(loadMs !== null || output.size) && (
              <div className={styles.stats}>
                {loadMs !== null && <span className={styles.stat}><span>⏱</span>{loadMs}ms</span>}
                {output.size && <span className={styles.stat}><span>💾</span>{output.size}</span>}
              </div>
            )}
          </div>

          {output.srcDoc && (
            <iframe
              key={runKey}
              ref={frameRef}
              title="HTML preview"
              sandbox="allow-scripts allow-forms allow-modals"
              srcDoc={output.srcDoc}
              onLoad={() => {
                setRendering(false);
                setLoadMs(Math.max(1, Math.round(performance.now() - startRef.current)));
              }}
              style={{
                width: "100%",
                height: 360,
                border: 0,
                borderRadius: 8,
                background: "#fff",
                resize: "vertical",
                overflow: "auto",
              }}
            />
          )}

          {logs.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 4,
                  fontSize: 12,
                  opacity: 0.8,
                }}
              >
                <span>Console ({logs.length})</span>
                <button className={styles.iconBtn} onClick={() => setLogs([])} title="Clear console">
                  ✕ Clear
                </button>
              </div>
              <pre className={styles.outputText}>
                {logs.map((l, i) => (
                  <span
                    key={i}
                    style={{
                      display: "block",
                      color:
                        l.type === "error" ? "#ff6b6b" : l.type === "warn" ? "#ffc27a" : undefined,
                    }}
                  >
                    {l.type === "error" ? "✖ " : l.type === "warn" ? "⚠ " : "› "}
                    {l.text}
                  </span>
                ))}
              </pre>
            </div>
          )}
        </div>
      )}

    </section>
  );
};

export default AA_HTML_Code_Editor;