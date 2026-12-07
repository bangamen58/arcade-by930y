// 까꿍 톡톡: 구멍에서 고개를 내민 친구를 톡 눌러 인사한다. 45초.
// 🐹 +1 · 빠른 🐰 +3 · 🦔 고슴도치는 누르면 따가워서 -2 (콤보도 끊김).  아이템 친구: ⏰ +5초 · ❄️ 잠깐 모두 천천히.
// 쉬지 않고 맞히면 콤보로 점수가 곱해진다.
(function () {
  var TIME = 45, HOLES = 9;
  var board = document.createElement('div');
  board.className = 'board peek';
  board.style.gridTemplateColumns = 'repeat(3, 1fr)';
  document.body.appendChild(board);
  var css = document.createElement('style');
  css.textContent =
    '.board.peek{gap:4%}' +
    '.hole{position:relative;aspect-ratio:1/1;border:0;padding:0;border-radius:50%;background:radial-gradient(ellipse at 50% 62%,#6b4a32 0 46%,#8a6344 47% 60%,transparent 61%);overflow:hidden;cursor:pointer;container-type:size;touch-action:manipulation}' +
    '.hole span{position:absolute;left:0;right:0;top:14%;text-align:center;font-size:58cqw;line-height:1;transform:translateY(170%);transition:transform .13s ease-out;pointer-events:none}' +
    '.hole.up span{transform:translateY(0)}' +
    '.hole.up.hit span{transform:translateY(8%) scale(1.15)}' +
    '.hole i{position:absolute;left:0;right:0;top:4%;text-align:center;font:800 24cqw system-ui,sans-serif;font-style:normal;color:#ff2e63;text-shadow:0 0 4px #fff,0 0 4px #fff;opacity:0;pointer-events:none}' +
    '.hole.hit i{animation:peek-pt .5s}' +
    '@keyframes peek-pt{0%{opacity:1;transform:translateY(20%)}100%{opacity:0;transform:translateY(-30%)}}';
  document.head.appendChild(css);

  var holes = [], st = 'ready', score, left, combo, comboT, slow, timer = 0, tick = 0, spawnT = 0;
  for (var k = 0; k < HOLES; k++) (function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'hole';
    var s = document.createElement('span'), pt = document.createElement('i');
    b.appendChild(s); b.appendChild(pt);
    var h = { el: b, face: s, pt: pt, kind: null, until: 0 };
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(h); });
    board.appendChild(b); holes.push(h);
  })(k);

  function mult() { return combo >= 14 ? 3 : combo >= 6 ? 2 : 1; }
  function hud() { Kit.hud('🐹 ' + score + '  ⏰ ' + Math.ceil(left) + (mult() > 1 ? '  🔥×' + mult() : '') + (slow > 0 ? ' ❄️' : '')); }
  function hide(h) { h.kind = null; h.el.classList.remove('up'); }
  function show(h, kind) {
    var used = TIME - left, stay = Math.max(0.55, 1.25 - used * 0.014) * (slow > 0 ? 1.8 : 1);
    var faces = { mole: '🐹', bunny: '🐰', spiky: '🦔', time: '⏰', ice: '❄️' };
    if (kind === 'bunny') stay *= 0.6;
    h.kind = kind; h.face.textContent = faces[kind];
    h.until = performance.now() + stay * 1000;
    h.el.classList.remove('hit'); h.el.classList.add('up');
  }
  function tap(h) {
    if (st !== 'play' || !h.kind) return;
    var kind = h.kind, txt = '';
    h.kind = null;
    if (kind === 'spiky') {
      score = Math.max(0, score - 2); combo = 0; txt = '-2';
      Kit.toast('🦔 앗, 따가워!'); Kit.shake(); Kit.sound(160, 0.25, 'square');
    } else if (kind === 'time') { left += 5; txt = '+5초'; Kit.tune([660, 880, 1100]); }
    else if (kind === 'ice') { slow = 5; txt = '천천히'; Kit.tune([900, 700, 500]); }
    else {
      combo = comboT > 0 ? combo + 1 : 1; comboT = 1.3;
      var pts = (kind === 'bunny' ? 3 : 1) * mult();
      score += pts; txt = '+' + pts;
      if (combo === 6 || combo === 14) { Kit.toast('🔥 콤보 ×' + mult()); Kit.tune([700, 900]); }
      Kit.sound(kind === 'bunny' ? 1100 : 480 + Math.min(combo, 20) * 30, 0.08, 'triangle');
    }
    h.pt.textContent = txt;
    h.el.classList.remove('hit'); void h.el.offsetWidth; h.el.classList.add('hit');
    setTimeout(function () { if (!h.kind) h.el.classList.remove('up'); }, 160);
    hud();
  }
  function spawn() {
    var free = holes.filter(function (h) { return !h.kind && !h.el.classList.contains('up'); });
    if (!free.length) return;
    var used = TIME - left, r = Math.random(), kind = 'mole';
    if (r < 0.12) kind = 'bunny';
    else if (r < 0.12 + Math.min(0.24, 0.10 + used * 0.004) && used > 4) kind = 'spiky';
    else if (r > 0.965) kind = 'time';
    else if (r > 0.935) kind = 'ice';
    show(Kit.pick(free), kind);
  }
  function frame(dt) {
    if (st !== 'play') return;
    left -= dt;
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
    if (slow > 0) slow -= dt;
    var now = performance.now();
    holes.forEach(function (h) { if (h.kind && now > h.until) { if (h.kind === 'mole' || h.kind === 'bunny') combo = 0; hide(h); } });
    spawnT -= dt;
    if (spawnT <= 0) {
      var used = TIME - left;
      spawnT = Math.max(0.24, 0.72 - used * 0.011) * (slow > 0 ? 1.4 : 1);
      spawn();
      if (used > 20 && Math.random() < 0.3) spawn();
    }
    if (left <= 0) { left = 0; over(); }
    hud();
  }
  function start() {
    holes.forEach(hide);
    score = 0; left = TIME; combo = 0; comboT = 0; slow = 0; spawnT = 0.5;
    st = 'play'; hud();
  }
  function over() {
    st = 'over';
    holes.forEach(hide);
    var best = Kit.best('peek', score);
    Kit.tune([600, 800, 1000, 1200], 90);
    Kit.show({ emoji: '🐹', title: '시간 끝!', text: '점수 ' + score + '\n최고 기록 ' + best, button: '다시 하기', onStart: start });
  }

  Kit.hud('🐹 0  ⏰ ' + TIME);
  Kit.loop(frame);
  Kit.show({ emoji: '🐹', title: '까꿍 톡톡', text: TIME + '초 동안 고개 내민 친구를 톡!\n🐹 +1 · 빠른 🐰 +3 · 콤보로 점수 곱하기\n⏰ 시간 더 · ❄️ 천천히\n🦔 고슴도치는 누르면 안 돼요!', button: '시작', onStart: start });
})();
