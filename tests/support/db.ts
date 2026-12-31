import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** In-process Postgres with the parts of Supabase our migrations touch, then the real migrations. */
export async function createDb() {
  const db = await PGlite.create({ extensions: { pg_trgm } });
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, encrypted_password text, banned_until timestamptz, created_at timestamptz default now());
    create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant usage on schema public to anon, authenticated, service_role;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    -- Same default privileges the hosted project reports.
    alter default privileges in schema public revoke execute on functions from public;
  `);
  const dir = join(process.cwd(), "supabase/migrations");
  for (const f of readdirSync(dir).sort()) {
    try { await db.exec(readFileSync(join(dir, f), "utf8")); }
    catch (e) { throw new Error(`${f}: ${(e as Error).message}`, { cause: e }); }
  }
  // Test-only clock. Production keeps private.app_now() = now().
  await db.exec(`
    create table private.test_clock (id boolean primary key default true, at timestamptz);
    insert into private.test_clock values (true, null);
    grant select on private.test_clock to authenticated, service_role;
    create or replace function private.app_now() returns timestamptz language sql stable set search_path = '' as $$
      select coalesce((select at from private.test_clock), pg_catalog.now()) $$;
  `);
  return db;
}

export type Db = Awaited<ReturnType<typeof createDb>>;
export const setClock = (db: Db, at: string | null) => db.query("update private.test_clock set at = $1", [at]);

/** Runs a statement the way PostgREST does: as a role, with JWT claims, in a transaction. */
export async function asRole<T = Record<string, unknown>>(db: Db, role: "anon" | "authenticated" | "service_role", uid: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, role })]);
    await tx.exec(`set local role ${role}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

export async function rpc(db: Db, role: "anon" | "authenticated" | "service_role", uid: string | null, fn: string, args: Record<string, unknown> = {}) {
  if (!/^[a-z_]+$/.test(fn)) throw new Error("bad function name");
  const keys = Object.keys(args);
  const params = keys.map((k) => {
    const v = args[k];
    return v !== null && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(v) : v;
  });
  const rows = await asRole<{ r: unknown }>(db, role, uid, `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as r`, params);
  return rows[0]?.r as any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

/** Bulk test profiles spread over the year, with a pile-up of about 5% on 10 March. */
export async function fill(db: Db, n: number) {
  await db.exec(`
    create temp table t as select gen_random_uuid() id, g, case when g % 20 = 0 then date '2000-03-10' else date '1998-01-01' + (g * 7) % 2500 end d from generate_series(1, ${Math.trunc(n)}) g;
    insert into auth.users (id, email) select id, id || '@load.invalid' from t;
    insert into public.profiles (id, username, display_name) select id, 'load_' || g, 'Test Person ' || g from t;
    insert into public.birthday_events (profile_id, birth_date, time_zone) select id, d, 'Asia/Kolkata' from t;
    insert into public.profile_preferences (profile_id, discoverable) select id, true from t;
    insert into public.instagram_consents (profile_id) select id from t;
    drop table t; analyze;`);
}

/** Buys a gift the way the site does: an order, then a confirmed payment. */
export async function buy(db: Db, g: { to: string; slug: string; name?: string; sender?: string | null; anonymous?: boolean; message?: string; visitor?: string; claim?: string | null; finish?: string; engraving?: string; pay?: boolean }) {
  const n = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(12, "7").slice(1, 9), id = (await db.query<{ id: string }>("select id from public.gift_catalog where slug = $1", [g.slug])).rows[0].id;
  const o = await rpc(db, "service_role", null, "create_gift_order", { p_ref: `MW${n}`, p_username: g.to, p_sender: g.sender ?? null, p_name: g.name ?? "Gia", p_anonymous: g.anonymous ?? false, p_message: g.message ?? "", p_visitor: g.visitor ?? "v1", p_claim: g.claim ?? null, p_gift: id, p_finish: g.finish ?? "", p_engraving: g.engraving ?? "" });
  if (!o.ok) return o;
  await rpc(db, "service_role", null, "attach_gift_order", { p_id: o.id, p_provider_order: `order_${n}` });
  if (g.pay === false) return { ...o, order: `order_${n}` };
  return { ...(await rpc(db, "service_role", null, "settle_gift_order", { p_provider_order: `order_${n}`, p_payment: `pay_${n}`, p_amount: o.amount, p_currency: "INR" })), id: o.id, order: `order_${n}` };
}
