"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Counts from the server's clock, so a wrong device clock changes nothing. */
export function Countdown({ to, now, today = false }: { to: string; now: string; /** Counting down the last hours, so without days. */ today?: boolean }) {
  const [left, setLeft] = useState(() => Math.max(0, Date.parse(to) - Date.parse(now)));
  const router = useRouter();
  useEffect(() => {
    const start = performance.now(), total = Date.parse(to) - Date.parse(now);
    const id = setInterval(() => { const l = total - (performance.now() - start); setLeft(Math.max(0, l)); if (l <= 0) { clearInterval(id); router.refresh(); } }, 1000);
    return () => clearInterval(id);
  }, [to, now, router]);
  const s = Math.floor(left / 1000), parts = [[Math.floor(s / 86400), "days"], [Math.floor(s / 3600) % 24, "hours"], [Math.floor(s / 60) % 60, "minutes"], [s % 60, "seconds"]].slice(today && s < 86400 ? 1 : 0) as [number, string][];
  return (
    <div role="timer" aria-label={`${parts[0].join(" ")}, ${parts[1].join(" ")} left`} className={`count ${today ? "is-today" : ""}`}>
      {parts.map(([n, l]) => <div key={l} ><b key={n}>{String(n).padStart(2, "0")}</b><span>{l}</span></div>)}
    </div>
  );
}
