"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, type FlameHandle } from "@/components/ui/Flame";
import cake from "@/lib/cake.json";
import type { Phase } from "@/lib/types";
/** Their cake. On the day it stands in the dark, lit by its own live flame. Anyone can stir the flame; only the owner can blow it out,
 *  which is for them alone and saves nothing. */
export function Scene({ phase, name, owner }: { phase: Phase; name: string; owner: boolean }) {
  const live = phase === "live", [out, setOut] = useState(false), flame = useRef<FlameHandle>(null), lit = useRef<HTMLDivElement>(null), glow = useRef<HTMLDivElement>(null), raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const light = useCallback((x: number) => { if (lit.current) lit.current.style.opacity = String(x); if (glow.current) glow.current.style.opacity = String(x); }, []);
  const done = () => { flame.current?.level(0); setOut(true); };
  const blow = () => { if (out) return; let from = 0; const step = (now: number) => { from ||= now; const k = Math.max(0, Math.min(1, (now - from) / 1100)); flame.current?.level(1 - k * 0.72); flame.current?.push(0.5 + Math.random() * 0.9); if (k < 1) raf.current = requestAnimationFrame(step); else done(); }; raf.current = requestAnimationFrame(step); };
  const stop = () => { if (!out) { cancelAnimationFrame(raf.current); flame.current?.level(1); } };
  const box = "(min-width: 1024px) 860px, 130vw";
  return (
    <div className="relative">
      <div className={`their-cake ${live ? "" : "is-day"}`} onPointerMove={(e) => flame.current?.push(e.movementX * 0.012)} onClick={() => !out && flame.current?.puff(1)}>
        {live ? <><Image src="/lamp/cake-dark.webp" alt={`${name}’s birthday cake, its candle ${out ? "blown out" : "burning"}`} fill priority sizes={box} /><div ref={lit} className="absolute inset-0 opacity-0 will-change-[opacity]"><Image src="/lamp/cake-lit.webp" alt="" fill priority sizes={box} /></div>
          <div aria-hidden className="pointer-events-none absolute" style={{ left: `${cake.wick.x * 100}%`, top: `${cake.wick.y * 100}%`, width: `${cake.flame * 100}%` }}><div ref={glow} className="candle-glow absolute left-0 top-0 aspect-square w-[620%] opacity-0" /><div className="absolute bottom-0 left-0 w-full -translate-x-1/2" style={{ aspectRatio: "236 / 320" }}><Flame ref={flame} onLight={light} /></div></div></>
          : <Image src="/cake/0.webp" alt={`${name}’s birthday cake, its candle not lit`} fill priority sizes={box} className="[mask-image:linear-gradient(#000_95%,transparent)]" />}
      </div>
      {owner && live && <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center">{out ? <button type="button" className="btn" onClick={() => { setOut(false); flame.current?.level(1); }}>Light it again</button>
        : <button type="button" className="btn btn-butter select-none" style={{ touchAction: "none" }} onPointerDown={blow} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) done(); }}>Make a wish, then hold to blow</button>}</div>}
    </div>
  );
}
