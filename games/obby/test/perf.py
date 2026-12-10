# -*- coding: utf-8 -*-
# 그리기 빠르기 재기: 폰 세로(390x780, dpr 2)에서 스테이지 몇 개를 카메라를 옮겨 가며 R.draw 를 여러 번 불러 평균 시간을 잰다.
#   PYTHONIOENCODING=utf-8 python test/perf.py [stage ...]
import sys, json
from playwright.sync_api import sync_playwright

import os
URL = os.environ.get("OBBY_URL", "http://localhost:8790/games/obby/index.html")
STAGES = sys.argv[1:] or ["1-1", "2-3", "3-3", "4-2", "4-6", "5-1", "5-3", "5-6"]
MEAS = """(id) => {
  var p = id.split('-'), wi = +p[0] - 1, li = +p[1] - 1;
  if (!window.ObbyWorlds[wi] || !window.ObbyWorlds[wi].levels[li]) return null;
  var G = JC.game, R = JC.R, ctx = JC.ctx, S = JC.size();
  JC.ui.hide(); G.start({kind: 'story', w: wi, l: li}); G.mode = 'pause';
  var L = G.L, st = G.st, vw = S.W / G.ts, cams = [], i, k;
  for (i = 0; i < 6; i++) cams.push({x: Math.max(0, (L.w - vw) * i / 5), y: G.cam.y});
  function one(n, t0) {
    for (k = 0; k < n; k++) {
      var c = cams[k % cams.length];
      ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      R.draw(ctx, S.W, S.H, L, st, {x: c.x + (k % 7) * 0.13, y: c.y}, {ts: G.ts, time: t0 + k / 60, owned: 0, skin: '🐰', hat: '', pv: G.pv, ghosts: [], springT: {}, cpPop: null});
    }
    ctx.getImageData(0, 0, 1, 1);
  }
  one(60, 1);                    // 미리 그려 두기
  var best = 1e9;
  for (var r = 0; r < 3; r++) { var a = performance.now(); one(120, 3 + r); best = Math.min(best, (performance.now() - a) / 120); }
  G.stop();
  return +best.toFixed(3);
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 390, "height": 780}, device_scale_factor=2, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.wait_for_timeout(800)
    res = {}
    tot = 0
    for sid in STAGES:
        v = page.evaluate(MEAS, sid)
        if v is None:
            continue
        res[sid] = v
        tot += v
        print("%s draw %.3f ms" % (sid, v))
    print("[OK] avg %.3f ms over %d stages" % (tot / max(1, len(res)), len(res)))
    if errs:
        print("[FAIL] page errors:", errs[:3])
    b.close()
