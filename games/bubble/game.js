// 방울 슈팅: 고양이를 좌우로 끌면 방울이 자동으로 나간다. 떨어지는 간식을 방울로 맞힌다.
// 연속으로 맞히면 콤보로 점수가 곱해지고, 아이템을 맞히면 잠깐 힘이 세진다.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var KINDS = ['⭐', '🌟', '🍓', '🍩', '🧁', '🍪'];
  // 아이템: 맞히면 발동. 놓쳐도 목숨은 줄지 않는다.
  var ITEMS = [
    { ch: '🔱', name: '세 갈래 방울!' },
    { ch: '⚡', name: '빠른 방울!' },
    { ch: '💣', name: '펑! 한꺼번에' },
    { ch: '💗', name: '하트 +1' }
  ];
  var st = 'ready', px, bubbles, drops, score, lives, t, fire, spawn, itemIn, combo, tri, fast;

  // ---------- 그림 도구 (모양만 다룬다. 규칙과는 상관없다) ----------
  var OUT = '#3a2f5b', PI = Math.PI;
  var at = 0, kick = 0, sx = 0, flash = 0, P = [];
  function mk(w, h, fn, shadow) {
    var c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    var x = c.getContext('2d');
    if (shadow) {
      var tmp = mk(w, h, fn);
      x.shadowColor = 'rgba(50,40,100,.28)'; x.shadowBlur = 6; x.shadowOffsetY = 5;
      x.drawImage(tmp, 0, 0);
    } else { x.scale(2, 2); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x, w, h); }
    return c;
  }
  function fs(x, fill, lw) { x.fillStyle = fill; x.fill(); x.lineWidth = lw || 2.5; x.strokeStyle = OUT; x.stroke(); }
  function grad(x, x0, y0, x1, y1, a, b) { var q = x.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function circ(x, cx, cy, r) { x.beginPath(); x.arc(cx, cy, r, 0, 7); }
  function starPath(x, cx, cy, R, r, n, rot) {
    x.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i * PI / n, q = i % 2 ? r : R; x.lineTo(cx + Math.sin(a) * q, cy - Math.cos(a) * q); }
    x.closePath();
  }
  function face(x, cx, cy, s, light) {
    x.fillStyle = light ? '#fff' : OUT;
    circ(x, cx - s, cy, s * 0.36); x.fill(); circ(x, cx + s, cy, s * 0.36); x.fill();
    x.strokeStyle = light ? '#fff' : OUT; x.lineWidth = Math.max(1.4, s * 0.3);
    x.beginPath(); x.arc(cx, cy + s * 0.35, s * 0.55, 0.15 * PI, 0.85 * PI); x.stroke();
    x.fillStyle = 'rgba(255,120,150,.55)';
    circ(x, cx - s * 1.9, cy + s * 0.7, s * 0.45); x.fill(); circ(x, cx + s * 1.9, cy + s * 0.7, s * 0.45); x.fill();
  }
  function shine(x, cx, cy, r) { x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(cx, cy, r, r * 0.55, -0.6, 0, 7); x.fill(); }
  function heartPath(x, cx, cy, R) {
    x.beginPath(); x.moveTo(cx, cy + R * 0.95);
    x.bezierCurveTo(cx - R * 1.6, cy - R * 0.1, cx - R * 0.75, cy - R * 1.25, cx, cy - R * 0.4);
    x.bezierCurveTo(cx + R * 0.75, cy - R * 1.25, cx + R * 1.6, cy - R * 0.1, cx, cy + R * 0.95);
  }

  // 간식·아이템 그림 (56×56, 가운데 28,28). 한 번만 그려 두고 쓴다.
  var SPR = {};
  SPR['⭐'] = mk(56, 56, function (x) {
    starPath(x, 28, 29, 19, 9.5, 5); fs(x, grad(x, 0, 10, 0, 48, '#fff38a', '#ffb62e'), 3);
    shine(x, 22, 20, 4); face(x, 28, 29, 3.4);
  }, 1);
  SPR['🌟'] = mk(56, 56, function (x) {
    var q = x.createRadialGradient(28, 28, 6, 28, 28, 27); q.addColorStop(0, 'rgba(255,250,190,.95)'); q.addColorStop(1, 'rgba(255,240,150,0)');
    x.fillStyle = q; x.fillRect(0, 0, 56, 56);
    starPath(x, 28, 29, 17, 8.5, 5); fs(x, grad(x, 0, 12, 0, 46, '#ffffff', '#ffd9f0'), 3);
    face(x, 28, 29, 3.1);
    x.fillStyle = '#fff'; starPath(x, 46, 12, 5, 1.6, 4); x.fill(); starPath(x, 10, 44, 4, 1.3, 4); x.fill();
  }, 1);
  SPR['🍓'] = mk(56, 56, function (x) {
    x.beginPath(); x.moveTo(28, 48); x.bezierCurveTo(4, 32, 8, 12, 28, 15); x.bezierCurveTo(48, 12, 52, 32, 28, 48);
    fs(x, grad(x, 0, 14, 0, 48, '#ff7a8f', '#e8334f'), 3);
    x.fillStyle = '#ffe9a8';
    [[18, 26], [38, 26], [22, 36], [34, 36], [28, 42], [28, 21]].forEach(function (p) { x.beginPath(); x.ellipse(p[0], p[1], 1.2, 1.9, 0, 0, 7); x.fill(); });
    shine(x, 18, 21, 3.5);
    x.save(); x.translate(28, 14); x.scale(1, 0.62); starPath(x, 0, 0, 13, 5, 5, PI); fs(x, '#62c66b', 2.5); x.restore();
    face(x, 28, 30, 3);
  }, 1);
  SPR['🍩'] = mk(56, 56, function (x) {
    x.beginPath(); x.arc(28, 28, 19, 0, 7); x.moveTo(34, 28); x.arc(28, 28, 6, 0, 7, true);
    x.fillStyle = grad(x, 0, 9, 0, 47, '#f6cf94', '#dd9d55'); x.fill('evenodd'); x.lineWidth = 3; x.strokeStyle = OUT; x.stroke();
    x.beginPath();
    for (var i = 0; i <= 40; i++) { var a = i / 40 * 2 * PI, r = 15 + Math.sin(a * 7) * 1.7; x.lineTo(28 + Math.cos(a) * r, 28 + Math.sin(a) * r); }
    x.closePath(); x.moveTo(36, 28); x.arc(28, 28, 8, 0, 7, true);
    x.fillStyle = grad(x, 0, 12, 0, 44, '#ffb1d3', '#ff79b0'); x.fill('evenodd');
    var cs = ['#fff', '#7cd6ff', '#fff27a', '#9be89b', '#fff', '#c9a7ff', '#fff27a', '#7cd6ff'];
    x.lineWidth = 2.2;
    for (i = 0; i < 8; i++) { a = i * 0.785 + 0.3; x.strokeStyle = cs[i]; x.beginPath(); x.moveTo(28 + Math.cos(a) * 11, 28 + Math.sin(a) * 11); x.lineTo(28 + Math.cos(a + 0.22) * 12.5, 28 + Math.sin(a + 0.22) * 12.5); x.stroke(); }
    shine(x, 18, 18, 3);
  }, 1);
  SPR['🧁'] = mk(56, 56, function (x) {
    x.beginPath(); x.moveTo(14, 30); x.lineTo(42, 30); x.lineTo(38, 48); x.lineTo(18, 48); x.closePath();
    fs(x, grad(x, 0, 30, 0, 48, '#8fd6ff', '#57b3f2'), 3);
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2;
    for (var i = 0; i < 4; i++) { x.beginPath(); x.moveTo(19.5 + i * 5.6, 32); x.lineTo(21 + i * 4.8, 46); x.stroke(); }
    var bl = [[18, 27, 8], [38, 27, 8], [28, 25, 10], [22, 18, 7], [34, 18, 7], [28, 12, 6.5]];
    x.fillStyle = OUT; bl.forEach(function (b) { circ(x, b[0], b[1], b[2] + 1.5); x.fill(); });
    x.fillStyle = grad(x, 0, 6, 0, 34, '#fff6fb', '#ffb9d9'); bl.forEach(function (b) { circ(x, b[0], b[1], b[2]); x.fill(); });
    circ(x, 28, 6.5, 4.2); fs(x, '#ff4d6d', 2.2); shine(x, 20, 15, 2.6);
    face(x, 28, 24, 2.7);
  }, 1);
  SPR['🍪'] = mk(56, 56, function (x) {
    x.beginPath();
    for (var i = 0; i <= 40; i++) { var a = i / 40 * 2 * PI, r = 18.5 + Math.sin(a * 9) * 0.9; x.lineTo(28 + Math.cos(a) * r, 28 + Math.sin(a) * r); }
    x.closePath(); fs(x, grad(x, 0, 9, 0, 47, '#f3c583', '#d9954d'), 3);
    x.fillStyle = '#7a4a2b';
    [[18, 20, 3], [37, 19, 2.6], [40, 31, 2.8], [17, 35, 2.6], [28, 41, 2.8], [28, 16, 2.2]].forEach(function (p) { circ(x, p[0], p[1], p[2]); x.fill(); });
    shine(x, 19, 27, 2.5); face(x, 28, 28, 3.2);
  }, 1);
  SPR['🔱'] = mk(56, 56, function (x) {
    function tr() {
      x.beginPath(); x.moveTo(28, 46); x.lineTo(28, 11);
      x.moveTo(16, 13); x.quadraticCurveTo(16, 27, 28, 27); x.quadraticCurveTo(40, 27, 40, 13);
      x.moveTo(21, 36); x.lineTo(35, 36); x.stroke();
    }
    x.strokeStyle = OUT; x.lineWidth = 9; tr();
    x.strokeStyle = '#ffc93c'; x.lineWidth = 4.5; tr();
    x.strokeStyle = '#fff6b0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(27, 44); x.lineTo(27, 13); x.stroke();
  }, 1);
  SPR['⚡'] = mk(56, 56, function (x) {
    x.beginPath(); x.moveTo(33, 8); x.lineTo(15, 31); x.lineTo(26, 31); x.lineTo(21, 49); x.lineTo(41, 24); x.lineTo(30, 24); x.closePath();
    fs(x, grad(x, 0, 8, 0, 49, '#fff58a', '#ffab1f'), 3);
  }, 1);
  SPR['💣'] = mk(56, 56, function (x) {
    x.strokeStyle = OUT; x.lineWidth = 4.5; x.beginPath(); x.moveTo(34, 16); x.quadraticCurveTo(38, 6, 45, 9); x.stroke();
    x.strokeStyle = '#c9a36b'; x.lineWidth = 2; x.stroke();
    x.beginPath(); x.rect(28, 12, 10, 7); fs(x, '#7d7aa8', 2.5);
    circ(x, 27, 32, 15.5); var q = x.createRadialGradient(21, 25, 2, 27, 32, 16); q.addColorStop(0, '#8f8cc0'); q.addColorStop(1, '#474270'); fs(x, q, 3);
    shine(x, 20, 24, 3.6); face(x, 27, 33, 3.3, 1);
    starPath(x, 46, 9, 6.5, 2.6, 6); fs(x, '#ffb62e', 1.8);
  }, 1);
  SPR['💗'] = mk(56, 56, function (x) {
    heartPath(x, 28, 28, 16); fs(x, grad(x, 0, 10, 0, 46, '#ff9cc4', '#ff4f8b'), 3);
    shine(x, 19, 20, 4);
  }, 1);

  // 방울 (보통 / 빠른 방울)
  function bubbleSpr(rim, tint) {
    return mk(32, 32, function (x) {
      var q = x.createRadialGradient(12, 11, 1, 16, 16, 13);
      q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.55, tint); q.addColorStop(1, 'rgba(255,255,255,.75)');
      circ(x, 16, 16, 12); x.fillStyle = q; x.fill(); x.lineWidth = 2.2; x.strokeStyle = rim; x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(11.5, 10.5, 3.6, 2.2, -0.7, 0, 7); x.fill();
      circ(x, 20.5, 21.5, 1.4); x.fill();
    });
  }
  var BUB = bubbleSpr('#4aa8ee', 'rgba(170,225,255,.5)'), BUBF = bubbleSpr('#f09a00', 'rgba(255,225,130,.6)');
  // 아이템 뒤에서 빛나는 동그라미
  var GLOW = mk(84, 84, function (x) {
    var q = x.createRadialGradient(42, 42, 8, 42, 42, 41);
    q.addColorStop(0, 'rgba(255,250,200,.95)'); q.addColorStop(0.62, 'rgba(255,224,110,.85)'); q.addColorStop(0.7, 'rgba(255,255,255,.95)'); q.addColorStop(0.76, 'rgba(255,220,110,.5)'); q.addColorStop(1, 'rgba(255,220,110,0)');
    x.fillStyle = q; x.fillRect(0, 0, 84, 84);
  });
  var CLOUD = mk(150, 70, function (x) {
    var bl = [[38, 44, 22], [68, 32, 27], [102, 40, 23], [122, 48, 15], [20, 50, 13]];
    x.fillStyle = 'rgba(120,160,220,.28)'; bl.forEach(function (b) { circ(x, b[0], b[1] + 5, b[2]); x.fill(); });
    x.fillStyle = '#fff'; bl.forEach(function (b) { circ(x, b[0], b[1], b[2]); x.fill(); });
    x.globalCompositeOperation = 'destination-out'; x.fillRect(0, 62, 150, 8);
  });
  var SUN = mk(150, 150, function (x) {
    x.translate(75, 75);
    x.fillStyle = 'rgba(255,240,170,.5)';
    for (var i = 0; i < 12; i++) { x.rotate(PI / 6); x.beginPath(); x.moveTo(-7, -44); x.lineTo(0, -72); x.lineTo(7, -44); x.fill(); }
  });

  // 배경: 하늘·언덕·풀밭. 화면 크기가 바뀔 때만 다시 그린다.
  var BG = null, clouds = [], motes = [];
  function buildBg() {
    var W = g.W, H = g.H, gy = H - 50, i;
    BG = mk(W, H, function (x) {
      var q = x.createLinearGradient(0, 0, 0, gy);
      q.addColorStop(0, '#7fcbff'); q.addColorStop(0.55, '#c4ecff'); q.addColorStop(1, '#fff1dc');
      x.fillStyle = q; x.fillRect(0, 0, W, H);
      // 해
      var sxx = W * 0.82, syy = Math.min(H * 0.17, 130);
      q = x.createRadialGradient(sxx, syy, 10, sxx, syy, 120); q.addColorStop(0, 'rgba(255,250,200,.9)'); q.addColorStop(1, 'rgba(255,250,200,0)');
      x.fillStyle = q; x.fillRect(sxx - 120, syy - 120, 240, 240);
      circ(x, sxx, syy, 30); x.fillStyle = grad(x, 0, syy - 30, 0, syy + 30, '#fff7a8', '#ffd45e'); x.fill();
      // 먼 언덕 두 겹
      function hill(base, amp, len, ph, col) {
        x.beginPath(); x.moveTo(0, H);
        for (var k = 0; k <= W + 8; k += 8) x.lineTo(k, base - Math.sin(k / len + ph) * amp - Math.sin(k / len * 2.3 + ph * 2) * amp * 0.35);
        x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill();
      }
      hill(gy - 70, 26, 95, 0.6, '#b9e6e0'); hill(gy - 34, 20, 70, 2.2, '#9edbb6');
      // 동글동글 나무
      for (i = 0; i < Math.ceil(W / 120); i++) {
        var tx = 40 + i * 120 + (i % 2) * 34, ty = gy - 18 - (i % 3) * 7, r = 15 + (i % 3) * 4;
        x.fillStyle = '#a0764f'; x.fillRect(tx - 2.5, ty, 5, 22);
        circ(x, tx, ty - r * 0.5, r); x.fillStyle = '#7fcf8e'; x.fill();
        circ(x, tx - r * 0.3, ty - r * 0.75, r * 0.45); x.fillStyle = 'rgba(255,255,255,.25)'; x.fill();
      }
      // 풀밭
      x.beginPath(); x.moveTo(0, H); x.lineTo(0, gy);
      for (i = 0; i <= W + 16; i += 16) x.quadraticCurveTo(i - 8, gy - 7, i, gy);
      x.lineTo(W, H); x.closePath();
      x.fillStyle = grad(x, 0, gy - 6, 0, H, '#93e39b', '#5cc477'); x.fill();
      x.lineWidth = 2.5; x.strokeStyle = '#3f9c62'; x.beginPath(); x.moveTo(0, gy);
      for (i = 0; i <= W + 16; i += 16) x.quadraticCurveTo(i - 8, gy - 7, i, gy);
      x.stroke();
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, gy + 8, W, 5);
      // 꽃
      var fc = ['#ff8fb1', '#fff27a', '#fff', '#c9a7ff'];
      for (i = 0; i < Math.ceil(W / 46); i++) {
        var fx = 18 + i * 46 + (i * 37 % 17), fy = gy + 16 + (i * 53 % 22);
        x.fillStyle = fc[i % 4];
        for (var k = 0; k < 5; k++) { circ(x, fx + Math.cos(k * 1.257) * 3.4, fy + Math.sin(k * 1.257) * 3.4, 2.6); x.fill(); }
        circ(x, fx, fy, 2); x.fillStyle = '#ffb62e'; x.fill();
      }
    });
    clouds = [];
    for (i = 0; i < 5; i++) clouds.push({ x: Math.random() * W, y: H * (0.06 + i * 0.105), s: 0.55 + (i % 3) * 0.28, v: 5 + (i % 3) * 5 });
    motes = [];
    for (i = 0; i < 12; i++) motes.push({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 7, v: 8 + Math.random() * 14, w: Math.random() * 6 });
  }
  g.onresize = function () { buildBg(); };
  buildBg();

  // 톡 터지는 조각
  function pop(x, y, col, n, big) {
    P.push({ k: 1, x: x, y: y, r: big ? 26 : 16, life: 0.32, max: 0.32, col: '#fff' });
    for (var i = 0; i < n && P.length < 150; i++) {
      var a = Math.random() * 6.28, v = (big ? 150 : 90) + Math.random() * 150;
      P.push({ k: i % 3 ? 0 : 2, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2.5 + Math.random() * 3.5, life: 0.5 + Math.random() * 0.25, max: 0.7, col: i % 2 ? col : '#fff', rot: a });
    }
  }
  var COL = { '⭐': '#ffc93c', '🌟': '#ffd9f0', '🍓': '#ff5c7a', '🍩': '#ff8fc0', '🧁': '#8fd6ff', '🍪': '#e2a55e' };
  function drawP(dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      var f = p.life / p.max;
      ctx.globalAlpha = Math.min(1, f * 1.8);
      if (p.k === 1) {
        ctx.lineWidth = 4 * f; ctx.strokeStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.9 - f * 1.3), 0, 7); ctx.stroke();
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; p.vx *= 0.985;
        ctx.fillStyle = p.col;
        if (p.k === 2) { starPath(ctx, p.x, p.y, p.r * 1.7 * f + 1, p.r * 0.7 * f + 0.4, 4, p.rot + f * 5); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + f * 0.6), 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }

  function reset() {
    px = g.W / 2; bubbles = []; drops = [];
    score = 0; lives = 3; t = 0; fire = 0; spawn = 0.5; itemIn = 6;
    combo = 0; tri = 0; fast = 0;
    sx = px; P.length = 0; flash = 0;
    Kit.clearFx();
  }
  function move(e) {
    if (st !== 'play') return;
    px = Math.max(30, Math.min(g.W - 30, e.clientX));
  }
  g.c.addEventListener('pointerdown', move);
  g.c.addEventListener('pointermove', move);

  function mult() { return Math.min(5, 1 + Math.floor(combo / 5)); }
  function start() { reset(); st = 'play'; }
  function over() {
    st = 'over';
    var best = Kit.best('bubble', score);
    Kit.sound(220, 0.4, 'triangle');
    Kit.show({ emoji: '🫧', title: '끝!', text: '점수 ' + score + '\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }

  function useItem(d) {
    Kit.tune([660, 880, 1100]);
    Kit.toast(d.item.ch + ' ' + d.item.name);
    Kit.burst(d.x, d.y, '🌟', 8);
    pop(d.x, d.y, '#ffd45e', 14, 1);
    if (d.item.ch === '🔱') tri = 8;
    else if (d.item.ch === '⚡') fast = 8;
    else if (d.item.ch === '💗') lives = Math.min(5, lives + 1);
    else if (d.item.ch === '💣') {
      for (var i = drops.length - 1; i >= 0; i--) {
        if (drops[i].item) continue;
        Kit.burst(drops[i].x, drops[i].y, '✨', 4);
        pop(drops[i].x, drops[i].y, COL[drops[i].ch], 6);
        drops.splice(i, 1); score += mult();
      }
      Kit.shake();
    }
  }

  function update(dt) {
    var u = g.H / 700;
    t += dt;
    if (tri > 0) tri -= dt;
    if (fast > 0) fast -= dt;
    fire -= dt;
    if (fire <= 0) {
      fire = fast > 0 ? 0.12 : 0.26;
      bubbles.push({ x: px, y: g.H - 96, vx: 0 });
      if (tri > 0) { bubbles.push({ x: px, y: g.H - 96, vx: -130 }); bubbles.push({ x: px, y: g.H - 96, vx: 130 }); }
      Kit.sound(900, 0.03);
      kick = 1;
    }
    spawn -= dt;
    if (spawn <= 0) {
      spawn = Math.max(0.38, 1.15 - t * 0.012);
      drops.push({ x: Kit.rand(34, g.W - 34), y: -30, v: (70 + t * 1.6) * Kit.rand(0.8, 1.3) * u, ch: Kit.pick(KINDS), w: Kit.rand(0, 6) });
    }
    itemIn -= dt;
    if (itemIn <= 0) {
      itemIn = Kit.rand(8, 13);
      var it = Kit.pick(ITEMS);
      if (it.ch === '💗' && lives >= 3) it = ITEMS[Math.floor(Math.random() * 3)];
      drops.push({ x: Kit.rand(40, g.W - 40), y: -30, v: 95 * u, ch: it.ch, item: it, w: Kit.rand(0, 6) });
    }
    var i, j, b, d;
    for (i = bubbles.length - 1; i >= 0; i--) {
      b = bubbles[i]; b.y -= 460 * u * dt; b.x += b.vx * dt;
      if (b.y < -20 || b.x < -20 || b.x > g.W + 20) bubbles.splice(i, 1);
    }
    for (i = drops.length - 1; i >= 0; i--) {
      d = drops[i];
      if (!d) continue; // 폭탄이 여러 개를 한꺼번에 지웠을 때
      d.y += d.v * dt;
      d.x += Math.sin(t * 2 + d.w) * 24 * dt;
      var hit = false;
      for (j = bubbles.length - 1; j >= 0; j--) {
        b = bubbles[j];
        if (Math.abs(b.x - d.x) < 30 && Math.abs(b.y - d.y) < 30) { bubbles.splice(j, 1); hit = true; break; }
      }
      if (hit) {
        drops.splice(i, 1);
        if (d.item) { useItem(d); i = Math.min(i, drops.length); continue; }
        combo++;
        var m = mult();
        score += m;
        Kit.burst(d.x, d.y, '✨', 4);
        pop(d.x, d.y, COL[d.ch], 8);
        if (m > 1) Kit.float(d.x, d.y - 24, '+' + m);
        if (combo % 5 === 0 && combo <= 20) { Kit.toast('🔥 콤보 ×' + m); Kit.tune([700, 900]); }
        Kit.sound(520 + Math.min(combo, 20) * 25, 0.08, 'triangle');
      } else if (d.y > g.H - 64) {
        drops.splice(i, 1);
        if (d.item) continue;
        lives--; combo = 0;
        flash = 1; pop(d.x, g.H - 52, '#8fd99a', 7);
        Kit.shake();
        Kit.sound(180, 0.15, 'square');
        if (lives <= 0) { over(); return; }
      }
    }
  }

  // 고양이 (발밑이 0,0)
  function drawCat(x, y, lean) {
    var blink = (at % 3.4) > 3.25, sway = Math.sin(at * 3) * 5, br = Math.sin(at * 2.4) * 0.02;
    // 바닥 그림자
    ctx.fillStyle = 'rgba(40,90,60,.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 24, 6, 0, 0, 7); ctx.fill();
    ctx.save();
    ctx.translate(x, y); ctx.rotate(lean); ctx.scale(1 + kick * 0.07 - br, 1 - kick * 0.09 + br);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 꼬리
    ctx.beginPath(); ctx.moveTo(-12, -6); ctx.quadraticCurveTo(-30, -4, -27 + sway * 0.4, -24 + sway * 0.3);
    ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#ffa94d'; ctx.lineWidth = 5; ctx.stroke();
    // 방울 막대 (머리 뒤)
    var wy = -63 - kick * 3;
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, wy + 8); ctx.stroke();
    ctx.strokeStyle = '#ff8fb1'; ctx.lineWidth = 2.5; ctx.stroke();
    var rings = tri > 0 ? [-13, 0, 13] : [0];
    for (var i = 0; i < rings.length; i++) {
      ctx.beginPath(); ctx.arc(rings[i], wy + Math.abs(rings[i]) * 0.3, 7 + kick * 1.5, 0, 7);
      ctx.fillStyle = fast > 0 ? 'rgba(255,225,130,.6)' : 'rgba(190,235,255,.6)'; ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.strokeStyle = fast > 0 ? '#ffc93c' : '#ff8fb1'; ctx.lineWidth = 2; ctx.stroke();
    }
    // 몸
    ctx.beginPath(); ctx.ellipse(0, -11, 17, 13, 0, 0, 7); fs(ctx, '#ffb35c', 2.8);
    ctx.beginPath(); ctx.ellipse(0, -8, 9, 8.5, 0, 0, 7); ctx.fillStyle = '#fff3df'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-9, -1, 5.5, 3.6, 0, 0, 7); fs(ctx, '#fff3df', 2.2);
    ctx.beginPath(); ctx.ellipse(9, -1, 5.5, 3.6, 0, 0, 7); fs(ctx, '#fff3df', 2.2);
    // 귀
    for (i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(i * 19, -37); ctx.lineTo(i * 17, -57); ctx.lineTo(i * 4, -48); ctx.closePath(); fs(ctx, '#ffb35c', 2.8);
      ctx.beginPath(); ctx.moveTo(i * 16, -41); ctx.lineTo(i * 15, -51); ctx.lineTo(i * 9, -46); ctx.closePath(); ctx.fillStyle = '#ff9db5'; ctx.fill();
    }
    // 머리
    ctx.beginPath(); ctx.ellipse(0, -31, 22, 18.5, 0, 0, 7);
    var q = ctx.createLinearGradient(0, -50, 0, -12); q.addColorStop(0, '#ffc477'); q.addColorStop(1, '#ffa347'); fs(ctx, q, 2.8);
    ctx.strokeStyle = '#f08a2c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -48.5); ctx.lineTo(0, -43); ctx.moveTo(-6, -47.5); ctx.lineTo(-5, -43.5); ctx.moveTo(6, -47.5); ctx.lineTo(5, -43.5); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -24.5, 10, 7, 0, 0, 7); ctx.fillStyle = '#fff3df'; ctx.fill();
    // 얼굴
    ctx.fillStyle = OUT; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    if (blink) { ctx.beginPath(); ctx.moveTo(-12, -33); ctx.lineTo(-6, -33); ctx.moveTo(6, -33); ctx.lineTo(12, -33); ctx.stroke(); }
    else {
      circ(ctx, -9, -33, 3.4); ctx.fill(); circ(ctx, 9, -33, 3.4); ctx.fill();
      ctx.fillStyle = '#fff'; circ(ctx, -10, -34.2, 1.2); ctx.fill(); circ(ctx, 8, -34.2, 1.2); ctx.fill();
    }
    ctx.fillStyle = '#ff7a9c'; ctx.beginPath(); ctx.moveTo(-2.6, -28); ctx.lineTo(2.6, -28); ctx.lineTo(0, -25.4); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-3, -25, 3, 0.1 * PI, 0.95 * PI); ctx.stroke(); ctx.beginPath(); ctx.arc(3, -25, 3, 0.05 * PI, 0.9 * PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,110,140,.45)'; circ(ctx, -15, -26.5, 3.6); ctx.fill(); circ(ctx, 15, -26.5, 3.6); ctx.fill();
    ctx.lineWidth = 1.4; ctx.beginPath();
    ctx.moveTo(-13, -24); ctx.lineTo(-25, -22); ctx.moveTo(-13, -27); ctx.lineTo(-25, -29);
    ctx.moveTo(13, -24); ctx.lineTo(25, -22); ctx.moveTo(13, -27); ctx.lineTo(25, -29); ctx.stroke();
    ctx.restore();
  }

  function draw(dt) {
    var W = g.W, H = g.H, i;
    at += dt; kick = Math.max(0, kick - dt * 7); flash = Math.max(0, flash - dt * 2.5);
    sx += (px - sx) * Math.min(1, dt * 9);
    ctx.drawImage(BG, 0, 0, W, H);
    // 해 빛살, 구름, 떠다니는 방울
    ctx.save(); ctx.translate(W * 0.82, Math.min(H * 0.17, 130)); ctx.rotate(at * 0.15); ctx.drawImage(SUN, -75, -75, 150, 150); ctx.restore();
    for (i = 0; i < clouds.length; i++) {
      var c = clouds[i]; c.x += c.v * dt; if (c.x > W + 20) c.x = -150 * c.s - 20;
      ctx.globalAlpha = 0.9; ctx.drawImage(CLOUD, c.x, c.y, 150 * c.s, 70 * c.s);
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.fillStyle = 'rgba(255,255,255,.16)';
    for (i = 0; i < motes.length; i++) {
      var mo = motes[i]; mo.y -= mo.v * dt; if (mo.y < -12) { mo.y = H - 50; mo.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(mo.x + Math.sin(at + mo.w) * 8, mo.y, mo.r, 0, 7); ctx.fill(); ctx.stroke();
    }
    // 간식
    for (i = 0; i < drops.length; i++) {
      var d = drops[i], rot = Math.sin(at * 2.2 + d.w) * 0.28, sc = 1 + Math.sin(at * 5 + d.w) * 0.04;
      if (d.item) {
        var gs = 78 + Math.sin(at * 8) * 7;
        ctx.drawImage(GLOW, d.x - gs / 2, d.y - gs / 2, gs, gs);
        ctx.fillStyle = '#fff';
        for (var k = 0; k < 4; k++) { var a = at * 2.4 + k * 1.571; starPath(ctx, d.x + Math.cos(a) * 31, d.y + Math.sin(a) * 31, 5, 1.8, 4, a); ctx.fill(); }
        rot *= 0.4;
      }
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(rot); ctx.scale(sc, 2 - sc);
      ctx.drawImage(SPR[d.ch], -28, -28, 56, 56);
      ctx.restore();
    }
    // 방울
    var bs = fast > 0 ? BUBF : BUB;
    for (i = 0; i < bubbles.length; i++) {
      var b = bubbles[i], w = 30 + Math.sin(b.y * 0.09) * 2.5;
      ctx.drawImage(bs, b.x - w / 2, b.y - (60 - w) / 2, w, 60 - w);
    }
    drawCat(px, H - 46, Math.max(-0.28, Math.min(0.28, (px - sx) * 0.012)));
    drawP(dt);
    Kit.fx(ctx, dt);
    if (flash > 0) {
      var q = ctx.createLinearGradient(0, H - 150, 0, H); q.addColorStop(0, 'rgba(255,90,120,0)'); q.addColorStop(1, 'rgba(255,90,120,' + (0.5 * flash) + ')');
      ctx.fillStyle = q; ctx.fillRect(0, H - 150, W, 150);
    }
    var m = mult();
    Kit.hud('⭐ ' + score + '  ' + '💗'.repeat(Math.max(0, lives)) + (m > 1 ? '  🔥×' + m : '') + (tri > 0 ? ' 🔱' : '') + (fast > 0 ? ' ⚡' : ''));
  }

  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐱', title: '방울 슈팅', text: '고양이를 좌우로 움직여 간식을 맞혀요.\n연속으로 맞히면 콤보 점수!\n빛나는 아이템 🔱⚡💣💗 도 맞혀 봐요.\n3개 놓치면 끝!', button: '시작', onStart: start });
})();
