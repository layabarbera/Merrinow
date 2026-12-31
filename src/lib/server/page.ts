import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getPublicPage, getViewer } from "./data";
import { svc } from "./supabase";
import type { BirthdayPage } from "../types";

export const findPage = cache(async (raw: string) => {
  const username = decodeURIComponent(raw).toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return null;
  const viewer = await getViewer();
  return viewer ? svc<BirthdayPage | null>("get_birthday_page", { p_username: username, p_viewer: viewer.id }) : getPublicPage(username);
});
/** For the send screens: anything outside the birthday window goes back to the page, which explains why. */
export async function openPage(raw: string, tester = false) {
  const page = await findPage(raw);
  if (!page) notFound();
  if (tester && page.is_owner) return page;
  if (page.phase !== "live" || page.is_owner) redirect(`/u/${page.username}`);
  return page;
}
