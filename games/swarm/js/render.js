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
  function pat(i) { if (!pats[i]) pats[i] = ctx.createPattern(Spr.pat[i], 'repeat'); return pats[i]; }

  const RING = ['255,214,90', '255,255,255', '255,150,80', '140,215,255'];
  R.draw = function (joy) {
    const p = W.p, k = R.dpr * R.sc, vw = W.vw, vh = W.vh, hw = vw / 2, hh = vh / 2, t = W.t;
    let cx = p.x, cy = p.y;
    if (W.shake > 0) { cx += (Math.random() - 0.5) * 22 * W.shake; cy += (Math.random() - 0.5) * 22 * W.shake; }
    ctx.setTransform(k, 0, 0, k, Math.round(R.W * R.dpr / 2 - cx * k), Math.round(R.H * R.dpr / 2 - cy * k));
    ctx.globalAlpha = 1;
    const x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh;
    ctx.fillStyle = pat(W.stageIdx); ctx.fillRect(x0 - 2, y0 - 2, vw + 4, vh + 4);

    // 바닥에 깔리는 것: 포근 빛, 무지개 길, 깜짝 상자
    const ws = p.weapons;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      if (w.id === 'aura') { const r = 62 * w.s.area * p.area * (1 + Math.sin(t * 4) * 0.03); ctx.globalAlpha = w.evo ? 1 : 0.8; Spr.drawS(ctx, Spr.aura, p.x, p.y, r / 62); if (w.evo) Spr.drawS(ctx, Spr.aura, p.x, p.y, r / 62 * 0.6); ctx.globalAlpha = 1; }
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
    const gm = W.gm, G = Spr.gem;
    for (let i = 0; i < W.gmN; i++) {
      const g = gm[i];
      if (g.x < x0 - 10 || g.x > x1 + 10 || g.y < y0 - 10 || g.y > y1 + 10) continue;
      const s = g.v < 3 ? G[0] : g.v < 10 ? G[1] : G[2];
      ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, g.x - s.w / 2, g.y - s.h / 2, s.w, s.h);
    }
    for (let i = 0; i < W.pk.length; i++) {
      const q = W.pk[i], bob = Math.sin(t * 4 + i) * 2.5;
      Spr.draw(ctx, q.k === 'coin' ? Spr.coin : q.k === 'heart' ? Spr.heart : q.k === 'magnet' ? Spr.magnet : q.k === 'bell' ? Spr.bell : Spr.chest, q.x, q.y + bob);
    }
    // 장애물 (용사보다 위쪽 것은 먼저)
    const st = W.stage, oc = st.obC, obs = Spr.ob[W.stageIdx];
    let fn = 0;
    for (let gy = Math.floor((y0 - 90) / oc); gy <= Math.floor((y1 + 90) / oc); gy++) for (let gx = Math.floor((x0 - 90) / oc); gx <= Math.floor((x1 + 90) / oc); gx++) {
      if (!W.ob(gx, gy, OB)) continue;
      if (OB.y > p.y && fn < 80) { const f = front[fn++]; f.x = OB.x; f.y = OB.y; f.r = OB.r; f.v = OB.v; }
      else Spr.drawS(ctx, obs[OB.v], OB.x, OB.y, OB.r / 40);
    }
    // 장난꾸러기
    const en = W.en, fr5 = t * 5;
    for (let i = 0; i < W.enN; i++) {
      const e = en[i];
      if (e.dead) continue;
      const m = e.r * 2 + 24;
      if (e.x < x0 - m || e.x > x1 + m || e.y < y0 - m - e.z || e.y > y1 + m) continue;
      const set = Spr.en[e.d.id], s = e.fl > 0 ? set[2] : set[((fr5 + e.uid) | 0) & 1];
      if (e.boss || e.elite || e.st === 1 && e.d.ai === 'bomb') {
        let sc = e.elite ? 1.5 : 1;
        if (e.d.ai === 'bomb') sc = 1 + (0.9 - e.t1) * 0.5;
        if (e.z > 0) { ctx.fillStyle = 'rgba(20,30,50,.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r, e.r * 0.9, e.r * 0.3, 0, 0, TAU); ctx.fill(); }
        Spr.drawS(ctx, s, e.x, e.y - e.z, sc);
        if (e.elite) Spr.draw(ctx, Spr.crown, e.x, e.y - e.r - 6);
        if (e.boss || e.elite) {
          const bw = e.boss ? 60 : 30, by = e.y + e.r + 8 - e.z;
          ctx.fillStyle = 'rgba(30,20,50,.6)'; ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 6);
          ctx.fillStyle = e.boss ? '#ff5c8a' : '#ffb020'; ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.mhp), 4);
        }
      } else ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, e.x - s.w / 2, e.y - s.h / 2, s.w, s.h);
    }
    // 용사
    const hs = Spr.hero[p.hero.id], fi = p.moving ? (Math.floor(p.walk) & 3) : 0;
    if (!(p.inv > 0 && ((t * 14) | 0) & 1)) Spr.draw(ctx, W.hurtFlash > 0.25 ? hs.w : (p.face > 0 ? hs.r : hs.l)[fi], p.x, p.y - 6);
    const bw = 34;
    ctx.fillStyle = 'rgba(30,20,50,.6)'; ctx.fillRect(p.x - bw / 2 - 1, p.y + 15, bw + 2, 6);
    ctx.fillStyle = p.hp / p.maxHp > 0.35 ? '#5ad67a' : '#ff5c5c'; ctx.fillRect(p.x - bw / 2, p.y + 16, bw * Math.max(0, p.hp / p.maxHp), 4);
    // 몸 둘레 무기
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i], s = w.s;
      if (w.on <= 0) continue;
      if (w.id === 'orb') {
        const n = s.n + p.amount, Rr = 64 * s.area * p.area, sp = w.evo ? Spr.pOrb2 : Spr.pOrb, sc = 0.8 + 0.2 * s.area * p.area;
        ctx.globalAlpha = Math.min(1, w.on * 3);
        for (let j = 0; j < n; j++) { const a = w.ang + j / n * TAU; Spr.drawS(ctx, sp, p.x + Math.cos(a) * Rr, p.y + Math.sin(a) * Rr, sc); }
        if (s.perm) for (let j = 0; j < n; j++) { const a = -w.ang * 0.7 + j / n * TAU; Spr.drawS(ctx, Spr.pOrb, p.x + Math.cos(a) * Rr * 1.75, p.y + Math.sin(a) * Rr * 1.75, sc); }
        ctx.globalAlpha = 1;
      } else if (w.id === 'boomerang' && s.perm) {
        const n = s.n + p.amount, Rr = (135 + Math.sin(w.t * 1.2) * 85) * p.area;
        for (let j = 0; j < n; j++) { const a = w.ang + j / n * TAU; spin(Spr.pBoom, p.x + Math.cos(a) * Rr, p.y + Math.sin(a) * Rr, t * 16, s.area * p.area); }
      } else if (w.id === 'beam') {
        const L = 210 * s.area * p.area;
        ctx.globalAlpha = Math.min(1, w.on * 3) * 0.75;
        for (let b = 0; b < s.n; b++) {
          const a = w.ang + b / s.n * TAU, ca = Math.cos(a), sa = Math.sin(a);
          ctx.fillStyle = 'rgba(255,240,150,.75)'; ctx.beginPath(); ctx.moveTo(p.x - sa * 5, p.y + ca * 5); ctx.lineTo(p.x + ca * L - sa * 20, p.y + sa * L + ca * 20); ctx.lineTo(p.x + ca * L + sa * 20, p.y + sa * L - ca * 20); ctx.lineTo(p.x + sa * 5, p.y - ca * 5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + ca * L, p.y + sa * L); ctx.stroke();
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
        case PK.STAR: Spr.draw(ctx, Spr.pStar, q.x, q.y); break;
        case PK.TAIL: Spr.drawS(ctx, Spr.pTail, q.x, q.y, q.r / 8); break;
        case PK.METEOR: Spr.draw(ctx, Spr.pMeteor, q.x, q.y); break;
        case PK.BALL: Spr.drawS(ctx, Spr.pBall, q.x, q.y, q.r / 11); break;
        case PK.BOOM: spin(Spr.pBoom, q.x, q.y, q.a, q.r / 13); break;
        case PK.BUBBLE: Spr.drawS(ctx, Spr.pBubble, q.x, q.y, q.r / 18 * (1 + Math.sin(q.t * 6) * 0.04)); break;
        case PK.RAIN: {
          const h = q.life / q.max * 320;
          ctx.strokeStyle = 'rgba(255,240,170,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(q.x + h * 0.25, q.y - h); ctx.lineTo(q.x + h * 0.25 + 10, q.y - h - 40); ctx.stroke();
          Spr.drawS(ctx, Spr.pStar, q.x + h * 0.25, q.y - h, 1.3);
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
      } else if (v.k === 1) {
        ctx.globalAlpha = 1 - pr * 0.6;
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? '#fff' : (v.c ? '#b388ff' : '#ffe45c'); ctx.lineWidth = pass ? 2 : 6;
          ctx.beginPath(); ctx.moveTo(v.pts[0], v.pts[1]);
          for (let j = 1; j < v.n; j++) {
            const ax = v.pts[j * 2 - 2], ay = v.pts[j * 2 - 1], bx = v.pts[j * 2], by = v.pts[j * 2 + 1], o = ((j * 37 + i * 11) % 9 - 4) * 3.5;
            ctx.lineTo((ax + bx) / 2 - (by - ay) * 0.12 + o, (ay + by) / 2 + (bx - ax) * 0.12 - o); ctx.lineTo(bx, by);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (v.k === 2) {
        const a0 = v.a > 0 ? 0 : Math.PI, sw = 1.15, s0 = v.c > 0 ? a0 - sw : a0 + sw, s1 = s0 + (v.c > 0 ? 1 : -1) * sw * 2 * Math.min(1, pr * 1.6);
        ctx.strokeStyle = 'rgba(255,122,184,' + (1 - pr) + ')'; ctx.lineWidth = 16 * (1 - pr * 0.5);
        ctx.beginPath(); ctx.arc(v.x + v.a * v.r * 0.18, v.y, v.r * 0.72, s0, s1, v.c < 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - pr) * 0.9 + ')'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(v.x + v.a * v.r * 0.18, v.y, v.r * 0.72, s0, s1, v.c < 0); ctx.stroke();
      } else if (v.k === 3) {
        ctx.fillStyle = 'rgba(255,90,140,' + (1 - pr) * 0.55 + ')'; ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, TAU); ctx.fill();
      }
    }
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
      const n = W.nm[i], str = String(n.v), set = Spr.num[n.c ? 1 : 0], sc = n.c ? 1.35 : 1, adv = 8.2 * sc;
      ctx.globalAlpha = Math.min(1, n.t * 4);
      let x = n.x - adv * (str.length - 1) / 2;
      for (let j = 0; j < str.length; j++) { const d = set[str.charCodeAt(j) - 48]; ctx.drawImage(d.src, d.ax, d.ay, d.aw, d.ah, x - 6 * sc, n.y - 9 * sc, 12 * sc, 18 * sc); x += adv; }
    }
    ctx.globalAlpha = 1;

    // ---- 화면에 붙는 것 ----
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    if (W.hurtFlash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + W.hurtFlash * 0.6 + ')'; ctx.fillRect(0, 0, R.W, R.H); }
    if (W.lvFlash > 0) { ctx.fillStyle = 'rgba(255,245,180,' + W.lvFlash * 0.7 + ')'; ctx.fillRect(0, 0, R.W, R.H); }
    // 화면 밖 대장·보물 상자 화살표
    for (let i = 0; i < W.bosses.length; i++) arrow(W.bosses[i].x, W.bosses[i].y, '#ff5c8a', true);
    for (let i = 0; i < W.pk.length; i++) if (W.pk[i].k === 'chest') arrow(W.pk[i].x, W.pk[i].y, '#ffd23f', false);
    // 대장 체력
    if (W.bosses.length) {
      const b = W.bosses[0], w = Math.min(R.W - 140, 340), x = (R.W - w) / 2, y = R.safe.t + 76;
      ctx.fillStyle = 'rgba(30,20,50,.7)'; rrect(x - 3, y - 3, w + 6, 16, 8); ctx.fill();
      ctx.fillStyle = '#ff5c8a'; rrect(x, y, Math.max(8, w * Math.max(0, b.hp / b.mhp)), 10, 5); ctx.fill();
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
  function spin(s, x, y, a, sc) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, -s.w * sc / 2, -s.h * sc / 2, s.w * sc, s.h * sc); ctx.restore();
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
