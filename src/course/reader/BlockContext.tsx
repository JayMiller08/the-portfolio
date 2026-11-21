// Tracks the interactive blocks on one lesson page: which exist (they register
// on mount), which have been attempted, and saves every attempt (§6.4) to the
// database when signed in, or to this browser for the signed-out preview.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCourseAuth } from "../auth/CourseAuth";
import { saveAttempt, type Attempt } from "../lib/api";
import { readLocal, recordLocalAttempt } from "../lib/localProgress";

interface BlockContextValue {
  attempts: Record<string, Attempt>;
  register: (id: string) => () => void;
  record: (id: string, correct: boolean | null) => void;
}

const BlockContext = createContext<BlockContextValue | null>(null);

interface ProviderProps {
  lessonId: string;
  /** Server-side attempts (signed in); ignored when signed out. */
  initial: Record<string, Attempt> | undefined;
  onProgress?: (state: { required: number; attempted: number }) => void;
  children: ReactNode;
}

export function LessonBlocksProvider({ lessonId, initial, onProgress, children }: ProviderProps) {
  const { user } = useCourseAuth();
  const queryClient = useQueryClient();
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
  const [required, setRequired] = useState<string[]>([]);
  const attemptsRef = useRef(attempts);
  attemptsRef.current = attempts;

  useEffect(() => {
    setAttempts(user ? (initial ?? {}) : (readLocal().attempts[lessonId] ?? {}));
  }, [user, initial, lessonId]);

  const register = useCallback((id: string) => {
    setRequired((ids) => (ids.includes(id) ? ids : [...ids, id]));
    return () => setRequired((ids) => ids.filter((x) => x !== id));
  }, []);

  const record = useCallback(
    (id: string, correct: boolean | null) => {
      if (!user) {
        const next = recordLocalAttempt(lessonId, id, correct);
        setAttempts((a) => ({ ...a, [id]: next }));
        return;
      }
      const next = { attempts: (attemptsRef.current[id]?.attempts ?? 0) + 1, last_correct: correct };
      setAttempts((a) => ({ ...a, [id]: next }));
      saveAttempt(user.id, lessonId, id, next)
        .then(() => queryClient.setQueryData(["jc", "attempts", user.id, lessonId], { ...attemptsRef.current, [id]: next }))
        .catch((e) => console.warn("[course] attempt not saved:", e));
    },
    [user, lessonId, queryClient],
  );

  const attempted = required.filter((id) => (attempts[id]?.attempts ?? 0) > 0).length;
  useEffect(() => {
    onProgress?.({ required: required.length, attempted });
  }, [onProgress, required.length, attempted]);

  const value = useMemo(() => ({ attempts, register, record }), [attempts, register, record]);
  return <BlockContext.Provider value={value}>{children}</BlockContext.Provider>;
}

/**
 * Hook for one interactive block. Outside a lesson (cheat sheets, practice,
 * project pages) there is no provider: the block still works, it just isn't
 * saved or counted.
 */
export function useBlock(id: string) {
  const ctx = useContext(BlockContext);
  useEffect(() => ctx?.register(id), [ctx?.register, id]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    previous: ctx?.attempts[id],
    record: (correct: boolean | null) => ctx?.record(id, correct),
  };
}
