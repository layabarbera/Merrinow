"use client";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { NIGHT } from "@/lib/scenes";
import type { SceneName } from "@/lib/types";
import type { Given } from "@/lib/types";
import Stage from "./Stage";
import { ease, useOpened } from "./opened";
import { RealBouquet, RealCrown, RealGiftBox, RealTeddy, RealTrophy } from "./realistic";
import { Birthstone } from "./ring";
import { Sunrise, Vinyl, Watch, type Copy } from "./treasures";
import { CakeModel } from "./PersonCake";
import { C, Candle, Glow, Gloss, heartShape, rand, Spin, starShape } from "./parts";

const PARTY = [C.cherry, C.raspberry, C.butter, C.cream, "#ff5fae"];
const back = (x: number) => { const c = 1.9, y = Math.min(Math.max(x, 0), 1) - 1; return 1 + (c + 1) * y ** 3 + c * y ** 2; };
function Pop({ delay = 0, children, position }: { delay?: number; children: ReactNode; position?: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useOpened((t) => g.current?.scale.setScalar(Math.max(0.0001, back((t - delay) / 0.6))));
  return <group ref={g} position={position} scale={0.0001}>{children}</group>;
}

/** Bits that burst out, then drift down. One instanced draw call. */
function Burst({ n = 160, delay = 0, power = 5, y = 0, shape = "paper", loop = false }: { n?: number; delay?: number; power?: number; y?: number; shape?: "paper" | "dot"; loop?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null), tmp = useMemo(() => new THREE.Object3D(), []), painted = useRef(false);
  useOpened((time) => {
    const m = ref.current; if (!m) return;
    if (!painted.current) { const c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(PARTY[i % PARTY.length])); m.instanceColor!.needsUpdate = true; painted.current = true; }
    for (let i = 0; i < n; i++) {
      let t = time - delay - rand(i, 9) * 0.12; if (loop && t > 0) t %= 5;
      const a = rand(i, 1) * Math.PI * 2, up = 0.5 + rand(i, 2) * 0.7, out = 0.25 + rand(i, 4) * 0.75, k = 1 - Math.exp(-2.4 * Math.max(t, 0));
      tmp.position.set(Math.cos(a) * out * power * k * 0.62, y + up * power * k * 0.8 - 0.42 * Math.max(t, 0) ** 1.6, Math.sin(a) * out * power * k * 0.62);
      tmp.rotation.set(t * (2 + rand(i, 5) * 4), t * 3, a); tmp.scale.setScalar(t <= 0 || t > 6.5 ? 0 : 0.7 + rand(i, 6) * 0.7);
      tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>{shape === "paper" ? <boxGeometry args={[0.16, 0.24, 0.015]} /> : <sphereGeometry args={[0.06, 10, 8]} />}<meshStandardMaterial roughness={0.35} side={THREE.DoubleSide} /></instancedMesh>;
}
function Bob({ children, speed = 1.4, by = 0.12, sway = 0 }: { children: ReactNode; speed?: number; by?: number; sway?: number }) {
  const g = useRef<THREE.Group>(null);
  useOpened((t, dt) => { if (g.current && dt) { g.current.position.y = Math.sin(t * speed) * by; g.current.rotation.z = Math.sin(t * speed * 0.8) * sway; } });
  return <group ref={g}>{children}</group>;
}

function CakeGift() { return <group position-y={-1.7} scale={0.92}><Spin auto={0.35}><Pop><CakeModel lit count={7} /></Pop></Spin></group>; }

function Shell({ i, sky }: { i: number; sky: number }) {
  const n = 90, ref = useRef<THREE.InstancedMesh>(null), tmp = useMemo(() => new THREE.Object3D(), []), flash = useRef<THREE.Sprite>(null), rocket = useRef<THREE.Mesh>(null);
  const x = (rand(i, 1) - 0.5) * 5.4, y = 0.3 + rand(i, 2) * 2.1, z = (rand(i, 3) - 0.5) * 2, color = [C.butter, "#ff5fae", "#7f8bff", "#ff5a4d", C.cream][i % 5];
  useOpened((time) => {
    const t = (time - i * 0.42) % sky, rise = 0.7, m = ref.current!; const e = t - rise;
    rocket.current!.visible = t > 0 && e < 0; rocket.current!.position.set(x, -2.6 + (y + 2.6) * ease(t / rise), z);
    const k = e > 0 ? 1.75 * (1 - Math.exp(-3 * e)) : 0, life = e > 0 ? Math.max(0, 1 - e / 2.6) : 0;
    for (let j = 0; j < n; j++) { const a = Math.acos(1 - (2 * (j + 0.5)) / n), b = Math.PI * (1 + Math.sqrt(5)) * j; tmp.position.set(x + Math.cos(b) * Math.sin(a) * k, y + Math.cos(a) * k - 0.32 * Math.max(e, 0) ** 2, z + Math.sin(b) * Math.sin(a) * k); tmp.scale.setScalar(life * (0.7 + 0.5 * Math.sin(time * 20 + j))); tmp.updateMatrix(); m.setMatrixAt(j, tmp.matrix); }
    m.instanceMatrix.needsUpdate = true; flash.current!.scale.setScalar(e > 0 ? life * 3.2 : 0.001);
  });
  return <><instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[0.075, 8, 6]} /><meshBasicMaterial color={color} toneMapped={false} /></instancedMesh><mesh ref={rocket}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color="#fff2c2" /></mesh><sprite ref={flash} position={[x, y, z]}><Glow color={color} /></sprite></>;
}
const Fireworks = () => <group>{Array.from({ length: 8 }, (_, i) => <Shell key={i} i={i} sky={3.6} />)}</group>;
function Star() {
  const g = useRef<THREE.Group>(null), shape = useMemo(() => starShape(0.4), []), trail = useRef<THREE.Group>(null);
  useOpened((t) => {
    const k = ease(t / 1.5); g.current!.position.set(-5 + 5.2 * k, 3.2 - 3.2 * k + (k === 1 ? Math.sin(t * 1.5) * 0.12 : 0), -3 + 3 * k); g.current!.rotation.z = (1 - k) * 7; g.current!.rotation.y = k === 1 ? Math.sin(t * 0.9) * 0.5 : 0;
    trail.current!.children.forEach((s, i) => { const q = (t * 0.6 + i / 16) % 1; s.position.set(-0.5 - q * 3.4, 0.3 + q * 2.2 + Math.sin(i * 9) * 0.25, -0.4 - q); s.scale.setScalar((1 - q) * 0.9); });
  });
  return <group><group ref={trail}>{Array.from({ length: 16 }, (_, i) => <sprite key={i}><Glow color={i % 2 ? "#ffd1ea" : "#fff"} /></sprite>)}</group><group ref={g}><sprite scale={5}><Glow opacity={0.75} /></sprite><mesh geometry={shape} scale={1.25}><Gloss color={C.gold} metal={0.35} rough={0.2} emissive="#ff9d00" glow={0.25} /></mesh>
    {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.12, 0.42]} scale={[0.09, 0.14, 0.05]}><sphereGeometry args={[1, 14, 12]} /><meshBasicMaterial color={C.wine} /></mesh>)}<mesh position={[0, -0.14, 0.42]} rotation-z={Math.PI}><torusGeometry args={[0.15, 0.035, 8, 20, Math.PI]} /><meshBasicMaterial color={C.wine} /></mesh></group></group>;
}
function Hearts() {
  const g = useRef<THREE.Group>(null), shape = useMemo(() => heartShape(), []), n = 24;
  useOpened((t) => g.current!.children.forEach((h, i) => { const p = (t * (0.11 + rand(i, 2) * 0.09) + rand(i, 1)) % 1; h.position.set((rand(i, 3) - 0.5) * 5.4 + Math.sin(t + i) * 0.25, -3.2 + p * 6.4, (rand(i, 4) - 0.5) * 3 - 0.8); h.rotation.set(0, Math.sin(t * 0.8 + i) * 0.7, Math.sin(t + i * 2) * 0.25); h.scale.setScalar((0.13 + rand(i, 5) * 0.27) * Math.min(1, p * 6, (1 - p) * 6) * ease(t / 0.8)); }));
  return <><group ref={g}>{Array.from({ length: n }, (_, i) => <mesh key={i} geometry={shape}><Gloss color={[C.cherry, "#ff5fae", C.cream, C.raspberry][i % 4]} rough={0.12} /></mesh>)}</group><Pop><Bob by={0.1}><Spin auto={0.8}><mesh geometry={shape} scale={1.05}><Gloss color={C.cherry} rough={0.08} /></mesh></Spin></Bob></Pop></>;
}
function Universe() {
  const g = useRef<THREE.Group>(null), orbits: [number, number, string, number][] = [[1.5, 0.2, C.cherry, 1.3], [2.1, 0.32, C.raspberry, 0.85], [2.8, 0.25, "#ff5fae", 0.6], [3.4, 0.38, C.butter, 0.42]];
  useOpened((t) => g.current!.children.forEach((o, i) => { o.rotation.y = t * orbits[i][3] + i * 1.9; o.scale.setScalar(Math.max(0.001, back((t - 0.3 - i * 0.2) / 0.8))); }));
  return <group rotation-x={0.45} scale={0.86}><Spin auto={0.05}>
    <Pop><group position-y={-0.55} scale={0.44}><CakeModel lit count={5} /></group></Pop><sprite scale={5}><Glow opacity={0.6} /></sprite>
    <group ref={g}>{orbits.map(([r, s, c], i) => <group key={i}><mesh position-x={r}><sphereGeometry args={[s, 28, 20]} /><Gloss color={c} rough={0.15} /></mesh>{i === 1 && <mesh position-x={r} rotation-x={1.2}><torusGeometry args={[0.52, 0.05, 8, 50]} /><Gloss color={C.cream} /></mesh>}{i === 3 && <group position={[r, 0.32, 0]} scale={0.5}><Candle h={0.5} color={C.cherry} /></group>}</group>)}</group>
    {orbits.map(([r], i) => <mesh key={i} rotation-x={Math.PI / 2}><torusGeometry args={[r, 0.011, 6, 100]} /><meshBasicMaterial color="#ffd6ea" transparent opacity={0.7} /></mesh>)}
    {Array.from({ length: 60 }, (_, i) => <mesh key={i} position={[(rand(i, 1) - 0.5) * 9, (rand(i, 2) - 0.5) * 6, (rand(i, 3) - 0.5) * 6 - 1]}><octahedronGeometry args={[0.03 + rand(i, 4) * 0.045]} /><meshBasicMaterial color={i % 3 ? "#fff" : C.butter} /></mesh>)}
  </Spin></group>;
}
function Popper() {
  const g = useRef<THREE.Group>(null);
  useOpened((t) => { const c = t % 5; g.current!.scale.set(1 + (c < 0.7 ? Math.sin(c * 30) * 0.03 : 0), c < 0.7 ? 1 - c * 0.12 : 1 + 0.25 * Math.exp(-(c - 0.7) * 6), 1); });
  return <group position-y={-1.7}><group rotation-z={-0.25}><Pop><group ref={g}><mesh rotation-x={Math.PI} position-y={0.4}><coneGeometry args={[0.8, 2.1, 40, 1, true]} /><meshPhysicalMaterial color={C.raspberry} roughness={0.25} clearcoat={0.8} side={THREE.DoubleSide} /></mesh><mesh position-y={1.45} rotation-x={Math.PI / 2}><torusGeometry args={[0.8, 0.09, 12, 50]} /><Gloss color={C.butter} /></mesh>{[0.15, 0.75].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.31 + (y - 0.15) * 0.38, 0.05, 10, 40]} /><Gloss color={C.cherry} /></mesh>)}</group></Pop></group><Burst n={300} delay={0.7} power={6.6} y={1} loop /></group>;
}
function Card() {
  const lid = useRef<THREE.Group>(null), up = useRef<THREE.Group>(null), heart = useMemo(() => heartShape(0.2), []);
  useOpened((t) => { const k = ease((t - 0.4) / 1.3); lid.current!.rotation.y = -k * 2.45; up.current!.children.forEach((c, i) => c.scale.setScalar(Math.max(0.001, back((t - 1.1 - i * 0.16) / 0.6) * (i ? 0.26 : 0.52)))); });
  return <group rotation={[-0.12, 0.45, 0]} position-x={0.8}><Bob by={0.08}><group position-x={-1.1}>
    <mesh position={[1.1, 0, -0.04]}><boxGeometry args={[2.2, 3, 0.06]} /><Gloss color={C.cream} rough={0.6} /></mesh>
    <group ref={up}><mesh geometry={heart} position={[1.1, 0.35, 0.45]}><Gloss color={C.cherry} rough={0.1} /></mesh>{[[0.4, 1], [1.8, 1.05], [0.45, -0.75], [1.75, -0.8], [1.1, -1]].map(([x, y], i) => <mesh key={i} geometry={heart} position={[x, y, 0.28]}><Gloss color={[C.butter, C.raspberry, "#ff5fae"][i % 3]} /></mesh>)}</group>
    <group ref={lid}><mesh position={[1.1, 0, 0.03]}><boxGeometry args={[2.2, 3, 0.06]} /><Gloss color={C.raspberry} /></mesh><group position={[1.1, -0.65, 0.12]} scale={0.3}><CakeModel lit count={3} /></group></group>
  </group></Bob></group>;
}

