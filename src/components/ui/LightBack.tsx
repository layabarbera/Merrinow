"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import spot from "@/lib/candle.json";
import { Flame, type FlameHandle } from "./Flame";
const STEPS = [["You light theirs", "Send a wish on their birthday. You do not need an account."], ["They see it was you", "Add your own birthday afterwards, and your name and your day join their Wish back list."], ["They light yours", "When your day comes, they know, and they can wish you back."]];
const LEAN = 0.86; // radians, when the two wicks meet
type Side = { k: number; v: number; want: number };

/** Two candles. Lean yours into theirs and it catches; when your day comes, theirs leans back. */
export function LightBack() {
  const [step, setStep] = useState(0), scene = useRef<HTMLDivElement>(null), poke = useRef<(who: 0 | 1) => void>(() => {}), restart = useRef(() => {});
  const bodies = useRef<(HTMLElement | null)[]>([]), tips = useRef<(HTMLElement | null)[]>([]), glow = useRef<(HTMLElement | null)[]>([]), waxes = useRef<(HTMLElement | null)[]>([]), room = useRef<HTMLDivElement>(null), levels = useRef([0, 0]);
  const mine = useRef<FlameHandle>(null), theirs = useRef<FlameHandle>(null);
  const light = useCallback((who: number, x: number) => { levels.current[who] = x; const g = glow.current[who], w = waxes.current[who]; if (g) g.style.opacity = String(x); if (w) w.style.opacity = String(x); if (room.current) room.current.style.opacity = String((levels.current[0] + levels.current[1]) / 2); }, []);
  const lightMine = useCallback((x: number) => light(0, x), [light]), lightTheirs = useCallback((x: number) => light(1, x), [light]);
  useEffect(() => {
    const el = scene.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, S: Side[] = [{ k: 0, v: 0, want: 0 }, { k: 0, v: 0, want: 0 }], timers: ReturnType<typeof setTimeout>[] = [];
    let raf = 0, last = 0, now = 0 /* step */, near = false, size = 0, gap = 0, grab: { x: number; moved: boolean } | null = null, auto = false;
    const later = (f: () => void, ms: number) => timers.push(setTimeout(f, ms)), go = (n: number) => { now = n; setStep(n); };
    const here = () => bodies.current.every(Boolean) && tips.current.every(Boolean); // false once the visitor has left the page
    const measure = () => { size = bodies.current[0]!.offsetWidth; gap = (bodies.current[1]!.offsetLeft - bodies.current[0]!.offsetLeft) || 1; };
    const draw = () => S.forEach((s, i) => {
      const side = i ? -1 : 1, tall = (spot.foot - spot.wick) * size, bend = LEAN * Math.max(-0.3, s.k) * (0.45 + 0.55 * Math.max(0, s.k)), far = gap - tall * Math.sin(LEAN) - size * 0.035;
      const x = side * s.k * far, y = -tall * (1 - Math.cos(bend)) * 1.02 - Math.sin(Math.min(1, Math.max(0, s.k)) * Math.PI) * size * 0.05;
      bodies.current[i]!.style.transform = `translate(${x}px, ${y}px) rotate(${side * bend}rad)`; bodies.current[i]!.style.zIndex = s.k > 0.05 ? "2" : "1";
      tips.current[i]!.style.transform = `translate(${x + side * Math.sin(bend) * tall}px, ${y + (1 - Math.cos(bend)) * tall}px)`;
    });
    const caught = (who: number) => {
      if (who === 0 && now === 0) { theirs.current?.level(1); theirs.current?.puff(0.25); go(1); if (auto) S[0].want = 0; later(() => mine.current?.level(0), 4200); later(() => { if (calm) { mine.current?.level(1); go(2); } else { S[1].want = 1; run(); } }, 5600); }
      if (who === 1 && now === 1) { mine.current?.level(1); go(2); later(() => { S[1].want = 0; run(); }, 750); }
    };
    const frame = (t: number) => {
      if (!here()) return;
      const d = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; let busy = false;
      S.forEach((s, i) => { const held = i === 0 && grab; s.v += ((s.want - s.k) * (held ? 210 : 58) - s.v * (held ? 24 : 9.5)) * d; s.k = Math.min(1.02, s.k + s.v * d); (i ? theirs : mine).current?.push(-(i ? -1 : 1) * s.v * d * 26); if (s.k > 0.94) caught(i); if (Math.abs(s.v) > 0.002 || Math.abs(s.want - s.k) > 0.002) busy = true; });
      draw(); raf = near && (busy || grab) ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!raf && near && !calm) { last = 0; raf = requestAnimationFrame(frame); } };
    poke.current = (who) => { if (who || now !== 0) return; auto = true; if (calm) return caught(0); S[0].want = 1; run(); };
    restart.current = () => { timers.splice(0).forEach(clearTimeout); theirs.current?.level(0); mine.current?.level(1); S.forEach((s) => { s.want = 0; }); go(0); run(); };
    const hand = bodies.current[0]!, down = (e: PointerEvent) => { if (e.button) return; grab = { x: e.clientX, moved: false }; auto = false; hand.setPointerCapture(e.pointerId); run(); };
    const move = (e: PointerEvent) => { if (!grab) return; const x = e.clientX - grab.x; if (Math.abs(x) > 6) grab.moved = true; if (grab.moved) S[0].want = Math.max(-0.22, Math.min(1, x / (gap * 0.55))); };
    const up = () => { if (!grab) return; const tap = !grab.moved; grab = null; S[0].want = 0; if (tap) poke.current(0); run(); };
    hand.addEventListener("pointerdown", down); hand.addEventListener("pointermove", move); hand.addEventListener("pointerup", up); hand.addEventListener("pointercancel", up);
    const fit = new ResizeObserver(() => { if (here()) { measure(); draw(); } }); fit.observe(el);
    // A small nod when it first comes into view shows that the candle can be moved.
    let nodded = false; const seen = new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) { run(); if (!nodded && e.intersectionRatio > 0.6 && !calm) { nodded = true; later(() => { if (now === 0 && !grab) { S[0].v = 1.9; run(); } }, 700); } } else { cancelAnimationFrame(raf); raf = 0; } }, { threshold: [0, 0.65] }); seen.observe(el);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); fit.disconnect(); seen.disconnect(); hand.removeEventListener("pointerdown", down); hand.removeEventListener("pointermove", move); hand.removeEventListener("pointerup", up); hand.removeEventListener("pointercancel", up); };
  }, []);
  const pics = (who: "you" | "them", i: number) => <><Image src={`/candles/${who}-dark.webp`} alt="" fill sizes="(min-width: 1024px) 400px, 240px" draggable={false} /><span ref={(e) => { waxes.current[i] = e; }} className="absolute inset-0 opacity-0"><Image src={`/candles/${who}-lit.webp`} alt="" fill sizes="(min-width: 1024px) 400px, 240px" draggable={false} /></span></>;
  const origin = { transformOrigin: `50% ${spot.foot * 100}%` };
  return (
    <section data-lights="off" className="relative overflow-hidden bg-dark text-cream" aria-labelledby="back">
      <div className="wrap grid items-center gap-x-10 lg:min-h-[min(54rem,100svh)] lg:grid-cols-[1fr_1.2fr]">
        <div className="relative z-10 pb-16 pt-6 lg:py-20">
          <h2 id="back" className="text-[clamp(2.75rem,6vw,5.25rem)]">Wish someone and they can wish you back</h2>
          <ol className="mt-8 grid gap-5">{STEPS.map(([t, d], i) => <li key={t} aria-current={step === i ? "step" : undefined} className={`back-step ${step === i ? "is-on" : ""}`}><h3 className="text-2xl sm:text-3xl">{t}</h3><p className="mt-1 max-w-[44ch] text-lg">{d}</p></li>)}</ol>
          <p className="mt-6 max-w-[44ch] text-(--soft)">It is optional. Anonymous wishes stay anonymous, always.</p>
          <Link href="/today" className="btn btn-butter mt-7">Wish someone</Link>
        </div>
        <div ref={scene} data-step={step} className="back-scene relative mx-auto w-full max-w-[46rem] self-end max-lg:-order-1">
          <div ref={room} className="back-room" aria-hidden />
          {(["you", "them"] as const).map((who, i) => <div key={who} aria-hidden className={`back-pool back-${who}`} ref={(e) => { glow.current[i] = e; }} />)}
          <button type="button" ref={(e) => { bodies.current[0] = e; }} style={origin} aria-label="Light their candle with yours" onClick={(e) => { if (e.detail === 0) poke.current(0); }} className="back-candle back-you cursor-grab touch-pan-y active:cursor-grabbing">{pics("you", 0)}</button>
          <div ref={(e) => { bodies.current[1] = e; }} style={origin} className="back-candle back-them"><span className="absolute inset-0 -scale-x-100">{pics("them", 1)}</span></div>
          {([[mine, lightMine, "you", true], [theirs, lightTheirs, "them", false]] as const).map(([h, on, who, lit], i) => <div key={who} aria-hidden className={`back-tip back-${who}`}><div ref={(e) => { tips.current[i] = e; }} className="absolute left-1/2" style={{ top: `${spot.wick * 100}%`, width: "15%" }}><div className="absolute bottom-0 left-0 w-full -translate-x-1/2" style={{ aspectRatio: "236 / 320" }}><Flame ref={h} lit={lit} onLight={on} /></div></div></div>)}
          <p className="back-name back-you">You</p><p className="back-name back-them">A friend</p>
          {step === 0 && <p className="back-hint" aria-hidden>Lean your candle into theirs</p>}
          {step >= 1 && <div className="back-card back-card-them pop-in" role="status"><p className="font-display text-xl leading-none sm:text-2xl">Wish back</p><p className="mt-2 flex items-center justify-between gap-3 font-semibold"><span>You</span><span>20 August</span></p></div>}
          {step === 2 && <><p className="back-card back-card-you pop-in font-hand text-lg leading-snug sm:text-xl">Happy birthday! My turn now.</p><button type="button" className="chip back-again" onClick={() => restart.current()}>Do it again</button></>}
        </div>
      </div>
    </section>
  );
}
