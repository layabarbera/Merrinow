"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isCampaignDay } from "@/lib/dates";
import { env } from "@/lib/server/env";
import { clean, requireAdmin } from "@/lib/server/guard";
import { paidFor } from "@/lib/server/cashfree";
import { logError, serviceClient, svc } from "@/lib/server/supabase";
import type { FormState } from "@/lib/types";

type R = { ok: boolean; code?: string };
const WHY: Record<string, string> = { too_many: "That would make more than 50 winners.", not_paid: "Cashfree shows no payment for this order, so there is nothing to deliver.", recipient_gone: "The person deleted their account, so this cannot be delivered. Contact the buyer.", gift_gone: "This gift has run out. Raise its limit under Gifts, then deliver.", year_open: "The year is not over everywhere yet.", is_admin: "Admins cannot be suspended or deleted here.", no_opt_in: "They have not agreed to be featured.", no_consent: "They no longer consent, so this cannot go out.", reason_required: "Give a reason of at least 5 characters.", bad_date: "That date is not valid.", not_found: "That no longer exists.", invalid: "Check the values and try again." };
const say = (r: R, done: string): FormState => (r.ok ? { ok: true, message: done } : { ok: false, message: WHY[r.code ?? ""] ?? WHY.invalid });
const uuid = (v: FormDataEntryValue | null) => { const s = String(v ?? ""); if (!/^[0-9a-f-]{36}$/.test(s)) throw new Error("Bad id"); return s; };
const fresh = (...tags: string[]) => { tags.forEach((t) => updateTag(t)); revalidatePath("/admin", "layout"); };

