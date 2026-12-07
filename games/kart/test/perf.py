# -*- coding: utf-8 -*-
# 빠르기 재기: 8대 + 아이템 + 길가 물체가 많은 코스에서 한 화면의 계산·그리기 명령 시간, 그리고 초당 화면 수.
import sys
from common import *
MEAS = """async (tid) => { K.goHome(); K.debug.noIntro = true; K.debug.autoDrive = true; K.debug.noAutoPause = true; K.debug.speed = 1; K.startFree(tid, 2, 7); var r = K.game.race; r.cd = 0.05;
  r.human.auto = true; while (r.time < 12) K.stepRace(r, K.DT);
  r.karts.forEach((k, i) => { K.giveItem(k, K.ITEM_IDS[2 + i % 8]); k.in.item = true; });
  K.Scene.resetCam(r.human); K.perf = {sim: 0, draw: 0, n: 0, simMax: 0, drawMax: 0};
  var f = 0, t0 = performance.now(); await new Promise(res => { function tick() { f++; if (performance.now() - t0 > 5000) res(); else requestAnimationFrame(tick); } requestAnimationFrame(tick); });
  var el = performance.now() - t0, P = K.perf, gl = K.G.gl, ext = gl.getExtension('WEBGL_debug_renderer_info');
  var b0 = performance.now(); for (var i = 0; i < 3000; i++) K.stepRace(r, K.DT); var stepMs = (performance.now() - b0) / 3000;
  return {track: tid, fps: +(f / el * 1000).toFixed(1), simAvg: +(P.sim / P.n).toFixed(2), drawAvg: +(P.draw / P.n).toFixed(2), simMax: +P.simMax.toFixed(2), drawMax: +P.drawMax.toFixed(2), frames: P.n, tris: Math.round(K.Scene.tris), stepMs: +stepMs.toFixed(3), items: r.items.length, parts: K.Scene.parts.length,
    renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?', px: K.G.canvas.width + 'x' + K.G.canvas.height}; }"""
with sync_playwright() as pw:
    for label, args in (("software(swiftshader)", None), ("gpu-try", ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-frame-rate-limit", "--disable-gpu-vsync"])):
        try:
            s = Sess(pw, "phone390", args=args); s.open()
            for tid in ("city", "forest", "rainbow"):
                print(label, s.page.evaluate(MEAS, tid))
            errs = [e for e in s.errors if "404" not in e]; ok(not errs, label + " no console errors " + str(errs[:2]))
            s.close()
        except Exception as e:
            print("[WARN]", label, "failed:", str(e)[:200])
