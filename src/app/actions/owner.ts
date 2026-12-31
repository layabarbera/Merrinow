"use server";
import { revalidatePath } from "next/cache";
import { clean, requireUser } from "@/lib/server/guard";
import { own, svc } from "@/lib/server/supabase";
import type { FormState } from "@/lib/types";

export async function itemAction(form: FormData) {
  await requireUser();
  const id = String(form.get("id"));
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  await own<boolean>("my_item_action", { p_kind: String(form.get("kind")), p_id: id, p_action: String(form.get("action")) });
  revalidatePath("/dashboard", "layout");
}
export async function rename(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const name = clean(form.get("name"), 50);
  if (!name || name.length > 50) return { ok: false, message: "Enter a name of up to 50 characters." };
  const ok = await own<boolean>("my_rename", { p_name: name });
  revalidatePath("/", "layout");
  return ok ? { ok: true, message: "Name saved." } : { ok: false, message: "We could not save that." };
}
export async function savePreferences(_: FormState, form: FormData): Promise<FormState> {
  const v = await requireUser(), on = (k: string) => form.get(k) === "on";
  const r = await svc<{ ok: boolean; code?: string }>("save_preferences", { p_user: v.id, p: {
    page_public: on("page_public"), discoverable: on("discoverable"), featured_opt_in: on("featured_opt_in"), wishback_visible: on("wishback_visible"), gift_requests_enabled: on("gift_requests_enabled"),
    instagram_username: clean(form.get("instagram_username"), 60).replace(/^@/, ""), instagram_reveal: on("instagram_reveal"), instagram_keep_visible: on("instagram_keep_visible"), promo_opt_in: on("promo_opt_in") } });
  revalidatePath("/", "layout");
  return r.ok ? { ok: true, message: "Preferences saved." } : { ok: false, message: r.code === "bad_instagram" ? "That does not look like an Instagram username." : "We could not save that." };
}
export async function decideRequest(form: FormData) {
  const v = await requireUser(), id = String(form.get("id")), action = String(form.get("action"));
  if (!/^[0-9a-f-]{36}$/.test(id) || !["approve", "reject", "revoke"].includes(action)) return;
  await svc("decide_gift_request", { p_user: v.id, p_id: id, p_action: action });
  revalidatePath("/dashboard/settings");
}
