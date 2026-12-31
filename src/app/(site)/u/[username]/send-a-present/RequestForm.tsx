"use client";
import { useActionState } from "react";
import { requestDetails } from "@/app/actions/submit";
import { Check, Field, Notice, Submit, Trap } from "@/components/ui/form";
export function RequestForm({ to, name, token }: { to: string; name: string; token: string }) {
  const [state, action] = useActionState(requestDetails, null);
  if (state?.ok) return <div className="parcel-label"><p className="font-hand text-4xl font-semibold">To {name}</p><Notice state={state} /></div>;
  return (
    <form action={action} className="parcel-label">
      <input type="hidden" name="to" value={to} /><Trap token={token} />
      <p className="font-hand text-4xl font-semibold">To {name}</p>
      <Field label="Your name">{(p) => <input {...p} name="name" required maxLength={50} className="field" />}</Field>
      <Field label="How can they reach you?" hint={`${name} sees this only if they approve. A phone number or social handle they will recognise works best.`}>{(p) => <input {...p} name="contact" required minLength={3} maxLength={100} className="field" />}</Field>
      <Field label="What are you hoping to send? (optional)">{(p) => <textarea {...p} name="reason" rows={3} maxLength={300} className="field" />}</Field>
      <Check name="agree" required>I understand that Merrinow does not deliver, check or guarantee anything sent in the post.</Check>
      <Notice state={state} /><div><Submit busy="Asking">Ask {name}</Submit></div>
    </form>
  );
}
