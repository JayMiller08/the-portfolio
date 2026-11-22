// Java From Zero: start a Paystack checkout for the course (§6.2 create-checkout).
//
// Signed-in users only. The amount always comes from the shared config, never
// from the request, and a pending jc_purchases row is written before redirecting
// so the webhook and verify-payment have something to confirm.

import { allowedOrigin, corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  COURSE_CURRENCY,
  COURSE_PRICE_CENTS,
  COURSE_PRODUCT,
  COURSE_REFERENCE_PREFIX,
} from "../_shared/course/config.ts";
import { normalizePhone } from "../_shared/course/phone.ts";
import { adminClient, requireUser, userHasCourseAccess } from "../_shared/course/server.ts";

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
const SITE_URL = (Deno.env.get("SITE_URL") ?? "http://localhost:8080").replace(/\/+$/, "");

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405, origin);

  if (!PAYSTACK_SECRET_KEY) {
    console.error("PAYSTACK_SECRET_KEY is not set");
    return jsonResponse({ error: "Checkout is not configured yet." }, 500, origin);
  }

  const admin = adminClient();
  const user = await requireUser(req, admin);
  if (!user) return jsonResponse({ error: "Please sign in to buy the course." }, 401, origin);

  try {
    if (await userHasCourseAccess(admin, user.id)) {
      return jsonResponse({ alreadyPaid: true }, 200, origin);
    }
  } catch (err) {
    console.error("Access check failed", err);
    return jsonResponse({ error: "Could not start checkout. Please try again." }, 500, origin);
  }

  // A WhatsApp number (with consent) is required before buying: Jay invites
  // buyers to the course's WhatsApp community. A number given earlier is reused.
  let payload: { whatsapp?: unknown; consent?: unknown } = {};
  try {
    payload = await req.json();
  } catch {
    // no body: fine if the profile already has a number
  }
  const { data: profile } = await admin
    .from("jc_profiles")
    .select("whatsapp_e164")
    .eq("user_id", user.id)
    .maybeSingle();

  if (typeof payload.whatsapp === "string" && payload.whatsapp.trim()) {
    const phone = normalizePhone(payload.whatsapp);
    if (!phone.ok) return jsonResponse({ error: phone.error, needsWhatsapp: true }, 400, origin);
    if (payload.consent !== true) {
      return jsonResponse({ error: "Please tick the box to agree to WhatsApp messages.", needsWhatsapp: true }, 400, origin);
    }
    const consentedAt = new Date().toISOString();
    const { error: profileError } = await admin
      .from("jc_profiles")
      .upsert({ user_id: user.id, whatsapp_e164: phone.e164, whatsapp_consented_at: consentedAt }, { onConflict: "user_id" });
    if (profileError) {
      console.error("Could not save WhatsApp number", profileError);
      return jsonResponse({ error: "Could not save your number. Please try again." }, 500, origin);
    }
    // The shared opted-in list; a repeat of the same number is not an error.
    const { error: leadError } = await admin.from("whatsapp_leads").insert({
      phone: phone.e164,
      resource_slug: COURSE_PRODUCT,
      source: "course_checkout",
      consented_at: consentedAt,
    });
    if (leadError && leadError.code !== "23505") console.error("Could not add to whatsapp_leads", leadError);
  } else if (!profile?.whatsapp_e164) {
    return jsonResponse(
      { error: "Please add your WhatsApp number before you pay.", needsWhatsapp: true },
      400,
      origin,
    );
  }

  const email = user.email;
  if (!email) {
    return jsonResponse(
      {
        error:
          "Your account has no email address, which Paystack needs for the receipt. Add a public email on GitHub, or sign in with email instead.",
      },
      400,
      origin,
    );
  }

  const reference = `${COURSE_REFERENCE_PREFIX}${crypto.randomUUID()}`;
  const { error: insertError } = await admin.from("jc_purchases").insert({
    user_id: user.id,
    product: COURSE_PRODUCT,
    amount_cents: COURSE_PRICE_CENTS,
    currency: COURSE_CURRENCY,
    paystack_reference: reference,
    status: "pending",
  });
  if (insertError) {
    console.error("Could not record pending purchase", insertError);
    return jsonResponse({ error: "Could not start checkout. Please try again." }, 500, origin);
  }

  // Return to whichever recognised copy of the site started the checkout
  // (production or local dev); anything else falls back to SITE_URL.
  const base = allowedOrigin(origin) ?? SITE_URL;

  const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: COURSE_PRICE_CENTS,
      currency: COURSE_CURRENCY,
      reference,
      callback_url: `${base}/java/checkout/callback`,
      // cancel_action: where Paystack's "Cancel payment" sends the buyer. The
      // callback page shows the "order wasn't completed" popup for it.
      metadata: {
        user_id: user.id,
        product: COURSE_PRODUCT,
        cancel_action: `${base}/java/checkout/callback?reference=${reference}&cancelled=1`,
      },
    }),
  });
  const body = await paystackRes.json().catch(() => null);

  if (!paystackRes.ok || !body?.status || !body?.data?.authorization_url) {
    console.error("Paystack initialize failed", paystackRes.status, body);
    await admin.from("jc_purchases").update({ status: "failed", raw: body }).eq("paystack_reference", reference);
    return jsonResponse({ error: "Could not start checkout. Please try again." }, 502, origin);
  }

  return jsonResponse({ authorization_url: body.data.authorization_url, reference }, 200, origin);
});
