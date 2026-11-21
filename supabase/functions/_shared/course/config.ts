// Java From Zero: values shared by the Edge Functions and the course UI.
//
// This is the single source of truth for the price (JAVA_COURSE_SPEC.md §6.2).
// The site imports this file directly, so the price shown and the price
// charged cannot drift apart. Keep it free of imports and runtime APIs so it
// loads in both Deno and the browser.

export const COURSE_PRODUCT = "java-course";
export const COURSE_PRICE_CENTS = 14900;
export const COURSE_CURRENCY = "ZAR";

/** Every course Paystack reference starts with this, which is how the shared
 *  webhook tells course payments apart from store orders. */
export const COURSE_REFERENCE_PREFIX = "jfz_";

/** "R149" — whole rands, because that is how the price is marketed. */
export const COURSE_PRICE_LABEL = `R${COURSE_PRICE_CENTS / 100}`;

/** verify-project rate limit (§6.9). */
export const VERIFY_LIMIT_PER_HOUR = 10;
