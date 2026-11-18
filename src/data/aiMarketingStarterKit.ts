/**
 * The AI & Marketing Starter Kit — a free PDF unlocked with a WhatsApp number,
 * offered on the Resources page.
 *
 * Like the First-Year CS Workbook, it's a soft gate: the file lives in
 * public/downloads, which vercel.json marks noindex, and anyone with the direct
 * URL can open it.
 *
 * The copy is taken from the kit's own cover and contents page. Keep it true to
 * the file if the kit changes (it says "Prices and rules checked 18 November
 * 2026", so a new edition will need a new description).
 */
export const AI_MARKETING_STARTER_KIT = {
  slug: "ai-marketing-starter-kit",
  title: "The AI & Marketing Starter Kit",
  description:
    "Your first practical steps with AI and digital marketing, for South African students starting out in social media marketing and UGC. 15 AI tools and what their free plans really get you, 50 fill-in prompts, and 4 templates: a content planner, strategy worksheet, AI workflow and first-client checklist.",
  tag: "Free Starter Kit",
  fileUrl: "/downloads/ai-and-marketing-starter-kit.pdf",
  fileName: "The AI and Marketing Starter Kit.pdf",
  image: "/images/ai_marketing_starter_kit_preview.png",
  noun: "starter kit",
  unlockedHint: "Download the PDF, or open it straight in your browser.",
  unlockedNote: "The planner template inside opens as your own copy in Google Sheets.",
} as const;
