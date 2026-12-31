"use client";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
const local = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
/** Tells the server which day it is for this visitor, and redraws the page once if the first guess was wrong. */
export function TimeZone({ used }: { used: string }) {
  const router = useRouter();
  useEffect(() => { const z = local(); if (z === used) return; document.cookie = `tz=${z}; path=/; max-age=31536000; samesite=lax`; if (document.cookie.includes(`tz=${z}`)) router.refresh(); }, [used, router]);
  return null;
}
/** The zone a new birthday page will use, shown because it cannot change later. */
export function ZoneField() {
  const z = useSyncExternalStore(() => () => {}, local, () => "");
  return <><input type="hidden" name="tz" value={z} /><p className="text-base text-(--soft)">Your day runs from midnight to midnight {z ? <>in <strong>{z.replace(/^.*\//, "").replace(/_/g, " ")}</strong> time</> : "where you are"}. That locks too.</p></>;
}
