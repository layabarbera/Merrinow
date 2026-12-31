"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import cake from "@/lib/cake.json";
import { Flame, type FlameHandle } from "./Flame";
import { PullLamp } from "./PullLamp";
const STEPS = [
  ["before", "Before", "Lights on, counting down", "Your page exists from the moment you join. Share the link anywhere. It shows a countdown, and nobody can send anything yet, so nothing gets spoiled."],
  ["live", "Your birthday", "Lights off, candle lit", "At midnight, your time, your whole page goes dark and the candles light. For one day, anyone with the link can send wishes, letters and gifts without signing up."],
  ["after", "After", "Candle out, all of it yours", "Sending closes at the next midnight. Everything you received stays in your collection to read, replay and share if you want to."],
] as const;
/* Places in % of the scene [x, y, turn]: where each message lands on the day, the same on a phone, and the tidy spot it is kept in. */
const NOTES = [
  { text: "Main character day.", look: "bg-butter text-wine", at: [2, 33, -7], phone: [0, 33, -7], kept: [0, 31], keptPhone: [0, 31] },
  { text: "Remember the bus? I do.", look: "bg-cream text-wine font-hand", at: [75, 27, 6], phone: [67, 54, 5], kept: [77, 47], keptPhone: [67, 53] },
  { gift: "teddy", look: "bg-frosting", at: [81, 50, -5], phone: [79, 69.5, -5], kept: [84, 60], keptPhone: [78, 68] },
  { text: "Eat the corner slice first.", look: "bg-raspberry text-white", at: [-1, 56, 5], phone: [-1, 50, 5], kept: [0, 43], keptPhone: [0, 46] },
  { gift: "bouquet", look: "bg-cherry", at: [7, 11, 8], phone: [1, 13, 8], kept: [0, 55], keptPhone: [0, 61] },
] as { text?: string; gift?: string; look: string; at: number[]; phone: number[]; kept: number[]; keptPhone: number[] }[];

