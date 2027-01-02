import type { StorePrice } from "@/lib/store";
import type { UgcPackageId } from "@/data/ugcPackages";

export const CHECKOUT_SUPPORT_EMAIL = "realjaycoding@gmail.com";

export type ServiceTrack = "ugc" | "automation";

export interface ServicePackage {
  slug: string;
  track: ServiceTrack;
  name: string;
  billingLabel: "Once-Off" | "50% Deposit" | "Monthly";
  /** Authoritative fallback display amount in ZAR cents; live price always comes from store_offers(). */
  defaultPriceCents: number;
  currency: "ZAR";
  /** Optional USD reference shown alongside ZAR for international UGC clients. */
  usdReference?: string;
  turnaround: string;
  badge?: string;
  summary: string;
  deliverables: string[];
}

export const SERVICE_PACKAGES: ServicePackage[] = [
  {
    slug: "ugc-single-test",
    track: "ugc",
    name: "UGC Single Ad Test",
    billingLabel: "Once-Off",
    defaultPriceCents: 450000,
    currency: "ZAR",
    usdReference: "≈ $250 USD",
    turnaround: "72 hours from product access",
    summary:
      "Low-risk first test to validate developer-led creative on paid social or organic launch.",
    deliverables: [
      "1x 30–45s vertical video (9:16, 1080p/4K)",
      "2 swappable 3-second hook variations",
      "Real product walkthrough + screen capture & captions",
      "1 round of edit revisions",
    ],
  },
  {
    slug: "ugc-pack-3-deposit",
    track: "ugc",
    name: "UGC 3-Video Hook Pack — 50% Deposit",
    billingLabel: "50% Deposit",
    defaultPriceCents: 540000,
    currency: "ZAR",
    usdReference: "≈ $300 deposit of $600 total",
    turnaround: "5 business days",
    badge: "Most Popular",
    summary:
      "50% booking deposit to lock your production slot for 3 distinct ad angles (balance due on final delivery).",
    deliverables: [
      "3x 30–60s vertical ad concepts (3 buyer angles)",
      "6 hook variations for Meta & TikTok A/B testing",
      "Real IDE / terminal / UI capture + voiceover",
      "2 revision rounds + safe-zone exports",
    ],
  },
  {
    slug: "ugc-pack-3-full",
    track: "ugc",
    name: "UGC 3-Video Hook Pack — Full Payment",
    billingLabel: "Once-Off",
    defaultPriceCents: 1080000,
    currency: "ZAR",
    usdReference: "≈ $600 USD",
    turnaround: "5 business days",
    summary:
      "Single upfront invoice for the full 3-Video Hook Pack with zero second-invoice admin.",
    deliverables: [
      "3x 30–60s vertical ad concepts (3 buyer angles)",
      "6 hook variations for rapid paid testing",
      "Clean burned-in captions + ad-safe cuts",
      "2 revision rounds included",
    ],
  },
  {
    slug: "ugc-growth-retainer",
    track: "ugc",
    name: "UGC Growth Retainer",
    billingLabel: "Monthly",
    defaultPriceCents: 1980000,
    currency: "ZAR",
    usdReference: "≈ $1,100/mo USD",
    turnaround: "Weekly sprint delivery",
    badge: "90d Ad Rights",
    summary:
      "Steady monthly creative pipeline for AI tools, DevTools, and SaaS teams with 90-day paid-ad usage built in.",
    deliverables: [
      "4x vertical UGC videos every month",
      "8 hook variations tied to ad performance",
      "90-day Paid Ad Usage Rights included",
      "Monthly angle review + priority 72-hour turnaround",
    ],
  },
  {
    slug: "ugc-scale-retainer",
    track: "ugc",
    name: "UGC Scale Retainer (All-In Rights)",
    billingLabel: "Monthly",
    defaultPriceCents: 3240000,
    currency: "ZAR",
    usdReference: "≈ $1,800/mo USD",
    turnaround: "Weekly sprint delivery",
    badge: "All-In Rights",
    summary:
      "High-velocity paid-social creative engine with 90-day paid-ad rights & raw 4K footage built in.",
    deliverables: [
      "6x vertical UGC videos + 12 hook variations/month",
      "90-day Paid Ad Usage Rights included",
      "Raw 4K camera + screen-capture stems included",
      "Weekly sprint drops with winning-hook iterations",
    ],
  },
  {
    slug: "wa-ai-pilot-deposit",
    track: "automation",
    name: "WhatsApp AI Pilot — 50% Setup Deposit",
    billingLabel: "50% Deposit",
    defaultPriceCents: 450000,
    currency: "ZAR",
    turnaround: "7 business days to go-live",
    badge: "Q1 Founding Pilot",
    summary:
      "50% booking deposit (R4,500 now + R4,500 on live handover) for Founding Pilot SA SME clients.",
    deliverables: [
      "Official Meta WhatsApp Cloud API integration (1,000 free replies/mo)",
      "Custom AI receptionist scoped strictly to your FAQs & approved rates",
      "Automated Cal.com / Google Calendar booking + owner escalations",
      "Built-in SA POPIA STOP opt-out & 14-day post-launch tuning",
    ],
  },
  {
    slug: "wa-ai-pilot-full",
    track: "automation",
    name: "WhatsApp AI Pilot — Full Setup",
    billingLabel: "Once-Off",
    defaultPriceCents: 900000,
    currency: "ZAR",
    turnaround: "7 business days to go-live",
    summary:
      "Full once-off Founding Pilot setup payment in a single Paystack transaction.",
    deliverables: [
      "Complete Meta WhatsApp Cloud API setup on your business number",
      "24/7 lead qualification, approved pricing FAQs, and live slot booking",
      "POPIA-compliant audit log & instant STOP suppression",
      "14-day prompt tuning post-launch included",
    ],
  },
  {
    slug: "wa-ai-standard-deposit",
    track: "automation",
    name: "WhatsApp AI Standard — 50% Setup Deposit",
    billingLabel: "50% Deposit",
    defaultPriceCents: 750000,
    currency: "ZAR",
    turnaround: "7–10 business days",
    summary:
      "50% booking deposit (R7,500 of R15,000 standard setup) for multi-service or multi-branch SA businesses.",
    deliverables: [
      "Multi-service / multi-branch WhatsApp AI triage & booking flow",
      "Official Meta Cloud API + dedicated Postgres lead log",
      "Calendar sync, CRM webhook handoff & owner alerts",
      "POPIA operator compliance & 14-day tuning window",
    ],
  },
  {
    slug: "wa-ai-retainer",
    track: "automation",
    name: "WhatsApp AI Care & Hosting Retainer",
    billingLabel: "Monthly",
    defaultPriceCents: 200000,
    currency: "ZAR",
    turnaround: "Active monthly coverage",
    summary:
      "Monthly hosting, Gemini AI operations, uptime monitoring, and prompt updates (cancel anytime with 30 days notice).",
    deliverables: [
      "Cloud hosting, database backups & webhook health monitoring",
      "Monthly prompt refinements as your prices or hours change",
      "Priority WhatsApp/email support within 24 hours",
      "No long-term lock-in (30-day written cancellation)",
    ],
  },
];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function resolveServiceSelection(
  packageSlug: string | null,
  trackParam: string | null,
): { track: ServiceTrack; pkg: ServicePackage } {
  if (packageSlug) {
    const matched = SERVICE_PACKAGES.find((item) => item.slug === packageSlug.trim());
    if (matched) {
      return { track: matched.track, pkg: matched };
    }
  }

  const track: ServiceTrack = trackParam === "automation" ? "automation" : "ugc";
  const defaultSlug = track === "automation" ? "wa-ai-pilot-deposit" : "ugc-pack-3-deposit";
  const pkg =
    SERVICE_PACKAGES.find((item) => item.slug === defaultSlug) ??
    SERVICE_PACKAGES.find((item) => item.track === track) ??
    SERVICE_PACKAGES[0];

  return { track, pkg };
}

