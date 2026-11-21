// WhatsApp number normalisation for the server. Pure TypeScript (no Deno
// APIs), so the Vitest suite tests it too. It must behave exactly like the
// site's src/lib/whatsapp.ts normalizePhone; tests/course/phone.test.ts checks
// that the two agree.

export type PhoneResult = { ok: true; e164: string } | { ok: false; error: string };

const SA_HINT = "Enter a South African mobile number, e.g. 071 234 5678, or include your country code.";

/** "071 234 5678", "+27 71 234 5678", "0027…" or any "+country" number → E.164. */
export function normalizePhone(input: string): PhoneResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: "Please enter your WhatsApp number." };

  let hasPlus = trimmed.startsWith("+");
  let digits = trimmed.replace(/\D/g, "");
  if (!hasPlus && digits.startsWith("00")) {
    hasPlus = true;
    digits = digits.slice(2);
  }

  let e164: string;
  if (hasPlus) e164 = `+${digits}`;
  else if (digits.length === 10 && digits.startsWith("0")) e164 = `+27${digits.slice(1)}`;
  else if (digits.length === 11 && digits.startsWith("27")) e164 = `+${digits}`;
  else if (digits.length === 9) e164 = `+27${digits}`;
  else return { ok: false, error: SA_HINT };

  if (e164.startsWith("+27")) {
    if (!/^\+27[6-8][0-9]{8}$/.test(e164)) return { ok: false, error: SA_HINT };
    return { ok: true, e164 };
  }
  if (!/^\+[1-9][0-9]{7,14}$/.test(e164)) {
    return { ok: false, error: "That number doesn't look right. Check the country code and digits." };
  }
  return { ok: true, e164 };
}
