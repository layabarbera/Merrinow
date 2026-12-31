# Soundtrack for the 30 second "You don't celebrate your birthday?!" reel.   python scripts/hook-sound.py out.wav <folder of voice lines>
import os
film = open(os.path.join(os.path.dirname(__file__), "ad-sound.py"), encoding="utf8").read(); exec(film[: film.index("# 0 to 6:")].replace('"60.0"', '"30.0"'))  # the same instruments
g0 = film.index("def groove("); exec(film[g0: film.index("groove(11, 19", g0)])
# 0 to 3.5: a slam, then nearly nothing, so the question lands. The candle goes out at 2.75
put(boom(), 0, 1); put(kick(), 0, 1); put(clap(), 0, .5); put(sweep(.5, 6000, 400, False), .02, .4); put(sweep(.35, 400, 7000), .72, .35)
put(pad([45, 52, 57, 60], 2.0), .98, .3)
for i, m in enumerate((81, 84, 81)): put(bell(m, 1.2), 1.1 + i * .5, .07)
put(sweep(.55, 5000, 300, False), OUT := 2.72, .55); put(sweep(.8, 1600, 200, False), OUT, .25)
# 3.5 to 6.5: the dull day. A clock, and three small messages
put(boom(), 3.6, .4)
for i in range(6): put(click(), 3.75 + i * .5, .5, (-1) ** i * .4)
for i, m in enumerate((64, 63, 62, 57)): put(soft(m), 3.75 + i * .6, .2)
for i in range(3): put(pop(400 - i * 60), 4.8 + i * .55, .32, (-.4, .4, -.2)[i])
put(sweep(.7, 300, 9000), 5.9, .6)
# 6.6: smashed
put(boom(), 6.6, 1); put(kick(), 6.6, 1); put(clap(), 6.6, .6); put(sweep(.9, 8000, 400, False), 6.6, .6)
for i in range(22): put(click(), 6.62 + (i * .037) ** 1.15, .5 * (1 - i / 26), (rng.random() - .5) * 1.4)
groove(7, 11, tune=False); groove(11, 21)
put(sweep(.45, 500, 8000), 10.9, .4); put(boom(), 11.35, .8)
for i, m in enumerate((72, 76, 79, 84, 88, 91)): put(bell(m, 2), 11.36 + i * .06, .14, (i - 2.5) / 3)
for i in range(6): put(pop(480 + i * 60), 13.08 + i * .13, .22, (-1) ** i * .5)
put(sweep(.3, 1500, 5500), 14.6, .35)
for i in range(4): put(pop(560 + i * 90), 15.88 + i * .16, .28, (-1) ** i * .4); put(bell(76 + i * 4, 1.2), 15.9 + i * .16, .09)
put(kick(), 18.2, 1); put(boom(), 18.2, .6)
# 21: the wheel of dates slows down, tick by tick, and stops
for i in range(27): put(click(), 21.03 + 1.75 * (1 - (1 - i / 27) ** (1 / 3)), .55); 
put(boom(), 22.8, .7); put(bell(88, 2), 22.8, .2); put(bell(93, 2), 22.9, .14)
groove(24, 28)
put(pop(600), 24.95, .3); put(bell(91, 1.6), 25, .14)
for t0 in (3.5, 9, 13, 18, 21, 23.8): whoosh(t0, .34)
put(boom(), 28, .8); put(pad([45, 57, 60, 64, 69, 72], 2.2), 27.9, .5); put(kick(), 28, .8)
for i, m in enumerate((69, 72, 76, 81, 84, 88)): put(bell(m, 2), 28 + i * .08, .16, (i - 2.5) / 3)
mixer = film[film.index("x = np.stack([L, R])"):].replace("/ad-{name}", "/five-{name}"); a, b = mixer.index("SAY = "), mixer.index("talk = ")
SAY = [("a", .04), ("b", 1.2), ("c", 3.85), ("d", 6.55), ("e", 9.15), ("f", 13.05), ("g", 18.15), ("h", 21.25), ("i", 24.0), ("j", 27.95)]
exec(mixer[:a] + mixer[b:])
