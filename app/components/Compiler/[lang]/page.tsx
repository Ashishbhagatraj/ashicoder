import { notFound } from "next/navigation";
import type { ComponentType } from "react";

// ⚠️ Import paths apne project ke hisaab se badalna
import CEditor      from "@/app/components/Compiler/C/page";
import CppEditor    from "@/app/components/Compiler/Cpp/page";
import JavaEditor   from "@/app/components/Compiler/Java/page";
import PythonEditor from "@/app/components/Compiler/Python/page";
import PHPEditor    from "@/app/components/Compiler/Php/page";
import SQLEditor    from "@/app/components/Compiler/Sql/page";
import HtmlEditor   from "@/app/components/Compiler/Html/page";
import CssEditor    from "@/app/components/Compiler/Css/page";
import JSEditor     from "@/app/components/Compiler/Javascript/page";
import ReactEditor  from "@/app/components/Compiler/React/page";
import NodeEditor   from "@/app/components/Compiler/Node/page";
import KotlinEditor from "@/app/components/Compiler/Kotlin/page";
import SwiftEditor  from "@/app/components/Compiler/Swift/page";
import RustEditor   from "@/app/components/Compiler/Rust/page";
import GoEditor     from "@/app/components/Compiler/Go/page";
import RubyEditor   from "@/app/components/Compiler/Ruby/page";

// Keys = URL segments, exactly as in your nav paths (case-sensitive)
const EDITORS: Record<string, ComponentType> = {
  C:          CEditor,
  Cpp:        CppEditor,
  Java:       JavaEditor,
  Python:     PythonEditor,
  Php:        PHPEditor,
  Sql:        SQLEditor,
  Html:       HtmlEditor,
  Css:        CssEditor,
  Javascript: JSEditor,
  React:      ReactEditor,
  Node:       NodeEditor,
  Kotlin:     KotlinEditor,
  Swift:      SwiftEditor,
  Rust:       RustEditor,
  Go:         GoEditor,
  Ruby:       RubyEditor,
};

export const dynamicParams = false; // list ke bahar ka URL = 404

export function generateStaticParams() {
  return Object.keys(EDITORS).map(lang => ({ lang }));
}

export default async function Page(
  { params }: { params: Promise<{ lang: string }> | { lang: string } }
) {
  const { lang } = await params;
  const Editor = EDITORS[lang];
  if (!Editor) notFound();
  return <Editor />;
}