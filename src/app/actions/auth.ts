"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/server/data";
import { clean, ipHash, looksHuman, readClaims, redeemClaims, requireUser, underLimit } from "@/lib/server/guard";
import { anonClient, logError, serviceClient, sessionClient, svc } from "@/lib/server/supabase";
import { passwordProblem, usernameProblem } from "@/lib/rules";
import type { FormState } from "@/lib/types";

const BUSY = "Too many tries. Wait a few minutes and try again.";
const REGISTER_ERRORS: Record<string, [string, string]> = {
  username_taken: ["username", "That username is taken."], username_reserved: ["username", "That username is reserved."],
  bad_zone: ["birth", "We could not read your time zone. Check your device settings and try again."], bad_date: ["birth", "That date does not look right."], invalid: ["name", "Check your name and username."],
};

export async function checkUsername(username: string): Promise<string> {
  if (usernameProblem(username)) return "invalid";
  if (!(await underLimit(`uname:${await ipHash()}`, 60, 600))) return "unknown";
  return svc<string>("username_status", { p_username: username });
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const settings = await getSettings();
  if (!settings.registration_enabled) return { ok: false, message: "Registration is closed right now." };
  if (!looksHuman(form)) return { ok: false, message: "That was too quick for us to accept. Try once more." };
  const name = clean(form.get("name"), 50), username = clean(form.get("username"), 24).toLowerCase(), password = String(form.get("password") ?? "");
  const [d, m, y] = ["day", "month", "year"].map((k) => Number(form.get(k)));
  const fields: Record<string, string> = {};
  if (!name || name.length > 50) fields.name = "Enter a name of up to 50 characters.";
  const u = usernameProblem(username); if (u) fields.username = u;
  const p = passwordProblem(password, username); if (p) fields.password = p;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (!d || !m || !y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) fields.birth = "Choose a real date.";
  const instagram = clean(form.get("instagram"), 60).replace(/^@/, ""); if (instagram && !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) fields.instagram = "That does not look like an Instagram username. You can also leave it empty.";
  if (form.get("ack") !== "on") fields.ack = "Confirm that you have saved your password.";
  if (Object.keys(fields).length) return { ok: false, message: "A few things need fixing.", fields };
  if (!(await underLimit(`register:${await ipHash()}`, 20, 3600))) return { ok: false, message: BUSY };

  // Supabase Auth needs an identifier: a random one that is never shown and cannot receive mail.
  const service = serviceClient(), alias = `${randomUUID()}@id.merrinow.invalid`;
  const made = await service.auth.admin.createUser({ email: alias, password, email_confirm: true });
  if (made.error || !made.data.user) { await logError("register", made.error); return { ok: false, message: "We could not create your account. Try again." }; }
  const id = made.data.user.id;
  const discoverable = form.get("discoverable") === "on", wishback = (await readClaims()).length ? form.get("wishback") === "on" : true, promo = form.get("promo") === "on";
  let result: { ok: boolean; code?: string };
  try {
    result = await svc("register_profile", { p_user: id, p_username: username, p_name: name, p_birth: date.toISOString().slice(0, 10), p_alias: alias, p_discoverable: discoverable, p_wishback: wishback, p_tz: clean(form.get("tz"), 64) });
  } catch { result = { ok: false, code: "error" }; }
  if (!result.ok) {
    await service.auth.admin.deleteUser(id);
    if (result.code === "too_young") return { ok: false, message: `You need to be at least ${settings.minimum_age} to have a birthday page.` };
    const known = REGISTER_ERRORS[result.code ?? ""];
    return known ? { ok: false, message: "A few things need fixing.", fields: { [known[0]]: known[1] } } : { ok: false, message: "We could not create your account. Try again." };
  }
  // The account exists by now, so a hiccup here must not undo it: both can still be set in settings. The database keeps Instagram posts to adults.
  if (instagram || promo) await svc("save_preferences", { p_user: id, p: { page_public: true, discoverable, wishback_visible: wishback, instagram_username: instagram, instagram_reveal: !!instagram, promo_opt_in: promo } }).catch(() => {});
  const signed = await (await sessionClient()).auth.signInWithPassword({ email: alias, password });
  if (signed.error) redirect("/login");
  if (form.get("wishback") === "on") await redeemClaims(id);
  redirect("/dashboard?welcome=1");
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const username = clean(form.get("username"), 24).toLowerCase(), password = String(form.get("password") ?? "").slice(0, 200);
  const wrong: FormState = { ok: false, message: "That username and password do not match." };
  if (usernameProblem(username) || !password) return wrong;
  const ip = await ipHash();
  if (!(await underLimit(`login:${ip}`, 40, 900)) || !(await underLimit(`login:${ip}:${username}`, 8, 900)) || !(await underLimit(`login-user:${username}`, 60, 3600))) return { ok: false, message: BUSY };
  const alias = await svc<string | null>("login_alias", { p_username: username });
  // Unknown usernames still make an auth call, so timing does not reveal which ones exist.
  const { data, error } = await (await sessionClient()).auth.signInWithPassword({ email: alias ?? `${randomUUID()}@id.merrinow.invalid`, password });
  if (error?.code === "user_banned") return { ok: false, message: "This account is suspended. Use the contact page if you think that is a mistake." };
  if (error || !data.user) return wrong;
  await redeemClaims(data.user.id);
  const me = await svc<{ is_admin: boolean } | null>("viewer", { p_user: data.user.id });
  redirect(me?.is_admin ? "/admin" : "/dashboard");
}

export async function signOut() {
  await (await sessionClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

/** Confirms the current password without disturbing the session. */
async function confirmPassword(userId: string, username: string, password: string) {
  if (!(await underLimit(`confirm:${userId}`, 8, 900))) return BUSY;
  const alias = await svc<string>("login_alias", { p_username: username });
  const probe = anonClient(), { error } = await probe.auth.signInWithPassword({ email: alias, password });
  if (error) return "Your current password is not right.";
  await probe.auth.signOut({ scope: "local" });
  return null;
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const v = await requireUser(), next = String(form.get("next") ?? "");
  const weak = passwordProblem(next, v.username); if (weak) return { ok: false, message: weak };
  const bad = await confirmPassword(v.id, v.username, String(form.get("current") ?? "")); if (bad) return { ok: false, message: bad };
  const auth = (await sessionClient()).auth;
  const { error } = await auth.updateUser({ password: next });
  if (error) return { ok: false, message: error.code === "same_password" ? "Choose a password you are not already using." : "We could not change your password. Try again." };
  await auth.signOut({ scope: "others" });
  return { ok: true, message: "Password changed. Every other device has been logged out." };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const v = await requireUser();
  if (clean(form.get("confirm"), 24).toLowerCase() !== v.username) return { ok: false, message: "Type your username to confirm." };
  const bad = await confirmPassword(v.id, v.username, String(form.get("password") ?? "")); if (bad) return { ok: false, message: bad };
  await (await sessionClient()).auth.signOut({ scope: "global" });
  const { error } = await serviceClient().auth.admin.deleteUser(v.id);
  if (error) { await logError("delete-account", error); return { ok: false, message: "We could not delete your account. Try again." }; }
  redirect("/?deleted=1");
}
