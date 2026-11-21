import { cn } from "@/lib/utils";
import type { ProjectStatus } from "../lib/course";

const CHIPS: Record<ProjectStatus, { label: string; className: string }> = {
  locked: { label: "🔒 Locked", className: "border-jc-line text-jc-muted" },
  "not-started": { label: "Not started", className: "border-jc-line text-jc-fg" },
  failing: { label: "✗ Failing", className: "border-jc-bad/50 bg-jc-bad/10 text-jc-bad" },
  passing: { label: "Passing ✓", className: "border-jc-ok/50 bg-jc-ok/10 text-jc-ok" },
};

export function StatusChip({ status, className }: { status: ProjectStatus; className?: string }) {
  const chip = CHIPS[status];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", chip.className, className)}>
      {chip.label}
    </span>
  );
}
