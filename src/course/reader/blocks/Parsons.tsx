// Parsons puzzle. Tap a line to move it between "Unused" and "Your program";
// reorder with the up/down buttons (works with keyboard and touch), or drag
// with a mouse. Each line keeps the indentation it has in the correct answer.

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ListOrdered, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ParsonsBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { BlockShell, Explain, Feedback, InlineMd, JcButton, Live } from "./shared";

interface Piece {
  key: number;
  text: string;
}

function shuffled(pieces: Piece[], solution: string[]): Piece[] {
  const out = [...pieces];
  for (let tries = 0; tries < 10; tries++) {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.slice(0, solution.length).some((p, i) => p.text !== solution[i])) break;
  }
  return out;
}

export function Parsons({ block }: { block: ParsonsBlock }) {
  const { previous, record } = useBlock(block.id);
  const initial = useMemo(
    () => shuffled([...block.lines, ...(block.distractors ?? [])].map((text, key) => ({ key, text })), block.lines),
    [block],
  );
  const [pool, setPool] = useState<Piece[]>(initial);
  const [answer, setAnswer] = useState<Piece[]>([]);
  const [firstWrong, setFirstWrong] = useState<number | null | "none">(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const changed = () => setFirstWrong(null);
  const add = (piece: Piece) => {
    setPool((p) => p.filter((x) => x.key !== piece.key));
    setAnswer((a) => [...a, piece]);
    changed();
  };
  const remove = (piece: Piece) => {
    setAnswer((a) => a.filter((x) => x.key !== piece.key));
    setPool((p) => [...p, piece]);
    changed();
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= answer.length) return;
    setAnswer((a) => {
      const next = [...a];
      const [piece] = next.splice(from, 1);
      next.splice(to, 0, piece);
      return next;
    });
    changed();
  };
  const reset = () => {
    setPool(initial);
    setAnswer([]);
    changed();
  };

  const check = () => {
    const len = Math.max(answer.length, block.lines.length);
    let wrong: number | "none" = "none";
    for (let i = 0; i < len; i++) {
      if (answer[i]?.text !== block.lines[i]) {
        wrong = i;
        break;
      }
    }
    setFirstWrong(wrong);
    record(wrong === "none");
  };

  const solved = firstWrong === "none";

  return (
    <BlockShell label="Put the lines in order" icon={<ListOrdered className="h-4 w-4" aria-hidden />} previous={previous}>
      <p className="mb-3">
        <InlineMd text={block.instructions} />
      </p>
      {(block.distractors?.length ?? 0) > 0 && (
        <p className="mb-3 text-sm text-jc-muted">Careful: some lines don't belong. Leave them out.</p>
      )}

      <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-jc-muted">Your program</h4>
      <ol className="min-h-14 space-y-1.5 rounded-xl border border-dashed border-jc-line p-2" aria-label="Your program">
        {answer.length === 0 && <li className="p-2 text-sm text-jc-muted">Tap lines below to add them here.</li>}
        {answer.map((piece, i) => (
          <li
            key={piece.key}
            draggable
            onDragStart={() => setDragFrom(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragFrom !== null) move(dragFrom, i);
              setDragFrom(null);
            }}
            className={cn(
              "flex items-center gap-1 rounded-lg border bg-[#0d1526]",
              firstWrong === i ? "border-jc-bad" : solved ? "border-jc-ok/60" : "border-jc-line",
            )}
          >
            <button
              type="button"
              onClick={() => remove(piece)}
              className="jc-code min-h-11 min-w-0 flex-1 overflow-x-auto whitespace-pre px-3 text-left"
              aria-label={`Line ${i + 1}: ${piece.text.trim()}. Tap to remove.`}
            >
              {piece.text}
            </button>
            {firstWrong === i && <span className="shrink-0 px-1 text-xs font-semibold text-jc-bad">✗ here</span>}
            <button
              type="button"
              className="grid h-11 w-9 shrink-0 place-items-center text-jc-muted hover:text-jc-fg disabled:opacity-30"
              onClick={() => move(i, i - 1)}
              disabled={i === 0}
              aria-label={`Move line ${i + 1} up`}
            >
              <ArrowUp className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              className="grid h-11 w-9 shrink-0 place-items-center text-jc-muted hover:text-jc-fg disabled:opacity-30"
              onClick={() => move(i, i + 1)}
              disabled={i === answer.length - 1}
              aria-label={`Move line ${i + 1} down`}
            >
              <ArrowDown className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
        {typeof firstWrong === "number" && firstWrong >= answer.length && (
          <li className="rounded-lg border border-jc-bad p-2 text-sm text-jc-bad">✗ A line is missing here.</li>
        )}
      </ol>

      <h4 className="mb-1.5 mt-4 text-xs font-semibold uppercase tracking-wider text-jc-muted">Unused lines</h4>
      <ul className="space-y-1.5" aria-label="Unused lines">
        {pool.length === 0 && <li className="text-sm text-jc-muted">All lines used.</li>}
        {pool.map((piece) => (
          <li key={piece.key}>
            <button
              type="button"
              onClick={() => add(piece)}
              className="jc-code min-h-11 w-full overflow-x-auto whitespace-pre rounded-lg border border-jc-line bg-jc-raised px-3 text-left hover:border-jc-cyan"
              aria-label={`Add line: ${piece.text.trim()}`}
            >
              {piece.text.trim()}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap gap-2">
        <JcButton onClick={check} disabled={answer.length === 0}>
          Check
        </JcButton>
        <JcButton variant="ghost" onClick={reset}>
          <Undo2 className="h-4 w-4" aria-hidden /> Start over
        </JcButton>
      </div>
      <Live>
        {firstWrong !== null && (
          <Feedback ok={solved}>
            <strong>
              {solved
                ? "That's the right order."
                : (firstWrong as number) >= answer.length
                  ? `So far so good, but the program isn't finished. Line ${(firstWrong as number) + 1} is missing.`
                  : firstWrong === 0
                    ? "The first line isn't right yet."
                    : `Line ${(firstWrong as number) + 1} isn't right yet. Everything above it is fine.`}
            </strong>
            {solved && (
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
