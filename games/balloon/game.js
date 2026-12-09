// 풍선 톡톡: 40초 동안 올라오는 풍선을 눌러 터뜨린다. 별은 3점.
// 쉬지 않고 터뜨리면 콤보로 점수가 곱해진다. 아이템(⏰❄️🌈)은 누르면 발동, 벌(🐝)은 누르면 감점.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var TIME = 40;
  var st = 'ready', items, score, left, spawn, combo, comboT, slow, clock;

  // ---------- 그림 도구 (모양만 다룬다. 규칙과는 상관없다) ----------
  var OUT = '#3a2f5b', PI = Math.PI, at = 0, P = [];
  function mk(w, h, fn, shadow) {
    var c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    var x = c.getContext('2d');
    if (shadow) {
      var tmp = mk(w, h, fn);
      x.shadowColor = 'rgba(50,40,100,.25)'; x.shadowBlur = 6; x.shadowOffsetY = 5;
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
  function face(x, cx, cy, s) {
    x.fillStyle = OUT;
    circ(x, cx - s, cy, s * 0.36); x.fill(); circ(x, cx + s, cy, s * 0.36); x.fill();
    x.strokeStyle = OUT; x.lineWidth = Math.max(1.4, s * 0.3);
    x.beginPath(); x.arc(cx, cy + s * 0.35, s * 0.55, 0.15 * PI, 0.85 * PI); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.4)';
    circ(x, cx - s * 1.9, cy + s * 0.7, s * 0.45); x.fill(); circ(x, cx + s * 1.9, cy + s * 0.7, s * 0.45); x.fill();
  }

  // 풍선 여섯 빛깔 (80×96, 몸통 가운데 40,40)
  var BCOL = [['#ff9db3', '#ff5c80'], ['#ffc27a', '#ff9238'], ['#ffe98a', '#ffc21f'], ['#9be8ae', '#4fc477'], ['#9ad6ff', '#4aa5f2'], ['#cdb0ff', '#9b6cf0']];
  var BAL = BCOL.map(function (c) {
    return mk(80, 96, function (x) {
      x.beginPath(); x.moveTo(40, 75); x.lineTo(34, 84); x.lineTo(46, 84); x.closePath(); fs(x, c[1], 2.5);
      x.beginPath(); x.ellipse(40, 40, 30, 36, 0, 0, 7);
      var q = x.createRadialGradient(29, 25, 3, 40, 40, 40); q.addColorStop(0, '#fff'); q.addColorStop(0.18, c[0]); q.addColorStop(1, c[1]);
      fs(x, q, 3);
      x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(25, 22, 7, 4, -0.8, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 2.5; x.beginPath(); x.arc(40, 40, 25, 0.15 * PI, 0.42 * PI); x.stroke();
      face(x, 40, 44, 5);
    }, 1);
  });
  var STAR = mk(60, 60, function (x) {
    var q = x.createRadialGradient(30, 30, 8, 30, 30, 29); q.addColorStop(0, 'rgba(255,245,170,.9)'); q.addColorStop(1, 'rgba(255,245,170,0)');
    x.fillStyle = q; x.fillRect(0, 0, 60, 60);
    starPath(x, 30, 31, 21, 10.5, 5); fs(x, grad(x, 0, 10, 0, 52, '#fff38a', '#ffb62e'), 3);
    x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(23, 21, 4.5, 2.5, -0.6, 0, 7); x.fill();
    face(x, 30, 31, 3.8);
  }, 1);
  var BEE = mk(60, 60, function (x) {
    x.beginPath(); x.moveTo(11, 32); x.lineTo(4, 30); x.lineTo(11, 28); fs(x, OUT, 2);
    x.beginPath(); x.ellipse(29, 32, 19, 15, 0, 0, 7); fs(x, grad(x, 0, 17, 0, 47, '#ffe770', '#ffc21f'), 3);
    x.save(); x.beginPath(); x.ellipse(29, 32, 19, 15, 0, 0, 7); x.clip();
    x.fillStyle = '#4a3a5e'; x.fillRect(14, 10, 6, 44); x.fillRect(25, 10, 6, 44); x.restore();
    x.beginPath(); x.ellipse(29, 32, 19, 15, 0, 0, 7); x.lineWidth = 3; x.strokeStyle = OUT; x.stroke();
    x.strokeStyle = OUT; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 20); x.quadraticCurveTo(43, 10, 48, 11); x.moveTo(36, 18); x.quadraticCurveTo(36, 9, 41, 8); x.stroke();
    circ(x, 48, 11, 2); x.fillStyle = OUT; x.fill(); circ(x, 41, 8, 2); x.fill();
    // 심술 난 얼굴
    circ(x, 37, 30, 2.4); x.fill(); circ(x, 44, 30, 2.4); x.fill();
    x.lineWidth = 2; x.beginPath(); x.moveTo(33, 25); x.lineTo(39, 27); x.moveTo(48, 25); x.lineTo(42, 27); x.stroke();
    x.beginPath(); x.arc(40.5, 38, 3, 1.15 * PI, 1.85 * PI); x.stroke();
  }, 1);
  var WING = mk(26, 20, function (x) {
    x.beginPath(); x.ellipse(13, 10, 10, 7.5, 0, 0, 7); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(58,47,91,.7)'; x.stroke();
  });
  var ITEM = {};
  ITEM.time = mk(56, 56, function (x) {
    circ(x, 16, 13, 6); fs(x, '#ffc93c', 2.5); circ(x, 40, 13, 6); fs(x, '#ffc93c', 2.5);
    x.strokeStyle = OUT; x.lineWidth = 4; x.beginPath(); x.moveTo(17, 44); x.lineTo(13, 50); x.moveTo(39, 44); x.lineTo(43, 50); x.stroke();
    circ(x, 28, 30, 18); fs(x, grad(x, 0, 12, 0, 48, '#ff8fa3', '#ff4d6d'), 3);
    circ(x, 28, 30, 13.5); x.fillStyle = '#fffdf5'; x.fill();
    x.strokeStyle = OUT; x.lineWidth = 2.6; x.beginPath(); x.moveTo(28, 30); x.lineTo(28, 21); x.moveTo(28, 30); x.lineTo(35, 33); x.stroke();
    circ(x, 28, 30, 1.8); x.fillStyle = OUT; x.fill();
  }, 1);
  ITEM.ice = mk(56, 56, function (x) {
    function fl() {
      x.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = i * PI / 3, c = Math.cos(a), s = Math.sin(a);
        x.moveTo(28, 28); x.lineTo(28 + c * 20, 28 + s * 20);
        for (var k = -1; k <= 1; k += 2) { x.moveTo(28 + c * 12, 28 + s * 12); x.lineTo(28 + Math.cos(a + k * 0.5) * 18, 28 + Math.sin(a + k * 0.5) * 18); }
      }
      x.stroke();
    }
    x.strokeStyle = OUT; x.lineWidth = 7.5; fl(); x.strokeStyle = '#8fdcff'; x.lineWidth = 4; fl(); x.strokeStyle = '#fff'; x.lineWidth = 1.4; fl();
  }, 1);
  ITEM.rainbow = mk(60, 56, function (x) {
    var cs = ['#ff5c7a', '#ffb62e', '#ffe45c', '#5fd07f', '#5cb8ff', '#a77bf3'];
    x.lineCap = 'butt';
    x.strokeStyle = OUT; x.lineWidth = 22; x.beginPath(); x.arc(30, 40, 15, PI, 0); x.stroke();
    for (var i = 0; i < 6; i++) { x.strokeStyle = cs[i]; x.lineWidth = 3.4; x.beginPath(); x.arc(30, 40, 23.3 - i * 3.3, PI, 0); x.stroke(); }
    [[9, 42, 7], [17, 44, 6], [43, 44, 6], [51, 42, 7]].forEach(function (b) { circ(x, b[0], b[1], b[2] + 1.3); x.fillStyle = OUT; x.fill(); });
    [[9, 42, 7], [17, 44, 6], [43, 44, 6], [51, 42, 7]].forEach(function (b) { circ(x, b[0], b[1], b[2]); x.fillStyle = '#fff'; x.fill(); });
  }, 1);
  var GLOW = mk(84, 84, function (x) {
    var q = x.createRadialGradient(42, 42, 8, 42, 42, 41);
    q.addColorStop(0, 'rgba(255,252,215,.95)'); q.addColorStop(0.62, 'rgba(255,236,140,.85)'); q.addColorStop(0.7, 'rgba(255,255,255,.95)'); q.addColorStop(0.76, 'rgba(255,230,130,.5)'); q.addColorStop(1, 'rgba(255,230,130,0)');
    x.fillStyle = q; x.fillRect(0, 0, 84, 84);
  });
  var CLOUD = mk(150, 70, function (x) {
    var bl = [[38, 44, 22], [68, 32, 27], [102, 40, 23], [122, 48, 15], [20, 50, 13]];
    x.fillStyle = 'rgba(130,150,220,.26)'; bl.forEach(function (b) { circ(x, b[0], b[1] + 5, b[2]); x.fill(); });
    x.fillStyle = '#fff'; bl.forEach(function (b) { circ(x, b[0], b[1], b[2]); x.fill(); });
    x.globalCompositeOperation = 'destination-out'; x.fillRect(0, 62, 150, 8);
  });
  // 멀리 떠 있는 열기구 (배경)
  var AIR = mk(50, 70, function (x) {
    x.strokeStyle = 'rgba(120,110,170,.7)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(12, 40); x.lineTo(20, 56); x.moveTo(38, 40); x.lineTo(30, 56); x.stroke();
    x.beginPath(); x.moveTo(25, 4); x.bezierCurveTo(54, 4, 52, 34, 32, 48); x.lineTo(18, 48); x.bezierCurveTo(-2, 34, -4, 4, 25, 4);
    x.fillStyle = '#ffd0df'; x.fill();
    x.save(); x.clip(); x.fillStyle = '#fff5c8'; x.fillRect(17, 0, 16, 60); x.fillStyle = '#c9e6ff'; x.fillRect(0, 0, 7, 60); x.fillRect(43, 0, 7, 60); x.restore();
    x.fillStyle = '#c59a6e'; x.fillRect(19, 56, 12, 9);
  });

  // 배경: 하늘·언덕. 화면 크기가 바뀔 때만 다시 그린다.
  var BG = null, clouds = [], airs = [], snow = [];
  function buildBg() {
    var W = g.W, H = g.H, i;
    BG = mk(W, H, function (x) {
      var q = x.createLinearGradient(0, 0, 0, H);
      q.addColorStop(0, '#86cdff'); q.addColorStop(0.55, '#c9e9ff'); q.addColorStop(0.85, '#ffe6f1'); q.addColorStop(1, '#fff3d9');
      x.fillStyle = q; x.fillRect(0, 0, W, H);
      // 햇살
      q = x.createRadialGradient(W * 0.14, H * 0.1, 10, W * 0.14, H * 0.1, Math.max(W, H) * 0.6);
      q.addColorStop(0, 'rgba(255,252,220,.75)'); q.addColorStop(1, 'rgba(255,252,220,0)');
      x.fillStyle = q; x.fillRect(0, 0, W, H);
      function hill(base, amp, len, ph, col) {
        x.beginPath(); x.moveTo(0, H);
        for (var k = 0; k <= W + 8; k += 8) x.lineTo(k, base - Math.sin(k / len + ph) * amp - Math.sin(k / len * 2.3 + ph * 2) * amp * 0.35);
        x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill();
      }
      hill(H - 62, 22, 100, 1.1, '#cfeadf'); hill(H - 34, 18, 72, 2.9, '#aee3bd'); hill(H - 12, 10, 50, 0.4, '#8fd9a2');
      for (i = 0; i < Math.ceil(W / 130); i++) {
        var tx = 54 + i * 130 + (i % 2) * 30, ty = H - 40 - (i % 3) * 6, r = 13 + (i % 3) * 4;
        x.fillStyle = '#a98a6a'; x.fillRect(tx - 2, ty, 4, 18);
        circ(x, tx, ty - r * 0.5, r); x.fillStyle = '#86d39a'; x.fill();
      }
    });
    clouds = [];
    for (i = 0; i < 5; i++) clouds.push({ x: Math.random() * W, y: H * (0.1 + i * 0.14), s: 0.6 + (i % 3) * 0.3, v: 6 + (i % 3) * 5 });
    airs = [{ x: W * 0.22, y: H * 0.52, s: 0.8, v: 4, w: 0 }, { x: W * 0.8, y: H * 0.3, s: 0.55, v: -3, w: 2 }];
    snow = [];
    for (i = 0; i < 26; i++) snow.push({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 2.5, v: 30 + Math.random() * 40, w: Math.random() * 6 });
  }
  g.onresize = function () { buildBg(); };
  buildBg();

  // 톡 터지는 조각
  function pop(x, y, col, n, big) {
    P.push({ k: 1, x: x, y: y, r: big ? 34 : 24, life: 0.3, max: 0.3, col: '#fff' });
    for (var i = 0; i < n && P.length < 160; i++) {
      var a = Math.random() * 6.28, v = (big ? 170 : 110) + Math.random() * 170;
      P.push({ k: i % 3 === 0 ? 2 : (i % 3 === 1 ? 3 : 0), x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, r: 3 + Math.random() * 3.5, life: 0.5 + Math.random() * 0.3, max: 0.8, col: i % 4 === 3 ? '#fff' : col, rot: a });
    }
  }
  function drawP(dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      var f = p.life / p.max;
      ctx.globalAlpha = Math.min(1, f * 1.8);
      if (p.k === 1) {
        ctx.lineWidth = 5 * f; ctx.strokeStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.9 - f * 1.3), 0, 7); ctx.stroke();
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.vx *= 0.985;
        ctx.fillStyle = p.col;
        if (p.k === 2) { starPath(ctx, p.x, p.y, p.r * 1.7 * f + 1, p.r * 0.7 * f + 0.4, 4, p.rot + f * 5); ctx.fill(); }
        else if (p.k === 3) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + f * 9); ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + f * 0.6), 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }
  function tint(it) { return Math.floor(it.w * 997) % 6; } // 빛깔은 그림에만 쓴다
  function colOf(it) { return it.pts > 1 ? '#ffc93c' : BCOL[tint(it)][1]; }

  function reset() { items = []; score = 0; left = TIME; spawn = 0; combo = 0; comboT = 0; slow = 0; clock = 0; P.length = 0; Kit.clearFx(); }
  function start() { reset(); st = 'play'; }
  function over() {
    st = 'over';
    var best = Kit.best('balloon', score);
    Kit.tune([600, 800, 1000, 1200], 90);
    Kit.show({ emoji: '🎈', title: '시간 끝!', text: '점수 ' + score + '\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }
  function mult() { return combo >= 15 ? 3 : combo >= 6 ? 2 : 1; }

  g.c.addEventListener('pointerdown', function (e) {
    if (st !== 'play') return;
    var bi = -1, bd = 1e9;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], d = Math.hypot(e.clientX - it.x, e.clientY - it.y);
      if (d < it.s * 0.75 && d < bd) { bd = d; bi = i; }
    }
    if (bi < 0) return;
    var hit = items.splice(bi, 1)[0];
    if (hit.kind === 'bee') {
      score = Math.max(0, score - 3); combo = 0;
      Kit.float(hit.x, hit.y - 20, '-3', '#7a5cff');
      Kit.toast('🐝 앗, 따가워!');
      pop(hit.x, hit.y, '#b9a4ff', 6);
      Kit.shake(); Kit.sound(160, 0.25, 'square');
      return;
    }
    if (hit.kind === 'time') { left += 5; Kit.toast('⏰ +5초'); Kit.tune([660, 880, 1100]); Kit.burst(hit.x, hit.y, '⏰', 5); pop(hit.x, hit.y, '#ff7a90', 12, 1); return; }
    if (hit.kind === 'ice') { slow = 5; Kit.toast('❄️ 천천히~'); Kit.tune([900, 700, 500]); Kit.burst(hit.x, hit.y, '❄️', 6); pop(hit.x, hit.y, '#8fdcff', 12, 1); return; }
    if (hit.kind === 'rainbow') {
      var n = 0;
      pop(hit.x, hit.y, '#ffd45e', 12, 1);
      for (i = items.length - 1; i >= 0; i--) {
        if (items[i].kind !== 'pop') continue;
        Kit.burst(items[i].x, items[i].y, '🎉', 3);
        pop(items[i].x, items[i].y, colOf(items[i]), 6);
        score += items[i].pts; n++; items.splice(i, 1);
      }
      Kit.toast('🌈 한꺼번에 ' + n + '개!'); Kit.tune([500, 650, 800, 1000, 1200], 60);
      return;
    }
    combo = comboT > 0 ? combo + 1 : 1;
    comboT = 1.1;
    var m = mult(), pts = hit.pts * m;
    score += pts;
    Kit.burst(hit.x, hit.y, hit.pts > 1 ? '⭐' : '💥', 4);
    pop(hit.x, hit.y, colOf(hit), 10, hit.pts > 1);
    Kit.float(hit.x, hit.y - 30, '+' + pts);
    if (combo === 6 || combo === 15) { Kit.toast('🔥 콤보 ×' + m); Kit.tune([700, 900]); }
    Kit.sound(hit.pts > 1 ? 1100 : 480 + Math.min(combo, 20) * 30, 0.09, 'triangle');
  });

  function update(dt) {
    var u = g.H / 700, used = TIME - left;
    left -= dt; clock += dt;
    if (left <= 0) { left = 0; over(); return; }
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
    if (slow > 0) slow -= dt;
    spawn -= dt;
    if (spawn <= 0) {
      spawn = Math.max(0.22, 0.75 - used * 0.012);
      var r = Math.random(), o = { x: Kit.rand(40, g.W - 40), y: g.H + 50, w: Kit.rand(0, 6), kind: 'pop', pts: 1, ch: '🎈', s: Kit.rand(54, 76) };
      o.v = (Kit.rand(110, 180) + used * 2) * u;
      if (r < 0.11) { o.ch = '⭐'; o.pts = 3; o.s = 46; o.v = 230 * u; }
      else if (r < 0.20 && clock > 5) { o.kind = 'bee'; o.ch = '🐝'; o.s = 50; o.v = 150 * u; }
      else if (r < 0.235) { o.kind = 'time'; o.ch = '⏰'; o.s = 50; o.v = 170 * u; }
      else if (r < 0.265) { o.kind = 'ice'; o.ch = '❄️'; o.s = 50; o.v = 170 * u; }
      else if (r < 0.29) { o.kind = 'rainbow'; o.ch = '🌈'; o.s = 54; o.v = 170 * u; }
      items.push(o);
    }
    var k = slow > 0 ? 0.4 : 1;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.y -= it.v * k * dt;
      it.x += Math.sin(clock * (it.kind === 'bee' ? 5 : 2) + it.w) * (it.kind === 'bee' ? 60 : 18) * dt;
      if (it.y < -60) items.splice(i, 1);
    }
  }

  function drawItem(it) {
    var s = it.s, wob = Math.sin(at * 3 + it.w);
    if (it.kind === 'pop' && it.pts === 1) {
      var k = s / 75, sq = 1 + wob * 0.035;
      // 끈
      ctx.strokeStyle = 'rgba(58,47,91,.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(it.x, it.y + 44 * k);
      ctx.bezierCurveTo(it.x + wob * 9, it.y + 58 * k, it.x - wob * 9, it.y + 72 * k, it.x + wob * 4, it.y + 88 * k); ctx.stroke();
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(wob * 0.07); ctx.scale(k * sq, k * (2 - sq));
      ctx.drawImage(BAL[tint(it)], -40, -40, 80, 96); ctx.restore();
    } else if (it.kind === 'pop') {
      var k2 = s / 44 * (1 + wob * 0.05);
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(wob * 0.3); ctx.scale(k2, k2);
      ctx.drawImage(STAR, -30, -30, 60, 60); ctx.restore();
      if (Math.random() < 0.25 && P.length < 150) P.push({ k: 2, x: it.x + Kit.rand(-10, 10), y: it.y + 16, vx: 0, vy: 40, r: 2.5, life: 0.4, max: 0.4, col: '#fff3a0', rot: 0 });
    } else if (it.kind === 'bee') {
      var dir = Math.cos(clock * 5 + it.w) >= 0 ? 1 : -1, fl = Math.abs(Math.sin(at * 38 + it.w)), kb = s / 50;
      ctx.save(); ctx.translate(it.x, it.y + Math.sin(at * 9 + it.w) * 2); ctx.scale(dir * kb, kb);
      ctx.save(); ctx.translate(-4, -12); ctx.rotate(-0.5); ctx.scale(1, 0.35 + fl * 0.65); ctx.drawImage(WING, -13, -18, 26, 20); ctx.restore();
      ctx.save(); ctx.translate(5, -13); ctx.rotate(0.2); ctx.scale(1, 0.35 + (1 - fl) * 0.65); ctx.drawImage(WING, -13, -18, 26, 20); ctx.restore();
      ctx.drawImage(BEE, -29, -32, 60, 60); ctx.restore();
    } else {
      var gs = s * 1.5 + Math.sin(at * 8) * 6;
      ctx.drawImage(GLOW, it.x - gs / 2, it.y - gs / 2, gs, gs);
      ctx.fillStyle = '#fff';
      for (var j = 0; j < 4; j++) { var a = at * 2.4 + j * 1.571; starPath(ctx, it.x + Math.cos(a) * s * 0.62, it.y + Math.sin(a) * s * 0.62, 5, 1.8, 4, a); ctx.fill(); }
      var sp = ITEM[it.kind], ki = s / 52;
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.kind === 'ice' ? at * 0.8 : wob * 0.15); ctx.scale(ki, ki);
      ctx.drawImage(sp, -sp.width / 4, -sp.height / 4, sp.width / 2, sp.height / 2); ctx.restore();
    }
  }

  function draw(dt) {
    var W = g.W, H = g.H, i;
    at += dt;
    ctx.drawImage(BG, 0, 0, W, H);
    for (i = 0; i < airs.length; i++) {
      var ab = airs[i]; ab.x += ab.v * dt; if (ab.x > W + 40) ab.x = -40; if (ab.x < -40) ab.x = W + 40;
      ctx.globalAlpha = 0.75; ctx.drawImage(AIR, ab.x - 25 * ab.s, ab.y + Math.sin(at * 0.7 + ab.w) * 8, 50 * ab.s, 70 * ab.s);
    }
    for (i = 0; i < clouds.length; i++) {
      var c = clouds[i]; c.x += c.v * dt; if (c.x > W + 20) c.x = -150 * c.s - 20;
      ctx.globalAlpha = 0.92; ctx.drawImage(CLOUD, c.x, c.y, 150 * c.s, 70 * c.s);
    }
    ctx.globalAlpha = 1;
    if (slow > 0) { ctx.fillStyle = 'rgba(170,220,255,.35)'; ctx.fillRect(0, 0, W, H); }
    for (i = 0; i < items.length; i++) drawItem(items[i]);
    if (slow > 0) {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (i = 0; i < snow.length; i++) {
        var sn = snow[i]; sn.y += sn.v * dt; if (sn.y > H + 5) { sn.y = -5; sn.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(sn.x + Math.sin(at * 1.5 + sn.w) * 10, sn.y, sn.r, 0, 7); ctx.fill();
      }
    }
    drawP(dt);
    Kit.fx(ctx, dt);
    var m = mult();
    Kit.hud('🎈 ' + score + '  ⏰ ' + Math.ceil(left) + (m > 1 ? '  🔥×' + m : '') + (slow > 0 ? ' ❄️' : ''));
  }

  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🎈', title: '풍선 톡톡', text: TIME + '초 동안 풍선을 터뜨려요. 별은 3점!\n쉬지 않고 터뜨리면 콤보 점수.\n⏰ 시간 더 · ❄️ 천천히 · 🌈 한꺼번에\n🐝 벌은 누르면 안 돼요!', button: '시작', onStart: start });
})();
