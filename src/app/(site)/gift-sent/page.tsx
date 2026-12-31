import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { finishGift } from "@/app/actions/gifts";
import { Shell } from "@/components/ui/Shell";
import { Watch } from "./Watch";
export const metadata: Metadata = { title: "Your gift", robots: { index: false } };
/** Where Cashfree sends people who paid on its own page, as happens inside the Instagram app. */
export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const ref = String((await searchParams).ref ?? "").replace(/[^A-Z0-9]/g, "").slice(0, 12), o = ref ? await finishGift(ref, false).catch(() => null) : null, there = o?.status === "delivered";
  return <Shell lights="off"><div className="wrap grid items-center gap-x-14 gap-y-8 pt-6 lg:grid-cols-[1.15fr_1fr]" role="status">
    {ref && (!o || o.status === "created") && <Watch gift={ref} />}
    <div><h1 className="text-[clamp(2.75rem,6.5vw,5.5rem)]">{there ? `Your gift is with ${o.name}` : o?.status === "paid" ? "We have your payment" : "No payment has reached us yet"}</h1>
      <p className="mt-6 max-w-[46ch] text-xl">{there ? (o.held ? "We check it by hand first, so it will appear for them once a moderator has looked." : `${o.gift} is waiting for ${o.name} to open.`) : o?.status === "paid" ? `${o.gift} has not gone out by itself, so we will deliver it by hand within 48 hours.` : "If you closed the payment or it failed, nothing was sent and you can try again. If you did pay, it can take a minute to be confirmed. This page updates by itself."}</p>
      {there && o.serial && <p className="mt-4 text-lg font-bold">You gave No. {o.serial}. That number will never be used again.</p>}
      {ref && <p className="mt-4 text-lg">Your reference is <strong className="tabular-nums">{ref}</strong>. Keep it. If the gift never arrives, <Link className="link" href={`/gift-help?ref=${ref}`}>tell us it didn’t arrive</Link>.</p>}
      <div className="mt-7 flex flex-wrap gap-3">{!there && ref && <a className="btn btn-sm btn-butter" href={`/gift-sent?ref=${ref}`}>Check again</a>}<Link className="btn btn-sm btn-quiet" href="/today">Wish someone else</Link></div></div>
    <Image src="/gifts/giftbox.webp" alt="" width={960} height={960} priority sizes="(min-width: 1024px) 480px, 60vw" className="mx-auto w-3/5 max-lg:hidden lg:w-full" />
  </div></Shell>;
}
