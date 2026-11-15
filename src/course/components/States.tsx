import { Link } from "react-router-dom";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { JcButton } from "./JcButton";

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="h-8 w-2/3 max-w-md animate-pulse rounded-lg bg-jc-raised" />
      <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-jc-raised" />
      <div className="h-4 w-5/6 max-w-2xl animate-pulse rounded bg-jc-raised" />
      <div className="h-40 w-full max-w-2xl animate-pulse rounded-2xl bg-jc-raised" />
    </div>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role="alert" className="max-w-xl rounded-2xl border border-jc-bad/40 bg-jc-bad/10 p-5">
      <p className="font-semibold">✗ Something went wrong loading this page.</p>
      <p className="mt-1 text-sm text-jc-muted">
        {navigator.onLine === false ? "You seem to be offline." : (error as Error)?.message ?? "Please try again."}
      </p>
      {retry && (
        <JcButton className="mt-3" onClick={retry}>
          Try again
        </JcButton>
      )}
    </div>
  );
}

export function CourseNotFound() {
  useDocumentMeta({ title: "Not found | Java From Zero", description: "This page doesn't exist." });
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="font-mono text-5xl font-bold text-jc-coral">404</p>
      <h1 className="mt-4 text-2xl font-bold">That page doesn't exist</h1>
      <p className="mt-2 text-jc-muted">
        <code className="font-mono">NullPointerException</code>: maybe the link is old, or the lesson moved.
      </p>
      <Link to="/java/learn" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-jc-cyan px-4 font-semibold text-jc-bg">
        Back to the course
      </Link>
    </div>
  );
}
