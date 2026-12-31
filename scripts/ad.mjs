// Films the 60 second motion graphics ad.   BASE=http://localhost:3001 node scripts/ad.mjs <workDir> sheet [seconds,…] | film <fromFrame> <toFrame> <name>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { spawn } from "node:child_process"; import { once } from "node:events"; import { chromium } from "playwright-core"; import sharp from "sharp";
const [out, mode = "sheet", A, Z, name] = process.argv.slice(2), BASE = process.env.BASE ?? "http://localhost:3001"; mkdirSync(`${out}/small`, { recursive: true });
/** Every picture at a size the video can really show. */
async function picture(n) {
  const small = `${out}/small/${n}.png`; if (existsSync(small) && !process.env.FRESH) return readFileSync(small);
  const from = n.startsWith("gift-") ? `public/gifts/${n.slice(5)}.webp` : n.startsWith("x-") ? `public/${n.slice(2).replace("-", "/")}.webp` : n.startsWith("lantern-") ? `public/lanterns/${n.slice(8)}.webp` : `${out}/cards/${n}.png`, max = /phone|letter|bignote|envelope|chat|tear|x-lamp/.test(n) ? 1400 : 900;
  const b = await sharp(from).resize(max, max, { fit: "inside", withoutEnlargement: true }).png().toBuffer(); writeFileSync(small, b); return b;
}
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 }); p.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300))); p.on("console", (c) => { if (c.type() === "error" || /THREE/.test(c.text())) console.log("console:", c.text().slice(0, 400)); });
  await p.route("**/ad/*.png", async (r) => r.fulfill({ body: await picture(r.request().url().match(/ad\/(.+)\.png/)[1]), contentType: "image/png" })); await p.route("**/reel/font.ttf", (r) => r.fulfill({ body: readFileSync("assets/fonts/BagelFatOne.ttf"), contentType: "font/ttf" }));
  await p.goto(`${BASE}/dev-gifts?reel=${process.env.FILM ?? "ad"}`); await p.waitForFunction(() => window.ad, null, { timeout: 80000 }); await p.evaluate(() => window.ad.at(0, 1, false)); const start = Date.now();
  if (mode === "sheet") {
    const want = (A ?? "1.2,3.2,5.4,6.2,7.6,9.4,11.6,13,14.4,16,17.8,19.6,21.5,24.6,26.55,27.8,30.2,33.7,35.6,37.4,39,41.6,42.6,44.8,47.2,49.3,52.6,55.4,57,59.4").split(",").map(Number), im = [];
    for (const s of want) { const j = await p.evaluate(([f]) => window.ad.at(f, 16, true), [Math.round(s * 30)]); const raw = Buffer.from(j, "base64"); writeFileSync(`${out}/s${s}.jpg`, raw); im.push(await sharp(raw).resize(236).toBuffer()); }
    const cols = Math.min(10, im.length); await sharp({ create: { width: cols * 240, height: Math.ceil(im.length / cols) * 424, channels: 3, background: "#777" } }).composite(im.map((input, i) => ({ input, left: (i % cols) * 240, top: Math.floor(i / cols) * 424 }))).png().toFile(`${out}/${process.env.FILM ?? "ad"}-sheet.png`);
  } else {
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-g", "30", "-pix_fmt", "yuv420p", "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", `${out}/${name}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = +A; f < +Z; f++) { const j = await p.evaluate((f) => window.ad.at(f, 12, true), f); if (!ff.stdin.write(Buffer.from(j, "base64"))) await once(ff.stdin, "drain"); }
    ff.stdin.end(); await once(ff, "close");
  }
  console.log(`${mode} done in ${Math.round((Date.now() - start) / 1000)} s`);
} finally { await b.close(); }
