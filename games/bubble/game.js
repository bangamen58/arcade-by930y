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

  function reset() {
    px = g.W / 2; bubbles = []; drops = [];
    score = 0; lives = 3; t = 0; fire = 0; spawn = 0.5; itemIn = 6;
    combo = 0; tri = 0; fast = 0;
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
    if (d.item.ch === '🔱') tri = 8;
    else if (d.item.ch === '⚡') fast = 8;
    else if (d.item.ch === '💗') lives = Math.min(5, lives + 1);
    else if (d.item.ch === '💣') {
      for (var i = drops.length - 1; i >= 0; i--) {
        if (drops[i].item) continue;
        Kit.burst(drops[i].x, drops[i].y, '✨', 4);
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
        if (m > 1) Kit.float(d.x, d.y - 24, '+' + m);
        if (combo % 5 === 0 && combo <= 20) { Kit.toast('🔥 콤보 ×' + m); Kit.tune([700, 900]); }
        Kit.sound(520 + Math.min(combo, 20) * 25, 0.08, 'triangle');
      } else if (d.y > g.H - 64) {
        drops.splice(i, 1);
        if (d.item) continue;
        lives--; combo = 0;
        Kit.shake();
        Kit.sound(180, 0.15, 'square');
        if (lives <= 0) { over(); return; }
      }
    }
  }

  function draw(dt) {
    ctx.clearRect(0, 0, g.W, g.H);
    ctx.fillStyle = '#b8ecc0';
    ctx.fillRect(0, g.H - 50, g.W, 50);
    var i;
    for (i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, 7);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = fast > 0 ? '#ffb300' : '#7cc8ff'; ctx.stroke();
    }
    for (i = 0; i < drops.length; i++) {
      var d = drops[i];
      if (d.item) {
        ctx.beginPath(); ctx.arc(d.x, d.y, 27 + Math.sin(t * 8) * 3, 0, 7);
        ctx.fillStyle = 'rgba(255,230,120,.75)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      }
      ctx.fillStyle = '#000';
      Kit.emoji(ctx, d.ch, d.x, d.y, d.item ? 32 : 36);
    }
    ctx.fillStyle = '#000';
    Kit.emoji(ctx, '🐱', px, g.H - 70, 52);
    Kit.fx(ctx, dt);
    var m = mult();
    Kit.hud('⭐ ' + score + '  ' + '💗'.repeat(Math.max(0, lives)) + (m > 1 ? '  🔥×' + m : '') + (tri > 0 ? ' 🔱' : '') + (fast > 0 ? ' ⚡' : ''));
  }

  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐱', title: '방울 슈팅', text: '고양이를 좌우로 움직여 간식을 맞혀요.\n연속으로 맞히면 콤보 점수!\n빛나는 아이템 🔱⚡💣💗 도 맞혀 봐요.\n3개 놓치면 끝!', button: '시작', onStart: start });
})();
