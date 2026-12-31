// Renders the hero's foil number balloons to public/balloons/*.webp.   node scripts/balloons.mjs [digits]
// Each digit is inflated for real (a membrane under pressure), then shaded as foil under studio lights.
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import sharp from "sharp";
const want = process.argv[2] ?? "3654"; // 4 is for the "page not found" screen
const font = readFileSync("assets/fonts/BagelFatOne.ttf").toString("base64"), b = await chromium.launch({ channel: "chrome" });
mkdirSync("public/balloons", { recursive: true });
await Promise.all([["3", [0.86, 0.02, 0.12]], ["6", [1, 0.66, 0.1]], ["5", [0.1, 0.17, 0.95]], ["4", [1, 0.66, 0.1]]].filter(([d]) => want.includes(d)).map(async ([digit, tint]) => {
  const p = await b.newPage();
  const url = await p.evaluate(async ({ font, digit, tint }) => {
    const f = new FontFace("B", `url(data:font/ttf;base64,${font})`); await f.load(); document.fonts.add(f);
    const W = 1200, H = 1500, N = W * H, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    x.font = "1000px B"; const m = x.measureText(digit), k = Math.min((W - 90) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), (H - 90) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    x.font = `${1000 * k}px B`; const q = x.measureText(digit); x.lineJoin = "round"; x.lineWidth = 26;
    const X = W / 2 - (q.actualBoundingBoxRight - q.actualBoundingBoxLeft) / 2, Y = H / 2 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2; x.fillText(digit, X, Y); x.strokeText(digit, X, Y);
    const alpha = x.getImageData(0, 0, W, H).data, inside = new Uint8Array(N); for (let i = 0; i < N; i++) inside[i] = alpha[i * 4 + 3] > 127 ? 1 : 0;
    // Distance to the seam, remembering which seam point is nearest.
    const src = new Int32Array(N).fill(-1), dist = new Float32Array(N).fill(1e9); let front = [];
    for (let i = 0; i < N; i++) if (inside[i] && (!inside[i - 1] || !inside[i + 1] || !inside[i - W] || !inside[i + W])) { src[i] = i; dist[i] = 0; front.push(i); }
    while (front.length) { const next = []; for (const i of front) for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const j = i + o; if (!inside[j]) continue; const s = src[i], d = Math.hypot((j % W) - (s % W), ((j / W) | 0) - ((s / W) | 0)); if (d < dist[j] - 0.01) { dist[j] = d; src[j] = s; next.push(j); } } front = next; }
    // Membrane under even pressure: solve the Poisson equation inside the seam, then take the root for a full, taut profile.
    const seam = 13, u = new Float32Array(N), air = (i) => inside[i] && dist[i] > seam, list = [[], []];
    for (let i = 0; i < N; i++) if (air(i)) list[((i % W) + ((i / W) | 0)) & 1].push(i);
    const cells = list.map((l) => Int32Array.from(l));
    for (let it = 0; it < 900; it++) for (const l of cells) for (let n = 0; n < l.length; n++) { const i = l[n]; u[i] += 1.975 * ((u[i - 1] + u[i + 1] + u[i - W] + u[i + W] + 1) / 4 - u[i]); }
    const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (px, py) => { const a = Math.floor(px), b = Math.floor(py), s = (t) => t * t * (3 - 2 * t), fx = s(px - a), fy = s(py - b); return (hash(a, b) * (1 - fx) + hash(a + 1, b) * fx) * (1 - fy) + (hash(a, b + 1) * (1 - fx) + hash(a + 1, b + 1) * fx) * fy - 0.5; };
    let h = new Float32Array(N);
    for (let i = 0; i < N; i++) if (inside[i]) { const s = src[i], sx = s % W, sy = (s / W) | 0, d = dist[i], e = Math.max(0, d - seam);
      const pucker = (noise(sx / 27, sy / 27) * 17 + noise(sx / 12 + 9, sy / 12) * 6) * Math.exp(-e / 46) * Math.min(1, e / 10), soft = noise((i % W) / 130, ((i / W) | 0) / 130) * 7;
      h[i] = Math.sqrt(Math.max(0, u[i])) * 1.18 + pucker + soft * Math.min(1, e / 60) + (e === 0 ? noise(sx / 9, sy / 9) * 2 : 0); }
    for (let pass = 0; pass < 5; pass++) { const o = new Float32Array(N); for (let i = W; i < N - W; i++) if (inside[i]) { let s = h[i] * 2, n = 2; for (const j of [i - 1, i + 1, i - W, i + W]) if (inside[j]) { s += h[j]; n++; } o[i] = s / n; } h = o; }
    const st = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, box = (v, a, b, s) => st(a - s, a + s, v) * (1 - st(b - s, b + s, v));
    const out = x.createImageData(W, H), L = Math.hypot(-0.5, 0.65, 0.6);
    for (let i = 0; i < N; i++) if (inside[i]) {
      const at = (j) => (inside[j] ? h[j] : h[i]), gx = (at(i + 1) - at(i - 1)) / 2, gy = (at(i + W) - at(i - W)) / 2, l = Math.hypot(gx, gy, 1), nx = -gx / l, ny = gy / l, nz = 1 / l;
      const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1, el = Math.asin(Math.max(-1, Math.min(1, ry))), az = Math.atan2(rx, rz);
      // The room: bright ceiling, a dark horizon that gives metal its bite, a pink floor, and three softboxes.
      const sky = st(-0.15, 1.1, el), floor = st(0.05, -1.1, el), horizon = Math.exp(-(((el + 0.12) / 0.2) ** 2));
      const base = 0.3 + sky * 0.62 + floor * 0.34 - horizon * 0.2, pink = floor * 0.3 + 0.06;
      const key = box(az, -1.5, -0.62, 0.05) * box(el, 0.32, 0.95, 0.04) * 2.3, strip = box(az, 0.95, 1.22, 0.04) * box(el, -0.7, 0.9, 0.08) * 1.5, fill = box(az, -0.35, 0.5, 0.12) * box(el, 0.98, 1.3, 0.06) * 1.3;
      const light = key + strip + fill, diff = Math.max(0, (nx * -0.5 + ny * 0.65 + nz * 0.6) / L), fres = (1 - nz) ** 4, rim = dist[i] < seam ? 0.82 : 1 - 0.35 * Math.exp(-(dist[i] - seam) / 9);
      for (let ch = 0; ch < 3; ch++) { const room = base * [1.04, 1, 1.02][ch] + pink * [1, 0.35, 0.65][ch], t = tint[ch]; let v = (t * (room * 1.02 + diff * 0.34) + (t * 0.45 + 0.55) * light * 0.62 + fres * 0.35 * [1, 0.6, 0.8][ch]) * rim; v = v < 0.7 ? v : 0.7 + 0.3 * (1 - Math.exp(-(v - 0.7) / 0.3)); out.data[i * 4 + ch] = 255 * Math.pow(Math.max(0, v), 1 / 1.35); }
      out.data[i * 4 + 3] = 255;
    }
    x.putImageData(out, 0, 0); return c.toDataURL("image/png");
  }, { font, digit, tint });
  await sharp(Buffer.from(url.split(",")[1], "base64")).trim().resize({ height: 960 }).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/balloons/${digit}.webp`);
}));
await b.close();
for (const d of want) { const m = await sharp(`public/balloons/${d}.webp`).metadata(); console.log(d, m.width, m.height, Math.round(readFileSync(`public/balloons/${d}.webp`).length / 1024) + " KB"); }
