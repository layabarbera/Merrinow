"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Candle } from "./Candle";
const WHO = ["you", "them", "you"] as const, SAYS = ["", "One lit. Tap the others.", "Two lit. One to go.", "All lit. Make a wish."];
/** Shown to everyone but admins during maintenance. Something to do while waiting, and it leaves by itself when the site is back. */
export function Closed() {
  const router = useRouter(), [lit, setLit] = useState([false, true, false]), n = lit.filter(Boolean).length;
  useEffect(() => {
    // Spread out, so that everyone waiting does not ask in the same second.
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 25000 + Math.random() * 15000), back = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener("visibilitychange", back); return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [router]);
  return (
    <div className="closed" style={{ "--lit": n / 3 } as React.CSSProperties}>
      <div aria-hidden className="closed-room" />
      {["amber", "rose", "coral"].map((a) => <Image key={a} src={`/lanterns/${a}.webp`} alt="" width={300} height={400} sizes="110px" className={`today-lantern closed-${a}`} />)}
      <div className="relative text-center"><h1 className="text-[clamp(3.5rem,11vw,9rem)]">Back in a bit</h1><p className="mx-auto mt-5 max-w-[36ch] text-xl">We are fixing something. Your page and everything you received are safe.</p></div>
      <div className="closed-row" role="group" aria-label="Three candles to light while you wait">{WHO.map((w, i) => <button key={i} type="button" aria-pressed={lit[i]} aria-label={`Candle ${i + 1}`} onClick={() => setLit(lit.map((x, k) => (k === i ? !x : x)))}><Candle lit={lit[i]} who={w} /></button>)}</div>
      <p role="status" className="closed-say">{n ? SAYS[n] : "It got dark. Tap a candle to light it."}</p>
    </div>
  );
}
