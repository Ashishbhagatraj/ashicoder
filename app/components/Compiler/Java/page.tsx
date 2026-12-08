"use client";
// Java Compiler. Path: app/compiler/java/page.tsx   |   npm i @monaco-editor/react
import { useCallback, useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";

const JUDGE0_URL = "https://ce.judge0.com";
const JAVA_LANGUAGE_ID = 62; // 62 = OpenJDK 13, 91 = JDK 17
const STORE_CODE = "java-compiler:code";
const STORE_STDIN = "java-compiler:stdin";

type RunResult = {
  error?: string; stdout?: string; stderr?: string; compileOutput?: string; message?: string;
  statusId?: number; status?: string; time?: string | null; memory?: number | null;
};

const TEMPLATES: Record<string, string> = {
  "Hello World": `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
`,
  "Input / Sum": `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int a = sc.nextInt();
        int b = sc.nextInt();
        System.out.println("Sum = " + (a + b));
    }
}
`,
  "Class / Object": `public class Main {
    static class Student {
        String name;
        Student(String name) { this.name = name; }
        void greet() { System.out.println("Hello, " + name); }
    }

    public static void main(String[] args) {
        new Student("Rahul").greet();
    }
}
`,
  "Array Sort": `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] arr = {64, 34, 25, 12, 22, 11, 90};
        Arrays.sort(arr);
        System.out.println(Arrays.toString(arr));
    }
}
`,
};

function defineTheme(monaco: Monaco) {
  monaco.editor.defineTheme("midnight-ink", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6B7399", fontStyle: "italic" },
      { token: "keyword", foreground: "FF7A9C" },
      { token: "string", foreground: "7EE0C3" },
      { token: "number", foreground: "FFC27A" },
    ],
    colors: {
      "editor.background": "#0d1020",
      "editor.foreground": "#dfe3f7",
      "editor.lineHighlightBackground": "#151a30",
      "editorCursor.foreground": "#ff7a9c",
    },
  });
}

