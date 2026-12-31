"use client";
import { FollowLink } from "@/components/ui/Follow";
import { Candle } from "@/components/ui/Candle";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main data-lights="off" className="grid min-h-dvh content-center overflow-hidden bg-dark text-cream"><div className="wrap grid items-center gap-x-12 py-10 lg:grid-cols-[1.2fr_1fr]">
    <div><h1 className="text-[clamp(3.5rem,9vw,7.5rem)]">That did not load</h1><p className="mt-6 max-w-[42ch] text-xl">Something broke on our side and we have logged it. Nothing you received is lost.</p><button className="btn btn-butter mt-8" onClick={reset}>Light it again</button><p className="mt-6"><FollowLink className="link py-2 font-semibold" /></p></div>
    <Candle lit={false} className="mx-auto w-[min(70vw,30rem)] max-lg:order-first max-lg:-mb-6" />
  </div></main>;
}
