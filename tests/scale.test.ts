import { beforeAll, expect, it } from "vitest";
import { createDb, fill, rpc, setClock, type Db } from "./support/db";
let db: Db; const N = 30_000;
beforeAll(async () => { db = await createDb(); await setClock(db, "2027-03-10T10:00:00+05:30"); await fill(db, N); }, 120_000);
const timed = async (fn: string, args = {}) => { await rpc(db, "service_role", null, fn, args); const t = performance.now(), r = await rpc(db, "service_role", null, fn, args); return { r, ms: Math.round(performance.now() - t) }; };
// Generous limits: these catch a missing index or a full read per page, not small changes in speed.
it.each([["calendar_counts", {}, 1500], ["home_data", { p_today: "2027-03-10" }, 1500], ["first_birthdays", { p_date: "2027-03-10" }, 400], ["list_birthdays", { p_date: "2027-03-10", p_live: true }, 400], ["list_birthdays", { p_date: "2027-03-10" }, 400], ["list_birthdays", { p_date: "2027-03-10", p_after: "load_5" }, 400], ["search_people", { p_q: "person 2999" }, 600], ["get_birthday_page", { p_username: "load_77" }, 100]] as const)("%s %j stays quick with 30,000 people", async (fn, args, limit) => {
  const { r, ms } = await timed(fn, args); console.log(fn, `${ms} ms`); expect(ms).toBeLessThan(limit);
  if (Array.isArray(r)) expect(r.length).toBeLessThanOrEqual(24);
});
it("counts every one of them", async () => { const c = await rpc(db, "service_role", null, "calendar_counts"); expect(Object.values(c as Record<string, number>).reduce((a, b) => a + b, 0)).toBe(N); expect(c["2027-03-10"]).toBeGreaterThan(1500); });
