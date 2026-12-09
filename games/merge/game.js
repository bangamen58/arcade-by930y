// 사탕 합치기: 위에서 사탕을 떨어뜨린다. 같은 사탕 둘이 닿으면 합쳐져 한 단계 큰 사탕이 된다.
// 사탕이 위쪽 선을 넘은 채로 오래 있으면 끝. 아이템: 🔨 사탕 하나 없애기 · 🌀 통 흔들기. 500점마다 🔨 하나 더.
// 그림은 전부 캔버스에 직접 그린다(사탕 11가지는 미리 그려 두고 쓴다). 물리·점수는 그대로.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var KINDS = ['🍬', '🍭', '🍪', '🧁', '🍩', '🍰', '🍮', '🍫', '🎂', '🍯', '🌟'];
  var SIZE = [0.060, 0.078, 0.098, 0.120, 0.145, 0.172, 0.200, 0.232, 0.266, 0.300, 0.340]; // 통 너비에 대한 반지름 비율
  var st = 'ready', box, bodies, score, aimX, nextLv, curLv, cool, overT, hammer, nextGift, clock;
  // 아래는 보이는 것에만 쓰는 값
  var OUT = '#6b4636', PI = Math.PI;
  var P = [], vt = 0, flash = 0, bg = null, bgKey = '', spr = [], sprKey = 0, motes = [];
  // 사탕 색: [밝은 색, 짙은 색, 테두리, 무늬]
  var LOOK = [
    ['#ffc4da', '#ff6fa0', '#a83a66', 'swirl'],
    ['#ffe0a0', '#ff9a3a', '#a5561c', 'spiral'],
    ['#f6dcae', '#d39a5c', '#7a4a26', 'chips'],
    ['#c9f8e4', '#5fd0a8', '#2a7a62', 'sprinkle'],
    ['#e8d4ff', '#b48af2', '#5b3a9a', 'band'],
    ['#ffffff', '#ffd9e6', '#b06a80', 'berry'],
    ['#fff4b0', '#ffd24a', '#a5741c', 'caramel'],
    ['#c4906a', '#7a4a30', '#4a2a1a', 'grid'],
    ['#c4e4ff', '#6fb0f5', '#2f5a9a', 'frost'],
    ['#ffe69a', '#f2a82e', '#8a5a12', 'hex'],
    ['#fffbc8', '#ffc93a', '#b5781a', 'star']
  ];

  function layout() {
    var land = g.W > g.H && g.H < 560;
    // 세로 화면: 위는 점수, 아래는 아이템 단추 자리를 남긴다. 낮은 가로 화면: 아이템 단추가 오른쪽으로 가므로 높이를 다 쓴다.
    var room = g.H - (land ? 76 : 150);
    var w = Math.min(g.W - (land ? 220 : 20), 430, room / (land ? 1.1 : 1.28));
    var h = Math.min(room, w * 1.45);
    box = { x: (g.W - w) / 2, y: 62 + Math.max(0, (room - h) / 2), w: w, h: h };
  }
  function rad(lv) { return SIZE[lv] * box.w; }
  function pickLv() { return Math.floor(Math.random() * Math.random() * 4.2); } // 작은 것이 더 자주
  function reset() {
    layout();
    bodies = []; score = 0; aimX = g.W / 2; curLv = pickLv(); nextLv = pickLv();
    cool = 0; overT = 0; hammer = false; nextGift = 500; clock = 0;
    Kit.clearFx();
    P.length = 0; flash = 0;
  }
  function start() { reset(); items.reset(); st = 'play'; }
  function over() {
    st = 'over';
    var best = Kit.best('merge', score);
    Kit.tune([500, 400, 300], 120);
    Kit.show({ emoji: '🍬', title: '통이 가득!', text: '점수 ' + score + '\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }

  var items = Kit.items([
    { id: 'hammer', emoji: '🔨', name: '하나 없애기', n: 2 },
    { id: 'shake', emoji: '🌀', name: '통 흔들기', n: 1 }
  ], function (id) {
    if (st !== 'play') return false;
    if (id === 'hammer') {
      if (hammer || !bodies.length) return false;
      hammer = true;
      Kit.toast('🔨 없앨 사탕을 눌러요');
      return false; // 실제로 없앴을 때 개수를 깎는다
    }
    bodies.forEach(function (b) { b.px = b.x - Kit.rand(-9, 9); b.py = b.y + Kit.rand(5, 12); });
    Kit.shake(); Kit.tune([300, 500, 300, 500], 50);
    flash = 0.2;
  });

  function clampAim(x, lv) { var r = rad(lv); return Math.max(box.x + r, Math.min(box.x + box.w - r, x)); }
  function drop() {
    if (st !== 'play' || cool > 0) return;
    var r = rad(curLv), x = clampAim(aimX, curLv) + Kit.rand(-0.3, 0.3), y = box.y + r;
    bodies.push({ x: x, y: y, px: x, py: y, lv: curLv, r: r, age: 0 });
    curLv = nextLv; nextLv = pickLv(); cool = 0.55;
    Kit.sound(420, 0.05);
    puff(x, y, 3, '#fff', 'dust', 50);
  }
  var held = false;
  g.c.addEventListener('pointerdown', function (e) {
    if (st !== 'play') return;
    if (hammer) {
      for (var i = bodies.length - 1; i >= 0; i--) {
        var b = bodies[i];
        if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r + 6) {
          puff(b.x, b.y, 10, LOOK[b.lv][1], 'dot', 220); puff(b.x, b.y, 6, '#fff7b0', 'star', 200); ring(b.x, b.y, '#fff', b.r);
          Kit.sound(200, 0.15, 'square');
          bodies.splice(i, 1); hammer = false; items.add('hammer', -1);
          return;
        }
      }
      hammer = false;
      return;
    }
    held = true; aimX = e.clientX;
  });
  g.c.addEventListener('pointermove', function (e) { if (held || e.pointerType === 'mouse') aimX = e.clientX; });
  window.addEventListener('pointerup', function () { if (held) { held = false; drop(); } });
  window.addEventListener('pointercancel', function () { held = false; });
  window.addEventListener('keydown', function (e) {
    if (st !== 'play') return;
    if (e.key === 'ArrowLeft') aimX -= 18; else if (e.key === 'ArrowRight') aimX += 18; else if (e.key === ' ' || e.key === 'ArrowDown') drop();
  });

  // 위치 기반 물리: 중력으로 움직인 뒤 벽·서로 겹친 만큼 밀어낸다.
  function physics(h) {
    var i, j, k, a, b, n = bodies.length;
    for (i = 0; i < n; i++) {
      a = bodies[i];
      var vx = (a.x - a.px) * 0.992, vy = (a.y - a.py) * 0.992;
      a.px = a.x; a.py = a.y;
      a.x += vx; a.y += vy + 2200 * h * h;
      a.age += h;
    }
    var merged = null;
    for (k = 0; k < 5; k++) {
      for (i = 0; i < bodies.length; i++) {
        a = bodies[i];
        if (a.x < box.x + a.r) a.x = box.x + a.r;
        if (a.x > box.x + box.w - a.r) a.x = box.x + box.w - a.r;
        if (a.y > box.y + box.h - a.r) { a.y = box.y + box.h - a.r; a.px += (a.x - a.px) * 0.25; }
        for (j = i + 1; j < bodies.length; j++) {
          b = bodies[j];
          var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = a.r + b.r;
          if (d >= min) continue;
          if (a.lv === b.lv && a.lv < KINDS.length - 1 && !merged) { merged = [a, b]; continue; }
          var push = (min - d) / d, ma = a.r * a.r, mb = b.r * b.r, t = ma + mb;
          a.x -= dx * push * (mb / t); a.y -= dy * push * (mb / t);
          b.x += dx * push * (ma / t); b.y += dy * push * (ma / t);
        }
      }
    }
    if (merged) {
      a = merged[0]; b = merged[1];
      var lv = a.lv + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      bodies.splice(bodies.indexOf(a), 1); bodies.splice(bodies.indexOf(b), 1);
      var r = rad(lv);
      bodies.push({ x: x, y: y, px: x, py: y, lv: lv, r: r, age: 1, pop: 0.18, joy: 0.7 });
      var pts = (lv + 1) * (lv + 2) / 2;
      score += pts;
      puff(x, y, 6 + Math.min(6, lv), LOOK[lv][1], 'dot', 160 + lv * 14); puff(x, y, 4, '#fff7b0', 'star', 150 + lv * 12); ring(x, y, '#fff', r);
      Kit.float(x, y - r - 6, '+' + pts);
      Kit.sound(420 + lv * 70, 0.1, 'triangle');
      if (lv === KINDS.length - 1) { Kit.toast('🌟 별사탕 완성!'); Kit.tune([700, 900, 1100, 1400], 80); flash = 0.35; puff(x, y, 16, '#ffd84a', 'star', 320); }
      if (score >= nextGift) { nextGift += 500; items.add('hammer', 1); Kit.toast('🎁 🔨 +1'); }
    }
  }

  function update(dt) {
    clock += dt;
    if (cool > 0) cool -= dt;
    physics(dt / 2); physics(dt / 2);
    var line = box.y + box.w * 0.2, danger = false;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (b.pop) b.pop = Math.max(0, b.pop - dt);
      if (b.age > 1.2 && b.y - b.r < line) danger = true;
    }
    overT = danger ? overT + dt : 0;
    if (overT > 2.2) over();
  }

  // ───────── 그리기 도구 ─────────
  function hash(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, PI * 2); }
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function starPath(c, x, y, R, r, n, rot) {
    c.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = rot + i * PI / n, q = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath();
  }
  // 튀는 조각: dust(먼지) · star(반짝) · dot(동그라미) · ring(퍼지는 고리). 90개까지만.
  function puff(x, y, n, col, kind, sp) {
    for (var i = 0; i < n; i++) {
      if (P.length >= 90) P.shift();
      var a = Math.random() * 6.28, v = (sp || 120) * (0.35 + Math.random() * 0.65);
      P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'dust' ? 10 : 60), life: 0, max: 0.4 + Math.random() * 0.35, r: 3 + Math.random() * 4, col: col, kind: kind, rot: Math.random() * 6 });
    }
  }
  function ring(x, y, col, r) { if (P.length >= 90) P.shift(); P.push({ x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.4, r: r || 10, col: col, kind: 'ring', rot: 0 }); }
  function drawP(dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.life += dt;
      if (p.life >= p.max) { P.splice(i, 1); continue; }
      var k = p.life / p.max;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'ring') {
        ctx.globalAlpha = 1 - k; ctx.lineWidth = 5 * (1 - k) + 1; ctx.strokeStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k * 0.7) + k * 14, 0, 7); ctx.stroke();
      } else if (p.kind === 'dust') {
        p.vx *= 0.93; p.vy *= 0.93;
        ctx.globalAlpha = (1 - k) * 0.7; ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k * 1.6), 0, 7); ctx.fill();
      } else {
        p.vy += 520 * dt;
        ctx.globalAlpha = 1 - k * k; ctx.fillStyle = p.col;
        if (p.kind === 'star') { starPath(ctx, p.x, p.y, p.r * 1.6 * (1 - k * 0.5), p.r * 0.6, 4, p.rot + k * 4); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ───────── 사탕 그림: 단계마다 한 번 그려 둔다 ─────────
  function makeSprites() {
    if (spr.length && sprKey === box.w) return;
    sprKey = box.w; spr = [];
    var d = Math.min(window.devicePixelRatio || 1, 2);
    for (var lv = 0; lv < KINDS.length; lv++) {
      var r = rad(lv), S = Math.ceil(r * 2 + 10), c = document.createElement('canvas');
      c.width = c.height = Math.max(2, Math.round(S * d));
      var b = c.getContext('2d'); b.scale(d, d); b.translate(S / 2, S / 2);
      candy(b, r, lv);
      spr.push({ c: c, S: S });
    }
  }
  function candy(b, r, lv) {
    var L = LOOK[lv], lw = Math.max(2, Math.min(4, r * 0.07)), R = r - lw / 2, i, a;
    var q = b.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R);
    q.addColorStop(0, L[0]); q.addColorStop(1, L[1]);
    ell(b, 0, 0, R, R); b.fillStyle = q; b.fill();
    b.save(); b.clip(); b.scale(R, R); b.lineCap = 'round'; b.lineJoin = 'round';
    var kind = L[3];
    if (kind === 'swirl') {
      b.fillStyle = 'rgba(255,255,255,.6)';
      for (i = 0; i < 6; i++) { a = i * PI / 3; b.beginPath(); b.moveTo(0, 0); b.quadraticCurveTo(Math.cos(a + 0.5) * 0.7, Math.sin(a + 0.5) * 0.7, Math.cos(a) * 1.1, Math.sin(a) * 1.1); b.lineTo(Math.cos(a + 0.4) * 1.1, Math.sin(a + 0.4) * 1.1); b.quadraticCurveTo(Math.cos(a + 0.9) * 0.7, Math.sin(a + 0.9) * 0.7, 0, 0); b.fill(); }
    } else if (kind === 'spiral') {
      b.strokeStyle = 'rgba(255,255,255,.75)'; b.lineWidth = 0.14; b.beginPath();
      for (a = 0; a < 15; a += 0.25) b.lineTo(Math.cos(a) * a * 0.066, Math.sin(a) * a * 0.066);
      b.stroke();
    } else if (kind === 'chips') {
      b.fillStyle = '#6b3f22';
      for (i = 0; i < 7; i++) { a = i * 0.9 + 0.4; var cr = 0.5 + hash(i) * 0.3; ell(b, Math.cos(a) * cr, Math.sin(a) * cr, 0.11, 0.09, a); b.fill(); }
      b.fillStyle = 'rgba(255,255,255,.25)'; ell(b, 0.3, 0.55, 0.3, 0.12, -0.5); b.fill();
    } else if (kind === 'sprinkle') {
      var sc = ['#ff8fb1', '#ffd84a', '#ffffff', '#7cc8ff', '#b48af2'];
      b.lineWidth = 0.08;
      for (i = 0; i < 12; i++) { a = i * 2.4; var sr = 0.45 + hash(i * 3) * 0.42, sx = Math.cos(a) * sr, sy = Math.sin(a) * sr, sa = hash(i) * 6; b.strokeStyle = sc[i % 5]; b.beginPath(); b.moveTo(sx, sy); b.lineTo(sx + Math.cos(sa) * 0.14, sy + Math.sin(sa) * 0.14); b.stroke(); }
    } else if (kind === 'band') { // 마카롱: 가운데 크림
      b.fillStyle = '#fff8ec'; b.beginPath(); b.moveTo(-1.1, 0.42);
      for (i = 0; i <= 8; i++) b.quadraticCurveTo(-1.1 + (i + 0.5) * 0.275, 0.3, -1.1 + (i + 1) * 0.275, 0.42);
      b.lineTo(1.1, 0.66);
      for (i = 0; i <= 8; i++) b.quadraticCurveTo(1.1 - (i + 0.5) * 0.275, 0.78, 1.1 - (i + 1) * 0.275, 0.66);
      b.closePath(); b.fill();
      b.fillStyle = 'rgba(255,255,255,.35)'; ell(b, 0, -0.55, 0.6, 0.16); b.fill();
    } else if (kind === 'berry') { // 생크림 위 딸기
      b.fillStyle = '#ffc2d4'; b.beginPath(); b.moveTo(-1.1, 0.5);
      for (i = 0; i < 6; i++) b.quadraticCurveTo(-1.1 + (i + 0.5) * 0.37, 0.72, -1.1 + (i + 1) * 0.37, 0.5);
      b.lineTo(1.1, 1.1); b.lineTo(-1.1, 1.1); b.closePath(); b.fill();
      b.beginPath(); b.moveTo(-0.24, -0.72); b.bezierCurveTo(-0.24, -0.98, 0.24, -0.98, 0.24, -0.72); b.bezierCurveTo(0.2, -0.5, 0.06, -0.4, 0, -0.38); b.bezierCurveTo(-0.06, -0.4, -0.2, -0.5, -0.24, -0.72); b.closePath();
      b.fillStyle = '#ef3f6a'; b.fill(); b.lineWidth = 0.04; b.strokeStyle = '#932447'; b.stroke();
      b.fillStyle = '#7fdc92'; ell(b, 0, -0.88, 0.14, 0.05); b.fill();
    } else if (kind === 'caramel') { // 푸딩: 흘러내리는 캐러멜
      b.fillStyle = '#b5651d'; b.beginPath(); b.moveTo(-1.1, -1.1); b.lineTo(1.1, -1.1); b.lineTo(1.1, -0.42);
      b.quadraticCurveTo(0.8, -0.1, 0.6, -0.42); b.quadraticCurveTo(0.35, -0.62, 0.15, -0.36); b.quadraticCurveTo(-0.1, 0, -0.32, -0.4); b.quadraticCurveTo(-0.6, -0.66, -0.8, -0.36); b.quadraticCurveTo(-0.95, -0.2, -1.1, -0.42);
      b.closePath(); b.fill();
      b.fillStyle = 'rgba(255,255,255,.35)'; ell(b, -0.3, -0.72, 0.3, 0.08, -0.2); b.fill();
    } else if (kind === 'grid') { // 초콜릿
      b.strokeStyle = 'rgba(60,30,15,.55)'; b.lineWidth = 0.07;
      for (i = -2; i <= 2; i++) { b.beginPath(); b.moveTo(i * 0.5 + 0.25, -1.1); b.lineTo(i * 0.5 + 0.25, 1.1); b.moveTo(-1.1, i * 0.5 + 0.25); b.lineTo(1.1, i * 0.5 + 0.25); b.stroke(); }
      b.strokeStyle = 'rgba(255,220,190,.3)'; b.lineWidth = 0.04;
      for (i = -2; i <= 2; i++) { b.beginPath(); b.moveTo(i * 0.5 + 0.31, -1.1); b.lineTo(i * 0.5 + 0.31, 1.1); b.stroke(); }
    } else if (kind === 'frost') { // 케이크: 흰 크림과 알록달록 구슬
      b.fillStyle = '#fff'; b.beginPath(); b.moveTo(-1.1, -1.1); b.lineTo(1.1, -1.1); b.lineTo(1.1, -0.5);
      for (i = 0; i < 5; i++) b.quadraticCurveTo(1.1 - (i + 0.5) * 0.44, -0.2, 1.1 - (i + 1) * 0.44, -0.5);
      b.closePath(); b.fill();
      var bc = ['#ff8fb1', '#ffd84a', '#8fe07a', '#ff8fb1', '#ffd84a'];
      for (i = 0; i < 5; i++) { b.fillStyle = bc[i]; ell(b, -0.6 + i * 0.3, -0.7 - Math.cos((i - 2) * 0.6) * 0.1, 0.075, 0.075); b.fill(); }
    } else if (kind === 'hex') { // 꿀
      b.strokeStyle = 'rgba(255,255,255,.5)'; b.lineWidth = 0.05;
      for (var hy = -2; hy <= 2; hy++) for (var hx = -2; hx <= 2; hx++) {
        var px = hx * 0.52 + (hy % 2 ? 0.26 : 0), py = hy * 0.45;
        b.beginPath(); for (i = 0; i < 6; i++) { a = i * PI / 3 + PI / 6; b.lineTo(px + Math.cos(a) * 0.28, py + Math.sin(a) * 0.28); } b.closePath(); b.stroke();
      }
    } else { // 별사탕
      b.fillStyle = 'rgba(255,255,255,.55)'; starPath(b, 0, 0, 0.95, 0.5, 5, -PI / 2); b.fill();
      b.fillStyle = '#fff'; starPath(b, -0.55, -0.5, 0.16, 0.05, 4, 0); b.fill(); starPath(b, 0.6, 0.45, 0.12, 0.04, 4, 0); b.fill();
    }
    // 아래쪽 그늘과 위쪽 반짝임
    var sh = b.createLinearGradient(0, 0.2, 0, 1); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(90,40,60,.18)');
    b.fillStyle = sh; b.fillRect(-1.1, 0.2, 2.2, 1);
    b.fillStyle = 'rgba(255,255,255,.75)'; ell(b, -0.48, -0.58, 0.24, 0.12, -0.7); b.fill();
    ell(b, -0.72, -0.28, 0.06, 0.06); b.fill();
    b.restore();
    ell(b, 0, 0, R, R); b.lineWidth = lw; b.strokeStyle = L[2]; b.stroke();
  }
  // 얼굴은 그때그때 그린다(깜빡임·놀람·기쁨).
  function candyFace(x, y, r, lv, mood, seed) {
    var e = Math.max(1.6, r * 0.075), ex = r * 0.3, ey = y - r * (lv === 4 ? 0.12 : lv === 6 ? -0.12 : lv === 8 ? -0.08 : 0.02);
    var dark = lv === 7 ? '#fff3e6' : '#4a2a35';
    ctx.fillStyle = dark; ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.5, r * 0.055); ctx.lineCap = 'round';
    if (mood === 'joy') {
      ctx.beginPath(); ctx.arc(x - ex, ey + e * 0.4, e * 1.2, PI * 1.1, PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + ex, ey + e * 0.4, e * 1.2, PI * 1.1, PI * 1.9); ctx.stroke();
    } else if (((vt + seed * 0.37) % 3.6) < 0.12) {
      ctx.beginPath(); ctx.moveTo(x - ex - e, ey); ctx.lineTo(x - ex + e, ey); ctx.moveTo(x + ex - e, ey); ctx.lineTo(x + ex + e, ey); ctx.stroke();
    } else {
      ell(ctx, x - ex, ey, e, e * 1.25); ctx.fill(); ell(ctx, x + ex, ey, e, e * 1.25); ctx.fill();
      if (r > 16) { ctx.fillStyle = lv === 7 ? '#7a4a30' : '#fff'; ell(ctx, x - ex + e * 0.3, ey - e * 0.4, e * 0.35, e * 0.35); ctx.fill(); ell(ctx, x + ex + e * 0.3, ey - e * 0.4, e * 0.35, e * 0.35); ctx.fill(); }
    }
    ctx.strokeStyle = dark;
    ctx.beginPath();
    if (mood === 'worry') ctx.arc(x, ey + r * 0.3, r * 0.1, PI * 1.15, PI * 1.85);
    else if (mood === 'joy') { ctx.arc(x, ey + r * 0.12, r * 0.14, 0, PI); ctx.closePath(); ctx.fillStyle = '#e0506e'; ctx.fill(); }
    else ctx.arc(x, ey + r * 0.1, r * 0.13, PI * 0.15, PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,110,150,.4)'; ell(ctx, x - r * 0.5, ey + r * 0.16, r * 0.1, r * 0.07); ctx.fill(); ell(ctx, x + r * 0.5, ey + r * 0.16, r * 0.1, r * 0.07); ctx.fill();
  }
  function drawCandy(x, y, lv, k, tilt, mood, seed) {
    var s = spr[lv], S = s.S * k, r = rad(lv) * k;
    if (tilt) { ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.drawImage(s.c, -S / 2, -S / 2, S, S); candyFace(0, 0, r, lv, mood, seed); ctx.restore(); }
    else { ctx.drawImage(s.c, x - S / 2, y - S / 2, S, S); candyFace(x, y, r, lv, mood, seed); }
  }

  // ───────── 배경: 사탕 가게와 유리 통 ─────────
  function makeBg() {
    var key = [g.W, g.H, box.x, box.y, box.w, box.h].join(',');
    if (bg && key === bgKey) return;
    bgKey = key;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    bg = document.createElement('canvas'); bg.width = Math.max(1, Math.round(g.W * d)); bg.height = Math.max(1, Math.round(g.H * d));
    var b = bg.getContext('2d'), i; b.scale(d, d);
    var q = b.createLinearGradient(0, 0, 0, g.H); q.addColorStop(0, '#ffd9e2'); q.addColorStop(0.6, '#ffeeda'); q.addColorStop(1, '#fff6e0');
    b.fillStyle = q; b.fillRect(0, 0, g.W, g.H);
    // 비스듬한 줄무늬 벽지
    b.save(); b.rotate(-0.5); b.fillStyle = 'rgba(255,255,255,.3)';
    for (i = -10; i < 40; i++) b.fillRect(-g.H, i * 56, g.W + g.H * 2, 22);
    b.restore();
    // 물방울 무늬
    for (i = 0; i < 40; i++) { b.fillStyle = ['rgba(255,170,195,.3)', 'rgba(255,214,120,.3)', 'rgba(170,220,255,.3)'][i % 3]; ell(b, hash(i * 2.1) * g.W, hash(i * 6.3) * g.H, 5 + hash(i) * 9, 5 + hash(i) * 9); b.fill(); }
    // 선반
    var sy = box.y + box.h + 12;
    b.fillStyle = 'rgba(120,70,60,.18)'; rr(b, box.x - 34, sy + 5, box.w + 68, 16, 8); b.fill();
    q = b.createLinearGradient(0, sy, 0, sy + 14); q.addColorStop(0, '#f2c99a'); q.addColorStop(1, '#d9a36a');
    rr(b, box.x - 34, sy, box.w + 68, 14, 7); b.fillStyle = q; b.fill(); b.lineWidth = 2.5; b.strokeStyle = OUT; b.stroke();
    // 유리 통
    b.fillStyle = 'rgba(120,70,90,.16)'; rr(b, box.x - 9, box.y - 5, box.w + 18, box.h + 20, 24); b.fill();
    rr(b, box.x - 10, box.y - 10, box.w + 20, box.h + 20, 24); b.fillStyle = 'rgba(255,255,255,.75)'; b.fill(); b.lineWidth = 3; b.strokeStyle = '#c98aa8'; b.stroke();
    q = b.createLinearGradient(0, box.y, 0, box.y + box.h); q.addColorStop(0, '#fffdf6'); q.addColorStop(1, '#ffeef2');
    rr(b, box.x - 3, box.y - 3, box.w + 6, box.h + 6, 17); b.fillStyle = q; b.fill(); b.lineWidth = 1.5; b.strokeStyle = 'rgba(201,138,168,.6)'; b.stroke();
    // 통 안쪽 옅은 무늬
    b.save(); rr(b, box.x, box.y, box.w, box.h, 14); b.clip();
    for (i = 0; i < 14; i++) { b.fillStyle = 'rgba(255,190,210,.16)'; starPath(b, box.x + hash(i * 4.4) * box.w, box.y + hash(i * 9.2) * box.h, 9 + hash(i) * 8, 4, 5, hash(i) * 6); b.fill(); }
    b.restore();
  }
  function glass() { // 사탕 위에 덮는 유리 반짝임
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    rr(ctx, box.x + 6, box.y + 10, Math.max(5, box.w * 0.035), box.h * 0.55, 6); ctx.fill();
    rr(ctx, box.x + 12 + box.w * 0.035, box.y + 16, Math.max(3, box.w * 0.015), box.h * 0.3, 4); ctx.fill();
  }

  function draw(dt) {
    vt += dt;
    if (flash > 0) flash -= dt;
    ctx.clearRect(0, 0, g.W, g.H);
    if (!box) return;
    makeBg(); makeSprites();
    ctx.drawImage(bg, 0, 0, g.W, g.H);
    var i, b;
    // 떠다니는 반짝이(쉬는 동안에도 움직인다)
    if (motes.length < 9) motes.push({ x: Math.random() * g.W, y: Math.random() * g.H, s: 2 + Math.random() * 3, p: Math.random() * 6 });
    for (i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.y -= (8 + m.s * 3) * dt; m.x += Math.sin(vt + m.p) * 6 * dt;
      if (m.y < -10) { m.y = g.H + 10; m.x = Math.random() * g.W; }
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(vt * 3 + m.p)) + ')'; starPath(ctx, m.x, m.y, m.s * 1.6, m.s * 0.5, 4, vt * 0.5 + m.p); ctx.fill();
    }
    var line = box.y + box.w * 0.2;
    // 위험: 선 위쪽이 붉게 깜빡인다
    if (overT > 0) {
      var q = ctx.createLinearGradient(0, box.y, 0, line + 10);
      q.addColorStop(0, 'rgba(255,60,100,' + (0.12 + 0.25 * Math.min(1, overT / 2.2) * (0.6 + 0.4 * Math.sin(vt * 12))) + ')'); q.addColorStop(1, 'rgba(255,60,100,0)');
      ctx.fillStyle = q; rr(ctx, box.x, box.y, box.w, line + 10 - box.y, 14); ctx.fill();
    }
    ctx.setLineDash([8, 8]); ctx.lineWidth = 2.5; ctx.lineDashOffset = -vt * 14;
    ctx.strokeStyle = overT > 0 ? (Math.floor(clock * 6) % 2 ? '#ff2e63' : '#ffb3c6') : 'rgba(255,140,170,.8)';
    ctx.beginPath(); ctx.moveTo(box.x, line); ctx.lineTo(box.x + box.w, line); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    // 바닥 그림자
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      var gap = box.y + box.h - (b.y + b.r);
      if (gap < 30) { ctx.fillStyle = 'rgba(120,60,90,' + (0.16 * (1 - gap / 30)) + ')'; ell(ctx, b.x, box.y + box.h - 2, b.r * 0.8, 4); ctx.fill(); }
    }
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      var k = 1 + (b.pop || 0) * 1.5;
      if (b.joy) b.joy = Math.max(0, b.joy - dt);
      // 굴러가는 쪽으로 살짝 기운다
      var want = Math.max(-0.4, Math.min(0.4, (b.x - b.px) * 0.25));
      b.tilt = (b.tilt || 0) + (want - (b.tilt || 0)) * Math.min(1, dt * 8);
      if (hammer) { // 고르는 중: 고리가 깜빡인다
        ctx.strokeStyle = 'rgba(255,90,130,' + (0.5 + 0.4 * Math.sin(vt * 8 + i)) + ')'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, vt * 2, vt * 2 + 6.28); ctx.stroke(); ctx.setLineDash([]);
      }
      if (b.lv === KINDS.length - 1) { ctx.fillStyle = 'rgba(255,236,140,' + (0.3 + 0.15 * Math.sin(vt * 4)) + ')'; ell(ctx, b.x, b.y, b.r * 1.12, b.r * 1.12); ctx.fill(); }
      drawCandy(b.x, b.y, b.lv, k, Math.abs(b.tilt) > 0.01 ? b.tilt : 0, b.joy ? 'joy' : (overT > 0 && b.y - b.r < line + b.r) ? 'worry' : '', i * 7 + b.lv);
    }
    glass();
    if (st === 'play' && !hammer) {
      var r = rad(curLv), x = clampAim(aimX, curLv), y = box.y + r;
      ctx.globalAlpha = cool > 0 ? 0.35 : 1;
      ctx.strokeStyle = 'rgba(150,100,160,.45)'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 9]); ctx.lineCap = 'round'; ctx.lineDashOffset = -vt * 20;
      ctx.beginPath(); ctx.moveTo(x, y + r + 4); ctx.lineTo(x, box.y + box.h); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      drawCandy(x, y + Math.sin(vt * 5) * 1.5, curLv, cool > 0 ? 1 - cool * 0.4 : 1 + Math.sin(vt * 5) * 0.02, Math.sin(vt * 2.5) * 0.08, '', 99);
      ctx.globalAlpha = 1;
    }
    // 다음 사탕 알림판
    if (st === 'play') {
      var nx = Math.min(g.W - 34, box.x + box.w - 22), ny = 30, nr = 15, ns = spr[nextLv];
      ell(ctx, nx, ny, 22, 22); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e9a8c0'; ctx.stroke();
      ctx.drawImage(ns.c, nx - nr, ny - nr + 3, nr * 2, nr * 2);
      ctx.font = '800 11px system-ui, "Malgun Gothic", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText('다음', nx, ny - 16); ctx.fillStyle = '#c9608a'; ctx.fillText('다음', nx, ny - 16);
    }
    drawP(dt);
    Kit.fx(ctx, dt);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, flash) * 1.3 + ')'; ctx.fillRect(0, 0, g.W, g.H); }
    Kit.hud('🍬 ' + score + (hammer ? '   🔨 고르는 중' : ''));
  }

  g.onresize = function () {
    var old = box; layout();
    if (old && bodies) bodies.forEach(function (b) {
      b.x = box.x + (b.x - old.x) / old.w * box.w; b.y = box.y + box.h - (old.y + old.h - b.y) / old.w * box.w;
      b.px = b.x; b.py = b.y; b.r = rad(b.lv);
    });
  };
  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🍬', title: '사탕 합치기', text: '손가락을 떼면 사탕이 떨어져요.\n같은 사탕끼리 닿으면 합쳐져요!\n선을 넘지 않게 조심.\n🔨 하나 없애기 · 🌀 통 흔들기', button: '시작', onStart: start });
})();
