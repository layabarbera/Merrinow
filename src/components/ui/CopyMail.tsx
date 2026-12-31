"use client";
import { useState } from "react";
/** Many people have no mail app set up, so the address can also be copied. */
export function CopyMail({ email }: { email: string }) {
  const [done, setDone] = useState(false);
  return <div className="flex flex-wrap items-center gap-4"><a className="break-all font-display text-[clamp(1.5rem,4.5vw,3rem)] leading-none underline decoration-4 underline-offset-8" href={`mailto:${email}`}>{email}</a><button type="button" className="btn btn-sm btn-blue" aria-live="polite" onClick={async () => { try { await navigator.clipboard.writeText(email); setDone(true); setTimeout(() => setDone(false), 2500); } catch { prompt("Copy this address", email); } }}>{done ? "Copied" : "Copy"}</button></div>;
}
