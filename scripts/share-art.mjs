// Paints the pictures behind the share images, from the site's own photographs. Takes the lights and flags from the preview on port 3000.   node scripts/share-art.mjs
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import sharp from "sharp";
const B = process.env.BASE ?? "http://localhost:3000", b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ deviceScaleFactor: 1 });
const take = async (u) => { await p.goto(B + u); return p.locator(".strings").evaluate((e) => { e.querySelectorAll(".bulb").forEach((x) => (x.style.animation = "none")); return e.outerHTML; }); };
const lights = await take("/u/demo_mia"), flags = await take("/u/demo_leo");
const file = (src) => `data:image/webp;base64,${readFileSync(`public${src}`).toString("base64")}`;
const img = (src, style) => `<img src="${file(src)}" style="position:absolute;${style}">`, top = (svg, y, h, x = 0, w = 100) => `<div style="position:absolute;top:${y}px;left:${x}%;width:${w}%">${svg.replace("<svg", `<svg style="width:100%;height:${h}px"`)}</div>`;
const cakeAt = (w, x, y, lit) => { const h = (w * 8) / 11, fw = w * 0.0858, fh = (fw * 320) / 236; return lit
  ? img("/lamp/cake-dark.webp", `left:${x}px;top:${y}px;width:${w}px`) + img("/lamp/cake-lit.webp", `left:${x}px;top:${y}px;width:${w}px`) + `<div style="position:absolute;left:${x + w / 2 - fw * 3.2}px;top:${y + h * 0.2913 - fw * 3.4}px;width:${fw * 6.4}px;height:${fw * 6.4}px;background:radial-gradient(closest-side,rgb(255 180 80/.55),rgb(255 130 50/.16) 45%,transparent)"></div>` + img("/cake/flame.webp", `left:${x + w / 2 - fw / 2}px;top:${y + h * 0.2913 - fh}px;width:${fw}px`)
  : img("/cake/0.webp", `left:${x}px;top:${y}px;width:${w}px;mask-image:linear-gradient(#000 94%,transparent)`); };
/* Confetti, kept off the band where the words go. */
const bits = (n, w, h, seed, words = [1e9, 1e9]) => Array.from({ length: n }, (_, i) => { const r = (k) => { const s = Math.sin((i + 1) * 12.9898 * k + seed) * 43758.5453; return s - Math.floor(s); }; if (r(2) * h > words[0] && r(2) * h < words[1]) return ""; return `<i style="position:absolute;left:${r(1) * w}px;top:${r(2) * h}px;width:15px;height:25px;border-radius:4px;rotate:${r(3) * 360}deg;background:${["#ffdf4f", "#d00530", "#54c7ff", "#fff5fa", "#4fe0a8", "#7a2bf0", "#ff7a2f"][i % 7]}"></i>`; }).join("");
const env = (n, w, x, y) => img(`/ways/${n}.webp`, `left:${x}px;top:${y}px;width:${w}px`);
const ART = {
  "story-night": [1080, 1920, "radial-gradient(900px 760px at 50% 68%, #8d2a1a, transparent 75%), #25010f", top(lights, 150, 190, -45, 190) + cakeAt(1240, -80, 830, true)],
  "story-party": [1080, 1920, "linear-gradient(#ffd6ea, #ff8fc7 70%)", bits(60, 1080, 1500, 3, [715, 1265]) + top(flags, 110, 190, -45, 190) + img("/balloons/3.webp", "left:70px;top:250px;height:480px;rotate:-6deg") + img("/balloons/6.webp", "left:385px;top:215px;height:480px") + img("/balloons/5.webp", "left:690px;top:255px;height:480px;rotate:6deg") + img("/gifts/teddy.webp", "left:-60px;top:1160px;width:560px;mask-image:linear-gradient(#000 93%,transparent)") + img("/gifts/crown.webp", "left:600px;top:1225px;width:500px;mask-image:linear-gradient(#000 93%,transparent)") + img("/gifts/giftbox.webp", "left:235px;top:1090px;width:640px;mask-image:linear-gradient(#000 93%,transparent)")],
  "story-letter": [1080, 1920, "radial-gradient(1100px 1000px at 50% 40%, #4a58ff, #2536f0 70%)", bits(26, 1080, 420, 8) + env("flapopen", 1180, -50, 640) + env("envback", 1180, -50, 640) + `<div style="position:absolute;left:125px;top:330px;width:830px;height:1050px;border-radius:14px;background:linear-gradient(#fffdf6,#fff3e2);border-top:34px solid #d00530;box-shadow:0 -10px 60px rgb(0 0 60/.35)"></div>` + env("envfront", 1180, -50, 640) + env("seal", 760, 160, 1080)],
  "link-night": [1200, 630, "radial-gradient(560px 460px at 74% 62%, #8d2a1a, transparent 78%), #25010f", top(lights, -14, 104) + cakeAt(800, 480, 85, true)],
  "link-party": [1200, 630, "linear-gradient(#ffd6ea, #ff8fc7 80%)", top(flags, -14, 104) + cakeAt(790, 485, 80, false)],
};
await p.goto("about:blank");
for (const [name, [w, h, bg, html]] of Object.entries(ART)) { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:${bg}}svg{display:block}</style>${html}`, { waitUntil: "networkidle" }); await sharp(await p.screenshot()).jpeg({ quality: 90 }).toFile(`assets/share/${name}.jpg`); }
await b.close(); console.log("5 pictures in assets/share");