export default function JavaCompilerPage() {
  const [code, setCode] = useState(TEMPLATES["Hello World"]);
  const [stdin, setStdin] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [fontSize, setFontSize] = useState(15);
  const [pane, setPane] = useState<"code" | "input" | "output">("code");
  const [side, setSide] = useState<"input" | "output">("output");
  const [split, setSplit] = useState(58);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [loaded, setLoaded] = useState(false);
  const [navH, setNavH] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const runRef = useRef<() => void>(() => {});

  useEffect(() => {
    try {
      const c = localStorage.getItem(STORE_CODE);
      const i = localStorage.getItem(STORE_STDIN);
      if (c) setCode(c);
      if (i) setStdin(i);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE_CODE, code);
      localStorage.setItem(STORE_STDIN, stdin);
    } catch {}
  }, [code, stdin, loaded]);

  // Navbar ke niche fit karne ke liye uski height
  useEffect(() => {
    const nav = document.querySelector("nav.navbar");
    if (!nav) return;
    const measure = () => setNavH(Math.max(0, Math.ceil(nav.getBoundingClientRect().bottom)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);

  const run = useCallback(async () => {
    if (running) return;
    setPane("output");
    setSide("output");
    if (!code.trim()) return setResult({ error: "Code khali hai." });
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch(`${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_code: code, language_id: JAVA_LANGUAGE_ID, stdin,
          cpu_time_limit: 5, memory_limit: 256000,
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        setResult({ error: `Compiler service error (${res.status}). ${t.slice(0, 200)}` });
      } else {
        const d = await res.json();
        setResult({
          stdout: d.stdout || "", stderr: d.stderr || "",
          compileOutput: d.compile_output || "", message: d.message || "",
          statusId: d.status?.id, status: d.status?.description || "Unknown",
          time: d.time, memory: d.memory,
        });
      }
    } catch {
      setResult({ error: "Compiler se connect nahi ho paya. Internet check karo." });
    } finally {
      setRunning(false);
    }
  }, [code, stdin, running]);

  runRef.current = run;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Editor ke andar Monaco khud handle karta hai
      if ((e.target as HTMLElement).closest(".monaco-editor")) return;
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
    const rect = mainRef.current?.getBoundingClientRect();
    if (!rect) return;
    const move = (ev: PointerEvent) =>
      setSplit(Math.min(80, Math.max(30, ((ev.clientX - rect.left) / rect.width) * 100)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onMount: OnMount = (editor, monaco) => {
    editor.onDidChangeCursorPosition((e) =>
      setCursor({ ln: e.position.lineNumber, col: e.position.column })
    );
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  };

  const ok = !!result && !result.error && result.statusId === 3;
  const tone = running ? "busy" : !result ? "idle" : ok ? "ok" : "bad";
  const statusText = running ? "Compiling and running" : !result ? "Ready"
    : result.error ? "Request failed" : result.status;

  return (
    <div className="cc" style={{ height: `calc(100dvh - ${navH}px)` }}>
      <style>{CSS}</style>

      <header className="box bar">
        <span className="logo" aria-hidden>Java</span>
        <strong className="hide-sm">Java Compiler</strong>
        <span className="chip hide-sm">Main.java</span>
        <span className="spacer" />
        <select className="chip" aria-label="Load example" value=""
          onChange={(e) => e.target.value && setCode(TEMPLATES[e.target.value])}>
          <option value="">Examples</option>
          {Object.keys(TEMPLATES).map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <button className="chip" onClick={() => setFontSize((s) => Math.max(11, s - 1))} aria-label="Smaller text">A−</button>
        <button className="chip" onClick={() => setFontSize((s) => Math.min(26, s + 1))} aria-label="Larger text">A+</button>
        <button className="chip hide-sm" onClick={toggleFull} aria-label="Toggle full screen">⛶</button>
        <button className="run" onClick={run} disabled={running}>{running ? "Running…" : "▶ Run"}</button>
      </header>

      <main className="main" ref={mainRef} data-pane={pane}
        style={{ ["--split" as string]: `${split}%` }}>
        <section className="box editor" aria-label="Code editor">
          <Editor height="100%" defaultLanguage="java" theme="midnight-ink" value={code}
            onChange={(v) => setCode(v ?? "")} beforeMount={defineTheme} onMount={onMount}
            options={{
              fontSize, minimap: { enabled: false }, automaticLayout: true,
              scrollBeyondLastLine: false, padding: { top: 16 }, tabSize: 4, wordWrap: "on",
            }} />
        </section>

        <div className="gutter" onPointerDown={startDrag} role="separator" />

        <aside className="side">
          <div className="tabs hide-sm">
            <button aria-current={side === "output"} onClick={() => setSide("output")}>Output</button>
            <button aria-current={side === "input"} onClick={() => setSide("input")}>Input</button>
          </div>
          <div className="box io" data-side={side}>
            <textarea className="input" value={stdin} spellCheck={false} aria-label="Program input"
              onChange={(e) => setStdin(e.target.value)}
              placeholder={"Enter input for Scanner here.\nProvide each value on a new line or separate them with spaces."} />
            <div className="output" aria-live="polite">
              {running && <p>"Compiling..."</p>}
              {!running && !result && <p>"Click Run or press <b>Ctrl + Enter</b> to run your code. The output will appear here."</p>}
              {result?.error && <pre className="err">{result.error}</pre>}
              {result?.compileOutput && <pre className="err">{result.compileOutput}</pre>}
              {result?.stdout && <pre>{result.stdout}</pre>}
              {result?.stderr && <pre className="err">{result.stderr}</pre>}
              {result?.message && <pre className="err">{result.message}</pre>}
              {ok && !result?.stdout && !result?.stderr && <p>"The program executed successfully, but it didn't produce any output."</p>}
            </div>
          </div>
        </aside>
      </main>

      <nav className="box tabs mtabs" aria-label="Panels">
        {(["code", "input", "output"] as const).map((k) => (
          <button key={k} aria-current={pane === k}
            onClick={() => { setPane(k); if (k !== "code") setSide(k); }}>
            {k[0].toUpperCase() + k.slice(1)}
          </button>
        ))}
      </nav>

      <footer className="box status">
        <span className={`dot ${tone}`} />
        <span>{statusText}</span>
        <span className="spacer" />
        {result?.time != null && <span>{result.time}s</span>}
        {result?.memory != null && <span>{(result.memory / 1024).toFixed(1)} MB</span>}
        <span className="hide-sm">Ln {cursor.ln}, Col {cursor.col}</span>
        <span className="hide-sm">Java · UTF-8</span>
      </footer>
    </div>
  );
}

const CSS = `
.cc { display: flex; flex-direction: column; gap: 10px; padding: 10px; box-sizing: border-box;
  background: #0a0d1a; color: #dfe3f7; color-scheme: dark; font-family: system-ui, sans-serif; }
.cc * { box-sizing: border-box; }
.cc button, .cc select, .cc textarea { font: inherit; color: inherit; }
.cc button { cursor: pointer; background: none; border: 0; }
.cc .box { background: #0d1020; border: 1px solid #232948; border-radius: 12px; }
.cc .bar, .cc .status { display: flex; align-items: center; gap: 8px; padding: 8px 10px; }
.cc .spacer { flex: 1; }
.cc .logo { padding: 7px 8px; border-radius: 9px; background: #ff7a9c; color: #1a0b12; font: 800 13px monospace; }
.cc .chip { background: #151a30; border: 1px solid #232948; border-radius: 8px; padding: 6px 10px; font-size: 13px; }
.cc .run { background: #ff7a9c; color: #1c0a12; font-weight: 700; padding: 8px 16px; border-radius: 10px; }
.cc .run:disabled { opacity: .6; cursor: progress; }
.cc .main { flex: 1; min-height: 0; display: grid; grid-template-columns: var(--split) 8px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
.cc .editor { overflow: hidden; min-width: 0; }
.cc .gutter { cursor: col-resize; touch-action: none; }
.cc .side { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; }
.cc .tabs { display: flex; gap: 4px; }
.cc .tabs button { padding: 7px 16px; border-radius: 8px; color: #7d86ad; }
.cc .tabs button[aria-current="true"] { background: #262d58; color: #dfe3f7; }
.cc .io { flex: 1; min-height: 0; overflow: hidden; }
.cc .input, .cc .output { width: 100%; height: 100%; padding: 14px 16px; font: 14px/1.6 monospace; }
.cc .input { resize: none; border: 0; background: transparent; }
.cc .output { overflow: auto; }
.cc .output pre { margin: 0 0 14px; white-space: pre-wrap; word-break: break-word; }
.cc .err { color: #ff9a9a; }
.cc .io[data-side="output"] .input, .cc .io[data-side="input"] .output { display: none; }
.cc .status { font-size: 12.5px; color: #aab2e0; }
.cc .dot { width: 8px; height: 8px; border-radius: 50%; background: #4d5580; }
.cc .dot.ok { background: #7ee0c3; }
.cc .dot.bad { background: #ff6b6b; }
.cc .dot.busy { background: #ffc27a; }
.cc .mtabs { display: none; }
@media (max-width: 760px) {
  .cc .hide-sm, .cc .gutter { display: none; }
  .cc .main { grid-template-columns: minmax(0, 1fr); }
  .cc .main[data-pane="code"] .side, .cc .main:not([data-pane="code"]) .editor { display: none; }
  .cc .mtabs { display: grid; grid-template-columns: repeat(3, 1fr); padding: 4px; }
}
`;