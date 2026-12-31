"use client";
import { useFormStatus } from "react-dom";
import { useEffect, useId, useRef, type ReactNode , useState } from "react";
import type { FormState } from "@/lib/types";

export function Submit({ children, className = "btn", busy = "One moment", disabled = false }: { children: ReactNode; className?: string; busy?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending || disabled}>{pending ? busy : children}</button>;
}
export function Notice({ state }: { state: FormState }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state?.message && !state.ok) ref.current?.focus(); }, [state]);
  if (!state?.message) return null;
  return <p ref={ref} tabIndex={-1} role={state.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 font-semibold ${state.ok ? "bg-raspberry text-white" : "bg-cherry text-white"}`}>{state.message}</p>;
}
export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: (p: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode }) {
  const id = useId(), described = [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-bold">{label}</label>
      {children({ id, "aria-describedby": described, "aria-invalid": error ? true : undefined })}
      {hint && <p id={`${id}h`} className="text-base text-(--soft)">{hint}</p>}
      {error && <p id={`${id}e`} className="font-semibold text-cherry in-data-[lights=off]:text-butter">{error}</p>}
    </div>
  );
}
export function Check({ name, children, ...rest }: { name: string; children: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="flex items-start gap-3 py-1"><input type="checkbox" name={name} className="check" {...rest} /><span>{children}</span></label>;
}
/** Hidden from people; only automated form fillers complete it. */
const issued = (token: string) => parseInt(token, 36); // the part before the dot is the time
export function Trap({ token }: { token: string }) {
  // A page refresh brings a new token. Keep the first, or someone about to press Send would count as "too quick"; take the new one only once the old is getting stale.
  const [kept, keep] = useState(token);
  if (issued(token) - issued(kept) > 3600_000) keep(token);
  return <><input type="hidden" name="ft" value={kept} /><div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div></>;
}
