import { useMemo, useState } from "react";
import { Bug } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SpotbugBlock } from "../../schemas/blocks";
import { highlightLines } from "../../lib/highlight";
import { useBlock } from "../BlockContext";
import { CodeLines } from "../CodeBlock";
import { BlockShell, Explain, Feedback, JcButton, Live } from "./shared";

/** Every line is a button, so tapping and keyboard both work. */
export function SpotBug({ block }: { block: SpotbugBlock }) {
  const { previous, record } = useBlock(block.id);
  const lines = useMemo(() => highlightLines(block.code, "java"), [block.code]);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  const pick = (n: number) => {
    setPicked(n);
    record(n === block.bugLine);
  };
  const found = picked === block.bugLine;
  const showAnswer = found || revealed;

  return (
    <BlockShell label="Spot the bug" icon={<Bug className="h-4 w-4" aria-hidden />} previous={previous}>
      <p className="mb-3 text-sm text-jc-muted">Tap the line with the bug.</p>
      <div className="jc-code jc-code-scroll rounded-xl border border-jc-line bg-[#0d1526] py-2" role="list">
        {lines.map((html, i) => {
          const n = i + 1;
          return (
            <div role="listitem" key={n}>
              <button
                type="button"
                onClick={() => pick(n)}
                aria-label={`Line ${n}`}
                aria-pressed={picked === n}
                className={cn(
                  "jc-line flex w-full min-w-max items-center gap-3 text-left hover:bg-jc-raised",
                  (picked === n || (revealed && n === block.bugLine)) &&
                    (n === block.bugLine ? "jc-line-ok" : "jc-line-bad"),
                )}
                style={{ minHeight: 36 }}
              >
                <span className="w-5 shrink-0 select-none text-right text-xs text-jc-muted" aria-hidden>
                  {n}
                </span>
                <span dangerouslySetInnerHTML={{ __html: html || " " }} />
              </button>
            </div>
          );
        })}
      </div>
      <Live>
        {picked !== null && !showAnswer && (
          <Feedback ok={false}>
            <strong>Not line {picked}.</strong> That one's fine. Look again.
          </Feedback>
        )}
        {showAnswer && (
          <Feedback ok={found ? true : null}>
            <strong>{found ? `Yes, line ${block.bugLine}.` : `The bug is on line ${block.bugLine}.`}</strong>
            <div className="mt-2">
              <Explain text={block.explain} />
            </div>
            <div className="mt-2 text-sm text-jc-muted">The fix:</div>
            <div className="mt-1 overflow-hidden rounded-lg border border-jc-line bg-jc-bg">
              <CodeLines code={block.fix} />
            </div>
          </Feedback>
        )}
      </Live>
      {picked !== null && !showAnswer && (
        <JcButton variant="ghost" className="mt-3" onClick={() => setRevealed(true)}>
          Show me
        </JcButton>
      )}
    </BlockShell>
  );
}
