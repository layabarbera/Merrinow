/**
 * Local stand-in for the Supabase HTTP APIs this app uses (Auth, RPC, Storage upload), backed by
 * in-process Postgres running the real migrations. For development and end-to-end tests only.
 *   npx tsx tests/support/server.ts [--demo]
 */
import { createServer } from "node:http";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { buy, createDb, fill, rpc, setClock } from "./db";

const PORT = Number(process.env.LOCAL_SUPABASE_PORT ?? 54999);
const SECRET_KEY = "sb_secret_local_only", KEY = new TextEncoder().encode("local-only-signing-key-not-for-production");
const hash = (p: string, salt = randomBytes(8).toString("hex")) => `${salt}:${scryptSync(p, salt, 32).toString("hex")}`;
const matches = (p: string, h: string) => timingSafeEqual(Buffer.from(hash(p, h.split(":")[0])), Buffer.from(h));

/** Stands in for Cashfree's window on this computer. It says so, and no money exists here. */
const TILL = `window.Cashfree = function () { return { checkout: function (o) { return new Promise(function (done) {
  var d = document.createElement("dialog"), id = o.paymentSessionId; d.setAttribute("aria-label", "Test payment"); d.style.cssText = "margin:auto;padding:28px;border:0;border-radius:20px;max-width:360px;font:18px/1.4 sans-serif;color:#111;background:#fff";
  d.innerHTML = "<h2 style='font:700 24px sans-serif;margin:0 0 8px'>Test payment</h2><p>This is a stand-in for Cashfree on this computer. No money moves.</p><p style='font-weight:700;font-size:28px;margin:12px 0'>\\u20b9" + id.split("_")[2] + "</p>";
  function b(t, f) { var x = document.createElement("button"); x.textContent = t; x.style.cssText = "display:block;width:100%;margin-top:10px;padding:12px;border-radius:10px;border:1px solid #888;background:#eee;color:#111;font-weight:700"; x.onclick = f; d.appendChild(x); }
  function pay(as, then) { return fetch("BASE/cashfree/pay", { method: "POST", body: JSON.stringify({ order: id.split("_")[1], as: as }) }).then(function () { d.remove(); done(then); }); }
  b("Pay", function () { pay("SUCCESS", { paymentDetails: { paymentMessage: "Payment finished. Check status." } }); }); b("Pay, but confirm late", function () { pay("PENDING", { paymentDetails: {} }); }); b("Pay, then close the window", function () { pay("SUCCESS", { error: { message: "closed" } }); }); b("Close without paying", function () { d.remove(); done({ error: { message: "closed" } }); });
  document.body.appendChild(d); d.showModal(); }); } }; };`.replace("BASE", `http://127.0.0.1:${PORT}`);