/** A working model of a birthday page. Pull the cord to put the lights out, hold the button to blow out the candle. */
export function DayDemo() {
  const [at, setAt] = useState(0), [puffed, setPuffed] = useState(false), [phase, , title, text] = STEPS[at], dark = phase === "live";
  const flame = useRef<FlameHandle>(null), lit = useRef<HTMLDivElement>(null), glow = useRef<HTMLDivElement>(null), beam = useRef<HTMLDivElement>(null), hold = useRef(0), later = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { cancelAnimationFrame(hold.current); clearTimeout(later.current); }, []);
  // The cake is lit by its own flame: every flicker of one is a flicker of the other.
  const light = useCallback((x: number) => { if (lit.current) lit.current.style.opacity = String(x); if (glow.current) glow.current.style.opacity = String(x); }, []);
  const go = (i: number) => { cancelAnimationFrame(hold.current); clearTimeout(later.current); setPuffed(false); setAt(i); if (i === 1) later.current = setTimeout(() => flame.current?.level(1), 420); else flame.current?.level(0); };
  const out = () => { flame.current?.level(0); setPuffed(true); later.current = setTimeout(() => go(2), 2100); };
  const blow = () => { if (puffed) return; let start = 0; const step = (now: number) => { start ||= now; const k = Math.max(0, Math.min(1, (now - start) / 900)); flame.current?.level(1 - k * 0.72); flame.current?.push(0.5 + Math.random() * 0.9); if (k < 1) hold.current = requestAnimationFrame(step); else out(); }; hold.current = requestAnimationFrame(step); };
  const stop = () => { if (!puffed && dark) { cancelAnimationFrame(hold.current); flame.current?.level(1); } };
  return (
    <section data-lights={dark ? "off" : "on"} className={`relative overflow-hidden transition-colors duration-500 ${dark ? "bg-dark text-cream" : "bg-blush text-wine"}`} aria-labelledby="how">
      <div className="wrap grid items-center gap-x-10 lg:min-h-[min(52rem,100svh)] lg:grid-cols-[1fr_1.25fr]">
        <div className="relative z-10 pb-16 pt-4 lg:py-20">
          <h2 id="how" className="text-[clamp(2.75rem,6vw,5.25rem)]">Your page has a light switch</h2>
          <div role="group" aria-label="Choose a moment" className="mt-7 flex flex-wrap gap-2">{STEPS.map(([p, l], i) => <button key={p} type="button" className="chip" aria-pressed={at === i} onClick={() => go(i)}>{l}</button>)}</div>
          <div key={phase} className="pop-in mt-7 lg:min-h-56" aria-live="polite"><h3 className="text-3xl">{title}</h3><p className="mt-3 max-w-[42ch] text-xl">{text}</p></div>
        </div>
        <div data-phase={phase} className="day-scene relative mx-auto h-[33rem] w-full max-w-[44rem] self-end max-lg:-order-1 lg:h-[46rem]">
          <div ref={beam} className="day-beam" aria-hidden />
          <div className="absolute bottom-0 left-1/2 aspect-[11/8] w-[27.5rem] -translate-x-1/2 lg:w-[47rem]">
            <Image src="/lamp/cake-dark.webp" alt={dark ? "The same cake in the dark, lit by its candle" : ""} fill sizes="(min-width: 1024px) 752px, 440px" />
            <Image src="/cake/0.webp" alt={dark ? "" : "A birthday cake with one unlit candle"} fill sizes="(min-width: 1024px) 752px, 440px" className={`[mask-image:linear-gradient(#000_95%,transparent)] transition-opacity ${dark ? "opacity-0 duration-300" : "duration-100"}`} />
            <div ref={lit} className="absolute inset-0 opacity-0 will-change-[opacity]"><Image src="/lamp/cake-lit.webp" alt="" fill sizes="(min-width: 1024px) 752px, 440px" /></div>
            <div aria-hidden className="pointer-events-none absolute" style={{ left: `${cake.wick.x * 100}%`, top: `${cake.wick.y * 100}%`, width: `${cake.flame * 100}%` }}>
              <div ref={glow} className="candle-glow absolute left-0 top-0 aspect-square w-[620%] opacity-0" /><div className="absolute bottom-0 left-0 w-full -translate-x-1/2" style={{ aspectRatio: "236 / 320" }}><Flame ref={flame} lit={false} onLight={light} /></div></div>
          </div>
          <ul aria-label="Examples of what arrives" className="contents">{NOTES.map((n, i) => { const after = phase === "after", [x, y, turn = 0] = after ? n.kept : n.at, [px, py, pt = 0] = after ? n.keptPhone : n.phone; return (
            <li key={i} aria-hidden={phase === "before"} className={`day-note ${n.look} ${n.gift ? "w-[4.75rem] p-1.5 sm:w-28" : "w-[7.25rem] px-3 py-2.5 text-[.95rem] sm:w-40 sm:px-4 sm:py-3 sm:text-lg"}`} style={{ "--x": `${x}%`, "--y": `${y}%`, "--turn": `${turn}deg`, "--px": `${px}%`, "--py": `${py}%`, "--pt": `${pt}deg`, "--wait": `${dark ? 0.9 + i * 0.45 : i * 0.07}s` } as React.CSSProperties}>
              {n.gift ? <Image src={`/gifts/${n.gift}.webp`} alt={`A ${n.gift} gift`} width={120} height={120} className="w-full rounded-xl bg-blush" /> : n.text}</li>); })}</ul>
          {phase === "before" && <p className="pop-in absolute left-[2%] top-[38%] -rotate-6 rounded-2xl bg-butter px-4 py-2.5 text-center font-display text-xl leading-tight text-wine sm:px-5 sm:text-2xl">3 days<br />to go</p>}
          <PullLamp on={!dark} hint={at === 0} beam={beam} onPull={() => go(dark ? 2 : 1)} />
          {dark && <button type="button" className="btn btn-butter day-blow" disabled={puffed} onPointerDown={blow} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0 && !puffed) out(); }}>{puffed ? "Wish made" : "Hold to blow it out"}</button>}
        </div>
      </div>
    </section>
  );
}
