// The homepage on key dates, against its own servers. Needs `npm run build` first.   node scripts/dates.mjs <outDir>
import { spawn } from "node:child_process"; import { chromium } from "playwright-core"; import sharp from "sharp";
const out = process.argv[2], B = 55300, P = 3300, env = { ...process.env, LOAD: "300", NODE_ENV: "production", SUPABASE_URL: `http://127.0.0.1:${B}`, LOCAL_SUPABASE_PORT: String(B), SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_only", SUPABASE_SECRET_KEY: "sb_secret_local_only", APP_SECRET: "dates", SITE_URL: `http://localhost:${P}`, DATA_CACHE_SECONDS: "0", ALLOW_HTTP_COOKIES: "1" };
const kids = [spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "tests/support/server.ts", "--demo"], { env, stdio: "ignore" }), spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(P)], { env, stdio: "ignore" })];
let b; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (let i = 0; i < 100; i++) { if (await fetch(`http://localhost:${P}/`).then((r) => r.ok && r.text()).then((t) => t && t.includes("See everyone"), () => false)) break; await wait(400); }
  b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }); const tiles = [], notes = [];
  for (const [i, at] of (process.argv[3] ?? "2027-03-10,2026-12-30,2027-01-01,2027-12-31").split(",").map((d) => `${d}T06:00:00Z`).entries()) {
    await fetch(`http://127.0.0.1:${B}/__test/clock`, { method: "POST", body: JSON.stringify({ at }) });
    await Promise.all([[1440, 860], [1366, 640], [390, 844, 1], [360, 640, 1], [1920, 1080], [1024, 768]].filter((_, k) => i === 0 || k === 0 || k === 2).map(async ([w, h, m], k) => {
      const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: !!m, hasTouch: !!m, timezoneId: "Asia/Kolkata" })).newPage(); p.on("console", (x) => x.type() === "error" && notes.push(x.text().slice(0, 200))); p.on("pageerror", (e) => notes.push(e.message.slice(0, 200)));
      await p.goto(`http://localhost:${P}/`); await wait(3200);
      if (i === 0) { console.log(w, h, await p.evaluate(() => { const s = document.querySelector("main section").getBoundingClientRect(), r = [...document.querySelectorAll("main section")][0], a = [...r.querySelectorAll("a.btn")].map((x) => x.getBoundingClientRect()), im = [...r.querySelectorAll("img")].map((x) => x.getBoundingClientRect()); return { fits: Math.round(s.bottom) <= innerHeight + 1, buttonsClearBy: Math.round(s.bottom - Math.max(...a.map((x) => x.bottom))), balloons: [Math.min(...im.map((x) => x.left)), Math.min(...im.map((x) => x.top)), Math.max(...im.map((x) => x.right))].map(Math.round), textEnds: Math.round(Math.max(...[...r.querySelectorAll('.words > span, p, a.btn')].map((x) => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect().right; }))) }; })); tiles.push({ o: k, s: await p.screenshot() }); }
      await p.evaluate(() => document.querySelector("#today").closest("section").scrollIntoView({ block: "end", behavior: "instant" })); await wait(5200); if (i || k % 2 === 0) tiles.push({ o: 10 + i * 4 + k, s: await p.screenshot() });
      await p.context().close();
    }));
  }
  tiles.sort((x, y) => x.o - y.o); let x = 0, y = 0; const H = 430, put = [];
  for (const t of tiles) { const r = await sharp(t.s).resize({ height: H }).toBuffer({ resolveWithObject: true }); if (x + r.info.width > 1900) { x = 0; y += H + 8; } put.push({ input: r.data, left: x, top: y }); x += r.info.width + 8; }
  await sharp({ create: { width: 1900, height: y + H, channels: 3, background: "#777" } }).composite(put).png().toFile(`${out}/dates.png`); console.log("console errors:", notes);
} finally { await b?.close(); kids.forEach((k) => k.kill()); }
