// 점프 코스 — 할 거리: 시간 메달, 오늘의 미션·오늘의 코스·보물상자, 배지 도감.
// 저장은 save 에 새 칸만 더한다 (stats, daily, badge). 메달은 이미 있던 최고 기록(lv[id].time)으로 정한다.
(function () {
  'use strict';
  var JC = window.JC, WORLDS = window.ObbyWorlds, save = JC.save;
  var GL = JC.goals = {};

  // ───────── 저장 칸 (옛 저장에는 없으니 기본값) ─────────
  var SK = ['jump', 'coin', 'star', 'clear', 'nodeath', 'cp', 'dash', 'mission', 'chest', 'daily'];
  if (!save.stats || typeof save.stats !== 'object') save.stats = {};
  var ST = save.stats;
  SK.forEach(function (k) { if (typeof ST[k] !== 'number') ST[k] = 0; });
  if (!save.badge || typeof save.badge !== 'object') save.badge = {};
  if (!save.daily || typeof save.daily !== 'object') save.daily = {};

  // ───────── 시간 메달 ─────────
  // 시험 봇(test/bot.js, 힘을 4% 줄여 달림)이 도착까지 걸린 시간. 이 값으로 금·은·동 목표를 정한다.
  var BOT = {
    '1-1': 15.4, '1-2': 23.7, '1-3': 15.8, '1-4': 15.3, '1-5': 16.3, '1-6': 16.0,
    '2-1': 15.7, '2-2': 17.9, '2-3': 13.2, '2-4': 13.9, '2-5': 15.1, '2-6': 14.4,
    '3-1': 14.8, '3-2': 19.4, '3-3': 15.1, '3-4': 10.3, '3-5': 5.5, '3-6': 17.1,
    '4-1': 13.7, '4-2': 11.0, '4-3': 13.0, '4-4': 9.2, '4-5': 11.9, '4-6': 13.8,
    '5-1': 5.8, '5-2': 6.5, '5-3': 9.3, '5-4': 7.5, '5-5': 11.0, '5-6': 14.5
  };
  var MED = ['', '🥉', '🥈', '🥇'], MEDN = ['', '동메달', '은메달', '금메달'], MEDC = [0, 5, 10, 20];
  GL.MED = MED; GL.MEDN = MEDN;
  // [금, 은, 동] 초
  GL.target = function (id) {
    var b = BOT[id] || 15;
    return [Math.ceil(b * 1.25) + 2, Math.ceil(b * 1.8) + 5, Math.ceil(b * 3) + 10];
  };
  GL.medalOf = function (id, t) {
    if (typeof t !== 'number' || !BOT.hasOwnProperty(id)) return 0;
    var g = GL.target(id);
    return t <= g[0] ? 3 : t <= g[1] ? 2 : t <= g[2] ? 1 : 0;
  };
  GL.bestMedal = function (id) { var r = save.lv[id]; return r && r.done ? GL.medalOf(id, r.time) : 0; };
  GL.medalCount = function (min, wi) {
    var n = 0, w, l, id;
    for (w = 0; w < WORLDS.length; w++) {
      if (wi !== undefined && w !== wi) continue;
      for (l = 0; l < WORLDS[w].levels.length; l++) { id = (w + 1) + '-' + (l + 1); if (GL.bestMedal(id) >= min) n++; }
    }
    return n;
  };
  GL.worldDone = function (wi) {
    var n = 0, l;
    for (l = 0; l < WORLDS[wi].levels.length; l++) { var r = save.lv[(wi + 1) + '-' + (l + 1)]; if (r && r.done) n++; }
    return n;
  };

  // ───────── 날짜 ─────────
  function dstr(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  GL.today = function () { return dstr(new Date()); };
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return dstr(d); }
  function rng(seedStr) {
    var h = 2166136261, i;
    for (i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
  }

  // ───────── 오늘의 미션 ─────────
  // k: 종류, g: 목표, n: 지금, c: 받았나
  var MDEF = {
    daily: { e: '🎯', t: '오늘의 코스 깨기', g: 1, r: 30 },
    clear: { e: '🏁', t: '스테이지 #개 깨기', g: 3, r: 20 },
    coin: { e: '🪙', t: '코인 #개 줍기', g: 40, r: 20 },
    star: { e: '⭐', t: '별 #개 줍기', g: 4, r: 20 },
    nodeath: { e: '💪', t: '안 넘어지고 한 판 깨기', g: 1, r: 20 },
    medal: { e: '🏅', t: '시간 메달 #개 받기', g: 2, r: 20 },
    jump: { e: '🦘', t: '점프 #번 하기', g: 80, r: 20 },
    cp: { e: '🚩', t: '깃발 #번 지나기', g: 8, r: 20 },
    dash: { e: '💨', t: '대시 #번 하기', g: 15, r: 20 }
  };
  GL.MDEF = MDEF;
  function openStages() {
    var out = [], w, l;
    for (w = 0; w < WORLDS.length; w++) if (JC.worldOpen(w)) for (l = 0; l < WORLDS[w].levels.length; l++) out.push((w + 1) + '-' + (l + 1));
    return out;
  }
  GL.day = function () {
    var D = save.daily, today = GL.today();
    if (D.d === today && Array.isArray(D.m) && D.m.length) return D;
    var r = rng('obby' + today), pool = ['clear', 'coin', 'star', 'nodeath', 'medal', 'jump', 'cp'];
    if (JC.worldOpen(3)) pool.push('dash');
    var picks = [], k;
    while (picks.length < 2) { k = pool[Math.floor(r() * pool.length)]; if (picks.indexOf(k) < 0) picks.push(k); }
    var st = openStages();
    D.d = today;
    D.course = st[Math.floor(r() * st.length)] || '1-1';
    D.m = [{ k: 'daily', g: 1, n: 0, c: 0 }];
    picks.forEach(function (p) { D.m.push({ k: p, g: MDEF[p].g, n: 0, c: 0 }); });
    D.chest = 0;
    if (typeof D.streak !== 'number') D.streak = 0;
    JC.persist();
    return D;
  };
  GL.mText = function (m) { return MDEF[m.k].t.replace('#', m.g); };
  GL.readyMissions = function () {
    var D = GL.day(), n = 0;
    D.m.forEach(function (m) { if (m.n >= m.g && !m.c) n++; });
    if (!D.chest && D.m.every(function (m) { return m.c; })) n++;
    return n;
  };
  var justDone = [];   // 이번 판에 끝낸 미션 이름 (결과 화면에 보여 줌)
  function bump(k, v) {
    if (!v) return;
    var D = GL.day(), i, m;
    for (i = 0; i < D.m.length; i++) {
      m = D.m[i];
      if (m.k !== k || m.n >= m.g) continue;
      m.n = Math.min(m.g, m.n + v);
      if (m.n >= m.g) justDone.push(MDEF[k].e + ' ' + GL.mText(m));
    }
  }
  GL.claim = function (i) {
    var D = GL.day(), m = D.m[i];
    if (!m || m.c || m.n < m.g) return 0;
    m.c = 1; save.coins += MDEF[m.k].r; ST.mission++;
    JC.persist();
    return MDEF[m.k].r;
  };

  // ───────── 보물상자 ─────────
  // 미션 3개를 다 받으면 하루 한 번. 코인 + 아직 없는 상자 전용 꾸미기 하나.
  var CHEST = [['skin', '🐻'], ['hat', '🐣'], ['hat', '🍩'], ['hat', '🎉'], ['trail', '🍬'], ['trail', '🌸']];
  GL.streak = function () { var D = save.daily; return D.last === GL.today() || D.last === yesterday() ? (D.streak || 0) : 0; };
  GL.canChest = function () { var D = GL.day(); return !D.chest && D.m.every(function (m) { return m.c; }); };
  GL.openChest = function () {
    if (!GL.canChest()) return null;
    var D = save.daily, today = GL.today();
    D.streak = D.last === yesterday() ? (D.streak || 0) + 1 : D.last === today ? (D.streak || 1) : 1;
    D.last = today; D.chest = 1; ST.chest++;
    var coins = 40 + Math.min(6, D.streak) * 5, item = null;
    var left = CHEST.filter(function (c) { return save.own[c[0]].indexOf(c[1]) < 0; });
    if (left.length && (ST.chest === 1 || Math.random() < 0.6)) {
      item = left[Math.floor(Math.random() * left.length)];
      save.own[item[0]].push(item[1]);
    } else coins += 30;
    save.coins += coins;
    JC.persist();
    return { coins: coins, item: item, streak: D.streak };
  };

  // ───────── 배지 ─────────
  // [id, 그림, 이름, 할 일, 진행 함수 → [지금, 목표], 보상 {coin, item:[종류, id]}]
  function stars() { return JC.totalStars(); }
  function clears() { var n = 0, k; for (k in save.lv) if (save.lv[k].done) n++; return n; }
  function owned() { return save.own.skin.length + save.own.hat.length + save.own.trail.length - 3; }
  function made() { var n = 0; JC.my.forEach(function (c) { if (c.done && !c.from) n++; }); return n; }
  var BADGES = [
    ['first', '🏁', '첫 도착', '스테이지 하나 깨기', function () { return [clears(), 1]; }, { coin: 20 }],
    ['w1', '☁️', '하늘 섬 정복', '하늘 섬 6개 모두 깨기', function () { return [GL.worldDone(0), 6]; }, { coin: 30 }],
    ['w2', '🍭', '사탕 나라 정복', '사탕 나라 6개 모두 깨기', function () { return [GL.worldDone(1), 6]; }, { coin: 40 }],
    ['w3', '❄️', '얼음 동굴 정복', '얼음 동굴 6개 모두 깨기', function () { return [GL.worldDone(2), 6]; }, { coin: 50 }],
    ['w4', '🌋', '불꽃 화산 정복', '불꽃 화산 6개 모두 깨기', function () { return [GL.worldDone(3), 6]; }, { coin: 60 }],
    ['w5', '🎡', '놀이공원 정복', '놀이공원 6개 모두 깨기', function () { return [GL.worldDone(4), 6]; }, { coin: 50, item: ['skin', '🦁'] }],
    ['s30', '⭐', '별 모으기', '별 30개 모으기', function () { return [stars(), 30]; }, { coin: 50 }],
    ['s60', '🌠', '별 부자', '별 60개 모으기', function () { return [stars(), 60]; }, { coin: 50, item: ['hat', '🌟'] }],
    ['s90', '👑', '별 박사', '별 90개 모두 모으기', function () { return [stars(), 90]; }, { coin: 100, item: ['skin', '🌟'] }],
    ['m1', '🥉', '첫 메달', '시간 메달 하나 받기', function () { return [GL.medalCount(1), 1]; }, { coin: 20 }],
    ['g10', '🥇', '금메달 10개', '금메달 10개 받기', function () { return [GL.medalCount(3), 10]; }, { coin: 50, item: ['trail', '🥇'] }],
    ['g30', '🏆', '금메달 박사', '모든 스테이지 금메달', function () { return [GL.medalCount(3), 30]; }, { coin: 300 }],
    ['jump', '🦘', '점프왕', '점프 1000번 하기', function () { return [ST.jump, 1000]; }, { coin: 30, item: ['hat', '🍓'] }],
    ['coin', '💰', '코인 수집가', '코인 1000개 줍기', function () { return [ST.coin, 1000]; }, { coin: 30, item: ['trail', '🍀'] }],
    ['nod', '💪', '조심조심', '안 넘어지고 10번 깨기', function () { return [ST.nodeath, 10]; }, { coin: 30, item: ['skin', '🐨'] }],
    ['mis', '📋', '성실왕', '미션 15개 받기', function () { return [ST.mission, 15]; }, { coin: 30, item: ['skin', '🐹'] }],
    ['day', '🎯', '도전자', '오늘의 코스 5번 깨기', function () { return [ST.daily, 5]; }, { coin: 30, item: ['skin', '🐷'] }],
    ['chest', '🎁', '보물 사냥꾼', '보물상자 5개 열기', function () { return [ST.chest, 5]; }, { coin: 30, item: ['trail', '💎'] }],
    ['maker', '🛠️', '코스 건축가', '내 코스 하나 만들어 깨기', function () { return [made(), 1]; }, { coin: 30, item: ['hat', '🎃'] }],
    ['style', '👕', '멋쟁이', '꾸미기 8개 모으기', function () { return [owned(), 8]; }, { coin: 50 }]
  ];
  GL.BADGES = BADGES;
  GL.badgeState = function (b) {
    var p = b[4](), n = Math.min(p[0], p[1]);
    return { n: n, g: p[1], done: n >= p[1], got: !!save.badge[b[0]] };
  };
  GL.readyBadges = function () {
    var n = 0;
    BADGES.forEach(function (b) { var s = GL.badgeState(b); if (s.done && !s.got) n++; });
    return n;
  };
  GL.claimBadge = function (b) {
    var s = GL.badgeState(b);
    if (!s.done || s.got) return null;
    save.badge[b[0]] = 1;
    var rw = b[5];
    save.coins += rw.coin || 0;
    if (rw.item && save.own[rw.item[0]].indexOf(rw.item[1]) < 0) save.own[rw.item[0]].push(rw.item[1]);
    JC.persist();
    return rw;
  };
  GL.itemName = function (it) {
    var list = JC.ui.SHOP[it[0]].items, i;
    for (i = 0; i < list.length; i++) if (list[i][0] === it[1]) return list[i][2];
    return '';
  };

  // ───────── 한 판 동안 센 것 ─────────
  var run = { on: false, jump: 0, coin: 0, star: 0, cp: 0, dash: 0 };
  GL.startRun = function (story) {
    GL.flush();
    run.on = !!story; run.jump = run.coin = run.star = run.cp = run.dash = 0;
    justDone.length = 0;
  };
  // main.js 의 events() 에서 부른다. 새 물건을 만들지 않는다.
  GL.onEvent = function (t) {
    if (!run.on) return;
    if (t === 'jump' || t === 'djump' || t === 'wjump') run.jump++;
    else if (t === 'coin') run.coin++;
    else if (t === 'star') run.star++;
    else if (t === 'cp') run.cp++;
    else if (t === 'dash') run.dash++;
  };
  // 판이 끝나거나 그만둘 때 센 것을 저장으로 옮긴다
  GL.flush = function () {
    if (!run.on) return;
    run.on = false;
    ST.jump += run.jump; ST.coin += run.coin; ST.star += run.star; ST.cp += run.cp; ST.dash += run.dash;
    bump('jump', run.jump); bump('coin', run.coin); bump('star', run.star); bump('cp', run.cp); bump('dash', run.dash);
    run.jump = run.coin = run.star = run.cp = run.dash = 0;
    JC.persist();
  };
  // 이야기 스테이지를 깼을 때 (main.js finish 에서, 기록을 고친 뒤)
  GL.finish = function (info, id, prevTime) {
    GL.flush();
    var med = GL.medalOf(id, info.time), was = GL.medalOf(id, prevTime), best = GL.bestMedal(id), coins = 0, k;
    for (k = was + 1; k <= best; k++) coins += MEDC[k];
    ST.clear++;
    if (!info.deaths) ST.nodeath++;
    var D = GL.day();
    bump('clear', 1);
    if (!info.deaths) bump('nodeath', 1);
    if (med) bump('medal', 1);
    if (id === D.course) {
      var dm = D.m[0];
      if (dm && dm.k === 'daily' && dm.n < dm.g) ST.daily++;
      bump('daily', 1);
    }
    save.coins += coins;
    JC.persist();
    info.medal = med; info.medalBest = best; info.medalCoins = coins; info.target = GL.target(id);
    info.missions = justDone.slice(); justDone.length = 0;
    info.daily = id === D.course;
  };

  // ───────── 다음에 할 일 (첫 화면 한 줄) ─────────
  GL.hint = function () {
    var D = GL.day(), w, l, id;
    if (!clears()) return '👉 「모험 떠나기」로 첫 코스를 달려 봐요!';
    if (GL.readyMissions()) return GL.canChest() ? '🎁 보물상자를 열 수 있어요!' : '📋 받을 미션 보상이 있어요!';
    if (GL.readyBadges()) return '🏅 새 배지를 받을 수 있어요!';
    if (!D.m[0].c && D.m[0].n < 1) { var p = D.course.split('-'); return '🎯 오늘의 코스: ' + D.course + ' ' + WORLDS[+p[0] - 1].levels[+p[1] - 1].name; }
    for (w = 0; w < WORLDS.length; w++) {
      if (!JC.worldOpen(w)) return '⭐ 별 ' + (WORLDS[w].need - JC.totalStars()) + '개 더 모으면 ' + WORLDS[w].name + '!';
      for (l = 0; l < WORLDS[w].levels.length; l++) { id = (w + 1) + '-' + (l + 1); if (!save.lv[id] || !save.lv[id].done) return '🏁 다음 코스: ' + id + ' ' + WORLDS[w].levels[l].name; }
    }
    for (w = 0; w < WORLDS.length; w++) for (l = 0; l < WORLDS[w].levels.length; l++) {
      id = (w + 1) + '-' + (l + 1);
      if (GL.bestMedal(id) < 3) return '🥇 ' + id + ' 금메달 도전! ' + GL.target(id)[0] + '초 안에';
    }
    return '🏆 모두 다 했어요! 내 코스를 만들어 봐요';
  };
})();
