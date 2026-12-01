// 풍선 톡톡: 40초 동안 올라오는 풍선을 눌러 터뜨린다. 별은 3점.
// 쉬지 않고 터뜨리면 콤보로 점수가 곱해진다. 아이템(⏰❄️🌈)은 누르면 발동, 벌(🐝)은 누르면 감점.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var TIME = 40;
  var st = 'ready', items, score, left, spawn, combo, comboT, slow, clock;

  function reset() { items = []; score = 0; left = TIME; spawn = 0; combo = 0; comboT = 0; slow = 0; clock = 0; Kit.clearFx(); }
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
      Kit.shake(); Kit.sound(160, 0.25, 'square');
      return;
    }
    if (hit.kind === 'time') { left += 5; Kit.toast('⏰ +5초'); Kit.tune([660, 880, 1100]); Kit.burst(hit.x, hit.y, '⏰', 5); return; }
    if (hit.kind === 'ice') { slow = 5; Kit.toast('❄️ 천천히~'); Kit.tune([900, 700, 500]); Kit.burst(hit.x, hit.y, '❄️', 6); return; }
    if (hit.kind === 'rainbow') {
      var n = 0;
      for (i = items.length - 1; i >= 0; i--) {
        if (items[i].kind !== 'pop') continue;
        Kit.burst(items[i].x, items[i].y, '🎉', 3);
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

  function draw(dt) {
    ctx.clearRect(0, 0, g.W, g.H);
    if (slow > 0) { ctx.fillStyle = 'rgba(170,220,255,.35)'; ctx.fillRect(0, 0, g.W, g.H); }
    ctx.fillStyle = '#000';
    Kit.emoji(ctx, '☁️', g.W * 0.2, g.H * 0.2, 60);
    Kit.emoji(ctx, '☁️', g.W * 0.75, g.H * 0.35, 80);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.kind !== 'pop' && it.kind !== 'bee') {
        ctx.beginPath(); ctx.arc(it.x, it.y, it.s * 0.62 + Math.sin(clock * 8) * 3, 0, 7);
        ctx.fillStyle = 'rgba(255,240,150,.8)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.fillStyle = '#000';
      }
      Kit.emoji(ctx, it.ch, it.x, it.y, it.s);
    }
    Kit.fx(ctx, dt);
    var m = mult();
    Kit.hud('🎈 ' + score + '  ⏰ ' + Math.ceil(left) + (m > 1 ? '  🔥×' + m : '') + (slow > 0 ? ' ❄️' : ''));
  }

  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🎈', title: '풍선 톡톡', text: TIME + '초 동안 풍선을 터뜨려요. 별은 3점!\n쉬지 않고 터뜨리면 콤보 점수.\n⏰ 시간 더 · ❄️ 천천히 · 🌈 한꺼번에\n🐝 벌은 누르면 안 돼요!', button: '시작', onStart: start });
})();
