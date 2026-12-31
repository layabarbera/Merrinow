import Link from "next/link";
import { inDays, MONTHS, pretty } from "@/lib/dates";
import type { WishBack } from "@/lib/types";
const SENT = { wish: "a wish", letter: "a letter", gift: "a gift" };
const PAPER = [["#2536f0", "#fff"], ["#ffdf4f", "#3d0319"], ["#7a2bf0", "#fff"], ["#ff7a2f", "#3d0319"], ["#4fe0a8", "#3d0319"], ["#d00530", "#fff"], ["#54c7ff", "#3d0319"]], PRINT = ["rays", "dots", "waves", "checks", "stripes"];
/** Everyone who sent something and has a day of their own, on a card in their colour. Whoever is celebrating now gets the lights. */
export function WishBackList({ people }: { people: WishBack[] }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {people.map((p, i) => { const live = p.phase === "live", [paper, print] = live ? ["#25010f", "#ffdf4f"] : PAPER[i % PAPER.length]; return (
        <li key={p.username} className={`back-person ${live ? "is-live" : ""}`} style={{ "--paper": paper, "--print": print } as React.CSSProperties}>
          <span aria-hidden className={`party-print party-${live ? "rays" : PRINT[i % PRINT.length]}`} />
          <div className="flex items-start gap-4"><span className="year-stub" aria-hidden><span>{MONTHS[Number(p.date.slice(5, 7)) - 1].slice(0, 3)}</span><b>{Number(p.date.slice(8))}</b></span>
            <div className="min-w-0"><Link href={`/u/${p.username}`} className="party-name hover:underline">{p.name}</Link><p className="mt-1 font-semibold">Sent you {new Intl.ListFormat("en").format(p.sent.map((k) => SENT[k]))}</p></div></div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-lg">
            <span className="font-bold">{live ? "Their birthday is today" : p.phase === "before" ? `${pretty(p.date)}, ${inDays(p.days)}` : `Was ${pretty(p.date)}`}</span>
            {p.wished_back ? <span className="rounded-full bg-cream px-3 py-1 font-bold text-wine">You wished them back</span> : live && <Link className="btn btn-sm btn-butter" href={`/u/${p.username}/wish`}>Wish them back</Link>}
          </div>
        </li>); })}
    </ul>
  );
}
