import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { formToken, sha } from "@/lib/server/guard";
import { findPage } from "@/lib/server/page";
import { svc } from "@/lib/server/supabase";
import { RequestForm } from "./RequestForm";
export const metadata: Metadata = { title: "Send something in the post", robots: { index: false } };
const SAYS: Record<string, string> = { pending: "has not answered yet", approved: "said yes, and will contact you directly with the details", rejected: "said no this time", revoked: "has withdrawn permission. Please do not use any details you were given" };
export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const p = await findPage((await params).username);
  if (!p || p.is_owner || !p.gift_requests) notFound();
  const tokens = ((await cookies()).get("gift_requests")?.value ?? "").split(".").filter(Boolean).slice(-10);
  const mine = (await Promise.all(tokens.map((t) => svc<{ status: string; username: string } | null>("gift_request_status", { p_token: sha(t) })))).filter((r) => r?.username === p.username);
  return (
    <Shell><div className="wrap grid gap-x-16 gap-y-8 pt-6 lg:grid-cols-[1fr_1.15fr]">
      <div><h1 className="text-[clamp(2.75rem,7vw,6rem)]">Send {p.name} something real</h1>
      <p className="mt-5 max-w-[40ch] text-xl">We never show or store a postal address. You ask, {p.name} decides, and if it is a yes they contact you themselves.</p>
      {mine.map((r, i) => <p key={i} className="mt-5 rounded-2xl bg-raspberry p-4 font-semibold text-white">{p.name} {SAYS[r!.status]}.</p>)}
      <ol className="mt-8 grid gap-3 text-lg">{["You ask, and say how to reach you.", `${p.name} says yes or no.`, "If it is a yes, they message you and you post it yourself."].map((t, i) => <li key={t} className="flex items-center gap-4"><b className="grid h-11 w-11 flex-none place-items-center rounded-full bg-cherry font-display text-2xl font-normal text-white">{i + 1}</b>{t}</li>)}</ol>
      <p className="mt-6"><Link className="link" href="/physical-gifts">Read the safety advice first</Link></p></div>
      <div className="parcel"><RequestForm to={p.username} name={p.name} token={formToken()} /></div>
    </div></Shell>
  );
}
