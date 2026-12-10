"use client";
/**
 * React.js Online Compiler – single file, paste-and-run.
 *
 * Setup (sirf ek baar):
 *   npm i @monaco-editor/react
 *
 * Paste this file as:  app/react-compiler/page.tsx   (Next.js App Router)
 * Kuch aur file, API route ya Judge0 ki zarurat nahi hai. Sab browser me chalta hai.
 *
 * Kaise chalta hai: JSX ko browser me hi Babel (standalone) se compile karke
 * sandboxed <iframe> me React ke saath chalaya jata hai. React, ReactDOM aur Babel
 * unpkg CDN se pinned version par load hote hain (pehli baar ke baad cache ho jate hain).
 *
 * Do tabs hain: App.jsx aur style.css. Sirf "react" aur "react-dom" import chalte hain.
 * Dusre npm packages (axios, react-router...) is compiler me available nahi hain.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

/* ───────────── CDN (pinned versions) ───────────── */
const REACT_URL = "https://unpkg.com/react@18.3.1/umd/react.development.js";
const REACT_DOM_URL = "https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js";
const BABEL_URL = "https://unpkg.com/@babel/standalone@7.26.4/babel.min.js";

/* ───────────── Types ───────────── */
type LogItem = { type: "log" | "info" | "warn" | "error"; text: string };
type Example = { jsx: string; css: string };
type FileKey = "jsx" | "css";

/* ───────────── Console hook (iframe ke andar inject hota hai) ───────────── */
const HOOK = `<script>(function(){var s=function(a){try{if(typeof a==='string')return a;if(a instanceof Error)return a.stack||a.message;var j=JSON.stringify(a,null,2);return j===undefined?String(a):j}catch(e){return String(a)}};var p=function(t,args){try{parent.postMessage({__cc:1,type:t,text:Array.prototype.map.call(args,s).join(' ')},'*')}catch(e){}};['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){p(k,arguments);o.apply(console,arguments)}});window.addEventListener('error',function(e){p('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')])});window.addEventListener('unhandledrejection',function(e){p('error',['Unhandled promise rejection: '+s(e.reason)])})})();<\/script>`;

// Babel se compile karke script chalata hai. Error aaye to preview me bhi dikhata hai.
const BOOT = `(function(){var root=document.getElementById("root");function fail(m){console.error(m);var p=document.createElement("pre");p.style.cssText="color:#b91c1c;background:#fef2f2;padding:12px;margin:0;white-space:pre-wrap;font:13px/1.5 monospace";p.textContent=m;root.innerHTML="";root.appendChild(p)}if(!window.React||!window.ReactDOM||!window.Babel){fail("React ya Babel load nahi ho paya. Internet check karo.");return}try{var out=Babel.transform(window.__SRC,{presets:["react"],sourceType:"script"}).code;var s=document.createElement("script");s.text=out;document.body.appendChild(s)}catch(e){fail(e.message||String(e))}})();`;

