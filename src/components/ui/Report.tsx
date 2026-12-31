"use client";
import { useActionState, useRef } from "react";
import { report } from "@/app/actions/submit";
import { Notice, Submit } from "./form";
const REASONS = [["harassment", "Bullying or harassment"], ["hate", "Hate"], ["sexual", "Sexual content"], ["violence", "Threats or violence"], ["private_info", "Shares private information"], ["impersonation", "Pretends to be someone"], ["spam", "Spam"], ["other", "Something else"]];
export function Report({ kind, target, className = "link py-2" }: { kind: string; target: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null), [state, action] = useActionState(report, null);
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>Report</button>
      <dialog ref={dialog} aria-label="Report" className="m-auto w-[min(92vw,28rem)] rounded-3xl bg-cream p-6 text-wine backdrop:bg-wine/70">
        <form action={action} className="grid gap-4">
          <h2 className="text-3xl">Report this</h2>
          <input type="hidden" name="kind" value={kind} /><input type="hidden" name="target" value={target} />
          {!state?.ok && <><label className="grid gap-1 font-bold">What is wrong?<select name="reason" className="field font-normal">{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="grid gap-1 font-bold">Anything to add? (optional)<textarea name="details" maxLength={500} rows={3} className="field font-normal" /></label></>}
          <Notice state={state} />
          <div className="flex gap-3">{!state?.ok && <Submit className="btn btn-sm">Send report</Submit>}<button type="button" className="btn btn-sm btn-quiet" onClick={() => dialog.current?.close()}>Close</button></div>
        </form>
      </dialog>
    </>
  );
}
