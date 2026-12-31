// Paints the paper lanterns into public/lanterns, pixel by pixel.   node scripts/lanterns.mjs
import { mkdirSync } from "node:fs"; import sharp from "sharp";
mkdirSync("public/lanterns", { recursive: true });
const W = 720, H = 960, st = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b); return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; };
const TINTS = { amber: [[0.62, 0.13, 0.03], [1, 0.5, 0.08], [1, 0.86, 0.45]], rose: [[0.55, 0.03, 0.2], [1, 0.3, 0.42], [1, 0.82, 0.62]], coral: [[0.6, 0.06, 0.06], [1, 0.36, 0.16], [1, 0.83, 0.5]] };
await Promise.all(Object.entries(TINTS).map(async ([name, [deep, mid, hot]], seed) => {
  const px = Buffer.alloc(W * H * 4), top = 60, foot = 850, R = 262;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = (j - top) / (foot - top), x = i - W / 2; let c = [0, 0, 0], a = 0;
    // Silhouette: a domed crown, full shoulders, drawn in to the ring at the foot.
    const dome = v < 0.3 ? Math.sqrt(Math.max(0, 1 - ((0.3 - v) / 0.3) ** 2)) ** 0.82 : 1 - 0.36 * st(0.3, 1.12, v) ** 1.15, r = R * dome;
    if (v >= 0 && v <= 1 && r > 0) {
      const n = x / r, inside = 1 - st(1 - 2.2 / r, 1 + 0.6 / r, Math.abs(n));
      if (inside > 0) {
        const around = Math.asin(Math.max(-1, Math.min(1, n))), rib = Math.abs(((around / (Math.PI / 5) + 0.5) % 1 + 1) % 1 - 0.5) * 2, crease = Math.exp(-(((1 - rib) / 0.07) ** 2));
        const fire = Math.exp(-(((x / R) / 0.62) ** 2 + ((v - 0.86) / 0.36) ** 2)), wash = Math.exp(-(((x / R) / 1.15) ** 2 + ((v - 0.72) / 0.62) ** 2));
        const paper = (noise(i / 9 + seed * 50, j / 13) - 0.5) * 0.10 + (noise(i / 46, j / 70 + seed * 9) - 0.5) * 0.26 + (noise(i / 2.2, j / 2.2) - 0.5) * 0.05, billow = Math.cos((rib - 0.15) * 1.5) * 0.12;
        const light = Math.max(0, wash * 0.8 + fire * 0.6 + paper * (0.4 + wash) + billow - crease * 0.17 - Math.abs(n) ** 4 * 0.24);
        c = mix(deep, mid, st(0.06, 0.62, light)); c = mix(c, hot, st(0.55, 1.05, light)); c = mix(c, [1, 0.98, 0.86], st(0.98, 1.32, light)); a = inside * 0.985;
      }
    }
    // The ring, seen from a little below, with the burner glowing through it.
    const e = Math.hypot(x / (R * 0.655), (j - foot) / 30), hole = 1 - st(0.9, 0.96, e), ring = (1 - st(0.99, 1.02, e)) * st(0.88, 0.94, e);
    if (hole > 0 && j > foot - 34) { const g = Math.exp(-((x / 95) ** 2 + ((j - foot) / 20) ** 2)); c = mix(c, mix([0.66, 0.2, 0.05], [1, 0.95, 0.72], g), hole); a = Math.max(a, hole); }
    if (ring > 0) { c = mix(c, j > foot ? [0.42, 0.13, 0.05] : [0.93, 0.55, 0.2], ring); a = Math.max(a, ring); }
    const o = (j * W + i) * 4; for (let k = 0; k < 3; k++) px[o + k] = 255 * Math.max(0, Math.min(1, c[k])) ** (1 / 1.25); px[o + 3] = 255 * a;
  }
  await sharp(px, { raw: { width: W, height: H, channels: 4 } }).resize(300).webp({ quality: 88, alphaQuality: 92 }).toFile(`public/lanterns/${name}.webp`);
}));
