# -*- coding: utf-8 -*-
# 큰 시험: (1) 12코스 컴퓨터 8대 완주 (2) 아이템 10종 발동 (3) 키보드·터치 조작 (4) 컵 대회 처음~결과표 (5) 혼자 달리기 유령 저장 (6) 빠르기 재기
import sys, json, time
from common import *
allok = True
def chk(c, m):
    global allok
    allok = ok(c, m) and allok

SIM = """(cls) => K.TRACKS.map(d => { var R = K.simRace({track: d.id, cls: cls, seed: 11}, 400), R2 = K.simRace({track: d.id, cls: cls, seed: 5, forceBranch: true}, 400), s = R.stats;
  return {id: d.id, over: R.over && R2.over, bad: R.badLap, n: R.order.length, uniq: new Set(R.order).size, laps: Math.min.apply(null, R.laps), sorted: R.times.every((t, i) => i === 0 || t >= R.times[i - 1]),
    first: R.times[0], last: R.times[7], jumps: s.jumps, needJ: (d.jumps || []).length * 8, branch: R2.stats.branch, resp: s.resp, resp2: R2.stats.resp, falls: s.falls, hits: s.hits, drifts: s.drifts, uses: Object.keys(s.uses).length}; })"""

ITEMS = """() => { var out = {};
  function mk() { var ks = []; for (var i = 0; i < 8; i++) ks.push({ch: i, body: 0, wheel: 0, skill: 0.95});
    var r = K.newRace({track: 'beach', cls: 1, mode: 'free', karts: ks, seed: 3, cd: 0.05}); r.boxes = [];
    for (var n = 0; n < 240; n++) K.stepRace(r, K.DT); return r; }
  function run(r, sec, fn) { for (var n = 0; n < sec * 60; n++) { K.stepRace(r, K.DT); if (fn && fn()) return true; } return false; }
  function use(r, k, id) { K.giveItem(k, id); return K.useItem(r, k); }
  function put(r, o, k, dist) { var p = {}; K.ahead(r.track, k, dist, k.lat, -1, p); o.x = p.x; o.z = p.z; o.seg = p.i; o.br = -1; o.h = o.vd = k.h; K.locate(r.track, o); o.y = o.gy; o.inv = 0; o.shield = 0; }
  var r, k, o, a;
  r = mk(); k = r.sorted[4]; use(r, k, 'jelly'); a = k.boost > 0; run(r, 0.6); out.jelly = a && k.sp > k.st.vmax * 1.15;
  r = mk(); k = r.sorted[4]; K.giveItem(k, 'jelly3'); K.useItem(r, k); a = k.itemN === 2 && k.item === 'jelly3'; K.useItem(r, k); K.useItem(r, k); out.jelly3 = a && k.item === null && k.boost > 0;
  r = mk(); k = r.sorted[7]; o = r.sorted[6]; put(r, o, k, 14); use(r, k, 'ball'); a = r.items.some(e => e.type === 'ball'); out.ball = a && run(r, 3, () => o.spin > 0);
  r = mk(); k = r.sorted[0]; o = r.sorted[1]; use(r, k, 'soap'); var sp = r.items.filter(e => e.type === 'soap')[0]; a = !!sp; if (sp) { o.x = sp.x - Math.sin(o.h) * 3; o.z = sp.z - Math.cos(o.h) * 3; o.h = o.vd = k.h; o.seg = sp.seg; K.locate(r.track, o); o.inv = 0; } out.soap = a && run(r, 2, () => o.spin > 0) && r.items.indexOf(sp) < 0;
  r = mk(); k = r.sorted[3]; use(r, k, 'bubble'); a = k.shield > 0; var blocked = K.hitKart(r, k, 'ball') === false; out.bubble = a && blocked && k.shield === 0 && k.spin <= 0;
  r = mk(); k = r.sorted[5]; o = r.sorted[4]; use(r, k, 'bee'); var bee = r.items.filter(e => e.type === 'bee')[0]; a = !!bee && bee.target === o; out.bee = a && run(r, 8, () => o.spin > 0);
  r = mk(); k = r.sorted[7]; use(r, k, 'cloud'); out.cloud = r.karts.every(q => q === k ? q.slow <= 0 : q.slow > 0);
  r = mk(); k = r.sorted[7]; var p0 = k.prog; use(r, k, 'wings'); run(r, 1); a = k.wings > 0 && k.y > k.gy + 1; run(r, 3.6); out.wings = a && k.wings <= 0 && (k.prog - p0) > r.V * 1.3 * 4;
  r = mk(); k = r.sorted[2]; o = r.sorted[3]; put(r, o, k, -5); use(r, k, 'top'); out.top = o.spin > 0 && k.spin <= 0 && r.rings.length === 1;
  r = mk(); k = r.sorted[6]; o = r.sorted[5]; use(r, k, 'pepper'); a = k.pepper > 0; put(r, o, k, 1.5); run(r, 0.2); out.pepper = a && o.spin > 0 && k.spin <= 0;
  // 상자를 지나면 아이템이 생기는지, 순위가 낮을수록 좋은 것이 나오는지
  r = mk(); var cnt = [0, 0], good = {jelly3: 1, wings: 1, pepper: 1, cloud: 1, bee: 1};
  for (var i = 0; i < 3000; i++) { r.sorted[0].rank = 1; if (good[K.pickItem(r, r.sorted[0])]) cnt[0]++; r.sorted[7].rank = 8; if (good[K.pickItem(r, r.sorted[7])]) cnt[1]++; }
  out.odds = cnt[1] > cnt[0] * 3; out.oddsN = cnt;
  r = K.newRace({track: 'beach', cls: 1, mode: 'free', karts: [{ch: 0, body: 0, wheel: 0, skill: 1}], seed: 3, cd: 0.05}); k = r.karts[0]; out.boxGive = run(r, 30, () => !!k.item);
  return out; }"""

