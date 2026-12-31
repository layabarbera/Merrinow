"use client";
import { useState } from "react";
import { GiftStage } from "@/components/three/lazy";
import { Rarity } from "@/components/ui/Rarity";
import { NIGHT } from "@/lib/scenes";
import type { Gift } from "@/lib/types";
export function GiftReveal({ gift, from, message }: { gift: Gift; from: string; message: string | null }) {
  const [run, setRun] = useState(0);
  return (
    <div>
      <div className={`overflow-hidden rounded-[2rem] ${NIGHT.includes(gift.scene) ? "bg-dark" : "bg-frosting"}`}><GiftStage scene={gift.scene} name={gift.name} run={run} given={gift.given} className="h-[52svh] min-h-80 w-full" /></div>
      <div className="mt-5 flex items-start justify-between gap-4"><div className="min-w-0"><Rarity gift={gift} className="mb-2" /><h1 className="text-4xl">{gift.name}</h1>{message && <p className="mt-2 whitespace-pre-wrap break-words text-xl">{message}</p>}<p className="mt-2 font-bold">{from}</p></div><button type="button" className="chip shrink-0" onClick={() => setRun(run + 1)}>Replay</button></div>
    </div>
  );
}
