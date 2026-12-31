// Photographs the lamp, the pull and the candlelit cake for the light switch section. Needs `npm run dev`.   node scripts/lamp.mjs
import { mkdirSync } from "node:fs"; import { chromium } from "playwright-core"; import sharp from "sharp"; mkdirSync("public/lamp", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const shoot = async (query, width, height, D, ready) => { const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: D }); await p.goto(`http://localhost:3000/dev-gifts?${query}`); await p.waitForSelector(ready); await p.waitForTimeout(3500); const png = await p.screenshot({ omitBackground: true }); await p.close(); return png; };
const [on, off, pull, dark, lit] = await Promise.all([shoot("lamp=on", 480, 480, 2, "canvas"), shoot("lamp=off", 480, 480, 2, "canvas"), shoot("lamp=pull", 480, 480, 2, "canvas"), shoot("cake=0&night=1", 1100, 800, 1.6, "body[data-wick] canvas"), shoot("cake=0&night=1&lit=1", 1100, 800, 1.6, "body[data-wick] canvas")]);
await b.close();
const box = async (png) => { const { info } = await sharp(png).trim({ threshold: 6 }).toBuffer({ resolveWithObject: true }); return { left: -info.trimOffsetLeft, top: -info.trimOffsetTop, width: info.width, height: info.height }; };
// Both lamps share one crop, centred on the cable, so switching never shifts a pixel.
const l = await box(on), half = Math.max(480 - l.left, l.left + l.width - 480), crop = { left: 480 - half, top: l.top, width: half * 2, height: l.height }, k = await box(pull);
await Promise.all([sharp(on).extract(crop).webp({ quality: 88 }).toFile("public/lamp/on.webp"), sharp(off).extract(crop).webp({ quality: 88 }).toFile("public/lamp/off.webp"), sharp(pull).extract(k).resize({ height: 200 }).webp({ quality: 90 }).toFile("public/lamp/pull.webp"), sharp(dark).webp({ quality: 84, alphaQuality: 88 }).toFile("public/lamp/cake-dark.webp"), sharp(lit).webp({ quality: 84, alphaQuality: 88 }).toFile("public/lamp/cake-lit.webp")]);
console.log("lamp", crop, "pull", k);
