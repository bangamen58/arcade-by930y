// 꼬마 왕국 — 습격 한 판의 계산(화면 없이도 돈다). 병사 길 찾기, 지키는 건물, 함정, 파괴율.
(function () {
  var V = window.V, N = V.N, G = N * 2;
  var COUNTED = { base: 1, res: 1, army: 1, def: 1 };

  // 길 찾기용 그릇(한 번만 만든다)
  var gS = new Float32Array(G * G), came = new Int32Array(G * G), stamp = new Uint32Array(G * G), closed = new Uint32Array(G * G), gen = 1;
  var heapI = new Int32Array(G * G * 4), heapF = new Float32Array(G * G * 4), hn = 0;
  function hpush(i, f) {
    var k = hn++; heapI[k] = i; heapF[k] = f;
    while (k > 0) { var p = (k - 1) >> 1; if (heapF[p] <= heapF[k]) break; var ti = heapI[p], tf = heapF[p]; heapI[p] = heapI[k]; heapF[p] = heapF[k]; heapI[k] = ti; heapF[k] = tf; k = p; }
  }
  function hpop() {
    var top = heapI[0]; hn--;
    if (hn > 0) {
      heapI[0] = heapI[hn]; heapF[0] = heapF[hn];
      var k = 0;
      for (;;) {
        var l = k * 2 + 1, r = l + 1, m = k;
        if (l < hn && heapF[l] < heapF[m]) m = l;
        if (r < hn && heapF[r] < heapF[m]) m = r;
        if (m === k) break;
        var ti = heapI[m], tf = heapF[m]; heapI[m] = heapI[k]; heapF[m] = heapF[k]; heapI[k] = ti; heapF[k] = tf; k = m;
      }
    }
    return top;
  }

  function rectDist(x, y, b) {
    var dx = Math.max(b.rx0 - x, 0, x - b.rx1), dy = Math.max(b.ry0 - y, 0, y - b.ry1);
    return Math.sqrt(dx * dx + dy * dy);
  }
  V.rectDist = rectDist;

  function Battle(layout, o) {
    o = o || {};
    this.rnd = V.rng(o.seed || 1);
    this.dt = 0.05; this.clock = 0; this.t = 0; this.limit = o.time || 180;
    this.blds = []; this.units = []; this.shots = []; this.ev = []; this.quiet = !!o.quiet;
    this.nav = new Uint8Array(G * G); this.navB = new Int16Array(G * G);
    this.zone = new Uint8Array(N * N);
    this.total = 0; this.gone = 0; this.pct = 0; this.stars = 0; this.hqDown = false; this.over = false;
    this.started = false; this.reserve = 0; this.navVer = 1; this.uid = 1; this.lost = 0; this.sent = 0;
    this.loot = { fruit: 0, dew: 0 }; this.lootMax = o.loot || { fruit: 0, dew: 0 };
    this.kills = {}; this.showTraps = !!o.showTraps; this.stuck = 0; this.pathBudget = 0;
    for (var i = 0; i < this.navB.length; i++) this.navB[i] = -1;
    var self = this, wf = 0, wd = 0, buff = o.buff || 1;
    layout.forEach(function (L) {
      var d = V.BLD[L.t]; if (!d) return;
      var w = d.w, ins = w > 1 ? 0.3 : 0.1;
      var b = { i: self.blds.length, t: L.t, lv: L.lv || 1, x: L.x, y: L.y, w: w, cat: d.cat, def: d.def || null, cx: L.x + w / 2, cy: L.y + w / 2,
        rx0: L.x + ins, ry0: L.y + ins, rx1: L.x + w - ins, ry1: L.y + w - ins, dead: false, cd: 0.4 + self.rnd(), tgt: null, scan: 0,
        hidden: d.cat === 'trap', fuse: -1, lf: 0, ld: 0, flash: 0, aim: 0, shake: 0 };
      b.max = b.hp = Math.round(V.bHp(L.t, b.lv) * (d.cat === 'wall' ? 1 : 1 + (buff - 1) * 0.3));
      b.counted = !!COUNTED[d.cat];
      if (b.def) b.dmg = V.bDmg(L.t, b.lv) * buff;
      self.blds.push(b);
      if (b.counted) self.total++;
      if (d.cat === 'wall') self.mark(b, 2); else if (b.counted) self.mark(b, 1);
      if (b.counted || d.cat === 'wall') {
        for (var yy = L.y - 1; yy < L.y + w + 1; yy++) for (var xx = L.x - 1; xx < L.x + w + 1; xx++) if (xx >= 0 && yy >= 0 && xx < N && yy < N) self.zone[yy * N + xx] = 1;
      }
      var k = L.t === 'fstore' ? 3 : L.t === 'farm' ? 1 : L.t === 'hq' ? 2 : 0; b.lf = k; wf += k;
      k = L.t === 'dstore' ? 3 : L.t === 'well' ? 1 : L.t === 'hq' ? 2 : 0; b.ld = k; wd += k;
    });
    this.blds.forEach(function (b) { b.lf = wf ? self.lootMax.fruit * b.lf / wf : 0; b.ld = wd ? self.lootMax.dew * b.ld / wd : 0; });
  }
  V.Battle = Battle;
  var P = Battle.prototype;

  P.mark = function (b, v) {
    var x0, x1, y0, y1;
    if (b.cat === 'wall') { x0 = b.x * 2; x1 = x0 + 1; y0 = b.y * 2; y1 = y0 + 1; }
    else { x0 = b.x * 2 + 1; x1 = (b.x + b.w) * 2 - 2; y0 = b.y * 2 + 1; y1 = (b.y + b.w) * 2 - 2; }
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { this.nav[y * G + x] = v; this.navB[y * G + x] = v ? b.i : -1; }
  };
  P.push = function (e) { if (!this.quiet) this.ev.push(e); };
  P.canDeploy = function (x, y) {
    if (x < 0.2 || y < 0.2 || x > N - 0.2 || y > N - 0.2) return false;
    return !this.zone[Math.floor(y) * N + Math.floor(x)];
  };
  P.deploy = function (t, x, y, lv) {
    if (this.over || !this.canDeploy(x, y)) return null;
    var d = V.TROOP[t]; lv = lv || 1;
    var u = { id: this.uid++, t: t, d: d, lv: lv, x: x, y: y, px: x, py: y, max: V.tHp(t, lv), dmg: V.tDmg(t, lv), air: !!d.air,
      cd: 0.3 + this.rnd() * 0.4, tgt: null, wall: null, path: null, pi: 0, pv: 0, fx: 1, fy: 1, slowT: 0, atkT: 0, moving: false, dead: false,
      ox: (this.rnd() - 0.5) * 0.36, oy: (this.rnd() - 0.5) * 0.36, think: 0, idle: 0, born: this.clock, walk: this.rnd() * 4 };
    u.hp = u.max;
    this.units.push(u);
    this.sent++;
    if (!this.started) { this.started = true; this.t = 0; }
    this.push({ k: 'drop', x: x, y: y });
    return u;
  };

  P.hurtB = function (b, dmg) {
    if (b.dead || dmg <= 0) return;
    var real = Math.min(dmg, b.hp), f = real / b.max;
    b.hp -= dmg; b.flash = 0.15;
    if (b.lf) this.loot.fruit += b.lf * f;
    if (b.ld) this.loot.dew += b.ld * f;
    if (b.hp <= 0) this.killB(b);
  };
  P.killB = function (b) {
    b.dead = true; b.hp = 0;
    if (b.cat === 'wall' || b.counted) { this.mark(b, 0); this.navVer++; }
    this.push({ k: b.cat === 'wall' ? 'wallbreak' : 'crumble', x: b.cx, y: b.cy, w: b.w });
    if (b.counted) {
      this.gone++;
      this.pct = Math.floor(this.gone / this.total * 100);
      if (b.t === 'hq') this.hqDown = true;
      this.stars = (this.pct >= 50 ? 1 : 0) + (this.hqDown ? 1 : 0) + (this.gone === this.total ? 1 : 0);
      if (this.gone === this.total) { this.pct = 100; this.over = true; }
    }
  };
  P.hurtU = function (u, dmg, src) {
    if (u.dead) return;
    u.hp -= dmg; u.hitT = 0.15;
    if (u.hp <= 0) { u.dead = true; this.lost++; this.kills[src] = (this.kills[src] || 0) + u.d.house; this.push({ k: 'pong', x: u.x, y: u.y, air: u.air }); }
  };

  // 길 찾기. 울타리는 지나갈 수 있지만 값이 비싸다(부숴야 하니까). 돌아가는 게 싸면 돌아간다.
  P.findPath = function (sx, sy, tg, range, wallCost) {
    var nav = this.nav, s = Math.min(G - 1, Math.max(0, Math.floor(sy * 2))) * G + Math.min(G - 1, Math.max(0, Math.floor(sx * 2)));
    gen++; hn = 0;
    gS[s] = 0; stamp[s] = gen; came[s] = -1;
    hpush(s, 0);
    var goalR = Math.max(0.2, range - 0.1), found = -1, guard = 0;
    while (hn > 0 && guard++ < 6000) {
      var c = hpop();
      if (closed[c] === gen) continue;
      closed[c] = gen;
      var cx = c % G, cy = (c - cx) / G;
      if ((nav[c] === 0 || c === s) && rectDist((cx + 0.5) / 2, (cy + 0.5) / 2, tg) <= goalR) { found = c; break; }
      if (nav[c] === 2 && this.navB[c] === tg.i) { found = c; break; }
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        var nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue;
        var n = ny * G + nx, nv = nav[n];
        if (nv === 1 || closed[n] === gen) continue;
        var cost = 1;
        if (dx && dy) {
          if (nav[cy * G + nx] !== 0 || nav[ny * G + cx] !== 0 || nv !== 0) continue;
          cost = 1.414;
        }
        if (nv === 2) cost += wallCost;
        var g = gS[c] + cost;
        if (stamp[n] === gen && g >= gS[n]) continue;
        gS[n] = g; stamp[n] = gen; came[n] = c;
        var h = Math.max(0, rectDist((nx + 0.5) / 2, (ny + 0.5) / 2, tg) - goalR) * 2;
        hpush(n, g + h);
      }
    }
    if (found < 0) return null;
    var path = [];
    for (var q = found; q !== -1 && q !== s; q = came[q]) path.push(q);
    path.reverse();
    return path;
  };

  P.pickTarget = function (u) {
    var pref = u.d.pref, best = null, bd = 1e9, bs = this.blds, any = null, ad = 1e9;
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i]; if (b.dead || !b.counted) continue;
      var d = rectDist(u.x, u.y, b) + this.rnd() * 0.7;
      if (d < ad) { ad = d; any = b; }
      if ((pref === 'def' && b.cat === 'def') || (pref === 'res' && b.cat === 'res') || (pref === 'res' && b.t === 'hq' && false)) { if (d < bd) { bd = d; best = b; } }
    }
    u.tgt = best || any; u.wall = null; u.path = null; u.blast = null;
    if (u.tgt && pref === 'wall') {
      // 가까운 건물로 가는 길에 있는 첫 울타리를 노린다
      var p = this.findPath(u.x, u.y, u.tgt, 0.5, 0.6);
      if (p) for (var k = 0; k < p.length; k++) if (this.nav[p[k]] === 2) { u.blast = this.blds[this.navB[p[k]]]; break; }
    }
  };

  P.stepUnit = function (u, dt) {
    u.px = u.x; u.py = u.y; u.moving = false;
    if (u.slowT > 0) u.slowT -= dt;
    if (u.atkT > 0) u.atkT -= dt;
    if (u.hitT > 0) u.hitT -= dt;
    u.cd -= dt;
    if (u.d.pref === 'heal') return this.stepHealer(u, dt);
    if (!u.tgt || u.tgt.dead || (u.blast && u.blast.dead)) {
      if (u.blast && u.blast.dead) u.blast = null;
      u.tgt = null;
      this.pickTarget(u);
      if (!u.tgt) return;
    }
    if (u.wall && u.wall.dead) { u.wall = null; u.path = null; }
    var tg = u.blast || u.wall || u.tgt;
    var dist = rectDist(u.x, u.y, tg), rng = u.d.range + (tg.cat === 'wall' ? 0.2 : 0);
    if (dist <= rng) { this.attack(u, tg); u.idle = 0; return; }
    var spd = u.d.spd * (u.slowT > 0 ? 0.55 : 1) * dt, tx, ty;
    if (u.air) { tx = Math.max(tg.rx0, Math.min(u.x, tg.rx1)); ty = Math.max(tg.ry0, Math.min(u.y, tg.ry1)); }
    else {
      if (!u.path || u.pv !== this.navVer) {
        if (!u.path || this.pathBudget > 0) {
          this.pathBudget--;
          u.path = this.findPath(u.x, u.y, tg, rng, u.d.pref === 'wall' ? 0.6 : 16);
          u.pi = 0; u.pv = this.navVer; u.wall = null;
        }
      }
      var p = u.path;
      if (p && u.pi < p.length) {
        var c = p[u.pi];
        if (this.nav[c] === 2) { // 울타리가 막고 있다 → 부순다
          var wb = this.blds[this.navB[c]];
          if (wb && !wb.dead) {
            u.wall = wb;
            if (rectDist(u.x, u.y, wb) <= u.d.range + 0.2) { this.attack(u, wb); u.idle = 0; return; }
            tx = wb.cx; ty = wb.cy;
          }
        }
        if (tx === undefined) { tx = (c % G + 0.5) / 2 + u.ox; ty = (Math.floor(c / G) + 0.5) / 2 + u.oy; }
      } else { tx = Math.max(tg.rx0, Math.min(u.x, tg.rx1)); ty = Math.max(tg.ry0, Math.min(u.y, tg.ry1)); if (p) u.path = null; }
    }
    var dx = tx - u.x, dy = ty - u.y, dl = Math.sqrt(dx * dx + dy * dy);
    if (dl <= spd || dl < 0.02) { u.x = tx; u.y = ty; if (!u.air && u.path) u.pi++; }
    else { u.x += dx / dl * spd; u.y += dy / dl * spd; }
    if (dl > 0.001) { u.fx = dx / dl; u.fy = dy / dl; u.moving = true; u.walk += dt * u.d.spd * 2.6; u.idle = 0; }
    else { u.idle += dt; if (u.idle > this.stuck) this.stuck = u.idle; }
  };

  P.attack = function (u, tg) {
    var dx = Math.max(tg.rx0, Math.min(u.x, tg.rx1)) - u.x, dy = Math.max(tg.ry0, Math.min(u.y, tg.ry1)) - u.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.01) { dx = tg.cx - u.x; dy = tg.cy - u.y; }
    var dl = Math.sqrt(dx * dx + dy * dy) || 1; u.fx = dx / dl; u.fy = dy / dl;
    if (u.cd > 0) return;
    var d = u.d;
    u.cd = d.cd; u.atkT = 0.32;
    var mul = 1;
    if (d.resMul && tg.cat === 'res') mul = d.resMul;
    var px = u.x + dx, py = u.y + dy;
    if (d.pref === 'wall') { // 펑펑이: 한 번 터지고 끝
      var bs = this.blds;
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i]; if (b.dead || b.cat === 'trap' || b.cat === 'deco' || b.cat === 'obst') continue;
        if (rectDist(u.x, u.y, b) <= d.splash) this.hurtB(b, u.dmg * (b.cat === 'wall' ? d.wallMul : 6));
      }
      this.push({ k: 'boom', x: u.x, y: u.y, r: d.splash });
      u.dead = true; u.spent = true;
      return;
    }
    if (d.range > 1) {
      this.shots.push({ k: u.t === 'wiz' ? 'orb' : 'peb', x: u.x, y: u.y, z: 0.5, sx: u.x, sy: u.y, tx: px, ty: py, tz: 0.5, b: tg, dmg: u.dmg * mul, splash: d.splash || 0, spd: 9, p: 0, fromU: true });
      this.push({ k: 'shoot', x: u.x, y: u.y });
    } else if (u.air) {
      this.shots.push({ k: 'drop', x: px, y: py, z: 1.5, sx: px, sy: py, tx: px, ty: py, tz: 0.3, b: tg, dmg: u.dmg * mul, splash: d.splash || 0, spd: 5, p: 0, fromU: true });
    } else {
      this.hitB(tg, u.dmg * mul, d.splash || 0, px, py);
      this.push({ k: u.t === 'bear' ? 'thump' : 'hit', x: px, y: py });
    }
  };
  P.hitB = function (tg, dmg, splash, x, y) {
    if (splash > 0) {
      var bs = this.blds;
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i]; if (b.dead || b === tg || !(b.counted || b.cat === 'wall')) continue;
        if (rectDist(x, y, b) <= splash) this.hurtB(b, dmg * 0.6);
      }
    }
    this.hurtB(tg, dmg);
  };

  P.stepHealer = function (u, dt) {
    var us = this.units, best = null, bf = 2, near = null, nd = 1e9;
    for (var i = 0; i < us.length; i++) {
      var a = us[i]; if (a === u || a.dead || a.d.pref === 'heal') continue;
      var dd = (a.x - u.x) * (a.x - u.x) + (a.y - u.y) * (a.y - u.y);
      if (dd < nd) { nd = dd; near = a; }
      if (a.air) continue;
      var f = a.hp / a.max + dd * 0.002;
      if (a.hp < a.max && f < bf) { bf = f; best = a; }
    }
    var tg = best || near;
    if (!tg) return;
    var dx = tg.x - u.x, dy = tg.y - u.y, dl = Math.sqrt(dx * dx + dy * dy);
    if (dl > 1.3) {
      var spd = u.d.spd * (u.slowT > 0 ? 0.55 : 1) * dt;
      u.x += dx / dl * spd; u.y += dy / dl * spd; u.fx = dx / dl; u.fy = dy / dl; u.moving = true;
    }
    if (best && u.cd <= 0 && dl <= u.d.range) {
      u.cd = u.d.cd; u.atkT = 0.32;
      for (var j = 0; j < us.length; j++) {
        var b = us[j]; if (b.dead || b.air) continue;
        if ((b.x - best.x) * (b.x - best.x) + (b.y - best.y) * (b.y - best.y) <= u.d.splash * u.d.splash) b.hp = Math.min(b.max, b.hp + u.dmg);
      }
      this.push({ k: 'heal', x: best.x, y: best.y, r: u.d.splash });
    }
  };

  P.stepDef = function (b, dt) {
    var d = b.def, us = this.units, i, u, dd;
    if (b.flash > 0) b.flash -= dt;
    if (b.cat === 'trap') {
      if (b.fuse >= 0) {
        b.fuse -= dt;
        if (b.fuse <= 0) {
          var dm = V.trapDmg(b.lv);
          for (i = 0; i < us.length; i++) { u = us[i]; if (u.dead || u.air) continue; if ((u.x - b.cx) * (u.x - b.cx) + (u.y - b.cy) * (u.y - b.cy) <= 2.6) this.hurtU(u, dm, 'bomb'); }
          this.push({ k: 'boom', x: b.cx, y: b.cy, r: 1.6 });
          b.dead = true;
        }
        return;
      }
      for (i = 0; i < us.length; i++) {
        u = us[i]; if (u.dead || u.air) continue;
        if ((u.x - b.cx) * (u.x - b.cx) + (u.y - b.cy) * (u.y - b.cy) <= 0.6) {
          b.hidden = false;
          if (b.t === 'bomb') { b.fuse = 0.55; this.push({ k: 'fuse', x: b.cx, y: b.cy }); }
          else {
            var room = V.springCap(b.lv);
            for (var j = 0; j < us.length; j++) {
              var a = us[j]; if (a.dead || a.air || a.d.house > room) continue;
              if ((a.x - b.cx) * (a.x - b.cx) + (a.y - b.cy) * (a.y - b.cy) <= 0.9) { room -= a.d.house; a.dead = true; this.lost++; this.kills.spring = (this.kills.spring || 0) + a.d.house; this.push({ k: 'boing', x: a.x, y: a.y, t: a.t }); }
            }
            this.push({ k: 'spring', x: b.cx, y: b.cy });
            b.dead = true;
          }
          return;
        }
      }
      return;
    }
    if (!d) return;
    b.cd -= dt; b.scan -= dt;
    var r2 = d.range * d.range, m2 = d.min ? d.min * d.min : 0;
    if (d.all) {
      if (b.cd > 0) return;
      var hitAny = false;
      for (i = 0; i < us.length; i++) {
        u = us[i]; if (u.dead) continue;
        dd = (u.x - b.cx) * (u.x - b.cx) + (u.y - b.cy) * (u.y - b.cy);
        if (dd <= r2) { this.hurtU(u, b.dmg, 'fount'); u.slowT = 1.2; hitAny = true; }
      }
      if (hitAny) { b.cd = d.cd; this.push({ k: 'water', x: b.cx, y: b.cy, r: d.range }); } else b.cd = 0.15;
      return;
    }
    var t = b.tgt;
    if (t) { dd = (t.x - b.cx) * (t.x - b.cx) + (t.y - b.cy) * (t.y - b.cy); if (t.dead || dd > r2 || dd < m2) t = b.tgt = null; }
    if (!t && b.scan <= 0) {
      b.scan = 0.2;
      var best = null, bv = 1e9;
      for (i = 0; i < us.length; i++) {
        u = us[i]; if (u.dead || (u.air ? !d.air : !d.ground)) continue;
        dd = (u.x - b.cx) * (u.x - b.cx) + (u.y - b.cy) * (u.y - b.cy);
        if (dd > r2 || dd < m2) continue;
        var v = d.strong ? -u.hp : dd;
        if (v < bv) { bv = v; best = u; }
      }
      t = b.tgt = best;
    }
    if (!t) return;
    b.aim = Math.atan2((t.x + t.y) - (b.cx + b.cy), (t.x - t.y) - (b.cx - b.cy));
    if (b.cd > 0) return;
    b.cd = d.cd; b.shake = 0.15;
    var tz = t.air ? 1.5 : 0.4;
    if (b.t === 'bell') {
      this.push({ k: 'bolt', x: b.cx, y: b.cy, z: 2.6, tx: t.x, ty: t.y, tz: tz });
      this.hurtU(t, b.dmg, 'bell');
    } else if (b.t === 'cannon') {
      this.shots.push({ k: 'pump', x: b.cx, y: b.cy, z: 1.0, sx: b.cx, sy: b.cy, sz: 1.0, tx: t.x, ty: t.y, tz: 0.1, dmg: b.dmg, splash: d.splash, spd: 0, dur: 0.9, p: 0, arc: 2.2 });
      this.push({ k: 'fire', x: b.cx, y: b.cy });
    } else {
      this.shots.push({ k: b.t === 'rocket' ? 'fw' : 'stone', x: b.cx, y: b.cy, z: b.t === 'rocket' ? 2.0 : 2.2, u: t, dmg: b.dmg, spd: b.t === 'rocket' ? 11 : 9, p: 0 });
      this.push({ k: b.t === 'rocket' ? 'whoosh' : 'throw', x: b.cx, y: b.cy });
    }
  };

  P.stepShot = function (s, dt) {
    if (s.u) { // 병사를 따라가는 것
      var u = s.u, tz = u.air ? 1.5 : 0.4, dx = u.x - s.x, dy = u.y - s.y, dz = tz - s.z, dl = Math.sqrt(dx * dx + dy * dy + dz * dz), mv = s.spd * dt;
      if (u.dead) return true;
      if (dl <= mv) { this.hurtU(u, s.dmg, s.k); this.push({ k: s.k === 'fw' ? 'spark' : 'hitU', x: u.x, y: u.y, z: tz }); return true; }
      s.x += dx / dl * mv; s.y += dy / dl * mv; s.z += dz / dl * mv;
      return false;
    }
    if (s.dur) { // 포물선(호박)
      s.p += dt / s.dur;
      var p = Math.min(1, s.p);
      s.x = s.sx + (s.tx - s.sx) * p; s.y = s.sy + (s.ty - s.sy) * p; s.z = s.sz + (s.tz - s.sz) * p + Math.sin(p * Math.PI) * s.arc;
      if (p >= 1) {
        var us = this.units, r2 = s.splash * s.splash;
        for (var i = 0; i < us.length; i++) { var a = us[i]; if (a.dead || a.air) continue; if ((a.x - s.tx) * (a.x - s.tx) + (a.y - s.ty) * (a.y - s.ty) <= r2) this.hurtU(a, s.dmg, 'pump'); }
        this.push({ k: 'splat', x: s.tx, y: s.ty, r: s.splash });
        return true;
      }
      return false;
    }
    var ddx = s.tx - s.x, ddy = s.ty - s.y, ddz = s.tz - s.z, l = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz), m = s.spd * dt;
    if (l <= m) {
      if (!s.b.dead) this.hitB(s.b, s.dmg, s.splash, s.tx, s.ty); else if (s.splash) this.hitB(s.b, 0, s.splash, s.tx, s.ty);
      this.push({ k: s.k === 'orb' ? 'orbhit' : s.k === 'drop' ? 'splash' : 'hit', x: s.tx, y: s.ty });
      return true;
    }
    s.x += ddx / l * m; s.y += ddy / l * m; s.z += ddz / l * m;
    return false;
  };

  P.step = function () {
    if (this.over) return;
    var dt = this.dt, i;
    this.clock += dt;
    if (this.started) { this.t += dt; if (this.t >= this.limit) { this.over = true; this.timeUp = true; } }
    this.pathBudget = 10;
    var us = this.units, alive = 0;
    for (i = 0; i < us.length; i++) if (!us[i].dead) this.stepUnit(us[i], dt);
    var bs = this.blds;
    for (i = 0; i < bs.length; i++) { var b = bs[i]; if (b.shake > 0) b.shake -= dt; if (!b.dead && (b.def || b.cat === 'trap')) this.stepDef(b, dt); }
    var sh = this.shots, w = 0;
    for (i = 0; i < sh.length; i++) if (!this.stepShot(sh[i], dt)) sh[w++] = sh[i];
    sh.length = w;
    w = 0;
    for (i = 0; i < us.length; i++) { if (!us[i].dead) { us[w++] = us[i]; if (us[i].d.pref !== 'heal') alive++; } }
    us.length = w;
    this.alive = alive;
    if (this.started && !this.over && alive === 0 && this.reserve <= 0) {
      var pend = false;
      for (i = 0; i < sh.length; i++) if (sh[i].fromU) pend = true;
      if (!pend) this.over = true;
    }
  };

  // 컴퓨터가 병사를 내려놓는 순서표. style: smart 한쪽에 모아서(덩치 먼저) / random 아무 데나
  V.AutoRaid = function (b, army, seed, style, plan) {
    var rnd = V.rng(seed || 7), list = [], x0 = 99, y0 = 99, x1 = 0, y1 = 0;
    b.blds.forEach(function (q) { if (q.counted) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x + q.w); y1 = Math.max(y1, q.y + q.w); } });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    function edge(th, off) {
      var dx = Math.cos(th), dy = Math.sin(th);
      for (var r = 1; r < 40; r += 0.5) {
        var x = cx + dx * r - dy * off, y = cy + dy * r + dx * off;
        if (x < 0.5 || y < 0.5 || x > N - 0.5 || y > N - 0.5) { x = Math.max(0.5, Math.min(N - 0.5, x)); y = Math.max(0.5, Math.min(N - 0.5, y)); if (b.canDeploy(x, y)) return { x: x, y: y }; return null; }
        if (b.canDeploy(x, y)) return { x: x + dx * 0.4, y: y + dy * 0.4 };
      }
      return null;
    }
    var th = rnd() * 6.283;
    if (plan) th = plan.th;
    else if (style === 'smart') { // 지키는 건물이 가장 적은 쪽을 고른다
      var bestS = 1e9;
      for (var a = 0; a < 8; a++) {
        var ta = a * 0.785 + 0.3, p0 = edge(ta, 0); if (!p0) continue;
        var sc = rnd() * 0.5;
        b.blds.forEach(function (q) { if (q.def && !q.def.all) { var dd = Math.sqrt((q.cx - p0.x) * (q.cx - p0.x) + (q.cy - p0.y) * (q.cy - p0.y)); if (dd < q.def.range + 3) sc += 1; } });
        if (sc < bestS) { bestS = sc; th = ta; }
      }
    }
    var when = { rock: 0, bear: 0.3, cloud: 2.5, boom: 1.5, pea: 5, thief: 6, sling: 6.5, wiz: 7, heal: 5 };
    army.forEach(function (g) {
      for (var i = 0; i < g.n; i++) {
        var p = null, at;
        for (var tr = 0; tr < 12 && !p; tr++) {
          if (style === 'random') { p = edge(rnd() * 6.283, 0); at = rnd() * 40; }
          else if (plan && plan.around) { p = edge(th + (g.t === 'rock' || g.t === 'bear' ? Math.floor(rnd() * 3) * 2.094 : rnd() * 6.283), 0); at = when[g.t] + rnd() * 2; }
          else { p = edge(th, (rnd() - 0.5) * (plan ? plan.spread : 11)); at = when[g.t] + i * 0.18 + rnd() * 0.2; }
        }
        if (p) list.push({ at: at + 0.5, t: g.t, lv: g.lv || 1, x: p.x, y: p.y });
      }
    });
    list.sort(function (p, q) { return p.at - q.at; });
    var k = 0;
    function left() { var n = 0; for (var i = k; i < list.length; i++) if (list[i].t !== 'heal') n++; return n; }
    b.reserve = left();
    return {
      list: list,
      step: function () {
        while (k < list.length && list[k].at <= b.clock) { var e = list[k++]; b.deploy(e.t, e.x, e.y, e.lv); }
        b.reserve = left();
      },
      done: function () { return k >= list.length; }
    };
  };

  // 여러 계획을 돌려 보고 가장 잘된 것(잘하는 사람 흉내, 시험용)
  V.simBest = function (layout, army, o) {
    var best = null;
    for (var a = 0; a < 6; a++) [{ th: a * 1.047, spread: 5 }, { th: a * 1.047, spread: 12 }, { th: a * 1.047, around: 1 }].forEach(function (pl) {
      var r = V.simulate(layout, army, { seed: o.seed, buff: o.buff, style: 'smart', plan: pl });
      if (!best || r.stars * 1000 + r.pct > best.stars * 1000 + best.pct) best = r;
    });
    return best;
  };
  // 화면 없이 끝까지 돌린다.
  V.simulate = function (layout, army, o) {
    o = o || {};
    var b = new Battle(layout, { seed: o.seed, loot: o.loot, quiet: true, buff: o.buff });
    var ar = V.AutoRaid(b, army, o.seed, o.style || 'smart', o.plan), guard = 0;
    while (!b.over && guard++ < 6000) { ar.step(); b.step(); }
    return { stars: b.stars, pct: b.pct, loot: { fruit: Math.floor(b.loot.fruit), dew: Math.floor(b.loot.dew) }, time: Math.round(b.t), lost: b.lost, sent: b.sent, kills: b.kills, stuck: Math.round(b.stuck * 10) / 10 };
  };
})();
