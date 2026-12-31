/* eslint-disable react-hooks/immutability -- three.js objects are changed in place on every frame, by design */
"use client";
/* Development only: the 60 second motion graphics ad, drawn one exact frame at a time by scripts/ad.mjs. The cards are cut from the real site. */
import { Environment, Lightformer, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { rand } from "./parts";

const W = 1080, H = 1920, TAU = Math.PI * 2;
/** When each shot begins. 120 beats a minute, so every whole and half second is on the beat. */
const AT = { problem: 0, logo: 6, dates: 11, page: 19, share: 26.5, midnight: 32, wishes: 36, gifts: 46, safe: 51, end: 55, stop: 60 };
export const clamp = (x: number) => Math.min(1, Math.max(0, x)), mix = THREE.MathUtils.lerp;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
export const expo = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - 2 ** (-9 * x)), dive = (x: number) => { const t = clamp(x); return t * t * t; };
/** Overshoots a little, then settles, like something with weight. */
export const spring = (t: number, k = 7, w = 9) => (t <= 0 ? 0 : 1 - Math.exp(-k * t) * Math.cos(w * t));
export type Pose = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };
export const pose = (g: THREE.Object3D, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }: Pose) => { g.visible = s > 0.002; g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(Math.max(s, 0.001)); };
export const kids = (r: React.RefObject<THREE.Group | null>, fn: (g: THREE.Object3D, i: number) => void) => r.current!.children.forEach(fn);

/* ------------------------------------------------------------------ cards */
const url = (n: string) => `/ad/${n}.png`, many = (n: string, k: number, from = 0) => Array.from({ length: k }, (_, i) => `${n}${i + from}`);
export const PARTY = many("party", 12), MONTHS = many("month", 12), TEARS = ["tear11", "tear12", "tear13", "tear14"], STRIPS = many("strip", 8), STORIES = many("story", 3), GIFTS = ["birthstone", "crown", "watch", "teddy", "vinyl", "bouquet", "trophy", "giftbox"];
const ALL = [...PARTY, ...MONTHS, ...TEARS, ...STRIPS, ...STORIES, "note0", "note1", "bignote", "letter", "envelope", "chat", "door0", "door1", "phone-live", "phone-wait", "lantern-amber", "lantern-coral", "lantern-rose", ...GIFTS.map((g) => `gift-${g}`)];
export const useCards = (names = ALL) => { const t = useTexture(names.map(url)); return useMemo(() => { t.forEach((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 16; }); return Object.fromEntries(names.map((n, i) => [n, t[i]])) as Record<string, THREE.Texture>; }, [t, names]); };
const aspect = (t: THREE.Texture) => { const i = t.image as { width: number; height: number }; return i.height / i.width; };
const plane = new THREE.PlaneGeometry(1, 1), EDGE = 5;
/** A real card: printed face, clear coat that catches the light, a visible edge, and a shadow. */
export function Card({ t, w, gloss = 0.7, thick = 0.028 }: { t: THREE.Texture; w: number; gloss?: number; thick?: number }) {
  const h = w * aspect(t), edge = useRef<THREE.InstancedMesh>(null);
  useEffect(() => { const m = new THREE.Matrix4(); for (let i = 0; i < EDGE; i++) edge.current!.setMatrixAt(i, m.makeTranslation(0, 0, (-(i + 1) / EDGE) * thick)); edge.current!.instanceMatrix.needsUpdate = true; }, [thick]);
  return <group>
    <mesh geometry={plane} scale={[w, h, 1]} castShadow receiveShadow><meshPhysicalMaterial map={t} emissiveMap={t} emissive="#ffffff" emissiveIntensity={0.56} color="#ececec" roughness={0.5} clearcoat={gloss} clearcoatRoughness={0.14} alphaTest={0.5} side={THREE.DoubleSide} /></mesh>
    <group scale={[w, h, 1]}><instancedMesh ref={edge} args={[plane, undefined, EDGE]} frustumCulled={false}><meshBasicMaterial map={t} color="#8f8088" alphaTest={0.5} side={THREE.DoubleSide} /></instancedMesh></group>
  </group>;
}
type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
export function useDrawn(list: { w: number; h: number; draw: Draw }[]) {
  return useMemo(() => list.map(({ w, h, draw }) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }), [list]);
}
export const body = () => getComputedStyle(document.body).fontFamily;
export const round = (x: CanvasRenderingContext2D, w: number, h: number, r: number, fill: string) => { x.fillStyle = fill; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, r); x.fill(); };

