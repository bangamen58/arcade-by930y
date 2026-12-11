// 꼬마 카트 — 오래 놀 거리: 코인, 차고(꾸미기·부품 사기), 도전 여행 16단계, 오늘의 미션 3개, 기록장·배지.
// 저장은 ui.js 의 K.save 에 새 칸을 더해서 쓴다(옛 칸은 그대로).
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var $ = function (id) { return document.getElementById(id); };
  var sv, Gm, U;
  var M = K.meta = {};
  // 지금 달리는 판에서 내가 한 일(이벤트로 센다). 판이 끝나거나 그만두면 기록·미션에 더한다.
  var T = M.tally = { use: 0, boost2: 0, rocket: 0, jump: 0, branch: 0, box: 0, hit: 0, fall: 0 };
  var pend = []; // 결과표·첫 화면에 보여 줄 받은 것들

  // ---------- 오늘의 미션 ----------
  var MIS = [
    { id: 'race', em: '🏁', t: '경주 #판 달리기', n: 3, c: 30 },
    { id: 'win', em: '🥇', t: '1등 하기', n: 1, c: 40 },
    { id: 'pod', em: '🏅', t: '3등 안에 #번 (4대 이상)', n: 2, c: 35 },
    { id: 'use', em: '🎁', t: '아이템 #번 쓰기', n: 10, c: 30 },
    { id: 'boost2', em: '🔥', t: '주황 불꽃으로 슝! #번', n: 5, c: 35 },
    { id: 'rocket', em: '🚀', t: '로켓 출발 #번', n: 2, c: 30 },
    { id: 'jump', em: '🦘', t: '점프대에서 #번 날기', n: 8, c: 30 },
    { id: 'branch', em: '🌿', t: '샛길로 #번 가기', n: 3, c: 30 },
    { id: 'box', em: '📦', t: '선물 상자 #개 열기', n: 12, c: 30 },
    { id: 'adv', em: '🗺', t: '도전 여행 #판 하기', n: 1, c: 30 },
    { id: 'time', em: '⏱', t: '혼자 달리기 #판', n: 1, c: 25 },
    { id: 'cup', em: '🏆', t: '컵 대회 4코스 끝까지', n: 1, c: 60 }
  ];
  var ALL_BONUS = 50;
  function misById(id) { for (var i = 0; i < MIS.length; i++) if (MIS[i].id === id) return MIS[i]; return null; }
  function misText(m) { return m.t.replace('#', m.n); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function ensureDay() {
    var td = today();
    if (sv.day === td && sv.dm && Array.isArray(sv.dm.ids) && sv.dm.ids.length === 3) return;
    var d = new Date(), rnd = K.rng(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()), pool = MIS.map(function (m) { return m.id; }), ids = [];
    while (ids.length < 3) { var j = Math.floor(rnd() * pool.length); ids.push(pool.splice(j, 1)[0]); }
    sv.day = td; sv.dm = { ids: ids, p: [0, 0, 0], got: [0, 0, 0], all: 0 };
  }
  function misAdd(id, v) { var dm = sv.dm; for (var i = 0; i < 3; i++) if (dm.ids[i] === id && !dm.got[i]) dm.p[i] = Math.min(misById(id).n, dm.p[i] + v); }
  function misCheck() {
    var dm = sv.dm, done = 0;
    for (var i = 0; i < 3; i++) {
      var m = misById(dm.ids[i]);
      if (!dm.got[i] && dm.p[i] >= m.n) { dm.got[i] = 1; addCoins(m.c); pend.push('📋 미션 완료! ' + misText(m) + ' <b>+' + m.c + '</b>🪙'); }
      if (dm.got[i]) done++;
    }
    if (done === 3 && !dm.all) { dm.all = 1; addCoins(ALL_BONUS); pend.push('🎉 오늘 미션 다 했어요! <b>+' + ALL_BONUS + '</b>🪙'); }
  }

  // ---------- 배지 ----------
  function cnt(o) { var n = 0; for (var k in o) if (o[k]) n++; return n; }
  function stars() { var n = 0; for (var k in sv.adv) n += sv.adv[k] || 0; return n; }
  var BADGES = [
    { id: 'win1', em: '🥇', name: '첫 1등', how: '1등 한 번', c: 30, ok: function (r) { return r.wins >= 1; } },
    { id: 'win10', em: '🎖', name: '1등 열 번', how: '1등 10번', c: 80, ok: function (r) { return r.wins >= 10; } },
    { id: 'race20', em: '🏁', name: '달리기 친구', how: '경주 20판', c: 50, ok: function (r) { return r.races >= 20; } },
    { id: 'race100', em: '🚗', name: '달리기 대장', how: '경주 100판', c: 150, ok: function (r) { return r.races >= 100; } },
    { id: 'item100', em: '🎁', name: '아이템 박사', how: '아이템 100번', c: 60, ok: function (r) { return r.use >= 100; } },
    { id: 'boost50', em: '🔥', name: '불꽃 드리프트', how: '불꽃 슝 50번', c: 60, ok: function (r) { return r.boost2 >= 50; } },
    { id: 'rocket10', em: '🚀', name: '로켓 출발왕', how: '로켓 10번', c: 50, ok: function (r) { return r.rocket >= 10; } },
    { id: 'tour', em: '🧭', name: '코스 여행가', how: '16코스 다 가기', c: 100, ok: function (r) { return cnt(r.tracks) >= 16; } },
    { id: 'tro3', em: '🏆', name: '트로피 3개', how: '트로피 3개', c: 30, ok: function () { return K.trophies() >= 3; } },
    { id: 'tro12', em: '🏆', name: '트로피 12개', how: '트로피 12개', c: 80, ok: function () { return K.trophies() >= 12; } },
    { id: 'tro36', em: '👑', name: '트로피 다 모음', how: '트로피 36개', c: 200, ok: function () { return K.trophies() >= 36; } },
    { id: 'star16', em: '⭐', name: '별 16개', how: '도전 별 16개', c: 60, ok: function () { return stars() >= 16; } },
    { id: 'star48', em: '🌟', name: '별 다 모음', how: '도전 별 48개', c: 200, ok: function () { return stars() >= 48; } },
    { id: 'finale', em: '🎆', name: '도전 여행 끝', how: '16단계 성공', c: 150, ok: function () { return (sv.adv[15] || 0) > 0; } },
    { id: 'rich', em: '🪙', name: '코인 부자', how: '코인 1000개', c: 100, ok: function (r) { return r.coinsAll >= 1000; } }
  ];
  function badgeCheck() {
    for (var i = 0; i < BADGES.length; i++) {
      var b = BADGES[i];
      if (!sv.badges[b.id] && b.ok(sv.rec)) { sv.badges[b.id] = 1; addCoins(b.c); pend.push('🏅 새 배지 「' + b.name + '」 <b>+' + b.c + '</b>🪙'); }
    }
  }

  function addCoins(n) { sv.coins += n; sv.rec.coinsAll = (sv.rec.coinsAll || 0) + n; }
  var RECN = ['races', 'wins', 'pods', 'use', 'boost2', 'rocket', 'jump', 'branch', 'box', 'coinsAll', 'cupsDone'];
  function fixSave() {
    var n;
    if (!sv.rec || typeof sv.rec !== 'object' || Array.isArray(sv.rec)) sv.rec = {};
    RECN.forEach(function (k) { if (typeof sv.rec[k] !== 'number') sv.rec[k] = 0; });
    if (!sv.rec.tracks || typeof sv.rec.tracks !== 'object') sv.rec.tracks = {};
    ['own', 'adv', 'badges', 'dm'].forEach(function (k) { if (!sv[k] || typeof sv[k] !== 'object' || Array.isArray(sv[k])) sv[k] = {}; });
    if (typeof sv.coins !== 'number' || !(sv.coins >= 0)) sv.coins = 0;
    // 안 가진 꾸미기는 벗긴다
    if (sv.paint && !(sv.own['c:' + sv.paint] && K.cosById('paint', sv.paint))) sv.paint = '';
    if (sv.hat && !(sv.own['h:' + sv.hat] && K.cosById('hat', sv.hat))) sv.hat = '';
    if (sv.flag && !(sv.own['f:' + sv.flag] && K.cosById('flag', sv.flag))) sv.flag = '';
    n = sv.advSel | 0; sv.advSel = n >= 0 && n < ADV.length ? n : 0;
    ensureDay();
  }

  // 경주 중 내 차에 일어난 일 세기
  var prevEv = K.onEvent;
  K.onEvent = function (ev, k, a, b) {
    if (prevEv) prevEv(ev, k, a, b);
    var r = K.game && K.game.race;
    if (!r || !k || k !== r.human || K.game.state !== 'race') return;
    if (ev === 'use') T.use++;
    else if (ev === 'boost' && a === 2) T.boost2++;
    else if (ev === 'rocket') T.rocket++;
    else if (ev === 'jump') T.jump++;
    else if (ev === 'branch') T.branch++;
    else if (ev === 'box') T.box++;
    else if (ev === 'hit') T.hit++;
    else if (ev === 'fall') T.fall++;
  };
  // 센 것을 기록·미션에 옮긴다
  M.flush = function () {
    if (!sv) return;
    var any = false, n;
    for (n in T) if (T[n]) { any = true; break; }
    if (!any) return;
    ensureDay();
    ['use', 'boost2', 'rocket', 'jump', 'branch', 'box'].forEach(function (k) { if (T[k]) { sv.rec[k] += T[k]; misAdd(k, T[k]); } });
    for (n in T) T[n] = 0;
    misCheck(); K.store();
  };

  // ---------- 한 판이 끝났을 때: 코인·기록·미션·배지 ----------
  M.afterRace = function (race, mode, info) {
    var hu = race.human; if (!hu) return '';
    T.hit = T.fall = 0; // 빙글·떨어짐은 도전 별에만 쓴다
    M.flush(); ensureDay();
    var n = race.karts.length, c, r = sv.rec, head;
    if (mode === 'time') c = 10 + (info.rec ? 15 : 0);
    else c = n > 1 ? Math.round(4 + 26 * (n - hu.place) / 7) : 12;
    addCoins(c); head = '🪙 <b>+' + c + '</b>';
    if (mode === 'cup' && info.fin) {
      r.cupsDone++; misAdd('cup', 1);
      if (info.md) { var bon = [0, 25, 40, 60][info.md]; addCoins(bon); head += ' · 트로피 보너스 <b>+' + bon + '</b>'; }
    }
    r.races++; r.tracks[race.def.id] = 1; misAdd('race', 1);
    if (n > 1 && hu.place === 1) { r.wins++; misAdd('win', 1); }
    if (n >= 4 && hu.place <= 3) { r.pods++; misAdd('pod', 1); }
    if (mode === 'time') misAdd('time', 1);
    if (mode === 'adv') misAdd('adv', 1);
    misCheck(); badgeCheck(); K.store();
    var h = '<div class="gh">' + head + ' <small>(모두 ' + sv.coins + ')</small></div>';
    pend.forEach(function (s) { h += '<div class="gl">' + s + '</div>'; }); pend.length = 0;
    return h;
  };

  // ---------- 도전 여행 ----------
  // ty: top(n등 안) · rival(그 친구보다 먼저) · time(시간 안에) · boss(마지막 대장). k = 차 수, cls = 빠르기,
  // sk = 라이벌 솜씨, fh = 다른 차 솜씨 윗값. 컴퓨터 대신 몰기(솜씨 1)로 대부분 깰 수 있게 맞췄다(kt_adv 시험).
  var ADV = M.ADV = [
    { tr: 'beach', ty: 'top', n: 3, k: 5, cls: 0 },
    { tr: 'candy', ty: 'rival', rv: 1, k: 4, cls: 0, sk: 0.9 },
    { tr: 'farm', ty: 'time', sec: 134, cls: 0 },
    { tr: 'forest', ty: 'top', n: 1, k: 6, cls: 0 },
    { tr: 'snow', ty: 'rival', rv: 4, k: 4, cls: 0, sk: 0.92 },
    { tr: 'city', ty: 'top', n: 3, k: 8, cls: 0 },
    { tr: 'desert', ty: 'rival', rv: 2, k: 5, cls: 0, sk: 0.9 },
    { tr: 'toy', ty: 'time', sec: 156, cls: 0 },
    { tr: 'volcano', ty: 'top', n: 3, k: 8, cls: 1, fh: 0.93 },
    { tr: 'clock', ty: 'time', sec: 130, cls: 1 },
    { tr: 'space', ty: 'rival', rv: 6, k: 5, cls: 1, sk: 0.93 },
    { tr: 'rainbow', ty: 'top', n: 1, k: 5, cls: 1, fh: 0.93 },
    { tr: 'jungle', ty: 'rival', rv: 5, k: 5, cls: 1, sk: 0.94 },
    { tr: 'autumn', ty: 'top', n: 2, k: 8, cls: 1, fh: 0.94 },
    { tr: 'ocean', ty: 'time', sec: 128, cls: 1 },
    { tr: 'park', ty: 'boss', rv: 7, k: 8, cls: 1, sk: 0.95, fh: 0.93 }
  ];
  var FIRST = 40, PER_STAR = 15;
  function unlocked(i) { return i === 0 || (sv.adv[i - 1] || 0) > 0; }
  // 라이벌이 내 캐릭터와 같으면 다른 친구가 대신 나온다
  function rivalCh(st) { var c = st.rv; while (c === sv.ch) c = (c + 1) % K.CHARS.length; return c; }
  function fmtSec(s) { var m = Math.floor(s / 60), r = s % 60; return (m ? m + '분 ' : '') + (r ? r + '초' : ''); }
  function goalText(st) {
    if (st.ty === 'top') return st.k + '대 중 ' + (st.n === 1 ? '1등!' : st.n + '등 안에 들기');
    if (st.ty === 'time') return fmtSec(st.sec) + ' 안에 골인';
    var nm = K.CHARS[rivalCh(st)].name;
    return st.ty === 'boss' ? '대장 ' + nm + '보다 먼저 골인!' : nm + '보다 먼저 골인';
  }
  function star2Text(st) { return st.ty === 'time' ? '3초 더 빨리' : '1등'; }
  function starStr(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆'; return s; }
  M.startAdv = function (i) {
    var st = ADV[i];
    if (!st || !unlocked(i)) { K.goHome('adv'); return; }
    Gm.mode = 'adv'; Gm.advStage = i; Gm.cup = null; sv.advSel = i; K.store();
    var rnd = K.rng(Date.now() & 0xfffff), karts = [], riv = -1;
    if (st.ty !== 'time') {
      var rc = st.ty === 'top' ? -1 : rivalCh(st), pool = [], j;
      for (j = 0; j < K.CHARS.length; j++) if (j !== sv.ch && j !== rc) pool.push(j);
      pool.sort(function () { return rnd() - 0.5; });
      var lo = [0.8, 0.9][st.cls], hi = st.fh || [0.92, 0.985][st.cls], nf = st.k - 1 - (rc >= 0 ? 1 : 0);
      if (rc >= 0) hi = (lo + hi) / 2; // 라이벌 판에서는 다른 차가 조금 느긋하다
      for (j = 0; j < nf; j++) karts.push({ ch: pool[j % pool.length], body: Math.floor(rnd() * 4), wheel: Math.floor(rnd() * 3), skill: nf > 1 ? lo + (hi - lo) * j / (nf - 1) : (lo + hi) / 2 });
      karts.sort(function () { return rnd() - 0.5; });
      if (rc >= 0) { riv = 0; karts.unshift({ ch: rc, body: st.ty === 'boss' ? 4 : Math.floor(rnd() * 4), wheel: Math.floor(rnd() * 3), skill: st.sk }); }
    }
    karts.push(U.me());
    U.begin({ track: st.tr, cls: st.cls, mode: st.ty === 'time' ? 'time' : 'free', karts: karts });
    Gm.race.advRival = riv;
    K.hud.msg(goalText(st), 3);
  };
  M.advResult = function (race, row) {
    var i = Gm.advStage, st = ADV[i], hu = race.human, goal, s2, s3 = T.hit === 0 && T.fall === 0, h = '';
    if (st.ty === 'time') { goal = hu.ftime <= st.sec; s2 = hu.ftime <= st.sec - 3; }
    else if (st.ty === 'top') { goal = hu.place <= st.n; s2 = hu.place === 1; }
    else { var rk = race.karts[race.advRival]; goal = !!rk && hu.place < rk.place; s2 = hu.place === 1; }
    var got = goal ? 1 + (s2 ? 1 : 0) + (s3 ? 1 : 0) : 0, old = sv.adv[i] || 0;
    if (got > old) {
      var c = (old === 0 ? FIRST : 0) + PER_STAR * (got - old);
      sv.adv[i] = got; addCoins(c);
      pend.push((old === 0 ? '🗺 도전 성공 상' : '⭐ 별 더 모음') + ' <b>+' + c + '</b>🪙');
      if (old === 0 && i + 1 < ADV.length) pend.push('🔓 ' + (i + 2) + '단계 「' + K.trackById(ADV[i + 1].tr).name + '」가 열렸어요');
    }
    if (i === ADV.length - 1 && goal && !sv.own['h:crown']) { sv.own['h:crown'] = 1; pend.push('👑 챔피언 왕관을 받았어요! 차고에서 써 봐요'); }
    K.store();
    if (st.ty === 'time') {
      h = '<div class="rw' + (goal ? ' me' : '') + '"><span class="n">내 기록</span><span class="t">' + K.hud.fmt(hu.ftime) + '</span></div><div class="rw"><span class="n">목표</span><span class="t">' + K.hud.fmt(st.sec) + '</span></div>';
    } else race.order.forEach(function (k, j) { h += row(j + 1, k, race.karts.indexOf(k) === race.advRival ? '라이벌' : '', K.hud.fmt(k.ftime), k === hu); });
    h += '<div class="rw stars"><span class="n">★ 목표 · ★ ' + star2Text(st) + ' · ★ 빙글·떨어짐 없이</span><span class="t">' + starStr(Math.max(got, old)) + '</span></div>';
    return {
      title: goal ? '도전 성공! ' + starStr(got) : '아쉬워요! 다시 해 봐요',
      sub: (i + 1) + '단계 ' + race.def.name + ' · ' + goalText(st),
      h: h, next: goal && i + 1 < ADV.length
    };
  };
  function drawAdv() {
    var map = $('advMap'), sel = sv.advSel, i;
    if (!unlocked(sel)) { sel = 0; for (i = 0; i < ADV.length; i++) if (unlocked(i)) sel = i; sv.advSel = sel; }
    $('advChip').textContent = '⭐ ' + stars() + '/' + ADV.length * 3;
    map.innerHTML = '';
    for (var c = 0; c < 4; c++) {
      var ch = document.createElement('div'); ch.className = 'chap';
      ch.innerHTML = '<small>' + (c + 1) + '장 · ' + K.CUPS[c].name.replace(' 컵', '') + ' 길' + (c === 3 ? ' (마지막 대장!)' : '') + '</small>';
      var row = document.createElement('div'); row.className = 'stg4';
      for (var q = 0; q < 4; q++) (function (i) {
        var st = ADV[i], ok = unlocked(i), s = sv.adv[i] || 0, nm = K.trackById(st.tr).name;
        var b = U.btn('stg' + (i === sel ? ' on' : '') + (ok ? '' : ' lock') + (s ? ' clr' : ''), '<b>' + (i + 1) + (st.ty === 'boss' ? ' 👾' : '') + '</b><span>' + nm + '</span><i>' + (ok ? starStr(s) : '🔒') + '</i>', function () {
          if (!ok) { $('advInfo').innerHTML = '<b>🔒 ' + (i + 1) + '단계</b><span>앞 단계를 먼저 성공하면 열려요</span>'; return; }
          sv.advSel = i; K.store(); drawAdv();
        });
        b.setAttribute('aria-label', (i + 1) + '단계 ' + nm); row.appendChild(b);
      })(c * 4 + q);
      ch.appendChild(row); map.appendChild(ch);
    }
    var st = ADV[sel], got = sv.adv[sel] || 0;
    $('advInfo').innerHTML = '<b>' + (sel + 1) + '단계 · ' + K.trackById(st.tr).name + ' <em>' + K.CLASSES[st.cls].name + '</em></b><span>🎯 ' + goalText(st) + '</span>' +
      '<small>★ 목표 ★ ' + star2Text(st) + ' ★ 빙글·떨어짐 없이 · ' + (got ? '지금 ' + starStr(got) : '처음 성공하면 🪙' + FIRST) + '</small>';
  }

  // ---------- 차고 ----------
  var TABS = [['paint', '🎨 색칠'], ['hat', '🎩 모자'], ['flag', '🚩 깃발'], ['part', '🔧 부품']];
  var PARTS = [['body', 4], ['body', 5], ['wheel', 3], ['wheel', 4]], PART_PR = 300;
  var PFX = { paint: 'c:', hat: 'h:', flag: 'f:' };
  var gTab = 'paint', gSel = null; // gSel: 고른 칸(id 또는 '' = 없음). 부품은 'body:4' 꼴
  var pvC = { ch: 0, body: 0, wheel: 0, cos: { paint: '', hat: '', flag: '' } }, homeC = { ch: 0, body: 0, wheel: 0, cos: { paint: '', hat: '', flag: '' } };
  function partOf(key) { var a = key.split(':'), L = a[0] === 'body' ? K.BODIES : K.WHEELS; return { kind: a[0], idx: +a[1], x: L[+a[1]] }; }
  M.pvCfg = function (gar) {
    var c = gar ? pvC : homeC;
    c.ch = sv.ch; c.body = sv.body; c.wheel = sv.wheel; c.cos.paint = sv.paint; c.cos.hat = sv.hat; c.cos.flag = sv.flag;
    if (gar && gSel !== null) {
      if (gTab === 'part') { var p = partOf(gSel); c[p.kind] = p.idx; } else c.cos[gTab] = gSel;
    }
    return c;
  };
  function cur() { return gTab === 'part' ? null : sv[gTab]; }
  function drawGarage() {
    $('gCoin').textContent = sv.coins; $('gName').textContent = K.CHARS[sv.ch].name;
    var tabs = $('gTabs'); tabs.innerHTML = '';
    TABS.forEach(function (t) { tabs.appendChild(U.btn(t[0] === gTab ? 'on' : '', t[1], function () { gTab = t[0]; gSel = null; drawGarage(); })); });
    var list = $('gList'); list.innerHTML = '';
    if (gSel === null) gSel = gTab === 'part' ? PARTS[0].join(':') : cur();
    var items = [];
    if (gTab === 'part') PARTS.forEach(function (p) { var x = (p[0] === 'body' ? K.BODIES : K.WHEELS)[p[1]]; items.push({ key: p.join(':'), name: x.name, ic: p[0] === 'body' ? '🛻' : '🛞', col: x.col, own: K.isOpen(x), on: sv[p[0]] === p[1], pr: PART_PR, need: x.need }); });
    else {
      items.push({ key: '', name: gTab === 'paint' ? '기본색' : '없음', ic: gTab === 'paint' ? '' : '✖', col: gTab === 'paint' ? K.BODIES[sv.body].col : null, own: true, on: !cur(), pr: 0 });
      K.COS[gTab].forEach(function (x) { items.push({ key: x.id, name: x.name, ic: x.em || '', col: x.col || null, own: !!sv.own[PFX[gTab] + x.id], on: cur() === x.id, pr: x.pr, how: x.how }); });
    }
    var selIt = null;
    items.forEach(function (it) {
      if (it.key === gSel) selIt = it;
      var ic = it.col && !it.ic ? '<span class="sw" style="background:' + it.col + '"></span>' : '<span class="ic">' + it.ic + '</span>';
      var tag = it.on ? '<small class="use">쓰는 중</small>' : it.key === '' ? '<small>' + (gTab === 'paint' ? '원래색' : '벗기') + '</small>' : it.own ? '<small class="own">가짐</small>' : it.pr ? '<small>🪙' + it.pr + '</small>' : '<small>상</small>';
      list.appendChild(U.btn('gi' + (it.key === gSel ? ' sel' : '') + (it.own ? '' : ' no'), ic + '<b>' + it.name + '</b>' + tag, function () { gSel = it.key; drawGarage(); }));
    });
    if (!selIt) { selIt = items[0]; gSel = selIt.key; }
    // 아래 단추: 사기 / 쓰기 / 빼기
    var g = $('gBuy'), info = $('gInfo'); g.disabled = false;
    if (!selIt.own) {
      if (!selIt.pr) { g.textContent = '상으로 받아요'; g.disabled = true; info.textContent = selIt.how || ''; }
      else if (sv.coins < selIt.pr) { g.textContent = '🪙' + selIt.pr + ' 모자라요'; g.disabled = true; info.textContent = '경주와 미션으로 코인을 모아요 (' + sv.coins + '/' + selIt.pr + ')'; }
      else { g.textContent = '🪙' + selIt.pr + ' 사기'; info.textContent = selIt.name + (selIt.need ? ' · 트로피 ' + selIt.need + '개로도 열려요' : ' · 미리 보는 중'); }
    } else if (selIt.on) { g.textContent = gTab === 'part' || selIt.key === '' ? '쓰는 중' : '빼기'; g.disabled = gTab === 'part' || selIt.key === ''; info.textContent = selIt.name + ' 쓰는 중'; }
    else if (selIt.key === '') { g.textContent = gTab === 'paint' ? '원래색으로' : '벗기'; info.textContent = gTab === 'paint' ? '처음 색으로 돌아가요' : '아무것도 안 달아요'; }
    else { g.textContent = gTab === 'paint' ? '칠하기' : gTab === 'part' ? '고르기' : '쓰기'; info.textContent = selIt.name; }
    g.onclick = function () { buy(selIt); };
  }
  function buy(it) {
    if (gTab === 'part') {
      var p = partOf(it.key);
      if (!it.own) { if (sv.coins < it.pr) return; sv.coins -= it.pr; sv.own['p:' + p.x.id] = 1; U.sfx('trophy'); }
      sv[p.kind] = p.idx;
    } else if (!it.own) { if (!it.pr || sv.coins < it.pr) return; sv.coins -= it.pr; sv.own[PFX[gTab] + it.key] = 1; sv[gTab] = it.key; U.sfx('trophy'); }
    else if (it.on) sv[gTab] = '';
    else sv[gTab] = it.key;
    K.store(); drawGarage();
  }

  // ---------- 미션 창·기록장 ----------
  function drawMis() {
    ensureDay();
    var dm = sv.dm, h = '', done = 0;
    for (var i = 0; i < 3; i++) {
      var m = misById(dm.ids[i]), p = dm.p[i], g = dm.got[i]; if (g) done++;
      h += '<div class="mi' + (g ? ' done' : '') + '"><span class="me">' + m.em + '</span><span class="mt"><b>' + misText(m) + '</b><i><u style="width:' + Math.round(Math.min(1, p / m.n) * 100) + '%"></u></i></span><span class="mr">' + (g ? '✔' : p + '/' + m.n + '<small>🪙' + m.c + '</small>') + '</span></div>';
    }
    $('misList').innerHTML = h;
    $('misBonus').textContent = dm.all ? '오늘 미션 끝! 내일 새 미션이 와요' : '3개 다 하면 🪙 ' + ALL_BONUS + ' 더! (' + done + '/3)';
  }
  function drawRec() {
    var r = sv.rec, h = '';
    [['🏁', '경주', r.races], ['🥇', '1등', r.wins], ['🏆', '트로피', K.trophies()], ['⭐', '도전 별', stars() + '/48'], ['🎁', '아이템', r.use], ['🪙', '번 코인', r.coinsAll]].forEach(function (s) {
      h += '<div class="rs"><span>' + s[0] + '</span><b>' + s[2] + '</b><small>' + s[1] + '</small></div>';
    });
    $('recStats').innerHTML = h; h = '';
    BADGES.forEach(function (b) { var got = !!sv.badges[b.id]; h += '<div class="bd' + (got ? ' got' : '') + '"><span>' + b.em + '</span><b>' + (got ? b.name : '???') + '</b><small>' + b.how + '</small></div>'; });
    $('recBadges').innerHTML = h; h = '';
    $('recBN').textContent = cnt(sv.badges) + '/' + BADGES.length;
    K.TRACKS.forEach(function (t) {
      var best = 0, bc = -1, ai = -1;
      for (var c = 0; c < 3; c++) { var v = sv.best[t.id + ':' + c]; if (v && (!best || v < best)) { best = v; bc = c; } }
      for (var j = 0; j < ADV.length; j++) if (ADV[j].tr === t.id) ai = j;
      h += '<div class="rt' + (r.tracks[t.id] ? '' : ' no') + '"><b>' + t.name + '</b><span>' + (best ? K.hud.fmt(best) + ' <small>' + K.CLASSES[bc].name + '</small>' : '-') + '</span><i>' + (ai >= 0 ? starStr(sv.adv[ai] || 0) : '') + '</i></div>';
    });
    $('recTracks').innerHTML = h;
  }

  M.draw = function (state) { if (state === 'adv') drawAdv(); else if (state === 'garage') { gSel = null; drawGarage(); } };
  M.drawHome = function () {
    ensureDay();
    $('coinN').textContent = sv.coins;
    var left = 0; for (var i = 0; i < 3; i++) if (!sv.dm.got[i]) left++;
    var d = $('misDot'); d.textContent = left; d.classList.toggle('hide', !left);
    var nx = -1; for (i = 0; i < ADV.length; i++) if (unlocked(i) && !sv.adv[i]) { nx = i; break; }
    $('advDot').classList.toggle('hide', nx < 0);
    // 그만두고 돌아왔을 때 받은 것, 처음 온 친구에게는 할 일 안내
    if (pend.length) { $('say').innerHTML = pend[pend.length - 1]; pend.length = 0; }
    else if (!sv.rec.races) $('say').textContent = '처음이면 ❓로 조작법을 보고, 🗺 도전 여행부터 해 봐요!';
  };
  M.init = function () {
    sv = K.save; Gm = K.game; U = K.ui;
    fixSave(); K.store();
    function on(id, fn) { $(id).addEventListener('click', function () { if (K.audio) K.audio.unlock(); U.sfx('click'); fn(); }); }
    on('mAdv', function () { U.go('adv'); }); on('advBack', function () { U.go('home'); }); on('advGo', function () { M.startAdv(sv.advSel); });
    on('mGar', function () { gTab = 'paint'; U.go('garage'); }); on('gBack', function () { U.go('home'); });
    on('mMis', function () { drawMis(); U.show('mis', true); }); on('misX', function () { U.show('mis', false); });
    on('mRec', function () { drawRec(); U.show('rec', true); $('recBody').scrollTop = 0; }); on('recX', function () { U.show('rec', false); });
  };
})();
