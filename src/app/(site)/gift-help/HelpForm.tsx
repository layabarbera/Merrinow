"use client";
import { useActionState, useState } from "react";
import { reportGift } from "@/app/actions/gifts";
import { Field, Notice, Submit } from "@/components/ui/form";
export function HelpForm({ start }: { start: string }) {
  const [s, a] = useActionState(reportGift, null), [ref, setRef] = useState(start), [note, setNote] = useState("");
  return <form action={a} className="panel mt-8 grid gap-5 p-6 sm:p-8">
    <Field label="Reference or payment ID">{(p) => <input {...p} name="ref" required maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="MW7K2QH9XD" className="field font-bold" value={ref} onChange={(e) => setRef(e.target.value)} />}</Field>
    <Field label="Anything we should know? (optional)">{(p) => <textarea {...p} name="note" rows={3} maxLength={300} className="field" value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
    <Notice state={s} /><div><Submit busy="Checking">Find my gift</Submit></div>
  </form>;
}
