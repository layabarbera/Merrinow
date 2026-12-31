import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { GiftReveal } from "@/components/ui/GiftReveal";
import { Report } from "@/components/ui/Report";
import { Share } from "@/components/ui/Share";
import { Shell } from "@/components/ui/Shell";
import { Strings } from "@/components/ui/Strings";
import { env } from "@/lib/server/env";
import { svc } from "@/lib/server/supabase";
import type { SharedItem } from "@/lib/types";
type P = { params: Promise<{ id: string }> };
const find = cache(async (id: string) => (/^[0-9a-f-]{36}$/.test(id) ? svc<SharedItem | null>("get_shared_item", { p_id: id }) : null));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const i = await find((await params).id);
  if (!i) return { title: "Not shared" };
  return { title: `A ${i.kind} for ${i.recipient}`, description: `${i.recipient} shared a birthday ${i.kind}.`, robots: { index: false } };
}
export default async function Page({ params }: P) {
  const i = await find((await params).id);
  if (!i) notFound();
  const from = i.from ?? "Someone who loves you";
  return (
    <Shell lights="off"><div className="their-page"><Strings lit /><div className="wrap max-w-3xl pb-4 pt-24 sm:pt-32">
      {i.gift ? <GiftReveal gift={i.gift} from={from} message={i.message} /> : i.kind === "letter"
        ? <div className={`desk-paper min-h-0! paper paper-${i.paper}`}>{`Dear ${i.to},\n\n${i.message}\n\n${from}`}</div>
        : <figure className="big-note"><blockquote className={`whitespace-pre-wrap break-words font-hand font-semibold leading-tight ${(i.message ?? "").length > 160 ? "text-[clamp(1.4rem,3vw,2rem)]" : "text-[clamp(2rem,5vw,3.5rem)]"}`}>{i.message}</blockquote><figcaption className="mt-8 text-xl font-bold">{from}</figcaption></figure>}
      <p className="my-10 text-xl">For <Link className="link" href={`/u/${i.username}`}>{i.recipient}</Link>, who chose to share it.</p>
      <div className="share-box"><Share url={`${env.siteUrl}/m/${i.id}`} messages={[["Sweet", `Look at this birthday ${i.kind} for ${i.recipient}. 💛`], ["Short", `A birthday ${i.kind} for ${i.recipient} 🎂`]]} /></div>
      <p className="mt-10"><Link className="btn btn-butter" href={`/u/${i.username}`}>See {i.recipient}’s page</Link></p><div className="mt-8"><Report kind={i.kind} target={i.id} /></div>
    </div></div></Shell>
  );
}
