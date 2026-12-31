// Photographs the 3D cake into public/cake and records where the flame goes. Needs `npm run dev`.   node scripts/cake.mjs
import { mkdirSync, writeFileSync } from "node:fs"; import { chromium } from "playwright-core"; import sharp from "sharp";
mkdirSync("public/cake", { recursive: true }); const W = 1100, H = 800, D = 2, FLAME = 1.05;
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const shoot = async (color, lit) => { const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: D }); await p.goto(`http://localhost:3000/dev-gifts?cake=${color}${lit ? "&lit=1" : ""}`); await p.waitForSelector("body[data-wick] canvas"); await p.waitForTimeout(3500); const r = { png: await p.screenshot({ omitBackground: true }), wick: JSON.parse(await p.evaluate(() => document.body.dataset.wick)) }; await p.close(); return r; };
const jobs = [0, 1, 2, 3].flatMap((c) => [[c, false], [c, true]]), shots = [];
for (let i = 0; i < jobs.length; i += 4) shots.push(...await Promise.all(jobs.slice(i, i + 4).map(([c, l]) => shoot(c, l))));
await b.close();
// Same frame as the live canvas, so the two line up exactly.
const { x, y, unit } = shots[0].wick, tall = FLAME * 1.25 * unit, width = W * D, height = H * D;
await Promise.all(shots.map(({ png }, i) => sharp(png).webp({ quality: 88, alphaQuality: 90 }).toFile(`public/cake/${jobs[i][0]}${jobs[i][1] ? "-lit" : ""}.webp`)));
writeFileSync("src/lib/cake.json", JSON.stringify({ width, height, wick: { x: x / W, y: y / H }, flame: (FLAME * 0.92 * unit) / W, label: (y - tall * 1.06) / H }, null, 2) + "\n");
// The flame: blue root, amber body, near-white heart, soft edge.
const fw = 472, fh = 640, px = Buffer.alloc(fw * fh * 4), st = (a, z, t) => { t = Math.max(0, Math.min(1, (t - a) / (z - a))); return t * t * (3 - 2 * t); }, mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { const v = 1 - (j + 0.5) / fh, u = ((i + 0.5) / fw - 0.5) * 2, w = 0.4 * Math.max(Math.sin(Math.PI * v ** 0.62), 0) ** 0.85 * (1 - v * 0.28), d = Math.abs(u) / Math.max(w, 0.001);
  const heart = (1 - st(0, 0.72, d)) * st(0.1, 0.34, v) * (1 - st(0.5, 0.92, v)), root = 1 - st(0.03, 0.2, v); let c = mix([1, 0.33, 0.02], [1, 0.66, 0.13], 1 - st(0.1, 0.95, d)); c = mix(mix(c, [1, 0.95, 0.74], heart), [0.2, 0.34, 1], root * 0.75);
  const a = (1 - st(0.62, 1, d)) * (1 - 0.5 * root) * (1 - st(0.86, 1, v)), o = (j * fw + i) * 4; c.forEach((n, k) => { px[o + k] = 255 * (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055); }); px[o + 3] = 255 * a; }
await sharp(px, { raw: { width: fw, height: fh, channels: 4 } }).resize(236).webp({ quality: 90, alphaQuality: 95 }).toFile("public/cake/flame.webp");
console.log(width, height);