export function resolveDisplayPrice(
  pkg: ServicePackage,
  liveOffer?: StorePrice,
): { priceCents: number; currency: string; isLiveVerified: boolean } {
  if (liveOffer && liveOffer.price_cents > 0) {
    return {
      priceCents: liveOffer.price_cents,
      currency: liveOffer.currency,
      isLiveVerified: true,
    };
  }
  return {
    priceCents: pkg.defaultPriceCents,
    currency: pkg.currency,
    isLiveVerified: false,
  };
}

export function mapUgcPackageToCheckoutSlug(packageId: UgcPackageId): string {
  switch (packageId) {
    case "pilot1":
      return "ugc-single-test";
    case "pack3":
      return "ugc-pack-3-deposit";
    case "growth":
      return "ugc-growth-retainer";
    case "scale":
      return "ugc-scale-retainer";
  }
}

export interface CheckoutFormInput {
  customerName: string;
  email: string;
  companyName: string;
  projectNotes: string;
  acceptedTerms: boolean;
}

export interface CheckoutValidationResult {
  valid: boolean;
  errors: Partial<Record<"customerName" | "email" | "projectNotes" | "acceptedTerms", string>>;
}

export function validateCheckoutForm(input: CheckoutFormInput): CheckoutValidationResult {
  const errors: CheckoutValidationResult["errors"] = {};

  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    errors.customerName = "Please enter your full name.";
  } else if (input.customerName.trim().length > 120) {
    errors.customerName = "Name must be 120 characters or fewer.";
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    errors.email = "Please enter a valid billing email for your Paystack receipt.";
  }

  if (input.projectNotes.trim().length > 500) {
    errors.projectNotes = "Please keep project notes under 500 characters.";
  }

  if (!input.acceptedTerms) {
    errors.acceptedTerms = "Please confirm the scope and deposit terms before paying.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
