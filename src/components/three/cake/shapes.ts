/** The cake's geometry as plain numbers. No three.js here, so it can be built on a background thread. */
export type Shape = { position: Float32Array; normal: Float32Array; uv: Float32Array; index: Uint32Array };
type Point = [number, number, number];
const TAU = Math.PI * 2;
/** Same generator as parts.tsx, repeated so the worker stays free of React and three.js. */
const rand = (i: number, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
export const RADIUS = 3.2, TOP = 1.5, TALL = 1.75, WIDE = 4.6;

/** A smooth surface closed in u. Runs of v that climb the outside face outwards. */
function surface(nu: number, nv: number, f: (u: number, v: number) => Point, uvs?: (u: number, v: number, p: Point) => [number, number]): Shape {
  const row = nv + 1, count = (nu + 1) * row, position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2), index = new Uint32Array(nu * nv * 6);
  for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) { const p = f(i / nu, j / nv); position.set(p, k * 3); uv.set(uvs ? uvs(i / nu, j / nv, p) : [i / nu, j / nv], k * 2); }
  for (let i = 0, k = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * row + j, b = a + row; for (const t of [a, b, a + 1, b, b + 1, a + 1]) index[k++] = t; }
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3, x1 = position[b] - position[a], y1 = position[b + 1] - position[a + 1], z1 = position[b + 2] - position[a + 2], x2 = position[c] - position[a], y2 = position[c + 1] - position[a + 1], z2 = position[c + 2] - position[a + 2];
    const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const v of [a, b, c]) { normal[v] += nx; normal[v + 1] += ny; normal[v + 2] += nz; }
  }
  // Weld the seam so no line shows where the surface meets itself.
  for (let j = 0; j < row; j++) for (let c = 0; c < 3; c++) { const a = j * 3 + c, b = (nu * row + j) * 3 + c; normal[a] = normal[b] = normal[a] + normal[b]; }
  for (let k = 0; k < normal.length; k += 3) { const l = Math.hypot(normal[k], normal[k + 1], normal[k + 2]) || 1; normal[k] /= l; normal[k + 1] /= l; normal[k + 2] /= l; }
  return { position, normal, uv, index };
}
function merge(list: Shape[]): Shape {
  const sum = (k: keyof Shape) => list.reduce((n, s) => n + s[k].length, 0), out: Shape = { position: new Float32Array(sum("position")), normal: new Float32Array(sum("normal")), uv: new Float32Array(sum("uv")), index: new Uint32Array(sum("index")) };
  let p = 0, n = 0; for (const s of list) { out.position.set(s.position, p * 3); out.normal.set(s.normal, p * 3); out.uv.set(s.uv, p * 2); for (let i = 0; i < s.index.length; i++) out.index[n + i] = s.index[i] + p; n += s.index.length; p += s.position.length / 3; }
  return out;
}

/** The wall and its soft top edge, very slightly uneven. */
export function side(r: number, h: number) {
  const b = 0.13, wall = (a: number, y: number) => r + Math.sin(a * 5 + y * 2) * 0.008 + Math.sin(a * 11 - y * 5) * 0.005;
  return surface(144, 22, (u, v) => { const a = -u * TAU, k = v < 0.7 ? (v / 0.7) * (h - b) : 0, e = Math.max(0, (v - 0.7) / 0.3) * (Math.PI / 2), rr = v < 0.7 ? wall(a, k) : wall(a, h - b) - b + Math.cos(e) * b, y = v < 0.7 ? k : h - b + Math.sin(e) * b; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; }, (u, v) => [u * Math.round(r), v]);
}
export const lid = (r: number, h: number) => surface(96, 6, (u, v) => { const a = -u * TAU, q = (r - 0.118) * (1 - v); return [Math.cos(a) * q, h, Math.sin(a) * q]; }, (_u, _v, [x, , z]) => [x / r / 2 + 0.5, z / r / 2 + 0.5]);

