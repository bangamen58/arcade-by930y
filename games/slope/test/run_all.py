# -*- coding: utf-8 -*-
# 펭귄 미끄럼(계곡판) 시험: 화면 크기별 첫 화면, 코스 길 규칙, 자동 운전 완주(5코스), 부딪히면 처음부터 다시, 완주하면 다음 코스·펭귄이 열림.
# 실행: PYTHONIOENCODING=utf-8 python games/slope/test/run_all.py   (localhost:8790 에 오락실이 떠 있어야 한다)
import os, sys
from playwright.sync_api import sync_playwright
URL = "http://localhost:8790/games/slope/index.html"
HERE = os.path.dirname(os.path.abspath(__file__)); SHOTS = os.path.join(HERE, "shots"); os.makedirs(SHOTS, exist_ok=True)
VIEWS = {
    "phoneP": dict(viewport={"width": 375, "height": 812}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "phoneL": dict(viewport={"width": 812, "height": 375}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "tablet": dict(viewport={"width": 768, "height": 1024}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "pc": dict(viewport={"width": 1366, "height": 650}, device_scale_factor=1),
}
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
bad = 0
def ok(c, m):
    global bad
    print(("[OK]   " if c else "[FAIL] ") + m); bad += 0 if c else 1

# 길 규칙: 안전한 칸은 언제나 밟을 수 있고(틈·장애물 없음, 틈 줄 제외), 줄마다 옆으로 한 칸까지만 옮긴다. 결승 앞 16줄은 장애물 없음.
CHECK = """([c, lv]) => { SL.setLv(lv); SL.begin(c, true); var F = SL.FIN(); SL.genTo(F + 30); var rows = SL.rows(), errs = [], prev = null, blk = 0, wat = 0, jump = 0;
  for (var i = 0; i < F + 20; i++) { var r = rows[i]; if (!r) { errs.push('missing ' + i); break; }
    if (!r.gap) { if (!r.t[r.sf]) errs.push('hole on safe ' + i); if (r.blk[r.sf]) errs.push('block on safe ' + i); }
    if (prev && !r.gap && !prev.gap) { var dx = Math.abs(SL.tileX(r, r.sf) - SL.tileX(prev, prev.sf)); if (dx > 2.1) errs.push('jump ' + i + ' ' + dx.toFixed(2)); }
    for (var k = 0; k < r.n; k++) { if (r.blk[k]) { blk++; if (i > F - 16) errs.push('block near finish ' + i); } if (r.t[k] === 3) wat++; if (r.t[k] === 2) jump++; }
    prev = r; }
  if (!rows[F].fin) errs.push('no finish row');
  return { errs: errs.slice(0, 5), blk: blk, wat: wat, ramps: jump }; }"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=True, args=ARGS)
    for v in VIEWS:
        ctx = b.new_context(**VIEWS[v]); p = ctx.new_page(); errs = []
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        p.goto(URL); p.evaluate("() => localStorage.removeItem('mini-arcade:slope:save')"); p.goto(URL)
        p.wait_for_function("() => window.SL && SL.ready", timeout=20000); p.wait_for_timeout(1200)
        p.screenshot(path=os.path.join(SHOTS, "home_%s.png" % v))
        cut = p.evaluate("""() => { var r = document.querySelector('#home .card').getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1; }""")
        ok(not cut, v + " home card fits")
        if v == "pc":
            for lv in range(3):
                for c in range(5):
                    e = p.evaluate(CHECK, [c, lv]); ok(not e["errs"], "level %d course %d path rules %s (obstacles %d, water %d, ramps %d)" % (lv, c + 1, e["errs"], e["blk"], e["wat"], e["ramps"]))
            p.evaluate("() => SL.setLv(0)")
            # 같은 코스는 언제나 같은 길
            same = p.evaluate("""() => { function sig() { SL.begin(2, true); SL.genTo(400); var r = SL.rows(), s = ''; for (var i = 0; i < 400; i++) s += r[i].n + r[i].t.join('') + r[i].blk.join('') + r[i].sf; return s; } return sig() === sig(); }""")
            ok(same, "course layout is the same every time")
            # 잠긴 코스는 못 고른다
            lk = p.evaluate("() => { SL.go(3); return SL.st.course; }"); ok(lk == 0, "locked course falls back to course 1")
            # 부딪히면 처음부터 다시(손 안 대고 가만히 있으면 언젠가 부딪힌다)
            res = p.evaluate("""() => { SL.go(0); SL.auto = false; var st = SL.st, t = 0, seen = '';
                while (t < 120 && st.mode !== 'crash' && st.mode !== 'fall' && st.mode !== 'fin') { SL.step(1/120); t += 1/120; }
                seen = st.mode; var z = st.z; for (var k = 0; k < 160; k++) SL.step(1/120);
                return { seen: seen, z: Math.floor(z), after: st.mode, tries: st.tries, time: st.time, z2: Math.floor(st.z) }; }""")
            print("       crash", res)
            ok(res["seen"] in ("crash", "fall") and res["after"] == "ready" and res["tries"] == 2 and res["time"] == 0 and res["z2"] < 10, "hit = back to start (countdown again)")
            # 자동 운전: 1코스부터 차례로 완주하면 다음 코스가 열린다
            for lv, c in [(l, c) for l in range(3) for c in range(5)]:
                r = p.evaluate("""([c, lv]) => { SL.save.lv = lv; SL.go(c); SL.auto = true; var st = SL.st, t = 0, bad = 0;
                    while (t < 200 && st.mode !== 'fin') { SL.step(1/120); t += 1/120; if (st.mode === 'crash' || st.mode === 'fall') { bad++; break; } }
                    return { course: st.course, mode: st.mode, time: +st.time.toFixed(2), par: SL.parOf(c, lv), bad: bad, best: SL.save.c[lv][c].t, stars: SL.save.c[lv][c].s, top: Math.max.apply(null, SL.st.vz ? [SL.st.vz] : [0]) }; }""", [c, lv])
                print("       auto", r)
                ok(r["course"] == c and r["mode"] == "fin" and r["bad"] == 0 and r["time"] <= r["par"] and r["stars"] == 3, "level %d course %d auto finish %.2fs <= par %.1f" % (lv, c + 1, r["time"], r["par"]))
            own = p.evaluate("() => SL.save.own.slice().sort()"); ok(own == [0, 1, 2, 3, 4, 5, 6], "all skins unlocked " + str(own))
            p.wait_for_timeout(2500); p.screenshot(path=os.path.join(SHOTS, "finish.png"))
            for c, zz in [(0, 200), (1, 500), (2, 700), (3, 900), (4, 1200)]:
                p.evaluate("""([c, zz]) => { SL.go(c); SL.auto = true; var st = SL.st; while ((st.mode === 'ready' || st.z < zz) && st.mode !== 'fin') SL.step(1/120); }""", [c, zz])
                p.wait_for_timeout(2500); p.screenshot(path=os.path.join(SHOTS, "play_c%d.png" % (c + 1)))
            p.evaluate("() => { SL.auto = false; }")
            p.evaluate("() => { document.getElementById('bPause').click(); document.getElementById('bQuit').click(); document.getElementById('bSkins').click(); }"); p.wait_for_timeout(300)
            p.screenshot(path=os.path.join(SHOTS, "skins.png"))
        ok(not errs, v + " no errors " + str(errs[:3]))
        ctx.close()
    b.close()
print("ALL OK" if not bad else "SOME FAILED")
