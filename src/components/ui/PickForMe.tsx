"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
/** Hops across the cards on the page, slows down, and opens the one it lands on. */
export function PickForMe() {
  const router = useRouter(), [busy, setBusy] = useState(false), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = () => {
    const cards = [...document.querySelectorAll<HTMLElement>("[data-party]")]; if (!cards.length) return;
    const end = Math.floor(Math.random() * cards.length), open = () => router.push(`/u/${cards[end].dataset.party}`);
    if (cards.length === 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return open();
    setBusy(true); cards[end].scrollIntoView({ block: "center", behavior: "smooth" }); const hops = 13; let n = 0;
    const hop = () => { cards.forEach((c) => c.removeAttribute("data-hot")); const last = n === hops, at = last ? end : (end + (hops - n) * 5) % cards.length; cards[at].setAttribute("data-hot", last ? "won" : ""); n += 1; timer.current = window.setTimeout(last ? () => { open(); setBusy(false); } : hop, last ? 750 : 55 + n * n * 1.7); };
    hop();
  };
  return <button type="button" className="btn btn-butter" disabled={busy} onClick={go}>{busy ? "Picking" : "Pick someone for me"}</button>;
}
