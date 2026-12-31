import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { Settings } from "../types";
import { env } from "./env";
// Card and UPI details are typed into Cashfree's own window and never reach this server.
const id = () => process.env.CASHFREE_APP_ID ?? "", secret = () => process.env.CASHFREE_SECRET_KEY ?? "";
/** Only a stand-in on this same computer may replace Cashfree, for development and tests. */
const local = () => (/^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.CASHFREE_LOCAL ?? "") ? process.env.CASHFREE_LOCAL! : null);
export const live = () => process.env.CASHFREE_ENV === "production";
export const checkoutScript = () => (local() ? `${local()}cashfree.js` : "https://sdk.cashfree.com/js/v3/cashfree.js");
export const checkoutMode = () => (live() ? "production" : "sandbox");
const onThisComputer = () => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(env.siteUrl);
/** Why gifts cannot be sold, or null when they can. Test keys take pretend money, so they never sell on a public site. */
export const notReady = () => (!id() || !secret() ? "Needs Cashfree keys" : !live() && !onThisComputer() ? "Needs live Cashfree keys" : null);
/** A test account may pay with whichever keys are set, pretend money included. The database lets it buy only for itself. */
export const connected = () => !!id() && !!secret();
export const giftsOpen = (s: Settings) => s.gift_submissions_enabled && s.guest_submissions_enabled && !notReady();

async function call<T>(path: string, body?: unknown): Promise<T | null> {
  const base = local() ?? (live() ? "https://api.cashfree.com/" : "https://sandbox.cashfree.com/");
  const r = await fetch(`${base}pg/${path}`, { method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(12000), headers: { "x-api-version": "2025-01-01", "x-client-id": id(), "x-client-secret": secret(), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 404 && !body) return null;
  // The answer can repeat what was sent, so only Cashfree's own code is kept, never the buyer's number.
  if (!r.ok) { const e = (await r.json().catch(() => ({}))) as { code?: string; type?: string }; throw new Error(`Cashfree ${path.split("/")[0]} ${r.status} ${e.type ?? ""} ${e.code ?? ""}`); }
  return r.json() as Promise<T>;
}
/** Opens an order. Our reference is its id. The phone number goes to Cashfree, which requires one, and is not kept here. */
export async function createOrder(o: { ref: string; amount: number; phone: string; gift: string }) {
  const web = env.siteUrl.startsWith("https://");
  const r = await call<{ order_id: string; payment_session_id: string }>("orders", {
    order_id: o.ref, order_amount: o.amount / 100, order_currency: "INR", order_note: `Digital gift: ${o.gift}`.slice(0, 200),
    order_expiry_time: new Date(Date.now() + 17 * 60_000).toISOString(), // Cashfree allows no less than 15 minutes
    customer_details: { customer_id: o.ref, customer_phone: o.phone },
    order_meta: web ? { return_url: `${env.siteUrl}/gift-sent?ref=${o.ref}`, notify_url: `${env.siteUrl}/api/cashfree` } : undefined,
  });
  if (!r?.payment_session_id) throw new Error("Cashfree orders: no payment session");
  return { order: r.order_id, session: r.payment_session_id };
}
type Payment = { cf_payment_id: string | number; payment_status: string; is_captured?: boolean; order_amount: number; order_currency?: string; payment_currency: string };
/** The successful payment of an order, straight from Cashfree, or null when nothing has been paid. */
export async function paidFor(order: string) {
  const list = await call<Payment[]>(`orders/${encodeURIComponent(order)}/payments`), p = list?.find((x) => x.payment_status === "SUCCESS" && x.is_captured !== false);
  return p ? { id: String(p.cf_payment_id), amount: Math.round(Number(p.order_amount) * 100), currency: p.order_currency ?? p.payment_currency } : null;
}
export function signedWebhook(raw: string, time: string, sig: string) {
  if (!secret() || !time || !sig) return false;
  const a = Buffer.from(createHmac("sha256", secret()).update(time + raw).digest("base64")), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
/** Short enough to read out, too long to guess. No letters that look like numbers. */
export const newRef = () => "MW" + Array.from({ length: 8 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");
