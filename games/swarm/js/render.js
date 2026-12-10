// 별빛 용사 — 그리기. 화면에 보이는 것만 그리고, 미리 만든 그림을 다시 쓴다.
(function () {
  const SW = globalThis.SW, W = SW.W, Spr = SW.Spr, PK = SW.PK;
  const TAU = Math.PI * 2;
  const R = (SW.Render = { W: 0, H: 0, dpr: 1, sc: 1, q: 2, safe: { t: 0, r: 0, b: 0, l: 0 } });
  let slowT = 0, slowN = 0, slowHits = 0;
  let cv, ctx, pats = [];
  const OB = { x: 0, y: 0, r: 0, v: 0 }, front = [];
  for (let i = 0; i < 80; i++) front.push({ x: 0, y: 0, r: 0, v: 0 });

  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false });
    R.fit();
    window.addEventListener('resize', R.fit);
    window.addEventListener('orientationchange', function () { setTimeout(R.fit, 250); });
  };
  R.fit = function () {
    const d = Math.min(window.devicePixelRatio || 1, R.q);
    R.dpr = d; R.W = window.innerWidth; R.H = window.innerHeight;
    cv.width = Math.round(R.W * d); cv.height = Math.round(R.H * d);
    cv.style.width = R.W + 'px'; cv.style.height = R.H + 'px';
    R.sc = Math.max(0.55, Math.min(1.6, Math.sqrt(R.W * R.H / 470000), Math.min(R.W, R.H) / 470));
    W.vw = R.W / R.sc; W.vh = R.H / R.sc;
    const p = document.getElementById('safe');
    if (p) { const s = getComputedStyle(p); R.safe = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 }; }
    pats = [];
  };
  // 화면이 계속 버벅이면(1초 평균 45장 아래가 두 번) 그림 해상도를 한 단계 낮춘다. 느린 폰을 위한 안전장치.
  R.perf = function (dt) {
    slowT += dt; slowN++;
    if (slowT < 1) return;
    const avg = slowT / slowN; slowT = 0; slowN = 0;
    if (avg > 0.022) { if (++slowHits >= 2 && R.dpr > 1.01) { slowHits = 0; R.q = Math.max(1, R.dpr - 0.5); R.fit(); } } else slowHits = 0;
  };
  function pat(i) {
    if (!pats[i]) { const q = ctx.createPattern(Spr.ground(i), 'repeat'); if (q.setTransform && window.DOMMatrix) q.setTransform(new DOMMatrix().scale(1 / Spr.PQ)); pats[i] = q; }
    return pats[i];
  }

  const RING = ['255,214,90', '255,255,255', '255,150,80', '140,215,255', '255,110,140'];
  // ---- 꾸밈 조각: 그리기 쪽에서만 쓰고 게임 계산과는 무관하다 (퐁 연기, 발 먼지, 레벨 업 반짝이) ----
  // k: 0 연기, 1 튀는 별, 2 발 먼지, 3 반짝이, 4 고리, 5 꽃종이
  const FXN = 280, rf = [];
  let rfN = 0, lastT = -1, lastLv = 1, lastHurt = 0, dustT = 0, killBudget = 10, rsh = 0, trT = 0, trN = 0;
  const trX = new Float32Array(8), trY = new Float32Array(8);
  for (let i = 0; i < FXN; i++) rf.push({ k: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, max: 1, s: 1, c: 0 });
  function rfx(k, x, y, vx, vy, life, s, c) {
    if (rfN >= FXN) return;
    const f = rf[rfN++]; f.k = k; f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.t = 0; f.max = life; f.s = s; f.c = c || 0;
  }
  function confetti(x, y, n, spd, up) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = spd * (0.4 + Math.random() * 0.6); rfx(5, x, y, Math.cos(a) * v, Math.sin(a) * v * 0.7 - up * (0.6 + Math.random() * 0.6), 0.6 + Math.random() * 0.35, 0.8 + Math.random() * 0.5, (Math.random() * 5) | 0); }
  }
  W.onKill = function (e) {
    if (killBudget <= 0) return;
    const p = W.p;
    if (Math.abs(e.x - p.x) > W.vw / 2 + 40 || Math.abs(e.y - p.y) > W.vh / 2 + 40) return;
    killBudget--;
    rfx(0, e.x, e.y - e.r * 0.2, 0, -16, 0.4, e.boss ? 3 : e.elite ? 1.9 : 0.55 + e.r / 24, e.uid % 3);
    rfx(1, e.x, e.y - e.r * 0.3, (Math.random() - 0.5) * 40, -100, 0.44, e.boss ? 1.7 : 1, 0);
    if (rfN < FXN - 60) confetti(e.x, e.y - e.r * 0.3, 3, 120, 90);
    if (e.boss || e.elite) {
      const n = e.boss ? 12 : 6;
      for (let i = 0; i < n; i++) { const a = i / n * TAU; rfx(0, e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r * 0.7, Math.cos(a) * 70, Math.sin(a) * 50 - 20, 0.55, 1.3, i % 3); rfx(3, e.x, e.y, Math.cos(a + 0.3) * 190, Math.sin(a + 0.3) * 190, 0.6, 1.5, 0); }
      rfx(4, e.x, e.y, 0, 0, 0.5, e.boss ? 210 : 110, 1);
      confetti(e.x, e.y - e.r * 0.4, e.boss ? 30 : 12, e.boss ? 320 : 220, 160);
      rsh = Math.max(rsh, e.boss ? 0.5 : 0.22);
    }
  };
  function rfxStep(dt) {
    const p = W.p;
    killBudget = 10;
    if (rsh > 0) rsh = Math.max(0, rsh - dt);
    if (p.lv > lastLv) {
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; rfx(3, p.x + Math.cos(a) * 20, p.y - 6 + Math.sin(a) * 20, Math.cos(a) * 170, Math.sin(a) * 170, 0.6, 1.2, 0); }
      for (let i = 0; i < 6; i++) rfx(1, p.x + (i - 2.5) * 9, p.y - 10, (i - 2.5) * 22, -150 - (i % 2) * 40, 0.6, 1.3, 0);
      rfx(4, p.x, p.y, 0, 0, 0.45, 95, 0); rfx(4, p.x, p.y, 0, 0, 0.7, 165, 1);
      confetti(p.x, p.y - 14, 22, 230, 200);
      rsh = Math.max(rsh, 0.25);
    }
    lastLv = p.lv;
    if (W.hurtFlash > lastHurt + 0.05) { rfx(4, p.x, p.y, 0, 0, 0.35, 52, 4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; rfx(3, p.x, p.y - 6, Math.cos(a) * 120, Math.sin(a) * 120, 0.35, 1.1, 0); } }
    lastHurt = W.hurtFlash;
    const fast = p.moving && p.vx * p.vx + p.vy * p.vy > 165 * 165;
    if (p.moving) { dustT += dt; if (dustT > (fast ? 0.07 : 0.14)) { dustT = 0; rfx(2, p.x - p.face * 5 + (Math.random() - 0.5) * 6, p.y + 11, -p.face * 22, -10, 0.42, 0.75 + Math.random() * 0.4, 0); } }
    // 빨리 달릴 때 남는 잔상 자리 (0.03초마다 하나씩)
    trT += dt;
    if (!fast) trN = 0;
    else if (trT > 0.03) { trT = 0; for (let i = 7; i > 0; i--) { trX[i] = trX[i - 1]; trY[i] = trY[i - 1]; } trX[0] = p.x; trY[0] = p.y; if (trN < 8) trN++; }
    for (let i = rfN - 1; i >= 0; i--) {
      const f = rf[i];
      f.t += dt;
      if (f.t >= f.max) { rf[i] = rf[--rfN]; rf[rfN] = f; continue; }
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.k === 1) f.vy += 460 * dt; else if (f.k === 3) { f.vx *= 1 - 3 * dt; f.vy *= 1 - 3 * dt; }
      else if (f.k === 5) { f.vy += 380 * dt; f.vx *= 1 - 1.6 * dt; }
    }
  }
  function rfxDraw() {
    const B = Spr.bits[0], CF = Spr.conf;
    for (let i = 0; i < rfN; i++) {
      const f = rf[i], pr = f.t / f.max;
      if (f.k === 0) { ctx.globalAlpha = (1 - pr) * 0.95; Spr.drawS(ctx, Spr.puff[f.c], f.x, f.y, f.s * (0.45 + pr * 0.95)); }
      else if (f.k === 1) { ctx.globalAlpha = Math.min(1, (1 - pr) * 3); const z = 15 * f.s * (1 - pr * 0.35); ctx.drawImage(B.src, B.ax, B.ay, B.aw, B.ah, f.x - z / 2, f.y - z / 2, z, z); }
      else if (f.k === 2) { ctx.globalAlpha = (1 - pr) * 0.75; Spr.drawS(ctx, Spr.dust, f.x, f.y, f.s * (0.6 + pr * 1.1)); }
      else if (f.k === 3) { ctx.globalAlpha = Math.min(1, (1 - pr) * 2); Spr.drawS(ctx, Spr.spark, f.x, f.y, f.s * (1 - pr * 0.6)); }
      else if (f.k === 5) { ctx.globalAlpha = Math.min(1, (1 - pr) * 2.5); const C = CF[f.c * 4 + (((f.t * 14 + f.c * 1.7) | 0) & 3)], z = 12 * f.s; ctx.drawImage(C.src, C.ax, C.ay, C.aw, C.ah, f.x - z / 2, f.y - z / 2, z, z); }
      else { ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(' + RING[f.c] + ',' + (1 - pr) * 0.85 + ')'; ctx.lineWidth = 2 + (1 - pr) * 5; ctx.beginPath(); ctx.arc(f.x, f.y, f.s * (0.25 + 0.75 * pr), 0, TAU); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  const DC = 190;
  function hash(cx, cy, seed) {
    let h = (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ seed) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function dirOf(q) { return (Math.atan2(q.vy, q.vx) * 2.5464790894703255 + 16.5) & 15; }
  R.draw = function (joy) {
    const p = W.p, k = R.dpr * R.sc, vw = W.vw, vh = W.vh, hw = vw / 2, hh = vh / 2, t = W.t;
    if (t < lastT) { rfN = 0; lastLv = p.lv; lastHurt = 0; rsh = 0; trN = 0; }
    rfxStep(Math.max(0, Math.min(0.05, t - lastT))); lastT = t;
    let cx = p.x, cy = p.y;
    const shk = Math.max(W.shake, rsh);
    if (shk > 0) { cx += (Math.random() - 0.5) * 22 * shk; cy += (Math.random() - 0.5) * 22 * shk; }
    BK = k; BX = Math.round(R.W * R.dpr / 2 - cx * k); BY = Math.round(R.H * R.dpr / 2 - cy * k);
    ctx.setTransform(BK, 0, 0, BK, BX, BY);
    ctx.globalAlpha = 1;
    const x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh, si = W.stageIdx, st = W.stage;
    ctx.fillStyle = pat(si); ctx.fillRect(x0 - 2, y0 - 2, vw + 4, vh + 4);
    // 흩뿌린 큰 무늬: 세상 칸마다 정해진 자리·크기·뒤집기라서 바닥 한 장의 되풀이를 가린다
    const DL = Spr.decal[si];
    if (DL) {
      const dn = DL.length, sd = (st.seed * 977) | 0;
      for (let gy = Math.floor((y0 - 70) / DC); gy <= Math.floor((y1 + 70) / DC); gy++) for (let gx = Math.floor((x0 - 70) / DC); gx <= Math.floor((x1 + 70) / DC); gx++) {
        const h = hash(gx, gy, sd);
        if (h % 100 >= 52) continue;
        const dx = (gx + 0.5) * DC + (((h >>> 7) % 1000) / 1000 - 0.5) * DC * 0.7, dy = (gy + 0.5) * DC + (((h >>> 17) % 1000) / 1000 - 0.5) * DC * 0.7;
        const s = DL[(h >>> 3) % dn], sc = 0.8 + ((h >>> 11) % 100) / 200, w = s.w * sc, hh2 = s.h * sc;
        if (dx + w / 2 < x0 || dx - w / 2 > x1 || dy + hh2 / 2 < y0 || dy - hh2 / 2 > y1) continue;
        if ((h >>> 27) & 1) { ctx.setTransform(-BK, 0, 0, BK, BX + dx * BK, BY + dy * BK); ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, -w / 2, -hh2 / 2, w, hh2); ctx.setTransform(BK, 0, 0, BK, BX, BY); }
        else ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, dx - w / 2, dy - hh2 / 2, w, hh2);
      }
    }
    // 밤 정원: 장애물 둘레 바닥이 은은하게 빛난다
    if (si === 4) {
      const oc = st.obC, OG = Spr.oglow;
      ctx.globalAlpha = 0.8 + Math.sin(t * 1.6) * 0.2;
      for (let gy = Math.floor((y0 - 90) / oc); gy <= Math.floor((y1 + 90) / oc); gy++) for (let gx = Math.floor((x0 - 90) / oc); gx <= Math.floor((x1 + 90) / oc); gx++) {
        if (!W.ob(gx, gy, OB)) continue;
        Spr.drawS(ctx, OG, OB.x, OB.y + OB.r * 0.45, OB.r / 34);
      }
      ctx.globalAlpha = 1;
    }

    // 바닥에 깔리는 것: 포근 빛, 무지개 길, 깜짝 상자
    const ws = p.weapons;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      if (w.id === 'aura') { const r = 62 * w.s.area * p.area * (1 + Math.sin(t * 4) * 0.03); ctx.globalAlpha = w.evo ? 1 : 0.8; Spr.drawS(ctx, Spr.aura, p.x, p.y, r / 62); if (w.evo) Spr.drawS(ctx, Spr.aura, p.x, p.y, r / 62 * 0.6); spin(Spr.auraRing, p.x, p.y, t * 0.5, r / 62); if (w.evo) spin(Spr.auraRing, p.x, p.y, -t * 0.8, r / 62 * 0.62); ctx.globalAlpha = 1; }
    }
    const pj = W.pj;
    for (let i = 0; i < W.pjN; i++) {
      const q = pj[i];
      if (q.k === PK.PATCH) {
        if (q.x < x0 - 60 || q.x > x1 + 60 || q.y < y0 - 60 || q.y > y1 + 60) continue;
        ctx.globalAlpha = Math.min(1, q.life * 2.5, q.t * 6) * 0.85;
        Spr.drawS(ctx, Spr.patch[q.hue], q.x, q.y, q.r / 22);
      } else if (q.k === PK.MINE) { ctx.globalAlpha = Math.min(1, q.life * 2); Spr.draw(ctx, Spr.pMine, q.x, q.y + (q.t < 0.2 ? -(0.2 - q.t) * 40 : 0)); }
      else if (q.k === PK.RAIN) { ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - q.life / q.max * 0.5), 0, TAU); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // 미리 알림 자리
    for (let i = 0; i < W.znN; i++) {
      const z = W.zn[i], pr = 1 - z.t / z.max;
      if (z.k === 0) {
        ctx.fillStyle = 'rgba(255,70,120,.16)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,70,120,.3)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * pr, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,60,110,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke();
      } else {
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,70,120,' + (0.14 + 0.2 * pr) + ')'; ctx.lineWidth = z.w; ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x2, z.y2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,60,110,.8)'; ctx.lineWidth = 2; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 60; ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x2, z.y2); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // 경험 조각과 떨어진 것
    const gm = W.gm, G = Spr.gem, SK = Spr.spark, tw = (t * 4) | 0;
    let ml = 0;
    for (let i = 0; i < W.gmN; i++) {
      const g = gm[i];
      if (g.x < x0 - 10 || g.x > x1 + 10 || g.y < y0 - 10 || g.y > y1 + 10) continue;
      const s = g.v < 3 ? G[0] : g.v < 10 ? G[1] : G[2], gy = g.mag ? g.y : g.y + Math.sin(t * 5 + g.x * 0.07 + g.y * 0.05) * 1.6;
      ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, g.x - s.w / 2, gy - s.h / 2, s.w, s.h);
      if (((i * 7 + tw) & 31) === 0) ctx.drawImage(SK.src, SK.ax, SK.ay, SK.aw, SK.ah, g.x - 4, gy - 10, 13, 13);
      if (g.mag && ml < 90) { const dx = g.x - p.x, dy = g.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, L = Math.min(30, d * 0.55); if (!ml) ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + dx / d * L, g.y + dy / d * L); ml++; }
    }
    // 자석에 끌려오는 조각의 꼬리: 넓고 흐린 빛 + 가는 밝은 줄
    if (ml) { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(150,225,255,.28)'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = 'rgba(230,250,255,.8)'; ctx.lineWidth = 2; ctx.stroke(); }
    for (let i = 0; i < W.pk.length; i++) {
      const q = W.pk[i], ph = t * 4 + i, bob = Math.sin(ph) * 2.5;
      Spr.drawS(ctx, Spr.pkShadow, q.x, q.y + (q.k === 'chest' ? 15 : 11), 1 - bob * 0.04);
      if (q.k === 'chest') { ctx.globalAlpha = 0.7 + Math.sin(t * 5) * 0.2; spin(Spr.auraE, q.x, q.y, t * 1.2, 0.62); ctx.globalAlpha = 1; Spr.draw(ctx, Spr.chest, q.x, q.y + bob); continue; }
      ctx.globalAlpha = 0.6 + Math.sin(ph * 0.8) * 0.25; spin(Spr.halo[q.k] || Spr.halo.coin, q.x, q.y + bob, t * 0.9 + i, q.k === 'coin' ? 0.72 : 0.95); ctx.globalAlpha = 1;
      if (((t * 3 + i * 1.7) % 2) < 0.5) Spr.drawS(ctx, SK, q.x + 7, q.y + bob - 8, 0.7);
      if (q.k === 'coin') { const s = Spr.coin, cw = s.w * Math.max(0.22, Math.abs(Math.cos(t * 3.2 + i * 0.9))); ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, q.x - cw / 2, q.y + bob - s.h / 2, cw, s.h); }
      else Spr.draw(ctx, q.k === 'heart' ? Spr.heart : q.k === 'magnet' ? Spr.magnet : q.k === 'bell' ? Spr.bell : Spr.candy, q.x, q.y + bob);
    }
    // 장애물 (용사보다 위쪽 것은 먼저)
    const oc = st.obC, obs = Spr.ob[si];
    let fn = 0;
    for (let gy = Math.floor((y0 - 90) / oc); gy <= Math.floor((y1 + 90) / oc); gy++) for (let gx = Math.floor((x0 - 90) / oc); gx <= Math.floor((x1 + 90) / oc); gx++) {
      if (!W.ob(gx, gy, OB)) continue;
      if (OB.y > p.y && fn < 80) { const f = front[fn++]; f.x = OB.x; f.y = OB.y; f.r = OB.r; f.v = OB.v; }
      else Spr.drawS(ctx, obs[OB.v], OB.x, OB.y, OB.r / 40);
    }
    // 장난꾸러기
    const en = W.en, fr5 = t * 5, HT = Spr.hit, ES = Spr.enStage[si] || Spr.en, FR = Spr.frost;
    let hits = 0, frs = 0;
    for (let i = 0; i < W.enN; i++) {
      const e = en[i];
      if (e.dead) continue;
      const m = e.r * 2 + 24;
      if (e.x < x0 - m || e.x > x1 + m || e.y < y0 - m - e.z || e.y > y1 + m) continue;
      const set = ES[e.d.id], s = e.fl > 0 ? set[2] : ((t * 0.8 + e.uid * 0.377) % 1) < 0.07 ? set[3] : set[((fr5 + e.uid) | 0) & 1];
      if (e.boss || e.elite || e.st === 1 && e.d.ai === 'bomb') {
        let sc = e.elite ? 1.5 : 1;
        if (e.d.ai === 'bomb') sc = 1 + (0.9 - e.t1) * 0.5;
        if (e.z > 0) { ctx.fillStyle = 'rgba(20,30,50,.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r, e.r * 0.9, e.r * 0.3, 0, 0, TAU); ctx.fill(); }
        if (e.boss) { ctx.globalAlpha = 0.8 + Math.sin(t * 4) * 0.15; spin(Spr.auraB, e.x, e.y - e.z, t * 0.5, e.r * 0.023 * (1 + Math.sin(t * 3) * 0.05)); ctx.globalAlpha = 1; }
        else if (e.elite) { ctx.globalAlpha = 0.85; spin(Spr.auraE, e.x, e.y, t * 1.3, e.r * 0.06 * (1 + Math.sin(t * 5 + e.uid) * 0.06)); ctx.globalAlpha = 1; }
        Spr.drawS(ctx, s, e.x, e.y - e.z, sc);
        if (e.elite) Spr.draw(ctx, Spr.crown, e.x, e.y - e.r - 6);
        if (e.boss || e.elite) {
          const bw = e.boss ? 60 : 30, by = e.y + e.r + 8 - e.z;
          ctx.fillStyle = 'rgba(30,20,50,.6)'; ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 6);
          ctx.fillStyle = e.boss ? '#ff5c8a' : '#ffb020'; ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.mhp), 4);
          ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.mhp), 1.3);
        }
      } else ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, e.x - s.w / 2, e.y - s.h / 2, s.w, s.h);
      if (e.slow > 0 && frs < 40 && !e.boss) { frs++; const fz = 0.7 + Math.sin(t * 6 + e.uid) * 0.15; ctx.drawImage(FR.src, FR.ax, FR.ay, FR.aw, FR.ah, e.x + e.r * 0.55 - 8 * fz, e.y - e.z - e.r - 4 - 8 * fz, 16 * fz, 16 * fz); }
      if (e.fl > 0 && hits < 28) { hits++; const z = 12 + e.fl * 170, hx = e.x + ((e.uid * 7) % 11 - 5), hy = e.y - e.z - e.r * 0.25 + ((e.uid * 5) % 7 - 3); ctx.drawImage(HT.src, HT.ax, HT.ay, HT.aw, HT.ah, hx - z / 2, hy - z / 2, z, z); }
    }
    // 용사
    const hs = Spr.hero[p.hero.id], fi = p.moving ? (Math.floor(p.walk) & 3) : 0;
    if (trN > 2) { const hf = (p.face > 0 ? hs.r : hs.l)[fi]; for (let j = 2; j < trN; j += 2) { ctx.globalAlpha = 0.32 - j * 0.04; Spr.draw(ctx, hf, trX[j], trY[j] - 6); } ctx.globalAlpha = 1; }
    if (!(p.inv > 0 && ((t * 14) | 0) & 1)) Spr.draw(ctx, W.hurtFlash > 0.25 ? hs.w : (p.face > 0 ? hs.r : hs.l)[fi], p.x, p.y - 6);
    const bw = 34;
    ctx.fillStyle = 'rgba(30,20,50,.72)'; rrect(p.x - bw / 2 - 1.5, p.y + 14.5, bw + 3, 7, 3.5); ctx.fill();
    const hpw = bw * Math.max(0, p.hp / p.maxHp);
    if (hpw > 0.5) { ctx.fillStyle = p.hp / p.maxHp > 0.35 ? '#5ad67a' : '#ff5c5c'; rrect(p.x - bw / 2, p.y + 16, Math.max(4, hpw), 4, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(p.x - bw / 2 + 1.5, p.y + 16.4, Math.max(1, hpw - 3), 1.2); }
    // 몸 둘레 무기
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i], s = w.s;
      if (w.on <= 0) continue;
      if (w.id === 'orb') {
        const n = s.n + p.amount, Rr = 64 * s.area * p.area, sp = w.evo ? Spr.pOrb2 : Spr.pOrb, sc = 0.8 + 0.2 * s.area * p.area;
        const al = Math.min(1, w.on * 3);
        ctx.strokeStyle = w.evo ? 'rgba(210,170,255,' + al * 0.28 + ')' : 'rgba(150,230,255,' + al * 0.25 + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, Rr, 0, TAU); ctx.stroke();
        for (let g2 = 2; g2 >= 0; g2--) {
          ctx.globalAlpha = al * (g2 ? 0.42 / g2 : 1);
          for (let j = 0; j < n; j++) { const a = w.ang + j / n * TAU - g2 * 0.17; Spr.drawS(ctx, sp, p.x + Math.cos(a) * Rr, p.y + Math.sin(a) * Rr, sc * (1 - g2 * 0.16)); }
        }
        ctx.globalAlpha = al;
        if (s.perm) for (let j = 0; j < n; j++) { const a = -w.ang * 0.7 + j / n * TAU; Spr.drawS(ctx, Spr.pOrb, p.x + Math.cos(a) * Rr * 1.75, p.y + Math.sin(a) * Rr * 1.75, sc); }
        ctx.globalAlpha = 1;
      } else if (w.id === 'boomerang' && s.perm) {
        const n = s.n + p.amount, Rr = (135 + Math.sin(w.t * 1.2) * 85) * p.area;
        for (let j = 0; j < n; j++) { const a = w.ang + j / n * TAU; ctx.globalAlpha = 0.35; spin(Spr.pBoom, p.x + Math.cos(a - 0.1) * Rr, p.y + Math.sin(a - 0.1) * Rr, t * 16 - 0.7, s.area * p.area); ctx.globalAlpha = 1; spin(Spr.pBoom, p.x + Math.cos(a) * Rr, p.y + Math.sin(a) * Rr, t * 16, s.area * p.area); }
      } else if (w.id === 'beam') {
        const L = 210 * s.area * p.area;
        ctx.globalAlpha = Math.min(1, w.on * 3) * 0.75;
        for (let b = 0; b < s.n; b++) {
          const a = w.ang + b / s.n * TAU, ca = Math.cos(a), sa = Math.sin(a);
          ctx.fillStyle = 'rgba(255,240,150,.75)'; ctx.beginPath(); ctx.moveTo(p.x - sa * 5, p.y + ca * 5); ctx.lineTo(p.x + ca * L - sa * 20, p.y + sa * L + ca * 20); ctx.lineTo(p.x + ca * L + sa * 20, p.y + sa * L - ca * 20); ctx.lineTo(p.x + sa * 5, p.y - ca * 5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + ca * L, p.y + sa * L); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,225,120,.35)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(p.x + ca * 14, p.y + sa * 14); ctx.lineTo(p.x + ca * L * 0.96, p.y + sa * L * 0.96); ctx.stroke();
          for (let j = 0; j < 4; j++) { const d = ((t * 0.9 + j * 0.25 + b * 0.13) % 1) * L, o = Math.sin(j * 2.4 + b) * 9 * d / L; Spr.drawS(ctx, Spr.spark, p.x + ca * d - sa * o, p.y + sa * d + ca * o, 0.5 + d / L * 0.7); }
          Spr.drawS(ctx, Spr.hit, p.x + ca * L, p.y + sa * L, 0.8 + Math.sin(t * 20 + b) * 0.15);
        }
        ctx.globalAlpha = 1;
      }
    }
    // 날아가는 것
    for (let i = 0; i < W.pjN; i++) {
      const q = pj[i];
      if (q.k === PK.PATCH || q.k === PK.MINE) continue;
      if (q.x < x0 - 40 || q.x > x1 + 40 || q.y < y0 - 40 || q.y > y1 + 340) continue;
      switch (q.k) {
        case PK.STAR: Spr.draw(ctx, Spr.dStar[dirOf(q)], q.x, q.y); break;
        case PK.TAIL: Spr.drawS(ctx, Spr.dTail[dirOf(q)], q.x, q.y, q.r / 8); break;
        case PK.METEOR: Spr.draw(ctx, Spr.dMeteor[dirOf(q)], q.x, q.y); break;
        case PK.BALL: spin(Spr.pBall, q.x, q.y, q.t * 9 * (q.vx < 0 ? -1 : 1), q.r / 11); break;
        case PK.BOOM: ctx.globalAlpha = 0.35; spin(Spr.pBoom, q.x - q.vx * 0.03, q.y - q.vy * 0.03, q.a - 0.8, q.r / 13); ctx.globalAlpha = 1; spin(Spr.pBoom, q.x, q.y, q.a, q.r / 13); break;
        case PK.BUBBLE: Spr.drawS(ctx, Spr.pBubble, q.x, q.y, q.r / 18 * (1 + Math.sin(q.t * 6) * 0.04)); break;
        case PK.RAIN: {
          const h = q.life / q.max * 320;
          Spr.drawS(ctx, Spr.pRain, q.x + h * 0.25, q.y - h, 1.15);
          break;
        }
      }
    }
    for (let i = 0; i < fn; i++) { const f = front[i]; Spr.drawS(ctx, obs[f.v], f.x, f.y, f.r / 40); }
    // 장난 구슬 (잘 보이게 위에)
    const eb = W.eb, bs = Spr.eBullet;
    for (let i = 0; i < W.ebN; i++) {
      const b = eb[i];
      if (b.x < x0 - 12 || b.x > x1 + 12 || b.y < y0 - 12 || b.y > y1 + 12) continue;
      ctx.drawImage(bs.src, bs.ax, bs.ay, bs.aw, bs.ah, b.x - 11, b.y - 11, 22, 22);
    }
    // 번쩍 효과
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < W.vfN; i++) {
      const v = W.vf[i], pr = 1 - v.t / v.max;
      if (v.k === 0) {
        const c = RING[v.c] || RING[0];
        ctx.strokeStyle = 'rgba(' + c + ',' + (1 - pr) * 0.9 + ')'; ctx.lineWidth = 3 + (1 - pr) * 7;
        ctx.beginPath(); ctx.arc(v.x, v.y, v.r * (0.35 + 0.65 * pr), 0, TAU); ctx.stroke();
        if (pr < 0.5) { ctx.fillStyle = 'rgba(' + c + ',' + (0.5 - pr) * 0.5 + ')'; ctx.beginPath(); ctx.arc(v.x, v.y, v.r * (0.35 + 0.65 * pr), 0, TAU); ctx.fill(); }
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - pr) * 0.8 + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(v.x, v.y, v.r * (0.2 + 0.62 * pr), 0, TAU); ctx.stroke();
        if (v.r > 30) { const rr2 = v.r * (0.35 + 0.65 * pr), ns = v.r > 120 ? 8 : 5, zs = (1 - pr * 0.7) * Math.min(1.15, 0.45 + v.r / 170); ctx.globalAlpha = Math.min(1, (1 - pr) * 1.6); for (let j = 0; j < ns; j++) { const a = j / ns * TAU + i * 0.7 + pr * 0.6; Spr.drawS(ctx, Spr.spark, v.x + Math.cos(a) * rr2, v.y + Math.sin(a) * rr2, zs); } ctx.globalAlpha = 1; }
      } else if (v.k === 1) {
        ctx.globalAlpha = 1 - pr * 0.6;
        for (let pass = -1; pass < 2; pass++) {
          ctx.strokeStyle = pass > 0 ? '#fff' : pass < 0 ? (v.c ? 'rgba(179,136,255,.3)' : 'rgba(255,228,92,.3)') : (v.c ? '#b388ff' : '#ffe45c'); ctx.lineWidth = pass > 0 ? 2 : pass < 0 ? 15 : 6;
          ctx.beginPath(); ctx.moveTo(v.pts[0], v.pts[1]);
          for (let j = 1; j < v.n; j++) {
            const ax = v.pts[j * 2 - 2], ay = v.pts[j * 2 - 1], bx = v.pts[j * 2], by = v.pts[j * 2 + 1], o = ((j * 37 + i * 11) % 9 - 4) * 3.5;
            ctx.lineTo((ax + bx) / 2 - (by - ay) * 0.12 + o, (ay + by) / 2 + (bx - ax) * 0.12 - o); ctx.lineTo(bx, by);
          }
          ctx.stroke();
        }
        for (let j = 1; j < v.n; j++) Spr.drawS(ctx, Spr.hit, v.pts[j * 2], v.pts[j * 2 + 1], 0.75 + (1 - pr) * 0.5);
        ctx.globalAlpha = 1;
      } else if (v.k === 2) {
        const a0 = v.a > 0 ? 0 : Math.PI, sw = 1.15, s0 = v.c > 0 ? a0 - sw : a0 + sw, s1 = s0 + (v.c > 0 ? 1 : -1) * sw * 2 * Math.min(1, pr * 1.6);
        ctx.strokeStyle = 'rgba(255,122,184,' + (1 - pr) + ')'; ctx.lineWidth = 16 * (1 - pr * 0.5);
        ctx.beginPath(); ctx.arc(v.x + v.a * v.r * 0.18, v.y, v.r * 0.72, s0, s1, v.c < 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - pr) * 0.9 + ')'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(v.x + v.a * v.r * 0.18, v.y, v.r * 0.72, s0, s1, v.c < 0); ctx.stroke();
        ctx.globalAlpha = 1 - pr;
        for (let j = 0; j < 4; j++) { const a = s0 + (s1 - s0) * (j + 0.5) / 4; Spr.drawS(ctx, Spr.spark, v.x + v.a * v.r * 0.18 + Math.cos(a) * v.r * (0.8 + j % 2 * 0.1), v.y + Math.sin(a) * v.r * (0.8 + j % 2 * 0.1), 0.9); }
        ctx.globalAlpha = 1;
      } else if (v.k === 3) {
        ctx.fillStyle = 'rgba(255,90,140,' + (1 - pr) * 0.55 + ')'; ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - pr) * 0.8 + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(v.x, v.y, v.r * (0.7 + pr * 0.4), 0, TAU); ctx.stroke();
      }
    }
    rfxDraw();
    // 별 조각
    const fx = W.fx, B = Spr.bits;
    for (let i = 0; i < W.fxN; i++) {
      const f = fx[i];
      if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue;
      const s = 12 * f.s * Math.min(1, f.life / f.max * 2);
      const bb = B[f.c];
      ctx.drawImage(bb.src, bb.ax, bb.ay, bb.aw, bb.ah, f.x - s / 2, f.y - s / 2, s, s);
    }
    // 숫자
    for (let i = 0; i < W.nmN; i++) {
      const n = W.nm[i], str = String(n.v), set = Spr.num[n.c ? 1 : 0], sc = (n.c ? 1.35 : 1) * (n.t > 0.45 ? 1 + (n.t - 0.45) * 5 : 1), adv = 8.2 * sc;
      ctx.globalAlpha = Math.min(1, n.t * 4);
      let x = n.x - adv * (str.length - 1) / 2;
      for (let j = 0; j < str.length; j++) { const d = set[str.charCodeAt(j) - 48]; ctx.drawImage(d.src, d.ax, d.ay, d.aw, d.ah, x - 6 * sc, n.y - 9 * sc, 12 * sc, 18 * sc); x += adv; }
    }
    ctx.globalAlpha = 1;

    // ---- 화면에 붙는 것 ----
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    // 떠다니는 꽃잎·반딧불·눈송이 (화면에 붙어서 천천히 흐른다)
    const mw = R.W + 40, mh = R.H + 40, MO = Spr.mote, nm = R.W * R.H > 500000 ? 24 : 16;
    for (let i = 0; i < nm; i++) {
      const par = 0.5 + (i % 3) * 0.25, ph = i * 1.9;
      let mx, my, m;
      if (si === 0) { m = MO[i & 1 ? 0 : 3]; mx = i * 97.3 + t * (14 + i % 4 * 5) + Math.sin(t * 0.9 + ph) * 14; my = i * 61.7 + t * (9 + i % 3 * 4); ctx.globalAlpha = 0.55 + (i % 3) * 0.15; }
      else if (si === 1) { m = MO[1]; mx = i * 97.3 + Math.sin(t * 0.5 + ph) * 34 + t * 5; my = i * 61.7 + Math.cos(t * 0.37 + ph) * 26 - t * 4; ctx.globalAlpha = 0.25 + 0.7 * Math.max(0, Math.sin(t * 1.7 + ph)); }
      else if (si === 3) { m = i % 4 === 3 ? MO[3] : MO[4 + (i & 3)]; mx = i * 97.3 + t * (8 + i % 4 * 4) + Math.sin(t * 1.1 + ph) * 12; my = i * 61.7 + t * (24 + i % 3 * 8); ctx.globalAlpha = 0.7 + (i % 3) * 0.1; }
      else if (si === 4) { m = MO[9 + i % 3]; mx = i * 97.3 + Math.sin(t * 0.45 + ph) * 40 + t * 4; my = i * 61.7 + Math.cos(t * 0.33 + ph) * 30 - t * 3; ctx.globalAlpha = 0.2 + 0.8 * Math.max(0, Math.sin(t * 1.4 + ph)); }
      else if (si === 5) { m = i % 3 === 2 ? MO[3] : MO[8]; mx = i * 97.3 + Math.sin(t * 1.3 + ph) * 10; my = i * 61.7 - t * (26 + i % 4 * 9); ctx.globalAlpha = 0.55 + (i % 3) * 0.15; }
      else { m = MO[2]; mx = i * 97.3 + Math.sin(t * 0.8 + ph) * 12 - t * 8; my = i * 61.7 + t * (34 + i % 4 * 9); ctx.globalAlpha = 0.6 + (i % 3) * 0.15; }
      mx = (mx - p.x * R.sc * par) % mw; if (mx < 0) mx += mw;
      my = (my - p.y * R.sc * par) % mh; if (my < 0) my += mh;
      Spr.drawS(ctx, m, mx - 20, my - 20, 0.8 + (i % 3) * 0.35);
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(Spr.vigOf(si), 0, 0, R.W, R.H);
    if (W.hurtFlash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + W.hurtFlash * 0.6 + ')'; ctx.fillRect(0, 0, R.W, R.H); }
    if (W.lvFlash > 0) { ctx.fillStyle = 'rgba(255,245,180,' + W.lvFlash * 0.7 + ')'; ctx.fillRect(0, 0, R.W, R.H); }
    // 화면 밖 대장·보물 상자 화살표
    for (let i = 0; i < W.bosses.length; i++) arrow(W.bosses[i].x, W.bosses[i].y, '#ff5c8a', true);
    for (let i = 0; i < W.pk.length; i++) if (W.pk[i].k === 'chest') arrow(W.pk[i].x, W.pk[i].y, '#ffd23f', false);
    // 대장 체력
    if (W.bosses.length) {
      const b = W.bosses[0], w = Math.min(R.W - 140, 340), x = (R.W - w) / 2, y = R.safe.t + 76;
      ctx.fillStyle = 'rgba(30,20,50,.7)'; rrect(x - 3, y - 3, w + 6, 16, 8); ctx.fill();
      const fw = Math.max(8, w * Math.max(0, b.hp / b.mhp));
      ctx.strokeStyle = 'rgba(255,225,150,.9)'; ctx.lineWidth = 1.5; rrect(x - 3, y - 3, w + 6, 16, 8); ctx.stroke();
      ctx.fillStyle = '#ff5c8a'; rrect(x, y, fw, 10, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.42)'; rrect(x + 2, y + 1.5, Math.max(4, fw - 4), 3, 1.5); ctx.fill();
      ctx.fillStyle = 'rgba(160,20,70,.35)'; rrect(x + 2, y + 6.5, Math.max(4, fw - 4), 2.5, 1.2); ctx.fill();
      ctx.font = '900 13px system-ui, "Malgun Gothic", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,20,50,.9)'; ctx.strokeText(b.d.name, R.W / 2, y + 15); ctx.fillStyle = '#fff'; ctx.fillText(b.d.name, R.W / 2, y + 15);
    }
    // 조이스틱
    if (joy && joy.on) {
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 46, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(joy.x, joy.y, 20, 0, TAU); ctx.fill();
    }
  };
  // 돌려 그리기: save/restore 대신 변환을 바로 넣고 바로 되돌린다 (세상 좌표에서만 쓴다. 폰에서 save/restore 가 꽤 비싸다)
  let BK = 1, BX = 0, BY = 0;
  function spin(s, x, y, a, sc) {
    const c = Math.cos(a) * BK, n = Math.sin(a) * BK;
    ctx.setTransform(c, n, -n, c, BX + x * BK, BY + y * BK);
    ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, -s.w * sc / 2, -s.h * sc / 2, s.w * sc, s.h * sc);
    ctx.setTransform(BK, 0, 0, BK, BX, BY);
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function arrow(wx, wy, col, big) {
    const p = W.p, sx = (wx - p.x) * R.sc + R.W / 2, sy = (wy - p.y) * R.sc + R.H / 2;
    const m = 30, top = R.safe.t + 110;
    if (sx > m && sx < R.W - m && sy > top && sy < R.H - m) return;
    const a = Math.atan2(sy - R.H / 2, sx - R.W / 2);
    const x = Math.max(m + R.safe.l, Math.min(R.W - m - R.safe.r, sx)), y = Math.max(top, Math.min(R.H - m - R.safe.b, sy));
    const s = (big ? 15 : 11) * (1 + Math.sin(W.t * 8) * 0.12);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.8, -s * 0.8); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.8, s * 0.8); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
})();
