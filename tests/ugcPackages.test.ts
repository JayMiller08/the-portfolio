import { describe, expect, it } from "vitest";
import {
  UGC_CONTACT_EMAIL,
  buildUgcMailtoHref,
  calculateUgcQuote,
  formatUsd,
} from "../src/data/ugcPackages";

describe("UGC quote calculator", () => {
  it("calculates base price for Single Ad Test with no add-ons", () => {
    const quote = calculateUgcQuote({
      packageId: "pilot1",
      paidAdUsage: false,
      rawFootage: false,
    });

    expect(quote.basePriceUsd).toBe(250);
    expect(quote.paidAdUsageFeeUsd).toBe(0);
    expect(quote.rawFootageFeeUsd).toBe(0);
    expect(quote.totalUsd).toBe(250);
    expect(quote.isMonthly).toBe(false);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$250");
  });

  it("adds 30% paid-ad usage rights to the 3-Video Hook Pack ($600 -> $780)", () => {
    const quote = calculateUgcQuote({
      packageId: "pack3",
      paidAdUsage: true,
      rawFootage: false,
    });

    expect(quote.basePriceUsd).toBe(600);
    expect(quote.paidAdUsageFeeUsd).toBe(180);
    expect(quote.rawFootageFeeUsd).toBe(0);
    expect(quote.totalUsd).toBe(780);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$780");
  });

  it("adds $100 raw footage to the monthly Growth Retainer ($800/mo -> $900/mo)", () => {
    const quote = calculateUgcQuote({
      packageId: "growth",
      paidAdUsage: false,
      rawFootage: true,
    });

    expect(quote.basePriceUsd).toBe(800);
    expect(quote.rawFootageFeeUsd).toBe(100);
    expect(quote.totalUsd).toBe(900);
    expect(quote.isMonthly).toBe(true);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$900/mo");
  });

  it("includes paid-ad usage and raw footage at $0 extra on Scale Retainer ($1,400/mo)", () => {
    const quote = calculateUgcQuote({
      packageId: "scale",
      paidAdUsage: true,
      rawFootage: true,
    });

    expect(quote.basePriceUsd).toBe(1400);
    expect(quote.paidAdUsageFeeUsd).toBe(0);
    expect(quote.rawFootageFeeUsd).toBe(0);
    expect(quote.totalUsd).toBe(1400);
    expect(quote.effectivePaidAdUsage).toBe(true);
    expect(quote.effectiveRawFootage).toBe(true);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$1,400/mo");
  });

  it("builds a properly encoded mailto brief targeting realjaycoding@gmail.com", () => {
    const quote = calculateUgcQuote({
      packageId: "pack3",
      paidAdUsage: true,
      rawFootage: true,
    });

    const href = buildUgcMailtoHref(quote, "https://example.ai");
    expect(UGC_CONTACT_EMAIL).toBe("realjaycoding@gmail.com");
    expect(href.startsWith("mailto:realjaycoding@gmail.com?subject=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("3-Video Hook Pack ($880)");
    expect(decodeURIComponent(href)).toContain("https://example.ai");
  });
});
