"use client";
import { useEffect, useRef } from "react";

/* The distant lanterns and their reflections. One draw call each, whatever the number: every position is worked out on the
   graphics chip from a seed and the time, so a thousand cost the same to manage as ten. No 3D library. */
const VERTEX = `
attribute vec4 a; // seeds
uniform float uT, uScale; uniform mediump float uMirror; uniform vec2 uLean; uniform vec4 uQuiet; // the words: left, bottom, right, top
varying float vLight, vTint, vFade; varying vec2 vTurn;
void main() {
  float near = a.z * a.z, rise = fract(a.y + uT * mix(0.006, 0.016, near)), shore = 0.20;
  float x = a.x + sin(uT * (0.12 + a.w * 0.1) + a.w * 40.0) * mix(0.006, 0.022, near) + uLean.x * mix(0.004, 0.035, near);
  float y = shore + 0.015 + rise * 0.95 + uLean.y * mix(0.002, 0.016, near), size = mix(9.0, 42.0, near) * uScale;
  vFade = smoothstep(0.0, 0.10, rise) * (1.0 - smoothstep(0.72, 1.0, rise)); vLight = 0.86 + 0.14 * sin(uT * (2.0 + a.w * 3.0) + a.x * 60.0); vTint = a.w;
  float tilt = sin(uT * 0.5 + a.w * 30.0) * 0.10; vTurn = vec2(cos(tilt), sin(tilt));
  if (uMirror > 0.5) { float depth = y - shore; y = shore - depth * 0.34; x += sin(y * 160.0 + uT * 1.6 + a.x * 9.0) * 0.0022; vFade *= 0.36 * smoothstep(0.0, 0.07, y) * (1.0 - smoothstep(0.1, 0.8, depth)); }
  vec2 away = max(max(uQuiet.xy - vec2(x, y), vec2(x, y) - uQuiet.zw), 0.0); vFade *= mix(0.0, 1.0, smoothstep(0.0, 0.05, length(away)));
  gl_Position = vec4(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = size * 2.0;
}`;
const FRAGMENT = `
precision mediump float; varying float vLight, vTint, vFade; varying vec2 vTurn; uniform sampler2D uArt; uniform mediump float uMirror;
void main() {
  vec2 p = gl_PointCoord - 0.5; p = vec2(p.x * vTurn.x - p.y * vTurn.y, p.x * vTurn.y + p.y * vTurn.x); if (uMirror > 0.5) p.y = -p.y * 0.8;
  vec2 q = p / vec2(0.375, 0.5) + 0.5; vec4 c = vec4(0.0);
  if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) c = texture2D(uArt, vec2((q.x + floor(vTint * 2.999)) / 3.0, q.y));
  float g = max(0.0, 1.0 - length(p) * 2.0); vec3 halo = vec3(1.0, 0.45, 0.16) * g * g * 0.42;
  gl_FragColor = vec4(c.rgb + halo * (1.0 - c.a), c.a) * vFade * vLight;
}`;
const ART = ["amber", "rose", "coral"];
export function FarLanterns({ count }: { count: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!, gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" }); if (!gl) return;
    const program = gl.createProgram()!; for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const x = gl.createShader(type)!; gl.shaderSource(x, source); gl.compileShader(x); gl.attachShader(program, x); }
    gl.linkProgram(program);
    let raf = 0, last = 0, t = 40, on = false, gone = false, ready = false; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, lean = { x: 0, y: 0, tx: 0, ty: 0 }; let at: Record<string, WebGLUniformLocation | null> = {};
    const rand = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
    const fit = () => { const d = Math.min(1.5, devicePixelRatio || 1), w = Math.max(1, Math.round(el.clientWidth * d)), h = Math.max(1, Math.round(el.clientHeight * d)); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; gl.viewport(0, 0, w, h); } if (!ready) return; gl.uniform1f(at.uScale, d * Math.min(1, 0.62 + el.clientWidth / 3200));
      const a = el.getBoundingClientRect(), q = el.parentElement?.querySelector("[data-quiet]")?.getBoundingClientRect(); if (q) gl.uniform4f(at.uQuiet, (q.left - a.left) / a.width, 1 - (q.bottom - a.top) / a.height, (q.right - a.left) / a.width, 1 - (q.top - a.top) / a.height); };
    const draw = () => { gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(at.uT, t); gl.uniform2f(at.uLean, lean.x, lean.y); for (const m of [1, 0]) { gl.uniform1f(at.uMirror, m); gl.drawArrays(gl.POINTS, 0, count); } };
    const frame = (now: number) => { const d = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += d; lean.x += (lean.tx - lean.x) * 2.5 * d; lean.y += (lean.ty - lean.y) * 2.5 * d; draw(); raf = requestAnimationFrame(frame); };
    const go = () => { cancelAnimationFrame(raf); if (!ready) return; if (calm) draw(); else if (on) { last = 0; raf = requestAnimationFrame(frame); } };
    Promise.all(ART.map((n) => { const i = new Image(); i.src = `/lanterns/${n}.webp`; return i.decode().then(() => i); })).then((art) => {
      if (gone) return;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error("lanterns:", gl.getProgramInfoLog(program)); return; }
      const sheet = document.createElement("canvas"); sheet.width = 288; sheet.height = 128; const x = sheet.getContext("2d")!; art.forEach((i, k) => x.drawImage(i, k * 96, 0, 96, 128));
      gl.useProgram(program); at = Object.fromEntries(["uT", "uMirror", "uScale", "uLean", "uQuiet"].map((n) => [n, gl.getUniformLocation(program, n)]));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count * 4 }, (_, i) => rand(Math.floor(i / 4) + 1, i % 4)), gl.STATIC_DRAW); const a = gl.getAttribLocation(program, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ready = true; fit(); go();
    }, () => {});
    const size = new ResizeObserver(() => { fit(); if (calm && ready) draw(); }); size.observe(el);
    const seen = new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }); seen.observe(el);
    const look = (e: PointerEvent) => { lean.tx = 0.5 - e.clientX / innerWidth; lean.ty = e.clientY / innerHeight - 0.5; }; if (!calm) addEventListener("pointermove", look, { passive: true });
    return () => { gone = true; cancelAnimationFrame(raf); size.disconnect(); seen.disconnect(); removeEventListener("pointermove", look); };
  }, [count]);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