const TREASURES: Record<"sunrise" | "birthstone" | "watch" | "vinyl", (p: { copy: Copy }) => ReactNode> = { sunrise: Sunrise, birthstone: Birthstone, watch: Watch, vinyl: Vinyl };
const SCENES: Record<Exclude<SceneName, keyof typeof TREASURES>, (p: { copy: Copy }) => ReactNode> = { cake: CakeGift, bouquet: RealBouquet, giftbox: RealGiftBox, fireworks: Fireworks, star: Star, hearts: Hearts, trophy: RealTrophy, crown: RealCrown, teddy: RealTeddy, universe: Universe, confetti: Popper, card: Card };

/** Change `run` to replay the reveal from the start. `given` is what makes this copy its own. */
export default function GiftStage({ scene, name, run = 0, given, className }: { scene: SceneName; name: string; run?: number; given?: Partial<Given>; className?: string }) {
  const Treasure = scene in TREASURES ? TREASURES[scene as keyof typeof TREASURES] : null, Scene = SCENES[scene as keyof typeof SCENES] ?? CakeGift, copy = { serial: null, finish: null, engraving: null, date: "2027-01-01", ...given };
  return <Stage label={`Animated 3D gift: ${name}`} camera={[0, 0.9, 8.6]} fov={38} studio={Treasure || scene === "trophy" || scene === "crown" ? "jewel" : "live"} poster={`/gifts/${scene}.webp`} className={`${className ?? ""} ${NIGHT.includes(scene) ? "bg-dark" : ""}`}>{Treasure ? <Treasure key={`${scene}-${run}`} copy={copy} /> : <Scene key={`${scene}-${run}`} copy={copy} />}</Stage>;
}
