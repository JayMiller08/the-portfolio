// /java/terms, /java/privacy and /java/refunds (§7.4). Drafts for Jay to
// review: the [JAY TO CONFIRM] markers stay visible until he replaces them.

import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { COURSE_TITLE } from "../config";
import { LessonMarkdown } from "../reader/LessonMarkdown";
import terms from "../legal/terms.md?raw";
import privacy from "../legal/privacy.md?raw";
import refunds from "../legal/refunds.md?raw";

const PAGES = {
  terms: { title: "Terms of Use", body: terms },
  privacy: { title: "Privacy Policy", body: privacy },
  refunds: { title: "Refund Policy", body: refunds },
} as const;

export default function LegalPage({ page }: { page: keyof typeof PAGES }) {
  const { title, body } = PAGES[page];
  useDocumentMeta({ title: `${title} | ${COURSE_TITLE}`, description: `The ${COURSE_TITLE} ${title.toLowerCase()}.` });
  // The markdown starts with its own "# Title"; the page shows it as the h1.
  const [, ...rest] = body.replace(/\r\n/g, "\n").split("\n");
  return (
    <article className="mx-auto max-w-[70ch]">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <LessonMarkdown markdown={rest.join("\n")} className="mt-6" />
    </article>
  );
}
