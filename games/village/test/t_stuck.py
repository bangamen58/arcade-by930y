# -*- coding: utf-8 -*-
# 병사가 끼어 멈추는지: 여러 마을 x 여러 병력으로 끝까지 돌려, 가장 오래 가만히 있던 시간과 시간 초과 판을 센다.
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
JS = """
() => { var n = 0, maxStuck = 0, timeUps = 0, idleEnd = 0, t0 = performance.now(), worst = '';
  for (var L = 2; L <= 8; L++) for (var s = 0; s < 12; s++) {
    var base = V.genBase(L, { seed: 7000 + L*100 + s, dm: 0.6 + (s%3)*0.25, gaps: s % 3, wm: 1 });
    var all = V.TROOP_IDS.filter(function(t){ return V.TROOP[t].unlock <= Math.min(7, L); });
    var army = all.map(function(t){ return { t: t, n: t === 'bear' ? 1 : t === 'heal' ? 1 : 2 + (s % 4), lv: L }; });
    if (s % 4 === 0) army = [{ t: 'pea', n: 30, lv: 6 }]; if (s % 4 === 1) army = [{ t: 'rock', n: 8, lv: 6 }, { t: 'boom', n: L >= 3 ? 4 : 0, lv: 3 }];
    ['smart', 'random'].forEach(function(st){
      var b = new V.Battle(base.layout, { seed: s + 1, quiet: true }), ar = V.AutoRaid(b, army, s + 3, st), g = 0;
      while (!b.over && g++ < 5000) { ar.step(); b.step(); }
      n++; if (b.stuck > maxStuck) { maxStuck = b.stuck; worst = 'L' + L + ' s' + s + ' ' + st; }
      if (b.timeUp) { timeUps++; var idle = 0; b.units.forEach(function(u){ if (u.d.pref !== 'heal' && !u.moving && u.atkT <= 0 && u.cd < -1) idle++; }); if (idle) idleEnd++; }
    });
  }
  return { battles: n, maxStuckSec: +maxStuck.toFixed(2), worst: worst, timeUps: timeUps, timeUpWithIdleUnits: idleEnd, msPerBattle: +((performance.now()-t0)/n).toFixed(1) }; }
"""
with sync_playwright() as pw:
    br, page, errs = open_page(pw, "pc")
    print(json.dumps(page.evaluate(JS)))
    for e in errs: print("[FAIL]", e.encode("ascii", "replace").decode())
    print("[OK] errors=%d" % len(errs))
    br.close()
