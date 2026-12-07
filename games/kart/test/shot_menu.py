# -*- coding: utf-8 -*-
# 첫 화면이 뜨는지, 콘솔 오류가 없는지 보고 화면을 찍는다.
import sys
from common import *
views = sys.argv[1:] or ["pc"]
with sync_playwright() as pw:
    for v in views:
        s = Sess(pw, v); s.open()
        info = s.page.evaluate("() => ({gl: !!K.G.ok, r: K.G.gl.getParameter(K.G.gl.VERSION), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight})")
        print(v, info)
        print("shot", s.shot("menu_" + v))
        ok(not s.errors, "no console errors " + str(s.errors[:3]))
        s.close()
