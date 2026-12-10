"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
// NOTE: same CSS module reuse as the C / Java / JavaScript / Go / Kotlin / Node.js / PHP editors.
import styles from "@/app/styles/javaeditor.module.css";

// ─── In-browser runtime (no Judge0 here) ─────────────────────────────────────
// React code runs in the browser, inside a sandboxed <iframe>, using React 18 +
// Babel (JSX compiler) loaded from cdnjs. Nothing is sent to a server.
// If your site has a strict Content-Security-Policy, allow cdnjs.cloudflare.com
// for scripts and allow iframes with srcdoc.
const REACT_CDN     = "https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.development.js";
const REACT_DOM_CDN = "https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.development.js";
const BABEL_CDN     = "https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.23.9/babel.min.js";

const DEFAULT_CODE = `import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ fontFamily: "sans-serif", textAlign: "center", padding: 20 }}>
      <h1>Hello, React! ⚛️</h1>
      <p>You clicked {count} times</p>
      <button onClick={() => setCount(count + 1)}>
        Click me
      </button>
    </div>
  );
}

export default App;
`;

// ─── Types ───────────────────────────────────────────────────────────────────
interface LogLine {
  level: string;
  text: string;
}

type RunStatus = "idle" | "running" | "success" | "error";

// ─── Keywords ────────────────────────────────────────────────────────────────
const KEYWORDS = new Set([
  "async","await","break","case","catch","class","const","continue","debugger",
  "default","delete","do","else","export","extends","finally","for","function",
  "if","import","in","instanceof","let","new","of","return","static","super",
  "switch","this","throw","try","typeof","var","void","while","with","yield",
  "from","as",
]);
const LITERALS = new Set(["null","undefined","true","false","NaN","Infinity"]);
const BUILTINS = new Set([
  // React
  "React","ReactDOM","useState","useEffect","useRef","useMemo","useCallback",
  "useReducer","useContext","useLayoutEffect","useId","useTransition",
  "createContext","createRoot","createElement","Fragment","StrictMode","memo",
  "forwardRef","lazy","Suspense","children","props","key","ref","className",
  "onClick","onChange","onSubmit","style","render",
  // JS
  "console","log","error","warn","info","Math","JSON","Object","Array","String",
  "Number","Boolean","Date","Promise","Map","Set","Symbol","RegExp","Error",
  "parseInt","parseFloat","setTimeout","setInterval","clearTimeout",
  "clearInterval","document","window","map","filter","reduce","forEach","push",
  "slice","splice","join","split","includes","indexOf","find","keys","values",
  "entries","stringify","parse","toString","length",
]);

