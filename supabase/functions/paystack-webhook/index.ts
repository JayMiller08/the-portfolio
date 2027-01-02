// Paystack webhook receiver — the authoritative record of a completed payment.
//
// This is what actually marks an order paid and emails the download or booking
// confirmation. The browser-facing verify function can catch a slow webhook,
// while the webhook ensures a customer who closes the tab mid-payment still
// gets what they paid for.
//
// Paystack allows a single webhook URL per mode, so this one function serves
// every product on the account:
//   - references starting "jfz_" are Java From Zero course purchases;
//   - anything else is looked up in the store's orders table;
//   - payments made elsewhere (e.g. Paystack payment pages) are acknowledged
//     with 200 so Paystack stops retrying them.

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { verifyPaystackSignature } from "../_shared/course/signature.ts";
import { checkCourseCharge, isCourseReference } from "../_shared/course/purchase.ts";
import { secretKey } from "../_shared/secretKey.ts";

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = Deno.env.get("STORE_FROM_EMAIL");
const MAILERLITE_API_KEY = Deno.env.get("MAILERLITE_API_KEY");
const MAILERLITE_GROUP_ID = Deno.env.get("MAILERLITE_GROUP_ID");

// How long the emailed download link stays valid.
const EMAIL_LINK_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatMinorUnits(cents: number, currency: string): string {
  const amount = (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency.toUpperCase() === "ZAR" ? `R${amount}` : `${currency.toUpperCase()} ${amount}`;
}

/**
 * Optional (§6.2): add a course buyer to a MailerLite group. Any failure is
 * logged and swallowed, because a purchase must never fail over a mailing list.
 */
async function addToMailerLite(email: string): Promise<void> {
  if (!MAILERLITE_API_KEY || !MAILERLITE_GROUP_ID || !email) return;
  try {
    const res = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${MAILERLITE_API_KEY}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email, groups: [MAILERLITE_GROUP_ID] }),
    });
    if (!res.ok) console.error("MailerLite add failed", res.status, await res.text().catch(() => ""));
  } catch (err) {
    console.error("MailerLite add threw", err);
  }
}

/** Marks a Java From Zero purchase paid after checking it is the real thing. */
async function fulfilCoursePurchase(
  supabase: SupabaseClient,
  reference: string,
  data: Record<string, unknown>,
  event: unknown,
): Promise<Response> {
  const { data: purchase, error } = await supabase
    .from("jc_purchases")
    .select("id, user_id, status")
    .eq("paystack_reference", reference)
    .maybeSingle();

  if (error) {
    console.error("Course purchase lookup failed", error);
    return new Response("Lookup failed", { status: 500 }); // let Paystack retry
  }
  if (!purchase) {
    console.error(`Course webhook for unknown reference ${reference}`);
    return new Response("Unknown course reference", { status: 200 });
  }
  if (purchase.status === "paid") {
    return new Response("Already processed", { status: 200 });
  }

  const check = checkCourseCharge(data, purchase.user_id);
  if (!check.ok) {
    console.error(`Course charge rejected on ${reference}: ${check.reason}`);
    await supabase
      .from("jc_purchases")
      .update({ status: "failed", raw: event })
      .eq("id", purchase.id)
      .neq("status", "paid");
    return new Response("Charge rejected", { status: 200 });
  }

  // Conditional on not already being paid, so a repeated event is harmless
  // even if two deliveries race each other.
  const { error: updateError } = await supabase
    .from("jc_purchases")
    .update({ status: "paid", paid_at: new Date().toISOString(), raw: event })
    .eq("id", purchase.id)
    .neq("status", "paid");
  if (updateError) {
    console.error("Could not mark course purchase paid", updateError);
    return new Response("Update failed", { status: 500 });
  }

  const customer = data.customer as { email?: unknown } | undefined;
  await addToMailerLite(typeof customer?.email === "string" ? customer.email : "");

  return new Response("OK", { status: 200 });
}

