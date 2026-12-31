import type { Metadata } from "next";
import Link from "next/link";
import { Legal, Mail } from "@/components/ui/Legal";
import { getGifts } from "@/lib/server/data";
import { rupees } from "@/lib/format";
import { RARITY } from "@/lib/scenes";
export const metadata: Metadata = { title: "Digital gift terms", description: "How digital gifts, rarity and numbering work on Merrinow." };
export default async function Page() {
  const all = await getGifts(), cost = (k: string) => { const p = all.filter((g) => g.rarity === k).map((g) => g.price), [a, b] = [Math.min(...p), Math.max(...p)]; return !p.length ? "Not on sale" : a === b ? rupees(a) : `${rupees(a)} to ${rupees(b)}`; }, watch = all.find((g) => g.rarity === "legendary" && g.edition);
  return <Legal title="Digital gift terms" path="/digital-gifts"
    short={["Gifts are paid, and the price is shown before you pay.", "They are not refunded, and can never be turned into money.", "Rare gifts are numbered. A number is never used twice.", "Gifts can only be sent on the person’s birthday."]}
    sections={[
      ["What a digital gift is", <p>A digital gift is an animation that someone sends you on your birthday. You can open it, replay it, keep it in your collection and publish it if you want to. It is not money, a voucher, a cryptocurrency or an investment.</p>],
      ["Price and value", <><p>Each gift shows its price in Indian rupees, and you pay once. Prices can change, but never after you have paid. Your payment buys the delivery of an animation to one person. Gifts have no cash value. They cannot be sold, exchanged, transferred, refunded or turned into money, here or anywhere else.</p></>],
      ["Levels", <div className="legal-table"><table><thead><tr><th scope="col">Level</th><th scope="col">How many</th><th scope="col">Price now</th></tr></thead><tbody>{([["everyday", "No limit"], ["rare", "No limit. Each one has its own number"], ["oneday", "No limit on its one date, only for people born on it. Each has its own number"], ["legendary", watch ? `A fixed number for the year. ${watch.name}: ${watch.edition!.toLocaleString("en-IN")}` : "A fixed number for the year"]] as const).map(([k, a]) => <tr key={k}><td><strong>{RARITY[k].name}</strong></td><td>{a}</td><td>{cost(k)}</td></tr>)}</tbody></table></div>],
      ["Numbers", <p>Rare, one-day and legendary gifts are numbered in the order they are sent, across all of Merrinow. A number is never used twice, even if the gift is later deleted. Rarity describes how many exist. It is not a promise that a gift is worth anything in money.</p>],
      ["Sending", <ul><li>You can send gifts only on the person’s birthday, in their time zone.</li><li>You can send the same gift more than once, and each one is a separate payment.</li><li>A limited gift is held for you for about ten minutes while you pay.</li><li>Once paid for, a gift cannot be cancelled, taken back or changed.</li></ul>],
      ["Engravings and notes", <p>Engravings and notes follow the <Link className="link" href="/guidelines">community guidelines</Link>. We check for links and blocked words before you pay, so you are not charged for a gift we would refuse. A gift that breaks the rules can still be removed later, without a refund.</p>],
      ["Keeping your gifts", <p>A gift stays in your collection until you delete it, delete your account, or we remove it because it broke the rules. We may stop offering a gift, or improve how it looks. Copies people already have keep working for as long as Merrinow runs.</p>],
      ["Year-end surprise", <p>A friend who sends a gift counts once towards the <Link className="link" href="/year-end">year-end surprise</Link>, exactly like a friend who sends a free wish. Buying more gifts does not help.</p>],
      ["Questions", <p>Write to <Mail subject="Merrinow: digital gifts" />.</p>],
    ]} />;
}
