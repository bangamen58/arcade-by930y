// 동물 대전 — 컴퓨터 상대. 길 찾기, 조준, 물러나기, 상자 깨기, 풀숲 쓰기.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  var T = A.TILE;
  var queue = new Int32Array(34 * 34 + 8);

  A.newAi = function () {
    return {
      think: Math.random() * 0.3, mode: 'path', gx: 0, gy: 0, gtx: -1, gty: -1, field: null, fieldVer: -1, fieldAge: 9,
      strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 0, shootCd: 0.4 + Math.random() * 0.8, stuckT: 0, jit: 0, jx: 0, jy: 0,
      wanderT: 0, holdGoal: 0, target: null, crate: -1, px: 0, py: 0
    };
  };

  function setGoal(ai, x, y) { ai.gx = x; ai.gy = y; ai.mode = 'path'; }

  // 목표 칸에서 거꾸로 퍼지는 거리 지도. 이것을 따라 내려가면 벽을 돌아서 간다.
  function buildField(W, ai, tx, ty) {
    var w = W.map.w, h = W.map.h, n = w * h;
    if (!ai.field) ai.field = new Int16Array(n);
    var F = ai.field, head = 0, tail = 0;
    F.fill(-1);
    tx = Math.max(0, Math.min(w - 1, tx)); ty = Math.max(0, Math.min(h - 1, ty));
    F[ty * w + tx] = 0; queue[tail++] = ty * w + tx;
    while (head < tail) {
      var p = queue[head++], px = p % w, py = (p - px) / w, d = F[p] + 1;
      if (px > 0 && F[p - 1] < 0 && !A.solidM(W, px - 1, py)) { F[p - 1] = d; queue[tail++] = p - 1; }
      if (px < w - 1 && F[p + 1] < 0 && !A.solidM(W, px + 1, py)) { F[p + 1] = d; queue[tail++] = p + 1; }
      if (py > 0 && F[p - w] < 0 && !A.solidM(W, px, py - 1)) { F[p - w] = d; queue[tail++] = p - w; }
      if (py < h - 1 && F[p + w] < 0 && !A.solidM(W, px, py + 1)) { F[p + w] = d; queue[tail++] = p + w; }
    }
    ai.gtx = tx; ai.gty = ty; ai.fieldVer = W.navVer; ai.fieldAge = 0;
  }

  function nearestEnemy(W, f) {
    var best = null, bd = 10.5 * T;
    for (var i = 0; i < W.fighters.length; i++) {
      var e = W.fighters[i];
      if (!e.alive || e.team === f.team || !A.sees(W, f, e)) continue;
      var d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function nearest(list, f, max) {
    var best = null, bd = max;
    for (var i = 0; i < list.length; i++) {
      var d = Math.hypot(list[i].x - f.x, list[i].y - f.y);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return best;
  }
  function nearestCrate(W, f, max) {
    var best = -1, bd = max;
    for (var i = 0; i < W.crates.length; i++) {
      var c = W.crates[i], x = (c % W.map.w + 0.5) * T, y = (Math.floor(c / W.map.w) + 0.5) * T;
      if (Math.hypot(x - W.cx, y - W.cy) > W.fogR - T) continue;
      var d = Math.hypot(x - f.x, y - f.y);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  function crateXY(W, c) { return { x: (c % W.map.w + 0.5) * T, y: (Math.floor(c / W.map.w) + 0.5) * T }; }

  // 상대에게서 멀어지는 자리. 풀숲이면 더 좋다.
  function fleeGoal(W, f, ai, en) {
    var best = null, bs = -1e9;
    for (var k = 0; k < 12; k++) {
      var a = k / 12 * 6.283, x = f.x + Math.cos(a) * 5 * T, y = f.y + Math.sin(a) * 5 * T;
      var tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (A.solidM(W, tx, ty)) continue;
      if (Math.hypot(x - W.cx, y - W.cy) > W.fogR - 1.5 * T) continue;
      var s = Math.hypot(x - en.x, y - en.y) + (W.map.t[ty * W.map.w + tx] === 2 ? 2.5 * T : 0) + Math.random() * T;
      if (s > bs) { bs = s; best = { x: x, y: y }; }
    }
    if (best) setGoal(ai, best.x, best.y); else setGoal(ai, W.cx, W.cy);
    ai.holdGoal = 0.8;
  }

  function wander(W, f, ai) {
    if (ai.wanderT > 0 && Math.hypot(ai.wx - f.x, ai.wy - f.y) > T) { setGoal(ai, ai.wx, ai.wy); return; }
    var w = W.map.w, lim = Math.min(W.fogR * 0.75, w * T * 0.45);
    for (var k = 0; k < 24; k++) {
      var a = Math.random() * 6.283, r = Math.random() * lim;
      var x = W.cx + Math.cos(a) * r, y = W.cy + Math.sin(a) * r, tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (A.solidM(W, tx, ty)) continue;
      if (k < 10 && W.map.t[ty * w + tx] !== 2) continue; // 먼저 풀숲을 찾아본다
      ai.wx = (tx + 0.5) * T; ai.wy = (ty + 0.5) * T; ai.wanderT = 3 + Math.random() * 3;
      setGoal(ai, ai.wx, ai.wy);
      return;
    }
    setGoal(ai, W.cx, W.cy);
  }

  function fight(W, f, ai, en, d) {
    var a = f.ch.atk, R = a.range * T, want = R * (a.n >= 5 ? 0.5 : 0.66);
    if (d > want * 1.15 || !A.los(W, f.x, f.y, en.x, en.y)) setGoal(ai, en.x, en.y);
    else if (d < want * 0.55) ai.mode = 'away';
    else ai.mode = 'strafe';
  }

  function useSuper(W, f, ai, en, d, hp) {
    var s = f.ch.sup, k = s.kind, ang = en ? Math.atan2(en.y - f.y, en.x - f.x) : f.ang;
    var go = false, target = null;
    if (k === 'dash') {
      if (en && d < 5.5 * T && d > 1.5 * T && (hp > 0.4 || en.hp < 1200) && A.los(W, f.x, f.y, en.x, en.y)) go = true;
      else if (en && hp < 0.25) { go = true; ang += Math.PI; }
    } else if (k === 'shield') go = !!en && d < 6 * T && hp < 0.7;
    else if (k === 'bomb') { if (en && d < s.range * T) { go = true; target = { x: en.x + en.vx * 0.5, y: en.y + en.vy * 0.5 }; ang = Math.atan2(target.y - f.y, target.x - f.x); } }
    else if (k === 'stealth') go = !!en && (hp < 0.5 || d < 6 * T);
    else if (k === 'quake') go = !!en && d < 2.6 * T;
    else if (k === 'heal') go = hp < 0.5;
    else if (k === 'blizzard') go = !!en && d < 4.5 * T;
    if (go) f.wantSuper = { ang: ang, target: target };
  }

  function decide(W, f, ai) {
    var en = nearestEnemy(W, f), d = en ? Math.hypot(en.x - f.x, en.y - f.y) : 1e9;
    var hp = f.hp / f.maxHp, R = f.ch.atk.range * T;
    ai.target = en; ai.crate = -1;
    if (f.sup >= 1) useSuper(W, f, ai, en, d, hp);
    if (ai.holdGoal > 0) return;
    var cube, c;

    if (W.mode === 'adv') { // 모험: 상대를 찾아간다(대장은 물러서지 않는다)
      if (en && !f.boss && hp < 0.3 && en.hp > f.hp) { fleeGoal(W, f, ai, en); ai.holdGoal = 1.2; return; }
      if (en) { fight(W, f, ai, en, d); return; }
      cube = nearest(W.cubes, f, 5 * T);
      if (cube) { setGoal(ai, cube.x, cube.y); return; }
      var tg = null, td = 1e9;
      for (var i2 = 0; i2 < W.fighters.length; i2++) {
        var e2 = W.fighters[i2];
        if (!e2.alive || e2.team === f.team) continue;
        var d2 = Math.hypot(e2.x - f.x, e2.y - f.y);
        if (d2 < td) { td = d2; tg = e2; }
      }
      if (tg && (f.team === 0 || W.t > 3 + (f.id % 4) * 2)) { setGoal(ai, tg.x, tg.y); return; }
      wander(W, f, ai);
      return;
    }
    if (W.mode === 'survival') {
      var dc = Math.hypot(f.x - W.cx, f.y - W.cy);
      if (dc > W.fogR - 2.5 * T) { setGoal(ai, W.cx, W.cy); return; }      // 안개를 피해 안쪽으로
      if (en && hp < 0.45 && en.hp > f.hp * 0.6) { fleeGoal(W, f, ai, en); ai.holdGoal = 1.6; return; }
      if (en && (d < R * 1.05 || (hp > 0.7 && W.t > 60 + f.id * 6))) { fight(W, f, ai, en, d); return; }
      cube = nearest(W.cubes, f, 7 * T);
      if (cube) { setGoal(ai, cube.x, cube.y); return; }
      c = nearestCrate(W, f, 9 * T);
      if (c >= 0) { ai.crate = c; var p = crateXY(W, c); setGoal(ai, p.x, p.y); return; }
      wander(W, f, ai);
      return;
    }

    // 보석 모으기
    var base = W.bases[f.team];
    if (W.holdTeam === f.team && f.gems >= 2) {                            // 이기고 있으면 보석을 들고 뒤로
      if (en && d < R * 0.8 && hp > 0.5) fight(W, f, ai, en, d); else setGoal(ai, base.x, base.y);
      return;
    }
    if (en && hp < 0.3) { setGoal(ai, base.x, base.y); ai.holdGoal = 0.8; return; }
    if (en && d < R * 1.15) { fight(W, f, ai, en, d); return; }
    var gem = nearest(W.gems, f, 14 * T);
    if (gem) { setGoal(ai, gem.x, gem.y); return; }
    if (en) { fight(W, f, ai, en, d); return; }
    cube = nearest(W.cubes, f, 5 * T);
    if (cube) { setGoal(ai, cube.x, cube.y); return; }
    if (W.t < 25) { c = nearestCrate(W, f, 5 * T); if (c >= 0) { ai.crate = c; var q = crateXY(W, c); setGoal(ai, q.x, q.y); return; } }
    if (ai.wanderT <= 0 || ai.wx === undefined) {
      ai.wx = W.cx + (Math.random() - 0.5) * 5 * T; ai.wy = W.cy + (Math.random() - 0.5) * 5 * T; ai.wanderT = 2 + Math.random() * 2;
    }
    setGoal(ai, ai.wx, ai.wy);
  }

  function shoot(W, f, ai) {
    if (f.ammo < 1 || ai.shootCd > 0 || f.fireCd > 0) return;
    var a = f.ch.atk, R = a.range * T, en = ai.target, d;
    if (en && en.alive && A.sees(W, f, en)) {
      d = Math.hypot(en.x - f.x, en.y - f.y);
      if (d < R * 0.95 && A.los(W, f.x, f.y, en.x, en.y)) {
        var lead = d / (a.speed * T) * W.diff;
        var err = (Math.random() - 0.5) * 2 * (0.34 - 0.26 * W.diff);
        f.wantFire = Math.atan2(en.y + en.vy * lead - f.y, en.x + en.vx * lead - f.x) + err;
        ai.shootCd = 0.25 + (1 - W.diff) * (0.3 + Math.random() * 0.9);
        return;
      }
    }
    if (ai.crate >= 0 && W.crate[ai.crate] > 0) {
      var p = crateXY(W, ai.crate);
      d = Math.hypot(p.x - f.x, p.y - f.y);
      if (d < R * 0.9 && A.los(W, f.x, f.y, p.x, p.y, T * 0.8)) {
        f.wantFire = Math.atan2(p.y - f.y, p.x - f.x);
        ai.shootCd = 0.4 + Math.random() * 0.4;
      }
    }
  }

  function steer(W, f, ai, dt) {
    var mx = 0, my = 0, w = W.map.w, en = ai.target;
    if (ai.jit > 0) { ai.jit -= dt; mx = ai.jx; my = ai.jy; }
    else if ((ai.mode === 'strafe' || ai.mode === 'away') && en && en.alive) {
      var ex = en.x - f.x, ey = en.y - f.y, l = Math.hypot(ex, ey) || 1;
      ex /= l; ey /= l;
      if (ai.strafeT <= 0) { ai.strafe = -ai.strafe; ai.strafeT = 0.5 + Math.random() * 1.1; }
      if (ai.mode === 'away') { mx = -ex + -ey * ai.strafe * 0.6; my = -ey + ex * ai.strafe * 0.6; }
      else { mx = -ey * ai.strafe; my = ex * ai.strafe; }
    } else {
      var gtx = Math.floor(ai.gx / T), gty = Math.floor(ai.gy / T);
      if (gtx !== ai.gtx || gty !== ai.gty || ai.fieldVer !== W.navVer || ai.fieldAge > 2) buildField(W, ai, gtx, gty);
      var tx = Math.floor(f.x / T), ty = Math.floor(f.y / T), F = ai.field, here = F[ty * w + tx];
      var txp = ai.gx, typ = ai.gy;
      if (here > 0) {
        var bd = here, bx = tx, by = ty;
        for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          var nx = tx + ox, ny = ty + oy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= W.map.h) continue;
          var v = F[ny * w + nx];
          if (v < 0 || v >= bd) continue;
          if (ox && oy && (A.solidM(W, tx + ox, ty) || A.solidM(W, tx, ty + oy))) continue;
          bd = v; bx = nx; by = ny;
        }
        if (bd > 0 || A.solidM(W, bx, by)) { txp = (bx + 0.5) * T; typ = (by + 0.5) * T; }
      }
      var dx = txp - f.x, dy = typ - f.y, dl = Math.hypot(dx, dy);
      if (dl > 6) { mx = dx / dl; my = dy / dl; }
    }
    // 끼었는지 살핀다: 가려는데 거의 못 움직였으면 잠깐 다른 쪽으로 튼다.
    var moved = Math.hypot(f.x - ai.px, f.y - ai.py);
    ai.px = f.x; ai.py = f.y;
    if ((mx || my) && moved < f.speed * dt * 0.25) ai.stuckT += dt; else ai.stuckT = Math.max(0, ai.stuckT - dt * 2);
    if (ai.stuckT > 0.5) {
      var a = Math.random() * 6.283;
      ai.jit = 0.45; ai.jx = Math.cos(a); ai.jy = Math.sin(a); ai.stuckT = 0; ai.wanderT = 0; ai.fieldAge = 9; ai.holdGoal = 0;
    }
    f.mx = mx; f.my = my;
  }

  A.botThink = function (W, f, dt) {
    var ai = f.ai;
    ai.think -= dt; ai.shootCd -= dt; ai.fieldAge += dt; ai.wanderT -= dt; ai.strafeT -= dt; ai.holdGoal -= dt;
    f.wantFire = null; f.wantSuper = null;
    if (ai.think <= 0) { ai.think = 0.12 + (1 - W.diff) * 0.2 + Math.random() * 0.1; decide(W, f, ai); }
    shoot(W, f, ai);
    steer(W, f, ai, dt);
  };
})();
