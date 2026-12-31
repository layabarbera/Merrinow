import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Shell } from "@/components/ui/Shell";
import { HelpForm } from "./HelpForm";
export const metadata: Metadata = { title: "My gift didn’t arrive", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const ref = String((await searchParams).ref ?? "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 40);
  return <Shell><div className="wrap grid items-center gap-x-14 gap-y-8 pt-6 lg:grid-cols-[1.15fr_1fr]">
    <div><h1 className="text-[clamp(3rem,7vw,6rem)]">Your gift didn’t arrive?</h1><p className="mt-5 max-w-[44ch] text-xl">Tell us the reference. We check your payment with Cashfree and deliver the gift by hand within 48 hours.</p><HelpForm start={ref} /><p className="mt-6 text-lg">Lost the reference? The payment ID from Cashfree works too. <Link className="link" href="/refunds">Payments and refunds</Link></p></div>
    <Image src="/gifts/giftbox.webp" alt="" width={960} height={960} priority sizes="(min-width: 1024px) 480px, 60vw" className="mx-auto w-3/5 max-lg:hidden lg:w-full" />
  </div></Shell>;
}
