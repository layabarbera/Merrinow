import "server-only";
import { unstable_cache } from "next/cache";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { env } from "./env";
import { sessionClient, svc } from "./supabase";
import { dateIn, validZone } from "../dates";
import type { Gift, HomeData, PersonCard, Settings, Templates, Viewer } from "../types";

/** Shared, non-personal reads are cached briefly so a viral day does not become one query per visitor. */
function shared<A extends unknown[], T>(key: string, load: (...a: A) => Promise<T>) {
  return async (...args: A) => {
    await connection(); // never read or cache the database while building
    return env.cacheSeconds > 0 ? unstable_cache(load, [key], { revalidate: env.cacheSeconds, tags: [key] })(...args) : load(...args);
  };
}
export const getSettings = cache(shared("settings", () => svc<Settings>("get_settings")));
/** The visitor's time zone: told by their browser, else guessed by the host, else UTC. Decides what "today" means on screen only. */
export const getZone = cache(async () => {
  const told = (await cookies()).get("tz")?.value, guessed = (await headers()).get("x-vercel-ip-timezone");
  return [told, guessed].find(validZone) ?? "UTC";
});
const homeOn = shared("home", (p_today: string) => svc<HomeData>("home_data", { p_today }));
export const getHome = cache(async () => homeOn(dateIn((await getSettings()).now, await getZone())));
export const getCalendarCounts = shared("calendar", () => svc<Record<string, number>>("calendar_counts"));
export const getGifts = shared("gifts", () => svc<Gift[]>("list_gifts"));
/** What this person can be given right now. Not cached: numbered items run out. */
export const getGiftsFor = (p_username: string) => svc<Gift[]>("gifts_for", { p_username });
export const getTemplates = shared("templates", () => svc<Templates>("list_templates"));
export const getPeopleOn = shared("birthdays", (p_date: string, p_q: string, p_after: string | null, p_live = false) => svc<PersonCard[]>("list_birthdays", { p_date, p_q, p_after, p_live }));

/** The first ten people who registered for this date and chose to be listed. */
export const getFirstOn = shared("birthdays-first", (p_date: string) => svc<PersonCard[]>("first_birthdays", { p_date }));

/** The signed-in account, verified with Supabase Auth on every request. Null when signed out or suspended. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const { data } = await (await sessionClient()).auth.getUser();
  if (!data.user) return null;
  const viewer = await svc<Viewer | null>("viewer", { p_user: data.user.id });
  return viewer?.status === "active" ? viewer : null;
});
