"use client";
import { useRef, useState, type ReactNode } from "react";
import { GiftReveal } from "@/components/ui/GiftReveal";
import { Rarity } from "@/components/ui/Rarity";
import type { Gift, Paper } from "@/lib/types";
function Modal({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {
  const d = useRef<HTMLDialogElement>(null), [open, setOpen] = useState(false);
  return <><button type="button" className="block w-full text-left" onClick={() => { setOpen(true); d.current?.showModal(); }}>{trigger}</button>
    <dialog ref={d} aria-label={label} onClose={() => setOpen(false)} className="pop-in m-auto max-h-[94dvh] w-[min(94vw,44rem)] overflow-y-auto rounded-[2rem] bg-cream p-5 text-wine backdrop:bg-dark/85 sm:p-7">{open && children}<div className="mt-5"><button className="btn btn-sm btn-blue" onClick={() => d.current?.close()}>Close</button></div></dialog></>;
}
export function OpenGift({ gift, from, message, children }: { gift: Gift; from: string; message: string | null; children: ReactNode }) {
  return <Modal label={gift.name} trigger={<span className="mine-item wall-gift block">{children}<span className="block font-display text-3xl leading-none">{gift.name}</span><Rarity gift={gift} className="mt-3" />{gift.given?.engraving && <span className="mt-2 block break-words">Engraved: {gift.given.engraving}</span>}<span className="btn btn-sm btn-butter mt-4">Open</span></span>}><GiftReveal gift={gift} from={from} message={message} /></Modal>;
}
export function OpenLetter({ paper, text, preview }: { paper: Paper; text: string; preview: string }) {
  return <Modal label="Letter" trigger={<span className={`mine-item wall-letter paper paper-${paper} block!`}><span className="line-clamp-6">{preview}</span><span className="btn btn-sm btn-blue mt-5 font-sans">Read letter</span></span>}><div className={`paper paper-${paper}`}>{text}</div></Modal>;
}
