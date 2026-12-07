# -*- coding: utf-8 -*-
# 코스를 하나 골라 컴퓨터가 대신 몰게 하고, 경주 시간(초)까지 빨리 돌린 뒤 화면을 찍는다.  예) shot_race.py pc beach 3 8 14
import sys
from common import *
view = sys.argv[1] if len(sys.argv) > 1 else "pc"
track = sys.argv[2] if len(sys.argv) > 2 else "beach"
times = [float(x) for x in sys.argv[3:]] or [2.0, 6.0]
with sync_playwright() as pw:
    s = Sess(pw, view); s.open()
    s.page.evaluate("(t) => { K.debug.noIntro = true; K.debug.autoDrive = true; K.debug.noAutoPause = true; K.startFree(t, 1, 7); K.game.race.cd = 0.3; }", track)
    s.page.wait_for_timeout(800)
    for x in times:
        s.page.evaluate("(x) => { var r = K.game.race; r.human.auto = true; while (r.time < x && r.phase !== 'over') K.stepRace(r, K.DT); K.Scene.resetCam(r.human); }", x)
        s.page.wait_for_timeout(900)
        st = s.page.evaluate("() => { var r = K.game.race, h = r.human; return {time: +r.time.toFixed(1), rank: h.rank, lap: h.lap, f: +(h.s / r.track.len).toFixed(2), sp: +h.sp.toFixed(1), perf: K.perf.n ? [(K.perf.sim / K.perf.n).toFixed(2), (K.perf.draw / K.perf.n).toFixed(2), K.perf.n] : null, tris: K.Scene.tris}; }")
        print(x, st)
        print("shot", s.shot("race_%s_%s_%g" % (view, track, x)))
    ok(not [e for e in s.errors if "404" not in e], "no console errors " + str(s.errors[:3]))
    s.close()
