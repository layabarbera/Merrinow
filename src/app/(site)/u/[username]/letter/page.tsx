import type { Metadata } from "next";
import { SendNav } from "@/components/ui/SendNav";
import { Shell } from "@/components/ui/Shell";
import { getTemplates, getSettings, getViewer } from "@/lib/server/data";
import { formToken } from "@/lib/server/guard";
import { openPage } from "@/lib/server/page";
import { giftsOpen } from "@/lib/server/cashfree";
import { LetterForm } from "./LetterForm";
export const metadata: Metadata = { title: "Write a letter", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const p = await openPage((await params).username), [t, v, s] = await Promise.all([getTemplates(), getViewer(), getSettings()]);
  return <Shell lights="off"><div className="wrap pt-6"><SendNav to={p.username} name={p.name} at="letter" gifts={giftsOpen(s)} /><LetterForm to={p.username} name={p.name} templates={t.letters} token={formToken()} member={v?.name ?? null} /></div></Shell>;
}
