"use client";
import { Fragment, startTransition, useActionState, type ReactNode } from "react";
import type { FormState } from "@/lib/types";
import { Notice } from "./form";
/** A form bound to an admin action, with its result shown in place. What was typed stays put; with `clear`, a successful save empties it. */
export function ActionForm({ action, children, className = "grid gap-3", clear = false }: { action: (s: FormState, f: FormData) => Promise<FormState>; children: ReactNode; className?: string; clear?: boolean }) {
  const [s, send, busy] = useActionState(async (was: { result: FormState; saved: number }, form: FormData) => { const result = await action(was.result, form); return { result, saved: was.saved + (result?.ok ? 1 : 0) }; }, { result: null, saved: 0 });
  // Sent by hand, because React empties a form after its `action` runs, even when the save was refused.
  return <form onSubmit={(e) => { e.preventDefault(); const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => send(form)); }} className={className}><fieldset disabled={busy} className="contents"><Fragment key={clear ? s.saved : 0}>{children}</Fragment></fieldset><Notice state={s.result} /></form>;
}
