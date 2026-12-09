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
  function sCrate() {
    return mk('crate', T, T + 6, 0, 6, function (g) {
      var i, w = T - 6;
      g.lineJoin = 'round';
      rr(g, 3, 6, w, T - 9, 6); fs(g, '#7a4a20', '#4a2a10', 2);
      rr(g, 3, -4, w, T - 10, 6); fs(g, '#d19a56', '#4a2a10', 2);
      g.strokeStyle = 'rgba(122,74,32,.55)'; g.lineWidth = 1.5; g.beginPath();
      for (i = 1; i < 4; i++) { g.moveTo(3 + i * w / 4, -2); g.lineTo(3 + i * w / 4, T - 16); }
      g.stroke();
      g.strokeStyle = '#9a6a30'; g.lineWidth = 4;
      rr(g, 6.5, -0.5, w - 7, T - 17, 4); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.3)'; rr(g, 7, -1.5, w - 8, 3, 1.5); g.fill();
      el(g, T / 2, T / 2 - 9, 10, 10); fs(g, '#3fd66c', '#0f5a2a', 1.8);
      boltPath(g, T / 2, T / 2 - 9, 0.9); fs(g, '#fff36b', '#7a5a00', 1.2);
      g.fillStyle = '#5a3414';
      el(g, 8.5, 1.5, 1.4, 1.4); g.fill(); el(g, T - 8.5, 1.5, 1.4, 1.4); g.fill(); el(g, 8.5, T - 19.5, 1.4, 1.4); g.fill(); el(g, T - 8.5, T - 19.5, 1.4, 1.4); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(5, T - 14); g.lineTo(T - 5, T - 14); g.stroke();
    });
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
    } else {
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
        }
      }
      g.fillStyle = th.top; rr4(g, px, yt, T, T, tl ? 9 : 0, tr ? 9 : 0, 0, 0); g.fill();
      if (rnd() < 0.5) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(px, yt + T / 2, T, T / 2); }
      // 블록 이음매
      if (id === 'snow') {
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
        g.moveTo(px + 10, yt + 30); g.lineTo(px + 22, yt + 18); g.moveTo(px + 26, yt + 38); g.lineTo(px + 38, yt + 26); g.stroke();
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
      } else if (id === 'grass' && rnd() < 0.16) {
        var mx = px + 12 + rnd() * 24, my = yt + 14 + rnd() * 18;
        el(g, mx, my, 6, 4.4); fs(g, th.bush2, shade(th.bush, -0.3), 1.2); el(g, mx + 5, my + 2, 4, 3); fs(g, shade(th.bush2, 0.12), shade(th.bush, -0.3), 1.2);
      } else if (id === 'sand' && rnd() < 0.2) {
        var kx = px + 10 + rnd() * 26, ky = yt + 8 + rnd() * 28;
        g.strokeStyle = 'rgba(90,40,20,.35)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(kx - 5, ky - 4); g.lineTo(kx, ky); g.lineTo(kx - 2, ky + 5); g.moveTo(kx, ky); g.lineTo(kx + 5, ky - 1); g.stroke();
      }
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
    L.tuftCol = shade(th.f1, -0.3); L.dust = id === 'snow' ? '#ffffff' : id === 'sand' ? '#e6c98a' : '#e9dcb4';
    layer = L;
    parts.length = 0; feed.length = 0; shake = 0; crateHit = {}; prevB.length = 0;
    var f = W.player || W.fighters[0];
    cam.x = f.x; cam.y = f.y;
  };

  // ---- 효과 ----
  function pp(o) { // 너무 많아지면 오래된 것부터 버린다
    if (parts.length >= MAXP) parts.shift();
    o.max = o.life; parts.push(o);
  }
  function seen(x, y) { return x > view.x0 - 80 && x < view.x1 + 80 && y > view.y0 - 80 && y < view.y1 + 80; }
  function float(x, y, s, color, size) { pp({ k: 't', x: x, y: y, vy: -60, life: 0.8, s: s, color: color, size: size || 18 }); }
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
  function st(f) { var s = rst.get(f); if (!s) { s = { flip: 1, recoil: 0, hit: 0, dust: 0, hpL: 1, blink: Math.random() * 4 }; rst.set(f, s); } return s; }

  R.onEvent = function (e, W) {
    var me = W.player, mine, vis = seen(e.x, e.y), i;
    if (e.k === 'hit') {
      mine = e.to === me;
      if (e.to) st(e.to).hit = 1;
      if (vis) {
        float(e.x + (Math.random() - 0.5) * 16, e.y - 30, '' + e.dmg, mine ? '#ff4a4a' : e.by === me ? '#ffffff' : '#ffe9a8', e.by === me || mine ? 20 : 14);
        sparks(e.x, e.y - 2, 5, mine ? '#ffb0a0' : '#fff3b0', 170);
        ring(e.x, e.y - 2, 5, 22, 'rgba(255,255,255,.9)', 0.16);
      }
      if (mine) shake = Math.max(shake, 7);
      else if (e.by === me && e.dmg >= 800) shake = Math.max(shake, 3.5);
    } else if (e.k === 'ko') {
      if (vis) {
        clouds(e.x, e.y, 8, '#ffffff', 13, 70); stars(e.x, e.y, 7, '#ffd93b', 7);
        ring(e.x, e.y, 10, 60, '#ffffff', 0.45);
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
          pp({ k: 'q', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 420, life: 0.6, color: i % 2 ? '#d19a56' : '#8a5a2b', r: 4 + Math.random() * 3, rot: Math.random() * 6 });
        }
        clouds(e.x, e.y, 4, '#f3e2c2', 12, 50); ring(e.x, e.y, 8, 40, '#ffe9a8', 0.3);
      } else { ring(e.x, e.y, 14, 26, '#ffffff', 0.15); dots(e.x, e.y, 2, '#d19a56', 2.5, 90); }
    } else if (e.k === 'cube') {
      if (e.who === me) float(e.x, e.y - 30, '힘 +1!', '#3ddc6a', 20);
      if (vis) { ring(e.x, e.y, 8, 34, '#7dff9a', 0.3); stars(e.x, e.y - 6, 5, '#c9ffd6', 5, 110); }
    } else if (e.k === 'gem') {
      if (vis) { float(e.x, e.y - 30, '+💎', '#b06cff', 18); stars(e.x, e.y - 6, 4, '#e6c8ff', 5, 110); }
    } else if (e.k === 'super') {
      if (vis) {
        ring(e.x, e.y, 14, 70, '#ffd23f', 0.45); ring(e.x, e.y, 6, 46, '#fff3b0', 0.3);
        sparks(e.x, e.y, 12, '#ffe27a', 260); stars(e.x, e.y, 5, '#fff3a6', 6, 80);
        float(e.x, e.y - 48, e.who.ch.supName + '!', '#ffb300', 18);
      }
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
        p.y += p.vy * dt;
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
        ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 1; ctx.strokeRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
        ctx.restore();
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

  function drawFighter(W, f, me, now, dt) {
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
    if (f.slow > 0) { // 느려짐 눈꽃
      ctx.strokeStyle = '#dff3ff'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      for (i = 0; i < 3; i++) { var sa2 = i * PI / 3 + now; ctx.moveTo(x + 19 + Math.cos(sa2) * 6, y + 10 + Math.sin(sa2) * 6); ctx.lineTo(x + 19 - Math.cos(sa2) * 6, y + 10 - Math.sin(sa2) * 6); }
      ctx.stroke();
    }
    // 이름·체력
    var by = f.y - (id === 'rabbit' ? 46 : 40) + hop * 0.5, bw = 46, bx = f.x - bw / 2;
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

    var cube = sCube(), gem = sGem(), crate = sCrate(), bob, tw;
    for (i = 0; i < W.cubes.length; i++) {
      var c = W.cubes[i]; bob = Math.sin(now * 5 + i) * 2;
      ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 13, 10 - bob * 0.5, 4, 0, 0, PI2); ctx.fill();
      ctx.strokeStyle = 'rgba(125,255,154,' + (0.5 + Math.sin(now * 4 + i) * 0.25) + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 13, 15, 6.5, 0, 0, PI2); ctx.stroke();
      ds(cube, c.x, c.y + bob);
      tw = Math.max(0, Math.sin(now * 3 + i * 2.1)) * 4;
      if (tw > 0.5) { starPath(ctx, c.x + 9, c.y - 10 + bob, tw, tw * 0.35, 4, 0); ctx.fillStyle = '#fff'; ctx.fill(); }
    }
    for (i = 0; i < W.gems.length; i++) {
      var g = W.gems[i]; bob = Math.sin(now * 5 + i * 2) * 2.5;
      ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.beginPath(); ctx.ellipse(g.x, g.y + 13, 9 - bob * 0.5, 4, 0, 0, PI2); ctx.fill();
      ctx.drawImage(gem.c, g.x - 18, g.y - 17 + bob, 36, 36);
      tw = Math.max(0, Math.sin(now * 3.4 + i * 1.7)) * 4.5;
      if (tw > 0.5) { starPath(ctx, g.x - 8, g.y - 9 + bob, tw, tw * 0.35, 4, 0); ctx.fillStyle = '#fff'; ctx.fill(); }
    }
    for (i = 0; i < W.crates.length; i++) {
      var id = W.crates[i]; x = (id % m.w) * T; y = Math.floor(id / m.w) * T;
      ctx.fillStyle = 'rgba(30,20,50,.2)'; rr(ctx, x + 6, y + 8, T - 4, T - 6, 8); ctx.fill();
      if (crateHit[id] > 0) {
        s = crateHit[id] / 0.18; crateHit[id] -= dt;
        ctx.save(); ctx.translate(x + T / 2, y + T); ctx.scale(1 + s * 0.1, 1 - s * 0.1); ctx.translate(-x - T / 2, -y - T);
        ds(crate, x, y); ctx.restore();
      } else ds(crate, x, y);
      var hp = W.crate[id] / 1800;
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
    drawParts(dt);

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
    if (W.mode === 'survival') {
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
    var fy = top + (W.mode === 'survival' ? 46 : 104);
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
      sub = W.mode === 'survival' ? '끝까지 살아남아요!' : '보석 10개를 모아 지켜요!';
      var fr = (W.countT - 0.3) - Math.floor(W.countT - 0.3);
      if (fr > 0.8) pop = 1 + (fr - 0.8) * 1.6;
    } else if (W.ending >= 0 || W.state === 'over') {
      var r = W.result;
      if (W.mode === 'survival') big = r.rank === 1 ? '🏆 1등!' : r.rank ? '퐁! ' + r.rank + '등' : '끝!';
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
    drawHud(W, inp, now);
  };
})();
