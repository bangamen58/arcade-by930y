// 애벌레 키우기: 화면을 쓸어 방향을 바꾼다. 벽은 반대편으로 이어지고, 자기 몸에 닿으면 끝.
// 가끔 잠깐 나타나는 아이템: ⭐ +3점 · ✂️ 꼬리 자르기 · ❄️ 천천히 · 👻 몸 통과.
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
    placeFood();
  }
  function start() { reset(); st = 'play'; }
  function over() {
    st = 'over';
    var best = Kit.best('snake', score);
    Kit.shake();
    Kit.sound(200, 0.3, 'triangle');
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
    if (!eat) body.pop();
    if (ghost <= 0 && body.some(function (b) { return b.x === n.x && b.y === n.y; })) { body.unshift(n); over(); return; }
    body.unshift(n);
    if (eat) {
      score++;
      Kit.burst(midX(n), midY(n), '✨', 4);
      Kit.sound(700 + Math.min(score, 40) * 10, 0.08, 'triangle');
      placeFood();
      if (!sp && Math.random() < 0.4) placeSpecial();
    }
    if (sp && n.x === sp.x && n.y === sp.y) {
      Kit.toast(sp.ch + ' ' + sp.name);
      Kit.tune([660, 880, 1100]);
      Kit.burst(midX(n), midY(n), '🌟', 8);
      if (sp.ch === '⭐') score += 3;
      else if (sp.ch === '✂️') { for (var k = 0; k < 4 && body.length > 3; k++) { var tail = body.pop(); Kit.burst(midX(tail), midY(tail), '🍃', 2); } }
      else if (sp.ch === '❄️') slow = 6;
      else if (sp.ch === '👻') ghost = 6;
      sp = null;
    }
  }
  function update(dt) {
    acc += dt; clock += dt;
    if (slow > 0) slow -= dt;
    if (ghost > 0) ghost -= dt;
    if (sp) { sp.ttl -= dt; if (sp.ttl <= 0) sp = null; }
    var iv = Math.max(0.09, 0.2 - score * 0.004) * (slow > 0 ? 1.7 : 1);
    while (acc >= iv && st === 'play') { acc -= iv; step(); }
  }

  function draw(dt) {
    ctx.clearRect(0, 0, g.W, g.H);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ox - 4, oy - 4, cols * cell + 8, rows * cell + 8, 12); else ctx.rect(ox - 4, oy - 4, cols * cell + 8, rows * cell + 8);
    ctx.fill();
    ctx.fillStyle = '#000';
    if (food) Kit.emoji(ctx, food.ch, ox + food.x * cell + cell / 2, oy + food.y * cell + cell / 2 + 1, cell * 0.8);
    if (sp && (sp.ttl > 2 || Math.floor(clock * 8) % 2)) {
      ctx.beginPath(); ctx.arc(midX(sp), midY(sp), cell * 0.5 + Math.sin(clock * 8) * 2, 0, 7);
      ctx.fillStyle = 'rgba(255,230,120,.85)'; ctx.fill();
      ctx.fillStyle = '#000';
      Kit.emoji(ctx, sp.ch, midX(sp), midY(sp) + 1, cell * 0.7);
    }
    if (ghost > 0) ctx.globalAlpha = 0.5;
    for (var i = body.length - 1; i >= 0; i--) {
      var b = body[i], cx = ox + b.x * cell + cell / 2, cy = oy + b.y * cell + cell / 2;
      ctx.beginPath(); ctx.arc(cx, cy, cell * 0.46, 0, 7);
      ctx.fillStyle = i === 0 ? '#5fbf6a' : (i % 2 ? '#8ddc8a' : '#a8e89f');
      ctx.fill();
      if (i === 0) {
        var ex = dir.y * cell * 0.18, ey = dir.x * cell * 0.18, fx = dir.x * cell * 0.14, fy = dir.y * cell * 0.14;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(cx + fx + ex, cy + fy + ey, cell * 0.13, 0, 7); ctx.arc(cx + fx - ex, cy + fy - ey, cell * 0.13, 0, 7); ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath(); ctx.arc(cx + fx * 1.4 + ex, cy + fy * 1.4 + ey, cell * 0.06, 0, 7); ctx.arc(cx + fx * 1.4 - ex, cy + fy * 1.4 - ey, cell * 0.06, 0, 7); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    Kit.fx(ctx, dt);
    Kit.hud('🍎 ' + score + (slow > 0 ? ' ❄️' : '') + (ghost > 0 ? ' 👻' : ''));
  }

  g.onresize = layout;
  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐛', title: '애벌레 키우기', text: '가고 싶은 쪽으로 화면을 쓸어요.\n과일을 먹으면 길어져요. 몸에 닿으면 끝!\n잠깐 나오는 아이템도 먹어 봐요.\n⭐ +3점 · ✂️ 꼬리 싹둑 · ❄️ 천천히 · 👻 몸 통과', button: '시작', onStart: start });
})();
