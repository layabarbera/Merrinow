import "server-only";
import { cache } from "react";
import { svc } from "@/lib/server/supabase";
export type Overview = Record<string, number> & { recent_errors: { source: string; message: string; created_at: string }[] };
export type Order = { id: string; ref: string; status: "created" | "paid" | "delivered"; amount: number; gift: string; recipient: string | null; username: string | null; sender: string | null; provider_payment_id: string | null; created_at: string; paid_at: string | null; delivered_at: string | null; reported_at: string | null; report_note: string | null; serial: number | null; due: string | null };
export type Orders = { totals: { income: number; today: number; sold: number; waiting: number }; list: Order[] };
/** Shared by the menu's counts and the overview, so one page load asks once. */
export const overview = cache(async (admin: string) => { const [o, sales] = await Promise.all([svc<Overview>("admin_overview", { p_admin: admin }), svc<Orders>("admin_orders", { p_admin: admin, p_filter: "sold" })]); return { o, sales }; });
