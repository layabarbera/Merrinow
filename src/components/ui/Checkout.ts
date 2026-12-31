"use client";
type Result = { error?: unknown; redirect?: boolean; paymentDetails?: unknown };
type Till = (o: { mode: string }) => { checkout: (o: { paymentSessionId: string; redirectTarget: string }) => Promise<Result> };
const load = (src: string) => new Promise<void>((yes, no) => {
  if ((window as { Cashfree?: Till }).Cashfree) return yes();
  const s = document.createElement("script"); s.src = src; s.onload = () => yes(); s.onerror = () => { s.remove(); no(new Error("The payment window did not load")); }; document.head.append(s);
});
/** Opens Cashfree's own window; card and UPI details are typed there, never here. What it answers is only a hint: the server
 *  asks Cashfree. "leaving" means an in-app browser is being sent to Cashfree's page and will come back to /gift-sent. */
export async function checkout(d: Record<string, string>): Promise<"done" | "closed" | "leaving"> {
  await load(d.script);
  const r = await (window as unknown as { Cashfree: Till }).Cashfree({ mode: d.mode }).checkout({ paymentSessionId: d.session, redirectTarget: "_modal" });
  return r?.redirect ? "leaving" : r?.error ? "closed" : "done";
}
