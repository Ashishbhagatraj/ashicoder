
// "use client";

// import Link from "next/link";
// import { useState, useEffect, useMemo, ComponentType } from "react";
// import dynamic from "next/dynamic";

// import styles from "@/app/styles/pagedata.module.css";
// import { useTheme } from "@/app/components/themecontext";
// import { TopicData, Block, BulletItem } from "@/lib/types";
// import { getSeededRelatedArticles } from "@/lib/getRelatedArticles";
// import { usePathname } from "next/navigation";

// // ====================== SITE CONSTANTS ======================

// const SITE_URL = "https://techsustainify.com";
// const SITE_NAME = "Tech Sustainify";

// const toAbsoluteUrl = (path: string) =>
//   path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

// // ====================== AUTO UPDATE DATE ======================
// // Aaj se 0 se 365 din pichhe ki date, page ke path se seed hoti hai (har page ke liye stable).
// // JSON me meta.dateModified likhoge to wahi use hogi (override).

// const hashString = (str: string): number => {
//   let h = 2166136261;
//   for (let i = 0; i < str.length; i++) {
//     h ^= str.charCodeAt(i);
//     h = Math.imul(h, 16777619);
//   }
//   return h >>> 0;
// };

// const getSeededDate = (seed: string): Date => {
//   const daysBack = hashString(seed) % 366;
//   const d = new Date();
//   d.setUTCHours(0, 0, 0, 0);
//   d.setUTCDate(d.getUTCDate() - daysBack);
//   return d;
// };

// const toISODate = (d: Date) => d.toISOString().slice(0, 10);

// const formatDate = (iso: string) =>
//   new Date(iso).toLocaleDateString("en-IN", {
//     timeZone: "UTC",
//     day: "numeric",
//     month: "long",
//     year: "numeric",
//   });

// // ====================== SUBJECT CONFIG MAP ======================
// // Naya subject add karna ho to sirf yahan ek entry add karo.

// interface SubjectConfig {
//   icon: string;
//   title: string;
//   editorLoader: () => Promise<{ default: ComponentType<{ initialCode?: string }> }>;
//   topicsLoader: () => Promise<unknown[]>;
// }

// const SUBJECT_CONFIG: Record<string, SubjectConfig> = {
//   java: {
//     icon: "☕",
//     title: "Java Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/java/page"),
//     topicsLoader: () => import("@/app/topic/java/page").then((m) => m.javaTopicsData),
//   },
//   j2ee: {
//     icon: "🏢",
//     title: "J2EE Tutorials",
//     // J2EE ka alag editor nahi hai, isliye Java wala editor use kiya hai
//     editorLoader: () => import("@/app/components/code-editor/java/page"),
//     topicsLoader: () => import("@/app/topic/j2ee/page").then((m) => m.j2eeTopicsData),
//   },
//   mongodb: {
//     icon: "🍃",
//     title: "MongoDB Tutorials",
//     // MongoDB queries JavaScript jaisi hoti hain, isliye JavaScript editor use kiya hai
//     editorLoader: () => import("@/app/components/code-editor/javascript/page"),
//     topicsLoader: () => import("@/app/topic/mongodb/page").then((m) => m.mongodbTopicsData),
//   },
//   django: {
//     icon: "🎸",
//     title: "Django Tutorials",
//     // Django Python par chalta hai, isliye Python editor use kiya hai
//     editorLoader: () => import("@/app/components/code-editor/python/page"),
//     topicsLoader: () => import("@/app/topic/django/page").then((m) => m.djangoTopicsData),
//   },
//   dsa: {
//     icon: "🧠",
//     title: "DSA Tutorials",
//     // DSA ke liye abhi Python editor rakha hai. C++ ya Java chahiye to path badal do
//     editorLoader: () => import("@/app/components/code-editor/python/page"),
//     topicsLoader: () => import("@/app/topic/dsa/page").then((m) => m.dsaTopicsData),
//   },
//   python: {
//     icon: "🐍",
//     title: "Python Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/python/page"),
//     topicsLoader: () => import("@/app/topic/python/page").then((m) => m.pythonTopicsData),
//   },
//   c: {
//     icon: "🔵",
//     title: "C Language Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/c/page"),
//     topicsLoader: () => import("@/app/topic/c/page").then((m) => m.cTopicsData),
//   },
//   cpp: {
//     icon: "⚡",
//     title: "C++ Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/cpp/page"),
//     topicsLoader: () => import("@/app/topic/cpp/page").then((m) => m.cppTopicsData),
//   },
//   sql: {
//     icon: "🗄️",
//     title: "SQL Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/sql/page"),
//     topicsLoader: () => import("@/app/topic/sql/page").then((m) => m.sqlTopicsData),
//   },
//   html: {
//     icon: "🌐",
//     title: "HTML Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/html/page"),
//     topicsLoader: () => import("@/app/topic/html/page").then((m) => m.htmlTopicsData),
//   },
//   css: {
//     icon: "🎨",
//     title: "CSS Tutorials",
//     editorLoader: () =>
//       import("@/app/components/code-editor/css/page").then((m) => {
//         function CssEditor({ initialCode }: { initialCode?: string }) {
//           return <m.default initialCss={initialCode} />;
//         }
//         return { default: CssEditor };
//       }),
//     topicsLoader: () => import("@/app/topic/css/page").then((m) => m.cssTopicsData),
//   },
//   javascript: {
//     icon: "💛",
//     title: "JavaScript Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/javascript/page"),
//     topicsLoader: () => import("@/app/topic/javascript/page").then((m) => m.javascriptTopicsData),
//   },
//   react: {
//     icon: "⚛️",
//     title: "React.js Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/react/page"),
//     topicsLoader: () => import("@/app/topic/react/page").then((m) => m.reactTopicsData),
//   },
//   node: {
//     icon: "🟢",
//     title: "Node.js Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/node/page"),
//     topicsLoader: () => import("@/app/topic/node/page").then((m) => m.nodeTopicsData),
//   },
//   kotlin: {
//     icon: "🎯",
//     title: "Kotlin Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/kotlin/page"),
//     topicsLoader: () => import("@/app/topic/kotlin/page").then((m) => m.kotlinTopicsData),
//   },
//   swift: {
//     icon: "🍎",
//     title: "Swift Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/swift/page"),
//     topicsLoader: () => import("@/app/topic/swift/page").then((m) => m.swiftTopicsData),
//   },
//   rust: {
//     icon: "🦀",
//     title: "Rust Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/rust/page"),
//     topicsLoader: () => import("@/app/topic/rust/page").then((m) => m.rustTopicsData),
//   },
//   go: {
//     icon: "🐹",
//     title: "Go Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/go/page"),
//     topicsLoader: () => import("@/app/topic/go/page").then((m) => m.goTopicsData),
//   },
//   ruby: {
//     icon: "💎",
//     title: "Ruby Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/ruby/page"),
//     topicsLoader: () => import("@/app/topic/ruby/page").then((m) => m.rubyTopicsData),
//   },
//   php: {
//     icon: "🐘",
//     title: "PHP Tutorials",
//     editorLoader: () => import("@/app/components/code-editor/php/page"),
//     topicsLoader: () => import("@/app/topic/php/page").then((m) => m.phpTopicsData),
//   },
// };

// // Fallback agar subject config mein na ho
// const DEFAULT_CONFIG: SubjectConfig = SUBJECT_CONFIG["java"];

// // ====================== INTERFACES ======================

// interface FAQItem { q: string; a: string; }
// interface TopicItem { label: string; path: string; }
// // collapsible: true likhoge to wo section drawer (open/close) ban jayega
// interface SidebarSection { heading: string; topics: TopicItem[]; collapsible?: boolean; }

// interface FeatureCardItem { icon: string; title: string; text: string; }
// interface FlowchartNode { id: string; label: string; sublabel: string; type: "start" | "process" | "data" | "decision" | "end"; }
// interface FlowchartEdge { from: string; to: string; label?: string; }
// interface ArchLayer { label: string; color: string; items: string[]; }
// interface ProConItem { title: string; text: string; }
// interface InterviewQAItem { q: string; a: string; tag: string; }
// interface PracticeQItem { q: string; a: string; difficulty: string; }

// // level aur text optional hain
// interface SetCardItem { title: string; level?: string; text?: string; path: string; count?: number; color?: string; }

// // ====================== EXTENDED BLOCK TYPE ======================

// type FeatureCardsBlock    = { type: "featureCards";        items: FeatureCardItem[] };
// type FlowchartBlock       = { type: "flowchart";           nodes: FlowchartNode[]; edges: FlowchartEdge[] };
// type ComparisonTableBlock = { type: "comparisonTable";     headers: string[]; rows: string[][] };
// type ProsConsTableBlock   = { type: "prosConsTable";       pros: ProConItem[]; cons: ProConItem[] };
// type ArchDiagramBlock     = { type: "architectureDiagram"; layers: ArchLayer[] };
// type InterviewQABlock     = { type: "interviewQA";         items: InterviewQAItem[] };
// type PracticeQBlock       = { type: "practiceQuestions";   items: PracticeQItem[] };
// // block ke upar "level" (heading)
// type SetCardsBlock        = { type: "setCards";            level?: string; items: SetCardItem[] };

// type ExtendedBlock =
//   | Block
//   | FeatureCardsBlock
//   | FlowchartBlock
//   | ComparisonTableBlock
//   | ProsConsTableBlock
//   | ArchDiagramBlock
//   | InterviewQABlock
//   | PracticeQBlock
//   | SetCardsBlock
//   | QuizBlock;

// interface QuizQuestion { q: string; options: string[]; answer: number; explanation: string; } // answer: 0 = A
// type QuizBlock = { type: "quiz"; id: string; questions: QuizQuestion[]; nextPath?: string };

// // ====================== PAGE LAYOUTS ======================
// // JSON me "layout" likho. Kisi ek page me chhota badlav chahiye to "options" use karo.
// // Naya layout add karna ho to sirf yahan ek entry add karo.

// interface PageOptions {
//   leftSidebar: boolean;
//   rightSidebar: boolean;
//   infoCards: boolean;
//   faq: boolean;
//   nav: boolean;
// }

// const ALL_ON: PageOptions = { leftSidebar: true, rightSidebar: true, infoCards: true, faq: true, nav: true };

// const LAYOUTS: Record<string, PageOptions> = {
//   article:  ALL_ON,                                                  // default (purana design)
//   wide:     { ...ALL_ON, rightSidebar: false },                      // right sidebar nahi
//   quizHome: { ...ALL_ON, leftSidebar: false, rightSidebar: false },  // sirf beech ka content
// };

// // ====================== DARK MODE CSS VARIABLES ======================

// const DarkModeVars = () => (
//   <style>{`
//     .${styles.dark} {
//       --bg: #0f172a;
//       --card-bg: #1e293b;
//       --border-color: #334155;
//       --text-primary: #f1f5f9;
//       --text-secondary: #94a3b8;
//     }
//     .${styles.dark} .dm-answer-box {
//       background: #1e3a2e !important;
//       border-color: #166534 !important;
//       color: #86efac !important;
//     }
//     .${styles.dark} .dm-interview-answer {
//       background: #1e293b !important;
//       color: #94a3b8 !important;
//       border-color: #334155 !important;
//     }
//     .${styles.dark} .dm-interview-btn {
//       background: #1e293b !important;
//     }
//     .${styles.dark} .dm-interview-btn:hover {
//       background: #263248 !important;
//     }
//     .${styles.dark} .dm-practice-card {
//       background: #1e293b !important;
//       border-color: #334155 !important;
//     }
//     .${styles.dark} .dm-flowchart-wrap {
//       background: #1e293b !important;
//       border-color: #334155 !important;
//     }
//     .${styles.dark} .dm-edge-label {
//       background: #1e293b !important;
//       color: #94a3b8 !important;
//     }
//     .${styles.dark} .dm-table-even {
//       background: #1e293b !important;
//     }
//     .${styles.dark} .dm-table-odd {
//       background: #0f172a !important;
//     }
//     .${styles.dark} .dm-table-cell-primary {
//       color: #f1f5f9 !important;
//     }
//     .${styles.dark} .dm-table-cell-secondary {
//       color: #94a3b8 !important;
//     }
//     .${styles.dark} .dm-feature-card {
//       background: #1e293b !important;
//       border-color: #334155 !important;
//     }
//     .${styles.dark} .dm-feature-card p {
//       color: #94a3b8 !important;
//     }
//     .${styles.dark} .dm-arch-item {
//       color: #f1f5f9 !important;
//     }
//     .${styles.dark} .dm-arch-caption {
//       color: #64748b !important;
//     }
//     .${styles.dark} .dm-pros-cons-row {
//       border-color: #450a0a !important;
//     }
//     .${styles.dark} .dm-pros-pros-row {
//       border-color: #052e16 !important;
//     }
//     .pd-noLeft.pd-noRight { display: block !important; }
//     .pd-noLeft.pd-noRight > main {
//       width: 100% !important;
//       max-width: 1000px !important;
//       margin: 0 auto !important;
//     }
//     @media (min-width: 1100px) {
//       .pd-noRight:not(.pd-noLeft) { grid-template-columns: 260px minmax(0, 1fr) !important; }
//     }
//     @media (max-width: 640px) {
//       .pros-cons-grid { grid-template-columns: 1fr !important; }
//     }
//   `}</style>
// );

