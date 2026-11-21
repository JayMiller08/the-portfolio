// /java/projects/:projectSlug (§6.9): brief, how to start, hints revealed one
// at a time, the submit box and the solution walkthrough (after passing).

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, ExternalLink, Lock } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useCourseAuth } from "../auth/CourseAuth";
import { COURSE_TITLE } from "../config";
import { useAccess, useGlossary, useOutline, useProjectContent, useReviewer, useSolution, useSubmissions } from "../data/hooks";
import { verifyProject, type VerifyCheck, type VerifyProjectResult } from "../lib/api";
import { moduleLabel, modulePath, projectOpen, projectStatus } from "../lib/course";
import { GitHubMark } from "../components/GitHubMark";
import { GlossaryProvider } from "../reader/glossary";
import { LessonMarkdown } from "../reader/LessonMarkdown";
import { Feedback, JcButton, Mark } from "../reader/blocks/shared";
import { useSignIn } from "../components/SignIn";
import { StatusChip } from "../components/StatusChip";
import { LockedPanel } from "../components/Unlock";
import { CourseNotFound, ErrorState, Loading } from "../components/States";

/** "## Hint 1 … ## Hint 2 …" → [{title, body}] */
function splitHints(md: string) {
  const parts = md.split(/^##\s+/m).filter((p) => p.trim());
  if (parts.length <= 1 && !/^##\s/m.test(md)) return md.trim() ? [{ title: "Hint 1", body: md }] : [];
  return parts.map((p) => {
    const [title, ...rest] = p.split("\n");
    return { title: title.trim(), body: rest.join("\n") };
  });
}

function Hints({ markdown }: { markdown: string }) {
  const hints = useMemo(() => splitHints(markdown), [markdown]);
  const [shown, setShown] = useState(0);
  if (!hints.length) return null;
  return (
    <section aria-labelledby="jc-hints" className="mt-10">
      <h2 id="jc-hints" className="text-2xl font-bold">
        Hints
      </h2>
      <p className="mt-1 text-sm text-jc-muted">Try for a while first. Each hint gives away a bit more.</p>
      <div className="mt-4 space-y-3">
        {hints.slice(0, shown).map((h) => (
          <div key={h.title} className="jc-glass rounded-2xl p-4">
            <h3 className="mb-2 font-semibold text-jc-cyan">{h.title}</h3>
            <LessonMarkdown markdown={h.body} compact />
          </div>
        ))}
        {shown < hints.length && (
          <JcButton variant="ghost" onClick={() => setShown((n) => n + 1)}>
            Show {hints[shown].title.toLowerCase()} ({shown + 1} of {hints.length})
          </JcButton>
        )}
      </div>
    </section>
  );
}

function CheckList({ checks }: { checks: VerifyCheck[] }) {
  return (
    <ul className="mt-3 space-y-1.5 text-sm">
      {checks.map((c) => (
        <li key={c.name} className="flex gap-2">
          <Mark ok={c.ok} />
          <span>{c.message}</span>
        </li>
      ))}
    </ul>
  );
}

function SubmitBox({ projectId, existingRepo }: { projectId: string; existingRepo?: string }) {
  const { user, githubLinked } = useCourseAuth();
  const { open } = useSignIn();
  const queryClient = useQueryClient();
  const [repo, setRepo] = useState(existingRepo ? `https://github.com/${existingRepo}` : "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VerifyProjectResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (existingRepo && !repo) setRepo(`https://github.com/${existingRepo}`);
  }, [existingRepo]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) {
    return (
      <div className="jc-glass rounded-2xl p-5">
        <p className="font-semibold">Sign in to check your project</p>
        <JcButton className="mt-3" onClick={() => open("Sign in with GitHub so we can check your project repo.")}>
          <GitHubMark className="h-4 w-4" /> Sign in
        </JcButton>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const r = await verifyProject(projectId, repo.trim());
      setResult(r);
      await queryClient.invalidateQueries({ queryKey: ["jc", "submissions"] });
      await queryClient.invalidateQueries({ queryKey: ["jc", "solution", projectId] });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="jc-glass rounded-2xl p-5">
      <label htmlFor="jc-repo" className="font-semibold">
        Your repo
      </label>
      <p className="mt-1 text-sm text-jc-muted">Paste the link to your copy of the template, after the Actions tick goes green.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          id="jc-repo"
          required
          value={repo}
          onChange={(e) => setRepo(e.target.value)}
          placeholder="https://github.com/you/your-repo"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-h-11 flex-1 rounded-xl border border-jc-line bg-jc-bg px-3 font-mono text-sm text-jc-fg placeholder:text-jc-muted focus:border-jc-cyan"
        />
        <JcButton type="submit" disabled={busy || !repo.trim()}>
          {busy ? "Checking…" : "Check my project"}
        </JcButton>
      </div>
      {!githubLinked && (
        <p className="mt-2 text-xs text-jc-warn">
          Your account isn't linked to GitHub, so we can't confirm the repo is yours. Link it on the Account page.
        </p>
      )}
      <div aria-live="polite">
        {error && <Feedback ok={false}>{error}</Feedback>}
        {result && (
          <Feedback ok={result.status === "passing" ? true : result.status === "pending" ? null : false}>
            <strong>
              {result.status === "passing"
                ? "Passing ✓ Your solution walkthrough is unlocked below."
                : result.status === "pending"
                  ? result.message ?? "Tests are still running. Try again in a minute."
                  : result.message ?? "Not passing yet. Here's what we found:"}
            </strong>
            {result.checks.length > 0 && <CheckList checks={result.checks} />}
          </Feedback>
        )}
      </div>
    </form>
  );
}

export default function ProjectPage() {
  const { projectSlug } = useParams();
  const { user, loading: authLoading } = useCourseAuth();
  const outline = useOutline();
  const access = useAccess();
  const submissions = useSubmissions();
  const glossary = useGlossary();

  const project = outline.data?.projects.find((p) => p.slug === projectSlug);
  const module = outline.data?.modules.find((m) => m.id === project?.module_id && !m.comingSoon);
  const accessKnown = !authLoading && (!user || !access.isLoading);
  const isOpen = !!project && accessKnown && projectOpen(project, access.hasAccess);
  const content = useProjectContent(project?.id, isOpen);
  const status = project ? projectStatus(project, access.hasAccess, submissions.data) : "locked";
  const submission = submissions.data?.find((s) => s.project_id === project?.id);
  const { isReviewer } = useReviewer();
  const solutionOpen = status === "passing" || isReviewer;
  const solution = useSolution(project?.id, solutionOpen);

  useDocumentMeta({
    title: project ? `Project: ${project.title} | ${COURSE_TITLE}` : COURSE_TITLE,
    description: project?.one_liner ?? "A Java From Zero project.",
  });

  if (outline.isLoading || !accessKnown) return <Loading />;
  if (outline.error) return <ErrorState error={outline.error} retry={() => outline.refetch()} />;
  if (!project || !module) return <CourseNotFound />;

  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-jc-muted">
        <Link to={modulePath(module)} className="hover:text-jc-fg">
          {moduleLabel(module)}: {module.title}
        </Link>{" "}
        / Project
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-sm text-jc-coral">Project</p>
        <StatusChip status={status} />
      </div>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{project.title}</h1>
      {project.one_liner && <p className="mt-2 text-lg text-jc-muted">{project.one_liner}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-sm text-jc-muted">
        <Clock className="h-4 w-4" aria-hidden /> About {project.minutes} min
      </p>
      {project.concepts.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Concepts practised">
          {project.concepts.map((c) => (
            <li key={c} className="rounded-full border border-jc-line px-2.5 py-0.5 text-xs">
              {c}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8">
        {!isOpen ? (
          <LockedPanel kind="project" teaser={project.one_liner} />
        ) : content.isLoading ? (
          <Loading label="Loading the brief…" />
        ) : content.error ? (
          <ErrorState error={content.error} retry={() => content.refetch()} />
        ) : !content.data ? (
          <LockedPanel kind="project" teaser={project.one_liner} />
        ) : (
          <GlossaryProvider glossary={glossary.data ?? {}}>
            <LessonMarkdown markdown={content.data.brief_md} />

            <section aria-labelledby="jc-start" className="mt-10">
              <h2 id="jc-start" className="text-2xl font-bold">
                Start the project
              </h2>
              <ol className="mt-4 space-y-3">
                <li className="jc-glass rounded-2xl p-4">
                  <p>
                    <strong>1.</strong> Make your own copy of the starter repo. Use the button, don't copy the files by
                    hand: the checker looks for a repo made from the template.
                  </p>
                  <a
                    href={`https://github.com/${project.template_repo}/generate`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black hover:bg-white/90"
                  >
                    <GitHubMark className="h-4 w-4" /> Use this template <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </li>
                <li className="jc-glass rounded-2xl p-4">
                  <strong>2.</strong> Clone it, open it in your IDE, and make the tests pass. Don't edit the tests or the
                  workflow.
                </li>
                <li className="jc-glass rounded-2xl p-4">
                  <strong>3.</strong> Commit and push. GitHub Actions runs the tests; wait for the green tick on your repo.
                </li>
                <li className="jc-glass rounded-2xl p-4">
                  <strong>4.</strong> Paste your repo link below to record your pass.
                </li>
              </ol>
            </section>

            <Hints markdown={content.data.hints_md} />

            <section aria-labelledby="jc-submit" className="mt-10">
              <h2 id="jc-submit" className="mb-4 text-2xl font-bold">
                Check your project
              </h2>
              <SubmitBox projectId={project.id} existingRepo={submission?.repo_full_name} />
              {submission && !submissions.isLoading && submission.status !== "passing" && submission.details?.checks && (
                <div className="mt-3 rounded-2xl border border-jc-line p-4 text-sm">
                  <p className="text-jc-muted">Last check, {new Date(submission.checked_at).toLocaleString()}:</p>
                  <CheckList checks={submission.details.checks} />
                </div>
              )}
            </section>

            <section aria-labelledby="jc-solution" className="mt-10">
              <h2 id="jc-solution" className="text-2xl font-bold">
                Solution walkthrough
              </h2>
              {solutionOpen && status !== "passing" && (
                <p className="mt-2 text-sm text-jc-muted">Reviewer access: shown without a passing submission.</p>
              )}
              {solutionOpen ? (
                solution.isLoading ? (
                  <Loading label="Loading the solution…" />
                ) : solution.data ? (
                  <div className="mt-4">
                    <LessonMarkdown markdown={solution.data} />
                  </div>
                ) : (
                  <p className="mt-2 text-jc-muted">The walkthrough isn't available yet.</p>
                )
              ) : (
                <p className="mt-3 flex items-center gap-2 rounded-2xl border border-jc-line p-4 text-jc-muted">
                  <Lock className="h-4 w-4 shrink-0" aria-hidden /> Unlocks once your project passes. Compare notes after
                  you've solved it yourself.
                </p>
              )}
            </section>
          </GlossaryProvider>
        )}
      </div>
    </div>
  );
}
