// 별빛 용사 — 판 안의 세계: 용사, 장난꾸러기, 탄, 경험 조각, 대장, 레벨 업.
// 그리기와 떨어져 있어서 화면 없이도(시험·빨리 감기) 돌릴 수 있다.
(function () {
  const SW = globalThis.SW;
  const DT = 1 / 60;
  const MAXE = 560, MAXP = 420, MAXB = 340, MAXG = 520, MAXF = 280, MAXN = 48, MAXZ = 48, MAXV = 48;
  const GC = 56, GN = 48, GH = GC * GN / 2;
  const PK = (SW.PK = { STAR: 0, BALL: 1, BOOM: 2, PATCH: 3, BUBBLE: 4, MINE: 5, RAIN: 6, TAIL: 7, METEOR: 8 });
  const AI = { chase: 0, drift: 1, shoot: 2, shoot3: 3, charge: 4, bomb: 5, flee: 6, zig: 7, hop: 8, boss: 9 };
  SW.hook = SW.hook || { sfx: function () {}, on: function () {} };
  function sfx(n) { SW.hook.sfx(n); }

  function pool(n, make) { const a = []; for (let i = 0; i < n; i++) a.push(make()); return a; }
  const W = (SW.W = { DT: DT, MAXE: MAXE, MAXP: MAXP, MAXB: MAXB, MAXG: MAXG, vw: 520, vh: 1000 });
  W.en = pool(MAXE, function () { return { uid: 0, d: null, x: 0, y: 0, kx: 0, ky: 0, hp: 0, mhp: 0, r: 0, spd: 0, dmg: 0, fl: 0, dead: false, gone: false, ai: 0, t1: 0, t2: 0, a: 0, c1: 0, st: 0, elite: false, boss: false, slow: 0, wob: 0, hc: new Float32Array(16), z: 0, tx: 0, ty: 0, sx: 0, sy: 0, xp: 0, bi: 0, mk: 0, kbr: 0, gi: -1, pat: '', pa: '', pb: 0, slot: 0 }; });
  W.pj = pool(MAXP, function () { return { k: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, dmg: 0, life: 0, max: 0, pierce: 0, w: null, hi: 0, t: 0, a: 0, st: 0, h: [0, 0, 0, 0, 0, 0], hn: 0, area: 1, hue: 0, boom: 0, evo: false, slow: 0 }; });
  W.eb = pool(MAXB, function () { return { x: 0, y: 0, vx: 0, vy: 0, r: 6, dmg: 0, life: 0 }; });
  W.gm = pool(MAXG, function () { return { x: 0, y: 0, v: 0, mag: false, t: 0 }; });
  W.fx = pool(MAXF, function () { return { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, c: 0, s: 1 }; });
  W.nm = pool(MAXN, function () { return { x: 0, y: 0, v: 0, c: false, t: 0 }; });
  W.zn = pool(MAXZ, function () { return { k: 0, x: 0, y: 0, r: 0, x2: 0, y2: 0, w: 0, t: 0, max: 0, dmg: 0 }; });
  W.vf = pool(MAXV, function () { return { k: 0, x: 0, y: 0, r: 0, t: 0, max: 0, a: 0, n: 0, c: 0, pts: new Float32Array(26) }; });
  W.enN = W.pjN = W.ebN = W.gmN = W.fxN = W.nmN = W.znN = W.vfN = 0;
  W.pk = []; W.bosses = [];
  const head = new Int16Array(GN * GN), nxt = new Int16Array(MAXE);
  const BA = new Array(MAXE + 8), BB = new Array(MAXE + 8), BC = new Array(MAXE + 8);
  W.BA = BA;
  let gox = 0, goy = 0, rs = 1;

  W.rnd = function () {
    rs = (rs + 0x6D2B79F5) | 0;
    let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rnd = W.rnd;
  function xpNext(l) { return Math.floor(5 + 4 * (l - 1) + 0.25 * Math.pow(l - 1, 1.9)); }

  // ---- 시작 ----
  // mode: 'rush' 이면 대장 연속 도전(대장 다섯을 차례로), 아니면 보통 판.
  W.reset = function (heroId, stageIdx, seed, mode) {
    W.seed = (seed >>> 0) || ((Math.random() * 4294967296) >>> 0) || 1; rs = W.seed;
    W.mode = mode === 'rush' ? 'rush' : 'normal'; W.rk = 0; W.rrest = 3; W.goldK = 0;
    W.t = 0; W.stageIdx = stageIdx; W.stage = SW.STAGES[stageIdx];
    W.enN = W.pjN = W.ebN = W.gmN = W.fxN = W.nmN = W.znN = W.vfN = 0;
    W.pk.length = 0; W.bosses.length = 0;
    W.uid = 1; W.kills = 0; W.bossKills = 0; W.coins = 0; W.chests = 0; W.evos = 0;
    W.over = false; W.won = false; W.wonShown = false; W.pendingLv = 0; W.chest = null;
    W.evIdx = 0; W.spawnAcc = 0; W.endT = 0; W.endN = 0; W.hitCount = 0; W.noHit60 = false;
    W.shake = 0; W.hurtFlash = 0; W.lvFlash = 0; W.inX = W.inY = 0; W.idleX = W.idleY = 0; W.idleT = 0; W.idleSaid = false; W.seen = {}; W.mkId = 1; W.sepFlip = 0;
    const h = SW.HERO[heroId] || SW.HEROES[0], up = SW.Save.up;
    W.p = { hero: h, x: 0, y: 0, vx: 0, vy: 0, r: 12, hp: 1, maxHp: 0, face: 1, dirx: 1, diry: 0, walk: 0, moving: false, inv: 0, chill: 0,
      lv: 1, xp: 0, next: xpNext(1), weapons: [], passives: [], rerolls: 2 + up('reroll'), skips: 2 + up('skip'), revives: up('revive'),
      might: 1, cdMul: 1, area: 1, spdMul: 1, dur: 1, pspd: 1, amount: 0, magnet: 60, armor: 0, regen: 0, luck: 1, growth: 1, greed: 1, crit: 0.05, healAcc: 0 };
    W.recalc(); W.p.hp = W.p.maxHp;
    W.addWeapon(h.w);
    if (W.mode === 'rush') giveLv(SW.RUSH.startLv - 1);
  };
  // 경험 조각 없이 레벨을 바로 올려 카드를 고르게 한다 (대장 연속 도전).
  function giveLv(n) { const p = W.p; for (let i = 0; i < n; i++) { p.lv++; p.next = xpNext(p.lv); W.pendingLv++; } }
  W.plv = function (id) { const a = W.p.passives; for (let i = 0; i < a.length; i++) if (a[i].id === id) return a[i].lv; return 0; };
  W.findW = function (id) { const a = W.p.weapons; for (let i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; };
  W.recalc = function () {
    const p = W.p, h = p.hero.mod, up = SW.Save.up, pl = W.plv;
    p.might = 1 + (h.might || 0) + 0.04 * up('might') + 0.1 * pl('might');
    p.cdMul = Math.max(0.35, (1 - (h.haste || 0)) * (1 - 0.025 * up('haste')) * (1 - 0.07 * pl('haste')));
    p.area = 1 + (h.area || 0) + 0.04 * up('area') + 0.1 * pl('area');
    p.spdMul = 1 + (h.speed || 0) + 0.03 * up('speed') + 0.08 * pl('speed');
    p.dur = 1 + 0.12 * pl('dur');
    p.pspd = 1 + 0.12 * pl('pspd');
    p.amount = pl('amount');
    p.magnet = 60 * (1 + 0.1 * up('magnet') + 0.3 * pl('magnet'));
    p.armor = (h.armor || 0) + up('armor') + pl('armor');
    const mh = Math.round((100 + (h.maxHp || 0) + 10 * up('maxhp')) * (1 + 0.15 * pl('maxhp')));
    if (mh > p.maxHp && p.maxHp > 0) p.hp += mh - p.maxHp;
    p.maxHp = mh; if (p.hp > mh) p.hp = mh;
    p.regen = (h.regen || 0) + 0.1 * up('regen') + 0.25 * pl('regen');
    p.luck = 1 + (h.luck || 0) + 0.05 * up('luck') + 0.12 * pl('luck');
    p.growth = 1 + (h.growth || 0) + 0.04 * up('growth') + 0.08 * pl('growth');
    p.greed = 1 + (h.greed || 0) + 0.08 * up('greed') + 0.15 * pl('greed');
    p.crit = 0.05 + (p.luck - 1) * 0.12;
  };
  W.wcalc = function (w) {
    const d = SW.WEAPONS[w.id];
    if (w.evo) { w.s = Object.assign({}, SW.EVOS[d.evo].s); return; }
    const s = Object.assign({}, d.base);
    for (let i = 0; i < w.lv - 1; i++) { const u = d.up[i]; for (const k in u) s[k] += u[k]; }
    w.s = s;
  };
  W.addWeapon = function (id) {
    const w = { id: id, lv: 1, evo: false, cd: 0.4, s: null, q: 0, qt: 0, on: 0, ang: 0, t: 0, dealt: 0, hi: SW.WEAPONS[id].hi, flip: 1 };
    W.wcalc(w); W.p.weapons.push(w);
    SW.Save.data.codex.wp[id] = 1;
    return w;
  };

  // ---- 지형 ----
  function hash(cx, cy, seed) {
    let h = (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ seed) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  // 칸(cx,cy)에 장애물이 있으면 out 에 담고 true.
  W.ob = function (cx, cy, out) {
    const st = W.stage;
    if ((cx === 0 || cx === -1) && (cy === 0 || cy === -1)) return false;
    const h = hash(cx, cy, st.seed);
    if ((h % 1000) / 1000 >= st.obP) return false;
    out.x = (cx + 0.5) * st.obC + (((h >>> 10) % 1000) / 500 - 1) * st.obJ;
    out.y = (cy + 0.5) * st.obC + (((h >>> 20) % 1000) / 500 - 1) * st.obJ;
    out.r = st.obR0 + ((h >>> 5) % 100) / 100 * (st.obR1 - st.obR0);
    out.v = (h >>> 3) % 3;
    return true;
  };
  const OB = { x: 0, y: 0, r: 0, v: 0 };

  // ---- 격자 (가까운 장난꾸러기 찾기) ----
  function buildGrid() {
    const p = W.p; gox = p.x - GH; goy = p.y - GH;
    head.fill(-1);
    for (let i = 0; i < W.enN; i++) {
      const e = W.en[i];
      if (e.dead || e.boss) { e.gi = -1; continue; }
      const cx = ((e.x - gox) / GC) | 0, cy = ((e.y - goy) / GC) | 0;
      if (cx < 0 || cy < 0 || cx >= GN || cy >= GN || e.x < gox || e.y < goy) { e.gi = -1; continue; }
      const c = cy * GN + cx;
      e.gi = c; nxt[i] = head[c]; head[c] = i;
    }
  }
  // (x,y) 둘레 r 안에 걸칠 수 있는 장난꾸러기를 buf 에 담는다(대장은 늘 넣는다). 정확한 거리는 부르는 쪽에서 잰다.
  function near(x, y, r, buf) {
    let n = 0;
    let x0 = Math.floor((x - r - gox) / GC), x1 = Math.floor((x + r - gox) / GC), y0 = Math.floor((y - r - goy) / GC), y1 = Math.floor((y + r - goy) / GC);
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= GN) x1 = GN - 1; if (y1 >= GN) y1 = GN - 1;
    const en = W.en;
    for (let cy = y0; cy <= y1; cy++) {
      const row = cy * GN;
      for (let cx = x0; cx <= x1; cx++) {
        for (let i = head[row + cx]; i >= 0; i = nxt[i]) buf[n++] = en[i];
      }
    }
    for (let b = 0; b < W.bosses.length; b++) buf[n++] = W.bosses[b];
    return n;
  }
  W.near = near;
  function separate() {
    const en = W.en;
    for (let i = 0; i < W.enN; i++) {
      const a = en[i]; const c = a.gi;
      if (c < 0 || a.ai === AI.charge) continue;
      for (let k = 0; k < 4; k++) {
        let j;
        if (k === 0) j = nxt[i];
        else {
          const cx = c % GN;
          const c2 = k === 1 ? (cx < GN - 1 ? c + 1 : -1) : k === 2 ? c + GN : (cx < GN - 1 ? c + GN + 1 : -1);
          if (c2 < 0 || c2 >= GN * GN) continue;
          j = head[c2];
        }
        for (; j >= 0; j = nxt[j]) {
          const b = en[j];
          const dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.82, d2 = dx * dx + dy * dy;
          if (d2 < rr * rr && d2 > 0.01) {
            const d = Math.sqrt(d2), push = (rr - d) * 0.5 / d;
            a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
          }
        }
      }
    }
  }

  // ---- 만들기 ----
  function spawnPos(out, extra) {
    const p = W.p, hw = W.vw / 2 + 40 + (extra || 0), hh = W.vh / 2 + 40 + (extra || 0);
    if (rnd() < hw / (hw + hh)) { out.x = p.x + (rnd() * 2 - 1) * hw; out.y = p.y + (rnd() < 0.5 ? -hh : hh); }
    else { out.x = p.x + (rnd() < 0.5 ? -hw : hw); out.y = p.y + (rnd() * 2 - 1) * hh; }
  }
  const SP = { x: 0, y: 0 };
  function hpMul() {
    const min = W.mode === 'rush' ? SW.RUSH.wave[Math.min(W.rk, SW.RUSH.n) - 1] || 0 : W.t / 60;
    let m = W.stage.hp * (1 + 0.1 * min + 0.012 * min * min);
    if (min > 15) m *= 1 + (min - 15) * 0.3;
    return m;
  }
  W.spawn = function (id, x, y) {
    if (W.enN >= MAXE) return null;
    const e = W.en[W.enN++], d = SW.ENEMIES[id], min = W.t / 60;
    e.uid = W.uid++; e.d = d; e.x = x; e.y = y; e.kx = e.ky = 0; e.r = d.r; e.spd = d.spd * (0.92 + rnd() * 0.16);
    e.dmg = d.dmg * (1 + 0.05 * min); e.hp = e.mhp = d.hp * hpMul(); e.fl = 0; e.dead = e.gone = false; e.ai = AI[d.ai];
    e.t1 = 1 + rnd() * 2; e.t2 = 0; e.a = 0; e.c1 = rnd() < 0.5 ? 1 : -1; e.st = 0; e.elite = false; e.boss = false; e.slow = 0;
    e.wob = rnd() * 6.28; e.hc.fill(0); e.z = 0; e.xp = d.xp; e.bi = 0; e.mk = 0; e.kbr = d.kb; e.gi = -1;
    W.seen[id] = 1;
    return e;
  };
  function shoot(k, x, y, vx, vy, r, dmg, life, pierce, w) {
    if (W.pjN >= MAXP) return null;
    const q = W.pj[W.pjN++];
    q.k = k; q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.r = r; q.dmg = dmg; q.life = q.max = life; q.pierce = pierce; q.w = w; q.hi = w ? w.hi : -1;
    q.t = 0; q.a = 0; q.st = 0; q.hn = 0; q.h[0] = q.h[1] = q.h[2] = q.h[3] = q.h[4] = q.h[5] = 0; q.area = 1; q.hue = 0; q.boom = 0; q.evo = false; q.slow = 0;
    return q;
  }
  W.shoot = shoot;
  function ebullet(x, y, vx, vy, dmg) {
    if (W.ebN >= MAXB) return;
    const b = W.eb[W.ebN++];
    b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.dmg = dmg; b.life = 4.5; b.r = 6;
  }
  W.ebullet = ebullet;
  function zone(k, x, y, r, t, dmg, x2, y2, w) {
    if (W.znN >= MAXZ) return;
    const z = W.zn[W.znN++];
    z.k = k; z.x = x; z.y = y; z.r = r; z.t = z.max = t; z.dmg = dmg; z.x2 = x2 || 0; z.y2 = y2 || 0; z.w = w || 0;
  }
  function vfx(k, x, y, r, t, a, c) {
    if (W.vfN >= MAXV) return null;
    const v = W.vf[W.vfN++];
    v.k = k; v.x = x; v.y = y; v.r = r; v.t = v.max = t; v.a = a || 0; v.n = 0; v.c = c || 0;
    return v;
  }
  W.vfx = vfx;
  function bits(x, y, n, c) {
    for (let i = 0; i < n && W.fxN < MAXF; i++) {
      const f = W.fx[W.fxN++], a = rnd() * 6.283, v = 50 + rnd() * 130;
      f.x = x; f.y = y; f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v - 40; f.life = f.max = 0.35 + rnd() * 0.25; f.c = c; f.s = 0.6 + rnd() * 0.7;
    }
  }
  function number(x, y, v, c) {
    if (W.nmN >= MAXN) return;
    const n = W.nm[W.nmN++];
    n.x = x + (rnd() - 0.5) * 10; n.y = y; n.v = Math.max(1, Math.round(v)); n.c = c; n.t = 0.55;
  }
  function gem(x, y, v) {
    if (W.gmN >= MAXG) { W.gm[(rnd() * W.gmN) | 0].v += v; return; }
    const g = W.gm[W.gmN++];
    g.x = x; g.y = y; g.v = v; g.mag = false; g.t = 0;
  }
  W.gem = gem;
  function pickup(k, x, y, v) { if (W.pk.length < 40) W.pk.push({ k: k, x: x, y: y, v: v || 0, mag: false, t: 0 }); }

  // ---- 맞히기 ----
  function hurt(e, dmg, w, nx, ny, kb) {
    if (e.dead) return;
    const p = W.p;
    let c = false;
    if (rnd() < p.crit) { dmg *= 2; c = true; }
    dmg *= p.might;
    e.hp -= dmg; e.fl = 0.1;
    if (w) w.dealt += dmg;
    if (kb) { const k = kb * (1 - e.kbr); e.kx += nx * k; e.ky += ny * k; }
    if (W.nmN < 34 || c) number(e.x, e.y - e.r - 4, dmg, c);
    if (e.hp <= 0) kill(e, w); else sfx('hit');
  }
  W.hurt = hurt;
  function kill(e, w) {
    if (e.dead) return;
    e.dead = true;
    if (W.onKill) W.onKill(e);   // 그리기 쪽 꾸밈(퐁 연기)만 알린다. 게임 계산에는 쓰지 않는다
    const p = W.p, d = e.d;
    W.kills++;
    const cx = SW.Save.data.codex.en; cx[d.id] = (cx[d.id] || 0) + 1;
    bits(e.x, e.y, e.boss ? 24 : e.elite ? 10 : (W.fxN < 180 ? 4 : 2), (e.uid % 5));
    sfx('pop');
    if (d.id === 'gold') { W.goldK++; for (let i = 0; i < 8; i++) pickup('coin', e.x + (rnd() - 0.5) * 50, e.y + (rnd() - 0.5) * 50, 5); gem(e.x, e.y, e.xp); return; }
    gem(e.x, e.y, e.xp * (e.elite ? 10 : 1));
    if (d.split) for (let i = 0; i < 3; i++) W.spawn(d.split, e.x + (rnd() - 0.5) * 24, e.y + (rnd() - 0.5) * 24);
    if (e.boss) {
      W.bossKills++;
      const i = W.bosses.indexOf(e); if (i >= 0) W.bosses.splice(i, 1);
      pickup('chest', e.x, e.y); pickup('coin', e.x + 30, e.y, 25); pickup('heart', e.x - 30, e.y);
      W.shake = 0.4; vfx(0, e.x, e.y, 160, 0.5, 0, 1);
      SW.hook.on('bossdown', d.name);
      if (W.mode === 'rush') { giveLv(SW.RUSH.bonusLv); W.rrest = W.rk >= SW.RUSH.n ? 3 : SW.RUSH.rest; }
      return;
    }
    if (e.elite) { pickup('chest', e.x, e.y); return; }
    const r = rnd();
    if (r < 0.016 * p.greed) pickup('coin', e.x, e.y, 1);
    else if (r < 0.016 * p.greed + 0.005) { if (p.hp < p.maxHp) pickup('heart', e.x, e.y); }
    else if (r < 0.016 * p.greed + 0.0065) pickup('magnet', e.x, e.y);
    else if (r < 0.016 * p.greed + 0.0072) pickup('bell', e.x, e.y);
    else if (r < 0.016 * p.greed + 0.008) pickup('candy', e.x, e.y);
    if (w && w.evo && w.s.heal && p.hp < p.maxHp) { p.healAcc += 0.25; }
  }
  // 원 안의 모두를 맞힌다. hi>=0 이면 같은 무기로 hcd 초 안에 다시 맞지 않는다.
  function hitCircle(x, y, r, dmg, w, hi, hcd, kb, slow) {
    const n = near(x, y, r + 30, BB);
    let c = 0;
    for (let i = 0; i < n; i++) {
      const e = BB[i];
      if (e.dead || e.z > 30) continue;
      const dx = e.x - x, dy = e.y - y, rr = r + e.r, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr) {
        if (hi >= 0) { if (e.hc[hi] > W.t) continue; e.hc[hi] = W.t + hcd; }
        const d = Math.sqrt(d2) || 1;
        if (slow) e.slow = slow;
        hurt(e, dmg, w, dx / d, dy / d, kb);
        c++;
      }
    }
    return c;
  }
  W.hitCircle = hitCircle;
  W.nearest = function (x, y, maxR, mk) {
    let best = null, bd = maxR * maxR;
    for (let i = 0; i < W.enN; i++) {
      const e = W.en[i];
      if (e.dead || (mk && e.mk === mk) || e.z > 30) continue;
      const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best;
  };
  W.inView = function (x, y, m) { const p = W.p; return Math.abs(x - p.x) < W.vw / 2 + m && Math.abs(y - p.y) < W.vh / 2 + m; };
  W.randomInView = function () {
    if (!W.enN) return null;
    for (let i = 0; i < 14; i++) {
      const e = W.en[(rnd() * W.enN) | 0];
      if (!e.dead && W.inView(e.x, e.y, -10)) return e;
    }
    return W.nearest(W.p.x, W.p.y, Math.max(W.vw, W.vh) * 0.6, 0);
  };

  W.hitPlayer = function (dmg) {
    const p = W.p;
    if (p.inv > 0 || W.over || W.god) return;
    dmg = Math.max(1, Math.round(dmg - p.armor));
    p.hp -= dmg; p.inv = 0.6; W.hitCount++; W.hurtFlash = 0.35; W.shake = Math.max(W.shake, 0.22);
    sfx('hurt');
    if (p.hp <= 0) {
      if (p.revives > 0) {
        p.revives--; p.hp = Math.round(p.maxHp * 0.5); p.inv = 2.5;
        hitCircle(p.x, p.y, 280, 80 + W.t * 0.4, null, -1, 0, 600);
        W.ebN = 0;
        vfx(0, p.x, p.y, 280, 0.6, 0, 1);
        SW.hook.on('revive');
      } else { p.hp = 0; W.over = true; }
    }
  };
  function addXp(v) {
    const p = W.p;
    p.xp += v * p.growth * (W.mode === 'rush' ? SW.RUSH.growth : 1);
    while (p.xp >= p.next) { p.xp -= p.next; p.lv++; p.next = xpNext(p.lv); W.pendingLv++; }
  }
  W.addXp = addXp;

  // ---- 등장 ----
  function pickMix(wv) {
    let r = rnd() * wv.sum;
    for (let i = 0; i < wv.mix.length; i++) { r -= wv.mix[i][1]; if (r < 0) return wv.mix[i][0]; }
    return wv.mix[0][0];
  }
  function curWave() {
    const w = W.stage.waves;
    if (W.mode === 'rush') return w[SW.RUSH.wave[Math.max(0, Math.min(W.rk, SW.RUSH.n) - 1)]];
    return w[Math.min(w.length - 1, (W.t / 60) | 0)];
  }
  // 대장 연속 도전: 대장이 없으면 잠깐 쉬었다가 다음 대장. 다섯을 다 물리치면 이긴다.
  function rushStep(dt) {
    if (W.bosses.length) return;
    W.rrest -= dt;
    if (W.rrest > 0) return;
    if (W.rk >= SW.RUSH.n) { W.won = true; return; }
    spawnBoss(W.rk, SW.RUSH.hp[W.rk]);
    W.rk++;
  }
  function spawnBoss(slot, hpK) {
    const id = W.stage.boss[slot % 5];
    spawnPos(SP, 20);
    const e = W.spawn(id, SP.x, SP.y);
    if (!e) return;
    let hp = SW.BOSS_HP[Math.min(4, slot)] * W.stage.hp;
    if (slot > 4) hp *= Math.pow(1.5, slot - 4);
    if (hpK) { hp *= hpK; e.dmg *= SW.RUSH.dmg; }
    e.boss = true; e.hp = e.mhp = hp; e.t1 = 1.5; e.st = 0; e.slot = slot; e.xp = e.d.xp;
    W.bosses.push(e);
    sfx('boss');
    SW.hook.on('boss', W.mode === 'rush' ? (slot + 1) + '/' + SW.RUSH.n + ' · ' + e.d.name : e.d.name);
  }
  function spawnElite() {
    const wv = curWave();
    let id = pickMix(wv);
    if (SW.ENEMIES[id].ai !== 'chase' && SW.ENEMIES[id].ai !== 'drift') id = wv.mix[0][0];
    spawnPos(SP, 0);
    const e = W.spawn(id, SP.x, SP.y);
    if (!e) return;
    e.elite = true; e.hp = e.mhp = e.mhp * 9 + 60 + W.t * 0.6; e.r *= 1.5; e.dmg *= 1.3; e.kbr = 0.9; e.ai = AI.chase; e.spd = Math.max(e.spd * 0.9, 50);
  }
  function doEvent(ev) {
    const p = W.p, k = ev[1];
    if (k === 'boss') spawnBoss(ev[2]);
    else if (k === 'elite') spawnElite();
    else if (k === 'gold') {
      const a = rnd() * 6.283, e = W.spawn('gold', p.x + Math.cos(a) * 190, p.y + Math.sin(a) * 190);
      if (e) { e.t1 = 22; e.hp = e.mhp = 50 + W.t * 0.9; }
    } else if (k === 'swarm') {
      spawnPos(SP, 30);
      for (let i = 0; i < ev[3]; i++) W.spawn(ev[2], SP.x + (rnd() - 0.5) * 180, SP.y + (rnd() - 0.5) * 180);
    } else if (k === 'ring') {
      const R = Math.min(W.vw, W.vh) * 0.5 + 70, n = ev[3], a0 = rnd() * 6.283;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; W.spawn(ev[2], p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); }
    } else if (k === 'line') {
      const lines = ev[3] > 12 ? 2 : 1, per = Math.ceil(ev[3] / lines);
      for (let L = 0; L < lines; L++) {
        const a = rnd() * 6.283, dx = Math.cos(a), dy = Math.sin(a), off = (rnd() - 0.5) * 120;
        const far = Math.hypot(W.vw, W.vh) / 2 + 60;
        const bx = p.x - dy * off, by = p.y + dx * off;
        zone(1, bx - dx * far, by - dy * far, 0, 1.3, 0, bx + dx * far, by + dy * far, 30);
        for (let i = 0; i < per; i++) {
          const dd = far + 240 + i * 44, e = W.spawn(ev[2], bx - dx * dd, by - dy * dd);
          if (e) { e.a = a; e.t1 = (dd + far + 200) / e.d.spd; e.spd = e.d.spd; }
        }
      }
      sfx('warn');
    }
  }

  // ---- 대장 ----
  function ring(e, n, off, spd) {
    for (let i = 0; i < n; i++) { const a = off + i / n * 6.283; ebullet(e.x, e.y, Math.cos(a) * spd, Math.sin(a) * spd, e.dmg * 0.6); }
  }
  function bossAI(e, dt, dx, dy, d) {
    const p = W.p, nx = dx / d, ny = dy / d;
    let mx = 0, my = 0;
    if (e.st === 0) {
      mx = nx * e.spd; my = ny * e.spd; e.t1 -= dt;
      if (e.t1 <= 0 && d < Math.max(W.vw, W.vh) * 0.75) {
        const pat = e.d.pat[e.bi % e.d.pat.length].split(':'); e.bi++;
        e.pat = pat[0]; e.pa = pat[1] || ''; e.pb = +pat[2] || 0; e.st = 1; e.t2 = 0; e.c1 = 0;
        if (e.pat === 'jump') { e.tx = p.x; e.ty = p.y; e.sx = e.x; e.sy = e.y; zone(0, p.x, p.y, e.r + 50, 1.0, e.dmg * 1.2); sfx('warn'); }
        else if (e.pat === 'dash') { e.tx = nx; e.ty = ny; zone(1, e.x, e.y, 0, 0.9, 0, e.x + nx * 470, e.y + ny * 470, e.r * 2); sfx('warn'); }
        else if (e.pat === 'ring') ring(e, +e.pa, rnd() * 6.283, 115);
        else if (e.pat === 'summon') { for (let i = 0; i < e.pb; i++) { const a = i / e.pb * 6.283; W.spawn(e.pa, e.x + Math.cos(a) * (e.r + 30), e.y + Math.sin(a) * (e.r + 30)); } }
      }
    } else {
      e.t2 += dt;
      const pt = e.pat;
      let done = false;
      if (pt === 'jump') {
        const k = Math.min(1, e.t2 / 1.0);
        e.x = e.sx + (e.tx - e.sx) * k; e.y = e.sy + (e.ty - e.sy) * k; e.z = Math.sin(k * Math.PI) * 130;
        if (k >= 1) { e.z = 0; W.shake = Math.max(W.shake, 0.3); done = true; }
        return done ? endPat(e) : 0;
      } else if (pt === 'dash') {
        if (e.t2 > 0.9) { mx = e.tx * 940; my = e.ty * 940; }
        if (e.t2 > 1.4) done = true;
      } else if (pt === 'ring') {
        if (e.c1 === 0 && e.t2 > 0.5) { e.c1 = 1; ring(e, +e.pa, rnd() * 6.283, 115); }
        if (e.t2 > 0.9) done = true;
      } else if (pt === 'spiral') {
        e.t1 -= dt;
        if (e.t1 <= 0) { e.t1 = 0.15; e.a += 0.5; ebullet(e.x, e.y, Math.cos(e.a) * 105, Math.sin(e.a) * 105, e.dmg * 0.6); ebullet(e.x, e.y, -Math.cos(e.a) * 105, -Math.sin(e.a) * 105, e.dmg * 0.6); }
        if (e.t2 > 2.4) done = true;
      } else if (pt === 'aim') {
        if (e.t2 > e.c1 * 0.55 && e.c1 < 3) {
          e.c1++;
          const n = +e.pa, a0 = Math.atan2(dy, dx);
          for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.2; ebullet(e.x, e.y, Math.cos(a) * 135, Math.sin(a) * 135, e.dmg * 0.6); }
        }
        if (e.t2 > 2.0) done = true;
        mx = nx * e.spd * 0.4; my = ny * e.spd * 0.4;
      } else if (pt === 'strike') {
        const n = +e.pa;
        if (e.c1 < n && e.t2 > e.c1 * 0.16) {
          const first = e.c1 === 0; e.c1++;
          zone(0, p.x + (first ? 0 : (rnd() - 0.5) * 240), p.y + (first ? 0 : (rnd() - 0.5) * 240), 56, 0.95, e.dmg);
          sfx('warn');
        }
        if (e.t2 > n * 0.16 + 0.8) done = true;
        mx = nx * e.spd * 0.5; my = ny * e.spd * 0.5;
      } else if (e.t2 > 0.6) done = true;
      if (done) endPat(e);
    }
    e.x += (mx + e.kx) * dt; e.y += (my + e.ky) * dt; e.kx *= 0.85; e.ky *= 0.85;
    return 0;
  }
  function endPat(e) { e.st = 0; e.t1 = W.t > 900 ? 1.4 : 2.2; e.z = 0; return 0; }

  // ---- 한 걸음 ----
  W.step = function (dt) {
    if (W.over) return;
    const p = W.p, st = W.stage;
    const t0 = W.t; W.t += dt;
    if (t0 < 60 && W.t >= 60 && W.hitCount === 0) W.noHit60 = true;
    if (t0 < 900 && W.t >= 900 && W.mode !== 'rush') W.won = true;

    // 용사
    let ix = W.inX, iy = W.inY, l = Math.hypot(ix, iy);
    if (l > 1) { ix /= l; iy /= l; l = 1; }
    const sp = 150 * p.spdMul * (p.chill > 0 ? 0.62 : 1);
    if (st.slip) { const k = Math.min(1, 3.2 * dt); p.vx += (ix * sp - p.vx) * k; p.vy += (iy * sp - p.vy) * k; }
    else { p.vx = ix * sp; p.vy = iy * sp; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (l > 0.1) { p.dirx = ix / l; p.diry = iy / l; if (Math.abs(ix) > 0.12) p.face = ix > 0 ? 1 : -1; p.walk += dt * 9 * l; p.moving = true; } else p.moving = false;
    const oc = st.obC, pcx = Math.floor(p.x / oc), pcy = Math.floor(p.y / oc);
    for (let cy = pcy - 1; cy <= pcy + 1; cy++) for (let cx = pcx - 1; cx <= pcx + 1; cx++) {
      if (!W.ob(cx, cy, OB)) continue;
      const dx = p.x - OB.x, dy = p.y - OB.y, rr = OB.r * 0.78 + p.r, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1; p.x = OB.x + dx / d * rr; p.y = OB.y + dy / d * rr; if (st.slip) { p.vx *= 0.9; p.vy *= 0.9; } }
    }
    // 한자리에 오래 서 있으면 먹구름이 번개 장난을 친다 (가만히 서서 버티기 막기).
    const ax = p.x - W.idleX, ay = p.y - W.idleY;
    if (ax * ax + ay * ay > 90 * 90) { W.idleX = p.x; W.idleY = p.y; W.idleT = 0; }
    else {
      W.idleT += dt;
      if (W.idleT > 20) {
        W.idleT -= 2; zone(0, p.x, p.y, 64, 1.0, 10 + W.t * 0.05 + p.armor); sfx('warn');
        if (!W.idleSaid) { W.idleSaid = true; SW.hook.on('idle'); }
      }
    }
    if (p.inv > 0) p.inv -= dt;
    if (p.chill > 0) p.chill -= dt;
    if (p.regen > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    if (p.healAcc >= 1) { const h = Math.floor(p.healAcc); p.healAcc -= h; p.hp = Math.min(p.maxHp, p.hp + h); }

    // 등장
    if (W.mode === 'rush') rushStep(dt);
    else while (W.evIdx < SW.EVENTS.length && W.t >= SW.EVENTS[W.evIdx][0]) doEvent(SW.EVENTS[W.evIdx++]);
    if (W.t >= 900 && W.mode !== 'rush') {
      W.endT -= dt;
      if (W.endT <= 0) {
        W.endT = 30; W.endN++;
        if (W.endN % 4 === 0) spawnBoss(4 + W.endN / 4);
        else { spawnElite(); spawnElite(); doEvent([0, ['swarm', 'ring', 'line'][W.endN % 3], ['bat', 'acorn', 'hog'][W.endN % 3], 24 + W.endN * 2]); }
      }
    }
    const wv = curWave();
    let rate = wv.rate * (st.rate || 1), cap = wv.cap;
    if (W.mode === 'rush') { rate *= SW.RUSH.rate; cap = Math.round(cap * 0.7); }
    else if (W.t > 900) { rate *= 1 + (W.t - 900) / 300; cap = 460; }
    if (W.enN < cap * 0.35) rate *= 1.6;
    W.spawnAcc += rate * dt;
    while (W.spawnAcc >= 1) {
      W.spawnAcc -= 1;
      if (W.enN >= cap) continue;
      spawnPos(SP, 0);
      W.spawn(pickMix(wv), SP.x, SP.y);
    }

    // 장난꾸러기
    const far = Math.hypot(W.vw, W.vh) / 2 + 320, en = W.en;
    for (let i = 0; i < W.enN; i++) {
      const e = en[i];
      if (e.dead) continue;
      if (e.fl > 0) e.fl -= dt;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (e.ai === AI.boss) { if (d > far + 300) { spawnPos(SP, 20); e.x = SP.x; e.y = SP.y; } bossAI(e, dt, dx, dy, d); continue; }
      const nx = dx / d, ny = dy / d;
      let s = e.spd, mx = 0, my = 0;
      if (e.slow > 0) { e.slow -= dt; s *= 0.5; }
      switch (e.ai) {
        case AI.chase: mx = nx * s; my = ny * s; break;
        case AI.drift: { e.wob += dt * 3; const k = Math.sin(e.wob) * 0.7; mx = (nx - ny * k) * s; my = (ny + nx * k) * s; break; }
        case AI.zig: { e.wob += dt * 4.5; const k = Math.sin(e.wob) * 1.3; mx = (nx - ny * k) * s; my = (ny + nx * k) * s; break; }
        case AI.shoot: case AI.shoot3: {
          const f = d > 250 ? 1 : d < 170 ? -0.8 : 0;
          mx = nx * s * f - ny * s * 0.45 * e.c1; my = ny * s * f + nx * s * 0.45 * e.c1;
          e.t1 -= dt;
          if (e.t1 <= 0 && d < 430) {
            e.t1 = 2.8 + rnd();
            if (e.ai === AI.shoot) ebullet(e.x, e.y, nx * 125, ny * 125, e.dmg);
            else { const a0 = Math.atan2(dy, dx); for (let k = -1; k <= 1; k++) ebullet(e.x, e.y, Math.cos(a0 + k * 0.28) * 115, Math.sin(a0 + k * 0.28) * 115, e.dmg); }
          }
          break;
        }
        case AI.charge: mx = Math.cos(e.a) * s; my = Math.sin(e.a) * s; e.t1 -= dt; if (e.t1 <= 0) { e.dead = e.gone = true; } break;
        case AI.bomb:
          if (e.st === 0) { mx = nx * s; my = ny * s; if (d < 62) { e.st = 1; e.t1 = 0.9; zone(0, e.x, e.y, 76, 0.9, e.dmg); sfx('warn'); } }
          else { e.t1 -= dt; if (e.t1 <= 0) { kill(e, null); W.kills--; } }
          break;
        case AI.flee:
          if (d < 230) { mx = -nx * s; my = -ny * s; } else { e.wob += dt; mx = Math.cos(e.wob) * 30; my = Math.sin(e.wob * 1.3) * 30; }
          e.t1 -= dt; if (e.t1 <= 0) { e.dead = e.gone = true; }
          break;
        case AI.hop:
          e.t1 -= dt;
          if (e.st === 0) { mx = nx * s * 0.3; my = ny * s * 0.3; if (e.t1 <= 0) { e.st = 1; e.t1 = 0.4; e.tx = nx; e.ty = ny; } }
          else { mx = e.tx * s * 3.4; my = e.ty * s * 3.4; if (e.t1 <= 0) { e.st = 0; e.t1 = 0.6 + rnd() * 0.4; } }
          break;
      }
      e.x += (mx + e.kx) * dt; e.y += (my + e.ky) * dt; e.kx *= 0.86; e.ky *= 0.86;
      if (d > far && e.ai !== AI.charge && e.ai !== AI.flee) { spawnPos(SP, 0); e.x = SP.x; e.y = SP.y; }
    }
    buildGrid();
    if ((W.sepFlip ^= 1)) separate();

    // 닿았나
    if (p.inv <= 0) {
      const n = near(p.x, p.y, 44, BA);
      for (let i = 0; i < n; i++) {
        const e = BA[i];
        if (e.dead || e.z > 20 || e.dmg <= 0) continue;
        const dx = e.x - p.x, dy = e.y - p.y, rr = e.r * 0.8 + p.r * 0.8;
        if (dx * dx + dy * dy < rr * rr) { if (e.d.chill) p.chill = 1.5; W.hitPlayer(e.dmg); break; }
      }
    }

    SW.weaponsTick(dt);
    projTick(dt);

    // 장난 구슬
    for (let i = W.ebN - 1; i >= 0; i--) {
      const b = W.eb[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      const dx = b.x - p.x, dy = b.y - p.y;
      let rm = b.life <= 0;
      if (!rm && dx * dx + dy * dy < (b.r + p.r * 0.7) * (b.r + p.r * 0.7)) { if (p.inv <= 0) { W.hitPlayer(b.dmg); rm = true; } }
      if (rm) { W.eb[i] = W.eb[--W.ebN]; W.eb[W.ebN] = b; }
    }
    // 미리 알림 자리
    for (let i = W.znN - 1; i >= 0; i--) {
      const z = W.zn[i];
      z.t -= dt;
      if (z.t <= 0) {
        if (z.k === 0) {
          const dx = z.x - p.x, dy = z.y - p.y;
          if (z.dmg > 0 && dx * dx + dy * dy < (z.r + p.r * 0.5) * (z.r + p.r * 0.5)) W.hitPlayer(z.dmg);
          vfx(3, z.x, z.y, z.r, 0.3);
          sfx('nova');
        }
        W.zn[i] = W.zn[--W.znN]; W.zn[W.znN] = z;
      }
    }
    // 경험 조각
    const mg2 = p.magnet * p.magnet;
    for (let i = W.gmN - 1; i >= 0; i--) {
      const g = W.gm[i], dx = p.x - g.x, dy = p.y - g.y, d2 = dx * dx + dy * dy;
      if (g.mag || d2 < mg2) {
        g.mag = true; g.t += dt;
        const d = Math.sqrt(d2) || 1, v = (360 + g.t * 700) * dt;
        if (d < 16 + v) { addXp(g.v); sfx('gem'); W.gm[i] = W.gm[--W.gmN]; W.gm[W.gmN] = g; continue; }
        g.x += dx / d * v; g.y += dy / d * v;
      }
    }
    // 떨어진 것
    for (let i = W.pk.length - 1; i >= 0; i--) {
      const k = W.pk[i], dx = p.x - k.x, dy = p.y - k.y, d2 = dx * dx + dy * dy;
      if (k.k === 'coin' && (k.mag || d2 < mg2)) { k.mag = true; k.t += dt; const d = Math.sqrt(d2) || 1, v = (300 + k.t * 600) * dt; k.x += dx / d * Math.min(v, d); k.y += dy / d * Math.min(v, d); }
      if (d2 < 26 * 26) {
        W.pk.splice(i, 1);
        if (k.k === 'coin') { W.coins += k.v; sfx('coin'); }
        else if (k.k === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 30); sfx('pick'); number(p.x, p.y - 30, 30, true); }
        else if (k.k === 'magnet') { for (let j = 0; j < W.gmN; j++) W.gm[j].mag = true; sfx('pick'); }
        else if (k.k === 'bell') {
          for (let j = 0; j < W.enN; j++) { const e = en[j]; if (!e.dead && !e.boss && W.inView(e.x, e.y, 20)) hurt(e, e.elite ? e.mhp * 0.3 : e.mhp + 1, null, 0, 0, 0); }
          vfx(0, p.x, p.y, Math.max(W.vw, W.vh) * 0.6, 0.5, 0, 1); sfx('nova');
        } else if (k.k === 'candy') {
          // 꽁꽁 사탕: 화면 안 장난꾸러기(대장 빼고)가 5초 동안 느려진다
          for (let j = 0; j < W.enN; j++) { const e = en[j]; if (!e.dead && !e.boss && W.inView(e.x, e.y, 20)) e.slow = Math.max(e.slow, 5); }
          vfx(0, p.x, p.y, Math.max(W.vw, W.vh) * 0.55, 0.6, 0, 3); sfx('pick'); SW.hook.on('candy');
        } else if (k.k === 'chest') W.openChest();
      }
    }
    // 조각·숫자·효과
    for (let i = W.fxN - 1; i >= 0; i--) {
      const f = W.fx[i];
      f.life -= dt;
      if (f.life <= 0) { W.fx[i] = W.fx[--W.fxN]; W.fx[W.fxN] = f; continue; }
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt;
    }
    for (let i = W.nmN - 1; i >= 0; i--) {
      const n = W.nm[i];
      n.t -= dt; n.y -= 40 * dt;
      if (n.t <= 0) { W.nm[i] = W.nm[--W.nmN]; W.nm[W.nmN] = n; }
    }
    for (let i = W.vfN - 1; i >= 0; i--) {
      const v = W.vf[i];
      v.t -= dt;
      if (v.t <= 0) { W.vf[i] = W.vf[--W.vfN]; W.vf[W.vfN] = v; }
    }
    if (W.shake > 0) W.shake -= dt;
    if (W.hurtFlash > 0) W.hurtFlash -= dt;
    if (W.lvFlash > 0) W.lvFlash -= dt;
    // 치우기
    for (let i = W.enN - 1; i >= 0; i--) {
      const e = en[i];
      if (e.dead) { en[i] = en[--W.enN]; en[W.enN] = e; }
    }
  };

  // ---- 탄 ----
  function bulletHit(q) {
    const n = near(q.x, q.y, q.r + 30, BA);
    for (let i = 0; i < n; i++) {
      const e = BA[i];
      if (e.dead || e.z > 30) continue;
      const dx = e.x - q.x, dy = e.y - q.y, rr = e.r + q.r;
      if (dx * dx + dy * dy < rr * rr) {
        const u = e.uid, h = q.h;
        if (h[0] === u || h[1] === u || h[2] === u || h[3] === u || h[4] === u || h[5] === u) continue;
        h[q.hn++ % 6] = u;
        const l = Math.hypot(q.vx, q.vy) || 1;
        hurt(e, q.dmg, q.w, q.vx / l, q.vy / l, 70);
        if (q.boom) { hitCircle(q.x, q.y, q.boom, q.dmg * 0.5, q.w, -1, 0, 40); vfx(0, q.x, q.y, q.boom, 0.2, 0, 2); }
        if (--q.pierce < 0) { q.life = 0; return; }
      }
    }
  }
  function touching(q, rad) {
    const n = near(q.x, q.y, rad + 30, BA);
    for (let i = 0; i < n; i++) {
      const e = BA[i];
      if (e.dead || e.z > 30) continue;
      const dx = e.x - q.x, dy = e.y - q.y, rr = e.r + rad;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
    return false;
  }
  function projTick(dt) {
    const p = W.p, hw = W.vw / 2, hh = W.vh / 2;
    for (let i = W.pjN - 1; i >= 0; i--) {
      const q = W.pj[i];
      q.life -= dt; q.t += dt;
      if (q.life > 0) switch (q.k) {
        case PK.STAR: case PK.TAIL: case PK.METEOR:
          q.x += q.vx * dt; q.y += q.vy * dt; bulletHit(q); break;
        case PK.BALL: {
          q.x += q.vx * dt; q.y += q.vy * dt;
          let b = false;
          if (q.x < p.x - hw + q.r && q.vx < 0) { q.vx = -q.vx; b = true; } else if (q.x > p.x + hw - q.r && q.vx > 0) { q.vx = -q.vx; b = true; }
          if (q.y < p.y - hh + q.r && q.vy < 0) { q.vy = -q.vy; b = true; } else if (q.y > p.y + hh - q.r && q.vy > 0) { q.vy = -q.vy; b = true; }
          if (b && q.evo) { hitCircle(q.x, q.y, 60 * q.area, q.dmg, q.w, -1, 0, 120); vfx(0, q.x, q.y, 60 * q.area, 0.25, 0, 2); }
          hitCircle(q.x, q.y, q.r, q.dmg, q.w, q.hi, 0.3, 90);
          break;
        }
        case PK.BOOM: {
          q.a += dt * 14;
          if (q.st === 0) {
            const l = Math.hypot(q.vx, q.vy) || 1, dec = 620 * dt;
            if (l <= dec) q.st = 1; else { q.vx -= q.vx / l * dec; q.vy -= q.vy / l * dec; }
          } else {
            const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1;
            q.st += dt;
            const v = Math.min(700, 120 + q.st * 700);
            q.vx = dx / d * v; q.vy = dy / d * v;
            if (d < 20) q.life = 0;
          }
          q.x += q.vx * dt; q.y += q.vy * dt;
          hitCircle(q.x, q.y, q.r, q.dmg, q.w, q.hi, 0.28, 50);
          break;
        }
        case PK.PATCH:
          q.st -= dt;
          if (q.st <= 0) { q.st = 0.15; hitCircle(q.x, q.y, q.r, q.dmg, q.w, q.hi, 0.45, 0, q.slow); }
          break;
        case PK.BUBBLE:
          q.a += dt * 2; q.x += (q.vx + Math.cos(q.a) * 14) * dt; q.y += (q.vy + Math.sin(q.a * 1.3) * 14) * dt;
          if (q.t > 0.25 && touching(q, q.r)) q.life = 0;
          break;
        case PK.MINE:
          q.st -= dt;
          if (q.t > 0.4 && q.st <= 0) { q.st = 0.1; if (touching(q, 20)) q.life = 0; }
          break;
        case PK.RAIN: break;
      }
      if (q.life <= 0) {
        if (q.k === PK.BUBBLE || (q.k === PK.MINE && q.t < q.max - 0.01)) { hitCircle(q.x, q.y, 62 * q.area, q.dmg, q.w, -1, 0, q.k === PK.BUBBLE ? 420 : 160); vfx(0, q.x, q.y, 62 * q.area, 0.25, 0, q.k === PK.BUBBLE ? 3 : 1); sfx('nova'); }
        else if (q.k === PK.RAIN) {
          hitCircle(q.x, q.y, 46 * q.area, q.dmg, q.w, -1, 0, 80); vfx(0, q.x, q.y, 46 * q.area, 0.25, 0, 0);
          if (q.evo) { const b = shoot(PK.PATCH, q.x, q.y, 0, 0, 34 * q.area, q.dmg * 0.25, 2.2, 0, q.w); if (b) b.hue = 7; }
        }
        W.pj[i] = W.pj[--W.pjN]; W.pj[W.pjN] = q;
      }
    }
  }

  // ---- 레벨 업 카드 ----
  function evoReady(w) {
    const d = SW.WEAPONS[w.id];
    if (w.evo || w.lv < 8 || !d.evo) return false;
    const ev = SW.EVOS[d.evo];
    return W.plv(ev.with) >= SW.PASSIVES[ev.with].max;
  }
  W.evoReady = evoReady;
  function upText(d, lv) {
    const u = d.up[lv - 2], a = [];
    if (u.dmg) a.push('힘 +' + u.dmg);
    if (u.n) a.push('개수 +' + u.n);
    if (u.cd) a.push('더 자주');
    if (u.area) a.push('범위 +' + Math.round(u.area * 100) + '%');
    if (u.dur) a.push('더 오래');
    if (u.pierce) a.push('뚫기 +' + u.pierce);
    if (u.chain) a.push('이어 맞기 +' + u.chain);
    return a.join(', ');
  }
  W.upText = upText;
  function linked(pid) {
    // 이 보조 능력과 짝이 되는 무기를 갖고 있으면 그 무기 이름.
    const ws = W.p.weapons;
    for (let i = 0; i < ws.length; i++) { const d = SW.WEAPONS[ws[i].id]; if (!ws[i].evo && d.evo && SW.EVOS[d.evo].with === pid) return d.name; }
    return '';
  }
  W.makeCards = function () {
    const p = W.p, out = [], opts = [], open = SW.Save.data.weapons;
    p.weapons.forEach(function (w) { if (evoReady(w)) { const ev = SW.EVOS[SW.WEAPONS[w.id].evo]; out.push({ type: 'evo', id: ev.id, wid: w.id, name: ev.name, txt: ev.d, tag: '진화!' }); } });
    p.weapons.forEach(function (w) { if (!w.evo && w.lv < 8) opts.push({ type: 'w', id: w.id, wt: 1.6, lv: w.lv + 1 }); });
    if (p.weapons.length < 6) SW.WLIST.forEach(function (id) { if (open[id] && !W.findW(id)) opts.push({ type: 'w', id: id, wt: 1, lv: 1 }); });
    p.passives.forEach(function (a) { if (a.lv < SW.PASSIVES[a.id].max) opts.push({ type: 'p', id: a.id, wt: linked(a.id) ? 2.2 : 1.4, lv: a.lv + 1 }); });
    if (p.passives.length < 6) SW.PLIST.forEach(function (id) { if (!W.plv(id)) opts.push({ type: 'p', id: id, wt: linked(id) ? 1.6 : 1, lv: 1 }); });
    while (out.length < 3 && opts.length) {
      let sum = 0; opts.forEach(function (o) { sum += o.wt; });
      let r = rnd() * sum, k = 0;
      for (; k < opts.length - 1; k++) { r -= opts[k].wt; if (r < 0) break; }
      const o = opts.splice(k, 1)[0];
      if (o.type === 'w') {
        const d = SW.WEAPONS[o.id];
        const c = { type: 'w', id: o.id, name: d.name, lv: o.lv, txt: o.lv === 1 ? d.d : upText(d, o.lv), tag: o.lv === 1 ? '새 무기' : o.lv + '단계' };
        if (o.lv > 1 && o.lv < 8 && rnd() < 0.03 + (p.luck - 1) * 0.25) { c.bonus = 1; c.tag = '행운! ' + (o.lv + 1) + '단계'; c.txt += ' · ' + upText(d, o.lv + 1); }
        out.push(c);
      } else {
        const d = SW.PASSIVES[o.id], lk = linked(o.id);
        out.push({ type: 'p', id: o.id, name: d.name, lv: o.lv, txt: d.d, tag: o.lv === 1 ? '새 능력' : o.lv + '단계', link: lk });
      }
    }
    if (out.length < 3) out.push({ type: 'heal', id: 'heal', name: '따끈한 코코아', txt: '체력을 40 채워요', tag: '쉬어 가기' });
    if (out.length < 3) out.push({ type: 'coin', id: 'coin', name: '별 주머니', txt: '별 20개를 받아요', tag: '보너스' });
    return out;
  };
  W.applyCard = function (c) {
    const p = W.p;
    if (c.type === 'w') {
      let w = W.findW(c.id);
      if (!w) w = W.addWeapon(c.id);
      else { w.lv = Math.min(8, w.lv + (c.bonus ? 2 : 1)); W.wcalc(w); }
    } else if (c.type === 'p') {
      let a = null;
      p.passives.forEach(function (x) { if (x.id === c.id) a = x; });
      if (!a) p.passives.push({ id: c.id, lv: 1 }); else a.lv = Math.min(SW.PASSIVES[c.id].max, a.lv + 1);
      W.recalc();
    } else if (c.type === 'evo') {
      const w = W.findW(c.wid);
      if (w && !w.evo) {
        w.evo = true; W.wcalc(w); w.cd = 0.2; w.on = 0; w.q = 0;
        W.evos++; SW.Save.data.codex.evo[c.id] = 1; SW.Save.data.st.evoN++;
        vfx(0, p.x, p.y, 220, 0.7, 0, 1); sfx('evo');
        SW.hook.on('evo', c.name);
      }
    } else if (c.type === 'heal') p.hp = Math.min(p.maxHp, p.hp + 40);
    else if (c.type === 'coin') W.coins += 20;
  };
  // 보물 상자: 가진 것 가운데 1·3·5개를 한꺼번에 올린다(진화가 되면 진화 먼저).
  W.openChest = function () {
    const p = W.p, r = rnd(), n = r < 0.08 * p.luck ? 5 : r < 0.38 * p.luck ? 3 : 1, items = [];
    for (let i = 0; i < n; i++) {
      let c = null;
      const ws = p.weapons;
      for (let k = 0; k < ws.length && !c; k++) if (evoReady(ws[k])) { const ev = SW.EVOS[SW.WEAPONS[ws[k].id].evo]; c = { type: 'evo', id: ev.id, wid: ws[k].id, name: ev.name, tag: '진화!' }; }
      if (!c) {
        const opts = [];
        ws.forEach(function (w) { if (!w.evo && w.lv < 8) opts.push({ type: 'w', id: w.id, name: SW.WEAPONS[w.id].name, tag: (w.lv + 1) + '단계' }); });
        p.passives.forEach(function (a) { if (a.lv < SW.PASSIVES[a.id].max) opts.push({ type: 'p', id: a.id, name: SW.PASSIVES[a.id].name, tag: (a.lv + 1) + '단계' }); });
        c = opts.length ? opts[(rnd() * opts.length) | 0] : { type: 'coin', id: 'coin', name: '별 주머니', tag: '별 20개' };
      }
      W.applyCard(c); items.push(c);
    }
    const stars = 5 + ((rnd() * 10) | 0);
    W.coins += stars; W.chests++;
    W.chest = { items: items, stars: stars };
    sfx('chest');
  };

  // 판이 끝났을 때 점수와 별.
  W.score = function () {
    if (W.mode === 'rush') return Math.floor((W.kills * 3 + W.bossKills * 800 + (W.won ? 3000 + Math.max(0, 600 - W.t) * 10 : 0)) * W.stage.star);
    return Math.floor((W.t * 10 + W.kills * 3 + W.bossKills * 800 + (W.won ? 5000 : 0)) * W.stage.star);
  };
  W.starsEarned = function () {
    if (W.mode === 'rush') return Math.floor((W.coins * 0.25 + W.bossKills * 30 + (W.won ? 80 : 0)) * W.p.greed * W.stage.star);
    return Math.floor((W.coins + W.t / 6 + W.bossKills * 25 + (W.won ? 150 : 0)) * W.p.greed * W.stage.star);
  };
})();
