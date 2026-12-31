import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { Logo } from "@/components/ui/Shell";
import { requireAdmin } from "@/lib/server/guard";
import { overview } from "./data";
import { Side } from "./Side";
import "./admin.css";
export const metadata: Metadata = { title: { default: "Admin", template: "%s, Admin" }, robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin(), { o, sales } = await overview(a.id);
  return (
    <div className="adm">
      <aside className="adm-side"><div className="adm-brand"><Logo /><span>Admin</span></div><Side counts={{ "/admin/orders": sales.totals.waiting, "/admin/moderation": o.open_reports + o.pending, "/admin/instagram": o.instagram_queue }} /></aside>
      <div className="min-w-0">
        <header className="adm-top"><form action="/admin/users" role="search"><input name="q" type="search" aria-label="Find a user" placeholder="Find a user by name or username" className="field" /></form>
          <nav aria-label="Account"><Link href="/">Open site</Link><Link href="/dashboard/settings">{a.username}</Link><form action={signOut}><button>Log out</button></form></nav></header>
        <main id="main" className="adm-main">{children}</main>
      </div>
    </div>
  );
}
