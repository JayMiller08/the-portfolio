// /java/learn (§6.5): continue button, progress per level, curriculum by
// level, project board and the "Your GitHub portfolio" panel.

import { Link } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { cn } from "@/lib/utils";
import { useCourseAuth } from "../auth/CourseAuth";
import { COMMUNITY_URL, COURSE_TITLE, LEVEL_NAMES } from "../config";
import { useAccess, useOutline, useProgress, useSubmissions } from "../data/hooks";
import type { OutlineModule } from "../lib/api";
import { lessonPath, lessonsDone, moduleLabel, modulePath, nextLesson, projectPath, projectStatus, releasedModules } from "../lib/course";
import { GitHubMark } from "../components/GitHubMark";
import { JcButton } from "../components/JcButton";
import { useSignIn } from "../components/SignIn";
import { StatusChip } from "../components/StatusChip";
import { UnlockCard } from "../components/Unlock";
import { ErrorState, Loading } from "../components/States";

function Bar({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="text-jc-muted">
          {value}/{total}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-jc-raised"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-jc-cyan to-jc-coral" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ModuleCard({ module, completed }: { module: OutlineModule; completed: Set<string> }) {
  const done = lessonsDone(module, completed);
  const body = (
    <>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider">
        <span className="text-jc-cyan">{moduleLabel(module)}</span>
        {module.comingSoon ? (
          <span className="text-jc-muted">Coming soon</span>
        ) : module.is_preview ? (
          <span className="text-jc-ok">Free preview</span>
        ) : null}
      </div>
      <h3 className="mt-1 font-semibold leading-snug">{module.title}</h3>
      {module.summary && <p className="mt-1 line-clamp-2 text-sm text-jc-muted">{module.summary}</p>}
      {module.comingSoon ? (
        module.release_note && <p className="mt-2 text-sm text-jc-muted">{module.release_note}</p>
      ) : (
        <p className="mt-2 text-sm text-jc-muted">
          {done}/{module.lessons.length} lessons{done === module.lessons.length && module.lessons.length > 0 ? " ✓" : ""}
        </p>
      )}
    </>
  );
  return module.comingSoon ? (
    <div className="rounded-2xl border border-dashed border-jc-line p-4 opacity-75">{body}</div>
  ) : (
    <Link to={modulePath(module)} className="jc-glass block rounded-2xl p-4 transition-colors hover:border-jc-cyan/60">
      {body}
    </Link>
  );
}

export default function Dashboard() {
  useDocumentMeta({
    title: `Learn | ${COURSE_TITLE}`,
    description: "Your Java From Zero dashboard: lessons, projects and progress.",
  });
  const { user, githubLinked, linkGitHub } = useCourseAuth();
  const { open } = useSignIn();
  const outline = useOutline();
  const { hasAccess } = useAccess();
  const { completed } = useProgress();
  const submissions = useSubmissions();

  if (outline.isLoading) return <Loading />;
  if (outline.error) return <ErrorState error={outline.error} retry={() => outline.refetch()} />;

  const data = outline.data!;
  const modules = releasedModules(data);
  const next = nextLesson(data, completed);
  const started = completed.size > 0;
  const levels = [...new Set(data.modules.map((m) => m.level))].sort((a, b) => a - b);
  const passing = (submissions.data ?? []).filter((s) => s.status === "passing");
  const projectsInOrder = data.modules.flatMap((m) => (m.project && !m.comingSoon ? [m.project] : []));

  return (
    <div className="space-y-10">
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="jc-glass rounded-3xl p-6">
          <p className="font-mono text-sm text-jc-coral">&gt; {started ? "welcome back" : "hello, world"}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{COURSE_TITLE}</h1>
          {next ? (
            <>
              <p className="mt-3 text-jc-muted">
                {started ? "Continue where you left off:" : "Start here:"}{" "}
                <span className="text-jc-fg">
                  {next.module.number}.{next.lesson.number} {next.lesson.title}
                </span>
              </p>
              <Link
                to={lessonPath(next.module, next.lesson)}
                className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-jc-cyan px-5 font-semibold text-jc-bg hover:bg-[#5fe0f3]"
              >
                {started ? "Continue" : "Start lesson 1"} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </>
          ) : modules.length ? (
            <p className="mt-3 text-jc-ok">✓ You've finished every released lesson. Legend.</p>
          ) : (
            <p className="mt-3 text-jc-muted">The first module is on its way.</p>
          )}
          {!user && (
            <p className="mt-4 text-sm text-jc-muted">
              The preview is free without an account.{" "}
              <button type="button" className="text-jc-cyan underline underline-offset-4" onClick={() => open()}>
                Sign in
              </button>{" "}
              to save progress across devices.
            </p>
          )}
        </div>

        <div className="space-y-4">
          {!hasAccess && <UnlockCard />}
          {user && !githubLinked && (
            <div className="rounded-2xl border border-jc-coral/40 bg-jc-coral/10 p-4">
              <p className="font-semibold">Link GitHub so we can check your projects</p>
              <p className="mt-1 text-sm text-jc-muted">Projects are graded on your own GitHub repos.</p>
              <JcButton variant="ghost" className="mt-3" onClick={() => linkGitHub().catch(() => {})}>
                <GitHubMark className="h-4 w-4" /> Link GitHub
              </JcButton>
            </div>
          )}
          {hasAccess && COMMUNITY_URL && (
            <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="jc-glass flex items-center gap-3 rounded-2xl p-4 hover:border-jc-cyan/60">
              <Users className="h-5 w-5 text-jc-cyan" aria-hidden />
              <span>
                <span className="block font-semibold">Join the community</span>
                <span className="text-sm text-jc-muted">Ask questions, share wins.</span>
              </span>
            </a>
          )}
          {modules.length > 0 && (
            <div className="jc-glass space-y-3 rounded-2xl p-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-jc-muted">Progress</h2>
              {levels.map((level) => {
                const ms = modules.filter((m) => m.level === level);
                if (!ms.length) return null;
                const total = ms.reduce((n, m) => n + m.lessons.length, 0);
                const done = ms.reduce((n, m) => n + lessonsDone(m, completed), 0);
                return <Bar key={level} label={`Level ${level}: ${LEVEL_NAMES[level] ?? ""}`} value={done} total={total} />;
              })}
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="jc-curriculum">
        <h2 id="jc-curriculum" className="mb-4 text-2xl font-bold">
          Curriculum
        </h2>
        <div className="space-y-8">
          {levels.map((level) => (
            <div key={level}>
              <h3 className="mb-3 font-mono text-sm text-jc-cyan">
                Level {level} · {LEVEL_NAMES[level] ?? ""}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.modules
                  .filter((m) => m.level === level)
                  .map((m) => (
                    <ModuleCard key={m.id} module={m} completed={completed} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {projectsInOrder.length > 0 && (
        <section aria-labelledby="jc-projects" className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 id="jc-projects" className="mb-4 text-2xl font-bold">
              Project board
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {projectsInOrder.map((p) => (
                <Link key={p.id} to={projectPath(p)} className="jc-glass block rounded-2xl p-4 hover:border-jc-cyan/60">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-snug">{p.title}</h3>
                    <StatusChip status={projectStatus(p, hasAccess, submissions.data)} className="shrink-0" />
                  </div>
                  {p.one_liner && <p className="mt-1 text-sm text-jc-muted">{p.one_liner}</p>}
                  <p className="mt-2 text-xs text-jc-muted">~{p.minutes} min</p>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-4 text-2xl font-bold">Your GitHub portfolio</h2>
            <div className="jc-glass rounded-2xl p-4">
              {passing.length ? (
                <ul className="space-y-2">
                  {passing.map((s) => (
                    <li key={s.project_id}>
                      <a
                        href={`https://github.com/${s.repo_full_name}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-jc-raised"
                      >
                        <span className="text-jc-ok">✓</span>
                        <span className="truncate font-mono text-sm">{s.repo_full_name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-jc-muted">
                  Every project you pass lands here as a green-ticked repo on your GitHub. Finish the course with a
                  portfolio, not just a certificate.
                </p>
              )}
              <p className={cn("mt-3 text-xs text-jc-muted", !passing.length && "hidden")}>
                {passing.length} of {projectsInOrder.length} projects passing
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
