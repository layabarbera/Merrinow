// Does any page scroll sideways? Real scrollbars, five widths, whole scroll.   node scripts/overflow.mjs   (needs the preview on port 3000)
import { chromium } from "playwright-core";
const BASE = process.env.BASE ?? "http://localhost:3000", PAGES = (process.env.PAGES ?? "/ /today /calendar /calendar?d=2027-02-14 /search /search?q=demo /register /login /u/demo_mia /u/demo_mia/wish /u/demo_mia/letter /u/demo_mia/gift /u/demo_leo /year-end /terms").split(" ");
const b = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] }); let bad = 0;
await Promise.all([[1440, 900], [1100, 800], [768, 1024], [390, 844], [320, 640]].map(async ([width, height]) => { const mobile = width < 700, p = await (await b.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })).newPage();
  for (const path of PAGES) { await p.goto(BASE + path); await p.waitForTimeout(350);
    const r = await p.evaluate(async (vw) => { const d = document.documentElement, wide = new Map(); let most = 0;
      for (let y = 0; y <= d.scrollHeight; y += innerHeight * 0.6) { scrollTo({ top: y, behavior: "instant" }); await new Promise((k) => setTimeout(k, 60)); scrollTo({ left: 400, top: y, behavior: "instant" }); most = Math.max(most, scrollX, d.scrollWidth - Math.min(vw, d.clientWidth)); scrollTo({ left: 0, top: y, behavior: "instant" });
        for (const e of document.querySelectorAll("body *")) { const q = e.getBoundingClientRect(); if (q.width && q.right > Math.min(vw, d.clientWidth) + 1) { let a = e.parentElement, cut = false; while (a && a !== document.body) { if (/hidden|clip|auto|scroll/.test(getComputedStyle(a).overflowX)) { cut = true; break; } a = a.parentElement; } if (!cut) wide.set(`${e.tagName}.${String(e.className?.baseVal ?? e.className).slice(0, 60)}`, Math.round(q.right - d.clientWidth)); } } }
      return { most, wide: [...wide].sort((x, y) => y[1] - x[1]).slice(0, 5) }; }, width);
    if (r.most > 0) { bad++; console.log(width, path, "scrolls", r.most, "px", JSON.stringify(r.wide)); } } }));
await b.close(); console.log(bad ? `${bad} pages scroll sideways` : "no page scrolls sideways"); process.exit(bad ? 1 : 0);
