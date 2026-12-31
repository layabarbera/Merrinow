import Link from "next/link";
import { daysIn, isoOf, MONTHS, pretty } from "@/lib/dates";
import { getSettings } from "@/lib/server/data";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
export const metadata = { title: "Birthdays" };
export default async function Page() {
  const a = await requireAdmin(), [counts, s] = await Promise.all([svc<Record<string, number>>("admin_calendar", { p_admin: a.id }), getSettings()]);
  return (
    <div className="grid gap-6"><h1 className="text-5xl">Birthdays</h1><p>Every registered birthday, listed or not. Choose a day to manage the people on it. <Link className="link" href="/admin/users?s=featured">See featured people</Link></p>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{MONTHS.map((m, i) => { const days = Array.from({ length: daysIn(i + 1) }, (_, d) => isoOf(i + 1, d + 1)), total = days.reduce((n, d) => n + (counts[d] ?? 0), 0); return (
        <section key={m}><h2 className="mb-2 text-2xl">{m} <span className="font-sans text-base">{total}</span></h2><div className="grid grid-cols-8 gap-1">{days.map((d) => <Link key={d} prefetch={false} href={`/admin/users?b=${d}`} aria-label={`${pretty(d)}, ${counts[d] ?? 0} birthdays`} className={`rounded-lg py-1.5 text-center leading-tight ${counts[d] ? "bg-raspberry text-white" : "bg-white"} ${d === s.today ? "outline-3 outline-cherry" : ""}`}>{Number(d.slice(8))}<span className="block text-sm font-bold">{counts[d] ?? ""}&nbsp;</span></Link>)}</div></section>); })}</div>
    </div>
  );
}
