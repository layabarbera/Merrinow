"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

/* A lamp on a cable with a bead chain. The chain is a string of linked points under gravity, the lamp a damped pendulum.
   Everything sleeps when it stops moving. Units are CSS pixels; the origin is where the cable enters the scene. */
const RATIO = 796 / 762, PIVOT = -150, LINKS = 13, CLICK = 20, SLACK = 34, ROOM = { x: 190, up: 30 };
type Point = { x: number; y: number; px: number; py: number };
export function PullLamp({ on, hint, onPull, beam }: { on: boolean; hint: boolean; onPull: () => void; beam: React.RefObject<HTMLDivElement | null> }) {
  const root = useRef<HTMLDivElement>(null), lamp = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), grip = useRef<HTMLButtonElement>(null), act = useRef(onPull);
  const api = useRef<{ grab: (x: number, y: number) => void; drop: () => void; tug: () => void; brush: (v: number) => void }>({ grab: () => {}, drop: () => {}, tug: () => {}, brush: () => {} }), press = useRef({ x: 0, y: 0, moved: false });
  useEffect(() => { act.current = onPull; }, [onPull]);
  useEffect(() => {
    const el = canvas.current!, c = el.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, left = 0, quiet = 0, angle = 0, spin = 0, dip = 0, ext = 0, armed = true, tugging = 0, seen = false, width = 0, long = 0, foot = 0, dpr = 1, high = 0;
    let hand: { x: number; y: number } | null = null; const p: Point[] = Array.from({ length: LINKS }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
    const knob = new window.Image(); knob.src = "/lamp/pull.webp"; knob.onload = () => draw();
    // One brass bead, lit from the upper left, stamped along the chain.
    const bead = document.createElement("canvas"); bead.width = bead.height = 32; { const b = bead.getContext("2d")!, g = b.createRadialGradient(11, 9, 1, 16, 16, 16); g.addColorStop(0, "#fffbe0"); g.addColorStop(0.18, "#f7d98a"); g.addColorStop(0.5, "#c08a2e"); g.addColorStop(0.82, "#6a420f"); g.addColorStop(1, "#8d6428"); b.fillStyle = g; b.beginPath(); b.arc(16, 16, 15, 0, 7); b.fill(); }
    // The chain hangs from inside the shade, just off centre, and turns with the lamp.
    const hook = () => { const x = width * 0.25, y = foot - PIVOT, s = Math.sin(angle), k = Math.cos(angle); return { x: x * k - y * s, y: PIVOT + x * s + y * k + dip }; };
    const layout = () => {
      if (!lamp.current) return; // the visitor has left the page
      const w = lamp.current!.offsetWidth, changed = w !== width; width = w; foot = lamp.current!.offsetTop + w / RATIO - w * 0.12; long = w * 0.66; high = foot + long + SLACK + 110 + ROOM.up; dpr = Math.min(2, devicePixelRatio || 1);
      el.style.width = `${ROOM.x * 2}px`; el.style.height = `${high}px`; el.width = ROOM.x * 2 * dpr; el.height = high * dpr;
      if (changed) { const h = hook(); p.forEach((q, i) => { q.x = q.px = h.x; q.y = q.py = h.y + (long * i) / (LINKS - 1); }); } draw();
    };
    const step = (dt: number) => {
      const h = hook(), end = p[LINKS - 1];
      if (tugging > 0) { tugging -= dt; hand = tugging > 0 ? { x: h.x + 2, y: h.y + long + SLACK * Math.min(1, (0.17 - tugging) / 0.1) } : null; }
      // Pulling draws a little extra chain out of the switch, as the real ones do, until it clicks.
      if (hand) { const dx = hand.x - h.x, dy = hand.y - h.y, d = Math.hypot(dx, dy) || 1; ext += (Math.max(0, Math.min(SLACK, d - long)) - ext) * Math.min(1, dt * 40); } else ext += -ext * Math.min(1, dt * 22);
      if (armed && ext > CLICK) { armed = false; spin += 0.55; navigator.vibrate?.(12); act.current(); } else if (ext < 5) armed = true;
      const pull = hand ? Math.max(-1, Math.min(1, (hand.x - h.x) / long)) : 0;
      spin += (-angle * 21 - spin * 1.15 - pull * (0.35 + ext * 0.05) + ext * 0.012) * dt; angle += spin * dt; dip += (ext * 0.12 - dip) * Math.min(1, dt * 18);
      const reach = long + ext, seg = reach / (LINKS - 1), drag = Math.pow(0.35, dt);
      for (let i = 1; i < LINKS; i++) { const q = p[i], vx = (q.x - q.px) * drag, vy = (q.y - q.py) * drag; q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + 2300 * dt * dt; }
      if (hand) { const dx = hand.x - h.x, dy = hand.y - h.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, reach / d); end.x = h.x + dx * k; end.y = h.y + dy * k; }
      for (let n = 0; n < 16; n++) { p[0].x = h.x; p[0].y = h.y; for (let i = 1; i < LINKS; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d, wa = i === 1 ? 0 : 1, wb = i === LINKS - 1 ? (hand ? 0 : 0.14) : 1, t = wa + wb; if (!t) continue; a.x += (dx * f * wa) / t; a.y += (dy * f * wa) / t; b.x -= (dx * f * wb) / t; b.y -= (dy * f * wb) / t; } }
    };
    const draw = () => {
      if (!lamp.current || !grip.current) return;
      c.setTransform(dpr, 0, 0, dpr, ROOM.x * dpr, ROOM.up * dpr); c.clearRect(-ROOM.x, -ROOM.up, ROOM.x * 2, high);
      const gap = width * 0.0265, size = gap * 0.94; c.strokeStyle = "#7a5218"; c.lineWidth = 1.1; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke();
      let carry = 0; for (let i = 1; i < LINKS; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; let t = carry; for (; t < d; t += gap) c.drawImage(bead, a.x + ((b.x - a.x) * t) / d - size / 2, a.y + ((b.y - a.y) * t) / d - size / 2, size, size); carry = t - d; }
      const e = p[LINKS - 1], q = p[LINKS - 3], tilt = Math.atan2(e.x - q.x, e.y - q.y), kh = width * 0.235; c.save(); c.translate(e.x, e.y); c.rotate(-tilt); if (knob.complete && knob.naturalWidth) { const kw = (kh * knob.naturalWidth) / knob.naturalHeight; c.drawImage(knob, -kw / 2, -2, kw, kh); } c.restore();
      grip.current!.style.transform = `translate(${e.x}px, ${e.y + kh / 2 - 2}px) translate(-50%, -50%)`;
      const turn = `translateY(${dip}px) rotate(${angle}rad)`; lamp.current!.style.transform = turn; if (beam.current) beam.current.style.transform = turn;
    };
    const frame = (now: number) => {
      left += Math.min(0.05, (now - last) / 1000 || 0.016); last = now; while (left > 1 / 120) { step(1 / 120); left -= 1 / 120; } draw();
      const e = p[LINKS - 1], busy = hand || ext > 0.2 || Math.abs(spin) > 0.002 || Math.abs(angle) > 0.0012 || Math.hypot(e.x - e.px, e.y - e.py) > 0.008; quiet = busy ? 0 : quiet + 1;
      raf = quiet < 30 && seen ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { quiet = 0; if (!raf && seen) { last = 0; raf = requestAnimationFrame(frame); } };
    api.current = {
      grab: (x, y) => { const r = root.current!.getBoundingClientRect(); hand = { x: Math.max(-150, Math.min(150, x - r.left)), y: y - r.top }; wake(); },
      drop: () => { hand = null; wake(); },
      tug: () => { if (calm) act.current(); else if (tugging <= 0) { tugging = 0.17; wake(); } },
      brush: (v) => { if (!calm && !hand) { p[LINKS - 1].px -= Math.max(-2.2, Math.min(2.2, v * 0.12)); wake(); } },
    };
    const size = new ResizeObserver(layout); size.observe(lamp.current!); layout();
    // A first gentle sway when it scrolls into view shows that it hangs.
    let greeted = calm; const look = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { cancelAnimationFrame(raf); raf = 0; } else if (!greeted) { greeted = true; spin = 0.3; wake(); } else if (!calm) wake(); }, { threshold: 0.2 }); look.observe(lamp.current!);
    return () => { cancelAnimationFrame(raf); size.disconnect(); look.disconnect(); };
  }, [beam]);
  return (
    <div ref={root} className="absolute left-1/2 top-0 z-[5] h-0 w-0">
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute" style={{ left: -ROOM.x, top: -ROOM.up }} />
      <div ref={lamp} className="pull-lamp" style={{ transformOrigin: `50% calc(${PIVOT}px - var(--lamp-top))` }}>
        <span className="pull-cable" /><Image src="/lamp/off.webp" alt="" width={796} height={762} sizes="240px" className="w-full max-w-none" />
        <Image src="/lamp/on.webp" alt="" width={796} height={762} sizes="240px" className={`absolute inset-0 w-full max-w-none transition-opacity ${on ? "duration-100" : "opacity-0 duration-300"}`} />
        <span className={`pull-halo transition-opacity ${on ? "duration-100" : "opacity-0 duration-300"}`} />
      </div>
      <button ref={grip} type="button" aria-label={on ? "Pull the chain to turn the lights off" : "Pull the chain to turn the lights on"} className="day-cord"
        onPointerDown={(e) => { press.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const k = press.current; if (!e.currentTarget.hasPointerCapture(e.pointerId)) return api.current.brush(e.movementX); if (!k.moved && Math.hypot(e.clientX - k.x, e.clientY - k.y) > 5) k.moved = true; if (k.moved) api.current.grab(e.clientX, e.clientY); }}
        onPointerUp={() => api.current.drop()} onPointerCancel={() => { press.current.moved = false; api.current.drop(); }}
        onClick={(e) => { if (e.detail === 0 || !press.current.moved) api.current.tug(); }}>
        <span className={`day-hint ${hint ? "" : "opacity-0"}`} aria-hidden>Pull me</span></button>
    </div>
  );
}
