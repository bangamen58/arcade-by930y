// 꼬마 왕국 — 시작, 매 화면 돌리기, 손가락·마우스·키보드, 내 마을에서 하는 일, 안내, 꺼 둔 동안 계산.
(function () {
  var V = window.V, UI = V.UI, R = V.R, BC = V.BC, h = UI.h, $ = UI.$;
  V.mode = 'home';
  var H = (V.H = { sel: null, move: null, ghost: null });
  var Home = (V.Home = {});
  var cv;

  // ---------- 내 마을에서 하는 일 ----------
  Home.startPlace = function (t) {
    var w = V.BLD[t].w, c = R.toWorld(R.W / 2, R.H / 2), p = V.findFree(w, Math.max(V.B0 + 1, Math.min(V.B1 - 1, c.x)), Math.max(V.B0 + 1, Math.min(V.B1 - 1, c.y)));
    if (!p) return UI.no('놓을 땅이 없어요');
    H.sel = null; H.ghost = { t: t, x: p.x, y: p.y, ok: true, dx: 1, dy: 0 };
    Home.showPlace();
  };
  Home.showPlace = function () {
    var g = H.ghost;
    $('placebar').className = g ? 'placebar' : 'placebar hide';
    $('dock').className = g ? 'hide' : '';
    if (g) $('plText').textContent = V.BLD[g.t].name + ' · 끌어서 자리를 정해요';
  };
  Home.setGhost = function (x, y) {
    var g = H.ghost, w = V.BLD[g.t].w;
    x = Math.max(V.B0, Math.min(V.B1 - w, x)); y = Math.max(V.B0, Math.min(V.B1 - w, y));
    if (x !== g.x || y !== g.y) { g.dx = Math.sign(x - g.x); g.dy = g.dx ? 0 : Math.sign(y - g.y); }
    g.x = x; g.y = y; g.ok = V.freeAt(x, y, w);
  };
  Home.confirmPlace = function () {
    var g = H.ghost; if (!g) return;
    if (!g.ok) return UI.no('거기는 놓을 수 없어요');
    var r = V.build(g.t, g.x, g.y);
    if (typeof r === 'string') return UI.no(r);
    var w = V.BLD[g.t].w;
    R.puff(g.x + w / 2, g.y + w / 2, 0.2, 6 + w * 3); V.Sfx.play('build');
    if (r.lv > 0) r._pop = R.time + 0.5;
    var again = (g.t === 'wall' || V.BLD[g.t].cat === 'deco') && !V.canBuild(g.t);
    if (again) {
      var dirs = [[g.dx, g.dy], [1, 0], [0, 1], [-1, 0], [0, -1]], np = null;
      dirs.forEach(function (d) { if (!np && (d[0] || d[1]) && V.freeAt(g.x + d[0], g.y + d[1], 1)) np = { x: g.x + d[0], y: g.y + d[1], dx: d[0], dy: d[1] }; });
      if (np) { g.x = np.x; g.y = np.y; g.dx = np.dx; g.dy = np.dy; g.ok = true; return; }
    }
    H.ghost = null; Home.showPlace();
    if (r.lv > 0 || V.BLD[g.t].cat !== 'wall') H.sel = null;
  };
  Home.cancelPlace = function () { H.ghost = null; Home.showPlace(); };
  Home.collect = function (b) {
    var d = V.BLD[b.t], got = 0;
    V.S.b.forEach(function (o) { // 같은 종류는 한꺼번에
      if (o.t !== b.t || o.up || o.lv < 1) return;
      var g = V.collect(o);
      if (g > 0) {
        got += g;
        R.fly(o.x + 1, o.y + 1, d.prod, Math.min(8, 2 + Math.floor(g / 30)));
        R.text(o.x + 1, o.y + 1, 1.8, '+' + V.fmt(g), d.prod === 'fruit' ? '#ffb3a8' : '#a8dcff', 15);
      }
    });
    if (got > 0) { V.Sfx.play('coin'); V.bump('collects'); }
    else if (V.stored(b) >= 1) UI.no('창고가 꽉 찼어요. 창고를 더 짓거나 올려요');
    return got;
  };
  Home.upgrade = function (b) {
    var w = V.upgrade(b);
    if (w) { UI.no(w); return false; }
    var bw = V.BLD[b.t].w;
    R.puff(b.x + bw / 2, b.y + bw / 2, 0.3, 6); V.Sfx.play('build');
    if (!b.up) { b._pop = R.time + 0.5; R.stars(b.x + bw / 2, b.y + bw / 2, 0.8, 4); }
    return true;
  };
  Home.rush = function (b) { if (V.rush(b)) V.Sfx.play('pop'); else UI.no('반짝 보석이 모자라요'); };
  Home.clean = function (b) {
    var c = V.bCost(b.t, 1);
    if (!V.pay('fruit', c)) return UI.no('열매가 모자라요');
    var g = 1 + (Math.random() < 0.4 ? 1 : 0);
    V.S.gem += g; V.bump('cleaned'); V.removeB(b); H.sel = null;
    R.puff(b.x + 0.5, b.y + 0.5, 0.2, 8); R.stars(b.x + 0.5, b.y + 0.5, 0.5, 4, '#d6a8ff'); R.text(b.x + 0.5, b.y + 0.5, 1.2, '💎 +' + g, '#e6c8ff', 16);
    V.Sfx.tune(['pop', 'coin'], 90);
  };
  Home.fit = function () {
    var x0 = 99, y0 = 99, x1 = 0, y1 = 0;
    V.S.b.forEach(function (b) { var d = V.BLD[b.t]; if (d.cat === 'obst') return; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + d.w); y1 = Math.max(y1, b.y + d.w); });
    var land = R.H < 480;
    R.fitBox(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, land ? 50 : 110, land ? 10 : 90, 1.15, 0.56);
  };
  Home.afterBattle = function () { Home.showPlace(); tutorial(); UI.refresh(); };

  function onEvents(ev) {
    ev.forEach(function (e) {
      if (e.k === 'built') {
        var b = e.b, w = V.BLD[b.t].w;
        b._pop = R.time + 0.6;
        R.puff(b.x + w / 2, b.y + w / 2, 0.4, 10); R.stars(b.x + w / 2, b.y + w / 2, 1, 6); R.sparkRing(b.x + w / 2, b.y + w / 2, w);
        R.text(b.x + w / 2, b.y + w / 2, w === 3 ? 3 : 2.2, b.lv === 1 ? '완성!' : b.lv + '레벨!', '#fff3a8', 17);
        V.Sfx.tune(['done', 'star'], 130);
        UI.toast(V.BLD[b.t].name + (b.lv === 1 ? ' 완성!' : ' ' + b.lv + '레벨 완성!'), true);
        if (b.t === 'hq') { // 큰 일: 화면이 살짝 흔들리고 꽃가루가 펑
          R.shake = 0.35; R.confetti(b.x + w / 2, b.y + w / 2, 3.2);
          V.THEME_IDS.forEach(function (id) { var T = V.THEMES[id]; if (T.lock === b.lv) setTimeout(function () { if (V.mode === 'home') UI.toast('🎨 새 땅 무늬 「' + T.icon + ' ' + T.name + '」 열림! ⚙️ 설정에서 바꿔요', true); }, 2200); });
        }
      } else if (e.k === 'trained') {
        var br = V.find('barracks');
        if (br && V.mode === 'home') { R.text(br.x + 1, br.y + 1, 2, V.TROOP[e.t].name + ' +1', '#d8ffb0', 13); V.Sfx.play('pop'); }
      } else if (e.k === 'research') { UI.toast(V.TROOP[e.t].name + ' 연구 끝! ' + V.resLv(e.t) + '레벨', true); V.Sfx.tune(['done', 'star'], 130); }
    });
  }

  // ---------- 처음 하는 아이를 위한 안내 ----------
  function tutorial() {
    var S = V.S;
    if (V.mode !== 'home' || S.tut >= 5) return UI.guide(null);
    if (S.tut === 0) { if (V.count('farm')) S.tut = 1; else return UI.guide(H.ghost ? '땅에서 끌어 자리를 정하고 ✔ 를 눌러요' : '어서 와요! 먼저 「🔨 짓기」에서 열매 농장을 지어 봐요', H.ghost ? 'plOk' : 'bBuild'); }
    if (S.tut === 1) { if (V.count('barracks')) S.tut = 2; else return UI.guide(H.ghost ? '자리를 정하고 ✔ 를 눌러요' : '잘했어요! 이번엔 「🔨 짓기 → 병사」에서 훈련소를 지어요', H.ghost ? 'plOk' : 'bBuild'); }
    if (S.tut === 2) {
      var n = (S.stat.trained || 0) + S.q.length;
      if (n >= 5) S.tut = 3;
      else if (V.barracksLv() < 1) return UI.guide('훈련소를 짓는 중이에요. 금방 끝나요!', null);
      else return UI.guide('훈련소를 누르고 「⚔️ 훈련」에서 콩알 병사 5명을 뽑아요 (' + n + '/5)', 'chArmy');
    }
    if (S.tut === 3) {
      if ((S.stat.battles || 0) >= 1) S.tut = 4;
      else if (V.armySize() < 5 && S.q.length) return UI.guide('병사들이 훈련하고 있어요. 조금만 기다려요!', null);
      else return UI.guide('준비 끝! 「📖 이야기」에서 첫 판에 도전해요', 'bStory');
    }
    if (S.tut === 4) { S.tut = 5; S.gem += 5; UI.toast('안내 끝! 선물로 💎 5개를 받았어요', true); V.saveSoon(); }
    UI.guide(null);
  }
  V.tutorial = tutorial;

  // ---------- 꺼 둔 동안 ----------
  V.runDefense = function (force) {
    var S = V.S, now = V.now(), hq = V.hqLv();
    var L = Math.max(1, Math.min(V.MAXHQ, hq + (Math.random() < 0.3 ? -1 : 0)));
    var seed = Math.floor(Math.random() * 1e9), housing = V.raiderHousing(L, S.tro);
    var army = V.genArmy(L, housing, seed), layout = V.layoutOf();
    var r = V.simulate(layout, army, { seed: seed, style: 'smart' });
    var capL = 120 * Math.pow(hq, 1.5), f = r.pct / 100;
    var lf = Math.floor(Math.min(S.fruit * 0.07, capL) * f), ld = Math.floor(Math.min(S.dew * 0.07, capL) * f);
    var tro = r.stars === 0 ? 4 + Math.floor(Math.random() * 3) : -(2 + r.stars);
    if (S.tro + tro < 0) tro = S.tro ? -S.tro : 0;
    S.fruit -= lf; S.dew -= ld; V.setTro(S.tro + tro);
    if (r.stars === 0) V.bump('defended');
    var rec = { at: force ? now : Math.min(now, Math.max(S.shield, S.seen + 600000)), seed: seed, army: army, layout: layout, stars: r.stars, pct: r.pct, lf: lf, ld: ld, tro: tro, seen: 0 };
    S.def.push(rec); if (S.def.length > 5) S.def.shift();
    S.shield = now + (r.stars > 0 ? 3 : 1) * 3600000;
    return rec;
  };
  V.comeBack = function () {
    var S = V.S, now = V.now(), away = now - S.seen, ev = V.tick(), built = 0, trained = 0, rec = null;
    ev.forEach(function (e) { if (e.k === 'built') built++; if (e.k === 'trained') trained++; });
    if (away > 15 * 60000 && now > S.shield && (V.hqLv() >= 2 || (S.stat.raidWin || 0) > 0) && V.mode === 'home') {
      if (Math.random() < Math.min(0.95, 0.4 + away / (3 * 3600000))) rec = V.runDefense();
    }
    V.save();
    if (away < 60000 || V.mode !== 'home' || (!built && !trained && !rec)) { onEvents(ev); return null; }
    var body = h('div', 'info'), st = h('div', 'stats');
    function row(a, b) { st.appendChild(h('div', 'srow', [h('span', null, a), h('b', null, b)])); }
    row('자리를 비운 시간', V.fmtTime(away / 1000));
    if (built) row('끝난 공사', built + '개');
    if (trained) row('훈련 끝난 병사', trained + '명');
    if (rec) { row('습격대가 다녀갔어요', (rec.stars === 0 ? '🛡️ 막아 냈어요!' : '😵 ' + rec.pct + '% 털림') + '  🏆 ' + (rec.tro >= 0 ? '+' : '') + rec.tro); if (rec.lf || rec.ld) row('잃은 것', '🍎 ' + V.fmt(rec.lf) + '  💧 ' + V.fmt(rec.ld)); }
    body.appendChild(h('p', null, '농장과 샘에도 열매와 이슬이 쌓였어요. 풍선을 톡톡 눌러 모아요!'));
    body.appendChild(st);
    var bt = h('div', 'btns', [rec ? h('button', 'big', '🎬 다시 보기', function () { rec.seen = 1; UI.close(); BC.replay(rec); }) : null, h('button', 'big up', '좋아요!', UI.close)]);
    body.appendChild(bt);
    UI.open('👋 다녀왔군요!', body);
    return { away: away, built: built, trained: trained, rec: rec };
  };

  // ---------- 손가락·마우스 ----------
  var pts = {}, np = 0, drag = null, pinch = null, holdT = 0;
  function hgt(b) { var w = V.BLD[b.t].w; return w === 1 ? 0.7 : w === 3 ? 2.2 : (b.t === 'tower' || b.t === 'bell' || b.t === 'lab') ? 2 : 1.3; }
  function pick(px, py) {
    var w = R.toWorld(px, py), zs = [2, 1.5, 1, 0.5, 0];
    for (var i = 0; i < zs.length; i++) { var z = zs[i], b = V.bAt(Math.floor(w.x + z * 1.0625), Math.floor(w.y + z * 1.0625)); if (b && hgt(b) >= z) return b; }
    return null;
  }
  function tileAt(px, py, w) { var p = R.toWorld(px, py); return { x: Math.round(p.x - w / 2), y: Math.round(p.y - w / 2) }; }
  function down(e) {
    V.Sfx.unlock();
    if (UI.isOpen) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    pts[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; np = Object.keys(pts).length;
    if (np === 2) { drag = null; var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; return; }
    if (np > 2) return;
    drag = { id: e.pointerId, moved: false, kind: 'pan', t: performance.now() };
    if (V.mode === 'home') {
      var wp = R.toWorld(e.clientX, e.clientY);
      if (H.ghost) { var gw = V.BLD[H.ghost.t].w, pb = pick(e.clientX, e.clientY); if ((wp.x >= H.ghost.x - 0.5 && wp.x < H.ghost.x + gw + 0.5 && wp.y >= H.ghost.y - 0.5 && wp.y < H.ghost.y + gw + 0.5)) drag.kind = 'ghost'; }
      else if (H.sel && pick(e.clientX, e.clientY) === H.sel && V.BLD[H.sel.t].cat !== 'obst') drag.kind = 'move';
    } else { holdT = 0; drag.hold = true; }
  }
  function move(e) {
    var p = pts[e.pointerId]; if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (np === 2 && pinch) {
      var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinch.d > 10) R.zoomAt(mx, my, d / pinch.d);
      V.cam.x -= (mx - pinch.mx) / V.cam.s; V.cam.y -= (my - pinch.my) / V.cam.s; R.clampCam();
      pinch.d = d; pinch.mx = mx; pinch.my = my; return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(p.x - p.sx, p.y - p.sy) > 9) { drag.moved = true; drag.hold = false; dx = p.x - p.sx; dy = p.y - p.sy; }
    if (!drag.moved) return;
    if (drag.kind === 'pan') { V.cam.x -= dx / V.cam.s; V.cam.y -= dy / V.cam.s; R.clampCam(); }
    else if (drag.kind === 'ghost') { var t = tileAt(p.x, p.y, V.BLD[H.ghost.t].w); Home.setGhost(t.x, t.y); }
    else if (drag.kind === 'move') {
      var w = V.BLD[H.sel.t].w, t2 = tileAt(p.x, p.y, w);
      t2.x = Math.max(V.B0, Math.min(V.B1 - w, t2.x)); t2.y = Math.max(V.B0, Math.min(V.B1 - w, t2.y));
      H.move = { b: H.sel, x: t2.x, y: t2.y, ok: V.freeAt(t2.x, t2.y, w, H.sel) };
    }
  }
  function up(e) {
    var p = pts[e.pointerId]; if (!p) return;
    delete pts[e.pointerId]; np = Object.keys(pts).length;
    if (np < 2) pinch = null;
    if (!drag || drag.id !== e.pointerId) return;
    var d = drag; drag = null;
    if (e.type === 'pointercancel') { H.move = null; return; }
    if (!d.moved) { if (!d.held) tap(p.x, p.y); return; }
    if (d.kind === 'move' && H.move) {
      if (H.move.ok) { H.sel.x = H.move.x; H.sel.y = H.move.y; V.Sfx.play('drop'); R.puff(H.sel.x + 0.5, H.sel.y + 0.5, 0.1, 3); V.saveSoon(); } else V.Sfx.play('no');
      H.move = null;
    }
  }
  function tap(px, py) {
    if (V.mode === 'battle') { var w = R.toWorld(px, py); if (BC.deployAt(w.x, w.y) === false && BC.kind === 'replay') {} return; }
    if (H.ghost) { var t = tileAt(px, py, V.BLD[H.ghost.t].w); Home.setGhost(t.x, t.y); return; }
    var b = pick(px, py);
    if (!b) { H.sel = null; return; }
    V.Sfx.play('tap');
    if (V.BLD[b.t].prod && !b.up && b.lv > 0 && V.stored(b) >= Math.max(8, V.prodCap(b.lv) * 0.04) && H.sel !== b) { if (Home.collect(b) > 0) return; }
    H.sel = H.sel === b ? null : b;
    if (H.sel) b._pop = R.time + 0.25;
  }
  function wheel(e) { e.preventDefault(); if (UI.isOpen) return; R.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 0.89); }
  var keys = {};
  function key(e) {
    if (e.type === 'keyup') { delete keys[e.key]; return; }
    keys[e.key] = 1;
    if (e.key === 'Escape') { if (UI.isOpen) { if (!$('mClose').classList.contains('hide')) UI.close(); } else if (H.ghost) Home.cancelPlace(); else H.sel = null; }
    if (UI.isOpen) return;
    if (e.key === '+' || e.key === '=') R.zoomAt(R.W / 2, R.H / 2, 1.15);
    if (e.key === '-') R.zoomAt(R.W / 2, R.H / 2, 0.87);
    if (e.key === 'Enter' && H.ghost) Home.confirmPlace();
    if (V.mode === 'home' && !H.ghost) { if (e.key === 'b' || e.key === 'ㅠ') UI.shop(); }
    if (V.mode === 'battle') { var n = parseInt(e.key, 10); if (n >= 1 && n <= 9) { var have = V.TROOP_IDS.filter(function (t) { return V.S.army[t] > 0; }); if (have[n - 1]) { BC.sel = have[n - 1]; BC.syncTray(); } } }
  }
  function keyPan(dt) {
    var sp = 520 * dt / V.cam.s, c = V.cam, m = false;
    if (keys.ArrowLeft || keys.a) { c.x -= sp; m = true; } if (keys.ArrowRight || keys.d) { c.x += sp; m = true; }
    if (keys.ArrowUp || keys.w) { c.y -= sp; m = true; } if (keys.ArrowDown || keys.s) { c.y += sp; m = true; }
    if (m) R.clampCam();
  }

  // ---------- 매 화면 ----------
  var last = 0, uiT = 0, saveT = 0;
  function frame(t) {
    var dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t;
    V.frameMs = dt * 1000;
    if (!UI.isOpen) keyPan(dt);
    if (V.mode === 'home') {
      var ev = V.tick(); if (ev.length) onEvents(ev);
      R.home(dt, H);
    } else {
      if (drag && drag.hold && !drag.moved && BC.kind !== 'replay') { // 꾹 누르면 계속 내려놓기
        holdT += dt;
        if (holdT > 0.32) { holdT -= 0.13; drag.held = true; var p = pts[drag.id]; if (p) { var w = R.toWorld(p.x, p.y); BC.deployAt(w.x + (Math.random() - 0.5) * 0.5, w.y + (Math.random() - 0.5) * 0.5); } }
      }
      V.tick();
      BC.update(dt);
    }
    uiT += dt; if (uiT > 0.25) { uiT = 0; if (V.mode === 'home') { tutorial(); UI.refresh(); } }
    saveT += dt; if (saveT > 5) { saveT = 0; V.save(); }
    requestAnimationFrame(frame);
  }

  // 성능 재기(시험용): 건물 60개쯤 + 병사 60명
  V.perf = function (theme) {
    var base = V.genBase(8, { seed: 4242, dm: 1 }), B = new V.Battle(base.layout, { seed: 5 }), i, t0, n = 0;
    var army = [{ t: 'pea', n: 20, lv: 3 }, { t: 'sling', n: 14, lv: 3 }, { t: 'rock', n: 8, lv: 3 }, { t: 'wiz', n: 6, lv: 3 }, { t: 'thief', n: 6, lv: 3 }, { t: 'cloud', n: 4, lv: 3 }, { t: 'heal', n: 1, lv: 3 }, { t: 'bear', n: 1, lv: 3 }];
    var ar = V.AutoRaid(B, army, 9, 'smart');
    ar.list.forEach(function (e) { e.at = 0.5; });
    for (i = 0; i < 30; i++) { ar.step(); B.step(); }
    var units = B.units.length, blds = B.blds.length, stepMax = 0, drawMax = 0, st = 0, dr = 0;
    for (i = 0; i < 120; i++) {
      t0 = performance.now(); B.step(); var a = performance.now() - t0; st += a; if (a > stepMax) stepMax = a;
      t0 = performance.now(); R.battleEvents(B); R.battle(0.016, B, { alpha: 1, ranges: true, theme: theme }); a = performance.now() - t0; dr += a; if (a > drawMax) drawMax = a; n++;
    }
    R.clearFx();
    return { units: units, unitsEnd: B.units.length, blds: blds, stepAvg: +(st / n).toFixed(3), stepMax: +stepMax.toFixed(2), drawAvg: +(dr / n).toFixed(3), drawMax: +drawMax.toFixed(2) };
  };

  function init() {
    cv = $('cv');
    V.load();
    R.init(cv); UI.init(); BC.init(); if (V.D) V.D.init();
    Home.fit();
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', wheel, { passive: false });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', key); window.addEventListener('keyup', key);
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    [$('modal'), $('selbar')].forEach(function (md) {
      md.addEventListener('pointerdown', function () { UI.pressing = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { md.addEventListener(n, function () { setTimeout(function () { UI.pressing = false; }, 60); }); });
    });
    $('plOk').addEventListener('click', function () { V.Sfx.unlock(); Home.confirmPlace(); tutorial(); });
    $('plNo').addEventListener('click', function () { Home.cancelPlace(); tutorial(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) V.save(); else V.comeBack(); });
    window.addEventListener('pagehide', V.save);
    V.comeBack();
    V.setTro(V.S.tro);
    tutorial(); UI.refresh();
    requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
