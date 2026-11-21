// Java From Zero: RLS test (JAVA_COURSE_SPEC.md §4, "RLS test").
//
// Runs against the REAL Supabase project. It seeds its own throwaway module,
// lessons, project and users (all prefixed zz-rls / rls-test), checks what each
// kind of visitor can read and write, then deletes everything it created, even
// when a check fails.
//
// Usage: npm run test:rls
// Needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (.env, the publishable
// sb_publishable_ key) and SUPABASE_SERVICE_ROLE_KEY (.env.local, gitignored,
// the sb_secret_ key; the variable keeps its old name).

import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";

for (const file of [".env", ".env.local"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}
const URL = process.env.VITE_SUPABASE_URL;
const ANON = process.env.VITE_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !ANON || !SERVICE) {
  console.error("Missing VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(2);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL, SERVICE, opts);
const anon = createClient(URL, ANON, opts);

const RUN = randomBytes(3).toString("hex");
const MODULE = `zz-rls-${RUN}`;
const PREVIEW_LESSON = `${MODULE}-l1`;
const LOCKED_LESSON = `${MODULE}-l2`;
const PROJECT = `${MODULE}-p`;

let failures = 0;
const check = (name, condition, detail = "") => {
  if (!condition) failures++;
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail && !condition ? `  (${detail})` : ""}`);
};
const must = async (label, promise) => {
  const { data, error } = await promise;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
};

const createdUsers = [];
async function makeUser(label) {
  const email = `rls-test-${RUN}-${label}@example.com`;
  const password = randomBytes(18).toString("base64url");
  const user = await must(`create ${label} user`, service.auth.admin.createUser({ email, password, email_confirm: true }));
  createdUsers.push(user.user.id);
  const client = createClient(URL, ANON, opts);
  await must(`sign in ${label}`, client.auth.signInWithPassword({ email, password }));
  return { id: user.user.id, email, client };
}

const contentRows = async (client, lessonId) => {
  const { data, error } = await client.from("jc_lesson_content").select("lesson_id").eq("lesson_id", lessonId);
  return error ? -1 : data.length;
};

async function seed() {
  await must("seed module", service.from("jc_modules").insert({
    id: MODULE, number: 999, slug: MODULE, title: "RLS test module", level: 1,
    is_preview: false, published: true, sort_order: 9999,
  }));
  await must("seed lessons", service.from("jc_lessons").insert([
    { id: PREVIEW_LESSON, module_id: MODULE, number: 1, slug: "preview", title: "Preview", minutes: 1, is_preview: true, published: true },
    { id: LOCKED_LESSON, module_id: MODULE, number: 2, slug: "locked", title: "Locked", minutes: 1, is_preview: false, published: true },
  ]));
  await must("seed content", service.from("jc_lesson_content").insert([
    { lesson_id: PREVIEW_LESSON, body_md: "preview body", content_hash: "x" },
    { lesson_id: LOCKED_LESSON, body_md: "locked body", content_hash: "y" },
  ]));
  await must("seed project", service.from("jc_projects").insert({
    id: PROJECT, module_id: MODULE, slug: PROJECT, title: "RLS project", minutes: 1,
    template_repo: "rls-test/rls-template", is_preview: false, published: true,
  }));
  await must("seed project content", service.from("jc_project_content").insert({ project_id: PROJECT, brief_md: "b", hints_md: "h" }));
  await must("seed solution", service.from("jc_project_solutions").insert({ project_id: PROJECT, solution_md: "s" }));
}

async function cleanup() {
  await service.from("jc_comps").delete().like("email", `rls-test-${RUN}-%`);
  for (const id of createdUsers) {
    await service.from("jc_submissions").delete().eq("user_id", id);
    await service.from("jc_purchases").delete().eq("user_id", id);
    await service.auth.admin.deleteUser(id);
  }
  await service.from("jc_project_solutions").delete().eq("project_id", PROJECT);
  await service.from("jc_project_content").delete().eq("project_id", PROJECT);
  await service.from("jc_projects").delete().eq("id", PROJECT);
  await service.from("jc_lesson_content").delete().in("lesson_id", [PREVIEW_LESSON, LOCKED_LESSON]);
  await service.from("jc_lessons").delete().eq("module_id", MODULE);
  await service.from("jc_modules").delete().eq("id", MODULE);
}

try {
  await seed();

  console.log("\n— anonymous visitor (anon key)");
  check("cannot read non-preview lesson content", (await contentRows(anon, LOCKED_LESSON)) === 0);
  check("can read preview lesson content", (await contentRows(anon, PREVIEW_LESSON)) === 1);
  const { data: anonPurchases } = await anon.from("jc_purchases").select("id");
  check("cannot see any purchases", (anonPurchases ?? []).length === 0);

  console.log("\n— signed-in, unpaid user");
  const unpaid = await makeUser("unpaid");
  check("cannot read non-preview lesson content", (await contentRows(unpaid.client, LOCKED_LESSON)) === 0);
  check("can read preview lesson content", (await contentRows(unpaid.client, PREVIEW_LESSON)) === 1);
  const { error: buyError } = await unpaid.client.from("jc_purchases").insert({
    user_id: unpaid.id, amount_cents: 14900, currency: "ZAR", paystack_reference: `jfz_rls_${randomUUID()}`, status: "paid",
  });
  check("cannot insert a purchase (no self-granted access)", !!buyError, "insert succeeded");
  const { data: profile } = await service.from("jc_profiles").select("user_id").eq("user_id", unpaid.id).maybeSingle();
  check("sign-up trigger created a profile", !!profile);
  const { error: ghError } = await unpaid.client.from("jc_profiles").update({ github_username: "someone-else" }).eq("user_id", unpaid.id);
  check("cannot change own github_username", !!ghError, "update succeeded");
  const { error: nameError } = await unpaid.client.from("jc_profiles").update({ display_name: "Test" }).eq("user_id", unpaid.id);
  check("can change own display_name", !nameError, nameError?.message);
  const { error: progressError } = await unpaid.client.from("jc_lesson_progress").insert({ user_id: unpaid.id, lesson_id: PREVIEW_LESSON });
  check("can save own progress", !progressError, progressError?.message);
  const { error: otherProgress } = await unpaid.client.from("jc_lesson_progress").insert({ user_id: randomUUID(), lesson_id: PREVIEW_LESSON });
  check("cannot save progress for someone else", !!otherProgress, "insert succeeded");

  console.log("\n— signed-in, paid user (access granted with the service role)");
  const paid = await makeUser("paid");
  await must("grant access", service.from("jc_purchases").insert({
    user_id: paid.id, amount_cents: 14900, currency: "ZAR", paystack_reference: `jfz_rls_${randomUUID()}`, status: "paid", paid_at: new Date().toISOString(),
  }));
  check("can read non-preview lesson content", (await contentRows(paid.client, LOCKED_LESSON)) === 1);
  const { data: brief } = await paid.client.from("jc_project_content").select("project_id").eq("project_id", PROJECT);
  check("can read the paid project brief", (brief ?? []).length === 1);
  const solutionRows = async () => {
    const { data } = await paid.client.from("jc_project_solutions").select("project_id").eq("project_id", PROJECT);
    return (data ?? []).length;
  };
  check("cannot read the solution before passing", (await solutionRows()) === 0);
  await must("record passing submission", service.from("jc_submissions").insert({
    user_id: paid.id, project_id: PROJECT, repo_full_name: "rls-test/repo", status: "passing",
  }));
  check("can read the solution once passing", (await solutionRows()) === 1);
  check("unpaid user still cannot read locked content", (await contentRows(unpaid.client, LOCKED_LESSON)) === 0);

  console.log("\n— comps (free access granted with the service role)");
  const comp = await makeUser("comp");
  const reviewer = await makeUser("reviewer");
  await must("grant comps", service.from("jc_comps").insert([
    { email: comp.email, reason: "rls test", can_review: false },
    { email: reviewer.email, reason: "rls test", can_review: true },
  ]));
  const solutionsFor = async (client) => {
    const { data } = await client.from("jc_project_solutions").select("project_id").eq("project_id", PROJECT);
    return (data ?? []).length;
  };
  check("a comp can read non-preview lesson content", (await contentRows(comp.client, LOCKED_LESSON)) === 1);
  check("a plain comp cannot read a solution before passing", (await solutionsFor(comp.client)) === 0);
  check("a reviewer comp can read a solution without passing", (await solutionsFor(reviewer.client)) === 1);
  const { data: compIsReviewer } = await comp.client.rpc("is_course_reviewer");
  const { data: reviewerIsReviewer } = await reviewer.client.rpc("is_course_reviewer");
  check("is_course_reviewer answers for the caller only", compIsReviewer === false && reviewerIsReviewer === true);
  const { error: anonReviewerError } = await anon.rpc("is_course_reviewer");
  check("signed-out visitors cannot call is_course_reviewer", !!anonReviewerError, "call succeeded");

  const { data: stats, error: statsError } = await paid.client.from("jc_stats_overview").select("*");
  check("ops views are hidden from learners", !!statsError || (stats ?? []).length === 0);
} catch (err) {
  failures++;
  console.error("\nERROR", err.message);
} finally {
  await cleanup();
  const { data: leftover } = await service.from("jc_modules").select("id").like("id", "zz-rls-%");
  console.log(`\nCleanup: ${(leftover ?? []).length === 0 ? "all test rows and users removed" : "LEFTOVER rows: " + leftover.map((r) => r.id).join(", ")}`);
}

console.log(failures === 0 ? "\nRLS test passed." : `\nRLS test FAILED: ${failures} check(s).`);
process.exit(failures === 0 ? 0 : 1);
