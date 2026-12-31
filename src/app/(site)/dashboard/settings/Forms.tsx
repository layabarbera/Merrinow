"use client";
import { useActionState, useState } from "react";
import { changePassword, deleteAccount } from "@/app/actions/auth";
import { rename, savePreferences } from "@/app/actions/owner";
import { Field, Notice, Submit } from "@/components/ui/form";
import type { Overview } from "@/lib/types";
/** A checkbox drawn as the switch from the homepage. */
function Flip({ title, children, ...p }: { title: string; children?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) { return <label className="flip"><input type="checkbox" className="flip-box" {...p} /><span><strong className="block text-xl leading-snug">{title}</strong>{children && <span className="mt-0.5 block text-lg leading-snug text-(--soft)">{children}</span>}</span></label>; }
const box = "panel grid gap-5 p-6 sm:p-8";
export function NameForm({ name }: { name: string }) {
  const [s, a] = useActionState(rename, null), [v, set] = useState(name);
  return <form action={a} className={box}><h2 className="text-3xl">Name</h2><Field label="Display name">{(p) => <input {...p} name="name" required maxLength={50} className="field" value={v} onChange={(e) => set(e.target.value)} />}</Field><Notice state={s} /><div><Submit className="btn btn-sm btn-blue">Save name</Submit></div></form>;
}
export function PreferencesForm({ me }: { me: Overview }) {
  const [s, a] = useActionState(savePreferences, null), [f, set] = useState(me.preferences);
  const c = (k: keyof typeof f) => ({ name: k, checked: !!f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ ...f, [k]: e.target.checked }) });
  return (
    <form action={a} className={box}>
      <h2 className="text-4xl">Who can find you</h2>
      <Flip {...c("page_public")} title="My page is on">Anyone with my link can open it and send wishes on the day.</Flip>
      <Flip {...c("discoverable")} title="List me publicly">In search and today’s birthdays. The calendar counts me too, without my name.</Flip>
      <Flip {...c("featured_opt_in")} title="Merrinow may feature me">On the homepage. This needs the switch above to be on.</Flip>
      <Flip {...c("wishback_visible")} title="Show my birthday to people I wish">So they can wish me back.</Flip>
      <h2 className="mt-6 text-4xl">Instagram</h2>
      <Field label="Instagram username (optional)" hint="Hidden until your birthday starts, and hidden again after it.">{(p) => <input {...p} name="instagram_username" maxLength={31} autoCapitalize="none" className="field" value={f.instagram_username ?? ""} onChange={(e) => set({ ...f, instagram_username: e.target.value })} />}</Field>
      <Flip {...c("instagram_reveal")} title="Show it on my page on my birthday" />
      <Flip {...c("instagram_keep_visible")} title="Keep showing it afterwards" />
      {me.adult ? <Flip {...c("promo_opt_in")} title="Include me in the daily Instagram birthday post">It uses my name and birthday, and my handle if I show it above. Turning this off removes me from anything not yet posted.</Flip>
        : <p className="text-(--soft)">Instagram posts and physical gifts are available from age 18.</p>}
      {me.adult && <><h2 className="mt-6 text-4xl">Real presents</h2><Flip {...c("gift_requests_enabled")} title="Let people ask to send me something in the post">You approve each person and contact them yourself. We never ask for or store your address.</Flip></>}
      <Notice state={s} /><div className="save-bar"><Submit className="btn btn-blue">Save preferences</Submit></div>
    </form>
  );
}
export function PasswordForm() {
  const [s, a] = useActionState(changePassword, null);
  return <form action={a} className={box}><h2 className="text-3xl">Password</h2><Field label="Current password">{(p) => <input {...p} name="current" type="password" required autoComplete="current-password" className="field" />}</Field><Field label="New password" hint="At least 10 characters, with a number or symbol. We cannot recover it for you.">{(p) => <input {...p} name="next" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className="field" />}</Field><Notice state={s} /><div><Submit className="btn btn-sm btn-blue">Change password</Submit></div></form>;
}
export function DeleteForm({ username }: { username: string }) {
  const [s, a] = useActionState(deleteAccount, null);
  return <form action={a} className="grid gap-5 rounded-[1.75rem] border-2 border-cherry p-6 sm:p-8"><h2 className="text-3xl">Delete account</h2><p>This removes your page and every wish, letter and gift you received. It cannot be undone. Things you sent to other people stay with them, no longer linked to you.</p><Field label={`Type ${username} to confirm`}>{(p) => <input {...p} name="confirm" required autoCapitalize="none" autoComplete="off" className="field" />}</Field><Field label="Password">{(p) => <input {...p} name="password" type="password" required autoComplete="current-password" className="field" />}</Field><Notice state={s} /><div><Submit className="btn btn-sm" busy="Deleting">Delete my account</Submit></div></form>;
}
