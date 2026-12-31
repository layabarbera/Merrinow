import { pretty } from "@/lib/dates";
import { env } from "@/lib/server/env";
import { ipHash, underLimit } from "@/lib/server/guard";
import { poster, type Art } from "@/lib/server/og";
import { findPage } from "@/lib/server/page";
/** A 1080 x 1920 picture for an Instagram story, in three looks. ?look=night|party|letter, ?s for a small preview. */
export async function GET(r: Request, { params }: { params: Promise<{ username: string }> }) {
  const p = await findPage((await params).username), q = new URL(r.url).searchParams, look = ["night", "party", "letter"].find((l) => l === q.get("look")) ?? "night", small = q.has("s");
  if (!p?.page_public) return new Response("Not found", { status: 404 });
  if (!(await underLimit(`story:${await ipHash()}`, 90, 600))) return new Response("Too many requests", { status: 429 });
  const live = p.phase === "live", title = live ? (look === "letter" ? `Dear ${p.name}, happy birthday` : `It’s ${p.name}’s birthday`) : p.phase === "before" ? `${p.name}’s birthday is ${pretty(p.date).replace(" ", "\u00a0")}` : `${p.name}’s birthday wall`;
  const line = live ? (look === "letter" ? "Your turn. Write something nice." : "Send a wish before midnight") : p.phase === "before" ? "Save the date, bring a wish" : "Every wish worth keeping";
  return poster({ art: `story-${look}` as Art, title, line, foot: `${new URL(env.siteUrl).host}/u/${p.username}`, small, download: small ? undefined : `merrinow-${p.username}-${look}.jpg` });
}
