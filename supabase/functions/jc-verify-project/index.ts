// Java From Zero: check a student's project repo on GitHub (§6.9 verify-project).
//
// A lightweight anti-cheat, not a bulletproof one (see docs/ops.md in the
// content repo). Checks, in order: the repo exists and is public, it belongs to
// the student, it was generated from the project's template, it has a student
// commit, the latest autograde run passed on HEAD, and the tests, workflow and
// build files match the template.

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { VERIFY_LIMIT_PER_HOUR } from "../_shared/course/config.ts";
import {
  findTamperedFiles,
  judgeLatestRun,
  parseRepoUrl,
  sameName,
  type TreeEntry,
  type WorkflowRun,
} from "../_shared/course/github.ts";
import { adminClient, githubUsernameOf, requireUser, userHasCourseAccess } from "../_shared/course/server.ts";

const GITHUB_TOKEN = Deno.env.get("GITHUB_TOKEN");

interface Check {
  name: string;
  ok: boolean;
  message: string;
}

class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "java-from-zero-verify",
    },
  });
  if (!res.ok) throw new GitHubError(res.status, `${res.status} on ${path}`);
  return (await res.json()) as T;
}

interface RepoInfo {
  full_name: string;
  private: boolean;
  default_branch: string;
  owner: { login: string };
  template_repository?: { full_name: string } | null;
}

async function headOf(owner: string, repo: string, branch: string): Promise<string> {
  const b = await gh<{ commit: { sha: string } }>(
    `/repos/${owner}/${repo}/branches/${encodeURIComponent(branch)}`,
  );
  return b.commit.sha;
}

