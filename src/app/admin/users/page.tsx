import Link from "next/link";
import { userAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { Confirm } from "@/components/ui/Nav";
import { pretty } from "@/lib/dates";
import { when } from "@/lib/format";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
type U = { id: string; username: string; display_name: string; status: string; page_removed: boolean; is_featured: boolean; created_at: string; effective_date: string; discoverable: boolean; page_public: boolean; featured_opt_in: boolean; promo_opt_in: boolean | null; is_admin: boolean; reports: number };
const day = (v?: string) => (v && /^\d{4}-\d\d-\d\d$/.test(v) ? v : null);
export const metadata = { title: "Users" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams, a = await requireAdmin(), offset = Math.max(0, Number(sp.o) || 0);
  const users = await svc<U[]>("admin_users", { p_admin: a.id, p_q: sp.q ?? null, p_status: sp.s || null, p_from: day(sp.from), p_to: day(sp.to), p_birthday: day(sp.b), p_offset: offset });
  const go = (o: number) => `?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) as Record<string, string>), o: String(o) })}`;
  return (
    <div className="grid gap-6"><h1 className="text-5xl">Users</h1>
      <form className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 font-bold">Name or username<input name="q" defaultValue={sp.q} className="field w-56 font-normal" /></label>
        <label className="grid gap-1 font-bold">Status<select name="s" defaultValue={sp.s ?? ""} className="field font-normal"><option value="">Any</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="removed">Page removed</option><option value="featured">Featured</option></select></label>
        <label className="grid gap-1 font-bold">Joined from<input type="date" name="from" defaultValue={sp.from} className="field font-normal" /></label><label className="grid gap-1 font-bold">to<input type="date" name="to" defaultValue={sp.to} className="field font-normal" /></label>
        <label className="grid gap-1 font-bold">2027 birthday<input type="date" name="b" min="2027-01-01" max="2027-12-31" defaultValue={sp.b} className="field font-normal" /></label><button className="btn btn-sm btn-blue">Filter</button>
      </form>
      {!users.length && <p>No users match.</p>}
      <ul className="adm-rows">{users.map((u) => (
        <li key={u.id} className="rounded-2xl bg-white"><details className="p-4"><summary className="grid gap-x-4 sm:grid-cols-[1.4fr_1fr_1fr_1.2fr]"><strong className="break-words">{u.display_name} <span className="font-normal">@{u.username}</span></strong><span>{pretty(u.effective_date)}</span><span>Joined {when(u.created_at)}</span><span className="flex flex-wrap gap-1.5">{([[u.is_admin, "Admin", ""], [u.status === "suspended", "Suspended", "tag-bad"], [u.page_removed, "Page removed", "tag-bad"], [u.is_featured, "Featured", "tag-warn"], [u.reports > 0, `${u.reports} reports`, "tag-warn"], [u.status === "active", "Active", "tag-good"]] as const).filter(([on]) => on).map(([, l, c]) => <span key={l} className={`tag ${c}`}>{l}</span>)}</span></summary>
          <div className="mt-4 grid gap-6 border-t border-(--line) pt-4 lg:grid-cols-2">
            <div><p>Page {u.page_public ? "on" : "off"}. {u.discoverable ? "Listed publicly" : "Not listed"}. {u.featured_opt_in ? "Agreed to be featured" : "Has not agreed to be featured"}. Instagram promotion {u.promo_opt_in ? "allowed" : "not allowed"}.</p><Link className="link mt-2 inline-block" href={`/u/${u.username}`}>Open page</Link>
              <ActionForm clear action={userAction} className="mt-5 grid gap-3"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="action" value="birthday" /><strong>Correct birthday</strong><input type="date" name="date" required aria-label="Correct date of birth" className="field" /><input name="reason" required minLength={5} placeholder="Reason, kept in the audit log" aria-label="Reason" className="field" /><div><button className="btn btn-sm btn-quiet">Correct birthday</button></div></ActionForm></div>
            <ActionForm clear action={userAction}><input type="hidden" name="id" value={u.id} /><strong>Account</strong><input name="reason" placeholder="Reason, kept in the audit log" aria-label="Reason" className="field" />
              <div className="flex flex-wrap gap-3">
                {u.status === "active" ? <button name="action" value="suspend" className="btn btn-sm">Suspend</button> : <button name="action" value="unsuspend" className="btn btn-sm btn-blue">Unsuspend</button>}
                {u.page_removed ? <button name="action" value="restore_page" className="btn btn-sm btn-blue">Restore page</button> : <button name="action" value="remove_page" className="btn btn-sm btn-quiet">Remove page</button>}
                {u.is_featured ? <button name="action" value="unfeature" className="btn btn-sm btn-quiet">Stop featuring</button> : u.featured_opt_in && <button name="action" value="feature" className="btn btn-sm btn-quiet">Feature</button>}
                <Confirm message={`Delete @${u.username} and everything they received? This cannot be undone.`} name="action" value="delete" className="btn btn-sm">Delete account</Confirm>
              </div></ActionForm>
          </div></details></li>))}</ul>
      <div className="flex gap-3">{offset > 0 && <Link className="btn btn-sm btn-quiet" href={go(Math.max(0, offset - 40))}>Previous</Link>}{users.length === 40 && <Link className="btn btn-sm btn-quiet" href={go(offset + 40)}>Next</Link>}</div>
    </div>
  );
}
