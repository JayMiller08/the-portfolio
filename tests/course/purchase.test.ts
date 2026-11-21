import { describe, expect, it } from "vitest";
import {
  checkCourseCharge,
  isCourseReference,
  readMetadata,
} from "../../supabase/functions/_shared/course/purchase.ts";
import { COURSE_PRICE_CENTS } from "../../supabase/functions/_shared/course/config.ts";

const USER = "6f1c2b2e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const good = {
  amount: COURSE_PRICE_CENTS,
  currency: "ZAR",
  metadata: { user_id: USER, product: "java-course" },
};

describe("checkCourseCharge", () => {
  it("accepts the exact course price in ZAR for this product", () => {
    expect(checkCourseCharge(good)).toEqual({ ok: true });
    expect(checkCourseCharge(good, USER)).toEqual({ ok: true });
  });

  it("accepts more than the price (amount >= 14900)", () => {
    expect(checkCourseCharge({ ...good, amount: 20000 })).toEqual({ ok: true });
  });

  it("rejects an underpayment", () => {
    expect(checkCourseCharge({ ...good, amount: 14899 }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, amount: 0 }).ok).toBe(false);
  });

  it("rejects a missing or non-numeric amount", () => {
    expect(checkCourseCharge({ ...good, amount: undefined }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, amount: "14900" }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, amount: Number.NaN }).ok).toBe(false);
  });

  it("rejects another currency", () => {
    expect(checkCourseCharge({ ...good, currency: "NGN" }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, currency: "USD" }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, currency: undefined }).ok).toBe(false);
  });

  it("accepts lowercase zar", () => {
    expect(checkCourseCharge({ ...good, currency: "zar" }).ok).toBe(true);
  });

  it("rejects a charge for a different product", () => {
    expect(checkCourseCharge({ ...good, metadata: { user_id: USER, product: "handbook" } }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, metadata: { user_id: USER } }).ok).toBe(false);
    expect(checkCourseCharge({ ...good, metadata: null }).ok).toBe(false);
  });

  it("rejects a charge made for a different user", () => {
    const result = checkCourseCharge(good, "00000000-0000-0000-0000-000000000000");
    expect(result.ok).toBe(false);
  });

  it("reads metadata sent as a JSON string", () => {
    const asString = { ...good, metadata: JSON.stringify(good.metadata) };
    expect(checkCourseCharge(asString, USER)).toEqual({ ok: true });
  });
});

describe("readMetadata", () => {
  it("returns objects as-is and parses JSON objects", () => {
    expect(readMetadata({ a: 1 })).toEqual({ a: 1 });
    expect(readMetadata('{"a":1}')).toEqual({ a: 1 });
  });
  it("returns null for anything that isn't an object", () => {
    expect(readMetadata("not json")).toBeNull();
    expect(readMetadata("[1,2]")).toBeNull();
    expect(readMetadata([1, 2])).toBeNull();
    expect(readMetadata(42)).toBeNull();
    expect(readMetadata(undefined)).toBeNull();
  });
});

describe("isCourseReference", () => {
  it("recognises the jfz_ prefix only", () => {
    expect(isCourseReference("jfz_3f2a")).toBe(true);
    expect(isCourseReference("handbook-3f2a")).toBe(false);
    expect(isCourseReference("JFZ_3f2a")).toBe(false);
    expect(isCourseReference(undefined)).toBe(false);
  });
});
