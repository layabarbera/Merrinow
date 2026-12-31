// node --env-file=.env.local scripts/grant-admin.mjs <username> [--revoke]
// Admin rights are granted only from here, with the secret key. There is no in-app route.
import { createClient } from "@supabase/supabase-js";
const [username, flag] = process.argv.slice(2);
if (!username) { console.error("Usage: grant-admin.mjs <username> [--revoke]"); process.exit(1); }
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data: p, error } = await db.from("profiles").select("id").eq("username", username.toLowerCase()).maybeSingle();
if (error || !p) { console.error(error?.message ?? "No such user"); process.exit(1); }
const r = flag === "--revoke" ? await db.from("admin_memberships").delete().eq("profile_id", p.id) : await db.from("admin_memberships").upsert({ profile_id: p.id });
console.log(r.error ? r.error.message : `${username}: admin ${flag === "--revoke" ? "revoked" : "granted"}`);
process.exit(r.error ? 1 : 0);
