import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { getSettings, getViewer } from "@/lib/server/data";
import { formToken, readClaims } from "@/lib/server/guard";
import { findPage } from "@/lib/server/page";
import { RegisterForm } from "./RegisterForm";
export const metadata: Metadata = { title: "Add your birthday" };
export default async function Page({ searchParams }: { searchParams: Promise<{ for?: string; day?: string; month?: string }> }) {
  if (await getViewer()) redirect("/dashboard");
  const settings = await getSettings(), claims = await readClaims(), { for: who, day, month } = await searchParams, upTo = (v: unknown, max: number) => (/^\d{1,2}$/.test(String(v)) && Number(v) >= 1 && Number(v) <= max ? String(Number(v)) : "");
  const wished = claims.length ? (who ? (await findPage(who))?.name ?? "" : "") : null;
  return (
    <Shell><div className="wrap pt-6">
      {settings.registration_enabled ? <RegisterForm token={formToken()} day={upTo(day, 31)} month={upTo(month, 12)} wished={wished} thisYear={Number(settings.today.slice(0, 4))} /> : <div className="panel max-w-2xl p-8"><h1 className="text-5xl">Registration is closed</h1><p className="mt-3">You can still visit birthday pages and send wishes.</p></div>}
    </div></Shell>
  );
}
