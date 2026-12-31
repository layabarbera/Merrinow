"use client";
import { useMemo } from "react";
import * as THREE from "three";
import Stage from "./Stage";
import { Shadow } from "./parts";
/* The pad, envelope and gift box, photographed piece by piece by scripts/ways.mjs. Never loaded by visitors. */
const PAPER = "#f6ecda", BLUE = "#1c2bd0", SATIN = "#f2bd2e";
const dice = () => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
function useGrain(size = 512, fibre = 1) {
  return useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d")!, d = x.createImageData(size, size), r = dice(); for (let i = 0; i < size * size; i++) { const v = 128 + (r() - 0.5) * 60; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); x.globalAlpha = 0.16; for (let i = 0; i < 900 * fibre; i++) { x.strokeStyle = r() > 0.5 ? "#fff" : "#000"; x.beginPath(); const a = r() * size, b = r() * size; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 26, b + (r() - 0.5) * 26); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, [size, fibre]);
}
const Paper = ({ color = PAPER, map }: { color?: string; map?: THREE.Texture }) => { const grain = useGrain(); return <meshStandardMaterial color={color} map={map} roughness={0.86} bumpMap={grain} bumpScale={0.7} side={THREE.DoubleSide} />; };
const Wall = ({ opacity = 0.34 }: { opacity?: number }) => <mesh receiveShadow position-z={-0.02}><planeGeometry args={[12, 12]} /><shadowMaterial opacity={opacity} color="#30000c" /></mesh>;

/* A sticky note: glued at the top, lifting towards the bottom. */
function noteShape(lift: number) { const g = new THREE.PlaneGeometry(3.3, 3.3, 24, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = Math.max(0, (0.9 - y) / 2.55); p.setZ(i, lift * t * t * (1 + x * 0.07)); p.setY(i, y + lift * 0.16 * t ** 3); } g.computeVertexNormals(); return g; }
function Pen() { return <group position={[2.02, -0.35, 0.2]} rotation-z={-0.13}>
  <mesh castShadow><capsuleGeometry args={[0.115, 2.5, 12, 40]} /><meshPhysicalMaterial color={BLUE} roughness={0.18} clearcoat={1} /></mesh><mesh position-y={0.25} rotation-x={Math.PI / 2}><torusGeometry args={[0.118, 0.018, 12, 50]} /><meshStandardMaterial color="#d9a441" metalness={1} roughness={0.2} /></mesh>
  <mesh position-y={-1.52} rotation-x={Math.PI} castShadow><coneGeometry args={[0.105, 0.42, 40]} /><meshStandardMaterial color="#d9a441" metalness={1} roughness={0.22} /></mesh><mesh position={[0, 0.85, 0.135]} castShadow><capsuleGeometry args={[0.032, 0.95, 8, 16]} /><meshStandardMaterial color="#d9a441" metalness={1} roughness={0.22} /></mesh></group>; }
function Pad() { const top = useMemo(() => noteShape(0.34), []); return <><Wall />{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[Math.sin(i * 9) * 0.012, Math.cos(i * 7) * 0.012, 0.018 + i * 0.034]} castShadow receiveShadow><boxGeometry args={[3.3, 3.3, 0.028]} /><Paper color={i % 2 ? "#f0c22a" : "#ffd447"} /></mesh>)}<mesh geometry={top} position-z={0.32} castShadow receiveShadow><Paper color="#ffd84d" /></mesh><Pen /></>; }
function Note() { const g = useMemo(() => noteShape(0.8), []); return <mesh geometry={g} position-z={0.35}><Paper color="#ffd84d" /></mesh>; }

