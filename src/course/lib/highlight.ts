// Java syntax highlighting with highlight.js core and ONLY the Java grammar
// (§6.3: keep it data-light).

import hljs from "highlight.js/lib/core";
import java from "highlight.js/lib/languages/java";

hljs.registerLanguage("java", java);

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Splits highlighted HTML into one string per source line, closing and
 * reopening any <span> that spans a line break, so each line can be rendered
 * (and highlighted or tapped) on its own.
 */
function splitLines(html: string): string[] {
  const lines: string[] = [];
  const open: string[] = [];
  let current = "";
  for (const m of html.matchAll(/(<span[^>]*>)|(<\/span>)|(\n)|([^<\n]+)/g)) {
    if (m[1]) {
      open.push(m[1]);
      current += m[1];
    } else if (m[2]) {
      open.pop();
      current += m[2];
    } else if (m[3]) {
      lines.push(current + "</span>".repeat(open.length));
      current = open.join("");
    } else {
      current += m[0];
    }
  }
  lines.push(current + "</span>".repeat(open.length));
  return lines;
}

/** Per-line HTML. Java is highlighted; anything else is escaped as plain text. */
export function highlightLines(code: string, lang: string | null): string[] {
  const source = code.replace(/\n$/, "");
  if (lang === "java") {
    return splitLines(hljs.highlight(source, { language: "java", ignoreIllegals: true }).value);
  }
  return source.split("\n").map(escapeHtml);
}

/** "2,4-6" → {2,4,5,6} */
export function parseLineSpec(spec: string | undefined | null): Set<number> {
  const lines = new Set<number>();
  for (const part of (spec ?? "").split(",")) {
    const [a, b] = part.trim().split("-").map(Number);
    if (!a) continue;
    for (let n = a; n <= (b || a); n++) lines.add(n);
  }
  return lines;
}
