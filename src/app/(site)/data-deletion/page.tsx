import type { Metadata } from "next";
import Link from "next/link";
import { Legal, Mail } from "@/components/ui/Legal";
import { getViewer } from "@/lib/server/data";
export const metadata: Metadata = { title: "Delete your data", description: "How to delete your Merrinow account or a single item, and what happens next." };
export default async function Page() {
  const v = await getViewer();
  return <Legal title="Delete your data" path="/data-deletion"
    short={["You can delete your account yourself, in about a minute.", "It happens immediately and cannot be undone.", "Your whole collection goes with it.", "What you sent to other people stays with them."]}
    top={<div className="mt-6 flex flex-wrap items-center gap-4"><Link href={v ? "/dashboard/settings" : "/login"} className="btn">{v ? "Open my settings" : "Log in to delete my account"}</Link></div>}
    sections={[
      ["Delete your account", <ol><li>Log in and open <Link className="link" href="/dashboard/settings">settings</Link>.</li><li>Go to Delete account at the bottom.</li><li>Type your username and your password.</li><li>Confirm. You are logged out everywhere and the account is gone.</li></ol>],
      ["Before you do", <p>Save anything you want to keep, such as letters. We cannot bring a deleted account back, and your numbered gifts will not be given out again.</p>],
      ["What is deleted and what stays", <div className="legal-table"><table><thead><tr><th scope="col">Deleted straight away</th><th scope="col">Stays</th></tr></thead><tbody>{[["Your login, profile, birthday and settings", "Wishes, letters and gifts you sent. They belong to the person who got them. They are no longer linked to you, but the name you typed stays on them"], ["Every wish, letter and gift you received", "Records of moderation decisions and reports, without your profile"], ["Gift requests you received", "The scrambled code of a blocked sender, so the block keeps working"], ["Your link to orders for gifts you received", "Records of completed payments, which tax law can require us to keep"], ["Your place in any Instagram post not yet published", "Posts already published on Instagram. Ask us to take them down"]].map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>],
      ["Backups", <p>Copies may remain in routine database backups until those backups expire. We do not use them to bring deleted accounts back.</p>],
      ["Delete just one thing", <p>Open your collection, choose the wish, letter or gift, and press Delete. You can also hide your page or leave search in settings without deleting anything.</p>],
      ["Remove something you sent", <p>Write to <Mail subject="Merrinow: remove something I sent" /> with the username of the person, the day you sent it, the name you used and roughly what it said, so that we can find it.</p>],
      ["If you cannot log in", <p>We have no email address or phone number to check who you are, so we may not be able to confirm that an account is yours. Write to <Mail subject="Merrinow: delete my account" /> with your username and anything that helps to show it is yours. Never send us your password.</p>],
      ["For a child", <p>If you are a parent or guardian and want a child’s account removed, write to <Mail subject="Merrinow: a child's account" /> with the username.</p>],
    ]} />;
}
