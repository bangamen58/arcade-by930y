# -*- coding: utf-8 -*-
# 습격 상대 난이도 / 내 마을 방어(컴퓨터 습격대) 결과 분포 / Net.score 연동
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
JS = """
() => { var out = [];
  for (var L = 1; L <= 8; L++) { [0, 300, 800].forEach(function(tro){
    var H = V.BLD.camp.cnt[L-1] * V.campCapOf(L), st = 0, pc = 0, K = 8, lt = 0, dst = 0, dpc = 0;
    for (var s = 0; s < K; s++) {
      var base = V.raidBase(L, tro, 900 + s*13 + L), army = L === 1 ? [{t:'pea',n:8,lv:1},{t:'sling',n:4,lv:1}] : V.genArmy(L, H, 50+s);
      army.forEach(function(g){ g.lv = Math.max(1, L-1); });
      var r = V.simBest(base.layout, army, { seed: 5+s, buff: base.buff });
      st += r.stars; pc += r.pct; lt += base.loot.fruit;
      // 방어: 같은 레벨 다 지은 마을(dm 1)에 컴퓨터 습격대
      var mine = V.genBase(L, { seed: 300+s, dm: 1, lvf: 0.9 }), housing = V.raiderHousing(L, tro);
      var d = V.simulate(mine.layout, V.genArmy(L, housing, 70+s), { seed: 70+s, style: 'smart' });
      dst += d.stars; dpc += d.pct;
    }
    out.push('L'+L+' tro'+tro+' | raid(best plan) '+(st/K).toFixed(1)+'* '+Math.round(pc/K)+'% loot~'+Math.round(lt/K)+' | my defense: attacker gets '+(dst/K).toFixed(1)+'* '+Math.round(dpc/K)+'%');
  }); }
  var calls = []; window.Net = { score: function(g, v){ calls.push([g, v]); } }; V.setTro(37); out.push('Net.score calls: ' + JSON.stringify(calls));
  delete window.Net; V.setTro(38); out.push('no Net ok, tro=' + V.S.tro);
  return out; }
"""
with sync_playwright() as pw:
    br, page, errs = open_page(pw, "pc")
    for r in page.evaluate(JS): print(r)
    for e in errs: print("[FAIL]", e.encode("ascii", "replace").decode())
    print("[OK] errors=%d" % len(errs))
    br.close()
