"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
export function Tabs({ items, label, column = false }: { items: [string, string][]; label: string; column?: boolean }) {
  const path = usePathname(), bar = useRef<HTMLElement>(null);
  // Keep the current tab in view on small screens, moving only the bar and never the page.
  useEffect(() => { const b = bar.current, a = b?.querySelector<HTMLElement>("[aria-current]"); if (b && a) b.scrollLeft = a.offsetLeft - b.offsetLeft - (b.clientWidth - a.offsetWidth) / 2; }, [path]);
  return <nav ref={bar} aria-label={label} className={`flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] max-sm:-mx-5 max-sm:px-5 ${column ? "lg:flex-col lg:overflow-visible" : ""}`}>{items.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className="chip shrink-0">{l}</Link>)}</nav>;
}
export function Confirm({ message, ...p }: { message: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }} />;
}
