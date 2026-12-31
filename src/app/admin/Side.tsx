"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
const ICON: Record<string, string> = {
  home: "M4 11 12 4l8 7M6 10v10h12V10", users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7M18 15c2.5.8 4 2.7 4 6", cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", star: "m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.200L12 17l-5.6 3.1 1.2-6.200L3 9.600l6.3-.8z",
  flag: "M5 21V4h12l-2 4 2 4H5", camera: "M4 4h16v16H4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 7h.01", bag: "M5 8h14l1 13H4zM8.5 8V6a3.5 3.5 0 0 1 7 0v2", gift: "M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C8 7 7 3 9.5 3S12 7 12 7s0-4 2.5-4S16 7 12 7", chart: "M4 20h16M7 16v-5M12 16V6M17 16V9", gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M8 19.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5", list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
};
const MENU: [string, [string, string, string][]][] = [["", [["/admin", "Overview", "home"]]], ["Shop", [["/admin/orders", "Orders", "bag"], ["/admin/gifts", "Gifts", "gift"]]], ["People", [["/admin/users", "Users", "users"], ["/admin/birthdays", "Birthdays", "cal"], ["/admin/collections", "Winners", "star"]]], ["Content", [["/admin/moderation", "Moderation", "flag"], ["/admin/instagram", "Instagram", "camera"]]], ["System", [["/admin/analytics", "Analytics", "chart"], ["/admin/settings", "Settings", "gear"], ["/admin/audit", "Audit log", "list"]]]];
export function Side({ counts }: { counts: Record<string, number> }) {
  const path = usePathname(), bar = useRef<HTMLElement>(null);
  useEffect(() => { const b = bar.current, a = b?.querySelector<HTMLElement>("[aria-current]"); if (b && a) b.scrollLeft = a.offsetLeft - b.offsetLeft - (b.clientWidth - a.offsetWidth) / 2; }, [path]);
  return <nav ref={bar} aria-label="Admin" className="adm-nav">{MENU.map(([g, items]) => <div key={g}>{g && <p className="adm-group">{g}</p>}{items.map(([h, l, i]) => <Link key={h} href={h} className="adm-link" aria-current={path === h ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden><path d={ICON[i]} /></svg>{l}{counts[h] > 0 && <span className="adm-count" aria-label={`${counts[h]} waiting`}>{counts[h]}</span>}</Link>)}</div>)}</nav>;
}
