"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Candle } from "./Candle";
/** Page not found: 4, a candle, 4. It is dark until the candle is lit. */
export function Lost() {
  const [lit, setLit] = useState(false), four = (side: string) => <Image src="/balloons/4.webp" alt="" width={724} height={960} priority draggable={false} className={`lost-four lost-${side}`} />;
  return (
    <main data-lights="off" data-lit={lit} className="lost">
      <div aria-hidden className="lost-room" />
      <button type="button" className="lost-404" aria-pressed={lit} aria-label="Light the candle" onClick={() => setLit(!lit)}>{four("left")}<Candle lit={lit} className="lost-candle" />{four("right")}</button>
      <div className="wrap relative text-center"><h1 className="text-[clamp(3rem,8vw,6.5rem)]">No candle here</h1>
        <p role="status" className="mx-auto mt-4 min-h-[3.4em] max-w-[44ch] text-xl">{lit ? "Well, there is one now. The page is still missing, but you can find someone from here." : "This page does not exist, or its owner keeps it private. If someone sent you the link, ask them to check it."}</p>
        <form action="/search" role="search" className="mx-auto mt-5 flex max-w-md gap-2"><input name="q" required minLength={2} maxLength={60} aria-label="Find someone by name" placeholder="Find someone by name" className="field" /><button className="btn btn-butter">Find</button></form>
        <p className="mt-6 flex flex-wrap justify-center gap-x-7 gap-y-2 text-lg font-semibold"><Link className="link" href="/today">See today’s birthdays</Link><Link className="link" href="/">Go to the homepage</Link></p></div>
    </main>
  );
}