async function sendDeliveryEmail(
  to: string,
  productTitle: string,
  kind: "download" | "access" | "service",
  opts: {
    url?: string;
    reference?: string;
    amountText?: string;
  },
): Promise<boolean> {
  if (!RESEND_API_KEY || !FROM_EMAIL) {
    console.warn("Email not configured (RESEND_API_KEY / STORE_FROM_EMAIL missing); skipping send");
    return false;
  }

  const safeTitle = escapeHtml(productTitle);
  const safeRef = opts.reference ? escapeHtml(opts.reference) : "";
  const safeAmount = opts.amountText ? escapeHtml(opts.amountText) : "";

  let subject: string;
  let body: string;

  if (kind === "service") {
    subject = `Payment confirmed: ${productTitle}`;
    body = `
      <p>Thanks for your payment!</p>
      <p>Your booking for <strong>${safeTitle}</strong> (${safeAmount}) is confirmed.</p>
      ${safeRef ? `<p><strong>Paystack Reference:</strong> <code>${safeRef}</code></p>` : ""}
      <p><strong>Next step:</strong> Reply to <a href="mailto:realjaycoding@gmail.com">realjaycoding@gmail.com</a> with your brief, product access, or preferred kickoff slot and I will respond within 24 hours.</p>
      <p>— Jay Mthethwa</p>
    `;
  } else if (kind === "access" && opts.url) {
    subject = `Your access: ${productTitle}`;
    body = `
      <p>Thanks for your purchase!</p>
      <p><strong>${safeTitle}</strong> is ready:</p>
      <p><a href="${escapeHtml(opts.url)}">Open ${safeTitle}</a></p>
      <p>Bookmark that link. Reply to this email if you have any trouble.</p>
      <p>— Jay Mthethwa</p>
    `;
  } else if (opts.url) {
    subject = `Your download: ${productTitle}`;
    body = `
      <p>Thanks for your purchase!</p>
      <p><strong>${safeTitle}</strong> is ready to download:</p>
      <p><a href="${escapeHtml(opts.url)}">Download your file</a></p>
      <p>This link is valid for 7 days. Reply to this email if you have any trouble.</p>
      <p>— Jay Mthethwa</p>
    `;
  } else {
    return false;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to,
      subject,
      html: body,
    }),
  });

  if (!res.ok) {
    console.error("Resend send failed", res.status, await res.text().catch(() => ""));
    return false;
  }
  return true;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  if (!PAYSTACK_SECRET_KEY) {
    console.error("PAYSTACK_SECRET_KEY is not set");
    return new Response("Not configured", { status: 500 });
  }

  // The signature covers the exact bytes Paystack sent, so the raw body must be
  // read before any JSON parsing.
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!(await verifyPaystackSignature(rawBody, signature, PAYSTACK_SECRET_KEY))) {
    console.warn("Rejected webhook with invalid signature");
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  // Acknowledge anything that is not a successful charge so Paystack stops retrying.
  if (event.event !== "charge.success") {
    return new Response("Ignored", { status: 200 });
  }

  const data = event.data ?? {};
  const reference = typeof data.reference === "string" ? data.reference : "";
  const paidAmount = typeof data.amount === "number" ? data.amount : -1;
  const paidCurrency = typeof data.currency === "string" ? data.currency.toUpperCase() : "";

  if (!reference) {
    return new Response("Missing reference", { status: 400 });
  }

  const supabase = createClient(SUPABASE_URL, secretKey());

  if (isCourseReference(reference)) {
    return fulfilCoursePurchase(supabase, reference, data, event);
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "id, email, status, amount_cents, currency, product_id, products(title, storage_path, access_url, delivery_kind)",
    )
    .eq("reference", reference)
    .maybeSingle();

  if (orderError) {
    console.error("Order lookup failed", orderError);
    return new Response("Lookup failed", { status: 500 });
  }
  if (!order) {
    // Not an order this site created — e.g. a Paystack payment page such as
    // Blank File's. Acknowledge it: a non-200 makes Paystack retry for days.
    console.log(`Webhook for reference ${reference} with no matching order; acknowledged`);
    return new Response("No matching order", { status: 200 });
  }

  // Paystack retries webhooks; a second delivery must not re-send the email.
  if (order.status === "paid") {
    return new Response("Already processed", { status: 200 });
  }

  // Confirm they paid the exact amount and currency we asked for. A mismatch is
  // flagged rather than fulfilled, so an underpayment never hands over delivery.
  if (
    paidAmount !== order.amount_cents ||
    (paidCurrency && paidCurrency !== order.currency.toUpperCase())
  ) {
    console.error(
      `Amount or currency mismatch on ${reference}: expected ${order.amount_cents} ${order.currency}, got ${paidAmount} ${paidCurrency}`,
    );
    await supabase
      .from("orders")
      .update({ status: "mismatch", paystack_event: event })
      .eq("id", order.id);
    return new Response("Amount mismatch", { status: 200 });
  }

  const product = order.products as unknown as {
    title: string;
    storage_path: string | null;
    access_url: string | null;
    delivery_kind?: "download" | "access" | "service" | null;
  } | null;

  await supabase
    .from("orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      paystack_event: event,
    })
    .eq("id", order.id);

  const kind: "download" | "access" | "service" =
    product?.delivery_kind ??
    (product?.access_url ? "access" : product?.storage_path ? "download" : "service");

  let deliveryUrl: string | undefined;

  if (kind === "access" && product?.access_url) {
    deliveryUrl = product.access_url;
  } else if (kind === "download" && product?.storage_path) {
    const { data: signed, error: signError } = await supabase.storage
      .from("product-files")
      .createSignedUrl(product.storage_path, EMAIL_LINK_TTL_SECONDS);

    if (signError || !signed) {
      // The order stays marked paid: the success page can still issue a link,
      // so a failed email does not cost the customer their purchase.
      console.error("Could not sign download URL", signError);
    } else {
      deliveryUrl = signed.signedUrl;
    }
  }

  if (product && (kind === "service" || deliveryUrl)) {
    const sent = await sendDeliveryEmail(order.email, product.title, kind, {
      url: deliveryUrl,
      reference,
      amountText: formatMinorUnits(order.amount_cents, order.currency),
    });
    if (sent) {
      await supabase
        .from("orders")
        .update({ email_sent_at: new Date().toISOString() })
        .eq("id", order.id);
    }
  }

  return new Response("OK", { status: 200 });
});
