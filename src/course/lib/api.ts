// Data access for the course. Every read goes through Supabase RLS: what a
// visitor may see is decided by the database, never by this file (§2 rule 2).

import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface CourseModule {
  id: string;
  number: number;
  slug: string;
  title: string;
  level: number;
  summary: string | null;
  is_bonus: boolean;
  is_preview: boolean;
  published: boolean;
  release_note: string | null;
  sort_order: number;
}

export interface CourseLesson {
  id: string;
  module_id: string;
  number: number;
  slug: string;
  title: string;
  minutes: number;
  is_preview: boolean;
  objectives: string[];
  locked_teaser: string | null;
  sort_order: number;
}

export interface CourseProject {
  id: string;
  module_id: string;
  slug: string;
  title: string;
  one_liner: string | null;
  minutes: number;
  template_repo: string;
  is_preview: boolean;
  editable_test_paths: string[];
  concepts: string[];
}

export interface OutlineModule extends CourseModule {
  lessons: CourseLesson[];
  project: CourseProject | null;
  /** Listed on the roadmap but not released yet (§7.1). */
  comingSoon: boolean;
}

export interface Outline {
  modules: OutlineModule[];
  projects: CourseProject[];
}

export interface Attempt {
  attempts: number;
  last_correct: boolean | null;
}

export interface Submission {
  project_id: string;
  repo_full_name: string;
  status: "passing" | "failing" | "error";
  checked_at: string;
  details: { checks?: VerifyCheck[] } | null;
}

export interface VerifyCheck {
  name: string;
  ok: boolean;
  message: string;
}

const fail = (label: string, error: { message: string } | null) => {
  if (error) throw new Error(`${label}: ${error.message}`);
};

export async function fetchOutline(): Promise<Outline> {
  const [modules, lessons, projects] = await Promise.all([
    supabase.from("jc_modules").select("*").order("sort_order"),
    supabase
      .from("jc_lessons")
      .select("id, module_id, number, slug, title, minutes, is_preview, objectives, locked_teaser, sort_order")
      .order("sort_order"),
    supabase
      .from("jc_projects")
      .select("id, module_id, slug, title, one_liner, minutes, template_repo, is_preview, editable_test_paths, concepts"),
  ]);
  fail("modules", modules.error);
  fail("lessons", lessons.error);
  fail("projects", projects.error);

  const allProjects = (projects.data ?? []) as CourseProject[];
  return {
    projects: allProjects,
    modules: ((modules.data ?? []) as CourseModule[]).map((m) => ({
      ...m,
      comingSoon: !m.published,
      lessons: ((lessons.data ?? []) as CourseLesson[]).filter((l) => l.module_id === m.id),
      project: allProjects.find((p) => p.module_id === m.id) ?? null,
    })),
  };
}

/** Whether the signed-in user has full access: a paid purchase or a comp.
 *  Uses the same database function as the RLS policies, so the UI and the
 *  data always agree. */
export async function fetchAccess(): Promise<boolean> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data, error } = await supabase.rpc("has_course_access", { uid: auth.user.id });
  fail("access", error);
  return data === true;
}

/** True for a reviewer comp: solutions open without a passing submission. */
export async function fetchReviewer(): Promise<boolean> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data, error } = await supabase.rpc("is_course_reviewer");
  fail("reviewer", error);
  return data === true;
}

export async function fetchPurchase(): Promise<{ status: string; paid_at: string | null } | null> {
  const { data, error } = await supabase
    .from("jc_purchases")
    .select("status, paid_at")
    .order("created_at", { ascending: false });
  fail("purchase", error);
  const rows = data ?? [];
  return rows.find((r) => r.status === "paid") ?? rows[0] ?? null;
}

/** Lesson markdown, or null when RLS says this visitor may not read it. */
export async function fetchLessonContent(lessonId: string): Promise<string | null> {
  const { data, error } = await supabase.from("jc_lesson_content").select("body_md").eq("lesson_id", lessonId).maybeSingle();
  fail("lesson", error);
  return data?.body_md ?? null;
}

export async function fetchGlossary(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from("jc_glossary").select("term, definition_md");
  fail("glossary", error);
  return Object.fromEntries((data ?? []).map((r) => [r.term.toLowerCase(), r.definition_md]));
}

export async function fetchModuleResources(moduleId: string) {
  const { data, error } = await supabase
    .from("jc_module_resources")
    .select("cheatsheet_md, practice_md")
    .eq("module_id", moduleId)
    .maybeSingle();
  fail("resources", error);
  return data as { cheatsheet_md: string | null; practice_md: string | null } | null;
}

export async function fetchProjectContent(projectId: string) {
  const { data, error } = await supabase
    .from("jc_project_content")
    .select("brief_md, hints_md")
    .eq("project_id", projectId)
    .maybeSingle();
  fail("project", error);
  return data as { brief_md: string; hints_md: string } | null;
}

