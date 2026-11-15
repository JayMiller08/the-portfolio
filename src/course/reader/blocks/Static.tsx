// Non-interactive blocks: callout, video (click-to-load facade) and reveal.

import { useState } from "react";
import { AlertTriangle, Briefcase, Eye, GraduationCap, Lightbulb, Play, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalloutBlock, RevealBlock, VideoBlock } from "../../schemas/blocks";
import { LessonMarkdown } from "../LessonMarkdown";
import { JcButton } from "./shared";

const CALLOUTS = {
  tip: { title: "Tip", icon: Lightbulb, tone: "border-jc-cyan/50 bg-jc-cyan/[0.07]", accent: "text-jc-cyan" },
  warning: { title: "Watch out", icon: AlertTriangle, tone: "border-jc-warn/50 bg-jc-warn/[0.07]", accent: "text-jc-warn" },
  exam: { title: "Exam tip", icon: GraduationCap, tone: "border-jc-coral/50 bg-jc-coral/[0.07]", accent: "text-jc-coral" },
  "newer-java": { title: "Newer Java", icon: Sparkles, tone: "border-violet-400/50 bg-violet-400/[0.07]", accent: "text-violet-300" },
  "real-world": { title: "In the real world", icon: Briefcase, tone: "border-jc-ok/50 bg-jc-ok/[0.07]", accent: "text-jc-ok" },
} as const;

export function Callout({ block }: { block: CalloutBlock }) {
  const style = CALLOUTS[block.type];
  const Icon = style.icon;
  return (
    <aside className={cn("jc-print-break my-6 rounded-2xl border-l-4 border p-4", style.tone)} role="note">
      <div className={cn("mb-1 flex items-center gap-2 font-semibold", style.accent)}>
        <Icon className="h-4 w-4" aria-hidden />
        {block.title ?? style.title}
      </div>
      <LessonMarkdown markdown={block.body} compact />
    </aside>
  );
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/);
  return m?.[1] ?? null;
}
const tiktokId = (url: string) => url.match(/\/video\/(\d+)/)?.[1] ?? null;

/** Nothing loads from YouTube or TikTok until the student taps (§6.11). */
export function Video({ block }: { block: VideoBlock }) {
  const [loaded, setLoaded] = useState(false);
  const yt = block.provider === "youtube" ? youtubeId(block.url) : null;
  const tt = block.provider === "tiktok" ? tiktokId(block.url) : null;
  const embed = yt
    ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`
    : tt
      ? `https://www.tiktok.com/embed/v2/${tt}`
      : null;

  if (!embed) {
    return (
      <p className="my-6">
        <a href={block.url} target="_blank" rel="noopener noreferrer" className="text-jc-cyan underline">
          Watch: {block.title}
        </a>
      </p>
    );
  }

  return (
    <figure className="jc-noprint my-6">
      <div
        className={cn(
          "relative mx-auto overflow-hidden rounded-2xl border border-jc-line bg-black",
          yt ? "aspect-video" : "aspect-[9/16] max-w-xs",
        )}
      >
        {loaded ? (
          <iframe
            src={embed}
            title={block.title}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="group absolute inset-0 grid place-items-center"
            aria-label={`Play video: ${block.title}`}
          >
            {yt && (
              <img
                src={`https://i.ytimg.com/vi_webp/${yt}/hqdefault.webp`}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-90"
              />
            )}
            <span className="relative grid h-16 w-16 place-items-center rounded-full bg-jc-coral text-jc-bg shadow-lg">
              <Play className="ml-1 h-7 w-7" aria-hidden />
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-center text-sm text-jc-muted">
        {block.title} <span className="text-xs">· loads {block.provider === "youtube" ? "YouTube" : "TikTok"} when you tap play</span>
      </figcaption>
    </figure>
  );
}

export function Reveal({ block }: { block: RevealBlock }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="my-4">
      {open ? (
        <div className="rounded-2xl border border-jc-line bg-jc-raised/60 p-4">
          <LessonMarkdown markdown={block.body} compact />
        </div>
      ) : (
        <JcButton variant="ghost" onClick={() => setOpen(true)} aria-expanded={false}>
          <Eye className="h-4 w-4" aria-hidden /> {block.label ?? "Reveal the solution"}
        </JcButton>
      )}
    </div>
  );
}
