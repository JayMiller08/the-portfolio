import { useId, useState } from "react";
import { Terminal } from "lucide-react";
import { normaliseOutput, type PredictBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { CodeLines } from "../CodeBlock";
import { BlockShell, Explain, Feedback, JcButton, Live } from "./shared";

export function Predict({ block }: { block: PredictBlock }) {
  const { previous, record } = useBlock(block.id);
  const inputId = useId();
  const [value, setValue] = useState("");
  const [result, setResult] = useState<boolean | null>(null);

  const answers = [block.answer, ...(block.accept ?? [])].map(normaliseOutput);
  const check = () => {
    const ok = answers.includes(normaliseOutput(value));
    setResult(ok);
    record(ok);
  };

  return (
    <BlockShell label="Predict the output" icon={<Terminal className="h-4 w-4" aria-hidden />} previous={previous}>
      <div className="overflow-hidden rounded-xl border border-jc-line bg-[#0d1526]">
        <CodeLines code={block.code ?? block.program ?? ""} />
      </div>
      <label htmlFor={inputId} className="mt-4 block text-sm font-medium">
        What does it print? Type the exact output.
      </label>
      <textarea
        id={inputId}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setResult(null);
        }}
        rows={Math.min(6, Math.max(2, block.answer.split("\n").length + 1))}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="mt-2 w-full rounded-xl border border-jc-line bg-jc-bg p-3 font-mono text-sm text-jc-fg placeholder:text-jc-muted focus:border-jc-cyan"
        placeholder="Output…"
      />
      <div className="mt-2">
        <JcButton onClick={check} disabled={!value.trim()}>
          Check
        </JcButton>
      </div>
      <Live>
        {result !== null && (
          <Feedback ok={result}>
            <strong>{result ? "Spot on." : "Not quite."}</strong>
            <div className="mt-2 text-sm text-jc-muted">Expected output:</div>
            <pre className="jc-code mt-1 overflow-x-auto rounded-lg bg-jc-bg p-2">{block.answer}</pre>
            <div className="mt-2">
              <Explain text={block.explain} />
            </div>
          </Feedback>
        )}
      </Live>
    </BlockShell>
  );
}
