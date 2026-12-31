"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useReducedMotion } from "./Stage";

export const C = { frosting: "#ff97cb", blush: "#ffd6ea", cream: "#fff5fa", cherry: "#d00530", raspberry: "#2536f0", butter: "#ffcf2e", wine: "#3d0319", sponge: "#f3b765", gold: "#ffb81f", leaf: "#1f9d57" };

/** Glossy, slightly squishy surface used for frosting, plastic and candy. */
export function Gloss({ color, rough = 0.28, metal = 0, emissive, glow = 0 }: { color?: string; rough?: number; metal?: number; emissive?: string; glow?: number }) {
  return <meshPhysicalMaterial color={color} roughness={rough} metalness={metal} clearcoat={0.8} clearcoatRoughness={0.2} emissive={emissive ?? "#000"} emissiveIntensity={glow} />;
}

/** Deterministic pseudo-random, so server restarts and re-renders look identical. */
export const rand = (i: number, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };

export const roundedTier = (r: number, h: number, bevel = 0.18) => {
  const p: THREE.Vector2[] = [new THREE.Vector2(r, 0)];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, h - bevel + Math.sin(a) * bevel)); }
  p.push(new THREE.Vector2(0, h));
  return new THREE.LatheGeometry(p, 72);
};
export const flameShape = () => new THREE.LatheGeometry([[0, 0], [0.32, 0.12], [0.42, 0.32], [0.33, 0.6], [0.14, 0.88], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
export const heartShape = (depth = 0.35) => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.95, 1.15, 0, 0.5); s.bezierCurveTo(0.95, 1.15, 1.5, 0.1, 0, -0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 5, curveSegments: 20 }); g.center(); return g;
};
export const starShape = (depth = 0.3, inner = 0.5) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? inner : 1; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 5 }); g.center(); return g;
};

/** Many pieces, one geometry, one draw call. */
const merged = (list: THREE.BufferGeometry[]) => { const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)))!; list.forEach((x) => x.dispose()); return g; };

export function Drips({ r, y, n = 26, color = C.frosting, max = 0.75, size = 0.13 }: { r: number; y: number; n?: number; color?: string; max?: number; size?: number }) {
  const g = useMemo(() => merged(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, len = 0.15 + rand(i, 3) * max;
    return new THREE.CapsuleGeometry(size, len, 5, 12).translate(Math.cos(a) * r, y - len / 2, Math.sin(a) * r);
  })), [r, y, n, max, size]);
  return <mesh geometry={g}><Gloss color={color} rough={0.18} /></mesh>;
}

/** A ring of piped cream with cherries: three draw calls for any number of dollops. */
export function DollopRing({ n, r, y = 0, s = 1, color = C.cream }: { n: number; r: number; y?: number; s?: number; color?: string }) {
  const [cream, cherry, stem] = useMemo(() => {
    const at = (g: THREE.BufferGeometry, i: number) => { const a = (i / n) * Math.PI * 2; return g.scale(s, s, s).translate(Math.cos(a) * r, y, Math.sin(a) * r); };
    const all = (make: () => THREE.BufferGeometry[]) => merged(Array.from({ length: n }, (_, i) => make().map((g) => at(g, i))).flat());
    return [all(() => [new THREE.SphereGeometry(0.3, 18, 12).scale(1, 0.6, 1), new THREE.SphereGeometry(0.21, 18, 12).scale(1, 0.6, 1).translate(0, 0.17, 0), new THREE.SphereGeometry(0.12, 14, 10).translate(0, 0.28, 0)]),
      all(() => [new THREE.SphereGeometry(0.17, 20, 14).translate(0, 0.42, 0)]),
      all(() => [new THREE.CylinderGeometry(0.012, 0.016, 0.26, 6).rotateZ(-0.25).translate(0.05, 0.66, 0)])];
  }, [n, r, y, s]);
  return <><mesh geometry={cream}><Gloss color={color} /></mesh><mesh geometry={cherry}><Gloss color={C.cherry} rough={0.06} /></mesh><mesh geometry={stem}><meshStandardMaterial color="#5c7a1c" /></mesh></>;
}

