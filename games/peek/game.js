// 까꿍 톡톡: 구멍에서 고개를 내민 친구를 톡 눌러 인사한다. 45초.
// 🐹 +1 · 빠른 🐰 +3 · 🦔 고슴도치는 누르면 따가워서 -2 (콤보도 끊김).  아이템 친구: ⏰ +5초 · ❄️ 잠깐 모두 천천히.
// 쉬지 않고 맞히면 콤보로 점수가 곱해진다.
(function () {
  var TIME = 45, HOLES = 9;
  // ---------- 그림 (모양만 다룬다. 규칙과는 상관없다) ----------
  var bg = Kit.canvas(), bx = bg.ctx;            // 뒤 배경(풀밭)
  var fxc = document.createElement('canvas'), fx = fxc.getContext('2d'); // 판 위에 뜨는 반짝이
  fxc.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:400';
  var OUT = '#4a3324', PI = Math.PI, at = 0, P = [], BG = null, clouds = [], flies = [], snow = [];
  function mk(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    var x = c.getContext('2d'); x.scale(2, 2); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x, w, h);
    return c;
  }
  function pic(fn) { return 'url(' + mk(120, 120, fn).toDataURL() + ')'; }
  function fs(x, fill, lw) { x.fillStyle = fill; x.fill(); x.lineWidth = lw || 4; x.strokeStyle = OUT; x.stroke(); }
  function grad(x, y0, y1, a, b) { var q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function circ(x, cx, cy, r) { x.beginPath(); x.arc(cx, cy, r, 0, 7); }
  function oval(x, cx, cy, rx, ry) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); }
  function starPath(x, cx, cy, R, r, n, rot) {
    x.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i * PI / n, q = i % 2 ? r : R; x.lineTo(cx + Math.sin(a) * q, cy - Math.cos(a) * q); }
    x.closePath();
  }
  // 눈·코·입. mood: 0 보통, 1 맞아서 웃는 얼굴, 2 뾰로통
  function eyes(x, cy, dx, r, mood) {
    x.fillStyle = OUT; x.strokeStyle = OUT; x.lineWidth = 3.5;
    for (var s = -1; s <= 1; s += 2) {
      if (mood === 1) { x.beginPath(); x.arc(60 + s * dx, cy + 2, r, 1.15 * PI, 1.85 * PI); x.stroke(); }
      else {
        circ(x, 60 + s * dx, cy, r); x.fill();
        x.fillStyle = '#fff'; circ(x, 60 + s * dx - 1.6, cy - 1.8, r * 0.38); x.fill(); x.fillStyle = OUT;
        if (mood === 2) { x.beginPath(); x.moveTo(60 + s * (dx + 8), cy - 11); x.lineTo(60 + s * (dx - 6), cy - 7); x.stroke(); }
      }
    }
  }
  function mouth(x, cy, mood) {
    x.strokeStyle = OUT; x.lineWidth = 3;
    if (mood === 1) { x.beginPath(); x.arc(60, cy, 7, 0, PI); x.closePath(); x.fillStyle = '#ff6f8f'; x.fill(); x.stroke(); }
    else if (mood === 2) { x.beginPath(); x.arc(60, cy + 6, 5, 1.2 * PI, 1.8 * PI); x.stroke(); }
    else { x.beginPath(); x.arc(55, cy, 5, 0.05 * PI, 0.95 * PI); x.stroke(); x.beginPath(); x.arc(65, cy, 5, 0.05 * PI, 0.95 * PI); x.stroke(); }
  }
  function blush(x, cy, dx, r) { x.fillStyle = 'rgba(255,110,140,.5)'; circ(x, 60 - dx, cy, r); x.fill(); circ(x, 60 + dx, cy, r); x.fill(); }
  function paws(x, col) { oval(x, 38, 106, 10, 7); fs(x, col, 3.5); oval(x, 82, 106, 10, 7); fs(x, col, 3.5); }
  function hamster(mood) {
    return pic(function (x) {
      oval(x, 60, 120, 38, 30); fs(x, '#f4a85a');
      circ(x, 26, 30, 13); fs(x, '#f2a05a'); circ(x, 26, 31, 6.5); x.fillStyle = '#ffb3c1'; x.fill();
      circ(x, 94, 30, 13); fs(x, '#f2a05a'); circ(x, 94, 31, 6.5); x.fillStyle = '#ffb3c1'; x.fill();
      oval(x, 60, 62, 46, 40); fs(x, grad(x, 22, 102, '#ffd492', '#f4a653'));
      oval(x, 60, 76, 31, 23); x.fillStyle = '#fff4e0'; x.fill();
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(40, 36, 11, 5, -0.5, 0, 7); x.fill();
      eyes(x, 58, 17, 6, mood); blush(x, 76, 33, 8);
      oval(x, 60, 68, 4.5, 3.2); x.fillStyle = '#ff7a9c'; x.fill();
      mouth(x, 72, mood);
      if (!mood) { x.beginPath(); x.rect(56.5, 76, 7, 6); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = OUT; x.stroke(); }
      paws(x, '#fff4e0');
    });
  }
  function bunny(mood) {
    return pic(function (x) {
      oval(x, 60, 122, 34, 28); fs(x, '#f6f0ff');
      for (var s = -1; s <= 1; s += 2) {
        x.save(); x.translate(60 + s * 17, 30); x.rotate(s * 0.14);
        oval(x, 0, 0, 11, 27); fs(x, '#fff'); oval(x, 0, 3, 5, 18); x.fillStyle = '#ffb3c8'; x.fill(); x.restore();
      }
      oval(x, 60, 76, 38, 33); fs(x, grad(x, 43, 109, '#ffffff', '#ece2ff'));
      eyes(x, 72, 15, 5.5, mood); blush(x, 86, 27, 7);
      oval(x, 60, 80, 4, 3); x.fillStyle = '#ff7a9c'; x.fill();
      mouth(x, 84, mood);
      paws(x, '#fff');
    });
  }
  var IMG = { mole: hamster(0), bunny: bunny(0) }, HIT = { mole: hamster(1), bunny: bunny(1) };
  IMG.spiky = pic(function (x) {
    starPath(x, 60, 66, 57, 43, 13); fs(x, grad(x, 9, 123, '#a8744d', '#6d4630'));
    starPath(x, 60, 68, 46, 35, 13, 0.24); x.fillStyle = '#c08a5b'; x.fill();
    circ(x, 33, 52, 8); fs(x, '#ffd9ad', 3.5); circ(x, 87, 52, 8); fs(x, '#ffd9ad', 3.5);
    oval(x, 60, 80, 31, 27); fs(x, grad(x, 53, 107, '#ffeccf', '#ffd6a5'));
    eyes(x, 74, 13, 5, 2); blush(x, 86, 22, 6);
    oval(x, 60, 85, 6.5, 5); x.fillStyle = OUT; x.fill();
    x.fillStyle = '#fff'; circ(x, 58, 83.5, 1.6); x.fill();
    mouth(x, 93, 2);
    paws(x, '#ffe3bd');
  });
  IMG.time = pic(function (x) {
    circ(x, 30, 26, 14); fs(x, '#ffc93c'); circ(x, 90, 26, 14); fs(x, '#ffc93c');
    circ(x, 60, 68, 44); fs(x, grad(x, 24, 112, '#ff8fa3', '#ff4d6d'));
    circ(x, 60, 68, 33); x.fillStyle = '#fffdf5'; x.fill();
    x.strokeStyle = '#ff4d6d'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(60, 56); x.lineTo(60, 40); x.moveTo(60, 56); x.lineTo(72, 52); x.stroke();
    eyes(x, 70, 13, 4.5, 0); mouth(x, 80, 1); blush(x, 80, 22, 5);
  });
  IMG.ice = pic(function (x) {
    function fl() {
      x.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = i * PI / 3 + PI / 6, c = Math.cos(a), s = Math.sin(a);
        x.moveTo(60, 64); x.lineTo(60 + c * 52, 64 + s * 52);
        for (var k = -1; k <= 1; k += 2) { x.moveTo(60 + c * 34, 64 + s * 34); x.lineTo(60 + Math.cos(a + k * 0.42) * 48, 64 + Math.sin(a + k * 0.42) * 48); }
      }
      x.stroke();
    }
    x.strokeStyle = OUT; x.lineWidth = 15; fl(); x.strokeStyle = '#8fdcff'; x.lineWidth = 8.5; fl(); x.strokeStyle = '#fff'; x.lineWidth = 2.5; fl();
    circ(x, 60, 64, 24); fs(x, grad(x, 40, 88, '#f1fbff', '#bfeaff'));
    eyes(x, 61, 9, 4, 0); mouth(x, 68, 0); blush(x, 70, 15, 4);
  });

  var CLOUD = mk(150, 70, function (x) {
    var bl = [[38, 44, 22], [68, 32, 27], [102, 40, 23], [122, 48, 15], [20, 50, 13]];
    x.fillStyle = 'rgba(120,170,200,.28)'; bl.forEach(function (b) { circ(x, b[0], b[1] + 5, b[2]); x.fill(); });
    x.fillStyle = '#fff'; bl.forEach(function (b) { circ(x, b[0], b[1], b[2]); x.fill(); });
    x.globalCompositeOperation = 'destination-out'; x.fillRect(0, 62, 150, 8);
  });
  // 배경: 하늘·언덕·풀밭. 화면 크기가 바뀔 때만 다시 그린다.
  function buildBg() {
    var W = bg.W, H = bg.H, hz = Math.round(H * 0.2), i, d = Math.min(window.devicePixelRatio || 1, 2);
    fxc.width = Math.round(W * d); fxc.height = Math.round(H * d); fxc.style.width = W + 'px'; fxc.style.height = H + 'px';
    fx.setTransform(d, 0, 0, d, 0, 0);
    BG = mk(W, H, function (x) {
      x.fillStyle = grad(x, 0, hz, '#8fd3ff', '#e3f6ff'); x.fillRect(0, 0, W, hz + 2);
      circ(x, W * 0.86, hz * 0.42, Math.min(26, hz * 0.3)); x.fillStyle = '#ffe27a'; x.fill();
      function hill(base, amp, len, ph, col) {
        x.beginPath(); x.moveTo(0, H);
        for (var k = 0; k <= W + 8; k += 8) x.lineTo(k, base - Math.sin(k / len + ph) * amp - Math.sin(k / len * 2.3 + ph * 2) * amp * 0.35);
        x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill();
      }
      hill(hz - 4, hz * 0.22, 90, 0.5, '#b5e6c9'); hill(hz + 6, hz * 0.14, 60, 2.4, '#9bdca6');
      for (i = 0; i < Math.ceil(W / 110); i++) {
        var tx = 30 + i * 110 + (i % 2) * 36, r = 11 + (i % 3) * 4;
        x.fillStyle = '#a0764f'; x.fillRect(tx - 2, hz - 6, 4, 14);
        circ(x, tx, hz - 6 - r * 0.6, r); x.fillStyle = '#74c98a'; x.fill();
      }
      // 풀밭 (줄무늬 잔디)
      x.fillStyle = grad(x, hz + 8, H, '#9be28f', '#67c874'); x.fillRect(0, hz + 12, W, H);
      hill(hz + 16, 5, 40, 1, '#9be28f');
      x.fillStyle = 'rgba(255,255,255,.1)';
      for (i = 0; i < 9; i += 2) { var y0 = hz + 14 + (H - hz) * i / 9; x.fillRect(0, y0, W, (H - hz) / 9); }
      // 풀 포기와 꽃
      var fc = ['#ff8fb1', '#fff27a', '#fff', '#c9a7ff'];
      for (i = 0; i < Math.ceil(W * H / 9000); i++) {
        var r1 = Math.sin(i * 12.9898) * 43758.5453, r2 = Math.sin(i * 78.233) * 12543.1234;
        var gx = (r1 - Math.floor(r1)) * W, gy = hz + 30 + (r2 - Math.floor(r2)) * Math.max(10, H - hz - 40);
        if (i % 3) {
          x.strokeStyle = '#4fae62'; x.lineWidth = 2; x.beginPath();
          x.moveTo(gx - 4, gy); x.lineTo(gx - 6, gy - 7); x.moveTo(gx, gy); x.lineTo(gx, gy - 9); x.moveTo(gx + 4, gy); x.lineTo(gx + 6, gy - 7); x.stroke();
        } else {
          x.fillStyle = fc[i % 4];
          for (var k = 0; k < 5; k++) { circ(x, gx + Math.cos(k * 1.257) * 3.6, gy + Math.sin(k * 1.257) * 3.6, 2.8); x.fill(); }
          circ(x, gx, gy, 2.1); x.fillStyle = '#ffb62e'; x.fill();
        }
      }
    });
    clouds = [];
    for (i = 0; i < 3; i++) clouds.push({ x: Math.random() * W, y: hz * (0.02 + i * 0.2), s: Math.min(1, hz / 150) * (0.6 + i * 0.2), v: 5 + i * 4 });
    flies = [];
    for (i = 0; i < 3; i++) flies.push({ w: Math.random() * 6, c: ['#ff9dc0', '#ffe066', '#b9a4ff'][i] });
    snow = [];
    for (i = 0; i < 26; i++) snow.push({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 2.5, v: 30 + Math.random() * 40, w: Math.random() * 6 });
  }
  bg.onresize = buildBg;

  var board = document.createElement('div');
  board.className = 'board peek';
  board.style.gridTemplateColumns = 'repeat(3, 1fr)';
  document.body.appendChild(board);
  document.body.appendChild(fxc);
  buildBg();
  var css = document.createElement('style');
  css.textContent =
    '.board.peek{gap:4%}' +
    '.hole{position:relative;aspect-ratio:1/1;border:0;padding:0;border-radius:50%;background:radial-gradient(circle closest-side,#35221a 0 58%,#4b3023 59% 78%,#7a5238 79% 85%,#b3814f 86% 91%,#7fd06f 92% 100%);box-shadow:0 4px 0 #53a95c,0 9px 10px rgba(40,90,50,.3);overflow:hidden;cursor:pointer;container-type:size;touch-action:manipulation}' +
    '.hole span{position:absolute;left:9%;top:8%;width:82%;height:82%;background:center/contain no-repeat;transform:translateY(118%);transition:transform .13s cubic-bezier(.3,1.5,.6,1);pointer-events:none}' +
    '.hole.up span{transform:translateY(0);animation:peek-bob .5s .15s ease-in-out infinite alternate}' +
    '.hole.up.hit span{transform:translateY(8%) scale(1.15);animation:none}' +
    '.hole::after{content:"";position:absolute;left:5%;right:5%;bottom:-17%;height:42%;border-radius:50%;background:linear-gradient(#c08f5c,#94663f 55%);box-shadow:inset 0 3px 0 #dcae7c,0 -3px 0 #4a3324;z-index:1;pointer-events:none}' +
    '.hole i{position:absolute;left:0;right:0;top:4%;z-index:2;text-align:center;font:800 24cqw system-ui,sans-serif;font-style:normal;color:#ff2e63;text-shadow:0 2px 0 #fff,0 -2px 0 #fff,2px 0 0 #fff,-2px 0 0 #fff,0 0 4px #fff;opacity:0;pointer-events:none}' +
    '.hole.hit i{animation:peek-pt .5s}' +
    '@keyframes peek-pt{0%{opacity:1;transform:translateY(20%) scale(.6)}25%{transform:translateY(5%) scale(1.25)}100%{opacity:0;transform:translateY(-30%) scale(1)}}' +
    '@keyframes peek-bob{0%{rotate:-4deg}100%{rotate:4deg}}';
  document.head.appendChild(css);

  // 톡 맞혔을 때 튀는 조각
  function pop(el, col, n) {
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.4;
    P.push({ k: 1, x: x, y: y, r: r.width * 0.3, life: 0.3, max: 0.3, col: '#fff' });
    for (var i = 0; i < n && P.length < 120; i++) {
      var a = Math.random() * 6.28, v = 110 + Math.random() * 170;
      P.push({ k: i % 2 ? 0 : 2, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 3 + Math.random() * 3.5, life: 0.5 + Math.random() * 0.3, max: 0.8, col: i % 3 === 2 ? '#fff' : col, rot: a });
    }
  }
  var dirty = false;
  function paint(dt) {
    var W = bg.W, H = bg.H, i, hz = H * 0.2;
    at += dt;
    bx.drawImage(BG, 0, 0, W, H);
    for (i = 0; i < clouds.length; i++) {
      var c = clouds[i]; c.x += c.v * dt; if (c.x > W + 20) c.x = -150 * c.s - 20;
      bx.globalAlpha = 0.92; bx.drawImage(CLOUD, c.x, c.y, 150 * c.s, 70 * c.s);
    }
    bx.globalAlpha = 1;
    // 나비
    for (i = 0; i < flies.length; i++) {
      var f = flies[i], t = at * 0.35 + f.w;
      var fx0 = W * (0.5 + 0.48 * Math.sin(t * 1.3 + i * 2)), fy0 = hz + (H - hz) * (0.5 + 0.46 * Math.sin(t * 0.9 + i)) + Math.sin(at * 6 + i) * 4;
      var fl = 0.25 + 0.75 * Math.abs(Math.sin(at * 11 + f.w));
      bx.fillStyle = f.c; bx.strokeStyle = OUT; bx.lineWidth = 1.2;
      bx.beginPath(); bx.ellipse(fx0 - 5 * fl, fy0 - 2, 5 * fl, 6, 0, 0, 7); bx.fill(); bx.stroke();
      bx.beginPath(); bx.ellipse(fx0 + 5 * fl, fy0 - 2, 5 * fl, 6, 0, 0, 7); bx.fill(); bx.stroke();
      bx.fillStyle = OUT; bx.fillRect(fx0 - 1, fy0 - 6, 2, 9);
    }
    var cold = st === 'play' && slow > 0;
    if (cold) { bx.fillStyle = 'rgba(170,220,255,.35)'; bx.fillRect(0, 0, W, H); }
    if (!P.length && !cold) { if (dirty) { fx.clearRect(0, 0, W, H); dirty = false; } return; }
    fx.clearRect(0, 0, W, H); dirty = true;
    if (cold) {
      fx.fillStyle = 'rgba(255,255,255,.9)';
      for (i = 0; i < snow.length; i++) {
        var sn = snow[i]; sn.y += sn.v * dt; if (sn.y > H + 5) { sn.y = -5; sn.x = Math.random() * W; }
        fx.beginPath(); fx.arc(sn.x + Math.sin(at * 1.5 + sn.w) * 10, sn.y, sn.r, 0, 7); fx.fill();
      }
    }
    for (i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      var q = p.life / p.max;
      fx.globalAlpha = Math.min(1, q * 1.8);
      if (p.k === 1) { fx.lineWidth = 5 * q; fx.strokeStyle = p.col; fx.beginPath(); fx.arc(p.x, p.y, p.r * (1.9 - q * 1.3), 0, 7); fx.stroke(); }
      else {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
        fx.fillStyle = p.col;
        if (p.k === 2) { starPath(fx, p.x, p.y, p.r * 1.8 * q + 1, p.r * 0.7 * q + 0.4, 4, p.rot + q * 5); fx.fill(); }
        else { fx.beginPath(); fx.arc(p.x, p.y, p.r * (0.4 + q * 0.6), 0, 7); fx.fill(); }
      }
    }
    fx.globalAlpha = 1;
  }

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
    if (kind === 'bunny') stay *= 0.6;
    h.kind = kind; h.face.style.backgroundImage = IMG[kind];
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
    if (HIT[kind]) h.face.style.backgroundImage = HIT[kind];
    pop(h.el, { mole: '#ffc93c', bunny: '#ff8fc0', spiky: '#b9a4ff', time: '#ff7a90', ice: '#8fdcff' }[kind], kind === 'mole' ? 8 : 12);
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
  Kit.loop(paint);
  Kit.show({ emoji: '🐹', title: '까꿍 톡톡', text: TIME + '초 동안 고개 내민 친구를 톡!\n🐹 +1 · 빠른 🐰 +3 · 콤보로 점수 곱하기\n⏰ 시간 더 · ❄️ 천천히\n🦔 고슴도치는 누르면 안 돼요!', button: '시작', onStart: start });
})();
