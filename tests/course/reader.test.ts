import { describe, expect, it } from "vitest";
import { highlightLines, parseLineSpec } from "../../src/course/lib/highlight";
import { parseMeta } from "../../src/course/reader/CodeBlock";
import { remarkGlossary } from "../../src/course/reader/glossary";
import { neighbours, nextLesson, projectStatus, firstPaidLesson, isFixture } from "../../src/course/lib/course";
import { normaliseOutput } from "../../src/course/schemas/blocks";
import type { CourseLesson, CourseProject, Outline, OutlineModule } from "../../src/course/lib/api";

describe("highlightLines", () => {
  it("returns one entry per source line, with spans balanced on every line", () => {
    const code = 'String s = "a";\n/* one\ntwo */\nint x = 1;\n';
    const lines = highlightLines(code, "java");
    expect(lines).toHaveLength(4);
    for (const line of lines) {
      expect((line.match(/<span/g) ?? []).length).toBe((line.match(/<\/span>/g) ?? []).length);
    }
    expect(lines[1]).toContain("hljs-comment");
    expect(lines[2]).toContain("hljs-comment");
  });

  it("escapes non-Java code instead of highlighting it", () => {
    expect(highlightLines("<b>&</b>", "text")).toEqual(["&lt;b&gt;&amp;&lt;/b&gt;"]);
  });
});

describe("parseLineSpec / parseMeta", () => {
  it("expands ranges", () => {
    expect([...parseLineSpec("2,4-6")]).toEqual([2, 4, 5, 6]);
    expect(parseLineSpec(undefined).size).toBe(0);
  });

  it("reads attributes and flags from a fence info string", () => {
    const { attrs, flags } = parseMeta('title="Greeter.java" highlight="2" broken');
    expect(attrs).toEqual({ title: "Greeter.java", highlight: "2" });
    expect(flags.has("broken")).toBe(true);
  });
});

describe("remarkGlossary", () => {
  it("turns [[term]] and [[shown|term]] into jc-term nodes and leaves code alone", () => {
    const tree = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "A [[compiler]] makes [[the JVM|JVM]] happy." },
            { type: "inlineCode", value: "[[not a term]]" },
          ],
        },
      ],
    };
    remarkGlossary()(tree);
    const kids = tree.children[0].children as Array<Record<string, unknown>>;
    const terms = kids.filter((k) => (k.data as { hName?: string } | undefined)?.hName === "jc-term");
    expect(terms.map((t) => (t.data as { hProperties: { term: string } }).hProperties.term)).toEqual(["compiler", "JVM"]);
    expect((terms[1].children as Array<{ value: string }>)[0].value).toBe("the JVM");
    expect(kids.at(-1)).toEqual({ type: "inlineCode", value: "[[not a term]]" });
    expect(kids.filter((k) => k.type === "text").map((k) => k.value)).toEqual(["A ", " makes ", " happy."]);
  });
});

describe("normaliseOutput", () => {
  it("ignores trailing spaces, CRLF and trailing blank lines", () => {
    expect(normaliseOutput("6  \r\n7\r\n\r\n")).toBe(normaliseOutput("6\n7"));
  });
});

const lesson = (id: string, is_preview = false): CourseLesson => ({
  id,
  module_id: id.split("-")[0],
  number: 1,
  slug: id,
  title: id,
  minutes: 5,
  is_preview,
  objectives: [],
  locked_teaser: null,
  sort_order: 0,
});

const mod = (id: string, lessons: CourseLesson[], comingSoon = false): OutlineModule => ({
  id,
  number: 1,
  slug: id,
  title: id,
  level: 1,
  summary: null,
  is_bonus: false,
  is_preview: false,
  published: !comingSoon,
  release_note: null,
  sort_order: 0,
  lessons,
  project: null,
  comingSoon,
});

const outline: Outline = {
  modules: [
    mod("m1", [lesson("m1-a", true), lesson("m1-b", true)]),
    mod("m2", [lesson("m2-a"), lesson("m2-b")]),
    mod("m3", [lesson("m3-a")], true),
  ],
  projects: [],
};

describe("course navigation", () => {
  it("finds the next unfinished lesson across modules, skipping unreleased ones", () => {
    expect(nextLesson(outline, new Set())?.lesson.id).toBe("m1-a");
    expect(nextLesson(outline, new Set(["m1-a", "m1-b"]))?.lesson.id).toBe("m2-a");
    expect(nextLesson(outline, new Set(["m1-a", "m1-b", "m2-a", "m2-b"]))).toBeNull();
  });

  it("links previous and next lessons across module boundaries", () => {
    const { prev, next } = neighbours(outline, "m1-b");
    expect(prev?.lesson.id).toBe("m1-a");
    expect(next?.lesson.id).toBe("m2-a");
    expect(neighbours(outline, "m2-b").next).toBeNull();
  });

  it("sends a new buyer to the first paid lesson", () => {
    expect(firstPaidLesson(outline)?.lesson.id).toBe("m2-a");
  });
});

describe("isFixture", () => {
  it("recognises only the platform's test module and project", () => {
    expect(["m00-fixture", "p00-fixture", "m00-fixture-l01"].every(isFixture)).toBe(true);
    expect(["m01", "m10", "p01", "p100", "b1"].some(isFixture)).toBe(false);
  });
});

describe("projectStatus", () => {
  const p = { id: "p1", is_preview: false } as CourseProject;
  it("is locked without access unless the project is a preview", () => {
    expect(projectStatus(p, false, [])).toBe("locked");
    expect(projectStatus({ ...p, is_preview: true }, false, [])).toBe("not-started");
  });
  it("maps submissions to chips", () => {
    const sub = (status: "passing" | "failing" | "error") => [
      { project_id: "p1", repo_full_name: "a/b", status, checked_at: "", details: null },
    ];
    expect(projectStatus(p, true, sub("passing"))).toBe("passing");
    expect(projectStatus(p, true, sub("failing"))).toBe("failing");
    expect(projectStatus(p, true, sub("error"))).toBe("failing");
  });
});
