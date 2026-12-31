/* eslint-disable react-hooks/immutability -- three.js objects are changed in place on every frame, by design */
"use client";
/* Development only: "Nobody celebrates alone", the second 60 second film, drawn one exact frame at a time by scripts/ad.mjs. */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import Ad, { body, Card, clamp, eye, expo, kids, Logo, type Look, PARTY, Phone, pose, round, Say, Shot, smooth, spring, Studio, useCards, useDrawn, useFilming } from "./Ad";
import { rand } from "./parts";

const AT = { alone: 0, turn: 5.4, page: 11, found: 17, write: 25, land: 31.5, back: 37.5, sky: 43.5, stop: 60 };
const mix = THREE.MathUtils.lerp, TAU = Math.PI * 2, dive = (x: number) => clamp(x) ** 3;
const STRIPS = Array.from({ length: 8 }, (_, i) => `strip${i}`), LAMPS = ["lantern-amber", "lantern-coral", "lantern-rose"];
const NAMES = [...PARTY, ...STRIPS, "note0", "note1", "phone-live", "phone-wait", ...LAMPS, "x-lamp-cake-dark", "x-lamp-cake-lit", "x-cake-flame", "x-candles-them-dark", "x-candles-them-lit", "x-candles-you-dark", "x-candles-you-lit"];
type Kit = { c: Record<string, THREE.Texture> };
const plane = new THREE.PlaneGeometry(1, 1), ratio = (t: THREE.Texture) => { const i = t.image as { width: number; height: number }; return i.height / i.width; };
/** A cut-out picture, lit by nothing but itself. */
const Pic = ({ t, w, order = 0, add = false, ref }: { t: THREE.Texture; w: number; order?: number; add?: boolean; ref?: React.Ref<THREE.Mesh> }) => <mesh ref={ref} geometry={plane} scale={[w, w * ratio(t), 1]} renderOrder={order}><meshBasicMaterial map={t} transparent depthWrite={false} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} /></mesh>;
const fade = (m: THREE.Object3D | null | undefined, a: number) => { if (!m) return; m.visible = a > 0.003; ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = a; };
const GLOW = [{ w: 256, h: 256, draw: (x: CanvasRenderingContext2D) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,196,110,.9)"); g.addColorStop(0.3, "rgba(255,140,60,.32)"); g.addColorStop(1, "rgba(255,110,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } }];
/** A living flame: the base stays on the wick, the tip wanders. */
function Fire({ c, h, on, halo = 5 }: Kit & { h: number; on: (t: number) => number; halo?: number }) {
  const g = useRef<THREE.Group>(null), glow = useDrawn(GLOW)[0];
  useFrame(({ clock }) => { const t = clock.elapsedTime, k = on(t); g.current!.visible = k > 0.01; const f = 1 + Math.sin(t * 11) * 0.045 + Math.sin(t * 19.3) * 0.03; g.current!.children[0].scale.set(h * halo * k * f, h * halo * k * f, 1); g.current!.children[1].scale.set(k * (2 - f), k * f, 1); g.current!.children[1].rotation.z = Math.sin(t * 3.1) * 0.05 + Math.sin(t * 7.7) * 0.03; });
  return <group ref={g}><mesh geometry={plane} position-y={h * 0.4} renderOrder={6}><meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh><group><group position-y={h * 0.46}><Pic t={c["x-cake-flame"]} w={h / ratio(c["x-cake-flame"])} order={7} /></group></group></group>;
}
/** One cake, one candle, nobody there. Then the flame. */
function Alone({ c }: Kit) {
  const g = useRef<THREE.Group>(null), lit = useRef<THREE.Mesh>(null), W = 3.3, H = W * ratio(c["x-lamp-cake-dark"]);
  const on = (t: number) => spring(t - AT.turn, 6, 8) * (1 - dive((t - AT.page + 0.4) / 0.4));
  useFrame(({ clock }) => { const t = clock.elapsedTime, k = clamp((t - AT.turn) / 0.6); pose(g.current!, { y: mix(-1.25, -1.05, smooth(0, 8, t)) - dive((t - AT.page + 0.45) / 0.45) * 6, z: mix(-2.2, 0.7, smooth(0, 11, t)), ry: Math.sin(t * 0.35) * 0.05 }); fade(lit.current, k * (0.93 + Math.sin(t * 11) * 0.04)); });
  return <group ref={g}><Pic t={c["x-lamp-cake-dark"]} w={W} order={1} /><Pic ref={lit} t={c["x-lamp-cake-lit"]} w={W} order={2} /><group position={[0, H * 0.225, 0.02]}><Fire c={c} h={0.62} on={on} halo={6.5} /></group></group>;
}
/** Lanterns drifting up; "crowd" says how many are awake at a moment. */
function Sky({ c, from, n, crowd, lift = 0.5, lead = false }: Kit & { from: number; n: number; crowd: (q: number) => number; lift?: number; lead?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const q = clock.elapsedTime - from, awake = crowd(q); kids(g, (m, j) => { const i = lead ? j : j + 1; const far = i === 0 ? 0 : 2 + rand(i, 1) ** 1.4 * 22, wide = 1.7 + far * 0.3, high = 3.6 + far * 0.62, speed = lift * (0.6 + rand(i, 5) * 0.6); const y = i === 0 ? -1.1 + q * 0.12 : ((((rand(i, 3) * 2 * high + q * speed) % (2 * high)) + 2 * high) % (2 * high)) - high; const k = i === 0 ? expo(q / 0.8) : expo((awake * n - i) / (n * 0.09)); const x = i === 0 ? 0 : (rand(i, 2) - 0.5) * 2 * wide; pose(m, { x: x + Math.sin(q * 0.5 + i) * 0.12, y, z: i === 0 ? 1.2 : -far, rz: Math.sin(q * 0.8 + i * 1.7) * 0.07, s: k * (i === 0 ? 1 : smooth(-high, -high + 1, y)) }); }); });
  return <group ref={g}>{Array.from({ length: n }, (_, i) => <group key={i}><Pic t={c[LAMPS[i % 3]]} w={i === 0 && lead ? 0.78 : 0.62} order={i === 0 ? -0.5 : -1 - (i / n) * 8} /></group>)}</group>;
}
function Own({ c }: Kit) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.page, k = spring(t - 0.05, 4.5, 5), go = dive((t - 5.55) / 0.45); pose(g.current!, { x: Math.sin(t * 0.6) * 0.08 - go * 5, y: -0.72 + (1 - k) * -7, z: 0.25, rx: -0.09 + Math.sin(t * 0.8) * 0.04, ry: mix(-3.4, 0, expo(t / 1.5)) + mix(0.36, -0.36, smooth(0.8, 5.4, t)) - go, rz: 0.03 * Math.sin(t) }); });
  return <group ref={g}><Phone t={c["phone-wait"]} w={2.02} /></group>;
}
/** The day's cards. One is picked out and comes to the front. */
function Found({ c }: Kit) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.found, go = dive((t - 7.55) / 0.42); g.current!.rotation.set(-0.1, mix(0.34, -0.16, smooth(0, 5, t)), 0); g.current!.position.y = -1.72;
    kids(g, (m, i) => { const col = (i % 3) - 1, row = 1.5 - Math.floor(i / 3), k = spring(t - 0.15 - i * 0.07, 6, 7), wave = Math.exp(-(((t - 2.3 - i * 0.09) / 0.17) ** 2)) * 0.4, pick = i === 4 ? smooth(4.6, 5.7, t) : 0, dim = smooth(4.6, 5.7, t) * (i === 4 ? 0 : 1);
      pose(m, { x: mix(col * 1.2 * k, 0, pick), y: mix(row * 1.58 * k, 0.72, pick) - go * (i === 4 ? 0 : 7), z: (1 - k) * (5 + i * 0.1) + wave + pick * 2.6 - dim * 2.4 + (i === 4 ? go * 8 : 0), ry: (1 - k) * 2.2 - pick * 0.05 + pick * Math.sin(t * 1.5) * 0.12, rz: (1 - k) * (rand(i, 1) - 0.5) * 2, s: 0.35 + 0.65 * clamp(k) + pick * 0.3 }); }); });
  return <group ref={g}>{["party4", "party1", "party5", "party0", "party10", "party6", "party2", "party11", "party3", "party8", "party7", "party9"].map((n) => <group key={n}><Card t={c[n]} w={1.1} /></group>)}</group>;
}
const WISH = "Happy birthday, Tara! We’ve never met, but I hope today is full of people, cake and good news.";
/** A wish being written, letter by letter, then folded into the air. */
function Write() {
  const g = useRef<THREE.Group>(null), pen = useRef<THREE.Group>(null), had = useRef(-1);
  const kit = useMemo(() => { const e = document.createElement("canvas"); e.width = 1000; e.height = 900; const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return { e, t }; }, []);
  const lines = useMemo(() => { const x = kit.e.getContext("2d")!; x.font = `500 66px "Comic Neue", "Segoe Print", ${body()}`; const out: string[] = []; let l = ""; for (const w of WISH.split(" ")) { if (x.measureText(`${l} ${w}`).width > 820) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } out.push(l); return out; }, [kit]);
  const tip = useRef({ x: 0, y: 0 });
  useFrame(({ clock }) => {
    const t = clock.elapsedTime - AT.write, n = Math.floor(clamp((t - 0.75) / 3.6) * WISH.length), name = Math.floor(clamp((t - 4.45) / 0.35) * 4);
    if (n * 10 + name !== had.current) { had.current = n * 10 + name; const x = kit.e.getContext("2d")!; x.clearRect(0, 0, 1000, 900); round(x, 1000, 900, 26, "#ffdf4f"); x.fillStyle = "#3d0319"; x.font = `500 66px "Comic Neue", "Segoe Print", ${body()}`; let left = n; lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); if (left > 0) { x.fillText(s, 90, 165 + i * 98); tip.current = { x: 90 + x.measureText(s).width, y: 150 + i * 98 }; } left -= l.length + 1; }); x.font = `700 58px ${body()}`; x.fillText("From", 90, 800); x.font = `500 66px "Segoe Print", ${body()}`; const nm = "Zoya".slice(0, name); x.fillText(nm, 260, 800); if (name) tip.current = { x: 260 + x.measureText(nm).width, y: 790 }; x.fillRect(250, 822, 420, 4); kit.t.needsUpdate = true; }
    const k = spring(t - 0.05, 5.5, 6), go = smooth(5.35, 6.7, t); pose(g.current!, { x: go * go * 1.2, y: -0.62 + (1 - k) * -6 + go * 5.2, z: 0.7 - go * 5, rx: (1 - k) * -0.9 - go * 0.5, ry: mix(0.2, -0.13, smooth(0, 5, t)) + go * 1.6, rz: -0.035 + go * 0.7, s: 1 - go * 0.5 });
    const w = 2.95, h = w * 0.9; pose(pen.current!, { x: (tip.current.x / 1000 - 0.5) * w, y: (0.5 - tip.current.y / 900) * h + Math.sin(t * 34) * 0.02, z: 0.1 + smooth(4.8, 5.2, t) * 3, s: t > 0.6 && t < 5.2 ? 1 : 0 });
  });
  return <group ref={g}><Card t={kit.t} w={2.95} gloss={0.1} thick={0.03} /><group ref={pen}><group rotation={[0.5, 0.35, -0.6]}><mesh position-y={0.1} castShadow><coneGeometry args={[0.045, 0.2, 24]} /><meshStandardMaterial color="#ffc86b" metalness={0.8} roughness={0.25} /></mesh><mesh rotation-x={Math.PI} position-y={0.1}><coneGeometry args={[0.045, 0.2, 24]} /><meshStandardMaterial color="#ffc86b" metalness={0.8} roughness={0.25} /></mesh><mesh position-y={0.85} castShadow><cylinderGeometry args={[0.062, 0.05, 1.3, 32]} /><meshPhysicalMaterial color="#2536f0" roughness={0.25} clearcoat={1} /></mesh></group></group></group>;
}
function Land({ c }: Kit) {
  const phone = useRef<THREE.Group>(null), g = useRef<THREE.Group>(null), list = ["strip4", "note1", "strip1", "strip3", "note0", "strip2", "strip6", "strip0", "strip7", "strip5"];
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.land, k = spring(t - 0.05, 5, 5.5), go = dive((t - 5.55) / 0.42); pose(phone.current!, { y: -0.78 + (1 - k) * -7 - go * 7, z: 0, rx: -0.08, ry: mix(-1.2, 0.26, expo(t / 1.6)) - 0.1 * t });
    kids(g, (m, i) => { const q = t - 0.55 - i * 0.24, s = spring(q, 5, 5.5), a = (i / list.length) * TAU * 1.9 + t * 0.3; pose(m, { x: mix(Math.cos(a) * 6, Math.cos(a) * 1.3, s), y: mix(5, -2.7 + i * 0.4, s) - go * 7, z: mix(5, Math.sin(a) * 1.75 + 0.15, s), ry: Math.cos(a) * 0.35 + (1 - s) * 3, rz: (rand(i, 5) - 0.5) * 0.28 + (1 - s) * 2, s: q > 0 ? clamp(s) : 0 }); }); });
  return <><group ref={phone}><Phone t={c["phone-live"]} w={1.95} /></group><group ref={g}>{list.map((n) => <group key={n}><Card t={c[n]} w={1.08} gloss={0.15} thick={0.015} /></group>)}</group></>;
}
/** Two candles. The one that was given a light gives it back. */
function Back({ c }: Kit) {
  const them = useRef<THREE.Group>(null), you = useRef<THREE.Group>(null), W = 2.5, wick = W * 0.262;
  const lean = (t: number) => { const q = t - AT.back; return smooth(1.1, 2.2, q) * (1 - smooth(2.75, 3.7, q)); }, caught = AT.back + 2.35;
  useFrame(({ clock }) => { const t = clock.elapsedTime, q = t - AT.back, k = spring(q - 0.05, 5, 5.5), k2 = spring(q - 0.2, 5, 5.5), l = lean(t), go = dive((q - 5.6) / 0.4);
    pose(you.current!, { x: mix(-0.86, -0.12, l), y: -1.15 + (1 - k) * -6 + Math.sin(l * Math.PI) * 0.22 - go * 6, z: 0.3, rz: l * -0.84, s: 1 }); pose(them.current!, { x: 0.86 - l * 0.1, y: -1.15 + (1 - k2) * -6 - go * 6, z: 0.1, s: 1 }); const on = clamp((t - caught) / 0.5); fade(them.current!.children[1], on * (0.95 + Math.sin(t * 12) * 0.04)); fade(you.current!.children[1], 0.96 + Math.sin(t * 10) * 0.03); });
  return <><group ref={them}><Pic t={c["x-candles-them-dark"]} w={W} order={1} /><Pic t={c["x-candles-them-lit"]} w={W} order={2} /><group position={[0, wick, 0.02]}><Fire c={c} h={0.56} on={(t) => spring(t - caught, 6, 8)} /></group></group><group ref={you}><Pic t={c["x-candles-you-dark"]} w={W} order={3} /><Pic t={c["x-candles-you-lit"]} w={W} order={4} /><group position={[0, wick, 0.02]}><Fire c={c} h={0.56} on={() => 1} /></group></group></>;
}

