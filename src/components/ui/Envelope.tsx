"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
/** The search box is an envelope: write who it is for and matches arrive below. Works as a plain form without scripts. */
export function Envelope({ q, today }: { q: string; today: string }) {
  const router = useRouter(), [busy, start] = useTransition(), [text, setText] = useState(q), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (v: string) => start(() => router.replace(v.trim() ? `/search?q=${encodeURIComponent(v.trim())}` : "/search", { scroll: false }));
  return (
    <form role="search" action="/search" className="envelope" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); go(text); }}>
      <span aria-hidden className="stamp"><span><Image src="/gifts/teddy.webp" alt="" width={300} height={300} sizes="130px" /></span></span>
      <span aria-hidden className="postmark"><b>Merrinow</b>{today}</span>
      <label className="envelope-to"><span>To</span><input name="q" type="search" value={text} maxLength={120} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-label="Name, username or link" placeholder="their name" onChange={(e) => { const v = e.target.value; setText(v); clearTimeout(timer.current); timer.current = window.setTimeout(() => go(v), 350); }} /></label>
      <p className="envelope-hint">A name, a username, or a link they sent you.</p>
      <button className="btn btn-blue">{busy ? "Looking" : "Find them"}</button>
    </form>
  );
}
