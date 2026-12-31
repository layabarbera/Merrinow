"use server";
import { getSettings, getViewer } from "@/lib/server/data";
import { clean, ipHash, looksHuman, newToken, rememberClaim, sha, underLimit, visitorHash } from "@/lib/server/guard";
import { checkoutMode, checkoutScript, connected, createOrder, giftsOpen, newRef, paidFor } from "@/lib/server/cashfree";
import { logError, svc } from "@/lib/server/supabase";
import { LIMITS } from "@/lib/rules";
import type { FormState, OrderState } from "@/lib/types";

const WHY: Record<string, string> = {
  too_early: "Their birthday has not started yet. Come back on the day.", too_late: "Their birthday is over, so gifts are closed.", not_found: "That birthday page is not available.",
  self: "You cannot buy yourself a gift here, however deserved.", blocked: "You cannot send gifts here.", paused: "Gifts are not on sale at the moment. You have not been charged.",
  words: "Gifts cannot carry links or some words. Change your name, note or engraving. You have not been charged.", gift_unavailable: "That gift is not available any more. Choose another. You have not been charged.",
  gift_gone: "The last one is taken. Choose another. You have not been charged.", invalid: "Something is missing or too long. Check your note. You have not been charged.",
};
/** Checks the gift, holds it, and opens an order at Cashfree. Nothing has been paid when this returns. */
export async function startGift(_: FormState, form: FormData): Promise<FormState> {
  if (!looksHuman(form)) return { ok: false, message: "That was too quick for us to accept. Try once more." };
  const [settings, viewer, ip, visitor] = await Promise.all([getSettings(), getViewer(), ipHash(), visitorHash()]);
  const tester = !!viewer?.is_test && viewer.username === form.get("to");
  if (tester && !connected()) return { ok: false, message: "Test account: the payment window opens here once the Cashfree keys are added. Nothing was charged." };
  if (!tester && !giftsOpen(settings)) return { ok: false, message: WHY.paused };
  const anonymous = form.get("anonymous") === "on", name = viewer && !anonymous ? viewer.name : clean(form.get("name"), LIMITS.name), message = clean(form.get("message"), LIMITS.giftNote), gift = String(form.get("gift_id") ?? "");
  const fields: Record<string, string> = {};
  if (!anonymous && !name) fields.name = "Add your name, or send it anonymously.";
  if (name.length > LIMITS.name) fields.name = `Keep your name under ${LIMITS.name} characters.`;
  if (message.length > LIMITS.giftNote) fields.message = `Keep it under ${LIMITS.giftNote} characters.`;
  // Indian mobile numbers only, because that is what Cashfree takes. +91, 0, spaces and dashes are forgiven.
  const phone = String(form.get("phone") ?? "").slice(0, 24).replace(/[\s()-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(phone)) fields.phone = "Enter a 10-digit Indian mobile number.";
  if (form.get("adult") !== "on") fields.adult = "Only people aged 18 or over can pay.";
  if (Object.keys(fields).length) return { ok: false, message: "One thing to fix.", fields };
  if (!/^[0-9a-f-]{36}$/.test(gift)) return { ok: false, message: WHY.gift_unavailable };
  if (!(await underLimit(`order:${visitor}`, 30, 3600)) || !(await underLimit(`order-ip:${ip}`, 200, 3600))) return { ok: false, message: "You have started a lot of payments. Wait a while and try again." };
  const token = viewer || anonymous ? null : newToken(), ref = newRef();
  const o = await svc<OrderState & { id: string; code?: string }>("create_gift_order", { p_ref: ref, p_username: clean(form.get("to"), 24), p_sender: viewer?.id ?? null, p_name: name, p_anonymous: anonymous, p_message: message, p_visitor: visitor, p_claim: token && sha(token), p_gift: gift, p_finish: String(form.get("finish") ?? "").slice(0, 10), p_engraving: clean(form.get("engraving"), 24) }).catch(() => null);
  if (!o?.ok) return { ok: false, message: o ? WHY[o.code ?? ""] ?? WHY.invalid : "We could not start that. You have not been charged. Try again." };
  try {
    const order = await createOrder({ ref, amount: o.amount, phone, gift: o.gift });
    await svc("attach_gift_order", { p_id: o.id, p_provider_order: order.order });
    if (token) await rememberClaim(token);
    return { ok: true, data: { ref, session: order.session, mode: checkoutMode(), script: checkoutScript(), gift: o.gift, name: o.name ?? "", invite: viewer ? "member" : anonymous ? "" : "guest" } };
  } catch (e) {
    await logError("cashfree-order", e); await svc("release_gift_order", { p_ref: ref, p_visitor: visitor }).catch(() => {});
    return { ok: false, message: "We could not reach the payment service. You have not been charged. Try again in a minute." };
  }
}
const settle = async (order: string) => { const p = await paidFor(order); return p && svc<OrderState>("settle_gift_order", { p_provider_order: order, p_payment: p.id, p_amount: p.amount, p_currency: p.currency }); };
/** The payment window has closed. Whatever the browser believes, Cashfree itself is asked: a few times if it says "paid", once if not. */
export async function finishGift(ref: string, paid: boolean): Promise<OrderState | null> {
  if (!(await underLimit(`finish:${await ipHash()}`, 300, 3600))) return null;
  const o = await svc<(OrderState & { order: string | null }) | null>("gift_order_status", { p_ref: String(ref).slice(0, 12) });
  if (!o) return null;
  if (o.status !== "created" || !o.order) return { ...o, order: undefined } as OrderState;
  // Taking the money can trail the payment by a moment.
  for (let i = 0, n = paid === true ? 5 : 1; i < n; i++) { if (i) await new Promise((r) => setTimeout(r, 900)); try { const done = await settle(o.order); if (done) return done.ok ? done : null; } catch (e) { await logError("cashfree-finish", e); } }
  return { ok: true, ref: o.ref, status: "created", name: o.name, gift: o.gift, amount: o.amount, serial: null, held: false, reported: o.reported };
}
export async function dropGift(ref: string) { await svc("release_gift_order", { p_ref: String(ref).slice(0, 12), p_visitor: await visitorHash() }).catch(() => {}); }
/** "My gift didn't arrive": puts it in front of an admin, and says plainly what we know. */
export async function reportGift(_: FormState, form: FormData): Promise<FormState> {
  if (!(await underLimit(`gift-help:${await ipHash()}`, 20, 3600))) return { ok: false, message: "That is a lot of tries. Wait an hour, or write to us." };
  const ref = clean(form.get("ref"), 40).replace(/\s/g, ""), o = ref && await svc<OrderState & { code?: string }>("report_gift_order", { p_ref: ref, p_note: clean(form.get("note"), 300, true) }).catch(() => null);
  if (!o || !o.ok) return { ok: false, message: "We do not know that reference. It starts with MW. You can also use the payment ID from Cashfree." };
  if (o.status === "delivered") return { ok: true, message: `Good news: ${o.gift} was delivered${o.name ? ` to ${o.name}` : ""}${o.serial ? `, and is No. ${o.serial}` : ""}.` };
  return { ok: true, message: o.status === "paid" ? `We have your payment for ${o.gift}, and it is on our list. We will deliver it within 48 hours. Keep the reference ${o.ref}.` : `It is on our list. We will check your payment with Cashfree and, if it went through, deliver ${o.gift} within 48 hours. Keep the reference ${o.ref}.` };
}