/** A soft dark behind the words, so they stay readable over a bright sky. */
const DARK = [{ w: 256, h: 256, draw: (x: CanvasRenderingContext2D) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(12,3,24,.95)"); g.addColorStop(0.55, "rgba(12,3,24,.8)"); g.addColorStop(1, "rgba(12,3,24,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } }];
function Shade({ spots }: { spots: { from: number; to: number; y: number; h: number }[] }) {
  const g = useRef<THREE.Group>(null), t = useDrawn(DARK)[0];
  useFrame(({ clock }) => kids(g, (m, i) => fade(m, smooth(spots[i].from, spots[i].from + 0.8, clock.elapsedTime) * (1 - smooth(spots[i].to, spots[i].to + 0.5, clock.elapsedTime)))));
  return <group ref={g}>{spots.map((s, i) => <mesh key={i} geometry={plane} position={[0, s.y, 0]} scale={[4.4, s.h, 1]} renderOrder={50}><meshBasicMaterial map={t} transparent depthTest={false} depthWrite={false} /></mesh>)}</group>;
}

const LOOKS: [number, Look][] = [[0, { a: "#1b0a1c", b: "#050106", shade: 0.2 }], [AT.turn, { a: "#5c0f22", b: "#14020a", shade: 0.3 }], [AT.page, { a: "#ffb3da", b: "#f573b4", shade: 0.26 }], [AT.found, { a: "#4a5bff", b: "#1420b8", shade: 0.4 }], [AT.write, { a: "#ff9fd0", b: "#d00530", shade: 0.32 }], [AT.land, { a: "#7a0a33", b: "#1c020f", shade: 0.42 }], [AT.back, { a: "#3a0a3f", b: "#0c0212", shade: 0.3 }], [AT.sky, { a: "#2a1550", b: "#07020f", shade: 0 }]];
const camera = (t: number) => {
  let open = 0.05; eye.set(0, 0, 12);
  if (t < AT.page) eye.set(Math.sin(t * 0.3) * 0.3, 0.1, 12);
  else if (t < AT.found) { eye.set(mix(-0.7, 0.7, smooth(11, 17, t)), 0.2, 12.2); open = 0.07; }
  else if (t < AT.write) { eye.set(mix(0.8, -0.3, smooth(17, 23, t)), 0.1, mix(11.4, 12.2, smooth(17, 21, t))); open = 0.08; }
  else if (t < AT.land) { eye.set(Math.sin(t) * 0.25, 0, 12); }
  else if (t < AT.back) { eye.set(Math.sin(t * 0.6) * 0.6, 0.1, 12.2); open = 0.09; }
  else if (t < AT.sky) { eye.set(mix(-0.35, 0.35, (t - 37.5) / 6), 0, mix(12, 11.3, (t - 37.5) / 6)); }
  else { eye.set(Math.sin(t * 0.25) * 0.35, 0, mix(11, 13, smooth(43.5, 50, t))); open = 0.07; }
  return open;
};
const D = "#fff5fa", SUN = "#ffdf4f", INK = "#3d0319", RED = "#d00530";
const Step = ({ n, at, to, bg, ink }: { n: string; at: number; to: number; bg: string; ink: string }) => <Say text={n} from={at} to={to} y={2.32} size={0.17} color={ink} font="body" pill={bg} />;
const HUD = <>
  <Shade spots={[{ from: 46.9, to: 49.2, y: 1.6, h: 1.5 }, { from: 49.7, to: 53.2, y: 0.38, h: 2.2 }, { from: 53.5, to: 70, y: -0.05, h: 3.7 }]} />
  <Say text="Somewhere today," from={0.75} to={4.95} y={1.8} size={0.34} color="#b9a4b4" /><Say text="someone’s birthday" from={1.7} to={4.98} y={1.4} size={0.34} color={D} /><Say text="was forgotten." from={2.85} to={5.0} y={1.0} size={0.34} color={D} />
  <Say text="Not in 2027." from={5.6} to={7.85} y={1.5} size={0.52} color={SUN} /><Say text="Nobody celebrates" from={8.1} to={10.6} y={1.7} size={0.4} color={D} /><Say text="alone" from={9.15} to={10.62} y={1.2} size={0.62} color={SUN} />
  <Step n="Step 1" at={11.3} to={16.4} bg={RED} ink="#ffffff" /><Say text="Claim your day" from={11.6} to={16.45} y={1.86} size={0.42} color={INK} />
  <Step n="Step 2" at={17.3} to={24.4} bg={SUN} ink={INK} /><Say text="Get found" from={17.6} to={21.35} y={1.84} size={0.48} color={D} /><Say text="By friends" from={21.55} to={22.95} y={1.84} size={0.44} color={D} /><Say text="or someone new" from={23.1} to={24.4} y={1.84} size={0.4} color={SUN} />
  <Step n="Step 3" at={25.3} to={31} bg={INK} ink="#ffffff" /><Say text="Send a wish" from={25.55} to={28.35} y={1.84} size={0.46} color={INK} /><Say text="Free. No account." from={28.55} to={31.02} y={1.84} size={0.4} color={INK} />
  <Say text="Wishes land" from={31.9} to={34.4} y={2.0} size={0.44} color={SUN} /><Say text="You feel loved" from={34.6} to={37} y={2.0} size={0.42} color={D} />
  <Step n="Step 4" at={37.8} to={42.95} bg={SUN} ink={INK} /><Say text="Wish them back" from={38.1} to={43} y={1.84} size={0.42} color={D} />
  <Say text="One wish is small" from={43.95} to={46.6} y={1.6} size={0.4} color={D} /><Say text="but look" from={47.05} to={49.3} y={1.6} size={0.52} color={SUN} />
  <Say text="Let’s make more" from={50} to={53.3} y={0.62} size={0.42} color={D} /><Say text="wishes happen" from={50.6} to={53.32} y={0.14} size={0.42} color={SUN} />
  <Logo from={53.9} to={61} y={0.66} /><Say text="Nobody celebrates alone" from={55.1} to={61} y={0.0} size={0.36} color={SUN} /><Say text="in 2027" from={56} to={61} y={-0.34} size={0.34} color={SUN} /><Say text="merrinow.vercel.app" from={57} to={61} y={-0.98} size={0.21} color={INK} font="body" pill="#ff97cb" />
</>;
function Scenes() {
  const c = useCards(NAMES); useFilming();
  return <>
    <Shot from={0} to={AT.page} late={0.1}><Alone c={c} /><Sky c={c} from={AT.turn + 2.4} n={26} crowd={(q) => clamp(q / 1.6) * (1 - smooth(2.9, 3.3, q))} lift={0.7} /></Shot>
    <Shot from={AT.page} to={AT.found} late={0.05}><Own c={c} /></Shot><Shot from={AT.found} to={AT.write} late={0.05}><Found c={c} /></Shot><Shot from={AT.write} to={AT.land} late={0.05}><Write /></Shot><Shot from={AT.land} to={AT.back} late={0.05}><Land c={c} /></Shot><Shot from={AT.back} to={AT.sky} late={0.05}><Back c={c} /></Shot>
    <Shot from={AT.sky} to={AT.stop}><Sky c={c} from={AT.sky + 0.1} lead n={420} crowd={(q) => 1.1 * smooth(3.1, 7.6, q)} /></Shot>
    <Studio hud={HUD} looks={LOOKS} camera={camera} />
  </>;
}
export default function Together() { return <Ad><Scenes /></Ad>; }
