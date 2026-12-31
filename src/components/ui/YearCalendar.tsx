"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ALL_DAYS, daysBetween, daysIn, inDays, isoOf, MONTHS, pretty, weekdayIndex } from "@/lib/dates";
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PAPER = [["#2536f0", "#fff"], ["#ffdf4f", "#3d0319"], ["#d00530", "#fff"], ["#4fe0a8", "#3d0319"], ["#fff5fa", "#3d0319"], ["#7a2bf0", "#fff"], ["#ff7a2f", "#3d0319"], ["#54c7ff", "#3d0319"], ["#3d0319", "#fff5fa"]];
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
/** The whole year as numbers. Choosing a day says how many birthdays it holds, and never whose. */
export function YearCalendar({ counts, today, start, chosen }: { counts: number[]; today: string; start: string; chosen: boolean }) {
  const [iso, setIso] = useState(start), [picked, setPicked] = useState(chosen), at = ALL_DAYS.indexOf(iso), n = counts[at], away = daysBetween(today, iso), month = Number(iso.slice(5, 7)), day = Number(iso.slice(8));
  const choose = (x: string) => { setIso(x); setPicked(true); };
  const move = (e: React.KeyboardEvent<HTMLElement>) => { const by = STEP[e.key]; if (!by) return; e.preventDefault(); const next = ALL_DAYS[Math.max(0, Math.min(364, at + by))]; choose(next); e.currentTarget.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus(); };
  return (
    <section className="wrap mt-14" aria-label="Calendar of 2027">
      <nav aria-label="Months" className="year-jump">{MONTHS.map((m, i) => <a key={m} href={`#${m}`} style={{ background: PAPER[i % 9][0], color: PAPER[i % 9][1] }}>{m.slice(0, 3)}</a>)}</nav>
      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3" onKeyDown={move}>{MONTHS.map((m, i) => (
        <section key={m} id={m} aria-label={m} className="year-month toss-up" style={{ "--paper": PAPER[i % 9][0], "--print": PAPER[i % 9][1] } as React.CSSProperties}>
          <h2 className="text-4xl">{m}</h2>
          <div aria-hidden className="mt-3 grid grid-cols-7 text-center font-semibold">{WEEK.map((w) => <span key={w}>{w[0]}</span>)}</div>
          <ol className="mt-1 grid grid-cols-7 gap-1">{Array.from({ length: daysIn(i + 1) }, (_, d) => { const x = isoOf(i + 1, d + 1), c = counts[ALL_DAYS.indexOf(x)]; return (
            <li key={x} style={d === 0 ? { gridColumnStart: weekdayIndex(x) + 1 } : undefined}><button type="button" data-day={x} tabIndex={x === iso ? 0 : -1} aria-pressed={picked && x === iso} aria-current={x === today ? "date" : undefined} aria-label={`${pretty(x)}, ${c || "no"} ${c === 1 ? "birthday" : "birthdays"}`} onClick={() => choose(x)} className="year-day" data-any={c > 0}>
              {x === today && <Image src="/cake/flame.webp" alt="" width={236} height={320} unoptimized className="year-flame flicker" />}<b>{d + 1}</b>{c > 0 && <small>{c > 999 ? "999+" : c}</small>}</button></li>); })}</ol>
        </section>))}</div>
      <div className={picked ? "year-ticket" : ""} aria-live="polite">{picked && <><div key={iso} className="year-stub"><span>{MONTHS[month - 1].slice(0, 3)}</span><b>{day}</b></div>
        <div className="min-w-0 flex-1"><p className="font-display text-2xl leading-none sm:text-4xl">{n ? `${n.toLocaleString("en-IN")} ${n === 1 ? "birthday" : "birthdays"}` : "No birthdays yet"}</p><p className="mt-1 leading-tight sm:text-lg">{WEEK[weekdayIndex(iso)]}, {away < 0 ? "already passed" : inDays(away)}</p></div>
        {away === 0 ? <Link className="btn btn-sm btn-butter" href="/today">See who</Link> : away > 0 && <Link className="btn btn-sm btn-butter" href={`/register?day=${day}&month=${month}`}>It’s mine</Link>}</>}</div>
    </section>
  );
}
