import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Legal, Mail, operator } from "@/components/ui/Legal";
import { getSettings } from "@/lib/server/data";
export const metadata: Metadata = { title: "Year-end surprise", description: "How the 50 people are chosen at the end of 2027." };
export default async function Page() {
  if (!(await getSettings()).surprise_enabled) notFound();
  return <Legal title="Year-end surprise" path="/year-end"
    short={["50 people each get something valuable from us when 2027 ends.", "They are the 50 who heard from the most different friends.", "A free wish counts as much as a paid gift, so spending money does not help.", "What is it? We are not telling."]}
    sections={[
      ["Who takes part", <p>Everyone with an active birthday page takes part automatically, for free. You do not need to buy anything, and nobody has to buy anything for you. People who run Merrinow, and their admin accounts, cannot win.</p>],
      ["How we count", <ul><li>We count how many different people sent you something on your birthday: a wish, a letter or a gift.</li><li>Each person counts once. Ten gifts from one friend count the same as one free wish from them.</li><li>Rare or expensive gifts do not count for more.</li><li>Anything you delete, or that was removed for breaking the rules, does not count.</li></ul>],
      ["How the 50 are chosen", <p>After the year ends, we list everyone by that number and check the top of the list by hand. Messages you sent to yourself, or that came from fake visitors or fake accounts, are taken out. The top 50 genuine people are chosen. If people are level, the one with more senders who have Merrinow accounts comes first.</p>],
      ["When", <p>Counting starts once the last birthday of 2027 has ended everywhere in the world, at 12:00 UTC on 1 January 2028.</p>],
      ["How you will know", <p>We do not have your email address or phone number. If you are one of the 50, you will see a message on your own Merrinow dashboard when you log in, with how to claim. So log in during January 2028.</p>],
      ["Claiming", <ul><li>We will ask for only what we need to get it to you.</li><li>If you are under 18, a parent or guardian needs to agree first.</li><li>If the law where you live does not let us send it, or we cannot reach you after a reasonable time, we may choose the next person.</li><li>It cannot be swapped for money or passed to someone else.</li></ul>],
      ["Privacy", <p>We will not publish the names of the people chosen unless they agree. Only admins can see the list.</p>],
      ["Fair play", <p>Using scripts, fake accounts or several browsers to add senders means they do not count, and the account may be suspended.</p>],
      ["Who runs it", <p>This is run by {operator().name}. It has no connection with Cashfree, Instagram, WhatsApp or any other company. Questions: <Mail subject="Merrinow: year-end surprise" />.</p>],
    ]} />;
}
