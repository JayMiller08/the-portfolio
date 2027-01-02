import { describe, expect, it } from "vitest";
import {
  SERVICE_PACKAGES,
  mapUgcPackageToCheckoutSlug,
  resolveDisplayPrice,
  resolveServiceSelection,
  validateCheckoutForm,
} from "../src/data/serviceCheckout";
import { isSafeHttpsRedirect } from "../src/lib/store";

describe("Service checkout catalog & validators", () => {
  it("resolves deep-linked package slugs to the exact package and track", () => {
    const resolved = resolveServiceSelection("wa-ai-pilot-deposit", null);
    expect(resolved.track).toBe("automation");
    expect(resolved.pkg.slug).toBe("wa-ai-pilot-deposit");
    expect(resolved.pkg.defaultPriceCents).toBe(450000);
  });

  it("falls back cleanly to default track package when slug is unknown", () => {
    const ugcDefault = resolveServiceSelection("non-existent", null);
    expect(ugcDefault.track).toBe("ugc");
    expect(ugcDefault.pkg.slug).toBe("ugc-pack-3-deposit");

    const autoDefault = resolveServiceSelection(null, "automation");
    expect(autoDefault.track).toBe("automation");
    expect(autoDefault.pkg.slug).toBe("wa-ai-pilot-deposit");
  });

  it("prefers live server price from store_offers() over fallback display price", () => {
    const pkg = SERVICE_PACKAGES.find((item) => item.slug === "ugc-single-test")!;
    const live = resolveDisplayPrice(pkg, {
      slug: "ugc-single-test",
      currency: "ZAR",
      delivery: "service",
      price_cents: 475000,
      price_tier: "regular",
      regular_price_cents: 475000,
      launch_price_cents: null,
      launch_quantity: null,
      launch_remaining: null,
    });

    expect(live.isLiveVerified).toBe(true);
    expect(live.priceCents).toBe(475000);

    const fallback = resolveDisplayPrice(pkg, undefined);
    expect(fallback.isLiveVerified).toBe(false);
    expect(fallback.priceCents).toBe(450000);
  });

  it("maps /ugc quote package IDs directly to matching /pay checkout slugs", () => {
    expect(mapUgcPackageToCheckoutSlug("pilot1")).toBe("ugc-single-test");
    expect(mapUgcPackageToCheckoutSlug("pack3")).toBe("ugc-pack-3-deposit");
    expect(mapUgcPackageToCheckoutSlug("growth")).toBe("ugc-growth-retainer");
    expect(mapUgcPackageToCheckoutSlug("scale")).toBe("ugc-scale-retainer");
  });

  it("keeps UGC retainer ZAR prices aligned with Option A ($1,100/mo Growth, $1,800/mo 6-video Scale)", () => {
    const growth = SERVICE_PACKAGES.find((item) => item.slug === "ugc-growth-retainer")!;
    const scale = SERVICE_PACKAGES.find((item) => item.slug === "ugc-scale-retainer")!;

    expect(growth.defaultPriceCents).toBe(1980000);
    expect(growth.usdReference).toBe("≈ $1,100/mo USD");
    expect(scale.defaultPriceCents).toBe(3240000);
    expect(scale.usdReference).toBe("≈ $1,800/mo USD");
    expect(scale.deliverables[0]).toContain("6x vertical UGC videos");
  });

  it("validates checkout form fields strictly", () => {
    const invalid = validateCheckoutForm({
      customerName: "J",
      email: "not-an-email",
      companyName: "",
      projectNotes: "x".repeat(501),
      acceptedTerms: false,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.customerName).toBeDefined();
    expect(invalid.errors.email).toBeDefined();
    expect(invalid.errors.projectNotes).toBeDefined();
    expect(invalid.errors.acceptedTerms).toBeDefined();

    const valid = validateCheckoutForm({
      customerName: "Werner Hager",
      email: "werner@example.co.za",
      companyName: "Hager Energy",
      projectNotes: "Pretoria solar quote bot",
      acceptedTerms: true,
    });
    expect(valid.valid).toBe(true);
    expect(valid.errors).toEqual({});
  });

  it("rejects non-HTTPS checkout redirect URLs", () => {
    expect(isSafeHttpsRedirect("https://checkout.paystack.com/abc123")).toBe(true);
    expect(isSafeHttpsRedirect("http://checkout.paystack.com/abc123")).toBe(false);
    expect(isSafeHttpsRedirect("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpsRedirect("")).toBe(false);
  });
});
