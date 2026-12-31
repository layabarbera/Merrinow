import { isCampaignDay } from "@/lib/dates";
import { requireAdmin } from "@/lib/server/guard";
import { env } from "@/lib/server/env";
import { svc } from "@/lib/server/supabase";
/** Approved posts as JSON, each with its caption and a ready 1080 x 1920 card. Marks them exported. */
export async function GET(req: Request) {
  const a = await requireAdmin(), d = new URL(req.url).searchParams.get("d");
  if (!isCampaignDay(d)) return new Response("Bad date", { status: 400 });
  const { jobs } = await svc<{ jobs: { id: string; username: string; status: string; caption: string; content: unknown }[] }>("admin_instagram", { p_admin: a.id, p_date: d });
  const out = [];
  for (const j of jobs.filter((x) => ["approved", "exported"].includes(x.status))) {
    const r = await svc<{ ok: boolean }>("admin_instagram_update", { p_admin: a.id, p_id: j.id, p_status: "exported", p_caption: null, p_url: null, p_error: null });
    if (r.ok) out.push({ username: j.username, caption: j.caption, reel: j.content, card: `${env.siteUrl}/u/${j.username}/story`, page: `${env.siteUrl}/u/${j.username}` });
  }
  return new Response(JSON.stringify({ date: d, posts: out }, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="instagram-${d}.json"`, "Cache-Control": "no-store" } });
}
