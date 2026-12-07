# -*- coding: utf-8 -*-
# 메뉴 화면들을 네 가지 크기로 찍고, 단추가 화면 밖으로 나가거나 서로 겹치지 않는지 잰다.
import sys, os
from common import *
from PIL import Image
CHECK = """(sel) => { var out = [], els = Array.from(document.querySelectorAll(sel)).filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
  var W = innerWidth, H = innerHeight, rs = els.map(e => { var r = e.getBoundingClientRect(); return {id: e.id || e.className || e.tagName, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height}; }).filter(r => r.w > 0 && r.h > 0);
  rs.forEach(r => { if (r.l < -0.5 || r.t < -0.5 || r.r > W + 0.5 || r.b > H + 0.5) out.push('out:' + r.id + ' ' + [r.l, r.t, r.r, r.b].map(Math.round)); });
  for (var i = 0; i < rs.length; i++) for (var j = i + 1; j < rs.length; j++) { var a = rs[i], b = rs[j]; if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) out.push('overlap:' + a.id + ' x ' + b.id); }
  var small = rs.filter(r => (r.w < 43.5 || r.h < 43.5) && !/^h(Info|Rank|Map)/.test(r.id)).map(r => 'small:' + r.id + ' ' + Math.round(r.w) + 'x' + Math.round(r.h));
  return {bad: out.concat(small), n: rs.length, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, W: W, H: H}; }"""
views = sys.argv[1:] or ["phoneP", "phoneL", "tablet", "pc"]
allok = True
with sync_playwright() as pw:
    for v in views:
        s = Sess(pw, v); s.open()
        shots = []
        def check(name, sel):
            global allok
            r = s.page.evaluate(CHECK, sel)
            good = not r["bad"] and r["sw"] <= r["W"] and r["sh"] <= r["H"]
            allok = ok(good, "%s %s: %d controls, scroll %dx%d in %dx%d %s" % (v, name, r["n"], r["sw"], r["sh"], r["W"], r["H"], r["bad"][:6])) and allok
            shots.append(s.shot("ui_%s_%s" % (v, name)))
        check("home", "#home button, button[aria-label='나가기']")
        s.page.click("#bodyR"); s.page.click("#wheelR"); s.page.click("#chars button:nth-child(4)")
        s.page.click("#mCup"); s.page.wait_for_timeout(200)
        check("cup", "#setup button, button[aria-label='나가기']")
        s.page.click("#suBack"); s.page.click("#mFree"); s.page.wait_for_timeout(200)
        check("free", "#setup button, button[aria-label='나가기']")
        s.page.click("#suBack"); s.page.click("#bHelp"); s.page.wait_for_timeout(200)
        check("help", "#help button")
        s.page.click("#helpX")
        # 달리는 화면의 단추들
        s.page.evaluate("() => { K.debug.noIntro = true; K.debug.noAutoPause = true; K.startFree('beach', 1, 7); }")
        s.page.wait_for_timeout(1500)
        check("hud", "#hud button, #hMap, #hInfo, #hRank, button[aria-label='나가기']")
        s.page.evaluate("() => K.setPause(true)"); s.page.wait_for_timeout(200)
        check("pause", "#pause button")
        errs = [e for e in s.errors if "404" not in e]
        allok = ok(not errs, v + " no console errors " + str(errs[:3])) and allok
        s.close()
        ims = [Image.open(p) for p in shots]
        h = 520; ims = [im.resize((int(im.width * h / im.height), h)) for im in ims]
        out = Image.new("RGB", (sum(im.width for im in ims), h)); x = 0
        for im in ims: out.paste(im, (x, 0)); x += im.width
        p = os.path.join(SHOTS, "ui_%s_all.png" % v); out.save(p); print("sheet", p)
sys.exit(0 if allok else 1)
