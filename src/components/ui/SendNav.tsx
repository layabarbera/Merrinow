import Link from "next/link";
/** Moves between the three things you can send, and back to the person. */
export function SendNav({ to, name, at, gifts }: { to: string; name: string; at: "wish" | "letter" | "gift"; gifts: boolean }) {
  return <nav aria-label="What to send" className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><div className="flex gap-2">{([["wish", "Wish"], ["letter", "Letter"], ["gift", "Gift"]] as const).filter(([k]) => k !== "gift" || gifts).map(([k, l]) => <Link key={k} className="chip" aria-current={k === at ? "page" : undefined} href={`/u/${to}/${k}`}>{l}</Link>)}</div><Link className="link font-semibold" href={`/u/${to}`}>Back to {name}’s page</Link></nav>;
}
