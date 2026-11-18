// The unlock card and the locked-lesson panel (§5 locked state). A locked page
// shows only metadata and a teaser written for it, never the real content.

import { useState } from "react";
import { Lock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCourseAuth } from "../auth/CourseAuth";
import { COURSE_PRICE_LABEL } from "../config";
import { createCheckout } from "../lib/api";
import { JcButton } from "./JcButton";
import { useSignIn } from "./SignIn";

/** Starts checkout: asks a signed-out visitor to sign in first, otherwise
 *  sends them to Paystack (or refreshes access if they've already paid). */
export function useUnlock() {
  const { user } = useCourseAuth();
  const { open } = useSignIn();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const unlock = async () => {
    if (!user) {
      open(`Sign in first, then press Unlock again to go to checkout. It's ${COURSE_PRICE_LABEL} once, for the whole course.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await createCheckout();
      if (result.alreadyPaid) {
        await queryClient.invalidateQueries({ queryKey: ["jc"] });
        setBusy(false);
        return;
      }
      if (result.authorization_url) window.location.assign(result.authorization_url);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return { unlock, busy, error };
}

export function UnlockCard({ compact }: { compact?: boolean }) {
  const { unlock, busy, error } = useUnlock();

  return (
    <div className="jc-glass rounded-2xl p-5">
      {!compact && (
        <>
          <h2 className="text-lg font-bold">Unlock the whole course</h2>
          <ul className="mt-2 space-y-1 text-sm text-jc-muted">
            <li>✓ Every module as it's released, across all five levels</li>
            <li>✓ An auto-graded project per module, each one a green-ticked repo on your GitHub</li>
            <li>✓ Cheat sheets and extra practice for every module</li>
          </ul>
        </>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <JcButton variant="coral" onClick={unlock} disabled={busy}>
          {busy ? "Opening checkout…" : `Unlock for ${COURSE_PRICE_LABEL}`}
        </JcButton>
        <span className="text-sm text-jc-muted">Once-off. Paid securely with Paystack.</span>
      </div>
      {error && (
        <p className="mt-3 text-sm text-jc-bad" role="alert">
          ✗ {error}
        </p>
      )}
    </div>
  );
}

interface LockedPanelProps {
  kind: "lesson" | "project" | "resource";
  teaser: string | null;
  objectives?: string[];
}

export function LockedPanel({ kind, teaser, objectives }: LockedPanelProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-jc-line bg-jc-raised/50 p-4">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-jc-coral" aria-hidden />
        <div>
          <p className="font-semibold">This {kind} is part of the full course.</p>
          {teaser && <p className="mt-1 text-jc-muted">{teaser}</p>}
        </div>
      </div>
      {objectives && objectives.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-jc-muted">You'll learn to</h2>
          <ul className="space-y-1">
            {objectives.map((o) => (
              <li key={o}>• {o}</li>
            ))}
          </ul>
        </div>
      )}
      <UnlockCard />
    </div>
  );
}
