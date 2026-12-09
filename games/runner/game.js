// 토끼 달리기: 화면을 누르면 점프(공중에서 한 번 더 가능). 장애물을 넘고 별을 모은다.
// 아이템: 🛡️ 한 번 막아 줌 · 🧲 별을 끌어당김 · 🥕 잠깐 무적 돌진.
// 그림은 전부 캔버스에 직접 그린다(이모지는 기기마다 달라 보여서 쓰지 않는다). 규칙·판정은 그대로.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var OBST = ['🌵', '🪨', '🍄', '🌷'];
  var st = 'ready', y, vy, jumps, obs, picks, t, spawn, pickIn, itemIn, clouds, bonus, shield, magnet, dash;
  // 아래는 보이는 것에만 쓰는 값
  var OUT = '#6b4636', NAVY = '#3a4474', PI = Math.PI;
  var P = [], dist = 0, vt = 0, sq = 0, prevY = 0, bgc = null, flash = 0;

  function ground() { return Math.round(g.H * 0.78); }
  function reset() {
    y = 0; vy = 0; jumps = 0; obs = []; picks = []; t = 0; spawn = 1.2; pickIn = 0.8; itemIn = 7;
    bonus = 0; shield = false; magnet = 0; dash = 0;
    clouds = [];
    for (var i = 0; i < 4; i++) clouds.push({ x: Kit.rand(0, g.W), y: Kit.rand(40, g.H * 0.45), s: Kit.rand(40, 80) });
    Kit.clearFx();
    P.length = 0; sq = 0; prevY = 0; flash = 0;
  }
  function total() { return Math.floor(t * 10) + bonus; }
  function start() { reset(); st = 'play'; }
  function over() {
    st = 'over';
    var score = total(), best = Kit.best('runner', score);
    Kit.shake();
    Kit.sound(200, 0.3, 'triangle');
    Kit.show({ emoji: '🐰', title: '꽈당!', text: '점수 ' + score + ' (별 보너스 ' + bonus + ')\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }

  g.c.addEventListener('pointerdown', function () {
    if (st !== 'play' || jumps >= 2) return;
    vy = jumps === 0 ? 620 : 520;
    jumps++;
    Kit.sound(jumps === 1 ? 600 : 800, 0.08);
    var G = ground(), px = Math.max(60, g.W * 0.2);
    if (jumps === 1) puff(px - 6, G - 2, 5, '#fff', 'dust', 70);
    else { puff(px, G - 22 - y + 16, 6, '#fff7b0', 'star', 110); ring(px, G - 22 - y + 14, '#ffffff'); }
  });

  function update(dt) {
    t += dt;
    if (magnet > 0) magnet -= dt;
    if (dash > 0) dash -= dt;
    var speed = Math.min(620, 250 + t * 9) * (dash > 0 ? 1.6 : 1);
    var G = ground(), px = Math.max(60, g.W * 0.2);
    dist += speed * dt;
    vy -= 1700 * dt;
    y += vy * dt;
    if (y <= 0) { y = 0; vy = 0; jumps = 0; }
    spawn -= dt;
    if (spawn <= 0) {
      spawn = Kit.rand(0.9, 1.7) * Math.max(0.6, 1 - t * 0.006);
      if (t > 12 && Math.random() < 0.25) obs.push({ x: g.W + 40, ch: '🐦', s: 38, h: 112 }); // 새: 뛰지 말고 밑으로 지나간다
      else { var s = Kit.rand(34, 46); obs.push({ x: g.W + 40, ch: Kit.pick(OBST), s: s, h: s / 2 }); }
    }
    pickIn -= dt;
    if (pickIn <= 0) {
      pickIn = Kit.rand(0.5, 1.3);
      picks.push({ x: g.W + 40, h: Kit.pick([24, 24, 95, 150]), ch: '⭐', kind: 'star' });
    }
    itemIn -= dt;
    if (itemIn <= 0) {
      itemIn = Kit.rand(9, 14);
      var k = Kit.pick(shield ? ['magnet', 'dash'] : ['shield', 'magnet', 'dash']);
      picks.push({ x: g.W + 40, h: Kit.pick([60, 110]), ch: { shield: '🛡️', magnet: '🧲', dash: '🥕' }[k], kind: k });
    }
    var i, o, p, cy = 22 + y;
    for (i = obs.length - 1; i >= 0; i--) {
      o = obs[i];
      o.x -= speed * dt;
      if (o.x < -50) { obs.splice(i, 1); continue; }
      if (Math.hypot(o.x - px, cy - o.h) < 18 + o.s * 0.36) {
        if (dash > 0) {
          obs.splice(i, 1); bonus += 3;
          puff(o.x, G - o.h, 9, '#ffb347', 'star', 220); puff(o.x, G - o.h, 5, '#fff', 'dust', 120); ring(o.x, G - o.h, '#ffd27a');
          Kit.float(o.x, G - o.h - 30, '+3'); Kit.sound(300, 0.08, 'square'); continue;
        }
        if (shield) {
          shield = false; obs.splice(i, 1);
          puff(o.x, G - o.h, 10, '#9adfff', 'dot', 220); ring(px, G - cy, '#9adfff'); flash = 0.25;
          Kit.toast('🛡️ 막았다!'); Kit.shake(); Kit.sound(400, 0.15, 'square'); continue;
        }
        puff(px + 12, G - cy, 8, '#fff', 'star', 200); puff(px, G - 4, 6, '#fff', 'dust', 120);
        over(); return;
      }
    }
    for (i = picks.length - 1; i >= 0; i--) {
      p = picks[i];
      p.x -= speed * dt;
      if (p.kind === 'star' && (magnet > 0 || dash > 0) && Math.abs(p.x - px) < 240) {
        p.x += (px - p.x) * 6 * dt; p.h += (cy - p.h) * 6 * dt;
      }
      if (p.x < -50) { picks.splice(i, 1); continue; }
      if (Math.hypot(p.x - px, cy - p.h) < 36) {
        picks.splice(i, 1);
        if (p.kind === 'star') {
          bonus += 5; Kit.float(px + 20, G - cy - 30, '+5', '#f0a000'); Kit.sound(1000 + Math.random() * 200, 0.06, 'triangle');
          puff(p.x, G - p.h, 6, '#ffd84a', 'star', 170);
        }
        else {
          Kit.tune([660, 880, 1100]);
          if (p.kind === 'shield') { shield = true; Kit.toast('🛡️ 방패!'); }
          if (p.kind === 'magnet') { magnet = 7; Kit.toast('🧲 별 자석!'); }
          if (p.kind === 'dash') { dash = 4; Kit.toast('🥕 무적 돌진!'); }
          puff(p.x, G - p.h, 12, p.kind === 'shield' ? '#9adfff' : p.kind === 'magnet' ? '#ff9db0' : '#ffb347', 'star', 230);
          ring(p.x, G - p.h, '#fff3a8'); flash = 0.2;
        }
      }
    }
    for (i = 0; i < clouds.length; i++) {
      clouds[i].x -= speed * 0.15 * dt;
      if (clouds[i].x < -60) { clouds[i].x = g.W + 60; clouds[i].y = Kit.rand(40, g.H * 0.45); }
    }
  }

  // ───────── 그리기 도구 ─────────
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function ell(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, PI * 2); }
  function paint(fill, stroke, lw) { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = lw || 2.5; ctx.strokeStyle = stroke; ctx.stroke(); } }
  function grad(x0, y0, x1, y1, a, b) { var q = ctx.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function starPath(x, y, R, r, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = rot + i * PI / n, q = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
  }
  // 튀는 조각: dust(먼지) · star(반짝) · dot(동그라미) · ring(퍼지는 고리). 개수는 90개까지만.
  function puff(x, y, n, col, kind, sp) {
    for (var i = 0; i < n; i++) {
      if (P.length >= 90) P.shift();
      var a = Math.random() * 6.28, v = (sp || 120) * (0.35 + Math.random() * 0.65);
      P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'dust' ? 25 : 70), life: 0, max: 0.35 + Math.random() * 0.35, r: 3 + Math.random() * 4, col: col, kind: kind, rot: Math.random() * 6 });
    }
  }
  function ring(x, y, col) { if (P.length >= 90) P.shift(); P.push({ x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.4, r: 10, col: col, kind: 'ring', rot: 0 }); }
  function drawP(dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.life += dt;
      if (p.life >= p.max) { P.splice(i, 1); continue; }
      var k = p.life / p.max;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'ring') {
        ctx.globalAlpha = 1 - k; ctx.lineWidth = 4 * (1 - k) + 1; ctx.strokeStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + k * 46, 0, 7); ctx.stroke();
      } else if (p.kind === 'dust') {
        p.vx *= 0.93; p.vy *= 0.93;
        ctx.globalAlpha = (1 - k) * 0.7; ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k * 1.6), 0, 7); ctx.fill();
      } else {
        p.vy += 520 * dt;
        ctx.globalAlpha = 1 - k * k; ctx.fillStyle = p.col;
        if (p.kind === 'star') { starPath(p.x, p.y, p.r * 1.5 * (1 - k * 0.5), p.r * 0.6, 4, p.rot + k * 4); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ───────── 배경 ─────────
  function sky() {
    if (!bgc || bgc.width !== g.W || bgc.height !== g.H) {
      bgc = document.createElement('canvas'); bgc.width = Math.max(1, g.W); bgc.height = Math.max(1, g.H);
      var b = bgc.getContext('2d'), G = ground();
      var q = b.createLinearGradient(0, 0, 0, G);
      q.addColorStop(0, '#8fd3ff'); q.addColorStop(0.55, '#c9ecff'); q.addColorStop(1, '#fff3d6');
      b.fillStyle = q; b.fillRect(0, 0, g.W, g.H);
      var sx = g.W * 0.8, sy = g.H * 0.2, sr = Math.min(g.W, g.H) * 0.085;
      var h = b.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 3.4);
      h.addColorStop(0, 'rgba(255,248,190,.85)'); h.addColorStop(1, 'rgba(255,248,190,0)');
      b.fillStyle = h; b.fillRect(0, 0, g.W, g.H);
    }
    ctx.drawImage(bgc, 0, 0);
  }
  function sun() {
    var x = g.W * 0.8, y0 = g.H * 0.2, r = Math.min(g.W, g.H) * 0.085, i;
    ctx.save(); ctx.translate(x, y0); ctx.rotate(vt * 0.15);
    ctx.fillStyle = 'rgba(255,226,120,.55)';
    for (i = 0; i < 10; i++) {
      ctx.rotate(PI / 5);
      ctx.beginPath(); ctx.moveTo(r * 1.15, -r * 0.13); ctx.lineTo(r * (1.55 + 0.08 * Math.sin(vt * 2 + i)), 0); ctx.lineTo(r * 1.15, r * 0.13); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ell(x, y0, r, r); paint(grad(x, y0 - r, x, y0 + r, '#fff3a0', '#ffc94a'), '#e89b2c', 2.5);
    ctx.fillStyle = OUT; ell(x - r * 0.32, y0 - r * 0.08, r * 0.07, r * 0.1); ctx.fill(); ell(x + r * 0.32, y0 - r * 0.08, r * 0.07, r * 0.1); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y0 + r * 0.08, r * 0.24, 0.15 * PI, 0.85 * PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,140,120,.45)'; ell(x - r * 0.52, y0 + r * 0.2, r * 0.14, r * 0.09); ctx.fill(); ell(x + r * 0.52, y0 + r * 0.2, r * 0.14, r * 0.09); ctx.fill();
  }
  function cloud(x, y0, s) {
    var w = s * 0.62;
    ctx.fillStyle = 'rgba(150,190,230,.35)';
    ell(x, y0 + w * 0.3, w * 0.95, w * 0.2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - w * 0.5, y0 + w * 0.08, w * 0.3, 0, 7); ctx.arc(x - w * 0.12, y0 - w * 0.14, w * 0.4, 0, 7);
    ctx.arc(x + w * 0.34, y0 - w * 0.02, w * 0.33, 0, 7); ctx.arc(x + w * 0.64, y0 + w * 0.12, w * 0.22, 0, 7);
    ctx.rect(x - w * 0.5, y0 + w * 0.05, w * 1.14, w * 0.3);
    ctx.fill();
  }
  function hillY(x, off, base, amp, wl) { return base - amp * (0.55 + 0.45 * Math.sin((x + off) / wl)) - amp * 0.22 * Math.sin((x + off) / (wl * 0.37) + 1.3); }
  function hills(off, base, amp, wl, top, bot) {
    var G = ground(), x;
    ctx.beginPath(); ctx.moveTo(0, G + 2);
    for (x = 0; x <= g.W + 14; x += 14) ctx.lineTo(x, hillY(x, off, base, amp, wl));
    ctx.lineTo(g.W + 14, G + 2); ctx.closePath();
    ctx.fillStyle = grad(0, base - amp * 1.2, 0, G, top, bot); ctx.fill();
  }
  function trees(off, base, amp, wl, gap, sz, c1, c2) {
    var first = Math.floor(off / gap), i, n = Math.ceil(g.W / gap) + 2;
    for (i = 0; i < n; i++) {
      var id = first + i, h = hash(id);
      if (h < 0.3) continue;
      var x = id * gap - off + h * gap * 0.5, by = hillY(x, off, base, amp, wl) + 3, s = sz * (0.7 + h * 0.6);
      if (by > base - 34) continue; // 땅 가까이에는 심지 않는다(장애물과 헷갈리지 않게)
      ctx.fillStyle = '#b98f6a'; ctx.fillRect(x - s * 0.07, by - s * 0.5, s * 0.14, s * 0.5);
      if (h > 0.65) { // 뾰족한 나무
        ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(x - s * 0.34, by - s * 0.3); ctx.lineTo(x, by - s * 1.25); ctx.lineTo(x + s * 0.34, by - s * 0.3); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = c2; ell(x, by - s * 0.72, s * 0.4, s * 0.42); ctx.fill();
        ctx.fillStyle = c1; ell(x - s * 0.1, by - s * 0.82, s * 0.24, s * 0.24); ctx.fill();
      }
    }
  }
  function land() {
    var G = ground(), x, i, off = dist % 28;
    // 흙
    ctx.fillStyle = grad(0, G, 0, g.H, '#e9c48c', '#cfa066'); ctx.fillRect(0, G, g.W, g.H - G);
    ctx.fillStyle = 'rgba(160,110,60,.28)';
    var first = Math.floor(dist / 64);
    for (i = 0; i < Math.ceil(g.W / 64) + 2; i++) {
      var id = first + i, h = hash(id * 3.1), sx = id * 64 - dist + h * 40, sy = G + 26 + hash(id * 7.7) * Math.max(10, g.H - G - 40);
      ell(sx, sy, 5 + h * 7, 2.5 + h * 2); ctx.fill();
    }
    // 풀: 물결 모양 가장자리가 달리는 속도로 흐른다
    ctx.beginPath(); ctx.moveTo(0, G - 1);
    ctx.lineTo(g.W, G - 1); ctx.lineTo(g.W, G + 13);
    for (x = g.W + 28 - off; x >= -28; x -= 28) ctx.quadraticCurveTo(x - 14, G + 24, x - 28, G + 13);
    ctx.lineTo(0, G - 1); ctx.closePath();
    ctx.fillStyle = grad(0, G, 0, G + 22, '#8fdc7c', '#5fbe6c'); ctx.fill();
    ctx.fillStyle = '#b9f09a'; ctx.fillRect(0, G - 1, g.W, 3);
    // 풀잎과 작은 꽃(땅 아래쪽에만 그려서 장애물과 헷갈리지 않게)
    first = Math.floor(dist / 46);
    for (i = 0; i < Math.ceil(g.W / 46) + 2; i++) {
      var id2 = first + i, h2 = hash(id2 * 1.7), tx = id2 * 46 - dist + h2 * 30;
      if (h2 < 0.5) {
        ctx.strokeStyle = '#4fae5e'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx, G + 9); ctx.lineTo(tx - 3, G + 3); ctx.moveTo(tx + 3, G + 9); ctx.lineTo(tx + 5, G + 2); ctx.stroke();
      } else if (h2 > 0.8) {
        ctx.fillStyle = '#fff'; for (var k = 0; k < 5; k++) { ell(tx + Math.cos(k * 1.257) * 3, G + 9 + Math.sin(k * 1.257) * 3, 2, 2); ctx.fill(); }
        ctx.fillStyle = '#ffd84a'; ell(tx, G + 9, 1.8, 1.8); ctx.fill();
      }
    }
  }

  // ───────── 장애물 ─────────
  function face(x, y0, w, sleepy) {
    ctx.fillStyle = OUT; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    if (sleepy) {
      ctx.beginPath(); ctx.arc(x - w, y0, w * 0.5, 0.1 * PI, 0.9 * PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w, y0, w * 0.5, 0.1 * PI, 0.9 * PI); ctx.stroke();
    } else {
      ell(x - w, y0, 1.9, 2.4); ctx.fill(); ell(x + w, y0, 1.9, 2.4); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y0 + w * 0.5, w * 0.45, 0.15 * PI, 0.85 * PI); ctx.stroke();
  }
  function shadow(x, G, w, a) { ctx.fillStyle = 'rgba(60,90,50,' + (a || 0.25) + ')'; ell(x, G + 4, w, w * 0.22); ctx.fill(); }
  function cactus(x, G, s) {
    var tw = s * 0.34;
    function body(d, col) {
      ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = tw * 0.62 + d;
      ctx.beginPath();
      ctx.moveTo(x, G - s * 0.36); ctx.lineTo(x - s * 0.31, G - s * 0.36); ctx.lineTo(x - s * 0.31, G - s * 0.6);
      ctx.moveTo(x, G - s * 0.5); ctx.lineTo(x + s * 0.31, G - s * 0.5); ctx.lineTo(x + s * 0.31, G - s * 0.78);
      ctx.stroke();
      ctx.lineWidth = tw + d;
      ctx.beginPath(); ctx.moveTo(x, G - 1); ctx.lineTo(x, G - s + tw * 0.5 + 3); ctx.stroke();
    }
    shadow(x, G, s * 0.42);
    body(5, '#2f6b45'); body(0, '#6fd088');
    ctx.strokeStyle = '#a5ecb0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - tw * 0.22, G - s * 0.2); ctx.lineTo(x - tw * 0.22, G - s * 0.84); ctx.stroke();
    ctx.fillStyle = '#ff8fb1'; ell(x + 1, G - s + 2, 4, 3.4); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#c95a80'; ctx.stroke();
    face(x + 1, G - s * 0.68, tw * 0.25);
  }
  function rock(x, G, s) {
    shadow(x, G, s * 0.5);
    ctx.beginPath(); ctx.moveTo(x - s * 0.47, G + 1);
    ctx.quadraticCurveTo(x - s * 0.52, G - s * 0.5, x - s * 0.2, G - s * 0.72);
    ctx.quadraticCurveTo(x + s * 0.12, G - s * 0.95, x + s * 0.36, G - s * 0.55);
    ctx.quadraticCurveTo(x + s * 0.55, G - s * 0.2, x + s * 0.47, G + 1); ctx.closePath();
    ctx.lineJoin = 'round'; paint(grad(x, G - s * 0.9, x, G, '#d6d1e4', '#9f99b8'), '#575275', 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ell(x - s * 0.16, G - s * 0.6, s * 0.12, s * 0.06, -0.5); ctx.fill();
    ctx.fillStyle = '#7fcf86'; ell(x + s * 0.24, G - s * 0.6, s * 0.12, s * 0.06, 0.6); ctx.fill();
    face(x, G - s * 0.36, s * 0.13, true);
  }
  function mushroom(x, G, s) {
    shadow(x, G, s * 0.46);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - s * 0.17, G - s * 0.52, s * 0.34, s * 0.54, s * 0.12); else ctx.rect(x - s * 0.17, G - s * 0.52, s * 0.34, s * 0.54);
    paint(grad(x - s * 0.17, 0, x + s * 0.17, 0, '#fff8ea', '#f0dcc0'), OUT, 2.5);
    ctx.beginPath(); ctx.ellipse(x, G - s * 0.46, s * 0.5, s * 0.52, 0, PI, 0); ctx.quadraticCurveTo(x, G - s * 0.36, x - s * 0.5, G - s * 0.46); ctx.closePath();
    paint(grad(x, G - s, x, G - s * 0.4, '#ff9c9c', '#f0566e'), '#8f2f45', 2.5);
    ctx.fillStyle = '#fff';
    ell(x - s * 0.22, G - s * 0.66, s * 0.09, s * 0.08); ctx.fill(); ell(x + s * 0.1, G - s * 0.8, s * 0.1, s * 0.08); ctx.fill(); ell(x + s * 0.3, G - s * 0.58, s * 0.06, s * 0.05); ctx.fill();
    face(x, G - s * 0.24, s * 0.09);
  }
  function tulip(x, G, s) {
    var sw = Math.sin(vt * 3 + s) * s * 0.04;
    shadow(x, G, s * 0.34);
    function stem(d, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 4 + d; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, G); ctx.quadraticCurveTo(x, G - s * 0.3, x + sw, G - s * 0.6); ctx.stroke();
    }
    stem(4, '#2f6b45'); stem(0, '#6fd088');
    ell(x - s * 0.2, G - s * 0.2, s * 0.22, s * 0.09, 0.7); paint('#7fdc92', '#2f6b45', 2.2);
    ell(x + s * 0.2, G - s * 0.24, s * 0.22, s * 0.09, -0.7); paint('#7fdc92', '#2f6b45', 2.2);
    var hx = x + sw, hy = G - s * 0.72, w = s * 0.3;
    ctx.beginPath(); ctx.moveTo(hx - w, hy - w * 0.9);
    ctx.lineTo(hx - w * 0.45, hy - w * 0.35); ctx.lineTo(hx, hy - w * 1.15); ctx.lineTo(hx + w * 0.45, hy - w * 0.35); ctx.lineTo(hx + w, hy - w * 0.9);
    ctx.bezierCurveTo(hx + w * 1.15, hy + w * 0.9, hx - w * 1.15, hy + w * 0.9, hx - w, hy - w * 0.9); ctx.closePath();
    ctx.lineJoin = 'round'; paint(grad(hx, hy - w, hx, hy + w, '#ffb0cf', '#ff6fa0'), '#a83a66', 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(hx - w * 0.45, hy, w * 0.14, w * 0.32, 0.2); ctx.fill();
    face(hx, hy + w * 0.05, w * 0.3);
  }
  function bird(x, y0, s, G) {
    var fl = Math.sin(vt * 15 + s), by = y0 + Math.sin(vt * 5) * 3;
    shadow(x, G, s * 0.3, 0.14);
    ctx.lineJoin = 'round';
    // 꼬리
    ctx.beginPath(); ctx.moveTo(x + s * 0.3, by - 2); ctx.lineTo(x + s * 0.62, by - s * 0.16); ctx.lineTo(x + s * 0.58, by + s * 0.1); ctx.closePath(); paint('#4f8fdc', NAVY, 2.5);
    ell(x, by, s * 0.42, s * 0.34); paint(grad(x, by - s * 0.34, x, by + s * 0.34, '#9fd9ff', '#5aa3ee'), NAVY, 2.5);
    ctx.fillStyle = '#eaf7ff'; ell(x - s * 0.06, by + s * 0.14, s * 0.26, s * 0.16); ctx.fill();
    // 부리 (토끼 쪽 = 왼쪽을 본다)
    ctx.beginPath(); ctx.moveTo(x - s * 0.36, by - s * 0.08); ctx.lineTo(x - s * 0.6, by + s * 0.02); ctx.lineTo(x - s * 0.36, by + s * 0.1); ctx.closePath(); paint('#ffb347', '#a5621c', 2);
    ctx.fillStyle = '#fff'; ell(x - s * 0.18, by - s * 0.1, s * 0.1, s * 0.11); ctx.fill();
    ctx.fillStyle = NAVY; ell(x - s * 0.21, by - s * 0.09, s * 0.05, s * 0.06); ctx.fill();
    ctx.strokeStyle = NAVY; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s * 0.3, by - s * 0.26); ctx.lineTo(x - s * 0.1, by - s * 0.2); ctx.stroke();
    // 날개
    ctx.save(); ctx.translate(x + s * 0.08, by - s * 0.04); ctx.rotate(fl * 0.75 - 0.2);
    ell(s * 0.06, -s * 0.2, s * 0.17, s * 0.3, 0.25); paint('#6fb6f5', NAVY, 2.5);
    ctx.restore();
  }

  // ───────── 주울 것 ─────────
  function star(x, y0, r, ph) {
    var b = 1 + Math.sin(vt * 6 + ph) * 0.08;
    ctx.fillStyle = 'rgba(255,236,140,.45)'; ell(x, y0, r * 1.55 * b, r * 1.55 * b); ctx.fill();
    ctx.lineJoin = 'round';
    starPath(x, y0, r * b, r * 0.52 * b, 5, -PI / 2 + Math.sin(vt * 3 + ph) * 0.18);
    paint(grad(x, y0 - r, x, y0 + r, '#fff27a', '#ffb52e'), '#c9781a', 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ell(x - r * 0.25, y0 - r * 0.3, r * 0.16, r * 0.1, -0.6); ctx.fill();
    ctx.fillStyle = OUT; ell(x - r * 0.2, y0 + r * 0.02, 1.5, 2); ctx.fill(); ell(x + r * 0.2, y0 + r * 0.02, 1.5, 2); ctx.fill();
  }
  function bubble(x, y0, r, col) {
    var q = ctx.createRadialGradient(x - r * 0.3, y0 - r * 0.3, r * 0.1, x, y0, r);
    q.addColorStop(0, '#ffffff'); q.addColorStop(1, col);
    ell(x, y0, r, r); paint(q, '#fff', 3);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(107,70,54,.45)'; ell(x, y0, r + 1.5, r + 1.5); ctx.stroke();
    var a = vt * 2.5;
    ctx.fillStyle = '#fff'; starPath(x + Math.cos(a) * (r + 6), y0 + Math.sin(a) * (r + 6), 4.5, 1.6, 4, a); ctx.fill();
    starPath(x + Math.cos(a + 3.1) * (r + 6), y0 + Math.sin(a + 3.1) * (r + 6), 3.5, 1.3, 4, a); ctx.fill();
  }
  function shieldIcon(x, y0, r) {
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x, y0 - r); ctx.quadraticCurveTo(x + r * 0.5, y0 - r * 0.7, x + r * 0.85, y0 - r * 0.72);
    ctx.quadraticCurveTo(x + r * 0.95, y0 + r * 0.5, x, y0 + r); ctx.quadraticCurveTo(x - r * 0.95, y0 + r * 0.5, x - r * 0.85, y0 - r * 0.72);
    ctx.quadraticCurveTo(x - r * 0.5, y0 - r * 0.7, x, y0 - r); ctx.closePath();
    paint(grad(x, y0 - r, x, y0 + r, '#aee4ff', '#4f9fe8'), NAVY, 2.5);
    ctx.fillStyle = '#fff'; starPath(x, y0 - r * 0.05, r * 0.42, r * 0.18, 5, -PI / 2); ctx.fill();
  }
  function magnetIcon(x, y0, r) {
    ctx.save(); ctx.translate(x, y0); ctx.rotate(-0.5);
    function u(lw, col, a0, a1, legs) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      ctx.beginPath();
      if (legs) { ctx.moveTo(-r * 0.55, r * 0.7); ctx.lineTo(-r * 0.55, -r * 0.1); ctx.arc(0, -r * 0.1, r * 0.55, PI, 0); ctx.lineTo(r * 0.55, r * 0.7); }
      else { ctx.moveTo(a0, r * 0.7); ctx.lineTo(a0, r * 0.34); }
      ctx.stroke();
    }
    u(r * 0.5 + 5, '#7a2638', 0, 0, true); u(r * 0.5, '#ff6b7d', 0, 0, true);
    u(r * 0.5, '#f4f4ff', -r * 0.55); u(r * 0.5, '#f4f4ff', r * 0.55);
    ctx.restore();
  }
  function carrotIcon(x, y0, r) {
    ctx.save(); ctx.translate(x, y0); ctx.rotate(0.7); ctx.lineJoin = 'round';
    ell(-r * 0.2, -r * 0.95, r * 0.14, r * 0.34, -0.5); paint('#7fdc92', '#2f6b45', 2);
    ell(r * 0.2, -r * 0.95, r * 0.14, r * 0.34, 0.5); paint('#7fdc92', '#2f6b45', 2);
    ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.6); ctx.quadraticCurveTo(0, -r * 0.9, r * 0.42, -r * 0.6); ctx.quadraticCurveTo(r * 0.25, r * 0.5, 0, r * 1.05); ctx.quadraticCurveTo(-r * 0.25, r * 0.5, -r * 0.42, -r * 0.6); ctx.closePath();
    paint(grad(-r * 0.4, 0, r * 0.4, 0, '#ffb65a', '#ff8a2e'), '#a5501c', 2.5);
    ctx.strokeStyle = '#d96b1c'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.22, -r * 0.2); ctx.lineTo(r * 0.02, -r * 0.14); ctx.moveTo(-r * 0.02, r * 0.25); ctx.lineTo(r * 0.16, r * 0.2); ctx.stroke();
    ctx.restore();
  }

  // ───────── 토끼 ─────────
  function bunny(x, cy0, k) {
    var air = y > 0, run = st === 'play' && !air, ph = dist * 0.055;
    var s1 = run ? Math.sin(ph) : 0, c1 = run ? Math.cos(ph) : 0;
    var bob = run ? Math.abs(c1) * 2.2 : air ? 0 : Math.sin(vt * 3) * 0.8 + 0.8;
    var str = air ? clamp(vy / 620, -0.7, 1) * 0.15 : 0;
    var white = dash > 0 ? '#fff4dc' : '#ffffff', shade = dash > 0 ? '#ffd9a0' : '#f0dfe8';
    ctx.save();
    ctx.translate(x, cy0 + 22 * k);
    ctx.scale(k * (1 - str * 0.6 + sq * 0.28), k * (1 + str - sq * 0.3));
    ctx.translate(0, -22 - bob);
    ctx.rotate(air ? clamp(-vy / 1500, -0.3, 0.3) : s1 * 0.04);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 뒷발(먼 쪽)
    if (air) ell(-11, 16, 8, 4.5, 0.5); else ell(-8 - s1 * 8, 18.5 - Math.max(0, c1) * 5, 8, 4.3, -s1 * 0.3);
    paint(shade, OUT, 2.5);
    // 꼬리
    ell(-17, 4, 5.5, 5.5); paint('#fff', OUT, 2.5);
    // 먼 쪽 귀
    var ea = -0.5 - clamp(vy / 700, -1, 1) * 0.5 + (run ? Math.sin(ph * 2) * 0.1 : Math.sin(vt * 2) * 0.05);
    ctx.save(); ctx.translate(4, -17); ctx.rotate(ea - 0.22); ell(0, -11, 4.4, 12.5); paint(shade, OUT, 2.5); ctx.restore();
    // 몸
    ell(-1, 5, 16, 13.2); paint(grad(0, -8, 0, 18, white, shade), OUT, 2.5);
    // 앞발(가까운 쪽)
    if (air) ell(9, 16.5, 8, 4.4, -0.5); else ell(6 + s1 * 8, 18.8 - Math.max(0, -c1) * 5, 8.4, 4.4, s1 * 0.3);
    paint('#fff', OUT, 2.5);
    ell(11 + (air ? 3 : c1 * 2), 8 + (air ? -3 : 0), 3.6, 5, air ? -1 : -0.4); paint('#fff', OUT, 2.2);
    // 가까운 쪽 귀
    ctx.save(); ctx.translate(10, -18); ctx.rotate(ea); ell(0, -11, 4.6, 12.5); paint(white, OUT, 2.5);
    ctx.fillStyle = '#ffc2d4'; ell(0, -10, 2, 8); ctx.fill(); ctx.restore();
    // 머리
    ell(9, -8, 12.5, 11.8); paint(grad(0, -20, 0, 4, white, shade), OUT, 2.5);
    ctx.fillStyle = 'rgba(255,130,165,.6)'; ell(10, -3.6, 3.6, 2.3); ctx.fill();
    ctx.strokeStyle = OUT; ctx.fillStyle = '#3b2a3a';
    if (st === 'over') { // 어질어질
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(11.5, -12.5); ctx.lineTo(16.5, -7.5); ctx.moveTo(16.5, -12.5); ctx.lineTo(11.5, -7.5); ctx.stroke();
    } else if ((vt % 3.4) < 0.12) {
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(11.5, -10); ctx.lineTo(16.5, -10); ctx.stroke();
    } else {
      ell(14, -10, 2.5, 3.3); ctx.fill(); ctx.fillStyle = '#fff'; ell(14.9, -11.3, 1, 1); ctx.fill();
      if (dash > 0) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10.5, -15.5); ctx.lineTo(17, -13.5); ctx.stroke(); }
    }
    ctx.fillStyle = '#ff8fb1'; ell(21, -7, 1.9, 1.5); ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = OUT; ctx.beginPath();
    if (air || dash > 0) { ctx.arc(18.6, -3.2, 2, 0, PI); } else { ctx.arc(18.6, -4.6, 2.2, 0.15 * PI, 0.8 * PI); }
    ctx.stroke();
    ctx.restore();
    if (st === 'over') { // 머리 위를 도는 별
      for (var i = 0; i < 3; i++) {
        var a = vt * 4 + i * 2.09;
        ctx.fillStyle = '#ffd84a'; starPath(x + 8 + Math.cos(a) * 16, cy0 - 30 + Math.sin(a) * 5, 5, 2, 5, a); ctx.fill();
      }
    }
  }

  function draw(dt) {
    var G = ground(), px = Math.max(60, g.W * 0.2), i, o, p;
    vt += dt;
    if (sq > 0) sq = Math.max(0, sq - dt * 5);
    if (prevY > 0 && y === 0 && st === 'play') { sq = 1; puff(px - 4, G - 1, 4, '#fff', 'dust', 60); }
    prevY = y;
    if (st !== 'play') { // 쉬는 동안에도 구름은 흐른다
      for (i = 0; i < clouds.length; i++) { clouds[i].x -= 10 * dt; if (clouds[i].x < -60) clouds[i].x = g.W + 60; }
    }
    ctx.clearRect(0, 0, g.W, g.H);
    sky(); sun();
    hills(dist * 0.04, G, g.H * 0.3, 190, '#c5d3f5', '#dde9fb');
    for (i = 0; i < clouds.length; i++) cloud(clouds[i].x, clouds[i].y, clouds[i].s);
    hills(dist * 0.12 + 300, G, g.H * 0.17, 150, '#b4e3bd', '#d2f0cf');
    trees(dist * 0.12 + 300, G, g.H * 0.17, 150, 120, Math.min(44, g.H * 0.075), '#a8dfae', '#8fd09d');
    hills(dist * 0.3 + 90, G, g.H * 0.075, 110, '#9bdc9c', '#b9ecab');
    land();
    // 돌진 중: 바람 줄
    if (dash > 0 && st === 'play') {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (i = 0; i < 7; i++) {
        var lx = g.W - ((dist * 2.2 + i * 211) % (g.W + 200)), ly = G - 20 - hash(i + 2) * g.H * 0.5, ll = 40 + hash(i) * 70;
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + ll, ly); ctx.stroke();
      }
    }
    for (i = 0; i < picks.length; i++) {
      p = picks[i];
      var py = G - p.h + Math.sin(vt * 4 + p.h) * 2.5;
      if (p.kind === 'star') { star(p.x, py, 13, p.h); continue; }
      bubble(p.x, py, 24 + Math.sin(t * 8) * 3, p.kind === 'shield' ? '#bfe9ff' : p.kind === 'magnet' ? '#ffd0da' : '#ffe3a8');
      if (p.kind === 'shield') shieldIcon(p.x, py, 14); else if (p.kind === 'magnet') magnetIcon(p.x, py, 14); else carrotIcon(p.x, py, 13);
    }
    for (i = 0; i < obs.length; i++) {
      o = obs[i];
      if (o.ch === '🐦') bird(o.x, G - o.h + 2, o.s, G);
      else if (o.ch === '🌵') cactus(o.x, G, o.s);
      else if (o.ch === '🪨') rock(o.x, G, o.s);
      else if (o.ch === '🍄') mushroom(o.x, G, o.s);
      else tulip(o.x, G, o.s);
    }
    var ry = G - 22 - y, k = dash > 0 ? 58 / 46 : 1;
    // 발밑 그림자: 높이 뛸수록 작아진다
    var sh = clamp(1 - y / 260, 0.35, 1);
    ctx.fillStyle = 'rgba(60,90,50,' + (0.28 * sh) + ')'; ell(px, G + 4, 20 * sh * k, 5 * sh); ctx.fill();
    if (magnet > 0) { // 자석: 퍼졌다 모이는 고리
      for (i = 0; i < 2; i++) {
        var mk = 1 - ((vt * 1.2 + i * 0.5) % 1);
        ctx.globalAlpha = (1 - mk) * 0.7; ctx.strokeStyle = '#ff8fb1'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.arc(px, ry, 30 + mk * 46, vt, vt + 6.28); ctx.stroke();
      }
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    if (dash > 0) { // 돌진: 주황빛 꼬리
      for (i = 3; i >= 1; i--) { ctx.fillStyle = 'rgba(255,170,70,' + (0.22 - i * 0.05) + ')'; ell(px - i * 20, ry + 2, 24 - i * 2, 20 - i * 3); ctx.fill(); }
      if (st === 'play' && Math.random() < 0.5) puff(px - 24, ry + 12, 1, '#ffc46b', 'dot', 60);
    }
    bunny(px, ry, k);
    if (shield) {
      var q = ctx.createRadialGradient(px - 10, ry - 12, 4, px, ry, 36);
      q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.6, 'rgba(150,215,255,.18)'); q.addColorStop(1, 'rgba(110,190,255,.5)');
      ell(px, ry, 34 + Math.sin(vt * 5) * 1.5, 34 + Math.sin(vt * 5) * 1.5); paint(q, '#7cc8ff', 3);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(px, ry, 27, -2.5, -1.8); ctx.stroke();
    }
    drawP(dt);
    Kit.fx(ctx, dt);
    if (flash > 0) { flash -= dt; ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, flash) * 1.4 + ')'; ctx.fillRect(0, 0, g.W, g.H); }
    Kit.hud('🏃 ' + total() + (shield ? ' 🛡️' : '') + (magnet > 0 ? ' 🧲' : '') + (dash > 0 ? ' 🥕' : ''));
  }

  g.onresize = function () { if (clouds) for (var i = 0; i < clouds.length; i++) clouds[i].x = Math.min(clouds[i].x, g.W + 60); };
  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐰', title: '토끼 달리기', text: '누르면 점프! 공중에서 한 번 더.\n⭐ 별을 모으면 +5점.\n🛡️ 방패 · 🧲 별 자석 · 🥕 무적 돌진\n🐦 새는 뛰지 말고 밑으로!', button: '시작', onStart: start });
})();