// // ====================== BULLET ITEM RENDERER ======================

// const RenderBulletItem = ({ item }: { item: BulletItem }) => {
//   if (item.html) {
//     return (
//       <li className={styles.pointItem}>
//         <span className={styles.bullet}>▶</span>
//         <div><p dangerouslySetInnerHTML={{ __html: item.html }} /></div>
//       </li>
//     );
//   }
//   return (
//     <li className={styles.pointItem}>
//       <span className={styles.bullet}>▶</span>
//       <div>
//         <p>
//           {item.strong && <strong>{item.strong}</strong>}
//           {item.text && (item.isHtml ?
//             <span dangerouslySetInnerHTML={{ __html: item.text }} /> : item.text)}
//         </p>
//       </div>
//     </li>
//   );
// };

// // ====================== FEATURE CARDS ======================

// const RenderFeatureCards = ({ items }: { items: FeatureCardItem[] }) => (
//   <div style={{
//     display: "grid",
//     gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
//     gap: "1rem",
//     margin: "1.5rem 0"
//   }}>
//     {items.map((item, i) => (
//       <div key={i} className="dm-feature-card" style={{
//         display: "flex",
//         gap: "0.75rem",
//         padding: "1rem 1.1rem",
//         borderRadius: "10px",
//         border: "1px solid var(--border-color, #e5e7eb)",
//         background: "var(--card-bg, #f8fafc)",
//         transition: "box-shadow 0.2s",
//       }}>
//         <span style={{ fontSize: "1.5rem", flexShrink: 0 }}>{item.icon}</span>
//         <div>
//           <strong style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.9rem", color: "var(--text-primary, #1e293b)" }}>
//             {item.title}
//           </strong>
//           <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary, #6b7280)", lineHeight: 1.5 }}>
//             {item.text}
//           </p>
//         </div>
//       </div>
//     ))}
//   </div>
// );

// // ====================== FLOWCHART ======================

// const nodeColors: Record<string, string> = {
//   start:    "#6366f1",
//   process:  "#0ea5e9",
//   data:     "#10b981",
//   decision: "#f59e0b",
//   end:      "#22c55e",
// };

// const RenderFlowchart = ({ nodes, edges }: { nodes: FlowchartNode[]; edges: FlowchartEdge[] }) => {
//   return (
//     <div className="dm-flowchart-wrap" style={{
//       overflowX: "auto",
//       margin: "1.5rem 0",
//       padding: "1.5rem 1rem",
//       borderRadius: "12px",
//       border: "1px solid var(--border-color, #e5e7eb)",
//       background: "var(--card-bg, #f8fafc)",
//     }}>
//       <div style={{
//         display: "flex",
//         flexDirection: "column",
//         alignItems: "center",
//         gap: 0,
//         minWidth: "280px",
//       }}>
//         {nodes.map((node, i) => (
//           <div key={node.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
//             <div style={{
//               display: "flex",
//               flexDirection: "column",
//               alignItems: "center",
//               justifyContent: "center",
//               padding: "0.75rem 1.5rem",
//               borderRadius: node.type === "decision" ? "8px" : "10px",
//               background: nodeColors[node.type] ?? "#6366f1",
//               color: "#fff",
//               textAlign: "center",
//               width: "clamp(200px, 60%, 400px)",
//               boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
//               border: node.type === "decision" ? "2px dashed rgba(255,255,255,0.5)" : "none",
//             }}>
//               <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{node.label}</span>
//               <span style={{ fontSize: "0.75rem", opacity: 0.85, marginTop: "0.2rem" }}>{node.sublabel}</span>
//             </div>

//             {i < nodes.length - 1 && (() => {
//               const edge = edges.find(e => e.from === node.id);
//               return (
//                 <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", margin: "4px 0" }}>
//                   {edge?.label && (
//                     <span className="dm-edge-label" style={{
//                       fontSize: "0.7rem",
//                       color: "var(--text-secondary, #6b7280)",
//                       background: "var(--card-bg, #f8fafc)",
//                       padding: "1px 6px",
//                       borderRadius: "4px",
//                     }}>{edge.label}</span>
//                   )}
//                   <svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true">
//                     <line x1="12" y1="0" x2="12" y2="20" stroke="#94a3b8" strokeWidth="2"/>
//                     <polygon points="6,16 18,16 12,28" fill="#94a3b8"/>
//                   </svg>
//                 </div>
//               );
//             })()}
//           </div>
//         ))}
//       </div>
//       <p className="dm-arch-caption" style={{
//         textAlign: "center", fontSize: "0.75rem",
//         color: "var(--text-secondary, #9ca3af)",
//         marginTop: "1rem", marginBottom: 0
//       }}>
//         Code Execution Flow — from source to output
//       </p>
//     </div>
//   );
// };

// // ====================== COMPARISON TABLE ======================

// const RenderComparisonTable = ({ headers, rows }: { headers: string[]; rows: string[][] }) => (
//   <div style={{ overflowX: "auto", margin: "1.5rem 0" }}>
//     <table style={{
//       width: "100%",
//       borderCollapse: "collapse",
//       fontSize: "0.85rem",
//       borderRadius: "10px",
//       overflow: "hidden",
//       border: "1px solid var(--border-color, #e5e7eb)",
//     }}>
//       <thead>
//         <tr style={{ background: "#6366f1", color: "#fff" }}>
//           {headers.map((h, i) => (
//             <th key={i} scope="col" style={{ padding: "0.7rem 1rem", textAlign: "left", fontWeight: 600, whiteSpace: "nowrap" }}>
//               {h}
//             </th>
//           ))}
//         </tr>
//       </thead>
//       <tbody>
//         {rows.map((row, ri) => (
//           <tr key={ri} className={ri % 2 === 0 ? "dm-table-even" : "dm-table-odd"}
//             style={{ background: ri % 2 === 0 ? "var(--card-bg, #f8fafc)" : "var(--bg, #fff)" }}>
//             {row.map((cell, ci) => (
//               <td key={ci}
//                 className={ci === 0 ? "dm-table-cell-primary" : "dm-table-cell-secondary"}
//                 style={{
//                   padding: "0.65rem 1rem",
//                   borderTop: "1px solid var(--border-color, #f1f5f9)",
//                   fontWeight: ci === 0 ? 600 : 400,
//                   color: ci === 0
//                     ? "var(--text-primary, #1e293b)"
//                     : "var(--text-secondary, #475569)",
//                 }}>
//                 {cell}
//               </td>
//             ))}
//           </tr>
//         ))}
//       </tbody>
//     </table>
//   </div>
// );

// // ====================== PROS & CONS TABLE ======================

// const RenderProsConsTable = ({ pros, cons }: { pros: ProConItem[]; cons: ProConItem[] }) => (
//   <div
//     className="pros-cons-grid"
//     style={{
//       display: "grid",
//       gridTemplateColumns: "1fr 1fr",
//       gap: "1.25rem",
//       margin: "1.5rem 0",
//     }}
//   >
//     {/* Pros */}
//     <div style={{ borderRadius: "12px", border: "1px solid #bbf7d0", overflow: "hidden" }}>
//       <div style={{ background: "#16a34a", color: "#fff", padding: "0.7rem 1rem", fontWeight: 700, fontSize: "0.95rem" }}>
//         ✅ Advantages
//       </div>
//       <div style={{ padding: "0.5rem 0" }}>
//         {pros.map((p, i) => (
//           <div key={i} className="dm-pros-pros-row" style={{
//             padding: "0.6rem 1rem",
//             borderBottom: i < pros.length - 1 ? "1px solid #f0fdf4" : "none",
//           }}>
//             <strong style={{ display: "block", fontSize: "0.85rem", color: "#15803d", marginBottom: "2px" }}>
//               {p.title}
//             </strong>
//             <span style={{ fontSize: "0.8rem", color: "var(--text-secondary, #4b5563)" }}>{p.text}</span>
//           </div>
//         ))}
//       </div>
//     </div>

//     {/* Cons */}
//     <div style={{ borderRadius: "12px", border: "1px solid #fecaca", overflow: "hidden" }}>
//       <div style={{ background: "#dc2626", color: "#fff", padding: "0.7rem 1rem", fontWeight: 700, fontSize: "0.95rem" }}>
//         ❌ Disadvantages
//       </div>
//       <div style={{ padding: "0.5rem 0" }}>
//         {cons.map((c, i) => (
//           <div key={i} className="dm-pros-cons-row" style={{
//             padding: "0.6rem 1rem",
//             borderBottom: i < cons.length - 1 ? "1px solid #fef2f2" : "none",
//           }}>
//             <strong style={{ display: "block", fontSize: "0.85rem", color: "#b91c1c", marginBottom: "2px" }}>
//               {c.title}
//             </strong>
//             <span style={{ fontSize: "0.8rem", color: "var(--text-secondary, #4b5563)" }}>{c.text}</span>
//           </div>
//         ))}
//       </div>
//     </div>
//   </div>
// );

// // ====================== ARCHITECTURE DIAGRAM ======================

// const RenderArchitectureDiagram = ({ layers }: { layers: ArchLayer[] }) => (
//   <div style={{
//     margin: "1.5rem 0",
//     borderRadius: "14px",
//     overflow: "hidden",
//     border: "1px solid var(--border-color, #e5e7eb)",
//     fontFamily: "monospace",
//   }}>
//     {layers.map((layer, i) => (
//       <div key={i} style={{
//         borderBottom: i < layers.length - 1 ? "1px solid rgba(255,255,255,0.15)" : "none",
//       }}>
//         <div style={{
//           background: layer.color,
//           color: "#fff",
//           padding: "0.5rem 1.2rem",
//           fontWeight: 700,
//           fontSize: "0.82rem",
//           letterSpacing: "0.04em",
//         }}>
//           {layer.label}
//         </div>
//         <div style={{
//           display: "flex",
//           flexWrap: "wrap",
//           gap: "0.5rem",
//           padding: "0.75rem 1.2rem",
//           background: layer.color + "18",
//         }}>
//           {layer.items.map((item, j) => (
//             <span key={j} className="dm-arch-item" style={{
//               background: layer.color + "25",
//               border: `1px solid ${layer.color}55`,
//               color: "var(--text-primary, #1e293b)",
//               borderRadius: "6px",
//               padding: "0.3rem 0.75rem",
//               fontSize: "0.8rem",
//               fontFamily: "monospace",
//             }}>{item}</span>
//           ))}
//         </div>
//       </div>
//     ))}
//     <p className="dm-arch-caption" style={{
//       textAlign: "center",
//       fontSize: "0.72rem",
//       color: "var(--text-secondary, #9ca3af)",
//       margin: "0.6rem 0",
//     }}>
//       Architecture Diagram
//     </p>
//   </div>
// );

// // ====================== INTERVIEW Q&A ======================

// const tagColors: Record<string, string> = {
//   "Must Know":        "#6366f1",
//   "Frequently Asked": "#0ea5e9",
//   "Common Trap":      "#ef4444",
//   "Current Affairs":  "#10b981",
// };

// const RenderInterviewQA = ({ items }: { items: InterviewQAItem[] }) => {
//   const [openIdx, setOpenIdx] = useState<number | null>(null);
//   return (
//     <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", margin: "1.25rem 0" }}>
//       {items.map((item, i) => {
//         const isOpen = openIdx === i;
//         return (
//           <div key={i} style={{
//             borderRadius: "10px",
//             border: "1px solid var(--border-color, #e5e7eb)",
//             overflow: "hidden",
//           }}>
//             <button
//               onClick={() => setOpenIdx(isOpen ? null : i)}
//               className="dm-interview-btn"
//               aria-expanded={isOpen}
//               style={{
//                 width: "100%",
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 gap: "0.75rem",
//                 padding: "0.85rem 1.1rem",
//                 background: "var(--card-bg, #f8fafc)",
//                 border: "none",
//                 cursor: "pointer",
//                 textAlign: "left",
//               }}
//             >
//               <span style={{
//                 fontWeight: 600,
//                 fontSize: "0.88rem",
//                 color: "var(--text-primary, #1e293b)",
//                 flex: 1,
//               }}>
//                 {item.q}
//               </span>
//               <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
//                 <span style={{
//                   fontSize: "0.68rem",
//                   fontWeight: 700,
//                   padding: "2px 8px",
//                   borderRadius: "20px",
//                   color: "#fff",
//                   background: tagColors[item.tag] ?? "#6366f1",
//                   whiteSpace: "nowrap",
//                 }}>{item.tag}</span>
//                 <span style={{ color: "#6366f1", fontSize: "1rem" }}>{isOpen ? "▲" : "▼"}</span>
//               </div>
//             </button>

//             <div
//               className="dm-interview-answer"
//               aria-hidden={!isOpen}
//               style={{
//                 padding: isOpen ? "0.85rem 1.1rem" : "0",
//                 maxHeight: isOpen ? "600px" : "0",
//                 overflow: "hidden",
//                 transition: "max-height 0.25s ease, padding 0.25s ease",
//                 background: "var(--bg, #fff)",
//                 borderTop: isOpen ? "1px solid var(--border-color, #e5e7eb)" : "none",
//                 fontSize: "0.85rem",
//                 lineHeight: 1.7,
//                 color: "var(--text-secondary, #374151)",
//               }}
//             >
//               {item.a}
//             </div>
//           </div>
//         );
//       })}
//     </div>
//   );
// };

