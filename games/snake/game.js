// 애벌레 키우기: 화면을 쓸어 방향을 바꾼다. 벽은 반대편으로 이어지고, 자기 몸에 닿으면 끝.
// 가끔 잠깐 나타나는 아이템: ⭐ +3점 · ✂️ 꼬리 자르기 · ❄️ 천천히 · 👻 몸 통과.
// 그림은 전부 캔버스에 직접 그린다. 칸 단위 규칙·속도는 그대로이고, 칸 사이를 미끄러지듯 이어 그리기만 한다.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var FOODS = ['🍎', '🍓', '🍇', '🍊', '🍉'];
  var TOP = 60;
  var SPECIAL = [
    { ch: '⭐', name: '+3점!' },
    { ch: '✂️', name: '꼬리 싹둑!' },
    { ch: '❄️', name: '천천히~' },
    { ch: '👻', name: '몸 통과!' }
  ];
  var st = 'ready', cell, cols, rows, ox, oy, body, dir, queue, food, acc, score, sp, slow, ghost, clock;
  // 아래는 보이는 것에만 쓰는 값
  var OUT = '#6b4636', NAVY = '#3a4474', DG = '#2f7a4a', PI = Math.PI;
  var P = [], vt = 0, tailWas = null, gulp = null, gulpS = null, wave = 99, board = null, boardKey = '', spr = null, sprKey = 0, motes = [];
  var FCOL = { '🍎': '#ff6b7d', '🍓': '#ff7b9c', '🍇': '#b78cf0', '🍊': '#ffb347', '🍉': '#ff7b8a' };

  function layout() {
    cell = Math.max(22, Math.min(40, Math.floor(Math.min(g.W, g.H - TOP) / 13)));
    cols = Math.max(6, Math.floor((g.W - 8) / cell));
    rows = Math.max(6, Math.floor((g.H - TOP - 8) / cell));
    ox = Math.floor((g.W - cols * cell) / 2);
    oy = TOP + Math.floor((g.H - TOP - rows * cell) / 2);
    if (body) {
      for (var i = 0; i < body.length; i++) { body[i].x %= cols; body[i].y %= rows; }
      if (food) { food.x %= cols; food.y %= rows; }
      if (sp) { sp.x %= cols; sp.y %= rows; }
    }
    tailWas = null; gulp = null; gulpS = null;
  }
  function freeCell() {
    for (var n = 0; n < 500; n++) {
      var f = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
      if (body.some(function (b) { return b.x === f.x && b.y === f.y; })) continue;
      if (food && food.x === f.x && food.y === f.y) continue;
      if (sp && sp.x === f.x && sp.y === f.y) continue;
      return f;
    }
    return null;
  }
  function placeFood() {
    var f = freeCell();
    if (f) { f.ch = Kit.pick(FOODS); food = f; }
  }
  function placeSpecial() {
    var f = freeCell();
    if (!f) return;
    var k = Kit.pick(SPECIAL);
    if (k.ch === '✂️' && body.length < 7) k = SPECIAL[0];
    f.ch = k.ch; f.name = k.name; f.ttl = 7;
    sp = f;
  }
  function midX(o) { return ox + o.x * cell + cell / 2; }
  function midY(o) { return oy + o.y * cell + cell / 2; }
  function reset() {
    layout();
    var cx = Math.floor(cols / 2), cy = Math.floor(rows / 2);
    body = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
    dir = { x: 1, y: 0 }; queue = []; acc = 0; score = 0;
    food = null; sp = null; slow = 0; ghost = 0; clock = 0;
    Kit.clearFx();
    P.length = 0; tailWas = null; gulp = null; gulpS = null; wave = 99;
    placeFood();
  }
  function start() { reset(); st = 'play'; }
  function over() {
    st = 'over';
    var best = Kit.best('snake', score);
    Kit.shake();
    Kit.sound(200, 0.3, 'triangle');
    puff(midX(body[0]), midY(body[0]), 10, '#fff', 'star', 200); ring(midX(body[0]), midY(body[0]), '#fff');
    Kit.show({ emoji: '🐛', title: '앗, 꼬였다!', text: '점수 ' + score + '\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }

  function turn(x, y) {
    var last = queue.length ? queue[queue.length - 1] : dir;
    if (last.x === -x && last.y === -y) return;
    if (last.x === x && last.y === y) return;
    if (queue.length < 2) queue.push({ x: x, y: y });
  }
  var sx = 0, sy = 0, down = false;
  g.c.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sy = e.clientY; });
  g.c.addEventListener('pointermove', function (e) {
    if (!down || st !== 'play') return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1);
    sx = e.clientX; sy = e.clientY;
  });
  window.addEventListener('pointerup', function () { down = false; });
  window.addEventListener('pointercancel', function () { down = false; });
  window.addEventListener('keydown', function (e) {
    var m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (m && st === 'play') turn(m[0], m[1]);
  });

  function step() {
    if (queue.length) dir = queue.shift();
    var h = body[0];
    var n = { x: (h.x + dir.x + cols) % cols, y: (h.y + dir.y + rows) % rows };
    var eat = !!food && n.x === food.x && n.y === food.y;
    gulp = null; gulpS = null;
    tailWas = eat ? null : body[body.length - 1];
    if (!eat) body.pop();
    if (ghost <= 0 && body.some(function (b) { return b.x === n.x && b.y === n.y; })) { body.unshift(n); over(); return; }
    body.unshift(n);
    if (eat) {
      score++;
      gulp = { x: food.x, y: food.y, ch: food.ch }; wave = 0;
      puff(midX(n), midY(n), 7, FCOL[food.ch] || '#fff', 'dot', 150); puff(midX(n), midY(n), 3, '#fff7b0', 'star', 120);
      Kit.float(midX(n), midY(n) - cell * 0.7, '+1', '#3fae5a');
      Kit.sound(700 + Math.min(score, 40) * 10, 0.08, 'triangle');
      placeFood();
      if (!sp && Math.random() < 0.4) placeSpecial();
    }
    if (sp && n.x === sp.x && n.y === sp.y) {
      Kit.toast(sp.ch + ' ' + sp.name);
      Kit.tune([660, 880, 1100]);
      gulpS = { x: sp.x, y: sp.y, ch: sp.ch }; wave = 0;
      puff(midX(n), midY(n), 12, '#ffd84a', 'star', 220); ring(midX(n), midY(n), '#fff3a8');
      if (sp.ch === '⭐') score += 3;
      else if (sp.ch === '✂️') {
        for (var k = 0; k < 4 && body.length > 3; k++) { var tail = body.pop(); puff(midX(tail), midY(tail), 4, '#8ddc8a', 'dot', 130); puff(midX(tail), midY(tail), 2, '#fff', 'dust', 60); }
        tailWas = null;
      }
      else if (sp.ch === '❄️') slow = 6;
      else if (sp.ch === '👻') ghost = 6;
      sp = null;
    }
  }
  function interval() { return Math.max(0.09, 0.2 - score * 0.004) * (slow > 0 ? 1.7 : 1); }
  function update(dt) {
    acc += dt; clock += dt;
    if (slow > 0) slow -= dt;
    if (ghost > 0) ghost -= dt;
    if (sp) { sp.ttl -= dt; if (sp.ttl <= 0) sp = null; }
    var iv = Math.max(0.09, 0.2 - score * 0.004) * (slow > 0 ? 1.7 : 1);
    while (acc >= iv && st === 'play') { acc -= iv; step(); }
  }

  // ───────── 그리기 도구 ─────────
  function hash(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, PI * 2); }
  function paint(fill, stroke, lw) { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = lw || 2; ctx.strokeStyle = stroke; ctx.stroke(); } }
  function grad(x0, y0, x1, y1, a, b) { var q = ctx.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function starPath(x, y, R, r, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = rot + i * PI / n, q = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
  }
  // 튀는 조각: dust(먼지) · star(반짝) · dot(동그라미) · ring(퍼지는 고리). 80개까지만.
  function puff(x, y, n, col, kind, spd) {
    for (var i = 0; i < n; i++) {
      if (P.length >= 80) P.shift();
      var a = Math.random() * 6.28, v = (spd || 120) * (0.35 + Math.random() * 0.65);
      P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'dust' ? 10 : 50), life: 0, max: 0.35 + Math.random() * 0.3, r: 2.5 + Math.random() * 3.5, col: col, kind: kind, rot: Math.random() * 6 });
    }
  }
  function ring(x, y, col) { if (P.length >= 80) P.shift(); P.push({ x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.4, r: 8, col: col, kind: 'ring', rot: 0 }); }
  function drawP(dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.life += dt;
      if (p.life >= p.max) { P.splice(i, 1); continue; }
      var k = p.life / p.max;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'ring') {
        ctx.globalAlpha = 1 - k; ctx.lineWidth = 4 * (1 - k) + 1; ctx.strokeStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + k * cell * 1.3, 0, 7); ctx.stroke();
      } else if (p.kind === 'dust') {
        p.vx *= 0.92; p.vy *= 0.92;
        ctx.globalAlpha = (1 - k) * 0.6; ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k * 1.5), 0, 7); ctx.fill();
      } else {
        p.vy += 380 * dt;
        ctx.globalAlpha = 1 - k * k; ctx.fillStyle = p.col;
        if (p.kind === 'star') { starPath(p.x, p.y, p.r * 1.6 * (1 - k * 0.5), p.r * 0.6, 4, p.rot + k * 4); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ───────── 배경: 풀밭 판을 한 번 그려 두고 쓴다 ─────────
  function makeBoard() {
    var key = [g.W, g.H, cols, rows, cell].join(',');
    if (board && key === boardKey) return;
    boardKey = key;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    board = document.createElement('canvas'); board.width = Math.max(1, Math.round(g.W * d)); board.height = Math.max(1, Math.round(g.H * d));
    var b = board.getContext('2d'), x, y, i;
    b.scale(d, d);
    var q = b.createLinearGradient(0, 0, 0, g.H);
    q.addColorStop(0, '#bfeedd'); q.addColorStop(1, '#eafbd8');
    b.fillStyle = q; b.fillRect(0, 0, g.W, g.H);
    // 판 밖: 옅은 나뭇잎 무늬
    for (i = 0; i < 46; i++) {
      var lx = hash(i * 3.3) * g.W, ly = hash(i * 5.1) * g.H, ls = 8 + hash(i * 9.7) * 12;
      b.fillStyle = i % 3 ? 'rgba(130,205,150,.28)' : 'rgba(255,255,255,.4)';
      ell(b, lx, ly, ls, ls * 0.45, hash(i) * 3); b.fill();
    }
    var bw = cols * cell, bh = rows * cell;
    // 테두리(흙 둑)와 그림자
    b.fillStyle = 'rgba(60,110,70,.22)';
    b.beginPath(); rr(b, ox - 7, oy - 3, bw + 14, bh + 16, 16); b.fill();
    b.fillStyle = '#8fd27f'; b.strokeStyle = DG; b.lineWidth = 2.5;
    b.beginPath(); rr(b, ox - 7, oy - 7, bw + 14, bh + 14, 15); b.fill(); b.stroke();
    b.save();
    b.beginPath(); rr(b, ox, oy, bw, bh, 9); b.clip();
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
      b.fillStyle = (x + y) % 2 ? '#c8f2ae' : '#d8f8bf';
      b.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      var h = hash(x * 13.7 + y * 71.3), cx = ox + x * cell + cell / 2, cy = oy + y * cell + cell / 2;
      if (h < 0.09) { // 풀잎
        b.strokeStyle = 'rgba(110,190,110,.7)'; b.lineWidth = 2; b.lineCap = 'round';
        b.beginPath(); b.moveTo(cx - 3, cy + 4); b.lineTo(cx - 5, cy - 3); b.moveTo(cx, cy + 4); b.lineTo(cx, cy - 5); b.moveTo(cx + 3, cy + 4); b.lineTo(cx + 5, cy - 2); b.stroke();
      } else if (h < 0.13) { // 작은 꽃
        b.fillStyle = 'rgba(255,255,255,.85)';
        for (i = 0; i < 5; i++) { ell(b, cx + Math.cos(i * 1.257) * 3.2, cy + Math.sin(i * 1.257) * 3.2, 2.2, 2.2); b.fill(); }
        b.fillStyle = 'rgba(255,214,90,.9)'; ell(b, cx, cy, 2, 2); b.fill();
      } else if (h < 0.17) { // 조약돌
        b.fillStyle = 'rgba(160,200,150,.55)'; ell(b, cx + 2, cy + 1, 4, 2.8, 0.3); b.fill();
      }
    }
    // 판 안쪽 위·왼쪽에 옅은 그늘
    q = b.createLinearGradient(0, oy, 0, oy + 14); q.addColorStop(0, 'rgba(60,120,70,.2)'); q.addColorStop(1, 'rgba(60,120,70,0)');
    b.fillStyle = q; b.fillRect(ox, oy, bw, 14);
    b.restore();
    b.strokeStyle = 'rgba(47,122,74,.55)'; b.lineWidth = 2; b.beginPath(); rr(b, ox, oy, bw, bh, 9); b.stroke();
  }
  function rr(c, x, y, w, h, r) { if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  // 몸 마디 그림을 미리 만들어 둔다(마디가 많아도 가볍게).
  function makeSprites() {
    if (spr && sprKey === cell) return;
    sprKey = cell;
    var d = Math.min(window.devicePixelRatio || 1, 2), S = Math.ceil(cell * 1.3);
    function one(c1, c2, spot) {
      var c = document.createElement('canvas'); c.width = c.height = Math.round(S * d);
      var b = c.getContext('2d'); b.scale(d, d);
      var m = S / 2, r = cell * 0.46;
      b.fillStyle = 'rgba(50,100,60,.22)'; ell(b, m, m + r * 0.5, r * 0.95, r * 0.6); b.fill();
      var q = b.createRadialGradient(m - r * 0.3, m - r * 0.35, r * 0.1, m, m, r);
      q.addColorStop(0, c1); q.addColorStop(1, c2);
      ell(b, m, m, r - 1, r - 1); b.fillStyle = q; b.fill(); b.lineWidth = 2; b.strokeStyle = DG; b.stroke();
      if (spot) { b.fillStyle = spot; ell(b, m + r * 0.15, m + r * 0.2, r * 0.3, r * 0.24); b.fill(); }
      b.fillStyle = 'rgba(255,255,255,.7)'; ell(b, m - r * 0.32, m - r * 0.38, r * 0.2, r * 0.13, -0.6); b.fill();
      return c;
    }
    spr = { a: one('#a6ee6e', '#3fb45c'), b: one('#fff3a0', '#f5bf3a', 'rgba(255,255,255,.45)'), h: one('#8fe86e', '#2fa052'), S: S };
  }

  // ───────── 과일 ─────────
  function fruit(ch, x, y, r) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (ch === '🍎') {
      ctx.beginPath(); ctx.moveTo(x, y - r * 0.6);
      ctx.bezierCurveTo(x + r * 0.5, y - r * 1.05, x + r * 1.15, y - r * 0.5, x + r * 0.95, y + r * 0.2);
      ctx.bezierCurveTo(x + r * 0.8, y + r * 0.98, x + r * 0.2, y + r * 1.02, x, y + r * 0.84);
      ctx.bezierCurveTo(x - r * 0.2, y + r * 1.02, x - r * 0.8, y + r * 0.98, x - r * 0.95, y + r * 0.2);
      ctx.bezierCurveTo(x - r * 1.15, y - r * 0.5, x - r * 0.5, y - r * 1.05, x, y - r * 0.6); ctx.closePath();
      paint(grad(x, y - r, x, y + r, '#ff8f8f', '#e83a52'), '#8f2233', 2);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y - r * 0.6); ctx.lineTo(x + r * 0.12, y - r * 1.1); ctx.stroke();
      ell(ctx, x + r * 0.48, y - r * 0.98, r * 0.34, r * 0.17, -0.5); paint('#7fdc92', DG, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.65)'; ell(ctx, x - r * 0.45, y - r * 0.25, r * 0.16, r * 0.28, 0.5); ctx.fill();
    } else if (ch === '🍓') {
      ctx.beginPath(); ctx.moveTo(x - r * 0.92, y - r * 0.35);
      ctx.bezierCurveTo(x - r * 0.92, y - r * 1.0, x + r * 0.92, y - r * 1.0, x + r * 0.92, y - r * 0.35);
      ctx.bezierCurveTo(x + r * 0.85, y + r * 0.4, x + r * 0.3, y + r * 1.0, x, y + r * 1.05);
      ctx.bezierCurveTo(x - r * 0.3, y + r * 1.0, x - r * 0.85, y + r * 0.4, x - r * 0.92, y - r * 0.35); ctx.closePath();
      paint(grad(x, y - r, x, y + r, '#ff8aa2', '#ef3f6a'), '#932447', 2);
      ctx.fillStyle = '#fff3b0';
      var sd = [[-0.45, -0.1], [0, -0.2], [0.45, -0.1], [-0.25, 0.3], [0.25, 0.3], [0, 0.68]];
      for (var i = 0; i < sd.length; i++) { ell(ctx, x + sd[i][0] * r, y + sd[i][1] * r, r * 0.07, r * 0.11); ctx.fill(); }
      starPath(x, y - r * 0.78, r * 0.62, r * 0.24, 5, PI / 2); paint('#7fdc92', DG, 1.6);
    } else if (ch === '🍇') {
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x + r * 0.1, y - r * 1.1); ctx.stroke();
      ell(ctx, x + r * 0.5, y - r * 0.92, r * 0.36, r * 0.2, -0.4); paint('#7fdc92', DG, 1.6);
      var gp = [[-0.52, -0.32], [0.52, -0.32], [0, -0.4], [-0.27, 0.12], [0.27, 0.12], [0, 0.58]];
      for (var j = 0; j < gp.length; j++) {
        var gx = x + gp[j][0] * r, gy = y + gp[j][1] * r;
        ell(ctx, gx, gy, r * 0.37, r * 0.37); paint(grad(gx, gy - r * 0.4, gx, gy + r * 0.4, '#cfa8ff', '#9a68e0'), '#553392', 1.8);
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, gx - r * 0.12, gy - r * 0.13, r * 0.09, r * 0.07); ctx.fill();
      }
    } else if (ch === '🍊') {
      ell(ctx, x, y + r * 0.06, r * 0.95, r * 0.92); paint(grad(x, y - r, x, y + r, '#ffd06a', '#ff9526'), '#b05a16', 2);
      ctx.fillStyle = 'rgba(200,110,30,.45)';
      ell(ctx, x + r * 0.3, y + r * 0.35, r * 0.05, r * 0.05); ctx.fill(); ell(ctx, x - r * 0.1, y + r * 0.55, r * 0.05, r * 0.05); ctx.fill(); ell(ctx, x + r * 0.5, y - r * 0.05, r * 0.05, r * 0.05); ctx.fill();
      ell(ctx, x + r * 0.3, y - r * 0.9, r * 0.36, r * 0.18, -0.4); paint('#7fdc92', DG, 1.6);
      ctx.fillStyle = OUT; ell(ctx, x, y - r * 0.8, r * 0.09, r * 0.07); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.65)'; ell(ctx, x - r * 0.42, y - r * 0.3, r * 0.16, r * 0.26, 0.6); ctx.fill();
    } else { // 수박 조각
      var cy = y - r * 0.45, R = r * 1.12;
      ctx.beginPath(); ctx.arc(x, cy, R, 0, PI); ctx.closePath(); paint('#6fd088', DG, 2);
      ctx.beginPath(); ctx.arc(x, cy + 1, R * 0.84, 0, PI); ctx.closePath(); ctx.fillStyle = '#f4ffe6'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, cy + 1, R * 0.74, 0, PI); ctx.closePath(); ctx.fillStyle = grad(x, cy, x, cy + R, '#ff8c9c', '#f25570'); ctx.fill();
      ctx.fillStyle = '#4a2a35';
      ell(ctx, x - r * 0.38, cy + r * 0.26, r * 0.06, r * 0.1, 0.3); ctx.fill(); ell(ctx, x, cy + r * 0.42, r * 0.06, r * 0.1); ctx.fill(); ell(ctx, x + r * 0.38, cy + r * 0.26, r * 0.06, r * 0.1, -0.3); ctx.fill();
    }
  }
  // ───────── 아이템 ─────────
  function special(ch, x, y, r) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var i;
    if (ch === '⭐') {
      starPath(x, y, r, r * 0.5, 5, -PI / 2 + Math.sin(vt * 3) * 0.2); paint(grad(x, y - r, x, y + r, '#fff27a', '#ffb52e'), '#c9781a', 2);
      ctx.fillStyle = OUT; ell(ctx, x - r * 0.2, y + r * 0.02, 1.3, 1.8); ctx.fill(); ell(ctx, x + r * 0.2, y + r * 0.02, 1.3, 1.8); ctx.fill();
    } else if (ch === '✂️') {
      var op = 0.25 + Math.abs(Math.sin(vt * 5)) * 0.3;
      for (i = -1; i <= 1; i += 2) {
        ctx.save(); ctx.translate(x, y + r * 0.1); ctx.rotate(i * op);
        ctx.strokeStyle = NAVY; ctx.lineWidth = r * 0.3 + 3; ctx.beginPath(); ctx.moveTo(0, r * 0.2); ctx.lineTo(0, -r * 1.0); ctx.stroke();
        ctx.strokeStyle = '#e6ecf5'; ctx.lineWidth = r * 0.3; ctx.beginPath(); ctx.moveTo(0, r * 0.2); ctx.lineTo(0, -r * 1.0); ctx.stroke();
        ctx.strokeStyle = '#8f2f45'; ctx.lineWidth = r * 0.24 + 3; ell(ctx, i * -r * 0.18, r * 0.62, r * 0.28, r * 0.34); ctx.stroke();
        ctx.strokeStyle = '#ff7b8f'; ctx.lineWidth = r * 0.24; ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = NAVY; ell(ctx, x, y + r * 0.1, r * 0.1, r * 0.1); ctx.fill();
    } else if (ch === '❄️') {
      for (var pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? '#eaf8ff' : '#3f78c4'; ctx.lineWidth = pass ? r * 0.2 : r * 0.2 + 3.5;
        ctx.save(); ctx.translate(x, y); ctx.rotate(vt * 0.8);
        ctx.beginPath();
        for (i = 0; i < 6; i++) {
          ctx.rotate(PI / 3);
          ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.moveTo(-r * 0.28, -r * 0.82); ctx.lineTo(0, -r * 0.58); ctx.lineTo(r * 0.28, -r * 0.82);
        }
        ctx.stroke(); ctx.restore();
      }
    } else { // 유령
      var w = r * 0.82, by = y + r * 0.85;
      ctx.beginPath(); ctx.arc(x, y - r * 0.15, w, PI, 0);
      ctx.lineTo(x + w, by); ctx.quadraticCurveTo(x + w * 0.66, by - r * 0.3, x + w * 0.33, by);
      ctx.quadraticCurveTo(x, by - r * 0.3, x - w * 0.33, by); ctx.quadraticCurveTo(x - w * 0.66, by - r * 0.3, x - w, by); ctx.closePath();
      paint(grad(x, y - r, x, y + r, '#ffffff', '#e3e6ff'), NAVY, 2);
      ctx.fillStyle = NAVY; ell(ctx, x - w * 0.36, y - r * 0.2, r * 0.11, r * 0.16); ctx.fill(); ell(ctx, x + w * 0.36, y - r * 0.2, r * 0.11, r * 0.16); ctx.fill();
      ell(ctx, x, y + r * 0.18, r * 0.1, r * 0.12); ctx.fill();
      ctx.fillStyle = 'rgba(255,140,170,.55)'; ell(ctx, x - w * 0.62, y + r * 0.05, r * 0.12, r * 0.08); ctx.fill(); ell(ctx, x + w * 0.62, y + r * 0.05, r * 0.12, r * 0.08); ctx.fill();
    }
  }

  // 마디 i 가 지금 그려질 자리. 직전 칸에서 지금 칸으로 f(0~1)만큼 온 곳. 벽을 넘을 때는 d2 에 반대편 짝을 준다.
  function segAt(i, f, out) {
    var b = body[i], a = body[i + 1] || tailWas || b;
    var dx = b.x - a.x, dy = b.y - a.y, wrap = false;
    if (dx > 1) { dx = -1; wrap = true; } else if (dx < -1) { dx = 1; wrap = true; }
    if (dy > 1) { dy = -1; wrap = true; } else if (dy < -1) { dy = 1; wrap = true; }
    out.x = midX(b) - dx * (1 - f) * cell; out.y = midY(b) - dy * (1 - f) * cell;
    out.dx = dx; out.dy = dy; out.wrap = wrap;
    if (wrap) { out.x2 = midX(a) + dx * f * cell; out.y2 = midY(a) + dy * f * cell; }
  }
  function head(x, y, dx, dy, r, gulping) {
    if (!dx && !dy) { dx = dir.x; dy = dir.y; }
    var a = Math.atan2(dy, dx);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.lineCap = 'round';
    // 더듬이
    var wag = Math.sin(vt * 7) * 0.12;
    for (var s = -1; s <= 1; s += 2) {
      var ax = r * 0.5 + r * 0.55 * Math.cos(wag), ay = s * (r * 0.75 + r * 0.25 * Math.sin(wag * s + 0.3));
      ctx.strokeStyle = DG; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(r * 0.1, s * r * 0.45); ctx.quadraticCurveTo(r * 0.2, ay, ax, ay); ctx.stroke();
      ell(ctx, ax, ay, r * 0.17, r * 0.17); paint('#ffd84a', '#c9781a', 1.6);
    }
    ctx.rotate(-a);
    ctx.drawImage(spr.h, -spr.S / 2 * (r / (cell * 0.46)), -spr.S / 2 * (r / (cell * 0.46)), spr.S * (r / (cell * 0.46)), spr.S * (r / (cell * 0.46)));
    ctx.rotate(a);
    // 볼
    ctx.fillStyle = 'rgba(255,130,160,.55)'; ell(ctx, r * 0.05, -r * 0.72, r * 0.16, r * 0.12); ctx.fill(); ell(ctx, r * 0.05, r * 0.72, r * 0.16, r * 0.12); ctx.fill();
    // 눈
    if (st === 'over') {
      ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.moveTo(r * 0.15, s * r * 0.4 - r * 0.14); ctx.lineTo(r * 0.45, s * r * 0.4 + r * 0.14); ctx.moveTo(r * 0.45, s * r * 0.4 - r * 0.14); ctx.lineTo(r * 0.15, s * r * 0.4 + r * 0.14); ctx.stroke(); }
    } else if ((vt % 3.1) < 0.12) {
      ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.moveTo(r * 0.3, s * r * 0.4 - r * 0.16); ctx.lineTo(r * 0.3, s * r * 0.4 + r * 0.16); ctx.stroke(); }
    } else {
      for (s = -1; s <= 1; s += 2) {
        ell(ctx, r * 0.28, s * r * 0.4, r * 0.25, r * 0.27); paint('#fff', DG, 1.4);
        ctx.fillStyle = '#3b2a3a'; ell(ctx, r * 0.4, s * r * 0.4, r * 0.13, r * 0.14); ctx.fill();
        ctx.fillStyle = '#fff'; ell(ctx, r * 0.44, s * r * 0.4 - r * 0.05, r * 0.05, r * 0.05); ctx.fill();
      }
    }
    // 입
    if (gulping) { ell(ctx, r * 0.78, 0, r * 0.14, r * 0.18); paint('#b5304a', OUT, 1.4); }
    else { ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(r * 0.62, 0, r * 0.18, -0.4 * PI, 0.4 * PI); ctx.stroke(); }
    ctx.restore();
  }

  var tmp = {};
  function draw(dt) {
    var i, f = 1;
    vt += dt;
    if (st === 'play') { f = Math.min(1, acc / interval()); wave += dt * 16; }
    makeBoard(); makeSprites();
    ctx.clearRect(0, 0, g.W, g.H);
    ctx.drawImage(board, 0, 0, g.W, g.H);
    var bw = cols * cell, bh = rows * cell;
    // 얼음: 판에 푸른 기운
    if (slow > 0) { ctx.fillStyle = 'rgba(150,210,255,' + (0.16 * Math.min(1, slow)) + ')'; ctx.beginPath(); rr(ctx, ox, oy, bw, bh, 9); ctx.fill(); }
    // 떠다니는 꽃가루(쉬는 동안에도 움직인다)
    if (motes.length < 10) motes.push({ x: Math.random() * g.W, y: Math.random() * g.H, s: 1.5 + Math.random() * 2, p: Math.random() * 6 });
    for (i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.x += (12 + m.s * 4) * dt; m.y += Math.sin(vt * 1.3 + m.p) * 8 * dt - 4 * dt;
      if (m.x > g.W + 10) { m.x = -10; m.y = Math.random() * g.H; }
      if (m.y < -10) m.y = g.H + 10;
      ctx.fillStyle = slow > 0 ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.75)';
      if (slow > 0) { starPath(m.x, m.y, m.s * 2, m.s * 0.6, 6, vt + m.p); ctx.fill(); } else { ell(ctx, m.x, m.y, m.s, m.s); ctx.fill(); }
    }
    // 과일
    if (food) {
      var fx = midX(food), fy = midY(food), bob = Math.sin(vt * 4) * cell * 0.05;
      ctx.fillStyle = 'rgba(50,100,60,.25)'; ell(ctx, fx, fy + cell * 0.4, cell * 0.3 - bob * 0.5, cell * 0.09); ctx.fill();
      fruit(food.ch, fx, fy - cell * 0.03 + bob, cell * 0.36);
      var tw = (vt * 0.9) % 1;
      ctx.fillStyle = 'rgba(255,255,255,' + (1 - tw) + ')'; starPath(fx + cell * 0.34, fy - cell * 0.34, 2 + tw * 5, 1 + tw * 1.5, 4, vt); ctx.fill();
    }
    // 아이템: 남은 시간이 고리로 줄어든다
    if (sp && (sp.ttl > 2 || Math.floor(clock * 8) % 2)) {
      var px = midX(sp), py = midY(sp), pr = cell * 0.5 + Math.sin(clock * 8) * 2;
      var q = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 1, px, py, pr);
      q.addColorStop(0, '#fffbe0'); q.addColorStop(1, 'rgba(255,224,110,.9)');
      ell(ctx, px, py, pr, pr); paint(q, '#fff', 2.5);
      ctx.strokeStyle = '#ff8fb1'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(px, py, pr + 3, -PI / 2, -PI / 2 + PI * 2 * Math.max(0, sp.ttl / 7)); ctx.stroke();
      special(sp.ch, px, py, cell * 0.3);
    }
    // 방금 먹은 것: 입으로 빨려 들어가며 작아진다
    if (gulp && f < 1) { ctx.save(); ctx.translate(midX(gulp), midY(gulp)); ctx.scale(1 - f, 1 - f); fruit(gulp.ch, 0, 0, cell * 0.36); ctx.restore(); }
    if (gulpS && f < 1) { ctx.save(); ctx.translate(midX(gulpS), midY(gulpS)); ctx.scale(1 - f, 1 - f); special(gulpS.ch, 0, 0, cell * 0.3); ctx.restore(); }
    // 애벌레 (판 밖으로 삐져나가지 않게 잘라 그린다)
    ctx.save();
    ctx.beginPath(); ctx.rect(ox - 5, oy - 5, bw + 10, bh + 10); ctx.clip();
    if (ghost > 0) ctx.globalAlpha = ghost < 1.5 && Math.floor(vt * 8) % 2 ? 0.8 : 0.5;
    var R0 = cell * 0.46, n = body.length;
    for (i = n - 1; i >= 0; i--) {
      segAt(i, f, tmp);
      var k = i === n - 1 && n > 3 ? 0.74 : i === n - 2 && n > 4 ? 0.88 : 1;
      k *= 1 + 0.28 * Math.max(0, 1 - Math.abs(i - wave) * 0.7);
      // 옆으로 살랑살랑(꿈틀)
      var wob = Math.sin(vt * 7 - i * 0.9) * cell * 0.045 * (i === 0 ? 0 : 1);
      var wx = tmp.dx ? 0 : wob, wy = tmp.dx ? wob : 0;
      if (i === 0) {
        var open = !!(gulp || gulpS) || (food && Math.abs(food.x - body[0].x) + Math.abs(food.y - body[0].y) <= 1);
        head(tmp.x, tmp.y, tmp.dx, tmp.dy, R0 * 1.08 * k, open);
        if (tmp.wrap) head(tmp.x2, tmp.y2, tmp.dx, tmp.dy, R0 * 1.08 * k, open);
      } else {
        var im = i % 2 ? spr.a : spr.b, S = spr.S * k;
        ctx.drawImage(im, tmp.x + wx - S / 2, tmp.y + wy - S / 2, S, S);
        if (tmp.wrap) ctx.drawImage(im, tmp.x2 + wx - S / 2, tmp.y2 + wy - S / 2, S, S);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (st === 'over') { // 머리 위를 도는 별
      for (i = 0; i < 3; i++) {
        var a = vt * 4 + i * 2.09;
        ctx.fillStyle = '#ffd84a'; starPath(midX(body[0]) + Math.cos(a) * cell * 0.55, midY(body[0]) - cell * 0.6 + Math.sin(a) * cell * 0.16, 5, 2, 5, a); ctx.fill();
      }
    }
    drawP(dt);
    Kit.fx(ctx, dt);
    Kit.hud('🍎 ' + score + (slow > 0 ? ' ❄️' : '') + (ghost > 0 ? ' 👻' : ''));
  }

  g.onresize = layout;
  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐛', title: '애벌레 키우기', text: '가고 싶은 쪽으로 화면을 쓸어요.\n과일을 먹으면 길어져요. 몸에 닿으면 끝!\n잠깐 나오는 아이템도 먹어 봐요.\n⭐ +3점 · ✂️ 꼬리 싹둑 · ❄️ 천천히 · 👻 몸 통과', button: '시작', onStart: start });
})();
