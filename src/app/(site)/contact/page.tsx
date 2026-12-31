import type { Metadata } from "next";
import Link from "next/link";
import { CopyMail } from "@/components/ui/CopyMail";
import { FollowLink } from "@/components/ui/Follow";
import { BusinessDetails, Legal, Mail, operator } from "@/components/ui/Legal";
export const metadata: Metadata = { title: "Contact and abuse", description: "How to reach Merrinow and report abuse." };
const WHY = [["Report abuse", "Bullying, threats, sexual content, or someone pretending to be you.", "Merrinow: report abuse", "The page or message link:\n\nWhat happened:\n", "bg-cherry text-white"], ["Privacy and data", "Get a copy of your information, correct it or remove it.", "Merrinow: my information", "My username:\n\nWhat I would like:\n", "bg-raspberry text-white"], ["Wrong birthday", "Birthdays lock when you join. We can correct a genuine mistake.", "Merrinow: wrong birthday", "My username:\n\nMy birthday should be (day, month, year):\n\nWhat went wrong:\n", "bg-butter text-wine"], ["Anything else", "Questions, ideas, press or something that is broken.", "Merrinow: hello", "", "bg-cream text-wine"]];
export default function Page() {
  const o = operator();
  return <Legal title="Contact and abuse" path="/contact"
    short={[<>Write to us at <strong>{o.email}</strong>.</>, "To report a page or a message, the Report link next to it is quickest.", "If someone is in danger, contact local emergency services first."]}
    top={<><div className="mt-6"><CopyMail email={o.email} /></div><div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3"><FollowLink /><p className="max-w-[46ch]">Birthdays and news are on Instagram, and you can message us there too. For reports, payments and privacy, please use email so nothing gets lost.</p></div><ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{WHY.map(([t, d, subject, body, look]) => <li key={t}><a href={`mailto:${o.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ""}`} className={`flex h-full flex-col rounded-[1.75rem] p-6 transition-transform duration-200 hover:-translate-y-1 hover:-rotate-1 ${look}`}><span className="font-display text-3xl leading-none">{t}</span><span className="mt-3">{d}</span><span className="mt-auto pt-5 font-bold underline decoration-2 underline-offset-4">Write an email</span></a></li>)}</ul></>}
    sections={[
      ["Report from the page", <p>Press Report on a birthday page or on a message you received, and choose what is wrong. It goes straight to our moderators, with the right page or message attached. The person is not told who reported them.</p>],
      ["Report by email", <><p>Write to <Mail subject="Merrinow: report abuse" /> and include:</p><ul><li>the link to the page, or the username;</li><li>what was said or done, and when;</li><li>a screenshot, if you have one. Do not send sexual images of anyone under 18, even as evidence. Describe it instead.</li></ul></>],
      ["What we do with a report", <p>A moderator reads it and can remove the content, block the sender, take down the page or suspend the account. We may keep a record so that we can act if it happens again.</p>],
      ["Complaints", <p>If you are unhappy with a payment, a decision or how we handled your information, write to <Mail subject="Merrinow: complaint" /> with “Complaint” in the subject, your username or gift reference, and what you would like us to do. We confirm that we have it within 48 hours and give you an answer within one month.</p>],
      ["Emergencies", <p>We cannot respond quickly enough to help in an emergency. If you or someone else is in danger, contact your local emergency services. If you are young, tell an adult you trust as well.</p>],
      ["Forgotten passwords", <p>We cannot reset a password, because we have no email address or phone number to check who you are. Please do not send us your password. We will never ask for it.</p>],
      ["Legal notices", <><p>Copyright, legal and authority requests also go to <Mail subject="Merrinow: legal notice" />. Tell us who you are, what the request is about and the exact link.</p><p>To delete your account, see <Link className="link" href="/data-deletion">delete your data</Link>.</p><BusinessDetails /></>],
    ]} />;
}