/* ───────────── Source preparation ───────────── */
// import/export ko browser-friendly banata hai. Line numbers wahi rehte hain,
// taaki Babel ke error me line number user ke code se match kare.
function prepareSource(code: string) {
  let mount = "App";
  const pad = (s: string) => "\n".repeat((s.match(/\n/g) || []).length);

  // import ... from "module"
  let src = code.replace(
    /^[ \t]*import\s+([\s\S]*?)\s+from\s+["']([^"']+)["'];?[ \t]*$/gm,
    (m, spec: string, mod: string) => {
      if (mod === "react" || mod === "react-dom" || mod === "react-dom/client") {
        const g = mod === "react" ? "React" : "ReactDOM";
        const brace = spec.match(/\{([\s\S]*)\}/);
        const names = brace ? brace[1].replace(/\s+as\s+/g, ": ").replace(/\s+/g, " ").trim() : "";
        const defName = spec
          .replace(/\{[\s\S]*\}/, "")
          .replace(/,/g, "")
          .replace(/^\s*\*\s+as\s+/, "")
          .trim();
        let out = "";
        if (defName && defName !== g) out += "const " + defName + " = " + g + ";";
        if (names) out += "const { " + names + " } = " + g + ";";
        return out + pad(m);
      }
      return (
        "console.warn(" +
        JSON.stringify("Unsupported import removed: " + mod + " (sirf react aur react-dom chalte hain)") +
        ");" +
        pad(m)
      );
    }
  );

  // import "./style.css"; jaise side-effect imports
  src = src.replace(/^[ \t]*import\s+["'][^"']+["'];?[ \t]*$/gm, "");

  // export default function App / class App
  src = src.replace(/export\s+default\s+(function|class)\s+([A-Za-z_$][\w$]*)/, (_m, kind: string, name: string) => {
    mount = name;
    return kind + " " + name;
  });
  // export default App;
  src = src.replace(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;?[ \t]*$/m, (m, name: string) => {
    if (name === "function" || name === "class" || name === "async") return m;
    mount = name;
    return "";
  });
  // export default () => ... / export default memo(...) wagairah
  if (/export\s+default\s/.test(src)) {
    src = src.replace(/export\s+default\s+/, "const __Default = ");
    mount = "__Default";
  }
  // export const x = ...
  src = src.replace(/^[ \t]*export\s+(?=(const|let|var|function|class|async)\b)/gm, "");

  // Agar user ne khud render() nahi likha, to hum mount karte hain
  if (!/\.render\s*\(/.test(src)) {
    src +=
      "\n;(function(){" +
      'if(typeof ' + mount + '==="undefined"){console.error("Component \'' + mount + '\' nahi mila. \'export default App\' ya \'function App()\' likho.");return}' +
      "var EB=class extends React.Component{constructor(p){super(p);this.state={e:null}}static getDerivedStateFromError(e){return{e:e}}componentDidCatch(e){console.error(e&&e.message?e.message:String(e))}render(){return this.state.e?React.createElement('pre',{style:{color:'#b91c1c',background:'#fef2f2',padding:12,margin:0,whiteSpace:'pre-wrap',font:'13px/1.5 monospace'}},String(this.state.e)):this.props.children}};" +
      "ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(EB,null,React.createElement(" + mount + ")));" +
      "})();";
  }
  return src;
}

function buildDoc(jsx: string, css: string, withHook: boolean) {
  const payload = JSON.stringify(prepareSource(jsx))
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return (
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<base target="_blank">' +
    (withHook ? HOOK : "") +
    "<style>body{margin:0;font-family:system-ui,sans-serif}\n" +
    css +
    "\n</style></head><body><div id=\"root\"></div>" +
    '<script src="' + REACT_URL + '"><\/script>' +
    '<script src="' + REACT_DOM_URL + '"><\/script>' +
    '<script src="' + BABEL_URL + '"><\/script>' +
    "<script>window.__SRC=" + payload + ";<\/script>" +
    "<script>" + BOOT + "<\/script>" +
    "</body></html>"
  );
}

/* ───────────── Examples ───────────── */
const TEMPLATES: Record<string, Example> = {
  "Hello React": {
    jsx: `function App() {
  const name = "React";

  return (
    <div className="box">
      <h1>Hello, {name}!</h1>
      <p>2 + 3 = {2 + 3}</p>
    </div>
  );
}

export default App;
`,
    css: `.box {
  max-width: 420px;
  margin: 40px auto;
  padding: 24px;
  border-radius: 14px;
  text-align: center;
  background: #f1f5f9;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

h1 { color: #0ea5e9; margin: 0 0 8px; }
`,
  },
  "Counter (useState)": {
    jsx: `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="counter">
      <h1>Count: {count}</h1>
      <button onClick={() => setCount(count - 1)}>-</button>
      <button onClick={() => setCount(0)}>Reset</button>
      <button onClick={() => setCount(count + 1)}>+</button>
    </div>
  );
}
`,
    css: `.counter {
  text-align: center;
  padding-top: 60px;
}

button {
  font-size: 20px;
  padding: 8px 20px;
  margin: 0 6px;
  border: 0;
  border-radius: 8px;
  color: #fff;
  background: #6366f1;
  cursor: pointer;
}

button:hover { background: #4f46e5; }
`,
  },
  "Todo List": {
    jsx: `import { useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState([
    { id: 1, title: "Learn React", done: true },
    { id: 2, title: "Build a project", done: false },
  ]);

  function addTodo(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setTodos([...todos, { id: Date.now(), title: text.trim(), done: false }]);
    setText("");
  }

  function toggle(id) {
    setTodos(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function remove(id) {
    setTodos(todos.filter((t) => t.id !== id));
  }

  const left = todos.filter((t) => !t.done).length;

  return (
    <div className="todo">
      <h2>Todo List</h2>
      <form onSubmit={addTodo}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New task..." />
        <button>Add</button>
      </form>
      <ul>
        {todos.map((t) => (
          <li key={t.id} className={t.done ? "done" : ""}>
            <span onClick={() => toggle(t.id)}>{t.title}</span>
            <button className="x" onClick={() => remove(t.id)}>x</button>
          </li>
        ))}
      </ul>
      <p className="left">{left} task(s) left</p>
    </div>
  );
}
`,
    css: `.todo { max-width: 360px; margin: 30px auto; padding: 20px; border-radius: 14px; background: #fff; box-shadow: 0 8px 24px rgba(0,0,0,.12); }
form { display: flex; gap: 8px; }
input { flex: 1; padding: 9px; border: 1px solid #d1d5db; border-radius: 8px; }
button { padding: 9px 14px; border: 0; border-radius: 8px; color: #fff; background: #16a34a; cursor: pointer; }
ul { list-style: none; padding: 0; margin: 14px 0; }
li { display: flex; justify-content: space-between; align-items: center; padding: 8px 4px; border-bottom: 1px solid #eee; }
li span { cursor: pointer; flex: 1; }
li.done span { text-decoration: line-through; color: #9ca3af; }
.x { background: #ef4444; padding: 3px 9px; }
.left { margin: 0; color: #6b7280; font-size: 14px; }
`,
  },
  "useEffect Timer": {
    jsx: `import { useState, useEffect } from "react";

export default function App() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    console.log("Timer started");
    return () => {
      clearInterval(id);
      console.log("Timer cleaned up");
    };
  }, [running]);

  return (
    <div className="timer">
      <h1>{seconds}s</h1>
      <button onClick={() => setRunning(!running)}>{running ? "Pause" : "Resume"}</button>
      <button onClick={() => setSeconds(0)}>Reset</button>
    </div>
  );
}
`,
    css: `.timer { text-align: center; padding-top: 60px; }
h1 { font-size: 64px; margin: 0 0 20px; color: #0f172a; }
button { font-size: 16px; padding: 9px 20px; margin: 0 6px; border: 0; border-radius: 8px; color: #fff; background: #0ea5e9; cursor: pointer; }
`,
  },
  "Props & Components": {
    jsx: `function Avatar({ letter, color }) {
  return <div className="avatar" style={{ background: color }}>{letter}</div>;
}

function UserCard({ name, role, skills }) {
  return (
    <div className="card">
      <Avatar letter={name[0]} color="#6366f1" />
      <h3>{name}</h3>
      <p>{role}</p>
      <div className="tags">
        {skills.map((s) => <span key={s} className="tag">{s}</span>)}
      </div>
    </div>
  );
}

export default function App() {
  const users = [
    { name: "Ashish", role: "Developer", skills: ["React", "Next.js"] },
    { name: "Pooja", role: "Designer", skills: ["Figma", "CSS"] },
    { name: "Rahul", role: "Backend", skills: ["Node", "SQL", "Docker"] },
  ];

  return (
    <div className="grid">
      {users.map((u) => <UserCard key={u.name} {...u} />)}
    </div>
  );
}
`,
    css: `.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; padding: 20px; }
.card { padding: 18px; border-radius: 14px; text-align: center; background: #fff; box-shadow: 0 6px 18px rgba(0,0,0,.1); }
.card h3 { margin: 10px 0 2px; }
.card p { margin: 0 0 10px; color: #6b7280; }
.avatar { width: 56px; height: 56px; margin: 0 auto; border-radius: 50%; display: grid; place-items: center; font-size: 24px; font-weight: 700; color: #fff; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.tag { font-size: 12px; padding: 3px 9px; border-radius: 999px; background: #e0e7ff; color: #3730a3; }
`,
  },
  "Controlled Form": {
    jsx: `import { useState } from "react";

export default function App() {
  const [form, setForm] = useState({ name: "", email: "", course: "React" });
  const [saved, setSaved] = useState(null);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    console.log("Submitted:", form);
    setSaved(form);
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>Register</h2>
      <label>Name</label>
      <input name="name" value={form.name} onChange={handleChange} required />
      <label>Email</label>
      <input name="email" type="email" value={form.email} onChange={handleChange} required />
      <label>Course</label>
      <select name="course" value={form.course} onChange={handleChange}>
        <option>React</option>
        <option>Node.js</option>
        <option>SQL</option>
      </select>
      <button>Submit</button>
      {saved && <p className="ok">Welcome {saved.name}! Course: {saved.course}</p>}
    </form>
  );
}
`,
    css: `.form { max-width: 320px; margin: 30px auto; padding: 24px; border-radius: 14px; background: #fff; box-shadow: 0 8px 24px rgba(0,0,0,.12); }
label { display: block; font-size: 14px; margin: 12px 0 4px; }
input, select { width: 100%; padding: 9px; border: 1px solid #d1d5db; border-radius: 8px; box-sizing: border-box; }
button { margin-top: 18px; width: 100%; padding: 10px; border: 0; border-radius: 8px; color: #fff; background: #2563eb; font-size: 15px; cursor: pointer; }
.ok { margin: 14px 0 0; color: #15803d; }
`,
  },
};

const STORE_JSX = "react-compiler:jsx";
const STORE_CSS = "react-compiler:css";
const STORE_AUTO = "react-compiler:auto";

/* ───────────── Monaco theme + JSX support ───────────── */
function setupMonaco(monaco: Monaco) {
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
      { token: "regexp", foreground: "FFC27A" },
      { token: "tag", foreground: "FF9A5C" },
      { token: "attribute.name", foreground: "9DB4FF" },
      { token: "attribute.value", foreground: "7EE0C3" },
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editorLineNumber.foreground": "#444b73",
      "editorLineNumber.activeForeground": "#aab2e0",
      "editor.lineHighlightBackground": "#151a30",
      "editor.selectionBackground": "#2c356b99",
      "editorCursor.foreground": "#c084fc",
      "editorIndentGuide.background1": "#1d2340",
      "editorWidget.background": "#151a30",
      "scrollbarSlider.background": "#2a315566",
    },
  });

  // JSX ko editor me samjhao, aur "React/module not found" jaise galat errors band karo
  const js = monaco.languages.typescript.javascriptDefaults;
  js.setCompilerOptions({
    jsx: monaco.languages.typescript.JsxEmit.React,
    allowNonTsExtensions: true,
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    allowJs: true,
  });
  js.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false });
}

