// The project's secret API key, for server-side Supabase calls (bypasses RLS).
//
// Reads the new-style secret key that Supabase injects into every function as
// SUPABASE_SECRET_KEYS (a JSON object keyed by key name), not the legacy
// SUPABASE_SERVICE_ROLE_KEY, so the functions keep working once the legacy
// keys are disabled. There is deliberately no fallback to the legacy key: if
// this works, nothing here depends on the legacy keys any more.

export function secretKey(): string {
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!raw) throw new Error("SUPABASE_SECRET_KEYS is not set");
  const keys = JSON.parse(raw) as Record<string, string>;
  const key = keys.default ?? Object.values(keys)[0];
  if (!key) throw new Error("SUPABASE_SECRET_KEYS has no keys");
  return key;
}
