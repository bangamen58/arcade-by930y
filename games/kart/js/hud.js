// 꼬마 카트 — 달리는 동안 화면 위 표시: 순위·바퀴·시간·작은 지도·아이템 칸·드리프트 게이지·알림.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var H = K.hud = { thumbs: { ch: [], it: {} } };
  var $ = function (id) { return document.getElementById(id); };
  var el = {}, last = {}, map = null, msgT = 0, cntT = 0, roulI = 0, roulT = 0, warnOn = 0, wrongOn = false;

  H.init = function () {
    ['hud', 'hLap', 'hTime', 'hMap', 'hRankN', 'hRankOf', 'hMsg', 'hWarn', 'hCount', 'hTip', 'hGaugeF', 'hSpeedN', 'bItem', 'hItemImg', 'hItemN', 'hItemName', 'hGauge'].forEach(function (n) { el[n] = $(n); });
  };
  // 캐릭터 얼굴·아이템 그림을 한 번 그려 둔다.
  H.makeThumbs = function () {
    var S = K.Scene, G = K.G, i;
    for (i = 0; i < K.CHARS.length; i++) { var m = G.mesh(K.buildChar(i)); H.thumbs.ch[i] = S.thumb({ mesh: m, y: -1.1, s: 1.6, outline: true }, 128, 0.4, 4.2); G.free(m); }
    K.ITEM_IDS.forEach(function (id) { H.thumbs.it[id] = S.thumb({ mesh: S.itemMesh(id), y: id === 'soap' ? 0.3 : id === 'top' ? 0.9 : 0.72, s: id === 'wings' ? 1.0 : 1.5, pitch: 0 }, 128, 0.5, 4.6); });
    H.thumbs.it.box = S.thumb({ mesh: S.itemMesh('box'), y: 0.7, s: 1.2 }, 128, 0.6, 4.6);
  };

  // 작은 지도에 코스를 그린다. cv 크기에 맞춰 줄인다.
  H.drawTrack = function (ctx, T, w, h, pad, lw, col) {
    var P = T.main, i, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (i = 0; i < P.n; i++) { x0 = Math.min(x0, P.x[i]); x1 = Math.max(x1, P.x[i]); z0 = Math.min(z0, P.z[i]); z1 = Math.max(z1, P.z[i]); }
    T.br.forEach(function (B) { for (i = 0; i < B.n; i++) { x0 = Math.min(x0, B.x[i]); x1 = Math.max(x1, B.x[i]); z0 = Math.min(z0, B.z[i]); z1 = Math.max(z1, B.z[i]); } });
    var s = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    var tr = { s: s, X: function (x) { return w / 2 - (x - cx) * s; }, Y: function (z) { return h / 2 - (z - cz) * s; } };
    function path(Q, closed) { ctx.beginPath(); for (i = 0; i < Q.n; i++) { if (i) ctx.lineTo(tr.X(Q.x[i]), tr.Y(Q.z[i])); else ctx.moveTo(tr.X(Q.x[i]), tr.Y(Q.z[i])); } if (closed) ctx.closePath(); ctx.stroke(); }
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10,14,40,.75)'; ctx.lineWidth = lw + 3; path(P, true); T.br.forEach(function (B) { ctx.lineWidth = lw * 0.6 + 3; path(B, false); });
    ctx.strokeStyle = col || '#fff'; T.br.forEach(function (B) { ctx.lineWidth = lw * 0.6; path(B, false); }); ctx.lineWidth = lw; path(P, true);
    ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = Math.max(2, lw * 0.7); ctx.beginPath();
    ctx.moveTo(tr.X(P.x[0] + P.nx[0] * 9), tr.Y(P.z[0] + P.nz[0] * 9)); ctx.lineTo(tr.X(P.x[0] - P.nx[0] * 9), tr.Y(P.z[0] - P.nz[0] * 9)); ctx.stroke();
    return tr;
  };

  H.start = function (race) {
    var cv = el.hMap, dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 96;
    cv.width = cv.height = Math.round(w * dpr);
    var off = document.createElement('canvas'); off.width = off.height = cv.width;
    var tr = H.drawTrack(off.getContext('2d'), race.track, cv.width, cv.height, 9 * dpr, 3.2 * dpr);
    map = { off: off, tr: tr, ctx: cv.getContext('2d'), dpr: dpr, w: cv.width };
    last = {}; msgT = 0; cntT = 0; warnOn = 0; wrongOn = false;
    el.hMsg.classList.add('hide'); el.hWarn.classList.add('hide'); el.hCount.classList.add('hide'); el.hTip.classList.add('hide');
    el.hud.classList.remove('hide');
    el.hRankOf.textContent = race.karts.length > 1 ? '/' + race.karts.length : '';
    $('hRank').style.visibility = race.karts.length > 1 ? 'visible' : 'hidden';
  };
  H.stop = function () { el.hud.classList.add('hide'); };
  H.msg = function (text, sec) { el.hMsg.textContent = text; el.hMsg.classList.remove('hide'); msgT = sec || 1.6; };
  H.count = function (text) { el.hCount.textContent = text; el.hCount.classList.remove('hide'); cntT = text === '출발!' ? 0.9 : 1.2; };
  H.tip = function (text) { if (text) { el.hTip.textContent = text; el.hTip.classList.remove('hide'); } else el.hTip.classList.add('hide'); };
  H.fmt = function (t) { if (!(t > 0)) return '-'; var m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
  function set(key, val, fn) { if (last[key] !== val) { last[key] = val; fn(val); } }

  H.update = function (race, dt) {
    var k = race.human || race.karts[0], i;
    set('rank', k.rank, function (v) { el.hRankN.textContent = v; });
    set('lap', Math.min(race.laps, Math.max(1, k.lap + 1)), function (v) { el.hLap.textContent = '바퀴 ' + v + '/' + race.laps; });
    var tt = race.phase === 'count' ? 0 : (k.fin && k.ftime ? k.ftime : race.time);
    set('time', Math.floor(tt * 10), function (v) { var m = Math.floor(v / 600), s = (v % 600) / 10; el.hTime.textContent = m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); });
    set('spd', Math.round(k.sp * 3.6), function (v) { el.hSpeedN.textContent = v; });
    // 드리프트 게이지
    var g = k.drift ? Math.min(1, k.dc / 2) : 0;
    set('g', Math.round(g * 50), function (v) { el.hGaugeF.style.width = (v * 2) + '%'; });
    set('gs', k.drift ? k.dstage : -1, function (v) { el.hGaugeF.style.background = v === 2 ? '#ffa030' : v === 1 ? '#5ac8ff' : '#e8ecff'; el.hGauge.style.opacity = v < 0 ? 0.45 : 1; });
    // 아이템 칸
    var it = k.item;
    if (k.roul > 0) { roulT -= dt; if (roulT <= 0) { roulT = 0.09; roulI = (roulI + 1) % K.ITEM_IDS.length; it = '~' + K.ITEM_IDS[roulI]; if (K.audio) K.audio.sfx('tick'); } else it = last.item; }
    set('item', it || '', function (v) {
      var id = v.replace('~', '');
      if (id) { el.hItemImg.src = H.thumbs.it[id] || ''; el.hItemImg.style.visibility = 'visible'; } else el.hItemImg.style.visibility = 'hidden';
      el.bItem.classList.toggle('has', !!v && v[0] !== '~');
      el.hItemName.textContent = v && v[0] !== '~' ? K.ITEMS[id].name : '';
    });
    set('itemN', k.item === 'jelly3' ? k.itemN : 0, function (v) { el.hItemN.style.display = v ? 'block' : 'none'; el.hItemN.textContent = v; });
    set('keys', race.phase === 'count' || race.time < 6, function (v) { $('hKeys').classList.toggle('show', v); });
    // 알림
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) el.hMsg.classList.add('hide'); }
    if (cntT > 0) { cntT -= dt; if (cntT <= 0) el.hCount.classList.add('hide'); }
    var wrong = k.wrong > 0.9 && !k.fin, w = wrong ? 3 : (k.human ? race.warn : 0);
    if (w !== warnOn) {
      warnOn = w;
      if (w) { el.hWarn.textContent = w === 3 ? '↩ 거꾸로 가고 있어요!' : w === 2 ? '⚠ 꿀벌이 쫓아와요!' : '⚠ 뒤에서 공이 와요!'; el.hWarn.classList.remove('hide'); if (K.audio) K.audio.sfx(w === 3 ? 'wrong' : 'warn'); }
      else el.hWarn.classList.add('hide');
    }
    // 작은 지도
    if (map) {
      var c = map.ctx, tr = map.tr, d = map.dpr;
      c.clearRect(0, 0, map.w, map.w); c.drawImage(map.off, 0, 0);
      for (i = race.karts.length - 1; i >= 0; i--) { var o = race.karts[i]; if (o === k) continue; c.fillStyle = K.CHARS[o.ch].col; c.strokeStyle = '#1a1e3c'; c.lineWidth = d; c.beginPath(); c.arc(tr.X(o.x), tr.Y(o.z), 3.2 * d, 0, 6.3); c.fill(); c.stroke(); }
      if (race.gpos) { c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(tr.X(race.gpos.x), tr.Y(race.gpos.z), 3 * d, 0, 6.3); c.fill(); }
      c.fillStyle = '#ffd23f'; c.strokeStyle = '#fff'; c.lineWidth = 2 * d; c.beginPath(); c.arc(tr.X(k.x), tr.Y(k.z), 4.6 * d, 0, 6.3); c.fill(); c.stroke();
    }
  };
})();
