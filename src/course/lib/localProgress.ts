// Progress for signed-out readers of the free preview (§6.5), kept in this
// browser and offered for import after sign-in. Every storage access is wrapped:
// private windows and blocked site data make localStorage throw.

import type { Attempt } from "./api";

const KEY = "jc-progress-v1";

export interface LocalProgress {
  completed: string[];
  attempts: Record<string, Record<string, Attempt>>;
}

const empty = (): LocalProgress => ({ completed: [], attempts: {} });

export function readLocal(): LocalProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<LocalProgress>;
    return { completed: parsed.completed ?? [], attempts: parsed.attempts ?? {} };
  } catch {
    return empty();
  }
}

/** Fired on every change, so screens showing local progress can refresh. */
export const LOCAL_PROGRESS_EVENT = "jc-local-progress";

function write(progress: LocalProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // storage unavailable: progress lasts for this page view only
  }
  window.dispatchEvent(new Event(LOCAL_PROGRESS_EVENT));
}

export function recordLocalAttempt(lessonId: string, blockId: string, correct: boolean | null): Attempt {
  const progress = readLocal();
  const lesson = (progress.attempts[lessonId] ??= {});
  const next = { attempts: (lesson[blockId]?.attempts ?? 0) + 1, last_correct: correct };
  lesson[blockId] = next;
  write(progress);
  return next;
}

export function markLocalComplete(lessonId: string) {
  const progress = readLocal();
  if (!progress.completed.includes(lessonId)) progress.completed.push(lessonId);
  write(progress);
}

export const hasLocalProgress = (): boolean => {
  const p = readLocal();
  return p.completed.length > 0 || Object.keys(p.attempts).length > 0;
};

export function clearLocal() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(LOCAL_PROGRESS_EVENT));
}
