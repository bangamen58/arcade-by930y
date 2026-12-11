// 동물 대전 — 게임 규칙(이동·탄·필살기·모드). 화면(DOM)을 쓰지 않는다.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  var T = A.TILE;
  var CRATE_HP = 1800, GEM_GOAL = 10, GEM_HOLD = 15, GEM_TIME = 170, FOG_START = 25, FOG_END = 165;

  function solidM(W, tx, ty) { // 걸어서 못 지나가는 칸
    if (tx < 0 || ty < 0 || tx >= W.map.w || ty >= W.map.h) return true;
    var i = ty * W.map.w + tx, t = W.map.t[i];
    return t === 1 || t === 3 || W.crate[i] > 0;
  }
  function solidB(W, tx, ty) { // 탄이 못 지나가는 칸
    if (tx < 0 || ty < 0 || tx >= W.map.w || ty >= W.map.h) return true;
    var i = ty * W.map.w + tx;
    return W.map.t[i] === 1 || W.crate[i] > 0;
  }
  A.solidM = solidM;
  A.solidB = solidB;

  // 두 점 사이에 탄을 막는 것이 없는가. cut 만큼 끝을 줄여서 본다(상자를 겨눌 때).
  A.los = function (W, x0, y0, x1, y1, cut) {
    var dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) - (cut || 0);
    if (d <= 0) return true;
    var n = Math.ceil(d / 12), l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    for (var i = 1; i <= n; i++) {
      var s = d * i / n;
      if (solidB(W, Math.floor((x0 + dx * s) / T), Math.floor((y0 + dy * s) / T))) return false;
    }
    return true;
  };

  // viewer 가 target 을 볼 수 있는가(풀숲·숨바꼭질).
  A.sees = function (W, viewer, target) {
    if (!target.alive) return false;
    if (target.reveal > 0) return true;
    var d = Math.hypot(viewer.x - target.x, viewer.y - target.y);
    if (target.invis > 0) return d < 1.6 * T;
    if (target.inBush) return d < 2.3 * T;
    return true;
  };

  function ev(W, k, x, y, o) { o = o || {}; o.k = k; o.x = x; o.y = y; W.events.push(o); }

  function nearestOpen(W, tx, ty) {
    for (var r = 0; r < 8; r++)
      for (var y = ty - r; y <= ty + r; y++)
        for (var x = tx - r; x <= tx + r; x++)
          if (!solidM(W, x, y) && W.map.t[y * W.map.w + x] === 0) return { x: (x + 0.5) * T, y: (y + 0.5) * T };
    return { x: (tx + 0.5) * T, y: (ty + 0.5) * T };
  }

  function mk(W, ch, lv, team, pos, name, isP) {
    var m = A.levelMul(lv), hp = Math.round(ch.hp * m);
    var f = {
      id: W.fighters.length, ch: ch, lv: lv, team: team, x: pos.x, y: pos.y, sx: pos.x, sy: pos.y, r: 17,
      name: name, isPlayer: !!isP, maxHp: hp, hp: hp, lvMul: m, cubes: 0, speed: ch.speed * T,
      ammo: 3, fireCd: 0, queue: [], sup: 0, ang: Math.atan2(W.cy - pos.y, W.cx - pos.x),
      mx: 0, my: 0, vx: 0, vy: 0, alive: true, respawn: 0, inBush: false, reveal: 0, invis: 0, shield: 0,
      slow: 0, inv: 0, dash: null, lastHurt: -9, lastAct: -9, flash: 0, kills: 0, gems: 0, rank: 0, walk: 0,
      wantFire: null, wantSuper: null, ai: isP ? null : A.newAi()
    };
    W.fighters.push(f);
    return f;
  }
  function dmgMul(f) { return f.lvMul * (1 + 0.06 * f.cubes) * (f.dmgK || 1); } // dmgK: 모험 상대만 살살

  // o: { mode, map(번호), char(캐릭터), level, trophies, noPlayer }
  A.newWorld = function (o) {
    var map = A.buildMap(A.MAPS[o.map]);
    var n = map.w * map.h, i;
    var W = {
      mode: o.mode, map: map, mapIndex: o.map, crate: new Float32Array(n), crates: map.crates.slice(),
      t: 0, state: 'count', countT: 3.3, fighters: [], bullets: [], cubes: [], gems: [], events: [],
      navVer: 0, diff: A.difficulty(o.trophies || 0), player: null, ending: -1, result: null,
      teamGems: [0, 0], holdTeam: -1, holdT: 0, gemT: 2, cx: map.w * T / 2, cy: map.h * T / 2,
      fogR: 1e9, fogR0: map.w * T * 0.74, bases: null
    };
    for (i = 0; i < W.crates.length; i++) W.crate[W.crates[i]] = CRATE_HP;
    var names = A.BOT_NAMES.slice().sort(function () { return Math.random() - 0.5; });
    var botLv = function () { return Math.max(1, Math.min(A.MAX_LEVEL, 1 + Math.floor(W.diff * 5 + Math.random() * 1.5))); };
    var botCh = function () { return A.CHARS[Math.floor(Math.random() * A.CHARS.length)]; };
    var pch = o.char || A.CHARS[0], k, f;
    // 둘이 할 때 친구 캐릭터: 친구 기기에서 온 조작(f.inp)으로 움직인다. 연결이 끊기면 remote 를 꺼서 컴퓨터가 이어받는다.
    var mkGuest = function (pos, team) {
      var g = mk(W, o.mp.char, o.mp.level, team, pos, o.mp.name, false);
      g.remote = true; g.inp = { mx: 0, my: 0, fire: null, sup: null };
      return g;
    };
    if (o.mode === 'adv') { // 모험: 우리 팀(나 + 도우미) 대 상대 팀(대장 포함). 다시 나오지 않는다.
      W.bases = [{ x: W.cx, y: (map.h - 3.5) * T }, { x: W.cx, y: 3.5 * T }];
      W.adv = o.adv;
      var al = o.adv.allies || [], fo = o.adv.foes || [];
      for (k = 0; k <= al.length; k++) {
        var pa = nearestOpen(W, Math.floor(W.cx / T + (k === 0 ? 0 : k % 2 ? -2 : 2)), Math.floor(W.bases[0].y / T));
        if (k === 0) W.player = mk(W, pch, o.level || 1, 0, pa, '나', true);
        else mk(W, A.charById(al[k - 1].id), al[k - 1].lv, 0, pa, names[k], false);
      }
      for (k = 0; k < fo.length; k++) {
        var fd = fo[k], col = fo.length === 1 ? 0 : (k - (fo.length - 1) / 2) * 3;
        var pf = nearestOpen(W, Math.floor(W.cx / T + col), Math.floor(W.bases[1].y / T + (fd.boss ? 0 : (k % 2) * 2)));
        f = mk(W, A.charById(fd.id), fd.lv, 1, pf, fd.name || names[6 + k], false);
        f.dmgK = o.adv.dmgK || 0.6;
        if (fd.boss) { // 대장: 크고 튼튼하다
          f.boss = true; f.big = 1.45; f.dmgK = 0.6; f.speed *= 0.8; f.r = 21; f.maxHp = f.hp = Math.round(f.maxHp * fd.boss);
          f.hatE = fd.hat || '';
        }
      }
      return W;
    }
    if (o.mode === 'survival') {
      var slots = [];
      for (k = 0; k < 10; k++) slots.push(k);
      slots.sort(function () { return Math.random() - 0.5; });
      var rot = Math.random() * 6.28;
      for (k = 0; k < 10; k++) {
        var a = rot + slots[k] / 10 * Math.PI * 2;
        var pos = nearestOpen(W, Math.floor(map.w / 2 + Math.cos(a) * map.w * 0.4), Math.floor(map.h / 2 + Math.sin(a) * map.h * 0.4));
        if (k === 0 && !o.noPlayer) W.player = mk(W, pch, o.level || 1, 0, pos, '나', true);
        else if (k === 1 && o.mp) W.guest = mkGuest(pos, 1);
        else mk(W, botCh(), botLv(), k, pos, names[k], false);
      }
    } else {
      W.bases = [{ x: W.cx, y: (map.h - 3.5) * T }, { x: W.cx, y: 3.5 * T }]; // 우리 팀(0)은 아래쪽
      for (k = 0; k < 6; k++) {
        var team = k < 3 ? 0 : 1, b = W.bases[team];
        var p2 = nearestOpen(W, Math.floor(b.x / T + ((k % 3) - 1) * 2), Math.floor(b.y / T));
        if (k === 0 && !o.noPlayer) W.player = mk(W, pch, o.level || 1, 0, p2, '나', true);
        else if (o.mp && k === (o.mp.same ? 1 : 3)) W.guest = mkGuest(p2, team);
        else mk(W, botCh(), botLv(), team, p2, names[k], false);
      }
    }
    if (W.guest) W.humans = [W.player, W.guest];
    return W;
  };

  // ---- 이동과 벽 ----
  function pushOut(W, f) {
    var r = f.r, x0 = Math.floor((f.x - r) / T), x1 = Math.floor((f.x + r) / T);
    var y0 = Math.floor((f.y - r) / T), y1 = Math.floor((f.y + r) / T);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
      if (!solidM(W, tx, ty)) continue;
      var L = tx * T, U = ty * T;
      var px = Math.max(L, Math.min(f.x, L + T)), py = Math.max(U, Math.min(f.y, U + T));
      var dx = f.x - px, dy = f.y - py, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) { var d = Math.sqrt(d2); f.x += dx / d * (r - d); f.y += dy / d * (r - d); }
      else { // 칸 안에 들어가 버렸으면 가장 가까운 변으로 밀어낸다
        var a = f.x - L, b = L + T - f.x, c = f.y - U, e = U + T - f.y, m = Math.min(a, b, c, e);
        if (m === a) f.x = L - r; else if (m === b) f.x = L + T + r; else if (m === c) f.y = U - r; else f.y = U + T + r;
      }
    }
  }
  function moveF(W, f, dx, dy) {
    var n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
    for (var i = 0; i < n; i++) { f.x += dx / n; f.y += dy / n; pushOut(W, f); }
  }

  // ---- 공격 ----
  function spawnShot(W, f, ang) {
    var a = f.ch.atk, n = a.n || 1, sp = a.spread || 0;
    for (var i = 0; i < n; i++) {
      var g = ang + (n > 1 ? (i - (n - 1) / 2) * sp / (n - 1) : 0);
      W.bullets.push({
        x: f.x + Math.cos(g) * f.r, y: f.y + Math.sin(g) * f.r, vx: Math.cos(g) * a.speed * T, vy: Math.sin(g) * a.speed * T,
        r: a.r, dmg: a.dmg * dmgMul(f), life: a.range / a.speed, owner: f, team: f.team,
        bounce: a.bounce || 0, pierce: !!a.pierce, hit: null, icon: a.icon, slow: 0, charge: true
      });
    }
    ev(W, 'shoot', f.x, f.y, { who: f });
  }
  function tryFire(W, f, ang) {
    if (f.ammo < 1 || f.fireCd > 0 || f.dash) { if (f.isPlayer && f.ammo < 1) ev(W, 'empty', f.x, f.y); return false; }
    f.ammo -= 1; f.fireCd = 0.32; f.ang = ang; f.reveal = Math.max(f.reveal, 0.8); f.lastAct = W.t;
    var b = f.ch.atk.burst || 1;
    for (var i = 0; i < b; i++) f.queue.push({ t: i * (f.ch.atk.gap || 0), ang: ang });
    return true;
  }

  function hurt(W, f, dmg, src, charge) {
    if (!f.alive || f.inv > 0) return;
    if (f.shield > 0) dmg *= 0.3;
    dmg = Math.round(dmg);
    f.hp -= dmg; f.lastHurt = W.t; f.reveal = Math.max(f.reveal, 0.6); f.flash = 0.12;
    ev(W, 'hit', f.x, f.y, { dmg: dmg, to: f, by: src });
    if (src && charge) src.sup = Math.min(1, src.sup + dmg / src.ch.supNeed);
    if (f.hp <= 0) ko(W, f, src);
  }
  function aliveCount(W) { var n = 0; for (var i = 0; i < W.fighters.length; i++) if (W.fighters[i].alive) n++; return n; }
  function drop(W, list, x, y) {
    var a = Math.random() * 6.28, v = 60 + Math.random() * 90;
    list.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0 });
  }
  function ko(W, f, src) {
    f.alive = false; f.hp = 0; f.dash = null; f.queue.length = 0;
    if (src && src !== f) src.kills++;
    ev(W, 'ko', f.x, f.y, { to: f, by: src });
    var i;
    if (W.mode !== 'gem') {
      f.rank = aliveCount(W) + 1;
      for (i = 0; i < 1 + Math.floor(f.cubes / 2); i++) drop(W, W.cubes, f.x, f.y);
    } else {
      for (i = 0; i < f.gems; i++) drop(W, W.gems, f.x, f.y);
      f.gems = 0; f.respawn = 4;
    }
  }

  function boom(W, x, y, rad, dmg, src, slow) {
    ev(W, 'boom', x, y, { rad: rad });
    for (var i = 0; i < W.fighters.length; i++) {
      var e = W.fighters[i];
      if (!e.alive || e.team === src.team) continue;
      var d = Math.hypot(e.x - x, e.y - y);
      if (d < rad + e.r) { if (slow) e.slow = Math.max(e.slow, slow); hurt(W, e, dmg, src, false); }
    }
    // 둘레의 상자도 부순다
    for (var k = W.crates.length - 1; k >= 0; k--) {
      var c = W.crates[k], cx = (c % W.map.w + 0.5) * T, cy = (Math.floor(c / W.map.w) + 0.5) * T;
      if (Math.hypot(cx - x, cy - y) < rad) hitCrate(W, c, dmg, src);
    }
  }
  function hitCrate(W, idx, dmg, src) {
    if (W.crate[idx] <= 0) return;
    W.crate[idx] -= dmg;
    var x = (idx % W.map.w + 0.5) * T, y = (Math.floor(idx / W.map.w) + 0.5) * T;
    if (W.crate[idx] <= 0) {
      W.crate[idx] = 0; W.navVer++;
      var k = W.crates.indexOf(idx); if (k >= 0) W.crates.splice(k, 1);
      W.cubes.push({ x: x, y: y, vx: 0, vy: 0, t: 0 });
      ev(W, 'crate', x, y, { broke: true, by: src || null });
    } else ev(W, 'crate', x, y, { broke: false });
  }

  function doSuper(W, f, ang, target) {
    if (f.sup < 1 || !f.alive || f.dash) return false;
    var s = f.ch.sup, i;
    f.sup = 0; f.ang = ang; f.lastAct = W.t; f.reveal = Math.max(f.reveal, 0.6);
    ev(W, 'super', f.x, f.y, { who: f, kind: s.kind });
    if (s.kind === 'dash') f.dash = { t: 0.32, ang: ang, hit: [] };
    else if (s.kind === 'shield') f.shield = s.time;
    else if (s.kind === 'stealth') { f.invis = s.time; f.reveal = 0; }
    else if (s.kind === 'quake') boom(W, f.x, f.y, s.rad * T, s.dmg * dmgMul(f), f, 2);
    else if (s.kind === 'heal') {
      for (i = 0; i < W.fighters.length; i++) {
        var e = W.fighters[i];
        if (!e.alive || e.team !== f.team || Math.hypot(e.x - f.x, e.y - f.y) > 4 * T) continue;
        var amt = Math.round(e.maxHp * (e === f ? s.pct : s.pct * 0.7));
        e.hp = Math.min(e.maxHp, e.hp + amt);
        ev(W, 'heal', e.x, e.y, { amt: amt, to: e });
      }
    } else if (s.kind === 'bomb') {
      var d = target ? Math.min(s.range * T, Math.hypot(target.x - f.x, target.y - f.y)) : s.range * T * 0.75;
      W.bullets.push({ lob: true, x: f.x, y: f.y, x0: f.x, y0: f.y, x1: f.x + Math.cos(ang) * d, y1: f.y + Math.sin(ang) * d,
        t: 0, dur: 0.6, dmg: s.dmg * dmgMul(f), rad: s.rad * T, owner: f, team: f.team, icon: '💦', r: 12 });
    } else if (s.kind === 'blizzard') {
      for (i = 0; i < s.n; i++) {
        var g = ang + i / s.n * Math.PI * 2;
        W.bullets.push({ x: f.x, y: f.y, vx: Math.cos(g) * 10 * T, vy: Math.sin(g) * 10 * T, r: 9, dmg: s.dmg * dmgMul(f),
          life: s.range / 10, owner: f, team: f.team, bounce: 0, pierce: true, hit: null, icon: '❄️', slow: 1.6, charge: false });
      }
    }
    return true;
  }

  // 가장 가까운 보이는 상대(없으면 상자)를 겨눈다. 톡 눌러 쏠 때와 컴퓨터가 쓴다.
  A.autoAim = function (W, f) {
    var a = f.ch.atk, R = a.range * T, best = null, bd = 1e9, i, d;
    for (i = 0; i < W.fighters.length; i++) {
      var e = W.fighters[i];
      if (!e.alive || e.team === f.team || !A.sees(W, f, e)) continue;
      d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (best && bd < R * 1.4) {
      var lead = bd / (a.speed * T) * 0.8, tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
      return { ang: Math.atan2(ty - f.y, tx - f.x), x: tx, y: ty };
    }
    var bc = -1; bd = R * 1.1;
    for (i = 0; i < W.crates.length; i++) {
      var c = W.crates[i], cx = (c % W.map.w + 0.5) * T, cy = (Math.floor(c / W.map.w) + 0.5) * T;
      d = Math.hypot(cx - f.x, cy - f.y);
      if (d < bd) { bd = d; bc = c; }
    }
    if (bc >= 0) {
      var x = (bc % W.map.w + 0.5) * T, y = (Math.floor(bc / W.map.w) + 0.5) * T;
      return { ang: Math.atan2(y - f.y, x - f.x), x: x, y: y };
    }
    return { ang: f.ang, none: true };
  };

  function stepFighter(W, f, dt, inp) {
    var i;
    f.fireCd -= dt; f.reveal -= dt; f.flash -= dt;
    if (f.invis > 0) f.invis -= dt;
    if (f.shield > 0) f.shield -= dt;
    if (f.slow > 0) f.slow -= dt;
    if (f.inv > 0) f.inv -= dt;
    if (f.ammo < 3) f.ammo = Math.min(3, f.ammo + dt / f.ch.reload);

    // 뜻(이동·발사·필살기)을 받는다
    if (f.remote) inp = f.inp;
    if (f.isPlayer || f.remote) {
      f.mx = inp.mx; f.my = inp.my;
      if (inp.fire) tryFire(W, f, inp.fire.auto ? A.autoAim(W, f).ang : inp.fire.ang);
      if (inp.sup && f.sup >= 1) {
        if (inp.sup.auto) { var aa = A.autoAim(W, f); doSuper(W, f, aa.ang, aa.none ? null : aa); }
        else doSuper(W, f, inp.sup.ang, null);
      } else if (inp.sup && f.isPlayer) ev(W, 'empty', f.x, f.y);
      if (f.remote) { inp.fire = null; inp.sup = null; }
    } else {
      A.botThink(W, f, dt);
      if (f.wantFire !== null) tryFire(W, f, f.wantFire);
      if (f.wantSuper) doSuper(W, f, f.wantSuper.ang, f.wantSuper.target);
    }

    // 이동
    var ox = f.x, oy = f.y;
    if (f.dash) {
      var v = 16 * T;
      moveF(W, f, Math.cos(f.dash.ang) * v * dt, Math.sin(f.dash.ang) * v * dt);
      for (i = 0; i < W.fighters.length; i++) {
        var e = W.fighters[i];
        if (!e.alive || e.team === f.team || f.dash.hit.indexOf(e) >= 0) continue;
        if (Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r + 8) { f.dash.hit.push(e); hurt(W, e, f.ch.sup.dmg * dmgMul(f), f, false); }
      }
      f.dash.t -= dt;
      if (f.dash.t <= 0) f.dash = null;
    } else {
      var l = Math.hypot(f.mx, f.my);
      if (l > 1) { f.mx /= l; f.my /= l; l = 1; }
      if (l > 0.05) {
        var sp = f.speed * (f.slow > 0 ? 0.55 : 1) * (f.invis > 0 ? 1.3 : 1);
        moveF(W, f, f.mx * sp * dt, f.my * sp * dt);
        f.walk += dt * 10;
        if (f.fireCd <= 0) f.ang = Math.atan2(f.my, f.mx);
      }
    }
    f.vx = (f.x - ox) / dt; f.vy = (f.y - oy) / dt;
    f.inBush = W.map.t[Math.floor(f.y / T) * W.map.w + Math.floor(f.x / T)] === 2;

    // 연속 발사 대기 줄
    for (i = f.queue.length - 1; i >= 0; i--) {
      f.queue[i].t -= dt;
      if (f.queue[i].t <= 0) { spawnShot(W, f, f.queue[i].ang); f.queue.splice(i, 1); }
    }

    // 안개(서바이벌)와 쉬면 회복
    var inFog = Math.hypot(f.x - W.cx, f.y - W.cy) > W.fogR;
    if (inFog) {
      f.hp -= (300 + W.t * 4) * dt; f.lastHurt = W.t; f.fogged = true;
      if (f.hp <= 0) ko(W, f, null);
    } else {
      f.fogged = false;
      if (W.t - f.lastHurt > 3.5 && W.t - f.lastAct > 3.5 && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.13 * dt);
    }
    if (!f.alive) return;

    // 줍기
    for (i = W.cubes.length - 1; i >= 0; i--) {
      var c = W.cubes[i];
      if (c.t > 0.35 && Math.hypot(c.x - f.x, c.y - f.y) < f.r + 14) {
        W.cubes.splice(i, 1); f.cubes++; f.maxHp += 300; f.hp += 300;
        ev(W, 'cube', f.x, f.y, { who: f });
      }
    }
    for (i = W.gems.length - 1; i >= 0; i--) {
      var g = W.gems[i];
      if (g.t > 0.45 && Math.hypot(g.x - f.x, g.y - f.y) < f.r + 14) {
        W.gems.splice(i, 1); f.gems++;
        ev(W, 'gem', f.x, f.y, { who: f });
      }
    }
  }

  function stepBullets(W, dt) {
    for (var i = W.bullets.length - 1; i >= 0; i--) {
      var b = W.bullets[i], dead = false, k;
      if (b.lob) {
        b.t += dt;
        var p = Math.min(1, b.t / b.dur);
        b.x = b.x0 + (b.x1 - b.x0) * p; b.y = b.y0 + (b.y1 - b.y0) * p; b.h = Math.sin(p * Math.PI) * 70;
        if (p >= 1) { boom(W, b.x, b.y, b.rad, b.dmg, b.owner, 0); dead = true; }
      } else {
        b.life -= dt;
        var nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
        var tx = Math.floor(nx / T), ty = Math.floor(b.y / T);
        if (solidB(W, tx, ty)) {
          if (W.crate[ty * W.map.w + tx] > 0) { hitCrate(W, ty * W.map.w + tx, b.dmg, b.owner); dead = true; }
          else if (b.bounce > 0) { b.bounce--; b.vx = -b.vx; nx = b.x; ev(W, 'bounce', b.x, b.y); }
          else dead = true;
        }
        if (!dead) {
          tx = Math.floor(nx / T); ty = Math.floor(ny / T);
          if (solidB(W, tx, ty)) {
            if (W.crate[ty * W.map.w + tx] > 0) { hitCrate(W, ty * W.map.w + tx, b.dmg, b.owner); dead = true; }
            else if (b.bounce > 0) { b.bounce--; b.vy = -b.vy; ny = b.y; ev(W, 'bounce', b.x, b.y); }
            else dead = true;
          }
        }
        b.x = nx; b.y = ny;
        if (!dead) for (k = 0; k < W.fighters.length; k++) {
          var e = W.fighters[k];
          if (!e.alive || e.team === b.team) continue;
          if (b.hit && b.hit.indexOf(e) >= 0) continue;
          if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
            if (b.slow) e.slow = Math.max(e.slow, b.slow);
            hurt(W, e, b.dmg, b.owner, b.charge);
            if (b.pierce) (b.hit || (b.hit = [])).push(e); else { dead = true; break; }
          }
        }
        if (b.life <= 0) dead = true;
        if (dead) ev(W, 'puff', b.x, b.y);
      }
      if (dead) W.bullets.splice(i, 1);
    }
  }

  function stepLoose(W, list, dt) { // 바닥에 떨어진 큐브·보석이 살짝 미끄러진다
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      c.t += dt;
      if (c.vx || c.vy) {
        var nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
        if (solidM(W, Math.floor(nx / T), Math.floor(ny / T))) { c.vx = c.vy = 0; }
        else { c.x = nx; c.y = ny; c.vx *= 0.9; c.vy *= 0.9; if (Math.abs(c.vx) + Math.abs(c.vy) < 4) c.vx = c.vy = 0; }
      }
    }
  }

  function finish(W, res) {
    if (W.ending >= 0) return;
    W.ending = 1.8; res.mode = W.mode;
    res.kills = W.player ? W.player.kills : 0;
    W.result = res;
    ev(W, 'end', W.cx, W.cy, { res: res });
  }

  function stepMode(W, dt) {
    var i, f;
    if (W.mode === 'adv') {
      var foes = 0;
      for (i = 0; i < W.fighters.length; i++) if (W.fighters[i].alive && W.fighters[i].team === 1) foes++;
      W.foesLeft = foes;
      if (W.player && !W.player.alive) finish(W, { win: false, team: 1 });
      else if (foes === 0) finish(W, { win: true, team: 0, hp: W.player ? W.player.hp / W.player.maxHp : 0, time: W.t });
      return;
    }
    if (W.mode === 'survival') {
      var p = Math.max(0, Math.min(1, (W.t - FOG_START) / (FOG_END - FOG_START)));
      W.fogR = W.fogR0 * (1 - p);
      var n = aliveCount(W);
      var out = W.player && !W.player.alive;
      if (out && W.humans && W.humans[1].alive && n > 1) out = false; // 둘이 할 때는 친구가 남아 있으면 계속
      if (out) finish(W, { rank: W.player.rank, win: false });
      else if (n <= 1) {
        var w = null;
        for (i = 0; i < W.fighters.length; i++) { f = W.fighters[i]; if (f.alive || f.rank === 1) w = f; }
        if (w && w.alive) w.rank = 1;
        finish(W, { rank: W.player ? 1 : 0, win: !!W.player, winner: w });
      }
      return;
    }
    // 보석 모으기
    W.gemT -= dt;
    if (W.gemT <= 0) {
      W.gemT = 5.5;
      if (W.gems.length < 9) { drop(W, W.gems, W.cx, W.cy); ev(W, 'gemspawn', W.cx, W.cy); }
    }
    W.teamGems[0] = W.teamGems[1] = 0;
    for (i = 0; i < W.fighters.length; i++) {
      f = W.fighters[i];
      if (f.alive) W.teamGems[f.team] += f.gems;
      else {
        f.respawn -= dt;
        if (f.respawn <= 0) {
          f.alive = true; f.x = f.sx; f.y = f.sy; f.hp = f.maxHp; f.ammo = 3; f.inv = 2; f.slow = 0; f.shield = 0; f.invis = 0;
          f.lastHurt = W.t - 9;
          ev(W, 'respawn', f.x, f.y, { who: f });
        }
      }
    }
    var a = W.teamGems[0], b = W.teamGems[1];
    var lead = a >= GEM_GOAL && a > b ? 0 : b >= GEM_GOAL && b > a ? 1 : -1;
    if (lead < 0) W.holdTeam = -1;
    else {
      if (W.holdTeam !== lead) { W.holdTeam = lead; W.holdT = GEM_HOLD; ev(W, 'hold', W.cx, W.cy, { team: lead }); }
      W.holdT -= dt;
      if (W.holdT <= 0) finish(W, { win: lead === 0, draw: false, team: lead });
    }
    W.timeLeft = Math.max(0, GEM_TIME - W.t);
    if (W.t >= GEM_TIME) finish(W, { win: a > b, draw: a === b, team: a > b ? 0 : a < b ? 1 : -1 });
  }

  // inp: { mx, my, fire: null|{ang}|{auto}, sup: null|{ang}|{auto} } — 내가 조종하는 캐릭터용.
  A.step = function (W, dt, inp) {
    if (W.state === 'over') return;
    if (W.state === 'count') { W.countT -= dt; if (W.countT <= 0) W.state = 'play'; return; }
    W.t += dt;
    inp = inp || { mx: 0, my: 0 };
    for (var i = 0; i < W.fighters.length; i++) if (W.fighters[i].alive) stepFighter(W, W.fighters[i], dt, inp);
    stepBullets(W, dt);
    stepLoose(W, W.cubes, dt);
    stepLoose(W, W.gems, dt);
    stepMode(W, dt);
    if (W.ending >= 0) { W.ending -= dt; if (W.ending <= 0) W.state = 'over'; }
  };
  A.aliveCount = aliveCount;
  A.moveF = moveF;
})();
