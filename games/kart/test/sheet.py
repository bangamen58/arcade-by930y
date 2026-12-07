# -*- coding: utf-8 -*-
# 12개 코스를 같은 시각에 한 장씩 찍어 한 그림으로 붙인다.  예) sheet.py pc 20   또는   sheet.py phoneP 35 jump
import sys, os
from common import *
from PIL import Image
view = sys.argv[1] if len(sys.argv) > 1 else "pc"
at = float(sys.argv[2]) if len(sys.argv) > 2 else 20
what = sys.argv[3] if len(sys.argv) > 3 else ""
with sync_playwright() as pw:
    s = Sess(pw, view); s.open()
    ids = s.page.evaluate("() => K.TRACKS.map(t => t.id)")
    shots = []
    for tid in ids:
        s.page.evaluate("(t) => { K.goHome(); K.debug.noIntro = true; K.debug.autoDrive = true; K.debug.noAutoPause = true; K.startFree(t, 1, 7); K.game.race.cd = 0.05; }", tid)
        s.page.wait_for_timeout(300)
        s.page.evaluate("""([x, what]) => { var r = K.game.race, T = r.track, h = r.human; h.auto = true;
            var stop = function () { if (what === 'jump') return h.air && h.airT > 0.2 && h.lap >= 0; if (what === 'tunnel') return (h.fl & 2) && r.time > 5; if (what === 'branch') return h.br >= 0 && h.bseg > 14; return r.time >= x; };
            if (what === 'branch') r.forceBranch = true;
            var n = 0; while (!stop() && r.phase !== 'over' && n++ < 20000) K.stepRace(r, K.DT); K.Scene.resetCam(h); K.hud.msg(T.def.name, 9); }""", [at, what])
        s.page.wait_for_timeout(700)
        s.page.evaluate("() => { K.setPause(true); document.getElementById('pause').classList.add('hide'); document.getElementById('hCount').classList.add('hide'); }")
        s.page.wait_for_timeout(250)
        shots.append(s.shot("sheet_%s_%s%s" % (view, tid, what)))
    errs = [e for e in s.errors if "404" not in e]
    ok(not errs, "no console errors " + str(errs[:3]))
    s.close()
ims = [Image.open(p) for p in shots]
portrait = ims[0].height > ims[0].width
cols = 6 if portrait else 3
tw = 300 if portrait else 640
th = int(tw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
for part in range(0, rows, 2):
    sub = ims[part * cols:(part + 2) * cols]
    out = Image.new("RGB", (cols * tw, ((len(sub) + cols - 1) // cols) * th))
    for i, im in enumerate(sub):
        out.paste(im.resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
    p = os.path.join(SHOTS, "sheet_%s%s_%d.png" % (view, what, part // 2))
    out.save(p); print("sheet", p)
