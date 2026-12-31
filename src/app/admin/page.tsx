import Link from "next/link";
import { num, rupees, when } from "@/lib/format";
import { getSettings } from "@/lib/server/data";
import { requireAdmin } from "@/lib/server/guard";
import { giftsOpen, live, notReady } from "@/lib/server/cashfree";
import { svc } from "@/lib/server/supabase";
import { Bars } from "./analytics/Bars";
import { overview } from "./data";
type Day = Record<"registrations" | "wishes" | "letters" | "gifts" | "views", number> & { day: string };
export default async function Page() {
  const a = await requireAdmin(), [{ o, sales }, s, { days }] = await Promise.all([overview(a.id), getSettings(), svc<{ days: Day[] }>("admin_analytics", { p_admin: a.id, p_days: 14 })]), t = sales.totals, dates = days.map((d) => d.day);
  const todo: [number, string, string, string][] = [[t.waiting, "Gifts to deliver", "Within 48 hours", "/admin/orders"], [o.open_reports, "Open reports", "Someone flagged these", "/admin/moderation"], [o.pending, "Held for review", "Not shown until you approve", "/admin/moderation?f=pending"], [o.instagram_queue, "Instagram queue", "Waiting for approval", "/admin/instagram"], [o.errors_24h, "Errors in 24 hours", "Listed below", "#errors"]];
  const state: [string, boolean, string, string][] = [["Site", !s.maintenance_mode, "Open", "Maintenance"], ["Sign-ups", s.registration_enabled, "Open", "Closed"], ["Wishes and letters", s.guest_submissions_enabled, "On", "Off"], ["Gift sales", giftsOpen(s), live() ? "On" : "On, test money", s.gift_submissions_enabled ? notReady() ?? "Off" : "Off"]];
  return (
    <div className="grid gap-6"><h1>Overview</h1>
      <dl className="adm-box adm-figs">{([["Income", rupees(t.income)], ["Income, last 24 hours", rupees(t.today)], ["Gifts sold", num(t.sold)], ["Birthdays today", num(o.birthdays_today)], ["Registered users", num(o.users)], ["Joined today", num(o.today_users)], ["Wishes", num(o.wishes)], ["Letters", num(o.letters)]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="adm-box"><h2>Needs attention</h2><ul className="adm-todo">{todo.map(([n, l, d, h]) => <li key={l}><Link href={h} data-on={n > 0}><b>{num(n)}</b>{l}<span>{n ? d : "All clear"}</span></Link></li>)}</ul></section>
        <section className="adm-box"><div className="adm-head"><h2>What is switched on</h2><Link className="link" href="/admin/settings">Change</Link></div><ul className="adm-todo">{state.map(([l, on, yes, no]) => <li key={l} className="flex items-center justify-between gap-3 px-[1.1rem] py-[.7rem] font-semibold">{l}<span className={`tag ${on ? "tag-good" : "tag-warn"}`}>{on ? yes : no}</span></li>)}</ul></section>
      </div>
      <section aria-label="Last 14 days"><h2>Last 14 days</h2><div className="grid gap-4 md:grid-cols-3"><Bars title="Sign-ups" days={dates} values={days.map((d) => d.registrations)} /><Bars title="Wishes, letters and gifts" days={dates} values={days.map((d) => d.wishes + d.letters + d.gifts)} /><Bars title="Birthday page views" days={dates} values={days.map((d) => d.views)} /></div></section>
      <section className="adm-box"><div className="adm-head"><h2>Latest sales</h2><Link className="link" href="/admin/orders?f=sold">See all</Link></div>{sales.list.length ? <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Reference</th><th>Gift</th><th>For</th><th>Paid</th><th>Price</th><th>Status</th></tr></thead><tbody>{sales.list.slice(0, 6).map((x) => <tr key={x.id} className="border-t border-(--line)"><td className="tabular-nums">{x.ref}</td><td>{x.gift}</td><td>{x.recipient ?? "Deleted account"}</td><td className="whitespace-nowrap">{x.paid_at && when(x.paid_at)}</td><td>{rupees(x.amount)}</td><td><span className={`tag ${x.status === "delivered" ? "tag-good" : "tag-bad"}`}>{x.status === "delivered" ? "Delivered" : "Not delivered"}</span></td></tr>)}</tbody></table></div> : <p className="adm-pad">No gifts sold yet.</p>}</section>
      <section id="errors" className="adm-box"><h2>Recent errors</h2>{o.recent_errors.length ? <ul className="adm-pad grid gap-2">{o.recent_errors.map((e, i) => <li key={i} className="break-words"><strong>{e.source}</strong> {e.message} <span className="text-(--soft)">{when(e.created_at)}</span></li>)}</ul> : <p className="adm-pad">None recorded.</p>}</section>
    </div>
  );
}
