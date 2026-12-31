import Link from "next/link";
import { Closed } from "@/components/ui/Closed";
import { CoffeeLink } from "@/components/ui/Coffee";
import { CoffeeFloat } from "@/components/ui/CoffeeFloat";
import { FollowLink } from "@/components/ui/Follow";
import { operator } from "@/components/ui/Legal";
import { TimeZone } from "@/components/ui/TimeZone";
import { getSettings, getViewer, getZone } from "@/lib/server/data";
import { signOut } from "@/app/actions/auth";

export function Logo() {
  return (
    <Link href="/" className="font-display text-3xl leading-none" aria-label="Merrinow home">
      Merr<span className="relative inline-block">ı<svg aria-hidden viewBox="0 0 20 28" className="absolute -top-[.22em] left-1/2 h-[.42em] -translate-x-1/2"><path d="M10 0c7 9 9 13 9 18a9 9 0 0 1-18 0C1 13 3 9 10 0z" fill="#ffdf4f" stroke="#d00530" strokeWidth="3" /></svg></span>now
    </Link>
  );
}

export async function Shell({ children, lights = "on" }: { children: React.ReactNode; lights?: "on" | "off" }) {
  const [viewer, settings, zone] = await Promise.all([getViewer(), getSettings(), getZone()]);
  if (settings.maintenance_mode && !viewer?.is_admin) {
    return <main data-lights="off" className="flex min-h-dvh flex-col overflow-hidden bg-dark text-cream"><div className="wrap relative z-10 pt-6"><Logo /></div><Closed />
      <div className="wrap relative z-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-1 pb-6 text-center sm:justify-between"><p>This page opens by itself when we are back.</p><p className="flex flex-wrap items-center justify-center gap-x-6"><FollowLink className="link py-2 font-semibold" /><CoffeeLink className="link py-2 font-semibold" /><a className="link" href={`mailto:${operator().email}`}>Email us</a><Link className="link" href="/login">Admin log in</Link></p></div></main>;
  }
  // Clipped sideways, so nothing that slides or floats can ever widen the page.
  return (
    <div data-lights={lights} className="flex min-h-dvh flex-col overflow-x-clip bg-(--bg) text-(--ink)">
      <TimeZone used={zone} />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3 focus:text-wine">Skip to content</a>
      <header className="relative z-20">
        <nav aria-label="Main" className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-4 font-semibold">
          <Logo />
          <div className="order-3 -mx-2 flex w-full gap-1 sm:order-none sm:mx-0 sm:w-auto">
            {[["/today", "Today"], ["/calendar", "Calendar"], ["/search", "Find someone"]].map(([h, l]) => <Link key={h} href={h} className="rounded-xl px-2.5 py-2.5 hover:underline hover:decoration-2 hover:underline-offset-4">{l}</Link>)}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {viewer ? <>
              {viewer.is_admin && <Link href="/admin" className="py-2.5 hover:underline">Admin</Link>}
              <form action={signOut} className="hidden sm:block"><button className="py-2.5 hover:underline">Log out</button></form>
              <Link href="/dashboard" className="btn btn-sm btn-blue">My birthday</Link>
            </> : <><Link href="/login" className="py-2.5 hover:underline">Log in</Link><Link href="/register" className="btn btn-sm">Join</Link></>}
          </div>
        </nav>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="relative mt-16 overflow-clip bg-wine pt-9 text-cream sm:mt-24 sm:pt-14">
        <div className="wrap relative z-10 flex flex-wrap justify-between gap-x-12 gap-y-5 sm:gap-y-10">
          <div className="max-w-sm max-sm:w-full"><p className="font-display text-2xl leading-none sm:text-4xl">One year. Every birthday.</p><p className="mt-2 text-blush max-sm:hidden">The 365 Days challenge runs from 1 January to 31 December 2027. Every birthday runs on its owner’s own clock.</p><div className="mt-4 flex gap-2.5 sm:mt-6 sm:flex-wrap sm:gap-3"><FollowLink className="btn max-sm:min-h-11 max-sm:flex-1 max-sm:px-2 max-sm:text-[.95rem] whitespace-nowrap" /><CoffeeLink className="btn btn-butter max-sm:min-h-11 max-sm:flex-1 max-sm:px-2 max-sm:text-[.95rem] whitespace-nowrap" /></div></div>
          <nav aria-label="Footer" className="foot-links sm:grid sm:grid-cols-3 sm:gap-x-10"><ul>{[["/today", "Today"], ["/calendar", "Calendar"], ["/search", "Find someone"], ["/register", "Add my birthday"]].map(([h, l]) => <li key={h}><Link className="inline-block py-1.5 font-bold text-butter hover:underline" href={h}>{l}</Link></li>)}</ul>
          <ul className="sm:col-span-2 sm:columns-2 sm:gap-x-10">
            {[["/docs", "How it all works"], ["/about", "About us"], ["/terms", "Terms"], ["/privacy", "Privacy"], ["/guidelines", "Community guidelines"], ["/physical-gifts", "Physical gift safety"], ["/year-end", "Year-end surprise"], ["/digital-gifts", "Digital gift terms"], ["/refunds", "Payments and refunds"], ["/gift-help", "My gift didn’t arrive"], ["/data-deletion", "Delete your data"], ["/contact", "Contact and abuse"]].map(([h, l]) => <li key={h}><Link className="inline-block py-1.5 hover:underline" href={h}>{l}</Link></li>)}
          </ul></nav>
        </div>
        <p aria-hidden className="foot-mark">Merrinow</p>
      </footer>
      <CoffeeFloat />
    </div>
  );
}
