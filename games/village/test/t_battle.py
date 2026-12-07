# -*- coding: utf-8 -*-
# 큰 마을 습격: 사거리 표시, 꾹 눌러 내려놓기, 중간 화면, 결과. 성능 재기.
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
size = sys.argv[1] if len(sys.argv) > 1 else "phone"
SETUP = """
() => { var S = V.S; S.tut = 5; S.fruit = 3000; S.dew = 3000; S.tro = 300;
  var hq = V.find('hq'); hq.lv = 6; V.find('camp').lv = 6;
  S.b.push({id:S.nid++,t:'camp',lv:6,x:4,y:4,up:0,us:0,ct:V.now(),st:0});
  S.b.push({id:S.nid++,t:'barracks',lv:6,x:16,y:16,up:0,us:0,ct:V.now(),st:0});
  S.army = {pea:14, sling:10, rock:4, boom:3, thief:4, cloud:2, wiz:3, heal:1};
  S.res = {pea:3, sling:3, rock:3, wiz:2};
  V.save(); V.BC.start('raid', V.raidBase(6, 300, 777)); }
"""
with sync_playwright() as pw:
    br, page, errs = open_page(pw, size)
    page.evaluate(SETUP); page.wait_for_timeout(2300)
    print(shot(page, "battle_%s_1scout" % size))
    info = page.evaluate("({n:V.BC.B.blds.length, cam:V.cam.s})"); print(json.dumps(info))
    # 바깥쪽 내려놓을 곳 찾기 (화면 안)
    pts = page.evaluate("""() => { var B = V.BC.B, out = []; for (var a = 0; a < 6.28; a += 0.2) { for (var r = 3; r < 16; r += 0.5) { var x = 13 + Math.cos(a)*r, y = 13 + Math.sin(a)*r; if (B.canDeploy(x,y)) { var p = V.R.toScreen(x+Math.cos(a)*0.5, y+Math.sin(a)*0.5); if (p[0] > 20 && p[0] < V.R.W-20 && p[1] > 150 && p[1] < V.R.H-170) out.push(p); break; } } } return out; }""")
    print("deploy points on screen:", len(pts))
    order = ["rock", "boom", "pea", "sling", "wiz", "thief", "cloud", "heal"]
    k = 0
    for t in order:
        page.locator("#tb_" + t).click(); page.wait_for_timeout(60)
        n = page.evaluate("t => V.S.army[t]||0", t)
        p = pts[(k * 2) % len(pts)]; k += 1
        if t in ("pea", "sling"):
            # 꾹 누르기
            if size == "pc":
                page.mouse.move(p[0], p[1]); page.mouse.down(); page.wait_for_timeout(2600); page.mouse.up()
            else:
                cdp = page.context.new_cdp_session(page)
                cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": p[0], "y": p[1]}]})
                page.wait_for_timeout(2600)
                cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            for i in range(n):
                if size == "pc": page.mouse.click(p[0] + i * 6, p[1])
                else: page.touchscreen.tap(p[0] + i * 6, p[1])
                page.wait_for_timeout(50)
    left = page.evaluate("V.armySize()")
    print("units out:", page.evaluate("V.BC.B.sent"), "army left:", left)
    page.wait_for_timeout(1500)
    print(shot(page, "battle_%s_2fight" % size))
    page.locator("#bSpeed").click()
    page.wait_for_timeout(6000)
    print(shot(page, "battle_%s_3fight" % size))
    page.wait_for_function("V.UI.isOpen", timeout=200000); page.wait_for_timeout(1300)
    print("result", json.dumps(page.evaluate("({stars:V.BC.B.stars,pct:V.BC.B.pct,t:Math.round(V.BC.B.t),lost:V.BC.B.lost,stuck:V.BC.B.stuck,tro:V.S.tro})")))
    print(shot(page, "battle_%s_4result" % size))
    page.locator("#mBody .big", has_text="마을로").click(); page.wait_for_timeout(500)
    print(shot(page, "battle_%s_5home" % size))
    print("perf", json.dumps(page.evaluate("V.perf()")))
    for e in errs: print("[FAIL] err", e.encode("ascii", "replace").decode())
    print("[OK] errors=%d" % len(errs))
    br.close()
