# The reel's own soundtrack, made from scratch: 18 s at 120 beats a minute.   python scripts/reel-sound.py out.wav [folder of voice lines]
import sys, wave
import numpy as np
SR, D = 44100, 18.0; N = int(SR * D); L = np.zeros(N + SR * 3); R = np.zeros_like(L); rng = np.random.default_rng(365)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(s, at, vol=1.0, pan=0.0):
    i = int(at * SR); e = min(len(L), i + len(s)); s = s[: e - i] * vol; L[i:e] += s * np.cos((pan + 1) * np.pi / 4); R[i:e] += s * np.sin((pan + 1) * np.pi / 4)
T = lambda d: np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    f = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(f / (1 + (lo / np.maximum(q, 1)) ** 4) / (1 + (q / hi) ** 4), len(x))
def kick(): t = T(.32); return np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 34)))) * np.exp(-t * 11) + .25 * np.exp(-t * 320)
def clap(): t = T(.28); e = sum(np.exp(-np.maximum(t - d, 0) * 70) * (t >= d) for d in (0, .011, .022)) * .4 + np.exp(-t * 20) * .45; return band(rng.normal(size=len(t)), 900, 6500) * e
def hat(d=.05): t = T(d * 3); return band(rng.normal(size=len(t)), 7000, 15000) * np.exp(-t / d * 2.2)
def pluck(m, d=.7): t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + .22 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 26)) * np.exp(-t * 5.5) * np.minimum(1, t * 400)
def bell(m, d=1.8): t = T(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for a, r, k in ((1, 1, 2.4), (.5, 2.76, 4), (.25, 5.4, 8))) * np.minimum(1, t * 600)
def bass(m, d): t = T(d); f = hz(m); return np.tanh(1.7 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t * 200) * np.minimum(1, (d - t) * 60)
def pad(ms, d):
    t = T(d); s = np.zeros(len(t))
    for m in ms:
        for c in (-.07, 0, .07): s += sum(np.sin(2 * np.pi * hz(m + c) * h * t + rng.uniform(0, 6)) / h ** 1.7 for h in range(1, 6))
    return s / len(ms) / 3 * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .5)
