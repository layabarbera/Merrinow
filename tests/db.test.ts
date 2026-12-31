import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { asRole, buy, createDb, rpc, setClock, type Db } from "./support/db";

let db: Db;
let alex: string, bea: string, cy: string, boss: string, teen: string;
const svc = (fn: string, args: Record<string, unknown> = {}) => rpc(db, "service_role", null, fn, args);
const own = (uid: string, fn: string, args: Record<string, unknown> = {}) => rpc(db, "authenticated", uid, fn, args);

async function join(username: string, birth: string, opts: { discoverable?: boolean; wishback?: boolean; tz?: string } = {}) {
  const id = randomUUID();
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@x.invalid`]);
  const r = await svc("register_profile", { p_user: id, p_username: username, p_name: username.toUpperCase(), p_birth: birth, p_alias: `${id}@x.invalid`, p_discoverable: opts.discoverable ?? true, p_wishback: opts.wishback ?? true, p_tz: opts.tz ?? "Asia/Kolkata" });
  if (!r.ok) throw Object.assign(new Error(r.code), { code: r.code });
  return id;
}
let n = 0;
const wish = (to: string, over: Record<string, unknown> = {}) =>
  svc("submit_item", { p_kind: "wish", p_username: to, p_sender: null, p_name: "Guest", p_anonymous: false, p_message: `hello ${++n}`, p_visitor: `v${n}`, p_claim: null, p_extra: {}, ...over });

const LIVE = "2027-03-10T10:00:00+05:30";
beforeAll(async () => {
  db = await createDb();
  await setClock(db, "2026-12-30T12:00:00Z");
  alex = await join("alex", "2000-03-10"); bea = await join("bea", "1999-06-01"); cy = await join("cyd", "2001-03-10", { discoverable: false });
  boss = await join("boss", "1990-01-01"); teen = await join("teeny", "2011-03-10");
  await db.query("insert into public.admin_memberships (profile_id) values ($1)", [boss]);
}, 60_000);
beforeEach(() => setClock(db, LIVE));

describe("accounts", () => {
  it("rejects duplicate, case-variant and reserved usernames", async () => {
    await expect(join("alex", "2000-01-01")).rejects.toMatchObject({ code: "username_taken" });
    await expect(join("ALEX", "2000-01-01")).rejects.toMatchObject({ code: "username_taken" });
    await expect(join("admin", "2000-01-01")).rejects.toMatchObject({ code: "username_reserved" });
    expect(await svc("username_status", { p_username: "AlEx" })).toBe("taken");
    await expect(db.query("insert into public.profiles (id, username, display_name) select id, 'Alex', 'x' from auth.users limit 1")).rejects.toThrow();
  });
  it("enforces the minimum age and real dates", async () => {
    await expect(join("kiddo", "2020-01-01")).rejects.toMatchObject({ code: "too_young" });
    await expect(join("future", "2030-01-01")).rejects.toMatchObject({ code: "bad_date" });
  });
  it("keeps username and birthday immutable", async () => {
    await expect(db.query("update public.profiles set username = 'new_alex' where id = $1", [alex])).rejects.toThrow(/username_immutable/);
    await expect(db.query("update public.birthday_events set birth_date = '2000-03-11' where profile_id = $1", [alex])).rejects.toThrow(/birthday_immutable/);
  });
  it("celebrates 29 February on 28 February 2027", async () => {
    const id = await join("leapy", "2004-02-29");
    const { rows } = await db.query<{ d: string }>("select effective_date::text d from public.birthday_events where profile_id = $1", [id]);
    expect(rows[0].d).toBe("2027-02-28");
  });
});

describe("time zones", () => {
  it("runs each birthday on its owner's own clock", async () => {
    await setClock(db, "2027-01-05T00:00:00Z");
    await join("tokyo_t", "2001-05-20", { tz: "Asia/Tokyo" }); await join("newyork_n", "2001-05-20", { tz: "America/New_York" });
    const at = async (when: string) => { await setClock(db, when); const [t, y] = [await wish("tokyo_t"), await wish("newyork_n")]; return [t.ok ? "open" : t.code, y.ok ? "open" : y.code]; };
    expect(await at("2027-05-19T14:59:59Z")).toEqual(["too_early", "too_early"]);
    expect(await at("2027-05-19T15:00:00Z")).toEqual(["open", "too_early"]);
    expect(await at("2027-05-20T04:00:00Z")).toEqual(["open", "open"]);          // New York is on summer time
    expect(await at("2027-05-20T15:00:00Z")).toEqual(["too_late", "open"]);
    expect(await at("2027-05-21T04:00:00Z")).toEqual(["too_late", "too_late"]);
  });
  it("lists someone whose day is under way elsewhere", async () => {
    await setClock(db, "2027-05-19T16:00:00Z"); // still the 19th in New York, already the 20th in Tokyo
    const names = async (p_live: boolean) => ((await svc("list_birthdays", { p_date: "2027-05-19", p_live })) as { username: string }[]).map((p) => p.username);
    expect(await names(true)).toEqual(["tokyo_t"]); expect(await names(false)).toEqual([]);
  });
  it.each(["UTC+100", "Foo/Bar", "", "+99", "EST5EDT4", "Etc/GMT+99"])("refuses the made-up zone %j", async (tz) => { await setClock(db, "2027-01-05T00:00:00Z"); await expect(join(`zone_${++n}`, "2001-05-20", { tz })).rejects.toThrow(); });
  it("does not let the owner move their day by changing zone", async () => {
    await setClock(db, "2027-01-05T00:00:00Z");
    await expect(asRole(db, "authenticated", alex, "update public.birthday_events set time_zone = 'Pacific/Auckland' where profile_id = $1", [alex])).rejects.toThrow();
  });
});

describe("birthday window", () => {
  it.each([
    ["one second before midnight IST", "2027-03-09T18:29:59Z", "too_early"],
    ["exactly midnight IST", "2027-03-09T18:30:00Z", null],
    ["last second of the day", "2027-03-10T18:29:59Z", null],
    ["next midnight IST", "2027-03-10T18:30:00Z", "too_late"],
    ["a year later", "2028-03-10T10:00:00+05:30", "too_late"],
  ])("%s", async (_l, at, code) => {
    await setClock(db, at);
    const r = await wish("alex");
    expect(r.ok ? null : r.code).toBe(code);
  });
  it("lets several people share a birthday", async () => {
    expect((await wish("alex")).ok).toBe(true);
    expect((await wish("cyd")).ok).toBe(true);
    const list = await svc("list_birthdays", { p_date: "2027-03-10" });
    expect(list.map((x: { username: string }) => x.username)).toEqual(["alex", "teeny"]); // cy opted out
  });
});

describe("submissions", () => {
  it("rejects empty, oversize, nameless, duplicate, self and unknown", async () => {
    expect((await wish("alex", { p_message: "   " })).code).toBe("invalid");
    expect((await wish("alex", { p_message: "x".repeat(501) })).code).toBe("invalid");
    expect((await wish("alex", { p_name: "" })).code).toBe("invalid");
    await wish("alex", { p_message: "Same", p_visitor: "dup" });
    expect((await wish("alex", { p_message: "same", p_visitor: "dup" })).code).toBe("duplicate");
    expect((await wish("alex", { p_sender: alex })).code).toBe("self");
    expect((await wish("nobody_here")).code).toBe("not_found");
    expect((await wish("alex", { p_kind: "money" })).code).toBe("invalid");
  });
  it("caps one visitor per recipient", async () => {
    for (let i = 0; i < 5; i++) expect((await wish("alex", { p_visitor: "spam" })).ok).toBe(true);
    expect((await wish("alex", { p_visitor: "spam" })).code).toBe("limit");
  });
  it("holds links for review and hides them from the owner", async () => {
    const r = await wish("alex", { p_message: "free stuff at http://spam.example" });
    expect(r.held).toBe(true);
    const mine = await own(alex, "my_items", { p_kind: "wish" });
    expect(mine.some((i: { id: string }) => i.id === r.id)).toBe(false);
  });
  it("never gives a gift without a payment", async () => {
    const [g] = (await db.query<{ id: string }>("select id from public.gift_catalog where slug = 'teddy-bear'")).rows;
    expect((await wish("alex", { p_kind: "gift", p_message: "", p_extra: { gift_id: g.id } })).code).toBe("gift_unavailable");
    await expect(db.query("update public.gift_catalog set is_paid = false where id = $1", [g.id])).rejects.toThrow(/always_paid/);
    await expect(db.query("update public.gift_catalog set price_minor = 0 where id = $1", [g.id])).rejects.toThrow(/always_paid/);
    await db.query("update public.gift_catalog set is_active = false where id = $1", [g.id]); expect((await buy(db, { to: "alex", slug: "teddy-bear" })).code).toBe("gift_unavailable");
    await db.query("update public.gift_catalog set is_active = true where id = $1", [g.id]);
  });
  it("counts a rate limit window", async () => {
    const hits = [];
    for (let i = 0; i < 4; i++) hits.push(await svc("hit_rate_limit", { p_bucket: "t", p_limit: 3, p_window: 3600 }));
    expect(hits).toEqual([true, true, true, false]);
  });
});

describe("privacy", () => {
  it("gives anon no table and no function", async () => {
    const { rows } = await db.query<{ t: string }>("select tablename t from pg_tables where schemaname = 'public'");
    for (const { t } of rows) await expect(asRole(db, "anon", null, `select * from public.${t} limit 1`), t).rejects.toThrow(/permission denied/);
    const fns = (await db.query<{ ok: boolean; f: string }>("select has_function_privilege('anon', p.oid, 'execute') ok, p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')")).rows;
    expect(fns.filter((f) => f.ok)).toEqual([]);
  });
  it("has RLS on every public table", async () => {
    const { rows } = await db.query("select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and relkind = 'r' and not relrowsecurity");
    expect(rows).toEqual([]);
  });
  it("limits signed-in users to the five owner functions", async () => {
    const { rows } = await db.query<{ f: string }>("select p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute') order by 1");
    expect(rows.map((r) => r.f)).toEqual(["my_gift_requests", "my_item_action", "my_items", "my_overview", "my_rename"]);
  });
  it("shows owners only their own collection, without tracking hashes", async () => {
    const r = await wish("alex");
    expect((await asRole(db, "authenticated", alex, "select id from public.wishes")).length).toBeGreaterThan(0);
    expect(await asRole(db, "authenticated", bea, "select id from public.wishes")).toEqual([]);
    expect(await own(bea, "my_item_action", { p_kind: "wish", p_id: r.id, p_action: "publish" })).toBe(false);
    expect(await own(bea, "my_item_action", { p_kind: "wish", p_id: r.id, p_action: "delete" })).toBe(false);
    await expect(asRole(db, "authenticated", alex, "select visitor_hash from public.wishes")).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "authenticated", alex, "update public.wishes set message = 'forged'")).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "authenticated", alex, "insert into public.wishes (recipient_id, message) values ($1, 'x')", [alex])).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "authenticated", alex, "insert into public.admin_memberships values ($1)", [alex])).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "authenticated", alex, "update public.profiles set status = 'active', is_featured = true")).rejects.toThrow(/permission denied/);
  });
  it("publishes only what the owner approves", async () => {
    const r = await wish("alex");
    const ids = async () => (await svc("get_birthday_page", { p_username: "alex" })).items.map((i: { id: string }) => i.id);
    expect(await ids()).not.toContain(r.id);
    expect(await svc("get_shared_item", { p_id: r.id })).toBeNull();
    await own(alex, "my_item_action", { p_kind: "wish", p_id: r.id, p_action: "publish" });
    expect(await ids()).toContain(r.id);
    await own(alex, "my_item_action", { p_kind: "wish", p_id: r.id, p_action: "hide" });
    expect(await ids()).not.toContain(r.id);
  });
  it("never returns a birth year publicly", async () => {
    const all = JSON.stringify([await svc("get_birthday_page", { p_username: "alex" }), await svc("search_people", { p_q: "a" }), await svc("home_data", { p_today: "2027-03-10" }), await svc("list_birthdays", { p_date: "2027-03-10" })]);
    expect(all).not.toMatch(/birth_date|2000-/);
  });
  it("puts the first ten who registered for a day on the homepage, in joining order", async () => {
    for (let i = 0; i < 12; i++) { const id = await join(`q${"zyxwvutsrqpo"[i]}_first`, "2000-09-09", { discoverable: i !== 1 }); await db.query("update public.profiles set created_at = $2 where id = $1", [id, new Date(Date.UTC(2026, 10, 1 + i)).toISOString()]); }
    await join("qa_dayafter", "2000-09-10");
    const got = (await svc("first_birthdays", { p_date: "2027-09-09" })) as { username: string }[];
    expect(got.map((x) => x.username[1]).join("")).toBe("zxwvutsrqp"); // "y" opted out of discovery, "o" was the twelfth
    expect(JSON.stringify(got)).not.toMatch(/birth_date|created_at|2000-/);
    await expect(rpc(db, "anon", null, "first_birthdays", { p_date: "2027-09-09" })).rejects.toThrow();
  });
  it("treats search wildcards as text", async () => {
    expect(await svc("search_people", { p_q: "%" })).toEqual([]);
  });
  it("cuts off suspended users at the database", async () => {
    await svc("admin_user_action", { p_admin: boss, p_user: alex, p_action: "suspend", p_reason: "test" });
    expect(await own(alex, "my_items", { p_kind: "wish" })).toEqual([]);
    expect(await own(alex, "my_rename", { p_name: "Evil" })).toBe(false);
    expect(await svc("get_birthday_page", { p_username: "alex" })).toBeNull();
    expect((await wish("bea", { p_sender: alex })).ok).toBe(false);
    await svc("admin_user_action", { p_admin: boss, p_user: alex, p_action: "unsuspend" });
    expect((await own(alex, "my_items", { p_kind: "wish" })).length).toBeGreaterThan(0);
  });
});

describe("wish back", () => {
  it("links a guest's wish after they join, and shows their birthday", async () => {
    await wish("alex", { p_claim: "claim-1", p_name: "Dee" });
    await setClock(db, LIVE);
    const dee = await join("dee", "2002-08-20");
    expect(await svc("claim_submissions", { p_user: dee, p_hashes: ["claim-1", "nope"] })).toBe(1);
    expect(await svc("claim_submissions", { p_user: bea, p_hashes: ["claim-1"] })).toBe(0); // single use
    const list = await svc("wish_back_list", { p_user: alex });
    expect(list.find((x: { username: string }) => x.username === "dee")).toMatchObject({ date: "2027-08-20", days: 163, wished_back: false });
    await setClock(db, "2027-08-20T09:00:00+05:30");
    await wish("dee", { p_sender: alex, p_name: "Alex" });
    expect((await svc("wish_back_list", { p_user: alex })).find((x: { username: string }) => x.username === "dee")).toMatchObject({ phase: "live", wished_back: true });
  });
  it("never links anonymous wishes", async () => {
    const r = await wish("alex", { p_sender: bea, p_anonymous: true, p_claim: "claim-2" });
    const { rows } = await db.query("select sender_profile_id, sender_name, claim_hash from public.wishes where id = $1", [r.id]);
    expect(rows[0]).toEqual({ sender_profile_id: null, sender_name: null, claim_hash: null });
  });
  it("respects people who switch it off", async () => {
    const eve = await join("eve", "2002-08-21", { wishback: false });
    await wish("alex", { p_sender: eve });
    expect((await svc("wish_back_list", { p_user: alex })).some((x: { username: string }) => x.username === "eve")).toBe(false);
  });
});

describe("instagram", () => {
  const prefs = (over = {}) => ({ page_public: true, discoverable: true, instagram_username: "alex.ig", instagram_reveal: true, promo_opt_in: true, ...over });
  it("hides the handle until the birthday and again after", async () => {
    await svc("save_preferences", { p_user: alex, p: prefs() });
    const handle = async (at: string) => { await setClock(db, at); return (await svc("get_birthday_page", { p_username: "alex" })).instagram; };
    expect(await handle("2027-03-09T18:29:59Z")).toBeNull();
    expect(await handle(LIVE)).toBe("alex.ig");
    expect(await handle("2027-03-11T10:00:00+05:30")).toBeNull();
    await svc("save_preferences", { p_user: alex, p: prefs({ instagram_keep_visible: true }) });
    expect(await handle("2027-03-11T10:00:00+05:30")).toBe("alex.ig");
  });
  it("queues only consenting adults, and withdrawal empties the queue", async () => {
    await svc("save_preferences", { p_user: teen, p: prefs({ instagram_username: "teen.ig" }) });
    expect(await svc("admin_instagram_generate", { p_admin: boss, p_date: "2027-03-10" })).toBe(1);
    const q = await svc("admin_instagram", { p_admin: boss, p_date: "2027-03-10" });
    expect(q.jobs.map((j: { username: string }) => j.username)).toEqual(["alex"]);
    await svc("save_preferences", { p_user: alex, p: prefs({ promo_opt_in: false }) });
    expect((await svc("admin_instagram", { p_admin: boss, p_date: "2027-03-10" })).jobs).toEqual([]);
    expect((await svc("admin_instagram_update", { p_admin: boss, p_id: q.jobs[0].id, p_status: "published", p_caption: null, p_url: null, p_error: null })).code).toBe("no_consent");
  });
});

describe("paid gifts", () => {
  const give = (to: string, slug: string, extra: Partial<Parameters<typeof buy>[1]> = {}) => buy(db, { to, slug, visitor: `g${++n}`, ...extra });
  const settle = (o: { order: string }, over = {}) => svc("settle_gift_order", { p_provider_order: o.order, p_payment: `pay_${o.order}`, p_amount: 900, p_currency: "INR", ...over });
  const gifts = async (id = alex) => (await own(id, "my_items", { p_kind: "gift", p_limit: 100 })) as { id: string; gift: { rarity: string; given: Record<string, unknown> } }[];
  const status = async (ref: string) => (await svc("gift_order_status", { p_ref: ref })).status;
  it("lets a test account buy for itself on any day, and nobody else", async () => {
    const id = await join("test_buyer", "2000-06-15"); await db.query("update public.platform_settings set gift_submissions_enabled = false");
    try {
      const self = { sender: id, pay: false }; expect((await give("test_buyer", "midnight-watch", self)).ok).toBe(false);
      await db.query("insert into public.test_accounts values ($1)", [id]); expect((await svc("viewer", { p_user: id })).is_test).toBe(true); expect((await svc("viewer", { p_user: alex })).is_test).toBe(false);
      const made = async () => (await db.query<{ minted: number }>("select minted from public.gift_catalog where slug = 'midnight-watch'")).rows[0].minted, was = await made(), money = (await svc("admin_orders", { p_admin: boss })).totals;
      const o = await give("test_buyer", "midnight-watch", self); expect(o.ok).toBe(true); expect((await settle(o, { p_amount: 9900 })).status).toBe("delivered"); expect((await gifts(id)).length).toBe(1);
      expect(await made()).toBe(was); expect((await svc("admin_orders", { p_admin: boss })).totals).toEqual(money); expect((await svc("collection_of", { p_user: id })).friends).toBe(0);
      for (const extra of [{ sender: null }, { sender: alex }]) expect((await give("test_buyer", "teddy-bear", { ...extra, pay: false })).code).toBe("paused");
      expect((await give("alex", "teddy-bear", self)).code).toBe("paused");
    } finally { await db.query("update public.platform_settings set gift_submissions_enabled = true"); await db.query("delete from auth.users where id = $1", [id]); }
  });
  it("delivers once a payment is confirmed, and only once however often we are told", async () => {
    const before = (await gifts()).length, o = await give("alex", "teddy-bear", { pay: false }); expect(o).toMatchObject({ ok: true, amount: 900, status: "created" }); expect((await gifts()).length).toBe(before);
    const all = await Promise.all([settle(o), settle(o), settle(o)]); expect(all.every((x) => x.status === "delivered")).toBe(true); expect((await gifts()).length).toBe(before + 1);
    expect((await db.query<{ parcel: unknown }>("select parcel from public.gift_orders where ref = $1", [o.ref])).rows[0].parcel).toEqual({});
  });
  it("does not deliver for the wrong amount, the wrong currency or an unknown order", async () => {
    const o = await give("alex", "teddy-bear", { pay: false }); expect((await settle(o, { p_amount: 100 })).code).toBe("amount"); expect((await settle(o, { p_currency: "USD" })).code).toBe("amount"); expect(await status(o.ref)).toBe("created"); expect((await settle({ order: "order_nope" })).code).toBe("not_found");
  });
  it("honours a payment that is confirmed after midnight", async () => {
    const o = await give("alex", "teddy-bear", { pay: false }); await setClock(db, "2027-03-11T00:05:00+05:30"); expect((await settle(o)).status).toBe("delivered"); expect((await give("alex", "teddy-bear")).code).toBe("too_late");
  });
  it("checks everything before money moves", async () => {
    expect((await give("alex", "teddy-bear", { message: "see www.spam.example" })).code).toBe("words"); expect((await give("alex", "teddy-bear", { sender: alex })).code).toBe("self"); expect((await give("bea", "teddy-bear")).code).toBe("too_early");
    expect((await give("alex", "teddy-bear", { name: " " })).code).toBe("invalid"); expect((await give("alex", "birthstone", { engraving: "x".repeat(25) })).code).toBe("invalid");
    await db.query("update public.platform_settings set gift_submissions_enabled = false"); expect((await give("alex", "teddy-bear")).code).toBe("paused"); await db.query("update public.platform_settings set gift_submissions_enabled = true");
  });
  it("keeps a failed delivery waiting for an admin, who delivers it once, even after the birthday", async () => {
    const o = await give("alex", "side-you", { pay: false }); await db.query("update public.gift_catalog set edition_size = minted where slug = 'side-you' and minted > 0"); await db.query("update public.gift_catalog set minted = 1, edition_size = 1 where slug = 'side-you'");
    expect((await settle(o, { p_amount: 2900 })).status).toBe("paid"); expect((await settle(o, { p_amount: 2900 })).status).toBe("paid"); // told again: still no automatic retry
    expect(await svc("report_gift_order", { p_ref: ` ${o.ref.toLowerCase()} `, p_note: "Where is it?" })).toMatchObject({ ok: true, status: "paid", reported: true }); expect(await svc("report_gift_order", { p_ref: `pay_${o.order}`, p_note: "" })).toMatchObject({ ok: true }); expect((await svc("report_gift_order", { p_ref: "MWAAAAAAAA", p_note: "" })).code).toBe("not_found");
    const row = (await svc("admin_orders", { p_admin: boss })).list.find((x: { ref: string }) => x.ref === o.ref); expect(row).toMatchObject({ status: "paid", report_note: "Where is it?", amount: 2900 });
    await setClock(db, "2027-03-12T10:00:00+05:30"); expect((await svc("admin_deliver_order", { p_admin: boss, p_id: row.id })).code).toBe("gift_gone"); await db.query("update public.gift_catalog set edition_size = null, minted = 0 where slug = 'side-you'").catch(() => {}); await db.query("update public.gift_catalog set edition_size = 100000, minted = 0 where slug = 'side-you'");
    const at0 = (await gifts()).length; expect((await svc("admin_deliver_order", { p_admin: boss, p_id: row.id })).ok).toBe(true); expect((await svc("admin_deliver_order", { p_admin: boss, p_id: row.id })).ok).toBe(true); expect((await gifts()).length).toBe(at0 + 1);
    expect((await db.query("select 1 from public.admin_audit_logs where action = 'order.delivered' and target_id = $1", [o.ref])).rows).toHaveLength(1);
  });
  it("will not deliver an unpaid order, reported or not", async () => {
    const o = await give("alex", "teddy-bear", { pay: false }); expect(await svc("report_gift_order", { p_ref: o.ref, p_note: "paid!" })).toMatchObject({ status: "created" }); expect((await svc("admin_deliver_order", { p_admin: boss, p_id: o.id })).code).toBe("not_paid");
  });
  it("numbers rare gifts and lets a person get as many as friends send", async () => {
    const first = await give("alex", "side-you", { finish: "cherry", engraving: "  For   Alex " }), at = first.serial as number; expect(first.status).toBe("delivered");
    expect((await give("alex", "side-you", { visitor: "same" })).serial).toBe(at + 1); expect((await give("alex", "side-you", { visitor: "same" })).serial).toBe(at + 2); expect((await give("cyd", "side-you")).serial).toBe(at + 3);
    const mine = (await gifts()).find((x) => x.gift.given.serial === at)!; expect(mine.gift).toMatchObject({ rarity: "rare", given: { finish: "cherry", engraving: "For Alex", date: "2027-03-10" } });
    await own(alex, "my_item_action", { p_kind: "gift", p_id: mine.id, p_action: "delete" }); expect((await give("alex", "side-you")).serial).toBe(at + 4); // a number is never used twice
  });
  it("ignores made-up finishes and keeps anonymous buyers anonymous", async () => {
    await give("cyd", "birthstone", { finish: "diamond", anonymous: true, name: "Secret", sender: bea }); const r = (await db.query<Record<string, unknown>>("select finish, sender_name, sender_profile_id, claim_hash from public.gift_receipts where recipient_id = $1 order by created_at desc, serial desc limit 1", [cy])).rows[0]; expect(r).toEqual({ finish: "gold", sender_name: null, sender_profile_id: null, claim_hash: null });
  });
  it("never promises more than the edition, holds a copy while someone pays, and lets it go after", async () => {
    await db.query("update public.gift_catalog set edition_size = minted + 1 where slug = 'midnight-watch'");
    const got = await Promise.all(["alex", "cyd", "teeny"].map((u) => give(u, "midnight-watch", { pay: false }))), won = got.find((x) => x.ok); expect(got.filter((x) => x.ok)).toHaveLength(1); expect(got.filter((x) => x.code === "gift_gone")).toHaveLength(2);
    expect((await svc("gifts_for", { p_username: "alex" })).find((g: { slug: string }) => g.slug === "midnight-watch").state).toBe("gone");
    await setClock(db, "2027-03-10T10:13:00+05:30"); const next = await give("alex", "midnight-watch", { pay: false }); expect(next.ok).toBe(true);
    expect((await settle(won, { p_amount: 9900 })).status).toBe("delivered"); expect((await settle(next, { p_amount: 9900 })).status).toBe("paid"); // both paid, one copy: the second waits for a person
    await db.query("update public.gift_catalog set edition_size = 1000 where slug = 'midnight-watch'");
  });
  it("sells the 1 January item only to people born that day, only that day, and keeps it secret before", async () => {
    const has = async () => (await svc("list_gifts")).some((g: { slug: string }) => g.slug === "first-light");
    expect((await give("alex", "first-light")).code).toBe("gift_unavailable");
    expect((await svc("gifts_for", { p_username: "alex" })).some((g: { slug: string }) => g.slug === "first-light")).toBe(false);
    await setClock(db, "2026-12-31T09:59:00Z"); expect(await has()).toBe(false); expect((await svc("home_data", { p_today: "2026-12-31" })).next_drop).toBe("2027-01-01");
    expect(await svc("gifts_for", { p_username: "boss" })).toEqual([]); expect((await give("boss", "first-light")).code).toBe("too_early");
    await setClock(db, "2026-12-31T10:00:00Z"); expect(await has()).toBe(true); // 1 January has begun on Kiritimati
    await setClock(db, "2027-01-01T00:00:00+05:30"); expect(await give("boss", "first-light", { engraving: "Hello, 2027" })).toMatchObject({ ok: true, serial: 1, amount: 4900 }); expect(await give("boss", "first-light")).toMatchObject({ ok: true, serial: 2 });
    await setClock(db, "2027-01-02T00:00:00+05:30"); expect((await give("boss", "first-light")).code).toBe("too_late");
  });
  it("lets nobody but the server see or touch orders", async () => {
    for (const r of ["anon", "authenticated"] as const) await expect(asRole(db, r, alex, "select * from public.gift_orders")).rejects.toThrow(/permission denied/);
    await expect(rpc(db, "authenticated", alex, "settle_gift_order", { p_provider_order: "x", p_payment: "y", p_amount: 1, p_currency: "INR" })).rejects.toThrow(/permission denied/);
  });
});

describe("year-end surprise", () => {
  it("counts each friend once, whatever they sent or paid", async () => {
    const friends = async () => (await svc("collection_of", { p_user: alex })).friends as number, at0 = await friends();
    await wish("alex", { p_visitor: "y1" }); expect(await friends()).toBe(at0 + 1); await buy(db, { to: "alex", slug: "midnight-watch", visitor: "y1" }); await buy(db, { to: "alex", slug: "teddy-bear", visitor: "y1" }); expect(await friends()).toBe(at0 + 1);
    const w = await wish("alex", { p_visitor: "y2" }); expect(await friends()).toBe(at0 + 2); await db.query("update public.wishes set status = 'removed' where id = $1", [w.id]); expect(await friends()).toBe(at0 + 1);
  });
  it("has at most 50 winners, chosen only after the year has ended everywhere, and tells only them", async () => {
    const pick = (p_users: string[], p_note = "Write to us to claim it.") => svc("admin_pick_winners", { p_admin: boss, p_users, p_note }), of = (u: string) => svc("collection_of", { p_user: u });
    await setClock(db, "2026-12-30T12:00:00Z"); const crowd: string[] = []; for (let i = 0; i < 50; i++) crowd.push(await join(`crowd_${i}`, "2000-07-07"));
    await setClock(db, "2028-01-01T11:59:00Z"); expect((await pick([alex])).code).toBe("year_open");
    await setClock(db, "2028-01-01T12:00:00Z"); expect((await pick([alex], "short")).code).toBe("invalid"); expect((await pick([boss])).code).toBe("invalid"); expect((await pick([])).code).toBe("invalid");
    expect((await pick([alex])).ok).toBe(true); expect(await of(alex)).toMatchObject({ winner: "Write to us to claim it.", decided: false }); expect(await of(bea)).toMatchObject({ winner: null, decided: false });
    expect((await pick(crowd)).code).toBe("too_many"); expect((await pick(crowd.slice(1))).ok).toBe(true); expect(await of(bea)).toMatchObject({ winner: null, decided: true }); expect((await pick([bea])).code).toBe("too_many");
    expect((await svc("admin_drop_winner", { p_admin: boss, p_user: alex })).ok).toBe(true); expect((await pick([bea])).ok).toBe(true);
    await expect(asRole(db, "authenticated", alex, "select * from public.year_winners")).rejects.toThrow(/permission denied/);
    await db.query("delete from public.year_winners"); await db.query("delete from auth.users where id = any($1)", [crowd]); await setClock(db, LIVE);
  });
});

describe("physical gift requests", () => {
  it("is adults only, approval based and revocable", async () => {
    const ask = (to: string, t: string) => svc("create_gift_request", { p_username: to, p_name: "Gia", p_contact: "@gia", p_reason: "a book", p_token: t, p_visitor: t });
    expect((await ask("alex", "t0")).code).toBe("not_found"); // off by default
    await svc("save_preferences", { p_user: teen, p: { page_public: true, gift_requests_enabled: true } });
    expect((await ask("teeny", "t1")).code).toBe("not_found");
    await svc("save_preferences", { p_user: alex, p: { page_public: true, discoverable: true, gift_requests_enabled: true } });
    expect((await ask("alex", "t2")).ok).toBe(true);
    const [req] = await own(alex, "my_gift_requests");
    expect(req.contact).toBeNull();
    expect(await own(bea, "my_gift_requests")).toEqual([]);
    expect(await svc("decide_gift_request", { p_user: bea, p_id: req.id, p_action: "approve" })).toBe(false);
    expect(await svc("decide_gift_request", { p_user: alex, p_id: req.id, p_action: "approve" })).toBe(true);
    expect((await own(alex, "my_gift_requests"))[0].contact).toBe("@gia");
    expect((await svc("gift_request_status", { p_token: "t2" })).status).toBe("approved");
    await svc("decide_gift_request", { p_user: alex, p_id: req.id, p_action: "revoke" });
    expect((await own(alex, "my_gift_requests"))[0].contact).toBeNull();
  });
});

describe("administration", () => {
  it("rejects non-admins from every admin function", async () => {
    const calls: [string, Record<string, unknown>][] = [["admin_overview", {}], ["admin_users", {}], ["admin_calendar", {}], ["admin_moderation", {}], ["admin_gifts", {}], ["admin_analytics", {}], ["admin_audit", {}],
      ["admin_user_action", { p_user: bea, p_action: "suspend" }], ["admin_correct_birthday", { p_user: alex, p_date: "2000-01-01", p_reason: "because" }], ["admin_moderate", { p_kind: "wish", p_id: randomUUID(), p_action: "remove" }],
      ["admin_gift_save", { p: {} }], ["admin_category_save", { p_id: null, p_name: "x", p_order: 1 }], ["admin_instagram", { p_date: "2027-03-10" }], ["admin_instagram_generate", { p_date: "2027-03-10" }],
      ["admin_instagram_update", { p_id: randomUUID(), p_status: "approved", p_caption: null, p_url: null, p_error: null }], ["admin_settings_save", { p: {} }], ["admin_collections", {}], ["admin_pick_winners", { p_users: [bea], p_note: "You won something" }], ["admin_drop_winner", { p_user: bea }], ["admin_orders", {}], ["admin_order_provider", { p_id: randomUUID() }], ["admin_deliver_order", { p_id: randomUUID() }]];
    const { rows } = await db.query<{ f: string }>("select proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and proname like 'admin_%'");
    expect(calls.map((c) => c[0]).sort()).toEqual(rows.map((r) => r.f).sort());
    for (const [fn, a] of calls) await expect(svc(fn, { p_admin: alex, ...a }), fn).rejects.toThrow(/not_admin/);
  });
  it("corrects a birthday only with a reason, and audits it", async () => {
    expect((await svc("admin_correct_birthday", { p_admin: boss, p_user: cy, p_date: "2001-04-02", p_reason: "" })).code).toBe("reason_required");
    expect((await svc("admin_correct_birthday", { p_admin: boss, p_user: cy, p_date: "2001-04-02", p_reason: "typo at signup" })).ok).toBe(true);
    const log = await svc("admin_audit", { p_admin: boss });
    expect(log[0]).toMatchObject({ action: "user.birthday_corrected", admin_username: "boss", target_id: cy });
    await expect(asRole(db, "service_role", null, "delete from public.admin_audit_logs")).rejects.toThrow(/permission denied/);
  });
  it("removes reported content, blocks the sender and records it", async () => {
    const r = await wish("alex", { p_visitor: "abuser" });
    expect((await svc("submit_report", { p_kind: "wish", p_target: r.id, p_reporter: bea, p_visitor: "b", p_reason: "spam", p_details: "" })).code).toBe("not_found"); // private item
    expect((await svc("submit_report", { p_kind: "wish", p_target: r.id, p_reporter: alex, p_visitor: "a", p_reason: "harassment", p_details: "" })).ok).toBe(true);
    expect((await svc("admin_moderation", { p_admin: boss })).items.map((i: { id: string }) => i.id)).toContain(r.id);
    await svc("admin_moderate", { p_admin: boss, p_kind: "wish", p_id: r.id, p_action: "remove", p_reason: "abuse", p_block: true });
    expect(await asRole(db, "authenticated", alex, "select id from public.wishes where id = $1", [r.id])).toEqual([]);
    expect((await wish("alex", { p_visitor: "abuser" })).code).toBe("blocked");
  });
  it("features only people who opted in", async () => {
    expect((await svc("admin_user_action", { p_admin: boss, p_user: bea, p_action: "feature" })).code).toBe("no_opt_in");
  });
  it("saves settings, gifts and analytics", async () => {
    const s = await svc("get_settings");
    expect((await svc("admin_settings_save", { p_admin: boss, p: { ...s, guest_submissions_enabled: false } })).ok).toBe(true);
    expect((await wish("alex")).code).toBe("paused");
    await svc("admin_settings_save", { p_admin: boss, p: { ...s, blocked_terms: ["blorp"] } });
    expect((await wish("alex", { p_message: "you BLORP" })).held).toBe(true);
    const cat = (await svc("admin_gifts", { p_admin: boss })).categories[0].id;
    expect((await svc("admin_gift_save", { p_admin: boss, p: { slug: "mega", name: "Mega", category_id: cat, scene: "cake" } })).ok).toBe(true);
    expect((await svc("admin_gift_save", { p_admin: boss, p: { slug: "bad", name: "Bad", category_id: cat, scene: "cash" } })).code).toBe("invalid");
    expect((await svc("admin_analytics", { p_admin: boss, p_days: 30 })).days).toHaveLength(30);
    expect((await svc("admin_overview", { p_admin: boss })).users).toBeGreaterThan(4);
  });
});

describe("deletion", () => {
  it("removes everything received and unlinks what was sent", async () => {
    const sent = await wish("alex", { p_sender: bea, p_name: "Bea" });
    await db.query("delete from auth.users where id = $1", [bea]);
    const { rows } = await db.query("select sender_profile_id from public.wishes where id = $1", [sent.id]);
    expect(rows[0]).toEqual({ sender_profile_id: null });
    expect(await svc("login_alias", { p_username: "bea" })).toBeNull();
  });
  it("has no money, balance or transfer column anywhere", async () => {
    const { rows } = await db.query("select table_name, column_name from information_schema.columns where table_schema = 'public' and column_name ~ '(balance|cash|withdrawal|currency|payout|transfer)'");
    expect(rows).toEqual([]);
  });
});
