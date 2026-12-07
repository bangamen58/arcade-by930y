// 별빛 용사 — 무기 14종이 어떻게 공격하는지.
(function () {
  const SW = globalThis.SW, W = SW.W, PK = SW.PK;
  const rnd = W.rnd;
  function sfx(n) { SW.hook.sfx(n); }
  const TAU = Math.PI * 2;

  const F = {}, T = {};
  // 쿨이 끝났을 때 한 번
  F.star = function (w, s, p) {
    if (w.evo) {
      const n = 1 + p.amount;
      for (let i = 0; i < n; i++) {
        const e = W.randomInView(); if (!e) { w.cd = 0.2; return; }
        const a = Math.atan2(e.y - p.y, e.x - p.x) + (rnd() - 0.5) * 0.12, v = s.spd * p.pspd;
        const q = W.shoot(PK.METEOR, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, 9, s.dmg, 1.6, s.pierce, w);
        if (q) q.boom = s.boom * p.area;
      }
      w.cd = s.cd * p.cdMul; return;
    }
    if (!W.nearest(p.x, p.y, 560, 0)) { w.cd = 0.2; return; }
    w.q = s.n + p.amount; w.qt = 0; w.cd = s.cd * p.cdMul;
  };
  T.star = function (w, s, p, dt) {
    if (w.q > 0) {
      w.qt -= dt;
      if (w.qt <= 0) {
        w.qt = 0.08; w.q--;
        const e = W.nearest(p.x, p.y, 560, 0); if (!e) { w.q = 0; return; }
        const a = Math.atan2(e.y - p.y, e.x - p.x) + (rnd() - 0.5) * 0.1, v = s.spd * p.pspd;
        W.shoot(PK.STAR, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, 7, s.dmg, 1.5, s.pierce, w);
      }
    }
  };
  // 방패 구슬: 켜져 있는 동안 몸 둘레를 돈다.
  F.orb = function (w, s, p) { if (s.perm) { w.on = 9; w.cd = 1; return; } w.on = s.dur * p.dur; w.cd = w.on + s.cd * p.cdMul; };
  T.orb = function (w, s, p, dt) {
    if (w.on <= 0) return;
    w.on -= dt; w.ang += dt * 3.3;
    const n = s.n + p.amount, R = 64 * s.area * p.area, r = 12 * (0.8 + 0.2 * s.area * p.area);
    for (let i = 0; i < n; i++) {
      const a = w.ang + i / n * TAU;
      W.hitCircle(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, r, s.dmg, w, w.hi, 0.4, 150);
    }
    if (s.perm) for (let i = 0; i < n; i++) {
      const a = -w.ang * 0.7 + i / n * TAU;
      W.hitCircle(p.x + Math.cos(a) * R * 1.75, p.y + Math.sin(a) * R * 1.75, r, s.dmg, w, w.hi, 0.4, 150);
    }
  };
  F.rainbow = function (w, s, p) {
    w.cd = s.cd;
    const q = W.shoot(PK.PATCH, p.x, p.y + 6, 0, 0, 22 * s.area * p.area, s.dmg, s.dur * p.dur, 0, w);
    if (q) { q.hue = (w.t++ % 7); q.slow = s.slow ? 0.4 : 0; q.st = rnd() * 0.15; }
  };
  F.ball = function (w, s, p) {
    const n = s.n + p.amount;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, v = s.spd * p.pspd;
      const q = W.shoot(PK.BALL, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, 11 * s.area * p.area, s.dmg, s.dur * p.dur, 0, w);
      if (q) { q.area = s.area * p.area; q.evo = !!s.burst; }
    }
    w.cd = s.cd * p.cdMul;
  };
  function novaBlast(w, s, p, r) {
    W.hitCircle(p.x, p.y, r, s.dmg, w, -1, 0, 260);
    W.vfx(0, p.x, p.y, r, 0.35, 0, w.evo ? 1 : 0);
    sfx('nova');
  }
  F.nova = function (w, s, p) {
    novaBlast(w, s, p, 105 * s.area * p.area);
    if (s.twin) { w.q = 1; w.qt = 0.4; for (let j = 0; j < W.gmN; j++) { const g = W.gm[j]; if (Math.abs(g.x - p.x) < 420 && Math.abs(g.y - p.y) < 420) g.mag = true; } }
    w.cd = s.cd * p.cdMul;
  };
  T.nova = function (w, s, p, dt) { if (w.q > 0) { w.qt -= dt; if (w.qt <= 0) { w.q = 0; novaBlast(w, s, p, 105 * s.area * p.area * 1.15); } } };
  F.boomerang = function (w, s, p) {
    if (s.perm) { w.on = 9; w.cd = 1; return; }
    const e = W.nearest(p.x, p.y, 480, 0);
    const a0 = e ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.diry, p.dirx), n = s.n + p.amount, v = s.spd * p.pspd;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i - (n - 1) / 2) * 0.45;
      const q = W.shoot(PK.BOOM, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, 13 * s.area * p.area, s.dmg, 5, 0, w);
      if (q) q.area = s.area * p.area;
    }
    w.cd = s.cd * p.cdMul;
  };
  T.boomerang = function (w, s, p, dt) {
    if (!s.perm || w.on <= 0) return;
    w.ang += dt * 2.6 * p.pspd; w.t += dt;
    const n = s.n + p.amount, R = (135 + Math.sin(w.t * 1.2) * 85) * p.area, r = 14 * s.area * p.area;
    for (let i = 0; i < n; i++) {
      const a = w.ang + i / n * TAU;
      W.hitCircle(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, r, s.dmg, w, w.hi, 0.3, 90);
    }
  };
  F.bolt = function (w, s, p) {
    const n = s.n + p.amount, mk = ++W.mkId;
    let any = false;
    for (let k = 0; k < n; k++) {
      let e = k === 0 ? W.nearest(p.x, p.y, 340, mk) : null;
      if (!e) { e = W.randomInView(); if (e && (e.mk === mk || Math.hypot(e.x - p.x, e.y - p.y) > 420)) e = W.nearest(p.x, p.y, 340, mk); }
      if (!e) break;
      any = true;
      const v = W.vfx(1, p.x, p.y, 0, 0.16, 0, w.evo ? 1 : 0);
      let x = p.x, y = p.y - 10, c = 0;
      if (v) { v.pts[0] = x; v.pts[1] = y; v.n = 1; }
      while (e && c <= s.chain) {
        e.mk = mk;
        if (v && v.n < 13) { v.pts[v.n * 2] = e.x; v.pts[v.n * 2 + 1] = e.y; v.n++; }
        x = e.x; y = e.y;
        W.hurt(e, s.dmg, w, 0, 0, 0);
        if (s.boom) W.hitCircle(x, y, s.boom * p.area, s.dmg * 0.4, w, -1, 0, 30);
        c++;
        e = W.nearest(x, y, 150, mk);
      }
    }
    if (any) sfx('bolt');
    w.cd = any ? s.cd * p.cdMul : 0.2;
  };
  F.tail = function (w, s, p) {
    const n = s.n + p.amount, v = s.spd * p.pspd, back = Math.atan2(-p.diry, -p.dirx);
    for (let d = 0; d < (s.both ? 2 : 1); d++) {
      const a0 = back + d * Math.PI;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * 0.17;
        W.shoot(PK.TAIL, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, w.evo ? 12 : 8, s.dmg, 1.5, s.pierce, w);
      }
    }
    w.cd = s.cd * p.cdMul;
  };
  F.bubble = function (w, s, p) {
    const n = s.n + p.amount;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, v = 55 * p.pspd;
      const q = W.shoot(PK.BUBBLE, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, 18 * s.area * p.area, s.dmg, s.dur * p.dur, 0, w);
      if (q) { q.area = s.area * p.area; q.a = rnd() * 6; }
    }
    w.cd = s.cd * p.cdMul;
  };
  F.rain = function (w, s, p) {
    const n = s.n + p.amount;
    for (let i = 0; i < n; i++) {
      const e = W.randomInView();
      const x = e ? e.x + (rnd() - 0.5) * 16 : p.x + (rnd() - 0.5) * 360, y = e ? e.y + (rnd() - 0.5) * 16 : p.y + (rnd() - 0.5) * 360;
      const q = W.shoot(PK.RAIN, x, y, 0, 0, 46 * s.area * p.area, s.dmg, 0.42 + i * 0.05, 0, w);
      if (q) { q.area = s.area * p.area; q.evo = !!s.burn; }
    }
    w.cd = s.cd * p.cdMul;
  };
  F.ribbon = function (w, s, p) {
    const A = s.area * p.area;
    for (let k = 0; k < Math.min(2, s.n); k++) {
      const dir = k === 0 ? p.face : -p.face;
      W.hitCircle(p.x + dir * 48 * A, p.y - 4, 44 * A, s.dmg, w, w.hi, 0.1, 320);
      W.hitCircle(p.x + dir * 112 * A, p.y - 4, 44 * A, s.dmg, w, w.hi, 0.1, 320);
      W.vfx(2, p.x, p.y - 4, 150 * A, 0.22, dir, w.flip);
    }
    w.flip = -w.flip;
    w.cd = s.cd * p.cdMul;
  };
  F.mine = function (w, s, p) {
    const n = s.n + p.amount;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = 24 + rnd() * 60;
      const q = W.shoot(PK.MINE, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0, 0, 12, s.dmg, s.dur * p.dur, 0, w);
      if (q) q.area = s.area * p.area;
    }
    w.cd = s.cd * p.cdMul;
  };
  F.beam = function (w, s, p) { w.on = s.dur * p.dur; w.cd = w.on + s.cd * p.cdMul; };
  T.beam = function (w, s, p, dt) {
    if (w.on <= 0) return;
    w.on -= dt; w.ang += dt * 2.3;
    const L = 210 * s.area * p.area;
    for (let b = 0; b < s.n; b++) {
      const a = w.ang + b / s.n * TAU, cx = Math.cos(a), cy = Math.sin(a);
      for (let d = 34; d <= L; d += 34) W.hitCircle(p.x + cx * d, p.y + cy * d, 19, s.dmg, w, w.hi, 0.25, 30);
    }
  };
  F.aura = function (w, s, p) {
    w.cd = 0.1;
    W.hitCircle(p.x, p.y, 62 * s.area * p.area, s.dmg, w, w.hi, s.cd, 25, s.slow ? 0.3 : 0);
  };

  SW.weaponsTick = function (dt) {
    const p = W.p, ws = p.weapons;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i], s = w.s;
      w.cd -= dt;
      if (w.cd <= 0) F[w.id](w, s, p);
      const t = T[w.id];
      if (t) t(w, s, p, dt);
    }
  };
})();