/** One poured glaze: a pool with a rounded inner lip that runs over the edge in uneven drips with heavy ends. */
export function glaze(r: number, y: number, drips: number, max: number, inner: number, nu = 640) {
  const d = Array.from({ length: drips }, (_, i) => ({ a: ((i + (rand(i, 11) - 0.5) * 0.62) / drips) * TAU, w: ((0.085 + rand(i, 12) * 0.05) / r) * 1.25, l: 0.16 + rand(i, 13) ** 1.5 * max }));
  const reach = (a: number) => { let base = 0.1 + Math.sin(a * 3) * 0.02, tip = 0; for (const k of d) { let x = Math.abs(a - k.a) % TAU; if (x > Math.PI) x = TAU - x; const q = Math.exp(-((x / k.w) ** 4)), skirt = Math.exp(-((x / (k.w * 2.6)) ** 2)) * 0.1; base = Math.max(base, 0.1 + skirt, 0.1 + k.l * q); tip = Math.max(tip, q * Math.min(1, k.l * 2.4)); } return [base, tip]; };
  const lip = 0.13, flat = 0.28, turn = 0.5, memo = new Map<number, number[]>();
  return surface(nu, 40, (u, v) => {
    const a = u * TAU; if (!memo.has(u)) memo.set(u, reach(a % TAU)); const [len, tip] = memo.get(u)!; let rr: number, yy: number;
    if (v < flat) { const t = v / flat, wob = inner + Math.sin(a * 7) * 0.03 + Math.sin(a * 4) * 0.025, thick = 0.052 * Math.sqrt(1 - (1 - Math.min(1, t * 2.2)) ** 2); rr = r - lip - wob * (1 - t); yy = y + thick - 0.004; }
    else if (v < turn) { const e = ((v - flat) / (turn - flat)) * (Math.PI / 2), k = lip + 0.052; rr = r - lip + Math.sin(e) * k; yy = y - lip + Math.cos(e) * k; }
    else { const t = (v - turn) / (1 - turn), end = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2)), fat = 0.05 + tip * 0.062 * Math.exp(-(((t - 0.78) / 0.2) ** 2)); rr = r + fat * end - 0.004 * (1 - end); yy = y - lip - t * len; }
    return [Math.cos(a) * rr, yy, Math.sin(a) * rr];
  });
}

/** A shell border pushed from a star nozzle. */
export const piping = (r: number, y: number, size: number, shells: number) => surface(shells * 12, 24, (u, v) => {
  const a = u * TAU, k = (u * shells) % 1, swell = size * (0.6 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.12)) ** 0.7 * (1 - k * 0.28)), t = v * TAU, q = swell * (1 + 0.15 * Math.cos(t * 7 + k * 2.2));
  return [Math.cos(a) * (r + Math.cos(-t) * q), y + Math.sin(-t) * q * 0.95, Math.sin(a) * (r + Math.cos(-t) * q)];
});

/** n copies in a ring, each turned and sized a little differently. */
function ring(n: number, r: number, s: number, nu: number, nv: number, f: (u: number, v: number) => Point) {
  return merge(Array.from({ length: n }, (_, i) => {
    const at = (i / n) * TAU, turn = rand(i, 21) * 6, c = Math.cos(turn), q = Math.sin(turn), sy = s * (0.94 + rand(i, 22) * 0.12), x0 = Math.cos(at) * r, z0 = Math.sin(at) * r;
    return surface(nu, nv, (u, v) => { const [x, y, z] = f(u, v); return [(x * c + z * q) * s + x0, y * sy, (z * c - x * q) * s + z0]; });
  }));
}
const rosette = (u: number, v: number): Point => { const a = -u * TAU, turns = v * 2.6, step = 0.5 + 0.5 * Math.cos((turns - Math.floor(turns)) * TAU), rr = 0.36 * (1 - v) ** 0.72 * (0.9 + 0.16 * step) * (1 + 0.17 * Math.cos(a * 8 + v * 7)); return [Math.cos(a) * rr, 0.5 * v ** 1.05, Math.sin(a) * rr]; };
const cherry = (u: number, v: number): Point => { const a = -u * TAU, t = (v - 0.5) * Math.PI, d = Math.cos(t) * 0.2 * (1 + 0.035 * Math.cos(a * 2)), y = Math.sin(t) * 0.2; return [Math.cos(a) * d, 0.53 + y * 0.94 - (y > 0 ? 0.075 * Math.exp(-((d / 0.055) ** 2)) : 0), Math.sin(a) * d]; };
const stem = (u: number, v: number): Point => { const a = -u * TAU, w = 0.011 * (1 + 0.5 * v ** 6); return [0.17 * v ** 2 + Math.cos(a) * w, 0.63 + 0.38 * v - 0.03 * v * v, -0.02 * v + Math.sin(a) * w]; };

const stand = (r: number) => { const p = [[0, -0.16], [r * 0.7, -0.15], [r - 0.12, -0.05], [r, 0.09], [r - 0.03, 0.115], [r - 0.16, 0.02], [r - 0.42, -0.02], [0, -0.02]]; return surface(120, p.length - 1, (u, v) => { const a = -u * TAU, [q, y] = p[Math.round(v * (p.length - 1))]; return [Math.cos(a) * q, y, Math.sin(a) * q]; }); };

