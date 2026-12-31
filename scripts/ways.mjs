// Photographs the pad, envelope and gift box for the homepage. Every piece shares one frame, so they stack exactly. Needs `npm run dev`.   node scripts/ways.mjs [piece...]
import { mkdirSync } from "node:fs"; import { chromium } from "playwright-core"; import sharp from "sharp"; mkdirSync("public/ways", { recursive: true });
const only = process.argv.slice(2), all = ["pad", "note", "envback", "envfront", "flap", "flapopen", "seal", "boxback", "boxfront", "lid"].filter((k) => !only.length || only.includes(k));
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (let i = 0; i < all.length; i += 5) await Promise.all(all.slice(i, i + 5).map(async (k) => { const p = await b.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 2 }); p.on("pageerror", (e) => console.log(k, e.message.slice(0, 200))); await p.goto(`http://localhost:3000/dev-gifts?ways=${k}`); await p.waitForSelector("canvas"); await p.waitForTimeout(3500); await sharp(await p.screenshot({ omitBackground: true })).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/ways/${k}.webp`); await p.close(); }));
await b.close();
