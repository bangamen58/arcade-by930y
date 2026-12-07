// 시험용 자동 조종. 게임에는 싣지 않고 시험 스크립트가 끼워 넣는다.
(function () {
  const SW = globalThis.SW, W = SW.W, G = SW.Game;
  const Bot = (SW.Bot = { still: false, endless: false, log: [], evoLog: [], bossLog: [] });
  const OB = { x: 0, y: 0, r: 0, v: 0 };

  const DIRS = [];
  for (let i = 0; i < 16; i++) DIRS.push([Math.cos(i / 16 * 6.2832), Math.sin(i / 16 * 6.2832)]);
  DIRS.push([0, 0]);
  const NE = [];
  let lastDir = 16;
  // 열여섯 방향(과 제자리) 가운데 0.3초 뒤가 가장 덜 위험하고 경험 조각에 가까워지는 쪽을 고른다.
  Bot.move = function () {
    if (Bot.still) { W.inX = W.inY = 0; return; }
    const p = W.p, LOOK = 0.3, sp = 150 * p.spdMul * LOOK;
    NE.length = 0;
    for (let i = 0; i < W.enN; i++) { const e = W.en[i]; if (e.dead || e.dmg <= 0) continue; const dx = e.x - p.x, dy = e.y - p.y; if (dx * dx + dy * dy < 240 * 240 || e.boss) NE.push(e); }
    let tgt = null, bd = 420 * 420;
    for (let i = 0; i < W.gmN; i++) { const g = W.gm[i], dx = g.x - p.x, dy = g.y - p.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; tgt = g; } }
    for (let i = 0; i < W.pk.length; i++) { const g = W.pk[i], dx = g.x - p.x, dy = g.y - p.y, d2 = (dx * dx + dy * dy) * (g.k === 'chest' ? 0.03 : 0.3); if (d2 < bd) { bd = d2; tgt = g; } }
    let best = 16, bs = 1e18;
    for (let k = 0; k < 17; k++) {
      let cx = p.x + DIRS[k][0] * sp, cy = p.y + DIRS[k][1] * sp;
      if (W.stage.slip) { cx = p.x + (p.vx * 0.5 * LOOK + DIRS[k][0] * sp * 0.5) * 1.5; cy = p.y + (p.vy * 0.5 * LOOK + DIRS[k][1] * sp * 0.5) * 1.5; }
      let c = k === lastDir ? -0.02 : 0;
      for (let i = 0; i < NE.length; i++) {
        const e = NE[i];
        let ex = e.x, ey = e.y;
        if (!e.boss) { const dx = p.x - ex, dy = p.y - ey, d = Math.hypot(dx, dy) || 1, mv = Math.min(d, e.spd * LOOK); ex += dx / d * mv; ey += dy / d * mv; }
        const d = Math.hypot(cx - ex, cy - ey) - e.r - 14;
        c += d < 4 ? 40 : 60 / (d * d) * (e.boss ? 4 : 1) + (d < 40 ? 0.5 : 0);
      }
      for (let i = 0; i < W.ebN; i++) {
        const b = W.eb[i];
        if (Math.abs(b.x - p.x) > 170 || Math.abs(b.y - p.y) > 170) continue;
        for (let h = 1; h <= 3; h++) { const d = Math.hypot(cx - (b.x + b.vx * LOOK * h / 2), cy - (b.y + b.vy * LOOK * h / 2)); if (d < 24) c += 30; else if (d < 50) c += 2; }
      }
      for (let i = 0; i < W.znN; i++) {
        const z = W.zn[i];
        if (z.k === 0) { const d = Math.hypot(cx - z.x, cy - z.y); if (d < z.r + 18) c += 25 + (z.r + 18 - d) * 0.3; }
        else {
          const lx = z.x2 - z.x, ly = z.y2 - z.y, l = Math.hypot(lx, ly) || 1, s = Math.abs((cx - z.x) * (-ly / l) + (cy - z.y) * (lx / l)), al = ((cx - z.x) * lx + (cy - z.y) * ly) / l;
          if (s < z.w / 2 + 22 && al > -30 && al < l + 30) c += 25 + (z.w / 2 + 22 - s) * 0.3;
        }
      }
      const oc = W.stage.obC, gx = Math.floor(cx / oc), gy = Math.floor(cy / oc);
      for (let yy = gy - 1; yy <= gy + 1; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) {
        if (!W.ob(xx, yy, OB)) continue;
        if (Math.hypot(cx - OB.x, cy - OB.y) < OB.r * 0.78 + p.r + 4) c += 3;
      }
      if (tgt) c += (Math.hypot(cx - tgt.x, cy - tgt.y) - Math.hypot(p.x - tgt.x, p.y - tgt.y)) / sp * 0.35;
      if (c < bs) { bs = c; best = k; }
    }
    lastDir = best;
    W.inX = DIRS[best][0]; W.inY = DIRS[best][1];
  };
  Bot.pick = function (cards) {
    let bi = 0, bs = -1;
    cards.forEach(function (c, i) {
      let s = 3 + W.rnd() * (Bot.random ? 100 : 2);
      if (c.type === 'evo') s += 100;
      else if (c.type === 'w' && c.lv > 1) s += 6 + (c.id === W.p.hero.w ? 1.5 : 0);
      else if (c.type === 'p' && c.link) s += 5.5;
      else if (c.type === 'w' && W.p.weapons.length < 3) s += 7;
      else if (c.type === 'w') s += 3;
      else if (c.type === 'p' && (c.id === 'might' || c.id === 'haste' || c.id === 'area' || c.id === 'maxhp' || c.id === 'armor')) s += 2;
      if (s > bs) { bs = s; bi = i; }
    });
    return bi;
  };
  // steps 걸음만큼(또는 판이 끝날 때까지) 빨리 감기. 돌려주는 값: 지금 상태.
  Bot.run = function (steps) {
    G.ext = true;
    let lastMin = Math.floor(W.t / 60);
    for (let i = 0; i < steps; i++) {
      const s = G.state;
      if (s === 'play') {
        Bot.move(); G.tick();
        const m = Math.floor(W.t / 60);
        if (m !== lastMin) { lastMin = m; Bot.log.push({ min: m, lv: W.p.lv, hp: Math.round(W.p.hp), en: W.enN, kills: W.kills, dps: Math.round(W.p.weapons.reduce(function (a, w) { return a + w.dealt; }, 0) / W.t), bosses: W.bosses.length, bk: W.bossKills, evos: W.evos }); }
      } else if (s === 'levelup') {
        const c = G.cards[Bot.pick(G.cards)];
        if (c.type === 'evo') Bot.evoLog.push({ t: Math.round(W.t), name: c.name });
        G.choose(G.cards.indexOf(c));
      } else if (s === 'chest') { W.chest.items.forEach(function (c) { if (c.type === 'evo') Bot.evoLog.push({ t: Math.round(W.t), name: c.name, chest: 1 }); }); G.closeChest(); }
      else if (s === 'victory') { if (Bot.endless) G.continueEndless(); else G.finish(); }
      else break;
    }
    return Bot.summary();
  };
  Bot.summary = function () {
    const p = W.p;
    return { state: G.state, t: Math.round(W.t), lv: p.lv, hp: Math.round(p.hp), kills: W.kills, bossKills: W.bossKills, evos: W.evos, won: W.won, en: W.enN,
      weapons: p.weapons.map(function (w) { return w.id + (w.evo ? '*' : w.lv); }).join(' '), passives: p.passives.map(function (a) { return a.id + a.lv; }).join(' ') };
  };

  // 성능 시험: 장난꾸러기 400 + 탄 300 + 경험 조각 500 을 한 화면에 두고 계산·그리기 시간을 잰다.
  Bot.stressSetup = function () {
    G.start('byeol', 0, 777); G.ext = true; W.god = true;
    ['orb', 'rainbow', 'ball', 'nova', 'boomerang'].forEach(function (id) { W.addWeapon(id); });
    W.p.weapons.forEach(function (w) { w.lv = 5; W.wcalc(w); });
    W.t = 400;
    Bot.topUp();
  };
  Bot.topUp = function () {
    const p = W.p, hw = W.vw / 2 - 20, hh = W.vh / 2 - 20, ids = ['jelly', 'bjelly', 'cloud', 'shroom', 'bee', 'burr', 'ghost', 'bat', 'mochi', 'turtle'];
    let guard = 0;
    while (W.enN < 400 && guard++ < 500) {
      const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh;
      if (Math.hypot(x - p.x, y - p.y) < 90) continue;
      const e = W.spawn(ids[(Math.random() * ids.length) | 0], x, y); if (e) e.hp = e.mhp = e.mhp * 3;
    }
    while (W.ebN < 180) { const a = Math.random() * 6.283; W.ebullet(p.x + (Math.random() * 2 - 1) * hw, p.y + (Math.random() * 2 - 1) * hh, Math.cos(a) * 60, Math.sin(a) * 60, 5); }
    guard = 0;
    while (W.pjN < 125 && guard++ < 200) { const a = Math.random() * 6.283; W.shoot(SW.PK.STAR, p.x, p.y, Math.cos(a) * 300, Math.sin(a) * 300, 7, 6, 1.5, 1, W.p.weapons[0]); }
    while (W.gmN < 500) { const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh; if (Math.hypot(x - p.x, y - p.y) > p.magnet + 20) W.gem(x, y, 1 + ((Math.random() * 12) | 0)); }
  };
  Bot.stress = function (frames) {
    const st = [], dr = [];
    let minE = 1e9, minB = 1e9, minG = 1e9;
    for (let i = 0; i < frames; i++) {
      Bot.topUp();
      minE = Math.min(minE, W.enN); minB = Math.min(minB, W.ebN + W.pjN); minG = Math.min(minG, W.gmN);
      W.inX = Math.cos(i / 40); W.inY = Math.sin(i / 40);
      const t0 = performance.now(); W.step(W.DT); const t1 = performance.now(); SW.Render.draw(null); const t2 = performance.now();
      st.push(t1 - t0); dr.push(t2 - t1);
    }
    const stat = function (a) { const s = a.slice().sort(function (x, y) { return x - y; }); return { avg: +(a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(3), p95: +s[Math.floor(s.length * 0.95)].toFixed(3), max: +s[s.length - 1].toFixed(3) }; };
    return { frames: frames, enemies: minE, bullets: minB, gems: minG, step: stat(st), draw: stat(dr) };
  };
  // 실제 화면 주기(rAF)로 seconds 초 동안 돌려 초당 화면 수를 잰다.
  Bot.stressFps = function (seconds) {
    return new Promise(function (res) {
      let n = 0, t0 = performance.now(), worst = 0, prev = t0;
      function f(ts) {
        Bot.topUp(); W.inX = Math.cos(n / 40); W.inY = Math.sin(n / 40);
        W.step(W.DT); SW.Render.draw(null);
        const now = performance.now(); worst = Math.max(worst, now - prev); prev = now; n++;
        if (now - t0 < seconds * 1000) requestAnimationFrame(f); else res({ fps: +(n / ((now - t0) / 1000)).toFixed(1), worstFrameMs: +worst.toFixed(1), frames: n });
      }
      requestAnimationFrame(f);
    });
  };
})();
