import { useState } from "react";
import { Table } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TraceBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { CodeLines } from "../CodeBlock";
import { BlockShell, Explain, Feedback, JcButton, Live, Mark } from "./shared";

const cellKey = (r: number, c: number) => `${r}:${c}`;
const clean = (s: string) => s.trim().replace(/^"(.*)"$/, "$1");

export function Trace({ block }: { block: TraceBlock }) {
  const { previous, record } = useBlock(block.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const right = (r: number, c: number) => clean(values[cellKey(r, c)] ?? "") === clean(block.rows[r][c]);
  const total = block.rows.length * block.columns.length;
  const correct = block.rows.reduce((sum, row, r) => sum + row.filter((_, c) => right(r, c)).length, 0);
  const allRight = correct === total;

  const check = () => {
    setChecked(true);
    record(allRight);
  };

  return (
    <BlockShell label="Trace the code" icon={<Table className="h-4 w-4" aria-hidden />} previous={previous}>
      <div className="overflow-hidden rounded-xl border border-jc-line bg-[#0d1526]">
        <CodeLines code={block.code} />
      </div>
      <p className="mb-2 mt-4 text-sm text-jc-muted">
        Fill in each variable's value after each step. In a loop, one step is one pass through the loop.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="border border-jc-line bg-jc-raised px-2 py-1.5 text-left text-jc-muted">
                Step
              </th>
              {block.columns.map((col) => (
                <th key={col} scope="col" className="border border-jc-line bg-jc-raised px-2 py-1.5 text-left font-mono">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, r) => (
              <tr key={r}>
                <th scope="row" className="border border-jc-line px-2 py-1 text-left font-normal text-jc-muted">
                  {r + 1}
                </th>
                {row.map((answer, c) => (
                  <td key={c} className="border border-jc-line p-1">
                    {revealed ? (
                      <span className="block px-1.5 py-1 font-mono text-jc-cyan">{answer}</span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <input
                          aria-label={`${block.columns[c]}, step ${r + 1}`}
                          value={values[cellKey(r, c)] ?? ""}
                          onChange={(e) => {
                            setValues((v) => ({ ...v, [cellKey(r, c)]: e.target.value }));
                            setChecked(false);
                          }}
                          inputMode="text"
                          spellCheck={false}
                          autoCapitalize="off"
                          className={cn(
                            "h-9 w-full min-w-16 rounded-md border bg-jc-bg px-1.5 font-mono text-jc-fg focus:border-jc-cyan",
                            checked ? (right(r, c) ? "border-jc-ok" : "border-jc-bad") : "border-jc-line",
                          )}
                        />
                        {checked && <Mark ok={right(r, c)} />}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!revealed && (
          <JcButton onClick={check} disabled={Object.values(values).every((v) => !v.trim())}>
            Check
          </JcButton>
        )}
        {checked && !allRight && !revealed && (
          <JcButton variant="ghost" onClick={() => setRevealed(true)}>
            Show the answers
          </JcButton>
        )}
      </div>
      <Live>
        {(checked || revealed) && (
          <Feedback ok={revealed && !allRight ? null : allRight}>
            <strong>{allRight ? "Every cell is right." : `${correct} of ${total} cells right.`}</strong>
            {(allRight || revealed) && (
              <div className="mt-2">
                <Explain text={block.explain} />
              </div>
            )}
          </Feedback>
        )}
      </Live>
    </BlockShell>
  );
}
