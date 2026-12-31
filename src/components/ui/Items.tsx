import Image from "next/image";
import Link from "next/link";
import { Rarity } from "@/components/ui/Rarity";
import { NIGHT, thumb } from "@/lib/scenes";
import type { PublicItem } from "@/lib/types";
const NOTE = ["#ffdf4f", "#ff97cb", "#54c7ff", "#4fe0a8", "#ff9a3d", "#fff5fa"], TURN = [-2.2, 1.6, -1, 2.4, -1.7, 1.1];
/** Memories the owner has made public: notes taped up, letters on their own paper, gifts under a light. */
export function Items({ items }: { items: PublicItem[] }) {
  return (
    <ul className="wall">{items.map((i, n) => { const from = i.from ?? "Someone who loves you"; return (
      <li key={i.id} style={{ "--turn": `${TURN[n % 6]}deg`, "--note": NOTE[n % 6] } as React.CSSProperties}>
        {i.gift ? <Link href={`/m/${i.id}`} className="wall-gift"><Image src={thumb(i.gift)} alt="" width={420} height={420} unoptimized={!!i.gift.thumbnail} className={NIGHT.includes(i.gift.scene) ? "is-night" : ""} /><span className="block font-display text-3xl leading-none">{i.gift.name}</span><Rarity gift={i.gift} className="mt-3" />{i.message && <span className="mt-3 block whitespace-pre-wrap break-words font-hand text-xl leading-snug">{i.message}</span>}<span className="mt-3 block font-semibold text-butter">{from}</span></Link>
          : i.kind === "letter" ? <Link href={`/m/${i.id}`} className={`wall-letter paper paper-${i.paper ?? "frosting"}`}><span className="line-clamp-[9]">{i.message}</span><span className="mt-4 block font-bold">{from}</span></Link>
            : <Link href={`/m/${i.id}`} className="wall-note"><span className="block whitespace-pre-wrap break-words font-hand text-2xl font-semibold leading-snug">{i.message}</span><span className="mt-5 block font-bold">{from}</span></Link>}
      </li>); })}</ul>
  );
}
