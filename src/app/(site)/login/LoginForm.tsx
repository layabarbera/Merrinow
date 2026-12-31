"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { logIn } from "@/app/actions/auth";
import { Candle } from "@/components/ui/Candle";
import { Field, Notice, Submit } from "@/components/ui/form";
/** The candle catches when both boxes are filled in. */
export function LoginForm() {
  const [state, action] = useActionState(logIn, null), [v, set] = useState({ username: "", password: "" }), ready = v.username.trim().length > 2 && v.password.length > 7;
  return (
    <div className="grid items-center gap-x-16 lg:grid-cols-[1fr_1.05fr]">
      <div className="relative z-10 max-lg:order-2"><h1 className="text-[clamp(3rem,8vw,6.5rem)]">Welcome back</h1><p className="mt-4 max-w-[34ch] text-xl">Your wishes, letters and gifts are where you left them.</p>
        <form action={action} className="mt-8 grid max-w-lg gap-5">
          <Field label="Username">{(p) => <input {...p} name="username" required autoComplete="username" autoCapitalize="none" spellCheck={false} className="field" onChange={(e) => set({ ...v, username: e.target.value })} />}</Field>
          <Field label="Password" hint="We cannot reset a forgotten password.">{(p) => <input {...p} name="password" type="password" required autoComplete="current-password" className="field" onChange={(e) => set({ ...v, password: e.target.value })} />}</Field>
          <Notice state={state} />
          <div className="flex flex-wrap items-center gap-5"><Submit busy="Logging in">Log in</Submit><Link href="/register" className="link">Add my birthday instead</Link></div>
        </form></div>
      <div className="login-candle"><Candle lit={ready} who="you" /></div>
    </div>
  );
}
