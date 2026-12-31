import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FollowLink } from "@/components/ui/Follow";
import { Logo } from "@/components/ui/Shell";
import { getViewer } from "@/lib/server/data";
import { LoginForm } from "./LoginForm";
export const metadata: Metadata = { title: "Log in" };
/** Outside the shell, so admins can still reach it during maintenance. */
export default async function Page() {
  if (await getViewer()) redirect("/dashboard");
  return <main data-lights="off" className="min-h-dvh overflow-hidden bg-dark text-cream"><div className="wrap flex min-h-dvh flex-col py-6"><Logo /><div className="my-auto"><LoginForm /></div><p><FollowLink className="link py-2 font-semibold" /></p></div></main>;
}
