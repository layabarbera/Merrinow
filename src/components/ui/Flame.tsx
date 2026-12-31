"use client";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import Image from "next/image";

/* A candle flame computed per pixel on its own small canvas. Hot gas rises, so every wobble starts at the wick and travels up;
   the foot barely moves and the tip moves most. Bends come from a spring driven by draughts and by the visitor. */
const VERTEX = "attribute vec2 p; varying vec2 v; void main() { v = p; gl_Position = vec4(p, 0.0, 1.0); }";
const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform float uT, uWind, uGust, uFire, uSmoke;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.12; }
void over(inout vec4 c, vec3 rgb, float a) { c = vec4(rgb * a + c.rgb * (1.0 - a), a + c.a * (1.0 - a)); }
void main() {
  // One unit is the flame's resting height. The wick is at the origin.
  vec2 q = vec2(v.x * 0.72, (v.y + 1.0) * 0.79 - 0.12);
  float breath = 1.0 + (noise(vec2(uT * 1.7, 4.0)) - 0.5) * 0.20 + (noise(vec2(uT * 6.0, 9.0)) - 0.5) * 0.07;
  float tall = max(uFire, 0.02) * breath, y = q.y / tall, up = max(y, 0.0);
  float lick = (fbm(vec2(up * 1.5 - uT * 1.9, uT * 0.22)) - 0.5) * 0.34 + sin(up * 5.0 - uT * 7.0) * 0.016;
  float bend = uWind * pow(up, 1.6) * 0.62 + uGust * sin(up * 3.0 - uT * 9.0) * up * 0.10;
  float x = q.x - bend * tall - lick * pow(up, 1.45) * (0.55 + 0.45 * uFire);
  vec4 c = vec4(0.0);

  // Teardrop, widest a quarter of the way up, drawn out to a thin restless tip.
  float girth = 0.150 * mix(0.55, 1.0, uFire) * (1.0 - abs(uWind) * 0.12);
  float shape = pow(max(y + 0.045, 0.0), 0.52) * pow(max(1.0 - y, 0.0), 0.86) * 1.86;
  float ragged = (fbm(vec2(x * 7.0, up * 3.4 - uT * 3.1)) - 0.5) * smoothstep(0.35, 1.0, y);
  float w = girth * shape * (1.0 + ragged * 0.75), d = abs(x) / max(w, 0.0008), px = 0.006;
  float inside = step(-0.045, y) * step(y, 1.0);
  float body = inside * (1.0 - smoothstep(1.0 - 0.30 - px / max(w, 0.004), 1.0, d)) * smoothstep(1.0, 0.90, y);
  float mantle = inside * (1.0 - smoothstep(0.75, 1.28, d)) * smoothstep(1.0, 0.8, y) * smoothstep(-0.02, 0.18, y);

  float heat = (1.0 - d * d) * smoothstep(0.02, 0.30, y) * (1.0 - smoothstep(0.55, 1.02, y) * 0.75);
  vec3 fire = mix(vec3(0.98, 0.36, 0.03), vec3(1.0, 0.63, 0.10), smoothstep(-0.1, 0.30, heat));
  fire = mix(fire, vec3(1.0, 0.86, 0.40), smoothstep(0.22, 0.55, heat));
  fire = mix(fire, vec3(1.0, 0.985, 0.88), smoothstep(0.48, 0.86, heat));
  float root = 1.0 - smoothstep(0.02, 0.25, y);
  fire = mix(fire, mix(vec3(0.16, 0.36, 1.0), vec3(0.42, 0.62, 1.0), 1.0 - d), root * 0.85);
  // The clear, darker cone of unburnt vapour round the wick.
  float cone = (1.0 - smoothstep(0.0, 0.5, length(vec2(x / max(girth, 0.001) * 1.35, (y - 0.13) * 5.2)))) * 0.55;
  fire = mix(fire, vec3(0.86, 0.42, 0.13), cone);
  over(c, vec3(1.0, 0.52, 0.08), mantle * 0.34 * min(uFire * 1.4, 1.0));
  over(c, fire, body * (1.0 - root * 0.48) * (1.0 - cone * 0.35) * smoothstep(0.0, 0.12, uFire));

  // Sparks: three slow ones, each rising, drifting and going out.
  for (int i = 0; i < 3; i++) { float n = float(i), life = fract(uT * (0.21 + n * 0.05) + n * 0.37), lap = floor(uT * (0.21 + n * 0.05) + n * 0.37), on = step(0.45, hash(vec2(lap, n)));
    vec2 at = vec2((hash(vec2(n, lap)) - 0.5) * 0.18 + sin(life * 9.0 + n * 2.0) * 0.045 + uWind * life * 0.5, 0.72 + life * 0.62);
    over(c, vec3(1.0, 0.55, 0.12), on * (1.0 - smoothstep(0.003, 0.011, length(q - at))) * sin(life * 3.14159) * uFire); }

  // Smoke while it struggles.
  float sway = (fbm(vec2(q.y * 2.4 - uT * 1.1, 2.0)) - 0.5) * 0.55 * max(q.y, 0.0) + uWind * max(q.y, 0.0) * 0.5, wide = 0.018 + max(q.y, 0.0) * 0.075;
  float wisp = exp(-pow((q.x - sway) / wide, 2.0)) * smoothstep(0.0, 0.12, q.y) * (1.0 - smoothstep(0.5, 1.3, q.y)) * (0.55 + 0.45 * fbm(vec2(q.x * 9.0, q.y * 5.0 - uT * 2.2)));
  vec4 smoke = vec4(0.0); over(smoke, vec3(0.46, 0.38, 0.43), wisp * uSmoke * 0.6); c = c + smoke * (1.0 - c.a);
  float edge = smoothstep(1.0, 0.82, abs(v.x)) * smoothstep(1.0, 0.86, v.y);
  gl_FragColor = c * edge;
}`;

export type FlameHandle = { /** How much flame is allowed: 1 burning, 0 out. */ level: (cap: number) => void; push: (force: number) => void; puff: (side: number) => void };
/** Wrap it in a box whose bottom centre is the wick and whose height is the flame's. */
export function Flame({ lit = true, onLight, ref }: { lit?: boolean; onLight: (level: number) => void; ref: Ref<FlameHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null), spare = useRef<HTMLDivElement>(null), s = useRef({ wind: 0, speed: 0, fire: 0, rise: 0, smoke: 0, out: 0, gust: 0, cap: lit ? 1 : 0, dead: 9 }), wake = useRef(() => {});
  useImperativeHandle(ref, () => ({
    level: (cap) => { const k = s.current; if (cap === 0 && k.cap > 0 && k.fire > 0.02) k.dead = 0; k.cap = cap; wake.current(); },
    push: (force) => { const k = s.current; k.speed = Math.max(-9, Math.min(9, k.speed + force)); k.gust = Math.min(1, k.gust + Math.abs(force) * 0.12); },
    puff: (side) => { const k = s.current; k.speed += side * 13; k.gust = 1; k.out = 0.5; },
  }), []);
  useEffect(() => {
    const el = canvas.current!, gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    const give = () => { el.style.display = "none"; if (spare.current) spare.current.style.display = "block"; };
    if (!gl) return give();
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const x = gl.createShader(type)!; gl.shaderSource(x, source); gl.compileShader(x); gl.attachShader(program, x); }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error("flame:", gl.getProgramInfoLog(program)); return give(); }
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
    const at = Object.fromEntries(["uT", "uWind", "uGust", "uFire", "uSmoke"].map((n) => [n, gl.getUniformLocation(program, n)]));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, k = s.current; let raf = 0, last = 0, t = 11.3;
    const fit = () => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; gl.viewport(0, 0, w, h); } };
    const draw = () => { for (const [n, x] of [["uT", t], ["uWind", k.wind], ["uGust", k.gust], ["uFire", k.fire], ["uSmoke", k.smoke]] as const) gl.uniform1f(at[n], x); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const frame = (now: number) => {
      const d = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; t += d;
      // A draught that comes and goes, felt through a springy flame.
      const draught = Math.sin(t * 0.53) * Math.sin(t * 0.31 + 1) * 0.32 + Math.sin(t * 1.9) * 0.05;
      k.speed += ((draught - k.wind) * 42 - k.speed * 5.2) * d; k.wind = Math.max(-1.25, Math.min(1.25, k.wind + k.speed * d)); k.gust += (0.12 - k.gust) * 1.6 * d;
      k.out = Math.max(0, k.out - d); k.dead += d; const want = k.out > 0 ? Math.min(k.cap, 0.1) : k.cap - Math.min(0.28, Math.abs(k.wind) * 0.24);
      k.rise += ((want - k.fire) * (k.out > 0 || k.cap < 0.5 ? 190 : 60) - k.rise * (k.out > 0 || k.cap < 0.5 ? 22 : 9)) * d; k.fire = Math.max(k.cap > 0 ? 0.05 : 0, Math.min(1.16, k.fire + k.rise * d));
      k.smoke += (((k.cap === 0 ? k.dead < 1.1 : k.fire < 0.45 && t > 12.5 && k.out > 0) ? 1 : 0) - k.smoke) * (k.fire < 0.45 ? 7 : 1.1) * d;
      draw(); onLight(Math.min(1, k.fire * (0.84 + 0.16 * Math.sin(t * 5.1) * Math.sin(t * 3.3 + 1))));
      raf = k.cap === 0 && k.fire < 0.004 && k.smoke < 0.01 ? 0 : requestAnimationFrame(frame);
    };
    let near = false; wake.current = () => { if (calm) { k.fire = k.cap; draw(); onLight(k.cap * 0.9); } else if (near && !raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const size = new ResizeObserver(() => { fit(); if (calm) { k.fire = k.cap; draw(); } else if (!raf) draw(); }); size.observe(el); fit();
    const seen = new IntersectionObserver(([e]) => { near = e.isIntersecting; cancelAnimationFrame(raf); raf = 0; if (near && !calm) wake.current(); }); seen.observe(el);
    if (calm) wake.current();
    return () => { cancelAnimationFrame(raf); size.disconnect(); seen.disconnect(); };
  }, [onLight]);
  return <><canvas ref={canvas} className="absolute bottom-[-15.2%] left-1/2 h-[158%] w-auto -translate-x-1/2" style={{ aspectRatio: "144 / 158" }} /><div ref={spare} className="absolute inset-0 hidden"><Image src="/cake/flame.webp" alt="" width={236} height={320} unoptimized className="h-full w-full object-contain" /></div></>;
}
