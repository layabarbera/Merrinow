import Image from "next/image";
import { COFFEE } from "@/lib/support";
export function CoffeeCup({ className = "" }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 32 32" className={className}><path d="M23 13h2.5a4.5 4.5 0 0 1 0 9H22" fill="none" stroke="#3d0319" strokeWidth="2.4" /><path d="M5 12h18v9a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="#ffdf4f" stroke="#3d0319" strokeWidth="2.4" strokeLinejoin="round" /><path className="cup-steam" d="M10.5 8c-2-2 2-3 0-5.5M17.5 8c-2-2 2-3 0-5.5" fill="none" stroke="#3d0319" strokeWidth="2.2" strokeLinecap="round" /></svg>;
}
export function CoffeeLink({ children = "Buy me a coffee", className = "btn btn-butter" }: { children?: React.ReactNode; className?: string }) {
  return <a href={COFFEE.url} target="_blank" rel="noopener noreferrer" className={`${className} coffee-link`}><CoffeeCup className="size-7 shrink-0" />{children}<span className="sr-only"> (opens Buy Me a Coffee in a new tab)</span></a>;
}
/** The homepage section. */
export function CoffeeBreak() {
  return (
    <section className="coffee" aria-labelledby="coffee">
      <div className="wrap grid grid-cols-1 items-center gap-x-12 gap-y-4 lg:grid-cols-[1.1fr_1fr]">
        <div><h2 id="coffee" className="max-w-[11ch] text-[clamp(2.75rem,7vw,6.25rem)]">Made on too much coffee</h2>
          <p className="mt-6 max-w-[44ch] text-xl">Birthday pages, wishes and letters are free for everyone. If Merrinow made someone’s day, you can buy me a coffee and help keep it running.</p>
          <div className="mt-8"><CoffeeLink>Fuel my code</CoffeeLink></div>
          <p className="mt-5 max-w-[48ch]">It is a thank-you and nothing more. It does not buy a gift or help anyone win the year-end surprise.</p></div>
        <a href={COFFEE.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden className="mug"><Image src="/ways/coffee.webp" alt="" width={960} height={960} sizes="(min-width: 1024px) 520px, 80vw" /><i /><i /><i /></a>
      </div>
    </section>
  );
}
/** A quiet line for places where someone has just enjoyed something. */
export function CoffeeNote({ children }: { children: React.ReactNode }) {
  return <div className="coffee-note"><p>{children}</p><CoffeeLink className="btn btn-sm btn-butter" /></div>;
}
