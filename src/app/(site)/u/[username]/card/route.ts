import { pretty } from "@/lib/dates";
import { ipHash, underLimit } from "@/lib/server/guard";
import { poster } from "@/lib/server/og";
import { findPage } from "@/lib/server/page";
/** The picture chat apps show under a birthday link. */
export async function GET(_: Request, { params }: { params: Promise<{ username: string }> }) {
  const p = await findPage((await params).username);
  if (!(await underLimit(`card:${await ipHash()}`, 120, 600))) return new Response("Too many requests", { status: 429 });
  if (!p?.page_public) return poster({ art: "link-home", title: "One of these days is yours.", line: "The 2027 birthday challenge" });
  return p.phase === "live" ? poster({ art: "link-night", title: `It’s ${p.name}’s birthday`, line: "Send a wish, a letter or a gift", foot: "Open until midnight" })
    : p.phase === "before" ? poster({ art: "link-party", title: `${p.name}’s birthday`, line: "Save this link for the day", date: pretty(p.date).split(" ") as [string, string] }) : poster({ art: "link-wall", title: `${p.name}’s birthday wall`, line: "See what they chose to share" });
}
