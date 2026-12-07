// 사탕 합치기: 위에서 사탕을 떨어뜨린다. 같은 사탕 둘이 닿으면 합쳐져 한 단계 큰 사탕이 된다.
// 사탕이 위쪽 선을 넘은 채로 오래 있으면 끝. 아이템: 🔨 사탕 하나 없애기 · 🌀 통 흔들기. 500점마다 🔨 하나 더.
(function () {
  var g = Kit.canvas(), ctx = g.ctx;
  var KINDS = ['🍬', '🍭', '🍪', '🧁', '🍩', '🍰', '🍮', '🍫', '🎂', '🍯', '🌟'];
  var SIZE = [0.060, 0.078, 0.098, 0.120, 0.145, 0.172, 0.200, 0.232, 0.266, 0.300, 0.340]; // 통 너비에 대한 반지름 비율
  var st = 'ready', box, bodies, score, aimX, nextLv, curLv, cool, overT, hammer, nextGift, clock;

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
  });

  function clampAim(x, lv) { var r = rad(lv); return Math.max(box.x + r, Math.min(box.x + box.w - r, x)); }
  function drop() {
    if (st !== 'play' || cool > 0) return;
    var r = rad(curLv), x = clampAim(aimX, curLv) + Kit.rand(-0.3, 0.3), y = box.y + r;
    bodies.push({ x: x, y: y, px: x, py: y, lv: curLv, r: r, age: 0 });
    curLv = nextLv; nextLv = pickLv(); cool = 0.55;
    Kit.sound(420, 0.05);
  }
  var held = false;
  g.c.addEventListener('pointerdown', function (e) {
    if (st !== 'play') return;
    if (hammer) {
      for (var i = bodies.length - 1; i >= 0; i--) {
        var b = bodies[i];
        if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r + 6) {
          Kit.burst(b.x, b.y, '✨', 8); Kit.sound(200, 0.15, 'square');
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
      bodies.push({ x: x, y: y, px: x, py: y, lv: lv, r: r, age: 1, pop: 0.18 });
      var pts = (lv + 1) * (lv + 2) / 2;
      score += pts;
      Kit.burst(x, y, '✨', 5); Kit.float(x, y - r - 6, '+' + pts);
      Kit.sound(420 + lv * 70, 0.1, 'triangle');
      if (lv === KINDS.length - 1) { Kit.toast('🌟 별사탕 완성!'); Kit.tune([700, 900, 1100, 1400], 80); }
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

  function draw(dt) {
    ctx.clearRect(0, 0, g.W, g.H);
    if (!box) return;
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(box.x - 6, box.y - 6, box.w + 12, box.h + 12, 18); else ctx.rect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
    ctx.fill();
    var line = box.y + box.w * 0.2;
    ctx.setLineDash([8, 8]); ctx.lineWidth = 2;
    ctx.strokeStyle = overT > 0 ? (Math.floor(clock * 6) % 2 ? '#ff2e63' : '#ffb3c6') : 'rgba(255,140,170,.7)';
    ctx.beginPath(); ctx.moveTo(box.x, line); ctx.lineTo(box.x + box.w, line); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#000';
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i], k = 1 + (b.pop || 0) * 1.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * k, 0, 7);
      ctx.fillStyle = 'hsl(' + (b.lv * 33 + 330) % 360 + ',85%,88%)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#000';
      Kit.emoji(ctx, KINDS[b.lv], b.x, b.y + b.r * 0.06, b.r * 1.35 * k);
    }
    if (st === 'play' && !hammer) {
      var r = rad(curLv), x = clampAim(aimX, curLv), y = box.y + r;
      ctx.globalAlpha = cool > 0 ? 0.35 : 1;
      ctx.strokeStyle = 'rgba(120,100,160,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, box.y + box.h); ctx.stroke();
      Kit.emoji(ctx, KINDS[curLv], x, y, r * 1.5);
      ctx.globalAlpha = 1;
    }
    Kit.fx(ctx, dt);
    Kit.hud('🍬 ' + score + '   다음 ' + KINDS[nextLv] + (hammer ? '   🔨 고르는 중' : ''));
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