/* ------------------------------------------------------------------ words, fixed to the lens, one letter at a time */
type Words = { text: string; from: number; to: number; y: number; size: number; color: string; font?: "display" | "body"; type?: boolean; pill?: string; step?: number };
const glyphs = new Map<string, { t: THREE.Texture; w: number; h: number; adv: number }>();
function glyph(ch: string, font: string) {
  const key = ch + font; let g = glyphs.get(key); if (g) return g;
  const c = document.createElement("canvas"), x = c.getContext("2d")!; x.font = font; const adv = x.measureText(ch).width; c.width = Math.ceil(adv + 60); c.height = 300; const y = c.getContext("2d")!; y.font = font; y.textBaseline = "alphabetic"; y.fillStyle = "#fff"; y.fillText(ch, 30, 205);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; g = { t, w: c.width / 200, h: 1.5, adv: adv / 200 }; glyphs.set(key, g); return g;
}
export function Say({ text, from, to, y, size, color, font = "display", type = false, pill, step = 0.028 }: Words) {
  const g = useRef<THREE.Group>(null), back = useRef<THREE.Mesh>(null);
  const set = useMemo(() => {
    const f = font === "display" ? "200px Reel" : `700 200px ${body()}`, x = document.createElement("canvas").getContext("2d")!; x.font = f; const all = x.measureText(text).width / 200, fit = Math.min(size, 2.62 / all);
    return { fit, all, list: [...text].map((ch, i) => { const q = glyph(ch, f); return { ...q, x: x.measureText(text.slice(0, i)).width / 200 + q.adv / 2 - all / 2, ch }; }) };
  }, [text, size, font]);
  const shape = useMemo(() => { if (!pill) return null; const w = (set.all + 0.95) * set.fit, h = set.fit * 1.75, r = h / 2, s = new THREE.Shape(); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, -Math.PI / 2 + TAU, false); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); return new THREE.ShapeGeometry(s, 40); }, [pill, set]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, on = t >= from && t < to + 0.45; g.current!.visible = on; if (!on) return;
    kids(g, (m, i) => { if (i >= set.list.length) return; const l = set.list[i], q = t - from - (type ? 0.05 : step) * i - (pill ? 0.16 : 0), gone = dive((t - to - i * 0.008) / 0.32), mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (type) { m.position.set(l.x * set.fit, 0, 0); mat.opacity = q > 0 ? 1 - gone : 0; m.scale.set(l.w * set.fit, l.h * set.fit, 1); return; }
      const k = spring(q, 8.5, 8), up = expo(q / 0.6); m.position.set(l.x * set.fit, (1 - k) * -0.55 * set.fit + gone * 0.5 * set.fit, 0); m.rotation.set((1 - up) * -1.35, 0, 0); m.scale.set(l.w * set.fit, l.h * set.fit, 1); mat.opacity = clamp(q * 9) * (1 - gone); });
    if (back.current) { const k = spring(t - from, 8, 9) * (1 - dive((t - to) / 0.3)); back.current.scale.set(Math.max(k, 0.001), Math.max(k, 0.001), 1); }
  });
  return <group ref={g} position={[0, y, 0]} visible={false}>{set.list.map((l, i) => <mesh key={i} geometry={plane} renderOrder={101}><meshBasicMaterial map={l.t} color={color} transparent opacity={0} depthTest={false} depthWrite={false} /></mesh>)}{shape && <mesh ref={back} geometry={shape} renderOrder={100}><meshBasicMaterial color={pill} transparent depthTest={false} depthWrite={false} /></mesh>}</group>;
}

/* ------------------------------------------------------------------ the shots */
/** Kept a moment past its end, so what leaves is still seen leaving. */
export function Shot({ from, to, late = 0.5, children }: { from: number; to: number; late?: number; children: ReactNode }) { const g = useRef<THREE.Group>(null); useFrame(({ clock }) => { g.current!.visible = clock.elapsedTime >= from - 0.05 && clock.elapsedTime < to + late; }); return <group ref={g}>{children}</group>; }
type Kit = { c: Record<string, THREE.Texture> };

