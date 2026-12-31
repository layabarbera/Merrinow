import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Countdown } from "@/components/ui/Countdown";
import { Items } from "@/components/ui/Items";
import { Report } from "@/components/ui/Report";
import { Share } from "@/components/ui/Share";
import { Strings } from "@/components/ui/Strings";
import { Piece } from "@/components/ui/Ways";
import { Shell } from "@/components/ui/Shell";
import { pretty } from "@/lib/dates";
import { messagesFor } from "@/lib/share";
import { getSettings } from "@/lib/server/data";
import { env } from "@/lib/server/env";
import { findPage } from "@/lib/server/page";
import { giftsOpen } from "@/lib/server/cashfree";
import { svc } from "@/lib/server/supabase";
import { Scene } from "./Scene";

type P = { params: Promise<{ username: string }> };
const linkTitle = (name: string, phase: string, date: string) => (phase === "live" ? `🎂 It’s ${name}’s birthday today` : phase === "before" ? `${name}’s birthday is ${pretty(date)}` : `${name}’s birthday wall`);
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await findPage((await params).username);
  if (!p) return { title: "Page not found" };
  const description = p.phase === "live" ? `Send a wish, a letter or a gift before midnight. No account needed.` : p.phase === "before" ? `${p.name}'s birthday is on ${pretty(p.date)}. Save the link and come back on the day.` : `${p.name} celebrated on ${pretty(p.date)}.`;
  const title = linkTitle(p.name, p.phase, p.date), images = [{ url: `/u/${p.username}/card?p=${p.phase}`, width: 1200, height: 630, alt: title }];
  return { title, description, openGraph: { title, description, url: `/u/${p.username}`, siteName: "Merrinow", type: "website", images }, twitter: { card: "summary_large_image", title, description, images }, robots: { index: false } };
}

export default async function Page({ params }: P) {
  const p = await findPage((await params).username);
  if (!p) notFound();
  const settings = await getSettings(), url = `${env.siteUrl}/u/${p.username}`, live = p.phase === "live";
  if (!p.is_owner) after(() => svc("bump_metric", { p_metric: "view:page" }).catch(() => {})); // counted once the page is sent, so nobody waits for it
  return (
    <Shell lights={live ? "off" : "on"}>
      <div className="their-page">
        <Strings lit={live} />
        <section className="wrap relative grid grid-cols-1 items-center gap-x-6 pt-24 lg:min-h-[min(50rem,90svh)] lg:grid-cols-[1.1fr_1fr] lg:pt-32">
          <div className="relative z-10">
            <h1 className="break-words text-[clamp(3rem,7.4vw,7rem)] leading-[.88]">{live ? `Happy birthday, ${p.name}` : p.name}</h1>
            <p className="mt-7 max-w-[36ch] text-xl font-medium">{p.phase === "before" ? `The lights go off on ${pretty(p.date)}, at midnight where ${p.name} is.` : live ? (p.is_owner ? "It is your day. Wishes are arriving below and in your collection." : `The candle burns until midnight where ${p.name} is. Send something before it goes out. No account needed.`) : `Celebrated on ${pretty(p.date)}. The candle is out, the memories stay.`}</p>
            {p.phase !== "after" && <div className="mt-7"><Countdown to={live ? p.closes_at : p.opens_at} now={settings.now} today={live} /></div>}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 font-semibold">
              {p.is_owner && <Link href="/dashboard" className="btn btn-blue">Open my collection</Link>}
              {live && !p.is_owner && <a className="btn" href="#send">Choose what to send</a>}
              {p.instagram && <a className="link py-2" href={`https://www.instagram.com/${p.instagram}/`} target="_blank" rel="noreferrer nofollow">@{p.instagram} on Instagram</a>}
            </div>
            {!p.page_public && <p className="mt-6 rounded-2xl bg-(--panel) p-4 text-(--panel-ink)">Only you can see this page. Turn it on in settings to share it.</p>}
          </div>
          <Scene phase={p.phase} name={p.name} owner={p.is_owner} />
        </section>
      </div>
      {live && !p.is_owner && <section id="send" className="wrap scroll-mt-6 pt-6" aria-label={`Send something to ${p.name}`}>
        <ul className={`grid gap-5 ${giftsOpen(settings) ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <li><Link href={`/u/${p.username}/wish`} className="door bg-butter text-wine"><span className="door-art"><Piece name="pad" /></span><b>Send a wish</b><span>A few words on a note.</span></Link></li>
          <li><Link href={`/u/${p.username}/letter`} className="door bg-raspberry text-white"><span className="door-art"><Piece name="envback" /><Piece name="envfront" /><Piece name="flap" /><Piece name="seal" /></span><b>Write a letter</b><span>For what does not fit in a text.</span></Link></li>
          {giftsOpen(settings) && <li><Link href={`/u/${p.username}/gift`} className="door bg-frosting text-wine"><span className="door-art"><Piece name="boxback" /><Piece name="boxfront" /><Piece name="lid" className="door-lid" /></span><b>Give a gift</b><span>It opens in 3D, and they keep it. From ₹9.</span></Link></li>}
        </ul>
        {settings.surprise_enabled && giftsOpen(settings) && <p className="mt-6 text-lg">Every friend who sends something counts. <Link className="link font-semibold" href="/year-end">50 people win a surprise at the end of 2027</Link>, and a free wish counts as much as a gift.</p>}
        {p.gift_requests && <p className="mt-6 text-lg"><Link className="link font-semibold" href={`/u/${p.username}/send-a-present`}>Send something in the post</Link></p>}
      </section>}
      {!live && p.gift_requests && !p.is_owner && <p className="wrap mt-6 text-lg"><Link className="link font-semibold" href={`/u/${p.username}/send-a-present`}>Send something in the post</Link></p>}
      {(p.items.length > 0 || p.phase !== "before") && <section className="wrap mt-20" aria-labelledby="wall">
        <h2 id="wall" className="mb-8 text-[clamp(2.5rem,6vw,5rem)]">{p.items.length ? `${p.is_owner ? "Your" : `${p.name}’s`} wall` : p.is_owner ? "Your wall is empty" : "Nothing on the wall yet"}</h2>
        {p.items.length ? <Items items={p.items} /> : <p className="max-w-prose text-lg">{p.is_owner ? "Everything you receive is private. Publish the ones you love and they appear here." : `Wishes go straight to ${p.name}, privately. Any they choose to share appear here.`}</p>}
      </section>}
      {p.page_public && <section className="wrap mt-20"><div className="rounded-[2.25rem] bg-raspberry p-7 text-white sm:p-10" style={{ "--panel": "#ffdf4f", "--panel-ink": "#3d0319", "--line": "#ffffff66" } as React.CSSProperties}><h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">{p.is_owner ? "Tell everyone where to find you" : live ? `Get more people to wish ${p.name}` : `Share ${p.name}’s page`}</h2><p className="mb-6 mt-3 max-w-prose text-lg">{live ? "The page closes at midnight, so today is the day to share it." : "One link, no sign-up for the people who open it."}</p>
        <Share url={url} messages={messagesFor({ name: p.name, date: p.date, phase: p.phase, mine: p.is_owner })} card={{ image: `/u/${p.username}/card?p=${p.phase}`, title: linkTitle(p.name, p.phase, p.date), text: live ? "Send a wish, a letter or a gift before midnight." : "Save the link and come back on the day." }} story={`/u/${p.username}/story`} /></div></section>}
      {!p.is_owner && <div className="wrap mt-10"><Report kind="profile" target={p.username} /></div>}
    </Shell>
  );
}
