// Paystack webhook signature check (JAVA_COURSE_SPEC.md §6.2).
//
// Paystack signs the RAW request body with HMAC-SHA512 using the account's
// secret key and sends the hex digest in `x-paystack-signature`. Uses only Web
// Crypto, so the same code runs in Deno (Edge Functions) and Node (unit tests).

export async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Constant-time string comparison, so a forged signature cannot be found by
 *  timing how long the comparison takes. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * True only when `header` is the HMAC-SHA512 of `rawBody` under `secret`.
 * A missing header, an empty secret or any mismatch is false.
 */
export async function verifyPaystackSignature(
  rawBody: string,
  header: string | null | undefined,
  secret: string | null | undefined,
): Promise<boolean> {
  if (!header || !secret) return false;
  const expected = await hmacSha512Hex(secret, rawBody);
  return timingSafeEqual(header.trim().toLowerCase(), expected);
}
