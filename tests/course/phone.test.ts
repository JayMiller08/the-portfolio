import { describe, expect, it } from "vitest";
import { normalizePhone as server } from "../../supabase/functions/_shared/course/phone";
import { normalizePhone as site } from "../../src/lib/whatsapp";

const CASES = [
  "071 234 5678",
  "0712345678",
  "71 234 5678",
  "27 71 234 5678",
  "+27 71 234 5678",
  "0027 71 234 5678",
  "+44 7700 900123",
  "",
  "12345",
  "011 234 5678", // a landline: not on WhatsApp
  "+0 123",
];

describe("normalizePhone (server copy)", () => {
  it("turns South African formats into +27…", () => {
    expect(server("071 234 5678")).toEqual({ ok: true, e164: "+27712345678" });
    expect(server("0027 71 234 5678")).toEqual({ ok: true, e164: "+27712345678" });
  });

  it("rejects landlines and nonsense", () => {
    expect(server("011 234 5678").ok).toBe(false);
    expect(server("12345").ok).toBe(false);
  });

  it("agrees with the site's copy on every case", () => {
    for (const input of CASES) expect(server(input), input).toEqual(site(input));
  });
});
