import type { Metadata } from "next";
import Link from "next/link";
import { CoffeeLink } from "@/components/ui/Coffee";
import { Legal, Mail, operator } from "@/components/ui/Legal";
import { rupees } from "@/lib/format";
import { getGifts } from "@/lib/server/data";
export const metadata: Metadata = { title: "About us", description: "What Merrinow is, who runs it and what it sells." };
export default async function Page() {
  const o = operator(), gifts = (await getGifts()).filter((g) => g.rarity !== "oneday");
  return <Legal title="About us" path="/about"
    short={["Merrinow gives everyone a birthday page for 2027.", "Pages, wishes and letters are free.", "We sell one thing: digital gifts, from the prices below.", `Merrinow is run by ${o.name}.`]}
    sections={[
      ["What Merrinow is", <p>The 365 Days challenge runs from 1 January to 31 December 2027. You add your birthday and get a page with its own link. On your day, from midnight to midnight where you live, anyone with the link can send you a wish, a letter or a digital gift. You keep what you receive.</p>],
      ["What we sell", <><p>Digital gifts are 3D animations that one person buys for another on their birthday. They arrive on that person’s page, normally within seconds of payment. Nothing is posted or shipped.</p><div className="legal-table"><table><thead><tr><th scope="col">Gift</th><th scope="col">Price</th></tr></thead><tbody>{gifts.map((g) => <tr key={g.id}><td><strong>{g.name}</strong></td><td>{rupees(g.price)}</td></tr>)}</tbody></table></div><p>The <Link className="link" href="/digital-gifts">digital gift terms</Link> and <Link className="link" href="/refunds">payments and refunds</Link> pages have the details.</p></>],
      ["What we do not do", <ul><li>Digital gifts are not money. They cannot be sold, exchanged or cashed in.</li><li>We do not sell or deliver physical presents.</li><li>We do not show advertising or sell your information.</li></ul>],
      ["How to support it", <><p>If you like Merrinow, you can buy its maker a coffee. The money goes to them through Buy Me a Coffee, not through our gift shop. It is a voluntary thank-you: it does not buy a digital gift, unlock anything, or count towards the year-end surprise.</p><p><CoffeeLink /></p></>],
      ["Who runs it", <><p>Merrinow is run by {[o.name, o.address].filter(Boolean).join(", ")}.</p><p>Email <Mail subject="Merrinow: hello" />{o.phone && <>, or call <a className="link" href={`tel:${o.phone.replace(/[^+\d]/g, "")}`}>{o.phone}</a></>}. The <Link className="link" href="/contact">contact page</Link> covers abuse reports and privacy requests.</p></>],
    ]} />;
}
