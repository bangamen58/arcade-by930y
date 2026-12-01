// 토끼 달리기: 화면을 누르면 점프(공중에서 한 번 더 가능). 장애물을 넘고 별을 모은다.
// 아이템: 🛡️ 한 번 막아 줌 · 🧲 별을 끌어당김 · 🥕 잠깐 무적 돌진.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var OBST = ['🌵', '🪨', '🍄', '🌷'];
  var st = 'ready', y, vy, jumps, obs, picks, t, spawn, pickIn, itemIn, clouds, bonus, shield, magnet, dash;

  function ground() { return Math.round(g.H * 0.78); }
  function reset() {
    y = 0; vy = 0; jumps = 0; obs = []; picks = []; t = 0; spawn = 1.2; pickIn = 0.8; itemIn = 7;
    bonus = 0; shield = false; magnet = 0; dash = 0;
    clouds = [];
    for (var i = 0; i < 4; i++) clouds.push({ x: Kit.rand(0, g.W), y: Kit.rand(40, g.H * 0.45), s: Kit.rand(40, 80) });
    Kit.clearFx();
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
  });

  function update(dt) {
    t += dt;
    if (magnet > 0) magnet -= dt;
    if (dash > 0) dash -= dt;
    var speed = Math.min(620, 250 + t * 9) * (dash > 0 ? 1.6 : 1);
    var G = ground(), px = Math.max(60, g.W * 0.2);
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
        if (dash > 0) { obs.splice(i, 1); bonus += 3; Kit.burst(o.x, G - o.h, '💥', 5); Kit.float(o.x, G - o.h - 30, '+3'); Kit.sound(300, 0.08, 'square'); continue; }
        if (shield) { shield = false; obs.splice(i, 1); Kit.burst(o.x, G - o.h, '🛡️', 5); Kit.toast('🛡️ 막았다!'); Kit.shake(); Kit.sound(400, 0.15, 'square'); continue; }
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
        if (p.kind === 'star') { bonus += 5; Kit.float(px + 20, G - cy - 30, '+5', '#f0a000'); Kit.sound(1000 + Math.random() * 200, 0.06, 'triangle'); }
        else {
          Kit.tune([660, 880, 1100]);
          if (p.kind === 'shield') { shield = true; Kit.toast('🛡️ 방패!'); }
          if (p.kind === 'magnet') { magnet = 7; Kit.toast('🧲 별 자석!'); }
          if (p.kind === 'dash') { dash = 4; Kit.toast('🥕 무적 돌진!'); }
        }
      }
    }
    for (i = 0; i < clouds.length; i++) {
      clouds[i].x -= speed * 0.15 * dt;
      if (clouds[i].x < -60) { clouds[i].x = g.W + 60; clouds[i].y = Kit.rand(40, g.H * 0.45); }
    }
  }

  function draw(dt) {
    var G = ground(), px = Math.max(60, g.W * 0.2), i;
    ctx.clearRect(0, 0, g.W, g.H);
    ctx.fillStyle = '#000';
    for (i = 0; i < clouds.length; i++) Kit.emoji(ctx, '☁️', clouds[i].x, clouds[i].y, clouds[i].s);
    ctx.fillStyle = '#a5e3a0'; ctx.fillRect(0, G, g.W, g.H - G);
    ctx.fillStyle = '#7fcf86'; ctx.fillRect(0, G, g.W, 6);
    ctx.fillStyle = '#000';
    for (i = 0; i < obs.length; i++) Kit.emoji(ctx, obs[i].ch, obs[i].x, G - obs[i].h + 2, obs[i].s);
    for (i = 0; i < picks.length; i++) {
      var p = picks[i];
      if (p.kind !== 'star') {
        ctx.beginPath(); ctx.arc(p.x, G - p.h, 24 + Math.sin(t * 8) * 3, 0, 7);
        ctx.fillStyle = 'rgba(255,240,150,.85)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.fillStyle = '#000';
      }
      Kit.emoji(ctx, p.ch, p.x, G - p.h, p.kind === 'star' ? 26 : 30);
    }
    var ry = G - 22 - y;
    if (dash > 0) { Kit.emoji(ctx, '💨', px - 44, ry + 4, 34); }
    if (shield) {
      ctx.beginPath(); ctx.arc(px, ry, 34, 0, 7);
      ctx.fillStyle = 'rgba(120,200,255,.3)'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#7cc8ff'; ctx.stroke();
      ctx.fillStyle = '#000';
    }
    Kit.emoji(ctx, '🐰', px, ry, dash > 0 ? 58 : 46);
    Kit.fx(ctx, dt);
    Kit.hud('🏃 ' + total() + (shield ? ' 🛡️' : '') + (magnet > 0 ? ' 🧲' : '') + (dash > 0 ? ' 🥕' : ''));
  }

  g.onresize = function () { if (clouds) for (var i = 0; i < clouds.length; i++) clouds[i].x = Math.min(clouds[i].x, g.W + 60); };
  reset();
  Kit.loop(function (dt) { if (st === 'play') update(dt); draw(dt); });
  Kit.show({ emoji: '🐰', title: '토끼 달리기', text: '누르면 점프! 공중에서 한 번 더.\n⭐ 별을 모으면 +5점.\n🛡️ 방패 · 🧲 별 자석 · 🥕 무적 돌진\n🐦 새는 뛰지 말고 밑으로!', button: '시작', onStart: start });
})();
