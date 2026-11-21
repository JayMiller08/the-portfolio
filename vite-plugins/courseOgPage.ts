// Writes dist/java.html after every production build: a copy of index.html
// with the Java From Zero title, description and share image, so link previews
// (WhatsApp, LinkedIn, X) show the course instead of the portfolio. vercel.json
// rewrites /java and /java/* to it. The app itself is unchanged: the same
// scripts load and React Router handles the route.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const SITE = "https://www.jaymthethwa.co.za";
const TITLE = "Java From Zero: learn Java from scratch | Jay Mthethwa";
const DESCRIPTION =
  "A Java course for South African students and beginners: short lessons, instant checks and auto-graded projects that end up on your GitHub. Module 1 is free.";
const IMAGE = `${SITE}/og/java-from-zero.png`;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Replaces the content of one meta tag (matched by name or property). */
function setMeta(html: string, attr: "name" | "property", key: string, value: string): string {
  const tag = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`);
  const replacement = `<meta ${attr}="${key}" content="${escape(value)}" />`;
  return tag.test(html) ? html.replace(tag, replacement) : html.replace("</head>", `    ${replacement}\n  </head>`);
}

export function courseOgPage(): Plugin {
  let outDir = "dist";
  return {
    name: "course-og-page",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      let html = readFileSync(join(outDir, "index.html"), "utf8");
      html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(TITLE)}</title>`);
      html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${SITE}/java" />`);
      html = setMeta(html, "name", "description", DESCRIPTION);
      html = setMeta(html, "property", "og:title", TITLE);
      html = setMeta(html, "property", "og:description", DESCRIPTION);
      html = setMeta(html, "property", "og:url", `${SITE}/java`);
      html = setMeta(html, "property", "og:image", IMAGE);
      html = setMeta(html, "property", "og:image:width", "1200");
      html = setMeta(html, "property", "og:image:height", "630");
      html = setMeta(html, "name", "twitter:title", TITLE);
      html = setMeta(html, "name", "twitter:description", DESCRIPTION);
      html = setMeta(html, "name", "twitter:image", IMAGE);
      writeFileSync(join(outDir, "java.html"), html);
    },
  };
}
