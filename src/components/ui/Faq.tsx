import Image from "next/image";
import Link from "next/link";
const LIST = [["Do I need an account to send a wish?", "No. Open their page on their birthday, write, and send. If you make a page afterwards, they can see it was you and wish you back."],
  ["Does it cost anything?", "Your page, wishes and letters are free. Digital gifts are paid, from ₹9, and you pay through Cashfree by UPI or card."],
  ["What makes a gift rare?", "How many exist. Rare gifts are numbered, some have a limit for the whole year, and some can only be given on one date. They cannot be sold or turned into money."],
  ["What if a gift I paid for doesn’t arrive?", "Tell us with your reference on the gift help page. We check the payment and deliver it by hand within 48 hours. Gifts are not refunded."],
  ["What is the year-end surprise?", "When 2027 ends, the 50 people who heard from the most different friends each get something valuable from us. A free wish counts as much as a gift. We are keeping what it is to ourselves."],
  ["How can I support Merrinow?", "Buy me a coffee with the round button in the corner, or the one at the bottom of any page. It is a thank-you: it does not buy a gift or help anyone win the year-end surprise."],
  ["Who can read what I send?", "Only the person you sent it to. It becomes public only if they choose to publish it."],
  ["Does anyone see how old I am?", "No. Pages show the day and month. Your birth year is never shown to anyone."],
  ["I was born on 29 February. What happens?", "2027 is not a leap year, so your candle is lit on 28 February."],
  ["What if I forget my password?", "We have no email or phone number for you, so we cannot reset it. Save it somewhere safe."],
  ["What happens after 2027?", "New wishes stop on 31 December 2027. You can still log in and revisit your collection, as described in the privacy policy."]];
export function Faq() {
  return (
    <section className="wrap grid gap-8 pt-20 lg:grid-cols-[1fr_1.5fr] lg:gap-16 lg:pt-28" aria-labelledby="faq">
      <div className="relative lg:sticky lg:top-8 lg:self-start"><h2 id="faq" className="max-w-[9ch] text-[clamp(2.75rem,6vw,5.25rem)]">Good questions</h2><Image src="/gifts/teddy.webp" alt="" width={960} height={960} sizes="(min-width: 1024px) 400px, 200px" className="faq-bear -mb-4 max-lg:absolute max-lg:-right-3 max-lg:bottom-0 max-lg:w-36 lg:-ml-8 lg:w-[25rem]" /></div>
      <div className="grid content-start gap-3">{LIST.map(([q, a], i) => <details key={q} name="faq" open={i === 0} className="faq"><summary>{q}<span aria-hidden className="plus font-display text-3xl leading-none">+</span></summary><p>{a}</p></details>)}<p className="mt-3 text-lg">Want every detail? <Link className="link font-semibold" href="/docs">Read how it all works</Link>.</p></div>
    </section>
  );
}
