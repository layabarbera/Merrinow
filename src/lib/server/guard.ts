import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { env } from "./env";
import { getViewer } from "./data";
import { svc } from "./supabase";

const hmac = (v: string) => createHmac("sha256", env.appSecret).update(v).digest("base64url");
export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
export const newToken = () => randomBytes(24).toString("base64url");

export async function requireUser() {
  const v = await getViewer();
  if (!v) redirect("/login");
  return v;
}
/** 404 rather than 403, so the admin area does not announce itself. */
export async function requireAdmin() {
  const v = await getViewer();
  if (!v?.is_admin) notFound();
  return v;
}

async function ip() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
export const ipHash = async () => hmac(`ip:${await ip()}`);
/** Identifies a browser by a random cookie, so classmates behind one shared IP are not treated as one person. */
export async function visitorHash() {
  const id = (await cookies()).get("wid")?.value;
  return hmac(id ? `v:${id}` : `n:${await ip()}:${(await headers()).get("user-agent") ?? ""}`);
}
export const underLimit = (bucket: string, limit: number, seconds: number) =>
  svc<boolean>("hit_rate_limit", { p_bucket: bucket, p_limit: limit, p_window: seconds });

/** Signed timestamp in each public form: rejects instant bot posts and stale replays. */
export const formToken = () => { const t = Date.now().toString(36); return `${t}.${hmac(`form:${t}`)}`; };
export function looksHuman(form: FormData) {
  if (form.get("website")) return false;
  const [t, sig] = String(form.get("ft") ?? "").split(".");
  if (!t || !sig) return false;
  const want = Buffer.from(hmac(`form:${t}`)), got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return false;
  const age = Date.now() - parseInt(t, 36);
  return age > 1500 && age < 12 * 3600_000;
}

/** Plain text only: strips control and bidi-override characters, normalises whitespace. */
export function clean(v: FormDataEntryValue | null, max: number, multiline = false) {
  let s = typeof v === "string" ? v.normalize("NFC").replace(/\r\n?/g, "\n") : "";
  s = s.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "");
  s = multiline ? s.replace(/\n{4,}/g, "\n\n\n") : s.replace(/\s+/g, " ");
  return s.trim().slice(0, max + 1);
}

// ---------------------------------------------------------------- wish claims
const CLAIMS = "wish_claims";
export async function readClaims() {
  return ((await cookies()).get(CLAIMS)?.value ?? "").split(".").filter((t) => /^[\w-]{32}$/.test(t)).slice(-20);
}
export async function rememberClaim(token: string) {
  const list = [...(await readClaims()), token].slice(-20);
  (await cookies()).set(CLAIMS, list.join("."), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP_COOKIES, path: "/", maxAge: 60 * 60 * 24 * 60 });
}
export async function redeemClaims(userId: string) {
  const list = await readClaims();
  if (!list.length) return 0;
  const n = await svc<number>("claim_submissions", { p_user: userId, p_hashes: list.map(sha) });
  (await cookies()).delete(CLAIMS);
  return n;
}
