// 꼬마 왕국 — 저장되는 내 마을 상태와 시간 흐름(꺼 둔 동안 포함).
(function () {
  var V = window.V;
  var KEY = 'mini-arcade:village:save';
  V.skew = 0; // 시험에서 시계를 당길 때 쓴다
  V.now = function () { return Date.now() + V.skew; };

  V.newGame = function () {
    var now = V.now(), id = 1;
    function B(t, x, y, lv) { return { id: id++, t: t, lv: lv === undefined ? 1 : lv, x: x, y: y, up: 0, us: 0, ct: now, st: 0 }; }
    var S = {
      v: 1, fruit: 500, dew: 400, gem: 10, tro: 0,
      b: [B('hq', 11, 11), B('camp', 15, 11), B('hut', 8, 10), B('hut', 8, 13),
        B('rockO', 5, 6), B('bushO', 18, 5), B('bushO', 6, 18), B('rockO', 19, 19), B('bushO', 12, 20), B('rockO', 20, 9), B('bushO', 3, 12), B('rockO', 14, 4), B('tree', 10, 16), B('flower', 14, 15)],
      nid: id, army: {}, q: [], qs: 0, res: {}, ru: null, story: {}, stat: {}, qd: {}, shield: now + 30 * 60000, seen: now, def: [], tut: 0, snd: 1, created: now
    };
    return S;
  };

  V.load = function () {
    var S = null;
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!S || !S.b || !S.b.length || S.v !== 1) S = V.newGame();
    ['army', 'res', 'story', 'stat', 'qd'].forEach(function (k) { if (!S[k] || typeof S[k] !== 'object') S[k] = {}; });
    if (!Array.isArray(S.q)) S.q = [];
    if (!Array.isArray(S.def)) S.def = [];
    V.S = S;
    return S;
  };
  var saveT = 0;
  V.save = function () {
    if (!V.S || V.noSave) return;
    V.S.seen = V.now();
    try { localStorage.setItem(KEY, JSON.stringify(V.S, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })); } catch (e) {}
  };
  V.saveSoon = function () { if (saveT) return; saveT = setTimeout(function () { saveT = 0; V.save(); }, 400); };
  V.reset = function () { try { localStorage.removeItem(KEY); } catch (e) {} };

  V.hqLv = function () { var S = V.S; for (var i = 0; i < S.b.length; i++) if (S.b[i].t === 'hq') return Math.max(1, S.b[i].lv); return 1; };
  V.count = function (t, built) { var n = 0; V.S.b.forEach(function (b) { if (b.t === t && (!built || b.lv > 0)) n++; }); return n; };
  V.find = function (t) { for (var i = 0; i < V.S.b.length; i++) if (V.S.b[i].t === t) return V.S.b[i]; return null; };
  V.byId = function (id) { for (var i = 0; i < V.S.b.length; i++) if (V.S.b[i].id === id) return V.S.b[i]; return null; };
  V.maxCount = function (t) { return V.BLD[t].cnt[V.hqLv() - 1]; };
  V.cap = function (r) {
    if (r === 'gem') return 999999;
    var c = V.hqCap(V.hqLv());
    V.S.b.forEach(function (b) { if (V.BLD[b.t].store === r && b.lv > 0) c += V.storeCap(b.lv); });
    return c;
  };
  V.campCap = function () { var c = 0; V.S.b.forEach(function (b) { if (b.t === 'camp' && b.lv > 0) c += V.campCapOf(b.lv); }); return c; };
  V.armySize = function (withQueue) {
    var n = 0, S = V.S;
    for (var t in S.army) n += (S.army[t] || 0) * V.TROOP[t].house;
    if (withQueue) S.q.forEach(function (q) { n += V.TROOP[q.t].house; });
    return n;
  };
  V.workers = function () { return V.count('hut', true); };
  V.busy = function () { var n = 0; V.S.b.forEach(function (b) { if (b.up) n++; }); return n; };
  V.add = function (r, n) {
    var S = V.S, room = Math.max(0, V.cap(r) - S[r]);
    n = Math.max(0, Math.min(n, room));
    S[r] += n;
    if (r === 'fruit') S.stat.gotFruit = (S.stat.gotFruit || 0) + n;
    return n;
  };
  V.pay = function (r, n) { if (V.S[r] < n) return false; V.S[r] -= n; return true; };
  V.bump = function (k, n) { V.S.stat[k] = (V.S.stat[k] || 0) + (n === undefined ? 1 : n); };
  V.setTro = function (n) {
    V.S.tro = Math.max(0, Math.round(n));
    try { if (window.Net && Net.score) Net.score('village', V.S.tro); } catch (e) {}
  };

  // 건물에 쌓인 자원
  V.stored = function (b) {
    var d = V.BLD[b.t];
    if (!d.prod || b.lv < 1) return 0;
    var v = b.st + V.prodRate(b.lv) * (V.now() - b.ct) / 60000;
    return Math.min(V.prodCap(b.lv), Math.max(0, v));
  };
  V.collect = function (b) {
    var d = V.BLD[b.t], have = Math.floor(V.stored(b));
    if (!d.prod || have < 1) return 0;
    var got = V.add(d.prod, have);
    b.st = have - got; b.ct = V.now();
    V.saveSoon();
    return got;
  };

  V.gemsFor = function (ms) { return Math.max(1, Math.ceil(ms / 1000 / 120)); };

  // 새 건물. 실패하면 이유(글)를 돌려준다.
  V.canBuild = function (t) {
    var d = V.BLD[t], S = V.S;
    if (V.count(t) >= V.maxCount(t)) return V.maxCount(t) === 0 || nextMore(t) ? '성을 올리면 더 지을 수 있어요' : '더 지을 수 없어요';
    var cost = V.buildCost(t);
    if (S[d.res] < cost) return V.RES[d.res].name + '이(가) 모자라요';
    if (V.bTime(t, 1) > 0 && V.busy() >= V.workers()) return '일꾼이 모두 바빠요';
    return '';
  };
  function nextMore(t) { var c = V.BLD[t].cnt, h = V.hqLv(); return c[c.length - 1] > c[h - 1]; }
  V.buildCost = function (t) { return t === 'hut' ? (V.BLD.hut.gemCost[V.count('hut')] || 0) : V.bCost(t, 1); };
  V.build = function (t, x, y) {
    var why = V.canBuild(t); if (why) return why;
    var d = V.BLD[t], S = V.S, now = V.now(), tm = V.bTime(t, 1);
    V.pay(d.res, V.buildCost(t));
    var b = { id: S.nid++, t: t, lv: tm ? 0 : 1, x: x, y: y, up: tm ? now + tm * 1000 : 0, us: now, ct: now, st: 0 };
    S.b.push(b);
    V.bump('builds');
    V.saveSoon();
    return b;
  };
  V.canUpgrade = function (b) {
    var d = V.BLD[b.t], S = V.S;
    if (b.up) return '공사 중이에요';
    if (d.cat === 'deco' || d.cat === 'obst' || b.t === 'hut') return '올릴 수 없어요';
    var mx = V.bMaxLv(b.t, V.hqLv());
    if (b.lv >= (d.maxLv || V.MAXHQ)) return '가장 높은 레벨이에요';
    if (b.lv >= mx) return '먼저 꼬마 성을 올려요';
    if (S[d.res] < V.bCost(b.t, b.lv + 1)) return V.RES[d.res].name + '이(가) 모자라요';
    if (V.bTime(b.t, b.lv + 1) > 0 && V.busy() >= V.workers()) return '일꾼이 모두 바빠요';
    return '';
  };
  V.upgrade = function (b) {
    var why = V.canUpgrade(b); if (why) return why;
    var d = V.BLD[b.t], now = V.now(), tm = V.bTime(b.t, b.lv + 1);
    V.pay(d.res, V.bCost(b.t, b.lv + 1));
    if (d.prod) { b.st = V.stored(b); b.ct = now; }
    if (tm) { b.up = now + tm * 1000; b.us = now; } else { b.lv++; if (b.t === 'wall') V.bump('wallUp'); }
    V.bump('builds');
    V.saveSoon();
    return '';
  };
  V.rush = function (b) { // 반짝 보석으로 당기기
    if (!b.up) return false;
    var g = V.gemsFor(b.up - V.now());
    if (!V.pay('gem', g)) return false;
    b.up = V.now();
    return true;
  };
  V.removeB = function (b) {
    var i = V.S.b.indexOf(b); if (i >= 0) V.S.b.splice(i, 1);
    V.saveSoon();
  };

  // 훈련
  V.barracksLv = function () { var b = V.find('barracks'); return b ? b.lv : 0; };
  V.canTrain = function (t) {
    var d = V.TROOP[t], S = V.S;
    if (V.barracksLv() < 1) return '훈련소가 있어야 해요';
    if (V.barracksLv() < d.unlock) return '훈련소 ' + d.unlock + '레벨부터';
    if (V.armySize(true) + d.house > V.campCap()) return '쉼터가 꽉 찼어요';
    if (S[d.res] < d.cost) return V.RES[d.res].name + '이(가) 모자라요';
    return '';
  };
  V.trainTime = function (t) { // ms. 처음 몇 명은 금방 나온다.
    var tm = V.TROOP[t].time * 1000;
    if ((V.S.stat.trained || 0) + V.S.q.length < 5) tm = 1500;
    return tm;
  };
  V.train = function (t) {
    var why = V.canTrain(t); if (why) return why;
    var S = V.S;
    V.pay(V.TROOP[t].res, V.TROOP[t].cost);
    if (!S.q.length) S.qs = V.now();
    S.q.push({ t: t, d: V.trainTime(t) });
    V.saveSoon();
    return '';
  };
  V.untrain = function (i) {
    var S = V.S, q = S.q[i]; if (!q) return;
    S.q.splice(i, 1);
    if (i === 0) S.qs = V.now();
    S[V.TROOP[q.t].res] += V.TROOP[q.t].cost;
    V.saveSoon();
  };
  V.rushTrain = function () {
    var S = V.S; if (!S.q.length) return false;
    var left = S.qs - V.now(); S.q.forEach(function (q) { left += q.d; });
    if (!V.pay('gem', V.gemsFor(left))) return false;
    S.q.forEach(function (q) { q.d = 0; });
    return true;
  };

  // 연구
  V.resLv = function (t) { return V.S.res[t] || 1; };
  V.labLv = function () { var b = V.find('lab'); return b ? b.lv : 0; };
  V.canResearch = function (t) {
    var S = V.S, lv = V.resLv(t);
    if (V.labLv() < 1) return '마법 책방이 있어야 해요';
    if (S.ru) return '다른 연구를 하고 있어요';
    if (V.barracksLv() < V.TROOP[t].unlock) return '아직 없는 병사예요';
    if (lv >= V.MAXRESEARCH) return '끝까지 연구했어요';
    if (lv >= V.labLv() + 1) return '책방을 올려야 해요';
    if (S.dew < V.researchCost(t, lv + 1)) return '이슬이 모자라요';
    return '';
  };
  V.research = function (t) {
    var why = V.canResearch(t); if (why) return why;
    var S = V.S, lv = V.resLv(t);
    V.pay('dew', V.researchCost(t, lv + 1));
    S.ru = { t: t, start: V.now(), end: V.now() + V.researchTime(t, lv + 1) * 1000 };
    V.saveSoon();
    return '';
  };

  // 시간이 지나 끝난 일들을 처리하고 무슨 일이 있었는지 돌려준다.
  V.tick = function () {
    var S = V.S, now = V.now(), ev = [];
    for (var i = 0; i < S.b.length; i++) {
      var b = S.b[i];
      if (b.up && now >= b.up) {
        var end = b.up; b.up = 0; b.lv++;
        if (V.BLD[b.t].prod && b.lv === 1) { b.ct = Math.min(now, end); b.st = 0; }
        ev.push({ k: 'built', b: b });
      }
    }
    while (S.q.length && now >= S.qs + S.q[0].d) {
      var q = S.q.shift();
      S.qs += q.d;
      if (!S.q.length || S.qs > now) S.qs = Math.min(S.qs, now);
      S.army[q.t] = (S.army[q.t] || 0) + 1;
      V.bump('trained');
      ev.push({ k: 'trained', t: q.t });
    }
    if (S.ru && now >= S.ru.end) {
      S.res[S.ru.t] = V.resLv(S.ru.t) + 1;
      ev.push({ k: 'research', t: S.ru.t });
      S.ru = null; V.bump('research');
    }
    if (ev.length) V.saveSoon();
    return ev;
  };

  // 마을 땅이 비었는지 (ignore: 옮기는 중인 건물)
  V.freeAt = function (x, y, w, ignore) {
    if (x < V.B0 || y < V.B0 || x + w > V.B1 || y + w > V.B1) return false;
    var bs = V.S.b;
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i]; if (b === ignore) continue;
      var bw = V.BLD[b.t].w;
      if (x < b.x + bw && x + w > b.x && y < b.y + bw && y + w > b.y) return false;
    }
    return true;
  };
  V.findFree = function (w, nx, ny) {
    var best = null, bd = 1e9;
    for (var x = V.B0; x + w <= V.B1; x++) for (var y = V.B0; y + w <= V.B1; y++) {
      if (!V.freeAt(x, y, w)) continue;
      var d = Math.abs(x + w / 2 - nx) + Math.abs(y + w / 2 - ny);
      // 큰 건물 바로 뒤(가려지는 곳)는 피한다
      if (!V.freeAt(Math.min(V.B1 - w, x + 1), Math.min(V.B1 - w, y + 1), w) || !V.freeAt(Math.min(V.B1 - w, x + 2), Math.min(V.B1 - w, y + 2), w)) d += 5;
      if (!V.freeAt(Math.max(V.B0, x - 1), Math.max(V.B0, y - 1), w)) d += 1;
      if (d < bd) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  };
  V.bAt = function (x, y) {
    var bs = V.S.b;
    for (var i = 0; i < bs.length; i++) { var b = bs[i], w = V.BLD[b.t].w; if (x >= b.x && x < b.x + w && y >= b.y && y < b.y + w) return b; }
    return null;
  };
  V.layoutOf = function () {
    return V.S.b.filter(function (b) { return b.lv > 0; }).map(function (b) { return { t: b.t, lv: b.lv, x: b.x, y: b.y }; });
  };
})();
