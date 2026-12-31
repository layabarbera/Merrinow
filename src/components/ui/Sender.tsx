"use client";
import { useId, useState } from "react";
import { Check } from "./form";
type S = { memberName: string | null; name: string; setName: (v: string) => void; anonymous: boolean; setAnonymous: (v: boolean) => void };
/** The line at the foot of a note, a letter or a tag, written straight onto the paper. */
export function Signature({ memberName, name, setName, anonymous, error, lead = "From" }: S & { error?: string; lead?: string }) {
  const id = useId();
  return <div><div className="sign"><label htmlFor={memberName || anonymous ? undefined : id}>{lead}</label>{anonymous ? <span>someone who loves you</span> : memberName ? <span>{memberName}</span>
    : <input id={id} name="name" maxLength={50} autoComplete="given-name" placeholder="your name" aria-label="Your name" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}e` : undefined} value={name} onChange={(e) => setName(e.target.value)} />}</div>{error && <p id={`${id}e`} className="mt-2 w-fit rounded-lg bg-cherry px-2.5 py-1 font-sans text-base font-semibold text-white">{error}</p>}</div>;
}
export const Anonymous = ({ anonymous, setAnonymous }: S) => <Check name="anonymous" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)}>Send anonymously. They will not see who it came from.</Check>;
export function useSender(memberName: string | null): S { const [name, setName] = useState(memberName ?? ""), [anonymous, setAnonymous] = useState(false); return { memberName, name, setName, anonymous, setAnonymous }; }
