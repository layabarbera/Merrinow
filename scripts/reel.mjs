// Films the Instagram reel frame by frame.   BASE=http://localhost:3001 node scripts/reel.mjs <outDir> sheet|film
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { spawn } from "node:child_process"; import { once } from "node:events"; import { chromium } from "playwright-core"; import sharp from "sharp";
const [out, mode = "sheet"] = process.argv.slice(2), BASE = process.env.BASE ?? "http://localhost:3001", SITE = process.env.SITE ?? "http://localhost:3000", FPS = 30, N = 18 * FPS; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await m.goto(`${SITE}/u/demo_mia`, { waitUntil: "networkidle" }); await m.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) w.currentNode.nodeValue = w.currentNode.nodeValue.replace(/\s*\(demo\)/g, ""); }); await m.addStyleTag({ content: "[class*=coffee-dot],[class*=coffee-fab],.coffee-float{display:none!important}" }); await m.evaluate(() => { for (const e of document.querySelectorAll("button,a")) if (getComputedStyle(e).position === "fixed" || getComputedStyle(e.parentElement).position === "fixed") e.style.display = "none"; }); await m.waitForTimeout(1200); const shot = await m.screenshot(); writeFileSync(`${out}/phone.png`, shot); await m.close();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 }); p.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300))); p.on("console", (c) => { if (c.type() === "error") console.log("console:", c.text().slice(0, 300)); });
  await p.route("**/reel/phone.png", (r) => r.fulfill({ body: shot, contentType: "image/png" })); await p.route("**/reel/font.ttf", (r) => r.fulfill({ body: readFileSync("assets/fonts/BagelFatOne.ttf"), contentType: "font/ttf" }));
  await p.goto(`${BASE}/dev-gifts?reel=1`); await p.waitForFunction(() => window.reel && window.reelLoaded, null, { timeout: 60000 });
  const start = Date.now();
  if (mode === "sheet") {
    const want = (process.argv[4] ?? "0.6,1.6,2.8,3.6,4.6,5.7,6.4,7.2,8.6,9.4,10.4,11.4,12.1,12.8,13.5,14.3,15.6,16.9,17.5,17.95").split(",").map((s) => Math.round(+s * FPS)), im = [];
    for (let f = 0; f <= Math.max(...want); f++) { const take = want.includes(f), j = await p.evaluate(([f, take]) => window.reel.at(f, 1, take, 30), [f, take]); if (take) { const raw = Buffer.from(j, "base64"); writeFileSync(`${out}/f${f}.jpg`, raw); im.push(await sharp(raw).resize(300).toBuffer()); } }
    const cols = Math.min(7, im.length); await sharp({ create: { width: cols * 306, height: Math.ceil(im.length / cols) * 540, channels: 3, background: "#777" } }).composite(im.map((input, i) => ({ input, left: (i % cols) * 306, top: Math.floor(i / cols) * 540 }))).png().toFile(`${out}/sheet.png`);
  } else {
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-r", String(FPS), `${out}/silent.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = 0; f < N; f++) { const j = await p.evaluate((f) => window.reel.at(f, f >= 180 && f < 435 ? 9 : 4, true, 30), f); if (!ff.stdin.write(Buffer.from(j, "base64"))) await once(ff.stdin, "drain"); }
    ff.stdin.end(); await once(ff, "close");
  }
  console.log(`${mode} done in ${Math.round((Date.now() - start) / 1000)} s`);
} finally { await b.close(); }