// // ====================== FAQ SECTION (Accordion) ======================

// const RenderFAQAccordion = ({ items }: { items: FAQItem[] }) => {
//   const [openIdx, setOpenIdx] = useState<number | null>(null);

//   return (
//     <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", margin: "1.25rem 0" }}>
//       {items.map((item, i) => {
//         const isOpen = openIdx === i;
//         return (
//           <div key={i} style={{
//             borderRadius: "10px",
//             border: "1px solid var(--border-color, #e5e7eb)",
//             overflow: "hidden",
//           }}>
//             <button
//               onClick={() => setOpenIdx(isOpen ? null : i)}
//               className="dm-interview-btn"
//               aria-expanded={isOpen}
//               style={{
//                 width: "100%",
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 gap: "0.75rem",
//                 padding: "0.85rem 1.1rem",
//                 background: "var(--card-bg, #f8fafc)",
//                 border: "none",
//                 cursor: "pointer",
//                 textAlign: "left",
//               }}
//             >
//               <span style={{
//                 fontWeight: 600,
//                 fontSize: "0.88rem",
//                 color: "var(--text-primary, #1e293b)",
//                 flex: 1,
//               }}>
//                 {item.q}
//               </span>
//               <span style={{ color: "#6366f1", fontSize: "1rem", flexShrink: 0 }}>
//                 {isOpen ? "▲" : "▼"}
//               </span>
//             </button>

//             <div
//               className="dm-interview-answer"
//               aria-hidden={!isOpen}
//               style={{
//                 padding: isOpen ? "0.85rem 1.1rem" : "0",
//                 maxHeight: isOpen ? "600px" : "0",
//                 overflow: "hidden",
//                 transition: "max-height 0.25s ease, padding 0.25s ease",
//                 background: "var(--bg, #fff)",
//                 borderTop: isOpen ? "1px solid var(--border-color, #e5e7eb)" : "none",
//                 fontSize: "0.85rem",
//                 lineHeight: 1.7,
//                 color: "var(--text-secondary, #374151)",
//               }}
//             >
//               {item.a}
//             </div>
//           </div>
//         );
//       })}
//     </div>
//   );
// };

// // ====================== PRACTICE QUESTIONS ======================

// const difficultyColors: Record<string, string> = {
//   Easy:   "#16a34a",
//   Medium: "#d97706",
//   Hard:   "#dc2626",
//   "Must Know":        "#6366f1",
//   "Frequently Asked": "#0ea5e9",
//   "Common Trap":      "#ef4444",
//   Advanced:           "#7c3aed",
// };

// const RenderPracticeQuestions = ({ items }: { items: PracticeQItem[] }) => {
//   const [revealed, setRevealed] = useState<number[]>([]);
//   const toggle = (i: number) =>
//     setRevealed(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]);

//   return (
//     <div style={{ display: "flex", flexDirection: "column", gap: "1rem", margin: "1.25rem 0" }}>
//       {items.map((item, i) => {
//         const isRevealed = revealed.includes(i);
//         return (
//           <div key={i} className="dm-practice-card" style={{
//             borderRadius: "10px",
//             border: "1px solid var(--border-color, #e5e7eb)",
//             padding: "1rem 1.2rem",
//             background: "var(--card-bg, #f8fafc)",
//           }}>
//             <div style={{
//               display: "flex", justifyContent: "space-between",
//               alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.75rem"
//             }}>
//               <p style={{
//                 margin: 0, fontWeight: 600, fontSize: "0.88rem",
//                 color: "var(--text-primary, #1e293b)",
//                 flex: 1, lineHeight: 1.5,
//                 whiteSpace: "pre-wrap",
//               }}>
//                 {item.q}
//               </p>
//               <span style={{
//                 fontSize: "0.68rem",
//                 fontWeight: 700,
//                 padding: "2px 8px",
//                 borderRadius: "20px",
//                 color: "#fff",
//                 background: difficultyColors[item.difficulty] ?? "#6366f1",
//                 whiteSpace: "nowrap",
//                 flexShrink: 0,
//               }}>{item.difficulty}</span>
//             </div>

//             <div
//               className="dm-answer-box"
//               aria-hidden={!isRevealed}
//               style={{
//                 maxHeight: isRevealed ? "1000px" : "0",
//                 whiteSpace: "pre-wrap",
//                 overflow: "hidden",
//                 transition: "max-height 0.25s ease",
//                 padding: isRevealed ? "0.8rem 1rem" : "0",
//                 borderRadius: "8px",
//                 background: "#f0fdf4",
//                 border: isRevealed ? "1px solid #bbf7d0" : "none",
//                 fontSize: "0.83rem",
//                 lineHeight: 1.7,
//                 color: "#166534",
//                 marginBottom: isRevealed ? "0.5rem" : "0",
//               }}
//             >
//               <strong style={{ display: "block", marginBottom: "0.3rem", fontSize: "0.75rem" }}>
//                 ✅ Answer
//               </strong>
//               {item.a}
//             </div>

//             <button
//               onClick={() => toggle(i)}
//               aria-expanded={isRevealed}
//               style={{
//                 marginTop: "0.25rem",
//                 padding: isRevealed ? "0.3rem 0.8rem" : "0.45rem 1rem",
//                 borderRadius: "6px",
//                 border: isRevealed
//                   ? "1px solid var(--border-color, #d1d5db)"
//                   : "1px solid #6366f1",
//                 background: "transparent",
//                 color: isRevealed ? "var(--text-secondary, #6b7280)" : "#6366f1",
//                 cursor: "pointer",
//                 fontSize: isRevealed ? "0.75rem" : "0.8rem",
//                 fontWeight: isRevealed ? 400 : 600,
//               }}
//             >
//               {isRevealed ? "Hide Answer" : "👁 Reveal Answer"}
//             </button>
//           </div>
//         );
//       })}
//     </div>
//   );
// };

// // ====================== SET CARDS (Quiz sets) ======================
// // level ka heading card-grid ke upar dikhta hai (jaise "Basic Level").
// // Card ke andar wala level badge hata diya, kyunki heading aa gayi hai.

// const RenderSetCards = ({ items, level }: { items: SetCardItem[]; level?: string }) => {
//   const headingColor = items[0]?.color ?? "#6366f1";

//   return (
//     <div style={{ margin: "2rem 0" }}>
//       {level && (
//         <h3 style={{
//           margin: "0 0 0.9rem",
//           paddingLeft: "0.7rem",
//           borderLeft: `5px solid ${headingColor}`,
//           fontSize: "1.25rem",
//           fontWeight: 800,
//           color: "var(--text-primary, #1e293b)",
//         }}>
//           {level} Level
//         </h3>
//       )}

//       <div style={{
//         display: "grid",
//         gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))",
//         gap: "1rem",
//       }}>
//         {items.map((item) => {
//           const color = item.color ?? "#6366f1";
//           return (
//             <Link key={item.path} href={item.path} style={{
//               display: "flex",
//               flexDirection: "column",
//               gap: "0.5rem",
//               padding: "1.1rem",
//               borderRadius: "14px",
//               border: "1px solid var(--border-color, #e5e7eb)",
//               borderLeft: `6px solid ${color}`,
//               background: "var(--card-bg, #f8fafc)",
//               textDecoration: "none",
//             }}>
//               <strong style={{ fontSize: "1.1rem", color: "var(--text-primary, #1e293b)" }}>{item.title}</strong>
//               {item.text && (
//                 <span style={{ fontSize: "0.85rem", color: "var(--text-secondary, #6b7280)", flex: 1 }}>{item.text}</span>
//               )}
//               <span style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-secondary, #6b7280)" }}>
//                 <span>{item.count ? `${item.count} questions` : ""}</span>
//                 <b style={{ color }}>Start →</b>
//               </span>
//             </Link>
//           );
//         })}
//       </div>
//     </div>
//   );
// };

// // ====================== QUIZ / EXAM (score ke saath) ======================

// const quizBtn = {
//   padding: "0.6rem 1.4rem", borderRadius: "8px", border: "1px solid #6366f1",
//   background: "#6366f1", color: "#fff", fontWeight: 700, cursor: "pointer", textDecoration: "none",
// } as const;

// const RenderQuiz = ({ questions, nextPath }: { questions: QuizQuestion[]; nextPath?: string }) => {
//   const [picked, setPicked] = useState<Record<number, number>>({});
//   const [submitted, setSubmitted] = useState(false);

//   const total = questions.length;
//   const attempted = Object.keys(picked).length;
//   const score = questions.filter((item, i) => picked[i] === item.answer).length;
//   const percent = Math.round((score / total) * 100);

//   const retry = () => { setPicked({}); setSubmitted(false); };

//   return (
//     <div style={{ display: "flex", flexDirection: "column", gap: "1rem", margin: "1.25rem 0" }}>
//       {questions.map((item, i) => (
//         <fieldset key={i} style={{
//           margin: 0, minWidth: 0, borderRadius: "12px", padding: "1rem 1.1rem",
//           border: "1px solid var(--border-color, #e5e7eb)", background: "var(--card-bg, #f8fafc)",
//         }}>
//           <p style={{ margin: "0 0 0.7rem", fontWeight: 600, whiteSpace: "pre-wrap", color: "var(--text-primary, #1e293b)" }}>
//             {i + 1}. {item.q}
//           </p>
//           {item.options.map((option, k) => {
//             const chosen = picked[i] === k;
//             const right = submitted && k === item.answer;
//             const wrong = submitted && chosen && k !== item.answer;
//             const color = right ? "#16a34a" : wrong ? "#dc2626" : chosen ? "#6366f1" : "var(--border-color, #e5e7eb)";
//             return (
//               <label key={k} style={{
//                 display: "flex", gap: "0.6rem", alignItems: "center", marginTop: "0.45rem",
//                 padding: "0.6rem 0.8rem", borderRadius: "8px", border: `2px solid ${color}`,
//                 cursor: submitted ? "default" : "pointer", color: "var(--text-primary, #1e293b)",
//               }}>
//                 <input type="radio" name={`quiz-q${i}`} checked={chosen} disabled={submitted}
//                   onChange={() => setPicked((prev) => ({ ...prev, [i]: k }))} />
//                 <span style={{ flex: 1 }}>{"ABCD"[k]}) {option}</span>
//                 {right && <span aria-label="Correct answer">✅</span>}
//                 {wrong && <span aria-label="Your wrong answer">❌</span>}
//               </label>
//             );
//           })}
//           {submitted && (
//             <p style={{ margin: "0.7rem 0 0", fontSize: "0.85rem", lineHeight: 1.6, color: "var(--text-secondary, #475569)" }}>
//               <strong>Explanation: </strong>{item.explanation}
//             </p>
//           )}
//         </fieldset>
//       ))}

//       <div role="status" style={{
//         textAlign: "center", padding: "1.25rem", borderRadius: "12px",
//         border: "2px solid #6366f1", background: "var(--card-bg, #f8fafc)", color: "var(--text-primary, #1e293b)",
//       }}>
//         {submitted ? (
//           <>
//             <p style={{ margin: 0, fontSize: "1.8rem", fontWeight: 800 }}>Score: {score} / {total} ({percent}%)</p>
//             <p>✅ Right: {score} &nbsp; ❌ Wrong: {total - score}</p>
//             <p>{percent >= 90 ? "🏆 Excellent!" : percent >= 70 ? "✅ Very Good!" : percent >= 50 ? "🟡 Average, Do some revision." : "🔴 Review the topics again and retry."}</p>
//             <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
//               <button type="button" style={quizBtn} onClick={retry}>Retry</button>
//               {nextPath && <Link href={nextPath} style={quizBtn}>Next Set →</Link>}
//             </div>
//           </>
//         ) : (
//           <>
//             <p style={{ marginTop: 0 }}>Attempted: {attempted} / {total}</p>
//             <button type="button" disabled={attempted < total} onClick={() => setSubmitted(true)}
//               style={{ ...quizBtn, opacity: attempted < total ? 0.5 : 1, cursor: attempted < total ? "not-allowed" : "pointer" }}>
//               Submit Exam
//             </button>
//           </>
//         )}
//       </div>
//     </div>
//   );
// };

// // ====================== DYNAMIC LIVE CODE EDITOR WRAPPER ======================
// // Har subject ka dynamic component sirf ek baar banta hai (module-level cache),
// // isse editor har render par remount nahi hota.

// type EditorComponent = ComponentType<{ initialCode?: string }>;
// const editorCache: Record<string, EditorComponent> = {};

// const getEditor = (subject: string): EditorComponent => {
//   const key = SUBJECT_CONFIG[subject] ? subject : "java";
//   if (!editorCache[key]) {
//     editorCache[key] = dynamic(SUBJECT_CONFIG[key].editorLoader, {
//       ssr: false,
//     }) as EditorComponent;
//   }
//   return editorCache[key];
// };

// const DynamicLiveEditor = ({
//   subject,
//   initialCode,
// }: {
//   subject: string;
//   initialCode?: string;
// }) => {
//   const Editor = getEditor(subject);
//   return <Editor initialCode={initialCode} />;
// };