/** Twisted wax with a soft melted lip round a shallow pool, and runs that have set down the side. Unit height. */
function wax() {
  const nv = 72, top = [[1.05, 0.972], [1.0, 0.99], [0.82, 1.0], [0.6, 0.984], [0, 0.966]], runs = [[0.6, 0.34, 0.3], [2.3, 0.16, 0.24], [3.9, 0.5, 0.26], [5.2, 0.22, 0.22]];
  return surface(60, nv, (u, v) => {
    const a = -u * TAU, j = Math.round(v * nv), k = j - (nv - 4), [round, y] = k >= 0 ? top[k] : [1, (j / (nv - 4)) * 0.955]; let r = 0.042 * (1 + 0.06 * Math.cos(a * 4 + y * 17)) * round;
    if (k < 3) for (const [at, len, wide] of runs) { let x = Math.abs((-a % TAU) - at); if (x > Math.PI) x = TAU - x; const down = (1 - y) / len; if (down < 1.1) r += 0.0085 * Math.exp(-((x / wide) ** 2)) * (0.75 + 0.6 * Math.exp(-(((down - 0.88) / 0.16) ** 2))) * Math.sqrt(Math.max(0, 1 - (Math.max(0, down - 0.85) / 0.25) ** 2)); }
    return [Math.cos(a) * r, y - 0.5, Math.sin(a) * r];
  });
}

export type CakeShapes = Record<"side" | "lid" | "glaze" | "piping" | "stand" | "swirls" | "cherries" | "stems" | "wax", Shape>;
export const buildCake = (): CakeShapes => ({
  side: side(RADIUS, TOP), lid: lid(RADIUS, TOP), glaze: glaze(RADIUS, TOP, 34, 0.85, 0.12), piping: piping(RADIUS + 0.06, 0.09, 0.15, 76), stand: stand(RADIUS + 0.95), wax: wax(),
  swirls: ring(12, RADIUS + 0.48, 0.92, 72, 34, rosette), cherries: ring(12, RADIUS + 0.48, 0.92, 32, 22, cherry), stems: ring(12, RADIUS + 0.48, 0.92, 7, 14, stem),
});

// ---------------------------------------------------------------- surface marks
/** Spatula marks on the wall and turntable strokes on top, painted off screen. Null where the browser cannot do that in a worker. */
export function paintMarks(): { wall: ImageBitmap; top: ImageBitmap } | null {
  if (typeof OffscreenCanvas === "undefined") return null;
  const wall = new OffscreenCanvas(1024, 256), x = wall.getContext("2d"), lidCanvas = new OffscreenCanvas(1024, 1024), t = lidCanvas.getContext("2d"); if (!x || !t) return null;
  x.fillStyle = t.fillStyle = "#808080"; x.fillRect(0, 0, 1024, 256); t.fillRect(0, 0, 1024, 1024); t.lineCap = "round";
  for (let i = 0; i < 420; i++) { const y = rand(i, 1) * 256, w = 120 + rand(i, 2) * 520, x0 = rand(i, 3) * 1024, h = 0.6 + rand(i, 4) * 4.5, s = rand(i, 5) > 0.5 ? "255,255,255" : "0,0,0"; for (const off of [0, -1024]) { const g = x.createLinearGradient(x0 + off, 0, x0 + off + w, 0); g.addColorStop(0, `rgba(${s},0)`); g.addColorStop(0.3, `rgba(${s},.17)`); g.addColorStop(1, `rgba(${s},0)`); x.fillStyle = g; x.beginPath(); x.ellipse(x0 + off + w / 2, y, w / 2, h, (rand(i, 6) - 0.5) * 0.03, 0, TAU); x.fill(); } }
  const d = x.getImageData(0, 0, 1024, 256); for (let i = 0; i < d.data.length; i += 4) { const n = (rand(i, 8) - 0.5) * 13; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0);
  for (let i = 0; i < 900; i++) { const r = 10 + rand(i, 1) * 505, a = rand(i, 2) * TAU, l = 0.25 + rand(i, 3) * 1.3; t.lineWidth = 1 + rand(i, 4) * 7; t.strokeStyle = `rgba(${rand(i, 5) > 0.5 ? "255,255,255" : "0,0,0"},${0.05 + rand(i, 6) * 0.11})`; t.beginPath(); t.arc(512, 512, r, a, a + l); t.stroke(); }
  return { wall: wall.transferToImageBitmap(), top: lidCanvas.transferToImageBitmap() };
}
