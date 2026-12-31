"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { checkUsername, register } from "@/app/actions/auth";
import { Check, Field, Notice, Submit, Trap } from "@/components/ui/form";
import { ZoneField } from "@/components/ui/TimeZone";
import { MONTHS } from "@/lib/dates";
import { passwordProblem, usernameProblem } from "@/lib/rules";
const SAYS: Record<string, string> = { free: "That one is yours if you want it.", taken: "That username is taken.", reserved: "That username is reserved.", invalid: "Use 3 to 24 lowercase letters, numbers or underscores." };
export function RegisterForm({ token, wished, thisYear, day = "", month = "" }: { token: string; wished: string | null; thisYear: number; day?: string; month?: string }) {
  const [state, action] = useActionState(register, null), e = state?.fields ?? {};
  const [v, set] = useState({ name: "", username: "", day, month, year: "", password: "", instagram: "" }), [status, setStatus] = useState(""), [show, setShow] = useState(false), [ticks, tick] = useState<Record<string, boolean>>({ wishback: true, promo: true });
  const on = (k: keyof typeof v) => (ev: { target: { value: string } }) => set({ ...v, [k]: k === "username" ? ev.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") : ev.target.value });
  const box = (k: string) => ({ checked: !!ticks[k], onChange: (ev: React.ChangeEvent<HTMLInputElement>) => tick({ ...ticks, [k]: ev.target.checked }) });
  const adult = !!v.year && thisYear - Number(v.year) >= 18; // the database checks the exact day
  const m = Number(v.month), d = v.day === "29" && m === 2 ? "28" : v.day;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
    <div><div className="lg:sticky lg:top-8"><h1 className="text-[clamp(3rem,7vw,6rem)]">Claim your day</h1><p className="mt-5 max-w-[36ch] text-xl">Four things and your page exists. No email, no phone number.</p>
      <div className="join-page" aria-hidden>
        <div className="tear"><span className="tear-page"><span className="tear-head">{m ? MONTHS[m - 1] : "2027"}</span><span key={d || "?"} className="tear-day join-day">{d || "?"}</span><span className="tear-foot">{d && m ? "All yours" : "Pick your day"}</span></span><span className="tear-bar" /></div>
        <div className="join-card"><p className="font-display text-[clamp(2rem,3.4vw,3rem)] leading-none break-words">{v.name.trim() || "Your name"}</p><p className="mt-3 break-all text-lg font-bold">/u/{v.username || "yourname"}</p></div>
      </div></div></div>
    <form action={action} className="panel grid gap-6 p-6 sm:p-9">
      <Trap token={token} />
      <Field label="Your name" hint="Shown on your page. You can change it later." error={e.name}>{(p) => <input {...p} name="name" required maxLength={50} autoComplete="name" className="field" value={v.name} onChange={on("name")} />}</Field>
      <Field label="Username" hint={<span aria-live="polite">{status && !e.username ? SAYS[status] ?? "" : "This becomes your link, so it cannot change later."}</span>} error={e.username ?? (["taken", "reserved"].includes(status) ? SAYS[status] : undefined)}>
        {(p) => <input {...p} name="username" required minLength={3} maxLength={24} autoComplete="username" autoCapitalize="none" spellCheck={false} className="field" value={v.username} onChange={(ev) => { setStatus(""); on("username")(ev); }} onBlur={async () => { if (v.username) setStatus(usernameProblem(v.username) ? "invalid" : await checkUsername(v.username).catch(() => "")); }} />}</Field>
      <fieldset className="grid gap-1.5"><legend className="mb-1.5 font-bold">Date of birth</legend>
        <div className="grid grid-cols-[1fr_1.5fr_1.1fr] gap-2 max-sm:[&_.field]:px-2">
          <select name="day" aria-label="Day" required className="field" value={v.day} onChange={on("day")}><option value="" disabled>Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
          <select name="month" aria-label="Month" required className="field" value={v.month} onChange={on("month")}><option value="" disabled>Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
          <select name="year" aria-label="Year" required className="field" value={v.year} onChange={on("year")}><option value="" disabled>Year</option>{Array.from({ length: 110 }, (_, i) => <option key={i}>{thisYear - i}</option>)}</select>
        </div>
        <p className="text-base text-(--soft)">Your year stays private, always. The date locks after you join, so check it.{v.day === "29" && v.month === "2" ? " 2027 has no 29 February, so your day is 28 February." : ""}</p>
        <ZoneField />
        {e.birth && <p className="font-semibold text-cherry">{e.birth}</p>}</fieldset>
      <Field label="Password" hint="At least 10 characters, with a number or symbol." error={e.password ?? (v.password.length >= 10 ? passwordProblem(v.password, v.username) ?? undefined : undefined)}>
        {(p) => <span className="flex gap-2"><input {...p} name="password" type={show ? "text" : "password"} required minLength={10} maxLength={72} autoComplete="new-password" className="field" value={v.password} onChange={on("password")} /><button type="button" className="chip shrink-0" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></span>}</Field>
      <div className="rounded-2xl bg-butter p-5 text-wine"><p className="font-bold">Password recovery is not supported. Please save your password securely. If you forget it, you may permanently lose access to your account.</p>
        <div className="mt-2"><Check name="ack" required {...box("ack")}>I have saved my password.</Check></div>{e.ack && <p className="font-semibold text-cherry">{e.ack}</p>}</div>
      <Field label="Instagram username (optional)" hint="Shown on your page on your birthday only, then hidden again. You can change this in settings." error={e.instagram}>{(p) => <input {...p} name="instagram" maxLength={31} autoCapitalize="none" autoComplete="off" spellCheck={false} className="field" value={v.instagram} onChange={on("instagram")} />}</Field>
      {adult && <Check name="promo" {...box("promo")}><strong>Wish me on Merrinow’s Instagram on my birthday.</strong> The post uses my name, my birthday without the year, and my Instagram username if I added one. Untick this if you would rather not.</Check>}
      <Check name="discoverable" {...box("discoverable")}><strong>List me in search and today’s birthdays.</strong> The calendar counts you too, without your name. Leave this off and only people with your link can find you.</Check>
      {wished !== null && <Check name="wishback" {...box("wishback")}><strong>Let {wished || "the people I wished"} know it was me.</strong> They see your name and birthday, never the year, so they can wish you back.</Check>}
      <Notice state={state} />
      <div className="flex flex-wrap items-center gap-5"><Submit busy="Lighting your candle">Create my birthday page</Submit><Link className="link" href="/login">I already have one</Link></div>
      <p className="text-base">By joining you agree to the <Link className="link" href="/terms">terms</Link> and <Link className="link" href="/privacy">privacy policy</Link>. If you are under 18, a parent or guardian needs to agree first.</p>
    </form></div>
  );
}
