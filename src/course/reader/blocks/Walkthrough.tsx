import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Footprints } from "lucide-react";
import type { WalkthroughBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { CodeLines } from "../CodeBlock";
import { BlockShell, Explain, JcButton, Live } from "./shared";

/** Explains code step by step. Counts as attempted on reaching the last step. */
export function Walkthrough({ block }: { block: WalkthroughBlock }) {
  const { previous, record } = useBlock(block.id);
  const [step, setStep] = useState(0);
  const recorded = useRef(false);
  const last = block.steps.length - 1;
  const current = block.steps[step];

  useEffect(() => {
    if (step === last && !recorded.current) {
      recorded.current = true;
      record(null);
    }
  }, [step, last, record]);

  return (
    <BlockShell label="Walkthrough" icon={<Footprints className="h-4 w-4" aria-hidden />} previous={previous}>
      <div className="overflow-hidden rounded-xl border border-jc-line bg-[#0d1526]">
        <CodeLines code={block.code} lineClass={(n) => current.lines.includes(n) && "jc-line-hl"} />
      </div>
      <Live>
        <div className="mt-3 rounded-xl border border-jc-line bg-jc-raised p-3">
          <div className="mb-1 text-xs font-semibold text-jc-muted">
            Step {step + 1} of {block.steps.length} · line{current.lines.length > 1 ? "s" : ""} {current.lines.join(", ")}
          </div>
          <Explain text={current.note} />
        </div>
      </Live>
      <div className="mt-3 flex gap-2">
        <JcButton variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
          <ChevronLeft className="h-4 w-4" aria-hidden /> Back
        </JcButton>
        <JcButton onClick={() => setStep((s) => s + 1)} disabled={step === last}>
          {step === last ? "Done" : "Next step"} <ChevronRight className="h-4 w-4" aria-hidden />
        </JcButton>
      </div>
    </BlockShell>
  );
}
