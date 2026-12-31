import Link from "next/link";
import type { ReactNode } from "react";
import { Shell } from "./Shell";
export const operator = () => ({ name: process.env.OPERATOR_NAME || "Etriq", email: process.env.OPERATOR_EMAIL || "nexlytestudio@gmail.com", address: process.env.OPERATOR_ADDRESS || null, phone: process.env.OPERATOR_PHONE || null });
export type Section = [title: string, body: ReactNode];
const PAGES = [["/docs", "How it all works"], ["/about", "About us"], ["/terms", "Terms of service"], ["/privacy", "Privacy policy"], ["/guidelines", "Community guidelines"], ["/digital-gifts", "Digital gift terms"], ["/refunds", "Payments and refunds"], ["/physical-gifts", "Physical gift safety"], ["/year-end", "Year-end surprise"], ["/data-deletion", "Delete your data"], ["/contact", "Contact and abuse"]];
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const Mail = ({ subject, children }: { subject?: string; children?: ReactNode }) => { const { email } = operator(); return <a className="link" href={`mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`}>{children ?? email}</a>; };
/** The phone number and address live here only, closed until someone asks. Cashfree needs them to be findable. */
export function BusinessDetails() {
  const o = operator(); if (!o.address && !o.phone) return null;
  return <details className="mt-4"><summary className="link w-fit cursor-pointer py-1 font-semibold">Business details</summary><p className="mt-2">{o.name}{o.address && <><br />{o.address}</>}{o.phone && <><br />Phone: {o.phone}</>}</p></details>;
}
/** One layout for every policy: what it says in short, a list of contents that stays in view, then the numbered detail. */
export function Legal({ title, path, updated = "31 December 2026", short, sections, top }: { title: string; path: string; updated?: string; short: ReactNode[]; sections: Section[]; top?: ReactNode }) {
  return (
    <Shell><article className="wrap pt-6 lg:pt-10">
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,7vw,6rem)]">{title}</h1>
      <p className="mt-5 text-lg font-semibold">Last updated {updated}</p>
      <section className="legal-short" aria-labelledby="short"><h2 id="short">In short</h2><ul>{short.map((s, i) => <li key={i}>{s}</li>)}</ul></section>
      {top}
      <div className="legal">
        <nav aria-label="On this page" className="legal-toc"><p>On this page</p><ol>{sections.map(([t]) => <li key={t}><a href={`#${slug(t)}`}>{t}</a></li>)}</ol></nav>
        <div className="panel prose-page legal-text">{sections.map(([t, body], i) => <section key={t} id={slug(t)}><h2><span>{i + 1}.</span> {t}</h2>{body}</section>)}</div>
      </div>
      <nav aria-label="Other policies" className="mt-12"><h2 className="mb-4 text-3xl">More to read</h2><div className="flex flex-wrap gap-2.5">{PAGES.filter(([h]) => h !== path).map(([h, l]) => <Link key={h} href={h} className="chip">{l}</Link>)}</div></nav>
    </article></Shell>
  );
}
