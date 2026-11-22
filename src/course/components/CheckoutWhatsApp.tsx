// The step before Paystack: the buyer's WhatsApp number, with POPIA consent.
// Jay invites every buyer to the course's WhatsApp community, so the server
// refuses to start checkout without a number (jc-create-checkout). A number
// given before is filled in, so a second attempt is one tap.

import { createContext, useCallback, useContext, useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { normalizePhone } from "@/lib/whatsapp";
import { COURSE_BASE, COURSE_PRICE_LABEL } from "../config";
import { useProfile } from "../data/hooks";
import { createCheckout } from "../lib/api";
import { rememberCheckout, takePendingCheckout } from "../lib/checkoutReturn";
import { CheckoutNotCompleted } from "./CheckoutNotCompleted";
import { JcButton } from "./JcButton";

const CheckoutContext = createContext<{ start: () => void }>({ start: () => {} });
export const useCheckout = () => useContext(CheckoutContext);

/** "+27712345678" → "071 234 5678" for the input; other countries stay as they are. */
const forInput = (e164: string | null | undefined) =>
  e164?.startsWith("+27") && e164.length === 12 ? `0${e164.slice(3, 5)} ${e164.slice(5, 8)} ${e164.slice(8)}` : (e164 ?? "");

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [unfinished, setUnfinished] = useState<string | null>(null);
  const start = useCallback(() => setOpen(true), []);

  // Back from Paystack by the browser's back button, without paying. A page
  // loaded afresh is caught on mount; one restored from the back/forward cache
  // (still showing "Opening checkout…") by pageshow. The callback page handles
  // its own arrivals, including Paystack's "Cancel payment".
  useEffect(() => {
    const check = () => {
      if (window.location.pathname.startsWith(`${COURSE_BASE}/checkout/`)) return;
      const reference = takePendingCheckout();
      if (reference) setUnfinished(reference);
    };
    check();
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setOpen(false);
      check();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <CheckoutContext.Provider value={{ start }}>
      {children}
      {open && <CheckoutDialog onClose={() => setOpen(false)} />}
      {unfinished && <CheckoutNotCompleted reference={unfinished} onDone={() => setUnfinished(null)} />}
    </CheckoutContext.Provider>
  );
}

function CheckoutDialog({ onClose }: { onClose: () => void }) {
  const profile = useProfile();
  const queryClient = useQueryClient();
  const phoneId = useId();
  const consentId = useId();
  const [phone, setPhone] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const value = phone ?? forInput(profile.data?.whatsapp_e164);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = normalizePhone(value);
    if ("error" in parsed) return setError(parsed.error);
    if (!consent) return setError("Please tick the box to agree to WhatsApp messages.");
    setBusy(true);
    try {
      const result = await createCheckout({ number: parsed.e164, consent: true });
      if (result.alreadyPaid) {
        await queryClient.invalidateQueries({ queryKey: ["jc"] });
        onClose();
        return;
      }
      if (result.authorization_url) {
        if (result.reference) rememberCheckout(result.reference);
        window.location.assign(result.authorization_url);
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="jc-portal max-w-md rounded-2xl border-jc-line bg-jc-surface text-jc-fg [&>button.absolute]:text-jc-fg">
        <DialogHeader>
          <DialogTitle className="text-xl">One step before you pay</DialogTitle>
          <DialogDescription className="text-jc-muted">
            Java From Zero comes with a WhatsApp community for learners: ask questions, share your green ticks, get
            unstuck. Leave the number you'd like to join it with, and we'll send your invite after you pay.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <div className="grid gap-1.5">
            <label htmlFor={phoneId} className="text-sm font-medium">
              WhatsApp number
            </label>
            <input
              id={phoneId}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="071 234 5678"
              value={value}
              onChange={(e) => {
                setPhone(e.target.value);
                setError("");
              }}
              disabled={busy}
              autoFocus
              className="min-h-11 rounded-xl border border-jc-line bg-jc-bg px-3 text-jc-fg placeholder:text-jc-muted focus:border-jc-cyan"
            />
          </div>
          <label htmlFor={consentId} className="flex items-start gap-3 text-sm leading-snug text-jc-muted">
            <input
              id={consentId}
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                setError("");
              }}
              disabled={busy}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#22D3EE]"
            />
            I agree to receive WhatsApp messages from Jay (Real Jay Coding) about Java From Zero and its community. I can
            opt out at any time.
          </label>
          {error && (
            <p className="text-sm text-jc-bad" role="alert">
              ✗ {error}
            </p>
          )}
          <JcButton type="submit" variant="coral" disabled={busy || profile.isLoading}>
            <MessageCircle className="h-4 w-4" aria-hidden />
            {busy ? "Opening checkout…" : `Continue to payment (${COURSE_PRICE_LABEL})`}
          </JcButton>
          <p className="-mt-2 text-center text-xs text-jc-muted">Paid securely with Paystack.</p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
