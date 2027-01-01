export const UGC_CONTACT_EMAIL = "realjaycoding@gmail.com";

export const PAID_AD_USAGE_RATE = 0.3;
export const RAW_FOOTAGE_FEE_USD = 100;

export type UgcPackageId = "pilot1" | "pack3" | "growth" | "scale";

export interface UgcPackage {
  id: UgcPackageId;
  name: string;
  shortLabel: string;
  tagline: string;
  basePriceUsd: number;
  billingCycle: "one-time" | "monthly";
  featured?: boolean;
  includesPaidAdUsage: boolean;
  includesRawFootage: boolean;
  turnaround: string;
  deliverables: string[];
}

export const UGC_PACKAGES: UgcPackage[] = [
  {
    id: "pilot1",
    name: "Single Ad Test",
    shortLabel: "Single Ad ($250)",
    tagline:
      "Low-risk starter to test developer-led creative on paid social or organic launch.",
    basePriceUsd: 250,
    billingCycle: "one-time",
    includesPaidAdUsage: false,
    includesRawFootage: false,
    turnaround: "72 hours from product access",
    deliverables: [
      "1x 30–45s vertical video (9:16, 1080p/4K)",
      "2 hook variations (first 3 seconds)",
      "Real product walkthrough + screen capture",
      "Clean burned-in captions + 1 revision round",
    ],
  },
  {
    id: "pack3",
    name: "3-Video Hook Pack",
    shortLabel: "3-Video Pack ($600)",
    tagline:
      "Most popular for Meta & TikTok creative testing across three distinct buyer angles.",
    basePriceUsd: 600,
    billingCycle: "one-time",
    featured: true,
    includesPaidAdUsage: false,
    includesRawFootage: false,
    turnaround: "5 business days",
    deliverables: [
      "3x 30–60s vertical ad concepts (3 angles)",
      "6 hook variations for rapid A/B testing",
      "Real IDE / terminal / UI demo + voiceover",
      "2 revision rounds + safe-zone ad exports",
    ],
  },
  {
    id: "growth",
    name: "Growth Retainer",
    shortLabel: "Growth ($800/mo)",
    tagline:
      "Steady monthly creative pipeline for AI tools, DevTools, and SaaS teams.",
    basePriceUsd: 800,
    billingCycle: "monthly",
    includesPaidAdUsage: false,
    includesRawFootage: false,
    turnaround: "Weekly sprint delivery",
    deliverables: [
      "4x vertical UGC videos every month",
      "8 hook variations tied to ad performance",
      "Monthly creative angle & hook review",
      "Priority 72-hour turnaround per batch",
    ],
  },
  {
    id: "scale",
    name: "Scale Retainer",
    shortLabel: "Scale ($1,400/mo)",
    tagline:
      "High-velocity paid-social creative engine with usage rights & raw footage built in.",
    basePriceUsd: 1400,
    billingCycle: "monthly",
    includesPaidAdUsage: true,
    includesRawFootage: true,
    turnaround: "Weekly sprint delivery",
    deliverables: [
      "8x vertical UGC videos every month",
      "12 hook variations + winning-hook iterations",
      "90-day Paid Ad Usage Rights included",
      "Raw 4K footage & clean audio stems included",
    ],
  },
];

export interface UgcSpecSlot {
  id: string;
  category: string;
  title: string;
  angle: string;
  hookScript: string;
  format: string;
  /** Populate with a hosted TikTok, Loom, or MP4 URL once published. */
  videoUrl: string | null;
}

