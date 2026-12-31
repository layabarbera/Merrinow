import Image from "next/image";
import Link from "next/link";
import { CoffeeNote } from "@/components/ui/Coffee";
import { Countdown } from "@/components/ui/Countdown";
import { Share } from "@/components/ui/Share";
import { Piece } from "@/components/ui/Ways";
import { MONTHS, pretty } from "@/lib/dates";
import { num } from "@/lib/format";
import { getSettings } from "@/lib/server/data";
import { env } from "@/lib/server/env";
import { requireUser } from "@/lib/server/guard";
import { own, svc } from "@/lib/server/supabase";
import { messagesFor } from "@/lib/share";
import type { CollectionScore, Overview, WishBack } from "@/lib/types";
import { WishBackList } from "./WishBackList";
export default async function Page({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const v = await requireUser(), [{ welcome }, me, back, settings, mine] = await Promise.all([searchParams, own<Overview>("my_overview"), svc<WishBack[]>("wish_back_list", { p_user: v.id }), getSettings(), svc<CollectionScore>("collection_of", { p_user: v.id })]);
  const url = `${env.siteUrl}/u/${me.username}`, tiles = [["wish", "wishes", "wish", "wishes", "bg-butter text-wine", ["pad"]], ["letter", "letters", "letter", "letters", "bg-raspberry text-white", ["envback", "envfront", "flap", "seal"]], ["gift", "gifts", "gift", "gifts", "bg-dark text-cream", ["boxback", "boxfront", "lid"]]] as const;
  return (
    <div className="grid grid-cols-1 gap-12">
      {v.is_test && <section className="rounded-[2.25rem] bg-butter p-7 text-wine sm:p-10" aria-labelledby="test"><h2 id="test" className="text-[clamp(2rem,4vw,3.25rem)]">Test account: try a purchase</h2><p className="mb-6 mt-3 max-w-prose text-lg">This account can buy any gift on any day. Choose one, pay, and it arrives in your gifts below.</p><Link href={`/u/${me.username}/gift`} className="btn">See the gifts and prices</Link></section>}
      {mine.winner && <section className="won" aria-labelledby="won"><h2 id="won" className="text-[clamp(2.25rem,5vw,4.25rem)]">You are one of the 50</h2><p className="mt-4 max-w-prose whitespace-pre-wrap text-xl">{mine.winner}</p></section>}
      <div className="grid items-center gap-x-14 gap-y-8 md:grid-cols-[1.5fr_1fr]">
        <div><h1 className="text-[clamp(2.75rem,7vw,6.25rem)]">{welcome ? `Your page is ready, ${me.name}` : me.phase === "live" ? `It is your day, ${me.name}` : me.phase === "after" ? "Everything you got" : `Hello, ${me.name}`}</h1>
          <p className="mt-5 max-w-[46ch] text-xl">{me.phase === "before" ? `Your page opens at midnight, your time, on ${pretty(me.date)}. Share the link now so people know where to be.` : me.phase === "live" ? "Wishes are open until midnight, your time. Go and see your cake." : `You celebrated on ${pretty(me.date)}. Sending is closed and your collection stays here.`}</p>
          {me.phase === "before" && <div className="mt-7"><Countdown to={me.opens_at} now={settings.now} /></div>}
          <div className="mt-8 flex flex-wrap gap-3"><Link href={`/u/${me.username}`} className="btn">{me.phase === "live" ? "Blow out my candle" : "See my page"}</Link><a href="#share" className="btn btn-quiet">Share my link</a></div></div>
        <div aria-hidden className="relative mx-auto w-44 max-md:hidden md:w-60 lg:w-72">{me.phase === "live" && ["amber", "rose"].map((a) => <Image key={a} src={`/lanterns/${a}.webp`} alt="" width={300} height={400} sizes="110px" className={`today-lantern today-${a}`} />)}<div className="tear rotate-3"><span className="tear-page"><span className="tear-head">{MONTHS[Number(me.date.slice(5, 7)) - 1]}</span><span className="tear-day text-[9rem]! lg:text-[10.5rem]!">{Number(me.date.slice(8))}</span><span className="tear-foot">{me.phase === "live" ? "Today" : me.phase === "after" ? "What a day" : "All yours"}</span></span><span className="tear-bar" /></div></div>
      </div>
      <ul className="got">
        {tiles.map(([k, h, one, many, c, art]) => <li key={k}><Link href={`/dashboard/${h}`} className={`door ${c}`}><span className="door-art">{art.map((x) => <Piece key={x} name={x} now className={x === "lid" ? "door-lid" : ""} />)}</span><b>{num(me.counts[k])} {me.counts[k] === 1 ? one : many}</b></Link></li>)}
      </ul>
      {settings.surprise_enabled && !mine.winner && <section className="score" aria-labelledby="score"><p className="score-n"><b>{num(mine.friends)}</b>{mine.friends === 1 ? "friend" : "friends"}</p><div><h2 id="score" className="text-[clamp(2rem,4vw,3.25rem)]">{mine.decided ? "The year is counted" : "50 people win a surprise"}</h2><p className="mt-3 max-w-prose text-lg">{mine.decided ? "The 50 have been chosen, and you were not one of them this time. Everything you were sent stays here for good." : `The number is how many different people have sent you something. When 2027 ends, the 50 people with the most get something valuable from us. A free wish counts as much as a gift${me.phase === "after" ? "." : ", so share your link."}`}</p><Link className="link mt-3 inline-block font-semibold" href="/year-end">How we choose</Link></div></section>}
      {back.length > 0 && <section><h2 className="mb-6 text-[clamp(2.25rem,5vw,4rem)]">Wish them back</h2><WishBackList people={back.slice(0, 3)} />{back.length > 3 && <p className="mt-4"><Link className="link" href="/dashboard/wish-back">See all {back.length}</Link></p>}</section>}
      <section id="share" className="scroll-mt-6"><h2 className="mb-2 text-4xl">Your link</h2><p className="mb-4 break-all text-xl font-semibold">{url.replace(/^https?:\/\//, "")}</p><div className="share-box"><Share url={url} messages={messagesFor({ name: me.name, date: me.date, phase: me.phase, mine: true })} card={me.preferences.page_public ? { image: `/u/${me.username}/card?p=${me.phase}`, title: me.phase === "live" ? `🎂 It’s ${me.name}’s birthday today` : `${me.name}’s birthday${me.phase === "before" ? ` is ${pretty(me.date)}` : " wall"}`, text: me.phase === "live" ? "Send a wish, a letter or a gift before midnight." : "Save the link and come back on the day." } : undefined} story={me.preferences.page_public ? `/u/${me.username}/story` : undefined} /></div></section>
      <CoffeeNote>Your page is free. If you enjoy it, a coffee helps me keep Merrinow running.</CoffeeNote>
    </div>
  );
}
