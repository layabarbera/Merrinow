// Renders public/gifts/<scene>.webp from the live 3D scenes. Needs `npm run dev`.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("public/gifts", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const only = process.argv.slice(2);
const wait = { giftbox: 2300, star: 2600, crown: 2200, confetti: 1500, trophy: 4500, fireworks: 3300, sunrise: 6000, watch: 5500, birthstone: 4500, vinyl: 4500 };
const all = ["cake", "bouquet", "giftbox", "fireworks", "star", "hearts", "trophy", "crown", "teddy", "universe", "confetti", "card", "vinyl", "birthstone", "watch", "sunrise"].filter((s) => !only.length || only.includes(s));
for (let i = 0; i < all.length; i += 4) await Promise.all(all.slice(i, i + 4).map(async (s) => {
  const p = await b.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 2 });
  await p.goto(`${process.env.BASE ?? "http://localhost:3000"}/dev-gifts?s=${s}`); await p.waitForSelector("canvas"); await p.waitForTimeout(wait[s] ?? 3000);
  await sharp(await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 480, height: 480 } })).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/gifts/${s}.webp`);
  await p.close();
}));
await b.close();
