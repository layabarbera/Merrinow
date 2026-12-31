"use server";
import { cookies } from "next/headers";
import { getSettings, getViewer } from "@/lib/server/data";
import { clean, ipHash, looksHuman, newToken, rememberClaim, sha, underLimit, visitorHash } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import { LIMITS } from "@/lib/rules";
import type { FormState, Kind } from "@/lib/types";

const WHY: Record<string, string> = {
  too_early: "Their birthday has not started yet. Come back on the day.", too_late: "Their birthday is over, so new messages are closed.",
  not_found: "That birthday page is not available.", self: "You cannot send this to yourself, however deserved.",
  duplicate: "You already sent exactly this.", limit: "You have sent as many of these as one person can today.",
  blocked: "You cannot send messages here.", paused: "Sending is paused for the moment. Try again soon.",
  invalid: "Something is missing or too long. Check your message.",
};

/** Wishes and letters. Gifts are paid for, so they go through actions/gifts.ts. */
async function send(kind: Exclude<Kind, "gift">, form: FormData): Promise<FormState> {
  const fail = async (code: string, message: string, fields?: Record<string, string>): Promise<FormState> => {
    await svc("bump_metric", { p_metric: `submission_fail:${code}` }).catch(() => {});
    return { ok: false, message, fields };
  };
  if (!looksHuman(form)) return fail("bot", "That was too quick for us to accept. Try once more.");
  const [settings, viewer, ip, visitor] = await Promise.all([getSettings(), getViewer(), ipHash(), visitorHash()]);
  const username = clean(form.get("to"), 24), anonymous = form.get("anonymous") === "on";
  const name = viewer && !anonymous ? viewer.name : clean(form.get("name"), LIMITS.name);
  const max = kind === "wish" ? LIMITS.wish : LIMITS.letter;
  const message = clean(form.get("message"), max, true), fields: Record<string, string> = {};
  if (!anonymous && !name) fields.name = "Add your name, or send it anonymously.";
  if (name.length > LIMITS.name) fields.name = `Keep your name under ${LIMITS.name} characters.`;
  if (!message) fields.message = kind === "wish" ? "Write a wish first." : "Write your letter first.";
  if (message.length > max) fields.message = `Keep it under ${max} characters.`;
  if (Object.keys(fields).length) return fail("invalid", "One thing to fix.", fields);
  // Per browser, then a looser cap per network, then per network and recipient.
  if (!(await underLimit(`send:${visitor}`, settings.submissions_per_hour, 3600)) || !(await underLimit(`send-ip:${ip}`, settings.submissions_per_hour * 6, 3600)) || !(await underLimit(`send-to:${ip}:${username}`, 60, 3600)))
    return fail("rate", "You are sending a lot very quickly. Wait a while and try again.");

  const token = viewer || anonymous ? null : newToken();
  const extra = kind === "letter" ? { addressed_to: clean(form.get("addressed_to"), LIMITS.name), paper: String(form.get("paper") ?? "frosting") } : {};
  const r = await svc<{ ok: boolean; code?: string; held?: boolean; name?: string }>("submit_item", {
    p_kind: kind, p_username: username, p_sender: viewer?.id ?? null, p_name: name, p_anonymous: anonymous, p_message: message,
    p_visitor: visitor, p_claim: token && sha(token), p_extra: extra,
  }).catch(() => null);
  if (!r) return fail("error", "We could not send that. Your text is still here, so try again.");
  if (!r.ok) return fail(r.code ?? "error", WHY[r.code ?? ""] ?? WHY.invalid);
  if (token) await rememberClaim(token);
  await svc("bump_metric", { p_metric: "submission_ok" }).catch(() => {});
  return { ok: true, data: { name: r.name ?? "", held: r.held ? "1" : "", invite: viewer ? "member" : anonymous ? "" : "guest" } };
}
export async function sendWish(_: FormState, form: FormData) { return send("wish", form); }
export async function sendLetter(_: FormState, form: FormData) { return send("letter", form); }

export async function report(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await getViewer(), visitor = await visitorHash();
  if (!(await underLimit(`report:${await ipHash()}`, 20, 3600))) return { ok: false, message: "You have sent a lot of reports. Try again later." };
  const r = await svc<{ ok: boolean }>("submit_report", { p_kind: String(form.get("kind")), p_target: clean(form.get("target"), 40), p_reporter: viewer?.id ?? null, p_visitor: visitor, p_reason: String(form.get("reason")), p_details: clean(form.get("details"), 500, true) });
  return r.ok ? { ok: true, message: "Reported. A moderator will look at it." } : { ok: false, message: "We could not find that any more." };
}

const REQUESTS = "gift_requests";
export async function requestDetails(_: FormState, form: FormData): Promise<FormState> {
  if (!looksHuman(form)) return { ok: false, message: "That was too quick for us to accept. Try once more." };
  if (form.get("agree") !== "on") return { ok: false, message: "Confirm that you understand how this works." };
  if (!(await underLimit(`request:${await ipHash()}`, 10, 3600))) return { ok: false, message: "Too many requests. Wait a while and try again." };
  const token = newToken(), to = clean(form.get("to"), 24);
  const r = await svc<{ ok: boolean; code?: string }>("create_gift_request", { p_username: to, p_name: clean(form.get("name"), 50), p_contact: clean(form.get("contact"), 100), p_reason: clean(form.get("reason"), 300, true), p_token: sha(token), p_visitor: await visitorHash() });
  if (!r.ok) return { ok: false, message: r.code === "limit" ? "You have already asked. Check your request below." : WHY[r.code ?? "invalid"] ?? WHY.invalid };
  const jar = await cookies(), list = (jar.get(REQUESTS)?.value ?? "").split(".").filter(Boolean).slice(-9);
  jar.set(REQUESTS, [...list, token].join("."), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP_COOKIES, path: "/", maxAge: 60 * 60 * 24 * 180 });
  return { ok: true, message: "Request sent. Come back to this page on this device to see their answer." };
}
