"use client";
import Image from "next/image";
import { useState } from "react";
import { GiftStage } from "@/components/three/lazy";
import { Rarity, supply } from "@/components/ui/Rarity";
import { rupees } from "@/lib/format";
import { NIGHT, thumb } from "@/lib/scenes";
import type { Gift } from "@/lib/types";
export function GiftShow({ gifts, today }: { gifts: Gift[]; today: string }) {
  const [id, setId] = useState((gifts.find((g) => g.drop === today) ?? gifts.find((g) => g.rarity === "legendary") ?? gifts[0]).id), [run, setRun] = useState(0) /* 0: nothing 3D has been loaded */, g = gifts.find((x) => x.id === id)!;
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <div className={`relative grid content-center overflow-hidden rounded-[2.5rem] ${NIGHT.includes(g.scene) ? "bg-dark" : "bg-blush"}`}>{run > 0 ? <GiftStage scene={g.scene} name={g.name} run={run} given={{ date: today }} className="h-[26rem] w-full lg:h-[36rem]" />
        : <div className="grid h-[26rem] w-full place-items-center lg:h-[36rem]"><Image src={`/gifts/${g.scene}.webp`} alt={g.name} width={960} height={960} sizes="(min-width: 1024px) 560px, 90vw" className="h-[23rem] w-full object-contain lg:h-[32rem]" /></div>}
        <button type="button" className="btn absolute bottom-6 left-6" onClick={() => setRun(run + 1)}>{run ? "Play again" : "Play it"}</button></div>
      <div className="grid content-between gap-6">
        <div aria-live="polite"><Rarity gift={g} className="mb-3" /><h3 className="text-4xl">{g.name} <span className="whitespace-nowrap text-cherry">{rupees(g.price)}</span></h3><p className="mt-2 text-lg">{g.description}</p>{g.rarity !== "everyday" && <p className="mt-2 text-lg font-bold">{g.drop && g.drop < today ? "Its day has passed. It will never be given again." : supply(g)}</p>}{g.engravable && <p className="mt-2 text-lg">You choose the finish and the engraving.</p>}</div>
        <div role="group" aria-label="Choose a gift" className="grid grid-cols-3 gap-3">{gifts.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => { setId(x.id); setRun(run + 1); }} className={`flex flex-col rounded-3xl p-1.5 text-center transition-transform duration-200 hover:-rotate-2 hover:scale-105 ${x.id === id ? "bg-cherry text-white" : "bg-cream"}`}><Image src={thumb(x)} alt="" width={260} height={260} unoptimized={!!x.thumbnail} className={`w-full rounded-[1.15rem] ${NIGHT.includes(x.scene) ? "bg-dark" : "bg-blush"}`} /><span className="grid flex-1 place-items-center px-1 py-2 font-bold leading-tight">{x.name}</span></button>)}</div>
      </div>
    </div>
  );
}
