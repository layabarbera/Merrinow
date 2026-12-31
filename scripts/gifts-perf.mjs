// Frame rate of each gift while it plays, on a phone-sized screen with a 4x slower CPU. Needs `npm run dev`.   node scripts/gifts-perf.mjs [scene...]
import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu"] }), list = process.argv.slice(2).length ? process.argv.slice(2) : ["teddy", "bouquet", "giftbox", "trophy", "crown", "sunrise", "watch", "birthstone", "vinyl"];
for (const s of list) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage(), t = await p.context().newCDPSession(p); await t.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.goto(`${process.env.BASE ?? "http://localhost:3000"}/dev-gifts?s=${s}&engraving=Test`); await p.waitForSelector("canvas"); await p.waitForTimeout(2500);
  console.log(s.padEnd(11), await p.evaluate(() => new Promise((r) => { const d = []; let l = performance.now(); const f = (n) => { d.push(n - l); l = n; if (d.length < 250) requestAnimationFrame(f); else { d.sort((a, c) => a - c); r(`${Math.round(1000 / (d.reduce((a, c) => a + c) / d.length))} fps, slowest 5% ${d[237].toFixed(0)} ms`); } }; requestAnimationFrame(f); }))); await p.context().close();
}
await b.close();
