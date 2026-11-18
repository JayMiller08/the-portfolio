// Renders lesson markdown (§6.3, option A): react-markdown + remark-gfm.
// Fences whose language is a block type (§8.3) become interactive blocks,
// validated with the same zod schemas the content tooling uses. An invalid
// block shows an error box in development and is skipped in production.

import { Component, memo, useMemo, type ComponentType, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { load as loadYaml } from "js-yaml";
import { cn } from "@/lib/utils";
import { BLOCK_SCHEMAS, isBlockType, type BlockType } from "../schemas/blocks";
import { CodeBlock } from "./CodeBlock";
import { GlossaryTerm, remarkGlossary } from "./glossary";
import { Quiz } from "./blocks/Quiz";
import { Predict } from "./blocks/Predict";
import { FillBlank } from "./blocks/FillBlank";
import { Parsons } from "./blocks/Parsons";
import { SpotBug } from "./blocks/SpotBug";
import { Trace } from "./blocks/Trace";
import { Walkthrough } from "./blocks/Walkthrough";
import { TryIt } from "./blocks/TryIt";
import { Callout, Reveal, Video } from "./blocks/Static";
import { Tabs } from "./blocks/Tabs";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RENDERERS: Record<BlockType, ComponentType<{ block: any }>> = {
  quiz: Quiz,
  predict: Predict,
  fillblank: FillBlank,
  parsons: Parsons,
  spotbug: SpotBug,
  trace: Trace,
  walkthrough: Walkthrough,
  tryit: TryIt,
  callout: Callout,
  video: Video,
  reveal: Reveal,
  tabs: Tabs,
};

/** Exactly one of `block` or `error` is set. */
type Parsed = { block?: unknown; error?: string };

function parseBlock(type: BlockType, source: string): Parsed {
  try {
    const result = BLOCK_SCHEMAS[type].safeParse(loadYaml(source));
    if (result.success) return { block: result.data };
    return { error: result.error.issues.map((i) => `${i.path.join(".") || "(block)"}: ${i.message}`).join("\n") };
  } catch (e) {
    return { error: `YAML: ${(e as Error).message}` };
  }
}

const InteractiveBlock = memo(function InteractiveBlock({ type, source }: { type: BlockType; source: string }) {
  const parsed = useMemo(() => parseBlock(type, source), [type, source]);
  if (parsed.error !== undefined) {
    if (!import.meta.env.DEV) return null;
    return (
      <div role="alert" className="my-6 rounded-xl border-2 border-dashed border-jc-bad p-4 font-mono text-sm text-jc-bad">
        <strong>Invalid {type} block (dev only):</strong>
        <pre className="mt-2 whitespace-pre-wrap">{parsed.error}</pre>
      </div>
    );
  }
  const Renderer = RENDERERS[type];
  return (
    <BlockBoundary type={type}>
      <Renderer block={parsed.block} />
    </BlockBoundary>
  );
});

/** If one block throws while rendering, only that block is replaced by a
 *  short note; the rest of the lesson keeps working. */
class BlockBoundary extends Component<{ type: BlockType; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(`[course] ${this.props.type} block failed to render:`, error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="my-6 rounded-xl border border-dashed border-jc-line p-4 text-sm text-jc-muted">
        This {this.props.type} block couldn't load. Refresh the page; if it keeps happening, let us know which lesson it was.
        {import.meta.env.DEV && <pre className="mt-2 whitespace-pre-wrap text-jc-bad">{this.state.error.message}</pre>}
      </div>
    );
  }
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: { className?: string[] | string };
  data?: { meta?: string | null };
  children?: HastNode[];
}

const textOf = (node: HastNode | undefined): string =>
  !node ? "" : node.type === "text" ? (node.value ?? "") : (node.children ?? []).map(textOf).join("");

const components = {
  pre: ({ node }: { node?: HastNode }) => {
    const code = node?.children?.find((c) => c.tagName === "code");
    const classes = code?.properties?.className;
    const lang =
      (Array.isArray(classes) ? classes : typeof classes === "string" ? classes.split(" ") : [])
        .find((c) => c.startsWith("language-"))
        ?.slice("language-".length) ?? null;
    const source = textOf(code);
    if (isBlockType(lang)) return <InteractiveBlock type={lang} source={source} />;
    return <CodeBlock code={source} lang={lang} meta={code?.data?.meta} />;
  },
  "jc-term": GlossaryTerm,
  // The page already has its h1 (lesson or module title): keep one per page.
  h1: ({ children }: { children?: React.ReactNode }) => <h2>{children}</h2>,
  a:({ href, children }: { href?: string; children?: React.ReactNode }) => {
    const external = !!href && /^https?:\/\//.test(href);
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  img: ({ src, alt }: { src?: string; alt?: string }) => (
    <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" className="my-6 max-w-full rounded-xl border border-jc-line" />
  ),
} as unknown as Components;

export const LessonMarkdown = memo(function LessonMarkdown({
  markdown,
  compact,
  className,
}: {
  markdown: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("jc-prose", compact && "max-w-none text-base [&>*+*]:mt-3", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkGlossary]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
});
