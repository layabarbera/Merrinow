import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Shell } from "@/components/ui/Shell";
import { YearCalendar } from "@/components/ui/YearCalendar";
import { ALL_DAYS, daysBetween, inDays, isCampaignDay, MONTHS } from "@/lib/dates";
import { getCalendarCounts, getHome } from "@/lib/server/data";
export const metadata: Metadata = { title: "The 2027 birthday calendar" };
/** Dates and numbers. Nobody is named here; today's people are on the Today page. */
export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const [{ d }, counts, { today }] = await Promise.all([searchParams, getCalendarCounts(), getHome()]), open = Boolean(isCampaignDay(today)), before = today < ALL_DAYS[0];
  const card = open ? today : before ? ALL_DAYS[0] : ALL_DAYS[364], n = counts[card] ?? 0, people = `${n.toLocaleString("en-IN")} ${n === 1 ? "birthday" : "birthdays"}`;
  return (
    <Shell>
      <div className="wrap pt-6"><h1 className="text-[clamp(3rem,8vw,7rem)]">Every day in 2027</h1>
        <section data-lights="off" className="year-today" aria-labelledby="now">
          <div aria-hidden className="w-28 shrink-0 sm:w-52"><div className="tear -rotate-3"><span className="tear-page"><span className="tear-head text-xl! pb-1.5! sm:text-4xl!">{MONTHS[Number(card.slice(5, 7)) - 1]}</span><span className="tear-day text-6xl! sm:text-[7.5rem]!">{Number(card.slice(8))}</span><span className="tear-foot text-base! sm:text-xl!">{open ? "Today" : before ? "Day one" : "The end"}</span></span><span className="tear-bar" /></div></div>
          <div className="relative z-10 min-w-0"><h2 id="now" className="text-[clamp(2rem,5.5vw,4.75rem)] leading-[.92]">{open ? n ? `${people} today` : "No birthdays today" : before ? `Starts ${inDays(daysBetween(today, card))}` : "That was 2027"}</h2>
            <p className="mt-4 max-w-[34ch] text-lg sm:text-xl">{open ? n ? "The lights are off and the wishes are open until their day ends." : "Know someone born today? Send them here." : before ? n ? `${people} already waiting on day one.` : "The first birthdays light up on 1 January." : "Every birthday had its day."}</p>
            <div className="mt-6 max-sm:hidden"><Go open={open && n > 0} /></div></div>
          <div className="w-full sm:hidden"><Go open={open && n > 0} /></div>
          {["rose", "amber", "coral"].map((a) => <Image key={a} src={`/lanterns/${a}.webp`} alt="" width={300} height={400} sizes="120px" className={`today-lantern year-${a}`} />)}
        </section>
      </div>
      <YearCalendar counts={ALL_DAYS.map((x) => counts[x] ?? 0)} today={today} start={isCampaignDay(d) ? d : card} chosen={isCampaignDay(d)} />
    </Shell>
  );
}
const Go = ({ open }: { open: boolean }) => <Link className="btn btn-butter" href={open ? "/today" : "/register"}>{open ? "See who’s celebrating" : "Add my birthday"}</Link>;
