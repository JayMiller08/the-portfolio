// Building blocks shared by the interactive lesson blocks: the card shell,
// feedback (never colour alone: icon + text, announced via aria-live), buttons
// and a small inline markdown renderer for questions and explanations.

import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Attempt } from "../../lib/api";

export function BlockShell({
  label,
  icon,
  previous,
  children,
  className,
}: {
  label: string;
  icon: ReactNode;
  previous?: Attempt;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      data-jc-block
      className={cn("jc-glass jc-print-break my-8 rounded-2xl p-4 sm:p-5", className)}
      aria-label={label}
    >
      <header className="mb-3 flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-wider text-jc-cyan">
        <span className="flex items-center gap-2">
          {icon}
          {label}
        </span>
        {previous && previous.attempts > 0 && (
          <span className="normal-case tracking-normal text-jc-muted">
            {previous.last_correct === false ? "Tried before" : "Done before"}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

/** Feedback line. `ok` null means neutral (no right or wrong). */
export function Feedback({ ok, children }: { ok: boolean | null; children: ReactNode }) {
  return (
    <div
      className={cn(
        "mt-3 flex gap-2 rounded-xl border p-3 text-[0.95rem] leading-relaxed",
        ok === true && "border-jc-ok/40 bg-jc-ok/10",
        ok === false && "border-jc-bad/40 bg-jc-bad/10",
        ok === null && "border-jc-line bg-jc-raised",
      )}
    >
      {ok !== null && <Mark ok={ok} className="mt-0.5" silent />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** ✓ / ✗ icon with a screen-reader word (`silent` when nearby text says it). */
export function Mark({ ok, className, silent }: { ok: boolean; className?: string; silent?: boolean }) {
  return ok ? (
    <span className={cn("inline-flex shrink-0 text-jc-ok", className)}>
      <Check className="h-5 w-5" aria-hidden />
      {!silent && <span className="sr-only">Correct.</span>}
    </span>
  ) : (
    <span className={cn("inline-flex shrink-0 text-jc-bad", className)}>
      <X className="h-5 w-5" aria-hidden />
      {!silent && <span className="sr-only">Not quite.</span>}
    </span>
  );
}

/** A polite live region: screen readers announce whatever is placed in it. */
export const Live = ({ children }: { children: ReactNode }) => (
  <div aria-live="polite" aria-atomic="true">
    {children}
  </div>
);

export { JcButton } from "../../components/JcButton";

/** Markdown for one short run of text (no wrapping paragraph). */
export function InlineMd({ text }: { text: string }) {
  return (
    <ReactMarkdown
      components={{
        p: ({ children }) => <>{children}</>,
        code: ({ children }) => (
          <code className="rounded-md border border-jc-line bg-jc-raised px-1 py-0.5 font-mono text-[0.88em]">{children}</code>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

/** Multi-paragraph explanation text. */
export function Explain({ text }: { text: string }) {
  return (
    <div className="space-y-2 [&_code]:rounded-md [&_code]:border [&_code]:border-jc-line [&_code]:bg-jc-raised [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.88em]">
      <ReactMarkdown>{text}</ReactMarkdown>
    </div>
  );
}
