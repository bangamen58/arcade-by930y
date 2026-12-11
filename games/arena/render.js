// 동물 대전 — 그리기. 맵은 미리 한 장으로 그려 두고, 매 화면 캐릭터·탄·효과·안내를 얹는다.
// 캐릭터·탄·아이템은 코드로 그린 그림을 작은 캔버스에 한 번 만들어 두고 다시 쓴다.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  var T = A.TILE;
  var EF = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var TF = 'system-ui,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var cv, ctx, VW = 0, VH = 0, dpr = 1, scale = 1;
  var cam = { x: 0, y: 0 }, shake = 0, parts = [], feed = [], sprites = {}, layer = null;
  var R = (A.Render = { pscreen: { x: 0, y: 0 }, safe: { t: 0, r: 0, b: 0, l: 0 } });
  var C_ME = '#2f9bff', C_ALLY = '#63b9ff', C_FOE = '#ff5a5a';
  var PI = Math.PI, PI2 = 6.283, SS = 3, MAXP = 220, LIFT = 12;
  var INK = '#2b1d16';
  var rst = new WeakMap();            // 캐릭터마다 그리기용 상태(반동·찌그러짐·먼지)
  var crateHit = {}, prevB = [], view = { x0: 0, y0: 0, x1: 0, y1: 0 };
  // 맵마다 다른 분위기: 발밑 먼지 색, 떠다니는 것(amb)과 개수, 구름 그림자, 밤, 물결 빛
  var MFX = {
    grass: { dust: '#e9dcb4', amb: 'petal', n: 14, cloud: 1 },
    sand: { dust: '#e6c98a', amb: 'wisp', n: 14, cloud: 1 },
    snow: { dust: '#ffffff', amb: 'snow', n: 34 },
    candy: { dust: '#ffc4e1', amb: 'sprinkle', n: 22, cloud: 1 },
    forest: { dust: '#d6e6ae', amb: 'firefly', n: 22, night: 1 },
    coral: { dust: '#e8fbff', amb: 'bubble', n: 22, caustic: 1 },
    autumn: { dust: '#f0d3a0', amb: 'leaf', n: 22, cloud: 1 }
  };
  var AMB = [], AMBMAX = 36, ambN = 0, ambKind = '', vig = null, vigKey = '', hurtVig = null, hurtT = 0, caus = null;
  for (var ai = 0; ai < AMBMAX; ai++) AMB.push({ x: 0, y: 0, vx: 0, vy: 0, p: 0, s: 1, c: 0, r: 0 });
  var CONF = ['#ff6b8b', '#ffd23f', '#5fd3ff', '#7ee06a', '#c58bff', '#ff9f43'];
  var SPR = ['#ff5f8f', '#ffd84a', '#59c8ff', '#7be37a', '#ffffff', '#b98bff'];

  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
    fit();
  };
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
    cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    scale = Math.max(0.7, Math.min(2.2, Math.sqrt(VW * VH) / (12 * T)));
    var p = document.getElementById('safe');
    if (p) {
      var s = getComputedStyle(p);
      R.safe = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
    }
    R.VW = VW; R.VH = VH;
  }
  R.size = function () { return { w: VW, h: VH }; };

  // ---- 그리기 도우미 ----
  function mkc(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function spr(ch, size) {
    var k = ch + size, c = sprites[k];
    if (!c) {
      var px = Math.ceil(size * 2.8);
      c = mkc(px, px);
      var g = c.getContext('2d');
      g.font = (size * 2) + 'px ' + EF; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, px / 2, px / 2 + size * 0.12);
      sprites[k] = c;
    }
    return c;
  }
  function emo(ch, x, y, size) { var s = size * 1.4; ctx.drawImage(spr(ch, size), x - s / 2, y - s / 2, s, s); }
  function rr4(g, x, y, w, h, a, b, c, d) { // 왼위·오위·오아래·왼아래 둥글기
    g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + w - b, y); g.quadraticCurveTo(x + w, y, x + w, y + b);
    g.lineTo(x + w, y + h - c); g.quadraticCurveTo(x + w, y + h, x + w - c, y + h); g.lineTo(x + d, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - d); g.lineTo(x, y + a); g.quadraticCurveTo(x, y, x + a, y); g.closePath();
  }
  function rr(g, x, y, w, h, r) { rr4(g, x, y, w, h, r, r, r, r); }
  function el(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, PI2); }
  function fs(g, fill, ol, lw) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (ol) { g.strokeStyle = ol; g.lineWidth = lw || 1.8; g.stroke(); }
  }
  function starPath(g, x, y, r1, r0, n, rot) {
    g.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = rot + i * PI / n, r = i % 2 ? r0 : r1;
      if (i) g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.closePath();
  }
  function shade(hex, k) { // k<0 어둡게, k>0 밝게
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, t = k < 0 ? 0 : 255, p = Math.abs(k);
    return 'rgb(' + Math.round(r + (t - r) * p) + ',' + Math.round(gg + (t - gg) * p) + ',' + Math.round(b + (t - b) * p) + ')';
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function text(s, x, y, font, fill, stroke, lw) {
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }

  // ---- 캐릭터 그림(코드로 그린다) ----
  var AN = {
    rabbit: { fur: '#fff8f1', belly: '#ffffff', dark: '#ffb7c9', foot: '#ffe6dc', ol: '#6b4a3a' },
    bear: { fur: '#c98a52', belly: '#f6dfbd', dark: '#8f5a2e', foot: '#a06a3a', ol: '#5b3520' },
    frog: { fur: '#7ed957', belly: '#e3f7ab', dark: '#4fae36', foot: '#5fc040', ol: '#2f5a2a' },
    fox: { fur: '#ff9443', belly: '#fff7ee', dark: '#5a3424', foot: '#5a3424', ol: '#6a3518' },
    elephant: { fur: '#b4c3de', belly: '#d5def0', dark: '#94a5c6', foot: '#94a5c6', ol: '#3a4466' },
    chick: { fur: '#ffe066', belly: '#fff3ad', dark: '#ffc93c', foot: '#ff9a2e', ol: '#7a5216' },
    penguin: { fur: '#44547f', belly: '#ffffff', dark: '#2f3b5e', foot: '#ffa23a', ol: '#232b47' }
  };
  function an(id) { return AN[id] || AN.rabbit; }

  function eyes(g, ex, ey, face) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (var s = -1; s <= 1; s += 2) {
      var x = s * ex;
      if (face === 'b') {
        g.beginPath(); g.arc(x, ey - 1, 2.3, 0.15 * PI, 0.85 * PI); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
      } else if (face === 'h') {
        g.beginPath(); g.moveTo(x + s * 2.4, ey - 2.3); g.lineTo(x - s * 1.6, ey); g.lineTo(x + s * 2.4, ey + 2.3);
        g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
      } else {
        el(g, x, ey, 2.3, 2.9); g.fillStyle = INK; g.fill();
        el(g, x - 0.8, ey - 1.1, 0.95, 0.95); g.fillStyle = '#fff'; g.fill();
        el(g, x + 0.9, ey + 1.3, 0.45, 0.45); g.fill();
      }
    }
  }
  function blush(g, bx, by, col) {
    g.fillStyle = col || 'rgba(255,110,140,.5)';
    el(g, -bx, by, 3, 1.9); g.fill(); el(g, bx, by, 3, 1.9); g.fill();
  }
  function mouth(g, x, y, face, ol) {
    if (face === 'h') { el(g, x, y + 1, 1.9, 2.2); fs(g, '#8a2f3a', ol, 1); return; }
    g.beginPath(); g.arc(x - 1.7, y, 1.7, 0, PI); g.moveTo(x + 3.4, y); g.arc(x + 1.7, y, 1.7, 0, PI);
    g.strokeStyle = ol; g.lineWidth = 1.3; g.lineCap = 'round'; g.stroke();
  }

  // 머리 바탕(귀·얼굴 모양). 눈·코·입은 faceVec 이 따로 그려 보는 쪽으로 살짝 움직인다.
  function headVec(g, id) {
    var a = an(id), ol = a.ol, s;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (id === 'rabbit') {
      for (s = -1; s <= 1; s += 2) {
        g.save(); g.translate(s * 6.5, -12); g.rotate(s * 0.17);
        el(g, 0, -9, 4.8, 12); fs(g, a.fur, ol); el(g, 0, -8.5, 2.3, 8.5); fs(g, a.dark);
        g.restore();
      }
      el(g, 0, 0, 15.5, 13.5); fs(g, a.fur, ol);
    } else if (id === 'bear') {
      for (s = -1; s <= 1; s += 2) { el(g, s * 11.5, -10.5, 5.8, 5.8); fs(g, a.fur, ol); el(g, s * 11.5, -10.2, 3, 3); fs(g, a.dark); }
      el(g, 0, 0, 15.5, 13.5); fs(g, a.fur, ol);
    } else if (id === 'frog') {
      for (s = -1; s <= 1; s += 2) { el(g, s * 8, -10.5, 6.4, 6.4); fs(g, a.fur, ol); }
      el(g, 0, 1, 16, 12.5); fs(g, a.fur, ol);
      for (s = -1; s <= 1; s += 2) { el(g, s * 8, -9.6, 5.4, 5.4); fs(g, a.fur); el(g, s * 8, -10.5, 4.5, 4.7); fs(g, '#fff'); }
      el(g, 0, 9, 8, 3.2); fs(g, a.belly);
    } else if (id === 'fox') {
      for (s = -1; s <= 1; s += 2) {
        g.beginPath(); g.moveTo(s * 14, -5); g.lineTo(s * 12, -25); g.lineTo(s * 2.5, -11); g.closePath(); fs(g, a.fur, ol);
        g.beginPath(); g.moveTo(s * 11.6, -9); g.lineTo(s * 11, -20.5); g.lineTo(s * 6, -11.5); g.closePath(); fs(g, a.dark);
      }
      el(g, 0, 0, 15.5, 13.5); fs(g, a.fur);
      g.save(); g.clip();
      el(g, -9, 8, 8.8, 6.8); fs(g, a.belly); el(g, 9, 8, 8.8, 6.8); fs(g, a.belly);
      g.restore();
      el(g, 0, 0, 15.5, 13.5); fs(g, null, ol);
    } else if (id === 'elephant') {
      for (s = -1; s <= 1; s += 2) { el(g, s * 16.5, -1.5, 9.5, 11); fs(g, a.dark, ol); el(g, s * 17, -1, 6, 7.6); fs(g, '#ffc2d1'); }
      el(g, 0, 0, 14.5, 13.5); fs(g, a.fur, ol);
    } else if (id === 'chick') {
      for (s = -1; s <= 1; s++) {
        g.save(); g.translate(s * 3, -12.5); g.rotate(s * 0.55);
        el(g, 0, -3.5, 2.1, 4.6); fs(g, a.dark, ol, 1.5);
        g.restore();
      }
      el(g, 0, 0, 15, 13.5); fs(g, a.fur, ol);
    } else { // penguin
      el(g, 0, 0, 15, 13.5); fs(g, a.fur);
      g.save(); g.clip();
      el(g, -5.2, 2.5, 7.6, 8.4); fs(g, '#fff'); el(g, 5.2, 2.5, 7.6, 8.4); fs(g, '#fff'); el(g, 0, 9, 9.5, 6); fs(g, '#fff');
      g.restore();
      el(g, 0, 0, 15, 13.5); fs(g, null, ol);
    }
    // 정수리 반짝임
    g.fillStyle = 'rgba(255,255,255,.28)'; el(g, -6, -8.6, 4.2, 2, -0.5); g.fill();
  }
  function faceVec(g, id, face) {
    var a = an(id), ol = a.ol, s;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (id === 'rabbit') {
      eyes(g, 6.2, 0.5, face); blush(g, 10.6, 5);
      el(g, 0, 4, 1.6, 1.1); fs(g, '#ff8fa8');
      mouth(g, 0, 5.3, face, ol);
      if (face !== 'h') { rr(g, -1.5, 7, 3, 2.6, 0.8); fs(g, '#fff', ol, 0.9); }
    } else if (id === 'bear') {
      el(g, 0, 5.6, 6.8, 5); fs(g, a.belly);
      eyes(g, 6.8, -0.8, face); blush(g, 11, 4.4);
      el(g, 0, 3.4, 2.5, 1.8); fs(g, '#3b2418');
      mouth(g, 0, 6.6, face, ol);
    } else if (id === 'frog') {
      eyes(g, 8, -10.3, face); blush(g, 11.6, 3.6);
      g.fillStyle = ol; el(g, -1.8, 0.2, 0.7, 0.7); g.fill(); el(g, 1.8, 0.2, 0.7, 0.7); g.fill();
      if (face === 'h') { el(g, 0, 5, 3, 2.4); fs(g, '#8a2f3a', ol, 1); }
      else { g.beginPath(); g.arc(0, -0.5, 8.5, 0.2 * PI, 0.8 * PI); g.strokeStyle = ol; g.lineWidth = 1.6; g.stroke(); }
    } else if (id === 'fox') {
      eyes(g, 6.6, -0.8, face); blush(g, 11, 3.8);
      el(g, 0, 5, 2, 1.5); fs(g, '#3b2418');
      mouth(g, 0, 6.5, face, ol);
    } else if (id === 'elephant') {
      eyes(g, 7.4, -2.5, face); blush(g, 10.6, 2.8);
      for (s = -1; s <= 1; s += 2) { el(g, s * 5.4, 9.4, 1.6, 2.7, s * 0.35); fs(g, '#fff', ol, 1); }
      g.beginPath(); g.moveTo(-3.7, 2.2); g.quadraticCurveTo(-4.4, 10, -2.6, 14.4); g.quadraticCurveTo(0.2, 17, 3, 14.6); g.quadraticCurveTo(4.4, 10, 3.7, 2.2);
      g.fillStyle = a.fur; g.fill(); g.strokeStyle = ol; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.moveTo(-2.6, 7.2); g.lineTo(2.6, 7.2); g.moveTo(-2.3, 10.6); g.lineTo(2.3, 10.6);
      g.strokeStyle = 'rgba(58,68,102,.55)'; g.lineWidth = 1; g.stroke();
    } else if (id === 'chick') {
      eyes(g, 6.4, -0.6, face); blush(g, 10.8, 4.4, 'rgba(255,120,90,.5)');
      g.beginPath(); g.moveTo(-3.6, 3.6); g.lineTo(0, 2.3); g.lineTo(3.6, 3.6); g.lineTo(0, face === 'h' ? 8.4 : 7.2); g.closePath(); fs(g, '#ff9a2e', ol, 1.3);
    } else {
      eyes(g, 5.6, 0.6, face); blush(g, 10, 5.4);
      el(g, 0, 5.4, 3.3, face === 'h' ? 2.8 : 2); fs(g, '#ffa23a', ol, 1.2);
    }
  }
  function bodyVec(g, id) { // 꼬리는 +x 쪽
    var a = an(id), ol = a.ol, s;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (id === 'rabbit') { el(g, 9.8, 4, 4.3, 4.3); fs(g, '#fff', ol); }
    else if (id === 'bear') { el(g, 9.8, 4.2, 3.1, 3.1); fs(g, a.dark, ol); }
    else if (id === 'fox') {
      g.save(); g.translate(9, 4); g.rotate(0.55);
      el(g, 3, -5, 5.2, 9.5); fs(g, a.fur, ol);
      g.save(); g.clip(); el(g, 3, -13, 6, 5.4); fs(g, a.belly); g.restore();
      el(g, 3, -5, 5.2, 9.5); fs(g, null, ol);
      g.restore();
    } else if (id === 'elephant') {
      g.beginPath(); g.moveTo(9, 3); g.quadraticCurveTo(15, 3, 14.5, -3); g.strokeStyle = ol; g.lineWidth = 2; g.stroke();
      el(g, 14.5, -4, 1.8, 1.8); fs(g, a.dark, ol, 1.2);
    } else if (id === 'chick') {
      g.beginPath(); g.moveTo(8, 0); g.lineTo(15.5, -3); g.lineTo(11, 6); g.closePath(); fs(g, a.dark, ol);
    } else if (id === 'penguin') {
      g.beginPath(); g.moveTo(8, 3); g.lineTo(14, 6.5); g.lineTo(8, 8); g.closePath(); fs(g, a.dark, ol);
    }
    el(g, 0, 0, 10.5, 9.5); fs(g, a.fur);
    g.save(); g.clip();
    el(g, 0, 2.6, id === 'penguin' ? 7.8 : 6.4, id === 'penguin' ? 8 : 6); fs(g, a.belly);
    g.restore();
    el(g, 0, 0, 10.5, 9.5); fs(g, null, ol);
    for (s = -1; s <= 1; s += 2) {
      g.save(); g.translate(s * 9.8, -1.2); g.rotate(s * -0.5);
      if (id === 'chick') { g.beginPath(); g.moveTo(-2.6, -2); g.quadraticCurveTo(3.6, 1, 0, 7.4); g.quadraticCurveTo(-3.6, 4, -2.6, -2); fs(g, a.dark, ol); }
      else { el(g, 0, 2.2, 3.2, 4.9); fs(g, id === 'penguin' ? a.dark : a.fur, ol); }
      g.restore();
    }
  }
  function feetVec(g, id, l1, l2) {
    var a = an(id);
    el(g, -5, 17.4 - l1, 4.3, 2.7); fs(g, a.foot, a.ol, 1.6);
    el(g, 5, 17.4 - l2, 4.3, 2.7); fs(g, a.foot, a.ol, 1.6);
  }
  function scarfVec(g, col) {
    g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-6.5, 5.6); g.lineTo(-12.2, 11.5); g.lineTo(-6.2, 11); g.closePath(); fs(g, col, 'rgba(30,20,50,.75)', 1.5);
    el(g, 0, 5.8, 10, 4.2); fs(g, col, 'rgba(30,20,50,.75)', 1.5);
    g.fillStyle = 'rgba(255,255,255,.35)'; el(g, 2.5, 8, 4.5, 1); g.fill();
  }
  // 한 마리를 통째로(메뉴 그림용). 원점은 몸 가운데.
  function charVec(g, id, col) {
    g.fillStyle = 'rgba(30,20,50,.22)'; el(g, 0, 19.5, 15, 4.6); g.fill();
    feetVec(g, id, 0, 0);
    g.save(); g.translate(0, 9); g.scale(-1, 1); bodyVec(g, id); g.restore();
    scarfVec(g, col);
    g.save(); g.translate(0, -7); headVec(g, id); faceVec(g, id, 'n'); g.restore();
  }

  // 작은 캔버스에 한 번 그려 두는 그림
  function mk(key, w, h, ox, oy, fn, res) {
    var s = sprites[key];
    if (!s) {
      var q = res || SS, c = mkc(w * q, h * q), g = c.getContext('2d');
      g.scale(q, q); g.translate(ox, oy); fn(g);
      s = sprites[key] = { c: c, w: w, h: h, ox: ox, oy: oy };
    }
    return s;
  }
  function white(key, src) { // 맞았을 때 번쩍이는 흰 그림자
    var s = sprites[key];
    if (!s) {
      var c = mkc(src.c.width, src.c.height), g = c.getContext('2d');
      g.drawImage(src.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      s = sprites[key] = { c: c, w: src.w, h: src.h, ox: src.ox, oy: src.oy };
    }
    return s;
  }
  function sHead(id) { return mk('H' + id, 60, 62, 30, 42, function (g) { headVec(g, id); }); }
  function sFace(id, f) { return mk('F' + id + f, 40, 40, 20, 18, function (g) { faceVec(g, id, f); }); }
  function sBody(id) { return mk('B' + id, 48, 36, 24, 20, function (g) { bodyVec(g, id); }); }
  function ds(s, x, y) { ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h); }

  R.portrait = function (id, px) {
    var d = Math.min(window.devicePixelRatio || 1, 3), c = mkc(px * d, px * d), g = c.getContext('2d'), k = c.width / 64;
    g.scale(k, k); g.translate(32, 42.5);
    charVec(g, id, C_ME);
    return c;
  };
  R.face = function (id, cls, px) { var c = R.portrait(id, px || 48); c.className = cls; return c; };
  // 메뉴용: 캐릭터 이모지 자리에 그린 그림을 넣는다(캐릭터가 아니면 이모지 그대로).
  R.pic = function (emoji, cls, px) {
    for (var i = 0; i < A.CHARS.length; i++) if (A.CHARS[i].emoji === emoji) return R.face(A.CHARS[i].id, cls + ' pt', px);
    var e = document.createElement('span'); e.className = cls; e.textContent = emoji; return e;
  };

  // ---- 탄·아이템 그림 ----
  function bulletVec(g, icon) { // +x 쪽이 앞
    var i;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (icon === '🥕') {
      g.fillStyle = '#58b947'; g.strokeStyle = '#2f6a2a'; g.lineWidth = 1.2;
      el(g, -11, 0, 4, 1.8); g.fill(); g.stroke(); el(g, -10, -3.2, 4, 1.7, 0.6); g.fill(); g.stroke(); el(g, -10, 3.2, 4, 1.7, -0.6); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(13, 0); g.quadraticCurveTo(0, -8.5, -8, -5.5); g.quadraticCurveTo(-10.5, 0, -8, 5.5); g.quadraticCurveTo(0, 8.5, 13, 0);
      fs(g, '#ff8a2a', '#a3480e', 1.6);
      g.beginPath(); g.moveTo(-4, -4.5); g.lineTo(-3, -1.5); g.moveTo(1, 3.6); g.lineTo(2, 1); g.moveTo(5, -2.4); g.lineTo(5.6, -0.6);
      g.strokeStyle = '#c85f12'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.45)'; el(g, -2, -3.6, 3.6, 1.1, -0.2); g.fill();
    } else if (icon === '🍯') {
      el(g, -9.5, 2.5, 2.6, 2.6); fs(g, '#ffc13b', '#a8650f', 1.3);
      el(g, 1, 0, 9.5, 8.2); fs(g, '#ffc13b', '#a8650f', 1.6);
      g.fillStyle = '#ffdf7e'; el(g, 2, 1.5, 6, 4.6); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; el(g, -2.5, -3.6, 3.2, 1.8, -0.5); g.fill();
    } else if (icon === '💧') {
      g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-3, -2, 0.04, -7.43); g.arc(3, 0, 8, -1.95, 1.95); g.quadraticCurveTo(-3, 2, -14, 0);
      fs(g, '#58c7ff', '#1f6fc0', 1.6);
      g.fillStyle = '#9fe2ff'; el(g, 4, 1.5, 4.6, 4); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; el(g, 1, -3.4, 2.8, 1.5, -0.5); g.fill();
    } else if (icon === '⭐') {
      starPath(g, 0, 0, 12, 5.6, 5, -PI / 2); fs(g, '#ffd93b', '#b97a00', 1.7);
      starPath(g, 0, 0.6, 6.5, 3.2, 5, -PI / 2); fs(g, '#fff3a6');
    } else if (icon === '🥜') {
      el(g, -4.5, 0, 6.8, 6.4); fs(g, '#e2b877', '#7a4d22', 1.6); el(g, 5, 0, 7.4, 7); fs(g, '#e2b877', '#7a4d22', 1.6);
      g.fillStyle = '#e2b877'; g.fillRect(-2.5, -4.6, 5, 9.2);
      g.fillStyle = 'rgba(122,77,34,.45)';
      for (i = 0; i < 6; i++) { el(g, -7 + i * 2.9, (i % 2 ? 2.2 : -2), 0.8, 0.8); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.4)'; el(g, 3, -3.8, 4, 1.4, -0.2); g.fill();
    } else if (icon === '🌽') {
      g.beginPath(); g.moveTo(-13, -5.5); g.lineTo(-3, 0); g.lineTo(-13, 5.5); g.closePath(); fs(g, '#6cc04a', '#2f6a2a', 1.4);
      el(g, 2, 0, 10, 6.4); fs(g, '#ffd84a', '#a8780f', 1.6);
      g.strokeStyle = 'rgba(168,120,15,.6)'; g.lineWidth = 1; g.beginPath();
      for (i = -1; i <= 2; i++) { g.moveTo(i * 3.6, -5); g.lineTo(i * 3.6, 5); }
      g.moveTo(-6, 0); g.lineTo(11, 0); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.45)'; el(g, 3, -3.4, 4.6, 1.2); g.fill();
    } else if (icon === '❄️') {
      el(g, 0, 0, 10, 10); fs(g, '#f4fbff', '#5f9fd6', 1.6);
      g.fillStyle = '#d3ebfb'; el(g, 1.5, 2.2, 7, 6); g.fill();
      g.strokeStyle = '#8cc4ee'; g.lineWidth = 1.3; g.beginPath();
      for (i = 0; i < 3; i++) { var a = i * PI / 3; g.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); g.lineTo(-Math.cos(a) * 5, -Math.sin(a) * 5); }
      g.stroke();
      g.fillStyle = '#fff'; el(g, -3.4, -4, 3, 1.7, -0.6); g.fill();
    } else if (icon === '💦') {
      g.beginPath(); g.moveTo(-2.4, 9.5); g.lineTo(0, 13.4); g.lineTo(2.4, 9.5); g.closePath(); fs(g, '#2f8fe0', '#1b5aa6', 1.3);
      el(g, 0, 0, 10.5, 10.5); fs(g, '#4db8ff', '#1b5aa6', 1.7);
      g.fillStyle = '#86d3ff'; el(g, 1, 2, 7, 6.4); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; el(g, -3.8, -4.4, 3.4, 2, -0.6); g.fill();
    } else return false;
    return true;
  }
  var B_OK = { '🥕': 1, '🍯': 1, '💧': 1, '⭐': 1, '🥜': 1, '🌽': 1, '❄️': 1, '💦': 1 };
  function sBullet(icon) { return mk('b' + icon, 34, 34, 17, 17, function (g) { bulletVec(g, icon); }); }
  function boltPath(g, x, y, k) {
    g.beginPath(); g.moveTo(x + 2 * k, y - 7 * k); g.lineTo(x - 4.4 * k, y + 1 * k); g.lineTo(x - 0.6 * k, y + 1 * k); g.lineTo(x - 2 * k, y + 7 * k);
    g.lineTo(x + 4.4 * k, y - 1.4 * k); g.lineTo(x + 0.6 * k, y - 1.4 * k); g.closePath();
  }
  function sCube() {
    return mk('cube', 30, 32, 15, 15, function (g) {
      g.lineJoin = 'round';
      rr(g, -10.5, -7, 21, 19, 5); fs(g, '#1f9c45', '#0f5a2a', 1.8);
      rr(g, -10.5, -11, 21, 19, 5); fs(g, '#3fe070', '#0f5a2a', 1.8);
      g.fillStyle = 'rgba(255,255,255,.45)'; rr(g, -7.6, -9, 15, 4, 2); g.fill();
      boltPath(g, 0, -1.2, 0.95); fs(g, '#fff36b', '#7a5a00', 1.3);
    });
  }
  function sGem() {
    return mk('gem', 30, 30, 15, 14, function (g) {
      g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-10, -3); g.lineTo(-5.5, -9.5); g.lineTo(5.5, -9.5); g.lineTo(10, -3); g.lineTo(0, 11); g.closePath(); fs(g, '#b266ff', '#4a1f8c', 1.8);
      g.beginPath(); g.moveTo(-10, -3); g.lineTo(10, -3); g.lineTo(0, 11); g.closePath(); g.fillStyle = '#8f3fe6'; g.fill();
      g.beginPath(); g.moveTo(-4, -3); g.lineTo(0, -9.5); g.lineTo(4, -3); g.lineTo(0, 11); g.closePath(); g.fillStyle = '#d7a8ff'; g.fill();
      g.beginPath(); g.moveTo(-10, -3); g.lineTo(-5.5, -9.5); g.lineTo(5.5, -9.5); g.lineTo(10, -3); g.lineTo(0, 11); g.closePath(); fs(g, null, '#4a1f8c', 1.8);
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(-6.4, -4.4); g.lineTo(-4.6, -8); g.lineTo(-2, -8); g.lineTo(-3.4, -4.4); g.closePath(); g.fill();
    });
  }
  function sCrate(id) {
    return mk('crate' + id, T, T + 16, 0, 16, function (g) {
      var i, w = T - 6, P = crp(id);
      g.lineJoin = 'round'; g.lineCap = 'round';
      rr(g, 3, 6, w, T - 9, 6); fs(g, P.side, P.ol, 2);
      rr(g, 3, -4, w, T - 10, 6); fs(g, P.top, P.ol, 2);
      g.strokeStyle = P.plank; g.lineWidth = 1.5; g.beginPath();
      for (i = 1; i < 4; i++) { g.moveTo(3 + i * w / 4, -2); g.lineTo(3 + i * w / 4, T - 16); }
      g.stroke();
      g.strokeStyle = P.band; g.lineWidth = 4;
      rr(g, 6.5, -0.5, w - 7, T - 17, 4); g.stroke();
      if (id === 'candy') { // 리본
        g.fillStyle = P.band; g.fillRect(T / 2 - 3, -3, 6, T - 12); g.fillRect(T / 2 - 3, T - 6, 6, 8);
        el(g, T / 2 - 7, -5, 6, 4, -0.4); fs(g, '#fff3fa', '#c2407e', 1.3); el(g, T / 2 + 7, -5, 6, 4, 0.4); fs(g, '#fff3fa', '#c2407e', 1.3);
      } else if (id === 'coral') { // 보물상자 띠
        g.fillStyle = P.band; g.fillRect(9, -3, 5, T - 12); g.fillRect(T - 14, -3, 5, T - 12); g.fillRect(9, 6, 5, T - 12); g.fillRect(T - 14, 6, 5, T - 12);
        g.strokeStyle = '#9a7010'; g.lineWidth = 1; g.strokeRect(9, -3, 5, T - 3); g.strokeRect(T - 14, -3, 5, T - 3);
      }
      g.fillStyle = 'rgba(255,255,255,.3)'; rr(g, 7, -1.5, w - 8, 3, 1.5); g.fill();
      el(g, T / 2, T / 2 - 9, 10, 10); fs(g, '#3fd66c', '#0f5a2a', 1.8);
      boltPath(g, T / 2, T / 2 - 9, 0.9); fs(g, '#fff36b', '#7a5a00', 1.2);
      g.fillStyle = P.ol;
      el(g, 8.5, 1.5, 1.4, 1.4); g.fill(); el(g, T - 8.5, 1.5, 1.4, 1.4); g.fill(); el(g, 8.5, T - 19.5, 1.4, 1.4); g.fill(); el(g, T - 8.5, T - 19.5, 1.4, 1.4); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(5, T - 14); g.lineTo(T - 5, T - 14); g.stroke();
      // 윗덮개(맵마다)
      if (id === 'snow') { g.fillStyle = '#fff'; rr(g, 4, -7, w - 2, 8, 4); g.fill(); for (i = 0; i < 3; i++) { el(g, 11 + i * 13, -1, 5.5, 3.6); g.fill(); } }
      else if (id === 'forest') { el(g, 10, -4, 8, 4); fs(g, '#5f9a44', '#2f5a24', 1.2); el(g, T - 12, -3, 6, 3.4); fs(g, '#6fae4f', '#2f5a24', 1.2); mush(g, T - 10, -6, 0.8, '#e8524a', '#fff'); }
      else if (id === 'autumn') { for (i = 0; i < 4; i++) maple(g, 9 + i * 10, -3 + (i % 2) * 3, 4.5, i * 1.3, ['#e8552b', '#f7c93a', '#f59a2a', '#c9402a'][i], 'rgba(110,40,10,.6)'); }
      else if (id === 'grass') { el(g, 9, -3, 6, 3.6); fs(g, '#57b54c', '#2f6a2a', 1.2); el(g, 15, -5, 4.5, 3); fs(g, '#6fc45f', '#2f6a2a', 1.2); }
    });
  }
  // 반짝이 빛 동그라미(한 번 만들어 두고 크기만 바꿔 쓴다)
  function glow(col) {
    var k = 'G' + col, s = sprites[k];
    if (!s) {
      s = mkc(64, 64); var g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(' + col + ',1)'); gr.addColorStop(0.35, 'rgba(' + col + ',.45)'); gr.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites[k] = s;
    }
    return s;
  }
  function label(s) { // 이름표는 한 번만 그려 둔다
    return mk('N' + s, 96, 18, 48, 9, function (g) {
      g.font = '800 11px ' + TF; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 3; g.strokeStyle = 'rgba(30,20,50,.85)'; g.lineJoin = 'round'; g.strokeText(s, 0, 0);
      g.fillStyle = '#fff'; g.fillText(s, 0, 0);
    });
  }

  // ---- 새 판: 맵 그림(바닥·물·벽 / 풀숲 / 작은 지도)을 만든다 ----
  function tt(m, x, y) { return x < 0 || y < 0 || x >= m.w || y >= m.h ? 1 : m.t[y * m.w + x]; }

  function decor(g, id, th, px, py, r, rnd, L) {
    var x = px + 10 + rnd() * 28, y = py + 14 + rnd() * 20, i, c;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (id === 'grass') {
      if (r < 0.13) L.tufts.push({ x: x, y: y + 4, p: rnd() * 6 });
      else if (r < 0.3) {
        g.strokeStyle = shade(th.f1, -0.26); g.lineWidth = 2; g.beginPath();
        g.moveTo(x - 3, y); g.lineTo(x - 5, y - 6); g.moveTo(x, y); g.lineTo(x, y - 8); g.moveTo(x + 3, y); g.lineTo(x + 5, y - 6); g.stroke();
      } else if (r < 0.41) {
        c = ['#ffffff', '#ffd1e3', '#fff3a0', '#e0c8ff'][Math.floor(rnd() * 4)];
        g.fillStyle = 'rgba(40,90,30,.25)'; el(g, x + 1, y + 2.5, 5, 2.4); g.fill();
        g.fillStyle = c;
        for (i = 0; i < 5; i++) { el(g, x + Math.cos(i * 1.257) * 3.3, y + Math.sin(i * 1.257) * 3.3, 2.4, 2.4); g.fill(); }
        el(g, x, y, 2, 2); fs(g, '#ffb21e');
      } else if (r < 0.48) {
        g.fillStyle = 'rgba(40,90,30,.22)'; el(g, x + 1, y + 3, 6.5, 3); g.fill();
        el(g, x, y, 5.5, 4); fs(g, '#cfc9bb', '#8d8676', 1.3);
        g.fillStyle = 'rgba(255,255,255,.6)'; el(g, x - 1.5, y - 1.4, 2.2, 1); g.fill();
        if (rnd() < 0.5) { el(g, x + 7, y + 2, 3, 2.3); fs(g, '#dcd6c8', '#8d8676', 1.2); }
      } else if (r < 0.53) {
        g.fillStyle = 'rgba(190,150,95,.5)'; el(g, x, y, 15, 9, rnd() - 0.5); g.fill();
        g.fillStyle = 'rgba(150,110,60,.5)';
        for (i = 0; i < 4; i++) { el(g, x - 9 + rnd() * 18, y - 5 + rnd() * 10, 1.4, 1.1); g.fill(); }
      } else if (r < 0.59) {
        g.fillStyle = shade(th.f1, -0.2);
        for (i = 0; i < 3; i++) { el(g, x + Math.cos(i * 2.094 - 1.57) * 3, y + Math.sin(i * 2.094 - 1.57) * 3, 2.8, 2.8); g.fill(); }
      }
    } else if (id === 'sand') {
      if (r < 0.24) {
        g.strokeStyle = shade(th.f1, -0.13); g.lineWidth = 2; g.beginPath();
        g.moveTo(x - 14, y); g.quadraticCurveTo(x - 7, y - 5, x, y); g.quadraticCurveTo(x + 7, y + 5, x + 14, y);
        g.moveTo(x - 8, y + 8); g.quadraticCurveTo(x - 2, y + 4, x + 5, y + 8); g.stroke();
      } else if (r < 0.34) {
        g.fillStyle = 'rgba(120,80,30,.22)'; el(g, x + 1, y + 3, 6.5, 3); g.fill();
        el(g, x, y, 5.5, 4); fs(g, '#d9b98a', '#8f6a3a', 1.3);
        g.fillStyle = 'rgba(255,255,255,.5)'; el(g, x - 1.5, y - 1.4, 2.2, 1); g.fill();
        if (rnd() < 0.5) { el(g, x - 7, y + 3, 2.8, 2.2); fs(g, '#c9a878', '#8f6a3a', 1.2); }
      } else if (r < 0.39) {
        g.strokeStyle = shade(th.f1, -0.3); g.lineWidth = 1.4; g.beginPath();
        g.moveTo(x - 9, y - 4); g.lineTo(x - 3, y); g.lineTo(x - 5, y + 5); g.moveTo(x - 3, y); g.lineTo(x + 6, y - 2); g.lineTo(x + 10, y + 3); g.stroke();
      } else if (r < 0.43) {
        starPath(g, x, y, 6, 2.6, 5, rnd() * 6); fs(g, '#ff9f8a', '#b55a48', 1.2);
      } else if (r < 0.5) {
        g.strokeStyle = '#a99a4a'; g.lineWidth = 1.8; g.beginPath();
        g.moveTo(x, y + 4); g.lineTo(x - 5, y - 5); g.moveTo(x, y + 4); g.lineTo(x, y - 7); g.moveTo(x, y + 4); g.lineTo(x + 5, y - 5); g.stroke();
      } else if (r < 0.54) {
        g.fillStyle = shade(th.f1, 0.3); el(g, x, y, 13, 7, rnd() - 0.5); g.fill();
      }
    } else if (id !== 'snow') decor2(g, id, th, x, y, r, rnd, L);
    else {
      if (r < 0.22) {
        g.strokeStyle = shade(th.f2, -0.12); g.lineWidth = 2; g.beginPath();
        g.arc(x, y + 8, 12, 1.15 * PI, 1.85 * PI); g.moveTo(x + 14, y + 10); g.arc(x + 6, y + 12, 8, 1.2 * PI, 1.8 * PI, false); g.stroke();
      } else if (r < 0.32) L.spark.push({ x: x, y: y, p: rnd() * 6 });
      else if (r < 0.39) {
        g.fillStyle = 'rgba(160,210,245,.6)'; el(g, x, y, 14, 8, rnd() - 0.5); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 7, y + 1); g.lineTo(x - 1, y - 3); g.moveTo(x + 1, y + 2); g.lineTo(x + 6, y - 1); g.stroke();
      } else if (r < 0.45) {
        g.fillStyle = 'rgba(70,100,140,.2)'; el(g, x + 1, y + 3.5, 7, 3); g.fill();
        el(g, x, y, 6, 4.5); fs(g, '#9aa9bf', '#5d6c86', 1.3);
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - 1.6, 5.4, 3.2, 0, PI, PI2); g.fill();
      } else if (r < 0.5) {
        g.fillStyle = shade(th.f2, -0.1);
        for (i = 0; i < 3; i++) { el(g, x - 8 + i * 8, y + (i % 2 ? 4 : -3), 2.6, 3.4, 0.3); g.fill(); }
      }
    }
  }

  // ---- 새 맵 꾸밈 그림 ----
  function maple(g, x, y, r, rot, col, ol) { // 단풍잎
    starPath(g, x, y, r, r * 0.52, 5, rot); fs(g, col, ol, 1);
    g.strokeStyle = ol; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(rot) * r * 1.1, y - Math.sin(rot) * r * 1.1); g.stroke();
  }
  function mush(g, x, y, k, cap, dot) { // 버섯
    g.fillStyle = 'rgba(30,40,20,.22)'; el(g, x + 1, y + 6 * k, 7 * k, 2.6 * k); g.fill();
    rr(g, x - 2.6 * k, y - 1 * k, 5.2 * k, 7 * k, 2 * k); fs(g, '#fff6e6', '#7a5a3a', 1.1);
    g.beginPath(); g.ellipse(x, y - 1 * k, 7.5 * k, 6 * k, 0, PI, PI2); g.closePath(); fs(g, cap, shade(cap, -0.45), 1.3);
    g.fillStyle = dot; el(g, x - 3 * k, y - 4 * k, 1.5 * k, 1.3 * k); g.fill(); el(g, x + 2.5 * k, y - 3.2 * k, 1.2 * k, 1.1 * k); g.fill(); el(g, x, y - 5.6 * k, 1, 0.9); g.fill();
  }
  function lolly(g, x, y, k, col) { // 막대사탕(위에서 본 모양)
    g.strokeStyle = '#fffaf2'; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9 * k, y + 8 * k); g.stroke();
    el(g, x, y, 7 * k, 7 * k); fs(g, col, shade(col, -0.4), 1.3);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6 * k; g.beginPath(); g.arc(x, y, 4.3 * k, 0.4, 4.4); g.stroke();
    g.beginPath(); g.arc(x, y, 1.8 * k, 2, 5.6); g.stroke();
  }
  function shell(g, x, y, k, col) { // 조개
    g.beginPath(); g.moveTo(x, y + 5 * k); g.arc(x, y + 5 * k, 7 * k, PI * 1.12, PI * 1.88); g.closePath(); fs(g, col, shade(col, -0.4), 1.2);
    g.strokeStyle = shade(col, -0.25); g.lineWidth = 1; g.beginPath();
    for (var i = -2; i <= 2; i++) { g.moveTo(x, y + 5 * k); g.lineTo(x + i * 2.6 * k, y - 1.2 * k); }
    g.stroke();
  }
  function decor2(g, id, th, x, y, r, rnd, L) {
    var i, c;
    if (id === 'candy') {
      if (r < 0.16) { // 스프링클
        g.lineWidth = 2.4;
        for (i = 0; i < 4; i++) {
          var a = rnd() * 6, sx = x - 8 + rnd() * 16, sy = y - 6 + rnd() * 12;
          g.strokeStyle = SPR[Math.floor(rnd() * SPR.length)]; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4); g.stroke();
        }
      } else if (r < 0.24) { // 사탕
        c = SPR[Math.floor(rnd() * 4)];
        g.fillStyle = 'rgba(150,60,110,.18)'; el(g, x + 1, y + 4, 9, 2.8); g.fill();
        g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x - 10, y - 4); g.lineTo(x - 10, y + 4); g.closePath(); fs(g, c, shade(c, -0.4), 1.1);
        g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + 10, y - 4); g.lineTo(x + 10, y + 4); g.closePath(); fs(g, c, shade(c, -0.4), 1.1);
        el(g, x, y, 6, 4.6); fs(g, c, shade(c, -0.4), 1.3);
        g.fillStyle = 'rgba(255,255,255,.7)'; el(g, x - 1.6, y - 1.6, 2.2, 1.1); g.fill();
      } else if (r < 0.3) lolly(g, x, y, 0.9, SPR[Math.floor(rnd() * 4)]);
      else if (r < 0.36) { // 하트
        g.fillStyle = 'rgba(255,120,170,.55)'; g.beginPath();
        g.moveTo(x, y + 5); g.bezierCurveTo(x - 9, y - 1, x - 4, y - 8, x, y - 3); g.bezierCurveTo(x + 4, y - 8, x + 9, y - 1, x, y + 5); g.fill();
      } else if (r < 0.42) { g.fillStyle = 'rgba(255,255,255,.55)'; el(g, x, y, 9, 6, rnd()); g.fill(); }
    } else if (id === 'forest') {
      if (r < 0.15) L.tufts.push({ x: x, y: y + 4, p: rnd() * 6 });
      else if (r < 0.24) { mush(g, x, y, 0.9, rnd() < 0.6 ? '#e8524a' : '#f0a23a', '#fff'); if (rnd() < 0.5) mush(g, x + 9, y + 4, 0.6, '#e8524a', '#fff'); }
      else if (r < 0.33) { // 이끼
        g.fillStyle = 'rgba(40,90,40,.28)'; el(g, x, y, 14, 8, rnd() - 0.5); g.fill();
        g.fillStyle = 'rgba(120,180,80,.35)'; el(g, x - 3, y - 2, 7, 3.5, 0.3); g.fill();
      } else if (r < 0.4) {
        g.fillStyle = 'rgba(30,60,20,.25)'; el(g, x + 1, y + 3, 6.5, 3); g.fill();
        el(g, x, y, 5.5, 4); fs(g, '#9aa68e', '#5d6a52', 1.3);
        g.fillStyle = 'rgba(120,190,90,.8)'; el(g, x - 1, y - 2.4, 3.6, 1.6); g.fill();
      } else if (r < 0.46) { // 작은 파란 꽃
        for (i = 0; i < 3; i++) { var bx = x - 6 + i * 6, by = y + (i % 2 ? 3 : -2); g.fillStyle = '#8fc8ff'; for (var q = 0; q < 4; q++) { el(g, bx + Math.cos(q * 1.57) * 2, by + Math.sin(q * 1.57) * 2, 1.7, 1.7); g.fill(); } g.fillStyle = '#fff6a0'; el(g, bx, by, 1.1, 1.1); g.fill(); }
      } else if (r < 0.52) { g.fillStyle = 'rgba(70,110,40,.5)'; for (i = 0; i < 4; i++) { el(g, x - 8 + rnd() * 16, y - 6 + rnd() * 12, 3, 1.6, rnd() * 3); g.fill(); } }
    } else if (id === 'coral') {
      if (r < 0.14) L.tufts.push({ x: x, y: y + 4, p: rnd() * 6 });
      else if (r < 0.22) shell(g, x, y, 1, ['#ffd1c4', '#fff0d0', '#ffc2dc'][Math.floor(rnd() * 3)]);
      else if (r < 0.29) { starPath(g, x, y, 7.5, 3.2, 5, rnd() * 6); fs(g, rnd() < 0.5 ? '#ff9a5a' : '#ff7fa8', '#b5483a', 1.2); g.fillStyle = 'rgba(255,255,255,.6)'; el(g, x, y, 1.4, 1.4); g.fill(); }
      else if (r < 0.4) {
        g.strokeStyle = shade(th.f1, -0.1); g.lineWidth = 2; g.beginPath();
        g.moveTo(x - 14, y); g.quadraticCurveTo(x - 7, y - 4, x, y); g.quadraticCurveTo(x + 7, y + 4, x + 14, y); g.stroke();
      } else if (r < 0.46) {
        g.fillStyle = 'rgba(20,80,100,.18)'; el(g, x + 1, y + 3, 6.5, 3); g.fill();
        el(g, x, y, 5.5, 4); fs(g, '#b9c9cf', '#6a8088', 1.3);
        if (rnd() < 0.6) { el(g, x + 7, y + 2, 3, 2.3); fs(g, '#d0dde0', '#6a8088', 1.2); }
      } else if (r < 0.5) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; for (i = 0; i < 3; i++) { g.beginPath(); g.arc(x + i * 4, y - i * 5, 2 + i * 0.6, 0, PI2); g.stroke(); } }
    } else if (id === 'autumn') {
      if (r < 0.26) { for (i = 0; i < 1 + Math.floor(rnd() * 3); i++) maple(g, x - 8 + rnd() * 16, y - 6 + rnd() * 12, 4.5 + rnd() * 2, rnd() * 6, ['#e8552b', '#f59a2a', '#f7c93a', '#c9402a'][Math.floor(rnd() * 4)], 'rgba(110,40,10,.6)'); }
      else if (r < 0.32) { // 도토리
        el(g, x, y + 1.5, 3.6, 4.4); fs(g, '#c98a4a', '#6a3a1a', 1.2);
        g.beginPath(); g.ellipse(x, y - 1, 4.4, 3, 0, PI, PI2); g.closePath(); fs(g, '#7a4a24', '#4a2a10', 1.1);
        g.strokeStyle = '#4a2a10'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 1, y - 6); g.stroke();
      } else if (r < 0.42) L.tufts.push({ x: x, y: y + 4, p: rnd() * 6 });
      else if (r < 0.47) {
        g.fillStyle = 'rgba(110,70,20,.22)'; el(g, x + 1, y + 3, 6.5, 3); g.fill();
        el(g, x, y, 5.5, 4); fs(g, '#d8c3a0', '#8f7650', 1.3);
      } else if (r < 0.51) { // 작은 호박
        g.fillStyle = 'rgba(110,70,20,.25)'; el(g, x + 1, y + 6, 9, 3); g.fill();
        el(g, x - 3.5, y, 5, 6); fs(g, '#f08a2a', '#9a4a10', 1.2); el(g, x + 3.5, y, 5, 6); fs(g, '#f08a2a', '#9a4a10', 1.2); el(g, x, y, 5, 6.4); fs(g, '#ff9f3a', '#9a4a10', 1.2);
        g.strokeStyle = '#4f7a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 1.5, y - 9); g.stroke();
      }
    }
  }
  // 바깥 테두리 벽 위에 올리는 큰 꾸밈(나무·선인장·막대사탕 …)
  function edgeProp(g, id, th, x, y, rnd) {
    var i, k = 0.85 + rnd() * 0.3, c;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.fillStyle = 'rgba(20,10,30,.18)'; el(g, x + 3, y + 10, 18 * k, 7 * k); g.fill();
    if (id === 'grass' || id === 'autumn' || id === 'forest') {
      var c1 = id === 'grass' ? '#3f9b3a' : id === 'autumn' ? (rnd() < 0.5 ? '#e0642c' : '#f2a032') : '#2b6e43';
      var c2 = shade(c1, 0.22), ol = shade(c1, -0.45);
      if (id === 'forest' && rnd() < 0.4) { mush(g, x, y + 4, 2, '#e8524a', '#fff'); return; }
      var bl = [[-9, 2, 11], [9, 2, 11], [0, -6, 13], [0, 6, 10]];
      for (i = 0; i < bl.length; i++) { el(g, x + bl[i][0] * k, y + bl[i][1] * k, bl[i][2] * k + 2, bl[i][2] * k + 2); fs(g, ol); }
      for (i = 0; i < bl.length; i++) { el(g, x + bl[i][0] * k, y + bl[i][1] * k, bl[i][2] * k, bl[i][2] * k); fs(g, i % 2 ? c1 : c2); }
      g.fillStyle = 'rgba(255,255,255,.25)'; el(g, x - 4 * k, y - 10 * k, 6 * k, 3.5 * k, -0.4); g.fill();
      if (id === 'grass' && rnd() < 0.6) for (i = 0; i < 3; i++) { el(g, x - 8 + i * 7, y + (i % 2 ? 4 : -2), 2.6, 2.6); fs(g, '#ff5a6e', '#9c2238', 1); }
      if (id === 'autumn') for (i = 0; i < 3; i++) maple(g, x - 9 + rnd() * 18, y - 8 + rnd() * 16, 3.5, rnd() * 6, '#ffd23f', 'rgba(110,40,10,.6)');
    } else if (id === 'sand') { // 선인장
      g.fillStyle = '#5fae4a'; g.strokeStyle = '#2f6a2a'; g.lineWidth = 1.8;
      rr(g, x - 6 * k, y - 14 * k, 12 * k, 26 * k, 6 * k); g.fill(); g.stroke();
      rr(g, x - 15 * k, y - 6 * k, 7 * k, 12 * k, 3.5 * k); g.fill(); g.stroke();
      rr(g, x + 8 * k, y - 10 * k, 7 * k, 12 * k, 3.5 * k); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.3)'; rr(g, x - 3.5 * k, y - 12 * k, 3 * k, 18 * k, 1.5); g.fill();
      if (rnd() < 0.5) { for (i = 0; i < 5; i++) { el(g, x + Math.cos(i * 1.257) * 3, y - 14 * k + Math.sin(i * 1.257) * 3, 2.2, 2.2); fs(g, '#ff7fa8'); } }
    } else if (id === 'snow') { // 눈 덮인 전나무
      for (i = 0; i < 3; i++) {
        var w = (15 - i * 4) * k, yy = y + 8 * k - i * 8 * k;
        g.beginPath(); g.moveTo(x - w, yy); g.lineTo(x, yy - 12 * k); g.lineTo(x + w, yy); g.closePath(); fs(g, '#3f8a6a', '#24523e', 1.6);
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - w * 0.55, yy - 5 * k); g.lineTo(x, yy - 12 * k); g.lineTo(x + w * 0.55, yy - 5 * k); g.quadraticCurveTo(x, yy - 3 * k, x - w * 0.55, yy - 5 * k); g.fill();
      }
    } else if (id === 'candy') {
      c = SPR[Math.floor(rnd() * 4)];
      if (rnd() < 0.5) lolly(g, x, y - 2, 1.8, c);
      else { // 지팡이 사탕
        g.lineWidth = 6 * k; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x - 2, y + 12); g.lineTo(x - 2, y - 6); g.arc(x + 5, y - 6, 7, PI, 0); g.stroke();
        g.lineWidth = 6 * k; g.strokeStyle = c; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(x - 2, y + 12); g.lineTo(x - 2, y - 6); g.arc(x + 5, y - 6, 7, PI, 0); g.stroke(); g.setLineDash([]);
      }
    } else if (id === 'coral') { // 산호 가지
      c = rnd() < 0.5 ? '#ff8fa3' : '#ffb35a';
      g.strokeStyle = shade(c, -0.35); g.lineWidth = 7 * k;
      var br = [[0, 12, 0, -10], [0, 2, -10, -8], [0, 4, 10, -6], [-10, -8, -13, -14], [10, -6, 13, -12]];
      for (var pass = 0; pass < 2; pass++) {
        g.beginPath();
        for (i = 0; i < br.length; i++) { g.moveTo(x + br[i][0] * k, y + br[i][1] * k); g.lineTo(x + br[i][2] * k, y + br[i][3] * k); }
        g.stroke(); g.strokeStyle = c; g.lineWidth = 4.4 * k;
      }
      g.fillStyle = 'rgba(255,255,255,.55)'; el(g, x - 1, y - 9 * k, 1.4, 1.4); g.fill(); el(g, x - 12 * k, y - 13 * k, 1.2, 1.2); g.fill();
    }
  }
  // 상자 그림: 맵마다 생김새만 다르다(깨는 규칙은 같다)
  var CRP = {
    def: { side: '#7a4a20', top: '#d19a56', ol: '#4a2a10', band: '#9a6a30', plank: 'rgba(122,74,32,.55)', bit: '#8a5a2b' },
    candy: { side: '#c2407e', top: '#ff8fc4', ol: '#7a1f4a', band: '#fff3fa', plank: 'rgba(255,255,255,.3)', bit: '#ffd1e8' },
    coral: { side: '#4a3a5a', top: '#8a6aa0', ol: '#2a1a3a', band: '#f2c23a', plank: 'rgba(42,26,58,.45)', bit: '#f2c23a' },
    forest: { side: '#5a3a1a', top: '#a87a4a', ol: '#3a220c', band: '#7a5a30', plank: 'rgba(90,58,26,.55)', bit: '#6a8a3a' },
    autumn: { side: '#8a3a1a', top: '#e08a4a', ol: '#4a1a0a', band: '#b4602a', plank: 'rgba(138,58,26,.5)', bit: '#f2a032' }
  };
  function crp(id) { return CRP[id] || CRP.def; }

  R.setWorld = function (W) {
    var m = W.map, th = m.def.theme, id = m.def.id, w = m.w * T, h = m.h * T, x, y, i, px, py, t;
    var rnd = rng((m.def.seed || 1) * 7 + 3);
    var L = { th: th, id: id, tufts: [], spark: [], water: [] };
    var base = mkc(w, h), g = base.getContext('2d');
    // 바닥: 둥근 무늬 + 얼룩 + 작은 꾸밈
    g.fillStyle = th.f1; g.fillRect(0, 0, w, h);
    g.fillStyle = th.f2;
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) if ((x + y) % 2) { rr(g, x * T + 1.5, y * T + 1.5, T - 3, T - 3, 13); g.fill(); }
    for (i = 0; i < 240; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.02)';
      el(g, rnd() * w, rnd() * h, 22 + rnd() * 50, 14 + rnd() * 30, rnd() * 3); g.fill();
    }
    // 맵마다 바닥 무늬를 한 겹 더
    if (id === 'candy') { // 물방울 무늬
      g.fillStyle = 'rgba(255,255,255,.5)';
      for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) if (!((x + y) % 2)) { el(g, x * T + 12, y * T + 12, 4, 4); g.fill(); el(g, x * T + 36, y * T + 36, 3, 3); g.fill(); }
    } else if (id === 'coral') { // 모래 물결
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.beginPath();
      for (y = 20; y < h; y += 44) { g.moveTo(0, y); for (x = 0; x <= w; x += 24) g.quadraticCurveTo(x + 6, y + ((x / 24) % 2 ? 6 : -6), x + 12, y); }
      g.stroke();
    } else if (id === 'forest') { // 그늘진 이끼
      for (i = 0; i < 90; i++) { g.fillStyle = i % 3 ? 'rgba(30,70,30,.08)' : 'rgba(150,200,90,.08)'; el(g, rnd() * w, rnd() * h, 30 + rnd() * 60, 18 + rnd() * 30, rnd() * 3); g.fill(); }
    } else if (id === 'autumn') { // 갈색 밭고랑
      g.strokeStyle = 'rgba(160,100,40,.12)'; g.lineWidth = 6; g.beginPath();
      for (x = -h; x < w; x += 70) { g.moveTo(x, h); g.lineTo(x + h, 0); }
      g.stroke();
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== 0) continue;
      decor(g, id, th, x * T, y * T, rnd(), rnd, L);
    }
    // 벽·풀숲 그림자(한 장에 모아 한 번에 얹어 겹쳐도 진해지지 않게)
    var sh = mkc(w, h), sg = sh.getContext('2d');
    sg.fillStyle = '#000';
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      t = m.t[y * m.w + x];
      if (t === 1) { rr(sg, x * T + 5, y * T + 2, T + 3, T + 8, 8); sg.fill(); }
      else if (t === 2) { el(sg, x * T + 27, y * T + 31, 27, 23); sg.fill(); }
    }
    g.globalAlpha = 0.17; g.drawImage(sh, 0, 0); g.globalAlpha = 1;
    sh.width = sh.height = 1;
    // 물
    var k = 3, cs;
    function corners(kind) {
      var u = tt(m, x, y - 1) !== kind, d = tt(m, x, y + 1) !== kind, l = tt(m, x - 1, y) !== kind, r = tt(m, x + 1, y) !== kind;
      return { u: u, d: d, l: l, r: r };
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== k) continue;
      cs = corners(k); px = x * T; py = y * T;
      g.fillStyle = shade(th.f1, -0.3);
      rr4(g, px - 4, py - 4, T + 8, T + 8, cs.u && cs.l ? 18 : 0, cs.u && cs.r ? 18 : 0, cs.d && cs.r ? 18 : 0, cs.d && cs.l ? 18 : 0); g.fill();
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== k) continue;
      cs = corners(k); px = x * T; py = y * T;
      g.fillStyle = shade(th.water, 0.3);
      rr4(g, px, py, T, T, cs.u && cs.l ? 15 : 0, cs.u && cs.r ? 15 : 0, cs.d && cs.r ? 15 : 0, cs.d && cs.l ? 15 : 0); g.fill();
      L.water.push({ x: px + T / 2, y: py + T / 2, p: rnd() * 6 });
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== k) continue;
      cs = corners(k); px = x * T; py = y * T;
      var ix = px + (cs.l ? 4 : 0), iy = py + (cs.u ? 5 : 0), iw = T - (cs.l ? 4 : 0) - (cs.r ? 4 : 0), ih = T - (cs.u ? 5 : 0) - (cs.d ? 3 : 0);
      g.fillStyle = th.water;
      rr4(g, ix, iy, iw, ih, cs.u && cs.l ? 12 : 0, cs.u && cs.r ? 12 : 0, cs.d && cs.r ? 12 : 0, cs.d && cs.l ? 12 : 0); g.fill();
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== k) continue;
      cs = corners(k); px = x * T; py = y * T;
      g.fillStyle = shade(th.water, -0.1);
      rr4(g, px + (cs.l ? 12 : 0), py + (cs.u ? 13 : 0), T - (cs.l ? 12 : 0) - (cs.r ? 12 : 0), T - (cs.u ? 13 : 0) - (cs.d ? 11 : 0),
        cs.u && cs.l ? 9 : 0, cs.u && cs.r ? 9 : 0, cs.d && cs.r ? 9 : 0, cs.d && cs.l ? 9 : 0); g.fill();
      var rv = rnd();
      if (id === 'grass' && rv < 0.3) { // 연잎
        var lx = px + 14 + rnd() * 20, ly = py + 16 + rnd() * 18;
        g.beginPath(); g.moveTo(lx, ly); g.arc(lx, ly, 8, 0.3, PI2 - 0.2); g.closePath(); fs(g, '#5fbf52', '#2f7a34', 1.4);
        if (rv < 0.12) { g.fillStyle = '#ffb3d1'; for (i = 0; i < 5; i++) { el(g, lx + Math.cos(i * 1.257) * 2.6, ly + Math.sin(i * 1.257) * 2.6 - 1, 2, 2); g.fill(); } el(g, lx, ly - 1, 1.5, 1.5); fs(g, '#fff3a0'); }
      } else if (id === 'snow' && rv < 0.3) { // 얼음 조각
        var fx = px + 12 + rnd() * 22, fy = py + 16 + rnd() * 18;
        g.beginPath(); g.moveTo(fx - 8, fy); g.lineTo(fx - 3, fy - 6); g.lineTo(fx + 7, fy - 4); g.lineTo(fx + 9, fy + 3); g.lineTo(fx - 2, fy + 6); g.closePath(); fs(g, '#f2fbff', '#9fcdea', 1.3);
      } else if (rv < 0.3 && id !== 'sand') {
        var wx = px + 12 + rnd() * 22, wy = py + 14 + rnd() * 18;
        if (id === 'candy') { rr(g, wx - 6, wy - 5, 12, 10, 4); fs(g, '#fff4fa', '#d98ab4', 1.3); g.fillStyle = '#ffc4e1'; rr(g, wx - 6, wy - 1, 12, 3, 1); g.fill(); }
        else if (id === 'forest') { g.beginPath(); g.moveTo(wx, wy); g.arc(wx, wy, 8, 0.3, PI2 - 0.2); g.closePath(); fs(g, '#3f8a4a', '#1f5a2a', 1.4); if (rv < 0.1) { el(g, wx, wy - 1, 2.5, 2.5); fs(g, '#fff6a0'); } }
        else if (id === 'autumn') maple(g, wx, wy, 6, rnd() * 6, '#f59a2a', 'rgba(110,40,10,.6)');
        else if (id === 'coral') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.3; g.beginPath(); g.arc(wx, wy, 3, 0, PI2); g.moveTo(wx + 9, wy - 6); g.arc(wx + 7, wy - 6, 2, 0, PI2); g.stroke(); }
      }
    }
    // 벽: 옆면 + 윗면(위로 12 올려 그려 두께가 보이게)
    var dk = shade(th.wall, -0.42), U, D, Lf, Rt, yt, yb, tl, tr;
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== 1) continue;
      px = x * T; py = y * T;
      U = tt(m, x, y - 1) === 1; D = tt(m, x, y + 1) === 1; Lf = tt(m, x - 1, y) === 1; Rt = tt(m, x + 1, y) === 1;
      yt = py - LIFT; yb = D ? py + T - LIFT : py + T; tl = !U && !Lf; tr = !U && !Rt;
      if (!D) {
        g.fillStyle = th.wall; rr4(g, px, py + T - LIFT - 8, T, LIFT + 8, 0, 0, Rt ? 0 : 5, Lf ? 0 : 5); g.fill();
        g.fillStyle = 'rgba(0,0,0,.2)'; rr4(g, px, py + T - 5, T, 5, 0, 0, Rt ? 0 : 5, Lf ? 0 : 5); g.fill();
        g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(px + (y % 2 ? 15 : 31), py + T - LIFT, 2, LIFT);
        if (id === 'snow') { // 고드름
          g.fillStyle = '#eef8ff';
          for (i = 0; i < 3; i++) { var qx = px + 6 + i * 15 + rnd() * 5; g.beginPath(); g.moveTo(qx - 3, py + T - LIFT); g.lineTo(qx, py + T - LIFT + 5 + rnd() * 5); g.lineTo(qx + 3, py + T - LIFT); g.fill(); }
        } else if (id === 'candy') { // 크림이 흘러내림
          g.fillStyle = '#fff4fa';
          for (i = 0; i < 3; i++) { var dx2 = px + 7 + i * 15 + rnd() * 4, dl = 4 + rnd() * 8; rr(g, dx2 - 3, py + T - LIFT - 2, 6, dl + 2, 3); g.fill(); }
        } else if (id === 'forest') { // 이끼 덩굴
          g.strokeStyle = '#4f8a3a'; g.lineWidth = 2;
          if (rnd() < 0.6) { var vx2 = px + 8 + rnd() * 30; g.beginPath(); g.moveTo(vx2, py + T - LIFT); g.quadraticCurveTo(vx2 + 4, py + T - LIFT + 6, vx2, py + T - 3); g.stroke(); el(g, vx2 + 2, py + T - LIFT + 5, 2.4, 1.6, 0.5); fs(g, '#6fae4f'); }
        }
      }
      g.fillStyle = th.top; rr4(g, px, yt, T, T, tl ? 9 : 0, tr ? 9 : 0, 0, 0); g.fill();
      if (rnd() < 0.5) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(px, yt + T / 2, T, T / 2); }
      // 블록 이음매
      if (id === 'snow') {
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
        g.moveTo(px + 10, yt + 30); g.lineTo(px + 22, yt + 18); g.moveTo(px + 26, yt + 38); g.lineTo(px + 38, yt + 26); g.stroke();
      } else if (id === 'candy') { // 사탕 줄무늬
        g.save(); g.beginPath(); g.rect(px, yt, T, T); g.clip();
        g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 7; g.beginPath();
        for (i = -1; i < 3; i++) { g.moveTo(px + i * 24 - 4, yt + T + 4); g.lineTo(px + i * 24 + T + 4, yt - 4); }
        g.stroke(); g.restore();
        if (!U && !D && !Lf && !Rt) { el(g, px + T / 2, yt + T / 2, 9, 9); fs(g, '#fff4fa', dk, 1.5); g.strokeStyle = th.wall; g.lineWidth = 2.4; g.beginPath(); g.arc(px + T / 2, yt + T / 2, 5, 0.3, 5.2); g.stroke(); }
      } else if (id === 'coral') { // 구멍 송송 산호 바위
        for (i = 0; i < 6; i++) { var hx2 = px + 7 + rnd() * 34, hy2 = yt + 8 + rnd() * 32; el(g, hx2, hy2, 2.6, 2.2); fs(g, 'rgba(120,30,50,.28)'); el(g, hx2 - 0.6, hy2 - 1.4, 1.6, 0.8); fs(g, 'rgba(255,255,255,.35)'); }
      } else {
        var vx = y % 2 ? 16 : 32;
        g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 1.6; g.beginPath();
        g.moveTo(px, yt + T / 2); g.lineTo(px + T, yt + T / 2);
        g.moveTo(px + vx, yt + (U ? 0 : 2)); g.lineTo(px + vx, yt + T / 2);
        g.moveTo(px + T - vx, yt + T / 2); g.lineTo(px + T - vx, yt + T); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.2; g.beginPath();
        g.moveTo(px + 1, yt + T / 2 + 1.6); g.lineTo(px + T - 1, yt + T / 2 + 1.6); g.stroke();
        g.fillStyle = 'rgba(0,0,0,.1)';
        for (i = 0; i < 3; i++) { el(g, px + 5 + rnd() * 38, yt + 6 + rnd() * 36, 1.2, 1); g.fill(); }
      }
      // 모서리 밝기
      if (!U) { g.fillStyle = 'rgba(255,255,255,.32)'; rr(g, px + (tl ? 6 : 0), yt + 2.5, T - (tl ? 6 : 0) - (tr ? 6 : 0), 4, 2); g.fill(); }
      if (!Lf) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(px + 2, yt + (tl ? 9 : 0), 3, T - (tl ? 9 : 0)); }
      if (!Rt) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(px + T - 5, yt + (tr ? 9 : 0), 3, T - (tr ? 9 : 0)); }
      if (!D) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(px, yt + T - 4, T, 4); }
      // 테두리
      g.strokeStyle = dk; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
      if (!Lf) { g.moveTo(px + 1, yb - (D ? 0 : 4)); g.lineTo(px + 1, yt + (tl ? 9 : 0)); if (tl) g.quadraticCurveTo(px + 1, yt + 1, px + 9, yt + 1); }
      if (!U) { g.moveTo(px + (tl ? 9 : 0), yt + 1); g.lineTo(px + T - (tr ? 9 : 0), yt + 1); if (tr) g.quadraticCurveTo(px + T - 1, yt + 1, px + T - 1, yt + 9); }
      if (!Rt) { g.moveTo(px + T - 1, yt + (tr ? 9 : 0)); g.lineTo(px + T - 1, yb - (D ? 0 : 4)); }
      if (!D) { g.moveTo(px + (Lf ? 0 : 4), py + T - 1); g.lineTo(px + T - (Rt ? 0 : 4), py + T - 1); }
      g.stroke();
      // 맵마다 다른 덮개
      if (!U && id === 'snow') {
        g.fillStyle = '#fff'; rr(g, px + 1, yt - 3, T - 2, 11, 5.5); g.fill();
        for (i = 0; i < 3; i++) { el(g, px + 9 + i * 15, yt + 7, 7, 4.5); g.fill(); }
        g.fillStyle = 'rgba(150,190,230,.45)'; for (i = 0; i < 3; i++) { el(g, px + 9 + i * 15, yt + 10, 5, 1.4); g.fill(); }
      } else if (!U && id === 'grass') {
        for (i = 0; i < 4; i++) { el(g, px + 6 + i * 12, yt + 2 + (i % 2) * 2, 7, 5); fs(g, i % 2 ? th.bush2 : shade(th.bush2, 0.12), shade(th.bush, -0.3), 1.3); }
      } else if (!U && id === 'candy') { // 하얀 크림 + 스프링클
        g.fillStyle = '#fff4fa'; rr(g, px + 1, yt - 3, T - 2, 9, 4.5); g.fill();
        for (i = 0; i < 3; i++) { el(g, px + 9 + i * 15, yt + 6, 6, 4); g.fill(); }
        g.lineWidth = 2; for (i = 0; i < 4; i++) { g.strokeStyle = SPR[(x + i) % 4]; var sx2 = px + 6 + i * 11; g.beginPath(); g.moveTo(sx2, yt + 1); g.lineTo(sx2 + 3, yt + 3); g.stroke(); }
      } else if (!U && id === 'forest') { // 이끼 덮개
        for (i = 0; i < 4; i++) { el(g, px + 6 + i * 12, yt + 2 + (i % 2) * 2, 7, 4.5); fs(g, i % 2 ? '#4f8a3a' : '#5f9e46', '#2a4a20', 1.2); }
        if (rnd() < 0.25) mush(g, px + 12 + rnd() * 24, yt + 14, 1, '#e8524a', '#fff');
      } else if (!U && id === 'autumn') { // 낙엽 덮개
        for (i = 0; i < 5; i++) maple(g, px + 5 + i * 9.5, yt + 2 + (i % 2) * 3, 5, rnd() * 6, ['#e8552b', '#f59a2a', '#f7c93a', '#c9402a'][Math.floor(rnd() * 4)], 'rgba(110,40,10,.6)');
      } else if (!U && id === 'coral' && rnd() < 0.5) { // 말미잘
        var ax2 = px + 12 + rnd() * 24;
        g.strokeStyle = '#ff7fa8'; g.lineWidth = 3;
        g.beginPath(); for (i = 0; i < 5; i++) { g.moveTo(ax2, yt + 6); g.lineTo(ax2 + Math.cos(-PI + i * PI / 4) * 7, yt + 6 + Math.sin(-PI + i * PI / 4) * 7); } g.stroke();
        el(g, ax2, yt + 6, 3, 2.4); fs(g, '#ffd1e0');
      } else if (id === 'grass' && rnd() < 0.16) {
        var mx = px + 12 + rnd() * 24, my = yt + 14 + rnd() * 18;
        el(g, mx, my, 6, 4.4); fs(g, th.bush2, shade(th.bush, -0.3), 1.2); el(g, mx + 5, my + 2, 4, 3); fs(g, shade(th.bush2, 0.12), shade(th.bush, -0.3), 1.2);
      } else if (id === 'sand' && rnd() < 0.2) {
        var kx = px + 10 + rnd() * 26, ky = yt + 8 + rnd() * 28;
        g.strokeStyle = 'rgba(90,40,20,.35)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(kx - 5, ky - 4); g.lineTo(kx, ky); g.lineTo(kx - 2, ky + 5); g.moveTo(kx, ky); g.lineTo(kx + 5, ky - 1); g.stroke();
      }
    }
    // 바깥 테두리 벽 위 큰 꾸밈(바닥 그림에 넣으므로 캐릭터보다 아래에 그려진다)
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      var edge = x === 0 || y === 0 || x === m.w - 1 || y === m.h - 1;
      if (!edge || (x + y * 2) % 3 || rnd() < 0.25 || m.t[y * m.w + x] !== 1) continue;
      edgeProp(g, id, th, x * T + T / 2, y * T - LIFT + T / 2, rnd);
    }
    // 풀숲: 뒤 장(덩어리)과 앞 장(밝은 잎·꾸밈). 앞 장은 살짝 흔들린다.
    var bushA = mkc(w, h), bushB = mkc(w, h), ga = bushA.getContext('2d'), gb = bushB.getContext('2d');
    var off = [[12, 14, 15], [34, 12, 14], [24, 26, 17], [10, 36, 13], [38, 36, 14]], bl = [], b;
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== 2) continue;
      for (i = 0; i < off.length; i++) bl.push({ x: x * T + off[i][0] + rnd() * 3 - 1.5, y: y * T + off[i][1] + rnd() * 3 - 1.5, r: off[i][2], c: (i + x + y) % 2, v: rnd() });
    }
    var bdk = shade(th.bush, -0.38), bhi = shade(th.bush2, 0.22);
    ga.fillStyle = bdk;
    for (i = 0; i < bl.length; i++) { b = bl[i]; el(ga, b.x, b.y + 1.5, b.r + 2.2, b.r + 2.2); ga.fill(); }
    for (i = 0; i < bl.length; i++) { b = bl[i]; ga.fillStyle = b.c ? th.bush : th.bush2; el(ga, b.x, b.y, b.r, b.r); ga.fill(); }
    ga.fillStyle = 'rgba(0,0,0,.1)';
    for (i = 0; i < bl.length; i++) { b = bl[i]; ga.beginPath(); ga.ellipse(b.x, b.y + b.r * 0.35, b.r * 0.8, b.r * 0.5, 0, 0, PI); ga.fill(); }
    for (i = 0; i < bl.length; i++) {
      b = bl[i];
      gb.fillStyle = bhi; gb.globalAlpha = 0.75; el(gb, b.x - b.r * 0.28, b.y - b.r * 0.32, b.r * 0.5, b.r * 0.42, -0.4); gb.fill(); gb.globalAlpha = 1;
      gb.strokeStyle = bdk; gb.globalAlpha = 0.35; gb.lineWidth = 1.5; gb.lineCap = 'round';
      gb.beginPath(); gb.arc(b.x + b.r * 0.2, b.y + b.r * 0.1, b.r * 0.45, 0.2, 1.5); gb.stroke(); gb.globalAlpha = 1;
      if (id === 'snow') { if (b.v < 0.55) { gb.fillStyle = '#fff'; el(gb, b.x, b.y - b.r * 0.5, b.r * 0.72, b.r * 0.36); gb.fill(); } }
      else if (id === 'candy') { // 솜사탕 + 스프링클
        gb.fillStyle = 'rgba(255,255,255,.35)'; el(gb, b.x + b.r * 0.2, b.y - b.r * 0.1, b.r * 0.55, b.r * 0.45); gb.fill();
        if (b.v < 0.5) { gb.lineWidth = 2; for (var q2 = 0; q2 < 3; q2++) { gb.strokeStyle = SPR[(q2 + Math.floor(b.v * 10)) % SPR.length]; var a2 = b.v * 20 + q2 * 2.1; gb.beginPath(); gb.moveTo(b.x + Math.cos(a2) * 6, b.y + Math.sin(a2) * 6); gb.lineTo(b.x + Math.cos(a2) * 6 + 3, b.y + Math.sin(a2) * 6 + 2); gb.stroke(); } }
      } else if (id === 'forest') { if (b.v < 0.16) mush(gb, b.x, b.y + 2, 0.7, '#5fd6ff', '#eaffff'); }
      else if (id === 'coral') { // 미역 줄기
        if (b.v < 0.5) { gb.strokeStyle = shade(th.bush2, 0.25); gb.lineWidth = 2.2; gb.beginPath(); gb.moveTo(b.x - 4, b.y + b.r * 0.6); gb.quadraticCurveTo(b.x - 8, b.y, b.x - 2, b.y - b.r * 0.7); gb.moveTo(b.x + 4, b.y + b.r * 0.6); gb.quadraticCurveTo(b.x + 8, b.y, b.x + 3, b.y - b.r * 0.6); gb.stroke(); }
      } else if (id === 'autumn') { if (b.v < 0.35) maple(gb, b.x + 2, b.y + 1, 4.5, b.v * 18, b.v < 0.17 ? '#ffd23f' : '#c9402a', 'rgba(110,40,10,.6)'); }
      else if (b.v < 0.2) {
        if (id === 'grass') { el(gb, b.x + 3, b.y + 2, 2.8, 2.8); fs(gb, '#ff5a6e', '#9c2238', 1); el(gb, b.x - 2, b.y + 5, 2.4, 2.4); fs(gb, '#ff5a6e', '#9c2238', 1); gb.fillStyle = '#fff'; el(gb, b.x + 2.2, b.y + 1.2, 0.9, 0.9); gb.fill(); }
        else { gb.fillStyle = '#ffe36b'; for (var q = 0; q < 5; q++) { el(gb, b.x + Math.cos(q * 1.257) * 3, b.y + Math.sin(q * 1.257) * 3, 2.2, 2.2); gb.fill(); } el(gb, b.x, b.y, 1.7, 1.7); fs(gb, '#ff9a2e'); }
      }
    }
    var mini = mkc(m.w * 2, m.h * 2);
    g = mini.getContext('2d');
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      var t2 = m.t[y * m.w + x];
      g.fillStyle = t2 === 1 ? th.wall : t2 === 3 ? th.water : t2 === 2 ? th.bush2 : th.f1;
      g.fillRect(x * 2, y * 2, 2, 2);
    }
    L.base = base; L.bushA = bushA; L.bushB = bushB; L.mini = mini;
    var fx = MFX[id] || MFX.grass;
    L.fx = fx; L.crate = crp(id); L.mid = id;
    L.tuftCol = id === 'coral' ? '#3aa883' : id === 'autumn' ? '#b98a3a' : shade(th.f1, -0.3); L.dust = fx.dust;
    layer = L;
    parts.length = 0; feed.length = 0; shake = 0; crateHit = {}; prevB.length = 0; hurtT = 0;
    var f = W.player || W.fighters[0];
    cam.x = f.x; cam.y = f.y;
    ambKind = fx.amb; ambN = Math.min(AMBMAX, fx.n); vigKey = '';
    var hw0 = (VW / 2) / scale, hh0 = (VH / 2) / scale;
    view.x0 = f.x - hw0; view.x1 = f.x + hw0; view.y0 = f.y - hh0; view.y1 = f.y + hh0;
    for (i = 0; i < ambN; i++) ambReset(AMB[i], true);
  };

  // ---- 떠다니는 것(꽃잎·눈·거품·반딧불 …): 정해 둔 개수만 돌려 쓴다 ----
  function ambReset(o, any) {
    var w = view.x1 - view.x0, h = view.y1 - view.y0, k = ambKind;
    o.p = Math.random() * 6.28; o.s = 0.6 + Math.random() * 0.8; o.c = Math.floor(Math.random() * 6); o.r = Math.random() * 6.28;
    o.x = view.x0 + Math.random() * w; o.y = view.y0 + Math.random() * h;
    if (k === 'snow') { o.vx = 12 + Math.random() * 14; o.vy = 38 + Math.random() * 40; if (!any) o.y = view.y0 - 10; }
    else if (k === 'petal' || k === 'leaf' || k === 'sprinkle') { o.vx = 22 + Math.random() * 26; o.vy = 28 + Math.random() * 30; if (!any) { if (Math.random() < 0.5) o.y = view.y0 - 12; else o.x = view.x0 - 12; } }
    else if (k === 'bubble') { o.vx = 0; o.vy = -(26 + Math.random() * 34); if (!any) o.y = view.y1 + 12; }
    else if (k === 'wisp') { o.vx = 50 + Math.random() * 50; o.vy = (Math.random() - 0.5) * 8; if (!any) o.x = view.x0 - 40; }
    else { o.vx = (Math.random() - 0.5) * 20; o.vy = (Math.random() - 0.5) * 20; } // firefly
  }
  function drawAmb(now, dt) {
    var i, o, x, y, a;
    for (i = 0; i < ambN; i++) {
      o = AMB[i];
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < view.x0 - 60 || o.x > view.x1 + 60 || o.y < view.y0 - 60 || o.y > view.y1 + 60) { ambReset(o, false); continue; }
      x = o.x; y = o.y;
      if (ambKind === 'snow') {
        x += Math.sin(now * 1.6 + o.p) * 8;
        ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 1.6 + o.s * 1.6, 0, PI2); ctx.fill();
      } else if (ambKind === 'petal' || ambKind === 'leaf' || ambKind === 'sprinkle') {
        a = now * 2.4 * o.s + o.p; x += Math.sin(now * 1.3 + o.p) * 10;
        if (ambKind === 'sprinkle') {
          ctx.globalAlpha = 0.95; ctx.strokeStyle = SPR[o.c]; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 3.5, y - Math.sin(a) * 3.5); ctx.lineTo(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5); ctx.stroke();
        } else {
          var col = ambKind === 'petal' ? (o.c % 2 ? '#ffd1e3' : '#ffffff') : ['#e8552b', '#f59a2a', '#f7c93a', '#c9402a', '#e8552b', '#f59a2a'][o.c];
          ctx.globalAlpha = 0.92; ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(x, y, (ambKind === 'leaf' ? 5.5 : 3.6) * (0.25 + Math.abs(Math.cos(a))), ambKind === 'leaf' ? 3.4 : 2.4, a * 0.5, 0, PI2); ctx.fill();
        }
      } else if (ambKind === 'bubble') {
        x += Math.sin(now * 2 + o.p) * 6;
        var br = 2.5 + o.s * 3;
        ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y, br, 0, PI2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - br * 0.35, y - br * 0.35, br * 0.3, 0, PI2); ctx.fill();
      } else if (ambKind === 'wisp') {
        ctx.globalAlpha = 0.18 + Math.sin(now + o.p) * 0.06; ctx.fillStyle = '#fff6dc';
        ctx.beginPath(); ctx.ellipse(x, y, 26 * o.s, 3, 0, 0, PI2); ctx.fill();
      } else { // firefly
        o.vx += Math.sin(now * 0.9 + o.p * 3) * 14 * dt; o.vy += Math.cos(now * 1.1 + o.p * 2) * 14 * dt;
        o.vx *= 0.995; o.vy *= 0.995;
        var pul = 0.45 + Math.max(0, Math.sin(now * 2.2 + o.p)) * 0.55, gs = glow('255,240,120');
        ctx.globalAlpha = pul * 0.75; ctx.drawImage(gs, x - 14, y - 14, 28, 28);
        ctx.globalAlpha = pul; ctx.fillStyle = '#fffbd0'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, PI2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  // 맵 위에 얹는 빛·그늘(구름 그림자, 밤 숲, 물속 빛 무늬)
  function causTile() {
    if (caus) return caus;
    var c = mkc(160, 160), g = c.getContext('2d'), r = rng(5), i;
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.2; g.lineCap = 'round';
    for (i = 0; i < 14; i++) {
      var x = r() * 160, y = r() * 160, rad = 14 + r() * 22;
      for (var dx = -160; dx <= 160; dx += 160) for (var dy = -160; dy <= 160; dy += 160) { g.beginPath(); g.arc(x + dx, y + dy, rad, r() * 6, r() * 6 + 1.6 + r()); g.stroke(); }
    }
    caus = ctx.createPattern(c, 'repeat');
    return caus;
  }
  function drawOver(W, now) {
    var fx = layer.fx, me = W.player, x0 = view.x0 - 40, y0 = view.y0 - 40, w = view.x1 - view.x0 + 80, h = view.y1 - view.y0 + 80, i;
    if (fx.cloud) { // 천천히 지나가는 구름 그림자
      var gs = glow('20,10,40'), mw = W.map.w * T + 900;
      for (i = 0; i < 3; i++) {
        var cx = ((i * 640 + now * 14) % mw) - 450, cy = (i * 577 + 300) % (W.map.h * T), s = 380 + i * 90;
        if (cx + s < view.x0 || cx - s > view.x1 || cy + s < view.y0 || cy - s > view.y1) continue;
        ctx.globalAlpha = 0.11; ctx.drawImage(gs, cx - s, cy - s * 0.6, s * 2, s * 1.2);
      }
      ctx.globalAlpha = 1;
    }
    if (fx.caustic) { // 물속 빛 무늬
      var p = causTile();
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p;
      ctx.globalAlpha = 0.055;
      ctx.save(); ctx.translate((now * 9) % 160, (now * 5) % 160); ctx.fillRect(x0 - 160, y0 - 160, w + 160, h + 160); ctx.restore();
      ctx.save(); ctx.translate(-(now * 7) % 160, (now * 11) % 160); ctx.scale(1.3, 1.3); ctx.fillRect((x0 - 300) / 1.3, (y0 - 300) / 1.3, (w + 600) / 1.3, (h + 600) / 1.3); ctx.restore();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(30,110,190,.07)'; ctx.fillRect(x0, y0, w, h);
    }
    if (fx.night) { // 밤 숲: 살짝 어둡게, 내 둘레는 랜턴처럼 밝게
      ctx.fillStyle = 'rgba(16,24,60,.26)'; ctx.fillRect(x0, y0, w, h);
      if (me && me.alive) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16; var lg = glow('255,220,150'); ctx.drawImage(lg, me.x - 170, me.y - 170, 340, 340); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    }
  }
  // 화면 가장자리 그늘(맵마다 세기 다름) / 아플 때 분홍 번쩍
  function mkVig(rgb, a0, a1) {
    var w = Math.max(8, Math.ceil(VW / 4)), h = Math.max(8, Math.ceil(VH / 4)), c = mkc(w, h), g = c.getContext('2d');
    var gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(0.6, 'rgba(' + rgb + ',' + a0 + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',' + a1 + ')');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    return c;
  }
  function drawVig() {
    var key = VW + 'x' + VH + (layer.fx.night ? 'n' : layer.fx.caustic ? 'c' : 'd');
    if (key !== vigKey) {
      vigKey = key;
      vig = layer.fx.night ? mkVig('8,12,40', 0.22, 0.6) : layer.fx.caustic ? mkVig('5,40,80', 0.12, 0.42) : mkVig('30,20,50', 0.06, 0.26);
      hurtVig = mkVig('255,70,110', 0.25, 0.75);
    }
    ctx.drawImage(vig, 0, 0, VW, VH);
    if (hurtT > 0) { ctx.globalAlpha = Math.min(1, hurtT / 0.3); ctx.drawImage(hurtVig, 0, 0, VW, VH); ctx.globalAlpha = 1; }
  }

  // ---- 효과 ----
  function pp(o) { // 너무 많아지면 오래된 것부터 버린다
    if (parts.length >= MAXP) parts.shift();
    o.max = o.life; parts.push(o);
  }
  function seen(x, y) { return x > view.x0 - 80 && x < view.x1 + 80 && y > view.y0 - 80 && y < view.y1 + 80; }
  function float(x, y, s, color, size) { pp({ k: 't', x: x, y: y, vx: (Math.random() - 0.5) * 50, vy: -125, g: 170, life: 0.85, s: s, color: color, size: size || 18 }); }
  function burst(x, y, n, r0, r1, color, life) { pp({ k: 'b', x: x, y: y, n: n, r0: r0, r1: r1, color: color, life: life || 0.3, rot: Math.random() * 6 }); }
  R._np = function () { return parts.length; };
  function ring(x, y, r0, r1, color, life, fill) { pp({ k: 'r', x: x, y: y, r0: r0, r1: r1, life: life || 0.4, color: color, fill: fill }); }
  function stars(x, y, n, color, r, up) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * PI2, v = 60 + Math.random() * 130;
      pp({ k: 'st', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 60), g: 300, life: 0.55 + Math.random() * 0.2, color: color, r: r || 6, rot: Math.random() * 6 });
    }
  }
  function sparks(x, y, n, color, v0) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * PI2, v = (v0 || 150) * (0.6 + Math.random() * 0.7);
      pp({ k: 'l', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.22 + Math.random() * 0.1, color: color });
    }
  }
  function clouds(x, y, n, color, r, v) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * PI2, s = (v || 40) * (0.4 + Math.random() * 0.8);
      pp({ k: 'c', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 3, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6 - 12, life: 0.4 + Math.random() * 0.2, color: color, r: r * (0.7 + Math.random() * 0.6), a: 0.8 });
    }
  }
  function dots(x, y, n, color, r, v, grav) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * PI2, s = (v || 120) * (0.5 + Math.random() * 0.8);
      pp({ k: 'd', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: grav === undefined ? 320 : grav, life: 0.4 + Math.random() * 0.25, color: color, r: r * (0.7 + Math.random() * 0.6) });
    }
  }
  function st(f) { var s = rst.get(f); if (!s) { s = { flip: 1, recoil: 0, hit: 0, dust: 0, hpL: 1, blink: Math.random() * 4, dizzy: 0 }; rst.set(f, s); } return s; }

  R.onEvent = function (e, W) {
    var me = W.player, mine, vis = seen(e.x, e.y), i;
    if (e.k === 'hit') {
      mine = e.to === me;
      if (e.to) { st(e.to).hit = 1; if (e.dmg >= 1000) st(e.to).dizzy = 0.9; }
      if (vis) {
        var big = e.dmg >= 1000;
        float(e.x + (Math.random() - 0.5) * 16, e.y - 30, '' + e.dmg, mine ? '#ff4a4a' : e.by === me ? (big ? '#ffd23f' : '#ffffff') : '#ffe9a8', e.by === me || mine ? (big ? 26 : 20) : 14);
        sparks(e.x, e.y - 2, big ? 8 : 5, mine ? '#ffb0a0' : '#fff3b0', big ? 230 : 170);
        ring(e.x, e.y - 2, 5, big ? 34 : 22, 'rgba(255,255,255,.9)', big ? 0.22 : 0.16);
        if (big && (e.by === me || mine)) { float(e.x + 22, e.y - 52, e.dmg >= 1500 ? '쿵!' : '콩!', '#ffffff', 18); burst(e.x, e.y - 4, 8, 14, 40, '#fff6c2', 0.2); }
      }
      if (mine) { shake = Math.max(shake, 7); hurtT = 0.3; }
      else if (e.by === me && e.dmg >= 800) shake = Math.max(shake, 3.5);
    } else if (e.k === 'ko') {
      if (vis) {
        clouds(e.x, e.y, 8, '#ffffff', 13, 70); stars(e.x, e.y, 7, '#ffd93b', 7);
        ring(e.x, e.y, 10, 60, '#ffffff', 0.45); burst(e.x, e.y, 12, 18, 70, '#ffffff', 0.3);
        for (i = 0; i < 10; i++) dots(e.x, e.y - 6, 1, CONF[i % CONF.length], 3.4, 200, 380); // 색종이
        float(e.x, e.y - 20, '퐁!', '#ffd23f', 30);
        if (e.to && e.to.ch) pp({ k: 'g', x: e.x, y: e.y, vy: -70, life: 1.1, id: e.to.ch.id });
      }
      feed.push({ s: (e.by ? e.by.name + ' 👉 ' : '안개 👉 ') + e.to.name + ' 퐁!', t: 3.2, mine: e.by === me || e.to === me });
      if (feed.length > 3) feed.shift();
      if (e.to === me || e.by === me) shake = Math.max(shake, 10);
    } else if (e.k === 'crate') {
      crateHit[Math.floor(e.y / T) * W.map.w + Math.floor(e.x / T)] = 0.18;
      if (!vis) return;
      if (e.broke) {
        for (i = 0; i < 8; i++) {
          var a = Math.random() * PI2, v = 80 + Math.random() * 140;
          pp({ k: 'q', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 420, life: 0.6, color: i % 2 ? layer.crate.top : layer.crate.bit, ol: layer.crate.ol, r: 4 + Math.random() * 3, rot: Math.random() * 6 });
        }
        clouds(e.x, e.y, 4, '#f3e2c2', 12, 50); ring(e.x, e.y, 8, 40, '#ffe9a8', 0.3); burst(e.x, e.y, 10, 12, 46, '#fff3b0', 0.25);
        if (me && Math.hypot(me.x - e.x, me.y - e.y) < 220) shake = Math.max(shake, 3);
      } else { ring(e.x, e.y, 14, 26, '#ffffff', 0.15); dots(e.x, e.y, 2, layer.crate.top, 2.5, 90); }
    } else if (e.k === 'cube') {
      if (e.who === me) float(e.x, e.y - 30, '힘 +1!', '#3ddc6a', 20);
      if (vis) { ring(e.x, e.y, 8, 34, '#7dff9a', 0.3); stars(e.x, e.y - 6, 5, '#c9ffd6', 5, 110); }
    } else if (e.k === 'gem') {
      if (vis) { float(e.x, e.y - 30, '+💎', '#b06cff', 18); stars(e.x, e.y - 6, 4, '#e6c8ff', 5, 110); }
    } else if (e.k === 'super') {
      if (vis) {
        ring(e.x, e.y, 14, 70, '#ffd23f', 0.45); ring(e.x, e.y, 6, 46, '#fff3b0', 0.3);
        sparks(e.x, e.y, 12, '#ffe27a', 260); stars(e.x, e.y, 5, '#fff3a6', 6, 80);
        burst(e.x, e.y, 16, 24, 96, '#ffe27a', 0.35);
        float(e.x, e.y - 48, e.who.ch.supName + '!', '#ffb300', 18);
      }
      if (e.who === me) shake = Math.max(shake, 4);
    } else if (e.k === 'boom') {
      if (vis) {
        ring(e.x, e.y, 10, e.rad, '#ffffff', 0.4, 'rgba(255,240,180,.35)'); ring(e.x, e.y, 4, e.rad * 0.7, 'rgba(140,215,255,.9)', 0.3);
        dots(e.x, e.y, 10, '#8fdcff', 4.5, 220); clouds(e.x, e.y, 5, '#ffffff', 14, 90);
      }
      if (me && Math.hypot(me.x - e.x, me.y - e.y) < 400) shake = Math.max(shake, 6);
    } else if (e.k === 'heal') { if (vis) { float(e.x, e.y - 30, '+' + e.amt, '#3ddc6a', 18); dots(e.x, e.y, 5, '#7dff9a', 3.5, 60, -160); } }
    else if (e.k === 'puff') { if (vis) { ring(e.x, e.y, 3, 13, 'rgba(255,255,255,.85)', 0.18); dots(e.x, e.y, 3, '#ffffff', 2.4, 80); } }
    else if (e.k === 'bounce') { if (vis) ring(e.x, e.y, 3, 14, 'rgba(160,225,255,.9)', 0.16); }
    else if (e.k === 'respawn') { if (vis) { ring(e.x, e.y, 50, 16, '#9fd8ff', 0.5); stars(e.x, e.y, 5, '#d6efff', 5, 120); } }
    else if (e.k === 'gemspawn') { if (vis) { ring(e.x, e.y, 6, 30, '#d7a8ff', 0.4); stars(e.x, e.y, 4, '#e6c8ff', 5, 100); } }
    else if (e.k === 'shoot') {
      if (e.who) {
        st(e.who).recoil = 0.16;
        if (vis && !((e.who.inBush || e.who.invis > 0) && me && e.who.team !== me.team && !A.sees(W, me, e.who)))
          pp({ k: 'f', x: e.who.x + Math.cos(e.who.ang) * 25, y: e.who.y + Math.sin(e.who.ang) * 25 - 2, life: 0.11, rot: e.who.ang });
      }
    }
  };

  function drawParts(dt) {
    ctx.lineCap = 'round';
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      var q = 1 - p.life / p.max, a = Math.min(1, p.life / p.max * 1.7), r;
      ctx.globalAlpha = a;
      if (p.k === 't') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
        var sc = q < 0.14 ? 0.6 + q / 0.14 * 0.75 : Math.max(1, 1.35 - (q - 0.14) * 2.2);
        text(p.s, p.x, p.y, '900 ' + Math.round(p.size * sc) + 'px ' + TF, p.color, 'rgba(30,20,50,.85)', 4);
      } else if (p.k === 'd') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.r * (1 - q * 0.7)), 0, PI2); ctx.fill();
      } else if (p.k === 'c') {
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = (1 - q) * p.a; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.45 + q * 0.85), 0, PI2); ctx.fill();
      } else if (p.k === 'l') {
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.strokeStyle = p.color; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke();
      } else if (p.k === 'st') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += dt * 7;
        r = p.r * (1 - q * 0.5);
        starPath(ctx, p.x, p.y, r, r * 0.45, 4, p.rot); ctx.fillStyle = p.color; ctx.fill();
        ctx.strokeStyle = 'rgba(90,60,0,.45)'; ctx.lineWidth = 1; ctx.stroke();
      } else if (p.k === 'q') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += dt * 9;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
        ctx.strokeStyle = p.ol || '#4a2a10'; ctx.lineWidth = 1; ctx.strokeRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
        ctx.restore();
      } else if (p.k === 'b') { // 사방으로 뻗는 빛줄기
        var r0 = p.r0 + (p.r1 - p.r0) * q, r1 = r0 + (p.r1 - p.r0) * 0.35 * (1 - q);
        ctx.strokeStyle = p.color; ctx.lineWidth = 3.2 * (1 - q * 0.6); ctx.beginPath();
        for (var j = 0; j < p.n; j++) { var ba = p.rot + j * PI2 / p.n, bc = Math.cos(ba), bs = Math.sin(ba); ctx.moveTo(p.x + bc * r0, p.y + bs * r0); ctx.lineTo(p.x + bc * r1, p.y + bs * r1); }
        ctx.stroke();
      } else if (p.k === 'g') { // 퐁 하고 떠오르는 얼굴
        p.y += p.vy * dt;
        ctx.globalAlpha = a * 0.85;
        ds(sHead(p.id), p.x, p.y - 7); ds(sFace(p.id, 'h'), p.x, p.y - 7);
      } else if (p.k === 'f') { // 쏠 때 번쩍
        r = 13 * (1 - q * 0.6);
        ctx.globalAlpha = 1 - q * 0.6;
        starPath(ctx, p.x, p.y, r, r * 0.38, 4, p.rot); ctx.fillStyle = '#fff6c2'; ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.42, 0, PI2); ctx.fillStyle = '#ffffff'; ctx.fill();
      } else {
        r = p.r0 + (p.r1 - p.r0) * q;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, PI2);
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
        ctx.lineWidth = 4 * (1 - q * 0.5); ctx.strokeStyle = p.color; ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // 모자 자리(머리 꼭대기에서 얼마나 위인지). 귀가 큰 친구는 귀 사이에 얹는다.
  var HAT_Y = { rabbit: 25, bear: 26, frog: 23, fox: 26, elephant: 25, chick: 26, penguin: 26 };
  function drawFighter(W, f, me, now, dt) {
    if (!f.big) { drawFighter0(W, f, me, now, dt); return; }
    ctx.save(); // 대장은 크게
    ctx.translate(f.x, f.y + 19); ctx.scale(f.big, f.big); ctx.translate(-f.x, -f.y - 19);
    drawFighter0(W, f, me, now, dt);
    ctx.restore();
  }
  function drawFighter0(W, f, me, now, dt) {
    var ally = me ? f.team === me.team : f.team === 0;
    var col = f === me ? C_ME : ally ? C_ALLY : C_FOE;
    var hidden = (f.inBush || f.invis > 0) && f.reveal <= 0;
    var alpha = hidden ? 0.5 : 1;
    if (f.inv > 0 && Math.floor(now * 10) % 2) alpha *= 0.45;
    var moving = Math.abs(f.vx) + Math.abs(f.vy) > 20;
    var s = st(f), id = f.ch.id, i;
    var ca = Math.cos(f.ang), sa = Math.sin(f.ang);
    if (ca > 0.25) s.flip = 1; else if (ca < -0.25) s.flip = -1;
    if (f.flash > 0) s.hit = 1;
    var rc = s.recoil > 0 ? s.recoil / 0.16 : 0, ht = s.hit > 0 ? s.hit : 0;
    s.recoil -= dt; s.hit -= dt * 6;
    var br = Math.sin(now * 3 + f.id * 1.7) * 0.02;
    var sqx = 1 + ht * 0.16 + rc * 0.07 - br, sqy = 1 - ht * 0.14 - rc * 0.06 + br;
    var hop = moving ? -Math.abs(Math.sin(f.walk)) * 2.4 : 0;
    var x = f.x - ca * 3.5 * rc, y = f.y - sa * 3.5 * rc;
    // 발밑: 그림자 + 팀 색 고리
    ctx.globalAlpha = alpha * 0.26; ctx.fillStyle = '#1e1432';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 19, 16 + hop, 6 + hop * 0.3, 0, 0, PI2); ctx.fill();
    if (f === me && f.sup >= 1) { // 필살기가 다 찼을 때 빛
      ctx.globalAlpha = alpha * (0.3 + Math.sin(now * 7) * 0.12); ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 18, 27 + Math.sin(now * 7) * 2, 12, 0, 0, PI2); ctx.fill();
    }
    ctx.globalAlpha = alpha * 0.3; ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 18.5, 20, 8.5, 0, 0, PI2); ctx.fill();
    ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    if (f === me) {
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 18.5, 22.5, 10.5, 0, 0, PI2); ctx.stroke();
      // 내가 보는 쪽 화살표
      ctx.fillStyle = '#fff'; ctx.strokeStyle = C_ME; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(f.x + ca * 37, f.y + sa * 37);
      ctx.lineTo(f.x + Math.cos(f.ang + 0.3) * 28, f.y + Math.sin(f.ang + 0.3) * 28);
      ctx.lineTo(f.x + Math.cos(f.ang - 0.3) * 28, f.y + Math.sin(f.ang - 0.3) * 28);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // 걸을 때 먼지
    if (moving && !hidden) {
      s.dust += dt;
      if (s.dust > (f.dash ? 0.04 : 0.17)) {
        s.dust = 0;
        pp({ k: 'c', x: f.x - f.vx * 0.04 + (Math.random() - 0.5) * 6, y: f.y + 18, vx: -f.vx * 0.08, vy: -10, life: 0.38, color: layer.dust, r: f.dash ? 9 : 5.5, a: 0.6 });
      }
    }
    // 몸
    var body = sBody(id), head = sHead(id);
    s.blink -= dt; if (s.blink < -0.13) s.blink = 2 + Math.random() * 3;
    var face = sFace(id, ht > 0.2 ? 'h' : s.blink < 0 ? 'b' : 'n');
    var hb = moving ? Math.sin(f.walk * 2) * 0.8 : Math.sin(now * 3 + f.id * 1.7) * 0.7;
    var fk = id === 'frog' ? 0.5 : 1;
    ctx.save();
    ctx.translate(x, y + 19); ctx.scale(sqx, sqy); ctx.translate(0, -19);
    var l1 = moving ? Math.max(0, Math.sin(f.walk)) * 3 : 0, l2 = moving ? Math.max(0, -Math.sin(f.walk)) * 3 : 0;
    var a = an(id);
    ctx.fillStyle = a.foot; ctx.strokeStyle = a.ol; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-5 + ca * l1, 17.4 - l1, 4.3, 2.7, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(5 + ca * l2, 17.4 - l2, 4.3, 2.7, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.translate(0, hop);
    if (s.flip > 0) { ctx.scale(-1, 1); ds(body, 0, 9); ctx.scale(-1, 1); } else ds(body, 0, 9);
    // 팀 색 목도리
    ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.strokeStyle = 'rgba(30,20,50,.75)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-s.flip * 6.5, 5.6); ctx.lineTo(-s.flip * 12.2, 11.5 + hb); ctx.lineTo(-s.flip * 6.2, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 5.8, 10, 4.2, 0, 0, PI2); ctx.fill(); ctx.stroke();
    var hx = ca * 1.6, hy = -7 + hb + sa * 1;
    ds(head, hx, hy); ds(face, hx + ca * 2.6 * fk, hy + sa * 1.8 * fk);
    if (f.hatE) emo(f.hatE, hx, hy - (HAT_Y[id] || 25), 19);
    if (ht > 0.05) {
      ctx.globalAlpha = alpha * Math.min(0.75, ht);
      var wb = white('WB' + id, body), wh = white('WH' + id, head);
      if (s.flip > 0) { ctx.scale(-1, 1); ds(wb, 0, 9); ctx.scale(-1, 1); } else ds(wb, 0, 9);
      ds(wh, hx, hy);
      ctx.globalAlpha = alpha;
    }
    ctx.restore();
    if (f.shield > 0) {
      ctx.fillStyle = 'rgba(255,214,70,.25)'; ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y + 2, 28, 0, PI2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y + 2, 23, now * 2, now * 2 + 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y + 2, 23, now * 2 + PI, now * 2 + PI + 0.5); ctx.stroke();
    }
    if (f.dash && !hidden) { // 돌진: 뒤로 빠르게 흐르는 줄
      var sv = Math.hypot(f.vx, f.vy), da = sv > 60 ? Math.atan2(f.vy, f.vx) : f.ang, dc = Math.cos(da), dsn = Math.sin(da);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.beginPath();
      for (i = -2; i <= 2; i++) {
        var off = i * 9, l0 = 24 + ((now * 900 + i * 37) % 30), l1 = l0 + 26 - Math.abs(i) * 5;
        ctx.moveTo(x - dc * l0 - dsn * off, y - dsn * l0 + dc * off); ctx.lineTo(x - dc * l1 - dsn * off, y - dsn * l1 + dc * off);
      }
      ctx.stroke();
    }
    if (s.dizzy > 0) { // 세게 맞으면 머리 위에 별이 빙글
      s.dizzy -= dt;
      ctx.globalAlpha = alpha * Math.min(1, s.dizzy * 3); ctx.fillStyle = '#ffe14a'; ctx.strokeStyle = 'rgba(120,80,0,.7)'; ctx.lineWidth = 1;
      for (i = 0; i < 3; i++) { var za = now * 7 + i * PI2 / 3; starPath(ctx, x + Math.cos(za) * 14, y - 26 + Math.sin(za) * 4.5, 4.6, 2, 5, za); ctx.fill(); ctx.stroke(); }
      ctx.globalAlpha = alpha;
    }
    if (f.slow > 0) { // 느려짐 눈꽃
      ctx.strokeStyle = '#dff3ff'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      for (i = 0; i < 3; i++) { var sa2 = i * PI / 3 + now; ctx.moveTo(x + 19 + Math.cos(sa2) * 6, y + 10 + Math.sin(sa2) * 6); ctx.lineTo(x + 19 - Math.cos(sa2) * 6, y + 10 - Math.sin(sa2) * 6); }
      ctx.stroke();
    }
    // 이름·체력
    var by = f.y - (id === 'rabbit' ? 46 : 40) - (f.hatE ? 18 : 0) + hop * 0.5, bw = 46, bx = f.x - bw / 2;
    ds(label(f.name), f.x, by - 10);
    var hp = Math.max(0, f.hp) / f.maxHp;
    if (s.hpL < hp) s.hpL = hp; else if (s.hpL > hp) s.hpL = Math.max(hp, s.hpL - dt * 0.7);
    ctx.fillStyle = 'rgba(30,20,50,.88)'; rr(ctx, bx - 2, by - 2, bw + 4, 10, 4); ctx.fill();
    if (s.hpL > hp) { ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, bw * s.hpL, 6); }
    ctx.fillStyle = ally ? '#3fd66c' : '#ff5f5f';
    rr(ctx, bx, by, Math.max(2, bw * hp), 6, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.fillRect(bx + 1, by + 0.8, Math.max(0, bw * hp - 2), 1.8);
    ctx.fillStyle = 'rgba(30,20,50,.4)';
    for (i = 1000; i < f.maxHp; i += 1000) ctx.fillRect(bx + bw * i / f.maxHp - 0.5, by, 1, 6);
    if (f === me) {
      for (i = 0; i < 3; i++) {
        var fill = Math.max(0, Math.min(1, f.ammo - i));
        ctx.fillStyle = 'rgba(30,20,50,.8)'; rr(ctx, bx - 1 + i * 16, by + 9.5, 16, 6, 2); ctx.fill();
        ctx.fillStyle = fill >= 1 ? '#ffb020' : '#b98a3a'; ctx.fillRect(bx + i * 16, by + 10.5, 14 * fill, 4);
        if (fill >= 1) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(bx + i * 16 + 1, by + 10.8, 12, 1.4); }
      }
    }
    if (f.cubes > 0) {
      ctx.fillStyle = '#1f9c45'; rr(ctx, bx + bw + 4, by - 4, 15, 14, 4); ctx.fill();
      ctx.fillStyle = '#3fe070'; rr(ctx, bx + bw + 4, by - 5, 15, 13, 4); ctx.fill();
      text('' + f.cubes, bx + bw + 11.5, by + 2, '800 10px ' + TF, '#fff', 'rgba(15,90,42,.9)', 2.5);
    }
    if (f.gems > 0) { ds(sGem(), f.x - 9, by - 27); text('' + f.gems, f.x + 9, by - 26, '900 14px ' + TF, '#fff', 'rgba(60,20,110,.9)', 3); }
    ctx.globalAlpha = 1;
  }

  // 흔들리는 풀·물결·눈 반짝임(보이는 곳만)
  function drawAnim(now) {
    var i, t, s, L = layer;
    ctx.lineCap = 'round';
    if (L.tufts.length) {
      ctx.strokeStyle = L.tuftCol; ctx.lineWidth = 2.3; ctx.beginPath();
      for (i = 0; i < L.tufts.length; i++) {
        t = L.tufts[i];
        if (t.x < view.x0 - 10 || t.x > view.x1 + 10 || t.y < view.y0 - 4 || t.y > view.y1 + 16) continue;
        s = Math.sin(now * 2.2 + t.p) * 3;
        ctx.moveTo(t.x - 3.5, t.y); ctx.quadraticCurveTo(t.x - 4.5, t.y - 5, t.x - 6 + s, t.y - 9);
        ctx.moveTo(t.x, t.y); ctx.quadraticCurveTo(t.x, t.y - 7, t.x + s * 1.2, t.y - 13);
        ctx.moveTo(t.x + 3.5, t.y); ctx.quadraticCurveTo(t.x + 4.5, t.y - 5, t.x + 6 + s, t.y - 9);
      }
      ctx.stroke();
    }
    if (L.water.length) {
      ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 2; ctx.beginPath();
      for (i = 0; i < L.water.length; i++) {
        t = L.water[i];
        if (t.x < view.x0 - 30 || t.x > view.x1 + 30 || t.y < view.y0 - 30 || t.y > view.y1 + 30) continue;
        s = Math.sin(now * 1.3 + t.p) * 5;
        ctx.moveTo(t.x - 13 + s, t.y - 7); ctx.quadraticCurveTo(t.x - 7 + s, t.y - 12, t.x - 1 + s, t.y - 7);
        ctx.moveTo(t.x + 1 - s, t.y + 11); ctx.quadraticCurveTo(t.x + 7 - s, t.y + 6, t.x + 13 - s, t.y + 11);
      }
      ctx.stroke();
    }
    if (L.spark.length) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.beginPath();
      for (i = 0; i < L.spark.length; i++) {
        t = L.spark[i];
        if (t.x < view.x0 - 10 || t.x > view.x1 + 10 || t.y < view.y0 - 10 || t.y > view.y1 + 10) continue;
        s = 1.2 + Math.max(0, Math.sin(now * 2.4 + t.p)) * 4;
        ctx.moveTo(t.x - s, t.y); ctx.lineTo(t.x + s, t.y); ctx.moveTo(t.x, t.y - s); ctx.lineTo(t.x, t.y + s);
      }
      ctx.stroke();
    }
  }

  function drawBullets(W, me, now) {
    var i, j, b, ally, ang, has, r, k, s, cur = [];
    for (i = 0; i < W.bullets.length; i++) {
      b = W.bullets[i]; ally = me ? b.team === me.team : b.team === 0;
      var tc = ally ? '80,170,255' : '255,80,80';
      if (b.lob) {
        ctx.fillStyle = 'rgba(' + tc + ',.13)'; ctx.strokeStyle = 'rgba(' + tc + ',.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -now * 30;
        ctx.beginPath(); ctx.arc(b.x1, b.y1, b.rad, 0, PI2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 10, 5, 0, 0, PI2); ctx.fill();
        if (B_OK[b.icon]) { s = sBullet(b.icon); ctx.drawImage(s.c, b.x - 19, b.y - (b.h || 0) - 19, 38, 38); }
        else emo(b.icon, b.x, b.y - (b.h || 0), 22);
        continue;
      }
      has = true;
      if (b.vx !== undefined) ang = Math.atan2(b.vy, b.vx);
      else { // 같이 하기 손님은 탄의 속도를 모르므로 앞 화면의 자리로 방향을 짐작한다
        var best = 1600, bx = 0, byy = 0;
        for (j = 0; j < prevB.length; j += 2) { var d = (prevB[j] - b.x) * (prevB[j] - b.x) + (prevB[j + 1] - b.y) * (prevB[j + 1] - b.y); if (d < best && d > 0.2) { best = d; bx = prevB[j]; byy = prevB[j + 1]; } }
        if (best < 1600) ang = Math.atan2(b.y - byy, b.x - bx); else { ang = 0; has = false; }
        cur.push(b.x, b.y);
      }
      r = b.r;
      var cx = Math.cos(ang), cy = Math.sin(ang);
      if (has) { // 꼬리
        ctx.fillStyle = 'rgb(' + tc + ')';
        for (k = 3; k >= 1; k--) {
          ctx.globalAlpha = 0.34 - k * 0.08;
          ctx.beginPath(); ctx.arc(b.x - cx * k * (r + 3), b.y - cy * k * (r + 3), (r + 3) * (1 - k * 0.2), 0, PI2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(' + tc + ',.6)'; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(b.x, b.y, r + 4, 0, PI2); ctx.fill(); ctx.stroke();
      if (B_OK[b.icon]) {
        s = sBullet(b.icon); k = (r + 4) / 11;
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.rotate(b.icon === '⭐' || b.icon === '❄️' || b.icon === '🥜' ? now * 9 + i : ang);
        ctx.drawImage(s.c, -17 * k, -17 * k, 34 * k, 34 * k);
        ctx.restore();
      } else emo(b.icon, b.x, b.y, r * 1.5);
    }
    prevB = cur;
  }

  function drawWorld(W, inp, now, dt) {
    var m = W.map, me = W.player, i, x, y, s;
    var focus = me || W.fighters[0];
    for (i = 0; !me && i < W.fighters.length; i++) if (W.fighters[i].alive) { focus = W.fighters[i]; break; }
    if (me && !me.alive && W.humans && W.mode === 'survival') // 내가 탈락하면 친구를 따라가며 본다
      for (i = 0; i < W.humans.length; i++) if (W.humans[i].alive) focus = W.humans[i];
    var k = Math.min(1, dt * 8);
    cam.x += (focus.x - cam.x) * k; cam.y += (focus.y - cam.y) * k;
    var hw = VW / 2 / scale, hh = VH / 2 / scale, mw = m.w * T, mh = m.h * T;
    var cx = mw > hw * 2 ? Math.max(hw, Math.min(mw - hw, cam.x)) : mw / 2;
    var cy = mh > hh * 2 ? Math.max(hh, Math.min(mh - hh, cam.y)) : mh / 2;
    var sx = 0, sy = 0;
    if (shake > 0.3) { sx = (Math.random() - 0.5) * shake; sy = (Math.random() - 0.5) * shake; shake *= Math.pow(0.002, dt); } else shake = 0;
    view.x0 = cx - hw; view.x1 = cx + hw; view.y0 = cy - hh; view.y1 = cy + hh;
    ctx.save();
    ctx.translate(VW / 2 + sx, VH / 2 + sy); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
    R.pscreen.x = VW / 2 + (focus.x - cx) * scale; R.pscreen.y = VH / 2 + (focus.y - cy) * scale;
    ctx.drawImage(layer.base, 0, 0);
    drawAnim(now);

    if (W.bases) for (i = 0; i < 2; i++) { // 팀 자리
      var bc = i === (me ? me.team : 0) ? '47,155,255' : '255,90,90';
      ctx.fillStyle = 'rgba(' + bc + ',.1)'; ctx.strokeStyle = 'rgba(' + bc + ',.6)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = now * 12;
      ctx.beginPath(); ctx.arc(W.bases[i].x, W.bases[i].y, 2.6 * T, 0, PI2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    }

    // 조준 미리보기
    if (me && me.alive && inp && inp.aimAng !== null && inp.aimAng !== undefined) {
      var a = me.ch.atk, len = a.range * T;
      ctx.save(); ctx.translate(me.x, me.y); ctx.rotate(inp.aimAng);
      ctx.fillStyle = 'rgba(255,255,255,.26)'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
      if (a.spread) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, len, -a.spread / 2 - 0.06, a.spread / 2 + 0.06); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { rr4(ctx, 14, -a.r - 3, len - 14, a.r * 2 + 6, 0, a.r + 3, a.r + 3, 0); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }

    var cube = sCube(), gem = sGem(), crate = sCrate(layer.mid), bob, tw, gl, oa;
    var gG = glow('110,255,150'), gP = glow('200,130,255');
    for (i = 0; i < W.cubes.length; i++) {
      var c = W.cubes[i]; bob = Math.sin(now * 5 + i) * 2.5;
      if (!seen(c.x, c.y)) continue;
      ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 13, 10 - bob * 0.5, 4, 0, 0, PI2); ctx.fill();
      gl = 0.55 + Math.sin(now * 4 + i) * 0.2;
      ctx.globalAlpha = gl; ctx.drawImage(gG, c.x - 30, c.y - 28 + bob, 60, 60);
      ctx.globalAlpha = gl * 0.5; ctx.fillStyle = 'rgba(160,255,190,.5)'; rr(ctx, c.x - 7, c.y - 46 + bob, 14, 54, 7); ctx.fill(); // 빛기둥
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(125,255,154,' + (0.5 + Math.sin(now * 4 + i) * 0.25) + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 13, 15 + Math.sin(now * 4 + i) * 2, 6.5, 0, 0, PI2); ctx.stroke();
      ds(cube, c.x, c.y + bob);
      for (var o2 = 0; o2 < 2; o2++) { // 둘레를 도는 반짝이
        oa = now * 2.6 + i + o2 * PI;
        tw = 2.5 + Math.sin(now * 6 + o2) * 1;
        starPath(ctx, c.x + Math.cos(oa) * 17, c.y + bob + Math.sin(oa) * 7 - 2, tw, tw * 0.35, 4, 0); ctx.fillStyle = '#eaffef'; ctx.fill();
      }
      tw = Math.max(0, Math.sin(now * 3 + i * 2.1)) * 4;
      if (tw > 0.5) { starPath(ctx, c.x + 9, c.y - 10 + bob, tw, tw * 0.35, 4, 0); ctx.fillStyle = '#fff'; ctx.fill(); }
    }
    for (i = 0; i < W.gems.length; i++) {
      var g = W.gems[i]; bob = Math.sin(now * 5 + i * 2) * 2.5;
      if (!seen(g.x, g.y)) continue;
      ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.beginPath(); ctx.ellipse(g.x, g.y + 13, 9 - bob * 0.5, 4, 0, 0, PI2); ctx.fill();
      ctx.globalAlpha = 0.6 + Math.sin(now * 3 + i) * 0.2; ctx.drawImage(gP, g.x - 26, g.y - 27 + bob, 52, 52); ctx.globalAlpha = 1;
      var spin = Math.cos(now * 2.6 + i * 1.3), sw = 0.35 + Math.abs(spin) * 0.65; // 빙글 도는 보석
      ctx.drawImage(gem.c, g.x - 18 * sw, g.y - 17 + bob, 36 * sw, 36);
      tw = Math.max(0, Math.sin(now * 3.4 + i * 1.7)) * 4.5;
      if (tw > 0.5) { starPath(ctx, g.x - 8, g.y - 9 + bob, tw, tw * 0.35, 4, 0); ctx.fillStyle = '#fff'; ctx.fill(); }
    }
    for (i = 0; i < W.crates.length; i++) {
      var id = W.crates[i]; x = (id % m.w) * T; y = Math.floor(id / m.w) * T;
      if (!seen(x + T / 2, y + T / 2)) continue;
      ctx.fillStyle = 'rgba(30,20,50,.2)'; rr(ctx, x + 6, y + 8, T - 4, T - 6, 8); ctx.fill();
      if (crateHit[id] > 0) {
        s = crateHit[id] / 0.18; crateHit[id] -= dt;
        ctx.save(); ctx.translate(x + T / 2, y + T); ctx.scale(1 + s * 0.1, 1 - s * 0.1); ctx.translate(-x - T / 2, -y - T);
        ds(crate, x, y); ctx.restore();
      } else ds(crate, x, y);
      var hp = W.crate[id] / 1800;
      if (hp < 0.75) { // 금 간 자국
        ctx.strokeStyle = 'rgba(40,20,10,.6)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
        ctx.moveTo(x + 9, y + 2); ctx.lineTo(x + 15, y + 9); ctx.lineTo(x + 12, y + 15);
        if (hp < 0.45) { ctx.moveTo(x + T - 8, y + 26); ctx.lineTo(x + T - 15, y + 20); ctx.lineTo(x + T - 13, y + 12); ctx.moveTo(x + T - 15, y + 20); ctx.lineTo(x + T - 21, y + 23); }
        ctx.stroke();
      }
      if (hp < 1) {
        ctx.fillStyle = 'rgba(30,20,50,.85)'; rr(ctx, x + 5, y - 15, T - 10, 8, 3); ctx.fill();
        ctx.fillStyle = '#ffd23f'; rr(ctx, x + 6.5, y - 13.5, Math.max(2, (T - 13) * hp), 5, 2); ctx.fill();
      }
    }

    var list = [];
    for (i = 0; i < W.fighters.length; i++) {
      var f = W.fighters[i];
      if (!f.alive) continue;
      if (me && f.team !== me.team && !A.sees(W, me, f)) continue;
      list.push(f);
    }
    list.sort(function (p, q) { return p.y - q.y; });
    for (i = 0; i < list.length; i++) drawFighter(W, list[i], me, now, dt);

    drawBullets(W, me, now);
    ctx.globalAlpha = 0.93;
    ctx.drawImage(layer.bushA, 0, 0);
    ctx.drawImage(layer.bushB, Math.sin(now * 1.7) * 1.6, Math.cos(now * 1.3) * 1.1);
    ctx.globalAlpha = 1;
    drawOver(W, now);
    drawParts(dt);
    drawAmb(now, dt);

    if (W.mode === 'survival' && W.fogR < 5000) {
      var fr = Math.max(0, W.fogR);
      ctx.fillStyle = 'rgba(150,95,225,.45)';
      ctx.beginPath(); ctx.rect(-3000, -3000, mw + 6000, mh + 6000); ctx.moveTo(W.cx + fr, W.cy); ctx.arc(W.cx, W.cy, fr, 0, PI2); ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(190,150,245,.35)'; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(W.cx, W.cy, fr + 8, 0, PI2); ctx.stroke();
      ctx.strokeStyle = 'rgba(235,215,255,.9)'; ctx.lineWidth = 5; ctx.setLineDash([26, 10]); ctx.lineDashOffset = now * 20;
      ctx.beginPath(); ctx.arc(W.cx, W.cy, fr, 0, PI2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function pill(s, x, y, size, bg, fg) {
    ctx.font = '800 ' + size + 'px ' + TF;
    var w = ctx.measureText(s).width + 22, h = size + 14;
    ctx.fillStyle = 'rgba(20,12,36,.35)'; rr(ctx, x - w / 2, y - h / 2 + 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = bg || 'rgba(30,20,50,.78)'; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.5; rr(ctx, x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, h / 2 - 1); ctx.stroke();
    text(s, x, y + 1, '800 ' + size + 'px ' + TF, fg || '#fff');
  }

  function drawHud(W, inp, now) {
    var me = W.player, sf = R.safe, top = 8 + sf.t, i;
    var mt = me && W.mode === 'gem' ? me.team : 0; // 내 팀(보석 모으기)
    // 위 가운데 안내
    if (W.mode === 'adv') {
      pill('🎯 남은 상대 ' + (W.foesLeft === undefined ? '?' : W.foesLeft) + (me ? '   ⭐ ' + me.kills : ''), VW / 2, top + 16, 14);
      for (i = 0; i < W.fighters.length; i++) {
        var bo = W.fighters[i];
        if (!bo.boss || !bo.alive) continue;
        var bw2 = Math.min(220, VW * 0.5), bx2 = VW / 2 - bw2 / 2, by2 = top + 38, hk2 = Math.max(0, bo.hp) / bo.maxHp;
        ctx.fillStyle = 'rgba(30,20,50,.8)'; rr(ctx, bx2 - 3, by2 - 3, bw2 + 6, 16, 8); ctx.fill();
        ctx.fillStyle = '#ff6b8b'; rr(ctx, bx2, by2, Math.max(4, bw2 * hk2), 10, 5); ctx.fill();
        text('대장 ' + bo.name, VW / 2, by2 + 22, '900 12px ' + TF, '#fff', 'rgba(30,20,50,.85)', 3);
        break;
      }
    } else if (W.mode === 'survival') {
      pill('🐾 남은 동물 ' + A.aliveCount(W) + (me ? '   ⭐ ' + me.kills : ''), VW / 2, top + 16, 14);
    } else {
      var tl = Math.ceil(W.timeLeft === undefined ? 170 : W.timeLeft);
      pill('우리 💎' + W.teamGems[mt] + ' : ' + W.teamGems[1 - mt] + ' 상대', VW / 2, top + 16, 14);
      pill('⏱ ' + Math.floor(tl / 60) + ':' + ('0' + tl % 60).slice(-2) + '  목표 10개', VW / 2, top + 46, 11);
      if (W.holdTeam >= 0 && !W.result) {
        var mine = W.holdTeam === mt;
        pill((mine ? '우리 팀 승리까지 ' : '상대 팀 승리까지 ') + Math.max(0, Math.ceil(W.holdT)), VW / 2, top + 78, 18, mine ? 'rgba(47,155,255,.9)' : 'rgba(255,80,80,.9)');
      }
    }
    // 알림 줄
    var fy = top + (W.mode === 'survival' ? 46 : W.mode === 'adv' ? 76 : 104);
    for (i = feed.length - 1; i >= 0; i--) {
      var fd = feed[i];
      fd.t -= 1 / 60;
      if (fd.t <= 0) { feed.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, fd.t);
      pill(fd.s, VW / 2, fy + (feed.length - 1 - i) * 24, 11, fd.mine ? 'rgba(255,170,30,.85)' : 'rgba(30,20,50,.55)');
      ctx.globalAlpha = 1;
    }
    // 작은 지도
    var ms = 72, mx = VW - ms - 8 - sf.r, my = top, m = W.map, q = ms / (m.w * T);
    ctx.fillStyle = 'rgba(20,12,36,.4)'; rr(ctx, mx - 4, my - 2, ms + 8, ms + 8, 10); ctx.fill();
    ctx.fillStyle = '#33294d'; rr(ctx, mx - 4, my - 4, ms + 8, ms + 8, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.5; rr(ctx, mx - 3, my - 3, ms + 6, ms + 6, 9); ctx.stroke();
    ctx.save(); rr(ctx, mx, my, ms, ms, 6); ctx.clip();
    ctx.globalAlpha = 0.95; ctx.drawImage(layer.mini, mx, my, ms, ms); ctx.globalAlpha = 1;
    if (W.mode === 'survival' && W.fogR < 5000) {
      ctx.fillStyle = 'rgba(150,95,225,.6)';
      ctx.beginPath(); ctx.rect(mx, my, ms, ms); ctx.moveTo(mx + W.cx * q + Math.max(0, W.fogR * q), my + W.cy * q); ctx.arc(mx + W.cx * q, my + W.cy * q, Math.max(0, W.fogR * q), 0, PI2); ctx.fill('evenodd');
    }
    for (i = 0; i < W.gems.length; i++) { ctx.fillStyle = '#c56cff'; ctx.fillRect(mx + W.gems[i].x * q - 1.5, my + W.gems[i].y * q - 1.5, 3, 3); }
    for (i = 0; i < W.fighters.length; i++) {
      var f = W.fighters[i];
      if (!f.alive) continue;
      var ally = me ? f.team === me.team : f.team === 0;
      if (me && !ally && !A.sees(W, me, f)) continue;
      ctx.fillStyle = f === me ? '#fff' : ally ? C_ALLY : C_FOE;
      ctx.beginPath(); ctx.arc(mx + f.x * q, my + f.y * q, f === me ? 3.6 : 2.6, 0, PI2); ctx.fill();
      if (f === me) {
        ctx.strokeStyle = C_ME; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 - (now % 1) * 0.6) + ')'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(mx + f.x * q, my + f.y * q, 4 + (now % 1) * 6, 0, PI2); ctx.stroke();
      }
    }
    ctx.restore();

    // 조작 단추
    var L = A.Input.layout(VW, VH, sf);
    if (inp && inp.touch) {
      stick(inp.move, L.move); stick(inp.aim, L.aim);
      if (!inp.aim) text('쏘기', L.aim.x, L.aim.y, '800 13px ' + TF, 'rgba(255,255,255,.85)', 'rgba(30,20,50,.45)', 3);
      if (!inp.move) text('이동', L.move.x, L.move.y, '800 13px ' + TF, 'rgba(255,255,255,.85)', 'rgba(30,20,50,.45)', 3);
    }
    if (me) {
      var s = L.sup, ready = me.sup >= 1, pulse = ready ? 1 + Math.sin(now * 8) * 0.06 : 1, id = me.ch.id;
      if (ready) { // 빙글 도는 빛줄기
        ctx.fillStyle = 'rgba(255,220,90,.4)';
        starPath(ctx, s.x, s.y, s.r * 1.45, s.r * 1.02, 10, now * 1.4); ctx.fill();
      }
      ctx.fillStyle = 'rgba(20,12,36,.35)'; ctx.beginPath(); ctx.arc(s.x, s.y + 3, s.r * pulse, 0, PI2); ctx.fill();
      ctx.fillStyle = ready ? '#ffc41e' : 'rgba(30,20,50,.62)';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * pulse, 0, PI2); ctx.fill();
      if (ready) { ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(s.x, s.y - 3, s.r * pulse * 0.82, 0, PI2); ctx.fill(); }
      ctx.strokeStyle = ready ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * pulse, 0, PI2); ctx.stroke();
      if (!ready) {
        ctx.strokeStyle = '#ffc41e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 4, -PI / 2, -PI / 2 + Math.max(0.001, me.sup) * PI2); ctx.stroke();
      }
      ctx.globalAlpha = ready ? 1 : 0.7;
      var hd = sHead(id), fc = sFace(id, 'n'), hk = 0.82;
      ctx.drawImage(hd.c, s.x - hd.ox * hk, s.y - 4 - hd.oy * hk, hd.w * hk, hd.h * hk);
      ctx.drawImage(fc.c, s.x - fc.ox * hk, s.y - 4 - fc.oy * hk, fc.w * hk, fc.h * hk);
      ctx.globalAlpha = 1;
      text(ready ? '필살기!' : Math.floor(me.sup * 100) + '%', s.x, s.y + 21, '900 11px ' + TF, ready ? '#5a3200' : '#fff', ready ? 'rgba(255,255,255,.7)' : 'rgba(30,20,50,.8)', 3);
      if (!inp.touch) text('스페이스', s.x, s.y + s.r + 11, '800 11px ' + TF, '#fff', 'rgba(30,20,50,.7)', 3);
    }

    // 가운데 큰 글자
    var big = null, sub = null, cy = VH * (VH < 500 ? 0.52 : 0.36), pop = 1;
    if (W.state === 'count') {
      var n = Math.ceil(W.countT - 0.3);
      big = n > 0 ? '' + Math.min(3, n) : '시작!';
      sub = W.mode === 'adv' ? (W.adv && W.adv.sub || '상대를 모두 퐁!') : W.mode === 'survival' ? '끝까지 살아남아요!' : '보석 10개를 모아 지켜요!';
      var fr = (W.countT - 0.3) - Math.floor(W.countT - 0.3);
      if (fr > 0.8) pop = 1 + (fr - 0.8) * 1.6;
    } else if (W.ending >= 0 || W.state === 'over') {
      var r = W.result;
      if (W.mode === 'adv') big = r.win ? '🎉 클리어!' : '아쉬워요';
      else if (W.mode === 'survival') big = r.rank === 1 ? '🏆 1등!' : r.rank ? '퐁! ' + r.rank + '등' : '끝!';
      else big = r.draw ? '비겼어요' : r.win ? '🎉 승리!' : '아쉬워요';
    } else if (W.t < 0.7) big = '시작!';
    else if (me && !me.alive && W.humans && W.mode === 'survival') { big = '퐁! ' + me.rank + '등'; sub = '친구를 응원해요!'; }
    else if (me && !me.alive && W.mode === 'gem') { big = '' + Math.max(1, Math.ceil(me.respawn)); sub = '곧 다시 나와요'; }
    if (big) {
      var bf = '900 ' + Math.round(Math.min(64, VW * 0.15) * pop) + 'px ' + TF;
      text(big, VW / 2, cy + 4, bf, 'rgba(30,20,50,.5)', 'rgba(30,20,50,.5)', 8);
      text(big, VW / 2, cy, bf, '#fff', 'rgba(30,20,50,.9)', 8);
    }
    if (sub) pill(sub, VW / 2, cy + 56, 15);
    if (me && me.alive && me.fogged) {
      ctx.fillStyle = 'rgba(150,60,220,' + (0.14 + Math.sin(now * 8) * 0.06) + ')'; ctx.fillRect(0, 0, VW, VH);
      pill('안개 밖이에요! 안쪽으로!', VW / 2, VH * 0.24, 15, 'rgba(120,50,200,.9)');
    }
  }
  function stick(st, home) {
    var ox = st ? st.ox : home.x, oy = st ? st.oy : home.y;
    ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ox, oy, 48, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(ox, oy, 34, 0, PI2); ctx.fill();
    if (st) {
      var dx = st.x - st.ox, dy = st.y - st.oy, l = Math.hypot(dx, dy), k = l > 48 ? 48 / l : 1;
      ctx.fillStyle = 'rgba(30,20,50,.3)'; ctx.beginPath(); ctx.arc(ox + dx * k, oy + dy * k + 2, 22, 0, PI2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(ox + dx * k, oy + dy * k, 22, 0, PI2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(ox + dx * k - 5, oy + dy * k - 6, 8, 0, PI2); ctx.fill();
    }
  }

  R.draw = function (W, inp, now, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = layer ? layer.th.bg : '#2b2440';
    ctx.fillRect(0, 0, VW, VH);
    if (!W || !layer) return;
    drawWorld(W, inp, now, dt);
    drawVig();
    if (hurtT > 0) hurtT -= dt;
    drawHud(W, inp, now);
  };
})();
