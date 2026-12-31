"use client";
import { useState, useSyncExternalStore } from "react";
import type { Message } from "@/lib/share";
const LOOKS = [["night", "Candlelight"], ["party", "Party"], ["letter", "Letter"]] as const;
/** Pick the words, see exactly what the chat will show, and send it. */
export function Share({ url, messages, card, story }: { url: string; messages: Message[]; /** What the link preview shows. */ card?: { image: string; title: string; text: string }; story?: string }) {
  const [text, setText] = useState(messages[0][1]), [done, setDone] = useState(""), [look, setLook] = useState<string>("night"), [busy, setBusy] = useState(false);
  const native = useSyncExternalStore(() => () => {}, () => "share" in navigator, () => false), whole = `${text.trim()}\n\n${url}`, u = encodeURIComponent(url), t = encodeURIComponent(text.trim());
  const copy = async (what: string, said: string) => { try { await navigator.clipboard.writeText(what); setDone(said); setTimeout(() => setDone(""), 3500); return true; } catch { return false; } };
  const post = async () => {
    if (!story || busy) return; setBusy(true); const href = `${story}?look=${look}`;
    try {
      const r = await fetch(href); if (!r.ok) throw new Error(); const blob = await r.blob(), picture = new File([blob], `merrinow-${look}.jpg`, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [picture] }) && matchMedia("(pointer: coarse)").matches) { const link = await copy(url, ""); await navigator.share({ files: [picture] }); setDone(link ? "Link copied. In Instagram, add a Link sticker and paste it." : "In Instagram, add a Link sticker with your page’s link."); }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = picture.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); setDone("Picture saved. Post it as a story, then add a Link sticker with your page’s link."); }
    } catch (e) { if ((e as Error).name !== "AbortError") setDone("That did not work. Wait a moment and try again."); } finally { setBusy(false); }
  };
  return (
    <div className="share">
      <div className="min-w-0">
        <div role="group" aria-label="Pick a message" className="mb-4 flex flex-wrap gap-2">{messages.map(([l, m]) => <button key={l} type="button" className="chip" aria-pressed={text === m} onClick={() => setText(m)}>{l}</button>)}</div>
        <div className="chat"><div className="chat-bubble">
          {card && <div className="chat-card">{/* eslint-disable-next-line @next/next/no-img-element -- the very picture chat apps will fetch */}
            <img src={card.image} alt="" width={1200} height={630} loading="lazy" /><b>{card.title}</b><span>{card.text}</span></div>}
          <label className="sr-only" htmlFor="share-text">Your message. You can change it.</label><textarea id="share-text" rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /><p className="chat-link">{url.replace(/^https?:\/\//, "")}</p></div></div>
        <div className="mt-5 flex flex-wrap gap-2.5" role="group" aria-label="Share">
          <a className="send-to bg-[#25d366] text-[#06210f]" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(whole)}`}>WhatsApp</a>
          <button type="button" className="send-to bg-butter text-wine" onClick={() => copy(url, "Link copied")}>Copy link</button>
          <button type="button" className="send-to bg-cream text-wine" onClick={() => copy(whole, "Message and link copied")}>Copy message</button>
          <a className="send-to bg-[#54c7ff] text-wine" target="_blank" rel="noreferrer" href={`https://t.me/share/url?url=${u}&text=${t}`}>Telegram</a>
          <a className="send-to bg-black text-white" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${t}&url=${u}`}>X</a>
          <a className="send-to bg-[#0a53be] text-white" target="_blank" rel="noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}>Facebook</a>
          {native && <button type="button" className="send-to bg-wine text-cream" onClick={() => navigator.share({ text: text.trim(), url }).catch(() => {})}>More apps</button>}
        </div>
        <p aria-live="polite" className="mt-3 min-h-7 font-bold">{done}</p>
      </div>
      {story && <div className="min-w-0"><p className="mb-3 text-xl font-bold">Instagram story</p>
        <div role="group" aria-label="Pick a story picture" className="stories">{LOOKS.map(([k, l]) => <button key={k} type="button" aria-pressed={look === k} onClick={() => setLook(k)}>{/* eslint-disable-next-line @next/next/no-img-element -- made on demand */}
          <img src={`${story}?look=${k}&s`} alt="" width={400} height={711} loading="lazy" /><span>{l}</span></button>)}</div>
        <button type="button" disabled={busy} className="send-to mt-5 bg-[linear-gradient(95deg,#7a2bf0,#d00566_55%,#c93a00)] text-white" onClick={post}>{busy ? "Getting your picture" : "Post to my story"}</button></div>}
    </div>
  );
}
