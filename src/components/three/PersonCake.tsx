"use client";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { MathUtils } from "three";
import type { Phase } from "@/lib/types";
import Stage from "./Stage";
import { C, Candle, DollopRing, Drips, Gloss, roundedTier, Shadow, Spin, Sprinkles } from "./parts";

const COLORS = [C.raspberry, C.butter, C.cherry];
export function CakeModel({ lit, count = 7, light = false }: { lit: boolean; count?: number; light?: boolean }) {
  const [a, b, plate] = useMemo(() => [roundedTier(2, 1.25, 0.2), roundedTier(1.3, 1.05, 0.2), roundedTier(2.7, 0.14, 0.07)], []);
  return (
    <group>
      <mesh geometry={plate} position-y={-0.15}><Gloss color={C.raspberry} rough={0.12} /></mesh>
      <mesh geometry={a}><Gloss color={C.frosting} /></mesh>
      <Drips r={1.95} y={1.2} n={24} color={C.cream} max={0.55} size={0.15} />
      <mesh position-y={1.17} rotation-x={Math.PI / 2}><torusGeometry args={[1.86, 0.15, 12, 70]} /><Gloss color={C.cream} /></mesh>
      <group position-y={1.25}>
        <mesh geometry={b}><Gloss color={C.cream} /></mesh>
        <Drips r={1.25} y={1} n={17} color={C.cherry} max={0.5} size={0.13} />
        <mesh position-y={0.97} rotation-x={Math.PI / 2}><torusGeometry args={[1.16, 0.13, 12, 60]} /><Gloss color={C.cherry} rough={0.18} /></mesh>
        {Array.from({ length: count }, (_, i) => { const t = (i / count) * Math.PI * 2; return <group key={i} position={[Math.cos(t) * 0.75, 1.02, Math.sin(t) * 0.75]}><Candle lit={lit} seed={i} color={COLORS[i % 3]} h={0.72 + (i % 3) * 0.1} light={light && i % 4 === 0} /></group>; })}
      </group>
      <DollopRing n={9} r={2.25} y={0.05} s={0.85} />
      <Sprinkles r={1.99} h={0.55} n={90} />
    </group>
  );
}
function Fitted({ lit, light }: { lit: boolean; light: boolean }) {
  const width = useThree((s) => s.viewport.width);
  return <group position-y={-1.6} scale={MathUtils.clamp(width / 6.4, 0.6, 1)}><Spin auto={0.18}><CakeModel lit={lit} light={light} /></Spin>{!light && <Shadow r={3.6} y={-0.2} />}</group>;
}
export default function PersonCake({ phase, blown = false, name, className }: { phase: Phase; blown?: boolean; name: string; className?: string }) {
  const live = phase === "live";
  return <Stage label={`${name}'s birthday cake, candles ${live && !blown ? "lit" : "not lit"}`} camera={[0, 2.6, 9]} fov={36} lightsOff={live} poster={live ? undefined : "/gifts/cake.webp"} className={className}><Fitted lit={live && !blown} light={live} /></Stage>;
}
