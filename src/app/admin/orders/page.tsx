import Link from "next/link";
import { deliverOrder } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { num, rupees, when } from "@/lib/format";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import type { Orders } from "../data";
const left = (due: string, now: number) => { const h = Math.floor((new Date(due).getTime() - now) / 3600_000); return h >= 0 ? `${h} of 48 hours left` : `${-h} hours late`; };
export const metadata = { title: "Orders" };
export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string; o?: string }> }) {
  const a = await requireAdmin(), { f, o } = await searchParams, filter = ["sold", "unpaid"].includes(f ?? "") ? f! : "waiting", offset = Math.max(0, Number(o) || 0);
  const d = await svc<Orders>("admin_orders", { p_admin: a.id, p_filter: filter, p_offset: offset }), now = new Date().getTime();
  return (
    <div className="grid gap-8"><div><h1 className="text-5xl">Orders</h1><p className="mt-3 text-xl"><strong>{rupees(d.totals.income)}</strong> from {num(d.totals.sold)} gifts, {rupees(d.totals.today)} in the last 24 hours. Before Cashfree’s fees.</p></div>
      <nav aria-label="Orders" className="flex flex-wrap gap-2">{[["waiting", `Not delivered (${num(d.totals.waiting)})`], ["sold", "Sold"], ["unpaid", "Started, not paid"]].map(([k, l]) => <Link key={k} className="chip" aria-current={k === filter ? "page" : undefined} href={`/admin/orders?f=${k}`}>{l}</Link>)}</nav>
      {filter === "waiting" && <p className="max-w-prose">Someone paid and the gift did not go out, or a buyer reported it missing. Deliver asks Cashfree about the payment first, so an unpaid order is never delivered. It works after the birthday has ended, and only once per payment.</p>}
      {!d.list.length && <p className="rounded-2xl bg-blush p-5 font-semibold">{filter === "waiting" ? "Nothing is waiting. Every paid gift has arrived." : "Nothing here yet."}</p>}
      <ul className="adm-rows">{d.list.map((x) => { const late = x.due && x.status !== "delivered" && new Date(x.due).getTime() < now; return (
        <li key={x.id} className="grid gap-x-8 gap-y-3 rounded-2xl bg-white p-5 md:grid-cols-[1fr_auto] p-4!">
          <div><p className="text-xl"><strong>{x.gift}</strong>{x.serial ? `, No. ${num(x.serial)}` : ""} for {x.username ? <Link className="link" href={`/u/${x.username}`}>{x.recipient}</Link> : "a deleted account"}, {rupees(x.amount)}</p>
            <p className="text-(--soft)">{x.ref}{x.sender ? ` from ${x.sender}` : ""}. Started {when(x.created_at)}{x.paid_at ? `, paid ${when(x.paid_at)}` : ""}{x.delivered_at ? `, delivered ${when(x.delivered_at)}` : ""}{x.provider_payment_id ? `. ${x.provider_payment_id}` : ""}</p>
            {x.reported_at && <p className="mt-2 break-words">Reported missing {when(x.reported_at)}{x.report_note ? `: “${x.report_note}”` : ""}</p>}
            {x.status === "created" && x.reported_at && <p className="mt-2 font-semibold">No payment has reached us for this one yet.</p>}</div>
          {x.status !== "delivered" && filter !== "unpaid" && <div className="grid content-start justify-items-start gap-2 md:justify-items-end">{x.due && <span className={`rounded-full px-3 py-1 font-bold ${late ? "bg-cherry text-white" : "bg-butter"}`}>{left(x.due, now)}</span>}<ActionForm action={deliverOrder}><input type="hidden" name="id" value={x.id} /><button className="btn btn-sm btn-blue">{x.status === "paid" ? "Deliver" : "Check payment and deliver"}</button></ActionForm></div>}
        </li>); })}</ul>
      {(offset > 0 || d.list.length === 50) && <div className="flex gap-3">{offset > 0 && <Link className="btn btn-sm btn-quiet" href={`/admin/orders?f=${filter}&o=${Math.max(0, offset - 50)}`}>Newer</Link>}{d.list.length === 50 && <Link className="btn btn-sm btn-quiet" href={`/admin/orders?f=${filter}&o=${offset + 50}`}>Older</Link>}</div>}
    </div>
  );
}
