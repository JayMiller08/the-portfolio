import { useState } from "react";
import { CircleHelp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QuizBlock } from "../../schemas/blocks";
import { useBlock } from "../BlockContext";
import { BlockShell, Explain, Feedback, InlineMd, JcButton, Live, Mark } from "./shared";

/** Single answer: tapping an option checks it at once and shows that
 *  option's explanation; the student may try again. Multi answer: tick
 *  several, then Check shows every option's explanation. */
export function Quiz({ block }: { block: QuizBlock }) {
  const { previous, record } = useBlock(block.id);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  const correctSet = block.options.map((o) => !!o.correct);
  const multiRight = correctSet.every((c, i) => c === picked.includes(i));

  const pickSingle = (i: number) => {
    setPicked([i]);
    setChecked(true);
    record(!!block.options[i].correct);
  };
  const toggleMulti = (i: number) => {
    setChecked(false);
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  };
  const checkMulti = () => {
    setChecked(true);
    record(multiRight);
  };

  const single = !block.multi;
  const pickedOption = single && picked.length ? block.options[picked[0]] : null;

  return (
    <BlockShell label="Quick check" icon={<CircleHelp className="h-4 w-4" aria-hidden />} previous={previous}>
      <p className="mb-1 text-[1.05rem] font-semibold leading-snug" id={`${block.id}-q`}>
        <InlineMd text={block.question} />
      </p>
      <p className="mb-3 text-sm text-jc-muted">{single ? "Pick one." : "Pick all that apply, then check."}</p>
      <div role={single ? "radiogroup" : "group"} aria-labelledby={`${block.id}-q`} className="grid gap-2">
        {block.options.map((option, i) => {
          const isPicked = picked.includes(i);
          const showState = checked && (single ? isPicked : isPicked || option.correct);
          const right = single ? !!option.correct : !!option.correct === isPicked;
          return (
            <div key={i}>
              <button
                type="button"
                role={single ? "radio" : "checkbox"}
                aria-checked={isPicked}
                onClick={() => (single ? pickSingle(i) : toggleMulti(i))}
                className={cn(
                  "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors",
                  isPicked ? "border-jc-cyan bg-jc-cyan/10" : "border-jc-line hover:bg-jc-raised",
                  showState && right && "border-jc-ok/60",
                  showState && !right && "border-jc-bad/60",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center border text-[0.7rem] font-bold",
                    single ? "rounded-full" : "rounded-md",
                    isPicked ? "border-jc-cyan bg-jc-cyan text-jc-bg" : "border-jc-muted",
                  )}
                >
                  {isPicked && "✓"}
                </span>
                <span className="min-w-0 flex-1">
                  <InlineMd text={option.text} />
                </span>
                {showState && <Mark ok={right} />}
              </button>
              {!single && checked && (
                <p className="mt-1 pl-11 text-sm text-jc-muted">
                  {option.correct && !isPicked && <strong className="text-jc-warn">You missed this one. </strong>}
                  <InlineMd text={option.explain} />
                </p>
              )}
            </div>
          );
        })}
      </div>
      {!single && (
        <div className="mt-3">
          <JcButton onClick={checkMulti} disabled={picked.length === 0}>
            Check
          </JcButton>
        </div>
      )}
      <Live>
        {single && checked && pickedOption && (
          <Feedback ok={!!pickedOption.correct}>
            <strong>{pickedOption.correct ? "Correct. " : "Not quite. "}</strong>
            <Explain text={pickedOption.explain} />
          </Feedback>
        )}
        {!single && checked && (
          <Feedback ok={multiRight}>
            <strong>{multiRight ? "All correct." : "Not quite. Check the notes under each option."}</strong>
          </Feedback>
        )}
      </Live>
    </BlockShell>
  );
}
