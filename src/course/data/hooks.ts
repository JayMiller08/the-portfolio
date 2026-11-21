// React Query hooks for the course. Lesson content and the glossary are cached
// for the whole session (§6.11: don't refetch on back-and-forth).

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCourseAuth } from "../auth/CourseAuth";
import {
  fetchAccess,
  fetchAttempts,
  fetchGlossary,
  fetchLessonContent,
  fetchModuleResources,
  fetchOutline,
  fetchProfile,
  fetchProgress,
  fetchProjectContent,
  fetchPurchase,
  fetchReviewer,
  fetchSolution,
  fetchSubmissions,
} from "../lib/api";
import { LOCAL_PROGRESS_EVENT, readLocal } from "../lib/localProgress";

const FOREVER = { staleTime: Infinity, gcTime: Infinity } as const;

export const useOutline = () => useQuery({ queryKey: ["jc", "outline"], queryFn: fetchOutline, staleTime: 5 * 60_000 });

export const useGlossary = () => useQuery({ queryKey: ["jc", "glossary"], queryFn: fetchGlossary, ...FOREVER });

/** Whether the signed-in user has bought the course. False when signed out. */
export function useAccess() {
  const { user } = useCourseAuth();
  const query = useQuery({
    queryKey: ["jc", "access", user?.id],
    queryFn: fetchAccess,
    enabled: !!user,
    staleTime: 60_000,
  });
  return { ...query, hasAccess: !!user && query.data === true };
}

/** Whether the signed-in user has a reviewer comp (solutions open without passing). */
export function useReviewer() {
  const { user } = useCourseAuth();
  const query = useQuery({
    queryKey: ["jc", "reviewer", user?.id],
    queryFn: fetchReviewer,
    enabled: !!user,
    staleTime: 60_000,
  });
  return { ...query, isReviewer: !!user && query.data === true };
}

export function usePurchase() {
  const { user } = useCourseAuth();
  return useQuery({ queryKey: ["jc", "purchase", user?.id], queryFn: fetchPurchase, enabled: !!user });
}

/** Bumps whenever progress kept in this browser changes. */
function useLocalVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(LOCAL_PROGRESS_EVENT, bump);
    return () => window.removeEventListener(LOCAL_PROGRESS_EVENT, bump);
  }, []);
  return version;
}

/** Completed lesson ids: from the database when signed in, else this browser. */
export function useProgress() {
  const { user } = useCourseAuth();
  const localVersion = useLocalVersion();
  const query = useQuery({ queryKey: ["jc", "progress", user?.id], queryFn: fetchProgress, enabled: !!user });
  const completed = useMemo(
    () => (user ? (query.data ?? new Set<string>()) : new Set(readLocal().completed)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, query.data, localVersion],
  );
  return { ...query, completed };
}

export function useAttempts(lessonId: string | undefined) {
  const { user } = useCourseAuth();
  return useQuery({
    queryKey: ["jc", "attempts", user?.id, lessonId],
    queryFn: () => fetchAttempts(lessonId!),
    enabled: !!user && !!lessonId,
  });
}

/** Keyed on access too, so content appears the moment a purchase lands. */
export function useLessonContent(lessonId: string | undefined, enabled: boolean) {
  const { user } = useCourseAuth();
  const { hasAccess } = useAccess();
  return useQuery({
    queryKey: ["jc", "lesson", lessonId, user?.id ?? "anon", hasAccess],
    queryFn: () => fetchLessonContent(lessonId!),
    enabled: !!lessonId && enabled,
    ...FOREVER,
  });
}

export function useModuleResources(moduleId: string | undefined, enabled: boolean) {
  const { user } = useCourseAuth();
  const { hasAccess } = useAccess();
  return useQuery({
    queryKey: ["jc", "resources", moduleId, user?.id ?? "anon", hasAccess],
    queryFn: () => fetchModuleResources(moduleId!),
    enabled: !!moduleId && enabled,
    ...FOREVER,
  });
}

export function useProjectContent(projectId: string | undefined, enabled: boolean) {
  const { user } = useCourseAuth();
  const { hasAccess } = useAccess();
  return useQuery({
    queryKey: ["jc", "project", projectId, user?.id ?? "anon", hasAccess],
    queryFn: () => fetchProjectContent(projectId!),
    enabled: !!projectId && enabled,
    ...FOREVER,
  });
}

/** The solution walkthrough, fetched only once it can open: a passing submission, or a reviewer comp. */
export function useSolution(projectId: string | undefined, canOpen: boolean) {
  const { user } = useCourseAuth();
  return useQuery({
    queryKey: ["jc", "solution", projectId, user?.id, canOpen],
    queryFn: () => fetchSolution(projectId!),
    enabled: !!user && !!projectId && canOpen,
  });
}

export function useProfile() {
  const { user } = useCourseAuth();
  return useQuery({ queryKey: ["jc", "profile", user?.id], queryFn: fetchProfile, enabled: !!user });
}

export function useSubmissions() {
  const { user } = useCourseAuth();
  return useQuery({ queryKey: ["jc", "submissions", user?.id], queryFn: fetchSubmissions, enabled: !!user });
}
