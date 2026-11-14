// Checks that a Paystack charge really is a full-price course purchase
// (JAVA_COURSE_SPEC.md §6.2). Used by both paystack-webhook and
// jc-verify-payment, so a payment can only be accepted on identical terms.

import {
  COURSE_CURRENCY,
  COURSE_PRICE_CENTS,
  COURSE_PRODUCT,
  COURSE_REFERENCE_PREFIX,
} from "./config.ts";

export interface PaystackChargeLike {
  status?: unknown;
  reference?: unknown;
  amount?: unknown;
  currency?: unknown;
  metadata?: unknown;
}

export type ChargeCheck = { ok: true } | { ok: false; reason: string };

export const isCourseReference = (reference: unknown): reference is string =>
  typeof reference === "string" && reference.startsWith(COURSE_REFERENCE_PREFIX);

/**
 * Paystack echoes back the metadata sent at initialisation. It normally
 * arrives as an object, but it has been known to arrive as a JSON string, so
 * accept both rather than rejecting a real payment.
 */
export function readMetadata(metadata: unknown): Record<string, unknown> | null {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    return metadata as Record<string, unknown>;
  }
  if (typeof metadata === "string" && metadata.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(metadata);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Accepts the charge only if it is at least the course price, in rands, and
 * was created for this product. `expectedUserId`, when given, must match the
 * buyer recorded in the metadata.
 */
export function checkCourseCharge(
  charge: PaystackChargeLike,
  expectedUserId?: string,
): ChargeCheck {
  if (typeof charge.amount !== "number" || !Number.isFinite(charge.amount)) {
    return { ok: false, reason: "amount missing" };
  }
  if (charge.amount < COURSE_PRICE_CENTS) {
    return { ok: false, reason: `amount ${charge.amount} is below ${COURSE_PRICE_CENTS}` };
  }
  if (typeof charge.currency !== "string" || charge.currency.toUpperCase() !== COURSE_CURRENCY) {
    return { ok: false, reason: `currency ${String(charge.currency)} is not ${COURSE_CURRENCY}` };
  }
  const metadata = readMetadata(charge.metadata);
  if (!metadata || metadata.product !== COURSE_PRODUCT) {
    return { ok: false, reason: "metadata.product is not java-course" };
  }
  if (expectedUserId && metadata.user_id !== expectedUserId) {
    return { ok: false, reason: "metadata.user_id does not match the buyer" };
  }
  return { ok: true };
}
