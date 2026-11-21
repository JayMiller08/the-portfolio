// Tabs block: alternatives shown one at a time, e.g. setup steps for Windows,
// macOS and Linux. The student's choice is remembered for the whole course, and
// on first visit a tab matching their operating system is picked. Printing
// shows every tab (theme.css).

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import type { TabsBlock } from "../../schemas/blocks";
import { LessonMarkdown } from "../LessonMarkdown";

const KEY = "jc-tab-choice";
const EVENT = "jc-tab-choice";

function guessOs(): string | null {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Windows/i.test(ua)) return "windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "mac";
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return "linux";
  return null;
}

function initialIndex(labels: string[]): number {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // storage blocked
  }
  const want = [saved, guessOs()].filter(Boolean) as string[];
  for (const w of want) {
    const i = labels.findIndex((l) => l.toLowerCase().includes(w.toLowerCase()));
    if (i >= 0) return i;
  }
  return 0;
}

export function Tabs({ block }: { block: TabsBlock }) {
  const base = useId();
  const labels = block.tabs.map((t) => t.label);
  const [active, setActive] = useState(() => initialIndex(labels));

  // When the student picks "macOS" in one tabs block, every other tabs block on
  // the page with a matching tab switches too.
  useEffect(() => {
    const follow = (e: Event) => {
      const label = (e as CustomEvent<string>).detail.toLowerCase();
      const i = labels.findIndex((l) => l.toLowerCase() === label);
      if (i >= 0) setActive(i);
    };
    window.addEventListener(EVENT, follow);
    return () => window.removeEventListener(EVENT, follow);
  }, [labels.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (i: number) => {
    setActive(i);
    try {
      localStorage.setItem(KEY, labels[i]);
    } catch {
      // storage blocked: the choice lasts for this page only
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: labels[i] }));
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = labels.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : null;
    if (next === null) return;
    e.preventDefault();
    choose(next);
    document.getElementById(`${base}-tab-${next}`)?.focus();
  };

  return (
    <div className="jc-tabs jc-print-break my-6 overflow-hidden rounded-2xl border border-jc-line" data-jc-block>
      <div role="tablist" aria-label="Choose one" className="jc-noprint flex overflow-x-auto border-b border-jc-line bg-jc-raised/60">
        {block.tabs.map((tab, i) => (
          <button
            key={tab.label}
            id={`${base}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => choose(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold",
              i === active ? "border-jc-cyan text-jc-fg" : "border-transparent text-jc-muted hover:text-jc-fg",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {block.tabs.map((tab, i) => (
        <div
          key={tab.label}
          id={`${base}-panel-${i}`}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${i}`}
          hidden={i !== active}
          className="jc-tab-panel p-4"
        >
          <p className="jc-print-only mb-2 font-semibold">{tab.label}</p>
          <LessonMarkdown markdown={tab.body} compact />
        </div>
      ))}
    </div>
  );
}
