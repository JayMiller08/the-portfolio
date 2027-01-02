import { describe, expect, it } from "vitest";
import {
  ORGANIC_FEED_POST_USD,
  UGC_CONTACT_EMAIL,
  WHITELISTING_MONTHLY_USD,
  buildUgcMailtoHref,
  calculateUgcQuote,
  formatUsd,
  getUgcPackage,
} from "../src/data/ugcPackages";

describe("UGC quote calculator (Option A rates)", () => {
  it("calculates base price for Single Ad Test with no add-ons ($250)", () => {
    const quote = calculateUgcQuote({
      packageId: "pilot1",
      paidUsageTier: "organic",
      rawFootage: false,
      whitelisting: false,
      organicFeedPost: false,
    });

    expect(quote.basePriceUsd).toBe(250);
    expect(quote.paidUsageFeeUsd).toBe(0);
    expect(quote.rawFootageFeeUsd).toBe(0);
    expect(quote.whitelistingFeeUsd).toBe(0);
    expect(quote.organicFeedPostFeeUsd).toBe(0);
    expect(quote.totalUsd).toBe(250);
    expect(quote.isMonthly).toBe(false);
    expect(quote.hasCustomAddOns).toBe(false);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$250");
  });

  it("enforces $100 minimum for Raw 4K Footage on Single Ad Test (+30% of $250 = $75 -> $100 min)", () => {
    const quote = calculateUgcQuote({
      packageId: "pilot1",
      paidUsageTier: "paid_90d",
      rawFootage: true,
      whitelisting: false,
      organicFeedPost: false,
    });

    expect(quote.paidUsageFeeUsd).toBe(75);
    expect(quote.rawFootageFeeUsd).toBe(100);
    expect(quote.totalUsd).toBe(425);
    expect(quote.hasCustomAddOns).toBe(true);
  });

  it("scales Raw 4K Footage at 30% on 3-Video Hook Pack ($600 -> +$180 raw, +$180 90d usage)", () => {
    const quote = calculateUgcQuote({
      packageId: "pack3",
      paidUsageTier: "paid_90d",
      rawFootage: true,
      whitelisting: false,
      organicFeedPost: false,
    });

    expect(quote.basePriceUsd).toBe(600);
    expect(quote.paidUsageFeeUsd).toBe(180);
    expect(quote.rawFootageFeeUsd).toBe(180);
    expect(quote.totalUsd).toBe(960);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$960");
  });

  it("supports Perpetual Buyout (+100%) on one-time packs", () => {
    const quote = calculateUgcQuote({
      packageId: "pack3",
      paidUsageTier: "perpetual",
      rawFootage: false,
      whitelisting: false,
      organicFeedPost: false,
    });

    expect(quote.paidUsageFeeUsd).toBe(600);
    expect(quote.totalUsd).toBe(1200);
  });

  it("includes 90-day paid usage in Growth Retainer ($1,100/mo) and scales raw footage at 30% (+$330)", () => {
    const baseQuote = calculateUgcQuote({
      packageId: "growth",
      paidUsageTier: "organic",
      rawFootage: false,
      whitelisting: false,
      organicFeedPost: false,
    });

    expect(baseQuote.basePriceUsd).toBe(1100);
    expect(baseQuote.effectivePaidUsageTier).toBe("paid_90d");
    expect(baseQuote.paidUsageFeeUsd).toBe(0);
    expect(baseQuote.totalUsd).toBe(1100);
    expect(baseQuote.hasCustomAddOns).toBe(false);
    expect(formatUsd(baseQuote.totalUsd, baseQuote.isMonthly)).toBe("$1,100/mo");

    const withRawAndUpgrade = calculateUgcQuote({
      packageId: "growth",
      paidUsageTier: "perpetual",
      rawFootage: true,
      whitelisting: true,
      organicFeedPost: true,
    });

    expect(withRawAndUpgrade.paidUsageFeeUsd).toBe(770); // +70% incremental buyout upgrade
    expect(withRawAndUpgrade.rawFootageFeeUsd).toBe(330); // +30% of $1,100
    expect(withRawAndUpgrade.whitelistingFeeUsd).toBe(WHITELISTING_MONTHLY_USD);
    expect(withRawAndUpgrade.organicFeedPostFeeUsd).toBe(ORGANIC_FEED_POST_USD);
    expect(withRawAndUpgrade.totalUsd).toBe(1100 + 770 + 330 + 200 + 300);
  });

  it("includes 90-day paid usage & raw 4K footage at $0 extra on 6-video Scale Retainer ($1,800/mo)", () => {
    const scalePkg = getUgcPackage("scale");
    expect(scalePkg.deliverables[0]).toContain("6x vertical UGC videos");

    const quote = calculateUgcQuote({
      packageId: "scale",
      paidUsageTier: "paid_90d",
      rawFootage: true,
      whitelisting: false,
      organicFeedPost: false,
    });

    expect(quote.basePriceUsd).toBe(1800);
    expect(quote.effectivePaidUsageTier).toBe("paid_90d");
    expect(quote.paidUsageFeeUsd).toBe(0);
    expect(quote.rawFootageFeeUsd).toBe(0);
    expect(quote.totalUsd).toBe(1800);
    expect(quote.effectiveRawFootage).toBe(true);
    expect(quote.hasCustomAddOns).toBe(false);
    expect(formatUsd(quote.totalUsd, quote.isMonthly)).toBe("$1,800/mo");
  });

  it("builds a properly encoded mailto brief with all add-ons targeting realjaycoding@gmail.com", () => {
    const quote = calculateUgcQuote({
      packageId: "pack3",
      paidUsageTier: "paid_90d",
      rawFootage: true,
      whitelisting: true,
      organicFeedPost: true,
    });

    const href = buildUgcMailtoHref(quote, "https://example.ai");
    const decoded = decodeURIComponent(href);
    expect(UGC_CONTACT_EMAIL).toBe("realjaycoding@gmail.com");
    expect(href.startsWith("mailto:realjaycoding@gmail.com?subject=")).toBe(true);
    expect(decoded).toContain("3-Video Hook Pack ($1,460)");
    expect(decoded).toContain("90-Day Paid Ad Usage (+$180)");
    expect(decoded).toContain("Yes (+$180)");
    expect(decoded).toContain("Yes (+$200/mo)");
    expect(decoded).toContain("Yes (+$300/post)");
    expect(decoded).toContain("https://example.ai");
  });
});
