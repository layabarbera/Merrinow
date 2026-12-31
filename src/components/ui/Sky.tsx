import Image from "next/image";
import Link from "next/link";
import { pretty } from "@/lib/dates";
import type { PersonCard } from "@/lib/types";
import { FarLanterns } from "./FarLanterns";
const ART = ["amber", "rose", "coral", "amber", "coral", "rose"], DROP = [0, 3.2, 1.1, 4, 1.8, 2.6, 0.4, 3.6, 1.4, 3];
/** Dusk falls under the hero and today's birthdays go up as lanterns. The near ones are links with names. The far ones follow the
 *  count alone, up to 500, so the page weighs the same on a day with ten birthdays or ten thousand. */
export function Sky({ title, text, people, count, children }: { title: string; text: string; people: PersonCard[]; count: number; children: React.ReactNode }) {
  return (
    <section data-lights="off" className="sky relative overflow-clip text-cream" aria-labelledby="today">
      <FarLanterns count={Math.min(500, Math.max(40, count))} />
      <div className="wrap relative pb-32 pt-32 md:pb-[max(15rem,24svh)] md:pt-40 lg:pt-52">
        <div data-quiet className="w-fit"><h2 id="today" className="max-w-[14ch] text-[clamp(2.75rem,7vw,6rem)]">{title}</h2>
        <p className="mt-5 max-w-[44ch] text-xl">{text}</p>
        <div className="mt-8">{children}</div></div>
        {people.length > 0 && <ul className="mt-10 grid grid-cols-3 gap-x-2 gap-y-4 md:mt-14 md:grid-cols-5 md:gap-x-3 md:gap-y-8 lg:gap-x-6">
          {people.map((p, i) => <li key={p.username} className={`pt-[calc(var(--drop)*.45rem)] md:pt-[calc(var(--drop)*1rem)] ${i === 9 ? "max-md:col-start-2" : ""}`} style={{ "--drop": DROP[i % DROP.length] } as React.CSSProperties}>
            <Link href={`/u/${p.username}`} className="lantern group block rounded-3xl text-center" style={{ "--i": i } as React.CSSProperties}>
              <span className="lantern-body relative mx-auto block w-[min(9.5rem,25vw)]"><Image src={`/lanterns/${ART[i % 6]}.webp`} alt="" width={300} height={400} className="relative w-full transition-transform duration-300 group-hover:scale-105" /></span>
              <span className="mt-1 line-clamp-2 break-words px-1 font-display text-lg leading-tight lg:text-2xl [text-shadow:0_0_10px_#14062a,0_0_4px_#14062a]">{p.name}</span>
              <span className="block font-semibold text-butter max-md:text-[.95rem] group-hover:underline">{p.phase === "live" ? "Send a wish" : pretty(p.date)}</span>
            </Link></li>)}
        </ul>}
      </div>
    </section>
  );
}
