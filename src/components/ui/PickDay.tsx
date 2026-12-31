"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ALL_DAYS, daysBetween, daysIn, isoOf, MONTHS, pretty, weekdayIndex } from "@/lib/dates";
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const Page = ({ iso, plain }: { iso: string; plain: boolean }) => <><span className="tear-head">{MONTHS[Number(iso.slice(5, 7)) - 1]}</span><span className="tear-day">{Number(iso.slice(8))}</span><span className="tear-foot">{plain ? "Any day you like" : WEEK[weekdayIndex(iso)]}</span></>;
/** A tear-off calendar. Pick your day, the page tears away and the lights go out. */
export function PickDay({ today, counts }: { today: string; counts: number[] }) {
  const start = ALL_DAYS.includes(today) ? today : ALL_DAYS[0], [iso, setIso] = useState(start), [picked, setPicked] = useState(false), [torn, setTorn] = useState<{ iso: string; id: number }[]>([]);
  const month = Number(iso.slice(5, 7)), day = Number(iso.slice(8)), i = ALL_DAYS.indexOf(iso), away = daysBetween(today, iso), others = counts[i];
  const go = (next: string) => { if (next !== iso) setTorn((t) => [...t.slice(-2), { iso, id: (t.at(-1)?.id ?? 0) + 1 }]); setIso(next); setPicked(true); };
  const select = "field w-auto! font-bold";
  return (
    <section data-lights={picked ? "off" : "on"} className={`relative -mb-24 mt-24 overflow-hidden transition-colors duration-700 ${picked ? "bg-dark text-cream" : "bg-butter text-wine"}`} aria-labelledby="pick">
      <div className="wrap grid items-center gap-12 py-20 lg:grid-cols-[1.25fr_1fr] lg:py-28">
        <div><h2 id="pick" className="max-w-[10ch] text-[clamp(3.25rem,9vw,8.5rem)] leading-[.86]">When do we turn the lights off?</h2>
          <div className="mt-9 flex flex-wrap gap-3">
            <select aria-label="Day" className={select} value={day} onChange={(e) => go(isoOf(month, Number(e.target.value)))}>{Array.from({ length: daysIn(month) }, (_, d) => <option key={d}>{d + 1}</option>)}</select>
            <select aria-label="Month" className={select} value={month} onChange={(e) => { const m = Number(e.target.value); go(isoOf(m, Math.min(day, daysIn(m)))); }}>{MONTHS.map((m, k) => <option key={m} value={k + 1}>{m}</option>)}</select>
          </div>
          <div className="mt-6 min-h-24 text-xl" aria-live="polite">{picked ? <><p className="max-w-[40ch]">{away === 0 ? "That is today. Your page opens as soon as you join." : away < 0 ? "That day has already passed in 2027, so nobody can send wishes for it." : `A ${WEEK[weekdayIndex(iso)]}, ${away === 1 ? "tomorrow" : `${away} days from now`}.`}</p>{away >= 0 && <p className="mt-1 max-w-[40ch] text-(--soft)">{others ? `${others.toLocaleString("en-IN")} ${others === 1 ? "person has" : "people have"} already listed this day.` : "Nobody has listed this day yet."}</p>}</> : <p>Pick your birthday.</p>}</div>
          <Link href={picked ? `/register?day=${day}&month=${month}` : "/register"} className="btn mt-3 text-xl">{picked && away >= 0 ? `Claim ${pretty(iso)}` : "Add my birthday"}</Link></div>
        <div className="relative mx-auto w-[min(20rem,78vw)] lg:w-[25rem]">
          <div aria-hidden className="pick-sky" data-on={picked}>{["amber", "rose", "coral"].map((a, k) => <Image key={a} src={`/lanterns/${a}.webp`} alt="" width={300} height={400} sizes="120px" style={{ "--i": k } as React.CSSProperties} />)}</div>
          <button type="button" aria-label={`${pretty(iso)}. Tear to the next day`} onClick={() => go(ALL_DAYS[(i + 1) % 365])} className="tear"><span className="tear-page"><Page iso={iso} plain={!picked} /></span>{torn.map((t) => <span key={t.id} className="tear-page tear-off" onAnimationEnd={() => setTorn((x) => x.filter((y) => y.id !== t.id))}><Page iso={t.iso} plain={false} /></span>)}<span className="tear-bar" /></button>
          <p className="mt-5 text-center font-bold" aria-hidden>Tap to tear off a day</p>
        </div>
      </div>
    </section>
  );
}
