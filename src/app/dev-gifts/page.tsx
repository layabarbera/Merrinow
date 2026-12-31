import { notFound } from "next/navigation";
import { Ad, First, Hook, Together, CandleShot, GiftStage, LampShot, PersonCake, Reel, WaysShot, YearCake } from "@/components/three/lazy";
import type { Finish, Phase, SceneName } from "@/lib/types";
/** Development only: used by scripts/thumbs.mjs to render catalog thumbnails, and by scripts/cake.mjs for the homepage cake. */
export default async function Page({ searchParams }: { searchParams: Promise<{ reel?: string; s?: string; cake?: string; lit?: string; p?: string; lamp?: string; ways?: string; candle?: string; night?: string; finish?: string; engraving?: string; date?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { reel, s = "cake", cake, lit, p, lamp, ways, candle, night, finish, engraving, date } = await searchParams;
  if (reel) return <><style>{"nextjs-portal{display:none}"}</style>{reel === "ad" ? <Ad /> : reel === "first" ? <First /> : reel === "hook" ? <Hook /> : reel === "together" ? <Together /> : <Reel />}</>;
  return <><style>{"html,body{background:transparent!important}nextjs-portal{display:none}"}</style>{candle ? <div className="size-[480px]"><CandleShot kind={candle} /></div> : ways ? <div className="size-[480px]"><WaysShot kind={ways} /></div> : lamp ? <div className="size-[480px]"><LampShot kind={lamp} /></div> : p ? <PersonCake phase={(p === "dark" ? "live" : p) as Phase} blown={p === "dark"} name="A sample" className="h-[760px] w-[660px]" /> : cake ? <YearCake color={Number(cake)} lit={!!lit} night={!!night} photo className="h-[800px] w-[1100px]" /> : <div id="shot" className="size-[480px]"><GiftStage scene={s as SceneName} name={s} given={{ finish: (finish as Finish) ?? null, engraving: engraving ?? null, serial: engraving ? 7 : null, date: date ?? "2027-01-01" }} className="size-full" /></div>}</>;
}
