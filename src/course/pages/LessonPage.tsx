// /java/learn/:moduleSlug/:lessonSlug: the lesson reader (§6.3). Locked
// lessons show metadata, the locked teaser and an unlock card; their content
// is never requested.

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useCourseAuth } from "../auth/CourseAuth";
import { COURSE_TITLE } from "../config";
import { useAccess, useAttempts, useGlossary, useLessonContent, useOutline, useProgress } from "../data/hooks";
import { markLessonComplete } from "../lib/api";
import { lessonOpen, lessonPath, moduleLabel, modulePath, neighbours } from "../lib/course";
import { markLocalComplete } from "../lib/localProgress";
import { LessonBlocksProvider } from "../reader/BlockContext";
import { GlossaryProvider } from "../reader/glossary";
import { LessonMarkdown } from "../reader/LessonMarkdown";
import { JcButton } from "../components/JcButton";
import { AdSlot } from "../components/AdSlot";
import { ModuleDrawer, ModuleSidebar } from "../components/ModuleSidebar";
import { useSignIn } from "../components/SignIn";
import { LockedPanel } from "../components/Unlock";
import { CourseNotFound, ErrorState, Loading } from "../components/States";

/** ← / → move between lessons, unless focus is in a field or a block. */
function useArrowKeys(prev: string | null, next: string | null) {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], [data-jc-block], [role=dialog]")) return;
      const to = e.key === "ArrowLeft" ? prev : next;
      if (to) navigate(to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, navigate]);
}

