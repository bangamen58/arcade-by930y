# -*- coding: utf-8 -*-
# character close-ups: front and back, all 8 on one sheet
from common import *
with sync_playwright() as pw:
    s = Sess(pw, "pc"); s.open()
    s.page.evaluate("""() => { var S = K.Scene, G = K.G, d = document.createElement('div'); d.id = 'sheet';
      d.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:999;background:#bfe4ff;display:grid;grid-template-columns:repeat(8,1fr);align-content:center';
      [0.35, -0.5, 2.6].forEach(function (yaw) { for (var i = 0; i < 8; i++) { var m = G.mesh(K.buildChar(i)), im = new Image(); im.src = S.thumb({ mesh: m, y: -1.1, s: 1.6, outline: true }, 512, yaw, 4.2); im.style.width = '100%'; d.appendChild(im); G.free(m); } });
      document.body.appendChild(d); }""")
    s.page.wait_for_timeout(500)
    print(s.shot("charsheet")); ok(not s.errors, "no errors " + str(s.errors[:3])); s.close()
