import { useState } from "react";
import { Laptop } from "lucide-react";
import type { TryitBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { CodeLines, CopyButton } from "../CodeBlock";
import { BlockShell, Explain, Feedback, InlineMd, JcButton, Live } from "./shared";

/** Self-reported: the student runs it on their own machine, then says so. */
export function TryIt({ block }: { block: TryitBlock }) {
  const { previous, record } = useBlock(block.id);
  const [done, setDone] = useState(false);
  const label =
    block.tool === "jshell" ? "Try it in JShell" : block.tool === "terminal" ? "Try it in a terminal" : "Try it in your IDE";

  return (
    <BlockShell label={label} icon={<Laptop className="h-4 w-4" aria-hidden />} previous={previous}>
      <p className="mb-3">
        <InlineMd text={block.instructions} />
      </p>
      {block.code && (
        <div className="overflow-hidden rounded-xl border border-jc-line bg-[#0d1526]">
          <div className="flex justify-end border-b border-jc-line px-2 py-1">
            <CopyButton text={block.code.replace(/\n$/, "")} />
          </div>
          <CodeLines code={block.code} />
        </div>
      )}
      {block.hint && (
        <details className="mt-3 rounded-xl border border-jc-line p-3 text-sm">
          <summary className="cursor-pointer font-medium text-jc-cyan">Stuck? Show a hint</summary>
          <div className="mt-2 text-jc-muted">
            <Explain text={block.hint} />
          </div>
        </details>
      )}
      {!done && (
        <JcButton
          className="mt-3"
          onClick={() => {
            setDone(true);
            record(true);
          }}
        >
          I did it
        </JcButton>
      )}
      <Live>
        {done && (
          <Feedback ok={null}>
            <strong>Nice.</strong>{" "}
            {block.expected ? "Compare with what you should have seen:" : "On to the next bit."}
            {block.expected && <pre className="jc-code mt-2 overflow-x-auto rounded-lg bg-jc-bg p-2">{block.expected}</pre>}
          </Feedback>
        )}
      </Live>
    </BlockShell>
  );
}
