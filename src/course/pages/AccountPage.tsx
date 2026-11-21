// /java/account: purchase status, GitHub link, sign out (§5).

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useCourseAuth } from "../auth/CourseAuth";
import { CONTACT_EMAIL, COURSE_TITLE } from "../config";
import { useAccess, useProfile, usePurchase } from "../data/hooks";
import { GitHubMark } from "../components/GitHubMark";
import { JcButton } from "../components/JcButton";
import { useSignIn } from "../components/SignIn";
import { UnlockCard } from "../components/Unlock";
import { Loading } from "../components/States";

export default function AccountPage() {
  useDocumentMeta({ title: `Account | ${COURSE_TITLE}`, description: "Your Java From Zero account." });
  const { user, loading, githubLinked, linkGitHub, signOut } = useCourseAuth();
  const { open } = useSignIn();
  const navigate = useNavigate();
  const purchase = usePurchase();
  const access = useAccess();
  const profile = useProfile();
  const [linkError, setLinkError] = useState("");

  if (loading) return <Loading />;
  if (!user) {
    return (
      <div className="jc-glass mx-auto max-w-lg rounded-3xl p-8 text-center">
        <h1 className="text-2xl font-bold">You're not signed in</h1>
        <JcButton className="mt-4" onClick={() => open()}>
          Sign in
        </JcButton>
      </div>
    );
  }

  const github = user.identities?.find((i) => i.provider === "github");
  const githubName =
    (github?.identity_data?.user_name as string | undefined) ?? profile.data?.github_username ?? null;
  // Access can come from a purchase or a comp (free access), so ask the same
  // database function the paywall uses; the purchase only supplies the date.
  const paid = access.hasAccess;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Account</h1>

      <section className="jc-glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-jc-muted">Signed in as</h2>
        <p className="mt-1 break-all font-medium">{user.email ?? githubName ?? "Unknown"}</p>
      </section>

      <section className="jc-glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-jc-muted">Course access</h2>
        {purchase.isLoading || access.isLoading ? (
          <p className="mt-1 text-jc-muted">Checking…</p>
        ) : paid ? (
          <p className="mt-1 text-jc-ok">
            ✓ Full course unlocked
            {purchase.data?.status === "paid" && purchase.data.paid_at ? (
              <span className="text-jc-muted"> since {new Date(purchase.data.paid_at).toLocaleDateString()}</span>
            ) : (
              <span className="text-jc-muted"> (free access)</span>
            )}
          </p>
        ) : (
          <>
            <p className="mt-1">Free preview only.</p>
            {purchase.data?.status === "pending" && (
              <p className="mt-1 text-sm text-jc-muted">
                A checkout was started but not finished. If you paid and this still says preview, email {CONTACT_EMAIL}.
              </p>
            )}
            <div className="mt-4">
              <UnlockCard compact />
            </div>
          </>
        )}
      </section>

      <section className="jc-glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-jc-muted">GitHub</h2>
        {githubLinked ? (
          <p className="mt-1 flex items-center gap-2">
            <GitHubMark className="h-4 w-4" /> Linked{githubName ? `: @${githubName}` : ""}
          </p>
        ) : (
          <>
            <p className="mt-1">Link GitHub so we can check your projects.</p>
            <JcButton
              variant="ghost"
              className="mt-3"
              onClick={() => linkGitHub().catch((e) => setLinkError((e as Error).message))}
            >
              <GitHubMark className="h-4 w-4" /> Link GitHub
            </JcButton>
            {linkError && (
              <p className="mt-2 text-sm text-jc-bad" role="alert">
                ✗ {linkError}
              </p>
            )}
          </>
        )}
      </section>

      <JcButton
        variant="ghost"
        onClick={async () => {
          await signOut();
          navigate("/java/learn");
        }}
      >
        <LogOut className="h-4 w-4" aria-hidden /> Sign out
      </JcButton>
    </div>
  );
}
