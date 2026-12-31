"use client";
import { useState } from "react";
import { pretty } from "@/lib/dates";
import { num } from "@/lib/format";
/** One measure, one hue, own scale. Hover or arrow through days to read exact values. */
export function Bars({ title, days, values }: { title: string; days: string[]; values: number[] }) {
  const [at, setAt] = useState<number | null>(null), top = Math.max(1, ...values), W = 360, H = 96, step = W / days.length, total = values.reduce((a, b) => a + b, 0);
  const label = (d: string) => (d.startsWith("2027") ? pretty(d) : `${pretty(d)} ${d.slice(0, 4)}`);
  return (
    <figure className="rounded-2xl bg-white p-4">
      <figcaption className="flex justify-between gap-3"><strong>{title}</strong><span aria-live="polite">{at === null ? `${num(total)} in total` : `${label(days[at])}: ${num(values[at])}`}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="mt-3 w-full" role="img" tabIndex={0} aria-label={`${title}: ${num(total)} over ${days.length} days, highest ${num(Math.max(...values))}`} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * days.length)))); }}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); setAt(Math.min(days.length - 1, Math.max(0, (at ?? days.length - 1) + d))); } }}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="#3d031933" />
        {values.map((v, i) => { const h = (v / top) * (H - 4), w = Math.max(1.5, step - 2), r = Math.min(4, w / 2, h); return v > 0 && <path key={i} d={`M${i * step + 1} ${H}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} fill="#2536f0" opacity={at === null || at === i ? 1 : 0.4} />; })}
        <text x="0" y={H + 14} fontSize="11" fill="#7a1a45">{label(days[0])}</text><text x={W} y={H + 14} fontSize="11" textAnchor="end" fill="#7a1a45">{label(days[days.length - 1])}</text>
      </svg>
    </figure>
  );
}
