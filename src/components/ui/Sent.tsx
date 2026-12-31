"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormState, Paper } from "@/lib/types";
import { CoffeeNote } from "./Coffee";
import { useOrder } from "./useOrder";
import { Piece } from "./Ways";
const NOUN = { wish: "Your wish", letter: "Your letter", gift: "Your gift" }, BITS = ["#ffdf4f", "#d00530", "#54c7ff", "#ff97cb", "#4fe0a8", "#7a2bf0", "#ff7a2f"];
/** What they just made is packed in front of them, and goes. */
export function Sent({ state, kind, to, text = "", paper = "frosting", art }: { state: NonNullable<FormState>; kind: "wish" | "letter" | "gift"; to: string; text?: string; paper?: Paper; art?: string }) {
  const { name = "", invite, late, ref } = state.data ?? {}, { order, slow } = useOrder(ref, !!late), waiting = !!late && order?.status !== "delivered", byHand = waiting && order?.status === "paid", held = order?.held || state.data?.held, serial = order?.serial ?? state.data?.serial, [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null), [ready, setReady] = useState(false), [turn, setTurn] = useState(0), again = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A picture that fails is never shown broken: the stage hides and fetches everything again until it is whole.
  const broke = () => { setReady(false); clearTimeout(again.current); again.current = setTimeout(() => setTurn((x) => x + 1), 2000); };
  useEffect(() => () => clearTimeout(again.current), []);
  useEffect(() => { scrollTo({ top: 0, behavior: "instant" }); }, []);
  // The packing starts once its pictures are here, or after a second and a half on a slow line.
  useEffect(() => { let on = true; const pics = [...stage.current!.querySelectorAll("img")], show = () => { if (on && !pics.some((i) => i.complete && !i.naturalWidth)) setReady(true); }, cap = setTimeout(show, 1500); Promise.allSettled(pics.map((i) => i.decode())).then(show); return () => { on = false; clearTimeout(cap); }; }, [turn]);
  // The box stays open until the payment is confirmed, then closes and goes.
  useEffect(() => { if (!ready || waiting) return; const a = setTimeout(() => setStep(1), 1000), b = setTimeout(() => setStep(2), 2150); return () => { clearTimeout(a); clearTimeout(b); }; }, [ready, waiting]);
  return (
    <div className="grid grid-cols-1 items-center gap-6 pb-10 lg:grid-cols-2" role="status">
      <div ref={stage} aria-hidden onErrorCapture={broke} className={`sent-stage transition-opacity duration-300 ${ready ? "" : "opacity-0"}`} data-step={step}>
        <div key={turn} className="sent-item">
          {kind === "wish" ? <div className="way"><Piece now name="note" /><span className="way-note"><span className="line-clamp-5">{text}</span></span></div>
            : kind === "letter" ? <div className="way way-letter" data-open={step === 0}><Piece now name="flapopen" className="way-flap-open" /><Piece now name="envback" /><span className="way-slot"><span className={`way-sheet paper paper-${paper}`}><span className="line-clamp-4 whitespace-pre-wrap">{text}</span></span></span><Piece now name="envfront" /><span className="way-flap"><Piece now name="flap" /><Piece now name="seal" /></span></div>
              : <div className="way way-box" data-open={step === 0}><Piece now name="boxback" />{art && <Image src={art} alt="" width={400} height={400} unoptimized className="way-gift" />}<Piece now name="boxfront" /><Piece now name="lid" className="way-lid" /></div>}
        </div>
        {step > 1 && Array.from({ length: 34 }, (_, i) => { const a = i * 2.399, r = 9 + (i % 7) * 2.3; return <i key={i} style={{ background: BITS[i % 7], "--x": `${(Math.cos(a) * r).toFixed(1)}rem`, "--y": `${(Math.sin(a) * r - 5).toFixed(1)}rem`, "--r": `${i * 97}deg` } as React.CSSProperties} />; })}
      </div>
      <div>
        <h1 className="text-[clamp(2.75rem,6vw,5rem)]">{byHand ? "We have your payment" : waiting ? "Checking your payment" : `${NOUN[kind]} is with ${name}`}</h1>
        <p className="mt-6 text-xl">{byHand ? `The gift has not gone out by itself, so we will deliver it to ${name} by hand within 48 hours.` : waiting ? (slow ? `This is taking longer than usual. ${name} still gets the gift as soon as Cashfree confirms the payment. You can close this page, but keep the reference below.` : `This page updates by itself, usually within a few seconds. ${name} gets the gift as soon as Cashfree confirms the payment.`) : held ? "We check it by hand first, so it will appear for them once a moderator has looked." : `Only ${name} can read it, unless they choose to share it.`}</p>
        {serial && <p className="mt-4 text-lg font-bold">You gave No. {serial}. That number will never be used again.</p>}
        {ref && <p className="mt-4 text-lg">Your reference is <strong className="tabular-nums">{ref}</strong>. Keep it. If {name} never gets the gift, <Link className="link" href={`/gift-help?ref=${ref}`}>tell us it didn’t arrive</Link>.</p>}
        {invite === "guest" && (
          <div className="mt-7 rounded-[1.75rem] bg-butter p-6 text-wine sm:p-7">
            <h2 className="text-3xl">When is yours?</h2>
            <p className="mt-2">Make a birthday page and {name} will see that it was you, with your date, so they can wish you back. It is optional and takes a minute.</p>
            <Link href={`/register?for=${encodeURIComponent(to)}`} className="btn mt-5">Add my birthday</Link>
          </div>
        )}
        {invite === "member" && <p className="mt-4 text-lg">{name} can see your birthday in their Wish back list, unless you have turned that off.</p>}
        <div className="mt-7 flex flex-wrap gap-3">{kind !== "gift" && <Link className="btn btn-sm btn-butter" href={`/u/${to}/gift`}>Add a gift</Link>}{kind === "gift" && <Link className="btn btn-sm btn-butter" href={`/u/${to}/letter`}>Add a letter</Link>}<Link className="btn btn-sm btn-quiet" href={`/u/${to}`}>Back to {name}&apos;s page</Link><Link className="btn btn-sm btn-quiet" href="/today">Wish someone else</Link></div>
        {kind !== "gift" && <div className="mt-8"><CoffeeNote>That was free to send, and always will be. Want to help keep it that way?</CoffeeNote></div>}
      </div>
    </div>
  );
}
