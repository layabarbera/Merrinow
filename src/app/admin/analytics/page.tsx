import Link from "next/link";
import { num } from "@/lib/format";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import { Bars } from "./Bars";
type Day = Record<"registrations" | "birthdays" | "wishes" | "letters" | "gifts" | "reports" | "ok" | "failed" | "views", number> & { day: string };
const COLS = [["registrations", "Registrations"], ["birthdays", "Birthdays"], ["wishes", "Wishes"], ["letters", "Letters"], ["gifts", "Gifts"], ["reports", "Abuse reports"], ["views", "Birthday page views"], ["failed", "Rejected submissions"]] as const;
export const metadata = { title: "Analytics" };
export default async function Page({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const n = [7, 30, 90].includes(Number((await searchParams).n)) ? Number((await searchParams).n) : 30, a = await requireAdmin();
  const d = await svc<{ days: Day[]; top_gifts: { name: string; sent: number }[]; failures: { reason: string; n: number }[] }>("admin_analytics", { p_admin: a.id, p_days: n });
  const ok = d.days.reduce((x, y) => x + y.ok, 0), bad = d.days.reduce((x, y) => x + y.failed, 0), days = d.days.map((x) => x.day), most = Math.max(1, ...d.top_gifts.map((g) => g.sent));
  return (
    <div className="grid gap-8"><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-5xl">Analytics</h1><div className="flex gap-2">{[7, 30, 90].map((x) => <Link key={x} className="chip" aria-current={x === n ? "page" : undefined} href={`?n=${x}`}>{x} days</Link>)}</div></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{COLS.map(([k, l]) => <Bars key={k} title={l} days={days} values={d.days.map((x) => x[k])} />)}</div>
      <div className="grid gap-8 lg:grid-cols-2">
        <section><h2 className="mb-3 text-2xl">Most-sent gifts</h2>{d.top_gifts.length ? <ul className="grid gap-2">{d.top_gifts.map((g) => <li key={g.name} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-3"><span>{g.name}</span><span className="h-4 rounded-r bg-raspberry" style={{ width: `${(g.sent / most) * 100}%` }} /><strong>{num(g.sent)}</strong></li>)}</ul> : <p>No gifts sent yet.</p>}</section>
        <section><h2 className="mb-3 text-2xl">Submission failures</h2><p>{ok + bad ? `${((bad / (ok + bad)) * 100).toFixed(1)}% of ${num(ok + bad)} attempts were rejected.` : "No submissions in this period."}</p><ul className="mt-2">{d.failures.map((f) => <li key={f.reason} className="flex justify-between border-t border-(--line) py-1.5"><span>{f.reason.replace("_", " ")}</span><strong>{num(f.n)}</strong></li>)}</ul></section>
      </div>
      <details><summary className="link">Show the numbers as a table</summary><div className="mt-3 overflow-x-auto"><table className="w-full text-left"><thead><tr><th className="p-2">Day</th>{COLS.map(([k, l]) => <th key={k} className="p-2">{l}</th>)}</tr></thead><tbody>{[...d.days].reverse().map((x) => <tr key={x.day} className="border-t border-(--line)"><td className="whitespace-nowrap p-2">{x.day}</td>{COLS.map(([k]) => <td key={k} className="p-2 tabular-nums">{num(x[k])}</td>)}</tr>)}</tbody></table></div></details>
      <p className="text-(--soft)">Counts only. No visitor is identified or followed between pages.</p>
    </div>
  );
}
