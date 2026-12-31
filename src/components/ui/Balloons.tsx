"use client";
import Image from "next/image";
/** Three foil balloons. Pre-rendered pictures moved by the compositor, so they stay smooth on any phone. Tap one to bop it. */
const SET = [["3", 724, "-rotate-6", "translate-y-[4%]"], ["6", 722, "rotate-3", "-translate-y-[5%]"], ["5", 743, "rotate-6", "translate-y-[6%]"]] as const;
export function Balloons({ className = "" }: { className?: string }) {
  const bop = (e: React.PointerEvent<HTMLElement>) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect(), side = e.clientX < box.left + box.width / 2 ? 1 : -1;
    e.currentTarget.animate([{ transform: "none" }, { transform: `translate(${side * 9}%, -13%) rotate(${side * 13}deg) scale(.95, 1.04)`, offset: 0.22 }, { transform: `translate(${side * -3}%, 3%) rotate(${side * -5}deg) scale(1.03, .98)`, offset: 0.55 }, { transform: `translate(0, -1%) rotate(${side * 2}deg)`, offset: 0.8 }, { transform: "none" }], { duration: 1300, easing: "cubic-bezier(.3,.7,.3,1)" });
  };
  return (
    <div aria-hidden className={`flex items-center justify-center ${className}`}>
      {SET.map(([d, w, tilt, drop], i) => (
        <div key={d} className={`balloon-rise relative h-full min-w-0 ${i ? "-ml-[4%]" : ""} ${i === 1 ? "z-10" : ""}`} style={{ "--i": i, aspectRatio: `${w} / 960` } as React.CSSProperties}>
          <div className={`h-full ${drop}`}><div className="balloon-sway h-full" style={{ "--i": i } as React.CSSProperties}>
            <div onPointerDown={bop} className="h-full cursor-pointer touch-manipulation">
              <svg viewBox="0 0 40 300" className="absolute left-1/2 top-[97%] h-[46%] -translate-x-1/2 overflow-visible"><path d="M20 0C36 50 2 92 20 148S34 240 18 300" fill="none" stroke="#fff5fa" strokeWidth="3.5" strokeLinecap="round" /></svg>
              <Image src={`/balloons/${d}.webp`} alt="" width={w} height={960} priority unoptimized draggable={false} className={`h-full w-full select-none object-contain ${tilt}`} />
            </div></div></div>
        </div>
      ))}
    </div>
  );
}
