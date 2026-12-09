// 하늘 점프: 개구리가 발판을 밟을 때마다 저절로 뛰어오른다. 손가락을 댄 쪽으로 좌우로 움직여 더 높이 올라간다.
// 발판: 보통 · 움직이는 것 · 한 번 밟으면 부서지는 것 · 통통 용수철.  아이템: 🚀 로켓 · 🫧 방울(한 번 떨어져도 살려 줌) · ⭐ 별(+점수)
// 먹구름(⛈️)에 닿으면 떨어진다(방울이 있으면 막아 줌).
// 그림은 전부 캔버스에 직접 그린다. 올라갈수록 하늘이 낮 → 노을 → 밤으로 바뀐다. 규칙·판정은 그대로.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var st = 'ready', p, plats, things, camY, top, score, stars, bubble, rocket, lastY, tx, keyDir, clock;
  var GRAV = 1500, JUMP = 720, SPRING = 1150;
  // 아래는 보이는 것에만 쓰는 값
  var OUT = '#6b4636', NAVY = '#3a4474', DG = '#2f6b45', PI = Math.PI;
  var P = [], vt = 0, sq = 0, face = 1, flash = 0;
  var SKY = [
    [0, [143, 211, 255], [232, 248, 255]],
    [3500, [126, 176, 255], [255, 222, 236]],
    [8000, [92, 84, 190], [255, 176, 190]],
    [13000, [38, 36, 98], [120, 96, 200]],
    [20000, [18, 18, 52], [60, 48, 128]]
  ];

  function colW() { return Math.min(g.W, 520); }
  function left() { return (g.W - colW()) / 2; }
  function addPlat(y) {
    var w = Math.max(58, 92 - y / 900), diff = Math.min(1, y / 9000);
    var r = Math.random(), kind = 'n';
    if (y > 500 && r < 0.12 + diff * 0.14) kind = 'm';
    else if (y > 900 && r < 0.26 + diff * 0.24) kind = 'b';
    var pl = { x: left() + Kit.rand(6, colW() - w - 6), y: y, w: w, kind: kind, vx: kind === 'm' ? Kit.pick([-1, 1]) * Kit.rand(50, 110 + diff * 80) : 0, gone: false };
    if (kind !== 'b' && Math.random() < 0.09) pl.spring = true;
    plats.push(pl);
    if (kind !== 'b') {
      var q = Math.random();
      if (q < 0.035) things.push({ x: pl.x + pl.w / 2, y: y + 34, ch: '🚀', kind: 'rocket' });
      else if (q < 0.065 && !bubble) things.push({ x: pl.x + pl.w / 2, y: y + 34, ch: '🫧', kind: 'bubble' });
      else if (q < 0.30) things.push({ x: pl.x + pl.w / 2, y: y + 34, ch: '⭐', kind: 'star' });
    }
    if (y > 1500 && Math.random() < 0.05 + diff * 0.07) things.push({ x: left() + Kit.rand(40, colW() - 40), y: y + 70, ch: '⛈️', kind: 'cloud', vx: Kit.pick([-1, 1]) * 50 });
  }
  function fill() {
    while (top < camY + g.H + 200) {
      var diff = Math.min(1, top / 9000);
      top += Kit.rand(56 + diff * 30, 100 + diff * 55);
      addPlat(top);
    }
  }
  function reset() {
    plats = []; things = []; camY = 0; top = 40; score = 0; stars = 0; bubble = false; rocket = 0; clock = 0; keyDir = 0;
    p = { x: g.W / 2, y: 60, vx: 0, vy: JUMP };
    tx = null; lastY = 0;
    plats.push({ x: g.W / 2 - 60, y: 40, w: 120, kind: 'n', vx: 0 });
    fill();
    Kit.clearFx();
    P.length = 0; sq = 0; flash = 0;
  }
  function start() { reset(); st = 'play'; }
  function over() {
    st = 'over';
    var total = score + stars * 10, best = Kit.best('jump', total);
    Kit.sound(200, 0.3, 'triangle');
    Kit.show({ emoji: '🐸', title: '아이쿠!', text: '점수 ' + total + ' (높이 ' + score + ' + 별 ' + stars + '개)\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }

  function aim(e) { tx = e.clientX; }
  g.c.addEventListener('pointerdown', aim);
  g.c.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType !== 'mouse') aim(e); });
  window.addEventListener('pointerup', function () { tx = null; });
  window.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'a') keyDir = -1; if (e.key === 'ArrowRight' || e.key === 'd') keyDir = 1; });
  window.addEventListener('keyup', function (e) { if (/Arrow(Left|Right)|^[ad]$/.test(e.key)) keyDir = 0; });

  function sy(y) { return g.H - (y - camY) - 90; } // 세계 높이 → 화면 y

  function update(dt) {
    clock += dt;
    var L = left(), R = left() + colW();
    // 좌우: 손가락 쪽으로 따라가거나 방향키
    if (keyDir) p.vx = keyDir * 380;
    else if (tx !== null) p.vx = Math.max(-520, Math.min(520, (tx - p.x) * 9));
    else p.vx *= 0.9;
    p.x += p.vx * dt;
    if (p.x < L - 16) p.x = R + 16; else if (p.x > R + 16) p.x = L - 16;
    if (rocket > 0) {
      rocket -= dt; p.vy = 900;
      puff(p.x + Kit.rand(-5, 5), sy(p.y) + 30, 1, Math.random() < 0.5 ? '#ffd84a' : '#ff9a4a', 'flame', 40);
      if (Math.random() < 0.4) puff(p.x, sy(p.y) + 34, 1, '#fff', 'dust', 50);
    }
    else p.vy -= GRAV * dt;
    var py = p.y;
    p.y += p.vy * dt;

    var i, pl;
    for (i = 0; i < plats.length; i++) {
      pl = plats[i];
      if (pl.vx) { pl.x += pl.vx * dt; if (pl.x < L + 4 || pl.x + pl.w > R - 4) pl.vx *= -1; }
      if (pl.gone || p.vy > 0) continue;
      if (py >= pl.y + 20 && p.y <= pl.y + 20 && p.x > pl.x - 14 && p.x < pl.x + pl.w + 14) {
        p.y = pl.y + 20;
        p.vy = pl.spring ? SPRING : JUMP;
        Kit.sound(pl.spring ? 900 : 520, 0.07, pl.spring ? 'triangle' : 'sine');
        if (pl.spring) pl.squash = 0.2;
        sq = 1; pl.dip = 0.18;
        puff(p.x, sy(pl.y) + 1, pl.spring ? 7 : 4, pl.spring ? '#fff3a8' : '#fff', pl.spring ? 'star' : 'dust', pl.spring ? 170 : 70);
        if (pl.spring) ring(p.x, sy(pl.y), '#fff');
        if (pl.kind === 'b') {
          pl.gone = true;
          puff(pl.x + pl.w * 0.3, sy(pl.y) + 6, 5, '#d9a066', 'chip', 150); puff(pl.x + pl.w * 0.7, sy(pl.y) + 6, 5, '#b9814a', 'chip', 150);
          puff(pl.x + pl.w / 2, sy(pl.y) + 6, 4, '#fff', 'dust', 80);
        }
      }
    }
    for (i = things.length - 1; i >= 0; i--) {
      var t = things[i];
      if (t.vx) { t.x += t.vx * dt; if (t.x < L + 30 || t.x > R - 30) t.vx *= -1; }
      if (Math.hypot(t.x - p.x, t.y - (p.y + 4)) > 32) continue;
      if (t.kind === 'cloud') {
        if (rocket > 0) continue;
        things.splice(i, 1);
        puff(t.x, sy(t.y), 8, '#8a90b8', 'dust', 160);
        if (bubble) {
          bubble = false; p.vy = JUMP; Kit.toast('🫧 방울이 막았어요!'); Kit.sound(400, 0.15, 'square');
          puff(p.x, sy(p.y), 10, '#bfeaff', 'dot', 200); ring(p.x, sy(p.y), '#bfeaff');
        }
        else { Kit.shake(); p.vy = -300; Kit.sound(160, 0.25, 'square'); puff(p.x, sy(p.y), 8, '#ffe95a', 'star', 220); flash = 0.3; }
        continue;
      }
      things.splice(i, 1);
      if (t.kind === 'star') {
        stars++; Kit.float(p.x, sy(p.y) - 30, '+10', '#f0a000'); Kit.sound(1000, 0.06, 'triangle');
        puff(t.x, sy(t.y), 7, '#ffd84a', 'star', 180);
      }
      if (t.kind === 'rocket') { rocket = 2.4; Kit.toast('🚀 슈웅!'); Kit.tune([500, 700, 900, 1200]); puff(t.x, sy(t.y), 10, '#ffb347', 'star', 220); ring(t.x, sy(t.y), '#fff3a8'); }
      if (t.kind === 'bubble') { bubble = true; Kit.toast('🫧 방울 보호막'); Kit.tune([700, 900]); puff(t.x, sy(t.y), 8, '#bfeaff', 'dot', 160); ring(t.x, sy(t.y), '#dff4ff'); }
    }
    if (p.y - camY > g.H * 0.45) camY = p.y - g.H * 0.45;
    score = Math.max(score, Math.floor(p.y / 10));
    fill();
    while (plats.length && plats[0].y < camY - 140) plats.shift();
    things = things.filter(function (t) { return t.y > camY - 140; });
    if (p.y < camY - 110) {
      if (bubble) {
        bubble = false; p.y = camY - 100; p.vy = SPRING * 1.15; Kit.toast('🫧 방울이 받아 줬어요!'); Kit.tune([400, 700, 1000]);
        puff(p.x, g.H - 10, 12, '#bfeaff', 'dot', 240); ring(p.x, g.H - 10, '#dff4ff');
      }
      else over();
    }
  }

  // ───────── 그리기 도구 ─────────
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function ell(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, PI * 2); }
  function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function paint(fill, stroke, lw) { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = lw || 2.5; ctx.strokeStyle = stroke; ctx.stroke(); } }
  function grad(x0, y0, x1, y1, a, b) { var q = ctx.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function starPath(x, y, R, r, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = rot + i * PI / n, q = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
  }
  // 튀는 조각: dust(먼지) · star(반짝) · dot(동그라미) · chip(부스러기) · flame(불꽃) · ring(고리). 90개까지만.
  function puff(x, y, n, col, kind, sp) {
    for (var i = 0; i < n; i++) {
      if (P.length >= 90) P.shift();
      var a = Math.random() * 6.28, v = (sp || 120) * (0.35 + Math.random() * 0.65);
      var q = { x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'dust' ? 15 : 60), life: 0, max: 0.35 + Math.random() * 0.35, r: 3 + Math.random() * 4, col: col, kind: kind, rot: Math.random() * 6 };
      if (kind === 'flame') { q.vx *= 0.5; q.vy = 160 + Math.random() * 120; q.r = 6 + Math.random() * 5; q.max = 0.3 + Math.random() * 0.2; }
      P.push(q);
    }
  }
  function ring(x, y, col) { if (P.length >= 90) P.shift(); P.push({ x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.4, r: 10, col: col, kind: 'ring', rot: 0 }); }
  function drawP(dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var q = P[i];
      q.life += dt;
      if (q.life >= q.max) { P.splice(i, 1); continue; }
      var k = q.life / q.max;
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === 'ring') {
        ctx.globalAlpha = 1 - k; ctx.lineWidth = 4 * (1 - k) + 1; ctx.strokeStyle = q.col;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r + k * 44, 0, 7); ctx.stroke();
      } else if (q.kind === 'dust') {
        q.vx *= 0.93; q.vy *= 0.93;
        ctx.globalAlpha = (1 - k) * 0.7; ctx.fillStyle = q.col;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 + k * 1.6), 0, 7); ctx.fill();
      } else if (q.kind === 'flame') {
        ctx.globalAlpha = 1 - k; ctx.fillStyle = q.col;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - k * 0.7), 0, 7); ctx.fill();
      } else {
        q.vy += 620 * dt;
        ctx.globalAlpha = 1 - k * k; ctx.fillStyle = q.col;
        if (q.kind === 'star') { starPath(q.x, q.y, q.r * 1.5 * (1 - k * 0.5), q.r * 0.6, 4, q.rot + k * 4); ctx.fill(); }
        else if (q.kind === 'chip') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot + k * 6); ctx.fillRect(-q.r, -q.r * 0.6, q.r * 2, q.r * 1.2); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - k * 0.6), 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ───────── 배경 ─────────
  function skyCol(h, which) {
    var i = 0;
    while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
    var a = SKY[i], b = SKY[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), ca = a[which], cb = b[which];
    return 'rgb(' + Math.round(ca[0] + (cb[0] - ca[0]) * k) + ',' + Math.round(ca[1] + (cb[1] - ca[1]) * k) + ',' + Math.round(ca[2] + (cb[2] - ca[2]) * k) + ')';
  }
  // 구름은 한 번 그려 두고 찍어 쓴다(매 화면 여러 장을 그려도 가볍게).
  var cloudImg = null;
  function fluffy(x, y0, w) {
    if (!cloudImg) {
      cloudImg = document.createElement('canvas'); cloudImg.width = 360; cloudImg.height = 200;
      var c = cloudImg.getContext('2d'), W0 = 200;
      c.translate(170, 115); c.fillStyle = '#fff'; c.beginPath();
      c.arc(-W0 * 0.5, W0 * 0.08, W0 * 0.3, 0, 7); c.arc(-W0 * 0.12, -W0 * 0.14, W0 * 0.4, 0, 7);
      c.arc(W0 * 0.34, -W0 * 0.02, W0 * 0.33, 0, 7); c.arc(W0 * 0.64, W0 * 0.12, W0 * 0.22, 0, 7);
      c.rect(-W0 * 0.5, W0 * 0.05, W0 * 1.14, W0 * 0.3);
      c.fill();
    }
    var k = w / 200;
    ctx.drawImage(cloudImg, x - 170 * k, y0 - 115 * k, 360 * k, 200 * k);
  }
  function backdrop() {
    var i, W = g.W, H = g.H, L = left(), cw = colW();
    ctx.fillStyle = grad(0, 0, 0, H, skyCol(camY, 1), skyCol(camY, 2)); ctx.fillRect(0, 0, W, H);
    // 별: 높이 올라갈수록 또렷해진다
    var night = clamp((camY - 4500) / 6000, 0, 1);
    if (night > 0) {
      for (i = 0; i < 46; i++) {
        var sx = hash(i * 2.3) * W, syy = (hash(i * 5.9) * (H + 40) + camY * 0.03) % (H + 40) - 20, tw = 0.55 + 0.45 * Math.sin(vt * 2 + i * 1.7);
        ctx.globalAlpha = night * tw; ctx.fillStyle = i % 5 ? '#fff' : '#fff3a8';
        if (i % 7 === 0) { starPath(sx, syy, 4.5, 1.5, 4, 0); ctx.fill(); } else { ell(sx, syy, 1.1 + hash(i) * 1.2, 1.1 + hash(i) * 1.2); ctx.fill(); }
      }
      ctx.globalAlpha = night;
      // 달
      var mx = W * 0.78, my = H * 0.2 + ((camY * 0.02) % 60), mr = Math.min(W, H) * 0.07;
      ctx.fillStyle = 'rgba(255,250,210,.18)'; ell(mx, my, mr * 1.7, mr * 1.7); ctx.fill();
      ell(mx, my, mr, mr); paint(grad(mx, my - mr, mx, my + mr, '#fffbe0', '#ffe9a0'), '#e0b84a', 2);
      ctx.fillStyle = 'rgba(224,184,74,.45)'; ell(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, mr * 0.16); ctx.fill(); ell(mx + mr * 0.25, my + mr * 0.3, mr * 0.24, mr * 0.2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // 낮의 해
    var day = 1 - clamp(camY / 5000, 0, 1);
    if (day > 0) {
      var ux = W * 0.8, uy = H * 0.16 + camY * 0.05, ur = Math.min(W, H) * 0.075;
      ctx.globalAlpha = day;
      ctx.fillStyle = 'rgba(255,246,180,.4)'; ell(ux, uy, ur * 1.8, ur * 1.8); ctx.fill();
      ctx.save(); ctx.translate(ux, uy); ctx.rotate(vt * 0.15); ctx.fillStyle = 'rgba(255,226,120,.6)';
      for (i = 0; i < 10; i++) { ctx.rotate(PI / 5); ctx.beginPath(); ctx.moveTo(ur * 1.15, -ur * 0.13); ctx.lineTo(ur * 1.55, 0); ctx.lineTo(ur * 1.15, ur * 0.13); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      ell(ux, uy, ur, ur); paint(grad(ux, uy - ur, ux, uy + ur, '#fff3a0', '#ffc94a'), '#e89b2c', 2.5);
      ctx.globalAlpha = 1;
    }
    // 먼 구름 · 가까운 구름 (올라가는 만큼 아래로 흘러간다)
    var ca = 1 - clamp((camY - 9000) / 7000, 0, 0.75);
    for (i = 0; i < 9; i++) {
      var near = i % 3 === 0, par = near ? 0.32 : 0.14, w = (near ? 70 : 42) + hash(i) * 30;
      var cx = (hash(i * 3.7) * (W + 240) + vt * (near ? 9 : 5)) % (W + 240) - 120;
      var cy = ((hash(i * 8.1) * (H + 200) + camY * par) % (H + 200)) - 100;
      ctx.globalAlpha = ca * (near ? 0.9 : 0.6);
      fluffy(cx, cy, w);
    }
    ctx.globalAlpha = 1;
    // 맨 아래: 먼 산과 구름 바다 (출발할 때만 보인다)
    var gy = H - 40 + camY * 0.6;
    if (gy < H + 220) {
      var x;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (x = 0; x <= W + 16; x += 16) ctx.lineTo(x, gy - 110 - 50 * Math.sin(x / 90 + 1) - 24 * Math.sin(x / 37));
      ctx.lineTo(W + 16, H); ctx.closePath(); ctx.fillStyle = '#c3d6f7'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, H);
      for (x = 0; x <= W + 16; x += 16) ctx.lineTo(x, gy - 60 - 30 * Math.sin(x / 70 + 3) - 12 * Math.sin(x / 23));
      ctx.lineTo(W + 16, H); ctx.closePath(); ctx.fillStyle = '#b4e3bd'; ctx.fill();
    }
    var by = H - 6 + camY * 0.9;
    if (by < H + 90) {
      for (i = 0; i < Math.ceil(W / 70) + 2; i++) fluffy(i * 70 - 30 + Math.sin(vt * 0.8 + i) * 6, by - 22 + (i % 2) * 10, 96);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, by, W, H);
    }
    // 놀이 칸 밖은 살짝 어둡게 (가로 화면)
    if (L > 2) {
      ctx.fillStyle = 'rgba(40,50,110,.16)'; ctx.fillRect(0, 0, L, H); ctx.fillRect(L + cw, 0, W - L - cw, H);
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
      ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(L, H); ctx.moveTo(L + cw, 0); ctx.lineTo(L + cw, H); ctx.stroke(); ctx.setLineDash([]);
    }
    // 높이 눈금: 100 마다
    var first = Math.ceil((camY - 100) / 1000);
    ctx.font = '700 12px system-ui, "Malgun Gothic", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (i = Math.max(1, first); i * 1000 < camY + H + 100; i++) {
      var ly = sy(i * 1000 - 20);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.setLineDash([4, 8]);
      ctx.beginPath(); ctx.moveTo(L + 44, ly); ctx.lineTo(L + cw - 6, ly); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText(i * 100, L + 8, ly);
    }
  }

  // ───────── 발판 ─────────
  function platform(pl, y, dt) {
    var x = pl.x, w = pl.w, i;
    if (pl.dip) { pl.dip = Math.max(0, pl.dip - dt); y += Math.sin(pl.dip / 0.18 * PI) * 5; }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (pl.kind === 'm') { // 움직이는 구름 발판: 양쪽 날개가 파닥인다
      var fl = Math.sin(vt * 12 + pl.y) * 0.5;
      for (i = -1; i <= 1; i += 2) {
        ctx.save(); ctx.translate(i < 0 ? x + 3 : x + w - 3, y + 6); ctx.rotate(i * (fl - 0.5));
        ell(i * 9, 0, 10, 5); paint('#ffffff', NAVY, 2); ctx.restore();
      }
      rr(x, y, w, 14, 7); paint(grad(0, y, 0, y + 14, '#c9ecff', '#6fb6f5'), NAVY, 2.2);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(x + 6, y + 2.5, w - 12, 3, 1.5); ctx.fill();
      ctx.fillStyle = NAVY; // 가는 방향 화살표
      var d = pl.vx > 0 ? 1 : -1, ax = x + w / 2;
      ctx.beginPath(); ctx.moveTo(ax + d * 6, y + 9); ctx.lineTo(ax - d * 2, y + 6); ctx.lineTo(ax - d * 2, y + 12); ctx.closePath(); ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1;
    } else if (pl.kind === 'b') { // 부서지는 과자 발판
      rr(x, y, w, 14, 5); paint(grad(0, y, 0, y + 14, '#f2c98f', '#d39a5c'), OUT, 2.2);
      ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(x + 5, y + 2.5, w - 10, 2.5, 1); ctx.fill();
      ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + w * 0.42, y); ctx.lineTo(x + w * 0.5, y + 5); ctx.lineTo(x + w * 0.44, y + 9); ctx.lineTo(x + w * 0.54, y + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w * 0.76, y); ctx.lineTo(x + w * 0.72, y + 6); ctx.stroke();
      ctx.fillStyle = '#8a5a34'; ell(x + w * 0.2, y + 8, 2, 1.6); ctx.fill(); ell(x + w * 0.86, y + 9, 1.8, 1.4); ctx.fill();
    } else { // 풀이 난 흙 발판
      ctx.beginPath(); ctx.moveTo(x + 5, y + 7);
      ctx.lineTo(x + w - 5, y + 7); ctx.quadraticCurveTo(x + w * 0.82, y + 22, x + w * 0.62, y + 19);
      ctx.quadraticCurveTo(x + w * 0.5, y + 27, x + w * 0.36, y + 20); ctx.quadraticCurveTo(x + w * 0.16, y + 22, x + 5, y + 7); ctx.closePath();
      paint(grad(0, y + 6, 0, y + 26, '#d9a36a', '#b47a48'), OUT, 2.2);
      rr(x, y, w, 12, 6); paint(grad(0, y, 0, y + 12, '#a9ec86', '#5cc468'), DG, 2.2);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(x + 6, y + 2.2, w - 12, 2.6, 1.3); ctx.fill();
      var h = hash(pl.y);
      if (!pl.spring && h < 0.4) { // 풀잎
        var gx = x + 10 + h * 2 * (w - 20);
        ctx.strokeStyle = DG; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx - 3, y - 6); ctx.moveTo(gx + 3, y); ctx.lineTo(gx + 6, y - 5); ctx.stroke();
      } else if (!pl.spring && h > 0.75) { // 작은 꽃
        var fx = x + 10 + (h - 0.75) * 4 * (w - 20);
        ctx.strokeStyle = DG; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx, y - 6); ctx.stroke();
        ctx.fillStyle = h > 0.88 ? '#ff9db8' : '#fff'; for (i = 0; i < 5; i++) { ell(fx + Math.cos(i * 1.257) * 2.6, y - 8 + Math.sin(i * 1.257) * 2.6, 2, 2); ctx.fill(); }
        ctx.fillStyle = '#ffd84a'; ell(fx, y - 8, 1.7, 1.7); ctx.fill();
      }
    }
    if (pl.spring) { // 통통 버섯: 밟히면 납작해졌다가 튀어 오른다
      if (pl.squash) pl.squash = Math.max(0, pl.squash - dt);
      var k = pl.squash ? 1 - Math.sin(pl.squash / 0.2 * PI) * 0.45 : 1 + Math.sin(vt * 4 + pl.y) * 0.03, mx = x + w / 2;
      ctx.save(); ctx.translate(mx, y + 1); ctx.scale(2 - k, k);
      rr(-4.5, -10, 9, 10, 3); paint('#fff5e0', OUT, 2);
      ctx.beginPath(); ctx.ellipse(0, -8, 13, 11, 0, PI, 0); ctx.quadraticCurveTo(0, -5, -13, -8); ctx.closePath();
      paint(grad(0, -19, 0, -7, '#ff9c9c', '#f0566e'), '#8f2f45', 2);
      ctx.fillStyle = '#fff'; ell(-6, -12, 2.4, 2); ctx.fill(); ell(3, -15, 2.6, 2); ctx.fill(); ell(8, -10.5, 1.6, 1.4); ctx.fill();
      ctx.restore();
    }
  }

  // ───────── 주울 것 · 먹구름 ─────────
  function star(x, y0, r, ph) {
    var b = 1 + Math.sin(vt * 6 + ph) * 0.08;
    ctx.fillStyle = 'rgba(255,240,150,.45)'; ell(x, y0, r * 1.5 * b, r * 1.5 * b); ctx.fill();
    ctx.lineJoin = 'round';
    starPath(x, y0, r * b, r * 0.52 * b, 5, -PI / 2 + Math.sin(vt * 3 + ph) * 0.18);
    paint(grad(x, y0 - r, x, y0 + r, '#fff27a', '#ffb52e'), '#c9781a', 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ell(x - r * 0.25, y0 - r * 0.3, r * 0.16, r * 0.1, -0.6); ctx.fill();
    ctx.fillStyle = OUT; ell(x - r * 0.2, y0 + r * 0.02, 1.5, 2); ctx.fill(); ell(x + r * 0.2, y0 + r * 0.02, 1.5, 2); ctx.fill();
  }
  function soap(x, y0, r) {
    var q = ctx.createRadialGradient(x - r * 0.3, y0 - r * 0.35, r * 0.1, x, y0, r);
    q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.55, 'rgba(170,225,255,.22)'); q.addColorStop(1, 'rgba(120,190,255,.6)');
    ell(x, y0, r, r); paint(q, '#6fb6f5', 2.5);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(2, r * 0.1); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y0, r * 0.74, -2.6, -1.8); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(x + r * 0.4, y0 + r * 0.45, r * 0.09, r * 0.09); ctx.fill();
  }
  function rocketShape(x, y0, s, withFrog) {
    ctx.save(); ctx.translate(x, y0); ctx.lineJoin = 'round';
    // 날개
    ctx.beginPath(); ctx.moveTo(-s * 0.26, s * 0.1); ctx.lineTo(-s * 0.56, s * 0.52); ctx.lineTo(-s * 0.24, s * 0.42); ctx.closePath(); paint('#ff6b7d', '#8f2f45', 2.2);
    ctx.beginPath(); ctx.moveTo(s * 0.26, s * 0.1); ctx.lineTo(s * 0.56, s * 0.52); ctx.lineTo(s * 0.24, s * 0.42); ctx.closePath(); paint('#ff6b7d', '#8f2f45', 2.2);
    // 몸통
    ctx.beginPath(); ctx.moveTo(0, -s * 0.62);
    ctx.bezierCurveTo(s * 0.42, -s * 0.3, s * 0.32, s * 0.25, s * 0.24, s * 0.44); ctx.lineTo(-s * 0.24, s * 0.44);
    ctx.bezierCurveTo(-s * 0.32, s * 0.25, -s * 0.42, -s * 0.3, 0, -s * 0.62); ctx.closePath();
    paint(grad(-s * 0.3, 0, s * 0.3, 0, '#ffffff', '#d9e2f5'), NAVY, 2.4);
    // 코
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ff6b7d'; ctx.fillRect(-s * 0.5, -s * 0.7, s, s * 0.3); ctx.restore();
    // 창
    ell(0, -s * 0.08, s * 0.17, s * 0.17); paint(withFrog ? '#8fe07a' : '#9adfff', NAVY, 2.2);
    if (withFrog) { ctx.fillStyle = '#2b2a3a'; ell(-s * 0.07, -s * 0.11, s * 0.035, s * 0.045); ctx.fill(); ell(s * 0.07, -s * 0.11, s * 0.035, s * 0.045); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,255,255,.8)'; ell(-s * 0.05, -s * 0.13, s * 0.05, s * 0.035, -0.6); ctx.fill(); }
    rr(-s * 0.16, s * 0.44, s * 0.32, s * 0.09, 2); paint('#8a90b8', NAVY, 2);
    ctx.restore();
  }
  function storm(x, y0, i) {
    var w = 30, b = Math.sin(vt * 3 + i) * 2;
    y0 += b;
    // 빗줄기와 번개
    ctx.strokeStyle = 'rgba(120,170,255,.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (var k = 0; k < 3; k++) { var ry = (vt * 60 + k * 9) % 16; ctx.beginPath(); ctx.moveTo(x - 12 + k * 12, y0 + 14 + ry); ctx.lineTo(x - 14 + k * 12, y0 + 20 + ry); ctx.stroke(); }
    if (Math.floor(vt * 5 + i) % 3) {
      ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x + 3, y0 + 10); ctx.lineTo(x - 5, y0 + 22); ctx.lineTo(x + 1, y0 + 22); ctx.lineTo(x - 3, y0 + 33); ctx.lineTo(x + 9, y0 + 18); ctx.lineTo(x + 3, y0 + 18); ctx.lineTo(x + 8, y0 + 10); ctx.closePath();
      paint('#ffe95a', '#c98a1a', 1.8);
    }
    // 구름 몸: 테두리 → 속 → 밝은 윗면
    function body(d, col, oy) {
      ctx.fillStyle = col; ctx.beginPath();
      ctx.arc(x - w * 0.5, y0 + w * 0.12 + oy, w * 0.32 + d, 0, 7); ctx.arc(x - w * 0.1, y0 - w * 0.18 + oy, w * 0.44 + d, 0, 7);
      ctx.arc(x + w * 0.4, y0 - w * 0.02 + oy, w * 0.36 + d, 0, 7); ctx.arc(x + w * 0.68, y0 + w * 0.16 + oy, w * 0.24 + d, 0, 7);
      ctx.rect(x - w * 0.5, y0 + w * 0.1 + oy - d, w * 1.18, w * 0.34 + d * 2);
      ctx.fill();
    }
    body(2.5, '#2e3157', 0); body(0, '#6f7499', 0);
    ctx.save(); ctx.beginPath(); ctx.rect(x - w, y0 - w, w * 2, w * 0.95); ctx.clip(); body(-3, '#8d92b8', -1); ctx.restore();
    // 뾰로통한 얼굴
    ctx.strokeStyle = '#23254a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x - 11, y0 - 3); ctx.lineTo(x - 4, y0); ctx.moveTo(x + 13, y0 - 3); ctx.lineTo(x + 6, y0); ctx.stroke();
    ctx.fillStyle = '#23254a'; ell(x - 7, y0 + 4, 2, 2.4); ctx.fill(); ell(x + 9, y0 + 4, 2, 2.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 1, y0 + 12, 3.5, 1.15 * PI, 1.85 * PI); ctx.stroke();
  }

  // ───────── 개구리 ─────────
  function frog(x, y0) {
    var up = p.vy > 0, str = clamp(p.vy / 720, -1, 1) * 0.14;
    if (st !== 'play') str = Math.sin(vt * 3) * 0.03;
    ctx.save(); ctx.translate(x, y0 + 22);
    ctx.scale(face * (1 - str * 0.6 + sq * 0.3), 1 + str - sq * 0.32);
    ctx.translate(0, -22);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 뒷다리: 오를 때는 쭉 펴고, 내려올 때는 오므린다
    var i;
    for (i = -1; i <= 1; i += 2) {
      var fx = up ? i * 12 : i * 19, fy = up ? 22 : 16, kx = up ? i * 15 : i * 20, ky = up ? 13 : 7;
      ctx.strokeStyle = DG; ctx.lineWidth = 9.5; ctx.beginPath(); ctx.moveTo(i * 9, 9); ctx.quadraticCurveTo(kx, ky, fx, fy); ctx.stroke();
      ctx.strokeStyle = '#6fd06a'; ctx.lineWidth = 5.5; ctx.stroke();
      ell(fx + i * 3, fy + 1, 6.5, 3.2, i * 0.2); paint('#8fe07a', DG, 2);
    }
    // 몸
    ell(0, 3, 17, 15); paint(grad(0, -12, 0, 18, '#b4f28a', '#5fc56a'), DG, 2.5);
    ctx.fillStyle = '#efffd0'; ell(0, 9, 10.5, 7.5); ctx.fill();
    // 팔
    for (i = -1; i <= 1; i += 2) {
      ctx.strokeStyle = DG; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.moveTo(i * 14, 4); ctx.lineTo(i * (up ? 17 : 22), up ? 12 : -3 + Math.sin(vt * 20) * 1.5); ctx.stroke();
      ctx.strokeStyle = '#8fe07a'; ctx.lineWidth = 3.5; ctx.stroke();
    }
    // 눈
    var look = clamp(-p.vy / 900, -1, 1) * 1.6;
    for (i = -1; i <= 1; i += 2) {
      ell(i * 9, -11, 8, 8); paint('#a4ec82', DG, 2.5);
      ell(i * 9, -11.5, 5.4, 5.6); ctx.fillStyle = '#fff'; ctx.fill();
      if (st === 'over') { ctx.strokeStyle = '#2b2a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i * 9 - 3, -14); ctx.lineTo(i * 9 + 3, -9); ctx.moveTo(i * 9 + 3, -14); ctx.lineTo(i * 9 - 3, -9); ctx.stroke(); }
      else if ((vt % 3.3) < 0.12) { ctx.strokeStyle = '#2b2a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i * 9 - 3.5, -11.5); ctx.lineTo(i * 9 + 3.5, -11.5); ctx.stroke(); }
      else { ctx.fillStyle = '#2b2a3a'; ell(i * 9 + 1.4, -11.5 + look, 2.8, 3.1); ctx.fill(); ctx.fillStyle = '#fff'; ell(i * 9 + 2.4, -12.8 + look, 1, 1); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(255,130,160,.55)'; ell(-11.5, 1, 3.2, 2.1); ctx.fill(); ell(11.5, 1, 3.2, 2.1); ctx.fill();
    // 입
    ctx.strokeStyle = DG; ctx.lineWidth = 2;
    if (up && p.vy > 250) { ctx.beginPath(); ctx.arc(0, -0.5, 5, 0, PI); ctx.closePath(); paint('#c9415c', DG, 2); }
    else if (p.vy < -500) { ell(0, 2.5, 3, 3.6); paint('#c9415c', DG, 2); }
    else { ctx.beginPath(); ctx.arc(0, -2, 6.5, 0.15 * PI, 0.85 * PI); ctx.stroke(); }
    ctx.restore();
  }

  function draw(dt) {
    vt += dt;
    if (sq > 0) sq = Math.max(0, sq - dt * 5);
    if (flash > 0) flash -= dt;
    if (p.vx > 40) face = 1; else if (p.vx < -40) face = -1;
    ctx.clearRect(0, 0, g.W, g.H);
    var i;
    backdrop();
    for (i = 0; i < plats.length; i++) {
      var pl = plats[i];
      if (pl.gone) continue;
      var y = sy(pl.y);
      if (y < -30 || y > g.H + 30) continue;
      platform(pl, y, dt);
    }
    for (i = 0; i < things.length; i++) {
      var t = things[i], ty = sy(t.y);
      if (ty < -40 || ty > g.H + 40) continue;
      if (t.kind === 'cloud') { storm(t.x, ty, i); continue; }
      ty += Math.sin(clock * 5 + i) * 3 + (st !== 'play' ? Math.sin(vt * 3 + i) * 2 : 0);
      if (t.kind === 'star') star(t.x, ty, 13, i);
      else if (t.kind === 'bubble') soap(t.x, ty, 14 + Math.sin(vt * 4 + i) * 1);
      else { ctx.fillStyle = 'rgba(255,236,150,.5)'; ell(t.x, ty, 20, 20); ctx.fill(); ctx.save(); ctx.translate(t.x, ty); ctx.rotate(0.5 + Math.sin(vt * 3) * 0.12); rocketShape(0, 0, 30, false); ctx.restore(); }
    }
    var py = sy(p.y) - 2;
    if (rocket > 0) {
      // 로켓 불꽃
      var fl = 16 + Math.sin(vt * 40) * 5;
      ctx.beginPath(); ctx.moveTo(p.x - 8, py + 25); ctx.quadraticCurveTo(p.x, py + 25 + fl * 2.2, p.x + 8, py + 25); ctx.closePath(); ctx.fillStyle = '#ff9a4a'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(p.x - 4.5, py + 25); ctx.quadraticCurveTo(p.x, py + 25 + fl * 1.3, p.x + 4.5, py + 25); ctx.closePath(); ctx.fillStyle = '#fff3a8'; ctx.fill();
      ctx.save(); ctx.translate(p.x, py); ctx.rotate(clamp(p.vx / 520, -1, 1) * 0.25); rocketShape(0, 0, 50, true); ctx.restore();
      // 바람 줄
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (i = 0; i < 5; i++) { var lx = left() + hash(i + 1) * colW(), ly = (vt * 900 + i * 173) % (g.H + 120) - 60; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 46); ctx.stroke(); }
    } else frog(p.x, py);
    if (bubble) soap(p.x, py, 32 + Math.sin(vt * 5) * 1.5);
    drawP(dt);
    Kit.fx(ctx, dt);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,220,' + Math.max(0, flash) * 1.2 + ')'; ctx.fillRect(0, 0, g.W, g.H); }
    Kit.hud('⛰️ ' + score + '   ⭐ ' + stars + (bubble ? '  🫧' : '') + (rocket > 0 ? '  🚀' : ''));
  }

  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐸', title: '하늘 점프', text: '발판을 밟으면 저절로 뛰어요.\n손가락을 댄 쪽으로 움직여요.\n🚀 로켓 · 🫧 방울 보호막 · ⭐ 별\n⛈️ 먹구름은 피해요!', button: '시작', onStart: start });
})();
