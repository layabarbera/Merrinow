import type { Metadata } from "next";
import { SendNav } from "@/components/ui/SendNav";
import { Shell } from "@/components/ui/Shell";
import { getGiftsFor, getSettings, getViewer } from "@/lib/server/data";
import { formToken } from "@/lib/server/guard";
import { openPage } from "@/lib/server/page";
import { giftsOpen } from "@/lib/server/cashfree";
import { GiftForm } from "./GiftForm";
export const metadata: Metadata = { title: "Give a gift", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const p = await openPage((await params).username), [gifts, v, s] = await Promise.all([getGiftsFor(p.username), getViewer(), getSettings()]);
  return <Shell lights="off"><div className="wrap pt-6"><SendNav to={p.username} name={p.name} at="gift" gifts={giftsOpen(s)} /><GiftForm to={p.username} name={p.name} date={p.date} gifts={giftsOpen(s) ? gifts : []} token={formToken()} member={v?.name ?? null} /></div></Shell>;
}
