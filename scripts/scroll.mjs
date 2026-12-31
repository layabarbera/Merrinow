// node scripts/scroll.mjs <outFile> [mobile] : contact sheet of the homepage, scrolled as a visitor would.
import { chromium } from "playwright-core"; import sharp from "sharp";
const [out, m] = process.argv.slice(2), b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext(m ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 860 } })).newPage(), errs = new Set();
p.on("console", (x) => x.type() === "error" && errs.add(x.text().slice(0, 200))); p.on("pageerror", (e) => errs.add(e.message.slice(0, 200)));
await p.goto("http://localhost:3000/"); await p.waitForTimeout(5500); const shots = [], h = await p.evaluate(() => document.documentElement.scrollHeight), step = m ? 780 : 800;
for (let y = 0; y < h && shots.length < 14; y += step) { await p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); if (!m && shots.length === 2) await p.click('button:has-text("Your birthday")').catch(() => {}); await p.waitForTimeout(1500); shots.push(await p.screenshot()); }
const w = m ? 270 : 640, hh = m ? 584 : 382, cols = m ? 7 : 3, r = await Promise.all(shots.map((s) => sharp(s).resize(w, hh).toBuffer()));
await sharp({ create: { width: (w + 8) * cols, height: (hh + 8) * Math.ceil(r.length / cols), channels: 3, background: "#888" } }).composite(r.map((input, i) => ({ input, left: (i % cols) * (w + 8), top: Math.floor(i / cols) * (hh + 8) }))).png().toFile(out);
console.log(shots.length, "views; overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), [...errs]); await b.close();
