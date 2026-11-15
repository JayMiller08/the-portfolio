import { Fragment, useState } from "react";
import { TextCursorInput } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FillblankBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { BlockShell, Explain, Feedback, JcButton, Live, Mark } from "./shared";

const MARKER = /___(\d+)___/g;

export function FillBlank({ block }: { block: FillblankBlock }) {
  const { previous, record } = useBlock(block.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const isRight = (n: string) => {
    const given = (values[n] ?? "").trim();
    const norm = (s: string) => (block.ignoreCase ? s.toLowerCase() : s);
    return (block.blanks[n] ?? []).some((a) => norm(a.trim()) === norm(given));
  };
  const numbers = Object.keys(block.blanks);
  const allRight = numbers.every(isRight);

  const check = () => {
    setChecked(true);
    record(allRight);
  };

  const lines = block.code.replace(/\n$/, "").split("\n");

  return (
    <BlockShell label="Fill in the blanks" icon={<TextCursorInput className="h-4 w-4" aria-hidden />} previous={previous}>
      <div className="jc-code jc-code-scroll rounded-xl border border-jc-line bg-[#0d1526] py-3">
        {lines.map((line, li) => {
          const parts = line.split(MARKER);
          return (
            <div key={li} className="jc-line">
              {parts.map((part, pi) =>
                pi % 2 === 0 ? (
                  <Fragment key={pi}>{part}</Fragment>
                ) : (
                  <span key={pi} className="inline-flex items-center gap-1 align-middle">
                    <input
                      aria-label={`Blank ${part}`}
                      value={values[part] ?? ""}
                      onChange={(e) => {
                        setValues((v) => ({ ...v, [part]: e.target.value }));
                        setChecked(false);
                      }}
                      spellCheck={false}
                      autoCapitalize="off"
                      autoCorrect="off"
                      size={Math.max(4, ...(block.blanks[part] ?? [""]).map((a) => a.length)) + 1}
                      className={cn(
                        "h-8 rounded-md border bg-jc-bg px-1.5 font-mono text-sm text-jc-fg focus:border-jc-cyan",
                        checked ? (isRight(part) ? "border-jc-ok" : "border-jc-bad") : "border-jc-line",
                      )}
                    />
                    {checked && <Mark ok={isRight(part)} />}
                  </span>
                ),
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <JcButton onClick={check} disabled={numbers.every((n) => !(values[n] ?? "").trim())}>
          Check
        </JcButton>
      </div>
      <Live>
        {checked && (
          <Feedback ok={allRight}>
            <strong>{allRight ? "All blanks correct." : `${numbers.filter(isRight).length} of ${numbers.length} correct.`}</strong>
            {!allRight && (
              <ul className="mt-1 text-sm">
                {numbers
                  .filter((n) => !isRight(n))
                  .map((n) => (
                    <li key={n}>
                      Blank {n} needs another look.
                    </li>
                  ))}
              </ul>
            )}
            {allRight && (
              <div className="mt-2">
                <Explain text={block.explain} />
              </div>
            )}
          </Feedback>
        )}
      </Live>
      {checked && !allRight && <RevealAnswers block={block} />}
    </BlockShell>
  );
}

function RevealAnswers({ block }: { block: FillblankBlock }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <JcButton variant="ghost" className="mt-3" onClick={() => setOpen(true)}>
        Show the answers
      </JcButton>
    );
  return (
    <div className="mt-3 rounded-xl border border-jc-line bg-jc-raised p-3 text-sm">
      <ul className="space-y-1">
        {Object.entries(block.blanks).map(([n, answers]) => (
          <li key={n}>
            Blank {n}: <code className="font-mono text-jc-cyan">{answers[0]}</code>
          </li>
        ))}
      </ul>
      <div className="mt-2">
        <Explain text={block.explain} />
      </div>
    </div>
  );
}
