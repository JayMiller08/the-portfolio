// Remembers, for this tab only, that the buyer was sent to Paystack. That's how
// the course notices a buyer coming back without paying by the browser's back
// button, which can restore the page from the back/forward cache with the
// "One step before you pay" step still open. Paystack's "Cancel payment" link
// doesn't need this: it returns to /java/checkout/callback?cancelled=1.

const KEY = "jc-checkout-pending";
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

export function rememberCheckout(reference: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ reference, at: Date.now() }));
  } catch {
    // storage blocked: the back button then closes the step without the message
  }
}

/** The reference of a checkout this tab started and didn't finish, if any. Reading it forgets it. */
export function takePendingCheckout(): string | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const { reference, at } = JSON.parse(raw) as { reference?: unknown; at?: unknown };
    if (typeof reference !== "string" || typeof at !== "number" || Date.now() - at > MAX_AGE_MS) return null;
    return reference;
  } catch {
    return null;
  }
}

export function forgetCheckout() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nothing to forget
  }
}
