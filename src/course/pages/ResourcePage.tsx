// /java/learn/:moduleSlug/cheatsheet and /practice (§6.6). The cheat sheet is
// one printable page: print CSS hides navigation and prints code black on white.

import { Link, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useCourseAuth } from "../auth/CourseAuth";
import { COURSE_TITLE } from "../config";
import { useAccess, useGlossary, useModuleResources, useOutline } from "../data/hooks";
import { moduleLabel, modulePath, resourcesOpen } from "../lib/course";
import { GlossaryProvider } from "../reader/glossary";
import { LessonMarkdown } from "../reader/LessonMarkdown";
import { JcButton } from "../components/JcButton";
import { LockedPanel } from "../components/Unlock";
import { CourseNotFound, ErrorState, Loading } from "../components/States";

export default function ResourcePage({ kind }: { kind: "cheatsheet" | "practice" }) {
  const { moduleSlug } = useParams();
  const { user, loading: authLoading } = useCourseAuth();
  const outline = useOutline();
  const access = useAccess();
  const glossary = useGlossary();
  const module = outline.data?.modules.find((m) => m.slug === moduleSlug && !m.comingSoon);
  const accessKnown = !authLoading && (!user || !access.isLoading);
  const isOpen = !!module && accessKnown && resourcesOpen(module, access.hasAccess);
  const resources = useModuleResources(module?.id, isOpen);
  const title = kind === "cheatsheet" ? "Cheat sheet" : "Extra practice";

  useDocumentMeta({
    title: module ? `${title}: ${module.title} | ${COURSE_TITLE}` : COURSE_TITLE,
    description: `${title} for a module of the Java From Zero course.`,
  });

  if (outline.isLoading || !accessKnown) return <Loading />;
  if (outline.error) return <ErrorState error={outline.error} retry={() => outline.refetch()} />;
  if (!module) return <CourseNotFound />;

  const markdown = kind === "cheatsheet" ? resources.data?.cheatsheet_md : resources.data?.practice_md;

  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="jc-noprint mb-4 text-sm text-jc-muted">
        <Link to={modulePath(module)} className="hover:text-jc-fg">
          {moduleLabel(module)}: {module.title}
        </Link>{" "}
        / {title}
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-jc-cyan">
            {moduleLabel(module)} · {title}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{module.title}</h1>
        </div>
        {kind === "cheatsheet" && isOpen && markdown && (
          <JcButton variant="ghost" className="jc-noprint" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden /> Print or save as PDF
          </JcButton>
        )}
      </div>

      <div className="mt-8">
        {!isOpen ? (
          <LockedPanel kind="resource" teaser={`The ${title.toLowerCase()} for every module comes with the full course.`} />
        ) : resources.isLoading ? (
          <Loading />
        ) : resources.error ? (
          <ErrorState error={resources.error} retry={() => resources.refetch()} />
        ) : !markdown ? (
          <p className="text-jc-muted">This module doesn't have a {title.toLowerCase()} yet.</p>
        ) : (
          <GlossaryProvider glossary={glossary.data ?? {}}>
            <LessonMarkdown markdown={markdown} className={kind === "cheatsheet" ? "max-w-none" : undefined} />
          </GlossaryProvider>
        )}
      </div>
    </div>
  );
}