const HBD = ["hbd", "HBD 🎂", "happy bday", "hbd bro", "hbd!!", "bday today? hbd", "hb", "belated hbd 😅", "hbd x", "happy b’day", "hbd", "many more"];
const BUBBLES = HBD.map((text, i) => ({ w: Math.round(150 + text.length * 47), h: 170, draw: ((x, w, h) => { round(x, w, h, 80, i % 3 === 1 ? "#cfc6c4" : "#ffffff"); x.fillStyle = "#6d5f64"; x.font = `600 84px ${body()}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, h / 2 + 5); }) as Draw }));
function Problem() {
  const t = useDrawn(BUBBLES), g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const T = clock.elapsedTime; kids(g, (m, i) => { const q = T - 0.55 - i * 0.24, row = Math.floor(i / 2), side = i % 2 ? 1 : -1, fall = Math.min(1, q / 0.42), land = q > 0.42 ? Math.exp(-(q - 0.42) * 7) * Math.abs(Math.sin((q - 0.42) * 13)) * 0.32 : 0, y = -2.62 + row * 0.6, suck = dive((T - 5.15 - rand(i, 3) * 0.2) / 0.6), a = suck * 3 + i;
    const px = side * (0.62 + rand(i, 1) * 0.22), py = mix(5.2, y, fall * fall) + land, pz = (rand(i, 2) - 0.5) * 1.1; pose(m, { x: mix(px, Math.cos(a) * 0.4, suck) * (1 - suck), y: mix(py, 0.25, suck), z: pz * (1 - suck), rx: -0.12, ry: side * -0.22 + Math.sin(T + i) * 0.04, rz: (rand(i, 4) - 0.5) * 0.3 + suck * side * 2, s: q > 0 ? 1 - suck : 0 }); }); });
  return <group ref={g}>{t.map((x, i) => <group key={i}><Card t={x} w={BUBBLES[i].w / 440} gloss={0.4} thick={0.06} /></group>)}</group>;
}
/** A slow flight through a tunnel of cards. The middle stays clear for the words; near cards blur past the lens. */
function Tunnel({ c, list, from, n, rush = 0 }: Kit & { list: string[]; from: number; n: number; rush?: number }) {
  const g = useRef<THREE.Group>(null), L = 21;
  useFrame(({ clock }) => { const q = clock.elapsedTime - from; kids(g, (m, i) => { const a = i * 2.39996 + q * 0.05, travel = q * 0.85 + rush * (1 - Math.exp(-2.6 * Math.max(q, 0))), z = 4.5 - ((((i / n) * L - travel) % L) + L) % L, r = 2.15 + rand(i, 1) * 1.15 + Math.max(0, -z) * 0.055, k = expo((q - rand(i, 2) * 0.35) / 1.1); pose(m, { x: Math.cos(a) * r * 0.98, y: Math.sin(a) * r * 1.72, z: z - (1 - k) * 14, rx: Math.sin(a) * 0.32, ry: Math.cos(a) * -0.42 + Math.sin(q * 0.5 + i) * 0.12, rz: (rand(i, 3) - 0.5) * 0.5, s: k * smooth(-16.4, -13, z) * (1 - smooth(3.6, 4.4, z)) }); }); });
  return <group ref={g}>{Array.from({ length: n }, (_, i) => <group key={i}><Card t={c[list[i % list.length]]} w={/strip|chat|letter|door/.test(list[i % list.length]) ? 1.5 : 1.22} /></group>)}</group>;
}
export function Logo({ from, to, y = 0, size = 0.66, color = "#fff5fa" }: { from: number; to: number; y?: number; size?: number; color?: string }) {
  const flame = useRef<THREE.Mesh>(null), halo = useRef<THREE.Mesh>(null);
  const kit = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0.56); s.bezierCurveTo(0.14, 0.38, 0.19, 0.3, 0.19, 0.19); s.absarc(0, 0.19, 0.19, 0, -Math.PI, true); s.bezierCurveTo(-0.19, 0.3, -0.14, 0.38, 0, 0.56); const x = document.createElement("canvas").getContext("2d")!; x.font = "200px Reel"; const w = x.measureText("Merrınow").width / 200; return { g: new THREE.ShapeGeometry(s, 24), x: (x.measureText("Merr").width + x.measureText("ı").width / 2) / 200 - w / 2, fit: Math.min(size, 2.62 / w) }; }, [size]);
  const glow = useDrawn(useMemo(() => [{ w: 256, h: 256, draw: ((x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,190,90,.85)"); g.addColorStop(0.35, "rgba(255,140,50,.3)"); g.addColorStop(1, "rgba(255,120,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }) as Draw }], []))[0];
  useFrame(({ clock }) => { const t = clock.elapsedTime, k = spring(t - from - 0.55, 6, 11) * (1 - dive((t - to) / 0.3)), f = 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 23) * 0.03; for (const m of [flame, halo]) m.current!.visible = k > 0.01 && t < to + 0.4; flame.current!.scale.set(kit.fit * k * 0.78, kit.fit * k * f * 0.78, 1); flame.current!.rotation.z = Math.sin(t * 4) * 0.07; halo.current!.scale.setScalar(kit.fit * 2.6 * k * f); });
  return <group><Say text="Merrınow" from={from} to={to} y={y} size={size} color={color} step={0.05} /><mesh ref={halo} geometry={plane} position={[kit.x * kit.fit, y + kit.fit * 0.5, 0]} renderOrder={102}><meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} /></mesh>
    {/* The flame sits on the dotless i, as in the site's own logo. */}<mesh ref={flame} geometry={kit.g} position={[kit.x * kit.fit, y + kit.fit * 0.29, 0]} renderOrder={103}><meshBasicMaterial color="#ffdf4f" depthTest={false} transparent /></mesh></group>;
}
function Dates({ c }: Kit) {
  const wall = useRef<THREE.Group>(null), tears = useRef<THREE.Group>(null), sky = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime - AT.dates, away = smooth(3.75, 4.7, t);
    wall.current!.rotation.set(mix(-0.62, -0.2, smooth(0, 3.6, t)), mix(0.62, -0.25, smooth(0, 4, t)), mix(-0.22, 0.05, smooth(0, 4, t))); wall.current!.position.set(0, mix(-1.55, -1.15, smooth(0, 4, t)), -away * 9);
    kids(wall, (m, i) => { const col = (i % 3) - 1, row = 1.5 - Math.floor(i / 3), k = spring(t - 0.12 - i * 0.075, 6, 7), wave = Math.exp(-(((t - 2 - (i / 12) * 1.1) / 0.16) ** 2)); pose(m, { x: col * 1.26 * k, y: row * 1.36 * k, z: (1 - k) * (5 + i * 0.12) + wave * 0.5, ry: (1 - k) * 2.2, rz: (1 - k) * (rand(i, 1) - 0.5) * 2, s: 0.35 + 0.65 * clamp(k) }); });
    kids(tears, (m, i) => { const j = 3 - i, q = t - 3.95, k = spring(q, 6, 7), tear = clamp((t - 4.95 - j * 0.42) / 0.75), last = j === 3; pose(m, { x: tear ? -tear * 1.5 * (last ? 0 : 1) : 0, y: -0.35 + (1 - k) * -6 - (last ? 0 : dive(tear) * 7) + (last ? 0 : tear * 0.8), z: 0.7 - j * 0.07 + (last ? 0 : tear * 2.6), rx: last ? 0 : tear * 1.5, ry: (1 - k) * -2.4 + Math.sin(t * 1.3) * 0.13, rz: (last ? 0 : tear * 1.1) + Math.sin(t * 0.9) * 0.03, s: q > 0 && !(tear >= 1 && !last) ? (last ? 1 + 0.12 * spring(t - 6.3, 7, 11) : 1) : 0 }); if (last && t > 7.55) m.scale.multiplyScalar(1 - dive((t - 7.55) / 0.45) * 0.99); });
    kids(sky, (m, i) => { const q = t - 5.6 - i * 0.11; pose(m, { x: (rand(i, 1) - 0.5) * 4.4 + Math.sin(q + i) * 0.15, y: -4.6 + q * (1.5 + rand(i, 2) * 0.9), z: i % 4 === 0 ? 2.6 : -1 - rand(i, 3) * 3, rz: Math.sin(q * 1.3 + i) * 0.1, s: q > 0 ? 1 : 0 }); });
  });
  return <><group ref={wall}>{MONTHS.map((n) => <group key={n}><Card t={c[n]} w={1.13} /></group>)}</group><group ref={tears}>{[...TEARS].reverse().map((n) => <group key={n}><Card t={c[n]} w={2.15} thick={0.02} /></group>)}</group><group ref={sky}>{Array.from({ length: 13 }, (_, i) => <group key={i}><mesh geometry={plane} scale={[0.62, 0.62 * aspect(c["lantern-amber"]), 1]}><meshBasicMaterial map={c[["lantern-amber", "lantern-coral", "lantern-rose"][i % 3]]} transparent depthWrite={false} /></mesh></group>)}</group></>;
}
export function Phone({ t, w = 1.82 }: { t: THREE.Texture; w?: number }) {
  const h = w * aspect(t), face = useMemo(() => { const r = w * 0.115, s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); const g = new THREE.ShapeGeometry(s, 24), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; }, [w, h]);
  return <group><RoundedBox args={[w + 0.15, h + 0.15, 0.2]} radius={0.099} smoothness={10} castShadow><meshPhysicalMaterial color="#3a1226" metalness={0.95} roughness={0.18} clearcoat={1} /></RoundedBox><mesh geometry={face} position-z={0.102}><meshPhysicalMaterial map={t} emissiveMap={t} emissive="#fff" emissiveIntensity={0.72} roughness={0.3} clearcoat={1} clearcoatRoughness={0.03} /></mesh></group>;
}
const TILES = ([["90", "days", "#2536f0", "#fff"], ["13", "hours", "#ffdf4f", "#3d0319"], ["59", "minutes", "#d00530", "#fff"], ["57", "seconds", "#7a2bf0", "#fff"]] as const).map(([n, l, bg, ink]) => ({ w: 420, h: 460, draw: ((x, w, h) => { round(x, w, h, 84, bg); x.fillStyle = ink; x.textAlign = "center"; x.font = "230px Reel"; x.fillText(n, w / 2, 270); x.font = `700 62px ${body()}`; x.fillText(l, w / 2, 375); }) as Draw }));
function Own({ c }: Kit) {
  const phone = useRef<THREE.Group>(null), tiles = useRef<THREE.Group>(null), t4 = useDrawn(TILES);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.page, k = spring(t - 0.05, 4.5, 5), go = dive((t - 7.05) / 0.5);
    pose(phone.current!, { x: Math.sin(t * 0.5) * 0.1 - go * 5, y: -0.62 + (1 - k) * -7, z: -0.3, rx: -0.1 + Math.sin(t * 0.8) * 0.04, ry: mix(-3.6, 0, expo(t / 1.5)) + mix(0.42, -0.42, smooth(0.8, 6.4, t)) - go * 1.4, rz: 0.03 * Math.sin(t) });
    kids(tiles, (m, i) => { const q = t - 1.35 - i * 0.16, s = spring(q, 6, 9), side = i % 2 ? 1 : -1, tick = i === 3 ? 0.07 * Math.exp(-((t % 1) * 9)) : 0; pose(m, { x: side * (0.96 + 0.08 * Math.sin(t + i)) * s - go * 5, y: 0.75 - Math.floor(i / 2) * 1.75 + Math.sin(t * 1.2 + i * 2) * 0.09, z: 1.05 + (i % 3) * 0.24, rx: Math.sin(t + i) * 0.1, ry: side * -0.38 + Math.sin(t * 0.7 + i) * 0.12 + (1 - s) * 3, rz: side * 0.07, s: s * (1 + tick) }); }); });
  return <><group ref={phone}><Phone t={c["phone-wait"]} /></group><group ref={tiles}>{t4.map((x, i) => <group key={i}><Card t={x} w={0.78} thick={0.09} /></group>)}</group></>;
}
function Share({ c }: Kit) {
  const chat = useRef<THREE.Group>(null), fan = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.share, k = spring(t - 0.15, 5.5, 6), b = smooth(2.45, 3.2, t), go = dive((t - 5.05) / 0.45);
    pose(chat.current!, { x: mix(0, -0.55, b) - (1 - k) * 4.5 - go * 4, y: mix(-0.35, -1.75, b) , z: mix(0.5, -1.1, b), rx: -0.06, ry: 0.32 - k * 0.12 + Math.sin(t * 0.8) * 0.09 + b * 0.2, rz: -0.05 + b * -0.05, s: k });
    kids(fan, (m, i) => { const q = t - 2.5 - i * 0.12, s = spring(q, 6, 7), o = i - 1; pose(m, { x: o * 0.92 * s + go * 4, y: -0.35 - Math.abs(o) * 0.13 + (1 - s) * -4.5, z: 0.9 - Math.abs(o) * 0.42, ry: o * -0.28 + Math.sin(t * 0.9 + i) * 0.08, rz: o * -0.13 * s, s: q > 0 ? 1 : 0 }); }); });
  return <><group ref={chat}><Card t={c.chat} w={2.55} /></group><group ref={fan}>{STORIES.map((n) => <group key={n}><Card t={c[n]} w={1.42} /></group>)}</group></>;
}
const NUMBERS = (["3", "2", "1"] as const).map((n, i) => ({ w: 700, h: 780, draw: ((x, w, h) => { round(x, w, h, 150, ["#2536f0", "#7a2bf0", "#d00530"][i]); x.fillStyle = "#fff5fa"; x.textAlign = "center"; x.font = "620px Reel"; x.fillText(n, w / 2, 610); }) as Draw }));
function Midnight() {
  const g = useRef<THREE.Group>(null), t3 = useDrawn(NUMBERS);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.midnight; kids(g, (m, i) => { const q = t - 1.5 - i * 0.65, s = spring(q, 8, 10), out = dive((q - 0.5) / 0.18); pose(m, { x: 0, y: -0.4, z: 0.4 + out * 6.5, ry: (1 - s) * -1.7, rx: (1 - s) * 0.5, rz: (i - 1) * 0.05, s: q > 0 && out < 1 ? 0.4 + 0.6 * s : 0 }); }); });
  return <group ref={g}>{t3.map((x, i) => <group key={i}><Card t={x} w={2.1} thick={0.24} /></group>)}</group>;
}
const WALL: [string, number, number, number][] = [["strip0", -0.86, 2.3, 1.62], ["strip1", 0.9, 1.75, 1.62], ["note0", -0.72, 1.05, 1.95], ["strip3", 0.98, 0.55, 1.5], ["strip4", -0.95, -0.12, 1.55], ["note1", 0.68, -0.72, 1.95], ["strip2", -0.92, -1.32, 1.6], ["strip7", 0.95, -1.98, 1.6], ["strip5", -0.8, -2.45, 1.6], ["strip6", 0.85, -3.1, 1.6]];
function Wishes({ c }: Kit) {
  const wall = useRef<THREE.Group>(null), big = useRef<THREE.Group>(null), env = useRef<THREE.Group>(null), letter = useRef<THREE.Group>(null), phone = useRef<THREE.Group>(null), around = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.wishes, sink = smooth(1.95, 2.8, t), off = smooth(4.2, 4.9, t);
    wall.current!.position.set(0, -1.12 + t * 0.1 + off * 8, -sink * 2.8); wall.current!.rotation.set(-0.12, mix(0.36, -0.14, smooth(0, 4, t)), 0);
    kids(wall, (m, i) => { const q = t - 0.1 - i * 0.13, k = spring(q, 7, 8), [, x, y] = WALL[i]; pose(m, { x: x * k + (1 - k) * (i % 2 ? 4 : -4), y: y * 0.93, z: (1 - k) * 4.5 + (i % 3) * 0.09, ry: (1 - k) * (i % 2 ? -2 : 2), rz: (rand(i, 7) - 0.5) * 0.16 + (1 - k), s: q > 0 ? 1 : 0 }); });
    const b = spring(t - 2.05, 5.5, 6); pose(big.current!, { x: off * -5, y: -0.45 + (1 - b) * -5.5, z: 1.1, rx: (1 - b) * -0.8, ry: Math.sin(t * 0.9) * 0.14 - 0.06, rz: -0.045 - off * 0.5, s: t > 2 && off < 1 ? 1 : 0 });
    const e = spring(t - 4.45, 5.5, 6), l = smooth(5.05, 5.95, t), z = smooth(7.1, 7.75, t); pose(env.current!, { x: 0, y: mix(-0.55, -2.35, l) - z * 4.5, z: mix(0.4, -0.6, l), ry: (1 - e) * 2.6 + 0.1 * Math.sin(t), rz: 0.05, s: t > 4.4 ? e : 0 }); pose(letter.current!, { x: 0, y: mix(-0.9, -0.38, l) + z * 6.5, z: mix(0.1, 1.05, l), rx: mix(-0.9, -0.06, l), ry: mix(0.2, -0.16, smooth(5.2, 7.4, t)), rz: -0.03, s: t > 5 ? mix(0.3, 1, l) : 0 });
    const p = spring(t - 7.35, 4.6, 5), go = dive((t - 9.6) / 0.4); pose(phone.current!, { x: 0, y: -0.75 + (1 - p) * -7 - go * 6, z: 0, rx: -0.08, ry: mix(-1.5, 0.3, expo((t - 7.35) / 1.9)) - 0.18 * (t - 8), s: t > 7.3 ? 1 : 0 });
    kids(around, (m, i) => { const q = t - 7.95 - i * 0.1, s = spring(q, 6, 7), a = (i / 6) * TAU + t * 0.36; pose(m, { x: Math.cos(a) * 1.75 * s, y: -0.6 + Math.sin(a * 2 + i) * 0.35 + (i - 2.5) * 0.62 - go * 6, z: Math.sin(a) * 1.7 * s + 0.1, ry: Math.cos(a) * 0.35, rz: (rand(i, 5) - 0.5) * 0.25, s: q > 0 ? s : 0 }); }); });
  return <><group ref={wall}>{WALL.map(([n, , , w]) => <group key={n}><Card t={c[n]} w={w} gloss={0.15} thick={0.015} /></group>)}</group><group ref={big}><Card t={c.bignote} w={2.85} gloss={0.12} thick={0.03} /></group><group ref={env}><Card t={c.envelope} w={2.5} gloss={0.12} /></group><group ref={letter}><Card t={c.letter} w={2.62} gloss={0.12} thick={0.015} /></group><group ref={phone}><Phone t={c["phone-live"]} /></group><group ref={around}>{["strip4", "note1", "strip1", "strip3", "note0", "strip2"].map((n) => <group key={n}><Card t={c[n]} w={1.05} gloss={0.15} thick={0.015} /></group>)}</group></>;
}
const PLATE = ["#2536f0", "#d00530", "#ffdf4f", "#ff97cb", "#40dca5", "#ff7a2e", "#7a2bf0", "#fff5fa"];
/** A coloured card for each gift. Pictures shot in the dark get a card of the same dark, so no square shows. */
const plates = (c: Record<string, THREE.Texture>) => PLATE.map((bg, i) => { const im = c[`gift-${GIFTS[i]}`].image as HTMLImageElement, k = document.createElement("canvas"); k.width = k.height = 8; const q = k.getContext("2d")!; q.drawImage(im, 0, 0, 8, 8); const [R, G, B, A] = q.getImageData(0, 0, 1, 1).data, night = A > 200;
  return { w: 600, h: 760, draw: ((x, w, h) => { round(x, w, h, 110, night ? `rgb(${R},${G},${B})` : bg); if (night) return; const g = x.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, 400); g.addColorStop(0, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, w, h); }) as Draw }; });
function Gifts({ c }: Kit) {
  const g = useRef<THREE.Group>(null), t8 = useDrawn(useMemo(() => plates(c), [c]));
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.gifts, n = GIFTS.length, step = Math.max(0, t - 0.95) / 0.75, turn = Math.floor(step) + spring((step % 1) * 0.75, 10, 7), go = dive((t - 4.6) / 0.4); g.current!.position.set(0, -0.6, -3 - go * 8); g.current!.rotation.x = 0.07;
    kids(g, (m, i) => { const k = spring(t - 0.05 - i * 0.05, 5, 6), a = ((i - turn) / n) * TAU, r = 3.2 * k; pose(m, { x: Math.sin(a) * r, y: (1 - k) * -4, z: Math.cos(a) * r, ry: a, s: Math.max(0, k) * (0.8 + 0.28 * Math.max(0, Math.cos(a)) ** 8) }); m.children[1].position.y = 0.04 + Math.sin(t * 2 + i) * 0.035; }); });
  return <group ref={g}>{GIFTS.map((n, i) => { const x = c[`gift-${n}`], a = aspect(x), w = a > 1 ? 1.86 / a : 1.86; return <group key={n}><Card t={t8[i]} w={2} thick={0.09} /><group position-z={0.26}><mesh geometry={plane} scale={[w, w * a, 1]} castShadow><meshBasicMaterial map={x} transparent alphaTest={0.03} /></mesh></group></group>; })}</group>;
}
const RULES = ([["Your birth year", "Never shown to anyone", "#2536f0", "#fff"], ["Wishes you get", "Private until you share them", "#ffdf4f", "#3d0319"], ["Your account", "Delete it any time", "#d00530", "#fff"]] as const).map(([a, b, bg, ink]) => ({ w: 1100, h: 330, draw: ((x, w, h) => { round(x, w, h, 96, bg); x.fillStyle = ink; x.font = "98px Reel"; x.fillText(a, 70, 148); x.font = `600 54px ${body()}`; x.fillText(b, 70, 240); x.fillStyle = "rgba(0,0,0,.24)"; x.beginPath(); x.roundRect(w - 246, 108, 186, 108, 54); x.fill(); }) as Draw }));
function Safe() {
  const g = useRef<THREE.Group>(null), t3 = useDrawn(RULES);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.safe; g.current!.rotation.set(-0.08, mix(0.3, -0.24, smooth(0, 4, t)), 0); kids(g, (m, i) => { const k = spring(t - 0.15 - i * 0.2, 6, 7), go = dive((t - 3.55 - i * 0.05) / 0.4), on = spring(t - 0.95 - i * 0.38, 7, 8); pose(m, { x: (1 - k) * (i % 2 ? 4 : -4), y: 0.55 - i * 1.05 - go * 0.5, z: i === 1 ? 0.35 : 0, ry: (1 - k) * 1.4, s: 1 - go }); const knob = m.children[1] as THREE.Mesh; knob.position.x = mix(0.88, 1.07, on) * 1; (knob.material as THREE.MeshStandardMaterial).color.set(on > 0.5 ? "#40dca5" : "#ffffff"); }); });
  return <group ref={g}>{t3.map((x, i) => <group key={i}><Card t={x} w={2.85} thick={0.09} /><mesh position={[0.9, 0.008, 0.05]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.112, 0.112, 0.09, 40]} /><meshStandardMaterial roughness={0.3} emissive="#fff" emissiveIntensity={0.12} /></mesh></group>)}</group>;
}
const LAST = Array.from({ length: 12 }, (_, i) => [PARTY[i], MONTHS[(i * 5) % 12], [...STRIPS, "door0", "door1", "chat", "letter"][i], [...STORIES, "tear14"][i % 4]]).flat();

/* ------------------------------------------------------------------ backdrop, camera and lens */
export type Look = { a: string; b: string; shade: number };
const LOOK: [number, Look][] = [[AT.problem, { a: "#efe8e4", b: "#cfc4c1", shade: 0.22 }], [AT.logo - 0.12, { a: "#5a0626", b: "#16010b", shade: 0.4 }], [AT.dates, { a: "#ffb3da", b: "#f573b4", shade: 0.26 }], [AT.page, { a: "#4a5bff", b: "#1420b8", shade: 0.4 }], [AT.share, { a: "#6bf0c0", b: "#1fb585", shade: 0.28 }], [AT.midnight, { a: "#2b0a3d", b: "#0a0212", shade: 0.4 }], [AT.wishes - 0.7, { a: "#7a0a33", b: "#1c020f", shade: 0.42 }], [AT.gifts, { a: "#8f45ff", b: "#3f0fa0", shade: 0.4 }], [AT.safe, { a: "#ffffff", b: "#ffd9ea", shade: 0.2 }], [AT.end, { a: "#6a0830", b: "#14010a", shade: 0.4 }]];
export const eye = new THREE.Vector3(), aim = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
/** Where the camera is, what is sharp, and how open the lens is. */
function shoot(t: number) {
  let open = 0.05; eye.set(0, 0, 12); aim.set(0, 0, 0);
  if (t < AT.logo) { eye.set(mix(-0.9, 0.6, smooth(0, 6, t)), 0.25, mix(12.6, 11.2, t / 6)); }
  else if (t < AT.dates) { const q = t - AT.logo; eye.set(Math.sin(q * 0.4) * 0.35, 0, 12); open = 0.12; aim.z = -3; }
  else if (t < AT.page) { const q = t - AT.dates; eye.set(mix(1, -0.3, smooth(0, 4, q)), 0.1, mix(10.6, 12, smooth(0, 5, q))); open = 0.085; }
  else if (t < AT.share) { const q = t - AT.page; eye.set(mix(-0.9, 0.9, smooth(0, 7, q)), 0.2, 12.4 - q * 0.13); open = 0.07; aim.z = 0.4; }
  else if (t < AT.midnight) { const q = t - AT.share; eye.set(mix(0.6, -0.5, q / 5.5), 0.1, 12.2 - q * 0.1); open = 0.08; aim.z = 0.6; }
  else if (t < AT.wishes) { eye.z = 11.6; aim.z = 0.5; }
  else if (t < AT.gifts) { const q = t - AT.wishes; eye.set(Math.sin(q * 0.45) * 0.7, 0.1, mix(12.4, 11.7, q / 10)); open = 0.1; aim.z = q > 2 ? 0.9 : 0.1; }
  else if (t < AT.safe) { eye.set(0, 0.5, 12); open = 0.1; aim.z = 0.5; }
  else if (t < AT.end) { open = 0.06; }
  else { const q = t - AT.end; eye.set(Math.sin(q * 0.35) * 0.35, 0, 12); open = 0.1; aim.z = -4; }
  return open;
}
const lens = { i: 0, n: 1 };
export function Studio({ hud, looks = LOOK, camera: shot = shoot }: { hud: ReactNode; looks?: [number, Look][]; camera?: (t: number) => number }) {
  const { gl, scene } = useThree(), camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, sun = useRef<THREE.DirectionalLight>(null), front = useRef<THREE.Group>(null), wall = useRef<THREE.Mesh>(null);
  const kit = useMemo(() => {
    const opt = { type: THREE.HalfFloatType, depthBuffer: true }, one = new THREE.WebGLRenderTarget(W, H, { ...opt, samples: 4 }), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false }), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.PlaneGeometry(2, 2), vs = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }";
    const add = new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 } }, vertexShader: vs, fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(4.))*k,1.); }", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
    const show = new THREE.ShaderMaterial({ uniforms: { t: { value: sum.texture }, s: { value: 0 } }, vertexShader: vs, fragmentShader: `uniform sampler2D t; uniform float s; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+s)*43758.5453); } void main(){ vec3 c=texture2D(t,v).rgb; vec3 b=vec3(0.); for(int i=0;i<16;i++){ float a=float(i)*2.4,r=sqrt(float(i)+.5)*.011; b+=max(texture2D(t,v+vec2(cos(a),sin(a)*.5625)*r).rgb-1.25,0.); } c+=b/16.*.6; c=mix(c,1.-(1.-.86)*exp(-(c-.86)/(1.-.86)),step(.86,c)); vec2 q=v-.5; c*=1.-dot(q,q)*.32; c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(gl_FragCoord.xy)-.5)*.014; gl_FragColor=vec4(c,1.); }`, depthTest: false, toneMapped: false });
    const mesh = new THREE.Mesh(q, add), s2 = new THREE.Scene(); s2.add(mesh);
    const back = new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, a0: { value: new THREE.Color() }, b0: { value: new THREE.Color() }, p: { value: 1 }, T: { value: 0 } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", depthTest: false, depthWrite: false,
      fragmentShader: "uniform vec3 a,b,a0,b0; uniform float p,T; varying vec2 v; vec3 tone(vec3 x,vec3 y){ vec2 q=(v-.5)*vec2(.5625,1.); float d=length(q-vec2(.09*sin(T*.5),.1+.06*cos(T*.4)))*1.7; float e=length(q-vec2(-.22+.05*cos(T*.6),-.34))*2.2; return mix(mix(x,y,smoothstep(0.,1.,d)),x*1.08,.28*smoothstep(1.,0.,e)); } void main(){ float d=length((v-.5)*vec2(.5625,1.)); float r=p*.72; float m=smoothstep(r,r-.004,d); vec3 c=mix(tone(a0,b0),tone(a,b),p>=1.?1.:m); c+=vec3(1.,.93,.86)*(p<1.?exp(-pow((d-r)/.018,2.))*.55*(1.-p):0.); gl_FragColor=vec4(c,1.); }" });
    return { one, sum, flat, add, show, mesh, s2, back };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; let i = 0; while (i < looks.length - 1 && t >= looks[i + 1][0]) i++; const [at, look] = looks[i], was = looks[Math.max(0, i - 1)][1], u = kit.back.uniforms, p = i ? smooth(-0.25, 0.62, t - at) : 1;
    u.a.value.set(look.a); u.b.value.set(look.b); u.a0.value.set(was.a); u.b0.value.set(was.b); u.p.value = p; u.T.value = t; ((wall.current!.material) as THREE.ShadowMaterial).opacity = look.shade;
    const open = shot(t), a = lens.i * 2.39996, r = Math.sqrt((lens.i + 0.5) / lens.n) * open; camera.up.set(0, 1, 0); camera.fov = 30; camera.near = 0.5; camera.far = 80;
    side.subVectors(aim, eye).cross(camera.up).normalize(); up.copy(camera.up); const cx = ((lens.i * 0.618) % 1) - 0.5, cy = ((lens.i * 0.414) % 1) - 0.5; camera.position.copy(eye).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r); camera.lookAt(aim); camera.setViewOffset(W, H, cx, cy, W, H); camera.updateMatrixWorld();
    front.current!.position.copy(camera.position); front.current!.quaternion.copy(camera.quaternion); front.current!.updateMatrixWorld(true);
    sun.current!.position.set(-3.2 + Math.cos(a * 1.7) * 0.75 * (r / open), 6 + Math.sin(a * 1.7) * 0.75 * (r / open), 9);
  });
  useFrame(({ clock }) => {
    if (lens.i === 0) { gl.setRenderTarget(kit.sum); gl.setClearColor(0, 1); gl.clear(); }
    gl.setRenderTarget(kit.one); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, camera);
    kit.add.uniforms.k.value = 1 / lens.n; kit.mesh.material = kit.add; gl.autoClear = false; gl.setRenderTarget(kit.sum); gl.render(kit.s2, kit.flat);
    if (lens.i === lens.n - 1) { kit.show.uniforms.s.value = (clock.elapsedTime * 7.13) % 10; kit.mesh.material = kit.show; gl.setRenderTarget(null); gl.render(kit.s2, kit.flat); } gl.autoClear = true;
  }, 1);
  return <><ambientLight intensity={0.35} /><directionalLight ref={sun} intensity={0.95} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={2} shadow-bias={-0.0006} shadow-normalBias={0.015}><orthographicCamera attach="shadow-camera" args={[-6, 6, 7, -7, 1, 26]} /></directionalLight>
    <Environment resolution={512} frames={1} environmentIntensity={0.27}><color attach="background" args={["#3b3438"]} /><Lightformer form="rect" intensity={7} position={[-5, 3, 4]} scale={[1.1, 9, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={5} position={[5, 0, 5]} scale={[0.7, 8, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={3} position={[0, 7, 3]} rotation-x={Math.PI / 2} scale={[9, 3, 1]} /></Environment>
    <mesh ref={wall} position-z={-3.4} receiveShadow><planeGeometry args={[40, 40]} /><shadowMaterial transparent opacity={0.3} depthWrite={false} /></mesh>
    <group ref={front}><mesh position-z={-60} scale={[36, 64, 1]} renderOrder={-10} geometry={plane} material={kit.back} frustumCulled={false} /><group position-z={-10}>{hud}</group></group></>;
}

const D = "#fff5fa", INK = "#3d0319", SUN = "#ffdf4f";
const HUD = <>
  <Say text="Your birthday" from={0.3} to={5.05} y={1.72} size={0.4} color={INK} /><Say text="deserves more" from={0.75} to={5.08} y={1.3} size={0.4} color={INK} /><Say text="than “hbd.”" from={1.75} to={5.1} y={0.88} size={0.4} color="#d00530" />
  <Logo from={6.35} to={10.55} y={0.55} /><Say text="One page." from={8} to={8.62} y={-0.28} size={0.42} color={SUN} /><Say text="One day." from={9} to={9.4} y={-0.28} size={0.42} color={SUN} /><Say text="All yours." from={9.75} to={10.6} y={-0.28} size={0.42} color={SUN} />
  <Say text="Pick your day" from={11.4} to={14.7} y={1.86} size={0.42} color={INK} /><Say text="It’s yours now" from={17.05} to={18.6} y={1.8} size={0.42} color="#d00530" />
  <Say text="Your own page" from={19.5} to={22.9} y={1.86} size={0.42} color={D} /><Say text="Your own link" from={23.3} to={26.1} y={1.86} size={0.42} color={SUN} /><Say text="merrinow.vercel.app/u/you" from={23.7} to={26.1} y={-1.72} size={0.17} color={INK} font="body" type pill={D} />
  <Say text="Share it anywhere" from={26.85} to={28.75} y={1.8} size={0.4} color={INK} /><Say text="No account needed" from={29.05} to={31.55} y={1.8} size={0.4} color={INK} />
  <Say text="At midnight…" from={32.35} to={34.95} y={1.6} size={0.44} color={D} />
  <Say text="It opens." from={35.3} to={36.05} y={0.1} size={0.62} color={SUN} />
  <Say text="Wishes" from={36.6} to={39.95} y={1.88} size={0.5} color={SUN} /><Say text="Letters" from={40.75} to={43.05} y={1.95} size={0.5} color={SUN} /><Say text="A whole day" from={43.6} to={45.6} y={2.02} size={0.36} color={D} /><Say text="about you" from={43.95} to={45.62} y={1.64} size={0.36} color={SUN} />
  <Say text="3D gifts" from={46.35} to={50.55} y={1.78} size={0.52} color={D} /><Say text="Coming soon" from={46.95} to={50.57} y={1.3} size={0.34} color={SUN} />
  <Say text="Private until" from={51.3} to={54.6} y={1.86} size={0.4} color={INK} /><Say text="you say so" from={51.65} to={54.62} y={1.45} size={0.4} color="#d00530" />
  <Logo from={55.35} to={61} y={0.62} /><Say text="Claim your day" from={56.75} to={61} y={-0.02} size={0.36} color={SUN} /><Say text="It’s free" from={57.45} to={61} y={-0.4} size={0.3} color={D} /><Say text="merrinow.vercel.app" from={57.9} to={61} y={-1.05} size={0.21} color={INK} font="body" pill="#ff97cb" />
</>;
type Win = Window & { ad?: { at: (frame: number, subs: number, take: boolean) => Promise<string | null> } };
/** Lets the filming script ask for one exact frame. */
export function useFilming() {
  const advance = useThree((s) => s.advance), gl = useThree((s) => s.gl);
  useEffect(() => { (window as Win).ad = { at: async (frame, subs, take) => { lens.n = subs; for (let s = 0; s < subs; s++) { lens.i = s; advance((frame + ((s * 0.618) % 1) * 0.5) / 30); } return take ? gl.domElement.toDataURL("image/jpeg", 0.96).split(",")[1] : null; } }; }, [advance, gl]);
}
function Scenes() {
  const c = useCards(); useFilming();
  return <>
    <Shot from={AT.problem} to={AT.logo} late={0.1}><Problem /></Shot><Shot from={AT.logo + 0.1} to={AT.dates} late={0.15}><Tunnel c={c} list={PARTY} from={AT.logo + 0.15} n={24} rush={3} /></Shot><Shot from={AT.dates} to={AT.page} late={0.1}><Dates c={c} /></Shot><Shot from={AT.page} to={AT.share} late={0.1}><Own c={c} /></Shot><Shot from={AT.share} to={AT.midnight} late={0.05}><Share c={c} /></Shot>
    <Shot from={AT.midnight} to={AT.wishes} late={0}><Midnight /></Shot><Shot from={AT.wishes} to={AT.gifts} late={0.05}><Wishes c={c} /></Shot><Shot from={AT.gifts} to={AT.safe} late={0.05}><Gifts c={c} /></Shot><Shot from={AT.safe} to={AT.end} late={0.05}><Safe /></Shot><Shot from={AT.end} to={AT.stop}><Tunnel c={c} list={LAST} from={AT.end + 0.05} n={48} rush={13} /></Shot>
    <Studio hud={HUD} />
  </>;
}
export default function Ad({ children = <Scenes /> }: { children?: ReactNode }) {
  const [font, setFont] = useState(false);
  useEffect(() => { const f = new FontFace("Reel", "url(/reel/font.ttf)"); Promise.all([f.load(), document.fonts.load(`700 60px ${body()}`), document.fonts.load(`600 60px ${body()}`)]).then(() => { document.fonts.add(f); setFont(true); }); }, []);
  if (!font) return null;
  return <div style={{ width: W, height: H, position: "fixed", inset: 0 }}><Canvas frameloop="never" dpr={1} flat shadows={{ type: THREE.PCFShadowMap }} gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}><Suspense fallback={null}>{children}</Suspense></Canvas></div>;
}