// // ====================== MAIN BLOCK RENDERER ======================

// const RenderBlock = ({
//   block,
//   subject,
// }: {
//   block: ExtendedBlock;
//   subject: string;
// }) => {
//   switch (block.type) {

//     case "paragraph":
//       return block.isHtml
//         ? <p dangerouslySetInnerHTML={{ __html: block.text ?? "" }} />
//         : <p>{block.text}</p>;

//     case "subHeading":
//       return <h3 className={styles.subTitle}>{block.text}</h3>;

//     case "bulletList":
//       return (
//         <ul className={styles.pointList}>
//           {(block.items ?? []).map((item, i) => <RenderBulletItem key={i} item={item} />)}
//         </ul>
//       );

//     case "codeBox":
//       return (
//         <div className={styles.codeBox}>
//           <div className={styles.codeHeader}>
//             <span className={styles.codeLang}>{block.lang ?? subject.toUpperCase()}</span>
//             <span className={styles.codeLabel}>{block.label}</span>
//           </div>
//           <pre className={styles.code}>
//             <code>{(block.lines ?? []).join("\n")}</code>
//           </pre>
//         </div>
//       );

//     case "outputBox":
//       return (
//         <div className={styles.outputBox}>
//           <p className={styles.outputLabel}>Output</p>
//           <samp className={styles.outputText}>{(block.lines ?? []).join("\n")}</samp>
//         </div>
//       );

//     case "liveEditor":
//       return <DynamicLiveEditor subject={subject} initialCode={block.initialCode} />;

//     case "featureCards":
//       return <RenderFeatureCards items={block.items} />;

//     case "flowchart":
//       return <RenderFlowchart nodes={block.nodes} edges={block.edges} />;

//     case "comparisonTable":
//       return <RenderComparisonTable headers={block.headers} rows={block.rows} />;

//     case "prosConsTable":
//       return <RenderProsConsTable pros={block.pros} cons={block.cons} />;

//     case "architectureDiagram":
//       return <RenderArchitectureDiagram layers={block.layers} />;

//     case "interviewQA":
//       return <RenderInterviewQA items={block.items} />;

//     case "practiceQuestions":
//       return <RenderPracticeQuestions items={block.items} />;

//     case "quiz":
//       return <RenderQuiz key={block.id} questions={block.questions} nextPath={block.nextPath} />;

//     case "setCards":
//       return <RenderSetCards items={block.items} level={block.level} />;

//     default:
//       return null;
//   }
// };

// // ====================== CLIENT PAGE ======================
// // NOTE: <title>, meta description, canonical, OpenGraph ab yahan nahi hain.
// // Wo server wale page.tsx ke `generateMetadata` se aate hain.

// export default function ClientPage({
//   data,
//   subject,
//   topic, // eslint-disable-line @typescript-eslint/no-unused-vars
//   initialTopics,
// }: {
//   data: TopicData;
//   subject: string;
//   topic: string;
//   // Optional: server se sidebar topics pass karoge to wo initial HTML me crawlable honge
//   initialTopics?: unknown[];
// }) {
//   const [active, setActive]           = useState(data.articleHeader.title);
//   const [sidebarOpen, setSidebarOpen] = useState(false);
//   const [sbSearch, setSbSearch]       = useState("");
//   const [topicsData, setTopicsData]   = useState<unknown[]>(initialTopics ?? []);

//   const { darkMode, toggleTheme } = useTheme();

//   const { meta, breadcrumbs, articleHeader, infoCards, sections, faq, nav, sidebar } = data;

//   // Page ka structure: layout ke defaults, upar se JSON ke options
//   const pageConfig = data as TopicData & { layout?: string; options?: Partial<PageOptions> };
//   const ui: PageOptions = { ...(LAYOUTS[pageConfig.layout ?? "article"] ?? ALL_ON), ...pageConfig.options };

//   // Agar server se topics nahi mile to client par lazy load karo
//   useEffect(() => {
//     if (initialTopics && initialTopics.length > 0) return;
//     const config = SUBJECT_CONFIG[subject] ?? DEFAULT_CONFIG;
//     config.topicsLoader().then(setTopicsData).catch(() => setTopicsData([]));
//   }, [subject, initialTopics]);

//   const subjectConfig = SUBJECT_CONFIG[subject] ?? DEFAULT_CONFIG;

//   const handleLinkClick = (label: string) => {
//     setActive(label);
//     setSidebarOpen(false);
//   };

//   const filteredTopics = (topics: TopicItem[]) =>
//     sbSearch.trim() === ""
//       ? topics
//       : topics.filter(t => t.label.toLowerCase().includes(sbSearch.toLowerCase()));

//   const currentPath = usePathname();
//   const relatedArticles = useMemo(
//     () => getSeededRelatedArticles(subject, currentPath, 10),
//     [subject, currentPath]
//   );

//   // ---------- Sidebar drawers ----------
//   // User ne manually toggle kiya ho to wahi chalega, warna current page jis section me hai wo khula rahega.
//   const [drawerState, setDrawerState] = useState<Record<string, boolean>>({});
//   const trimSlash = (p: string) => p.replace(/\/+$/, "");
//   const isCurrentPath = (p: string) => trimSlash(p) === trimSlash(currentPath ?? "");

//   // ---------- Last updated date ----------
//   // JSON me meta.dateModified ho to wahi use hogi, warna aaj se 1 saal ke andar ki seeded random date
//   const lastUpdated = useMemo(() => {
//     const metaExtra = meta as typeof meta & { dateModified?: string };
//     return metaExtra.dateModified ?? toISODate(getSeededDate(currentPath ?? subject));
//   }, [meta, currentPath, subject]);

//   // ---------- JSON-LD (TechArticle + BreadcrumbList + FAQPage in one @graph) ----------
//   const jsonLd = useMemo(() => {
//     // Optional fields: data.meta me add karoge to automatically aa jayenge
//     const metaExtra = meta as typeof meta & {
//       datePublished?: string;
//       dateModified?: string;
//       image?: string;
//     };

//     const interviewFaq = sections.flatMap((section) =>
//       (section.blocks as ExtendedBlock[])
//         .filter((b): b is InterviewQABlock => b.type === "interviewQA")
//         .flatMap((b) => b.items.map((item) => ({ q: item.q, a: item.a })))
//     );

//     const allFaq = [...faq.items.map((i) => ({ q: i.q, a: i.a })), ...interviewFaq];

//     const graph: Record<string, unknown>[] = [
//       {
//         "@type": "TechArticle",
//         headline: articleHeader.title,
//         description: meta.description,
//         url: meta.canonical,
//         mainEntityOfPage: { "@type": "WebPage", "@id": meta.canonical },
//         inLanguage: "en-IN",
//         author: { "@type": "Person", name: "Ashish" },
//         publisher: {
//           "@type": "Organization",
//           name: SITE_NAME,
//           url: SITE_URL,
//         },
//         ...(metaExtra.datePublished ? { datePublished: metaExtra.datePublished } : {}),
//         dateModified: lastUpdated,
//         ...(metaExtra.image ? { image: toAbsoluteUrl(metaExtra.image) } : {}),
//       },
//       {
//         "@type": "BreadcrumbList",
//         itemListElement: breadcrumbs.map((crumb, i) => ({
//           "@type": "ListItem",
//           position: i + 1,
//           name: crumb.name,
//           // Last crumb (current page) ka path nahi hota to canonical use karo
//           item: crumb.path ? toAbsoluteUrl(crumb.path) : meta.canonical,
//         })),
//       },
//     ];

//     if (allFaq.length > 0) {
//       graph.push({
//         "@type": "FAQPage",
//         mainEntity: allFaq.map((item) => ({
//           "@type": "Question",
//           name: item.q,
//           acceptedAnswer: { "@type": "Answer", text: item.a },
//         })),
//       });
//     }

//     return { "@context": "https://schema.org", "@graph": graph };
//   }, [meta, articleHeader.title, breadcrumbs, sections, faq.items, lastUpdated]);

//   return (
//     <div className={`${styles.kkk} ${darkMode ? styles.dark : ""}`}>
//       <DarkModeVars />

//       <script
//         type="application/ld+json"
//         dangerouslySetInnerHTML={{
//           __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
//         }}
//       />

//       {ui.leftSidebar && (
//         <>
//           <button
//             className={styles.hamburger}
//             onClick={() => setSidebarOpen(!sidebarOpen)}
//             aria-label="Toggle sidebar menu"
//             aria-expanded={sidebarOpen}
//           >
//             <span className={styles.hLine} style={sidebarOpen ? { transform: "rotate(45deg) translate(5px,5px)" } : {}} />
//             <span className={styles.hLine} style={sidebarOpen ? { opacity: 0 } : {}} />
//             <span className={styles.hLine} style={sidebarOpen ? { transform: "rotate(-45deg) translate(5px,-5px)" } : {}} />
//           </button>

//           {sidebarOpen && <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />}
//         </>
//       )}

//       <div className={`${styles.page} ${ui.leftSidebar ? "" : "pd-noLeft"} ${ui.rightSidebar ? "" : "pd-noRight"}`}>

//         {/* Left Sidebar */}
//         {ui.leftSidebar && (
//           <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
//             <button className={styles.sidebarClose} onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">✕</button>

//             <div className={styles.sidebarHeader}>
//               <span className={styles.sidebarIcon}>{subjectConfig.icon}</span>
//               <span className={styles.sidebarTitle}>{subjectConfig.title}</span>
//               <button className={styles.themeToggle} onClick={toggleTheme} aria-label="Toggle dark mode">
//                 {darkMode ? "☀️" : "🌙"}
//               </button>
//             </div>

//             <div className={styles.sidebarSearch}>
//               <input
//                 type="search"
//                 placeholder="Search topics..."
//                 aria-label="Search topics"
//                 value={sbSearch}
//                 onChange={(e) => setSbSearch(e.target.value)}
//               />
//             </div>

//             <nav className={styles.sidebarNav} aria-label={`${subjectConfig.title} topics`}>
//               {(topicsData as SidebarSection[]).map((section) => {
//                 const visible = filteredTopics(section.topics);
//                 if (!visible.length) return null;

//                 const links = visible.map((t) => (
//                   <Link
//                     key={t.path}
//                     href={t.path}
//                     className={`${styles.sidebarLink} ${active === t.label ? styles.sidebarActive : ""}`}
//                     onClick={() => handleLinkClick(t.label)}
//                   >
//                     {active === t.label && <span className={styles.activeDot} />}
//                     {t.label}
//                   </Link>
//                 ));

//                 // Normal section (purana design)
//                 if (!section.collapsible) {
//                   return (
//                     <div key={section.heading}>
//                       <p className={styles.sidebarSection}>{section.heading}</p>
//                       {links}
//                     </div>
//                   );
//                 }

//                 // Drawer section
//                 const hasActive = section.topics.some((t) => isCurrentPath(t.path));
//                 const isOpen = sbSearch.trim() !== "" || (drawerState[section.heading] ?? hasActive);
//                 const drawerId = `drawer-${section.heading.replace(/\s+/g, "-").toLowerCase()}`;

//                 return (
//                   <div key={section.heading}>
//                     {/* Heading wahi purana <p> hai, to uski saari CSS (font, color, spacing) as-is lagegi.
//                         Button andar hai aur sab kuch parent se inherit karta hai. */}
//                     <p className={styles.sidebarSection}>
//                       <button
//                         type="button"
//                         aria-expanded={isOpen}
//                         aria-controls={drawerId}
//                         onClick={() =>
//                           setDrawerState((prev) => ({ ...prev, [section.heading]: !isOpen }))
//                         }
//                         style={{
//                           all: "unset",
//                           boxSizing: "border-box",
//                           width: "100%",
//                           display: "flex",
//                           justifyContent: "space-between",
//                           alignItems: "center",
//                           cursor: "pointer",
//                           fontSize: "0.85em", // heading ka size: 0.85em = parent ka 85%. Aur chhota chahiye to 0.8em / 0.75em karo
//                         }}
//                       >
//                         <span>{section.heading}</span>
//                         <span
//                           aria-hidden="true"
//                           style={{
//                             fontSize: "0.75em",
//                             transition: "transform 0.2s ease",
//                             transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
//                           }}
//                         >
//                           ▼
//                         </span>
//                       </button>
//                     </p>
//                     <div
//                       id={drawerId}
//                       hidden={!isOpen}
//                       style={{ maxHeight: "320px", overflowY: "auto" }}
//                     >
//                       {links}
//                     </div>
//                   </div>
//                 );
//               })}
//             </nav>
//           </aside>
//         )}

//         {/* Main Content */}
//         <main className={styles.main}>
//           {!ui.leftSidebar && (
//             <button className={styles.themeToggle} onClick={toggleTheme} aria-label="Toggle dark mode" style={{ float: "right" }}>
//               {darkMode ? "☀️" : "🌙"}
//             </button>
//           )}

//           <nav className={styles.breadcrumb} aria-label="Breadcrumb">
//             <ul>
//               {breadcrumbs.map((crumb, i) => (
//                 <li key={i} style={{ display: "inline" }}>
//                   {crumb.path
//                     ? <Link href={crumb.path} style={{ color: "#4f46e5" }}>{crumb.name}</Link>
//                     : <span aria-current="page">{crumb.name}</span>}
//                   {i < breadcrumbs.length - 1 && <span aria-hidden="true"> › </span>}
//                 </li>
//               ))}
//             </ul>
//           </nav>

