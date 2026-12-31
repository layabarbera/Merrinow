import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { env } from "./env";

/** The app has no browser Supabase client, so session cookies stay out of JavaScript's reach. */
export const sessionCookieOptions = {
  httpOnly: true, sameSite: "lax" as const, path: "/",
  secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP_COOKIES,
  maxAge: 60 * 60 * 24 * 30,
};

const plain = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
export const serviceClient = () => createClient(env.supabaseUrl, env.secretKey, plain);
/** Used to check a password without touching the visitor's own session. */
export const anonClient = () => createClient(env.supabaseUrl, env.publishableKey, plain);

export const sessionClient = cache(async () => {
  const jar = await cookies();
  return createServerClient(env.supabaseUrl, env.publishableKey, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try { for (const { name, value, options } of list) jar.set(name, value, { ...options, ...sessionCookieOptions, maxAge: options.maxAge ?? sessionCookieOptions.maxAge }); }
        catch { /* Server Components cannot write cookies; proxy.ts refreshes the session. */ }
      },
    },
  });
});

type Args = Record<string, unknown>;

export async function logError(source: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${source}]`, message);
  try { await serviceClient().rpc("log_error", { p_source: source, p_message: message }); } catch { /* already logged above */ }
}

/** These only read, so when the connection drops before an answer it is safe to ask again. Nothing that writes is ever repeated. */
const READS = new Set(["get_settings", "home_data", "list_birthdays", "first_birthdays", "calendar_counts", "list_gifts", "gifts_for", "list_templates", "get_birthday_page", "get_shared_item", "gift_order_status", "search_people", "viewer"]);

/** Calls a service-only database function. */
export async function svc<T>(fn: string, args: Args = {}): Promise<T> {
  let { data, error } = await serviceClient().rpc(fn, args);
  for (let i = 0; i < 2 && error && READS.has(fn) && /fetch failed/i.test(error.message); i++) {
    await new Promise((r) => setTimeout(r, 80 * (i + 1) + Math.random() * 120));
    ({ data, error } = await serviceClient().rpc(fn, args));
  }
  if (error) { await logError(`rpc:${fn}`, error.message); throw new Error("Something went wrong on our side."); }
  return data as T;
}

/** Calls an owner function as the signed-in user, so row level security applies. */
export async function own<T>(fn: string, args: Args = {}): Promise<T> {
  const { data, error } = await (await sessionClient()).rpc(fn, args);
  if (error) { await logError(`rpc:${fn}`, error.message); throw new Error("Something went wrong on our side."); }
  return data as T;
}
