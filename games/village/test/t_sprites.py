# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
JS = """
() => {
  var c = document.createElement('canvas'); c.width = 1366; c.height = 1500; c.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#8fce5a';
  document.body.appendChild(c); var x = c.getContext('2d'); var px = 10, py = 10, rowH = 0;
  function put(sp, s){ var w = sp.c.width*s, h = sp.c.height*s; if (px + w > 1360) { px = 10; py += rowH + 4; rowH = 0; } x.drawImage(sp.c, px, py, w, h); px += w + 2; rowH = Math.max(rowH, h); }
  Object.keys(V.BLD).forEach(function(t){ [1,4,7].forEach(function(lv){ if (lv===1 || (V.BLD[t].cat!=='deco'&&V.BLD[t].cat!=='obst'&&t!=='hut')) put(V.Spr.bld(t, lv, t==='wall'?3:0), 0.42); }); });
  px = 10; py += rowH + 4; rowH = 0;
  V.TROOP_IDS.concat(['work']).forEach(function(t){ [0,1,4,5,6].forEach(function(f){ put(V.Spr.unit(t,false,f,false), 0.6); }); put(V.Spr.unit(t,true,0,false), 0.6); put(V.Spr.unit(t,true,5,false), 0.6); put(V.Spr.unit(t,false,0,true), 0.6); });
  document.body.style.overflow='visible';
}
"""
with sync_playwright() as pw:
    br, page, errs = open_page(pw, "pc")
    page.set_viewport_size({"width": 1366, "height": 1500})
    page.evaluate(JS)
    page.wait_for_timeout(200)
    print(shot(page, "sprites"))
    for e in errs: print("[FAIL]", e.encode("ascii", "replace").decode())
    print("[OK] errors=%d" % len(errs))
    br.close()