//           <article className={styles.article}>
//             <header className={styles.titleWrap}>
//               <span className={styles.titleBadge}>{articleHeader.badge}</span>
//               <h1>{articleHeader.title}</h1>
//               <p>{articleHeader.subtitle}</p>
//               <p style={{ fontSize: "0.8rem", color: "var(--text-secondary, #6b7280)" }}>
//                 Last updated: <time dateTime={lastUpdated}>{formatDate(lastUpdated)}</time>
//               </p>
//             </header>

//             {ui.infoCards && (
//               <div className={styles.infoCards}>
//                 {infoCards.map((card, i) => (
//                   <div key={i} className={styles.infoCard}>
//                     <span>{card.icon}</span>
//                     <div>
//                       <p>{card.label}</p>
//                       <p>{card.value}</p>
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             )}

//             {sections.map((section) => (
//               <section key={section.sectionId} className={styles.contentBox}>
//                 <h2 id={section.sectionId}>{section.title}</h2>
//                 {(section.blocks as ExtendedBlock[]).map((block, i) => (
//                   <RenderBlock key={i} block={block} subject={subject} />
//                 ))}
//               </section>
//             ))}

//             {ui.faq && (
//               <section className={styles.contentBox}>
//                 <h2>{faq.title}</h2>
//                 <RenderFAQAccordion items={faq.items} />
//               </section>
//             )}

//             {ui.nav && (
//               <footer className={styles.articleFooter}>
//                 <Link href={nav.prev.path} rel="prev" className={styles.navBtn}>← {nav.prev.label}</Link>
//                 <Link href={nav.next.path} rel="next" className={styles.navBtn}>{nav.next.label} →</Link>
//               </footer>
//             )}
//           </article>
//         </main>

//         {/* Right Sidebar */}
//         {ui.rightSidebar && (
//           <aside className={styles.right}>
//             <section className={styles.rightCard}>
//               <h3 className={styles.rightCardTitle}>⚡ Quick Facts</h3>
//               {sidebar.quickFacts.map((f, i) => (
//                 <div key={i} className={styles.factRow}>
//                   <strong>{f.dt}</strong>
//                   <span>{f.dd}</span>
//                 </div>
//               ))}
//             </section>

//             <section className={styles.rightCard}>
//               <h3 className={styles.rightCardTitle}>📰 Related Articles</h3>
//               <ul className={styles.relatedList}>
//                 {relatedArticles.map((article, i) => (
//                   <li key={i} className={styles.relatedItem}>
//                     <span className={styles.relatedDot} />
//                     <Link href={article.path} className={styles.relatedLink}>{article.label}</Link>
//                   </li>
//                 ))}
//               </ul>
//             </section>

//             <section className={styles.rightCard}>
//               <h3 className={styles.rightCardTitle}>🏷️ Related Tags</h3>
//               <div className={styles.tagsWrap}>
//                 {sidebar.tags.map((tag, i) => (
//                   <span key={i} className={styles.tag}>{tag}</span>
//                 ))}
//               </div>
//             </section>
//           </aside>
//         )}

//       </div>
//     </div>
//   );
// }


"use client";

import Link from "next/link";
import { useState, useEffect, useMemo, ComponentType } from "react";
import dynamic from "next/dynamic";

import styles from "@/app/styles/pagedata.module.css";
import { useTheme } from "@/app/components/themecontext";
import { TopicData, Block, BulletItem } from "@/lib/types";
import { getSeededRelatedArticles } from "@/lib/getRelatedArticles";
import { usePathname } from "next/navigation";

// ====================== SITE CONSTANTS ======================

const SITE_URL = "https://techsustainify.com";
const SITE_NAME = "Tech Sustainify";

const toAbsoluteUrl = (path: string) =>
  path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

// ====================== AUTO UPDATE DATE ======================
// Aaj se 0 se 365 din pichhe ki date, page ke path se seed hoti hai (har page ke liye stable).
// JSON me meta.dateModified (ya meta.schemaDateModified) likhoge aur wo 1 saal ke andar hogi to wahi use hogi.

const hashString = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const getSeededDate = (seed: string): Date => {
  const daysBack = hashString(seed) % 366;
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - daysBack);
  return d;
};

const toISODate = (d: Date) => d.toISOString().slice(0, 10);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// ====================== SUBJECT CONFIG MAP ======================
// Naya subject add karna ho to sirf yahan ek entry add karo.

interface SubjectConfig {
  icon: string;
  title: string;
  editorLoader: () => Promise<{ default: ComponentType<{ initialCode?: string }> }>;
  topicsLoader: () => Promise<unknown[]>;
}

const SUBJECT_CONFIG: Record<string, SubjectConfig> = {
  java: {
    icon: "☕",
    title: "Java Tutorials",
    editorLoader: () => import("@/app/components/code-editor/java/page"),
    topicsLoader: () => import("@/app/topic/java/page").then((m) => m.javaTopicsData),
  },
  j2ee: {
    icon: "🏢",
    title: "J2EE Tutorials",
    // J2EE ka alag editor nahi hai, isliye Java wala editor use kiya hai
    editorLoader: () => import("@/app/components/code-editor/java/page"),
    topicsLoader: () => import("@/app/topic/j2ee/page").then((m) => m.j2eeTopicsData),
  },
  mongodb: {
    icon: "🍃",
    title: "MongoDB Tutorials",
    // MongoDB queries JavaScript jaisi hoti hain, isliye JavaScript editor use kiya hai
    editorLoader: () => import("@/app/components/code-editor/javascript/page"),
    topicsLoader: () => import("@/app/topic/mongodb/page").then((m) => m.mongodbTopicsData),
  },
  django: {
    icon: "🎸",
    title: "Django Tutorials",
    // Django Python par chalta hai, isliye Python editor use kiya hai
    editorLoader: () => import("@/app/components/code-editor/python/page"),
    topicsLoader: () => import("@/app/topic/django/page").then((m) => m.djangoTopicsData),
  },
  dsa: {
    icon: "🧠",
    title: "DSA Tutorials",
    // DSA ke liye abhi Python editor rakha hai. C++ ya Java chahiye to path badal do
    editorLoader: () => import("@/app/components/code-editor/python/page"),
    topicsLoader: () => import("@/app/topic/dsa/page").then((m) => m.dsaTopicsData),
  },
  python: {
    icon: "🐍",
    title: "Python Tutorials",
    editorLoader: () => import("@/app/components/code-editor/python/page"),
    topicsLoader: () => import("@/app/topic/python/page").then((m) => m.pythonTopicsData),
  },
  c: {
    icon: "🔵",
    title: "C Language Tutorials",
    editorLoader: () => import("@/app/components/code-editor/c/page"),
    topicsLoader: () => import("@/app/topic/c/page").then((m) => m.cTopicsData),
  },
  cpp: {
    icon: "⚡",
    title: "C++ Tutorials",
    editorLoader: () => import("@/app/components/code-editor/cpp/page"),
    topicsLoader: () => import("@/app/topic/cpp/page").then((m) => m.cppTopicsData),
  },
  sql: {
    icon: "🗄️",
    title: "SQL Tutorials",
    editorLoader: () => import("@/app/components/code-editor/sql/page"),
    topicsLoader: () => import("@/app/topic/sql/page").then((m) => m.sqlTopicsData),
  },
  html: {
    icon: "🌐",
    title: "HTML Tutorials",
    editorLoader: () => import("@/app/components/code-editor/html/page"),
    topicsLoader: () => import("@/app/topic/html/page").then((m) => m.htmlTopicsData),
  },
  css: {
    icon: "🎨",
    title: "CSS Tutorials",
    editorLoader: () =>
      import("@/app/components/code-editor/css/page").then((m) => {
        function CssEditor({ initialCode }: { initialCode?: string }) {
          return <m.default initialCss={initialCode} />;
        }
        return { default: CssEditor };
      }),
    topicsLoader: () => import("@/app/topic/css/page").then((m) => m.cssTopicsData),
  },
  javascript: {
    icon: "💛",
    title: "JavaScript Tutorials",
    editorLoader: () => import("@/app/components/code-editor/javascript/page"),
    topicsLoader: () => import("@/app/topic/javascript/page").then((m) => m.javascriptTopicsData),
  },
  react: {
    icon: "⚛️",
    title: "React.js Tutorials",
    editorLoader: () => import("@/app/components/code-editor/react/page"),
    topicsLoader: () => import("@/app/topic/react/page").then((m) => m.reactTopicsData),
  },
  node: {
    icon: "🟢",
    title: "Node.js Tutorials",
    editorLoader: () => import("@/app/components/code-editor/node/page"),
    topicsLoader: () => import("@/app/topic/node/page").then((m) => m.nodeTopicsData),
  },
  kotlin: {
    icon: "🎯",
    title: "Kotlin Tutorials",
    editorLoader: () => import("@/app/components/code-editor/kotlin/page"),
    topicsLoader: () => import("@/app/topic/kotlin/page").then((m) => m.kotlinTopicsData),
  },
  swift: {
    icon: "🍎",
    title: "Swift Tutorials",
    editorLoader: () => import("@/app/components/code-editor/swift/page"),
    topicsLoader: () => import("@/app/topic/swift/page").then((m) => m.swiftTopicsData),
  },
  rust: {
    icon: "🦀",
    title: "Rust Tutorials",
    editorLoader: () => import("@/app/components/code-editor/rust/page"),
    topicsLoader: () => import("@/app/topic/rust/page").then((m) => m.rustTopicsData),
  },
  go: {
    icon: "🐹",
    title: "Go Tutorials",
    editorLoader: () => import("@/app/components/code-editor/go/page"),
    topicsLoader: () => import("@/app/topic/go/page").then((m) => m.goTopicsData),
  },
  ruby: {
    icon: "💎",
    title: "Ruby Tutorials",
    editorLoader: () => import("@/app/components/code-editor/ruby/page"),
    topicsLoader: () => import("@/app/topic/ruby/page").then((m) => m.rubyTopicsData),
  },
  php: {
    icon: "🐘",
    title: "PHP Tutorials",
    editorLoader: () => import("@/app/components/code-editor/php/page"),
    topicsLoader: () => import("@/app/topic/php/page").then((m) => m.phpTopicsData),
  },
};

// Fallback agar subject config mein na ho
const DEFAULT_CONFIG: SubjectConfig = SUBJECT_CONFIG["java"];

// ====================== INTERFACES ======================

interface FAQItem { q: string; a: string; }
interface TopicItem { label: string; path: string; }
// collapsible: true likhoge to wo section drawer (open/close) ban jayega
interface SidebarSection { heading: string; topics: TopicItem[]; collapsible?: boolean; }

interface FeatureCardItem { icon: string; title: string; text: string; }
interface FlowchartNode { id: string; label: string; sublabel: string; type: "start" | "process" | "data" | "decision" | "end"; }
interface FlowchartEdge { from: string; to: string; label?: string; }
interface ArchLayer { label: string; color: string; items: string[]; }
interface ProConItem { title: string; text: string; }
interface InterviewQAItem { q: string; a: string; tag: string; }
interface PracticeQItem { q: string; a: string; difficulty: string; }

// level aur text optional hain
interface SetCardItem { title: string; level?: string; text?: string; path: string; count?: number; color?: string; }

// ====================== EXTENDED BLOCK TYPE ======================

type FeatureCardsBlock    = { type: "featureCards";        items: FeatureCardItem[] };
type FlowchartBlock       = { type: "flowchart";           nodes: FlowchartNode[]; edges: FlowchartEdge[] };
type ComparisonTableBlock = { type: "comparisonTable";     headers: string[]; rows: string[][] };
type ProsConsTableBlock   = { type: "prosConsTable";       pros: ProConItem[]; cons: ProConItem[] };
type ArchDiagramBlock     = { type: "architectureDiagram"; layers: ArchLayer[] };
type InterviewQABlock     = { type: "interviewQA";         items: InterviewQAItem[] };
type PracticeQBlock       = { type: "practiceQuestions";   items: PracticeQItem[] };
// block ke upar "level" (heading)
type SetCardsBlock        = { type: "setCards";            level?: string; items: SetCardItem[] };

type ExtendedBlock =
  | Block
  | FeatureCardsBlock
  | FlowchartBlock
  | ComparisonTableBlock
  | ProsConsTableBlock
  | ArchDiagramBlock
  | InterviewQABlock
  | PracticeQBlock
  | SetCardsBlock
  | QuizBlock;

interface QuizQuestion { q: string; options: string[]; answer: number; explanation: string; } // answer: 0 = A
type QuizBlock = { type: "quiz"; id: string; questions: QuizQuestion[]; nextPath?: string };

// ====================== PAGE LAYOUTS ======================
// JSON me "layout" likho. Kisi ek page me chhota badlav chahiye to "options" use karo.
// Naya layout add karna ho to sirf yahan ek entry add karo.

interface PageOptions {
  leftSidebar: boolean;
  rightSidebar: boolean;
  infoCards: boolean;
  faq: boolean;
  nav: boolean;
}

const ALL_ON: PageOptions = { leftSidebar: true, rightSidebar: true, infoCards: true, faq: true, nav: true };