export async function userAction(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin(), id = uuid(form.get("id")), action = String(form.get("action")), reason = clean(form.get("reason"), 300) || null;
  if (action === "birthday") {
    const d = String(form.get("date")); if (!/^\d{4}-\d\d-\d\d$/.test(d)) return { ok: false, message: WHY.bad_date };
    const r = await svc<R>("admin_correct_birthday", { p_admin: a.id, p_user: id, p_date: d, p_reason: reason }); fresh("calendar", "home", "birthdays"); return say(r, "Birthday corrected and logged.");
  }
  if (["suspend", "delete", "remove_page"].includes(action) && !reason) return { ok: false, message: "Add a reason first." };
  const r = await svc<R>("admin_user_action", { p_admin: a.id, p_user: id, p_action: action, p_reason: reason });
  if (!r.ok) return say(r, "");
  const auth = serviceClient().auth.admin;
  // Suspension is enforced by the database at once; the ban also blocks log in and token refresh.
  const { error } = action === "delete" ? await auth.deleteUser(id) : action === "suspend" ? await auth.updateUserById(id, { ban_duration: "876000h" }) : action === "unsuspend" ? await auth.updateUserById(id, { ban_duration: "none" }) : { error: null };
  if (error) { await logError(`admin:${action}`, error); return { ok: false, message: "The auth service did not confirm that. Try again." }; }
  fresh("calendar", "home", "birthdays");
  return { ok: true, message: "Done and logged." };
}
export async function moderate(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin();
  const r = await svc<R>("admin_moderate", { p_admin: a.id, p_kind: String(form.get("kind")), p_id: uuid(form.get("id")), p_action: String(form.get("action")), p_reason: clean(form.get("reason"), 300) || null, p_block: form.get("block") === "on" });
  fresh(); return say(r, "Done and logged.");
}
export async function saveGift(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin(), id = form.get("id") ? uuid(form.get("id")) : null; let url = "";
  const file = form.get("thumbnail");
  if (file instanceof File && file.size) {
    if (file.size > 512 * 1024) return { ok: false, message: "Use an image under 512 KB." };
    const body = Buffer.from(await file.arrayBuffer()), hex = body.subarray(0, 12).toString("hex");
    // The type comes from the file's own bytes, never from its name or claimed type.
    const ext = hex.startsWith("89504e47") ? "png" : hex.startsWith("ffd8ff") ? "jpeg" : hex.startsWith("52494646") && hex.endsWith("57454250") ? "webp" : null;
    if (!ext) return { ok: false, message: "Use a PNG, JPEG or WebP image." };
    const path = `${randomUUID()}.${ext}`, { error } = await serviceClient().storage.from("gift-assets").upload(path, body, { contentType: `image/${ext}`, cacheControl: "31536000" });
    if (error) { await logError("gift-upload", error); return { ok: false, message: "The image did not upload. Try again." }; }
    url = `${env.supabaseUrl}/storage/v1/object/public/gift-assets/${path}`;
  }
  const r = await svc<R>("admin_gift_save", { p_admin: a.id, p: { id, slug: clean(form.get("slug"), 40), name: clean(form.get("name"), 60), description: clean(form.get("description"), 240), category_id: Number(form.get("category_id")), scene: String(form.get("scene")), is_active: form.get("is_active") === "on", display_order: Number(form.get("display_order")) || 0, price_minor: Math.round(Number(form.get("price")) * 100), rarity: String(form.get("rarity") ?? "everyday"), edition_size: String(form.get("edition_size") ?? ""), drop_date: String(form.get("drop_date") ?? ""), finishes: form.getAll("finishes").map(String), engravable: form.get("engravable") === "on", thumbnail_url: url } });
  fresh("gifts"); return say(r, "Gift saved.");
}
export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin();
  const r = await svc<R>("admin_category_save", { p_admin: a.id, p_id: Number(form.get("id")) || null, p_name: clean(form.get("name"), 40), p_order: Number(form.get("display_order")) || 0 });
  fresh("gifts"); return say(r, "Category saved.");
}
export async function generateBatch(form: FormData) {
  const a = await requireAdmin(), date = String(form.get("date")); if (!isCampaignDay(date)) return;
  await svc("admin_instagram_generate", { p_admin: a.id, p_date: date }); redirect(`/admin/instagram?d=${date}`);
}
export async function updateJob(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin();
  const r = await svc<R>("admin_instagram_update", { p_admin: a.id, p_id: uuid(form.get("id")), p_status: String(form.get("status") || "") || null, p_caption: clean(form.get("caption"), 2200, true), p_url: clean(form.get("url"), 300), p_error: clean(form.get("error"), 500) });
  fresh(); return say(r, "Saved.");
}
export async function pickWinners(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin(), note = clean(form.get("note"), 500, true), ids = form.getAll("ids").map(uuid);
  if (!ids.length) return { ok: false, message: "Tick at least one person." };
  if (note.length < 10) return { ok: false, message: "Write a message of at least 10 characters." };
  const r = await svc<R>("admin_pick_winners", { p_admin: a.id, p_users: ids, p_note: note }); fresh(); return say(r, "Chosen. They will see your message when they log in.");
}
export async function dropWinner(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin(), r = await svc<R>("admin_drop_winner", { p_admin: a.id, p_user: uuid(form.get("id")) }); fresh(); return say(r, "Removed.");
}
/** Asks Cashfree whether this order was really paid, then delivers it. Pressing it twice delivers once. */
export async function deliverOrder(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin(), id = uuid(form.get("id")), order = await svc<string | null>("admin_order_provider", { p_admin: a.id, p_id: id });
  if (order) {
    try { const p = await paidFor(order); if (p) await svc("settle_gift_order", { p_provider_order: order, p_payment: p.id, p_amount: p.amount, p_currency: p.currency }); }
    catch (e) { await logError("cashfree-check", e); return { ok: false, message: "Cashfree did not answer. Try again in a minute." }; }
  }
  const r = await svc<R>("admin_deliver_order", { p_admin: a.id, p_id: id }); fresh(); return say(r, "Delivered.");
}
export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const a = await requireAdmin(), on = (k: string) => form.get(k) === "on", n = (k: string) => Number(form.get(k));
  const flags = ["registration_enabled", "guest_submissions_enabled", "gift_submissions_enabled", "discovery_enabled", "featured_enabled", "instagram_workflow_enabled", "maintenance_mode", "hold_all_for_review", "surprise_enabled"];
  const r = await svc<R>("admin_settings_save", { p_admin: a.id, p: { ...Object.fromEntries(flags.map((f) => [f, on(f)])), minimum_age: n("minimum_age"), submissions_per_hour: n("submissions_per_hour"), per_recipient_limit: n("per_recipient_limit"), blocked_terms: String(form.get("blocked_terms") ?? "").split("\n").map((t) => t.trim().slice(0, 60)).filter(Boolean).slice(0, 500) } });
  fresh("settings", "home", "calendar", "birthdays"); return say(r, "Settings saved.");
}
