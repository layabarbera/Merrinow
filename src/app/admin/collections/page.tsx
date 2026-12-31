import Link from "next/link";
import { dropWinner, pickWinners } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { num } from "@/lib/format";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
type C = { open: boolean; winners: { id: string; username: string; name: string; note: string }[]; list: { id: string; username: string; name: string; friends: number; members: number; items: number }[] };
export const metadata = { title: "Winners" };
export default async function Page() {
  const a = await requireAdmin(), c = await svc<C>("admin_collections", { p_admin: a.id }), won = new Set(c.winners.map((w) => w.id));
  return (
    <div className="grid gap-8"><div><h1 className="text-5xl">Year-end winners</h1><p className="mt-3 max-w-prose">50 people win. They are ranked by how many different people sent them something. What was sent, and what it cost, makes no difference. Only admins see this list.</p><p className="mt-2 max-w-prose">Check before choosing: many senders with few accounts can mean one person using several browsers.</p></div>
      <section><h2 className="mb-3 text-3xl">Chosen: {c.winners.length} of 50</h2>{c.winners.length ? <ul className="grid gap-2 xl:grid-cols-2">{c.winners.map((w) => <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-butter p-4"><span className="min-w-0"><Link className="link font-bold" href={`/u/${w.username}`}>{w.name}</Link><span className="block break-words">“{w.note}”</span></span><ActionForm action={dropWinner}><input type="hidden" name="id" value={w.id} /><button className="link">Remove</button></ActionForm></li>)}</ul> : <p>Nobody yet.{c.open ? "" : " Choosing opens at 12:00 UTC on 1 January 2028, once the last birthday of 2027 has ended everywhere."}</p>}</section>
      {!c.list.length ? <p>Nobody has been sent anything yet.</p> : <ActionForm action={pickWinners} className="grid gap-5">
        <div className="adm-box overflow-x-auto"><table className="w-full text-left"><thead><tr>{[...(c.open ? ["Pick"] : []), "Place", "Person", "Different senders", "Senders with accounts", "Things received"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{c.list.map((x, i) => <tr key={x.id} className="border-t border-(--line)">{c.open && <td className="p-2">{won.has(x.id) ? "Chosen" : <input type="checkbox" className="check" name="ids" value={x.id} aria-label={`Pick ${x.name}`} />}</td>}<td className="p-2 tabular-nums">{i + 1}</td><td className="p-2"><Link className="link" href={`/u/${x.username}`}>{x.name}</Link> <span className="text-(--soft)">{x.username}</span></td>{[x.friends, x.members, x.items].map((n, k) => <td key={k} className="p-2 tabular-nums">{num(n)}</td>)}</tr>)}</tbody></table></div>
        {c.open && <><label className="grid max-w-2xl gap-1 font-bold">Message each of them will see, with how to claim<textarea name="note" rows={4} minLength={10} maxLength={500} required className="field font-normal" /></label><div><button className="btn btn-sm btn-blue">Choose the people I ticked</button></div></>}</ActionForm>}
    </div>
  );
}
