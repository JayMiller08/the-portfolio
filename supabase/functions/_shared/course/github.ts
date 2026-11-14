// Pure logic for verify-project (JAVA_COURSE_SPEC.md §6.9). Network calls live
// in the function; everything that decides pass or fail lives here, where it
// can be unit-tested.

export interface RepoRef {
  owner: string;
  repo: string;
}

const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Accepts https://github.com/o/r (with or without www, .git or a trailing
 * slash, and with extra path segments such as /tree/main), plus plain "o/r".
 * Returns null for anything else.
 */
export function parseRepoUrl(input: string): RepoRef | null {
  let value = input.trim();
  if (!value) return null;

  const urlMatch = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/(.+)$/i);
  if (urlMatch) {
    value = urlMatch[1];
  } else if (/^[a-z]+:\/\//i.test(value) || value.includes("github.com")) {
    // Some other host, or a mangled GitHub URL.
    return null;
  }

  const [owner, rawRepo] = value.split(/[?#]/)[0].split("/").filter(Boolean);
  if (!owner || !rawRepo) return null;

  const repo = rawRepo.replace(/\.git$/i, "");
  if (!OWNER_RE.test(owner) || !REPO_RE.test(repo) || repo === "." || repo === "..") {
    return null;
  }
  return { owner, repo };
}

export const sameName = (a: string | null | undefined, b: string | null | undefined): boolean =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

export interface TreeEntry {
  path: string;
  type: string; // "blob" | "tree" | "commit"
  sha: string;
}

/**
 * The files a student must not change: the instructor tests (minus any
 * editable_test_paths), the workflow, the build files and the Maven wrapper.
 * Any junit-platform.properties is included too, because one placed anywhere
 * on the test classpath can switch tests off.
 */
export function isProtectedPath(path: string, editableTestPaths: string[] = []): boolean {
  if (editableTestPaths.some((editable) => path === editable || path.startsWith(editable.replace(/\/?$/, "/")))) {
    return false;
  }
  return (
    path.startsWith("src/test/") ||
    path === ".github/workflows/autograde.yml" ||
    path === "pom.xml" ||
    path === "mvnw" ||
    path === "mvnw.cmd" ||
    path.startsWith(".mvn/") ||
    path.endsWith("junit-platform.properties")
  );
}

/**
 * Compares the protected files of a student's tree with the template's.
 * Returns the paths that were changed, deleted or added. Empty means intact.
 */
export function findTamperedFiles(
  studentTree: TreeEntry[],
  templateTree: TreeEntry[],
  editableTestPaths: string[] = [],
): string[] {
  const blobs = (tree: TreeEntry[]) =>
    new Map(
      tree
        .filter((e) => e.type === "blob" && isProtectedPath(e.path, editableTestPaths))
        .map((e) => [e.path, e.sha] as const),
    );
  const student = blobs(studentTree);
  const template = blobs(templateTree);

  const tampered = new Set<string>();
  for (const [path, sha] of template) {
    if (student.get(path) !== sha) tampered.add(path); // changed or deleted
  }
  for (const path of student.keys()) {
    if (!template.has(path)) tampered.add(path); // added
  }
  return [...tampered].sort();
}

export interface WorkflowRun {
  status: string | null;
  conclusion: string | null;
  head_sha: string;
}

export type RunVerdict =
  | { state: "passing" }
  | { state: "failing"; message: string }
  | { state: "pending"; message: string }
  | { state: "missing"; message: string }
  | { state: "stale"; message: string };

/** Decides what the latest autograde run means for the current HEAD. */
export function judgeLatestRun(run: WorkflowRun | null | undefined, headSha: string): RunVerdict {
  if (!run) {
    return {
      state: "missing",
      message:
        "No autograde run found. Open the Actions tab on your repo and enable workflows, then push again.",
    };
  }
  if (run.head_sha !== headSha) {
    return {
      state: "stale",
      message: "Your latest push hasn't been tested yet. Wait for the green tick, then check again.",
    };
  }
  if (run.status !== "completed") {
    return { state: "pending", message: "Tests are still running. Try again in a minute." };
  }
  if (run.conclusion !== "success") {
    return {
      state: "failing",
      message: "The autograde tests are failing. Open the run on GitHub to see which ones.",
    };
  }
  return { state: "passing" };
}
