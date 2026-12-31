"use client";
import { useActionState, useState } from "react";
import { sendLetter } from "@/app/actions/submit";
import { Notice, Submit, Trap } from "@/components/ui/form";
import { Anonymous, Signature, useSender } from "@/components/ui/Sender";
import { Sent } from "@/components/ui/Sent";
import { LIMITS } from "@/lib/rules";
import type { Paper, Templates } from "@/lib/types";
const PAPERS: [Paper, string][] = [["frosting", "Frosting"], ["midnight", "Midnight"], ["notebook", "Notebook"], ["postcard", "Postcard"]], MOOD = [["#d00530", "#fff"], ["#ffdf4f", "#3d0319"], ["#ff97cb", "#3d0319"], ["#2536f0", "#fff"], ["#4fe0a8", "#3d0319"], ["#7a2bf0", "#fff"], ["#ff7a2f", "#3d0319"], ["#54c7ff", "#3d0319"]];
/** The page is the letter: you write on the paper they will hold. */
export function LetterForm({ to, name, templates, token, member }: { to: string; name: string; templates: Templates["letters"]; token: string; member: string | null }) {
  const [state, action] = useActionState(sendLetter, null), [text, setText] = useState(""), [dear, setDear] = useState(name), [paper, setPaper] = useState<Paper>("frosting"), [preview, setPreview] = useState(false), sender = useSender(member), error = state?.fields?.message;
  const signed = sender.anonymous ? "Someone who loves you" : sender.name || "Your name", whole = `Dear ${dear || name},\n\n${text}\n\n${signed}`;
  if (state?.ok) return <Sent state={state} kind="letter" to={to} text={whole} paper={paper} />;
  const pick = (body: string) => { if (!text.trim() || templates.some((x) => x.body === text) || confirm("Replace what you have written?")) setText(body); };
  return (
    <form action={action} className="grid grid-cols-1 items-start gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.3fr]">
      <input type="hidden" name="to" value={to} /><input type="hidden" name="paper" value={paper} /><Trap token={token} />
      <div className="min-w-0 lg:sticky lg:top-6"><h1 className="text-[clamp(3rem,6.5vw,6rem)] leading-[.9]">Write to {name}</h1>
        <div role="group" aria-label="Paper" className="mt-8"><p className="mb-3 text-xl font-bold">Choose the paper</p><div className="papers">{PAPERS.map(([v, l]) => <button key={v} type="button" aria-pressed={paper === v} onClick={() => setPaper(v)}><span aria-hidden className={`paper paper-${v}`}>Dear{"\n"}you,</span>{l}</button>)}</div></div>
        <div role="group" aria-label="Start from a letter" className="mt-8"><p className="mb-3 text-xl font-bold">Borrow a first draft</p><div className="moods">{templates.map((t, i) => <button key={t.id} type="button" aria-pressed={text === t.body} style={{ background: MOOD[i % 8][0], color: MOOD[i % 8][1] }} onClick={() => pick(t.body)}><b>{t.category}</b>{t.title}</button>)}</div></div></div>
      <div className="min-w-0">
        <div className={`desk-paper paper paper-${paper}`}>
          <div className={preview ? "hidden" : ""}><div className="sign"><label htmlFor="dear">Dear</label><input id="dear" name="addressed_to" maxLength={50} autoComplete="off" value={dear} onChange={(e) => setDear(e.target.value)} /></div>
            <label htmlFor="letter-text" className="sr-only">Your letter</label><textarea id="letter-text" name="message" rows={12} maxLength={LIMITS.letter} placeholder="Start anywhere. The middle is fine." aria-invalid={error ? true : undefined} aria-describedby="letter-count" value={text} onChange={(e) => setText(e.target.value)} />
            {error && <p role="alert" className="w-fit rounded-lg bg-cherry px-2.5 py-1 font-sans text-base font-semibold leading-snug text-white">{error}</p>}<Signature {...sender} error={state?.fields?.name} /></div>
          {preview && <div className="pop-in">{whole}</div>}</div>
        <p id="letter-count" className="mt-4 text-(--soft)">{text.length.toLocaleString("en-IN")} of {LIMITS.letter.toLocaleString("en-IN")}</p>
        <div className="mt-4 grid gap-4"><Anonymous {...sender} /><Notice state={state} /><div className="flex flex-wrap gap-4"><Submit busy="Sending" className="btn text-xl">Send letter</Submit><button type="button" className="btn btn-butter" disabled={!preview && !text.trim()} onClick={() => setPreview(!preview)}>{preview ? "Keep writing" : "Read it back"}</button></div></div>
      </div>
    </form>
  );
}
