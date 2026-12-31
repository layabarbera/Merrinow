import { generateBatch, updateJob } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { ALL_DAYS, isCampaignDay, pretty } from "@/lib/dates";
import { getSettings } from "@/lib/server/data";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import type { PersonCard } from "@/lib/types";
type J = { id: string; username: string; status: string; caption: string; published_url: string | null; error: string | null };
export const metadata = { title: "Instagram" };
export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams, s = await getSettings(), date = isCampaignDay(sp.d) ? sp.d : isCampaignDay(s.today) ? s.today : ALL_DAYS[0], a = await requireAdmin();
  const d = await svc<{ eligible: PersonCard[]; not_opted_in: number; jobs: J[] }>("admin_instagram", { p_admin: a.id, p_date: date });
  return (
    <div className="grid gap-6"><h1 className="text-5xl">Instagram, {pretty(date)}</h1>
      <p className="max-w-prose">Posts are prepared here and published by hand from the Instagram account. Only adults who opted in appear, and consent is checked again at every step.</p>
      <div className="flex flex-wrap items-end gap-3"><form className="flex items-end gap-3"><label className="grid gap-1 font-bold">Day<input type="date" name="d" min="2027-01-01" max="2027-12-31" defaultValue={date} className="field font-normal" /></label><button className="btn btn-sm btn-quiet">Show</button></form>
        <form action={generateBatch}><input type="hidden" name="date" value={date} /><button className="btn btn-sm btn-blue" disabled={!s.instagram_workflow_enabled || !d.eligible.length}>Generate batch</button></form>{d.jobs.some((j) => j.status !== "pending") && <a className="btn btn-sm btn-butter" href={`/admin/instagram/export?d=${date}`}>Export approved</a>}</div>
      <p>{d.eligible.length} eligible{d.eligible.length > 0 && `: ${d.eligible.map((p) => p.name).join(", ")}`}. {d.not_opted_in} with this birthday are not included.</p>
      {d.jobs.map((j) => <article key={j.id} className="rounded-2xl bg-white p-5"><p className="mb-3 flex flex-wrap justify-between gap-3"><strong>@{j.username}</strong><span className="font-semibold">{j.status}</span></p>
        <ActionForm action={updateJob}><input type="hidden" name="id" value={j.id} /><label className="grid gap-1 font-bold">Caption<textarea name="caption" rows={3} maxLength={2200} defaultValue={j.caption} className="field font-normal" /></label><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 font-bold">Published link<input name="url" type="url" defaultValue={j.published_url ?? ""} placeholder="https://www.instagram.com/p/..." className="field font-normal" /></label><label className="grid gap-1 font-bold">What went wrong<input name="error" defaultValue={j.error ?? ""} className="field font-normal" /></label></div>
          <div className="flex flex-wrap gap-3">{[["", "Save"], ["approved", "Approve"], ["published", "Mark published"], ["failed", "Mark failed"], ["skipped", "Skip"]].map(([v, l]) => <button key={v} name="status" value={v} className={`btn btn-sm ${v === "approved" ? "btn-blue" : "btn-quiet"}`}>{l}</button>)}</div></ActionForm></article>)}
    </div>
  );
}
