# -*- coding: utf-8 -*-
# 펭귄 미끄럼 시험: 화면 크기별 첫 화면, 자동 운전으로 길이 늘 이어지는지(하트를 잃지 않는지), 동네별 경기 화면.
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

# 길 규칙: 안전한 칸은 언제나 밟을 수 있고(구멍·블록 없음, 구멍 줄 제외), 줄마다 옆으로 한 칸까지만 옮긴다.
CHECK = """(n) => { SL.begin(true); SL.genTo(n + 2); var rows = SL.rows(), errs = [], prev = null;
  for (var i = 0; i < n; i++) { var r = rows[i]; if (!r) { errs.push('missing ' + i); break; }
    if (!r.gap) { if (!r.t[r.sf]) errs.push('hole on safe ' + i); if (r.blk[r.sf]) errs.push('block on safe ' + i); }
    if (prev && !r.gap && !prev.gap) { var dx = Math.abs(SL.tileX(r, r.sf) - SL.tileX(prev, prev.sf)); if (dx > 2.1) errs.push('jump ' + i + ' ' + dx.toFixed(2)); }
    prev = r; }
  return errs.slice(0, 5); }"""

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
            e = p.evaluate(CHECK, 3000); ok(not e, "path rules 3000 rows " + str(e))
            # 자동 운전: 하트를 잃지 않고 멀리 간다
            res = p.evaluate("""() => { SL.go(); SL.auto = true; var st = SL.st, lost = 0, h = 3, t = 0;
                while (t < 150 && st.mode !== 'over') { SL.step(1/120); t += 1/120; if (st.hearts < h) { lost++; h = st.hearts; } }
                return { z: Math.floor(st.z), hearts: st.hearts, lost: lost, mode: st.mode, fish: st.fish, combo: st.best }; }""")
            print("       auto run", res); ok(res["z"] > 2200 and res["lost"] <= 1, "auto run goes far without falling")
            for k, zz in enumerate([30, 430, 830, 1230, 1630]):
                p.evaluate("""(zz) => { SL.go(); SL.auto = true; var st = SL.st; while (st.z < zz && st.mode !== 'over') SL.step(1/120); }""", zz)
                p.wait_for_timeout(500); p.screenshot(path=os.path.join(SHOTS, "play_th%d.png" % k))
            p.evaluate("() => { SL.auto = false; }")
            p.evaluate("() => { document.getElementById('bSkins').click(); }"); p.wait_for_timeout(300)
            p.screenshot(path=os.path.join(SHOTS, "skins.png"))
        ok(not errs, v + " no errors " + str(errs[:3]))
        ctx.close()
    b.close()
print("ALL OK" if not bad else "SOME FAILED")
