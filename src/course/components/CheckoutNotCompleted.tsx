// The popup for a buyer who comes back from Paystack without paying: by
// Paystack's "Cancel payment" link or the browser's back button. It checks with
// Paystack first, so someone who did pay (and pressed back on the success
// screen) goes to the payment confirmation instead. Otherwise it says the order
// wasn't completed and takes them to the course home after a short countdown.

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CONTACT_EMAIL, COURSE_BASE, COURSE_TITLE } from "../config";
import { verifyPayment } from "../lib/api";
import { JcButton } from "./JcButton";

const REDIRECT_SECONDS = 8;

export function CheckoutNotCompleted({ reference, onDone }: { reference: string; onDone?: () => void }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"checking" | "unpaid">("checking");
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  // A ref, so a parent re-render (a new onDone) doesn't restart the countdown.
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let stale = false;
    (reference ? verifyPayment(reference) : Promise.reject(new Error("no reference")))
      .then((r) => r.status === "paid")
      .catch(() => false)
      .then((paid) => {
        if (stale) return;
        if (!paid) return setPhase("unpaid");
        done.current?.();
        navigate(`${COURSE_BASE}/checkout/callback?reference=${encodeURIComponent(reference)}`, { replace: true });
      });
    return () => {
      stale = true;
    };
  }, [reference, navigate]);

  const goHome = useCallback(() => {
    done.current?.();
    const here = window.location.pathname.replace(/\/+$/, "");
    if (here === COURSE_BASE) return;
    // Leaving the callback page replaces it, so Back doesn't land on it again.
    navigate(COURSE_BASE, { replace: here.startsWith(`${COURSE_BASE}/checkout/`) });
    window.scrollTo(0, 0);
  }, [navigate]);

  useEffect(() => {
    if (phase !== "unpaid") return;
    if (secondsLeft <= 0) {
      goHome();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, secondsLeft, goHome]);

  return (
    <Dialog open onOpenChange={(open) => !open && phase === "unpaid" && goHome()}>
      <DialogContent className="jc-portal max-w-md rounded-2xl border-jc-line bg-jc-surface text-jc-fg [&>button.absolute]:text-jc-fg">
        {phase === "checking" ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-jc-cyan" aria-hidden />
            <DialogTitle className="text-lg">Checking your order…</DialogTitle>
            <DialogDescription className="text-jc-muted">One moment while we check with Paystack.</DialogDescription>
          </div>
        ) : (
          <>
            <DialogHeader>
              <CircleAlert className="mb-1 h-9 w-9 text-jc-coral" aria-hidden />
              <DialogTitle className="text-xl">Your order wasn't completed</DialogTitle>
              <DialogDescription className="text-jc-muted">
                The payment wasn't finished, so {COURSE_TITLE} is still locked. You can unlock it any time from the course
                home.
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-jc-muted">
              Paid already? Don't pay again: it can take a few minutes to come through. If the course is still locked after
              that, email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-jc-cyan underline underline-offset-4">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
            <div className="grid gap-2">
              <JcButton onClick={goHome}>Go to the course home</JcButton>
              <p className="text-center text-xs text-jc-muted">
                Taking you there in <span aria-hidden>{secondsLeft}s</span>
                <span className="sr-only">a few seconds</span>
              </p>
              <div className="h-1 overflow-hidden rounded-full bg-jc-raised" aria-hidden>
                <div
                  className="h-full rounded-full bg-jc-cyan transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
                  style={{ width: `${(secondsLeft / REDIRECT_SECONDS) * 100}%` }}
                />
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
