// Java From Zero: confirm a course payment when the buyer lands back on the
// site (§6.2 verify-payment). Covers webhook delays by asking Paystack directly,
// and applies exactly the same checks as the webhook.

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { COURSE_REFERENCE_PREFIX } from "../_shared/course/config.ts";
import { checkCourseCharge } from "../_shared/course/purchase.ts";
import { adminClient, requireUser } from "../_shared/course/server.ts";

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405, origin);
  if (!PAYSTACK_SECRET_KEY) return jsonResponse({ error: "Payments are not configured yet." }, 500, origin);

  const admin = adminClient();
  const user = await requireUser(req, admin);
  if (!user) return jsonResponse({ error: "Please sign in." }, 401, origin);

  let reference = "";
  try {
    const payload = await req.json();
    reference = typeof payload?.reference === "string" ? payload.reference.trim() : "";
  } catch {
    // fall through to the validation below
  }
  if (!reference.startsWith(COURSE_REFERENCE_PREFIX)) {
    return jsonResponse({ error: "That isn't a Java From Zero payment reference." }, 400, origin);
  }

  // Filtering by user means nobody can confirm, or learn about, someone else's payment.
  const { data: purchase, error } = await admin
    .from("jc_purchases")
    .select("id, status")
    .eq("paystack_reference", reference)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("Purchase lookup failed", error);
    return jsonResponse({ error: "Could not check your payment. Please try again." }, 500, origin);
  }
  if (!purchase) return jsonResponse({ status: "not_found" }, 404, origin);
  if (purchase.status === "paid") return jsonResponse({ status: "paid" }, 200, origin);

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.status || !body?.data) {
    // Paystack answers 400 for a transaction that hasn't been attempted yet.
    console.warn("Paystack verify did not confirm", res.status, body?.message);
    return jsonResponse({ status: "pending" }, 200, origin);
  }

  const charge = body.data as Record<string, unknown>;
  if (charge.status !== "success") {
    // "abandoned", "failed", "ongoing", … — report it but leave the row as is,
    // in case the buyer retries the same checkout.
    return jsonResponse({ status: typeof charge.status === "string" ? charge.status : "pending" }, 200, origin);
  }

  const check = checkCourseCharge(charge, user.id);
  if (!check.ok) {
    console.error(`Course charge rejected on ${reference}: ${check.reason}`);
    await admin.from("jc_purchases").update({ status: "failed", raw: charge }).eq("id", purchase.id).neq("status", "paid");
    return jsonResponse({ status: "failed" }, 200, origin);
  }

  const { error: updateError } = await admin
    .from("jc_purchases")
    .update({ status: "paid", paid_at: new Date().toISOString(), raw: charge })
    .eq("id", purchase.id)
    .neq("status", "paid");
  if (updateError) {
    console.error("Could not mark purchase paid", updateError);
    return jsonResponse({ error: "Could not confirm your payment. Please try again." }, 500, origin);
  }
  return jsonResponse({ status: "paid" }, 200, origin);
});
