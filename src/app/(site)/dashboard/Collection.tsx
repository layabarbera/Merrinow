import Image from "next/image";
import Link from "next/link";
import { itemAction } from "@/app/actions/owner";
import { Confirm } from "@/components/ui/Nav";
import { Report } from "@/components/ui/Report";
import { NIGHT, thumb } from "@/lib/scenes";
import { when } from "@/lib/format";
import { getZone } from "@/lib/server/data";
import { requireUser } from "@/lib/server/guard";
import { own } from "@/lib/server/supabase";
import type { Kind, MyItem } from "@/lib/types";
import { Piece } from "@/components/ui/Ways";
import { OpenGift, OpenLetter } from "./Open";

const COPY = { wish: ["Wishes", "No wishes yet. They arrive on your birthday."], letter: ["Letters", "No letters yet. They arrive on your birthday."], gift: ["Gifts", "No gifts yet. They arrive on your birthday."] } as const;
const ART = { wish: ["pad"], letter: ["envback", "envfront", "flap", "seal"], gift: ["boxback", "boxfront", "lid"] };
const NOTE = ["#ffdf4f", "#54c7ff", "#fff5fa", "#4fe0a8", "#ff9a3d", "#d9b8ff"], TURN = [-1.4, 1.1, -.7, 1.5, -1.1, .8];
const SIZE = 24;
export async function Collection({ kind, sp }: { kind: Kind; sp: { q?: string; hidden?: string; sort?: string; page?: string } }) {
  const q = (sp.q ?? "").slice(0, 60), hidden = sp.hidden === "1", oldest = sp.sort === "oldest", page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const zone = await getZone();
  await requireUser();
  const items = await own<MyItem[]>("my_items", { p_kind: kind, p_q: q, p_hidden: hidden, p_oldest: oldest, p_offset: (page - 1) * SIZE, p_limit: SIZE });
  const href = (o: Record<string, string | undefined>) => `?${new URLSearchParams(Object.entries({ q, hidden: hidden ? "1" : "", sort: oldest ? "oldest" : "", ...o }).filter(([, v]) => v) as [string, string][])}`;
  const act = (i: MyItem, action: string, label: string) => <form action={itemAction}><input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={i.id} /><input type="hidden" name="action" value={action} />{action === "delete" ? <Confirm message={`Delete this ${kind} for good?`} className="link py-2">{label}</Confirm> : <button className="link py-2">{label}</button>}</form>;
  return (
    <>
      <h1 className="text-[clamp(2.75rem,7vw,6rem)]">{hidden ? `Hidden ${COPY[kind][0].toLowerCase()}` : COPY[kind][0]}</h1>
      <div className="mb-8 mt-6 flex flex-wrap items-center gap-3">
        <form className="flex gap-2" role="search"><input name="q" defaultValue={q} aria-label={`Search ${COPY[kind][0].toLowerCase()}`} placeholder="Search" className="field w-52" />{hidden && <input type="hidden" name="hidden" value="1" />}<button className="btn btn-sm btn-blue">Search</button></form>
        <Link className="chip" href={href({ sort: oldest ? "" : "oldest" })}>{oldest ? "Show newest first" : "Show oldest first"}</Link>
        <Link className="chip" href={href({ hidden: hidden ? "" : "1" })}>{hidden ? "Back to visible" : "Show hidden"}</Link>
      </div>
      {!items.length && (q || hidden ? <p className="text-xl">{q ? `Nothing matches “${q}”.` : "You have not hidden anything."}</p> : <div className="nothing"><div className="nothing-art">{ART[kind].map((x) => <Piece key={x} name={x} now />)}</div><div><h2 className="text-[clamp(2rem,4vw,3.25rem)]">{COPY[kind][1]}</h2><p className="mt-3 max-w-[40ch] text-xl">Share your link so people know where to be.</p><Link href="/dashboard#share" className="btn mt-6">Share my link</Link></div></div>)}
      <ul className="mine">
        {items.map((i, n) => { const from = i.sender_name ?? "Someone who loves you"; return (
          <li key={i.id} style={{ "--turn": `${TURN[n % 6]}deg`, "--note": NOTE[n % 6] } as React.CSSProperties}>
            {i.gift ? <OpenGift gift={i.gift} from={from} message={i.message}><Image src={thumb(i.gift)} alt="" width={300} height={300} unoptimized={!!i.gift.thumbnail} className={NIGHT.includes(i.gift.scene) ? "is-night" : ""} /></OpenGift>
              : kind === "letter" ? <OpenLetter paper={i.paper ?? "frosting"} text={`Dear ${i.addressed_to},\n\n${i.message}\n\n${from}`} preview={i.message ?? ""} />
              : <div className="mine-item wall-note"><p className="whitespace-pre-wrap break-words font-hand text-2xl font-semibold leading-snug">{i.message}</p><p className="mt-5 font-bold">{from}</p></div>}
            <div className="mine-foot">{kind !== "wish" && <p className="font-bold">{from}</p>}<p className="text-base">{when(i.created_at, zone)}{i.visibility === "public" ? ". On your public page" : ". Only you can see this"}</p>
            <div className="mt-2 flex flex-wrap gap-x-5">{i.visibility === "public" ? <>{act(i, "unpublish", "Make private")}<Link className="link py-2" href={`/m/${i.id}`}>Share</Link></> : !hidden && act(i, "publish", "Publish")}{hidden ? act(i, "unhide", "Unhide") : act(i, "hide", "Hide")}{act(i, "delete", "Delete")}<Report kind={kind} target={i.id} /></div></div>
          </li>); })}
      </ul>
      <div className="mt-8 flex gap-3">{page > 1 && <Link className="btn btn-sm btn-quiet" href={href({ page: String(page - 1) })}>Previous</Link>}{items.length === SIZE && <Link className="btn btn-sm btn-quiet" href={href({ page: String(page + 1) })}>Next</Link>}</div>
    </>
  );
}
