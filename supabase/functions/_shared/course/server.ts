// Server-only helpers for the course Edge Functions (Deno). Not imported by the
// browser or the unit tests: it needs the service-role key.

import { createClient, type SupabaseClient, type User } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { COURSE_PRODUCT } from "./config.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

/** Service-role client. Bypasses RLS, so every query must filter by user. */
export const adminClient = (): SupabaseClient =>
  createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

/**
 * The signed-in user behind a request, or null.
 *
 * The gateway's verify_jwt check also accepts the public anon key, which is not
 * a user, so every course function must resolve the user itself.
 */
export async function requireUser(req: Request, admin: SupabaseClient): Promise<User | null> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export async function userHasCourseAccess(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { count, error } = await admin
    .from("jc_purchases")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "paid")
    .eq("product", COURSE_PRODUCT);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** The GitHub username from the user's linked GitHub identity, if any. This is
 *  read from Supabase Auth, which the student cannot edit, so it is safe to
 *  compare against a repo's owner. */
export function githubUsernameOf(user: User): string | null {
  const identity = user.identities?.find((i) => i.provider === "github");
  const data = (identity?.identity_data ?? {}) as Record<string, unknown>;
  const name = data.user_name ?? data.preferred_username;
  return typeof name === "string" && name ? name : null;
}
