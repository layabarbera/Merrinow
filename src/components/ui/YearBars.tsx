"use client";
import { useState } from "react";
import { ALL_DAYS, daysIn, MONTHS, pretty } from "@/lib/dates";
/** Every day of 2027 as a bar: how many people are listed on it. Days on wide screens, weeks on phones. */
export function YearBars({ counts, today }: { counts: number[]; today: string }) {
  const [at, setAt] = useState<number | null>(null), weeks = Array.from({ length: 53 }, (_, w) => counts.slice(w * 7, w * 7 + 7).reduce((a, b) => a + b, 0)), now = ALL_DAYS.indexOf(today);
  const people = (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "birthday" : "birthdays"}`;
  const chart = (data: number[], size: number, className: string) => {
    const top = Math.max(1, ...data), i = at === null ? null : Math.min(data.length - 1, Math.floor(at * data.length)), mark = now < 0 ? -1 : Math.floor(now / size), last = i === null ? 0 : Math.min(364, i * size + size - 1);
    return <div className={`relative ${className}`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(0.9999, (e.clientX - r.left) / r.width))); }} onPointerLeave={() => setAt(null)}>
      <svg viewBox={`0 0 ${data.length} 100`} preserveAspectRatio="none" className="block h-56 w-full overflow-visible lg:h-72" aria-hidden>{data.map((n, d) => { const h = n ? Math.max(3, (n / top) * 100) : 0.8; return <rect key={d} x={d + 0.14} width={0.72} y={100 - h} height={h} fill={d === i ? "#fff" : d === mark ? "#ff97cb" : "#ffdf4f"} opacity={n || d === mark ? 1 : 0.4} />; })}</svg>
      {i !== null && <p className="pointer-events-none absolute -top-14 whitespace-nowrap rounded-xl bg-cream px-3 py-1.5 font-semibold text-wine" style={{ left: `${((i + 0.5) / data.length) * 100}%`, transform: `translateX(-${((i + 0.5) / data.length) * 100}%)` }}>{size === 1 ? pretty(ALL_DAYS[i]) : `${pretty(ALL_DAYS[i * size])} to ${pretty(ALL_DAYS[last])}`}: {people(data[i])}</p>}</div>;
  };
  return (
    <div role="img" aria-label={`Listed birthdays across 2027. ${MONTHS.map((m, k) => { const from = MONTHS.slice(0, k).reduce((a, _, j) => a + daysIn(j + 1), 0); return `${m} ${counts.slice(from, from + daysIn(k + 1)).reduce((a, b) => a + b, 0)}`; }).join(", ")}.`}>
      {chart(counts, 1, "max-lg:hidden")}{chart(weeks, 7, "touch-pan-y lg:hidden")}
      <div className="mt-2 flex border-t-2 border-white/50 pt-2 font-semibold" aria-hidden>{MONTHS.map((m, k) => <span key={m} style={{ flex: daysIn(k + 1) }}><span className="lg:hidden">{m[0]}</span><span className="max-lg:hidden">{m.slice(0, 3)}</span></span>)}</div>
      {now >= 0 && <p className="mt-3 flex items-center gap-2 font-semibold" aria-hidden><span className="inline-block size-3.5 rounded-full bg-frosting" /><span className="lg:hidden">This week</span><span className="max-lg:hidden">Today, {pretty(today)}</span></p>}
    </div>
  );
}