export default function LessonPage() {
  const { moduleSlug, lessonSlug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useCourseAuth();
  const { open: openSignIn } = useSignIn();
  const outline = useOutline();
  const access = useAccess();
  const { completed } = useProgress();
  const glossary = useGlossary();

  const module = outline.data?.modules.find((m) => m.slug === moduleSlug && !m.comingSoon);
  const lesson = module?.lessons.find((l) => l.slug === lessonSlug);
  const accessKnown = !authLoading && (!user || !access.isLoading);
  const isOpen = !!lesson && accessKnown && lessonOpen(lesson, access.hasAccess);
  const content = useLessonContent(lesson?.id, isOpen);
  const attempts = useAttempts(isOpen ? lesson?.id : undefined);
  const { prev, next } = neighbours(outline.data, lesson?.id ?? "");
  const prevPath = prev ? lessonPath(prev.module, prev.lesson) : null;
  const nextPath = next ? lessonPath(next.module, next.lesson) : null;
  useArrowKeys(prevPath, nextPath);

  const [checks, setChecks] = useState({ required: 0, attempted: 0 });
  const [saving, setSaving] = useState(false);
  // The blocks provider is keyed by lesson, so it remounts and reports afresh.
  const onProgress = useCallback((s: { required: number; attempted: number }) => setChecks(s), []);

  useDocumentMeta({
    title: lesson ? `${lesson.title} | ${COURSE_TITLE}` : COURSE_TITLE,
    description: lesson?.objectives.join(". ") || "A lesson in the Java From Zero course.",
  });

  if (outline.isLoading || !accessKnown) return <Loading />;
  if (outline.error) return <ErrorState error={outline.error} retry={() => outline.refetch()} />;
  if (!module || !lesson) return <CourseNotFound />;

  const isDone = completed.has(lesson.id);
  const ready = checks.attempted >= checks.required;
  const after = nextPath ?? modulePath(module);

  const complete = async () => {
    setSaving(true);
    try {
      if (user) {
        await markLessonComplete(user.id, lesson.id);
        queryClient.setQueryData<Set<string>>(["jc", "progress", user.id], (old) => new Set([...(old ?? []), lesson.id]));
      } else {
        markLocalComplete(lesson.id);
      }
      navigate(after);
    } catch (e) {
      console.warn("[course] could not mark complete:", e);
    } finally {
      setSaving(false);
    }
  };

  const sidebarProps = { module, currentLessonId: lesson.id, completed, hasAccess: access.hasAccess };
  const body = content.data;

  return (
    <div className="flex gap-10">
      <ModuleSidebar {...sidebarProps} />
      <article className="min-w-0 flex-1">
        <div className="mx-auto max-w-[70ch]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="min-w-0 truncate text-sm text-jc-muted">
              <Link to={modulePath(module)} className="hover:text-jc-fg">
                {moduleLabel(module)}: {module.title}
              </Link>
            </nav>
            <ModuleDrawer {...sidebarProps} />
          </div>

          <header className="mb-8">
            <p className="font-mono text-sm text-jc-cyan">
              Lesson {module.number}.{lesson.number}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{lesson.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-jc-muted">
              <Clock className="h-4 w-4" aria-hidden /> {lesson.minutes} min
              {isDone && (
                <span className="ml-3 inline-flex items-center gap-1 text-jc-ok">
                  <CheckCircle2 className="h-4 w-4" aria-hidden /> Completed
                </span>
              )}
            </p>
            {isOpen && lesson.objectives.length > 0 && (
              <div className="jc-glass mt-5 rounded-2xl p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-jc-muted">By the end you'll be able to</h2>
                <ul className="mt-2 space-y-1">
                  {lesson.objectives.map((o) => (
                    <li key={o}>• {o}</li>
                  ))}
                </ul>
              </div>
            )}
          </header>

          {!isOpen ? (
            <LockedPanel kind="lesson" teaser={lesson.locked_teaser} objectives={lesson.objectives} />
          ) : content.isLoading ? (
            <Loading label="Loading the lesson…" />
          ) : content.error ? (
            <ErrorState error={content.error} retry={() => content.refetch()} />
          ) : body == null ? (
            <LockedPanel kind="lesson" teaser={lesson.locked_teaser} objectives={lesson.objectives} />
          ) : (
            <GlossaryProvider glossary={glossary.data ?? {}}>
              <LessonBlocksProvider key={lesson.id} lessonId={lesson.id} initial={attempts.data} onProgress={onProgress}>
                <LessonMarkdown markdown={body} />
              </LessonBlocksProvider>
            </GlossaryProvider>
          )}

          {isOpen && body != null && (
            <div className="jc-noprint mt-12 rounded-2xl border border-jc-line p-4 sm:p-5">
              {isDone ? (
                <p className="flex items-center gap-2 font-semibold text-jc-ok">
                  <CheckCircle2 className="h-5 w-5" aria-hidden /> You've completed this lesson.
                </p>
              ) : (
                <>
                  <JcButton onClick={complete} disabled={!ready || saving} className="w-full sm:w-auto">
                    {saving ? "Saving…" : "Mark complete & continue"} <ArrowRight className="h-4 w-4" aria-hidden />
                  </JcButton>
                  <p className="mt-2 text-sm text-jc-muted" aria-live="polite">
                    {ready
                      ? "Nice work. Every check attempted."
                      : `Try every check to continue (${checks.attempted} of ${checks.required} done).`}
                  </p>
                  {!user && (
                    <p className="mt-1 text-sm text-jc-muted">
                      Progress is saved in this browser.{" "}
                      <button type="button" onClick={() => openSignIn()} className="text-jc-cyan underline underline-offset-4">
                        Sign in
                      </button>{" "}
                      to keep it on every device.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          <nav aria-label="Lessons" className="jc-noprint mt-6 flex items-stretch justify-between gap-3">
            {prev ? (
              <Link to={prevPath!} className="flex min-h-11 max-w-[48%] items-center gap-2 rounded-xl border border-jc-line px-3 py-2 text-sm hover:bg-jc-raised">
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">
                  <span className="block text-xs text-jc-muted">Previous</span>
                  {prev.lesson.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={nextPath!} className="ml-auto flex min-h-11 max-w-[48%] items-center gap-2 rounded-xl border border-jc-line px-3 py-2 text-right text-sm hover:bg-jc-raised">
                <span className="truncate">
                  <span className="block text-xs text-jc-muted">Next</span>
                  {next.lesson.title}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
              </Link>
            )}
          </nav>
          <p className="jc-noprint mt-2 hidden text-center text-xs text-jc-muted sm:block">Tip: use ← and → to move between lessons.</p>

          <AdSlot />
        </div>
      </article>
    </div>
  );
}
