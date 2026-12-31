import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PartyCards } from "@/components/ui/PartyCards";
import { PickForMe } from "@/components/ui/PickForMe";
import { Shell } from "@/components/ui/Shell";
import { ALL_DAYS, daysBetween, inDays, isCampaignDay, MONTHS, pretty } from "@/lib/dates";
import { getCalendarCounts, getHome, getPeopleOn } from "@/lib/server/data";
export const metadata: Metadata = { title: "Birthdays today" };
/** Only today's birthdays. People whose day is still to come are never shown here. */
export default async function Page({ searchParams }: { searchParams: Promise<{ after?: string; q?: string }> }) {
  const { after, q: typed } = await searchParams, q = String(typed ?? "").slice(0, 40), [home, counts] = await Promise.all([getHome(), getCalendarCounts()]), open = isCampaignDay(home.today), before = home.today < ALL_DAYS[0];
  const people = open ? await getPeopleOn(home.today, q, after ?? null, true) : [], total = Math.max(counts[home.today] ?? 0, q || after ? 0 : people.length), day = open ? home.today : before ? ALL_DAYS[0] : ALL_DAYS[364];
  return (
    <Shell lights="off">
      <div className="wrap grid items-center gap-10 pt-6 md:grid-cols-[1.5fr_1fr]">
        <div><h1 className="text-[clamp(3.25rem,9vw,8rem)] leading-[.88]">{open ? "It’s their day" : before ? "Not started yet" : "That was 2027"}</h1>
          <p className="mt-8 max-w-[38ch] text-xl">{open ? total ? `${total.toLocaleString("en-IN")} ${total === 1 ? "person is" : "people are"} celebrating today. Pick someone, even a stranger, and send a wish before their day ends.` : `Nobody has shared a birthday for ${pretty(home.today)}. If you know someone born today, send them here.` : before ? `The first birthdays light up on 1 January, ${inDays(daysBetween(home.today, ALL_DAYS[0]))}.` : "Every birthday had its day. You can still log in and revisit what you were sent."}</p>
          <div className="mt-7 flex flex-wrap gap-3">{people.length > 0 && <PickForMe />}<Link className={`btn ${people.length ? "btn-quiet" : ""}`} href={open || before ? "/register" : "/login"}>{open || before ? "Add my birthday" : "Log in"}</Link></div></div>
        <div aria-hidden className="relative mx-auto w-44 max-md:hidden md:w-64 lg:w-72">
          {["amber", "rose", "coral"].map((a) => <Image key={a} src={`/lanterns/${a}.webp`} alt="" width={300} height={400} sizes="110px" className={`today-lantern today-${a}`} />)}
          <div className="tear rotate-3"><span className="tear-page"><span className="tear-head">{MONTHS[Number(day.slice(5, 7)) - 1]}</span><span className="tear-day text-[9rem]! lg:text-[10.5rem]!">{Number(day.slice(8))}</span><span className="tear-foot">{open ? "Today" : before ? "It starts here" : "The last one"}</span></span><span className="tear-bar" /></div></div>
      </div>
      {open && (total > 0 || q) && <section className="wrap mt-14" aria-label="People celebrating today">
        {(total > 6 || q) && <form role="search" className="mb-7 flex max-w-md gap-2"><input name="q" defaultValue={q} aria-label="Find a name in today’s birthdays" placeholder="Find a name" className="field" /><button className="btn btn-blue">Find</button></form>}
        {people.length ? <PartyCards people={people} /> : <p className="text-xl">{q ? `Nobody called “${q}” is celebrating today. ` : "That is everyone. "}<Link className="link" href="/today">See everyone</Link></p>}
        {people.length === 24 && <p className="mt-10 text-center"><Link className="btn btn-butter" href={`/today?after=${people[23].username}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>Show more people</Link></p>}
      </section>}
    </Shell>
  );
}
