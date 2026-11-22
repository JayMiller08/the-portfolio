// /java/checkout/callback (§6.2): Paystack sends the buyer back here with
// ?reference=jfz_…. We ask the server to verify the payment (covers a slow
// webhook), then poll access for about 30 seconds. Paystack's "Cancel payment"
// also lands here, with &cancelled=1 (jc-create-checkout's cancel_action):
// that gets the "order wasn't completed" popup instead.

import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useCourseAuth } from "../auth/CourseAuth";
import { COMMUNITY_URL, CONTACT_EMAIL, COURSE_TITLE } from "../config";
import { useOutline } from "../data/hooks";
import { fetchAccess, verifyPayment } from "../lib/api";
import { forgetCheckout } from "../lib/checkoutReturn";
import { firstPaidLesson, lessonPath, moduleLabel } from "../lib/course";
import { CheckoutNotCompleted } from "../components/CheckoutNotCompleted";
import { JcButton } from "../components/JcButton";
import { useSignIn } from "../components/SignIn";
import { Loading } from "../components/States";

const POLL_MS = 3000;
const GIVE_UP_MS = 30_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Phase = "confirming" | "done" | "failed";

export default function CheckoutCallback() {
  useDocumentMeta({ title: `Confirming payment | ${COURSE_TITLE}`, description: "Confirming your course payment." });
  const [params] = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const cancelled = params.get("cancelled") === "1";
  const { user, loading } = useCourseAuth();
  const { open } = useSignIn();
  const queryClient = useQueryClient();
  const outline = useOutline();
  const [phase, setPhase] = useState<Phase>("confirming");
  const [attempt, setAttempt] = useState(0);
  const running = useRef(false);

  const confirm = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setPhase("confirming");
    const started = Date.now();
    let verified = false;
    while (Date.now() - started < GIVE_UP_MS) {
      if (reference && !verified) {
        try {
          const r = await verifyPayment(reference);
          verified = r.status === "paid";
        } catch (e) {
          console.warn("[course] verify-payment:", e);
        }
      }
      try {
        if (verified || (await fetchAccess())) {
          await queryClient.invalidateQueries({ queryKey: ["jc"] });
          setPhase("done");
          running.current = false;
          return;
        }
      } catch {
        // offline for a moment: keep trying until we give up
      }
      await sleep(POLL_MS);
    }
    setPhase("failed");
    running.current = false;
  }, [reference, queryClient]);

  // Back from Paystack either way, so the back-button check has nothing to do.
  useEffect(() => forgetCheckout(), []);

  useEffect(() => {
    if (!cancelled && !loading && user) confirm();
  }, [cancelled, loading, user, attempt, confirm]);

  if (loading) return <Loading />;

  if (cancelled) {
    return (
      <>
        <Panel>
          <h1 className="text-2xl font-bold">Back from Paystack</h1>
          <p className="mt-2 text-jc-muted">Checking your order…</p>
        </Panel>
        <CheckoutNotCompleted reference={reference} />
      </>
    );
  }

  if (!user) {
    return (
      <Panel>
        <h1 className="text-2xl font-bold">Sign in to finish up</h1>
        <p className="mt-2 text-jc-muted">
          Sign in with the same account you paid with and we'll confirm your payment.
        </p>
        <JcButton className="mt-4" onClick={() => open("Sign in with the account you paid with.")}>
          Sign in
        </JcButton>
        {reference && <Reference value={reference} />}
      </Panel>
    );
  }

  if (phase === "confirming") {
    return (
      <Panel>
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-jc-cyan" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold" aria-live="polite">
          Confirming your payment…
        </h1>
        <p className="mt-2 text-jc-muted">This usually takes a few seconds. Please keep this page open.</p>
      </Panel>
    );
  }

  if (phase === "done") {
    const target = firstPaidLesson(outline.data);
    return (
      <Panel>
        <p className="text-5xl" aria-hidden>
          🎉
        </p>
        <h1 className="mt-3 text-3xl font-extrabold" aria-live="polite">
          You're in
        </h1>
        <p className="mt-2 text-jc-muted">The whole course is unlocked on this account. Thanks for backing it.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {target ? (
            <Link
              to={lessonPath(target.module, target.lesson)}
              className="inline-flex min-h-12 items-center rounded-xl bg-jc-cyan px-5 font-semibold text-jc-bg hover:bg-[#5fe0f3]"
            >
              Continue to {moduleLabel(target.module)} →
            </Link>
          ) : null}
          <Link to="/java/learn" className="inline-flex min-h-12 items-center rounded-xl border border-jc-line px-5 font-semibold hover:bg-jc-raised">
            Go to your dashboard
          </Link>
        </div>
        {COMMUNITY_URL ? (
          <p className="mt-6 text-sm">
            <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="text-jc-cyan underline underline-offset-4">
              Join the WhatsApp community
            </a>{" "}
            to ask questions and share your wins.
          </p>
        ) : (
          <p className="mt-6 text-sm text-jc-muted">
            Your invite to the WhatsApp community goes to the number you gave before paying.
          </p>
        )}
      </Panel>
    );
  }

  return (
    <Panel>
      <h1 className="text-2xl font-bold" aria-live="polite">
        We couldn't confirm it yet
      </h1>
      <p className="mt-2 text-jc-muted">
        If you were charged, don't pay again. Payments sometimes take a few minutes to come through. Try again shortly, or
        email{" "}
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Java From Zero payment")}`} className="text-jc-cyan underline">
          {CONTACT_EMAIL}
        </a>{" "}
        with your reference and we'll sort it out.
      </p>
      {reference && <Reference value={reference} />}
      <JcButton className="mt-5" onClick={() => setAttempt((n) => n + 1)}>
        Check again
      </JcButton>
    </Panel>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="jc-glass mx-auto mt-6 max-w-lg rounded-3xl p-8 text-center">{children}</div>;
}

function Reference({ value }: { value: string }) {
  return (
    <p className="mt-4 text-sm">
      Your reference: <code className="select-all rounded-md bg-jc-raised px-2 py-1 font-mono">{value}</code>
    </p>
  );
}
