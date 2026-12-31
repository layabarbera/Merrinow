"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import Stage, { useReducedMotion } from "./Stage";
import { rand, Shadow } from "./parts";
import { RADIUS, TALL, TOP, WIDE, type CakeShapes, type Shape } from "./cake/shapes";

/** Food colours are darker and less pure than the interface palette, as real ingredients are. */
const F = { cream: "#fbeeda", rose: "#ee9fb6", glaze: "#8f0a20", cherry: "#6f0512", china: "#fbf7f4", gold: "#d9a441" };
const WAX = ["#3448c8", "#c51f38", "#eab02c", "#e8659c"], SIZE = 0.8, Y = -1.12, FACING = 0.6, TAU = Math.PI * 2;

/** Real wax carries light: the stem glows below a burning flame. Needs an aLit attribute (0 to 1). */
const waxMaterial = () => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.3 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aLit; varying float vLit; varying vec3 vWax;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLit = aLit; vWax = vec3(-uv.x * 6.2831853, position.y + 0.5, 0.0);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vLit; varying vec3 vWax;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat stripe = smoothstep(0.35, 0.62, cos(vWax.x * 2.0 + vWax.y * 8.5));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.87, 0.8), stripe);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * 0.7 + vec3(0.5, 0.2, 0.04)) * vLit * pow(vWax.y, 5.0) * 0.85;");
  };
  return m;
};

function SugarStrands({ r, h, n = 200 }: { r: number; h: number; n?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = rand(i, 1) * TAU; o.position.set(Math.cos(a) * r, 0.08 + rand(i, 2) ** 2.1 * h, Math.sin(a) * r); o.rotation.set(0, -a, 0); o.rotateX(rand(i, 3) * 3.14); o.rotateZ((rand(i, 4) - 0.5) * 0.5); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, c.set(["#3c50c4", "#eebd38", "#c21a35", "#ea7ba8", "#fff6ec"][i % 5])); }
    ref.current!.instanceMatrix.needsUpdate = true; if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [r, h, n]);
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow><capsuleGeometry args={[0.02, 0.1, 3, 8]} /><meshPhysicalMaterial roughness={0.38} clearcoat={0.4} /></instancedMesh>;
}


const geometry = (s: Shape) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(s.position, 3)); g.setAttribute("normal", new THREE.BufferAttribute(s.normal, 3)); g.setAttribute("uv", new THREE.BufferAttribute(s.uv, 2)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); return g; };
type Built = { shapes: CakeShapes; marks: { wall: ImageBitmap; top: ImageBitmap } | null };

/** Publishes where the flame belongs. Only scripts/cake.mjs reads it. */
function Marks() {
  const camera = useThree((s) => s.camera), size = useThree((s) => s.size);
  useEffect(() => {
    camera.updateMatrixWorld();
    const at = (y: number) => { const p = new THREE.Vector3(0, Y + SIZE * y, 0).project(camera); return { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height }; };
    const base = at(TOP + TALL + 0.06); document.body.dataset.wick = JSON.stringify({ ...base, unit: base.y - at(TOP + TALL + 1.06).y });
  }, [camera, size]);
  return null;
}

