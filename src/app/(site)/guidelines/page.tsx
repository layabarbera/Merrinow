import type { Metadata } from "next";
import Link from "next/link";
import { Legal, Mail } from "@/components/ui/Legal";
export const metadata: Metadata = { title: "Community guidelines", description: "What is welcome on Merrinow, what is not, and what happens when rules are broken." };
export default function Page() {
  return <Legal title="Community guidelines" path="/guidelines"
    short={["Someone will read this on their birthday. Write it for them.", "Jokes are great when they would laugh too.", "Many people here are young. Keep everything suitable for them.", "See something wrong? Press Report."]}
    sections={[
      ["What we love", <ul><li>Memories, thank-yous, inside jokes and real compliments.</li><li>Wishes to strangers, when they are friendly and ask for nothing back.</li><li>Letters that say the thing you never get round to saying.</li></ul>],
      ["Bullying and hate", <p>No threats, insults, humiliation or pressure, and no attacks on who someone is, such as their race, religion, caste, nationality, disability, gender or sexuality. “Only joking” does not make it fine.</p>],
      ["Sexual content", <p>None, of any kind, to anyone. Sexual messages to or about a person under 18 are removed at once, the sender is blocked, and we may report it to the authorities.</p>],
      ["Private information", <p>Do not send or publish addresses, phone numbers, passwords, documents or secrets about anyone, including yourself.</p>],
      ["Harm and danger", <p>Do not encourage self-harm, violence, dangerous dares or illegal activity.</p>],
      ["Honesty", <ul><li>Do not pretend to be another person, a brand or a member of our team. Sending anonymously is fine. Using someone else’s name is not.</li><li>No adverts, scams, chain messages or requests for money.</li><li>Do not send gifts to yourself, or use fake visitors to fill a collection.</li></ul>],
      ["Names and pages", <p>The same rules apply to display names, usernames, engravings and anything you publish on your page.</p>],
      ["How we check", <p>Messages with links or certain words wait for a moderator before they are delivered. Limits stop one person from flooding someone. The person who receives a message can always hide, delete or report it.</p>],
      ["What happens if you break the rules", <p>Depending on how serious it is, we can remove the message, block the sender, take down a page, or suspend or delete an account.</p>],
      ["Reporting and appeals", <p>Use the Report link on a page or message, or see <Link className="link" href="/contact">contact and abuse</Link>. We do not tell people who reported them. If we removed something of yours by mistake, write to <Mail subject="Merrinow: please look again" />.</p>],
      ["If someone is in danger", <p>Contact your local emergency services first. We cannot respond quickly enough to help in an emergency.</p>],
    ]} />;
}
