# -*- coding: utf-8 -*-
# 놀이 화면 사진 찍기: 스테이지를 열고 오른쪽으로 조금 달린 뒤 찍는다. 콘솔 오류도 센다.
#   PYTHONIOENCODING=utf-8 python test/shots.py [tag] [stage ...]
import os, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:8790/games/obby/index.html"
TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
STAGES = sys.argv[2:] or ["1-1", "3-3", "4-2", "5-1", "5-3", "5-6"]
OFFS = [x for x in os.environ.get("OFFS", "").split(",") if x]
OFFS = [int(x) if x.lstrip("-").isdigit() else x for x in OFFS]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(OUT, exist_ok=True)
SIZES = {"phone": dict(viewport={"width": 390, "height": 780}, device_scale_factor=2, has_touch=True, is_mobile=True),
         "pc": dict(viewport={"width": 1366, "height": 650})}

GO = """(a) => { var p = a[0].split('-'), wi = +p[0] - 1, li = +p[1] - 1;
  if (!window.ObbyWorlds[wi] || !window.ObbyWorlds[wi].levels[li]) return false;
  JC.ui.hide(); JC.game.start({kind: 'story', w: wi, l: li});
  var st = JC.game.st, L = JC.game.L, O = window.Obby;
  // 앞으로 a[1] 칸 옮겨 놓고 시작 (체크포인트 대신 그냥 위치만)
  var tgt = a[1];
  if (typeof tgt === 'string') {   // 'goal' 도착 앞, 'bub' 첫 방울 앞, 'boost' 첫 슝 발판 앞
    var code = tgt === 'goal' ? 69 : tgt === 'bub' ? 79 : 125, kk;
    for (kk = 0; kk < L.g.length; kk++) if (L.g[kk] === code) break;
    if (kk >= L.g.length) return false;
    tgt = (kk % L.w) - 4 - st.x;
  }
  if (tgt) { var tx = Math.min(L.w - 2, Math.max(0, Math.floor(st.x + tgt))), ty;
    for (ty = 1; ty < L.h; ty++) { if (O.solid(L, st, tx, ty) && !O.solid(L, st, tx, ty - 1) && L.g[(ty - 1) * L.w + tx] === 46) { st.x = tx + 0.15; st.y = ty - O.P.H; break; } } }
  return true; }"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=True)
    bad = 0
    for sname, opt in SIZES.items():
        ctx = b.new_context(**opt)
        page = ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append("pageerror " + str(e)))
        page.on("console", lambda m: errs.append("console " + m.text) if m.type == "error" else None)
        page.goto(URL)
        page.wait_for_timeout(700)
        for sid in STAGES:
            for off in (OFFS if OFFS else (0, 30)):
                if not page.evaluate(GO, [sid, off]):
                    continue
                page.keyboard.down("ArrowRight")
                page.wait_for_timeout(500)
                page.keyboard.down("Space"); page.wait_for_timeout(180); page.keyboard.up("Space")
                page.wait_for_timeout(150)
                page.keyboard.up("ArrowRight")
                fn = os.path.join(OUT, "%s_%s_%s_%s.png" % (TAG, sname, sid, off))
                page.screenshot(path=fn)
                print("[OK] shot", os.path.basename(fn))
        page.evaluate("JC.ui.home()")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(OUT, "%s_%s_home.png" % (TAG, sname)))
        page.evaluate("JC.ui.worlds(%d)" % 0)
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(OUT, "%s_%s_worlds.png" % (TAG, sname)))
        real = [e for e in errs if "404" not in e and "favicon" not in e]
        if real:
            bad += 1
            print("[FAIL]", sname, "errors:", real[:4])
        else:
            print("[OK]", sname, "no console errors")
        ctx.close()
    b.close()
    sys.exit(1 if bad else 0)