// ─── Syntax Highlighter (JS + JSX) ───────────────────────────────────────────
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
    // JSX tag start:  <Foo   </Foo   <div   <>   </>
    if (code[i] === "<") {
      const next = code[i+1] ?? "";
      const prev = code[i-1] ?? "";
      const isTag =
        next === "/" || next === ">" ||
        (/[A-Za-z]/.test(next) && !/[\w)\]]/.test(prev));
      if (isTag) {
        const slash = next === "/" ? "/" : "";
        const m = /^[A-Za-z][\w.:-]*/.exec(code.slice(i + 1 + slash.length, i + 81));
        result += `<span class="${styles.hPunct}">&lt;${slash}</span>`;
        i += 1 + slash.length;
        if (m) {
          const name = m[0];
          const cls  = /^[A-Z]/.test(name) || name.includes(".") ? styles.hCls : styles.hKw;
          result += `<span class="${cls}">${esc(name)}</span>`;
          i += name.length;
        }
        continue;
      }
    }
    // Self-closing end  />
    if (code[i] === "/" && code[i+1] === ">") {
      result += `<span class="${styles.hPunct}">/&gt;</span>`;
      i += 2; continue;
    }
    // Apostrophe inside text (Don't, It's) — not a string start
    if (code[i] === "'" && /\w/.test(code[i-1] ?? "")) {
      result += esc(code[i]);
      i++; continue;
    }
    // Strings: ", ' and template literals `
    if (code[i] === '"' || code[i] === "'" || code[i] === "`") {
      const q = code[i];
      let j = i + 1;
      while (j < code.length && code[j] !== q) {
        if (code[j] === "\\") j++;
        else if (q !== "`" && code[j] === "\n") break; // unterminated line
        j++;
      }
      j = Math.min(j + 1, code.length);
      result += `<span class="${styles.hStr}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Number
    if (/[0-9]/.test(code[i]) && (i === 0 || /\W/.test(code[i-1]))) {
      let j = i;
      while (j < code.length && /[0-9._xXbBoOa-fA-FnN]/.test(code[j])) j++;
      result += `<span class="${styles.hNum}">${esc(code.slice(i, j))}</span>`;
      i = j; continue;
    }
    // Word
    if (/[a-zA-Z_$]/.test(code[i])) {
      let j = i;
      while (j < code.length && /[\w$]/.test(code[j])) j++;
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

// ─── Preprocess: turn ES-module style code into something that runs in-browser ─
function preprocess(src: string): { code: string; name: string | null; selfRender: boolean } {
  let name: string | null = null;
  let code = src;

  // import ... from "react" / "react-dom" / "react-dom/client" → use CDN globals
  code = code.replace(
    /^[ \t]*import\s+([^;]*?)\s+from\s+["']([^"']+)["'];?[ \t]*$/gm,
    (_m: string, spec: string, mod: string) => {
      if (mod === "react" || mod === "react-dom" || mod === "react-dom/client") {
        const global = mod === "react" ? "React" : "ReactDOM";
        const named  = spec.match(/\{([^}]*)\}/);
        if (named) return `const {${named[1].replace(/\bas\b/g, ":")}} = ${global};`;
        const ns = spec.match(/^\*\s+as\s+(\w+)$/);
        if (ns) return `const ${ns[1]} = ${global};`;
        return ""; // default import: React / ReactDOM are already global
      }
      return `/* import from "${mod}" is not available in this playground */`;
    }
  );
  // side-effect imports:  import "./styles.css";
  code = code.replace(/^[ \t]*import\s+["'][^"']+["'];?[ \t]*$/gm, "");

  // export default ...
  code = code.replace(/export\s+default\s+(async\s+)?function\s*\*?\s*(\w+)/, (_m: string, a: string | undefined, n: string) => {
    name = n;
    return `${a ?? ""}function ${n}`;
  });
  code = code.replace(/export\s+default\s+class\s+(\w+)/, (_m: string, n: string) => {
    name = n;
    return `class ${n}`;
  });
  code = code.replace(/^[ \t]*export\s+default\s+(\w+)\s*;?[ \t]*$/m, (_m: string, n: string) => {
    name = n;
    return "";
  });
  if (/export\s+default\s+/.test(code)) {
    code = code.replace(/export\s+default\s+/, "const App = ");
    name = "App";
  }
  // export const X / export function X → plain declarations
  code = code.replace(/^([ \t]*)export\s+(?=(const|let|var|function|class|async)\b)/gm, "$1");

  const selfRender = /createRoot\s*\(|ReactDOM\.render\s*\(|hydrateRoot\s*\(/.test(src);
  return { code, name, selfRender };
}

// ─── Build the sandboxed page that runs the code ─────────────────────────────
function buildSrcDoc(src: string): string {
  const pre = preprocess(src);
  // "<" escaped so user code can never close our <script> tag
  const payload = JSON.stringify(pre).replace(/</g, "\\u003c");

  const bridge =
    '(function(){' +
    'var post=function(t,p){try{parent.postMessage(Object.assign({__rce:true,type:t},p||{}),"*")}catch(e){}};' +
    'var fmt=function(a){try{if(typeof a==="string")return a;' +
    'if(a instanceof Error)return a.stack||a.message;' +
    'var s=JSON.stringify(a,null,2);return s===undefined?String(a):s}catch(e){return String(a)}};' +
    '["log","info","warn","error","debug"].forEach(function(l){var o=console[l];' +
    'console[l]=function(){post("log",{level:l,text:[].slice.call(arguments).map(fmt).join(" ")});' +
    'if(o)o.apply(console,arguments)}});' +
    'window.addEventListener("error",function(e){post("error",{text:e.message})});' +
    'window.addEventListener("unhandledrejection",function(e){post("error",{text:"Unhandled promise rejection: "+fmt(e.reason)})});' +
    'window.__rcePost=post;' +
    '})();';

  const runner =
    'var P=' + payload + ';' +
    'try{' +
    'if(!window.React||!window.ReactDOM||!window.Babel)throw new Error("Could not load React from the CDN. Check your internet connection.");' +
    'var out=Babel.transform(P.code,{presets:["react"]}).code;' +
    'var pick=P.name||"App";' +
    'var Comp=new Function(out+"\\n;return (typeof "+pick+"!==\\"undefined\\"?"+pick+":null);")();' +
    'if(!P.selfRender){' +
    'if(Comp){ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(Comp));}' +
    'else{console.warn("No component found. Use export default, or name your component App.");}' +
    '}' +
    '}catch(e){window.__rcePost("error",{text:(e&&e.message)||String(e)});}' +
    'setTimeout(function(){window.__rcePost("done")},80);';

  return (
    "<!DOCTYPE html><html><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<style>body{margin:0;padding:12px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;background:#fff}</style>" +
    "<script src=\"" + REACT_CDN + "\"><\/script>" +
    "<script src=\"" + REACT_DOM_CDN + "\"><\/script>" +
    "<script src=\"" + BABEL_CDN + "\"><\/script>" +
    "</head><body><div id=\"root\"></div>" +
    "<script>" + bridge + "<\/script>" +
    "<script>" + runner + "<\/script>" +
    "</body></html>"
  );
}

// ─── Component ───────────────────────────────────────────────────────────────
const AA_React_Code_Editor = ({ initialCode = DEFAULT_CODE }: { initialCode?: string }) => {
  const [code,     setCode]     = useState<string>(initialCode);
  const [srcDoc,   setSrcDoc]   = useState<string | null>(null);
  const [runId,    setRunId]    = useState<number>(0);
  const [logs,     setLogs]     = useState<LogLine[]>([]);
  const [runError, setRunError] = useState<string | null>(null);
  const [time,     setTime]     = useState<string | null>(null);
  const [status,   setStatus]   = useState<RunStatus>("idle");
  const [copied,   setCopied]   = useState<boolean>(false);

  const taRef     = useRef<HTMLTextAreaElement>(null);
  const hlRef     = useRef<HTMLDivElement>(null);
  const lnRef     = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const startRef  = useRef<number>(0);
  const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lineCount = code.split("\n").length;

  const clearTimer = () => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  };

  // ── Messages coming from the sandboxed iframe ──
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      const d = e.data;
      if (!d || d.__rce !== true) return;

      if (d.type === "log") {
        setLogs(prev => [...prev, { level: String(d.level), text: String(d.text) }]);
      } else if (d.type === "error") {
        setRunError(String(d.text));
        setStatus("error");
        clearTimer();
      } else if (d.type === "done") {
        clearTimer();
        setTime(`${((performance.now() - startRef.current) / 1000).toFixed(2)}s`);
        setStatus(s => (s === "error" ? "error" : "success"));
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimer();
    };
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
  const runCode = () => {
    setLogs([]);
    setRunError(null);
    setTime(null);
    setStatus("running");
    startRef.current = performance.now();
    setSrcDoc(buildSrcDoc(code));
    setRunId(n => n + 1); // new key → fresh iframe every run

    // Safety net: if the page never reports back (e.g. CDN blocked)
    clearTimer();
    timerRef.current = setTimeout(() => {
      setRunError("Timed out. Check your internet connection and try again.");
      setStatus("error");
    }, 15000);
  };

  const resetCode = () => {
    clearTimer();
    setCode(initialCode);
    setSrcDoc(null);
    setLogs([]);
    setRunError(null);
    setTime(null);
    setStatus("idle");
  };

  const isError = status === "error";
  const statusText =
    status === "running" ? "Rendering…" :
    isError              ? "Runtime Error" :
                           "Rendered";

  const consoleText = [
    ...logs.map(l =>
      l.level === "error" ? `✖ ${l.text}` :
      l.level === "warn"  ? `⚠ ${l.text}` :
      l.text
    ),
    ...(runError ? [`✖ ${runError}`] : []),
  ].join("\n");

  return (
    <section className={styles.editor} aria-labelledby="rce-heading">

      {/* ── Title bar ── */}
      <div className={styles.titleBar}>
        <div className={styles.dots}>
          <span className={styles.dot} data-c="r"/>
          <span className={styles.dot} data-c="y"/>
          <span className={styles.dot} data-c="g"/>
        </div>
        <h2 className={styles.titleText} id="rce-heading">
          Live Code Editor
        </h2>
        <div className={styles.titleRight}>
          <span className={styles.langPill}>
            <span className={styles.langPulse}/>⚛️ React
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
            aria-label="React code editor"
          />
        </div>
      </div>

      {/* ── Hint ── */}
      <div className={styles.hintBar}>
        <span>⌨ Tab = 2 spaces</span>
        <span className={styles.hintDivider}>|</span>
        <span>React 18 • Runs in your browser</span>
      </div>

      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        <button
          className={`${styles.runBtn} ${status === "running" ? styles.runBusy : ""}`}
          onClick={runCode}
          disabled={status === "running"}
        >
          {status === "running"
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

      {/* ── Output: live preview + console ── */}
      {srcDoc !== null && (
        <div
          className={`${styles.outputPanel} ${isError ? styles.outErr : styles.outOk}`}
          role="region"
          aria-live="polite"
        >
          <div className={styles.outputHead}>
            <div className={styles.outputLeft}>
              <span className={styles.statusDot}/>
              <span className={styles.statusLabel}>
                {isError ? "Error" : "Success"} &mdash; {statusText}
              </span>
            </div>
            {time && (
              <div className={styles.stats}>
                <span className={styles.stat}><span>⏱</span>{time}</span>
              </div>
            )}
          </div>

          {/* Live preview */}
          <iframe
            key={runId}
            ref={iframeRef}
            title="React preview"
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            style={{
              width: "100%",
              height: 280,
              border: 0,
              borderRadius: 8,
              background: "#fff",
              display: "block",
            }}
          />

          {/* Console */}
          {consoleText && (
            <>
              <div className={styles.hintBar}><span>Console</span></div>
              <pre className={styles.outputText}>{consoleText}</pre>
            </>
          )}
        </div>
      )}

    </section>
  );
};

export default AA_React_Code_Editor;