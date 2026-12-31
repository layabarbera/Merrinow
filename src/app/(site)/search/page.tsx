import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Envelope } from "@/components/ui/Envelope";
import { Shell } from "@/components/ui/Shell";
import { daysBetween, inDays, MONTHS, pretty } from "@/lib/dates";
import { getHome } from "@/lib/server/data";
import { ipHash, underLimit } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import type { PersonCard } from "@/lib/types";
export const metadata: Metadata = { title: "Find someone", robots: { index: false } };
const PAPER = [["#2536f0", "#fff"], ["#ffdf4f", "#3d0319"], ["#7a2bf0", "#fff"], ["#4fe0a8", "#3d0319"], ["#ff7a2f", "#3d0319"], ["#d00530", "#fff"], ["#54c7ff", "#3d0319"]];
/** Nobody is listed until two letters are typed, so this finds a person you know and is not a directory. */
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; after?: string }> }) {
  const sp = await searchParams, typed = String(sp.q ?? "").trim(), link = /\/u\/([a-z0-9_]{3,24})\b/i.exec(typed);
  if (link) redirect(`/u/${link[1].toLowerCase()}`);
  const q = typed.replace(/^@/, "").slice(0, 40), ready = [...q].length > 1, [home, allowed] = await Promise.all([getHome(), ready ? underLimit(`search:${await ipHash()}`, 240, 600) : true]);
  const people = ready && allowed ? await svc<PersonCard[]>("search_people", { p_q: q, p_after: sp.after ?? null, p_limit: 24 }) : [];
  const when = (p: PersonCard) => { const n = daysBetween(home.today, p.date); return p.phase === "live" ? "It’s their birthday now" : p.phase === "after" || n < 0 ? "Already celebrated" : n === 0 ? "Opens soon" : `Birthday ${inDays(n)}`; };
  return (
    <Shell><div className="wrap pt-6">
      <h1 className="mx-auto max-w-[12ch] text-center text-[clamp(3rem,8vw,7rem)] leading-[.9]">Who is it for?</h1>
      <Envelope q={typed} today={pretty(home.today)} />
      <section className="mx-auto mt-10 max-w-4xl" aria-label="Results" aria-live="polite">
        {!allowed ? <p className="text-center text-xl">You have searched a lot. Wait a few minutes and try again.</p>
          : people.length ? <ul className={`grid gap-4 ${people.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-lg"}`}>{people.map((p, i) => <li key={p.username}><Link href={`/u/${p.username}`} className="found" style={{ background: PAPER[i % 7][0], color: PAPER[i % 7][1], "--i": Math.min(i, 8) } as React.CSSProperties}>
            <span className="year-stub"><span>{MONTHS[Number(p.date.slice(5, 7)) - 1].slice(0, 3)}</span><b>{Number(p.date.slice(8))}</b></span>
            <span className="min-w-0 flex-1"><span className="line-clamp-2 font-display text-3xl leading-none [overflow-wrap:anywhere]">{p.name}</span><span className="mt-1.5 block truncate font-semibold">@{p.username}</span><span className="block font-semibold">{when(p)}</span></span></Link></li>)}</ul>
          : ready ? <div className="text-center"><h2 className="text-4xl">Nobody listed as “{q}”</h2><p className="mx-auto mt-3 max-w-[46ch] text-lg">Not everyone lists their birthday here. Ask them for their link and paste it on the envelope.</p></div>
          : <p className="text-center text-xl">{q ? "One more letter." : <>Nobody in mind? <Link className="link" href="/today">Wish someone celebrating today</Link>.</>}</p>}
        {people.length === 24 && <p className="mt-8 text-center"><Link className="btn btn-butter" href={`/search?q=${encodeURIComponent(q)}&after=${people[23].username}`}>Show more people</Link></p>}
      </section>
    </div></Shell>
  );
}
