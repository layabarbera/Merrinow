// Buys gifts through Cashfree's real sandbox, on the local preview (never the live database).
// Needs the preview on port 3000 running with sandbox keys, and those keys in the environment:
//   node --env-file=.env.local scripts/cashfree-sandbox.mjs [folder for screenshots]
import { createHmac } from "node:crypto";
import { chromium } from "playwright-core";
const out = process.argv[2], B = "http://localhost:3000", DB = "http://127.0.0.1:54999/__test/sql", b = await chromium.launch({ channel: "chrome" }); let bad = 0;
if (process.env.CASHFREE_ENV === "production") throw new Error("Sandbox only");
const say = (ok, t, x = "") => { if (!ok) bad++; console.log(ok ? "  ok  " : "  FAIL", t, x); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const order = async (who) => (await (await fetch(DB, { method: "POST", body: JSON.stringify({ sql: "select o.ref, o.status, o.amount_minor, o.provider_payment_id pay from gift_orders o left join gift_receipts r on r.id = o.receipt_id where coalesce(r.sender_name, o.parcel ->> 'name') = $1 order by o.created_at desc limit 1", params: [who] }) })).json())[0];
async function till(who) {
  const c = await b.newContext({ viewport: { width: 1200, height: 850 } }), p = await c.newPage(); await p.goto(`${B}/u/demo_mia/gift`); await p.click('button:has-text("Virtual teddy bear")');
  await p.fill('[name="name"]', who); await p.fill('[name="phone"]', "9876543210"); await p.check('[name="adult"]'); await wait(1700); await p.locator('main form button[type="submit"]').click();
  for (let i = 0; i < 60; i++) { const f = p.frames().find((x) => x.url().includes("sandbox.cashfree.com/checkout")); if (f && await f.getByText("Card", { exact: true }).isVisible().catch(() => false)) { await wait(4500); return { c, p, f }; } await wait(300); }
  throw new Error("Cashfree's window did not open. Button: " + await p.locator('main form button[type="submit"]').innerText().catch(() => "none") + ". Notice: " + (await p.locator('main form [role="alert"], main form [role="status"]').allInnerTexts()).join(" | ") + ". Frames: " + p.frames().map((x) => x.url().split("?")[0]).join(" "));
}
async function bank({ c, f }, status, before = async () => {}) {
  await f.getByText("Card", { exact: true }).click(); for (let i = 0; i < 12 && !(await f.locator("#cardNumber").inputValue().catch(() => "")); i++) { await wait(900); await f.getByText("Use", { exact: true }).first().click().catch(() => {}); } await wait(900);
  if (out) await f.page().screenshot({ path: `${out}/card-${status}.png` }).catch(() => {});
  const [pop] = await Promise.all([c.waitForEvent("page", { timeout: 20000 }), f.getByRole("button", { name: "Proceed to Pay" }).click()]);
  const otp = pop.getByPlaceholder("Enter OTP 111000"); await otp.waitFor({ timeout: 20000 }); await otp.fill("111000");
  await pop.getByText(status, { exact: true }).first().click(); await wait(500);
  // Two lists of its own making: the kind of failure, then the error code.
  if (status === "FAILED") for (let i = 0; i < 2; i++) { const l = pop.locator(".dropdown-toggle").nth(i); if (await l.isEnabled().catch(() => false)) { await l.click(); await wait(400); await pop.locator(".dropdown-menu.show .dropdown-item, .dropdown-menu.show li").first().click({ timeout: 4000 }).catch((e) => console.log("list", i, e.message.slice(0, 80))); await wait(700); } }
  if (out) await pop.screenshot({ path: `${out}/bank-${status}.png` }).catch(() => {});
  await before(); await pop.getByRole("button", { name: "Submit" }).click({ timeout: 8000 });
}
const only = process.argv[3], tag = Date.now().toString(36).slice(-4), cases = {
  async paid() { const w = `Pay ${tag}`, t = await till(w); await bank(t, "SUCCESS"); const seen = await t.p.getByText("Your gift is with").first().waitFor({ timeout: 40000 }).then(() => true, () => false), o = await order(w); if (out) await t.p.screenshot({ path: `${out}/paid.png` }); say(seen && o.status === "delivered" && !!o.pay, "a real test payment delivers the gift", JSON.stringify(o)); },
  async failed() { const w = `Fail ${tag}`, t = await till(w); await bank(t, "FAILED"); await wait(9000); if (out) await t.p.screenshot({ path: `${out}/failed.png` }); const o = await order(w); say(o.status === "created", "a failed payment delivers nothing", JSON.stringify(o)); },
  async closed() { const w = `Close ${tag}`, t = await till(w); await t.p.mouse.click(250, 136); await wait(1500); if (out) await t.p.screenshot({ path: `${out}/closing.png` }); for (const n of [/yes/i, /cancel payment/i, /exit/i, /close/i]) { const y = t.f.getByRole("button", { name: n }).first(); if (await y.isVisible().catch(() => false)) { await y.click(); break; } } const seen = await t.p.getByText("The payment window was closed").waitFor({ timeout: 15000 }).then(() => true, () => false); say(seen && (await order(w)).status === "created", "closing the window sends nothing"); },
  async offline() { const w = `Off ${tag}`, t = await till(w); let down = true; await bank(t, "SUCCESS", () => t.p.route(`${B}/**`, (r) => (down ? r.abort() : r.continue()))); const waits = await t.p.getByText("Checking your payment").waitFor({ timeout: 30000 }).then(() => true, () => false); await wait(2500);
    const pics = await t.p.locator(".sent-stage img").evaluateAll((l) => l.filter((i) => i.naturalWidth > 0).length + " of " + l.length); if (out) await t.p.screenshot({ path: `${out}/waiting.png` }); down = false; const seen = await t.p.getByText("Your gift is with").first().waitFor({ timeout: 40000 }).then(() => true, () => false), o = await order(w); await t.p.waitForFunction(() => { const l = [...document.querySelectorAll(".sent-stage img")]; return l.length && l.every((i) => i.naturalWidth > 0); }, null, { timeout: 15000 }).catch(() => {}); const whole = await t.p.locator(".sent-stage img").evaluateAll((l) => l.every((i) => i.naturalWidth > 0)); await wait(500); if (out) await t.p.screenshot({ path: `${out}/arrived.png` }); say(waits && seen && whole && o.status === "delivered", "paid while our server was unreachable: the page finishes by itself", `pictures ${pics}, ${o.status}`); },
  async lost() { const w = `Lost ${tag}`, t = await till(w); await bank(t, "SUCCESS", () => t.p.route(`${B}/**`, (r) => (r.request().method() === "POST" ? r.abort() : r.continue()))); await wait(8000); const before = await order(w); await t.p.close();
    const raw = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order: { order_id: before.ref } } }), time = String(Date.now()), sig = createHmac("sha256", process.env.CASHFREE_SECRET_KEY).update(time + raw).digest("base64"), r = await fetch(`${B}/api/cashfree`, { method: "POST", body: raw, headers: { "x-webhook-timestamp": time, "x-webhook-signature": sig } }), after = await order(w); say(before.status === "created" && r.ok && after.status === "delivered", "paid but the tab died: the webhook delivers it", `${before.status} > ${after.status}`); },
};
await Promise.all(Object.entries(cases).filter(([k]) => !only || k === only).map(([k, f]) => f().catch((e) => say(false, k, e.message.slice(0, 300))))); await b.close(); process.exit(bad ? 1 : 0);