/** Candy strands scattered over a cylinder's side. */
export function Sprinkles({ r, h, n = 200 }: { r: number; h: number; n?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = rand(i, 1) * Math.PI * 2; o.position.set(Math.cos(a) * r, 0.1 + rand(i, 2) * h, Math.sin(a) * r); o.rotation.set(0, -a, 0); o.rotateX(rand(i, 3) * 3.14); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, c.set([C.raspberry, C.butter, C.cherry, "#ff5fae"][i % 4])); }
    ref.current!.instanceMatrix.needsUpdate = true; if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [r, h, n]);
  return <instancedMesh ref={ref} args={[undefined, undefined, n]}><capsuleGeometry args={[0.028, 0.11, 3, 8]} /><meshStandardMaterial roughness={0.3} /></instancedMesh>;
}

/** Soft contact shadow painted once, instead of a shadow map every frame. */
export function Shadow({ r, y = 0, opacity = 0.35 }: { r: number; y?: number; opacity?: number }) {
  const map = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 24, 64, 64, 64); g.addColorStop(0, "rgba(61,3,25,1)"); g.addColorStop(1, "rgba(61,3,25,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }, []);
  return <mesh rotation-x={-Math.PI / 2} position-y={y} renderOrder={-1}><planeGeometry args={[r * 2, r * 2]} /><meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} /></mesh>;
}

export function Candle({ h = 0.7, color = C.raspberry, lit = true, seed = 0, light = false }: { h?: number; color?: string; lit?: boolean; seed?: number; light?: boolean }) {
  const flame = useRef<THREE.Group>(null), k = useRef(lit ? 1 : 0), shape = useMemo(() => flameShape(), []);
  const lamp = useRef<THREE.PointLight>(null);
  useFrame(({ clock }, dt) => {
    k.current = THREE.MathUtils.damp(k.current, lit ? 1 : 0, 7, dt);
    const t = clock.elapsedTime * 9 + seed * 5, f = 1 + Math.sin(t) * 0.07 + Math.sin(t * 2.3) * 0.05;
    flame.current?.scale.set(k.current * (2 - f), k.current * f, k.current * (2 - f));
    if (lamp.current) lamp.current.intensity = 5 * k.current * f;
  });
  return (
    <group>
      <mesh position-y={h / 2}><cylinderGeometry args={[0.06, 0.06, h, 14]} /><Gloss color={color} /></mesh>
      <mesh position-y={h + 0.04}><cylinderGeometry args={[0.01, 0.01, 0.1, 5]} /><meshBasicMaterial color="#3d0319" /></mesh>
      <group ref={flame} position-y={h + 0.06}>
        <mesh geometry={shape} scale={0.27}><meshBasicMaterial color="#ffb01f" toneMapped={false} /></mesh>
        <mesh geometry={shape} scale={0.15} position-y={0.01}><meshBasicMaterial color="#fffbe0" toneMapped={false} /></mesh>
        <sprite scale={1.1} position-y={0.14}><Glow /></sprite>
      </group>
      {light && <pointLight ref={lamp} position-y={h + 0.4} color="#ffab45" distance={9} decay={1.6} />}
    </group>
  );
}

let glowTexture: THREE.CanvasTexture | null = null;
const glowMap = () => {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,190,80,.75)"); g.addColorStop(0.4, "rgba(255,150,60,.22)"); g.addColorStop(1, "rgba(255,120,60,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glowTexture = new THREE.CanvasTexture(c));
};
export function Glow({ color = "#ffffff", opacity = 1 }: { color?: string; opacity?: number }) {
  return <spriteMaterial map={glowMap()} color={color} opacity={opacity} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />;
}

/** Horizontal drag spins the model; vertical swipes still scroll the page. */
export function Spin({ children, auto = 0.12, tilt = 0, start = 0 }: { children: ReactNode; auto?: number; tilt?: number; start?: number }) {
  const g = useRef<THREE.Group>(null), v = useRef(0), drag = useRef<number | null>(null);
  const el = useThree((s) => s.gl.domElement), still = useReducedMotion();
  useEffect(() => {
    const down = (e: PointerEvent) => { drag.current = e.clientX; };
    const move = (e: PointerEvent) => { if (drag.current === null) return; v.current = (e.clientX - drag.current) * 0.45; drag.current = e.clientX; };
    const up = () => { drag.current = null; };
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [el]);
  useFrame((_, dt) => {
    if (!g.current) return;
    const d = Math.min(dt, 0.05);
    v.current = THREE.MathUtils.damp(v.current, 0, 4, d);
    g.current.rotation.y += (v.current + (drag.current === null && !still ? auto : 0)) * d;
  });
  return <group rotation-x={tilt}><group ref={g} rotation-y={start}>{children}</group></group>;
}
