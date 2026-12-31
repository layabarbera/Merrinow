"use client";
/* Development only: "You don't celebrate your birthday?!", a 30 second reel, drawn one exact frame at a time by scripts/ad.mjs. */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import Ad, { body, Card, clamp, expo, eye, kids, Logo, type Look, PARTY, Phone, pose, round, Say, Shot, smooth, spring, Studio, useCards, useDrawn, useFilming } from "./Ad";
import { rand } from "./parts";

const AT = { hook: 0, meh: 3.5, smash: 6.5, wake: 9, fill: 13, mine: 18, when: 21, end: 23.8, stop: 30 }, OUT = 2.75;
const mix = THREE.MathUtils.lerp, TAU = Math.PI * 2, dive = (x: number) => clamp(x) ** 3;
const INK = "#3d0319", SUN = "#ffdf4f", RED = "#d00530", D = "#fff5fa", GIFT = ["teddy", "crown", "giftbox", "trophy"], HUE = ["#ff97cb", "#2536f0", "#ffdf4f", "#40dca5"];
const STRIPS = Array.from({ length: 8 }, (_, i) => `strip${i}`), NAMES = [...PARTY, ...STRIPS, "note0", "note1", "letter", "phone-live", "phone-wait", "x-lamp-cake-lit", "x-lamp-cake-dark", "x-cake-flame", ...GIFT.map((g) => `gift-${g}`)];
type Kit = { c: Record<string, THREE.Texture> };
type Ctx = CanvasRenderingContext2D;
const ratio = (t: THREE.Texture) => { const i = t.image as { width: number; height: number }; return i.width / i.height; };
/** Heavy lettered block. */
const block = (lines: string[], w: number, h: number, fill: string, ink: string, size: number) => ({ w, h, draw: (x: Ctx) => { round(x, w, h, 120, fill); x.fillStyle = ink; x.textAlign = "center"; x.font = `${size}px Reel`; lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 + size * 0.34 + (i - (lines.length - 1) / 2) * size * 0.98, w - 110)); } });
const bubble = (text: string, fill: string, ink: string, big = 96) => ({ w: Math.round(130 + text.length * big * 0.53), h: Math.round(big * 1.95), draw: (x: Ctx, w: number, h: number) => { round(x, w, h, h * 0.42, fill); x.fillStyle = ink; x.font = `700 ${big}px ${body()}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, h / 2 + 5, w - 90); } });

const WAIT = [block(["WAIT."], 1300, 620, RED, "#ffffff", 430)];
/** A slammed word, then the candle on somebody's cake goes out while they are being asked about it. */
function Opening({ c }: Kit) {
  const word = useRef<THREE.Group>(null), cake = useRef<THREE.Group>(null), flame = useRef<THREE.Mesh>(null), lit = useRef<THREE.Mesh>(null), dark = useRef<THREE.Mesh>(null), smoke = useRef<THREE.Group>(null), t = useDrawn(WAIT)[0];
  const lcake = c["x-lamp-cake-lit"], f = c["x-cake-flame"], H = 3.5;
  const puff = useMemo(() => { const e = document.createElement("canvas"); e.width = e.height = 128; const x = e.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,235,240,.5)"); g.addColorStop(1, "rgba(255,235,240,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(e); }, []);
  useFrame(({ clock }) => { const T = clock.elapsedTime, go = dive((T - 0.95) / 0.3), hit = Math.exp(-T * 6);
    // Already huge on the very first frame, which is also the still people see before it plays.
    pose(word.current!, { y: 0.1 + go * 1, z: 2.6 - 1.2 * expo(T / 0.35) + go * 8, rz: -0.07 + Math.sin(T * 40) * 0.05 * hit, ry: 0.12 - T * 0.12, s: go < 1 ? 1 : 0 });
    const k = expo((T - 0.98) / 0.7), out = clamp((T - OUT) / 0.16); pose(cake.current!, { y: -0.95 + (1 - k) * -1.5, z: mix(-2.5, 0.9, k) + smooth(1.2, 3.4, T) * 0.5, ry: 0.05 * Math.sin(T), s: T > 0.95 ? 1 : 0 });
    (lit.current!.material as THREE.MeshBasicMaterial).opacity = 1 - out; (dark.current!.material as THREE.MeshBasicMaterial).opacity = 1;
    const lean = smooth(2.45, OUT, T); flame.current!.scale.set(0.95 * ratio(f) * (1 - out) * (1 - lean * 0.3), 0.95 * (1 - out) * (1 + Math.sin(T * 17) * 0.05 - lean * 0.35), 1); const r = Math.sin(T * 6) * 0.05 - lean * 0.6, half = flame.current!.scale.y / 2; flame.current!.rotation.z = r; flame.current!.position.set(-Math.sin(r) * half, 0.66 + Math.cos(r) * half, 0.05); // it leans from the wick
    kids(smoke, (m, i) => { const q = T - OUT - i * 0.045; m.visible = q > 0; m.position.set(Math.sin(q * 4 + i * 0.6) * 0.1 * q * 2, 0.75 + q * 2.1, 0.1); m.scale.setScalar(0.14 + q * 0.55); ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = clamp(q * 8) * Math.max(0, 0.6 - q * 0.75); }); });
  return <><group ref={word}><Card t={t} w={2.95} gloss={0.5} thick={0.3} /></group><group ref={cake}>
    <mesh ref={dark} scale={[H * ratio(lcake), H, 1]}><planeGeometry /><meshBasicMaterial map={c["x-lamp-cake-dark"]} color="#8d8d9c" transparent depthWrite={false} /></mesh><mesh ref={lit} position-z={0.01} scale={[H * ratio(lcake), H, 1]} renderOrder={2}><planeGeometry /><meshBasicMaterial map={lcake} transparent depthWrite={false} /></mesh>
    <mesh ref={flame} position={[0, 1.5, 0.05]} renderOrder={3}><planeGeometry /><meshBasicMaterial map={f} transparent depthWrite={false} /></mesh><group ref={smoke}>{Array.from({ length: 16 }, (_, i) => <mesh key={i} renderOrder={4}><planeGeometry /><meshBasicMaterial map={puff} transparent depthWrite={false} opacity={0} /></mesh>)}</group></group></>;
}
/** The dullest calendar page ever printed, in a grid of small squares so it can really fly apart. */
const GRAY = [{ w: 1040, h: 1300, draw: (x: Ctx, w: number, h: number) => { round(x, w, h, 70, "#d9d6d8"); x.fillStyle = "#8d868b"; x.beginPath(); x.roundRect(2, 2, w - 4, 250, [70, 70, 0, 0]); x.fill(); x.fillStyle = "#ebe8ea"; x.textAlign = "center"; x.font = `700 110px ${body()}`; x.fillText("Your birthday", w / 2, 165); x.fillStyle = "#7d767b"; x.font = "430px Reel"; x.fillText("meh", w / 2, 760); x.font = `600 84px ${body()}`; x.fillText("just another day", w / 2, 990); x.fillText("9 to 5, then sleep", w / 2, 1110); } }];
const HBD = [bubble("hbd", "#ffffff", "#6d5f64"), bubble("hbd bro", "#cfc6c9", "#6d5f64"), bubble("k", "#ffffff", "#6d5f64")], NOPE = [block(["NOT IN", "2027"], 1300, 900, SUN, INK, 380)], NX = 8, NY = 10;
function Meh() {
  const g = useRef<THREE.Group>(null), bits = useRef<THREE.Group>(null), msg = useRef<THREE.Group>(null), hit = useRef<THREE.Group>(null), page = useDrawn(GRAY)[0], b = useDrawn(HBD), nope = useDrawn(NOPE)[0], W = 2.35, H = W * 1.25, S = AT.smash - AT.meh + 0.12;
  const cells = useMemo(() => Array.from({ length: NX * NY }, (_, i) => { const x = i % NX, y = Math.floor(i / NX), p = new THREE.PlaneGeometry(W / NX, H / NY), uv = p.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (x + uv.getX(j)) / NX, (y + uv.getY(j)) / NY); return { p, x: ((x + 0.5) / NX - 0.5) * W, y: ((y + 0.5) / NY - 0.5) * H }; }), [H]);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.meh, k = spring(t - 0.02, 5, 4), q = Math.max(0, t - S), go = dive((t - 5.1) / 0.4);
    pose(g.current!, { y: -0.35 + (1 - k) * 5, z: 0, rz: -0.06 + Math.sin(t * 1.2) * 0.04, ry: Math.sin(t * 0.9) * 0.16 });
    bits.current!.children.forEach((m, i) => { const e = cells[i], a = Math.atan2(e.y, e.x) + (rand(i, 1) - 0.5) * 0.7, v = 2 + rand(i, 2) * 5; m.position.set(e.x + Math.cos(a) * v * q * 1.3, e.y + Math.sin(a) * v * q * 1.3 - 3.4 * q * q, (1 + rand(i, 3) * 5) * q); m.rotation.set(q * 9 * (rand(i, 4) - 0.5), q * 11 * (rand(i, 5) - 0.5), q * 6 * (rand(i, 6) - 0.5)); });
    kids(msg, (m, i) => { const r = t - 0.95 - i * 0.55, f = Math.min(1, r / 0.35), away = dive((t - S) / 0.35); pose(m, { x: [-0.85, 0.75, -0.5][i] * (1 + away * 5), y: mix(4.5, [1.62, 0.95, -1.95][i], f * f) - away * 3, z: 0.9 + away * 3, rz: [0.12, -0.1, 0.07][i] + away * 3, s: r > 0 ? 0.95 : 0 }); });
    const n = clamp((t - S + 0.2) / 0.2), sh = Math.exp(-q * 5) * (t > S ? 1 : 0); pose(hit.current!, { y: 0.1 + go * 1.2, z: mix(8, 1, n * n) + go * 9, rz: -0.06 + Math.sin(q * 38) * 0.07 * sh, ry: Math.sin(q * 1.8) * 0.16, s: n > 0 ? 1 + sh * 0.12 : 0 }); });
  return <><group ref={g}><group ref={bits}>{cells.map((e, i) => <mesh key={i} geometry={e.p} castShadow><meshStandardMaterial map={page} emissiveMap={page} emissive="#fff" emissiveIntensity={0.4} alphaTest={0.5} roughness={0.9} side={THREE.DoubleSide} /></mesh>)}</group></group><group ref={msg}>{b.map((x, i) => <group key={i}><Card t={x} w={HBD[i].w / 420} gloss={0.2} thick={0.06} /></group>)}</group><group ref={hit}><Card t={nope} w={2.75} gloss={0.5} thick={0.34} /></group></>;
}
/** Confetti thrown from one point. */
function Burst({ at, y = 0, n = 170 }: { at: number; y?: number; n?: number }) {
  const m = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []), k = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => { const q = clock.elapsedTime - at; for (let i = 0; i < n; i++) { const a = rand(i, 1) * TAU, v = 1.4 + rand(i, 2) * 3.6, e = expo(q / 1.4); o.position.set(Math.cos(a) * v * e, y + (rand(i, 3) * 6 - 1) * e - 1.7 * q * q, Math.sin(a) * 2.4 * e + 0.4); o.rotation.set(q * 9 * rand(i, 4), q * 7, i); o.scale.setScalar(q > 0 ? 1 : 0.0001); o.updateMatrix(); m.current!.setMatrixAt(i, o.matrix); m.current!.setColorAt(i, k.set([SUN, "#ff97cb", "#54c7ff", "#4fe0a8", "#ffffff", RED][i % 6])); } m.current!.instanceMatrix.needsUpdate = true; m.current!.instanceColor!.needsUpdate = true; });
  return <instancedMesh ref={m} args={[undefined, undefined, n]} frustumCulled={false}><boxGeometry args={[0.1, 0.16, 0.012]} /><meshStandardMaterial roughness={0.4} /></instancedMesh>;
}
const FLIP = 2.35;
function Wake({ c }: Kit) {
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), ring = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.wake, k = spring(t - 0.02, 5, 5.5), go = dive((t - 3.6) / 0.4), f = clamp((t - FLIP + 0.22) / 0.44), turn = mix(-2.4, 0.22, expo(t / 1.3)) - t * 0.08 + smooth(0, 1, f) * TAU, jump = Math.sin(clamp(f) * Math.PI) * 0.5, p = { y: -0.8 + (1 - k) * -7 + jump - go * 7, z: 0.2 + jump, rx: -0.06, ry: turn };
    pose(a.current!, { ...p, s: f < 0.5 ? 1 : 0 }); pose(b.current!, { ...p, s: f < 0.5 ? 0 : 1 + 0.08 * Math.exp(-Math.max(0, t - FLIP) * 4) });
    kids(ring, (m, i) => { const q = t - FLIP - 0.05 - i * 0.03, s = expo(q / 0.7), an = (i / 12) * TAU + t * 0.45; pose(m, { x: Math.cos(an) * 1.75 * s, y: -0.4 + Math.sin(an) * 3 * s - go * 7, z: -1.7, rz: Math.sin(an) * 0.25, ry: Math.cos(an) * -0.5, s: q > 0 ? s : 0 }); }); });
  return <><group ref={a}><Phone t={c["phone-wait"]} w={1.95} /></group><group ref={b}><Phone t={c["phone-live"]} w={1.95} /></group><group ref={ring}>{PARTY.map((n) => <group key={n}><Card t={c[n]} w={1.02} /></group>)}</group><Burst at={AT.wake + FLIP} y={-0.4} /></>;
}
/** Wishes, then a letter, then gifts: one beat each. */
const ROWS: [string, number, number, number][] = [["strip0", -0.75, 1.35, 1.75], ["note0", 0.62, 0.62, 1.95], ["strip3", -0.8, -0.1, 1.7], ["strip4", 0.8, -0.72, 1.7], ["note1", -0.55, -1.4, 1.95], ["strip1", 0.8, -2.1, 1.7]];
function Fill({ c }: Kit) {
  const wall = useRef<THREE.Group>(null), letter = useRef<THREE.Group>(null), gifts = useRef<THREE.Group>(null);
  const plates = useDrawn(useMemo(() => GIFT.map((n, i) => ({ w: 620, h: 700, draw: (x: Ctx, w: number, h: number) => { round(x, w, h, 120, HUE[i]); const im = c[`gift-${n}`].image as HTMLImageElement, s = Math.min(560 / im.width, 600 / im.height); x.save(); x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 120); x.clip(); x.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s); x.restore(); } })), [c]));
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.fill, off = smooth(1.5, 2, t), l = spring(t - 1.65, 5.5, 6), lo = dive((t - 2.75) / 0.3), go = dive((t - 4.65) / 0.35);
    wall.current!.position.set(0, off * 7, 0); wall.current!.rotation.y = mix(0.3, -0.12, smooth(0, 1.8, t));
    kids(wall, (m, i) => { const q = t - 0.05 - i * 0.13, s = spring(q, 7, 8), [, x, y] = ROWS[i]; pose(m, { x: x * s + (1 - s) * (i % 2 ? 4 : -4), y, z: (1 - s) * 5 + (i % 2) * 0.2, ry: (1 - s) * (i % 2 ? -2 : 2), rz: (rand(i, 7) - 0.5) * 0.16 + (1 - s), s: q > 0 ? 1 : 0 }); });
    pose(letter.current!, { y: -0.45 + (1 - l) * -6 + lo * 8, z: 0.7, rx: (1 - l) * -0.9 - 0.04, ry: mix(0.35, -0.2, smooth(1.6, 3, t)), rz: -0.05, s: t > 1.6 && lo < 1 ? 1 : 0 });
    kids(gifts, (m, i) => { const q = t - 2.85 - i * 0.16, s = spring(q, 6, 7), x = i % 2 ? 0.74 : -0.74, y = i < 2 ? 0.38 : -1.42; pose(m, { x: x * s, y: y + (1 - s) * -4 + Math.sin(t * 2.2 + i) * 0.05 - go * 7, z: 0.4 + (1 - s) * 3, ry: (1 - clamp(s)) * -TAU + Math.sin(t * 1.6 + i * 1.3) * 0.28, rz: (i % 2 ? -1 : 1) * 0.05, s: q > 0 ? 1 : 0 }); }); });
  return <><group ref={wall}>{ROWS.map(([n, , , w]) => <group key={n}><Card t={c[n]} w={w} gloss={0.15} thick={0.02} /></group>)}</group><group ref={letter}><Card t={c.letter} w={2.6} gloss={0.12} thick={0.02} /></group><group ref={gifts}>{plates.map((p, i) => <group key={i}><Card t={p} w={1.38} gloss={0.8} thick={0.1} /></group>)}</group></>;
}
const MINE = [block(["OK FINE,", "I’M IN"], 1300, 860, "#2536f0", "#ffffff", 330)];
function Mine({ c }: Kit) {
  const g = useRef<THREE.Group>(null), ring = useRef<THREE.Group>(null), t = useDrawn(MINE)[0];
  useFrame(({ clock }) => { const q = clock.elapsedTime - AT.mine, k = spring(q - 0.05, 6, 9), go = dive((q - 2.65) / 0.35), bump = Math.exp(-(((q - 1.55) / 0.1) ** 2)); pose(g.current!, { y: 0.05, z: 1.1 + (1 - k) * -9 + go * 11, rz: -0.05 + Math.sin(q * 2.4) * 0.03, ry: (1 - k) * 2 + Math.sin(q * 2) * 0.12, s: 1 + bump * 0.12 });
    kids(ring, (m, i) => { const a = (i / 12) * TAU - q * 0.6, s = expo((q - i * 0.02) / 0.6); pose(m, { x: Math.cos(a) * 1.75 * s, y: Math.sin(a) * 3.1 * s, z: -1.8 + go * 9, rz: Math.sin(a) * 0.25, ry: Math.cos(a) * -0.5, s }); }); });
  return <><group ref={ring}>{PARTY.map((n) => <group key={n}><Card t={c[n]} w={1.05} /></group>)}</group><group ref={g}><Card t={t} w={2.75} gloss={0.5} thick={0.3} /></group></>;
}
/** A slot machine that cannot settle on a date, because it does not know yours. It stays on "?" behind the ending. */
const DAYS = ["12 JAN", "3 MAR", "27 MAY", "8 JUN", "19 JUL", "30 AUG", "4 SEP", "21 OCT", "16 NOV", "25 DEC"];
const REEL = [...DAYS.map((d, i) => block([d], 1100, 420, ["#ff97cb", "#54c7ff", "#ffdf4f", "#4fe0a8", "#ff9a3d"][i % 5], INK, 270)), block(["?"], 1100, 420, RED, "#ffffff", 370)];
function When() {
  const drum = useRef<THREE.Group>(null), all = useRef<THREE.Group>(null), t = useDrawn(REEL), N = 11, R = 1.55;
  useFrame(({ clock }) => { const q = clock.elapsedTime - AT.when, k = spring(q - 0.02, 6, 6), up = smooth(2.75, 3.5, q), land = 1 - (1 - clamp(q / 1.75)) ** 3; pose(all.current!, { y: mix(-0.35, 1.62, up) + (1 - k) * -6, z: -0.7 - up * 0.4, s: mix(1, 0.62, up), ry: Math.sin(q * 1.3) * 0.12 });
    drum.current!.rotation.x = TAU / N + (land - 1) * TAU * 2.5 + Math.sin(Math.max(0, q - 1.75) * 9) * 0.05 * Math.exp(-Math.max(0, q - 1.75) * 3); });
  return <group ref={all}><group ref={drum}>{t.map((x, i) => { const a = (i / N) * TAU; return <group key={i} position={[0, -Math.sin(a) * R, Math.cos(a) * R]} rotation-x={a}><Card t={x} w={2.2} gloss={0.7} thick={0.08} /></group>; })}</group></group>;
}
const LOOKS: [number, Look][] = [[0, { a: "#ffdf4f", b: "#ff9a1f", shade: 0.3 }], [0.98, { a: "#8a1040", b: "#1f020e", shade: 0.4 }], [OUT + 0.05, { a: "#3a3140", b: "#0c080e", shade: 0.4 }], [AT.meh, { a: "#a9a4a8", b: "#6e686d", shade: 0.3 }], [AT.smash + 0.1, { a: "#ff5a6e", b: "#b00228", shade: 0.36 }], [AT.wake, { a: "#4a5bff", b: "#1420b8", shade: 0.4 }], [AT.wake + FLIP, { a: "#ff9fd0", b: "#e2468f", shade: 0.3 }], [AT.fill, { a: "#ffe36b", b: "#ffb52e", shade: 0.28 }], [AT.mine, { a: "#5ef0bb", b: "#12a877", shade: 0.28 }], [AT.when, { a: "#8a0f42", b: "#22020f", shade: 0.34 }]];
const camera = (t: number) => {
  const thump = (at: number, v: number) => (t > at ? Math.exp(-(t - at) * 7) * Math.sin((t - at) * 46) * v : 0), sh = thump(0, 0.1) + thump(AT.smash + 0.12, 0.2) + thump(AT.wake + FLIP, 0.1);
  eye.set(sh, sh * 0.7, 12); let open = 0.06;
  if (t < AT.meh) open = 0.04; else if (t < AT.wake) eye.x += Math.sin(t) * 0.2; else if (t < AT.fill) { eye.x += Math.sin(t * 0.8) * 0.4; open = 0.08; } else if (t < AT.when) eye.z = 12.2; else eye.x += Math.sin(t * 0.5) * 0.3;
  return open;
};
const HUD = <>
  <Say text="You don’t celebrate" from={1.2} to={3.1} y={1.98} size={0.4} color={D} /><Say text="YOUR BIRTHDAY?!" from={1.75} to={3.1} y={1.5} size={0.6} color={SUN} />
  <Say text="“It’s just another day”" from={3.85} to={6.2} y={1.98} size={0.36} color={D} />
  <Say text="You get your own page" from={9.2} to={11} y={1.95} size={0.4} color={D} /><Say text="At midnight, it wakes up" from={11.3} to={12.7} y={1.95} size={0.34} color={INK} pill={SUN} />
  <Say text="Wishes" from={13.1} to={14.55} y={1.98} size={0.66} color={INK} /><Say text="Letters" from={14.75} to={15.75} y={1.98} size={0.66} color={INK} /><Say text="3D gifts" from={16} to={17.6} y={1.98} size={0.66} color={INK} />
  <Say text="So… when’s yours?" from={21.3} to={23.55} y={1.75} size={0.44} color={SUN} />
  <Say text="Add your birthday now" from={24.1} to={31} y={0.12} size={0.36} color={SUN} /><Say text="merrinow.etriq.online" from={24.9} to={31} y={-0.5} size={0.235} color={INK} font="body" pill={SUN} /><Say text="Free. No app. Link in bio." from={25.6} to={31} y={-1.02} size={0.2} color={D} font="body" /><Logo from={26.9} to={31} y={-1.7} size={0.56} />
</>;
function Scenes() {
  const c = useCards(NAMES); useFilming();
  return <>
    <Shot from={0} to={AT.meh} late={0.02}><Opening c={c} /></Shot><Shot from={AT.meh} to={AT.wake} late={0.02}><Meh /></Shot><Shot from={AT.wake} to={AT.fill} late={0.02}><Wake c={c} /></Shot><Shot from={AT.fill} to={AT.mine} late={0.02}><Fill c={c} /></Shot><Shot from={AT.mine} to={AT.when} late={0.02}><Mine c={c} /></Shot><Shot from={AT.when} to={AT.stop}><When /></Shot>
    <Studio hud={HUD} looks={LOOKS} camera={camera} />
  </>;
}
export default function Hook() { return <Ad><Scenes /></Ad>; }
