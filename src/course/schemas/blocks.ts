// Java From Zero: interactive block schemas (JAVA_COURSE_SPEC.md §6.4, §8.3).
//
// SHARED FILE. The canonical copy lives in java-course-content/tools/schemas/
// blocks.ts and is copied verbatim to the-portfolio/src/course/schemas/blocks.ts.
// `npm run sync` refuses to run if the two copies differ, so the validator and
// the lesson reader always agree on what a valid block is.
//
// Imports nothing but zod, so it runs in Node (tooling) and the browser alike.

import { z } from "zod";

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "ids are lowercase letters, digits and hyphens").max(100);
const text = z.string().min(1);
/** YAML turns `answer: 6` into a number; the reader compares text, so coerce. */
const scalar = z.union([z.string(), z.number(), z.boolean()]).transform((v) => String(v));

export const quizBlock = z
  .object({
    id,
    question: text,
    multi: z.boolean().optional(),
    options: z
      .array(z.object({ text: scalar, correct: z.boolean().optional(), explain: text }))
      .min(2),
  })
  .refine((b) => b.options.some((o) => o.correct), { message: "a quiz needs at least one correct option" })
  .refine((b) => b.multi || b.options.filter((o) => o.correct).length === 1, {
    message: "a single-answer quiz needs exactly one correct option (set multi: true for several)",
  });

export const predictBlock = z
  .object({
    id,
    code: z.string().optional(),
    /** A full runnable program, for a future in-browser runner (§6.7). */
    program: z.string().optional(),
    answer: scalar,
    accept: z.array(scalar).optional(),
    explain: text,
  })
  .refine((b) => b.code || b.program, { message: "predict needs code or program" });

export const fillblankBlock = z.object({
  id,
  code: text,
  blanks: z.record(z.string().regex(/^\d+$/), z.array(scalar).min(1)),
  ignoreCase: z.boolean().optional(),
  explain: text,
});

export const parsonsBlock = z.object({
  id,
  instructions: text,
  lines: z.array(scalar).min(2),
  distractors: z.array(scalar).optional(),
  explain: text,
});

export const spotbugBlock = z.object({
  id,
  code: text,
  bugLine: z.number().int().min(1),
  explain: text,
  fix: text,
});

export const traceBlock = z
  .object({
    id,
    code: text,
    columns: z.array(z.string().min(1)).min(1),
    rows: z.array(z.array(scalar)).min(1),
    explain: text,
  })
  .refine((b) => b.rows.every((r) => r.length === b.columns.length), {
    message: "every trace row needs one value per column",
  });

export const walkthroughBlock = z.object({
  id,
  code: text,
  steps: z.array(z.object({ lines: z.array(z.number().int().min(1)).min(1), note: text })).min(1),
});

export const tryitBlock = z.object({
  id,
  /** terminal: for steps before the JDK and IDE are set up (M1). */
  tool: z.enum(["jshell", "ide", "terminal"]),
  instructions: text,
  code: z.string().optional(),
  expected: z.string().optional(),
  hint: z.string().optional(),
  program: z.string().optional(),
});

export const calloutBlock = z.object({
  id: id.optional(),
  type: z.enum(["tip", "warning", "exam", "newer-java", "real-world"]),
  title: z.string().optional(),
  body: text,
});

export const videoBlock = z.object({
  id,
  provider: z.enum(["youtube", "tiktok"]),
  url: z.string().url(),
  title: text,
});

/** Not in §6.4: hides a worked solution behind a button, for the practice
 *  sets in §6.6 ("each with a solution hidden behind Reveal"). Not counted as
 *  an interactive check. */
export const revealBlock = z.object({
  id: id.optional(),
  label: z.string().optional(),
  body: text,
});

/** Not in §6.4: alternatives shown one at a time, e.g. setup steps per
 *  operating system (§9 M1 L3, "use OS tabs"). Not interactive. Each body is
 *  markdown. */
export const tabsBlock = z.object({
  id: id.optional(),
  tabs: z.array(z.object({ label: text, body: text })).min(2),
});

export const BLOCK_SCHEMAS = {
  quiz: quizBlock,
  predict: predictBlock,
  fillblank: fillblankBlock,
  parsons: parsonsBlock,
  spotbug: spotbugBlock,
  trace: traceBlock,
  walkthrough: walkthroughBlock,
  tryit: tryitBlock,
  callout: calloutBlock,
  video: videoBlock,
  reveal: revealBlock,
  tabs: tabsBlock,
} as const;

export type BlockType = keyof typeof BLOCK_SCHEMAS;
export const BLOCK_TYPES = Object.keys(BLOCK_SCHEMAS) as BlockType[];

/** Blocks the student must attempt before "Mark complete" unlocks (§6.3). */
export const INTERACTIVE_TYPES: ReadonlySet<BlockType> = new Set([
  "quiz", "predict", "fillblank", "parsons", "spotbug", "trace", "walkthrough", "tryit",
]);

export const isBlockType = (lang: string | null | undefined): lang is BlockType =>
  !!lang && Object.prototype.hasOwnProperty.call(BLOCK_SCHEMAS, lang);

export type QuizBlock = z.infer<typeof quizBlock>;
export type PredictBlock = z.infer<typeof predictBlock>;
export type FillblankBlock = z.infer<typeof fillblankBlock>;
export type ParsonsBlock = z.infer<typeof parsonsBlock>;
export type SpotbugBlock = z.infer<typeof spotbugBlock>;
export type TraceBlock = z.infer<typeof traceBlock>;
export type WalkthroughBlock = z.infer<typeof walkthroughBlock>;
export type TryitBlock = z.infer<typeof tryitBlock>;
export type CalloutBlock = z.infer<typeof calloutBlock>;
export type VideoBlock = z.infer<typeof videoBlock>;
export type RevealBlock = z.infer<typeof revealBlock>;
export type TabsBlock = z.infer<typeof tabsBlock>;

/** Normalises output for comparison: unified line endings, trailing spaces
 *  trimmed on every line, trailing blank lines dropped (§6.4 predict). */
export const normaliseOutput = (s: string): string =>
  s.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