const LAYOUTS: Record<string, PageOptions> = {
  article:  ALL_ON,                                                  // default (purana design)
  wide:     { ...ALL_ON, rightSidebar: false },                      // right sidebar nahi
  quizHome: { ...ALL_ON, leftSidebar: false, rightSidebar: false },  // sirf beech ka content
};

// ====================== DARK MODE CSS VARIABLES ======================

const DarkModeVars = () => (
  <style>{`
    .${styles.dark} {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --border-color: #334155;
      --text-primary: #f1f5f9;
      --text-secondary: #94a3b8;
    }
    .${styles.dark} .dm-answer-box {
      background: #1e3a2e !important;
      border-color: #166534 !important;
      color: #86efac !important;
    }
    .${styles.dark} .dm-interview-answer {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }
    .${styles.dark} .dm-interview-btn {
      background: #1e293b !important;
    }
    .${styles.dark} .dm-interview-btn:hover {
      background: #263248 !important;
    }
    .${styles.dark} .dm-practice-card {
      background: #1e293b !important;
      border-color: #334155 !important;
    }
    .${styles.dark} .dm-flowchart-wrap {
      background: #1e293b !important;
      border-color: #334155 !important;
    }
    .${styles.dark} .dm-edge-label {
      background: #1e293b !important;
      color: #94a3b8 !important;
    }
    .${styles.dark} .dm-table-even {
      background: #1e293b !important;
    }
    .${styles.dark} .dm-table-odd {
      background: #0f172a !important;
    }
    .${styles.dark} .dm-table-cell-primary {
      color: #f1f5f9 !important;
    }
    .${styles.dark} .dm-table-cell-secondary {
      color: #94a3b8 !important;
    }
    .${styles.dark} .dm-feature-card {
      background: #1e293b !important;
      border-color: #334155 !important;
    }
    .${styles.dark} .dm-feature-card p {
      color: #94a3b8 !important;
    }
    .${styles.dark} .dm-arch-item {
      color: #f1f5f9 !important;
    }
    .${styles.dark} .dm-arch-caption {
      color: #64748b !important;
    }
    .${styles.dark} .dm-pros-cons-row {
      border-color: #450a0a !important;
    }
    .${styles.dark} .dm-pros-pros-row {
      border-color: #052e16 !important;
    }
    .pd-noLeft.pd-noRight { display: block !important; }
    .pd-noLeft.pd-noRight > main {
      width: 100% !important;
      max-width: 1000px !important;
      margin: 0 auto !important;
    }
    @media (min-width: 1100px) {
      .pd-noRight:not(.pd-noLeft) { grid-template-columns: 260px minmax(0, 1fr) !important; }
    }
    @media (max-width: 640px) {
      .pros-cons-grid { grid-template-columns: 1fr !important; }
    }
  `}</style>
);

// ====================== BULLET ITEM RENDERER ======================

const RenderBulletItem = ({ item }: { item: BulletItem }) => {
  if (item.html) {
    return (
      <li className={styles.pointItem}>
        <span className={styles.bullet}>▶</span>
        <div><p dangerouslySetInnerHTML={{ __html: item.html }} /></div>
      </li>
    );
  }
  return (
    <li className={styles.pointItem}>
      <span className={styles.bullet}>▶</span>
      <div>
        <p>
          {item.strong && <strong>{item.strong}</strong>}
          {item.text && (item.isHtml ?
            <span dangerouslySetInnerHTML={{ __html: item.text }} /> : item.text)}
        </p>
      </div>
    </li>
  );
};

// ====================== FEATURE CARDS ======================

const RenderFeatureCards = ({ items }: { items: FeatureCardItem[] }) => (
  <div style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
    gap: "1rem",
    margin: "1.5rem 0"
  }}>
    {items.map((item, i) => (
      <div key={i} className="dm-feature-card" style={{
        display: "flex",
        gap: "0.75rem",
        padding: "1rem 1.1rem",
        borderRadius: "10px",
        border: "1px solid var(--border-color, #e5e7eb)",
        background: "var(--card-bg, #f8fafc)",
        transition: "box-shadow 0.2s",
      }}>
        <span style={{ fontSize: "1.5rem", flexShrink: 0 }}>{item.icon}</span>
        <div>
          <strong style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.9rem", color: "var(--text-primary, #1e293b)" }}>
            {item.title}
          </strong>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary, #6b7280)", lineHeight: 1.5 }}>
            {item.text}
          </p>
        </div>
      </div>
    ))}
  </div>
);

// ====================== FLOWCHART ======================

const nodeColors: Record<string, string> = {
  start:    "#6366f1",
  process:  "#0ea5e9",
  data:     "#10b981",
  decision: "#f59e0b",
  end:      "#22c55e",
};

const RenderFlowchart = ({ nodes, edges }: { nodes: FlowchartNode[]; edges: FlowchartEdge[] }) => {
  return (
    <div className="dm-flowchart-wrap" style={{
      overflowX: "auto",
      margin: "1.5rem 0",
      padding: "1.5rem 1rem",
      borderRadius: "12px",
      border: "1px solid var(--border-color, #e5e7eb)",
      background: "var(--card-bg, #f8fafc)",
    }}>
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0,
        minWidth: "280px",
      }}>
        {nodes.map((node, i) => (
          <div key={node.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
            <div style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "0.75rem 1.5rem",
              borderRadius: node.type === "decision" ? "8px" : "10px",
              background: nodeColors[node.type] ?? "#6366f1",
              color: "#fff",
              textAlign: "center",
              width: "clamp(200px, 60%, 400px)",
              boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
              border: node.type === "decision" ? "2px dashed rgba(255,255,255,0.5)" : "none",
            }}>
              <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{node.label}</span>
              <span style={{ fontSize: "0.75rem", opacity: 0.85, marginTop: "0.2rem" }}>{node.sublabel}</span>
            </div>

            {i < nodes.length - 1 && (() => {
              const edge = edges.find(e => e.from === node.id);
              return (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", margin: "4px 0" }}>
                  {edge?.label && (
                    <span className="dm-edge-label" style={{
                      fontSize: "0.7rem",
                      color: "var(--text-secondary, #6b7280)",
                      background: "var(--card-bg, #f8fafc)",
                      padding: "1px 6px",
                      borderRadius: "4px",
                    }}>{edge.label}</span>
                  )}
                  <svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true">
                    <line x1="12" y1="0" x2="12" y2="20" stroke="#94a3b8" strokeWidth="2"/>
                    <polygon points="6,16 18,16 12,28" fill="#94a3b8"/>
                  </svg>
                </div>
              );
            })()}
          </div>
        ))}
      </div>
      <p className="dm-arch-caption" style={{
        textAlign: "center", fontSize: "0.75rem",
        color: "var(--text-secondary, #9ca3af)",
        marginTop: "1rem", marginBottom: 0
      }}>
        Code Execution Flow — from source to output
      </p>
    </div>
  );
};

// ====================== COMPARISON TABLE ======================

