// Code display: Java highlighting, optional title, line highlights and a copy
// button (§6.3). Scrolls sideways on narrow screens and never widens the page.

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { highlightLines, parseLineSpec } from "../lib/highlight";

/** Fences that hold commands to type, labelled "Terminal" rather than "Output". */
const SHELL_LANGS = new Set(["shell", "sh", "bash", "console", "powershell"]);

/** Parses an info string such as `title="Greeter.java" highlight="2,4-6" broken`. */
export function parseMeta(meta: string | null | undefined) {
  const attrs: Record<string, string> = {};
  const flags = new Set<string>();
  for (const m of (meta ?? "").matchAll(/(\w+)="([^"]*)"|(\w+)/g)) {
    if (m[1]) attrs[m[1]] = m[2];
    else if (m[3]) flags.add(m[3]);
  }
  return { attrs, flags };
}

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={cn(
        "jc-noprint inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-jc-muted hover:bg-jc-raised hover:text-jc-fg",
        className,
      )}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard blocked: nothing useful to do
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

interface CodeLinesProps {
  code: string;
  lang?: string | null;
  lineClass?: (line: number) => string | false | undefined;
  className?: string;
}

/** Bare highlighted lines, for use inside blocks. */
export function CodeLines({ code, lang = "java", lineClass, className }: CodeLinesProps) {
  const lines = useMemo(() => highlightLines(code, lang), [code, lang]);
  return (
    <pre className={cn("jc-code jc-code-scroll py-3", className)}>
      <code>
        {lines.map((html, i) => (
          <span
            key={i}
            className={cn("jc-line", lineClass?.(i + 1))}
            dangerouslySetInnerHTML={{ __html: html || " " }}
          />
        ))}
      </code>
    </pre>
  );
}

interface CodeBlockProps {
  code: string;
  lang: string | null;
  meta?: string | null;
}

export function CodeBlock({ code, lang, meta }: CodeBlockProps) {
  const { attrs, flags } = parseMeta(meta);
  const highlighted = useMemo(() => parseLineSpec(attrs.highlight), [attrs.highlight]);
  const label =
    attrs.title ??
    (lang === "java"
      ? "Java"
      : lang && SHELL_LANGS.has(lang)
        ? "Terminal"
        : lang === "text" || !lang
          ? "Output"
          : lang);
  return (
    <figure className="jc-print-break my-6 overflow-hidden rounded-xl border border-jc-line bg-[#0d1526]">
      <figcaption className="flex items-center justify-between gap-2 border-b border-jc-line px-3 py-1.5 text-xs text-jc-muted">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono">{label}</span>
          {flags.has("broken") && (
            <span className="rounded-md bg-jc-bad/15 px-1.5 py-0.5 font-semibold text-jc-bad">✗ Doesn't compile</span>
          )}
        </span>
        <CopyButton text={code.replace(/\n$/, "")} />
      </figcaption>
      <CodeLines code={code} lang={lang} lineClass={(n) => highlighted.has(n) && "jc-line-hl"} />
    </figure>
  );
}
