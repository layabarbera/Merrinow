import { RARITY } from "@/lib/scenes";
import type { Gift } from "@/lib/types";
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const longDay = (d: string) => day.format(new Date(`${d}T00:00:00Z`));
/** "Rare, No. 7", "Legendary, No. 12 of 1,000". Everyday gifts carry no label. */
export function Rarity({ gift, className = "" }: { gift: Gift; className?: string }) {
  if (gift.rarity === "everyday" || !gift.rarity) return null;
  const r = RARITY[gift.rarity], n = gift.given?.serial;
  return <span className={`inline-block rounded-full px-3 py-1 text-base font-bold leading-tight ${r.tag} ${className}`}>{r.name}{n ? `, No. ${n.toLocaleString("en-IN")}${gift.edition ? ` of ${gift.edition.toLocaleString("en-IN")}` : ""}` : ""}</span>;
}
/** How many are left, in words. */
export const supply = (g: Gift) => g.rarity === "everyday" ? null : g.edition ? `${Math.max(0, g.edition - (g.made ?? 0)).toLocaleString("en-IN")} of ${g.edition.toLocaleString("en-IN")} left for the whole year` : g.drop ? `Only on ${longDay(g.drop)}` : "Each one is numbered";
