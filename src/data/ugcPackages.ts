export const UGC_CONTACT_EMAIL = "realjaycoding@gmail.com";

export const PAID_AD_USAGE_90D_RATE = 0.3;
export const PERPETUAL_BUYOUT_RATE = 1.0;
/** Incremental upgrade above 90-day paid ad usage already built into retainers. */
export const PERPETUAL_BUYOUT_UPGRADE_RATE = 0.7;
export const RAW_FOOTAGE_RATE = 0.3;
export const RAW_FOOTAGE_MIN_USD = 100;
export const WHITELISTING_MONTHLY_USD = 200;
export const ORGANIC_FEED_POST_USD = 300;

export type UgcPackageId = "pilot1" | "pack3" | "growth" | "scale";
export type PaidUsageTier = "organic" | "paid_90d" | "perpetual";

export interface UgcPackage {
  id: UgcPackageId;
  name: string;
  shortLabel: string;
  tagline: string;
  basePriceUsd: number;
  billingCycle: "one-time" | "monthly";
  featured?: boolean;
  badge?: string;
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
    badge: "Most Popular",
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
    shortLabel: "Growth ($1,100/mo)",
    tagline:
      "Steady monthly creative pipeline for AI tools, DevTools, and SaaS teams with 90-day paid-ad rights included.",
    basePriceUsd: 1100,
    billingCycle: "monthly",
    badge: "90d Ad Rights",
    includesPaidAdUsage: true,
    includesRawFootage: false,
    turnaround: "Weekly sprint delivery",
    deliverables: [
      "4x vertical UGC videos every month",
      "8 hook variations tied to ad performance",
      "90-day Paid Ad Usage Rights included",
      "Monthly angle review + priority 72-hour turnaround",
    ],
  },
  {
    id: "scale",
    name: "Scale Retainer",
    shortLabel: "Scale ($1,800/mo)",
    tagline:
      "High-velocity paid-social creative engine with 90-day ad rights & raw 4K stems built in.",
    basePriceUsd: 1800,
    billingCycle: "monthly",
    badge: "All-In Rights",
    includesPaidAdUsage: true,
    includesRawFootage: true,
    turnaround: "Weekly sprint delivery",
    deliverables: [
      "6x vertical UGC videos every month",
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
  paidUsageTier: PaidUsageTier;
  rawFootage: boolean;
  whitelisting: boolean;
  organicFeedPost: boolean;
}

export interface QuoteBreakdown {
  pkg: UgcPackage;
  basePriceUsd: number;
  effectivePaidUsageTier: PaidUsageTier;
  paidUsageFeeUsd: number;
  rawFootageFeeUsd: number;
  whitelistingFeeUsd: number;
  organicFeedPostFeeUsd: number;
  totalUsd: number;
  isMonthly: boolean;
  effectiveRawFootage: boolean;
  hasCustomAddOns: boolean;
}

export function getUgcPackage(packageId: UgcPackageId): UgcPackage {
  const found = UGC_PACKAGES.find((item) => item.id === packageId);
  if (!found) {
    throw new Error(`Unknown UGC package ID: ${packageId}`);
  }
  return found;
}

export function getPaidUsageFeeUsd(
  pkg: UgcPackage,
  tier: PaidUsageTier,
): number {
  if (tier === "organic") return 0;
  if (tier === "paid_90d") {
    return pkg.includesPaidAdUsage
      ? 0
      : Math.round(pkg.basePriceUsd * PAID_AD_USAGE_90D_RATE);
  }
  const rate = pkg.includesPaidAdUsage
    ? PERPETUAL_BUYOUT_UPGRADE_RATE
    : PERPETUAL_BUYOUT_RATE;
  return Math.round(pkg.basePriceUsd * rate);
}

export function getRawFootageFeeUsd(pkg: UgcPackage): number {
  if (pkg.includesRawFootage) return 0;
  return Math.max(
    RAW_FOOTAGE_MIN_USD,
    Math.round(pkg.basePriceUsd * RAW_FOOTAGE_RATE),
  );
}

export function calculateUgcQuote({
  packageId,
  paidUsageTier,
  rawFootage,
  whitelisting,
  organicFeedPost,
}: QuoteInput): QuoteBreakdown {
  const pkg = getUgcPackage(packageId);

  const effectivePaidUsageTier: PaidUsageTier =
    pkg.includesPaidAdUsage && paidUsageTier === "organic"
      ? "paid_90d"
      : paidUsageTier;

  const effectiveRawFootage = pkg.includesRawFootage || rawFootage;
  const paidUsageFeeUsd = getPaidUsageFeeUsd(pkg, effectivePaidUsageTier);
  const rawFootageFeeUsd = effectiveRawFootage ? getRawFootageFeeUsd(pkg) : 0;
  const whitelistingFeeUsd = whitelisting ? WHITELISTING_MONTHLY_USD : 0;
  const organicFeedPostFeeUsd = organicFeedPost ? ORGANIC_FEED_POST_USD : 0;

  const totalUsd =
    pkg.basePriceUsd +
    paidUsageFeeUsd +
    rawFootageFeeUsd +
    whitelistingFeeUsd +
    organicFeedPostFeeUsd;

  const hasCustomAddOns =
    paidUsageFeeUsd > 0 ||
    rawFootageFeeUsd > 0 ||
    whitelistingFeeUsd > 0 ||
    organicFeedPostFeeUsd > 0;

  return {
    pkg,
    basePriceUsd: pkg.basePriceUsd,
    effectivePaidUsageTier,
    paidUsageFeeUsd,
    rawFootageFeeUsd,
    whitelistingFeeUsd,
    organicFeedPostFeeUsd,
    totalUsd,
    isMonthly: pkg.billingCycle === "monthly",
    effectiveRawFootage,
    hasCustomAddOns,
  };
}

export function formatUsd(amount: number, isMonthly = false): string {
  const formatted = `$${amount.toLocaleString("en-US")}`;
  return isMonthly ? `${formatted}/mo` : formatted;
}

export function getPaidUsageLabel(
  tier: PaidUsageTier,
  includesPaidAdUsage: boolean,
  feeUsd: number,
): string {
  if (tier === "organic") return "Organic Brand Posting Only ($0)";
  if (tier === "paid_90d") {
    return includesPaidAdUsage
      ? "90-Day Paid Ad Usage (Included)"
      : `90-Day Paid Ad Usage (+$${feeUsd.toLocaleString("en-US")})`;
  }
  return `Perpetual Paid Ad Buyout (+$${feeUsd.toLocaleString("en-US")})`;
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
    `Usage Rights: ${getPaidUsageLabel(
      quote.effectivePaidUsageTier,
      quote.pkg.includesPaidAdUsage,
      quote.paidUsageFeeUsd,
    )}`,
    `Raw 4K Footage & Audio Stems: ${
      quote.pkg.includesRawFootage
        ? "Included"
        : quote.effectiveRawFootage
          ? `Yes (+$${quote.rawFootageFeeUsd.toLocaleString("en-US")})`
          : "No"
    }`,
    `TikTok Spark Ads / Whitelisting (@realjaycoding): ${
      quote.whitelistingFeeUsd > 0 ? `Yes (+$${quote.whitelistingFeeUsd}/mo)` : "No"
    }`,
    `Organic Feed Post (@realjaycoding + IG/YT Cross-Post): ${
      quote.organicFeedPostFeeUsd > 0
        ? `Yes (+$${quote.organicFeedPostFeeUsd}/${quote.isMonthly ? "mo" : "post"})`
        : "No"
    }`,
    `Estimated Total: ${totalText}`,
  ];

  const trimmedBrand = brandUrl.trim();
  if (trimmedBrand) {
    lines.push(`Product / Brand URL: ${trimmedBrand}`);
  }

  lines.push("", "Target timeline & campaign notes:", "- ");

  return `mailto:${UGC_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
