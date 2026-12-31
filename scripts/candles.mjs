// Photographs the two candles for the wish back section and records where the wick and foot are. Needs `npm run dev`.   node scripts/candles.mjs
import { mkdirSync, writeFileSync } from "node:fs"; import { chromium } from "playwright-core"; import sharp from "sharp"; import * as THREE from "three"; mkdirSync("public/candles", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
await Promise.all(["you-dark", "you-lit", "them-dark", "them-lit"].map(async (k) => { const p = await b.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 2 }); await p.goto(`http://localhost:3000/dev-gifts?candle=${k}`); await p.waitForSelector("canvas"); await p.waitForTimeout(3500); await sharp(await p.screenshot({ omitBackground: true })).webp({ quality: 88, alphaQuality: 90 }).toFile(`public/candles/${k}.webp`); }));
await b.close();
const c = new THREE.PerspectiveCamera(26, 1, 0.1, 100); c.position.set(0, 1.4, 9); c.lookAt(0, 0, 0); c.updateMatrixWorld(); const y = (h) => +((1 - new THREE.Vector3(0, h, 0).project(c).y) / 2).toFixed(4);
const at = { wick: y(1.0), foot: y(-1.72) }; writeFileSync("src/lib/candle.json", JSON.stringify(at) + "\n"); console.log(at);
