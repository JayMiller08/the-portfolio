import { useEffect, useId, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  FileCheck,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Bot,
} from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useStorePrices } from "@/hooks/useStorePrices";
import { formatPrice, startCheckout } from "@/lib/store";
import {
  CHECKOUT_SUPPORT_EMAIL,
  SERVICE_PACKAGES,
  resolveDisplayPrice,
  resolveServiceSelection,
  validateCheckoutForm,
  type ServiceTrack,
} from "@/data/serviceCheckout";

const PAYMENT_METHODS = [
  "Visa",
  "Mastercard",
  "Instant EFT",
  "Apple Pay",
  "Scan to Pay",
];

const Pay = () => {
  useDocumentMeta({
    title: "Secure Client Checkout | Jay Mthethwa",
    description:
      "Pay securely via Paystack (PCI-DSS Level 1) for AI & SaaS UGC packages or South African WhatsApp AI Lead & Booking Assistant setup and retainers.",
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const initialSelection = useMemo(
    () => resolveServiceSelection(searchParams.get("package"), searchParams.get("track")),
    // Intentionally read initial URL params on mount; URL updates stay synced on click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [track, setTrack] = useState<ServiceTrack>(initialSelection.track);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSelection.pkg.slug);
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [projectNotes, setProjectNotes] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"customerName" | "email" | "projectNotes" | "acceptedTerms", string>>
  >({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const companyId = useId();
  const notesId = useId();
  const termsId = useId();

  const { data: livePrices } = useStorePrices();

  // Keep local state aligned if a visitor navigates via in-app deep link.
  useEffect(() => {
    const paramPkg = searchParams.get("package");
    const paramTrack = searchParams.get("track");
    if (!paramPkg && !paramTrack) return;
    const resolved = resolveServiceSelection(paramPkg, paramTrack);
    setTrack(resolved.track);
    setSelectedSlug(resolved.pkg.slug);
  }, [searchParams]);

  const visiblePackages = useMemo(
    () => SERVICE_PACKAGES.filter((item) => item.track === track),
    [track],
  );

  const selectedPackage = useMemo(
    () =>
      SERVICE_PACKAGES.find((item) => item.slug === selectedSlug) ??
      visiblePackages[0] ??
      SERVICE_PACKAGES[0],
    [selectedSlug, visiblePackages],
  );

  const liveOffer = livePrices?.[selectedPackage.slug];
  const pricing = resolveDisplayPrice(selectedPackage, liveOffer);
  const formattedTotal = formatPrice(pricing.priceCents, pricing.currency);

  const handleTrackChange = (nextTrack: ServiceTrack) => {
    setTrack(nextTrack);
    const nextSelection = resolveServiceSelection(null, nextTrack);
    setSelectedSlug(nextSelection.pkg.slug);
    setSubmitError("");
    setSearchParams({ track: nextTrack, package: nextSelection.pkg.slug }, { replace: true });
  };

  const handleSelectPackage = (slug: string) => {
    const found = SERVICE_PACKAGES.find((item) => item.slug === slug);
    if (!found) return;
    setTrack(found.track);
    setSelectedSlug(found.slug);
    setSubmitError("");
    setSearchParams({ track: found.track, package: found.slug }, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    const validation = validateCheckoutForm({
      customerName,
      email,
      companyName,
      projectNotes,
      acceptedTerms,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const checkoutUrl = await startCheckout(
        selectedPackage.slug,
        email.trim().toLowerCase(),
        {
          customerName: customerName.trim(),
          companyName: companyName.trim() || undefined,
          projectNotes: projectNotes.trim() || undefined,
        },
      );
      // Hand off to Paystack's PCI-DSS hosted checkout; card details never touch this site.
      window.location.href = checkoutUrl;
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not connect to Paystack checkout right now. Please try again or email me directly.",
      );
      setIsSubmitting(false);
    }
  };

  const fallbackInvoiceMailto = `mailto:${CHECKOUT_SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `Invoice / Payment Request: ${selectedPackage.name} (${formattedTotal})`,
  )}&body=${encodeURIComponent(
    `Hi Jay,\n\nI'd like to pay for ${selectedPackage.name} (${formattedTotal}).\nName: ${customerName || "[Your Name]"}\nCompany/Brand: ${companyName || "[Optional]"}\nNotes: ${projectNotes || "[Brief / URL]"}\n`,
  )}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-neutral-950 font-sans antialiased overflow-x-clip">
      {/* Distraction-free, high-trust checkout header */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors shrink-0"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Portfolio</span>
              <span className="sm:hidden">Back</span>
            </Link>
            <span aria-hidden="true" className="text-neutral-300 shrink-0">
              /
            </span>
            <span className="text-sm font-bold text-neutral-950 whitespace-nowrap">
              <span className="hidden sm:inline">Client </span>Checkout
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 sm:px-3 py-1 text-xs font-semibold text-emerald-800 shrink-0 whitespace-nowrap">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline">Paystack PCI-DSS Secured</span>
            <span className="sm:hidden">Paystack Secured</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-10 md:py-14">
        {/* Page Heading */}
        <div className="max-w-3xl mb-10 space-y-2.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-neutral-500">
            Jay Mthethwa &bull; Encrypted ZAR Checkout
          </p>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-950">
            Complete your booking securely
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            Select your package below and enter your billing email. You will be redirected
            to Paystack&rsquo;s encrypted checkout page to complete payment&mdash;card details
            never touch this website.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: Track selector & package cards */}
          <div className="lg:col-span-7 space-y-6">
            {/* Track Switcher */}
            <div
              role="tablist"
              aria-label="Service category"
              className="grid grid-cols-2 gap-2 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-sm"
            >
              <button
                type="button"
                role="tab"
                aria-selected={track === "ugc"}
                onClick={() => handleTrackChange("ugc")}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                  track === "ugc"
                    ? "bg-neutral-950 text-white shadow-sm"
                    : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50"
                }`}
              >
                <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>UGC Packages</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={track === "automation"}
                onClick={() => handleTrackChange("automation")}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                  track === "automation"
                    ? "bg-neutral-950 text-white shadow-sm"
                    : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50"
                }`}
              >
                <Bot aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>WhatsApp AI Systems</span>
              </button>
            </div>

            {/* Selectable Package Cards */}
            <div className="space-y-3.5">
              {visiblePackages.map((pkg) => {
                const isSelected = pkg.slug === selectedPackage.slug;
                const pkgPricing = resolveDisplayPrice(pkg, livePrices?.[pkg.slug]);
                const pkgFormatted = formatPrice(pkgPricing.priceCents, pkgPricing.currency);

                return (
                  <button
                    key={pkg.slug}
                    type="button"
                    onClick={() => handleSelectPackage(pkg.slug)}
                    aria-pressed={isSelected}
                    className={`w-full text-left rounded-2xl border p-5 sm:p-6 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${
                      isSelected
                        ? "border-neutral-950 bg-white ring-1 ring-neutral-950 shadow-[0_12px_30px_-14px_rgba(15,23,42,0.18)]"
                        : "border-neutral-200/90 bg-white hover:border-neutral-400"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-neutral-700">
                            {pkg.billingLabel}
                          </span>
                          {pkg.badge && (
                            <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                              {pkg.badge}
                            </span>
                          )}
                        </div>
                        <h2 className="text-base sm:text-lg font-extrabold text-neutral-950">
                          {pkg.name}
                        </h2>
                        <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                          {pkg.summary}
                        </p>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <div className="font-mono text-xl sm:text-2xl font-black text-neutral-950 tabular-nums">
                          {pkgFormatted}
                        </div>
                        {pkg.usdReference && (
                          <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                            {pkg.usdReference}
                          </div>
                        )}
                      </div>
                    </div>

                    <ul className="mt-4 pt-4 border-t border-neutral-100 grid sm:grid-cols-2 gap-x-4 gap-y-2 list-none p-0 m-0">
                      {pkg.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs text-neutral-700 leading-snug"
                        >
                          <Check
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-neutral-500 font-medium">
                        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                        {pkg.turnaround}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isSelected ? "text-emerald-700" : "text-neutral-500"
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                            Selected
                          </>
                        ) : (
                          "Select package"
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Security Architecture Guarantees */}
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 mb-4">
                Security &amp; Verification Guarantees
              </h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-neutral-900">
                    <ShieldCheck aria-hidden="true" className="h-4 w-4 text-emerald-600 shrink-0" />
                    Zero Card Storage
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Payments run exclusively on Paystack&rsquo;s PCI-DSS Level 1 hosted page
                    over TLS.
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-neutral-900">
                    <Lock aria-hidden="true" className="h-4 w-4 text-emerald-600 shrink-0" />
                    Server-Locked Price
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Totals are resolved server-side from our database before Paystack creates
                    your session.
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-neutral-900">
                    <FileCheck aria-hidden="true" className="h-4 w-4 text-emerald-600 shrink-0" />
                    Verified Receipt
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    HMAC-verified webhook confirmation + instant Paystack reference on return.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Order Summary & Checkout Form */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-7 shadow-[0_14px_40px_-16px_rgba(15,23,42,0.14)] space-y-6">
              {/* Order Summary Box */}
              <div className="rounded-xl border border-neutral-200/80 bg-neutral-50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500">
                    Order Summary
                  </span>
                  <span className="rounded-full bg-white border border-neutral-200 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-neutral-700">
                    {selectedPackage.billingLabel}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-bold text-neutral-950">
                    {selectedPackage.name}
                  </p>
                  <p className="text-xs text-neutral-600">{selectedPackage.turnaround}</p>
                </div>

                <div className="border-t border-neutral-200/80 pt-3 flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Due Today ({pricing.currency})
                  </span>
                  <div className="text-right">
                    <span
                      data-testid="pay-summary-total"
                      className="font-mono text-2xl sm:text-3xl font-black text-neutral-950 tabular-nums"
                    >
                      {formattedTotal}
                    </span>
                    {selectedPackage.usdReference && (
                      <p className="text-[11px] font-mono text-neutral-500">
                        {selectedPackage.usdReference}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Client Details Form */}
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor={nameId} className="block text-sm font-semibold text-neutral-900">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Alex Naidoo"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, customerName: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.customerName)}
                    disabled={isSubmitting}
                    className={`w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:ring-2 ${
                      fieldErrors.customerName
                        ? "border-red-500 focus:ring-red-200"
                        : "border-neutral-300 focus:border-neutral-950 focus:ring-neutral-950/15"
                    }`}
                  />
                  {fieldErrors.customerName && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      {fieldErrors.customerName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={emailId} className="block text-sm font-semibold text-neutral-900">
                    Billing Email <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.email)}
                    disabled={isSubmitting}
                    className={`w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:ring-2 ${
                      fieldErrors.email
                        ? "border-red-500 focus:ring-red-200"
                        : "border-neutral-300 focus:border-neutral-950 focus:ring-neutral-950/15"
                    }`}
                  />
                  <p className="text-[11px] text-neutral-500">
                    Paystack sends your official payment receipt to this address.
                  </p>
                  {fieldErrors.email && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={companyId} className="block text-sm font-semibold text-neutral-900">
                    Brand or Business Name{" "}
                    <span className="text-xs font-normal text-neutral-500">(optional)</span>
                  </label>
                  <input
                    id={companyId}
                    type="text"
                    autoComplete="organization"
                    placeholder={
                      track === "ugc" ? "e.g., Acme AI Labs" : "e.g., Hatfield Dental Studio"
                    }
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    disabled={isSubmitting}
                    maxLength={120}
                    className="w-full min-w-0 rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-950/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={notesId} className="block text-sm font-semibold text-neutral-900">
                    Product URL or Scope Note{" "}
                    <span className="text-xs font-normal text-neutral-500">(optional)</span>
                  </label>
                  <textarea
                    id={notesId}
                    rows={2}
                    maxLength={500}
                    placeholder={
                      track === "ugc"
                        ? "e.g., https://yourapp.ai — 3 hooks targeting developers"
                        : "e.g., Pretoria East clinic, want after-hours WhatsApp bookings"
                    }
                    value={projectNotes}
                    onChange={(e) => {
                      setProjectNotes(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, projectNotes: undefined }));
                    }}
                    disabled={isSubmitting}
                    className="w-full min-w-0 rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-950/15 resize-none"
                  />
                  {fieldErrors.projectNotes && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      {fieldErrors.projectNotes}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor={termsId}
                    className="flex items-start gap-2.5 cursor-pointer select-none"
                  >
                    <input
                      id={termsId}
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        setFieldErrors((prev) => ({ ...prev, acceptedTerms: undefined }));
                      }}
                      disabled={isSubmitting}
                      className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-neutral-950 shrink-0"
                    />
                    <span className="text-xs text-neutral-600 leading-relaxed">
                      I confirm the selected package scope. Booking deposits lock production
                      capacity and are non-refundable once work starts; personal data is handled
                      strictly in line with POPIA.
                    </span>
                  </label>
                  {fieldErrors.acceptedTerms && (
                    <p role="alert" className="text-xs font-medium text-red-600 pl-6">
                      {fieldErrors.acceptedTerms}
                    </p>
                  )}
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 space-y-2"
                  >
                    <p className="font-semibold">{submitError}</p>
                    <p>
                      Need help completing payment?{" "}
                      <a
                        href={fallbackInvoiceMailto}
                        className="underline font-bold hover:text-red-950"
                      >
                        Email {CHECKOUT_SUPPORT_EMAIL}
                      </a>{" "}
                      for a direct invoice link.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                      <span>Connecting to Paystack…</span>
                    </>
                  ) : (
                    <>
                      <Lock aria-hidden="true" className="h-4 w-4 text-emerald-400" />
                      <span>Pay {formattedTotal} Securely</span>
                    </>
                  )}
                </button>
              </form>

              {/* Payment Method Badges & Trust Footer */}
              <div className="border-t border-neutral-100 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {PAYMENT_METHODS.map((method) => (
                    <span
                      key={method}
                      className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-600"
                    >
                      {method}
                    </span>
                  ))}
                </div>

                <p className="text-[11px] text-center text-neutral-500 leading-relaxed">
                  International USD wire (Wise / Payoneer) or custom VAT-free invoice?{" "}
                  <a
                    href={fallbackInvoiceMailto}
                    className="inline-flex items-center gap-1 font-semibold text-neutral-800 underline underline-offset-2 hover:text-neutral-950"
                  >
                    <Mail aria-hidden="true" className="h-3 w-3" />
                    {CHECKOUT_SUPPORT_EMAIL}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Pay;
