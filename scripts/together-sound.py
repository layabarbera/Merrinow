# Soundtrack for "Nobody celebrates alone": one quiet piano that becomes a crowd.   python scripts/together-sound.py out.wav <folder of voice lines>
import os
film = open(os.path.join(os.path.dirname(__file__), "ad-sound.py"), encoding="utf8").read(); exec(film[: film.index("# 0 to 6:")])  # the same instruments
def piano(m, d=2.6):
    t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * a * np.exp(-t * (1.1 + .8 * k)) for k, a in ((1, 1), (2, .5), (3, .22), (4, .12), (5, .06))) * np.minimum(1, t * 300)
def crackle(a, b, vol=.05):
    for at in np.sort(rng.uniform(a, b, int((b - a) * 7))): put(click(), at, vol * rng.uniform(.3, 1), rng.uniform(-.6, .6))
P4 = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]
# 0 to 5.4: one hand on a piano, in an empty room
for i, (at, m) in enumerate(((.2, 69), (1.2, 72), (2.2, 71), (3.2, 64), (4.2, 60))): put(piano(m, 3), at, .26, (i % 2 - .5) * .4)
put(pad([45, 52, 57], 5.6), 0, .12)
# 5.4: the flame
put(sweep(.5, 400, 5000), 4.95, .4); put(boom(), 5.4, .7); put(sweep(.8, 3000, 300, False), 5.4, .4); crackle(5.5, 11)
for i, m in enumerate((72, 76, 79, 84, 88)): put(bell(m, 2.4), 5.45 + i * .1, .13, (i - 2) / 3)
def warm(a, b, vol=1, beat=True, lead=True):
    s = 0
    while a + s * .5 < b - .01:
        at = a + s * .5; c = int(at // 2) % 4; put(piano(P4[c][s % 4], 1.6), at, .12 * vol, -.2); put(piano(P4[c][(s + 2) % 4] + 12, 1.2), at + .25, .07 * vol, .3)
        if s % 4 == 0: put(piano(P4[c][0] - 12, 2.4), at, .2 * vol); put(bass(LOW[c], 1.6), at, .13 * vol)
        if beat:
            put(kick(), at, (.55 if s % 2 == 0 else .3) * vol); put(hat(.03), at + .25, .07 * vol, .3)
            if s % 2: put(clap(), at, .13 * vol)
        if lead and s % 2 == 0: put(soft(P4[c][(s // 2) % 4] + 12, 1), at, .06 * vol, .3)
        s += 1
    for t0 in np.arange(np.ceil(a / 2) * 2, b - .3, 2): put(pad(P4[int(t0 // 2) % 4], min(2.4, b - t0 + .4)), t0, .22 * vol)
warm(7.5, 11, .7, beat=False); warm(11, 31.5); warm(31.5, 37.5, 1.1); warm(37.5, 43.5, .7, beat=False)
for i in range(12): put(click(), 17.2 + i * .07, .45, (i % 3 - 1) * .6)
put(pop(520), 21.9, .25); put(sweep(.4, 600, 4000), 21.6, .25)
at = 25.8                                                                                        # the pen
while at < 29.4: put(band(rng.normal(size=int(.07 * SR)), 2500, 7000) * np.hanning(int(.07 * SR)), at, .07 * rng.uniform(.5, 1), .2); at += rng.uniform(.09, .16)
whoosh(30.7, .4)
for i in range(10): put(pop(480 + (i * 83) % 330), 32.3 + i * .24, .17, (-1) ** i * .5)
crackle(37.6, 43.4, .06); put(sweep(.4, 500, 5000), 39.55, .3); put(boom(), 39.85, .4)
for i, m in enumerate((76, 79, 84)): put(bell(m, 2), 39.9 + i * .1, .15, i - 1)
for t0 in (11, 17, 25, 31.5, 37.5, 43.5): whoosh(t0, .32)
# 43.5: one note, one lantern. Then all of them.
put(piano(76, 3), 43.9, .26); put(piano(72, 3), 45.2, .2); put(piano(69, 3), 46.2, .16); put(sweep(1.6, 200, 9000), 46.0, .5); put(boom(), 47.5, .8)
for i in range(44): put(bell(int(rng.choice([72, 76, 79, 81, 84, 88, 91])), 1.6), 47.4 + 5.2 * (i / 44) ** .8, .05, rng.uniform(-.8, .8))
warm(47.5, 58, 1.15)
put(boom(), 53.9, .7); put(sweep(.9, 7000, 500, False), 53.9, .35)
put(boom(), 58, .8); put(pad([45, 57, 60, 64, 69, 72], 2.6), 57.9, .5); put(kick(), 58, .7); put(piano(45, 2), 58, .3)
for i, m in enumerate((69, 72, 76, 81, 84, 88)): put(piano(m, 2.2), 58 + i * .09, .15, (i - 2.5) / 3)
mixer = film[film.index("x = np.stack([L, R])"):].replace("/ad-{name}", "/two-{name}"); a, b = mixer.index("SAY = "), mixer.index("talk = ")
SAY = [("a", .8), ("b", 5.7), ("c", 8.0), ("d", 11.5), ("e", 17.5), ("f", 21.5), ("g", 25.7), ("h1", 32.4), ("h2", 33.7), ("h3", 35.0), ("i", 38.1), ("j", 43.95), ("k", 47.45), ("l", 50.3), ("m", 54.6)]
exec(mixer[:a] + mixer[b:])
