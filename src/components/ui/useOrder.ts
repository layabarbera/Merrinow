"use client";
import { useEffect, useState } from "react";
import { finishGift } from "@/app/actions/gifts";
import type { OrderState } from "@/lib/types";
/** Keeps asking until a payment is settled: quickly at first, then less often, for about ten minutes. A dropped connection or a
 *  server that is restarting only costs one question. Coming back to the tab asks at once. */
export function useOrder(ref: string | undefined, wait: boolean) {
  const [order, setOrder] = useState<OrderState | null>(null), [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!ref || !wait) return;
    let on = true, busy = false, n = 0, lost = 0, timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      if (!on || busy) return; clearTimeout(timer); busy = true;
      const o = await finishGift(ref, false).then((x) => { lost = 0; return x; }, () => { lost++; return null; });
      // After an update of the site, a page opened before it can no longer ask. A fresh page can.
      if (on && lost > 2 && await fetch(`/gift-sent?ref=${ref}`, { method: "HEAD" }).then((r) => r.ok, () => false)) { const fresh = new URL("/gift-sent", location.origin); fresh.searchParams.set("ref", ref); return location.replace(fresh); }
      busy = false; if (!on) return;
      if (o && o.status !== "created") return setOrder(o);
      n++; if (n === 12) setSlow(true); if (n < 45) timer = setTimeout(ask, n < 10 ? 2500 : 15000);
    };
    const back = () => { if (document.visibilityState === "visible") void ask(); };
    timer = setTimeout(ask, 1500); addEventListener("online", back); document.addEventListener("visibilitychange", back);
    return () => { on = false; clearTimeout(timer); removeEventListener("online", back); document.removeEventListener("visibilitychange", back); };
  }, [ref, wait]);
  return { order, slow };
}
