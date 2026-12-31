// node scripts/shot.mjs <outDir> [--as user] [--mobile] path...
import { chromium } from "playwright-core";
const args = process.argv.slice(2), out = args.shift();
const as = args.includes("--as") ? args.splice(args.indexOf("--as"), 2)[1] : null;
const mobile = args.includes("--mobile") && !!args.splice(args.indexOf("--mobile"), 1);
const full = args.includes("--full") && !!args.splice(args.indexOf("--full"), 1);
const base = process.env.BASE ?? "http://localhost:3000";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 860 } });
if (as) {
  const p = await ctx.newPage(); await p.goto(`${base}/login`);
  await p.fill('[name="username"]', as); await p.fill('[name="password"]', "birthday2027"); await p.click('main button[type="submit"]');
  await p.waitForURL("**/dashboard**", { timeout: 20000 }); await p.close();
}
await Promise.all(args.map((a) => "/" + a.replace(/^\/|^home$/, "")).map(async (path) => {
  const p = await ctx.newPage(), log = [];
  p.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.push(m.text().slice(0, 260)); });
  p.on("pageerror", (e) => log.push("PAGEERROR " + e.message.slice(0, 260)));
  const r = await p.goto(base + path, { waitUntil: "load", timeout: 60000 });
  await p.waitForTimeout(3500);
  const file = `${out}/${(mobile ? "m" : "d")}${path.replace(/[^a-z0-9]+/gi, "_")}.png`;
  await p.screenshot({ path: file, fullPage: full });
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(r.status(), path, file, overflow > 0 ? `OVERFLOW ${overflow}px` : "", [...new Set(log)].slice(0, 5).join("\n   "));
}));
await b.close();
