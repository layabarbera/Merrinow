import Link from "next/link";
import { moderate } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { when } from "@/lib/format";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
type Rep = { reason: string; details: string | null }[];
type M = { items: { kind: string; id: string; sender_name: string | null; message: string | null; status: string; created_at: string; recipient: string; reports: Rep }[]; profiles: { id: string; username: string; display_name: string; reports: Rep }[]; history: { target_kind: string; action: string; reason: string | null; created_at: string; admin: string | null }[] };
const Reports = ({ list }: { list: Rep }) => <ul className="font-semibold text-cherry">{list.map((r, i) => <li key={i}>{r.reason.replace("_", " ")}{r.details && `: ${r.details}`}</li>)}</ul>;
export const metadata = { title: "Moderation" };
export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string; r?: string; o?: string }> }) {
  const sp = await searchParams, f = ["pending", "removed"].includes(sp.f ?? "") ? sp.f! : "reported", o = Math.max(0, Number(sp.o) || 0), a = await requireAdmin();
  const m = await svc<M>("admin_moderation", { p_admin: a.id, p_filter: f, p_recipient: sp.r ?? "", p_offset: o });
  return (
    <div className="grid gap-6"><h1 className="text-5xl">Moderation</h1>
      <div className="flex flex-wrap items-center gap-3">{[["reported", "Reported"], ["pending", "Held for review"], ["removed", "Removed"]].map(([k, l]) => <Link key={k} className="chip" aria-current={f === k ? "page" : undefined} href={`?f=${k}`}>{l}</Link>)}
        <form className="flex gap-2"><input type="hidden" name="f" value={f} /><input name="r" defaultValue={sp.r} placeholder="Recipient username" aria-label="Recipient username" className="field w-56" /><button className="btn btn-sm btn-blue">Filter</button></form></div>
      {m.profiles.map((p) => <article key={p.id} className="grid gap-3 rounded-2xl bg-white p-5"><p><strong>Profile: {p.display_name}</strong> <Link className="link" href={`/admin/users?q=${p.username}`}>Manage @{p.username}</Link></p><Reports list={p.reports} /><ActionForm clear action={moderate}><input type="hidden" name="kind" value="profile" /><input type="hidden" name="id" value={p.id} /><div className="flex gap-3"><button name="action" value="dismiss" className="btn btn-sm btn-quiet">Close reports</button></div></ActionForm></article>)}
      {m.items.map((i) => <article key={i.id} className="grid gap-3 rounded-2xl bg-white p-5"><p className="text-(--soft)">{i.kind} from {i.sender_name ?? "an anonymous sender"} to @{i.recipient}, {when(i.created_at)}</p><p className="max-h-60 overflow-auto whitespace-pre-wrap break-words text-lg">{i.message ?? "No message"}</p><Reports list={i.reports} />
        <ActionForm clear action={moderate}><input type="hidden" name="kind" value={i.kind} /><input type="hidden" name="id" value={i.id} /><input name="reason" placeholder="Reason" aria-label="Reason" className="field max-w-md" />{i.status !== "removed" && <label className="flex items-center gap-3"><input type="checkbox" name="block" className="check" />Also block this sender&apos;s browser</label>}
          <div className="flex flex-wrap gap-3">{i.status !== "removed" && <button name="action" value="remove" className="btn btn-sm">Remove</button>}<button name="action" value="approve" className="btn btn-sm btn-blue">{i.status === "removed" ? "Restore" : i.status === "pending" ? "Approve" : "Keep and close reports"}</button></div></ActionForm></article>)}
      {!m.items.length && !m.profiles.length && <p className="rounded-2xl bg-white p-5">Nothing here.</p>}
      {m.items.length === 30 && <Link className="btn btn-sm btn-quiet justify-self-start" href={`?f=${f}&o=${o + 30}`}>Next</Link>}
      <section><h2 className="mb-2 text-2xl">History</h2><ul>{m.history.map((h, i) => <li key={i} className="border-t border-(--line) py-2">{h.admin ?? "Former admin"}: {h.action} {h.target_kind}{h.reason && `, "${h.reason}"`} <span className="text-(--soft)">{when(h.created_at)}</span></li>)}{!m.history.length && <li>No actions yet.</li>}</ul></section>
    </div>
  );
}
