"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
const LETTERS = [
  { paper: "paper-notebook", lines: ["Dear you,", "I tried to think of a", "favourite memory of us", "and got stuck, because", "there are too many."] },
  { paper: "paper-midnight", lines: ["Dear you,", "We are in different places,", "and I still tell you things", "in my head all day.", "Same sky, though."] },
  { paper: "paper-postcard", lines: ["Dear you,", "This letter confirms you", "have completed another", "trip around the sun.", "Snacks: excellent."] },
], GIFTS = ["teddy", "crown", "bouquet", "trophy", "hearts"];
export const Piece = ({ name, className = "", now = false }: { name: string; className?: string; now?: boolean }) => <Image loading={now ? "eager" : "lazy"} src={`/ways/${name}.webp`} alt="" width={960} height={960} sizes="(min-width: 1024px) 400px, 92vw" draggable={false} className={`absolute inset-0 h-full w-full ${className}`} />;

/** Opens by itself the first time it is properly in view. Each tap then closes it, swaps what is inside and opens it again. */
function useSurprise(delay: number, shut: number) {
  const box = useRef<HTMLButtonElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), [open, setOpen] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); timer.current = setTimeout(() => setOpen(true), delay); } }, { threshold: 0.6 }); o.observe(box.current!);
    return () => { o.disconnect(); clearTimeout(timer.current); };
  }, [delay]);
  const tap = useCallback(() => { clearTimeout(timer.current); if (!open) return setOpen(true); setOpen(false); timer.current = setTimeout(() => { setN((x) => x + 1); setOpen(true); }, shut); }, [open, shut]);
  return { box, open, n, tap };
}
const Words = ({ title, text, hint }: { title: string; text: string; hint: string }) => <><h3 className="mt-3 text-4xl lg:text-5xl">{title}</h3><p className="mx-auto mt-3 max-w-[34ch] text-lg">{text}</p><p className="mt-2 font-bold text-butter">{hint}</p></>;

function Wish({ wishes }: { wishes: string[] }) {
  const [n, setN] = useState(0), [gone, setGone] = useState<number[]>([]), text = (i: number) => wishes[i % wishes.length];
  return <li className="toss-left"><button type="button" aria-label={`Example wish: ${text(n)} Peel it off for another`} onClick={() => { setGone([...gone.slice(-2), n]); setN(n + 1); }} className="way -rotate-3">
    <Piece name="pad" /><span className="way-note">{text(n)}</span>
    {gone.map((i) => <span key={i} className="way-peel" onAnimationEnd={() => setGone((g) => g.filter((x) => x !== i))}><Piece name="note" /><span className="way-note">{text(i)}</span></span>)}
  </button><Words title="A wish" text="Up to 500 characters. Write your own, or start from a line and change it." hint="Peel the note" /></li>;
}
function Letter() {
  const { box, open, n, tap } = useSurprise(500, 1150), l = LETTERS[n % LETTERS.length];
  return <li className="toss-up"><button ref={box} type="button" aria-label={open ? `Example letter: ${l.lines.join(" ")} Tap for another` : "Open the letter"} onClick={tap} data-open={open} className="way way-letter rotate-2">
    <Piece name="flapopen" className="way-flap-open" /><Piece name="envback" />
    <span className="way-slot"><span className={`way-sheet paper ${l.paper}`}>{l.lines.map((t, i) => <span key={`${n}-${i}`} className="way-line" style={{ "--i": i } as React.CSSProperties}>{t}</span>)}</span></span>
    <Piece name="envfront" /><span className="way-flap"><Piece name="flap" /><Piece name="seal" /></span>
  </button><Words title="A letter" text="For what does not fit in a text. Eight moods to start from, four kinds of paper." hint="Open another" /></li>;
}
function Gift() {
  const { box, open, n, tap } = useSurprise(900, 900), g = GIFTS[n % GIFTS.length];
  return <li className="toss-right"><button ref={box} type="button" aria-label={open ? `A ${g} came out of the box. Tap for another gift` : "Open the gift"} onClick={tap} data-open={open} className="way way-box">
    <Piece name="boxback" /><Image src={`/gifts/${g}.webp`} alt="" width={960} height={960} sizes="300px" draggable={false} className="way-gift" /><Piece name="boxfront" /><Piece name="lid" className="way-lid" />
  </button><Words title="A gift" text="A 3D surprise that blooms, bursts or waves when it is opened. From ₹9." hint="Unwrap another" /></li>;
}
export function Ways({ wishes }: { wishes: string[] }) {
  return (
    <section data-lights="off" className="ways overflow-hidden py-20 text-cream lg:py-28" aria-labelledby="ways">
      <div className="wrap"><h2 id="ways" className="max-w-[16ch] text-[clamp(2.75rem,7vw,6rem)]">Three ways to say you remembered</h2>
        <ul className="mt-6 grid gap-x-6 gap-y-16 text-center lg:mt-20 lg:grid-cols-3"><Wish wishes={wishes} /><Letter /><Gift /></ul></div>
    </section>
  );
}
