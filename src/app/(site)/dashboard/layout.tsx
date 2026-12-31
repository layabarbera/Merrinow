import type { Metadata } from "next";
import { signOut } from "@/app/actions/auth";
import { Tabs } from "@/components/ui/Nav";
import { Shell } from "@/components/ui/Shell";
import { requireUser } from "@/lib/server/guard";
export const metadata: Metadata = { title: "My birthday", robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <Shell><div className="wrap pt-4"><Tabs label="My birthday" items={[["/dashboard", "Overview"], ["/dashboard/wishes", "Wishes"], ["/dashboard/letters", "Letters"], ["/dashboard/gifts", "Gifts"], ["/dashboard/wish-back", "Wish back"], ["/dashboard/settings", "Settings"]]} /><div className="pt-8">{children}</div><form action={signOut} className="mt-14 sm:hidden"><button className="link py-3">Log out</button></form></div></Shell>;
}
