"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Piece } from "./Ways";
const NO = ["Not until the year ends.", "Nice try.", "It is not socks.", "We said no.", "You are persistent. Still no.", "Go and find some friends."];
/** What the 50 people get is never said, here or anywhere in the code. The lid gives a peek of light and shuts again. */
export function Surprise() {
  const [n, setN] = useState(0), [peek, setPeek] = useState(false), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tap = () => { if (peek) return; setPeek(true); setN((x) => x + 1); clearTimeout(t.current); t.current = setTimeout(() => setPeek(false), 1150); };
  return (
    <section data-lights="off" className="surprise" aria-labelledby="surprise">
      <div className="wrap grid grid-cols-1 items-center gap-x-12 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
        <div><h2 id="surprise" className="text-[clamp(2.75rem,6.6vw,6rem)] leading-[.92]">50 people win something valuable</h2>
          <p className="mt-6 max-w-[46ch] text-xl">When 2027 ends, we count how many different friends each person heard from. The 50 with the most each get something from us.</p>
          <p className="mt-4 max-w-[46ch] text-xl font-bold text-butter">What is it? We are not telling.</p>
          <p className="mt-4 max-w-[46ch] text-lg">A wish, a letter or a gift: each friend counts once, whatever they send. A free wish is worth as much as any gift.</p>
          <div className="mt-8 flex flex-wrap items-center gap-5"><Link href="/register" className="btn btn-butter">Add my birthday</Link><Link href="/year-end" className="link font-semibold">How we choose</Link></div></div>
        <div className="relative"><button type="button" onClick={tap} data-peek={peek} className="secret" aria-label="Try to open the box"><span aria-hidden className="secret-light" /><Piece name="boxback" /><Piece name="boxfront" /><Piece name="lid" className="secret-lid" /></button>
          <p key={n} aria-live="polite" className={`secret-word ${n ? "pop-in" : ""}`}>{n ? NO[(n - 1) % NO.length] : "Go on, try the lid"}</p></div>
      </div>
    </section>
  );
}
