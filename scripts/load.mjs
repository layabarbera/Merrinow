// Many visitors at once against the production build on this computer.   node scripts/load.mjs [visitors=200] [seconds=20]
import { spawn } from "node:child_process"; import http from "node:http";
const [N = 200, SECONDS = 20] = process.argv.slice(2).map(Number), B = 55500, P = 3500, env = { ...process.env, LOAD: "20000", NODE_ENV: "production", SUPABASE_URL: `http://127.0.0.1:${B}`, LOCAL_SUPABASE_PORT: String(B), SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_only", SUPABASE_SECRET_KEY: "sb_secret_local_only", APP_SECRET: "load", SITE_URL: `http://localhost:${P}`, DATA_CACHE_SECONDS: "5", ALLOW_HTTP_COOKIES: "1" };
let log = ""; const kids = [spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "tests/support/server.ts", "--demo"], { env, stdio: "ignore" }), spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(P)], { env, stdio: ["ignore", "ignore", "pipe"] })]; kids[1].stderr.on("data", (d) => { log += d; });
const agent = new http.Agent({ keepAlive: true, maxSockets: N }), get = (path) => new Promise((done) => { const t = performance.now(); http.get({ port: P, path, agent, headers: { cookie: "tz=Asia/Kolkata" } }, (r) => { let s = ""; r.on("data", (d) => { s += d; }); r.on("end", () => done({ ms: performance.now() - t, code: r.statusCode, s })); }).on("error", (e) => done({ ms: performance.now() - t, code: e.code, s: "" })); });
const ready = (sql) => fetch(`http://127.0.0.1:${B}/__test/sql`, { method: "POST", body: JSON.stringify({ sql }) }).then((r) => r.json());
try {
  for (let i = 0; i < 150; i++) { if (await ready("select count(*)::int n from public.profiles").then((r) => r[0].n > 20000, () => false)) break; await new Promise((r) => setTimeout(r, 300)); }
  for (let i = 0; i < 60 && !(await get("/")).s.includes('id="today"'); i++) await new Promise((r) => setTimeout(r, 300));
  console.log("while starting up:", log.split("\n").length - 1, "error lines"); log = "";
  for (const [path, must] of [["/", 'id="today"'], ["/u/demo_mia", "Happy birthday"]]) {
    const all = [], end = performance.now() + (SECONDS * 1000) / 2, bad = {};
    await Promise.all(Array.from({ length: N }, async () => { while (performance.now() < end) { const r = await get(path); all.push(r.ms); if (r.code !== 200 || !r.s.includes(must)) { const k = `${r.code} ${r.s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 90)}`; bad[k] = (bad[k] ?? 0) + 1; } } }));
    all.sort((a, b) => a - b); console.log(path, { visitors: N, pagesPerSecond: Math.round(all.length / (SECONDS / 2)), typicalMs: Math.round(all[all.length >> 1]), slowest5percentMs: Math.round(all[Math.floor(all.length * 0.95)]), broken: bad });
  }
  const errors = {}; for (const l of log.split("\n")) if (l.trim()) errors[l.slice(0, 80)] = (errors[l.slice(0, 80)] ?? 0) + 1; console.log("server errors:", errors);
} finally { agent.destroy(); kids.forEach((k) => k.kill()); }
