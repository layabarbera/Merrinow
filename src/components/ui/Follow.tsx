/** Merrinow's own Instagram, in one place. A plain link: nothing loads from Instagram until someone taps it. */
export const INSTAGRAM = "merrinow";
export function FollowLink({ className = "btn", children = `Follow @${INSTAGRAM}` }: { className?: string; children?: React.ReactNode }) {
  return <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${className}`}>
    <svg aria-hidden viewBox="0 0 24 24" className="inline-block h-[1.15em] w-[1.15em] shrink-0 " fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="3" y="3" width="18" height="18" rx="5.5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.1" cy="6.9" r=".9" fill="currentColor" /></svg>{children}<span className="sr-only"> on Instagram, opens in a new tab</span></a>;
}
