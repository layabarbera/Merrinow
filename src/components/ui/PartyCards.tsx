import Image from "next/image";
import Link from "next/link";
import type { PersonCard } from "@/lib/types";
// Colour, ink, pattern and photograph. The lists differ in length, so neighbours never look alike and a full page has no obvious repeat.
const PAPER = [["#2536f0", "#fff"], ["#ffdf4f", "#3d0319"], ["#ff7a2f", "#3d0319"], ["#7a2bf0", "#fff"], ["#4fe0a8", "#3d0319"], ["#d00530", "#fff"], ["#ff97cb", "#3d0319"], ["#54c7ff", "#3d0319"], ["#fff5fa", "#3d0319"]];
const PRINT = ["rays", "dots", "waves", "checks", "stripes"], ART = ["bouquet", "giftbox", "teddy", "crown", "cake", "trophy", "hearts"];
const SAYS = { before: "Opens soon", live: "Send a wish", after: "Day is over" };
export function PartyCards({ people }: { people: PersonCard[] }) {
  return (
    <ul className="party">{people.map((p, i) => { const [paper, ink] = PAPER[i % PAPER.length]; return (
      <li key={p.username} style={{ "--i": Math.min(i, 11) } as React.CSSProperties}><Link href={`/u/${p.username}`} data-party={p.username} className="party-card" style={{ "--paper": paper, "--print": ink } as React.CSSProperties}>
        <span aria-hidden className={`party-print party-${PRINT[i % PRINT.length]}`} />
        <span className="party-name">{p.name}</span><span className="party-user">@{p.username}</span>
        <Image src={`/gifts/${ART[i % ART.length]}.webp`} alt="" width={480} height={480} sizes="(min-width: 1024px) 260px, 45vw" className="party-art" />
        <span className="party-go">{SAYS[p.phase as keyof typeof SAYS]}</span>
      </Link></li>); })}</ul>
  );
}
