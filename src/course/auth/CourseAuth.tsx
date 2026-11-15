// Sign-in for the course (§6.1): GitHub OAuth first, because it gives us the
// student's GitHub username for project checks; email magic link as fallback.
// Reading the preview never requires signing in.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface CourseAuthValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  githubLinked: boolean;
  signInWithGitHub: (returnTo?: string) => Promise<void>;
  signInWithEmail: (email: string, returnTo?: string) => Promise<void>;
  linkGitHub: (returnTo?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const CourseAuthContext = createContext<CourseAuthValue | null>(null);

/** Where to come back to after GitHub or the email link. Keeps the query
 *  string, so e.g. the checkout callback still has its payment reference. */
const absolute = (returnTo?: string) =>
  `${window.location.origin}${returnTo ?? window.location.pathname + window.location.search}`;

export function CourseAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<CourseAuthValue>(() => {
    const user = session?.user ?? null;
    return {
      session,
      user,
      loading,
      githubLinked: !!user?.identities?.some((i) => i.provider === "github"),
      async signInWithGitHub(returnTo) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "github",
          options: { redirectTo: absolute(returnTo) },
        });
        if (error) throw error;
      },
      async signInWithEmail(email, returnTo) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: absolute(returnTo) },
        });
        if (error) throw error;
      },
      async linkGitHub(returnTo) {
        const { error } = await supabase.auth.linkIdentity({
          provider: "github",
          options: { redirectTo: absolute(returnTo) },
        });
        if (error) throw error;
      },
      async signOut() {
        await supabase.auth.signOut();
      },
    };
  }, [session, loading]);

  return <CourseAuthContext.Provider value={value}>{children}</CourseAuthContext.Provider>;
}

export function useCourseAuth(): CourseAuthValue {
  const ctx = useContext(CourseAuthContext);
  if (!ctx) throw new Error("useCourseAuth must be used inside CourseAuthProvider");
  return ctx;
}
