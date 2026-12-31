import Image from "next/image";
import Link from "next/link";
import spot from "@/lib/candle.json";
export type Candle = { key: string; href: string; lit: boolean; big: string; small: string; count?: boolean };
/** Candles on a shelf. The lit ones burn already; the others catch when you point at them. */
export function Shelf({ title, text, candles, children }: { title: string; text: string; candles: Candle[]; children?: React.ReactNode }) {
  return (
    <section data-lights="off" className="shelf overflow-clip bg-dark py-20 text-cream lg:py-24"><div className="wrap">
      <div className="flex flex-wrap items-end justify-between gap-6"><div><h2 className="text-[clamp(2.75rem,7vw,6rem)]">{title}</h2><p className="mt-3 max-w-[46ch] text-xl">{text}</p></div>{children}</div>
      <ul className={`mt-10 grid gap-y-9 sm:grid-cols-4 ${candles[0]?.count ? "grid-cols-4" : "grid-cols-2"}`}>{candles.map((c, i) => { const who = i % 2 ? "them" : "you"; return (
        <li key={c.key}><Link href={c.href} data-lit={c.lit} className="shelf-one block text-center">
          <span className="shelf-row relative flow-root"><span className="relative mx-auto block aspect-square w-[min(15rem,100%)] -mb-[8%]"><span className="shelf-glow" /><Image src={`/candles/${who}-dark.webp`} alt="" fill sizes="240px" /><span className="shelf-lit absolute inset-0"><Image src={`/candles/${who}-lit.webp`} alt="" fill sizes="240px" />
            <span className="absolute left-1/2 w-[13%] -translate-x-1/2 -translate-y-full" style={{ top: `${spot.wick * 100 + 1.5}%` }}><Image src="/cake/flame.webp" alt="" width={236} height={320} unoptimized className="flicker w-full" /></span></span></span></span>
          {c.count ? <><span className="mt-6 block font-display text-4xl leading-none sm:text-6xl">{c.big}</span><span className="block text-sm sm:text-lg">{c.big === "1" ? "birthday" : "birthdays"}</span></> : <span className="mt-6 line-clamp-2 break-words px-2 font-display text-2xl leading-tight">{c.big}</span>}<span className={`block font-bold text-butter sm:text-lg ${c.count ? "text-sm" : "text-lg"}`}>{c.small}</span>
        </Link></li>); })}</ul>
    </div></section>
  );
}