const RenderComparisonTable = ({ headers, rows }: { headers: string[]; rows: string[][] }) => (
  <div style={{ overflowX: "auto", margin: "1.5rem 0" }}>
    <table style={{
      width: "100%",
      borderCollapse: "collapse",
      fontSize: "0.85rem",
      borderRadius: "10px",
      overflow: "hidden",
      border: "1px solid var(--border-color, #e5e7eb)",
    }}>
      <thead>
        <tr style={{ background: "#6366f1", color: "#fff" }}>
          {headers.map((h, i) => (
            <th key={i} scope="col" style={{ padding: "0.7rem 1rem", textAlign: "left", fontWeight: 600, whiteSpace: "nowrap" }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, ri) => (
          <tr key={ri} className={ri % 2 === 0 ? "dm-table-even" : "dm-table-odd"}
            style={{ background: ri % 2 === 0 ? "var(--card-bg, #f8fafc)" : "var(--bg, #fff)" }}>
            {row.map((cell, ci) => (
              <td key={ci}
                className={ci === 0 ? "dm-table-cell-primary" : "dm-table-cell-secondary"}
                style={{
                  padding: "0.65rem 1rem",
                  borderTop: "1px solid var(--border-color, #f1f5f9)",
                  fontWeight: ci === 0 ? 600 : 400,
                  color: ci === 0
                    ? "var(--text-primary, #1e293b)"
                    : "var(--text-secondary, #475569)",
                }}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// ====================== PROS & CONS TABLE ======================

const RenderProsConsTable = ({ pros, cons }: { pros: ProConItem[]; cons: ProConItem[] }) => (
  <div
    className="pros-cons-grid"
    style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "1.25rem",
      margin: "1.5rem 0",
    }}
  >
    {/* Pros */}
    <div style={{ borderRadius: "12px", border: "1px solid #bbf7d0", overflow: "hidden" }}>
      <div style={{ background: "#16a34a", color: "#fff", padding: "0.7rem 1rem", fontWeight: 700, fontSize: "0.95rem" }}>
        ✅ Advantages
      </div>
      <div style={{ padding: "0.5rem 0" }}>
        {pros.map((p, i) => (
          <div key={i} className="dm-pros-pros-row" style={{
            padding: "0.6rem 1rem",
            borderBottom: i < pros.length - 1 ? "1px solid #f0fdf4" : "none",
          }}>
            <strong style={{ display: "block", fontSize: "0.85rem", color: "#15803d", marginBottom: "2px" }}>
              {p.title}
            </strong>
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary, #4b5563)" }}>{p.text}</span>
          </div>
        ))}
      </div>
    </div>

    {/* Cons */}
    <div style={{ borderRadius: "12px", border: "1px solid #fecaca", overflow: "hidden" }}>
      <div style={{ background: "#dc2626", color: "#fff", padding: "0.7rem 1rem", fontWeight: 700, fontSize: "0.95rem" }}>
        ❌ Disadvantages
      </div>
      <div style={{ padding: "0.5rem 0" }}>
        {cons.map((c, i) => (
          <div key={i} className="dm-pros-cons-row" style={{
            padding: "0.6rem 1rem",
            borderBottom: i < cons.length - 1 ? "1px solid #fef2f2" : "none",
          }}>
            <strong style={{ display: "block", fontSize: "0.85rem", color: "#b91c1c", marginBottom: "2px" }}>
              {c.title}
            </strong>
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary, #4b5563)" }}>{c.text}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ====================== ARCHITECTURE DIAGRAM ======================

const RenderArchitectureDiagram = ({ layers }: { layers: ArchLayer[] }) => (
  <div style={{
    margin: "1.5rem 0",
    borderRadius: "14px",
    overflow: "hidden",
    border: "1px solid var(--border-color, #e5e7eb)",
    fontFamily: "monospace",
  }}>
    {layers.map((layer, i) => (
      <div key={i} style={{
        borderBottom: i < layers.length - 1 ? "1px solid rgba(255,255,255,0.15)" : "none",
      }}>
        <div style={{
          background: layer.color,
          color: "#fff",
          padding: "0.5rem 1.2rem",
          fontWeight: 700,
          fontSize: "0.82rem",
          letterSpacing: "0.04em",
        }}>
          {layer.label}
        </div>
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          padding: "0.75rem 1.2rem",
          background: layer.color + "18",
        }}>
          {layer.items.map((item, j) => (
            <span key={j} className="dm-arch-item" style={{
              background: layer.color + "25",
              border: `1px solid ${layer.color}55`,
              color: "var(--text-primary, #1e293b)",
              borderRadius: "6px",
              padding: "0.3rem 0.75rem",
              fontSize: "0.8rem",
              fontFamily: "monospace",
            }}>{item}</span>
          ))}
        </div>
      </div>
    ))}
    <p className="dm-arch-caption" style={{
      textAlign: "center",
      fontSize: "0.72rem",
      color: "var(--text-secondary, #9ca3af)",
      margin: "0.6rem 0",
    }}>
      Architecture Diagram
    </p>
  </div>
);

// ====================== INTERVIEW Q&A ======================

const tagColors: Record<string, string> = {
  "Must Know":        "#6366f1",
  "Frequently Asked": "#0ea5e9",
  "Common Trap":      "#ef4444",
  "Current Affairs":  "#10b981",
};

const RenderInterviewQA = ({ items }: { items: InterviewQAItem[] }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", margin: "1.25rem 0" }}>
      {items.map((item, i) => {
        const isOpen = openIdx === i;
        return (
          <div key={i} style={{
            borderRadius: "10px",
            border: "1px solid var(--border-color, #e5e7eb)",
            overflow: "hidden",
          }}>
            <button
              onClick={() => setOpenIdx(isOpen ? null : i)}
              className="dm-interview-btn"
              aria-expanded={isOpen}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.85rem 1.1rem",
                background: "var(--card-bg, #f8fafc)",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{
                fontWeight: 600,
                fontSize: "0.88rem",
                color: "var(--text-primary, #1e293b)",
                flex: 1,
              }}>
                {item.q}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
                <span style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: "20px",
                  color: "#fff",
                  background: tagColors[item.tag] ?? "#6366f1",
                  whiteSpace: "nowrap",
                }}>{item.tag}</span>
                <span style={{ color: "#6366f1", fontSize: "1rem" }}>{isOpen ? "▲" : "▼"}</span>
              </div>
            </button>

            <div
              className="dm-interview-answer"
              aria-hidden={!isOpen}
              style={{
                padding: isOpen ? "0.85rem 1.1rem" : "0",
                maxHeight: isOpen ? "600px" : "0",
                overflow: "hidden",
                transition: "max-height 0.25s ease, padding 0.25s ease",
                background: "var(--bg, #fff)",
                borderTop: isOpen ? "1px solid var(--border-color, #e5e7eb)" : "none",
                fontSize: "0.85rem",
                lineHeight: 1.7,
                color: "var(--text-secondary, #374151)",
              }}
            >
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ====================== FAQ SECTION (Accordion) ======================

const RenderFAQAccordion = ({ items }: { items: FAQItem[] }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", margin: "1.25rem 0" }}>
      {items.map((item, i) => {
        const isOpen = openIdx === i;
        return (
          <div key={i} style={{
            borderRadius: "10px",
            border: "1px solid var(--border-color, #e5e7eb)",
            overflow: "hidden",
          }}>
            <button
              onClick={() => setOpenIdx(isOpen ? null : i)}
              className="dm-interview-btn"
              aria-expanded={isOpen}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.85rem 1.1rem",
                background: "var(--card-bg, #f8fafc)",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{
                fontWeight: 600,
                fontSize: "0.88rem",
                color: "var(--text-primary, #1e293b)",
                flex: 1,
              }}>
                {item.q}
              </span>
              <span style={{ color: "#6366f1", fontSize: "1rem", flexShrink: 0 }}>
                {isOpen ? "▲" : "▼"}
              </span>
            </button>

            <div
              className="dm-interview-answer"
              aria-hidden={!isOpen}
              style={{
                padding: isOpen ? "0.85rem 1.1rem" : "0",
                maxHeight: isOpen ? "600px" : "0",
                overflow: "hidden",
                transition: "max-height 0.25s ease, padding 0.25s ease",
                background: "var(--bg, #fff)",
                borderTop: isOpen ? "1px solid var(--border-color, #e5e7eb)" : "none",
                fontSize: "0.85rem",
                lineHeight: 1.7,
                color: "var(--text-secondary, #374151)",
              }}
            >
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ====================== PRACTICE QUESTIONS ======================

const difficultyColors: Record<string, string> = {
  Easy:   "#16a34a",
  Medium: "#d97706",
  Hard:   "#dc2626",
  "Must Know":        "#6366f1",
  "Frequently Asked": "#0ea5e9",
  "Common Trap":      "#ef4444",
  Advanced:           "#7c3aed",
};

const RenderPracticeQuestions = ({ items }: { items: PracticeQItem[] }) => {
  const [revealed, setRevealed] = useState<number[]>([]);
  const toggle = (i: number) =>
    setRevealed(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", margin: "1.25rem 0" }}>
      {items.map((item, i) => {
        const isRevealed = revealed.includes(i);
        return (
          <div key={i} className="dm-practice-card" style={{
            borderRadius: "10px",
            border: "1px solid var(--border-color, #e5e7eb)",
            padding: "1rem 1.2rem",
            background: "var(--card-bg, #f8fafc)",
          }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.75rem"
            }}>
              <p style={{
                margin: 0, fontWeight: 600, fontSize: "0.88rem",
                color: "var(--text-primary, #1e293b)",
                flex: 1, lineHeight: 1.5,
                whiteSpace: "pre-wrap",
              }}>
                {item.q}
              </p>
              <span style={{
                fontSize: "0.68rem",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "20px",
                color: "#fff",
                background: difficultyColors[item.difficulty] ?? "#6366f1",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}>{item.difficulty}</span>
            </div>

            <div
              className="dm-answer-box"
              aria-hidden={!isRevealed}
              style={{
                maxHeight: isRevealed ? "1000px" : "0",
                whiteSpace: "pre-wrap",
                overflow: "hidden",
                transition: "max-height 0.25s ease",
                padding: isRevealed ? "0.8rem 1rem" : "0",
                borderRadius: "8px",
                background: "#f0fdf4",
                border: isRevealed ? "1px solid #bbf7d0" : "none",
                fontSize: "0.83rem",
                lineHeight: 1.7,
                color: "#166534",
                marginBottom: isRevealed ? "0.5rem" : "0",
              }}
            >
              <strong style={{ display: "block", marginBottom: "0.3rem", fontSize: "0.75rem" }}>
                ✅ Answer
              </strong>
              {item.a}
            </div>

            <button
              onClick={() => toggle(i)}
              aria-expanded={isRevealed}
              style={{
                marginTop: "0.25rem",
                padding: isRevealed ? "0.3rem 0.8rem" : "0.45rem 1rem",
                borderRadius: "6px",
                border: isRevealed
                  ? "1px solid var(--border-color, #d1d5db)"
                  : "1px solid #6366f1",
                background: "transparent",
                color: isRevealed ? "var(--text-secondary, #6b7280)" : "#6366f1",
                cursor: "pointer",
                fontSize: isRevealed ? "0.75rem" : "0.8rem",
                fontWeight: isRevealed ? 400 : 600,
              }}
            >
              {isRevealed ? "Hide Answer" : "👁 Reveal Answer"}
            </button>
          </div>
        );
      })}
    </div>
  );
};

// ====================== SET CARDS (Quiz sets) ======================
// level ka heading card-grid ke upar dikhta hai (jaise "Basic Level").
// Card ke andar wala level badge hata diya, kyunki heading aa gayi hai.

const RenderSetCards = ({ items, level }: { items: SetCardItem[]; level?: string }) => {
  const headingColor = items[0]?.color ?? "#6366f1";

  return (
    <div style={{ margin: "2rem 0" }}>
      {level && (
        <h3 style={{
          margin: "0 0 0.9rem",
          paddingLeft: "0.7rem",
          borderLeft: `5px solid ${headingColor}`,
          fontSize: "1.25rem",
          fontWeight: 800,
          color: "var(--text-primary, #1e293b)",
        }}>
          {level} Level
        </h3>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))",
        gap: "1rem",
      }}>
        {items.map((item) => {
          const color = item.color ?? "#6366f1";
          return (
            <Link key={item.path} href={item.path} style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.5rem",
              padding: "1.1rem",
              borderRadius: "14px",
              border: "1px solid var(--border-color, #e5e7eb)",
              borderLeft: `6px solid ${color}`,
              background: "var(--card-bg, #f8fafc)",
              textDecoration: "none",
            }}>
              <strong style={{ fontSize: "1.1rem", color: "var(--text-primary, #1e293b)" }}>{item.title}</strong>
              {item.text && (
                <span style={{ fontSize: "0.85rem", color: "var(--text-secondary, #6b7280)", flex: 1 }}>{item.text}</span>
              )}
              <span style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-secondary, #6b7280)" }}>
                <span>{item.count ? `${item.count} questions` : ""}</span>
                <b style={{ color }}>Start →</b>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

// ====================== QUIZ / EXAM (score ke saath) ======================

const quizBtn = {
  padding: "0.6rem 1.4rem", borderRadius: "8px", border: "1px solid #6366f1",
  background: "#6366f1", color: "#fff", fontWeight: 700, cursor: "pointer", textDecoration: "none",
} as const;

const RenderQuiz = ({ questions, nextPath }: { questions: QuizQuestion[]; nextPath?: string }) => {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const total = questions.length;
  const attempted = Object.keys(picked).length;
  const score = questions.filter((item, i) => picked[i] === item.answer).length;
  const percent = Math.round((score / total) * 100);

  const retry = () => { setPicked({}); setSubmitted(false); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", margin: "1.25rem 0" }}>
      {questions.map((item, i) => (
        <fieldset key={i} style={{
          margin: 0, minWidth: 0, borderRadius: "12px", padding: "1rem 1.1rem",
          border: "1px solid var(--border-color, #e5e7eb)", background: "var(--card-bg, #f8fafc)",
        }}>
          <p style={{ margin: "0 0 0.7rem", fontWeight: 600, whiteSpace: "pre-wrap", color: "var(--text-primary, #1e293b)" }}>
            {i + 1}. {item.q}
          </p>
          {item.options.map((option, k) => {
            const chosen = picked[i] === k;
            const right = submitted && k === item.answer;
            const wrong = submitted && chosen && k !== item.answer;
            const color = right ? "#16a34a" : wrong ? "#dc2626" : chosen ? "#6366f1" : "var(--border-color, #e5e7eb)";
            return (
              <label key={k} style={{
                display: "flex", gap: "0.6rem", alignItems: "center", marginTop: "0.45rem",
                padding: "0.6rem 0.8rem", borderRadius: "8px", border: `2px solid ${color}`,
                cursor: submitted ? "default" : "pointer", color: "var(--text-primary, #1e293b)",
              }}>
                <input type="radio" name={`quiz-q${i}`} checked={chosen} disabled={submitted}
                  onChange={() => setPicked((prev) => ({ ...prev, [i]: k }))} />
                <span style={{ flex: 1 }}>{"ABCD"[k]}) {option}</span>
                {right && <span aria-label="Correct answer">✅</span>}
                {wrong && <span aria-label="Your wrong answer">❌</span>}
              </label>
            );
          })}
          {submitted && (
            <p style={{ margin: "0.7rem 0 0", fontSize: "0.85rem", lineHeight: 1.6, color: "var(--text-secondary, #475569)" }}>
              <strong>Explanation: </strong>{item.explanation}
            </p>
          )}
        </fieldset>
      ))}

      <div role="status" style={{
        textAlign: "center", padding: "1.25rem", borderRadius: "12px",
        border: "2px solid #6366f1", background: "var(--card-bg, #f8fafc)", color: "var(--text-primary, #1e293b)",
      }}>
        {submitted ? (
          <>
            <p style={{ margin: 0, fontSize: "1.8rem", fontWeight: 800 }}>Score: {score} / {total} ({percent}%)</p>
            <p>✅ Right: {score} &nbsp; ❌ Wrong: {total - score}</p>
            <p>{percent >= 90 ? "🏆 Excellent!" : percent >= 70 ? "✅ Very Good!" : percent >= 50 ? "🟡 Average, Do some revision." : "🔴 Review the topics again and retry."}</p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" style={quizBtn} onClick={retry}>Retry</button>
              {nextPath && <Link href={nextPath} style={quizBtn}>Next Set →</Link>}
            </div>
          </>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>Attempted: {attempted} / {total}</p>
            <button type="button" disabled={attempted < total} onClick={() => setSubmitted(true)}
              style={{ ...quizBtn, opacity: attempted < total ? 0.5 : 1, cursor: attempted < total ? "not-allowed" : "pointer" }}>
              Submit Exam
            </button>
          </>
        )}
      </div>
    </div>
  );
};

// ====================== DYNAMIC LIVE CODE EDITOR WRAPPER ======================
// Har subject ka dynamic component sirf ek baar banta hai (module-level cache),
// isse editor har render par remount nahi hota.

type EditorComponent = ComponentType<{ initialCode?: string }>;
const editorCache: Record<string, EditorComponent> = {};

const getEditor = (subject: string): EditorComponent => {
  const key = SUBJECT_CONFIG[subject] ? subject : "java";
  if (!editorCache[key]) {
    editorCache[key] = dynamic(SUBJECT_CONFIG[key].editorLoader, {
      ssr: false,
    }) as EditorComponent;
  }
  return editorCache[key];
};

const DynamicLiveEditor = ({
  subject,
  initialCode,
}: {
  subject: string;
  initialCode?: string;
}) => {
  const Editor = getEditor(subject);
  return <Editor initialCode={initialCode} />;
};

// ====================== MAIN BLOCK RENDERER ======================

const RenderBlock = ({
  block,
  subject,
}: {
  block: ExtendedBlock;
  subject: string;
}) => {
  switch (block.type) {

    case "paragraph":
      return block.isHtml
        ? <p dangerouslySetInnerHTML={{ __html: block.text ?? "" }} />
        : <p>{block.text}</p>;

    case "subHeading":
      return <h3 className={styles.subTitle}>{block.text}</h3>;

    case "bulletList":
      return (
        <ul className={styles.pointList}>
          {(block.items ?? []).map((item, i) => <RenderBulletItem key={i} item={item} />)}
        </ul>
      );

    case "codeBox":
      return (
        <div className={styles.codeBox}>
          <div className={styles.codeHeader}>
            <span className={styles.codeLang}>{block.lang ?? subject.toUpperCase()}</span>
            <span className={styles.codeLabel}>{block.label}</span>
          </div>
          <pre className={styles.code}>
            <code>{(block.lines ?? []).join("\n")}</code>
          </pre>
        </div>
      );

    case "outputBox":
      return (
        <div className={styles.outputBox}>
          <p className={styles.outputLabel}>Output</p>
          <samp className={styles.outputText}>{(block.lines ?? []).join("\n")}</samp>
        </div>
      );

    case "liveEditor":
      return <DynamicLiveEditor subject={subject} initialCode={block.initialCode} />;

    case "featureCards":
      return <RenderFeatureCards items={block.items} />;

    case "flowchart":
      return <RenderFlowchart nodes={block.nodes} edges={block.edges} />;

    case "comparisonTable":
      return <RenderComparisonTable headers={block.headers} rows={block.rows} />;

    case "prosConsTable":
      return <RenderProsConsTable pros={block.pros} cons={block.cons} />;

    case "architectureDiagram":
      return <RenderArchitectureDiagram layers={block.layers} />;

    case "interviewQA":
      return <RenderInterviewQA items={block.items} />;

    case "practiceQuestions":
      return <RenderPracticeQuestions items={block.items} />;

    case "quiz":
      return <RenderQuiz key={block.id} questions={block.questions} nextPath={block.nextPath} />;

    case "setCards":
      return <RenderSetCards items={block.items} level={block.level} />;

    default:
      return null;
  }
};

// ====================== CLIENT PAGE ======================
// NOTE: <title>, meta description, canonical, OpenGraph ab yahan nahi hain.
// Wo server wale page.tsx ke `generateMetadata` se aate hain.

export default function ClientPage({
  data,
  subject,
  topic, // eslint-disable-line @typescript-eslint/no-unused-vars
  initialTopics,
}: {
  data: TopicData;
  subject: string;
  topic: string;
  // Optional: server se sidebar topics pass karoge to wo initial HTML me crawlable honge
  initialTopics?: unknown[];
}) {
  const [active, setActive]           = useState(data.articleHeader.title);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sbSearch, setSbSearch]       = useState("");
  const [topicsData, setTopicsData]   = useState<unknown[]>(initialTopics ?? []);

  const { darkMode, toggleTheme } = useTheme();

  const { meta, breadcrumbs, articleHeader, infoCards, sections, faq, nav, sidebar } = data;

  // Page ka structure: layout ke defaults, upar se JSON ke options
  const pageConfig = data as TopicData & { layout?: string; options?: Partial<PageOptions> };
  const ui: PageOptions = { ...(LAYOUTS[pageConfig.layout ?? "article"] ?? ALL_ON), ...pageConfig.options };

  // Agar server se topics nahi mile to client par lazy load karo
  useEffect(() => {
    if (initialTopics && initialTopics.length > 0) return;
    const config = SUBJECT_CONFIG[subject] ?? DEFAULT_CONFIG;
    config.topicsLoader().then(setTopicsData).catch(() => setTopicsData([]));
  }, [subject, initialTopics]);

  const subjectConfig = SUBJECT_CONFIG[subject] ?? DEFAULT_CONFIG;

  const handleLinkClick = (label: string) => {
    setActive(label);
    setSidebarOpen(false);
  };

  const filteredTopics = (topics: TopicItem[]) =>
    sbSearch.trim() === ""
      ? topics
      : topics.filter(t => t.label.toLowerCase().includes(sbSearch.toLowerCase()));

  const currentPath = usePathname();
  const relatedArticles = useMemo(
    () => getSeededRelatedArticles(subject, currentPath, 10),
    [subject, currentPath]
  );

  // ---------- Sidebar drawers ----------
  // User ne manually toggle kiya ho to wahi chalega, warna current page jis section me hai wo khula rahega.
  const [drawerState, setDrawerState] = useState<Record<string, boolean>>({});
  const trimSlash = (p: string) => p.replace(/\/+$/, "");
  const isCurrentPath = (p: string) => trimSlash(p) === trimSlash(currentPath ?? "");

  // ---------- Last updated date ----------
  // Priority: meta.dateModified -> meta.schemaDateModified (JSON me jo likha ho).
  // Agar wo date 1 saal (365 din) se purani ho, ya invalid ho,
  // to page ke path se seeded random date (aaj se 0-365 din pichhe) use hogi.
  const lastUpdated = useMemo(() => {
    const metaExtra = meta as typeof meta & {
      dateModified?: string;
      schemaDateModified?: string;
    };

    const fallback = toISODate(getSeededDate(currentPath ?? subject));
    const given = metaExtra.dateModified ?? metaExtra.schemaDateModified;
    if (!given) return fallback;

    const givenTime = new Date(given).getTime();
    if (Number.isNaN(givenTime)) return fallback;

    const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
    const isOlderThanYear = Date.now() - givenTime > ONE_YEAR_MS;

    return isOlderThanYear ? fallback : toISODate(new Date(givenTime));
  }, [meta, currentPath, subject]);

  // ---------- JSON-LD (TechArticle + BreadcrumbList + FAQPage in one @graph) ----------
  const jsonLd = useMemo(() => {
    // Optional fields: data.meta me add karoge to automatically aa jayenge
    const metaExtra = meta as typeof meta & {
      datePublished?: string;
      dateModified?: string;
      image?: string;
    };

    const interviewFaq = sections.flatMap((section) =>
      (section.blocks as ExtendedBlock[])
        .filter((b): b is InterviewQABlock => b.type === "interviewQA")
        .flatMap((b) => b.items.map((item) => ({ q: item.q, a: item.a })))
    );

    const allFaq = [...faq.items.map((i) => ({ q: i.q, a: i.a })), ...interviewFaq];

    const graph: Record<string, unknown>[] = [
      {
        "@type": "TechArticle",
        headline: articleHeader.title,
        description: meta.description,
        url: meta.canonical,
        mainEntityOfPage: { "@type": "WebPage", "@id": meta.canonical },
        inLanguage: "en-IN",
        author: { "@type": "Person", name: "Ashish" },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: SITE_URL,
        },
        ...(metaExtra.datePublished ? { datePublished: metaExtra.datePublished } : {}),
        dateModified: lastUpdated,
        ...(metaExtra.image ? { image: toAbsoluteUrl(metaExtra.image) } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((crumb, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: crumb.name,
          // Last crumb (current page) ka path nahi hota to canonical use karo
          item: crumb.path ? toAbsoluteUrl(crumb.path) : meta.canonical,
        })),
      },
    ];

    if (allFaq.length > 0) {
      graph.push({
        "@type": "FAQPage",
        mainEntity: allFaq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      });
    }

    return { "@context": "https://schema.org", "@graph": graph };
  }, [meta, articleHeader.title, breadcrumbs, sections, faq.items, lastUpdated]);

  return (
    <div className={`${styles.kkk} ${darkMode ? styles.dark : ""}`}>
      <DarkModeVars />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {ui.leftSidebar && (
        <>
          <button
            className={styles.hamburger}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar menu"
            aria-expanded={sidebarOpen}
          >
            <span className={styles.hLine} style={sidebarOpen ? { transform: "rotate(45deg) translate(5px,5px)" } : {}} />
            <span className={styles.hLine} style={sidebarOpen ? { opacity: 0 } : {}} />
            <span className={styles.hLine} style={sidebarOpen ? { transform: "rotate(-45deg) translate(5px,-5px)" } : {}} />
          </button>

          {sidebarOpen && <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />}
        </>
      )}

      <div className={`${styles.page} ${ui.leftSidebar ? "" : "pd-noLeft"} ${ui.rightSidebar ? "" : "pd-noRight"}`}>

        {/* Left Sidebar */}
        {ui.leftSidebar && (
          <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
            <button className={styles.sidebarClose} onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">✕</button>

            <div className={styles.sidebarHeader}>
              <span className={styles.sidebarIcon}>{subjectConfig.icon}</span>
              <span className={styles.sidebarTitle}>{subjectConfig.title}</span>
              <button className={styles.themeToggle} onClick={toggleTheme} aria-label="Toggle dark mode">
                {darkMode ? "☀️" : "🌙"}
              </button>
            </div>

            <div className={styles.sidebarSearch}>
              <input
                type="search"
                placeholder="Search topics..."
                aria-label="Search topics"
                value={sbSearch}
                onChange={(e) => setSbSearch(e.target.value)}
              />
            </div>

            <nav className={styles.sidebarNav} aria-label={`${subjectConfig.title} topics`}>
              {(topicsData as SidebarSection[]).map((section) => {
                const visible = filteredTopics(section.topics);
                if (!visible.length) return null;

                const links = visible.map((t) => (
                  <Link
                    key={t.path}
                    href={t.path}
                    className={`${styles.sidebarLink} ${active === t.label ? styles.sidebarActive : ""}`}
                    onClick={() => handleLinkClick(t.label)}
                  >
                    {active === t.label && <span className={styles.activeDot} />}
                    {t.label}
                  </Link>
                ));

                // Normal section (purana design)
                if (!section.collapsible) {
                  return (
                    <div key={section.heading}>
                      <p className={styles.sidebarSection}>{section.heading}</p>
                      {links}
                    </div>
                  );
                }

                // Drawer section
                const hasActive = section.topics.some((t) => isCurrentPath(t.path));
                const isOpen = sbSearch.trim() !== "" || (drawerState[section.heading] ?? hasActive);
                const drawerId = `drawer-${section.heading.replace(/\s+/g, "-").toLowerCase()}`;

                return (
                  <div key={section.heading}>
                    {/* Heading wahi purana <p> hai, to uski saari CSS (font, color, spacing) as-is lagegi.
                        Button andar hai aur sab kuch parent se inherit karta hai. */}
                    <p className={styles.sidebarSection}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={drawerId}
                        onClick={() =>
                          setDrawerState((prev) => ({ ...prev, [section.heading]: !isOpen }))
                        }
                        style={{
                          all: "unset",
                          boxSizing: "border-box",
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          cursor: "pointer",
                          fontSize: "0.85em", // heading ka size: 0.85em = parent ka 85%. Aur chhota chahiye to 0.8em / 0.75em karo
                        }}
                      >
                        <span>{section.heading}</span>
                        <span
                          aria-hidden="true"
                          style={{
                            fontSize: "0.75em",
                            transition: "transform 0.2s ease",
                            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                          }}
                        >
                          ▼
                        </span>
                      </button>
                    </p>
                    <div
                      id={drawerId}
                      hidden={!isOpen}
                      style={{ maxHeight: "320px", overflowY: "auto" }}
                    >
                      {links}
                    </div>
                  </div>
                );
              })}
            </nav>
          </aside>
        )}

        {/* Main Content */}
        <main className={styles.main}>
          {!ui.leftSidebar && (
            <button className={styles.themeToggle} onClick={toggleTheme} aria-label="Toggle dark mode" style={{ float: "right" }}>
              {darkMode ? "☀️" : "🌙"}
            </button>
          )}

          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <ul>
              {breadcrumbs.map((crumb, i) => (
                <li key={i} style={{ display: "inline" }}>
                  {crumb.path
                    ? <Link href={crumb.path} style={{ color: "#4f46e5" }}>{crumb.name}</Link>
                    : <span aria-current="page">{crumb.name}</span>}
                  {i < breadcrumbs.length - 1 && <span aria-hidden="true"> › </span>}
                </li>
              ))}
            </ul>
          </nav>

          <article className={styles.article}>
            <header className={styles.titleWrap}>
              <span className={styles.titleBadge}>{articleHeader.badge}</span>
              <h1>{articleHeader.title}</h1>
              <p>{articleHeader.subtitle}</p>
            </header>

            {ui.infoCards && (
              <div className={styles.infoCards}>
                {infoCards.map((card, i) => {
                  const isTimeCard = (card as typeof card & { isTime?: boolean }).isTime;
                  return (
                    <div key={i} className={styles.infoCard}>
                      <span>{card.icon}</span>
                      <div>
                        <p>{card.label}</p>
                        <p>
                          {isTimeCard ? (
                            <time dateTime={lastUpdated}>{formatDate(lastUpdated)}</time>
                          ) : (
                            card.value
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {sections.map((section) => (
              <section key={section.sectionId} className={styles.contentBox}>
                <h2 id={section.sectionId}>{section.title}</h2>
                {(section.blocks as ExtendedBlock[]).map((block, i) => (
                  <RenderBlock key={i} block={block} subject={subject} />
                ))}
              </section>
            ))}

            {ui.faq && (
              <section className={styles.contentBox}>
                <h2>{faq.title}</h2>
                <RenderFAQAccordion items={faq.items} />
              </section>
            )}

            {ui.nav && (
              <footer className={styles.articleFooter}>
                <Link href={nav.prev.path} rel="prev" className={styles.navBtn}>← {nav.prev.label}</Link>
                <Link href={nav.next.path} rel="next" className={styles.navBtn}>{nav.next.label} →</Link>
              </footer>
            )}
          </article>
        </main>

        {/* Right Sidebar */}
        {ui.rightSidebar && (
          <aside className={styles.right}>
            <section className={styles.rightCard}>
              <h3 className={styles.rightCardTitle}>⚡ Quick Facts</h3>
              {sidebar.quickFacts.map((f, i) => (
                <div key={i} className={styles.factRow}>
                  <strong>{f.dt}</strong>
                  <span>{f.dd}</span>
                </div>
              ))}
            </section>

            <section className={styles.rightCard}>
              <h3 className={styles.rightCardTitle}>📰 Related Articles</h3>
              <ul className={styles.relatedList}>
                {relatedArticles.map((article, i) => (
                  <li key={i} className={styles.relatedItem}>
                    <span className={styles.relatedDot} />
                    <Link href={article.path} className={styles.relatedLink}>{article.label}</Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className={styles.rightCard}>
              <h3 className={styles.rightCardTitle}>🏷️ Related Tags</h3>
              <div className={styles.tagsWrap}>
                {sidebar.tags.map((tag, i) => (
                  <span key={i} className={styles.tag}>{tag}</span>
                ))}
              </div>
            </section>
          </aside>
        )}

      </div>
    </div>
  );
}