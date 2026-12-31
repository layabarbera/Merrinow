"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import Stage from "./Stage";
/* Candles in brass holders, photographed by scripts/candles.mjs. Never loaded by visitors. */
const turned = (points: number[][], n = 120) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n), 160);
const FOOT = -1.42, TOP = 0.86, TAU = Math.PI * 2;
/** Runs of wax: [angle, how far down, width, thickness]. */
const RUNS: [number, number, number, number][] = [[0.35, 1.25, 0.17, 0.075], [1.0, 0.55, 0.13, 0.055], [1.55, 0.9, 0.15, 0.07], [2.3, 1.5, 0.16, 0.06], [3.2, 0.7, 0.15, 0.06], [4.1, 1.1, 0.17, 0.07], [5.0, 0.45, 0.13, 0.05], [5.65, 1.7, 0.15, 0.07]];
function wax() {
  const A = 220, H = 200, B = 34, pos: number[] = [], idx: number[] = [];
  const rim = (a: number) => TOP + Math.sin(a * 2 + 0.7) * 0.03 + Math.sin(a * 3) * 0.018;
  const radius = (a: number, y: number) => { let r = 0.3 - 0.022 * ((y - FOOT) / (TOP - FOOT)); for (const [at, long, wide, thick] of RUNS) { let d = Math.abs(a - at) % TAU; d = Math.min(d, TAU - d); const down = rim(a) - y, end = long - down, taper = end > 0 ? 1 : Math.max(0, 1 - (end / 0.085) ** 2) ** 0.5, bulb = 1 + 0.75 * Math.exp(-(((end - 0.03) / 0.1) ** 2)); r += thick * Math.exp(-((d / (wide * (0.8 + 0.25 * bulb))) ** 2)) * taper * bulb * Math.min(1, 0.35 + down * 4); } return r; };
  for (let j = 0; j <= H + B; j++) for (let i = 0; i <= A; i++) { const a = (i / A) * TAU, top = rim(a); let r: number, y: number; if (j <= H) { y = FOOT + (j / H) * (top - FOOT); r = radius(a, y); } else { const k = (j - H) / B, edge = radius(a, top); r = edge * (1 - k); y = k < 0.16 ? top + 0.022 * Math.sin((k / 0.16) * Math.PI) : THREE.MathUtils.lerp(top, TOP - 0.075, Math.min(1, (k - 0.16) / 0.2)); } pos.push(Math.sin(a) * r, y, Math.cos(a) * r); }
  for (let j = 0; j < H + B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Wax carries light, so a burning candle glows from the top down. */
const glowing = (color: string, lit: boolean) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, sheen: 0.4 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvH = position.y;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\nfloat q = clamp((vH - ${FOOT.toFixed(2)}) / ${(TOP - FOOT).toFixed(2)}, 0.0, 1.0);\ntotalEmissiveRadiance += ${lit ? "(diffuseColor.rgb * 1.5 + vec3(0.62, 0.24, 0.05)) * pow(q, 4.5) + diffuseColor.rgb * 0.24" : "diffuseColor.rgb * 0.05"};`); }; return m; };
const Brass = () => <meshStandardMaterial color="#d79b40" metalness={1} roughness={0.22} />;
/** Enough room light for the brass to have something to reflect. */
function Room({ level }: { level: number }) { useFrame(({ scene }) => { scene.environmentIntensity = level; }); return null; }
function Candle({ color, lit }: { color: string; lit: boolean }) {
  const k = useMemo(() => ({ wax: wax(), mat: glowing(color, lit), dish: turned([[0, -1.72], [0.7, -1.72], [0.95, -1.68], [1.12, -1.56], [1.17, -1.44], [1.13, -1.42], [1.07, -1.52], [0.9, -1.61], [0.5, -1.64], [0.36, -1.6], [0.33, -1.5], [0.37, -1.4], [0.42, -1.2], [0.47, -1.13], [0.44, -1.1], [0.36, -1.12]]), wick: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, TOP - 0.1, 0], [0, TOP + 0.06, 0], [0.018, TOP + 0.14, 0], [0.045, TOP + 0.19, 0]].map((p) => new THREE.Vector3(...p))), 24, 0.022, 10) }), [color, lit]);
  return <group><Room level={lit ? 0.62 : 0.3} />
    <mesh geometry={k.dish} castShadow receiveShadow><Brass /></mesh><mesh position={[-1.3, -1.36, 0]} castShadow><torusGeometry args={[0.24, 0.055, 18, 70]} /><Brass /></mesh><mesh position={[-1.23, -1.09, 0]} rotation-z={0.25} scale={[1, 0.35, 0.8]}><sphereGeometry args={[0.2, 30, 20]} /><Brass /></mesh>
    <mesh geometry={k.wax} material={k.mat} castShadow receiveShadow /><mesh geometry={k.wick}><meshStandardMaterial color="#1d100c" roughness={1} emissive={lit ? "#ff5a10" : "#000"} emissiveIntensity={lit ? 0.5 : 0} /></mesh>
    {lit ? <><pointLight position={[0, TOP + 0.55, 0.12]} color="#ffa04a" intensity={5.5} distance={8} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.002} shadow-radius={6} /><pointLight position={[0.9, 0.7, 2.4]} color="#ff8a3a" intensity={6} distance={7} /></> : <pointLight position={[3.2, 0.9, 1.6]} color="#ff9440" intensity={13} distance={9} />}
  </group>;
}
export default function CandleShot({ kind }: { kind: string }) {
  const [who, state] = kind.split("-");
  return <Stage studio="photo" lightsOff label="" camera={[0, 1.4, 9]} fov={26} className="size-full"><Candle color={who === "you" ? "#2334d8" : "#b80a2a"} lit={state === "lit"} /></Stage>;
}
