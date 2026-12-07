// 하늘 점프: 개구리가 발판을 밟을 때마다 저절로 뛰어오른다. 손가락을 댄 쪽으로 좌우로 움직여 더 높이 올라간다.
// 발판: 보통 · 움직이는 것 · 한 번 밟으면 부서지는 것 · 통통 용수철.  아이템: 🚀 로켓 · 🫧 방울(한 번 떨어져도 살려 줌) · ⭐ 별(+점수)
// 먹구름(⛈️)에 닿으면 떨어진다(방울이 있으면 막아 줌).
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var st = 'ready', p, plats, things, camY, top, score, stars, bubble, rocket, lastY, tx, keyDir, clock;
  var GRAV = 1500, JUMP = 720, SPRING = 1150;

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
    if (rocket > 0) { rocket -= dt; p.vy = 900; Kit.burst(p.x, sy(p.y) + 26, '🔥', 1); }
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
        if (pl.kind === 'b') { pl.gone = true; Kit.burst(pl.x + pl.w / 2, sy(pl.y), '🍂', 5); }
      }
    }
    for (i = things.length - 1; i >= 0; i--) {
      var t = things[i];
      if (t.vx) { t.x += t.vx * dt; if (t.x < L + 30 || t.x > R - 30) t.vx *= -1; }
      if (Math.hypot(t.x - p.x, t.y - (p.y + 4)) > 32) continue;
      if (t.kind === 'cloud') {
        if (rocket > 0) continue;
        things.splice(i, 1);
        if (bubble) { bubble = false; p.vy = JUMP; Kit.toast('🫧 방울이 막았어요!'); Kit.sound(400, 0.15, 'square'); }
        else { Kit.shake(); p.vy = -300; Kit.sound(160, 0.25, 'square'); }
        continue;
      }
      things.splice(i, 1);
      if (t.kind === 'star') { stars++; Kit.float(p.x, sy(p.y) - 30, '+10', '#f0a000'); Kit.sound(1000, 0.06, 'triangle'); }
      if (t.kind === 'rocket') { rocket = 2.4; Kit.toast('🚀 슈웅!'); Kit.tune([500, 700, 900, 1200]); }
      if (t.kind === 'bubble') { bubble = true; Kit.toast('🫧 방울 보호막'); Kit.tune([700, 900]); }
    }
    if (p.y - camY > g.H * 0.45) camY = p.y - g.H * 0.45;
    score = Math.max(score, Math.floor(p.y / 10));
    fill();
    while (plats.length && plats[0].y < camY - 140) plats.shift();
    things = things.filter(function (t) { return t.y > camY - 140; });
    if (p.y < camY - 110) {
      if (bubble) { bubble = false; p.y = camY - 100; p.vy = SPRING * 1.15; Kit.toast('🫧 방울이 받아 줬어요!'); Kit.tune([400, 700, 1000]); }
      else over();
    }
  }

  function draw(dt) {
    ctx.clearRect(0, 0, g.W, g.H);
    var L = left(), i;
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(L, 0, colW(), g.H);
    ctx.fillStyle = '#000';
    for (i = 0; i < 5; i++) Kit.emoji(ctx, '☁️', L + ((i * 137) % colW()), ((i * 211 + camY * 0.15) % (g.H + 120)) - 60, 40 + (i % 3) * 16);
    for (i = 0; i < plats.length; i++) {
      var pl = plats[i];
      if (pl.gone) continue;
      var y = sy(pl.y);
      if (y < -30 || y > g.H + 30) continue;
      ctx.fillStyle = pl.kind === 'b' ? '#d9a066' : pl.kind === 'm' ? '#7cc8ff' : '#6fcf7a';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(pl.x, y, pl.w, 14, 7); else ctx.rect(pl.x, y, pl.w, 14);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(pl.x + 6, y + 2, pl.w - 12, 3);
      if (pl.kind === 'b') { ctx.strokeStyle = '#a8703a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pl.x + pl.w * 0.45, y); ctx.lineTo(pl.x + pl.w * 0.55, y + 14); ctx.stroke(); }
      if (pl.spring) {
        if (pl.squash) pl.squash = Math.max(0, pl.squash - dt);
        ctx.fillStyle = '#000';
        Kit.emoji(ctx, '🍄', pl.x + pl.w / 2, y - 9 + (pl.squash ? 5 : 0), 24);
      }
    }
    ctx.fillStyle = '#000';
    for (i = 0; i < things.length; i++) {
      var t = things[i], ty = sy(t.y);
      if (ty < -40 || ty > g.H + 40) continue;
      Kit.emoji(ctx, t.ch, t.x, ty + (t.kind === 'cloud' ? 0 : Math.sin(clock * 5 + i) * 3), t.kind === 'cloud' ? 44 : 28);
    }
    var py = sy(p.y) - 2;
    if (bubble) {
      ctx.beginPath(); ctx.arc(p.x, py, 32, 0, 7);
      ctx.fillStyle = 'rgba(150,220,255,.3)'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#9adfff'; ctx.stroke();
      ctx.fillStyle = '#000';
    }
    Kit.emoji(ctx, rocket > 0 ? '🚀' : '🐸', p.x, py, rocket > 0 ? 50 : 44);
    Kit.fx(ctx, dt);
    Kit.hud('⛰️ ' + score + '   ⭐ ' + stars + (bubble ? '  🫧' : '') + (rocket > 0 ? '  🚀' : ''));
  }

  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐸', title: '하늘 점프', text: '발판을 밟으면 저절로 뛰어요.\n손가락을 댄 쪽으로 움직여요.\n🚀 로켓 · 🫧 방울 보호막 · ⭐ 별\n⛈️ 먹구름은 피해요!', button: '시작', onStart: start });
})();