/** Returns null until the student's project passes (enforced by RLS). */
export async function fetchSolution(projectId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("jc_project_solutions")
    .select("solution_md")
    .eq("project_id", projectId)
    .maybeSingle();
  fail("solution", error);
  return data?.solution_md ?? null;
}

export async function fetchProgress(): Promise<Set<string>> {
  const { data, error } = await supabase.from("jc_lesson_progress").select("lesson_id");
  fail("progress", error);
  return new Set((data ?? []).map((r) => r.lesson_id));
}

export async function fetchAttempts(lessonId: string): Promise<Record<string, Attempt>> {
  const { data, error } = await supabase
    .from("jc_block_attempts")
    .select("block_id, attempts, last_correct")
    .eq("lesson_id", lessonId);
  fail("attempts", error);
  return Object.fromEntries((data ?? []).map((r) => [r.block_id, { attempts: r.attempts, last_correct: r.last_correct }]));
}

export interface Profile {
  display_name: string | null;
  github_username: string | null;
  whatsapp_e164: string | null;
}

export async function fetchProfile(): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("jc_profiles")
    .select("display_name, github_username, whatsapp_e164")
    .maybeSingle();
  fail("profile", error);
  return data;
}

export async function fetchSubmissions(): Promise<Submission[]> {
  const { data, error } = await supabase
    .from("jc_submissions")
    .select("project_id, repo_full_name, status, checked_at, details");
  fail("submissions", error);
  return (data ?? []) as Submission[];
}

export async function saveAttempt(userId: string, lessonId: string, blockId: string, attempt: Attempt) {
  const { error } = await supabase.from("jc_block_attempts").upsert(
    { user_id: userId, lesson_id: lessonId, block_id: blockId, ...attempt },
    { onConflict: "user_id,lesson_id,block_id" },
  );
  fail("save attempt", error);
}

/** Copies progress saved in this browser to the account in two bulk writes. */
export async function importLocalProgress(
  userId: string,
  local: { completed: string[]; attempts: Record<string, Record<string, Attempt>> },
) {
  const now = new Date().toISOString();
  if (local.completed.length) {
    const { error } = await supabase
      .from("jc_lesson_progress")
      .upsert(local.completed.map((lesson_id) => ({ user_id: userId, lesson_id, completed_at: now })), {
        onConflict: "user_id,lesson_id",
      });
    fail("import progress", error);
  }
  const attempts = Object.entries(local.attempts).flatMap(([lesson_id, blocks]) =>
    Object.entries(blocks).map(([block_id, a]) => ({ user_id: userId, lesson_id, block_id, ...a })),
  );
  if (attempts.length) {
    const { error } = await supabase.from("jc_block_attempts").upsert(attempts, { onConflict: "user_id,lesson_id,block_id" });
    fail("import attempts", error);
  }
}

export async function markLessonComplete(userId: string, lessonId: string) {
  const { error } = await supabase
    .from("jc_lesson_progress")
    .upsert({ user_id: userId, lesson_id: lessonId, completed_at: new Date().toISOString() }, { onConflict: "user_id,lesson_id" });
  fail("mark complete", error);
}

// ---- Edge Functions ----

/** On a non-2xx response supabase-js puts the body on error.context, so read
 *  the server's own message from there instead of showing a generic one. */
async function functionError(error: unknown, fallback: string): Promise<Error> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as { error?: string };
      if (body?.error) return new Error(body.error);
    } catch {
      // not JSON
    }
  }
  return new Error(fallback);
}

/** Starts checkout. The server requires a WhatsApp number with consent the
 *  first time; pass it here (it's reused on later attempts). */
export async function createCheckout(
  whatsapp?: { number: string; consent: boolean },
): Promise<{ alreadyPaid?: boolean; authorization_url?: string; reference?: string }> {
  const body = whatsapp ? { whatsapp: whatsapp.number, consent: whatsapp.consent } : {};
  const { data, error } = await supabase.functions.invoke("jc-create-checkout", { body });
  if (error) throw await functionError(error, "Could not start checkout. Please try again.");
  return data;
}

export async function verifyPayment(reference: string): Promise<{ status: string }> {
  const { data, error } = await supabase.functions.invoke("jc-verify-payment", { body: { reference } });
  if (error) throw await functionError(error, "We couldn't check your payment just now.");
  return data;
}

export interface VerifyProjectResult {
  status: "passing" | "failing" | "error" | "pending";
  message?: string;
  checks: VerifyCheck[];
  repo?: string;
}

export async function verifyProject(projectId: string, repoUrl: string): Promise<VerifyProjectResult> {
  const { data, error } = await supabase.functions.invoke("jc-verify-project", { body: { projectId, repoUrl } });
  if (error) throw await functionError(error, "We couldn't check your project just now.");
  return data;
}
