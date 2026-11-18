// Small pure helpers shared by the course pages. What a visitor may *read* is
// enforced by RLS; these only decide what to show (a lock icon, an unlock card).

import type { CourseLesson, CourseModule, CourseProject, Outline, OutlineModule, Submission } from "./api";

/** The platform's own test module and project (m00, p00). They're published
 *  while the platform is being tested, but the sales page never lists them. */
export const isFixture = (id: string) => /^(m00|p00)(-|$)/.test(id);

export const lessonOpen =(lesson: CourseLesson, hasAccess: boolean) => lesson.is_preview || hasAccess;
export const projectOpen = (project: CourseProject, hasAccess: boolean) => project.is_preview || hasAccess;
export const resourcesOpen = (module: CourseModule, hasAccess: boolean) => module.is_preview || hasAccess;

export const modulePath = (m: Pick<CourseModule, "slug">) => `/java/learn/${m.slug}`;
export const lessonPath = (m: Pick<CourseModule, "slug">, l: Pick<CourseLesson, "slug">) => `/java/learn/${m.slug}/${l.slug}`;
export const projectPath = (p: Pick<CourseProject, "slug">) => `/java/projects/${p.slug}`;

export const moduleLabel = (m: Pick<CourseModule, "number" | "is_bonus">) => (m.is_bonus ? "Bonus" : `Module ${m.number}`);

export type ProjectStatus = "locked" | "not-started" | "failing" | "passing";

export function projectStatus(project: CourseProject, hasAccess: boolean, submissions: Submission[] | undefined): ProjectStatus {
  if (!projectOpen(project, hasAccess)) return "locked";
  const sub = submissions?.find((s) => s.project_id === project.id);
  if (!sub) return "not-started";
  return sub.status === "passing" ? "passing" : "failing";
}

export const releasedModules = (outline: Outline | undefined): OutlineModule[] =>
  (outline?.modules ?? []).filter((m) => !m.comingSoon);

/** The first lesson, in course order, that isn't complete yet. */
export function nextLesson(outline: Outline | undefined, completed: Set<string>) {
  for (const module of releasedModules(outline)) {
    for (const lesson of module.lessons) {
      if (!completed.has(lesson.id)) return { module, lesson };
    }
  }
  return null;
}

/** Previous and next lessons around one lesson, across module boundaries. */
export function neighbours(outline: Outline | undefined, lessonId: string) {
  const flat = releasedModules(outline).flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));
  const i = flat.findIndex((x) => x.lesson.id === lessonId);
  return { prev: i > 0 ? flat[i - 1] : null, next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : null };
}

/** Where "Continue to Module 2" goes after paying: the first paid lesson. */
export function firstPaidLesson(outline: Outline | undefined) {
  for (const module of releasedModules(outline)) {
    const lesson = module.lessons.find((l) => !l.is_preview);
    if (lesson) return { module, lesson };
  }
  return null;
}

export function lessonsDone(module: OutlineModule, completed: Set<string>) {
  return module.lessons.filter((l) => completed.has(l.id)).length;
}
