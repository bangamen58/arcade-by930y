# -*- coding: utf-8 -*-
# 메뉴 사진: 별을 넉넉히 준 저장으로 5번째 세계 고르기, 배우기 창, 편집기 팔레트. 콘솔 오류도 센다.
#   PYTHONIOENCODING=utf-8 python test/menus.py
import os, sys, json
from playwright.sync_api import sync_playwright
URL = "http://localhost:8790/games/obby/index.html"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(OUT, exist_ok=True)
SAVE = {"lv": {"%d-%d" % (w, l): {"stars": 7, "done": True, "time": 20} for w in range(1, 5) for l in range(1, 7)}, "coins": 500}
SIZES = {"phone": dict(viewport={"width": 390, "height": 780}, device_scale_factor=2, has_touch=True, is_mobile=True),
         "small": dict(viewport={"width": 320, "height": 480}, device_scale_factor=2, has_touch=True, is_mobile=True),
         "pc": dict(viewport={"width": 1366, "height": 650})}
bad = 0
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=True)
    for sname, opt in SIZES.items():
        ctx = b.new_context(**opt)
        ctx.add_init_script("localStorage.setItem('mini-arcade:obby:save', %s)" % json.dumps(json.dumps(SAVE)))
        page = ctx.new_page(); errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.goto(URL); page.wait_for_timeout(600)
        page.evaluate("JC.ui.worlds(4)"); page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "menu_%s_world5.png" % sname))
        page.evaluate("JC.ui.play(4, 0)"); page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(OUT, "menu_%s_learn.png" % sname))
        page.evaluate("JC.ui.closeDialog(); JC.ui.home()"); page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(OUT, "menu_%s_home.png" % sname))
        page.evaluate("JC.ui.my()"); page.wait_for_timeout(300)
        page.evaluate("""() => { const e = [...document.querySelectorAll('button')].find(x => /새|만들/.test(x.textContent)); if (e) e.click(); }"""); page.wait_for_timeout(500)
        page.screenshot(path=os.path.join(OUT, "menu_%s_editor.png" % sname))
        if errs: bad += 1; print("[FAIL]", sname, errs[:3])
        else: print("[OK]", sname, "menus, no console errors")
        ctx.close()
    b.close()
sys.exit(1 if bad else 0)
