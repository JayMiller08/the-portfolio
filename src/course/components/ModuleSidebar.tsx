// Module navigation beside a lesson (§6.3): lesson ticks, project and
// resources. A sidebar on wide screens and a drawer on phones.

import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, Circle, FileText, FolderGit2, Lock, Menu, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { OutlineModule } from "../lib/api";
import { lessonOpen, lessonPath, moduleLabel, modulePath, projectPath } from "../lib/course";

interface Props {
  module: OutlineModule;
  currentLessonId?: string;
  completed: Set<string>;
  hasAccess: boolean;
}

function Contents({ module, currentLessonId, completed, hasAccess, onNavigate }: Props & { onNavigate?: () => void }) {
  const done = module.lessons.filter((l) => completed.has(l.id)).length;
  return (
    <nav aria-label={`${moduleLabel(module)} contents`} className="text-sm">
      <Link to={modulePath(module)} onClick={onNavigate} className="block rounded-lg p-2 hover:bg-jc-raised">
        <div className="text-xs font-semibold uppercase tracking-wider text-jc-cyan">{moduleLabel(module)}</div>
        <div className="font-semibold leading-snug">{module.title}</div>
        <div className="mt-1 text-xs text-jc-muted">
          {done} of {module.lessons.length} lessons done
        </div>
      </Link>
      <ol className="mt-2 space-y-0.5">
        {module.lessons.map((lesson) => {
          const isDone = completed.has(lesson.id);
          const open = lessonOpen(lesson, hasAccess);
          const current = lesson.id === currentLessonId;
          return (
            <li key={lesson.id}>
              <Link
                to={lessonPath(module, lesson)}
                onClick={onNavigate}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-start gap-2 rounded-lg px-2 py-2 hover:bg-jc-raised",
                  current && "bg-jc-raised text-white",
                )}
              >
                {isDone ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jc-ok" aria-label="Done" />
                ) : open ? (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-jc-muted" aria-label="Not done" />
                ) : (
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-jc-muted" aria-label="Locked" />
                )}
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="text-jc-muted">{module.number}.{lesson.number}</span> {lesson.title}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 space-y-0.5 border-t border-jc-line pt-3">
        {module.project && (
          <Link to={projectPath(module.project)} onClick={onNavigate} className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-jc-raised">
            <FolderGit2 className="h-4 w-4 text-jc-coral" aria-hidden /> Project: {module.project.title}
          </Link>
        )}
        <Link to={`${modulePath(module)}/cheatsheet`} onClick={onNavigate} className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-jc-raised">
          <FileText className="h-4 w-4 text-jc-cyan" aria-hidden /> Cheat sheet
        </Link>
        <Link to={`${modulePath(module)}/practice`} onClick={onNavigate} className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-jc-raised">
          <PenLine className="h-4 w-4 text-jc-cyan" aria-hidden /> Extra practice
        </Link>
        <Link to="/java/learn" onClick={onNavigate} className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-jc-raised">
          <BookOpen className="h-4 w-4 text-jc-muted" aria-hidden /> All modules
        </Link>
      </div>
    </nav>
  );
}

export function ModuleSidebar(props: Props) {
  return (
    <aside className="jc-noprint sticky top-20 hidden max-h-[calc(100vh-6rem)] w-72 shrink-0 overflow-y-auto pr-2 lg:block">
      <Contents {...props} />
    </aside>
  );
}

export function ModuleDrawer(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="jc-noprint inline-flex min-h-11 items-center gap-2 rounded-xl border border-jc-line px-3 text-sm font-medium hover:bg-jc-raised lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden /> Module contents
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="jc-portal w-[85vw] max-w-sm overflow-y-auto border-jc-line bg-jc-surface p-4 text-jc-fg [&>button.absolute]:text-jc-fg">
        <SheetTitle className="sr-only">Module contents</SheetTitle>
        <Contents {...props} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
