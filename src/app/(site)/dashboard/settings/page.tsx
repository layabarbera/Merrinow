import { decideRequest } from "@/app/actions/owner";
import Link from "next/link";
import { MONTHS, pretty } from "@/lib/dates";
import { requireUser } from "@/lib/server/guard";
import { own } from "@/lib/server/supabase";
import type { GiftRequest, Overview } from "@/lib/types";
import { DeleteForm, NameForm, PasswordForm, PreferencesForm } from "./Forms";
const SAYS = { pending: "Waiting for you", approved: "Approved", rejected: "Rejected", revoked: "Revoked" };
export default async function Page() {
  await requireUser(); // the layout checks too, but this page would start reading before it answers
  const [me, requests] = await Promise.all([own<Overview>("my_overview"), own<GiftRequest[]>("my_gift_requests")]);
  const act = (id: string, action: string, label: string, cls: string) => <form action={decideRequest}><input type="hidden" name="id" value={id} /><input type="hidden" name="action" value={action} /><button className={`btn btn-sm ${cls}`}>{label}</button></form>;
  return (
    <><h1 className="text-[clamp(2.75rem,7vw,6rem)]">Settings</h1>
      <section className="ident" aria-label="Fixed details"><span className="year-stub" aria-hidden><span>{MONTHS[Number(me.date.slice(5, 7)) - 1].slice(0, 3)}</span><b>{Number(me.date.slice(8))}</b></span><div className="min-w-0"><p className="break-words font-display text-4xl leading-none sm:text-5xl">{me.name}</p><p className="mt-2 text-xl font-bold">@{me.username}</p></div><p className="max-w-[38ch] text-lg sm:ml-auto">Your username and {pretty(me.date)} are fixed. Your birth year is private. If the date is wrong, <Link className="link" href="/contact">write to us</Link>.</p></section>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-6"><PreferencesForm me={me} />
          {(me.preferences.gift_requests_enabled || requests.length > 0) && <section className="panel p-6 sm:p-8"><h2 className="text-3xl">Gift requests</h2><p className="mt-2">Only share details with people you know. Once someone has seen an address, revoking cannot make them forget it.</p>
            <ul className="mt-5 grid gap-4">{requests.map((r) => <li key={r.id} className="rounded-2xl bg-blush p-4"><p className="font-bold">{r.name}</p>{r.reason && <p className="break-words">{r.reason}</p>}<p>{SAYS[r.status]}{r.contact && <>. Reach them at <strong className="break-all">{r.contact}</strong></>}</p><div className="mt-3 flex gap-3">{r.status === "pending" && <>{act(r.id, "approve", "Approve", "btn-blue")}{act(r.id, "reject", "Reject", "btn-quiet")}</>}{r.status === "approved" && act(r.id, "revoke", "Revoke", "btn-quiet")}</div></li>)}{!requests.length && <li>No requests yet.</li>}</ul></section>}
        </div>
        <div className="grid gap-6"><NameForm name={me.name} />
          <PasswordForm /><DeleteForm username={me.username} /></div>
      </div></>
  );
}
