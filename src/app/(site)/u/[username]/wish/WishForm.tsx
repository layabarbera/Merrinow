"use client";
import { useActionState, useRef, useState } from "react";
import { sendWish } from "@/app/actions/submit";
import { Notice, Submit, Trap } from "@/components/ui/form";
import { Anonymous, Signature, useSender } from "@/components/ui/Sender";
import { Sent } from "@/components/ui/Sent";
import { LIMITS } from "@/lib/rules";
import type { Templates } from "@/lib/types";
const STRIP = ["#ffdf4f", "#ff97cb", "#54c7ff", "#4fe0a8", "#ff9a3d", "#fff5fa"];
export function WishForm({ to, name, templates, token, member }: { to: string; name: string; templates: Templates["wishes"]; token: string; member: string | null }) {
  const [state, action] = useActionState(sendWish, null), [text, setText] = useState(""), sender = useSender(member), note = useRef<HTMLTextAreaElement>(null), error = state?.fields?.message;
  if (state?.ok) return <Sent state={state} kind="wish" to={to} text={text} />;
  return (
    <form action={action} className="grid grid-cols-1 items-start gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.2fr]">
      <input type="hidden" name="to" value={to} /><Trap token={token} />
      <div className="min-w-0"><h1 className="text-[clamp(3rem,6.5vw,6rem)] leading-[.9]">Make a wish for {name}</h1>
        <div role="group" aria-label="Start from a line" className="mt-8"><p className="mb-3 text-xl font-bold">Stuck? Stick one on, then change it</p>
          <div className="strips">{templates.map((t, i) => <button key={t.id} type="button" aria-pressed={text === t.body} style={{ background: STRIP[i % 6], "--turn": `${[-1.2, 0.8, -0.5, 1.3][i % 4]}deg` } as React.CSSProperties} onClick={() => { setText(t.body); note.current?.focus(); }}><b>{t.label}</b><span>{t.body}</span></button>)}</div></div></div>
      <div className="min-w-0">
        <div className="big-note"><label htmlFor="wish-text" className="sr-only">Your wish</label>
          <textarea ref={note} id="wish-text" name="message" rows={5} maxLength={LIMITS.wish} placeholder="Say it how you would say it" aria-invalid={error ? true : undefined} aria-describedby="wish-count" className={text.length > 260 ? "is-long" : text.length > 120 ? "is-mid" : ""} value={text} onChange={(e) => setText(e.target.value)} />
          {error && <p role="alert" className="w-fit rounded-lg bg-cherry px-2.5 py-1 font-semibold text-white">{error}</p>}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4"><Signature {...sender} error={state?.fields?.name} /><p id="wish-count" className="font-semibold">{text.length} of {LIMITS.wish}</p></div></div>
        <div className="mt-7 grid gap-4"><Anonymous {...sender} /><Notice state={state} /><div><Submit busy="Sending" className="btn text-xl">Send wish</Submit></div></div>
      </div>
    </form>
  );
}
