// 꼬마 카트 — 차 한 대의 움직임. 가속은 자동, 핸들·드리프트·아이템만 받는다.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var FL = K.FL, angDiff = K.angDiff, clamp = K.clamp;
  K.emit = function (ev, a, b, c) { if (K.onEvent) K.onEvent(ev, a, b, c); };

  // 캐릭터 + 몸체 + 바퀴 → 능력치 네 개(1~6)
  K.kartStats = function (ci, bi, wi) {
    var c = K.CHARS[ci], b = K.BODIES[bi], w = K.WHEELS[wi], s = [];
    for (var i = 0; i < 4; i++) s[i] = clamp(c.st[i] + b.d[i] + w.d[i], 1, 6);
    return s;
  };
  K.newKart = function (race, idx, cfg) {
    var s = K.kartStats(cfg.ch, cfg.body, cfg.wheel), th = K.THEMES[race.track.def.theme];
    var k = {
      idx: idx, human: !!cfg.human, auto: !cfg.human, ch: cfg.ch, body: cfg.body, wheel: cfg.wheel, name: K.CHARS[cfg.ch].name, stats: s,
      st: { vmax: race.V * (0.94 + 0.02 * s[0]), acc: 7.5 + 1.9 * s[1], turn: 1.5 + 0.1 * s[2], grip: 7 + 0.9 * s[2], w: 0.6 + 0.2 * s[3], off: clamp(th.off + K.WHEELS[cfg.wheel].off, 0.4, 0.9) },
      x: 0, y: 0, z: 0, vy: 0, air: false, h: 0, vd: 0, sp: 0, steer: 0, seg: 0, br: -1, bseg: 0, lat: 0, s: 0, ps: 0, lap: -1, prog: 0, rank: idx + 1,
      drift: 0, dc: 0, dstage: 0, boost: 0, bkind: 0, slipT: 0, spin: 0, spinA: 0, inv: 0, shield: 0, slow: 0, wings: 0, pepper: 0, fall: 0, padCd: 0, hop: 0,
      item: null, itemN: 0, roul: 0, fin: false, ftime: 0, place: 0, stuck: 0, wrong: 0, off: false, aiMul: cfg.skill || 1, base: cfg.skill || 1,
      in: { steer: 0, drift: false, item: false }, ai: K.newAI ? K.newAI(race, cfg) : {}, gy: 0, tx: 0, tz: 1, nx: 1, nz: 0, fl: 0, slope: 0, airT: 0, pts: 0, rampT: 0
    };
    return k;
  };
  K.placeKart = function (race, k, pos, ang) {
    k.x = pos.x; k.z = pos.z; k.seg = pos.i; k.br = -1; k.h = k.vd = ang; k.sp = 0;
    K.locate(race.track, k); k.y = k.gy; k.ps = k.s; k.vy = 0; k.air = false;
  };
  K.boost = function (k, dur, kind) { if (dur > k.boost) k.boost = dur; k.bkind = kind; K.emit('boost', k, kind); };
  // 맞았을 때: 빙글 돌고 다시 달린다. 막았으면 false.
  K.hitKart = function (race, k, cause) {
    if (k.fall > 0 || k.inv > 0 || k.wings > 0 || k.pepper > 0) return false;
    if (k.shield > 0) { k.shield = 0; k.inv = 0.8; K.emit('pop', k); return false; }
    k.spin = 1.1; k.inv = 2.4; k.drift = 0; k.dc = 0; k.dstage = 0; k.boost = 0;
    race.stats.hits++; K.emit('hit', k, cause);
    return true;
  };
  K.respawn = function (race, k) {
    var P = race.track.main, i = k.seg % P.n;
    k.br = -1; k.x = P.x[i]; k.z = P.z[i]; k.h = k.vd = P.ang[i]; k.sp = 0; k.fall = 0; k.spin = 0;
    K.locate(race.track, k);
    k.y = k.gy + 2.2; k.vy = 0; k.air = true; k.inv = 2; k.drift = 0; k.dc = 0; k.dstage = 0; k.boost = 0; k.stuck = 0; k.wrong = 0; k.ps = k.s;
    race.stats.resp++; K.emit('respawn', k);
  };

  var tmp = {};
  K.stepKart = function (race, k, dt) {
    var T = race.track, st = k.st, inp = k.in, run = race.phase !== 'count';
    if (k.fall > 0) { k.fall -= dt; k.y -= 15 * dt; k.spinA += dt * 7; if (k.fall <= 0) K.respawn(race, k); return; }
    if (k.boost > 0) k.boost -= dt;
    if (k.inv > 0) k.inv -= dt;
    if (k.slow > 0) k.slow -= dt;
    if (k.pepper > 0) k.pepper -= dt;
    if (k.shield > 0) k.shield -= dt;
    if (k.padCd > 0) k.padCd -= dt;
    if (k.hop > 0) k.hop -= dt;
    if (k.wings > 0) { k.wings -= dt; if (k.wings <= 0) { k.inv = 1; K.emit('wingsEnd', k); } }
    var spun = k.spin > 0;
    if (spun) { k.spin -= dt; k.spinA += dt * 12; } else k.spinA = 0;
    var steerIn = (spun || !run) ? 0 : inp.steer, driftIn = inp.drift && !spun && run;
    if (k.wings > 0) { steerIn = K.aiSteer(race, k, 0, -1); driftIn = false; }
    k.steer += (steerIn - k.steer) * Math.min(1, dt * 10);

    // 드리프트: 누르고 있으면 게이지가 차고, 놓으면 그만큼 빨라진다.
    if (!k.drift) {
      if (driftIn && Math.abs(steerIn) > 0.3 && !k.air && k.sp > st.vmax * 0.5) { k.drift = steerIn > 0 ? 1 : -1; k.dc = 0; k.dstage = 0; k.hop = 0.2; race.stats.drifts++; K.emit('drift', k); }
    } else if (!driftIn || k.sp < st.vmax * 0.38) {
      if (!spun && k.dstage > 0 && k.sp >= st.vmax * 0.38) K.boost(k, k.dstage === 2 ? 1.45 : 0.75, k.dstage);
      k.drift = 0; k.dc = 0; k.dstage = 0;
    } else if (!k.air) {
      k.dc += dt * (0.6 + 0.6 * Math.max(0, k.steer * k.drift)) * (k.off ? 0.4 : 1);
      var stg = k.dc > 2.0 ? 2 : k.dc > 0.9 ? 1 : 0;
      if (stg !== k.dstage) { k.dstage = stg; K.emit('dstage', k, stg); }
    }

    // 방향
    var tr = st.turn * Math.min(1, k.sp / 9), dh;
    if (k.drift) dh = k.drift * tr * (0.72 + 0.6 * k.steer * k.drift); else dh = k.steer * tr;
    if (k.air) dh *= 0.5;
    if (k.wings > 0) dh *= 1.6;
    k.h += dh * dt;
    var grip = st.grip * (k.air ? 0.3 : (k.fl & FL.ICE) && k.wings <= 0 ? 0.14 : 1);
    k.vd += angDiff(k.h - k.drift * 0.2, k.vd) * Math.min(1, grip * dt);

    // 빠르기
    var vmax = st.vmax * k.aiMul, fast = k.boost > 0 || k.pepper > 0 || k.wings > 0;
    var tgt = vmax * (k.off && !fast ? (k.dirt ? Math.max(st.off, 0.74) : st.off) : 1);
    if (k.slipT > 1) tgt *= 1.07;
    if (k.drift) tgt *= 0.97;
    if (k.pepper > 0) tgt = vmax * 1.2;
    if (k.boost > 0) tgt = Math.max(tgt, vmax * 1.3);
    if (k.wings > 0) tgt = vmax * 1.4;
    if (k.slow > 0) tgt *= 0.7;
    if (k.fin) tgt *= 0.55;
    if (!run) tgt = 0; else if (spun) tgt = vmax * 0.18;
    if (!k.air || fast) {
      if (k.sp < tgt) k.sp = Math.min(tgt, k.sp + st.acc * (fast ? 3 : 1.15 - 0.75 * k.sp / tgt) * dt);
      else k.sp = Math.max(tgt, k.sp - (spun ? 30 : k.off ? 20 : 9) * dt);
    }

    k.x += Math.sin(k.vd) * k.sp * dt; k.z += Math.cos(k.vd) * k.sp * dt;
    var pbr = k.br;
    K.locate(T, k);
    if (k.br >= 0 && pbr < 0) { race.stats.branch++; K.emit('branch', k); }

    // 길가: 담에 닿으면 밀려나고, 낭떠러지면 떨어진다.
    var lim = k.hwc + k.mgc, al = Math.abs(k.lat);
    if (T.edge === 'fall' && !(k.fl & FL.RAIL) && k.wings <= 0) {
      if (al > lim + 0.5 && k.y <= k.gy + 0.4) { k.fall = 0.9; k.drift = 0; k.boost = 0; race.stats.falls++; if (race.fallLog) race.fallLog.push((k.s / T.len).toFixed(2) + (k.br >= 0 ? 'b' : '') + (k.air ? 'a' : '') + (k.lat > 0 ? '+' : '-')); K.emit('fall', k); return; }
    } else if (al > lim - 0.4) {
      var sg = k.lat > 0 ? 1 : -1, over = al - (lim - 0.4);
      k.x -= k.nx * sg * over; k.z -= k.nz * sg * over; k.lat = sg * (lim - 0.4);
      var out = (Math.sin(k.vd) * k.nx + Math.cos(k.vd) * k.nz) * sg;
      if (out > 0) {
        var tang = Math.atan2(k.tx, k.tz);
        k.vd += angDiff(tang, k.vd) * Math.min(1, 8 * dt + out * 0.4); k.h += angDiff(tang, k.h) * Math.min(1, 4 * dt + out * 0.15);
        k.sp *= 1 - Math.min(0.6, out) * Math.min(1, dt * 5);
        if (out > 0.35 && k.padCd <= 0) { K.emit('bump', k, out); k.padCd = 0.3; if (k.drift) { k.drift = 0; k.dc = 0; k.dstage = 0; } }
      }
    }
    k.off = (al > k.hwc + 0.2 || k.dirt) && !k.air;

    // 높이: 땅을 따라가다가, 땅이 뚝 꺼지면(점프대 끝) 뜬다.
    var G = 27 * T.grav, P = k.pth, nb = P.closed ? (k.pi + 1) % P.n : k.pi + 1;
    k.slope = (P.y[nb] - P.y[k.pi]) / P.sl[k.pi];
    if (k.wings > 0) { k.y += (k.gy + 1.4 - k.y) * Math.min(1, dt * 6); k.vy = 0; k.air = false; }
    else if (k.air) {
      k.vy -= G * dt; k.y += k.vy * dt; k.airT += dt;
      if (k.y <= k.gy) { k.y = k.gy; k.air = false; if (k.airT > 0.25) K.emit('land', k, k.airT); k.vy = 0; }
    } else {
      var nv = (k.gy - k.y) / dt;
      if (nv >= k.vy - G * dt * 1.5 - 0.5) { k.y = k.gy; k.vy = clamp(nv, -30, 12); }
      else {
        var vy2 = k.vy - G * dt, y2 = k.y + vy2 * dt;
        if (y2 - k.gy < 0.15) { k.y = k.gy; k.vy = vy2; } // 살짝 뜬 정도는 그냥 땅에 붙인다
        else { k.air = true; k.airT = 0; k.vy = vy2; k.y = y2; if (k.rampT > 0) { race.stats.jumps++; K.emit('jump', k); } }
      }
    }
    if (k.rampT > 0) k.rampT -= dt;

    // 씽씽 발판·점프대
    if (k.padCd <= 0 && !k.air) {
      if ((k.fl & FL.RAMP) && k.br < 0) { K.boost(k, 0.6, 3); k.padCd = 1; k.rampT = 0.6; }
      else for (var i = 0; i < T.pads.length; i++) {
        var p = T.pads[i], on = p.br === undefined ? (k.br < 0 && (k.seg === p.i || k.seg === (p.i + 1) % T.n)) : (k.br === p.br && (k.bseg === p.i || k.bseg === p.i + 1));
        if (on && Math.abs(k.lat - p.lat) < 2) { K.boost(k, 0.9, 3); k.padCd = 0.7; break; }
      }
    }

    // 바퀴 수
    var L = T.len, ds = k.s - k.ps;
    if (ds < -L / 2) { k.lap++; if (!k.fin) K.emit('lap', k, k.lap); } else if (ds > L / 2) k.lap--;
    k.ps = k.s; k.prog = k.lap * L + k.s;
    if (!k.fin && k.lap >= race.laps) { k.fin = true; k.ftime = race.time; k.auto = true; k.place = race.order.push(k); k.item = null; k.roul = 0; K.emit('finish', k, k.place); }
    var fw = Math.sin(k.vd) * k.tx + Math.cos(k.vd) * k.tz;
    if (fw < -0.35 && k.sp > 3 && !spun) k.wrong += dt; else k.wrong = Math.max(0, k.wrong - dt * 2);
  };
})();
