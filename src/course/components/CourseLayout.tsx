// Frame for every /java page: dark theme root, header, the progress-import
// banner after sign-in (§6.5), and a footer.

import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Coffee, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCourseAuth } from "../auth/CourseAuth";
import { CONTACT_EMAIL, COURSE_TITLE } from "../config";
import { importLocalProgress } from "../lib/api";
import { clearLocal, hasLocalProgress, readLocal } from "../lib/localProgress";
import { JcButton } from "./JcButton";
import { CheckoutProvider } from "./CheckoutWhatsApp";
import { SignInProvider, useSignIn } from "./SignIn";

function Header() {
  const { user, loading } = useCourseAuth();
  const { open } = useSignIn();
  const navClass = ({ isActive }: { isActive: boolean }) =>
    cn("inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-jc-raised", isActive && "text-jc-cyan");

  return (
    <header className="jc-noprint sticky top-0 z-40 border-b border-jc-line bg-jc-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        <Link to="/java" className="flex items-center gap-2 font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-jc-cyan/15 text-jc-cyan">
            <Coffee className="h-4 w-4" aria-hidden />
          </span>
          <span>
            {COURSE_TITLE}
            <span className="ml-1 font-mono text-jc-coral" aria-hidden>
              _
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Course">
          <NavLink to="/java/learn" end className={navClass}>
            Learn
          </NavLink>
          {!loading &&
            (user ? (
              <NavLink to="/java/account" className={navClass} aria-label="Account">
                <UserRound className="h-4 w-4 sm:mr-1.5" aria-hidden />
                <span className="hidden sm:inline">Account</span>
              </NavLink>
            ) : (
              <JcButton variant="ghost" className="min-h-10" onClick={() => open()}>
                Sign in
              </JcButton>
            ))}
        </nav>
      </div>
    </header>
  );
}

/** After signing in, offers to copy progress saved in this browser. */
function ImportBanner() {
  const { user } = useCourseAuth();
  const queryClient = useQueryClient();
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!user || dismissed || !hasLocalProgress()) return null;

  const importNow = async () => {
    setBusy(true);
    const local = readLocal();
    try {
      await importLocalProgress(user.id, local);
      clearLocal();
      await queryClient.invalidateQueries({ queryKey: ["jc"] });
      setDismissed(true);
    } catch (e) {
      console.warn("[course] import failed:", e);
      setBusy(false);
    }
  };

  return (
    <div className="jc-noprint border-b border-jc-line bg-jc-cyan/10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm">
        <span>You did some lessons before signing in. Add that progress to your account?</span>
        <span className="flex gap-2">
          <JcButton className="min-h-9" onClick={importNow} disabled={busy}>
            {busy ? "Adding…" : "Add it"}
          </JcButton>
          <JcButton
            variant="ghost"
            className="min-h-9"
            onClick={() => {
              clearLocal();
              setDismissed(true);
            }}
          >
            No thanks
          </JcButton>
        </span>
      </div>
    </div>
  );
}

export function CourseLayout() {
  return (
    <SignInProvider>
      <CheckoutProvider>
      <div className="jc-root font-sans antialiased">
        <a href="#jc-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-jc-cyan focus:px-3 focus:py-2 focus:text-jc-bg">
          Skip to content
        </a>
        <Header />
        <ImportBanner />
        <main id="jc-main" className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:pt-10">
          <Outlet />
        </main>
        <footer className="jc-noprint border-t border-jc-line">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-jc-muted">
            <span>
              {COURSE_TITLE} by{" "}
              <Link to="/" className="underline underline-offset-4 hover:text-jc-fg">
                Jay Mthethwa
              </Link>
            </span>
            <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link to="/java/terms" className="hover:text-jc-fg">
                Terms
              </Link>
              <Link to="/java/privacy" className="hover:text-jc-fg">
                Privacy
              </Link>
              <Link to="/java/refunds" className="hover:text-jc-fg">
                Refunds
              </Link>
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4 hover:text-jc-fg">
                {CONTACT_EMAIL}
              </a>
            </nav>
          </div>
        </footer>
      </div>
      </CheckoutProvider>
    </SignInProvider>
  );
}
