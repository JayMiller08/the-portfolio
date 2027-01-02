import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock,
  Code2,
  ExternalLink,
  Film,
  Layers,
  Lock,
  Mail,
  Play,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { PORTFOLIO_VIDEOS, type PortfolioVideo } from "@/data/videos";
import { ensureEmbedScript, reprocessEmbeds } from "@/lib/tiktokEmbed";
import {
  ORGANIC_FEED_POST_USD,
  UGC_CONTACT_EMAIL,
  UGC_PACKAGES,
  UGC_SPEC_SLOTS,
  WHITELISTING_MONTHLY_USD,
  buildUgcMailtoHref,
  calculateUgcQuote,
  formatUsd,
  getPaidUsageFeeUsd,
  getRawFootageFeeUsd,
  type PaidUsageTier,
  type UgcPackageId,
} from "@/data/ugcPackages";
import { mapUgcPackageToCheckoutSlug } from "@/data/serviceCheckout";

const PROOF_VIDEOS = PORTFOLIO_VIDEOS.filter((v) => v.handle === "jaywithzaio");

const PROOF_STATS = [
  {
    value: "1.7M+",
    label: "Organic tech views",
    detail: "Rolling 12 months across TikTok",
  },
  {
    value: "17K+",
    label: "Combined audience",
    detail: "@realjaycoding (11.5K+) & @jaywithzaio (5.7K+)",
  },
  {
    value: "12 mos",
    label: "Brand track record",
    detail: "Zaio contract (Nov 2025 – Oct 2026) + Chatbox AI",
  },
  {
    value: "72 hrs",
    label: "Fast turnaround",
    detail: "From product access to ready-to-run vertical cuts",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Product Access & Angle",
    detail:
      "You share your product URL, sandbox account, and ICP. I inspect the real workflow to isolate the sharpest developer or founder pain point.",
  },
  {
    step: "02",
    title: "Script & Hook Approval",
    detail:
      "Within 24 hours you get the full 4-beat retention script plus 2–3 distinct 3-second hook openers to sign off before cameras roll.",
  },
  {
    step: "03",
    title: "Shoot & Screen Capture",
    detail:
      "4K facecam + crisp IDE/app screen capture, dynamic zooms, clean audio, and readable ad-safe captions edited in CapCut and Remotion.",
  },
  {
    step: "04",
    title: "Delivery & Hook Iteration",
    detail:
      "Delivered via Google Drive within 72 hours. Retainer partners get monthly winning-hook iterations directly tied to CTR and thumb-stop rate.",
  },
];

interface DarkVideoCardProps {
  video: PortfolioVideo;
  scriptReady: boolean;
}

const DarkVideoCard = ({ video, scriptReady }: DarkVideoCardProps) => {
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (!activated) return;
    void (scriptReady ? reprocessEmbeds() : ensureEmbedScript().then(reprocessEmbeds));
  }, [activated, scriptReady]);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-jc-line bg-jc-surface overflow-hidden">
      <div className="relative w-full aspect-[9/16] bg-jc-bg">
        {activated ? (
          <div className="absolute inset-0 overflow-y-auto overflow-x-hidden">
            <blockquote
              className="tiktok-embed"
              cite={video.url}
              data-video-id={video.id}
              style={{ maxWidth: "100%", minWidth: "auto", margin: 0 }}
            >
              <section>
                <a
                  href={video.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`@${video.handle}`}
                >
                  @{video.handle}
                </a>
              </section>
            </blockquote>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setActivated(true)}
            aria-label={`Play technical sample from @${video.handle}: ${video.label}`}
            className="group absolute inset-0 flex flex-col justify-between p-5 text-left bg-gradient-to-br from-jc-raised via-jc-surface to-jc-bg text-jc-fg transition-colors hover:from-jc-raised hover:to-jc-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jc-cyan focus-visible:ring-inset"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-jc-cyan">
                @{video.handle}
              </span>
              <span className="rounded-full border border-jc-line bg-jc-bg/80 px-2.5 py-0.5 text-[11px] font-medium text-jc-muted">
                Live sample
              </span>
            </div>

            <span className="text-lg font-bold leading-snug text-white line-clamp-6">
              {video.label}
            </span>

            <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-jc-fg group-hover:text-jc-cyan transition-colors">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-jc-cyan/15 border border-jc-cyan/40 text-jc-cyan transition-transform motion-safe:group-hover:scale-105">
                <Play aria-hidden="true" className="h-4 w-4 fill-current" />
              </span>
              Play video
            </span>
          </button>
        )}
      </div>

      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-jc-muted hover:text-white hover:bg-jc-raised transition-colors border-t border-jc-line"
      >
        <span className="truncate">Open on TikTok</span>
        <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
      </a>
    </div>
  );
};

