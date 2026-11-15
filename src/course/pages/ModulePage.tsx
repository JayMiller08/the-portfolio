// /java/learn/:moduleSlug: objectives, lessons (done out of total), project
// card with status, cheat sheet and practice links (§5, §6.5).

import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Circle, FileText, FolderGit2, Lock, PenLine } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { COURSE_TITLE } from "../config";
import { useAccess, useOutline, useProgress, useSubmissions } from "../data/hooks";
import { lessonOpen, lessonPath, lessonsDone, moduleLabel, modulePath, projectPath, projectStatus } from "../lib/course";
import { StatusChip } from "../components/StatusChip";
import { UnlockCard } from "../components/Unlock";
import { CourseNotFound, ErrorState, Loading } from "../components/States";

export default function ModulePage() {
  const { moduleSlug } = useParams();
  const outline = useOutline();
  const { hasAccess } = useAccess();
  const { completed } = useProgress();
  const submissions = useSubmissions();
  const module = outline.data?.modules.find((m) => m.slug === moduleSlug && !m.comingSoon);

  useDocumentMeta({
    title: module ? `${moduleLabel(module)}: ${module.title} | ${COURSE_TITLE}` : COURSE_TITLE,
    description: module?.summary ?? "A module of the Java From Zero course.",
  });

  if (outline.isLoading) return <Loading />;
  if (outline.error) return <ErrorState error={outline.error} retry={() => outline.refetch()} />;
  if (!module) return <CourseNotFound />;

  const done = lessonsDone(module, completed);
  const anyLocked = module.lessons.some((l) => !lessonOpen(l, hasAccess));

  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-jc-muted">
        <Link to="/java/learn" className="hover:text-jc-fg">
          Learn
        </Link>{" "}
        / {moduleLabel(module)}
      </nav>
      <p className="font-mono text-sm text-jc-cyan">
        {moduleLabel(module)} · Level {module.level}
        {module.is_preview && <span className="ml-2 text-jc-ok">Free preview</span>}
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{module.title}</h1>
      {module.summary && <p className="mt-3 text-lg text-jc-muted">{module.summary}</p>}
      <p className="mt-4 text-sm">
        {done} of {module.lessons.length} lessons done
      </p>

      <section aria-labelledby="jc-lessons" className="mt-8">
        <h2 id="jc-lessons" className="sr-only">
          Lessons
        </h2>
        <ol className="space-y-2">
          {module.lessons.map((lesson) => {
            const isDone = completed.has(lesson.id);
            const open = lessonOpen(lesson, hasAccess);
            return (
              <li key={lesson.id}>
                <Link to={lessonPath(module, lesson)} className="jc-glass flex items-start gap-3 rounded-2xl p-4 hover:border-jc-cyan/60">
                  {isDone ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-jc-ok" aria-label="Done" />
                  ) : open ? (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-jc-muted" aria-label="Not done" />
                  ) : (
                    <Lock className="mt-0.5 h-5 w-5 shrink-0 text-jc-muted" aria-label="Locked" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      <span className="text-jc-muted">
                        {module.number}.{lesson.number}
                      </span>{" "}
                      {lesson.title}
                    </span>
                    {lesson.objectives.length > 0 && (
                      <span className="mt-1 block text-sm text-jc-muted">{lesson.objectives.join(" · ")}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-jc-muted">{lesson.minutes} min</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        {module.project && (
          <Link to={projectPath(module.project)} className="jc-glass rounded-2xl p-4 hover:border-jc-cyan/60 sm:col-span-2">
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-jc-coral">
                <FolderGit2 className="h-4 w-4" aria-hidden /> Module project
              </span>
              <StatusChip status={projectStatus(module.project, hasAccess, submissions.data)} />
            </div>
            <h2 className="mt-2 text-lg font-semibold">{module.project.title}</h2>
            {module.project.one_liner && <p className="mt-1 text-sm text-jc-muted">{module.project.one_liner}</p>}
          </Link>
        )}
        <Link to={`${modulePath(module)}/cheatsheet`} className="jc-glass flex items-center gap-3 rounded-2xl p-4 hover:border-jc-cyan/60">
          <FileText className="h-5 w-5 text-jc-cyan" aria-hidden />
          <span>
            <span className="block font-semibold">Cheat sheet</span>
            <span className="text-sm text-jc-muted">One printable page</span>
          </span>
        </Link>
        <Link to={`${modulePath(module)}/practice`} className="jc-glass flex items-center gap-3 rounded-2xl p-4 hover:border-jc-cyan/60">
          <PenLine className="h-5 w-5 text-jc-cyan" aria-hidden />
          <span>
            <span className="block font-semibold">Extra practice</span>
            <span className="text-sm text-jc-muted">Easy to hard, with solutions</span>
          </span>
        </Link>
      </section>

      {anyLocked && (
        <div className="mt-8">
          <UnlockCard />
        </div>
      )}
    </div>
  );
}
