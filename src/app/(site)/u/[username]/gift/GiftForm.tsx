"use client";
import { LIMITS } from "@/lib/rules";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { dropGift, finishGift, startGift } from "@/app/actions/gifts";
import { GiftStage } from "@/components/three/lazy";
import { checkout } from "@/components/ui/Checkout";
import { Field, Notice, Submit, Trap } from "@/components/ui/form";
import { Rarity, supply } from "@/components/ui/Rarity";
import { Anonymous, Signature, useSender } from "@/components/ui/Sender";
import { Sent } from "@/components/ui/Sent";
import { Piece } from "@/components/ui/Ways";
import { FINISH, gemOf, NIGHT, RARITY, thumb } from "@/lib/scenes";
import { rupees } from "@/lib/format";
import type { Finish, FormState, Gift, Rarity as Level } from "@/lib/types";
const ORDER: Level[] = ["oneday", "legendary", "rare", "everyday"];
export function GiftForm({ to, name, date, gifts, token, member }: { to: string; name: string; date: string; gifts: Gift[]; token: string; member: string | null }) {
  const [state, action] = useActionState(startGift, null), [id, setId] = useState((gifts.find((g) => g.state === "open" && g.rarity !== "everyday") ?? gifts.find((g) => g.state === "open"))?.id), [run, setRun] = useState(0), [note, setNote] = useState(""), sender = useSender(member), [sent, setSent] = useState<FormState>(null), [step, setStep] = useState<"" | "paying" | "checking" | "closed" | "broken">(""), top = useRef<HTMLDivElement>(null);
  const [finish, setFinish] = useState<Finish | null>(null), [words, setWords] = useState(""), [phone, setPhone] = useState(""), [shown, setShown] = useState("");
  // The engraving is redrawn once typing pauses, not on every key.
  useEffect(() => { const t = setTimeout(() => setShown(words.trim()), 450); return () => clearTimeout(t); }, [words]);
  // The gift is checked and held first; only then does the payment window open.
  useEffect(() => {
    const d = state?.ok ? state.data : null; if (!d) return; let on = true;
    (async () => {
      setStep("paying");
      try {
        const how = await checkout(d); if (!on || how === "leaving") return;
        // A window can be closed after the money has gone, so a closed one is checked as well.
        setStep("checking"); const o = await finishGift(d.ref, how === "done").catch(() => null), sure = o?.status === "delivered" || o?.status === "paid"; if (!on) return;
        if (how === "closed" && !sure) { setStep("closed"); await dropGift(d.ref); return; }
        if (on) setSent({ ok: true, data: { name: d.name, invite: d.invite, ref: d.ref, gift: d.gift, late: o?.status === "delivered" ? "" : "1", held: o?.held ? "1" : "", serial: o?.serial ? String(o.serial) : "" } });
      } catch { if (on) setStep("broken"); void dropGift(d.ref); }
    })();
    return () => { on = false; };
  }, [state]);
  const gift = gifts.find((g) => g.id === id), art = gift && thumb(gift);
  if (sent) return <Sent state={sent} kind="gift" to={to} art={art} />;
  if (!gift) return <p>Gifts are not on sale right now. A wish works beautifully.</p>;
  const look = gift.finishes?.length ? (finish && gift.finishes.includes(finish) ? finish : gift.finishes[0]) : null, left = supply(gift);
  return (
    <form action={action} className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
      <input type="hidden" name="to" value={to} /><input type="hidden" name="gift_id" value={id} /><input type="hidden" name="finish" value={look ?? ""} /><Trap token={token} />
      {/* The box on the next screen, fetched while they pay so that it is there at once. */}
      {step && <div hidden>{["boxback", "boxfront", "lid"].map((x) => <Piece now key={x} name={x} />)}</div>}
      <div className="min-w-0"><h1 className="text-[clamp(3rem,6.5vw,6rem)] leading-[.9]">Pick a gift for {name}</h1><p className="mt-7 max-w-[46ch] text-xl">{name} opens it in 3D and keeps it. The rare ones each have their own number.</p>
        <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">{ORDER.map((level) => { const list = gifts.filter((g) => g.rarity === level); return list.length > 0 && (
          <section key={level} className={level === "everyday" || list.length > 1 ? "sm:col-span-2" : ""} aria-labelledby={`level-${level}`}><h2 id={`level-${level}`} className="text-4xl">{RARITY[level].name}</h2><p className="text-lg text-(--soft)">{RARITY[level].rule}</p>
            <div role="group" aria-labelledby={`level-${level}`} className={`ledge ${level === "everyday" ? "grid-cols-3 sm:grid-cols-4" : list.length > 1 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1"}`}>
              {list.map((g) => (
                <button key={g.id} type="button" disabled={g.state !== "open"} aria-pressed={g.id === id} onClick={() => { setId(g.id); setRun((r) => r + 1); if (innerWidth < 1024) top.current?.scrollIntoView({ behavior: "smooth" }); }}>
                  <span className="ledge-spot"><Image src={thumb(g)} alt="" width={260} height={260} unoptimized={!!g.thumbnail} className={NIGHT.includes(g.scene) ? "is-night" : ""} /></span><b>{g.name}</b><span className="price">{rupees(g.price)}</span>
                  {g.state !== "open" ? <span>All given</span> : g.edition && <span>{supply(g)!.split(" for ")[0]}</span>}
                </button>
              ))}
            </div>
          </section>); })}</div>
      </div>
      <div ref={top} className="grid min-w-0 scroll-mt-4 content-start gap-5 lg:sticky lg:top-4">
        <div className={`show-case h-80 lg:h-[25rem] ${NIGHT.includes(gift.scene) ? "bg-dark" : "is-day"}`}><GiftStage scene={gift.scene} name={gift.name} run={run} given={{ finish: look, engraving: shown || null, date }} className="size-full" /><button type="button" className="btn btn-sm btn-butter absolute bottom-4 right-4" onClick={() => setRun(run + 1)}>Replay</button></div>
        <div className="grid justify-items-start gap-2"><Rarity gift={gift} /><h2 className="flex flex-wrap items-baseline gap-x-4 text-4xl">{gift.name} <span className="text-butter">{rupees(gift.price)}</span></h2><p className="text-lg">{gift.description}{gift.scene === "birthstone" ? ` For ${name}, that is ${gemOf(date)[0].toLowerCase()}.` : ""}</p>{left && <p className="font-bold text-butter">{left}</p>}</div>
        {look && <fieldset><legend className="mb-2 font-bold">Finish: {FINISH[look].name}</legend><div className="flex gap-3">{gift.finishes!.map((f) => <button key={f} type="button" aria-label={FINISH[f].name} aria-pressed={f === look} onClick={() => setFinish(f)} className={`size-12 rounded-full border-4 ${f === look ? "border-butter" : "border-transparent"}`}><span className="block size-full rounded-full border border-white/40" style={{ background: FINISH[f].swatch }} /></button>)}</div></fieldset>}
        {gift.engravable && <Field label={`Engrave it (optional, ${24 - words.length} letters left)`}>{(p) => <input {...p} name="engraving" maxLength={24} autoComplete="off" placeholder={`For ${name}`.slice(0, 24)} className="field" value={words} onChange={(e) => setWords(e.target.value)} />}</Field>}
        <div className="gift-tag"><label htmlFor="tag-note" className="sr-only">Add a note (optional)</label><textarea id="tag-note" name="message" rows={2} maxLength={LIMITS.giftNote} aria-describedby="tag-left" placeholder="Write on the tag (optional)" value={note} onChange={(e) => setNote(e.target.value.replace(/\s*\n\s*/g, " "))} /><p id="tag-left" className="mb-2 text-right font-semibold">{LIMITS.giftNote - note.length} left</p>{state?.fields?.message && <p role="alert" className="w-fit rounded-lg bg-cherry px-2.5 py-1 font-semibold text-white">{state.fields.message}</p>}<Signature {...sender} error={state?.fields?.name} /></div>
        <Anonymous {...sender} />
        <Field label="Your mobile number" error={state?.fields?.phone} hint="Cashfree needs it for the payment. We do not keep it or show it to anyone.">{(p) => <input {...p} name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={18} placeholder="98765 43210" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
        <div><label className="flex items-start gap-3 py-1"><input type="checkbox" name="adult" required className="check" /><span>I am 18 or over. I understand that <Link className="link" href="/refunds" target="_blank">gifts are not refunded</Link>.</span></label>{state?.fields?.adult && <p role="alert" className="w-fit rounded-lg bg-cherry px-2.5 py-1 font-semibold text-white">{state.fields.adult}</p>}</div>
        {!state?.ok && <Notice state={state} />}
        {(step === "closed" || step === "broken") && <p role="alert" className="rounded-2xl bg-butter px-4 py-3 font-semibold text-wine">{step === "closed" ? "The payment window was closed, so nothing was sent. You can try again." : "The payment window did not open. Nothing was charged. Check your connection and try again."}</p>}
        <div><Submit busy="Getting it ready" disabled={step === "paying" || step === "checking"} className="btn text-xl">{step === "paying" ? "Waiting for payment" : step === "checking" ? "Checking your payment" : `Pay ${rupees(gift.price)} and send`}</Submit><p className="mt-4 text-base text-(--soft)">You pay in Cashfree’s own window, by UPI or card. We never see your card or UPI details.</p></div>
      </div>
    </form>
  );
}
