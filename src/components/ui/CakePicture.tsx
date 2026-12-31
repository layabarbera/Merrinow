"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { YearCake } from "@/components/three/lazy";
import { Flame, type FlameHandle } from "./Flame";
import cake from "@/lib/cake.json";
import { pretty } from "@/lib/dates";
const pc = (n: number) => `${n * 100}%`;
/** A photograph of the 3D cake shows at once. The real one is prepared in the background and takes its place in the same pose, then turns.
 *  The candle stands on the axis, so the flame never has to move with it. Drag to turn, tap to puff. */
export function CakePicture({ day, lit, label }: { day: string; lit: boolean; label: string }) {
  const color = (Number(day.slice(5, 7)) - 1) % 4, [begun, begin] = useState(false), [real, setReal] = useState(false);
  useEffect(() => { const t = setTimeout(() => begin(true), 1200); return () => clearTimeout(t); }, []); // let the hero settle first
  const flame = useRef<FlameHandle>(null), glow = useRef<HTMLDivElement>(null), start = useRef({ x: 0, y: 0 });
  const light = useCallback((level: number) => { if (glow.current) glow.current.style.opacity = String(level); }, []);
  // Moving past the candle stirs the air, turning the cake stirs it more, and a tap is a puff of breath.
  const stir = (e: React.PointerEvent<HTMLElement>) => flame.current?.push((e.movementX || 0) * (e.buttons ? 0.035 : 0.012));
  const tap = (e: React.PointerEvent<HTMLElement>) => { if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) return; const box = e.currentTarget.getBoundingClientRect(); flame.current?.puff(e.clientX < box.left + box.width / 2 ? 1 : -1); };
  return (
    <div onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }} onPointerMove={stir} onPointerUp={tap} className="relative mt-2 left-1/2 w-[min(80rem,138vw,142svh)] -translate-x-1/2 cursor-grab select-none active:cursor-grabbing lg:-mt-6" style={{ touchAction: "pan-y", aspectRatio: `${cake.width} / ${cake.height}` }}>
      <Image src={`/cake/${color}${lit ? "-lit" : ""}.webp`} alt={`A cake with one candle, for ${pretty(day)}. ${lit ? "It is lit." : "It is not lit."}`} width={cake.width} height={cake.height} sizes="(min-width: 1000px) 1200px, 138vw" quality={85} draggable={false} className={`h-full w-full ${real ? "opacity-0" : ""}`} />
      {begun && <div className={`absolute inset-0 ${real ? "" : "opacity-0"}`}><YearCake color={color} lit={lit} onReady={() => setReal(true)} className="h-full w-full" /></div>}
      {lit && <div aria-hidden className="pointer-events-none absolute" style={{ left: pc(cake.wick.x), top: pc(cake.wick.y), width: pc(cake.flame) }}>
        <div ref={glow} className="candle-glow absolute left-0 top-0 aspect-square w-[520%]" />
        <div className="absolute bottom-0 left-0 w-full -translate-x-1/2" style={{ aspectRatio: "236 / 320" }}><Flame ref={flame} onLight={light} /></div>
      </div>}
      <span aria-hidden className="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-wine px-3 py-1.5 font-bold text-white" style={{ left: pc(cake.wick.x), top: pc(lit ? cake.label : cake.wick.y - 0.05) }}>{label}</span>
    </div>
  );
}
