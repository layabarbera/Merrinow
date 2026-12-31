# Soundtrack for the 30 second "Be the first" reel.   python scripts/first-sound.py out.wav <folder of voice lines>
import os
film = open(os.path.join(os.path.dirname(__file__), "ad-sound.py"), encoding="utf8").read(); exec(film[: film.index("# 0 to 6:")].replace('"60.0"', '"30.0"'))  # the same instruments
g0 = film.index("def groove("); exec(film[g0: film.index("groove(11, 19", g0)])
# 0 to 7: two friends, messages popping in over a light beat
for i, at in enumerate((.05, .4, 1.95, 3.45, 5.05)): put(pop((620, 470)[i % 2]), at, .42, (.4, -.4)[i % 2]); put(click(), at, .4)
groove(0, 7, full=False); put(sweep(.9, 300, 8000), 6.1, .5)
# 7 to 11: 365 tiles light up in a wave
put(boom(), 7, .7); groove(7, 11, tune=False)
for i in range(26): put(click(), 7.1 + i * .045, .3, (i % 5 - 2) * .3); put(bell([69, 72, 76, 79, 81, 84, 88][i % 7], .9), 7.65 + i * .05, .05, (i % 5 - 2) * .35)
put(bell(88, 2), 9.4, .22); put(bell(93, 2), 9.5, .15)
# 11 to 14.5: name, day, press
groove(11, 23)
for i in range(3): put(click(), 11.5 + i * .15, .7)
for i in range(13): put(click(), 12.15 + .75 * (i / 13) ** 1.6, .45, .3)
put(pop(380), 13.42, .5); put(boom(), 13.45, .55); put(sweep(.8, 7000, 700, False), 13.45, .4)
for i, m in enumerate((72, 76, 79, 84)): put(bell(m, 1.8), 13.47 + i * .06, .15, (i - 1.5) / 2)
for i in range(8): put(pop(500 + (i * 83) % 300), 15.15 + i * .3, .15, (-1) ** i * .5)
put(pop(560), 18.1, .3, -.3); put(pop(460), 19.45, .3, .3); put(kick(), 22.05, 1); put(boom(), 22.05, .5)
for t0 in (7, 11, 14.5, 20.5, 23): whoosh(t0, .36)
# 23: first place
put(boom(), 23.2, .8); groove(24, 28)
for i, m in enumerate((69, 72, 76, 81, 84, 88)): put(bell(m, 2.4), 23.25 + i * .07, .15, (i - 2.5) / 3)
put(pop(600), 26.35, .3); put(bell(91, 1.6), 26.4, .14)
put(boom(), 28, .8); put(pad([45, 57, 60, 64, 69, 72], 2.2), 27.9, .5); put(kick(), 28, .8)
for i, m in enumerate((69, 72, 76, 81, 84, 88)): put(bell(m, 2), 28 + i * .08, .16, (i - 2.5) / 3)
mixer = film[film.index("x = np.stack([L, R])"):].replace("/ad-{name}", "/three-{name}"); a, b = mixer.index("SAY = "), mixer.index("talk = ")
SAY = [("a", .4), ("b", 1.98), ("c", 3.45), ("d", 5.08), ("e", 7.08), ("f", 11.28), ("h", 14.8), ("i1", 18.05), ("i2", 19.52), ("j", 20.65), ("k", 23.35), ("l", 25.55), ("m", 28.15)]
exec(mixer[:a] + mixer[b:])
