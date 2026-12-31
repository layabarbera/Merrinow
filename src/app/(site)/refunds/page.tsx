import type { Metadata } from "next";
import Link from "next/link";
import { Legal, Mail, operator } from "@/components/ui/Legal";
export const metadata: Metadata = { title: "Payments and refunds", description: "How paying for a digital gift works, and what happens if it does not arrive." };
export default function Page() {
  return <Legal title="Payments and refunds" path="/refunds"
    short={["You see the price before you pay.", "Gifts normally arrive within seconds.", "Gifts are not refunded or turned into money.", "If one does not arrive, tell us. We deliver it within 48 hours."]}
    top={<div className="mt-6"><Link href="/gift-help" className="btn">My gift didn’t arrive</Link></div>}
    sections={[
      ["What you are paying for", <p>A digital gift: an animation that opens on the birthday page of the person you choose, and stays in their collection. Nothing is sent in the post. Birthday pages, wishes and letters are free.</p>],
      ["How you pay", <ul><li>Prices are in Indian rupees and are shown before you pay. There is nothing extra to pay us.</li><li>You pay in a window run by Cashfree, using the methods it offers you, such as UPI or card. We never see your card or UPI details.</li><li>You must be 18 or over, and allowed to use the payment method.</li></ul>],
      ["Delivery", <p>The gift is delivered as soon as Cashfree confirms the payment, normally within seconds. You see a reference that starts with MW. Please keep it. If you paid before midnight on their birthday, the gift is still delivered, even if the confirmation comes later.</p>],
      ["No refunds or cancellations", <p>A gift is delivered at once and cannot be returned, so we do not refund or cancel it after payment. That includes choosing the wrong gift or person, a spelling mistake, changing your mind, the person deleting it, and a gift removed because it broke the <Link className="link" href="/guidelines">community guidelines</Link>. Gifts can never be turned into money.</p>],
      ["If a gift does not arrive", <><p>Open <Link className="link" href="/gift-help">gift help</Link> and enter your reference, or the payment ID from Cashfree. We check the payment and deliver the gift by hand within 48 hours, even if the birthday is over.</p><p>If a payment failed but money left your account, that is handled by Cashfree and your bank. Ask your bank if it does not come back.</p></>],
      ["Your legal rights", <p>Nothing on this page takes away rights that the law gives you, for example if we cannot deliver what you paid for at all.</p>],
      ["Contact", <><p>Write to <Mail subject="Merrinow: gift payment" /> with your reference. Never send us card numbers, UPI PINs or passwords.</p><p>Payments are taken by {operator().name}. Our <a className="link" href="/contact#legal-notices">business details</a> are on the contact page.</p></>],
    ]} />;
}
