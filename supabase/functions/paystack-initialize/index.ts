// Starts a Paystack transaction for a single product or client service package.
//
// The browser sends only a product slug, email address, and optional booking
// metadata (customer_name, company_name, project_notes). The price and currency
// come exclusively from store_offers() — the same query the storefront displays
// from — and are never accepted from the client, so a tampered request cannot
// change what gets charged.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { allowedOrigin, corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { secretKey } from "../_shared/secretKey.ts";

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
// Trailing slashes are stripped so the callback URL cannot come out as
// "https://example.com//checkout/success".
const SITE_URL = (Deno.env.get("SITE_URL") ?? "http://localhost:8080").replace(/\/+$/, "");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanOptionalText(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(origin) });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, origin);
  }

  if (!PAYSTACK_SECRET_KEY) {
    console.error("PAYSTACK_SECRET_KEY is not set");
    return jsonResponse({ error: "Store is not configured" }, 500, origin);
  }

  let payload: {
    slug?: unknown;
    email?: unknown;
    customer_name?: unknown;
    company_name?: unknown;
    project_notes?: unknown;
  };
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid request body" }, 400, origin);
  }

  const slug = typeof payload.slug === "string" ? payload.slug.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const customerName = cleanOptionalText(payload.customer_name, 120);
  const companyName = cleanOptionalText(payload.company_name, 120);
  const projectNotes = cleanOptionalText(payload.project_notes, 500);

  if (!slug) {
    return jsonResponse({ error: "Product is required" }, 400, origin);
  }
  if (!EMAIL_RE.test(email)) {
    return jsonResponse({ error: "A valid email address is required" }, 400, origin);
  }

  const supabase = createClient(SUPABASE_URL, secretKey());

  // store_offers() only returns active products, and resolves launch vs regular
  // pricing from paid-order counts.
  const { data: offer, error: offerError } = await supabase
    .rpc("store_offers")
    .eq("slug", slug)
    .maybeSingle<{
      product_id: string;
      title: string;
      currency: string;
      delivery: "download" | "access" | "service";
      price_cents: number | null;
      price_tier: "launch" | "regular";
      launch_price_cents: number | null;
    }>();

  if (offerError) {
    console.error("Offer lookup failed", offerError);
    return jsonResponse({ error: "Could not start checkout" }, 500, origin);
  }
  if (!offer) {
    return jsonResponse({ error: "This product is not available" }, 404, origin);
  }
  // A zero price means none is set — for a launch product, that the launch
  // spots are gone and no regular price has been chosen yet. Never charge it.
  if (!offer.price_cents || offer.price_cents <= 0) {
    const soldOut = offer.launch_price_cents !== null;
    return jsonResponse(
      { error: soldOut ? "The launch spots have sold out." : "This product is not available" },
      409,
      origin,
    );
  }

  const product = {
    id: offer.product_id,
    title: offer.title,
    currency: offer.currency,
    delivery: offer.delivery,
    price_cents: offer.price_cents,
    price_tier: offer.price_tier,
  };

  const reference = `${slug}-${crypto.randomUUID()}`;
  const callbackBase = allowedOrigin(origin) ?? SITE_URL;

  const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: product.price_cents,
      currency: product.currency,
      reference,
      callback_url: `${callbackBase}/checkout/success`,
      metadata: {
        product_slug: slug,
        product_title: product.title,
        delivery_kind: product.delivery,
        price_tier: product.price_tier,
        ...(customerName ? { customer_name: customerName } : {}),
        ...(companyName ? { company_name: companyName } : {}),
        ...(projectNotes ? { project_notes: projectNotes } : {}),
      },
    }),
  });

  const paystackBody = await paystackRes.json().catch(() => null);

  if (!paystackRes.ok || !paystackBody?.status || !paystackBody?.data?.authorization_url) {
    console.error("Paystack initialize failed", paystackRes.status, bodySummary(paystackBody));
    return jsonResponse({ error: "Could not start checkout" }, 502, origin);
  }

  // Record the intended charge before redirecting, so the webhook can compare
  // what Paystack reports against what we actually asked for.
  const { error: orderError } = await supabase.from("orders").insert({
    reference,
    email,
    product_id: product.id,
    amount_cents: product.price_cents,
    currency: product.currency,
    status: "pending",
    price_tier: product.price_tier,
    customer_name: customerName,
    company_name: companyName,
    project_notes: projectNotes,
  });

  if (orderError) {
    console.error("Could not record order", orderError);
    return jsonResponse({ error: "Could not start checkout" }, 500, origin);
  }

  return jsonResponse(
    { authorization_url: paystackBody.data.authorization_url, reference },
    200,
    origin,
  );
});

function bodySummary(body: unknown): string {
  if (!body || typeof body !== "object") return "empty";
  const maybe = body as { message?: unknown; status?: unknown };
  return `status=${String(maybe.status)} message=${String(maybe.message ?? "")}`;
}
