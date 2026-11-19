// Java From Zero: give someone free full access (a "comp"), or take it away.
//
//   node scripts/comp-access.mjs grant  <email or GitHub username> [reason]
//   node scripts/comp-access.mjs revoke <email or GitHub username>
//   node scripts/comp-access.mjs list
//
// Comps live in jc_comps and are checked by has_course_access(), so a comp
// works the moment that person signs in (with that email, or with GitHub as
// that username), even if they have no account yet. Comps are not purchases,
// so they never show up as revenue.
// Needs VITE_SUPABASE_URL (.env) and SUPABASE_SERVICE_ROLE_KEY (.env.local).

import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";

for (const file of [".env", ".env.local"]) if (existsSync(file)) process.loadEnvFile(file);
const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !KEY) {
  console.error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(2);
}
if (new globalThis.URL(URL).host !== "hxcvwnseyeyvlmondxju.supabase.co") {
  console.error(`Refusing to send the service key to an unexpected host: ${URL}`);
  process.exit(2);
}
const db = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const [command, who, ...reasonWords] = process.argv.slice(2);

/** "someone@x.co" is an email; anything else is a GitHub username. */
const target = (handle) => {
  const h = handle.trim().replace(/^@/, "").toLowerCase();
  return h.includes("@") ? { column: "email", value: h } : { column: "github_username", value: h };
};

const label = (row) => row.email ?? `GitHub @${row.github_username}`;

if (command === "grant" && who) {
  const { column, value } = target(who);
  const { data: existing } = await db.from("jc_comps").select("id").eq(column, value);
  if (existing?.length) {
    console.log(`${who} already has free access.`);
  } else {
    const { error } = await db.from("jc_comps").insert({ [column]: value, reason: reasonWords.join(" ") || null });
    if (error) throw error;
    console.log(`Granted free full access to ${column === "email" ? value : `GitHub @${value}`}. It applies as soon as they sign in.`);
  }
} else if (command === "revoke" && who) {
  const { column, value } = target(who);
  const { data, error } = await db.from("jc_comps").delete().eq(column, value).select("id");
  if (error) throw error;
  console.log(data?.length ? `Revoked free access for ${who}.` : `${who} had no free access.`);
} else if (command === "list") {
  const { data, error } = await db.from("jc_comps").select("email, github_username, reason, created_at").order("created_at");
  if (error) throw error;
  for (const row of data ?? []) console.log(`${label(row)}  since ${row.created_at.slice(0, 10)}${row.reason ? `  (${row.reason})` : ""}`);
  if (!data?.length) console.log("No comps.");
} else {
  console.log("Usage: node scripts/comp-access.mjs grant|revoke <email or GitHub username> [reason] | list");
  process.exit(2);
}