def sweep(d, a, b, up=True):
    t = T(d); n = rng.normal(size=len(t)); parts = 14; o = np.zeros(len(t)); w = np.hanning(len(t) // parts * 2)
    for k in range(parts * 2): i = k * len(t) // (parts * 2); e = min(len(t), i + len(w)); f = a * (b / a) ** (k / (parts * 2)); g = np.zeros(len(t)); o[i:e] += band(n[i:e], f * .6, f * 1.7) * w[: e - i]
    return o * ((t / d) ** 2 if up else np.exp(-t / d * 4))
C = [[60, 64, 67, 71], [67, 71, 74, 62], [57, 60, 64, 67], [65, 69, 72, 64]]; ROOT = [36, 43, 45, 41]
# Opening: one flame, held breath, then a candle for every tick.
put(pad([48, 60, 64, 67, 71], 3.2), 0, .34); put(pad([53, 60, 65, 69, 72], 3.4), 2.8, .42)
crackle = np.zeros(N); crackle[rng.integers(0, int(3 * SR), 70)] = rng.normal(size=70); put(band(crackle, 1500, 9000), 0, 2.2)
for at, m in ((.12, 76), (1.0, 79)): put(bell(m), at, .3)
scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91]
for i in range(56): x = i / 56; at = 2.5 + 3.3 * x ** .72; put(pluck(scale[int(x * 13.99)] + (12 if i % 4 == 3 else 0), .5), at, .1 + .12 * x, np.sin(i * 1.9) * .7)
put(sweep(2.4, 300, 7000), 3.58, .5)
for i in range(12): put(clap(), 5 + i / 12, .04 + .02 * i)
# The party.
tune = [(0, 79), (.5, 76), (.75, 79), (1.25, 84), (2, 83), (2.5, 79), (3, 74), (3.5, 76), (4, 76), (4.5, 72), (4.75, 76), (5.25, 81), (6, 79), (6.5, 77), (7, 76), (7.5, 74)]
for s in range(17):
    at = 6 + s * .5; put(kick(), at, .95)
    if s % 2: put(clap(), at, .42)
    put(hat(), at + .25, .16, .3); put(hat(.03), at + .125, .06, -.4); put(hat(.03), at + .375, .06, -.4)
    bar = (s // 2) % 4; put(bass(ROOT[bar], .2), at + .25, .3); put(bass(ROOT[bar], .16), at, .22)
    for m in C[bar]: put(pluck(m, .3), at + .25, .09, (m % 5 - 2) / 3)
for beat, m in tune + [(b + 8, m) for b, m in tune]:
    at = 6 + beat * .5
    if at < 14.4: put(pluck(m, .6), at, .27, .15); put(pluck(m + 12, .4), at, .07, -.3)
for at in (6, 8, 11, 14.5): put(sweep(.9, 6000, 500, False), at, .55); put(kick(), at, .5)
for i in range(15): put(pluck([84, 88, 91, 86][i % 4], .22), 8 + .55 + i * .1 + 1.35, .1, (-1) ** i * .6)
for i in range(5): put(sweep(.22, 1200, 5000), 11 + i * .7 - .2, .3); put(bell([72, 76, 79, 83, 88][i], .9), 11 + i * .7, .2)
# Home: everything settles, then the candles go out and the first flame is left, ready to loop.
put(pad([48, 60, 64, 67, 71, 74], 3.5), 14.5, .5)
for i, m in enumerate((72, 76, 79, 84, 88)): put(bell(m, 2.4), 14.65 + i * .13, .24, (i - 2) / 3)
put(bell(91, 2), 15.25, .16); put(sweep(1.1, 2600, 350), 16.7, .32)
x = np.stack([L, R]); w = x[:, N:]; x = x[:, :N]; fade = int(.03 * SR); x[:, -fade:] *= np.linspace(1, 0, fade)
d = int(.21 * SR); echo = np.zeros_like(x); echo[0, d:] = x[1, :-d]; echo[1, d:] = x[0, :-d]; x = x + echo * .14
x = np.tanh(x / np.abs(x).max() * 1.7); x *= .89 / np.abs(x).max()
if len(sys.argv) > 2:
    # Who speaks when: file, start, loudness, side. The music steps back while anyone talks.
    SAY = [("1c", .08, 1, 0), ("1b", 1.55, 1, 0), ("2", 2.95, 1, 0), ("3", 6.1, 1, 0), ("4", 8.05, 1, 0), ("5b", 10.22, 1, 0), ("5a", 10.25, .34, -.7), ("5c", 10.22, .3, .7), ("6", 11.15, 1, 0), ("8", 13.2, .85, -.3), ("7", 14.65, 1, 0)]
    talk = np.zeros_like(x); there = np.zeros(N)
    for name, at, vol, pan in SAY:
        with wave.open(f"{sys.argv[2]}/{name}.mix.wav", "rb") as f: v = np.frombuffer(f.readframes(f.getnframes()), "<i2") / 32768
        i = int(at * SR); v = v[: N - i]; print(f"  {name}: {at:.2f} to {at + len(v) / SR:.2f}"); v = v / (np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) + 1e-9) * .17 * vol
        talk[0, i:i + len(v)] += v * np.cos((pan + 1) * np.pi / 4) * 1.414; talk[1, i:i + len(v)] += v * np.sin((pan + 1) * np.pi / 4) * 1.414; there[max(0, i - int(.08 * SR)):i + len(v)] = 1
    k = int(.16 * SR); duck = np.convolve(there, np.hanning(k) / np.hanning(k).sum(), "same"); room = np.zeros_like(talk)
    for ms, g in ((23, .10), (41, .07), (67, .05)): q = int(ms * SR / 1000); room[:, q:] += talk[::-1, :-q] * g
    x = x * (1 - .66 * duck) * .8 + talk + room; x = np.tanh(x * 1.15); x *= .89 / np.abs(x).max()
with wave.open(sys.argv[1], "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x.T * 32767).astype("<i2").tobytes())
print("sound", x.shape[1] / SR, "s")
