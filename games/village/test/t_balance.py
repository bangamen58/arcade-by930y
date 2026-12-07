# -*- coding: utf-8 -*-
# 이야기 판 균형: 그 성 레벨의 보통 병력으로 잘 내려놓았을 때(smart) / 아무 데나(random)
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
JS = """
() => {
  var out = [], camps = V.BLD.camp.cnt;
  for (var i = 0; i < V.STORY_N; i++) {
    var L = 1 + Math.floor(i/3), H = camps[L-1] * V.campCapOf(L), base = V.storyBase(i);
    var nd = base.layout.filter(function(b){return V.BLD[b.t].cat==='def'}).length, nw = base.layout.filter(function(b){return b.t==='wall'}).length;
    var row = { i: i+1, L: L, H: H, def: nd, wall: nw, n: base.layout.length };
    var t0 = performance.now(), stuck = 0;
    ['plan','smart','random'].forEach(function(style){
      var st = 0, pc = 0, K = style==='plan' ? 3 : 6;
      for (var s = 0; s < K; s++) {
        var army = i < 3 ? [{t:'pea', n: i===0?5:8, lv:1},{t:'sling', n: i===0?0:4, lv:1}] : V.genArmy(L, H, 100+s);
        army.forEach(function(g){ g.lv = Math.max(1, L-1); });
        var r = style==='plan' ? V.simBest(base.layout, army, { seed: 31+s*7, buff: base.buff }) : V.simulate(base.layout, army, { seed: 31+s*7, style: style, buff: base.buff });
        st += r.stars; pc += r.pct; stuck = Math.max(stuck, r.stuck); row[style+'T'] = (row[style+'T']||0) + r.time/K; row[style+'L'] = (row[style+'L']||0) + r.lost/r.sent/K;
      }
      row[style] = (st/K).toFixed(1) + '* ' + Math.round(pc/K) + '%';
    });
    row.ms = Math.round((performance.now()-t0)/12); row.stuck = stuck;
    out.push(row);
  }
  return out;
}
"""
with sync_playwright() as pw:
    br, page, errs = open_page(pw, "pc")
    rows = page.evaluate(JS)
    for r in rows: print('%2d L%d H%3d def%2d w%2d | plan %s | smart %s t%3d lost%.2f | random %s t%3d lost%.2f | stuck %s' % (r['i'], r['L'], r['H'], r['def'], r['wall'], r['plan'], r['smart'], r['smartT'], r['smartL'], r['random'], r['randomT'], r['randomL'], r['stuck']))
    for e in errs: print("[FAIL]", e.encode("ascii", "replace").decode())
    br.close()
