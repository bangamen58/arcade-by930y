# -*- coding: utf-8 -*-
# 다 키운 내 마을(성 8레벨) 화면과 그리기 시간, 가까이 본 습격 화면
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SET = """
() => { var S = V.S, base = V.genBase(8, {seed: 31, dm: 1, lvf: 1}); S.tut = 5; S.b = []; S.nid = 1;
  base.layout.forEach(function(L){ S.b.push({id:S.nid++, t:L.t, lv:L.lv, x:L.x, y:L.y, up:0, us:0, ct:V.now()-300000, st:0}); });
  S.b[5].up = V.now() + 3600000; S.b[5].us = V.now() - 600000;
  S.army = {pea:20, sling:14, rock:5, wiz:4, cloud:3, heal:1, bear:1, thief:6, boom:4}; S.fruit = 52000; S.dew = 48000; S.gem = 120; S.tro = 640;
  V.save(); V.Home.fit(); return S.b.length; }
"""
PERF = """
() => { var t0, n = 0, tot = 0, mx = 0; for (var i = 0; i < 100; i++) { t0 = performance.now(); V.R.home(0.016, V.H); var a = performance.now() - t0; tot += a; if (a > mx && i > 5) mx = a; n++; } return {homeDrawAvg: +(tot/n).toFixed(3), homeDrawMax: +mx.toFixed(2), blds: V.S.b.length}; }
"""
with sync_playwright() as pw:
    for size in ["phone", "pc"]:
        br, page, errs = open_page(pw, size)
        print("buildings:", page.evaluate(SET)); page.wait_for_timeout(700)
        print(shot(page, "big_%s_home" % size))
        print(json.dumps(page.evaluate(PERF)))
        if size == "pc":
            page.evaluate("V.R.zoomAt(683, 325, 1.7)"); page.wait_for_timeout(400); print(shot(page, "big_pc_home_zoom"))
            page.evaluate("V.BC.start('story', V.storyBase(16))"); page.wait_for_timeout(800)
            page.evaluate("""() => { var B = V.BC.B, ar = V.AutoRaid(B, [{t:'rock',n:5,lv:3},{t:'pea',n:16,lv:3},{t:'sling',n:10,lv:3},{t:'wiz',n:4,lv:3},{t:'cloud',n:3,lv:3},{t:'heal',n:1,lv:3},{t:'bear',n:1,lv:3},{t:'boom',n:3,lv:3},{t:'thief',n:4,lv:3}], 5, 'smart', {th: 0.8, spread: 9}); window.__ar = ar; V.BC.driver = ar; V.BC.sentAny = true; }""")
            page.wait_for_timeout(9000)
            u = page.evaluate("(()=>{var us=V.BC.B.units, sx=0, sy=0; us.forEach(function(u){sx+=u.x; sy+=u.y}); var p=V.R.toScreen(sx/us.length, sy/us.length); return p})()")
            print(shot(page, "big_pc_fight_wide"))
            page.evaluate("p => { V.R.zoomAt(p[0], p[1], 2.0); var q = V.R.toWorld(p[0], p[1]); }", u)
            page.evaluate("(()=>{var us=V.BC.B.units, sx=0, sy=0; us.forEach(function(u){sx+=u.x; sy+=u.y}); sx/=us.length; sy/=us.length; V.cam.x=(sx-sy)*32; V.cam.y=(sx+sy)*16-20;})()")
            page.wait_for_timeout(500); print(shot(page, "big_pc_fight_zoom"))
            page.wait_for_timeout(2500); print(shot(page, "big_pc_fight_zoom2"))
        for e in errs: print("[FAIL] err", e.encode("ascii", "replace").decode())
        print("[OK] %s errors=%d" % (size, len(errs)))
        br.close()
