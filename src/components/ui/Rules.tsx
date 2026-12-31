"use client";
import { useState } from "react";
type Key = "list" | "insta" | "wish";
const RULES: [Key, string, string][] = [["list", "List me publicly", "Off, only people with your link can find you. On, strangers can find you and celebrate too."], ["insta", "Show my Instagram on the day", "It appears for your birthday, then hides itself again."], ["wish", "Publish this wish", "Everything arrives private. You publish the ones you love, one at a time."]];
/** The real privacy settings on a sample page: flip one and see what a visitor would see. */
export function Rules() {
  const [on, setOn] = useState<Record<Key, boolean>>({ list: false, insta: true, wish: false }), [no, setNo] = useState(0);
  return (
    <section className="wrap py-20 lg:py-28" aria-labelledby="yours">
      <h2 id="yours" className="max-w-[14ch] text-[clamp(2.75rem,7vw,6rem)]">Your birthday, your rules</h2>
      <p className="mt-4 max-w-prose text-xl">Flip the switches and watch what a visitor sees.</p>
      <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <ul className="grid gap-3">
          {RULES.map(([k, t, d]) => <li key={k}><button type="button" role="switch" aria-checked={on[k]} aria-describedby={`r-${k}`} onClick={() => setOn({ ...on, [k]: !on[k] })} className="rule"><span className="switch" aria-hidden /><span><span className="block font-display text-2xl leading-tight sm:text-3xl">{t}</span><span id={`r-${k}`} className="mt-1 block text-lg font-normal leading-snug">{d}</span></span></button></li>)}
          <li><button type="button" onClick={() => setNo(no + 1)} className="rule rule-locked"><span key={no} className={`switch ${no ? "switch-no" : ""}`} aria-hidden /><span><span className="block font-display text-2xl leading-tight sm:text-3xl">Show my birth year</span><span className="mt-1 block text-lg font-normal leading-snug" role="status">{no ? "Nice try. There is no setting for this. Nobody ever sees it." : "This one does not move."}</span></span></button></li>
        </ul>
        <div className="toss-right relative mx-auto w-full max-w-[27rem]" role="group" aria-label="What a visitor sees">
          <div className="rounded-[2.5rem] bg-dark p-6 text-cream shadow-[0_1.5rem_3rem_-1rem_rgb(61_3_25/.55)] sm:p-8 lg:rotate-2">
            <p className="font-semibold text-(--color-blush)">What a visitor sees</p>
            <p className="mt-4 font-display text-5xl leading-none">Your name</p>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-xl font-semibold">12 June <span className="inline-block h-6 w-16 rounded-md bg-cream" role="img" aria-label="year hidden" /></p>
            <div className="mt-5 min-h-12">{on.insta && <p key="i" className="pop-in w-fit rounded-full bg-raspberry px-4 py-2 font-bold">@yourhandle, today only</p>}</div>
            <div className="mt-3 min-h-32">{on.wish ? <p key="w" className="pop-in -rotate-2 rounded-2xl bg-butter p-4 font-hand text-xl leading-snug text-wine">You make every group chat better. Happy birthday!</p> : <p key="n" className="rounded-2xl border-2 border-dashed border-cream/35 p-4 text-lg">No wishes shown. The visitor is not told there is one.</p>}</div>
          </div>
          <div className={`relative mx-3 -mt-3 rounded-3xl p-5 text-lg font-semibold transition-colors duration-300 sm:mx-6 ${on.list ? "bg-butter" : "bg-cream"}`} aria-live="polite">
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center" aria-hidden>{[7, 8, 9, 10, 11, 12, 13].map((d) => <span key={d} className={`grid aspect-square place-items-center rounded-xl transition-all duration-300 ${d === 12 && on.list ? "scale-115 bg-cherry font-display text-xl text-white" : "bg-wine/8"}`}>{d}</span>)}</div>
            {on.list ? "Listed. Anyone can find you." : "Not listed. Link only."}</div>
        </div>
      </div>
      <p className="mt-12 max-w-prose text-xl">Signing up takes a name, a username, a date and a password. No email, no phone number. Every message can be hidden, deleted or reported, and links wait for a moderator before you see them.</p>
    </section>
  );
}
