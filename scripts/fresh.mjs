// With caching on, does a hidden or newly opened birthday page show correctly within seconds?   node scripts/fresh.mjs   (needs a build)
import { spawn } from "node:child_process";
const B = 55600, P = 3600, env = { ...process.env, NODE_ENV: "production", SUPABASE_URL: `http://127.0.0.1:${B}`, LOCAL_SUPABASE_PORT: String(B), SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_only", SUPABASE_SECRET_KEY: "sb_secret_local_only", APP_SECRET: "fresh", SITE_URL: `http://localhost:${P}`, DATA_CACHE_SECONDS: "30", ALLOW_HTTP_COOKIES: "1" };
const kids = [spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "tests/support/server.ts", "--demo"], { env, stdio: "ignore" }), spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(P)], { env, stdio: "ignore" })];
const sql = (q) => fetch(`http://127.0.0.1:${B}/__test/sql`, { method: "POST", body: JSON.stringify({ sql: q }) }).then((r) => r.json()), wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), see = async () => { const r = await fetch(`http://localhost:${P}/u/demo_mia`); return { code: r.status, text: await r.text() }; };
let failed = 0; const ok = (what, yes) => { console.log(yes ? "ok  " : "FAIL", what); if (!yes) failed++; };
try {
  for (let i = 0; i < 200; i++) { if (await see().then((r) => r.code === 200, () => false)) break; await wait(0.3); }
  ok("the page shows", (await see()).code === 200);
  await sql("update public.profile_preferences set page_public = false where profile_id = (select id from public.profiles where username = 'demo_mia')").then((r) => r.message && console.log(r.message));
  await wait(12); ok("hidden after a quiet spell: the very first visitor no longer sees it", (await see()).code === 404);
  await sql("update public.profile_preferences set page_public = true where profile_id = (select id from public.profiles where username = 'demo_mia')");
  await wait(12); ok("shown again: the very first visitor sees it", (await see()).code === 200);
  await sql("update public.profiles set display_name = 'Renamed Person' where username = 'demo_mia'"); for (let i = 0; i < 12; i++) { await see(); await wait(1); }
  ok("while being visited all the time, a change shows within 12 seconds", (await see()).text.includes("Renamed Person"));
} finally { kids.forEach((k) => k.kill()); }
process.exit(failed ? 1 : 0);