/* The envelope: 4.3 wide, from y -2.35 to 0.6, with the flap folding on its top edge. */
const L = -2.15, R = 2.15, B = -2.35, T = 0.6;
const cut = (points: number[][], tip = 0) => { const s = new THREE.Shape(); points.forEach(([x, y], i) => { const [ax, ay] = points[(i + points.length - 1) % points.length], [bx, by] = points[(i + 1) % points.length], r = i === tip ? 0.42 : 0.07, a = Math.hypot(ax - x, ay - y), b = Math.hypot(bx - x, by - y), from = [x + ((ax - x) / a) * r, y + ((ay - y) / a) * r], to = [x + ((bx - x) / b) * r, y + ((by - y) / b) * r]; if (i) s.lineTo(from[0], from[1]); else s.moveTo(from[0], from[1]); s.quadraticCurveTo(x, y, to[0], to[1]); }); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 20 }); return g; };
function useLiner() { return useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; x.fillStyle = "#2536f0"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#ffdf4f"; for (const [a, b] of [[64, 64], [192, 192]]) { x.beginPath(); x.arc(a, b, 26, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.7, 1.7); return t; }, []); }
function EnvelopeBack() { const liner = useLiner(), g = useMemo(() => cut([[L, B], [R, B], [R, T], [L, T]], -1), []), i = useMemo(() => cut([[L + 0.13, B + 0.1], [R - 0.13, B + 0.1], [R - 0.13, T - 0.06], [L + 0.13, T - 0.06]], -1), []); return <><Wall /><mesh geometry={g} castShadow receiveShadow><Paper /></mesh><mesh geometry={i} position-z={0.02} receiveShadow><Paper color="#fff" map={liner} /></mesh></>; }
function EnvelopeFront() { const [a, b, c] = useMemo(() => [cut([[0.1, -0.72], [L, T], [L, B]]), cut([[-0.1, -0.72], [R, B], [R, T]]), cut([[0, -0.42], [L, B], [R, B]])], []); return <><mesh geometry={a} position-z={0.1} castShadow receiveShadow><Paper /></mesh><mesh geometry={b} position-z={0.1} castShadow receiveShadow><Paper /></mesh><mesh geometry={c} position-z={0.2} castShadow receiveShadow><Paper color="#f9f1e2" /></mesh></>; }
function Flap() { const g = useMemo(() => cut([[0, -1.2], [R, T], [L, T]]), []); return <mesh geometry={g}><Paper color="#fbf4e7" /></mesh>; }
function FlapOpen() { const liner = useLiner(), g = useMemo(() => cut([[0, 2.4], [L, T], [R, T]]), []), i = useMemo(() => cut([[0, 2.2], [L + 0.26, T + 0.02], [R - 0.26, T + 0.02]]), []); return <><Wall opacity={0.28} /><mesh geometry={g} castShadow receiveShadow><Paper /></mesh><mesh geometry={i} position-z={0.02}><Paper color="#fff" map={liner} /></mesh></>; }
function Seal() {
  const [wax, heart] = useMemo(() => {
    const g = new THREE.CircleGeometry(1, 220, 0, Math.PI * 2), pos: number[] = [], idx: number[] = [], N = 220, M = 60; g.dispose();
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, k = j / M, edge = 0.5 + Math.sin(a * 3 + 1) * 0.028 + Math.sin(a * 5) * 0.02 + Math.sin(a * 8 + 2) * 0.01, r = k * edge, rim = Math.exp(-(((k - 0.86) / 0.09) ** 2)) * 0.075, z = 0.1 * Math.sqrt(Math.max(0, 1 - k ** 14)) + rim - (k < 0.74 ? 0.035 * Math.min(1, (0.74 - k) / 0.05) : 0); pos.push(Math.cos(a) * r, Math.sin(a) * r, z); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const w = new THREE.BufferGeometry(); w.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); w.setIndex(idx); w.computeVertexNormals();
    const s = new THREE.Shape(); s.moveTo(0, -0.2); s.bezierCurveTo(-0.34, 0.02, -0.2, 0.26, 0, 0.1); s.bezierCurveTo(0.2, 0.26, 0.34, 0.02, 0, -0.2); return [w, new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 8, curveSegments: 40 })];
  }, []);
  const m = <meshPhysicalMaterial color="#a4061f" roughness={0.27} clearcoat={0.7} clearcoatRoughness={0.2} />;
  return <group position={[0, -1.02, 0.05]}><Wall opacity={0.3} /><mesh geometry={wax} castShadow receiveShadow>{m}</mesh><mesh geometry={heart} position-z={0.06} castShadow>{m}</mesh></group>;
}

