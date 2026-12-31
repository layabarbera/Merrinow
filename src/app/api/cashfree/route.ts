import { paidFor, signedWebhook } from "@/lib/server/cashfree";
import { logError, svc } from "@/lib/server/supabase";
/** Cashfree tells us about money here, even when the buyer closed the tab. The message is only a nudge: whether an order is paid
 *  is always asked of Cashfree itself. The same message can arrive more than once, in any order. */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 200_000) return new Response(null, { status: 413 });
  const raw = await request.text();
  if (!signedWebhook(raw, request.headers.get("x-webhook-timestamp") ?? "", request.headers.get("x-webhook-signature") ?? "")) return new Response("Bad signature", { status: 401 });
  const e = JSON.parse(raw) as { type?: string; data?: { order?: { order_id?: string } } }, order = e.data?.order?.order_id;
  if (e.type === "PAYMENT_SUCCESS_WEBHOOK" && order && /^MW[A-Z0-9]{8}$/.test(order)) {
    try { const p = await paidFor(order); if (p) await svc("settle_gift_order", { p_provider_order: order, p_payment: p.id, p_amount: p.amount, p_currency: p.currency }); }
    catch (x) { await logError("cashfree-webhook", x); return new Response("Try again", { status: 503 }); }
  }
  return Response.json({ ok: true });
}
