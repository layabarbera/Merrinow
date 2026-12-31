"use client";
import { chime } from "@/lib/chime";
/* Peaks where the string is pinned, across 2660px; the page shows the middle of it. */
const PINS = [0, 370, 760, 1130, 1530, 1900, 2290, 2660], TOP = 10, SAG = 46;
const FLAGS = ["cherry", "butter", "blue", "cream", "violet"], BULBS = [["amber", "#ffb02e"], ["rose", "#ff4f86"], ["sky", "#3fb8ff"], ["mint", "#3fe39c"], ["violet", "#a068ff"]];
/** One push, and it swings itself still again, with a clink of glass or a flutter of cloth. */
const push = (e: React.PointerEvent<HTMLElement>) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = e.currentTarget.firstElementChild!, way = (e.movementX || 1) > 0 ? -1 : 1;
  if (el.getAnimations().length) return;
  chime(e.currentTarget.dataset.glass ? "glass" : "cloth", Number(e.currentTarget.dataset.n), (e.clientX / innerWidth) * 1.6 - 0.8);
  el.animate([0, 30, -20, 13, -8, 4, 0].map((d) => ({ rotate: `${d * way}deg`, easing: "ease-in-out" })), { duration: 2000 });
};
/** Hung across the top of a birthday page: cloth flags while they wait, glass party lights on the day. */
export function Strings({ lit }: { lit: boolean }) {
  const n = lit ? 5 : 4, spans = PINS.slice(1).map((b, i) => [PINS[i], b]), rope = spans.map(([a, b]) => `M${a} ${TOP}Q${(a + b) / 2} ${TOP + SAG * 2} ${b} ${TOP}`).join("");
  return (
    <div aria-hidden className="strings"><div>
      <svg viewBox="0 0 2660 150"><path d={rope} fill="none" stroke={lit ? "#12060b" : "#a8743c"} strokeWidth={lit ? 5 : 6} />{lit ? <path d={rope} fill="none" stroke="#7d5262" strokeWidth="1.2" transform="translate(0 -1.2)" /> : <path d={rope} fill="none" stroke="#f0cd96" strokeWidth="5" strokeDasharray="4 4.5" />}</svg>
      {spans.map(([a, b], s) => Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n, k = s * n + i, tilt = lit ? 0 : Math.atan2(4 * SAG * (1 - 2 * t), b - a) * 0.8, [name, glow] = lit ? BULBS[k % 5] : [FLAGS[k % 5], ""];
        const x = a + (b - a) * t;
        return <span key={k} data-n={k} data-glass={lit || undefined} data-far={Math.abs(x - 1330) > 480 || undefined} onPointerEnter={push} className={`hung ${lit ? "hung-lit" : ""}`} style={{ left: x, top: TOP + 4 * SAG * t * (1 - t), transform: `rotate(${tilt.toFixed(3)}rad)`, "--i": (k * 3) % 7, "--c": glow } as React.CSSProperties}><i style={{ backgroundImage: `url(/ways/${lit ? "bulb" : "flag"}-${name}.webp)` }} /></span>;
      }))}
      <svg viewBox="0 0 2660 150" className="pointer-events-none"><defs><radialGradient id="pin" cx=".35" cy=".3"><stop stopColor="#fff3c4" /><stop offset=".45" stopColor="#e0a93c" /><stop offset="1" stopColor="#7b4a10" /></radialGradient></defs>{PINS.map((x) => <circle key={x} cx={x} cy={TOP} r="8" fill="url(#pin)" />)}</svg>
    </div></div>
  );
}
