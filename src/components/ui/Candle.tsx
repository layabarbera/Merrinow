"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import spot from "@/lib/candle.json";
import { Flame, type FlameHandle } from "./Flame";
/** One photographed candle with a live flame. Light it or put it out with `lit`; touching it bends the flame. */
export function Candle({ lit, who = "them", className = "" }: { lit: boolean; who?: "you" | "them"; className?: string }) {
  const flame = useRef<FlameHandle>(null), wax = useRef<HTMLSpanElement>(null), glow = useRef<HTMLSpanElement>(null);
  const light = useCallback((x: number) => { if (wax.current) wax.current.style.opacity = String(x); if (glow.current) glow.current.style.opacity = String(x); }, []);
  useEffect(() => { flame.current?.level(lit ? 1 : 0); }, [lit]);
  const img = (s: string) => <Image src={`/candles/${who}-${s}.webp`} alt="" width={960} height={960} priority sizes="(min-width: 1024px) 560px, 80vw" draggable={false} className="h-full w-full" />;
  return (
    <span aria-hidden className={`candle ${className}`} onPointerMove={(e) => flame.current?.push(Math.max(-1, Math.min(1, e.movementX / 14)))}>
      <span ref={glow} className="candle-pool" style={{ opacity: 0 }} />{img("dark")}<span ref={wax} className="absolute inset-0" style={{ opacity: 0 }}>{img("lit")}</span>
      <span className="absolute left-1/2 block" style={{ top: `${spot.wick * 100}%`, width: "15%" }}><span className="absolute bottom-0 left-0 block w-full -translate-x-1/2" style={{ aspectRatio: "236 / 320" }}><Flame ref={flame} lit={lit} onLight={light} /></span></span>
    </span>
  );
}
