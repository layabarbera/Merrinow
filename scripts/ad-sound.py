# Soundtrack for the 60 second ad, made from scratch: music, effects and the recorded narration.   python scripts/ad-sound.py out.wav <folder of voice lines>
import os, re, sys, wave
src = open(os.path.join(os.path.dirname(__file__), "reel-sound.py"), encoding="utf8").read(); exec(src[: src.index("C = [[")].replace("18.0", "60.0"))  # the same instruments as the reel
CH = [[57, 60, 64, 67], [65, 69, 72, 64], [60, 64, 67, 71], [67, 71, 74, 62]]; LOW = [45, 41, 36, 43]
def soft(m, d=1.1): t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 5) * np.sin(2 * np.pi * f * t)) + .3 * np.sin(4 * np.pi * f * t) * np.exp(-t * 4)) * np.exp(-t * 2.8) * np.minimum(1, t * 180)
def pop(f=520): t = T(.12); return np.sin(2 * np.pi * (f * t + 260 * t * t)) * np.exp(-t * 38)
def click(): t = T(.03); return band(rng.normal(size=len(t)), 2200, 9000) * np.exp(-t * 240)
def boom(): t = T(1.6); return np.sin(2 * np.pi * (34 * t + 7 * (1 - np.exp(-t * 14)))) * np.exp(-t * 2.8)
def whoosh(at, vol=.45): put(sweep(.45, 500, 6000), at - .42, vol * .7); put(sweep(.7, 5200, 500, False), at, vol)
# 0 to 6: small, lonely message sounds
for i in range(12): put(pop(430 + (i * 97) % 260), .97 + i * .24, .3, (-1) ** i * .45); put(click(), .97 + i * .24, .3)
put(pad([45, 57, 60, 64], 6), 0, .2)
for i, m in enumerate((69, 67, 64, 60)): put(soft(m), .5 + i * 1.0, .16)
put(sweep(1.0, 300, 8000), 5.0, .6)
# 6 to 11: the name
put(boom(), 6.35, .8); put(pad([45, 57, 64, 67, 72, 76], 5.2), 6.1, .5)
for i, m in enumerate((69, 72, 76, 79, 84, 88)): put(bell(m, 2.6), 6.5 + i * .09, .17, (i - 2.5) / 4)
for at, m in ((8, 76), (9, 79), (9.75, 84)): put(soft(m), at, .3); put(kick(), at, .5)
def groove(a, b, full=True, tune=True):
    s = 0
    while a + s * .5 < b - .01:
        at = a + s * .5; c = int(at // 2) % 4; put(kick(), at, .72 if full else .4)
        if s % 2 and full: put(clap(), at, .24)
        put(hat(.035), at + .25, .1, .3)
        if full: put(hat(.02), at + .125, .035, -.4); put(hat(.02), at + .375, .035, -.4)
        put(bass(LOW[c], .34), at + .25, .24); put(bass(LOW[c], .2), at, .15)
        for k, m in enumerate(CH[c]): put(soft(m, .7), at + (.25 if k % 2 else 0), .06, (k - 1.5) / 2)
        if tune: put(pluck(CH[c][(s * 3) % 4] + 12, .6), at, .11, .25); put(pluck(CH[c][(s * 3 + 2) % 4] + 12, .5), at + .375, .08, -.3)
        s += 1
    for t0 in np.arange(np.ceil(a / 2) * 2, b - .5, 2): put(pad([m for m in CH[int(t0 // 2) % 4]], min(2.3, b - t0 + .3)), t0, .24)
groove(11, 19, tune=False); groove(19, 32); groove(36, 46); groove(46, 51, tune=False); groove(51, 55, full=False); groove(55, 58)
for i in range(12): put(click(), 11.2 + i * .075, .5, (i % 3 - 1) * .6)                     # months being dealt
for i in range(3): put(sweep(.22, 2500, 7000), 15.95 + i * .42, .4); put(click(), 15.95 + i * .42, .5)  # pages torn off
put(bell(84, 1.8), 17.3, .22); put(bell(88, 1.8), 17.42, .16)
for i in range(4): put(pop(480 + i * 90), 20.4 + i * .16, .26, (-1) ** i * .5)
for i in range(25): put(click(), 23.75 + i * .05, .32, .1)                                      # typing the link
for i in range(3): put(pop(560 + i * 80), 29.02 + i * .12, .24, i - 1)
# 32 to 36: the countdown
put(pad([45, 52, 57, 60], 3.4), 32, .42)
for i in range(3): at = 33.5 + i * .65; put(kick(), at, 1); put(boom(), at, .5); put(bell(69 + i * 3, 1), at, .22)
for i in range(6): put(click(), 32 + i * .25, .5)
put(sweep(1.7, 250, 9000), 33.6, .7); put(boom(), 35.3, .9); put(sweep(1.2, 8000, 500, False), 35.3, .5)
for i, m in enumerate((72, 76, 79, 84, 88, 91)): put(bell(m, 2), 35.32 + i * .06, .14, (i - 2.5) / 3)
for i in range(10): put(click(), 36.25 + i * .13, .5, (-1) ** i * .5)
for i in range(6): put(sweep(.16, 1500, 5000), 46.9 + i * .75, .28); put(pop(600), 47.0 + i * .75, .2)
for i in range(3): put(click(), 52.05 + i * .38, .9); put(pop(640 + i * 70), 52.05 + i * .38, .2)
for at in (11, 19, 26.5, 36, 46, 51, 55): whoosh(at)
for at in (14.95, 38.0, 40.4, 43.4): whoosh(at, .24)
# The last chord
put(boom(), 58, .8); put(pad([45, 57, 60, 64, 69, 72], 2.6), 57.9, .55); put(kick(), 58, .8)
for i, m in enumerate((69, 72, 76, 81, 84, 88)): put(bell(m, 2.6), 58 + i * .08, .17, (i - 2.5) / 3)
x = np.stack([L, R])[:, :N]; fade = int(.5 * SR); x[:, -fade:] *= np.linspace(1, 0, fade) ** 1.5
d = int(.375 * SR); echo = np.zeros_like(x); echo[0, d:] = x[1, :-d]; echo[1, d:] = x[0, :-d]; x = x + echo * .13; x = np.tanh(x / np.percentile(np.abs(x), 99.9) * 1.1); x *= .8 / np.abs(x).max()
SAY = [("a", .45), ("b", 6.9), ("c", 11.35), ("d", 19.4), ("e", 23.4), ("f", 26.95), ("g", 32.3), ("h", 35.35), ("i", 36.65), ("j", 40.75), ("k", 43.5), ("l", 46.5), ("m", 51.25), ("n", 55.55)]
talk = np.zeros_like(x); there = np.zeros(N); end = 0
for name, at in SAY:
    with wave.open(f"{sys.argv[2]}/ad-{name}.mix.wav", "rb") as f: v = np.frombuffer(f.readframes(f.getnframes()), "<i2") / 32768
    i = int(at * SR); v = v[: N - i]; print(f"  {name}: {at:.2f} to {at + len(v) / SR:.2f}{'  OVERLAP' if at < end else ''}"); end = at + len(v) / SR; v = v / (np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) + 1e-9) * .18; talk[:, i:i + len(v)] += v; there[max(0, i - int(.1 * SR)):i + len(v) + int(.05 * SR)] = 1
k = int(.22 * SR); duck = np.convolve(there, np.hanning(k) / np.hanning(k).sum(), "same"); room = np.zeros_like(talk)
for ms, g in ((23, .08), (41, .06), (67, .04)): q = int(ms * SR / 1000); room[:, q:] += talk[::-1, :-q] * g
x = np.tanh((x * (1 - .62 * duck) * .85 + talk + room) * 1.1); x *= .89 / np.abs(x).max()
with wave.open(sys.argv[1], "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x.T * 32767).astype("<i2").tobytes())
print("sound", x.shape[1] / SR, "s")
