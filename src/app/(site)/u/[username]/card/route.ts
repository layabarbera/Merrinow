import { pretty } from "@/lib/dates";
import { ipHash, underLimit } from "@/lib/server/guard";
import { poster } from "@/lib/server/og";
import { findPage } from "@/lib/server/page";
/** The picture chat apps show under a birthday link. */
export async function GET(_: Request, { params }: { params: Promise<{ username: string }> }) {
  const p = await findPage((await params).username);
  if (!(await underLimit(`card:${await ipHash()}`, 120, 600))) return new Response("Too many requests", { status: 429 });
  if (!p?.page_public) return poster({ art: "link-party", title: "365 candles. One is yours.", line: "The 2027 birthday challenge" });
  return p.phase === "live" ? poster({ art: "link-night", title: `It’s ${p.name}’s birthday`, line: "Send a wish, a letter or a gift", foot: "Open until midnight" })
    : p.phase === "before" ? poster({ art: "link-party", title: `${p.name}’s birthday is ${pretty(p.date).replace(" ", "\u00a0")}`, line: "Save the link for the day" }) : poster({ art: "link-party", title: `${p.name}’s birthday wall`, line: "See what they chose to share" });
}
