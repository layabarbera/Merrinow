"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COFFEE } from "@/lib/support";
import { CoffeeCup } from "./Coffee";
/* Not where people are writing, paying or logging in: there it would cover the button they need. */
const BUSY = /^\/(login|register|calendar|contact|gift-help|gift-sent|dashboard\/settings)|^\/u\/[^/]+\/./;
/** Buy Me a Coffee's floating button, made here so that nothing is loaded from them until somebody taps it. */
export function CoffeeFloat() {
  const path = usePathname();
  return BUSY.test(path) ? null : <Float key={path} />;
}
function Float() {
  const [open, setOpen] = useState(false), [say, setSay] = useState(false), button = useRef<HTMLAnchorElement>(null), close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The message is shown once per visit, after a while.
    let seen = true; try { seen = !!sessionStorage.getItem("coffee"); } catch { /* blocked storage: stay quiet */ }
    if (seen) return;
    const a = setTimeout(() => { setSay(true); try { sessionStorage.setItem("coffee", "1"); } catch { /* as above */ } }, 15000), b = setTimeout(() => setSay(false), 22000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  useEffect(() => {
    if (!open) return; close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [open]);
  return (
    <div className="coffee-float">
      {say && !open && <p className="coffee-say">{COFFEE.message}</p>}
      {open && <div role="dialog" aria-label="Buy me a coffee" className="coffee-panel"><button ref={close} type="button" aria-label="Close" onClick={() => { setOpen(false); button.current?.focus(); }}>×</button><iframe src={COFFEE.panel} title="Buy Me a Coffee" allow="payment *; publickey-credentials-get *" /></div>}
      <a ref={button} href={COFFEE.url} target="_blank" rel="noopener noreferrer" aria-label="Buy me a coffee" className="coffee-dot" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); setSay(false); setOpen((o) => !o); }}><CoffeeCup className="size-9" /></a>
    </div>
  );
}