async function main() {
  const db = await createDb();
  const refresh = new Map<string, string>(); // refresh token -> session id
  const orders = new Map<string, { amount: number; payments: { cf_payment_id: string; payment_status: string }[] }>(); // the pretend Cashfree
  const files = new Map<string, { type: string; body: Buffer }>();
  type U = { id: string; email: string; encrypted_password: string; banned_until: string | null; created_at: string };
  const userBy = async (col: "id" | "email", v: string) => (await db.query<U>(`select * from auth.users where ${col} = $1`, [v])).rows[0];
  const view = (u: U) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, created_at: u.created_at, identities: [] });
  const banned = (u: U) => !!u.banned_until && new Date(u.banned_until) > new Date();
  async function issue(u: U, sid?: string) {
    sid ??= (await db.query<{ id: string }>("insert into auth.sessions (user_id) values ($1) returning id", [u.id])).rows[0].id;
    const exp = Math.floor(Date.now() / 1000) + 3600, rt = randomUUID();
    refresh.set(rt, sid);
    const token = await new SignJWT({ role: "authenticated", session_id: sid, email: u.email }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setSubject(u.id).setAudience("authenticated").setIssuedAt().setExpirationTime(exp).sign(KEY);
    return { access_token: token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: rt, user: view(u) };
  }
  async function create(b: { id?: string; email: string; password: string }) {
    if (await userBy("email", b.email)) return null;
    const id = b.id ?? randomUUID();
    await db.query("insert into auth.users (id, email, encrypted_password) values ($1, $2, $3)", [id, b.email, hash(b.password)]);
    return userBy("id", id);
  }

  createServer(async (req, res) => {
    const send = (code: number, body?: unknown) => { res.writeHead(code, { "content-type": "application/json" }); res.end(body === undefined ? "" : JSON.stringify(body)); };
    try {
      const url = new URL(req.url!, `http://x`), path = url.pathname;
      const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer);
      const raw = Buffer.concat(chunks);
      const json = () => (raw.length ? JSON.parse(raw.toString("utf8")) : {});
      const bearer = (req.headers.authorization ?? "").replace(/^Bearer /, "");
      const isService = bearer === SECRET_KEY || (req.headers.apikey === SECRET_KEY && !bearer.includes("."));
      const claims = bearer.includes(".") ? await jwtVerify(bearer, KEY).then((r) => r.payload, () => null) : null;
      if (path === "/__test/clock") { await setClock(db, json().at); return send(200, { ok: true }); }
      if (path === "/__test/sql") return send(200, (await db.query(json().sql, json().params ?? [])).rows);
      if (path.startsWith("/cashfree/")) {
        const at = path.slice(10), parts = at.split("/");
        if (at === "cashfree.js") { res.writeHead(200, { "content-type": "text/javascript", "cross-origin-resource-policy": "cross-origin" }); return res.end(TILL); }
        if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }); return res.end(); }
        if (at === "pay") { const o = orders.get(json().order); if (!o) return send(404, {}); o.payments.unshift({ cf_payment_id: String(randomBytes(6).readUIntBE(0, 6)), payment_status: json().as ?? "SUCCESS" }); if (json().amount) o.amount = json().amount; res.setHeader("access-control-allow-origin", "*"); return send(200, {}); }
        if (req.headers["x-client-id"] !== "local_only" || req.headers["x-client-secret"] !== "local_only" || !req.headers["x-api-version"]) return send(401, { type: "authentication_error" });
        if (at === "pg/orders") {
          const b = json(); // as strict as the real one about what it needs
          if (!/^\d{10}$/.test(b.customer_details?.customer_phone ?? "") || !b.customer_details.customer_id || !(b.order_amount >= 1) || b.order_currency !== "INR" || Date.parse(b.order_expiry_time) - Date.now() < 15 * 60_000) return send(400, { type: "invalid_request_error", code: "order_invalid" });
          if (orders.has(b.order_id)) return send(409, { code: "order_already_exists" });
          orders.set(b.order_id, { amount: b.order_amount, payments: [] }); return send(200, { order_id: b.order_id, payment_session_id: `session_${b.order_id}_${b.order_amount}`, order_status: "ACTIVE" });
        }
        const o = orders.get(parts[2]); if (!o) return send(404, { code: "order_not_found" });
        return send(200, o.payments.map((p) => ({ ...p, order_id: parts[2], order_amount: o.amount, payment_amount: o.amount, order_currency: "INR", payment_currency: "INR", is_captured: p.payment_status === "SUCCESS" })));
      }
      if (path.startsWith("/rest/v1/rpc/")) {
        const role = isService ? "service_role" : claims ? "authenticated" : "anon";
        try { return send(200, (await rpc(db, role, (claims?.sub as string) ?? null, path.slice(13), json())) ?? null); }
        catch (e) { const x = e as Error & { code?: string }; return send(x.code === "42501" ? 403 : 400, { message: x.message, code: x.code ?? "P0001" }); }
      }
      if (path.startsWith("/rest/v1/")) return send(403, { message: "permission denied", code: "42501" });
      if (path.startsWith("/storage/v1/object/public/")) { const f = files.get(path.slice(26)); if (!f) return send(404, {}); res.writeHead(200, { "content-type": f.type }); return res.end(f.body); }
      if (path.startsWith("/storage/v1/object/")) { if (!isService) return send(403, {}); const k = path.slice(19); files.set(k, { type: req.headers["content-type"] ?? "image/webp", body: raw }); return send(200, { Key: k, Id: randomUUID() }); }
      if (path.startsWith("/auth/v1/admin/users")) {
        if (!isService) return send(403, { msg: "forbidden" });
        const id = path.split("/")[5];
        if (req.method === "POST") { const u = await create(json()); return u ? send(200, view(u)) : send(422, { error_code: "email_exists", msg: "exists" }); }
        if (req.method === "DELETE") { await db.query("delete from auth.users where id = $1", [id]); return send(200, {}); }
        const b = json();
        if (b.ban_duration) await db.query("update auth.users set banned_until = $2 where id = $1", [id, b.ban_duration === "none" ? null : "2099-01-01"]);
        return send(200, view(await userBy("id", id)));
      }
      if (path === "/auth/v1/token") {
        const b = json();
        if (url.searchParams.get("grant_type") === "password") {
          const u = await userBy("email", b.email);
          if (!u || !matches(b.password, u.encrypted_password)) return send(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" });
          return banned(u) ? send(400, { error_code: "user_banned", msg: "User is banned" }) : send(200, await issue(u));
        }
        const sid = refresh.get(b.refresh_token); refresh.delete(b.refresh_token);
        const s = sid && (await db.query<{ user_id: string }>("select user_id from auth.sessions where id = $1", [sid])).rows[0];
        return s ? send(200, await issue(await userBy("id", s.user_id), sid)) : send(400, { error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" });
      }
      const live = claims && (await db.query("select 1 from auth.sessions where id = $1", [claims.session_id])).rows.length;
      const me = live ? await userBy("id", claims!.sub as string) : null;
      if (path === "/auth/v1/user") {
        if (!me || banned(me)) return send(403, { error_code: "session_not_found", msg: "Session not found" });
        if (req.method === "PUT") await db.query("update auth.users set encrypted_password = $2 where id = $1", [me.id, hash(json().password)]);
        return send(200, view(me));
      }
      if (path === "/auth/v1/logout" && me) {
        const scope = url.searchParams.get("scope") ?? "global";
        await db.query(`delete from auth.sessions where user_id = $1 ${scope === "local" ? "and id = $2" : scope === "others" ? "and id <> $2" : "and $2::uuid is not null"}`, [me.id, claims!.session_id]);
        res.writeHead(204); return res.end();
      }
      send(404, { msg: "not found" });
    } catch (e) { console.error(e); send(500, { message: String(e) }); }
  }).listen(PORT, "127.0.0.1", () => console.log(`local supabase stand-in on http://127.0.0.1:${PORT}`));

  if (process.argv.includes("--demo")) {
    // Local preview accounts only. All use the password "birthday2027".
    // DAY=2027-01-01 previews another date.
    const day = process.env.DAY ?? "2027-03-10"; await setClock(db, `${day}T10:00:00+05:30`);
    const people: [string, string, string][] = [["demo_mia", "Mia (demo)", `2003${day.slice(4)}`], ["demo_kabir", "Kabir (demo)", `2001${day.slice(4)}`], ["demo_zoya", "Zoya (demo)", "2004-03-12"], ["demo_leo", "Leo (demo)", "2002-04-02"], ["demo_ana", "Ana (demo)", "2000-01-15"], ["demo_admin", "Admin (demo)", "1998-08-21"]];
    const ids: Record<string, string> = {};
    for (const [username, name, birth] of people) {
      const email = `${randomUUID()}@id.merrinow.invalid`, u = (await create({ email, password: "birthday2027" }))!;
      ids[username] = u.id;
      await rpc(db, "service_role", null, "register_profile", { p_user: u.id, p_username: username, p_name: name, p_birth: birth, p_alias: email, p_discoverable: true, p_wishback: true, p_tz: "Asia/Kolkata" });
    }
    await db.query("insert into public.admin_memberships (profile_id) values ($1)", [ids.demo_admin]);
    const put = (kind: string, from: string, message: string, extra = {}) => rpc(db, "service_role", null, "submit_item", { p_kind: kind, p_username: "demo_mia", p_sender: ids[from], p_name: people.find((x) => x[0] === from)![1], p_anonymous: false, p_message: message, p_visitor: from, p_claim: null, p_extra: extra });
    await put("wish", "demo_leo", "Happy birthday! Eat the cake before the photos.");
    await put("wish", "demo_zoya", "hbd. I typed this with my whole heart.");
    await put("letter", "demo_leo", "You make life better.\n\nThat is the whole letter.\n\nHappy birthday.", { addressed_to: "Mia", paper: "notebook" });
    const give = (slug: string, from: string, note: string, extra: { engraving?: string; finish?: string } = {}) => buy(db, { to: "demo_mia", slug, sender: ids[from], name: people.find((x) => x[0] === from)![1], message: note, visitor: from, ...extra });
    if (day === "2027-01-01") await give("first-light", "demo_leo", "You got here first.", { engraving: "Mia, day one", finish: "gold" });
    await give("golden-crown", "demo_zoya", "Wear it all day.", { engraving: "Main character", finish: "rose" }); await give("side-you", "demo_leo", "Our song.", { engraving: "Bus Stop Songs", finish: "cherry" }); await give("flower-bouquet", "demo_zoya", "For you!");
    await db.query("update public.wishes set visibility = 'public'"); await db.query("update public.gift_receipts set visibility = 'public'");
    // LOAD=20000 fills the calendar with that many listed test profiles, to check a busy year.
    const load = Number(process.env.LOAD ?? 0);
    if (load) await fill(db, load);
    console.log("demo accounts ready; clock set to " + day);
  }
}
main();