export const UGC_SPEC_SLOTS: UgcSpecSlot[] = [
  {
    id: "spec-ai-ide",
    category: "AI DevTool / IDE",
    title: "Live Refactor Demo",
    angle: "Pain point -> Live terminal/IDE solve -> Time-saved proof",
    hookScript:
      "“Stop copying stack traces across three chat tabs—watch this refactor an entire API route in 18 seconds.”",
    format: "35s facecam + split-screen IDE recording",
    videoUrl: null,
  },
  {
    id: "spec-workflow",
    category: "AI Automation / SaaS",
    title: "Missed-Lead Webhook Fix",
    angle: "Revenue leak -> 3-step live demo -> Booking confirmation",
    hookScript:
      "“Service teams lose almost half their inbound leads after 6 PM. Here is the 60-second AI workflow that books them automatically.”",
    format: "45s screen walkthrough + live demo proof",
    videoUrl: null,
  },
  {
    id: "spec-benchmark",
    category: "SaaS / Developer API",
    title: "Skeptical Builder Benchmark",
    angle: "Honest developer skepticism -> Side-by-side test -> Clear CTA",
    hookScript:
      "“I tested four AI tools on a real production repo so you don't burn $40/mo on hype. Only one survived.”",
    format: "40s talking-head authority + benchmark cards",
    videoUrl: null,
  },
];

export interface QuoteInput {
  packageId: UgcPackageId;
  paidAdUsage: boolean;
  rawFootage: boolean;
}

export interface QuoteBreakdown {
  pkg: UgcPackage;
  basePriceUsd: number;
  paidAdUsageFeeUsd: number;
  rawFootageFeeUsd: number;
  totalUsd: number;
  isMonthly: boolean;
  effectivePaidAdUsage: boolean;
  effectiveRawFootage: boolean;
}

export function getUgcPackage(packageId: UgcPackageId): UgcPackage {
  const found = UGC_PACKAGES.find((item) => item.id === packageId);
  if (!found) {
    throw new Error(`Unknown UGC package ID: ${packageId}`);
  }
  return found;
}

export function calculateUgcQuote({
  packageId,
  paidAdUsage,
  rawFootage,
}: QuoteInput): QuoteBreakdown {
  const pkg = getUgcPackage(packageId);
  const effectivePaidAdUsage = pkg.includesPaidAdUsage || paidAdUsage;
  const effectiveRawFootage = pkg.includesRawFootage || rawFootage;

  const paidAdUsageFeeUsd =
    !pkg.includesPaidAdUsage && paidAdUsage
      ? Math.round(pkg.basePriceUsd * PAID_AD_USAGE_RATE)
      : 0;

  const rawFootageFeeUsd =
    !pkg.includesRawFootage && rawFootage ? RAW_FOOTAGE_FEE_USD : 0;

  return {
    pkg,
    basePriceUsd: pkg.basePriceUsd,
    paidAdUsageFeeUsd,
    rawFootageFeeUsd,
    totalUsd: pkg.basePriceUsd + paidAdUsageFeeUsd + rawFootageFeeUsd,
    isMonthly: pkg.billingCycle === "monthly",
    effectivePaidAdUsage,
    effectiveRawFootage,
  };
}

export function formatUsd(amount: number, isMonthly = false): string {
  const formatted = `$${amount.toLocaleString("en-US")}`;
  return isMonthly ? `${formatted}/mo` : formatted;
}

export function buildUgcMailtoHref(
  quote: QuoteBreakdown,
  brandUrl = "",
): string {
  const totalText = formatUsd(quote.totalUsd, quote.isMonthly);
  const subject = `UGC Inquiry: ${quote.pkg.name} (${totalText})`;

  const lines = [
    "Hi Jay,",
    "",
    `We'd like to book or discuss the ${quote.pkg.name} package.`,
    "",
    `Selected Package: ${quote.pkg.name} (${formatUsd(quote.basePriceUsd, quote.isMonthly)})`,
    `90-Day Paid Ad Usage Rights: ${
      quote.pkg.includesPaidAdUsage
        ? "Included"
        : quote.effectivePaidAdUsage
          ? `Yes (+$${quote.paidAdUsageFeeUsd})`
          : "No"
    }`,
    `Raw 4K Footage & Audio Stems: ${
      quote.pkg.includesRawFootage
        ? "Included"
        : quote.effectiveRawFootage
          ? `Yes (+$${quote.rawFootageFeeUsd})`
          : "No"
    }`,
    `Estimated Total: ${totalText}`,
  ];

  const trimmedBrand = brandUrl.trim();
  if (trimmedBrand) {
    lines.push(`Product / Brand URL: ${trimmedBrand}`);
  }

  lines.push(
    "",
    "Target timeline & campaign notes:",
    "- ",
  );

  return `mailto:${UGC_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
