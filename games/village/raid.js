// 꼬마 왕국 — 습격 한 판 진행(병사 내려놓기, 시간, 결과)과 방어 다시 보기.
(function () {
  var V = window.V, UI = V.UI, R = V.R, h = UI.h, $ = UI.$;
  var BC = (V.BC = { B: null, kind: '', base: null, speed: 1, acc: 0, sel: null, ranges: true, zoneT: 0, endT: 0, driver: null, quitArm: 0, sentAny: false });

  function show(battle) {
    $('hud').className = battle ? 'hide' : '';
    $('bhud').className = battle ? '' : 'hide';
  }
  BC.findRaid = function (first) {
    var S = V.S, cost = first ? 0 : 10 * V.hqLv();
    if (!first && !V.pay('fruit', cost)) return UI.no('열매가 모자라요');
    BC.start('raid', V.raidBase(V.hqLv(), S.tro, Math.floor(Math.random() * 1e9)));
  };
  BC.start = function (kind, base) {
    V.mode = 'battle'; V.H.sel = null; V.H.ghost = null; V.H.move = null;
    BC.kind = kind; BC.base = base; BC.speed = 1; BC.acc = 0; BC.endT = 0; BC.quitArm = 0; BC.sentAny = false; BC.driver = null; BC.ranges = true; BC.rangeKeep = false; BC.zoneT = 0; BC.done = false;
    BC.heroOn = !!(V.D && V.D.heroOpen()); BC.heroUsed = false;
    BC.B = new V.Battle(base.layout, { seed: Math.floor(Math.random() * 1e9), loot: base.loot, buff: base.buff });
    BC.sel = null;
    V.TROOP_IDS.forEach(function (t) { if (!BC.sel && V.S.army[t] > 0) BC.sel = t; });
    R.clearFx(); show(true); UI.guide(null);
    BC.buildHud(); BC.fit();
    var thi = V.themeOf(base.theme).icon;
    UI.toast(kind === 'story' ? thi + ' ' + (base.story + 1) + '판 · ' + base.name : thi + ' ' + base.name + ' 발견!', true);
    if ((V.S.stat.battles || 0) < 2) { // 처음 한두 판은 어디에 내려놓는지 알려 준다
      var B0 = BC.B;
      setTimeout(function () { if (BC.B === B0 && !BC.sentAny) { BC.zoneT = 3; UI.toast('빨간 곳 바깥쪽 땅을 눌러 병사를 내려요!'); } }, 1700);
    }
  };
  BC.replay = function (rec) {
    V.mode = 'battle'; V.H.sel = null;
    BC.heroOn = false; BC.heroUsed = false;
    BC.kind = 'replay'; BC.base = { name: '내 마을 방어 다시 보기', loot: { fruit: 0, dew: 0 }, theme: V.S.theme || 'meadow' }; BC.speed = 1; BC.acc = 0; BC.endT = 0; BC.sentAny = true; BC.ranges = true; BC.done = false;
    BC.B = new V.Battle(rec.layout, { seed: rec.seed, showTraps: true });
    BC.driver = V.AutoRaid(BC.B, rec.army, rec.seed, 'smart');
    BC.sel = null;
    R.clearFx(); show(true); UI.guide(null);
    BC.buildHud(); BC.fit();
  };
  BC.fit = function () {
    var x0 = 99, y0 = 99, x1 = 0, y1 = 0;
    BC.B.blds.forEach(function (b) { if (b.counted || b.cat === 'wall') { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.w); } });
    var land = R.H < 480;
    R.fitBox(x0 - 2.2, y0 - 2.2, x1 + 2.2, y1 + 2.2, land ? 50 : 96, land ? 70 : 150, 1.1, 0.46);
  };
  BC.exit = function () {
    V.mode = 'home'; BC.B = null; show(false); R.clearFx(); V.Home.fit(); V.save(); V.Home.afterBattle();
  };

  BC.buildHud = function () {
    var tray = $('tray'), S = V.S; tray.innerHTML = '';
    if (BC.kind !== 'replay' && BC.heroOn) { // 꼬마 영웅 별이: 한 판에 한 번
      var hs = V.D.heroSkin(), hb = h('button', 'tb hero', [V.Spr.icon('u', hs, 40), h('b', null, 'Lv' + S.hero.lv)], function () { if (BC.heroUsed) return UI.toast('별이는 벌써 싸우러 갔어요!'); BC.sel = 'hero'; BC.syncTray(); V.Sfx.play('tap'); });
      hb.id = 'tb_hero'; hb.setAttribute('aria-label', '꼬마 영웅 별이');
      tray.appendChild(hb);
    }
    if (BC.kind !== 'replay') V.TROOP_IDS.forEach(function (t) {
      if (!(S.army[t] > 0)) return;
      var b = h('button', 'tb' + (BC.sel === t ? ' on' : ''), [V.Spr.icon('u', t, 40), h('b', null, String(S.army[t]))], function () { BC.sel = t; BC.syncTray(); V.Sfx.play('tap'); });
      b.id = 'tb_' + t; b.setAttribute('aria-label', V.TROOP[t].name);
      tray.appendChild(b);
    });
    else tray.appendChild(h('div', 'rep', '컴퓨터 습격대가 내 마을을 공격하는 모습이에요. 어디가 약한지 살펴봐요!'));
    $('bName').textContent = BC.kind === 'story' ? (BC.base.story + 1) + '판 · ' + BC.base.name : BC.base.name;
    $('bNext').className = BC.kind === 'raid' ? 'cb' : 'cb hide';
    $('bNext').textContent = '다음 마을 🍎' + 10 * V.hqLv();
    BC.syncHud(true);
  };
  BC.syncTray = function () {
    var S = V.S, hb = $('tb_hero');
    if (hb) hb.className = 'tb hero' + (BC.sel === 'hero' ? ' on' : '') + (BC.heroUsed ? ' dim' : '');
    V.TROOP_IDS.forEach(function (t) {
      var b = $('tb_' + t); if (!b) return;
      var n = S.army[t] || 0;
      b.className = 'tb' + (BC.sel === t ? ' on' : '') + (n ? '' : ' dim');
      var c = b.querySelector('b'); if (c.textContent !== String(n)) c.textContent = n;
    });
  };
  var lastHud = '';
  BC.syncHud = function (force) {
    var B = BC.B, left = Math.max(0, Math.ceil(B.limit - (B.started ? B.t : 0)));
    var sig = left + '|' + B.pct + '|' + B.stars + '|' + Math.floor(B.loot.fruit) + '|' + Math.floor(B.loot.dew) + '|' + BC.speed + '|' + BC.ranges + '|' + BC.sentAny + '|' + (BC.quitArm > 0);
    if (sig === lastHud && !force) return;
    lastHud = sig;
    $('bTime').textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
    $('bPct').textContent = B.pct + '%';
    var st = $('bStars').children; for (var i = 0; i < 3; i++) st[i].className = i < B.stars ? 'on' : '';
    $('bLoot').className = BC.kind === 'replay' ? 'hide' : 'bchip loot';
    $('bLoot').textContent = BC.kind === 'replay' ? '' : '🍎 ' + V.fmt(B.loot.fruit) + ' / ' + V.fmt(B.lootMax.fruit) + '  💧 ' + V.fmt(B.loot.dew) + ' / ' + V.fmt(B.lootMax.dew);
    $('bSpeed').textContent = BC.speed === 2 ? '⏩ 2배' : '▶ 1배';
    $('bSpeed').className = 'cb' + (BC.speed === 2 ? ' on' : '');
    $('bRange').className = 'cb' + (BC.ranges ? ' on' : '');
    $('bQuit').textContent = BC.kind === 'replay' ? '그만 보기' : !BC.sentAny ? '↩ 돌아가기' : BC.quitArm > 0 ? '정말 끝낼까요?' : '🏳️ 끝내기';
    if (BC.sentAny) $('bNext').className = 'cb hide';
  };

  function reserve() { var n = 0, S = V.S; for (var t in S.army) if (t !== 'heal') n += S.army[t] || 0; return n; }
  BC.deployAt = function (x, y) {
    var B = BC.B, S = V.S, t = BC.sel;
    if (!B || B.over || BC.kind === 'replay') return false;
    if (t === 'hero') {
      if (!BC.heroUsed) {
        if (!B.canDeploy(x, y)) { BC.zoneT = 1.3; UI.toast('빨간 곳은 너무 가까워요. 바깥쪽에 내려요'); V.Sfx.play('no'); return false; }
        var hu = B.deploy(V.D.heroSkin(), x, y, S.hero.lv);
        if (!hu) return false;
        BC.heroUsed = true; BC.sel = null; V.Sfx.tune(['drop', 'star'], 90);
        if (!BC.sentAny && !BC.rangeKeep) BC.ranges = false;
        BC.sentAny = true; B.reserve = reserve();
        V.TROOP_IDS.forEach(function (k) { if (!BC.sel && S.army[k] > 0) BC.sel = k; });
        BC.syncTray();
        return true;
      }
      t = null;
    }
    if (!t || !(S.army[t] > 0)) {
      var nx = null; V.TROOP_IDS.forEach(function (k) { if (!nx && S.army[k] > 0) nx = k; });
      if (!nx) { UI.toast('병사를 모두 내보냈어요'); return false; }
      BC.sel = t = nx; BC.syncTray();
    }
    if (!B.canDeploy(x, y)) { BC.zoneT = 1.3; UI.toast('빨간 곳은 너무 가까워요. 바깥쪽에 내려요'); V.Sfx.play('no'); return false; }
    var u = B.deploy(t, x, y, V.resLv(t));
    if (!u) return false;
    S.army[t]--; if (S.army[t] <= 0) delete S.army[t];
    if (!BC.sentAny && !BC.rangeKeep) BC.ranges = false;
    BC.sentAny = true;
    B.reserve = reserve();
    BC.syncTray();
    return true;
  };

  BC.update = function (dt) {
    var B = BC.B; if (!B) return;
    if (BC.zoneT > 0) BC.zoneT -= dt;
    if (BC.quitArm > 0) BC.quitArm -= dt;
    if (!B.over) {
      if (BC.kind !== 'replay') B.reserve = reserve();
      BC.acc += Math.min(dt, 0.1) * BC.speed;
      var n = 0;
      while (BC.acc >= B.dt && n++ < 8 && !B.over) { if (BC.driver) BC.driver.step(); B.step(); BC.acc -= B.dt; }
      if (n >= 8) BC.acc = 0;
    } else if (!BC.done) { BC.endT += dt; if (BC.endT > 1.3) { BC.done = true; BC.finish(); } }
    R.battleEvents(B);
    R.battle(dt, B, { alpha: B.over ? 1 : BC.acc / B.dt, ranges: BC.ranges, foe: BC.kind === 'replay', zoneT: BC.zoneT, theme: BC.base.theme });
    BC.syncHud();
  };

  BC.finish = function () {
    var B = BC.B, S = V.S, stars = B.stars, lines = [], title, buttons = [{ text: '🏡 마을로', cls: 'up', fn: BC.exit }];
    if (BC.kind === 'replay') {
      title = stars === 0 ? '🛡️ 잘 막아 냈어요!' : '😵 이렇게 털렸어요';
      lines.push(['도움말', stars === 0 ? '지금 배치가 꽤 튼튼해요.' : '뚫린 쪽에 탑이나 울타리를 더 세워 봐요.']);
      return UI.result({ title: title, stars: stars, pct: B.pct, lines: lines, buttons: buttons });
    }
    var got = { fruit: V.add('fruit', Math.floor(B.loot.fruit)), dew: V.add('dew', Math.floor(B.loot.dew)) };
    V.bump('battles');
    if (BC.kind === 'raid') {
      var d = stars > 0 ? 5 + stars * 5 : -5, old = S.tro;
      V.setTro(S.tro + d);
      if (stars > 0) V.bump('raidWin');
      title = stars > 0 ? '🎉 습격 성공!' : '😢 아쉬워요';
      lines.push(['트로피', '🏆 ' + (S.tro - old >= 0 ? '+' : '') + (S.tro - old) + '  (지금 ' + S.tro + ')']);
      buttons.unshift({ text: '⚔️ 한 번 더', fn: function () { BC.exit(); if (V.armySize() > 0) BC.findRaid(true); else UI.toast('병사를 다시 훈련해요'); } });
    } else {
      var i = BC.base.story, prev = S.story[i] || 0;
      title = stars > 0 ? '🎉 ' + (i + 1) + '판 성공!' : '😢 아쉬워요, 다시 도전!';
      if (stars > prev) {
        var ng = stars - prev; S.story[i] = stars; S.gem += ng; V.bump('storyStars', ng);
        lines.push(['새로 딴 별', '★ ' + ng + '  →  💎 +' + ng]);
        if (prev === 0) { var rw = V.storyReward(i); UI.give(rw); V.bump('storyClear'); lines.push(['처음 깬 선물', '🍎 ' + V.fmt(rw.fruit) + '  💧 ' + V.fmt(rw.dew)]); }
      }
      if (stars > 0 && i + 1 < V.STORY_N && V.armySize() > 0) buttons.unshift({ text: '다음 판 ▶', fn: function () { BC.exit(); BC.start('story', V.storyBase(i + 1)); } });
      else if (stars === 0) buttons.unshift({ text: '🔁 다시', fn: function () { BC.exit(); if (V.armySize() > 0) BC.start('story', V.storyBase(i)); else UI.toast('병사를 다시 훈련해요'); } });
    }
    var firstClear = BC.kind === 'story' && !prev && stars > 0;
    if (V.D) {
      V.D.afterBattle(BC.kind, stars, BC.heroUsed, BC.kind === 'story' ? BC.base.story : -1, firstClear).forEach(function (l) { lines.push(l); });
      if (!BC.heroOn && V.D.heroOpen()) lines.push(['새 친구!', '🌟 꼬마 영웅 별이가 왔어요']);
    }
    lines.push(['돌아간 병사', B.lost + '명이 별이 되어 집으로 갔어요']);
    V.Sfx.tune(stars > 0 ? ['star', 'coin', 'star'].slice(0, stars) : ['lose'], 220);
    V.save();
    UI.result({ title: title, stars: stars, pct: B.pct, loot: got, lines: lines, buttons: buttons });
  };

  BC.init = function () {
    function on(id, fn) { $(id).addEventListener('click', function () { V.Sfx.unlock(); V.Sfx.play('tap'); fn(); }); }
    on('bSpeed', function () { BC.speed = BC.speed === 1 ? 2 : 1; });
    on('bRange', function () { BC.ranges = !BC.ranges; BC.rangeKeep = BC.ranges; });
    on('bNext', function () { if (!BC.sentAny) BC.findRaid(false); });
    on('bQuit', function () {
      var B = BC.B; if (!B) return;
      if (BC.kind === 'replay' || !BC.sentAny) return BC.exit();
      if (B.over) return;
      if (BC.quitArm > 0) { B.over = true; BC.quitArm = 0; } else BC.quitArm = 2.5;
    });
  };
})();