with sync_playwright() as pw:
    # ---------- (1)(2) 계산 시험을 진짜 브라우저 안에서 ----------
    s = Sess(pw, "pc"); s.open()
    for cls in (0, 1, 2):
        t0 = time.time(); res = s.page.evaluate(SIM, cls)
        for r in res:
            good = r["over"] and r["bad"] == 0 and r["n"] == 8 and r["uniq"] == 8 and r["laps"] >= 3 and r["sorted"] and r["jumps"] >= r["needJ"] - 2 and r["branch"] >= 8 and r["resp"] <= 6 and r["resp2"] <= 9
            chk(good, "cls%d %-8s 8 karts x 3 laps  first=%.1fs last=%.1fs jumps=%d/%d branch=%d resp=%d/%d falls=%d hits=%d drifts=%d itemKinds=%d" % (cls, r["id"], r["first"], r["last"], r["jumps"], r["needJ"], r["branch"], r["resp"], r["resp2"], r["falls"], r["hits"], r["drifts"], r["uses"]))
        print("   (cls %d: %.1fs)" % (cls, time.time() - t0))
    it = s.page.evaluate(ITEMS)
    for k in ["jelly", "jelly3", "ball", "soap", "bubble", "bee", "cloud", "wings", "top", "pepper", "odds", "boxGive"]:
        chk(it.get(k) is True, "item %s" % k + (" %s" % it["oddsN"] if k == "odds" else ""))

    # ---------- (3) 키보드 조작 ----------
    pg = s.page
    pg.evaluate("() => { K.debug.noIntro = true; K.debug.noAutoPause = true; K.startTime('beach', 1); K.game.race.cd = 0.3; }")
    pg.wait_for_function("() => K.game.race.phase === 'run' && K.game.race.human.sp > 15", timeout=30000)
    H = "() => { var k = K.game.race.human; return {h: k.h, drift: k.drift, dc: k.dc, boost: k.boost, n: k.itemN, sp: k.sp, st: k.steer}; }"
    a = pg.evaluate(H); pg.keyboard.down("ArrowLeft"); pg.wait_for_timeout(700); b = pg.evaluate(H); pg.keyboard.up("ArrowLeft")
    chk(b["h"] > a["h"] + 0.1, "key ArrowLeft turns left (h %.2f -> %.2f)" % (a["h"], b["h"]))
    pg.keyboard.down("KeyD"); pg.wait_for_timeout(700); c = pg.evaluate(H); pg.keyboard.up("KeyD")
    chk(c["h"] < b["h"] - 0.1, "key D turns right (h %.2f -> %.2f)" % (b["h"], c["h"]))
    pg.evaluate("() => { var r = K.game.race, k = r.human, p = {}; K.pathPos(r.track.main, 0.02 * r.track.len, 0, p); k.x = p.x; k.z = p.z; k.seg = p.i; k.h = k.vd = p.ang; k.sp = 26; }")
    pg.keyboard.down("Space"); pg.keyboard.down("ArrowLeft"); pg.wait_for_function("() => K.game.race.human.drift === 1 && K.game.race.human.dstage >= 1", timeout=15000); d = pg.evaluate(H)
    pg.keyboard.up("Space"); pg.keyboard.up("ArrowLeft"); pg.wait_for_timeout(250); e = pg.evaluate(H)
    chk(d["drift"] == 1 and d["dc"] > 0.9 and e["drift"] == 0 and e["boost"] > 0, "Space+Left drifts, release gives boost (dc %.2f, boost %.2f)" % (d["dc"], e["boost"]))
    n0 = pg.evaluate(H)["n"]; pg.keyboard.press("ShiftLeft"); pg.wait_for_timeout(400); n1 = pg.evaluate(H)["n"]; pg.keyboard.press("KeyX"); pg.wait_for_timeout(400); n2 = pg.evaluate(H)["n"]
    chk(n0 == 3 and n1 == 2 and n2 == 1, "Shift / X use item (%s -> %s -> %s)" % (n0, n1, n2))
    pg.keyboard.press("KeyP"); pg.wait_for_timeout(300); t1 = pg.evaluate("() => K.game.race.time"); pg.wait_for_timeout(500); t2 = pg.evaluate("() => K.game.race.time")
    chk(pg.evaluate("() => K.game.paused") and t1 == t2 and pg.is_visible("#pause"), "P pauses (time stays %.2f)" % t1)
    pg.click("#pGo"); pg.wait_for_timeout(400); chk(pg.evaluate("() => K.game.race.time") > t2, "resume continues")

    # ---------- (5) 혼자 달리기: 끝까지 → 기록·유령 저장 → 다음 판에 유령 ----------
    pg.evaluate("() => { var r = K.game.race; r.human.auto = true; var n = 0; while (r.phase !== 'over' && n++ < 40000) K.stepRace(r, K.DT); }")
    pg.wait_for_selector("#result:not(.hide)", timeout=20000)
    tt = pg.evaluate("() => ({title: document.getElementById('rTitle').textContent, sub: document.getElementById('rSub').textContent, best: K.save.best['beach:1'], ghost: (JSON.parse(localStorage.getItem('mini-arcade:kart:ghost:beach:1')) || []).length, saved: !!localStorage.getItem('mini-arcade:kart:save')})")
    chk(tt["best"] and tt["best"] > 60 and tt["ghost"] > 2000, "time trial result saved: best %.2fs, ghost samples %d" % (tt["best"] or 0, tt["ghost"] / 4))
    print("shot", s.shot("result_time_pc"))
    pg.click("#rAgain"); pg.wait_for_timeout(600)
    pg.evaluate("() => { var r = K.game.race; r.cd = 0.1; }"); pg.wait_for_function("() => K.game.race.phase === 'run' && K.game.race.time > 1.5", timeout=30000)
    chk(pg.evaluate("() => !!K.game.race.ghost && !!K.game.race.gpos"), "ghost of best run plays in next time trial")
    print("shot", s.shot("ghost_pc"))
    errs = [e for e in s.errors if "404" not in e]; chk(not errs, "pc: no console errors " + str(errs[:3])); s.close()

    # ---------- (3) 터치 조작 + (4) 컵 대회를 화면 단추로 처음부터 끝까지 ----------
    s = Sess(pw, "phone390"); s.open(); pg = s.page
    pg.evaluate("() => { K.debug.noIntro = true; K.debug.noAutoPause = true; }")
    pg.tap("#chars button:nth-child(2)"); pg.tap("#mCup"); pg.wait_for_timeout(200); pg.tap("#suList button:nth-child(1)"); pg.tap("#suCls button:nth-child(1)"); pg.tap("#suGo")
    pg.wait_for_function("() => K.game.race && K.game.race.phase === 'count'", timeout=10000)
    chk(pg.evaluate("() => K.game.race.karts.length === 8 && K.game.race.human.rank === 8 && K.game.mode === 'cup' && K.game.race.def.id === 'beach'"), "cup starts: 8 karts, player on last grid slot")
    cdp = s.ctx.new_cdp_session(pg)
    def touch(kind, pts): cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for (x, y, i) in pts]})
    pg.evaluate("() => { K.game.race.cd = 0.2; }"); pg.wait_for_function("() => K.game.race.phase === 'run' && K.game.race.human.sp > 14", timeout=30000)
    touch("touchStart", [(60, 400, 1)]); pg.wait_for_timeout(350); st = pg.evaluate("() => K.input.read().steer"); touch("touchEnd", [])
    chk(st == 1, "touch left half steers left (steer=%s)" % st)
    touch("touchStart", [(330, 400, 1)]); pg.wait_for_timeout(350); st = pg.evaluate("() => K.input.read().steer"); touch("touchEnd", [])
    chk(st == -1, "touch right half steers right (steer=%s)" % st)
    bb = pg.evaluate("() => { var r = document.getElementById('bDR').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }")
    touch("touchStart", [(bb[0], bb[1], 1)]); pg.wait_for_timeout(350); dr = pg.evaluate("() => { var i = K.input.read(); return [i.steer, i.drift]; }"); touch("touchEnd", [])
    pg.wait_for_timeout(200); dr2 = pg.evaluate("() => { var i = K.input.read(); return [i.steer, i.drift]; }")
    chk(dr == [-1, True] and dr2 == [0, False] and bb[2] >= 56 and bb[3] >= 56, "right drift button = steer right + drift, released after (%s -> %s, %dx%dpx)" % (dr, dr2, bb[2], bb[3]))
    pg.evaluate("() => K.giveItem(K.game.race.human, 'bubble')"); pg.wait_for_timeout(300); print("shot", s.shot("hud_item_phone"))
    ib = pg.evaluate("() => { var r = document.getElementById('bItem').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }")
    touch("touchStart", [(ib[0], ib[1], 1)]); touch("touchEnd", []); pg.wait_for_timeout(400)
    chk(pg.evaluate("() => K.game.race.human.shield > 0 && !K.game.race.human.item") and ib[2] >= 56, "item button uses the item (bubble shield on)")
    pg.wait_for_timeout(600); print("shot", s.shot("shield_phone"))
    # 봇이 대신 몬다: 첫 코스는 진짜 화면 돌리기로 잠깐, 나머지는 빨리 감기
    pg.evaluate("() => { K.debug.autoDrive = true; K.debug.speed = 6; }"); pg.wait_for_timeout(4000)
    pts_total = 0
    for rnd in range(4):
        pg.evaluate("() => { var r = K.game.race; r.human.auto = true; var n = 0; while (r.phase !== 'over' && n++ < 40000) K.stepRace(r, K.DT); }")
        pg.wait_for_selector("#result:not(.hide)", timeout=30000)
        info = pg.evaluate("() => ({title: document.getElementById('rTitle').textContent, sub: document.getElementById('rSub').textContent, rows: document.querySelectorAll('#rRows .rw').length, me: document.querySelectorAll('#rRows .rw.me').length, place: K.game.race.human.place, pts: K.game.cup.pts.slice(), next: !document.getElementById('rNext').classList.contains('hide'), track: K.game.race.def.id, fits: document.querySelector('#result .card').getBoundingClientRect().bottom <= innerHeight && document.getElementById('rQuit').getBoundingClientRect().bottom <= innerHeight})")
        tot = sum(info["pts"]); want = sum([15, 12, 10, 8, 6, 4, 2, 1]) * (rnd + 1)
        chk(info["rows"] == 8 and info["me"] == 1 and tot == want and info["fits"] and info["next"] == (rnd < 3), "cup race %d (%s): place %d, table 8 rows, points sum %d, card fits" % (rnd + 1, info["track"], info["place"], tot))
        if rnd == 0: print("shot", s.shot("result_race_phone"))
        if rnd < 3:
            pg.tap("#rNext"); pg.wait_for_function("() => K.game.race && K.game.race.phase === 'count' && K.game.cup.round === %d" % (rnd + 1), timeout=10000)
            pg.evaluate("() => { K.game.race.cd = 0.1; }"); pg.wait_for_timeout(1500)
    fin = pg.evaluate("() => ({title: document.getElementById('rTitle').textContent, sub: document.getElementById('rSub').textContent, tr: K.trophies(), cups: K.save.cups, stored: JSON.parse(localStorage.getItem('mini-arcade:kart:save')).cups})")
    print("   cup final:", json.dumps(fin, ensure_ascii=True))
    chk(fin["cups"] == fin["stored"], "cup medal saved to localStorage (trophies=%d)" % fin["tr"])
    print("shot", s.shot("result_cup_phone"))
    pg.tap("#rQuit"); pg.wait_for_timeout(400)
    chk(pg.is_visible("#home") and pg.evaluate("() => document.getElementById('trN').textContent == String(K.trophies())"), "back to home, trophy count shown")
    errs = [e for e in s.errors if "404" not in e]; chk(not errs, "phone: no console errors " + str(errs[:3])); s.close()
print("ALL OK" if allok else "SOME FAILED")
sys.exit(0 if allok else 1)