const Ugc = () => {
  useDocumentMeta({
    title: "Jay Mthethwa | Developer-Led UGC for AI & SaaS Brands",
    description:
      "Short-form UGC and paid-social ad creative for AI tools, DevTools, and SaaS brands — scripted, demoed, and edited by a software builder with 1.7M+ organic tech views.",
  });

  const [selectedPkgId, setSelectedPkgId] = useState<UgcPackageId>("pack3");
  const [paidUsageTier, setPaidUsageTier] = useState<PaidUsageTier>("organic");
  const [rawFootage, setRawFootage] = useState(false);
  const [whitelisting, setWhitelisting] = useState(false);
  const [organicFeedPost, setOrganicFeedPost] = useState(false);
  const [brandUrl, setBrandUrl] = useState("");
  const [scriptReady, setScriptReady] = useState(false);
  const workRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = workRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void ensureEmbedScript().then(() => setScriptReady(true));
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const quote = calculateUgcQuote({
    packageId: selectedPkgId,
    paidUsageTier,
    rawFootage,
    whitelisting,
    organicFeedPost,
  });

  const rawFootageDisplayFee = getRawFootageFeeUsd(quote.pkg);
  const paid90dDisplayFee = getPaidUsageFeeUsd(quote.pkg, "paid_90d");
  const perpetualDisplayFee = getPaidUsageFeeUsd(quote.pkg, "perpetual");

  const quoteMailto = buildUgcMailtoHref(quote, brandUrl);
  const specHookMailto = `mailto:${UGC_CONTACT_EMAIL}?subject=${encodeURIComponent(
    "Free 15s Spec Hook Request",
  )}&body=${encodeURIComponent(
    "Hi Jay,\n\nHere's our product URL and target audience for a free 15s spec hook:\n- Product URL: \n- Ideal customer: \n- Main feature to highlight: \n",
  )}`;

  return (
    <div className="min-h-screen bg-jc-bg text-jc-fg font-sans antialiased selection:bg-jc-cyan/25 selection:text-white overflow-x-clip">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_65%)]"
      />

      {/* Sticky dark navigation */}
      <header className="sticky top-0 z-40 border-b border-jc-line/80 bg-jc-bg/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/"
              className="text-sm sm:text-base font-extrabold tracking-tight text-white hover:text-jc-cyan transition-colors truncate"
            >
              Jay Mthethwa
            </Link>
            <span className="font-mono text-xs sm:text-sm font-semibold text-jc-cyan bg-jc-cyan/10 border border-jc-cyan/25 rounded-md px-2 py-0.5 shrink-0">
              /ugc
            </span>
          </div>

          <nav
            aria-label="UGC Storefront navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-jc-muted"
          >
            <a href="#work" className="hover:text-white transition-colors">
              Work
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing &amp; Quote
            </a>
            <a href="#process" className="hover:text-white transition-colors">
              Process
            </a>
            <Link to="/" className="hover:text-white transition-colors">
              Main Portfolio
            </Link>
          </nav>

          <a
            href="#pricing"
            className="inline-flex items-center gap-1.5 rounded-lg bg-jc-cyan px-3.5 py-2 text-xs sm:text-sm font-bold text-jc-bg hover:bg-jc-cyan/90 transition-colors shrink-0"
          >
            Book a Test Pack
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-14 pb-12 md:pt-20 md:pb-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-jc-cyan/30 bg-jc-cyan/10 px-3.5 py-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-jc-cyan">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                Developer-Led UGC • AI, DevTools &amp; SaaS
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-black tracking-tight text-white leading-[1.06]">
                Short-form ads for AI &amp; SaaS brands&mdash;shot by an actual
                software builder.
              </h1>

              <p className="text-base sm:text-lg text-jc-muted leading-relaxed max-w-2xl">
                Growth teams shouldn&rsquo;t have to teach a lifestyle creator what an API,
                webhook, or IDE is. I build with AI tools daily, script tight 4-beat hooks,
                record clean screen&nbsp;+&nbsp;facecam demos, and deliver paid-ready vertical
                videos in 72 hours.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-2 rounded-xl bg-jc-cyan px-5 py-3 text-sm sm:text-base font-bold text-jc-bg hover:bg-jc-cyan/90 transition-colors"
                >
                  See Packages &amp; Rates
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </a>
                <a
                  href={specHookMailto}
                  className="inline-flex items-center gap-2 rounded-xl border border-jc-line bg-jc-surface px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-jc-raised hover:border-jc-cyan/40 transition-colors"
                >
                  <Mail aria-hidden="true" className="h-4 w-4 text-jc-cyan" />
                  Request a Free 15s Spec Hook
                </a>
              </div>

              <p className="text-xs sm:text-sm text-jc-muted font-mono">
                Direct:{" "}
                <a
                  href={`mailto:${UGC_CONTACT_EMAIL}`}
                  className="text-jc-fg underline decoration-jc-line underline-offset-4 hover:text-jc-cyan"
                >
                  {UGC_CONTACT_EMAIL}
                </a>{" "}
                • Paid in USD via Wise, Payoneer, or PayPal
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-jc-line bg-jc-surface p-6 sm:p-7 space-y-5 shadow-[0_18px_50px_-15px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between border-b border-jc-line pb-4">
                  <span className="font-mono text-xs font-semibold uppercase tracking-widest text-jc-cyan">
                    Why Growth Teams Hire Me
                  </span>
                  <span className="rounded-full bg-jc-ok/15 border border-jc-ok/30 px-2.5 py-0.5 text-[11px] font-semibold text-jc-ok">
                    Booking Q1 2027
                  </span>
                </div>

                <ul className="space-y-4 list-none p-0 m-0">
                  <li className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-jc-raised border border-jc-line text-jc-cyan">
                      <Code2 aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">
                        Real technical credibility
                      </p>
                      <p className="text-sm text-jc-muted mt-0.5 leading-relaxed">
                        I ship TypeScript, React, Gemini API, and Supabase apps myself—so your
                        product walkthrough never sounds like a scripted teleprompter read.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-jc-raised border border-jc-line text-jc-coral">
                      <Zap aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">
                        4-beat retention scripting
                      </p>
                      <p className="text-sm text-jc-muted mt-0.5 leading-relaxed">
                        Proven across 1.7M+ organic tech views: Stakes &rarr; Big Question
                        &rarr; Live Demo Payoff &rarr; Rehook CTA.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-jc-raised border border-jc-line text-jc-ok">
                      <Layers aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">
                        Built for paid-ad testing
                      </p>
                      <p className="text-sm text-jc-muted mt-0.5 leading-relaxed">
                        Every delivery ships with modular 3-second hook cuts, crisp UI zooms,
                        and clean ad-safe captions ready for Meta, TikTok, or YouTube Shorts.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Proof Strip */}
        <section className="border-y border-jc-line bg-jc-surface/60">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {PROOF_STATS.map((stat) => (
                <div key={stat.label} className="space-y-1">
                  <div className="font-mono text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {stat.value}
                  </div>
                  <div className="text-sm font-bold text-jc-cyan">{stat.label}</div>
                  <div className="text-xs text-jc-muted leading-snug">{stat.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Selected Work */}
        <section
          id="work"
          ref={workRef}
          className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20 space-y-14"
        >
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-jc-cyan">
              Selected Work &amp; Ad Angles
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Technical breakdowns that hold attention
            </h2>
            <p className="text-base text-jc-muted leading-relaxed">
              Live short-form explainers produced on commercial contract, followed by modular
              AI &amp; SaaS paid-ad concepts you can test immediately for your own product.
            </p>
          </div>

          {/* Part A: 3 Live Technical Samples */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Film aria-hidden="true" className="h-5 w-5 text-jc-cyan" />
                Live Technical Samples
              </h3>
              <span className="text-xs font-mono text-jc-muted">
                Click any card to play the live TikTok embed
              </span>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {PROOF_VIDEOS.map((video) => (
                <DarkVideoCard
                  key={video.id}
                  video={video}
                  scriptReady={scriptReady}
                />
              ))}
            </div>
          </div>

          {/* Part B: 3 AI/SaaS Spec Ad Showcase Slots */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Terminal aria-hidden="true" className="h-5 w-5 text-jc-coral" />
                AI &amp; SaaS Spec Ad Frameworks
              </h3>
              <span className="text-xs font-mono text-jc-muted">
                Want a custom 15s spec hook for your app? Email me your URL.
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {UGC_SPEC_SLOTS.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-col justify-between rounded-2xl border border-jc-line bg-jc-surface p-6 space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-jc-coral bg-jc-coral/10 border border-jc-coral/25 rounded-md px-2.5 py-0.5">
                        {slot.category}
                      </span>
                      <span className="text-[11px] font-mono text-jc-muted">
                        {slot.videoUrl ? "Watch Spec" : "Spec Concept"}
                      </span>
                    </div>

                    <h4 className="text-lg font-bold text-white">{slot.title}</h4>
                    <p className="text-xs font-mono text-jc-cyan">{slot.angle}</p>
                    <blockquote className="rounded-xl border border-jc-line bg-jc-bg p-3.5 text-sm text-jc-fg italic leading-relaxed">
                      {slot.hookScript}
                    </blockquote>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-jc-line/80">
                    <p className="text-xs text-jc-muted">{slot.format}</p>
                    {slot.videoUrl ? (
                      <a
                        href={slot.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-jc-cyan hover:underline"
                      >
                        Watch spec cut
                        <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <a
                        href={`mailto:${UGC_CONTACT_EMAIL}?subject=${encodeURIComponent(
                          `Custom 15s Spec Hook — ${slot.title}`,
                        )}&body=${encodeURIComponent(
                          `Hi Jay,\n\nWe'd love a custom 15s spec hook using the "${slot.title}" (${slot.category}) angle.\n\nProduct URL: \n`,
                        )}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-jc-cyan hover:text-white transition-colors"
                      >
                        Request this angle for your app
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing & Interactive Quote Builder */}
        <section
          id="pricing"
          className="border-t border-jc-line bg-jc-surface/40 py-16 md:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-jc-cyan">
                Transparent USD Packages
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Pick a package, calculate your exact rate
              </h2>
              <p className="text-base text-jc-muted leading-relaxed">
                Start with a low-risk Single Ad Test or 3-Video Hook Pack, then scale into a
                predictable monthly creative retainer once winning hooks prove out.
              </p>
            </div>

            {/* 4 Package Cards */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {UGC_PACKAGES.map((pkg) => {
                const isSelected = pkg.id === selectedPkgId;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    aria-pressed={isSelected}
                    className={`group flex flex-col justify-between text-left rounded-2xl border p-5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jc-cyan ${
                      isSelected
                        ? "border-jc-cyan bg-jc-raised shadow-[0_0_0_1px_rgba(34,211,238,0.45),0_14px_35px_-12px_rgba(34,211,238,0.25)]"
                        : "border-jc-line bg-jc-surface hover:border-jc-cyan/50 hover:bg-jc-raised/70"
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-jc-muted">
                          {pkg.billingCycle === "monthly" ? "Monthly" : "One-time"}
                        </span>
                        {pkg.badge && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                              pkg.featured
                                ? "bg-jc-cyan/15 border-jc-cyan/35 text-jc-cyan"
                                : "bg-jc-ok/15 border-jc-ok/35 text-jc-ok"
                            }`}
                          >
                            {pkg.badge}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg font-extrabold text-white">{pkg.name}</h3>
                        <div className="mt-1.5 font-mono text-3xl font-black text-white tabular-nums">
                          {formatUsd(pkg.basePriceUsd, pkg.billingCycle === "monthly")}
                        </div>
                        <p className="mt-2 text-xs text-jc-muted leading-relaxed">
                          {pkg.tagline}
                        </p>
                      </div>

                      <ul className="space-y-2 pt-2 border-t border-jc-line/80 list-none p-0 m-0">
                        {pkg.deliverables.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-jc-fg leading-snug"
                          >
                            <Check
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-jc-cyan shrink-0 mt-0.5"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 pt-3 border-t border-jc-line/80 flex items-center justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 text-jc-muted">
                        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                        {pkg.turnaround}
                      </span>
                      <span className={isSelected ? "text-jc-cyan" : "text-jc-muted group-hover:text-white"}>
                        {isSelected ? "Selected" : "Select"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Interactive Quote Builder */}
            <div className="rounded-2xl border border-jc-line bg-jc-bg p-6 sm:p-8 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.65)]">
              <div className="grid lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-widest text-jc-cyan">
                      Instant Quote Builder
                    </p>
                    <h3 className="text-2xl font-extrabold text-white mt-1">
                      Customize usage rights &amp; deliverables
                    </h3>
                  </div>

                  {/* Quick Package Pills */}
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-jc-muted">
                      1. Base Package
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {UGC_PACKAGES.map((pkg) => {
                        const active = pkg.id === selectedPkgId;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => setSelectedPkgId(pkg.id)}
                            className={`rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                              active
                                ? "border-jc-cyan bg-jc-cyan/15 text-white"
                                : "border-jc-line bg-jc-surface text-jc-muted hover:text-white hover:border-jc-cyan/40"
                            }`}
                          >
                            {pkg.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Paid Ad Usage Tier */}
                  <div className="space-y-2.5">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-jc-muted">
                      2. Usage Rights
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Paid ad usage rights tier"
                      className="grid sm:grid-cols-3 gap-2.5"
                    >
                      {(
                        [
                          {
                            id: "organic" as const,
                            title: "Organic Only",
                            subtitle: "Brand social feeds",
                            priceLabel: quote.pkg.includesPaidAdUsage
                              ? "90d Included"
                              : "$0",
                            disabled: quote.pkg.includesPaidAdUsage,
                          },
                          {
                            id: "paid_90d" as const,
                            title: "90-Day Paid Ads",
                            subtitle: "Meta, TikTok & YT Ads",
                            priceLabel: quote.pkg.includesPaidAdUsage
                              ? "Included"
                              : `+30% ($${paid90dDisplayFee})`,
                            disabled: false,
                          },
                          {
                            id: "perpetual" as const,
                            title: "Perpetual Buyout",
                            subtitle: "Unlimited ad usage",
                            priceLabel: quote.pkg.includesPaidAdUsage
                              ? `+70% ($${perpetualDisplayFee.toLocaleString("en-US")})`
                              : `+100% ($${perpetualDisplayFee.toLocaleString("en-US")})`,
                            disabled: false,
                          },
                        ] as const
                      ).map((tier) => {
                        const active = quote.effectivePaidUsageTier === tier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            disabled={tier.disabled}
                            onClick={() => setPaidUsageTier(tier.id)}
                            className={`flex flex-col justify-between text-left rounded-xl border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jc-cyan ${
                              tier.disabled
                                ? "border-jc-line/50 bg-jc-surface/30 opacity-50 cursor-not-allowed"
                                : active
                                  ? quote.pkg.includesPaidAdUsage && tier.id === "paid_90d"
                                    ? "border-jc-ok/50 bg-jc-ok/10"
                                    : "border-jc-cyan bg-jc-surface"
                                  : "border-jc-line bg-jc-surface/60 hover:border-jc-cyan/40 cursor-pointer"
                            }`}
                          >
                            <div>
                              <span className="block text-sm font-bold text-white">
                                {tier.title}
                              </span>
                              <span className="block text-[11px] text-jc-muted mt-0.5">
                                {tier.subtitle}
                              </span>
                            </div>
                            <span
                              className={`mt-2.5 block font-mono text-xs font-bold ${
                                tier.priceLabel === "Included"
                                  ? "text-jc-ok"
                                  : active
                                    ? "text-jc-cyan"
                                    : "text-jc-muted"
                              }`}
                            >
                              {tier.priceLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Add-Ons */}
                  <div className="space-y-3">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-jc-muted">
                      3. Optional Add-Ons
                    </span>

                    <label
                      className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
                        quote.pkg.includesRawFootage
                          ? "border-jc-ok/40 bg-jc-ok/10 cursor-default"
                          : quote.effectiveRawFootage
                            ? "border-jc-cyan bg-jc-surface cursor-pointer"
                            : "border-jc-line bg-jc-surface/60 hover:border-jc-cyan/40 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={quote.effectiveRawFootage}
                          disabled={quote.pkg.includesRawFootage}
                          onChange={(e) => setRawFootage(e.target.checked)}
                          className="mt-1 h-4 w-4 accent-[#22D3EE] rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-white">
                            Raw 4K Footage &amp; Audio Stems
                          </span>
                          <span className="block text-xs text-jc-muted mt-0.5">
                            Unedited A-roll, clean screen captures, and separate mic stems so
                            your in-house editor can remix hooks (+30%, min $100).
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold shrink-0 text-jc-cyan">
                        {quote.pkg.includesRawFootage ? (
                          <span className="text-jc-ok">Included</span>
                        ) : (
                          `+$${rawFootageDisplayFee}`
                        )}
                      </span>
                    </label>

                    <label
                      className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors cursor-pointer ${
                        whitelisting
                          ? "border-jc-cyan bg-jc-surface"
                          : "border-jc-line bg-jc-surface/60 hover:border-jc-cyan/40"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={whitelisting}
                          onChange={(e) => setWhitelisting(e.target.checked)}
                          className="mt-1 h-4 w-4 accent-[#22D3EE] rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-white">
                            TikTok Spark Ads / Whitelisting (@realjaycoding)
                          </span>
                          <span className="block text-xs text-jc-muted mt-0.5">
                            Run paid ads directly through my developer handle for stronger
                            native trust and lower CPMs.
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold shrink-0 text-jc-cyan">
                        +${WHITELISTING_MONTHLY_USD}/mo
                      </span>
                    </label>

                    <label
                      className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors cursor-pointer ${
                        organicFeedPost
                          ? "border-jc-cyan bg-jc-surface"
                          : "border-jc-line bg-jc-surface/60 hover:border-jc-cyan/40"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={organicFeedPost}
                          onChange={(e) => setOrganicFeedPost(e.target.checked)}
                          className="mt-1 h-4 w-4 accent-[#22D3EE] rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-white">
                            Organic Feed Post (@realjaycoding + IG/YT Cross-Post)
                          </span>
                          <span className="block text-xs text-jc-muted mt-0.5">
                            Publish one video organically to my 11.5K+ TikTok audience plus
                            Instagram Reels and YouTube Shorts.
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold shrink-0 text-jc-cyan">
                        +${ORGANIC_FEED_POST_USD}/{quote.isMonthly ? "mo" : "post"}
                      </span>
                    </label>
                  </div>

                  {/* Optional Product URL */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="ugc-brand-url"
                      className="block text-xs font-semibold uppercase tracking-wider text-jc-muted"
                    >
                      4. Your Product or Brand URL (Optional)
                    </label>
                    <input
                      id="ugc-brand-url"
                      type="text"
                      value={brandUrl}
                      onChange={(e) => setBrandUrl(e.target.value)}
                      placeholder="https://yourproduct.ai"
                      className="w-full min-w-0 rounded-xl border border-jc-line bg-jc-surface px-4 py-2.5 text-sm text-white placeholder:text-jc-muted/60 focus:border-jc-cyan focus:outline-none focus:ring-2 focus:ring-jc-cyan/30"
                    />
                  </div>
                </div>

                {/* Live Quote Summary Panel */}
                <div className="lg:col-span-5 rounded-2xl border border-jc-cyan/35 bg-jc-surface p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-jc-line pb-3">
                    <span className="text-sm font-bold text-white">Estimated Quote</span>
                    <span className="font-mono text-xs text-jc-cyan">USD</span>
                  </div>

                  <dl className="space-y-3 text-sm m-0">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-jc-muted">{quote.pkg.name}</dt>
                      <dd className="font-mono font-semibold text-white tabular-nums">
                        {formatUsd(quote.basePriceUsd, quote.isMonthly)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-jc-muted">
                        {quote.effectivePaidUsageTier === "perpetual"
                          ? "Perpetual Ad Buyout"
                          : "90-Day Paid Ad Usage"}
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {quote.effectivePaidUsageTier === "paid_90d" &&
                        quote.pkg.includesPaidAdUsage ? (
                          <span className="text-jc-ok">Included</span>
                        ) : quote.paidUsageFeeUsd > 0 ? (
                          <span className="text-white">
                            +${quote.paidUsageFeeUsd.toLocaleString("en-US")}
                          </span>
                        ) : (
                          <span className="text-jc-muted">$0</span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-jc-muted">Raw 4K Footage</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {quote.pkg.includesRawFootage ? (
                          <span className="text-jc-ok">Included</span>
                        ) : quote.rawFootageFeeUsd > 0 ? (
                          <span className="text-white">
                            +${quote.rawFootageFeeUsd.toLocaleString("en-US")}
                          </span>
                        ) : (
                          <span className="text-jc-muted">$0</span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-jc-muted">Spark Ads / Whitelisting</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {quote.whitelistingFeeUsd > 0 ? (
                          <span className="text-white">
                            +${quote.whitelistingFeeUsd}/mo
                          </span>
                        ) : (
                          <span className="text-jc-muted">$0</span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-jc-muted">Organic Feed Post</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {quote.organicFeedPostFeeUsd > 0 ? (
                          <span className="text-white">
                            +${quote.organicFeedPostFeeUsd}
                          </span>
                        ) : (
                          <span className="text-jc-muted">$0</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="border-t border-jc-line pt-4 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-jc-fg">Total Estimate</span>
                    <span
                      data-testid="ugc-quote-total"
                      className="font-mono text-3xl sm:text-4xl font-black text-jc-cyan tabular-nums"
                    >
                      {formatUsd(quote.totalUsd, quote.isMonthly)}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <Link
                      to={`/pay?package=${mapUgcPackageToCheckoutSlug(selectedPkgId)}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-jc-cyan px-5 py-3.5 text-sm sm:text-base font-bold text-jc-bg hover:bg-jc-cyan/90 transition-colors"
                    >
                      <Lock aria-hidden="true" className="h-4 w-4" />
                      {quote.hasCustomAddOns
                        ? "Pay Base Package via Paystack"
                        : "Pay Securely via Paystack"}
                    </Link>

                    <a
                      href={quoteMailto}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-jc-line bg-jc-bg px-5 py-3 text-sm font-semibold text-white hover:bg-jc-raised hover:border-jc-cyan/40 transition-colors"
                    >
                      <Mail aria-hidden="true" className="h-4 w-4 text-jc-cyan" />
                      Request Custom USD Invoice via Email
                    </a>
                  </div>

                  {quote.hasCustomAddOns && (
                    <p className="text-[11px] text-jc-cyan/90 leading-relaxed">
                      Custom add-ons selected — use the USD Invoice button above for an
                      all-in invoice covering your selected usage rights and add-ons.
                    </p>
                  )}

                  <p className="text-xs text-jc-muted leading-relaxed">
                    50% deposit to book &bull; 50% on final delivery. Pay online via Paystack
                    (ZAR) or request a USD invoice via Wise, Payoneer, or PayPal. Replies
                    within 24 hours.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Process */}
        <section id="process" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
          <div className="max-w-2xl space-y-3 mb-10">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-jc-cyan">
              How We Work
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Brief to ready-to-run ads in 72 hours
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-jc-line bg-jc-surface p-6 space-y-3"
              >
                <span className="font-mono text-sm font-extrabold text-jc-cyan">
                  {item.step}
                </span>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="text-sm text-jc-muted leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer — flex-wrap safe for mobile 390px */}
      <footer className="border-t border-jc-line bg-jc-surface/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">
              Jay Mthethwa &mdash; Developer-Led UGC &amp; AI Builder
            </p>
            <p className="text-xs text-jc-muted">
              South Africa (SAST / UTC+2) &bull;{" "}
              <a
                href={`mailto:${UGC_CONTACT_EMAIL}`}
                className="text-jc-fg hover:text-jc-cyan underline underline-offset-4"
              >
                {UGC_CONTACT_EMAIL}
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-jc-muted">
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/pay" className="hover:text-white transition-colors">
              Checkout
            </Link>
            <Link to="/dev" className="hover:text-white transition-colors">
              Engineering
            </Link>
            <Link to="/creator" className="hover:text-white transition-colors">
              Creator
            </Link>
            <a
              href="https://www.tiktok.com/@realjaycoding"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              TikTok
            </a>
            <a
              href="https://www.instagram.com/thereeljaymiller"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Instagram
            </a>
            <a
              href="https://www.youtube.com/@realjaycoding"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              YouTube
            </a>
            <a
              href="https://www.linkedin.com/in/kwandumusa-mthethwa/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/JayMiller08"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Ugc;