type Props = { color: number; lit: boolean; photo?: boolean; /** Lights out: only the candle. For the scripts. */ night?: boolean; onReady?: () => void; className?: string };
function Cake({ built, color, lit, photo = false, night = false, onReady, rest }: Props & { built: Built; rest: (still: boolean) => void }) {
  const kit = useMemo(() => {
    const g = Object.fromEntries(Object.entries(built.shapes).map(([k, s]) => [k, geometry(s)])) as Record<keyof CakeShapes, THREE.BufferGeometry>;
    g.wax.setAttribute("aLit", new THREE.BufferAttribute(new Float32Array(g.wax.attributes.position.count).fill(lit ? 1 : 0), 1));
    const map = (b?: ImageBitmap) => { if (!b) return null; const t = new THREE.Texture(b); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
    const wall = map(built.marks?.wall), top = map(built.marks?.top);
    const cream = (c: string, bumpMap: THREE.Texture | null, bumpScale: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.52, bumpMap, bumpScale, emissive: "#c9785f", emissiveIntensity: 0.045 });
    const waxMat = waxMaterial(); waxMat.color.set(WAX[color]);
    const m = { side: cream(F.cream, wall, 1.6), lid: cream(F.cream, top, 2.2), pipe: cream(F.cream, null, 1), rose: cream(F.rose, null, 1), wax: waxMat,
      glaze: new THREE.MeshPhysicalMaterial({ color: F.glaze, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#5a0010", emissiveIntensity: 0.16 }), cherry: new THREE.MeshPhysicalMaterial({ color: F.cherry, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, emissive: "#6a0010", emissiveIntensity: 0.22 }),
      china: new THREE.MeshPhysicalMaterial({ color: F.china, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }), gold: new THREE.MeshStandardMaterial({ color: F.gold, metalness: 1, roughness: 0.22 }), stem: new THREE.MeshStandardMaterial({ color: "#6d6a24", roughness: 0.7 }), wick: new THREE.MeshStandardMaterial({ color: "#2a1a14", roughness: 1 }) };
    return { g, m, wall, top };
  }, [built, color, lit]);
  useEffect(() => () => { Object.values(kit.g).forEach((x) => x.dispose()); Object.values(kit.m).forEach((x) => x.dispose()); kit.wall?.dispose(); kit.top?.dispose(); }, [kit]);

  const turn = useRef<THREE.Group>(null), el = useThree((s) => s.gl.domElement), calm = useReducedMotion();
  const state = useRef({ from: null as number | null, v: 0, frames: 0, slow: 0, auto: true, resting: false });
  useEffect(() => { state.current.auto = !photo && !calm; }, [photo, calm]);
  useEffect(() => {
    const s = state.current, wake = () => { if (s.resting) { s.resting = false; rest(false); } };
    const down = (e: PointerEvent) => { s.from = e.clientX; wake(); }, move = (e: PointerEvent) => { if (s.from === null || !turn.current) return; const d = (e.clientX - s.from) * 0.007; turn.current.rotation.y += d; s.v = d * 60; s.from = e.clientX; }, up = () => { s.from = null; };
    el.addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  }, [el, rest]);
  useFrame((_, dt) => {
    const s = state.current, d = Math.min(dt, 0.05); s.frames++;
    if (s.frames === 4) onReady?.();                      // lights and textures have settled
    if (s.frames < 5 || photo || !turn.current) return;
    // A device that cannot hold about 45 frames a second gets a still cake instead of a stuttering one. It can still be turned by hand.
    if (s.auto && s.frames > 30) { s.slow = s.slow * 0.96 + (dt > 0.023 ? 0.04 : 0); if (s.slow > 0.5) s.auto = false; }
    const goal = s.auto && s.from === null ? 0.16 : 0;
    if (s.from === null) { s.v = THREE.MathUtils.damp(s.v, goal, 2.5, d); turn.current.rotation.y += s.v * d; }
    if (!s.auto && s.from === null && Math.abs(s.v) < 0.003 && !s.resting) { s.resting = true; rest(true); }
  });
  const { g, m } = kit, solid = { castShadow: true, receiveShadow: true };
  return (
    <group position-y={Y} scale={SIZE}>
      <Shadow r={RADIUS + 1.9} y={-0.24} opacity={0.4} />
      {lit && <pointLight position={[0, TOP + TALL + 0.7, 0.25]} color="#ffa24a" intensity={night ? 21 : 9} distance={night ? 14 : 7} decay={1.7} />}
      {night && lit && <pointLight position={[0, TOP + TALL + 1.6, 3.4]} color="#ff8a3a" intensity={16} distance={9} decay={1.6} />}
      <group ref={turn} rotation-y={FACING}>
        <mesh geometry={g.stand} material={m.china} position-y={-0.02} {...solid} />
        <mesh position-y={0.083} rotation-x={Math.PI / 2} material={m.gold}><torusGeometry args={[RADIUS + 0.938, 0.02, 10, 160]} /></mesh>
        <mesh geometry={g.side} material={m.side} {...solid} /><mesh geometry={g.lid} material={m.lid} receiveShadow />
        <mesh geometry={g.glaze} material={m.glaze} {...solid} /><mesh geometry={g.piping} material={m.pipe} {...solid} />
        <mesh geometry={g.swirls} material={m.rose} {...solid} /><mesh geometry={g.cherries} material={m.cherry} castShadow /><mesh geometry={g.stems} material={m.stem} castShadow />
        <SugarStrands r={RADIUS + 0.012} h={0.7} n={420} />
        <group position-y={TOP - 0.01}>
          <mesh geometry={g.wax} material={m.wax} position-y={TALL / 2} scale={[WIDE, TALL, WIDE]} {...solid} />
          <Shadow r={0.42} y={0.02} opacity={0.6} />
          <mesh position-y={TALL + 0.05} material={m.wick}><cylinderGeometry args={[0.018, 0.028, 0.24, 10]} /></mesh>
        </group>
      </group>
    </group>
  );
}

/** The homepage cake. Its shapes are built in a worker and its shaders compiled off the main thread, so it never holds up the page. */
export default function YearCake(props: Props) {
  const [built, setBuilt] = useState<Built | null>(null), [still, rest] = useState(false);
  useEffect(() => {
    const w = new Worker(new URL("./cake/worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<Built>) => { setBuilt(e.data); w.terminate(); };
    return () => w.terminate();
  }, []);
  if (!built) return null;
  return <Stage studio={props.photo ? "photo" : "live"} still={still} lightsOff={props.night} label="" camera={[0, 5.6, 9.6]} fov={34} className={props.className}>{props.photo && <Marks />}<Cake {...props} built={built} rest={rest} /></Stage>;
}
