// 꼬마 카트 — 경주 한 판. 출발 신호, 바퀴 수·순위, 서로 부딪히기, 움직이는 장애물, 유령.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var cache = {};
  K.getTrack = function (id) { return cache[id] || (cache[id] = K.buildTrack(K.trackById(id))); };
  var DT = K.DT = 1 / 60, pos = {};

  // opt: {track, cls(0~2), mode('cup'|'time'|'free'), laps, karts:[{ch,body,wheel,human,skill}] (앞자리부터), seed, ghost}
  K.newRace = function (opt) {
    var T = K.getTrack(opt.track), r = {
      track: T, def: T.def, cls: opt.cls, V: K.CLASSES[opt.cls].v, laps: opt.laps || 3, mode: opt.mode || 'free', time: 0, phase: 'count', cd: opt.cd === undefined ? 3.6 : opt.cd,
      karts: [], items: [], rings: [], boxes: [], movers: [], order: [], human: null, eid: 1, warn: 0, doneT: 0, startPress: -9,
      rnd: K.rng(opt.seed || (Date.now() & 0xffffff)), stats: { resp: 0, falls: 0, jumps: 0, branch: 0, hits: 0, drifts: 0, uses: {}, bumps: 0 },
      ghost: opt.ghost || null, rec: null, gpos: null, forceBranch: !!opt.forceBranch, lastCd: 9
    };
    if (opt.mode !== 'time') { r.boxes = T.boxes.map(function (b) { return { x: b.x, y: b.y, z: b.z, t: 0 }; }); r.boxRows = (T.def.boxes || []).map(function (f) { return f * T.len; }); }
    (T.def.movers || []).forEach(function (d, i) { r.movers.push({ def: d, k: d.k, s: 0, lat: 0, x: 0, y: 0, z: 0, ang: 0, active: true, r: d.k === 'train' ? 2.3 : d.k === 'flame' ? 1.6 : d.k === 'car' ? 1.6 : 1.35, roll: 0 }); });
    opt.karts.forEach(function (cfg, i) {
      var k = K.newKart(r, i, cfg);
      K.gridPos(T, i, pos); K.placeKart(r, k, pos, pos.ang);
      k.lap = -1; k.prog = k.lap * T.len + k.s;
      if (cfg.human) r.human = k;
      r.karts.push(k);
    });
    if (opt.mode === 'time' && r.human) { K.giveItem(r.human, 'jelly3'); r.rec = []; }
    stepMovers(r, 0);
    return r;
  };

  function stepMovers(r, dt) {
    var T = r.track, P = T.main, i, j;
    for (i = 0; i < r.movers.length; i++) {
      var m = r.movers[i], d = m.def, t = r.time, ph = d.ph || 0;
      m.s = (d.f * T.len + (d.along || 0) * t) % T.len;
      m.lat = (d.lat || 0) + (d.amp ? d.amp * Math.sin((d.w || 1) * t + ph) : 0);
      K.pathPos(P, m.s, m.lat, pos); m.x = pos.x; m.z = pos.z; m.y = pos.y; m.ang = pos.ang;
      m.dir = d.amp ? (Math.cos((d.w || 1) * t + ph) >= 0 ? 1 : -1) : 0;
      m.roll += dt * 4;
      if (d.k === 'flame') { var cyc = (t + ph) % (d.on + d.off); m.active = cyc < d.on; m.pre = cyc > d.on + d.off - 0.6; }
      if (!m.active || r.phase === 'count') continue;
      for (j = 0; j < r.karts.length; j++) {
        var k = r.karts[j];
        if (k.fall > 0 || k.br >= 0) continue;
        var dx = k.x - m.x, dz = k.z - m.z, rr = m.r + 0.85;
        if (dx * dx + dz * dz < rr * rr && Math.abs(k.y - m.y) < 2.2) K.hitKart(r, k, 'mover');
      }
    }
  }
  function collide(r) {
    var ks = r.karts, i, j;
    for (i = 0; i < ks.length; i++) for (j = i + 1; j < ks.length; j++) {
      var a = ks[i], b = ks[j];
      if (a.fall > 0 || b.fall > 0 || a.wings > 0 || b.wings > 0) continue;
      var dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 > 3.6 || Math.abs(a.y - b.y) > 1.5) continue;
      var d = Math.sqrt(d2) || 0.01, ov = 1.9 - d, nx = dx / d, nz = dz / d, wa = a.st.w, wb = b.st.w, fa = wb / (wa + wb), fb = wa / (wa + wb);
      a.x -= nx * ov * fa; a.z -= nz * ov * fa; b.x += nx * ov * fb; b.z += nz * ov * fb;
      if (a.pepper > 0 && b.pepper <= 0) K.hitKart(r, b, 'pepper'); else if (b.pepper > 0 && a.pepper <= 0) K.hitKart(r, a, 'pepper');
      else {
        // 옆으로 밀어내는 느낌: 가벼운 쪽 방향이 조금 틀어진다
        var side = nx * a.nx + nz * a.nz;
        a.vd -= side * 0.03 * fa; b.vd += side * 0.03 * fb;
        if (a.bumpCd === undefined || r.time - a.bumpCd > 0.4) { a.bumpCd = r.time; r.stats.bumps++; K.emit('bump', a, 0.3, b); }
      }
    }
  }
  function ranks(r) {
    var ks = r.karts.slice().sort(function (a, b) { if (a.fin || b.fin) return (a.fin ? a.place : 99) - (b.fin ? b.place : 99); return b.prog - a.prog; });
    for (var i = 0; i < ks.length; i++) ks[i].rank = i + 1;
    r.sorted = ks;
  }
  // 앞차 바로 뒤에 붙으면 바람을 타고 조금 빨라진다.
  function slip(r, dt) {
    var ks = r.karts, i, j;
    for (i = 0; i < ks.length; i++) {
      var a = ks[i], on = false;
      if (a.sp > a.st.vmax * 0.7 && !a.air) for (j = 0; j < ks.length; j++) {
        var b = ks[j]; if (b === a || b.fall > 0) continue;
        var dx = b.x - a.x, dz = b.z - a.z, f = dx * Math.sin(a.vd) + dz * Math.cos(a.vd), s = Math.abs(dx * Math.cos(a.vd) - dz * Math.sin(a.vd));
        if (f > 2.5 && f < 15 && s < 1.6 && b.sp > a.sp * 0.6) { on = true; break; }
      }
      a.slipT = on ? Math.min(2.5, a.slipT + dt) : Math.max(0, a.slipT - dt * 2);
    }
  }

  K.pressStart = function (r) { if (r.phase === 'count') r.startPress = r.cd; else if (r.time < 0.28 && r.human && !r.human.rocket && r.startPress < 0) { r.human.rocket = 1; K.boost(r.human, 1.3, 3); K.emit('rocket', r.human); } };

  K.stepRace = function (r, dt) {
    var ks = r.karts, i, k, hu = r.human;
    if (r.phase === 'count') {
      r.cd -= dt;
      var c = Math.ceil(r.cd);
      if (c !== r.lastCd && c >= 1 && c <= 3) { r.lastCd = c; K.emit('count', c); }
      for (i = 0; i < ks.length; i++) K.stepKart(r, ks[i], dt);
      if (r.cd <= 0) {
        r.phase = 'run'; r.time = 0; K.emit('go');
        for (i = 0; i < ks.length; i++) {
          k = ks[i];
          if (k.human) { if (r.startPress > 0 && r.startPress < 0.42) { k.rocket = 1; K.boost(k, 1.3, 3); K.emit('rocket', k); } else if (r.startPress > 0 && r.startPress < 1.5) { r.startPress = 9; K.emit('stall', k); } else r.startPress = -9; }
          else if (r.rnd() < 0.15 + 0.6 * k.ai.level) { k.rocket = 1; K.boost(k, 1.1, 3); }
        }
      }
      return;
    }
    r.time += dt;
    // 너무 벌어지면 살짝 따라붙는다(티 안 나게)
    if (hu && !hu.fin) for (i = 0; i < ks.length; i++) {
      k = ks[i]; if (k.human) continue;
      var d = k.prog - hu.prog, adj = d > 50 ? -Math.min(0.055, (d - 50) / 1500) : d < -50 ? Math.min(0.045, (-d - 50) / 1500) : 0;
      k.aiMul += (k.base * (1 + adj) - k.aiMul) * Math.min(1, dt);
    }
    for (i = 0; i < ks.length; i++) {
      k = ks[i];
      if (k.auto) K.aiStep(r, k, dt);
      K.stepKart(r, k, dt);
      if (k.fall <= 0) {
        if (k.sp < 2.5 && k.spin <= 0 && !k.air) k.stuck += dt; else k.stuck = 0;
        if (k.stuck > 2.5 || k.wrong > (k.auto ? 2 : 3.2)) K.respawn(r, k);
      }
    }
    collide(r); slip(r, dt);
    K.stepItems(r, dt);
    stepMovers(r, dt);
    ranks(r);
    // 유령: 내 달리기를 0.1초마다 적어 두고, 예전 기록을 따라 그린다
    if (r.rec && hu && !hu.fin && r.time * 10 >= r.rec.length / 4) r.rec.push(Math.round(hu.x * 10), Math.round(hu.y * 10), Math.round(hu.z * 10), Math.round(hu.h * 100));
    if (r.ghost) {
      var g = r.ghost, f = r.time * 10, a = Math.floor(f), n = g.length / 4;
      if (a < n - 1) { var t = f - a, o = a * 4; r.gpos = { x: (g[o] + (g[o + 4] - g[o]) * t) / 10, y: (g[o + 1] + (g[o + 5] - g[o + 1]) * t) / 10, z: (g[o + 2] + (g[o + 6] - g[o + 2]) * t) / 10, h: (g[o + 3] + K.angDiff(g[o + 7] / 100, g[o + 3] / 100) * 100 * t) / 100 }; }
      else r.gpos = null;
    }
    if (r.phase === 'run') {
      var all = r.order.length === ks.length;
      if ((hu && hu.fin) || (!hu && all)) { r.phase = 'done'; r.doneT = 0; }
    } else if (r.phase === 'done') {
      r.doneT += dt;
      if (r.doneT > 3.2 || r.order.length === ks.length) {
        // 아직 달리는 차는 지금 순서대로 등수를 준다
        r.sorted.forEach(function (q) { if (!q.fin) { q.fin = true; q.place = r.order.push(q); q.ftime = 0; } });
        r.phase = 'over'; K.emit('over');
      }
    }
  };

  // 시험용: 컴퓨터끼리 한 판을 끝까지 빨리 돌려 본다.
  K.simRace = function (opt, maxSec) {
    var n = opt.n || 8, karts = [];
    for (var i = 0; i < n; i++) karts.push({ ch: i % 8, body: i % K.BODIES.length, wheel: i % K.WHEELS.length, skill: opt.skill ? opt.skill[i % opt.skill.length] : 0.9 + 0.012 * i });
    var r = K.newRace({ track: opt.track, cls: opt.cls === undefined ? 1 : opt.cls, mode: 'free', karts: karts, seed: opt.seed || 7, cd: 0.1, forceBranch: opt.forceBranch, laps: opt.laps });
    var steps = 0, lim = (maxSec || 300) * 60, maxBr = 0, minLapCheck = true, laps = karts.map(function () { return -1; }), badLap = 0, lapT = [];
    while (r.phase !== 'over' && steps < lim) {
      K.stepRace(r, DT); steps++;
      for (i = 0; i < n; i++) { var k = r.karts[i]; if (k.lap !== laps[i]) { if (k.lap !== laps[i] + 1) badLap++; if (k.idx === 0 && k.lap >= 1) lapT.push(r.time); laps[i] = k.lap; } }
      if (opt.each) opt.each(r);
    }
    return { race: r, over: r.phase === 'over', time: r.time, stats: r.stats, badLap: badLap, lapT: lapT,
      order: r.order.map(function (k) { return k.idx; }), times: r.order.map(function (k) { return +k.ftime.toFixed(2); }), laps: r.karts.map(function (k) { return k.lap; }) };
  };
})();
