"use client";
import { useEffect } from "react";
type Box = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Kept = { early?: Map<Box, string | boolean>; awake?: (e: Element) => boolean };
/* When React takes over a form it resets fields to what the server sent, which would wipe anything typed or autofilled on a slow
   phone before then. This runs first and remembers it. A field React already looks after is left alone. */
const LISTEN = `(function(){var m=window.early=new Map(),a=window.awake=function(e){for(var k in e)if(k.indexOf("__reactProps")===0)return true;return false};function f(v){var e=v.target;if(e&&e.name&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))a(e)?m.delete(e):m.set(e,e.type==="checkbox"||e.type==="radio"?e.checked:e.value)}addEventListener("input",f,true);addEventListener("change",f,true)})()`;
export const EarlyScript = ({ nonce }: { nonce?: string }) => <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: LISTEN }} />;
/** Gives each field its early text back, as if it had just been typed. */
export function EarlyTyping() {
  useEffect(() => {
    const { early, awake } = window as unknown as Kept; if (!early || !awake) return;
    const since = new Map<Box, number>(); let n = 0, timer: ReturnType<typeof setTimeout>;
    const give = () => {
      for (const [box, was] of early) {
        if (!box.isConnected) { early.delete(box); continue; }
        if (!awake(box)) continue;
        // React takes hold of a field a moment before it resets it, so an intact field is watched a little longer. Typing ends the watch.
        const same = typeof was === "boolean" ? (box as HTMLInputElement).checked === was : box.value === was;
        if (same) { const seen = since.get(box) ?? n; since.set(box, seen); if (n - seen > 12) early.delete(box); continue; }
        early.delete(box);
        if (typeof was === "boolean") { box.click(); continue; }
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), "value")!.set!.call(box, was);
        box.dispatchEvent(new Event(box.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
      }
      if (++n < 60) timer = setTimeout(give, n < 20 ? 50 : 250);
    };
    give(); return () => clearTimeout(timer);
  }, []);
  return null;
}
