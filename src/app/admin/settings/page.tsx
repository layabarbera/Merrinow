import { saveSettings } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import type { Settings } from "@/lib/types";
const FLAGS: [keyof Settings, string][] = [["registration_enabled", "New people can register"], ["guest_submissions_enabled", "Wishes, letters and gifts can be sent at all"], ["gift_submissions_enabled", "Digital gifts are on sale"], ["discovery_enabled", "Calendar, search and today's list are public"], ["surprise_enabled", "The year-end surprise is shown"], ["featured_enabled", "Featured people show on the homepage"], ["instagram_workflow_enabled", "Instagram batches can be generated"], ["hold_all_for_review", "Hold every new message for review"], ["maintenance_mode", "Maintenance mode: only admins can use the site"]];
export const metadata = { title: "Settings" };
export default async function Page() {
  await requireAdmin();
  const s = await svc<Settings>("get_settings"), l = "grid gap-1 font-bold", f = "field font-normal";
  return (
    <div className="grid max-w-2xl gap-6"><h1 className="text-5xl">Settings</h1><ActionForm action={saveSettings} className="adm-box adm-pad grid gap-5">
      <div className="grid gap-2">{FLAGS.map(([k, t]) => <label key={k} className="flex items-start gap-3 py-1"><input type="checkbox" name={k} defaultChecked={!!s[k]} className="check" />{t}</label>)}</div>
      <div className="grid gap-4 sm:grid-cols-3"><label className={l}>Minimum age<input type="number" name="minimum_age" min={13} max={21} defaultValue={s.minimum_age} className={f} /></label><label className={l}>Sends per browser per hour<input type="number" name="submissions_per_hour" min={1} max={500} defaultValue={s.submissions_per_hour} className={f} /></label><label className={l}>Wishes, or letters, per recipient<input type="number" name="per_recipient_limit" min={1} max={50} defaultValue={s.per_recipient_limit} className={f} /></label></div>
      <label className={l}>Hold messages containing these words, one per line<textarea name="blocked_terms" rows={6} defaultValue={s.blocked_terms.join("\n")} className={f} /></label>
      <div><button className="btn btn-sm btn-blue">Save settings</button></div></ActionForm>
      <p>Birthday timing is not a setting. Every window runs midnight to midnight in the person’s own time zone, and is fixed in the database.</p></div>
  );
}
