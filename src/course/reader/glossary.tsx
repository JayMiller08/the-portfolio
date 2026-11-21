// Glossary terms (§6.3): `[[term]]` or `[[shown text|term]]` in lesson text
// becomes a button that shows the definition. Tap or keyboard opens it; a mouse
// hover opens it too. Works on touch screens because it is a real button.

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const LINK = /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g;

interface MdNode {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: Record<string, unknown>;
}

/** remark plugin: splits text nodes around [[…]] into `jc-term` elements. */
export function remarkGlossary() {
  const split = (node: MdNode): MdNode[] => {
    const value = node.value ?? "";
    const out: MdNode[] = [];
    let last = 0;
    for (const m of value.matchAll(LINK)) {
      const at = m.index ?? 0;
      if (at > last) out.push({ type: "text", value: value.slice(last, at) });
      const shown = m[1].trim();
      const term = (m[2] ?? m[1]).trim();
      out.push({
        type: "emphasis",
        data: { hName: "jc-term", hProperties: { term } },
        children: [{ type: "text", value: shown }],
      });
      last = at + m[0].length;
    }
    if (last < value.length) out.push({ type: "text", value: value.slice(last) });
    return out;
  };
  const walk = (node: MdNode) => {
    if (!node.children) return;
    node.children = node.children.flatMap((child) => {
      if (child.type === "text" && child.value?.includes("[[")) return split(child);
      walk(child);
      return [child];
    });
  };
  return (tree: MdNode) => walk(tree);
}

const GlossaryContext = createContext<Record<string, string>>({});
export const GlossaryProvider = ({ glossary, children }: { glossary: Record<string, string>; children: ReactNode }) => (
  <GlossaryContext.Provider value={glossary}>{children}</GlossaryContext.Provider>
);

export function GlossaryTerm({ term, children }: { term?: string; children?: ReactNode }) {
  const glossary = useContext(GlossaryContext);
  const definition = term ? glossary[term.toLowerCase()] : undefined;
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number>();
  /** Opened by hovering (not yet clicked), so a click should pin it open
   *  instead of toggling it shut. */
  const hoverOpened = useRef(false);
  const pinned = useRef(false);

  if (!definition) return <>{children}</>;

  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    if (!open) hoverOpened.current = true;
    setOpen(true);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || pinned.current) return;
    closeTimer.current = window.setTimeout(() => {
      hoverOpened.current = false;
      setOpen(false);
    }, 150);
  };
  const onOpenChange = (next: boolean) => {
    if (!next) hoverOpened.current = pinned.current = false;
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            if (hoverOpened.current) {
              // Radix skips its toggle when the event is default-prevented.
              e.preventDefault();
              hoverOpened.current = false;
              pinned.current = true;
            }
          }}
          onPointerEnter={hoverOpen}
          onPointerLeave={hoverClose}
          className="cursor-help rounded-sm text-inherit underline decoration-jc-cyan decoration-dotted decoration-2 underline-offset-4"
          aria-label={`${typeof children === "string" ? children : term}: show definition`}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        className="jc-portal w-72 rounded-xl border-jc-line bg-jc-surface p-3 text-sm leading-relaxed text-jc-fg shadow-xl"
      >
        <div className="mb-1 font-mono text-xs font-semibold uppercase tracking-wider text-jc-cyan">{term}</div>
        <div className="space-y-2 [&_code]:font-mono">
          <ReactMarkdown>{definition}</ReactMarkdown>
        </div>
      </PopoverContent>
    </Popover>
  );
}
