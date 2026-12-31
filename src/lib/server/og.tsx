import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
/** Where the words go on each picture, in its own pixels: [x, y, width, height]. */
const ART = {
  "story-night": { size: [1080, 1920], box: [70, 330, 940, 600], ink: "#fff5fa", max: 178, centre: true },
  "story-party": { size: [1080, 1920], box: [70, 745, 940, 520], ink: "#3d0319", max: 160, centre: true },
  "story-letter": { size: [1080, 1920], box: [175, 400, 730, 690], ink: "#3d0319", max: 140, centre: true },
  "link-night": { size: [1200, 630], box: [60, 105, 590, 470], ink: "#fff5fa", max: 104, centre: false },
  "link-party": { size: [1200, 630], box: [60, 105, 590, 470], ink: "#3d0319", max: 104, centre: false },
} as const;
export type Art = keyof typeof ART;
const kept = new Map<string, Promise<Buffer>>(), file = (path: string) => { if (!kept.has(path)) kept.set(path, readFile(join(process.cwd(), "assets", path))); return kept.get(path)!; };
/** The largest type that keeps every word whole and the title inside its share of the box. */
const fit = (title: string, w: number, h: number, max: number) => { for (let s = max; s > 34; s -= 4) { let lines = 1, x = 0, whole = true; for (const word of title.split(" ")) { const n = word.length * s * 0.6; if (n > w) whole = false; if (x + n > w) { lines++; x = 0; } x += n + s * 0.28; } if (whole && lines * s * 0.98 <= h) return s; } return 34; };
/** Share artwork: a photograph with a name and a date set on it. Public fields only. JPEG, because chat apps skip heavy previews. */
export async function poster(o: { art: Art; title: string; line: string; foot?: string; download?: string; small?: boolean }) {
  const { size: [width, height], box: [x, y, w, h], ink, max, centre } = ART[o.art], tall = height > width, small = tall ? 46 : 34, size = fit(o.title, w, h * (o.foot ? 0.58 : 0.7), max);
  const words = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", fontFamily: "Bagel", color: ink }}>
      <div style={{ position: "absolute", left: x, top: y, width: w, height: h, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: centre ? "center" : "flex-start", textAlign: centre ? "center" : "left" }}>
        <div style={{ display: "flex", justifyContent: centre ? "center" : "flex-start", fontSize: size, lineHeight: 0.95, wordBreak: "break-word" }}>{o.title}</div>
        <div style={{ display: "flex", justifyContent: centre ? "center" : "flex-start", fontSize: small, lineHeight: 1.2, marginTop: small * 0.65 }}>{o.line}</div>
        {o.foot && <div style={{ display: "flex", fontSize: Math.min(small, (w * 0.86) / (o.foot.length * 0.58)), marginTop: small * 0.9, padding: `${small * 0.38}px ${small * 0.8}px`, borderRadius: small, background: "#d00530", color: "#fff" }}>{o.foot}</div>}
      </div>
    </div>, { width, height, fonts: [{ name: "Bagel", data: await file("fonts/BagelFatOne.ttf"), weight: 400 }] });
  let out = await sharp(await file(`share/${o.art}.jpg`)).composite([{ input: Buffer.from(await words.arrayBuffer()) }]).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  if (o.small) out = await sharp(out).resize({ width: Math.round(width / 2.7) }).jpeg({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(out), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=600", ...(o.download ? { "Content-Disposition": `attachment; filename="${o.download}"` } : {}) } });
}
