import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import {
  hmacSha512Hex,
  timingSafeEqual,
  verifyPaystackSignature,
} from "../../supabase/functions/_shared/course/signature.ts";

const SECRET = "sk_test_unit_only_not_a_real_key";
const BODY = JSON.stringify({ event: "charge.success", data: { reference: "jfz_abc", amount: 14900 } });

// Node's own HMAC is the reference implementation the Web Crypto version must match.
const nodeSign = (secret: string, body: string) => createHmac("sha512", secret).update(body).digest("hex");

describe("Paystack signature", () => {
  it("matches Node's HMAC-SHA512 for the same input", async () => {
    expect(await hmacSha512Hex(SECRET, BODY)).toBe(nodeSign(SECRET, BODY));
  });

  it("accepts a valid signature", async () => {
    expect(await verifyPaystackSignature(BODY, nodeSign(SECRET, BODY), SECRET)).toBe(true);
  });

  it("accepts an uppercase hex signature", async () => {
    expect(await verifyPaystackSignature(BODY, nodeSign(SECRET, BODY).toUpperCase(), SECRET)).toBe(true);
  });

  it("rejects a body tampered after signing", async () => {
    const signature = nodeSign(SECRET, BODY);
    const tampered = BODY.replace("14900", "100");
    expect(await verifyPaystackSignature(tampered, signature, SECRET)).toBe(false);
  });

  it("rejects a signature made with a different key", async () => {
    expect(await verifyPaystackSignature(BODY, nodeSign("sk_test_other", BODY), SECRET)).toBe(false);
  });

  it("rejects a missing header", async () => {
    expect(await verifyPaystackSignature(BODY, null, SECRET)).toBe(false);
    expect(await verifyPaystackSignature(BODY, undefined, SECRET)).toBe(false);
    expect(await verifyPaystackSignature(BODY, "", SECRET)).toBe(false);
  });

  it("rejects when no secret is configured", async () => {
    expect(await verifyPaystackSignature(BODY, nodeSign(SECRET, BODY), "")).toBe(false);
  });

  it("is sensitive to whitespace in the raw body", async () => {
    const signature = nodeSign(SECRET, BODY);
    expect(await verifyPaystackSignature(BODY + "\n", signature, SECRET)).toBe(false);
  });
});

describe("timingSafeEqual", () => {
  it("compares strings", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "abcd")).toBe(false);
  });
});
