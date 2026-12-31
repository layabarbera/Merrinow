/* Small sounds for things you touch, made on the spot: nothing is downloaded, and nothing ever plays by itself. */
let ctx: AudioContext | null = null, last = 0, hiss: AudioBuffer | null = null;
const NOTES = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093]; // a pentatonic scale, so any order sounds like a tune

/** One struck partial that rings and fades. */
function ring(c: AudioContext, to: AudioNode, f: number, at: number, vol: number, fade: number) {
  const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + fade);
  o.connect(g).connect(to); o.start(at); o.stop(at + fade + 0.02);
}
/** A breath of filtered noise: the tap on glass, or cloth catching the air. */
function air(c: AudioContext, to: AudioNode, f: number, at: number, vol: number, rise: number, fade: number) {
  if (!hiss) { hiss = c.createBuffer(1, c.sampleRate / 2, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; b.type = "bandpass"; b.frequency.value = f; b.Q.value = 0.8;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + rise + fade);
  s.connect(b).connect(g).connect(to); s.start(at, Math.random() * 0.1, rise + fade + 0.02);
}
function sound(kind: "glass" | "cloth", n: number, pan: number) {
  const c = ctx!, now = c.currentTime + 0.005, side = c.createStereoPanner(); side.pan.value = Math.max(-0.8, Math.min(0.8, pan)); side.connect(c.destination);
  if (kind === "glass") { const f = NOTES[n % NOTES.length]; [[0, 0.075], [0.34, 0.026], [0.66, 0.011]].forEach(([d, v]) => { air(c, side, 6200, now + d, v * 0.5, 0.002, 0.02); ring(c, side, f, now + d, v, 0.85); ring(c, side, f * 2.76, now + d, v * 0.38, 0.4); ring(c, side, f * 5.4, now + d, v * 0.16, 0.16); }); }
  else [[0, 0.1], [0.33, 0.055], [0.66, 0.025]].forEach(([d, v], i) => air(c, side, 900 + (n % 5) * 130 - i * 120, now + d, v, 0.05, 0.16));
  setTimeout(() => side.disconnect(), 2200);
}
/** Plays when something is pushed. Browsers stay silent until the first tap or click on a page; a first tap is heard as the finger lifts. */
export function chime(kind: "glass" | "cloth", n: number, pan: number) {
  if (typeof AudioContext === "undefined") return;
  const play = () => { if (performance.now() - last < 45) return; last = performance.now(); ctx ??= new AudioContext(); if (ctx.state === "running") sound(kind, n, pan); else ctx.resume().then(() => sound(kind, n, pan), () => {}); };
  if (navigator.userActivation?.hasBeenActive ?? ctx) return play();
  const stop = () => { removeEventListener("pointerup", lift); removeEventListener("pointercancel", stop); }, lift = () => { stop(); setTimeout(play); };
  addEventListener("pointerup", lift); addEventListener("pointercancel", stop); setTimeout(stop, 700);
}
