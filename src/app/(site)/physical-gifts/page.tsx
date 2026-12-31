import type { Metadata } from "next";
import Link from "next/link";
import { Legal, Mail } from "@/components/ui/Legal";
export const metadata: Metadata = { title: "Physical gift safety", description: "How requests to send a real present work, and how to stay safe." };
export default function Page() {
  return <Legal title="Physical gift safety" path="/physical-gifts"
    short={["Only for people aged 18 or over, and only if they switch it on.", "We never ask for, store or show a postal address.", "You decide who gets an answer, and you can change your mind.", "Never pay to receive a gift."]}
    sections={[
      ["How it works", <ol><li>You turn on gift requests in settings. They are off unless you do.</li><li>Someone sends a request with their name, a way to reach them and, if they like, a reason.</li><li>You approve or reject it. You see their contact details only if you approve.</li><li>You contact them yourself and agree the rest, outside Merrinow.</li></ol>],
      ["Before you share an address", <ul><li>Check that it really is who you think it is, in a way you already trust, such as a call to a number you had before.</li><li>Choose a workplace, parcel locker or pick-up point rather than your home.</li><li>Share only what a delivery needs.</li><li>If anything feels wrong, reject the request. You do not owe anyone a reason.</li></ul>],
      ["Common scams", <ul><li>“Pay a small customs or delivery fee first.” Do not pay to receive a gift.</li><li>“Send me the code you just received.” Never share codes, passwords or bank details.</li><li>“Click this link to choose your gift.” Do not enter card or login details.</li></ul>],
      ["If you are sending", <ul><li>Do not press someone who says no or does not answer.</li><li>Do not send anything illegal, dangerous, perishable or live.</li><li>Do not share or keep their address after the gift has arrived.</li></ul>],
      ["Changing your mind", <p>You can revoke an approval in settings. This deletes the sender’s contact details from Merrinow and closes the request. It cannot take back an address you have already given them.</p>],
      ["What we do not do", <p>We do not sell, check, pack, ship, track or insure anything. We cannot promise that a gift will arrive or that it will be safe or suitable. Any agreement is between the two of you.</p>],
      ["Under 18", <p>People under 18 cannot turn this feature on. If you are under 18 and someone asks for your address, do not give it. Tell an adult you trust, and report it.</p>],
      ["Report a problem", <p>Use the Report link on the page or message, or write to <Mail subject="Merrinow: unsafe gift request" />. If you feel in danger, contact your local emergency services first. More on <Link className="link" href="/contact">contact and abuse</Link>.</p>],
    ]} />;
}
