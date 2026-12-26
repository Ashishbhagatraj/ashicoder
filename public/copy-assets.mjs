import fs from "node:fs";

for (const [from, to] of [
  ["node_modules/@yowasp/clang/gen", "public/clang"],
  ["node_modules/@bjorn3/browser_wasi_shim/dist", "public/wasi-shim"],
  ["node_modules/monaco-editor/min/vs", "public/monaco/vs"],
]) {
  fs.cpSync(from, to, { recursive: true });
  console.log("Copied:", to);
}