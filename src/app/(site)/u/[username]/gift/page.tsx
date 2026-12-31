import type { Metadata } from "next";
import Link from "next/link";
import { SendNav } from "@/components/ui/SendNav";
import { Shell } from "@/components/ui/Shell";
import { getGiftsFor, getSettings, getViewer } from "@/lib/server/data";
import { formToken } from "@/lib/server/guard";
import { openPage } from "@/lib/server/page";
import { giftsOpen } from "@/lib/server/cashfree";
import { GiftForm } from "./GiftForm";
export const metadata: Metadata = { title: "Give a gift", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const v = await getViewer(), p = await openPage((await params).username, v?.is_test), [gifts, s] = await Promise.all([getGiftsFor(p.username), getSettings()]);
  const tester = !!v?.is_test && p.is_owner, open = tester || giftsOpen(s);
  return <Shell lights="off"><div className="wrap pt-6">{tester ? <p className="mb-8 rounded-2xl bg-butter px-5 py-4 text-lg font-semibold text-wine">Test account: you can buy any gift here on any day, and it arrives in <Link className="link" href="/dashboard/gifts">your gifts</Link>. Everyone else can only buy on a person’s birthday.</p> : <SendNav to={p.username} name={p.name} at="gift" gifts={open} />}<GiftForm to={p.username} name={p.name} date={p.date} gifts={open ? gifts : []} token={formToken()} member={v?.name ?? null} /></div></Shell>;
}
