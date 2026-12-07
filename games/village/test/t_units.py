# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
JS = """
() => {
  var c = document.createElement('canvas'); c.width = 1366; c.height = 900; c.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#8fce5a';
  document.body.appendChild(c); var x = c.getContext('2d'); var px = 0, py = 0;
  V.TROOP_IDS.concat(['work']).forEach(function(t, i){ px = (i%5)*270; py = Math.floor(i/5)*300;
    [[false,0],[false,5],[true,0]].forEach(function(o, j){ var sp = V.Spr.unit(t,o[0],o[1],false); x.drawImage(sp.c, 20, 30, 180, 226, px + j*88 - 10, py, 180*1.3*0.8, 226*1.3*0.8); }); });
}
"""
with sync_playwright() as pw:
    br, page, errs = open_page(pw, "pc")
    page.set_viewport_size({"width": 1366, "height": 900})
    page.evaluate(JS)
    page.wait_for_timeout(200)
    print(shot(page, "units"))
    br.close()