/* ───────────── Component ───────────── */
export default function Page() {
  const [jsx, setJsx] = useState<string>(TEMPLATES["Hello React"].jsx);
  const [css, setCss] = useState<string>(TEMPLATES["Hello React"].css);
  const [file, setFile] = useState<FileKey>("jsx");
  const [doc, setDoc] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [auto, setAuto] = useState(true);
  const [fontSize, setFontSize] = useState(15);
  const [pane, setPane] = useState<"code" | "output" | "console">("code");
  const [side, setSide] = useState<"output" | "console">("output");
  const [split, setSplit] = useState(52);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [isFull, setIsFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [navH, setNavH] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const runRef = useRef<() => void>(() => {});

  useEffect(() => {
    try {
      const j = localStorage.getItem(STORE_JSX);
      const c = localStorage.getItem(STORE_CSS);
      const a = localStorage.getItem(STORE_AUTO);
      if (j !== null) setJsx(j);
      if (c !== null) setCss(c);
      if (a !== null) setAuto(a === "1");
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_JSX, jsx);
      localStorage.setItem(STORE_CSS, css);
      localStorage.setItem(STORE_AUTO, auto ? "1" : "0");
    } catch {}
  }, [jsx, css, auto, loaded]);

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

  // iframe se aane wale console messages
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data;
      if (!d || d.__cc !== 1) return;
      setLogs((prev) => [...prev.slice(-199), { type: d.type, text: String(d.text) }]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const render = useCallback(() => {
    if (!jsx.trim()) {
      setLogs([]);
      setDoc(null);
      return;
    }
    setLogs([]);
    setDoc(buildDoc(jsx, css, true));
    setRunId((n) => n + 1);
  }, [jsx, css]);

  const run = useCallback(() => {
    render();
    setPane("output");
    setSide("output");
  }, [render]);

  runRef.current = run;

  // Auto-run: code badalne ke 700ms baad preview refresh
  useEffect(() => {
    if (!loaded || !auto) return;
    const t = setTimeout(render, 700);
    return () => clearTimeout(t);
  }, [jsx, css, auto, loaded, render]);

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
    setJsx(t.jsx);
    setCss(t.css);
    setFile("jsx");
  };

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  // Ek standalone index.html download karo (console hook ke bina)
  const download = () => {
    const url = URL.createObjectURL(new Blob([buildDoc(jsx, css, false)], { type: "text/html" }));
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

  const errCount = logs.filter((l) => l.type === "error").length;
  const tone = !doc ? "idle" : errCount > 0 ? "bad" : "ok";
  const statusText = !doc
    ? "Ready"
    : errCount > 0
    ? `${errCount} error${errCount > 1 ? "s" : ""}`
    : "Rendered";

  return (
    <div className="cc" style={{ ["--nav-h" as string]: `${navH}px` }}>
      <style>{CSS_STYLES}</style>

      <div className="app">
        {/* Top bar */}
        <header className="bar">
          <div className="brand">
            <span className="logo" aria-hidden>R</span>
            <div className="brand-text">
              <strong>React Compiler</strong>
              <span>React 18 · JSX · live</span>
            </div>
          </div>

          <div className="file-chip">App.jsx</div>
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
              <button role="tab" aria-selected={file === "jsx"} onClick={() => setFile("jsx")}>App.jsx</button>
              <button role="tab" aria-selected={file === "css"} onClick={() => setFile("css")}>style.css</button>
            </div>
            <div className="editor-wrap">
              <Editor
                height="100%"
                path={file === "jsx" ? "App.jsx" : "style.css"}
                language={file === "jsx" ? "javascript" : "css"}
                value={file === "jsx" ? jsx : css}
                onChange={(v) => (file === "jsx" ? setJsx(v ?? "") : setCss(v ?? ""))}
                beforeMount={setupMonaco}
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

          <aside className="side" data-side={side}>
            <div className="side-tabs desktop-only" role="tablist">
              <button role="tab" aria-selected={side === "output"} onClick={() => setSide("output")}>Preview</button>
              <button role="tab" aria-selected={side === "console"} onClick={() => setSide("console")}>
                Console{logs.length > 0 && <span className={`badge ${errCount ? "badge-err" : ""}`}>{logs.length}</span>}
              </button>
            </div>

            <section className="panel preview-panel" aria-label="Live preview">
              <div className="panel-title mobile-only">Preview</div>
              {doc ? (
                <iframe
                  key={runId}
                  ref={frameRef}
                  title="Preview"
                  className="frame"
                  sandbox="allow-scripts allow-modals allow-forms allow-popups"
                  srcDoc={doc}
                />
              ) : (
                <div className="empty">
                  <div className="empty-mark">{"<App />"}</div>
                  <p>Click Run or press <b>Ctrl + Enter</b> to see your component here. With Auto-run on, it updates as you type.</p>
                  <p className="hint">Sirf react aur react-dom import chalte hain. Component ka naam App rakho ya export default karo.</p>
                </div>
              )}
            </section>

            <section className="panel console-panel" aria-label="Console" aria-live="polite">
              <div className="panel-title mobile-only">Console</div>
              <div className="out-scroll">
                {logs.length === 0 ? (
                  <div className="empty">
                    <p>Your <b>console.log()</b> output and errors will appear here.</p>
                  </div>
                ) : (
                  <>
                    <button className="clear-btn" onClick={() => setLogs([])}>Clear</button>
                    {logs.map((l, i) => (
                      <pre key={i} className={`log log-${l.type}`}>{l.text}</pre>
                    ))}
                  </>
                )}
              </div>
            </section>
          </aside>
        </main>

        {/* Mobile tabs */}
        <nav className="mtabs" aria-label="Panels">
          {([["code", "Code"], ["output", "Preview"], ["console", "Console"]] as const).map(([k, label]) => (
            <button
              key={k}
              aria-current={pane === k}
              onClick={() => {
                setPane(k);
                if (k !== "code") setSide(k);
              }}
            >
              {label}
              {k === "console" && logs.length > 0 && <span className={`badge ${errCount ? "badge-err" : ""}`}>{logs.length}</span>}
            </button>
          ))}
        </nav>

        {/* Status bar */}
        <footer className="status">
          <span className={`dot ${tone}`} aria-hidden />
          <span className="status-text">{statusText}</span>
          <span className="bar-spacer" />
          {logs.length > 0 && <span className="meta">{logs.length} log{logs.length > 1 ? "s" : ""}</span>}
          <span className="meta hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
          <span className="meta hide-sm">{file === "jsx" ? "JSX" : "CSS"} · UTF-8</span>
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
  --text: #dfe3f7; --muted: #7d86ad; --accent: #c084fc; --accent-2: #7ee0c3;
  --warn: #ffc27a; --danger: #ff6b6b; --radius: 12px;
  --ui: 'Space Grotesk', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
  position: relative; width: 100%;
  height: calc(100dvh - var(--nav-h, 0px));
  font-family: var(--ui); color: var(--text); color-scheme: dark;
  background:
    radial-gradient(1200px 600px at 10% -10%, #1a1f45 0%, transparent 60%),
    radial-gradient(900px 500px at 110% 110%, #2e1450 0%, transparent 55%),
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
  font-family: var(--mono); font-weight: 800; font-size: 18px; color: #230a3a;
  background: linear-gradient(135deg, #e3c4ff, #a855f7); box-shadow: 0 0 22px #a855f755;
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
  font-weight: 700; font-size: 14px; color: #230a3a;
  background: linear-gradient(135deg, #e3c4ff, #a855f7);
  box-shadow: 0 6px 22px #a855f744, inset 0 1px 0 #ffffff66;
  transition: transform .12s ease, box-shadow .2s ease, filter .2s;
}
.cc .run:hover { transform: translateY(-1px); box-shadow: 0 10px 28px #a855f766, inset 0 1px 0 #ffffff66; }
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
.cc .side-tabs button { padding: 6px 16px; border-radius: 7px; font-size: 13px; color: var(--muted); display: inline-flex; align-items: center; gap: 7px; }
.cc .side-tabs button[aria-selected="true"] { background: #232a52; color: var(--text); }
.cc .side .preview-panel, .cc .side .console-panel { grid-row: 2; grid-column: 1; }
.cc .side[data-side="output"] .console-panel { display: none; }
.cc .side[data-side="console"] .preview-panel { display: none; }

.cc .badge {
  font-family: var(--mono); font-size: 10.5px; line-height: 1; padding: 3px 6px; border-radius: 999px;
  background: #2c356b; color: #dfe3f7;
}
.cc .badge-err { background: #7a2530; color: #ffd5d5; }

.cc .panel-title { padding: 10px 14px 0; font-size: 12px; color: var(--muted); }
.cc .preview-panel { display: flex; flex-direction: column; background: #fff; }
.cc .preview-panel .panel-title { background: var(--surface); padding-bottom: 8px; }
.cc .preview-panel .empty { background: var(--surface); flex: 1; }
.cc .frame { flex: 1; width: 100%; height: 100%; border: 0; background: #fff; display: block; }

.cc .console-panel { display: flex; flex-direction: column; }
.cc .out-scroll { flex: 1; overflow: auto; padding: 12px 14px; position: relative; }
.cc .clear-btn {
  position: sticky; top: 0; float: right; z-index: 1; font-size: 12px; padding: 4px 10px; border-radius: 7px;
  background: var(--raised); border: 1px solid var(--line); color: #c9d0f0;
}
.cc .clear-btn:hover { background: #1b2140; }
.cc .log {
  font-family: var(--mono); font-size: 13.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word;
  margin: 0; padding: 6px 4px; border-bottom: 1px solid #1a2040; color: var(--text);
}
.cc .log-info { color: #9db4ff; }
.cc .log-warn { color: var(--warn); }
.cc .log-error { color: #ff9a9a; }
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
  .cc .main[data-pane="output"] .side, .cc .main[data-pane="console"] .side { display: grid; }
  .cc .side { grid-template-rows: minmax(0, 1fr); }
  .cc .side .preview-panel, .cc .side .console-panel { grid-row: 1; grid-column: 1; }
  .cc .main[data-pane="output"] .side .console-panel { display: none; }
  .cc .main[data-pane="output"] .side .preview-panel { display: flex; }
  .cc .main[data-pane="console"] .side .preview-panel { display: none; }
  .cc .main[data-pane="console"] .side .console-panel { display: flex; }
  .cc .mtabs {
    flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;
    background: var(--raised); border: 1px solid var(--line); border-radius: 12px;
  }
  .cc .mtabs button { padding: 10px 0; border-radius: 9px; font-size: 14px; color: var(--muted); display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
  .cc .mtabs button[aria-current="true"] { background: #262d58; color: var(--text); }
  .cc .run { padding: 10px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .cc * { animation-duration: .01ms !important; transition: none !important; }
}
`;