async function treeOf(owner: string, repo: string, sha: string): Promise<TreeEntry[]> {
  const t = await gh<{ tree: TreeEntry[]; truncated: boolean }>(
    `/repos/${owner}/${repo}/git/trees/${sha}?recursive=1`,
  );
  if (t.truncated) throw new GitHubError(422, "Repository tree is too large to compare.");
  return t.tree;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405, origin);

  const admin = adminClient();
  const user = await requireUser(req, admin);
  if (!user) return jsonResponse({ error: "Please sign in to check your project." }, 401, origin);

  let projectId = "";
  let repoUrl = "";
  try {
    const payload = await req.json();
    projectId = typeof payload?.projectId === "string" ? payload.projectId.trim() : "";
    repoUrl = typeof payload?.repoUrl === "string" ? payload.repoUrl : "";
  } catch {
    // validated below
  }

  const { data: project } = await admin
    .from("jc_projects")
    .select("id, template_repo, is_preview, published, editable_test_paths, jc_modules!inner(published)")
    .eq("id", projectId)
    .maybeSingle();
  const moduleOk = (project?.jc_modules as unknown as { published: boolean } | null)?.published;
  if (!project || !project.published || !moduleOk) {
    return jsonResponse({ error: "Project not found." }, 404, origin);
  }
  if (!project.is_preview && !(await userHasCourseAccess(admin, user.id))) {
    return jsonResponse({ error: "Unlock the course to check this project." }, 403, origin);
  }

  // Rate limit: at most VERIFY_LIMIT_PER_HOUR checks per user per hour.
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("jc_verify_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= VERIFY_LIMIT_PER_HOUR) {
    return jsonResponse(
      { error: `That's ${VERIFY_LIMIT_PER_HOUR} checks in the last hour. Give it a break and try again later.` },
      429,
      origin,
    );
  }
  await admin.from("jc_verify_log").insert({ user_id: user.id, project_id: project.id });

  if (!GITHUB_TOKEN) {
    console.error("GITHUB_TOKEN is not set");
    return jsonResponse({ error: "Project checking isn't switched on yet." }, 500, origin);
  }

  const ref = parseRepoUrl(repoUrl);
  if (!ref) {
    return jsonResponse(
      { error: "That doesn't look like a GitHub repo link. Paste something like https://github.com/you/your-repo." },
      400,
      origin,
    );
  }

  // Trust the GitHub identity from Supabase Auth, which the student can't edit,
  // and keep the profile in step with it.
  const githubUsername = githubUsernameOf(user);
  if (githubUsername) {
    await admin.from("jc_profiles").upsert({ user_id: user.id, github_username: githubUsername }, { onConflict: "user_id" });
  }

  const checks: Check[] = [];
  let status: "passing" | "failing" | "error" = "passing";
  let pending: string | null = null;
  let repoFullName = `${ref.owner}/${ref.repo}`;

  try {
    // 2. Repo exists and is public. Private repos look like 404s to the token.
    let repo: RepoInfo;
    try {
      repo = await gh<RepoInfo>(`/repos/${ref.owner}/${ref.repo}`);
    } catch (err) {
      if (err instanceof GitHubError && err.status === 404) {
        return jsonResponse({ status: "failing", checks: [{ name: "Repo found", ok: false, message: "Repo not found. Is it public?" }] }, 200, origin);
      }
      throw err;
    }
    repoFullName = repo.full_name;
    if (repo.private) {
      checks.push({ name: "Repo found", ok: false, message: "Your repo is private. Make it public so the checker can see it." });
      status = "failing";
    } else {
      checks.push({ name: "Repo found", ok: true, message: "Found your public repo." });
    }

    // 3. Owner matches the student's GitHub account.
    if (githubUsername) {
      const ok = sameName(repo.owner.login, githubUsername);
      checks.push({
        name: "Your repo",
        ok,
        message: ok ? "It belongs to your GitHub account." : `This repo belongs to ${repo.owner.login}, not ${githubUsername}.`,
      });
      if (!ok) status = "failing";
    } else {
      checks.push({
        name: "Your repo",
        ok: true,
        message: "Link GitHub on your account page so we can confirm the repo is yours.",
      });
    }

    // 4. Generated from this project's template.
    const fromTemplate = sameName(repo.template_repository?.full_name, project.template_repo);
    checks.push({
      name: "Made from the template",
      ok: fromTemplate,
      message: fromTemplate
        ? "Created with Use this template."
        : "Create your repo with **Use this template**, not by copying files.",
    });
    if (!fromTemplate) status = "failing";

    // 5. At least one student commit on the default branch.
    const commits = await gh<unknown[]>(
      `/repos/${ref.owner}/${ref.repo}/commits?sha=${encodeURIComponent(repo.default_branch)}&per_page=2`,
    );
    const hasCommit = commits.length >= 2;
    checks.push({
      name: "Your commits",
      ok: hasCommit,
      message: hasCommit ? "You've pushed your own work." : "Commit and push your solution first.",
    });
    if (!hasCommit) status = "failing";

    // 6. Latest autograde run passed on the current HEAD.
    const headSha = await headOf(ref.owner, ref.repo, repo.default_branch);
    let latest: WorkflowRun | null = null;
    try {
      const runs = await gh<{ workflow_runs: WorkflowRun[] }>(
        `/repos/${ref.owner}/${ref.repo}/actions/workflows/autograde.yml/runs?branch=${encodeURIComponent(repo.default_branch)}&per_page=1`,
      );
      latest = runs.workflow_runs[0] ?? null;
    } catch (err) {
      if (!(err instanceof GitHubError && err.status === 404)) throw err;
    }
    const verdict = judgeLatestRun(latest, headSha);
    if (verdict.state === "pending" || verdict.state === "stale") {
      pending = verdict.message;
      checks.push({ name: "Autograde tests", ok: false, message: verdict.message });
    } else {
      const ok = verdict.state === "passing";
      checks.push({ name: "Autograde tests", ok, message: ok ? "All tests pass on your latest push." : verdict.message });
      if (!ok) status = "failing";
    }

    // 7. Tests, workflow and build files unchanged from the template.
    if (fromTemplate) {
      const [tOwner, tRepo] = project.template_repo.split("/");
      const template = await gh<RepoInfo>(`/repos/${tOwner}/${tRepo}`);
      const templateHead = await headOf(tOwner, tRepo, template.default_branch);
      const tampered = findTamperedFiles(
        await treeOf(ref.owner, ref.repo, headSha),
        await treeOf(tOwner, tRepo, templateHead),
        project.editable_test_paths ?? [],
      );
      const ok = tampered.length === 0;
      checks.push({
        name: "Tests untouched",
        ok,
        message: ok
          ? "Tests and workflow match the template."
          : "Looks like the tests or the workflow were changed. Restore them from the template and push again.",
      });
      if (!ok) status = "failing";
    }
  } catch (err) {
    console.error("verify-project failed", err);
    status = "error";
    checks.push({
      name: "GitHub",
      ok: false,
      message: "We couldn't reach GitHub properly just now. Try again in a minute.",
    });
  }

  // A run that is still going says nothing about pass or fail, so don't
  // overwrite an earlier result with it.
  if (pending && status !== "failing") {
    return jsonResponse({ status: "pending", message: pending, checks, repo: repoFullName }, 200, origin);
  }

  const { error: upsertError } = await admin.from("jc_submissions").upsert(
    {
      user_id: user.id,
      project_id: project.id,
      repo_full_name: repoFullName,
      status,
      checked_at: new Date().toISOString(),
      details: { checks, unverified_owner: !githubUsername },
    },
    { onConflict: "user_id,project_id" },
  );
  if (upsertError) console.error("Could not save submission", upsertError);

  return jsonResponse({ status, checks, repo: repoFullName }, 200, origin);
});