/* The box: walls in two halves so a gift can rise between them, and a lid with a satin bow. */
const W = 2.5, H = 2.15, F = -2.05;
const Card = ({ color = BLUE }: { color?: string }) => { const grain = useGrain(256, 0.3); return <meshPhysicalMaterial color={color} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.4} bumpMap={grain} bumpScale={0.25} />; };
const Satin = () => <meshPhysicalMaterial color={SATIN} roughness={0.36} sheen={1} sheenRoughness={0.3} sheenColor="#fff2b8" clearcoat={0.25} side={THREE.DoubleSide} />;
const Side = ({ turn, ribbon = true }: { turn: number; ribbon?: boolean }) => <group rotation-y={turn}><mesh position={[0, F + H / 2, W / 2 - 0.03]} castShadow receiveShadow><boxGeometry args={[W, H, 0.06]} /><Card /></mesh>{ribbon && <mesh position={[0, F + H / 2, W / 2 + 0.008]}><boxGeometry args={[0.42, H, 0.018]} /><Satin /></mesh>}</group>;
const YAW = -Math.PI / 4 + 0.16;
function BoxBack() { return <><Shadow r={2.15} y={F + 0.01} opacity={0.5} /><group rotation-y={YAW}><Side turn={Math.PI} ribbon={false} /><Side turn={-Math.PI / 2} ribbon={false} /><mesh position-y={F + 0.03}><boxGeometry args={[W, 0.06, W]} /><Card color="#121b86" /></mesh></group></>; }
function BoxFront() { return <group rotation-y={YAW}><Side turn={0} /><Side turn={Math.PI / 2} /></group>; }
/* A strip of ribbon along a path in the x-y plane, w wide in z, slightly cupped. */
function strip(path: THREE.Vector2[], w: number, taper = 0.45) {
  const c = new THREE.SplineCurve(path), N = 90, M = 12, pos: number[] = [], idx: number[] = [], pts = c.getPoints(N);
  for (let i = 0; i <= N; i++) { const p = pts[i], q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)], l = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / l, ny = (q.x - o.x) / l, t = i / N, k = taper + (1 - taper) * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6; for (let j = 0; j <= M; j++) { const v = (j / M) * 2 - 1, cup = v * v * 0.045; pos.push(p.x + nx * cup, p.y + ny * cup, v * w * 0.5 * k); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function Bow() {
  const [loop, small, tail] = useMemo(() => { const v = (a: number[][]) => a.map(([x, y]) => new THREE.Vector2(x, y)); return [strip(v([[0, 0.02], [0.35, 0.34], [0.85, 0.62], [1.18, 0.5], [1.14, 0.2], [0.75, 0.06], [0.35, 0.03], [0, 0.02]]), 0.46), strip(v([[0, 0.06], [0.2, 0.42], [0.52, 0.8], [0.78, 0.78], [0.76, 0.5], [0.45, 0.24], [0.2, 0.1], [0, 0.06]]), 0.42), strip(v([[0, 0.05], [0.4, 0.09], [0.85, 0.02], [1.25, 0.05]]), 0.42, 0.75)]; }, []);
  return <group>{[0.15, Math.PI + 0.15, Math.PI / 2 + 0.2, -Math.PI / 2 + 0.1].map((r) => <mesh key={r} geometry={loop} rotation-y={r} castShadow receiveShadow><Satin /></mesh>)}{[0.95, 0.95 + Math.PI, -0.65, -0.65 + Math.PI].map((r) => <mesh key={r} geometry={small} rotation-y={r} castShadow receiveShadow><Satin /></mesh>)}{[-0.55, 2.2].map((r) => <mesh key={r} geometry={tail} rotation-y={r} castShadow><Satin /></mesh>)}<mesh position-y={0.2} scale={[1, 0.8, 1]} castShadow><sphereGeometry args={[0.24, 40, 30]} /><Satin /></mesh></group>;
}
function Lid() { const w = W + 0.16, y = F + H; return <group rotation-y={YAW}><mesh position-y={y - 0.12} castShadow receiveShadow><boxGeometry args={[w, 0.56, w]} /><Card /></mesh>{[0, Math.PI / 2].map((r) => <group key={r} rotation-y={r}><mesh position-y={y + 0.168} receiveShadow><boxGeometry args={[0.43, 0.016, w + 0.03]} /><Satin /></mesh><mesh position={[0, y - 0.12, w / 2 + 0.008]}><boxGeometry args={[0.43, 0.57, 0.018]} /><Satin /></mesh></group>)}<group position-y={y + 0.18}><Bow /></group></group>; }

const SAUCER = new THREE.SplineCurve([[0, 0.02], [0.95, 0.02], [1.08, 0.07], [1.2, 0.03], [1.7, 0.13], [2.12, 0.33], [2.17, 0.32], [1.75, 0.05], [1.1, -0.1], [0, -0.1]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(160);
/* The mug for the "buy me a coffee" section: glazed, with a heart poured into the milk. */
function Coffee() {
  const [body, top] = useMemo(() => {
    const v = [[0, -1.5], [0.82, -1.5], [0.9, -1.46], [0.98, -1.34], [1.2, -0.9], [1.32, -0.2], [1.34, 0.95], [1.32, 1.02], [1.25, 1.03], [1.2, 0.96], [1.18, -0.2], [1.05, -0.85], [0, -1.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d")!, g = x.createRadialGradient(512, 512, 120, 512, 512, 512);
    g.addColorStop(0, "#a4622c"); g.addColorStop(0.82, "#8a4a1c"); g.addColorStop(0.94, "#5d2c0e"); g.addColorStop(1, "#c08a55"); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
    const heart = (k: number) => { x.beginPath(); x.moveTo(512, 512 + 270 * k); x.bezierCurveTo(512 - 430 * k, 512 - 20 * k, 512 - 230 * k, 512 - 330 * k, 512, 512 - 130 * k); x.bezierCurveTo(512 + 230 * k, 512 - 330 * k, 512 + 430 * k, 512 - 20 * k, 512, 512 + 270 * k); };
    x.filter = "blur(5px)"; for (const [k, f] of [[1.18, "#e8c79c"], [1.06, "#8f5021"], [0.96, "#fbeedb"]] as const) { heart(k); x.fillStyle = f; x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [new THREE.LatheGeometry(new THREE.SplineCurve(v).getPoints(160), 160), t];
  }, []);
  const glaze = <meshPhysicalMaterial color="#ffcf2e" roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} side={THREE.DoubleSide} />;
  const ear = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.22, 0.62], [1.62, 0.72], [2.02, 0.45], [2.05, -0.1], [1.72, -0.55], [1.2, -0.66]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 120, 0.17, 28), []);
  return <group position-y={0.1} rotation-y={-0.35}><Shadow r={2.75} y={-1.72} opacity={0.3} />
    <mesh geometry={body} castShadow receiveShadow>{glaze}</mesh><mesh geometry={ear} castShadow receiveShadow>{glaze}</mesh>
    <mesh position-y={0.8} rotation={[-Math.PI / 2, 0, 0.35]} receiveShadow><circleGeometry args={[1.2, 120]} /><meshPhysicalMaterial map={top} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.25} /></mesh>
    <mesh position-y={-1.62} castShadow receiveShadow><latheGeometry args={[SAUCER, 160]} /><meshPhysicalMaterial side={THREE.DoubleSide} color="#d00530" roughness={0.22} clearcoat={1} clearcoatRoughness={0.08} /></mesh></group>;
}
/* Party strings: cloth flags with a sewn hem, and glass bulbs that are switched on. Both hang from y 2.25. */
const FLAGS: Record<string, [string, string, "plain" | "dots" | "stripes"]> = { cherry: ["#d0082f", "#fff1e4", "dots"], blue: ["#2536f0", "#ffdf4f", "plain"], butter: ["#ffcf33", "#d00530", "plain"], cream: ["#fff3e6", "#ff6fae", "stripes"], violet: ["#6f24e0", "#ffd6ea", "dots"] };
function Flag({ color }: { color: string }) {
  const [base, ink, pattern] = FLAGS[color], grain = useGrain(512, 0.4);
  const [cloth, map] = useMemo(() => {
    const W2 = 1.72, H2 = 4.1, N = 90, M = 110, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = (j / M) * 0.975, u = (i / N) * 2 - 1, half = W2 * (1 - v), x = u * half, y = 2.18 - H2 * v + 0.05 * v ** 8 * u * u, fold = Math.min(1, v * 2.2); pos.push(x + 0.05 * Math.sin(v * 5) * fold, y, fold * (0.2 * Math.sin(x * 3.3 + v * 2.1 + 0.6) + 0.09 * Math.sin(x * 6.1 - v * 3.4)) + 0.25 * v * v); uv.push(x / (2 * W2) + 0.5, 1 - v); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1220; const x = c.getContext("2d")!; x.fillStyle = base; x.fillRect(0, 0, 1024, 1220); x.fillStyle = ink;
    if (pattern === "dots") for (let r = 0; r < 9; r++) for (let q = -1; q < 7; q++) { x.beginPath(); x.arc(q * 170 + (r % 2 ? 85 : 0) + 85, 150 + r * 140, 34, 0, 7); x.fill(); }
    if (pattern === "stripes") for (let q = 0; q < 9; q++) x.fillRect(q * 128 - 8, 0, 56, 1220);
    // The seam runs just inside the edge.
    x.strokeStyle = "#0003"; x.lineWidth = 9; const seam = () => { x.beginPath(); x.moveTo(74, 30); x.lineTo(512, 1078); x.lineTo(950, 30); x.stroke(); }; seam(); x.strokeStyle = "#ffffffd0"; x.lineWidth = 6; x.setLineDash([24, 15]); seam();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [g, t];
  }, [base, ink, pattern]);
  return <><mesh geometry={cloth} castShadow receiveShadow><meshStandardMaterial map={map} roughness={0.88} bumpMap={grain} bumpScale={0.9} side={THREE.DoubleSide} /></mesh><mesh position={[0, 2.18, 0.02]} rotation-z={Math.PI / 2} castShadow receiveShadow><capsuleGeometry args={[0.17, 3.3, 16, 40]} /><meshStandardMaterial color={base} roughness={0.88} bumpMap={grain} bumpScale={0.9} /></mesh></>;
}
const GLASS = [[0.4, 0.95], [0.44, 0.7], [0.72, 0.2], [1.08, -0.45], [1.16, -0.95], [0.98, -1.5], [0.55, -1.86], [0, -1.98]];
const BULBS: Record<string, string> = { amber: "#ffb02e", rose: "#ff4f86", sky: "#3fb8ff", mint: "#3fe39c", violet: "#a068ff" };
function Bulb({ color }: { color: string }) {
  const c = BULBS[color], [face, glow] = useMemo(() => {
    // What the eye sees through lit glass: white at the wire, full colour around it, and a brighter edge.
    const half = new THREE.SplineCurve(GLASS.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90), g = new THREE.ShapeGeometry(new THREE.Shape([...half, ...half.map((v) => new THREE.Vector2(-v.x, v.y)).reverse()])), q = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 3 + 0.5, (q.getY(i) + 2) / 3);
    const e = document.createElement("canvas"); e.width = e.height = 768; const x = e.getContext("2d")!, y = 768 - ((-0.55 + 2) / 3) * 768, f = x.createRadialGradient(384, y, 10, 384, y, 360), k = (t: number) => `#${new THREE.Color(c).lerp(new THREE.Color("#fffdf2"), t).getHexString()}`;
    f.addColorStop(0, "#fffef6"); f.addColorStop(0.22, k(0.85)); f.addColorStop(0.5, k(0.4)); f.addColorStop(0.78, k(0.05)); f.addColorStop(1, k(0)); x.fillStyle = f; x.fillRect(0, 0, 768, 768);
    const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return [g, t];
  }, [c]);
  const [glass, wire, thread] = useMemo(() => {
    const line = (a: number[][]) => new THREE.LatheGeometry(new THREE.SplineCurve(a.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90), 120);
    return [line(GLASS),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.2, 0.85], [-0.34, 0.1], [-0.3, -0.75], [-0.14, -0.3], [0, -0.85], [0.14, -0.3], [0.3, -0.75], [0.34, 0.1], [0.2, 0.85]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 160, 0.035, 12),
      line([[0.44, 1.28], [0.5, 1.22], [0.44, 1.16], [0.5, 1.1], [0.44, 1.04], [0.5, 0.98], [0.42, 0.92]])];
  }, []);
  return <group>
    <mesh position-y={1.76} castShadow><cylinderGeometry args={[0.44, 0.52, 0.98, 60]} /><meshPhysicalMaterial color="#1b1014" roughness={0.45} clearcoat={0.5} /></mesh><mesh position-y={2.27}><sphereGeometry args={[0.44, 50, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#1b1014" roughness={0.45} clearcoat={0.5} /></mesh><mesh geometry={thread}><meshStandardMaterial color="#d9a441" metalness={1} roughness={0.25} /></mesh>
    <mesh geometry={face}><meshBasicMaterial map={glow} transparent toneMapped={false} depthWrite={false} /></mesh>
    <mesh geometry={wire} renderOrder={6}><meshBasicMaterial color="#fffbe8" toneMapped={false} depthTest={false} transparent /></mesh>
    <mesh geometry={glass} renderOrder={7}><meshPhysicalMaterial color={c} transparent opacity={0.16} roughness={0.04} clearcoat={1} clearcoatRoughness={0.03} depthWrite={false} /></mesh>
  </group>;
}
const SHOTS: Record<string, () => React.ReactNode> = { pad: Pad, note: Note, envback: EnvelopeBack, envfront: EnvelopeFront, flap: Flap, flapopen: FlapOpen, seal: Seal, boxback: BoxBack, boxfront: BoxFront, lid: Lid, coffee: Coffee };
export default function WaysShot({ kind }: { kind: string }) {
  const [what, color] = kind.split("-"), Shot = SHOTS[kind], box = ["boxback", "boxfront", "lid"].includes(kind), cup = kind === "coffee";
  return <Stage studio="photo" label="" sun={box || cup ? undefined : [-3, 4.2, 8]} camera={cup ? [0, 9.5, 13.5] : box ? [0, 5.4, 15] : [0, 0, 20]} fov={cup ? 19.5 : box ? 20 : 14.82} className="size-full">{what === "flag" ? <Flag color={color} /> : what === "bulb" ? <Bulb color={color} /> : <Shot />}</Stage>;
}
