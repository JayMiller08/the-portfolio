import { describe, expect, it } from "vitest";
import {
  findTamperedFiles,
  isProtectedPath,
  judgeLatestRun,
  parseRepoUrl,
  sameName,
  type TreeEntry,
} from "../../supabase/functions/_shared/course/github.ts";

describe("parseRepoUrl", () => {
  const ok = { owner: "thandi-dev", repo: "jfz-p01-kota-receipt" };

  it.each([
    "https://github.com/thandi-dev/jfz-p01-kota-receipt",
    "https://github.com/thandi-dev/jfz-p01-kota-receipt/",
    "https://github.com/thandi-dev/jfz-p01-kota-receipt.git",
    "http://github.com/thandi-dev/jfz-p01-kota-receipt",
    "https://www.github.com/thandi-dev/jfz-p01-kota-receipt",
    "github.com/thandi-dev/jfz-p01-kota-receipt",
    "thandi-dev/jfz-p01-kota-receipt",
    "  thandi-dev/jfz-p01-kota-receipt  ",
    "https://github.com/thandi-dev/jfz-p01-kota-receipt/tree/main",
    "https://github.com/thandi-dev/jfz-p01-kota-receipt?tab=readme",
  ])("accepts %s", (input) => {
    expect(parseRepoUrl(input)).toEqual(ok);
  });

  it.each([
    "",
    "thandi-dev",
    "https://github.com/thandi-dev",
    "https://gitlab.com/thandi-dev/jfz-p01-kota-receipt",
    "https://evilgithub.com/thandi-dev/repo",
    "-bad/repo",
    "owner/..",
    "owner/has spaces",
    "own er/repo",
  ])("rejects %s", (input) => {
    expect(parseRepoUrl(input)).toBeNull();
  });
});

describe("sameName", () => {
  it("is case-insensitive and false for empty values", () => {
    expect(sameName("JayMiller08", "jaymiller08")).toBe(true);
    expect(sameName("a", "b")).toBe(false);
    expect(sameName(null, "a")).toBe(false);
  });
});

describe("isProtectedPath", () => {
  it("protects tests, workflow, build files and wrapper", () => {
    for (const p of [
      "src/test/java/ReceiptTest.java",
      ".github/workflows/autograde.yml",
      "pom.xml",
      "mvnw",
      "mvnw.cmd",
      ".mvn/wrapper/maven-wrapper.properties",
      "src/main/resources/junit-platform.properties",
    ]) {
      expect(isProtectedPath(p), p).toBe(true);
    }
  });
  it("leaves student code and editable test paths alone", () => {
    expect(isProtectedPath("src/main/java/Receipt.java")).toBe(false);
    expect(isProtectedPath("README.md")).toBe(false);
    expect(isProtectedPath("src/test/java/student/MyTest.java", ["src/test/java/student/"])).toBe(false);
    expect(isProtectedPath("src/test/java/student/MyTest.java", ["src/test/java/student"])).toBe(false);
    expect(isProtectedPath("src/test/java/studentX/Sneaky.java", ["src/test/java/student"])).toBe(true);
  });
});

describe("findTamperedFiles", () => {
  const blob = (path: string, sha: string): TreeEntry => ({ path, sha, type: "blob" });
  const template = [
    blob("pom.xml", "p1"),
    blob(".github/workflows/autograde.yml", "w1"),
    blob("src/test/java/ReceiptTest.java", "t1"),
    blob("src/main/java/Receipt.java", "m1"),
    { path: "src/test/java", sha: "tree", type: "tree" },
  ];

  it("passes an untouched repo where only student code changed", () => {
    const student = template.map((e) => (e.path === "src/main/java/Receipt.java" ? { ...e, sha: "m2" } : e));
    expect(findTamperedFiles(student, template)).toEqual([]);
  });

  it("flags a changed test", () => {
    const student = template.map((e) => (e.path === "src/test/java/ReceiptTest.java" ? { ...e, sha: "t2" } : e));
    expect(findTamperedFiles(student, template)).toEqual(["src/test/java/ReceiptTest.java"]);
  });

  it("flags a deleted test and a changed workflow", () => {
    const student = template
      .filter((e) => e.path !== "src/test/java/ReceiptTest.java")
      .map((e) => (e.path === ".github/workflows/autograde.yml" ? { ...e, sha: "w2" } : e));
    expect(findTamperedFiles(student, template)).toEqual([
      ".github/workflows/autograde.yml",
      "src/test/java/ReceiptTest.java",
    ]);
  });

  it("flags an added file in a protected area, such as a config that disables tests", () => {
    const student = [...template, blob("src/test/resources/junit-platform.properties", "x")];
    expect(findTamperedFiles(student, template)).toEqual(["src/test/resources/junit-platform.properties"]);
  });

  it("allows changes inside editable test paths", () => {
    const student = [...template, blob("src/test/java/student/MyTest.java", "s1")];
    expect(findTamperedFiles(student, template, ["src/test/java/student/"])).toEqual([]);
  });
});

describe("judgeLatestRun", () => {
  const HEAD = "abc123";
  it("passes a completed, successful run on HEAD", () => {
    expect(judgeLatestRun({ status: "completed", conclusion: "success", head_sha: HEAD }, HEAD)).toEqual({
      state: "passing",
    });
  });
  it("reports a missing run", () => {
    expect(judgeLatestRun(null, HEAD).state).toBe("missing");
  });
  it("reports a run still in progress", () => {
    expect(judgeLatestRun({ status: "in_progress", conclusion: null, head_sha: HEAD }, HEAD).state).toBe("pending");
  });
  it("reports a failed run", () => {
    expect(judgeLatestRun({ status: "completed", conclusion: "failure", head_sha: HEAD }, HEAD).state).toBe("failing");
  });
  it("refuses a green run that tested an older commit", () => {
    expect(judgeLatestRun({ status: "completed", conclusion: "success", head_sha: "old" }, HEAD).state).toBe("stale");
  });
});
