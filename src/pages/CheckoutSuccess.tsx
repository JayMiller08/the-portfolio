import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { formatPrice, verifyPayment } from "@/lib/store";
import { CHECKOUT_SUPPORT_EMAIL } from "@/data/serviceCheckout";

type State =
  | { kind: "loading" }
  | {
      kind: "paid";
      title: string;
      delivery: "download" | "access" | "service";
      url?: string;
      amountCents?: number;
      currency?: string;
      paidAt?: string | null;
      emailed: boolean;
    }
  | { kind: "pending" }
  | { kind: "error"; message: string };

const CheckoutSuccess = () => {
  useDocumentMeta({
    title: "Payment Confirmation | Jay Mthethwa",
    description: "Verified Paystack payment receipt and fulfillment details.",
  });

  const [params] = useSearchParams();
  // Paystack appends both `reference` and `trxref` to the callback URL.
  const reference = (params.get("reference") ?? params.get("trxref") ?? "").trim();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [copied, setCopied] = useState(false);

  const runVerification = useCallback(async () => {
    if (!reference) {
      setState({ kind: "error", message: "This confirmation link is missing a payment reference." });
      return;
    }

    setState({ kind: "loading" });
    try {
      const result = await verifyPayment(reference);
      const delivery =
        result.delivery ??
        (result.access_url ? "access" : result.download_url ? "download" : "service");
      const url = result.access_url ?? result.download_url;

      if (result.status === "paid" && (delivery === "service" || url)) {
        setState({
          kind: "paid",
          title: result.title ?? "Your order",
          delivery,
          url,
          amountCents: result.amount_cents,
          currency: result.currency,
          paidAt: result.paid_at,
          emailed: Boolean(result.emailed),
        });
      } else {
        setState({ kind: "pending" });
      }
    } catch (err: unknown) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : "We could not verify this payment.",
      });
    }
  }, [reference]);

  useEffect(() => {
    let active = true;
    if (!active) return;
    void runVerification();
    return () => {
      active = false;
    };
  }, [runVerification, attempt]);

  const handleCopyReference = async () => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted browser context; code stays selectable.
    }
  };

  const formattedPaidAmount =
    state.kind === "paid" &&
    typeof state.amountCents === "number" &&
    state.amountCents > 0 &&
    state.currency
      ? formatPrice(state.amountCents, state.currency)
      : null;

  const formattedPaidDate =
    state.kind === "paid" && state.paidAt
      ? new Date(state.paidAt).toLocaleString("en-ZA", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : null;

  const supportMailto = `mailto:${CHECKOUT_SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `Payment Reference ${reference || "Inquiry"}`,
  )}&body=${encodeURIComponent(
    `Hi Jay,\n\nHere is my Paystack payment reference: ${reference || "[paste reference]"}\n\nDetails / next steps:\n`,
  )}`;

  const serviceKickoffMailto =
    state.kind === "paid"
      ? `mailto:${CHECKOUT_SUPPORT_EMAIL}?subject=${encodeURIComponent(
          `Kickoff Brief — ${state.title} (Ref: ${reference})`,
        )}&body=${encodeURIComponent(
          `Hi Jay,\n\nI just completed payment for ${state.title} (Reference: ${reference}).\n\nHere are our product / access / booking details to get started:\n- Product / Business URL: \n- Key goals / notes: \n`,
        )}`
      : supportMailto;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-neutral-950 font-sans antialiased">
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <nav className="mx-auto max-w-5xl flex h-16 items-center justify-between px-4 sm:px-6 gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back to Portfolio</span>
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />
            <span>Paystack Verified</span>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-xl px-4 sm:px-6 py-14 md:py-20">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-9 shadow-[0_14px_40px_-16px_rgba(15,23,42,0.12)]">
          {state.kind === "loading" && (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100">
                <Loader2
                  aria-hidden="true"
                  className="h-7 w-7 animate-spin text-neutral-700"
                />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">
                  Confirming your payment…
                </h1>
                <p className="text-sm text-neutral-600">
                  Verifying your transaction directly with Paystack. Please keep this tab open.
                </p>
              </div>
            </div>
          )}

          {state.kind === "paid" && (
            <div className="space-y-6">
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 border border-emerald-200">
                  <CheckCircle2 aria-hidden="true" className="h-7 w-7 text-emerald-700" />
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-emerald-700">
                    Payment Verified
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950">
                    {state.delivery === "service" ? "Booking confirmed!" : "Thank you!"}
                  </h1>
                  <p className="text-sm text-neutral-600 max-w-md mx-auto">
                    {state.delivery === "service" ? (
                      <>
                        Your payment for <strong className="text-neutral-950">{state.title}</strong>{" "}
                        has been verified with Paystack.{" "}
                        {state.emailed
                          ? "A confirmation email has also been sent to your billing address."
                          : "Save your reference below and send your kickoff notes to get started."}
                      </>
                    ) : (
                      <>
                        <strong className="text-neutral-950">{state.title}</strong> is ready.{" "}
                        {state.emailed
                          ? "We've also emailed you a copy, so you can come back to it later."
                          : state.delivery === "access"
                            ? "Bookmark the link below so you can come back to it anytime."
                            : "Download it now and keep the file somewhere safe."}
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Verified Receipt Details */}
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-neutral-500">Item</span>
                  <span className="font-semibold text-neutral-950 text-right">{state.title}</span>
                </div>
                {formattedPaidAmount && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-neutral-500">Amount Paid</span>
                    <span className="font-mono font-bold text-neutral-950 tabular-nums">
                      {formattedPaidAmount}
                    </span>
                  </div>
                )}
                {formattedPaidDate && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-neutral-500">Verified At</span>
                    <span className="text-neutral-800">{formattedPaidDate}</span>
                  </div>
                )}
                {reference && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200/80">
                    <span className="text-neutral-500 shrink-0">Reference</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <code className="truncate rounded bg-white border border-neutral-200 px-2 py-0.5 font-mono text-xs text-neutral-800 select-all">
                        {reference}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyReference}
                        aria-label="Copy payment reference"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100 transition-colors shrink-0"
                      >
                        {copied ? (
                          <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Service Onboarding Next Steps OR Digital Download/Access CTA */}
              {state.delivery === "service" ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-neutral-200/80 bg-white p-4 space-y-2.5">
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                      What Happens Next
                    </p>
                    <ol className="space-y-2 text-xs sm:text-sm text-neutral-700 list-decimal pl-4 m-0">
                      <li>
                        Click below to send your product URL, sandbox access, or business hours so
                        kickoff starts immediately.
                      </li>
                      <li>
                        I confirm your brief and production schedule within{" "}
                        <strong className="text-neutral-950">24 hours</strong> (SAST).
                      </li>
                      <li>
                        Deliverables ship via Google Drive or live sandbox handover per your
                        package timeline.
                      </li>
                    </ol>
                  </div>

                  <Button size="lg" className="w-full bg-neutral-950 hover:bg-neutral-800" asChild>
                    <a href={serviceKickoffMailto}>
                      <Mail aria-hidden="true" className="mr-2 h-4 w-4" />
                      Send Kickoff Details to Jay
                    </a>
                  </Button>
                </div>
              ) : (
                state.url && (
                  <div className="space-y-3">
                    <Button size="lg" className="w-full bg-neutral-950 hover:bg-neutral-800" asChild>
                      <a href={state.url} target="_blank" rel="noopener noreferrer">
                        {state.delivery === "access" ? (
                          <>
                            <ExternalLink aria-hidden="true" className="mr-2 h-5 w-5" />
                            Open {state.title}
                          </>
                        ) : (
                          <>
                            <Download aria-hidden="true" className="mr-2 h-5 w-5" />
                            Download Now
                          </>
                        )}
                      </a>
                    </Button>
                    {state.delivery === "download" && (
                      <p className="text-xs text-center text-neutral-500">
                        This signed download link is valid for 24 hours.
                      </p>
                    )}
                  </div>
                )
              )}

              <p className="text-xs text-center text-neutral-500 pt-2 border-t border-neutral-100">
                Questions about this receipt? Email{" "}
                <a
                  className="font-semibold text-neutral-800 underline underline-offset-2"
                  href={supportMailto}
                >
                  {CHECKOUT_SUPPORT_EMAIL}
                </a>
                .
              </p>
            </div>
          )}

          {state.kind === "pending" && (
            <div className="text-center py-4 space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 border border-amber-200">
                <Clock aria-hidden="true" className="h-7 w-7 text-amber-600" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">
                  Payment still processing
                </h1>
                <p className="text-sm text-neutral-600 max-w-md mx-auto">
                  Paystack hasn&rsquo;t finalized this transfer yet—Instant EFT and 3D-Secure
                  approvals occasionally take a minute. Do not pay again; check status below.
                </p>
              </div>
              {reference && (
                <p className="text-xs text-neutral-500">
                  Reference:{" "}
                  <code className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-neutral-800 select-all">
                    {reference}
                  </code>
                </p>
              )}
              <Button
                variant="outline"
                size="lg"
                onClick={() => setAttempt((n) => n + 1)}
                className="w-full sm:w-auto"
              >
                <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />
                Check Status Again
              </Button>
            </div>
          )}

          {state.kind === "error" && (
            <div className="text-center py-4 space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 border border-red-200">
                <AlertCircle aria-hidden="true" className="h-7 w-7 text-red-600" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">
                  We couldn&rsquo;t verify this payment
                </h1>
                <p className="text-sm text-neutral-600">{state.message}</p>
              </div>
              <p className="text-xs sm:text-sm text-neutral-600 bg-neutral-50 border border-neutral-200/80 rounded-xl p-4 leading-relaxed">
                If your bank or card was charged,{" "}
                <strong className="text-neutral-950">do not pay twice</strong>. Email{" "}
                <a
                  className="font-semibold text-neutral-950 underline underline-offset-2"
                  href={supportMailto}
                >
                  {CHECKOUT_SUPPORT_EMAIL}
                </a>{" "}
                {reference ? (
                  <>
                    with reference{" "}
                    <code className="rounded bg-white border border-neutral-200 px-1.5 py-0.5 font-mono text-xs select-all">
                      {reference}
                    </code>
                  </>
                ) : (
                  "with your Paystack receipt"
                )}{" "}
                and I&rsquo;ll confirm it manually.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button variant="default" className="bg-neutral-950 hover:bg-neutral-800" asChild>
                  <Link to="/pay">Go to Client Checkout</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/artifacts">Back to Resources</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CheckoutSuccess;
