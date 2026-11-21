// One sign-in dialog for the whole course, opened from anywhere with
// useSignIn().open("why"). GitHub first (§6.1), email magic link as fallback.

import { createContext, useCallback, useContext, useState, type FormEvent, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCourseAuth } from "../auth/CourseAuth";
import { GitHubMark } from "./GitHubMark";
import { JcButton } from "./JcButton";

const SignInContext = createContext<{ open: (reason?: string) => void }>({ open: () => {} });
export const useSignIn = () => useContext(SignInContext);

export function SignInProvider({ children }: { children: ReactNode }) {
  const [reason, setReason] = useState<string | null>(null);
  const open = useCallback((why?: string) => setReason(why ?? "Sign in to save your progress."), []);
  return (
    <SignInContext.Provider value={{ open }}>
      {children}
      <SignInDialog reason={reason} onClose={() => setReason(null)} />
    </SignInContext.Provider>
  );
}

function SignInDialog({ reason, onClose }: { reason: string | null; onClose: () => void }) {
  const { signInWithGitHub, signInWithEmail } = useCourseAuth();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  const github = async () => {
    try {
      await signInWithGitHub();
    } catch (e) {
      setState("error");
      setError((e as Error).message);
    }
  };

  const sendLink = async (e: FormEvent) => {
    e.preventDefault();
    setState("sending");
    try {
      await signInWithEmail(email.trim());
      setState("sent");
    } catch (err) {
      setState("error");
      setError((err as Error).message);
    }
  };

  return (
    <Dialog
      open={reason !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setState("idle");
        }
      }}
    >
      <DialogContent className="jc-portal max-w-md rounded-2xl border-jc-line bg-jc-surface text-jc-fg [&>button.absolute]:text-jc-fg">
        <DialogHeader>
          <DialogTitle className="text-xl">Sign in to Java From Zero</DialogTitle>
          <DialogDescription className="text-jc-muted">{reason}</DialogDescription>
        </DialogHeader>

        <JcButton onClick={github} className="w-full bg-white text-black hover:bg-white/90">
          <GitHubMark className="h-5 w-5" /> Continue with GitHub
        </JcButton>
        <p className="-mt-2 text-xs text-jc-muted">
          Recommended. Your GitHub username is how we check your projects.
        </p>

        <div className="flex items-center gap-3 text-xs text-jc-muted">
          <span className="h-px flex-1 bg-jc-line" /> or use email <span className="h-px flex-1 bg-jc-line" />
        </div>

        {state === "sent" ? (
          <p className="rounded-xl border border-jc-ok/40 bg-jc-ok/10 p-3 text-sm" role="status">
            ✓ Check your inbox for a sign-in link from us. It can take a minute, and it sometimes lands in spam.
          </p>
        ) : (
          <form onSubmit={sendLink} className="grid gap-2">
            <label htmlFor="jc-email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="jc-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-xl border border-jc-line bg-jc-bg px-3 text-jc-fg placeholder:text-jc-muted focus:border-jc-cyan"
              placeholder="you@example.com"
            />
            <JcButton type="submit" variant="ghost" disabled={state === "sending"}>
              <Mail className="h-4 w-4" aria-hidden /> {state === "sending" ? "Sending…" : "Email me a sign-in link"}
            </JcButton>
          </form>
        )}
        {state === "error" && (
          <p className="text-sm text-jc-bad" role="alert">
            ✗ {error || "Something went wrong. Please try again."}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
