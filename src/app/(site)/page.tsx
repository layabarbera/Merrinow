import Link from "next/link";
import { CoffeeBreak } from "@/components/ui/Coffee";
import { Surprise } from "@/components/ui/Surprise";
import { Shell } from "@/components/ui/Shell";
import { ALL_DAYS, daysBetween, inDays, isCampaignDay, pretty } from "@/lib/dates";
import { Balloons } from "@/components/ui/Balloons";
import { DayDemo } from "@/components/ui/DayDemo";
import { LightBack } from "@/components/ui/LightBack";
import { Faq } from "@/components/ui/Faq";
import { PickDay } from "@/components/ui/PickDay";
import { Rules } from "@/components/ui/Rules";
import { Shelf } from "@/components/ui/Shelf";
import { YearBars } from "@/components/ui/YearBars";
import { Sky } from "@/components/ui/Sky";
import { Ways } from "@/components/ui/Ways";
import { longDay } from "@/components/ui/Rarity";
import { GiftShow } from "@/components/ui/GiftShow";
import { getCalendarCounts, getGifts, getHome, getFirstOn, getSettings, getTemplates } from "@/lib/server/data";

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, home, counts, gifts, templates, settings] = await Promise.all([searchParams, getHome(), getCalendarCounts(), getGifts(), getTemplates(), getSettings()]);
  const wishes = templates.wishes.map((w) => w.body).filter((w) => w.length < 95);
  const open = isCampaignDay(home.today), before = home.today < ALL_DAYS[0];
  const perDay = ALL_DAYS.map((d) => counts[d] ?? 0);
  const next = ALL_DAYS.filter((d) => d > home.today && counts[d]).slice(0, 8);
  // Three gifts, one from each level: today's one-day item if there is one, then the rarest, then an everyday favourite.
  const three = [gifts.find((g) => g.drop === home.today), ...(["legendary", "rare"] as const).map((r) => gifts.find((g) => g.rarity === r)), gifts.find((g) => g.scene === "teddy"), ...gifts.filter((g) => !g.drop)].filter((g, i, all) => g !== undefined && all.indexOf(g) === i).slice(0, 3) as typeof gifts;
  const born = counts[home.today] ?? 0;
  const today = open ? await getFirstOn(home.today) : [];
  return (
    <Shell>
      {deleted && <p role="status" className="wrap mb-2 rounded-2xl bg-wine p-4 font-semibold text-cream">Your account and everything in it has been deleted.</p>}
      {/* Exactly one screen: type scales with height as well as width, so the buttons always clear the edge. */}
      <section className="relative -mt-[8.25rem] flex h-svh min-h-[34rem] flex-col overflow-hidden pt-[8.25rem] sm:-mt-[5.25rem] sm:pt-[5.25rem]">
        <Balloons className="absolute inset-x-0 bottom-[7svh] mx-auto h-[28svh] max-h-[44vw] sm:max-h-none lg:bottom-auto lg:left-auto lg:right-[2vw] lg:top-[17svh] lg:mx-0 lg:h-[min(54svh,calc(22vw+55px))]" />
        <div className="wrap pointer-events-none relative z-10 flex flex-1 flex-col pt-2 lg:justify-center lg:pb-[7svh] lg:pt-0">
          <h1 aria-label="One of these days is yours." className="text-[min(13vw,7.6svh)] leading-[.92] lg:text-[clamp(3rem,min(7vw,14.5svh),7.75rem)] lg:leading-[.88]">
            <span aria-hidden className="words">{["One of", "these", "days is", "yours."].map((w, i) => <span key={w} className="max-lg:mr-[.22em] lg:block!" style={{ "--i": i } as React.CSSProperties}>{w}</span>)}</span>
          </h1>
          <p className="mt-[2svh] max-w-[34ch] text-lg font-medium leading-snug lg:mt-[4svh] lg:max-w-[30ch] lg:text-xl">Claim your birthday in 2027. When it comes, anyone with your link can send wishes, letters and gifts you get to keep.</p>
          <div className="pointer-events-auto mt-[2.2svh] flex flex-wrap gap-2.5 max-sm:[&_.btn]:px-4 max-sm:[&_.btn]:text-base sm:gap-4 lg:mt-[3.5svh]"><Link href="/today" className="btn btn-blue">Wish someone</Link><Link href="/register" className="btn">Add my birthday</Link></div>
        </div>
      </section>

      <Sky people={today} count={open ? born : 0}
        title={open ? `Birthdays today, ${pretty(home.today)}` : before ? "The first lanterns rise on 1 January" : "Every birthday had its night"}
        text={open ? born ? `${born.toLocaleString("en-IN")} ${born === 1 ? "person is" : "people are"} celebrating.${today.length > 0 ? ` ${born > today.length ? "These lanterns belong to the first who joined." : ""} Pick one, even a stranger’s, and send a wish.`.replace("  ", " ") : ""}` : `Nobody has claimed ${pretty(home.today)} yet. Know someone born today? Send them here.` : before ? `That is ${inDays(daysBetween(home.today, ALL_DAYS[0]))}. From then on, everyone with a birthday gets a lantern on their day.` : "The challenge has finished. Log in to revisit everything you received."}>
        {open && born > 0 ? <Link className="btn btn-butter" href="/today">See everyone celebrating</Link> : <Link className="btn btn-butter" href={home.today > ALL_DAYS[364] ? "/login" : "/register"}>{home.today > ALL_DAYS[364] ? "Log in" : "Claim your day"}</Link>}
      </Sky>

      <DayDemo />

      <Ways wishes={wishes.length ? wishes : ["Happy birthday!"]} />

      {gifts.length > 0 && <section className="wrap py-20 lg:py-28" aria-labelledby="gifts"><h2 id="gifts" className="max-w-[14ch] text-[clamp(2.75rem,7vw,6rem)]">Gifts worth keeping</h2><p className="mt-4 max-w-prose text-xl">From ₹9. Some can be engraved, and the rare ones are numbered so no two people own the same one. {gifts.length > 3 ? `Here are three. You will find all ${gifts.length} when you send one.` : ""}</p><GiftShow gifts={three} today={home.today} />{home.next_drop && <div className="toss-up mt-6 flex flex-wrap items-center justify-between gap-5 rounded-[2.5rem] bg-dark p-7 text-cream sm:p-10"><div><h3 className="max-w-[18ch] text-[clamp(2rem,4.5vw,3.75rem)] leading-none">Something is hidden until {longDay(home.next_drop)}</h3><p className="mt-3 max-w-prose text-lg">It exists for that one day, only for people born on it. We will not show it before then.</p></div><Link href="/register" className="btn">Is that your birthday?</Link></div>}</section>}

      {settings.surprise_enabled && home.today <= ALL_DAYS[364] && <Surprise />}

      <LightBack />

      <Rules />

      {home.featured.length > 0 && <Shelf title="Featured birthdays" text="They asked to be shown here." candles={home.featured.map((p) => ({ key: p.username, href: `/u/${p.username}`, lit: true, big: p.name, small: p.date === home.today ? "Send a wish" : pretty(p.date) }))} />}
      {/* Days and numbers only: nobody is named here. */}
      {next.length > 0 && <Shelf title="Next to be lit" text="How many birthdays are waiting on each of the next days." candles={next.map((d, i) => ({ key: d, href: `/calendar?d=${d}`, lit: i === 0, big: counts[d].toLocaleString("en-IN"), small: pretty(d), count: true }))}><Link className="btn btn-butter" href="/calendar">Open the calendar</Link></Shelf>}

      {home.people > 0 && <section className="bg-raspberry py-20 text-white lg:py-28" aria-labelledby="year"><div className="wrap">
        <h2 id="year" className="max-w-[18ch] text-[clamp(2.75rem,7vw,6rem)]">{home.people.toLocaleString("en-IN")} {home.people === 1 ? "day" : "birthdays"} claimed</h2>
        <p className="mt-4 max-w-prose text-xl">{home.sent > 0 ? `${home.sent.toLocaleString("en-IN")} ${home.sent === 1 ? "wish, letter or gift has" : "wishes, letters and gifts have"} been sent so far. ` : ""}Here is the year, counting everyone who chose to be listed.</p>
        <div className="mt-24"><YearBars counts={perDay} today={home.today} /></div></div></section>}

      <CoffeeBreak />

      <Faq />

      <PickDay today={home.today} counts={perDay} />
    </Shell>
  );
}
