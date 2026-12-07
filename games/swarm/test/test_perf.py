# -*- coding: utf-8 -*-
"""Stress: 400 enemies + 300 bullets + 500 gems on one screen. Measures step and draw time per frame."""
import sys, json
from common import Session, report
out = {}
for size, throttle in [("phone", 1), ("phone", 4), ("phone", 6), ("pc", 1)]:
    s = Session(size)
    if throttle > 1:
        cdp = s.ctx.new_cdp_session(s.page)
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": throttle})
    s.ev("SW.Bot.stressSetup()")
    s.ev("SW.Bot.stress(60)")           # warm-up
    r = s.ev("SW.Bot.stress(300)")
    fps = s.ev("SW.Bot.stressFps(4)")
    if size == "phone" and throttle == 1:
        s.ev("SW.Bot.topUp(); SW.Render.draw(null)"); s.shot("perf_stress_phone")
    print("%s cpu/%d: enemies>=%d bullets>=%d gems>=%d | step avg %.2f p95 %.2f max %.2f ms | draw avg %.2f p95 %.2f max %.2f ms | rAF %.1f fps (worst frame %.1f ms)" % (
        size, throttle, r["enemies"], r["bullets"], r["gems"], r["step"]["avg"], r["step"]["p95"], r["step"]["max"], r["draw"]["avg"], r["draw"]["p95"], r["draw"]["max"], fps["fps"], fps["worstFrameMs"]))
    report("%s cpu/%d errors" % (size, throttle), not s.errors, "; ".join(s.errors[:3]))
    s.close()
