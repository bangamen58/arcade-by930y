// 점프 코스 — 그리기. 그림은 전부 캔버스 도형과 이모지. 자주 쓰는 칸은 미리 그려 두고 붙인다.
(function () {
  'use strict';
  var O = window.Obby, C = O.C, P = O.P;
  var JC = window.JC = window.JC || {};
  var R = JC.R = {};
  var FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var OUT = '#3d2f45';   // 테두리 색

  // sky: 위·아래 하늘, far·near: 먼 산 두 겹, sun: 해(달) 색, cloud: 구름 색
  R.THEMES = [
    { name: '하늘 섬', sky: ['#58b4ff', '#d9f3ff'], block: '#b9814f', top: '#6fcf5f', edge: '#96683c', deco: ['🎈', '🪁', '🎈'], plank: '#d9a066',
      far: '#9fd0f5', near: '#7fbfe8', sun: '#fff3b0', cloud: '#ffffff' },
    { name: '사탕 나라', sky: ['#ff9fd0', '#fff0c4'], block: '#ff9ec4', top: '#fffafc', edge: '#ee79a8', deco: ['🍭', '🍬', '🧁'], plank: '#c98be0',
      far: '#ffc4e2', near: '#f7a8d4', sun: '#fff7d6', cloud: '#fff4fb' },
    { name: '얼음 동굴', sky: ['#2c4877', '#9fd0f2'], block: '#7c9fc4', top: '#f4fbff', edge: '#5d82a8', deco: ['❄️', '💎', '❄️'], plank: '#9cc4dd',
      far: '#4a6f9f', near: '#6a94c0', sun: '#dff4ff', cloud: '#d8efff' },
    { name: '불꽃 화산', sky: ['#33182f', '#f08a4c'], block: '#6d4b4b', top: '#2f2327', edge: '#503636', deco: ['☄️', '✨', '☄️'], plank: '#b0703f',
      far: '#7a3a44', near: '#4c2632', sun: '#ffb36b', cloud: '#5a3440' },
    { name: '밤하늘', sky: ['#141a48', '#62509a'], block: '#6f6aa8', top: '#bdb8f2', edge: '#55508a', deco: ['🪐', '🛸', '🪐'], plank: '#8f8ad0',
      far: '#3c3a7c', near: '#2b2960', sun: '#fff8d8', cloud: '#4b4a8c' },
    { name: '놀이공원', sky: ['#7b6cf2', '#ffd3b0'], block: '#4cc3cc', top: '#fff4d6', edge: '#2f8f9a', deco: ['🎈', '🎠', '🎈'], plank: '#ff9a6b',
      far: '#b9a3f2', near: '#9c86e6', sun: '#fff0c2', cloud: '#ffeaf4' }
  ];
  var TELE = ['#ff6b9d', '#4dc3ff', '#ffc233', '#7be06b'];

  // ───────── 색 도우미 ─────────
  function hx(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function h2(n) { n = Math.max(0, Math.min(255, Math.round(n))); return (n < 16 ? '0' : '') + n.toString(16); }
  function mix(a, b, t) { a = hx(a); b = hx(b); return '#' + h2(a[0] + (b[0] - a[0]) * t) + h2(a[1] + (b[1] - a[1]) * t) + h2(a[2] + (b[2] - a[2]) * t); }
  function shade(c, t) { return t < 0 ? mix(c, '#000000', -t) : mix(c, '#ffffff', t); }
  function rgba(c, a) { c = hx(c); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function hash(n) { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }
  function rng(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }

  var sprites = {}, dpr = 1;
  R.setDpr = function (d) { if (d !== dpr) { dpr = d; sprites = {}; buckets = {}; nb = 0; bgc = {}; heroC = {}; } };
  function spr(ch, size) {
    size = Math.max(8, Math.round(size));
    var k = ch + '|' + size, c = sprites[k];
    if (!c) {
      c = document.createElement('canvas');
      var d = Math.ceil(size * 1.5);
      c.width = c.height = Math.ceil(d * dpr);
      var x = c.getContext('2d');
      x.scale(dpr, dpr);
      x.font = size + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(ch, d / 2, d / 2 + size * 0.06);
      c._d = d;
      sprites[k] = c;
    }
    return c;
  }
  function emoji(ctx, ch, x, y, size) { var c = spr(ch, size); ctx.drawImage(c, x - c._d / 2, y - c._d / 2, c._d, c._d); }
  R.emoji = emoji;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); }
  // 채우고 테두리
  function fs(ctx, fill) { ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
  // 네 갈래 반짝
  function twinkle(ctx, x, y, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }

  // ───────── 미리 그려 두는 칸 ─────────
  var buckets = {}, nb = 0, tb = null, M = 0;
  function useTs(ts) {
    var k = ts.toFixed(2);
    tb = buckets[k];
    if (!tb) { if (nb >= 6) { buckets = {}; nb = 0; } tb = buckets[k] = { B: [] }; nb++; }
    M = Math.ceil(ts * 0.4);
  }
  // fn(x, ts): 칸 왼쪽 위를 (0,0) 으로 그린다. 둘레에 M 만큼 여유가 있다.
  function tile(key, ts, fn, wt) {
    var c = tb[key];
    if (c) return c;
    c = document.createElement('canvas');
    var w = Math.ceil(ts * (wt || 1)) + 1 + 2 * M, h = Math.ceil(ts) + 1 + 2 * M;
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    var x = c.getContext('2d');
    x.scale(dpr, dpr); x.translate(M, M);
    x.lineJoin = 'round';
    fn(x, ts);
    c._w = w; c._h = h;
    tb[key] = c;
    return c;
  }
  function put(ctx, c, px, py) { ctx.drawImage(c, px - M, py - M, c._w, c._h); }

  // 드러난 모서리를 둥글게 깎고(carve) 테두리를 두른다(outline). u,l,r,d: 그쪽이 비었는지
  function carve(x, ts, u, l, r, d, rad) {
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    x.beginPath();
    if (u && l) { x.moveTo(-1, -1); x.lineTo(rad, -1); x.lineTo(rad, 0); x.quadraticCurveTo(0, 0, 0, rad); x.lineTo(-1, rad); x.closePath(); }
    if (u && r) { x.moveTo(ts + 2, -1); x.lineTo(ts - rad, -1); x.lineTo(ts - rad, 0); x.quadraticCurveTo(ts, 0, ts, rad); x.lineTo(ts + 2, rad); x.closePath(); }
    if (d && l) { x.moveTo(-1, ts + 2); x.lineTo(rad, ts + 2); x.lineTo(rad, ts); x.quadraticCurveTo(0, ts, 0, ts - rad); x.lineTo(-1, ts - rad); x.closePath(); }
    if (d && r) { x.moveTo(ts + 2, ts + 2); x.lineTo(ts - rad, ts + 2); x.lineTo(ts - rad, ts); x.quadraticCurveTo(ts, ts, ts, ts - rad); x.lineTo(ts + 2, ts - rad); x.closePath(); }
    x.fill();
    x.globalCompositeOperation = 'source-over';
  }
  function outline(x, ts, u, l, r, d, rad, col, lw) {
    var a = lw / 2, w = ts, tl = u && l, tr = u && r, bl = d && l, br = d && r;
    x.strokeStyle = col; x.lineWidth = lw;
    x.beginPath();
    if (u) { x.moveTo(tl ? rad : 0, a); x.lineTo(tr ? w - rad : w + 1, a); if (tr) x.quadraticCurveTo(w - a, a, w - a, rad); }
    if (r) { x.moveTo(w - a, tr ? rad : 0); x.lineTo(w - a, br ? w - rad : w + 1); if (br) x.quadraticCurveTo(w - a, w - a, w - rad, w - a); }
    if (d) { x.moveTo(br ? w - rad : w + 1, w - a); x.lineTo(bl ? rad : 0, w - a); if (bl) x.quadraticCurveTo(a, w - a, a, w - rad); }
    if (l) { x.moveTo(a, bl ? w - rad : w + 1); x.lineTo(a, tl ? rad : 0); if (tl) x.quadraticCurveTo(a, a, rad, a); }
    x.stroke();
  }

  // 땅 블록. depth: 위에 쌓인 블록 수(0 이면 맨 위), v: 무늬 번호(4 이상이면 풀·꽃 장식)
  function drawBlock(x, ts, ti, depth, l, r, d, v) {
    var th = R.THEMES[ti], u = depth === 0, rnd = rng(ti * 97 + depth * 13 + v * 7 + 5), i;
    var base = shade(th.block, depth === 0 ? 0.04 : depth === 1 ? -0.05 : -0.13), dark = shade(th.edge, depth === 2 ? -0.12 : 0);
    var w = r ? ts : ts + 1, h = d ? ts : ts + 1, rad = ts * 0.14, lw = Math.max(1.5, ts * 0.055);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    // 속 무늬
    if (ti === 0) {
      x.fillStyle = dark;
      for (i = 0; i < 2 + (v & 1); i++) { ell(x, ts * (0.18 + rnd() * 0.64), ts * (0.4 + rnd() * 0.45), ts * (0.07 + rnd() * 0.06), ts * 0.055, 0); x.fill(); }
      x.fillStyle = rgba('#ffffff', 0.13);
      for (i = 0; i < 2; i++) { ell(x, ts * (0.15 + rnd() * 0.7), ts * (0.35 + rnd() * 0.5), ts * 0.045, ts * 0.03, 0); x.fill(); }
    } else if (ti === 1) {
      x.strokeStyle = rgba('#ffffff', 0.28); x.lineWidth = Math.max(1, ts * 0.05);
      x.beginPath();
      for (i = -1; i < 3; i++) { x.moveTo(ts * (i * 0.5), ts + 1); x.lineTo(ts * (i * 0.5 + 1), 0); }
      x.stroke();
      var sp = ['#ff5c8a', '#4dc3ff', '#ffd23f', '#7be06b', '#b47bff'];
      for (i = 0; i < 3; i++) { x.fillStyle = sp[Math.floor(rnd() * 5)]; x.save(); x.translate(ts * (0.15 + rnd() * 0.7), ts * (0.38 + rnd() * 0.5)); x.rotate(rnd() * 3); rr(x, -ts * 0.06, -ts * 0.022, ts * 0.12, ts * 0.045, ts * 0.02); x.fill(); x.restore(); }
    } else if (ti === 2) {
      x.fillStyle = rgba('#ffffff', v & 1 ? 0.14 : 0);
      x.beginPath(); var ax = ts * (0.1 + rnd() * 0.3), ay = ts * (0.35 + rnd() * 0.2);
      x.moveTo(ax, ay); x.lineTo(ax + ts * 0.4, ay + ts * 0.1); x.lineTo(ax + ts * 0.15, ay + ts * 0.42); x.closePath(); x.fill();
      x.strokeStyle = v === 2 ? dark : 'rgba(0,0,0,0)'; x.lineWidth = Math.max(1, ts * 0.04);
      x.beginPath(); ax = ts * (0.5 + rnd() * 0.3); ay = ts * (0.3 + rnd() * 0.2);
      x.moveTo(ax, ay); x.lineTo(ax - ts * 0.12, ay + ts * 0.2); x.lineTo(ax + ts * 0.05, ay + ts * 0.34); x.stroke();
    } else if (ti === 3) {
      x.fillStyle = dark;
      for (i = 0; i < 2; i++) {
        ax = ts * (0.1 + rnd() * 0.5); ay = ts * (0.3 + rnd() * 0.4);
        x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + ts * 0.3, ay - ts * 0.06); x.lineTo(ax + ts * 0.36, ay + ts * 0.18); x.lineTo(ax + ts * 0.08, ay + ts * 0.24); x.closePath(); x.fill();
      }
      if (v === 1 && depth > 0) {
        x.strokeStyle = rgba('#ff7a2f', 0.3); x.lineWidth = ts * 0.12; x.lineCap = 'round';
        x.beginPath(); x.moveTo(ts * 0.2, ts * (0.3 + depth * 0.15)); x.lineTo(ts * 0.42, ts * 0.52); x.lineTo(ts * 0.5, ts * 0.8); x.moveTo(ts * 0.42, ts * 0.52); x.lineTo(ts * 0.74, ts * (0.6 - depth * 0.1)); x.stroke();
        x.strokeStyle = '#ffc04a'; x.lineWidth = Math.max(1, ts * 0.045); x.stroke(); x.lineCap = 'butt';
      }
    } else if (ti === 5) {      // 장난감 블록: 물방울 무늬와 이음매
      x.fillStyle = rgba('#ffffff', 0.24);
      for (i = 0; i < 3; i++) { ell(x, ts * (0.2 + ((i + v) % 3) * 0.3), ts * (0.3 + ((i * 2 + v) % 3) * 0.22), ts * 0.065, ts * 0.065, 0); x.fill(); }
      x.fillStyle = rgba('#000000', 0.07); x.fillRect(0, ts * 0.5, w, ts * 0.07);
      if (v === 3 && depth > 0) twinkle(x, ts * 0.68, ts * 0.74, ts * 0.1, rgba('#fff6b0', 0.85));
    } else {
      x.strokeStyle = dark; x.lineWidth = Math.max(1, ts * 0.04);
      x.beginPath(); x.moveTo(0, ts * 0.5); x.lineTo(ts + 1, ts * 0.5);
      x.moveTo(ts * 0.5, u ? ts * 0.2 : 0); x.lineTo(ts * 0.5, ts * 0.5); x.moveTo(ts * 0.02, ts * 0.5); x.lineTo(ts * 0.02, ts + 1); x.stroke();
      x.fillStyle = rgba('#ffffff', 0.16);
      x.fillRect(ts * 0.06, ts * 0.55, ts * 0.86, ts * 0.05); x.fillRect(ts * 0.56, ts * 0.06, ts * 0.38, ts * 0.05);
      if (v & 1) twinkle(x, ts * (0.2 + rnd() * 0.6), ts * (0.62 + rnd() * 0.25), ts * 0.07, rgba('#fff6b0', 0.75));
    }
    // 빛(왼쪽 위)과 그늘(오른쪽 아래)
    if (l) { x.fillStyle = rgba('#ffffff', 0.2); x.fillRect(0, 0, ts * 0.1, h); }
    if (r) { x.fillStyle = rgba('#000000', 0.2); x.fillRect(ts * 0.88, 0, ts * 0.12, h); }
    if (d) { x.fillStyle = rgba('#000000', 0.24); x.fillRect(0, ts * 0.84, w, ts * 0.16); }
    carve(x, ts, u, l, r, d, rad);
    if (u) {
      // 윗면: 세계마다 다른 덮개
      var ox = l ? -ts * 0.04 : -lw * 2, cw = ts - ox + (r ? ts * 0.04 : lw * 2 + 1), ch = ts * 0.26, cr = ts * 0.12;
      var top = th.top, topD = shade(th.top, -0.22), n;
      x.save(); x.beginPath(); x.rect(l ? -M : 0, -M, ts + 1 + (l ? M : 0) + (r ? M : 0), ts + 2 * M); x.clip();   // 이웃 칸 쪽 테두리는 잘라 낸다
      x.fillStyle = rgba('#000000', 0.16); x.fillRect(l ? ts * 0.06 : 0, ch, w - (l ? ts * 0.06 : 0) - (r ? ts * 0.06 : 0), ts * 0.07);
      x.beginPath();
      x.moveTo(ox + (l ? cr : 0), -ts * 0.02); x.lineTo(ox + cw - (r ? cr : 0), -ts * 0.02);
      if (r) x.quadraticCurveTo(ox + cw, -ts * 0.02, ox + cw, cr);
      x.lineTo(ox + cw, ch * 0.7);
      if (ti === 1) {          // 흘러내리는 크림
        var dl = [0.9, 1.5, 0.75, 1.25];
        for (n = 3; n >= 0; n--) { var x1 = ox + cw * (n + 1) / 4, x0 = ox + cw * n / 4, yy = ch * dl[(n + v) % 4]; x.lineTo(x1, yy - ts * 0.04); x.quadraticCurveTo(x1, yy + ts * 0.05, (x0 + x1) / 2, yy + ts * 0.05); x.quadraticCurveTo(x0, yy + ts * 0.05, x0, yy - ts * 0.04); }
      } else if (ti === 3 || ti === 4) {
        x.lineTo(ox + cw, ch * 0.72); x.lineTo(ox, ch * 0.72);
      } else if (ti === 5) {   // 천막 차양: 둥근 물결 네 개
        for (n = 3; n >= 0; n--) { var sx1 = ox + cw * (n + 1) / 4, sx0 = ox + cw * n / 4; x.lineTo(sx1, ch * 0.78); x.quadraticCurveTo((sx0 + sx1) / 2, ch * 1.5, sx0, ch * 0.78); }
      } else {                 // 풀·눈: 물결 모양 아랫단
        for (n = 2; n >= 0; n--) { x.quadraticCurveTo(ox + cw * (n + 0.5) / 3, ch * (1.25 + ((n + v) % 2) * 0.2), ox + cw * n / 3, ch * 0.7); }
      }
      x.lineTo(ox, l ? cr : -ts * 0.02);
      if (l) x.quadraticCurveTo(ox, -ts * 0.02, ox + cr, -ts * 0.02);
      x.closePath();
      x.fillStyle = top; x.fill();
      if (ti === 5) { x.save(); x.clip(); x.fillStyle = '#ff6f91'; for (n = 0; n < 4; n++) x.fillRect(ox + cw * n / 4 + cw / 16, -ts * 0.1, cw / 8, ts * 0.7); x.restore(); }
      x.strokeStyle = shade(th.edge, -0.4); x.lineWidth = lw; x.stroke();
      // 윗면 밝은 줄
      x.fillStyle = ti === 3 ? rgba('#ff8a3a', 0.9) : rgba('#ffffff', ti === 0 ? 0.38 : 0.55);
      if (ti === 3) x.fillRect(ox + lw, ch * 0.72 - ts * 0.065, cw - lw * 2, ts * 0.045);
      else rr(x, ox + ts * 0.1, ts * 0.04, cw - ts * 0.2, ts * 0.06, ts * 0.03), x.fill();
      if (ti === 0) {          // 풀잎
        x.fillStyle = topD;
        for (n = 0; n < 3; n++) { ax = ts * (0.16 + n * 0.3 + rnd() * 0.08); x.beginPath(); x.moveTo(ax - ts * 0.05, ts * 0.17); x.lineTo(ax, ts * 0.07); x.lineTo(ax + ts * 0.05, ts * 0.17); x.fill(); }
        x.fillStyle = shade(top, -0.08); x.strokeStyle = shade(th.edge, -0.4);
        for (n = 0; n < 2; n++) { ax = ts * (0.25 + n * 0.42 + rnd() * 0.1); x.beginPath(); x.moveTo(ax - ts * 0.06, 0); x.quadraticCurveTo(ax - ts * 0.02, -ts * 0.1, ax + ts * 0.03, -ts * 0.13); x.quadraticCurveTo(ax + ts * 0.04, -ts * 0.05, ax + ts * 0.07, 0); x.fill(); }
      } else if (ti === 1) {
        for (n = 0; n < 3; n++) { x.fillStyle = ['#ff5c8a', '#4dc3ff', '#ffd23f', '#7be06b'][Math.floor(rnd() * 4)]; ell(x, ts * (0.2 + n * 0.3), ts * (0.14 + rnd() * 0.04), ts * 0.035, ts * 0.035, 0); x.fill(); }
      } else if (ti === 2) {
        x.fillStyle = rgba('#8fc4e8', 0.5);
        for (n = 0; n < 2; n++) { ell(x, ts * (0.3 + n * 0.4), ts * 0.2, ts * 0.1, ts * 0.03, 0); x.fill(); }
      } else if (ti === 5) {
        x.fillStyle = rgba('#ffffff', 0.5); for (n = 0; n < 2; n++) { ell(x, ts * (0.28 + n * 0.44), ts * 0.08, ts * 0.05, ts * 0.025, 0); x.fill(); }
      } else if (ti === 4) {
        x.fillStyle = shade(top, -0.2);
        for (n = 0; n < 3; n++) { ell(x, ts * (0.2 + n * 0.3), ts * 0.115, ts * 0.045, ts * 0.03, 0); x.fill(); }
      } else {
        x.fillStyle = rgba('#ffffff', 0.12);
        for (n = 0; n < 3; n++) x.fillRect(ts * (0.12 + rnd() * 0.7), ts * (0.03 + rnd() * 0.06), ts * 0.06, ts * 0.03);
      }
      x.restore();
      // 작은 장식 (발판이 아니라 그림일 뿐)
      if (v >= 4) {
        x.lineWidth = Math.max(1, ts * 0.04); x.strokeStyle = shade(th.edge, -0.4);
        ax = ts * (0.3 + (v - 4) * 0.2);
        if (ti === 0) {
          if (v === 6) { x.fillStyle = shade(top, -0.1); for (n = -1; n <= 1; n++) { x.beginPath(); x.moveTo(ax + n * ts * 0.07 - ts * 0.04, 0); x.lineTo(ax + n * ts * 0.11, -ts * (0.26 - Math.abs(n) * 0.07)); x.lineTo(ax + n * ts * 0.07 + ts * 0.04, 0); x.fill(); } }
          else {
            x.strokeStyle = '#3f9a45'; x.beginPath(); x.moveTo(ax, 0); x.lineTo(ax, -ts * 0.2); x.stroke();
            x.fillStyle = v === 4 ? '#ff8fb1' : '#ffe26b';
            for (n = 0; n < 5; n++) { ell(x, ax + Math.cos(n * 1.257) * ts * 0.06, -ts * 0.24 + Math.sin(n * 1.257) * ts * 0.06, ts * 0.045, ts * 0.045, 0); x.fill(); }
            x.fillStyle = v === 4 ? '#fff3b0' : '#ff9d3c'; ell(x, ax, -ts * 0.24, ts * 0.04, ts * 0.04, 0); x.fill();
          }
        } else if (ti === 1) {
          x.fillStyle = ['#ff7fb6', '#7be06b', '#ffd23f'][v - 4]; x.strokeStyle = shade(th.edge, -0.4);
          x.beginPath(); x.moveTo(ax - ts * 0.13, 0); x.quadraticCurveTo(ax - ts * 0.13, -ts * 0.22, ax, -ts * 0.22); x.quadraticCurveTo(ax + ts * 0.13, -ts * 0.22, ax + ts * 0.13, 0); x.closePath(); x.fill(); x.stroke();
          x.fillStyle = rgba('#ffffff', 0.6); ell(x, ax - ts * 0.05, -ts * 0.13, ts * 0.03, ts * 0.045, 0.5); x.fill();
        } else if (ti === 2) {
          x.fillStyle = '#ffffff'; x.strokeStyle = '#8fb4d6';
          x.beginPath(); x.moveTo(ax - ts * 0.22, 0); x.quadraticCurveTo(ax - ts * 0.1, -ts * 0.2, ax + ts * 0.02, -ts * 0.12); x.quadraticCurveTo(ax + ts * 0.14, -ts * 0.16, ax + ts * 0.22, 0); x.closePath(); x.fill(); x.stroke();
        } else if (ti === 3) {
          x.fillStyle = '#4a3238'; x.strokeStyle = '#1d1418';
          x.beginPath(); x.moveTo(ax - ts * 0.14, 0); x.lineTo(ax - ts * 0.08, -ts * 0.13); x.lineTo(ax + ts * 0.05, -ts * 0.16); x.lineTo(ax + ts * 0.15, 0); x.closePath(); x.fill(); x.stroke();
          x.fillStyle = rgba('#ffffff', 0.15); x.fillRect(ax - ts * 0.07, -ts * 0.12, ts * 0.08, ts * 0.03);
        } else if (ti === 5) {   // 깃발과 풍선
          x.strokeStyle = '#6b5a8f'; x.beginPath(); x.moveTo(ax, 0); x.lineTo(ax, -ts * 0.24); x.stroke();
          if (v === 5) { x.fillStyle = '#ffd23f'; ell(x, ax, -ts * 0.28, ts * 0.075, ts * 0.09, 0); x.fill(); x.stroke(); x.fillStyle = rgba('#ffffff', 0.7); ell(x, ax - ts * 0.025, -ts * 0.31, ts * 0.02, ts * 0.03, -0.4); x.fill(); }
          else { x.fillStyle = v === 4 ? '#ff5c8a' : '#4dc3ff'; x.beginPath(); x.moveTo(ax, -ts * 0.24); x.lineTo(ax + ts * 0.2, -ts * 0.18); x.lineTo(ax, -ts * 0.11); x.closePath(); x.fill(); x.stroke(); }
        } else {
          x.strokeStyle = '#8f8ad0'; x.beginPath(); x.moveTo(ax, 0); x.quadraticCurveTo(ax + ts * 0.04, -ts * 0.1, ax, -ts * 0.2); x.stroke();
          x.fillStyle = rgba('#fff6b0', 0.35); ell(x, ax, -ts * 0.23, ts * 0.11, ts * 0.11, 0); x.fill();
          x.fillStyle = '#fff6b0'; ell(x, ax, -ts * 0.23, ts * 0.05, ts * 0.05, 0); x.fill();
        }
      }
    }
    outline(x, ts, false, l, r, d, rad, shade(th.edge, -0.4), lw);
    if (d && !(v & 1)) hangDeco(x, ts, ti, th, v, lw);
  }
  // 아래로 드러난 면에 매달린 장식 (뿌리·크림 방울·고드름·불씨·별·깃발 줄)
  function hangDeco(x, ts, ti, th, v, lw) {
    var n, a, b = ts - lw * 0.3;
    if (ti === 0) {
      x.strokeStyle = shade(th.edge, -0.15); x.lineWidth = Math.max(1, ts * 0.04); x.lineCap = 'round'; x.beginPath();
      x.moveTo(ts * 0.3, b); x.quadraticCurveTo(ts * 0.22, ts * 1.12, ts * 0.3, ts * 1.26);
      x.moveTo(ts * 0.68, b); x.quadraticCurveTo(ts * 0.78, ts * 1.1, ts * 0.72, ts * 1.18); x.stroke(); x.lineCap = 'butt';
      x.fillStyle = '#6fcf5f'; ell(x, ts * 0.31, ts * 1.27, ts * 0.05, ts * 0.035, 0.4); x.fill();
    } else if (ti === 1) {
      x.fillStyle = shade(th.block, 0.25);
      for (n = 0; n < 2; n++) { a = ts * (0.28 + n * 0.44 + (v === 2 ? 0.06 : 0)); x.beginPath(); x.moveTo(a - ts * 0.08, b - 1); x.lineTo(a + ts * 0.08, b - 1); x.lineTo(a + ts * 0.05, b + ts * (0.12 + n * 0.08)); x.arc(a, b + ts * (0.12 + n * 0.08), ts * 0.05, 0, 3.1416); x.closePath(); x.fill(); }
    } else if (ti === 2) {
      x.fillStyle = '#e8f7ff'; x.strokeStyle = '#8fc4e8'; x.lineWidth = Math.max(1, ts * 0.03);
      for (n = 0; n < 3; n++) { a = ts * (0.2 + n * 0.3); x.beginPath(); x.moveTo(a - ts * 0.07, b); x.lineTo(a, b + ts * (0.18 + (n % 2) * 0.12)); x.lineTo(a + ts * 0.07, b); x.closePath(); x.fill(); x.stroke(); }
    } else if (ti === 3) {
      x.fillStyle = shade(th.edge, -0.2);
      for (n = 0; n < 2; n++) { a = ts * (0.3 + n * 0.4); x.beginPath(); x.moveTo(a - ts * 0.1, b); x.lineTo(a, b + ts * 0.16); x.lineTo(a + ts * 0.1, b); x.fill(); }
      x.fillStyle = rgba('#ff9a3a', 0.8); ell(x, ts * 0.3, b + ts * 0.05, ts * 0.025, ts * 0.025, 0); x.fill();
    } else if (ti === 4) {
      x.strokeStyle = rgba('#bdb8f2', 0.7); x.lineWidth = 1; x.beginPath(); x.moveTo(ts * 0.6, b); x.lineTo(ts * 0.6, b + ts * 0.18); x.stroke();
      twinkle(x, ts * 0.6, b + ts * 0.24, ts * 0.08, '#fff6b0');
    } else if (ti === 5) {
      var cols = ['#ff5c8a', '#ffd23f', '#4dc3ff', '#7be06b'];
      x.strokeStyle = shade(th.edge, -0.3); x.lineWidth = Math.max(1, ts * 0.025);
      x.beginPath(); x.moveTo(0, b + 1); x.quadraticCurveTo(ts / 2, b + ts * 0.1, ts + 1, b + 1); x.stroke();
      for (n = 0; n < 3; n++) { a = ts * (0.18 + n * 0.32); x.fillStyle = cols[(n + v) % 4]; x.beginPath(); x.moveTo(a - ts * 0.08, b + ts * 0.04); x.lineTo(a + ts * 0.08, b + ts * 0.04); x.lineTo(a, b + ts * 0.22); x.closePath(); x.fill(); }
    }
  }

  function drawIce(x, ts, u, l, r, d) {
    var w = r ? ts : ts + 1, h = d ? ts : ts + 1, lw = Math.max(1.5, ts * 0.055), rad = ts * 0.14;
    x.fillStyle = '#a9dcf7'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c9ecff'; x.beginPath(); x.moveTo(0, ts * 0.2); x.lineTo(ts * 0.62, ts * 0.2); x.lineTo(ts * 0.2, ts + 1); x.lineTo(0, ts + 1); x.fill();
    x.fillStyle = rgba('#ffffff', 0.55);
    x.beginPath(); x.moveTo(ts * 0.6, ts * 0.34); x.lineTo(ts * 0.74, ts * 0.34); x.lineTo(ts * 0.42, ts * 0.86); x.lineTo(ts * 0.28, ts * 0.86); x.fill();
    x.beginPath(); x.moveTo(ts * 0.82, ts * 0.34); x.lineTo(ts * 0.88, ts * 0.34); x.lineTo(ts * 0.62, ts * 0.76); x.lineTo(ts * 0.56, ts * 0.76); x.fill();
    if (r) { x.fillStyle = rgba('#2b6ea3', 0.22); x.fillRect(ts * 0.88, 0, ts * 0.12, h); }
    if (d) { x.fillStyle = rgba('#2b6ea3', 0.28); x.fillRect(0, ts * 0.86, w, ts * 0.14); }
    if (u) { x.fillStyle = '#f2fbff'; x.fillRect(0, 0, w, ts * 0.17); x.fillStyle = rgba('#7fc1ea', 0.6); x.fillRect(0, ts * 0.17, w, ts * 0.04); }
    carve(x, ts, u, l, r, d, rad);
    outline(x, ts, u, l, r, d, rad, '#4b8fbf', lw);
  }

  // 둥근 빛
  function glowSpr(key, ts, col, a) {
    return tile(key, ts, function (x) {
      var g = x.createRadialGradient(ts / 2, ts / 2, ts * 0.05, ts / 2, ts / 2, ts / 2 + M * 0.9);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.fillRect(-M, -M, ts + 2 * M, ts + 2 * M);
    });
  }

  // ───────── 반짝 조각 ─────────
  var parts = R.parts = [];
  R.clearFx = function () { parts.length = 0; };
  R.burst = function (x, y, what, n, o) {
    o = o || {};
    for (var i = 0; i < n; i++) {
      var a = o.up ? -Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * 6.283, v = (o.v || 5) * (0.4 + Math.random() * 0.8);
      parts.push({
        x: x + (Math.random() - 0.5) * (o.spread || 0.2), y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        g: o.g === undefined ? 18 : o.g, life: (o.life || 0.5) * (0.7 + Math.random() * 0.6), max: o.life || 0.5,
        ch: what.length <= 3 && what[0] !== '#' ? what : null, color: what[0] === '#' ? what : null, s: (o.size || 0.35) * (0.7 + Math.random() * 0.6),
        k: o.kind || 0, r: Math.random() * 6.3
      });
    }
    if (parts.length > 200) parts.splice(0, parts.length - 200);
  };
  var CONF = ['#ff5c8a', '#ffc233', '#4dc3ff', '#7be06b', '#b47bff', '#ff8a3c'];
  // 색종이
  R.confetti = function (x, y, n) { for (var i = 0; i < n; i++) R.burst(x, y, CONF[i % 6], 1, { up: true, v: 11, life: 1.3, g: 14, size: 0.3, spread: 1.5, kind: 1 }); };
  // 네 갈래 반짝이
  R.sparkle = function (x, y, color, n, v) { R.burst(x, y, color, n, { v: v || 4, life: 0.55, g: 0, size: 0.34, spread: 0.5, kind: 2 }); };
  // 펑 하고 나타나는 연기
  R.poof = function (x, y) { R.burst(x, y, '#ffffff', 9, { v: 3.2, life: 0.45, g: -2, size: 0.55, spread: 0.4 }); R.sparkle(x, y, '#fff3b0', 5, 5); };
  R.float = function (x, y, text, color) {
    parts.push({ x: x, y: y, vx: 0, vy: -2.2, g: 0, life: 0.8, max: 0.8, txt: text, color: color || '#ff5c8a', s: 0.6 });
  };
  R.stepFx = function (dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 1) { p.vx *= 1 - dt * 2.2; if (p.vy > 4) p.vy = 4; }
    }
  };

  // ───────── 배경 ─────────
  var bgc = {};
  function cv(w, h, sc) { var c = document.createElement('canvas'); c.width = Math.ceil(w * sc); c.height = Math.ceil(h * sc); var x = c.getContext('2d'); x.scale(sc, sc); c._w = w; c._h = h; c._x = x; return c; }
  function sunSpr(ti) {
    var k = 'sun' + ti, c = bgc[k];
    if (c) return c;
    var th = R.THEMES[ti], r = 46, d = r * 5;
    c = cv(d, d, Math.min(dpr, 2)); var x = c._x, m = d / 2;
    var g = x.createRadialGradient(m, m, r * 0.6, m, m, d / 2);
    g.addColorStop(0, rgba(th.sun, ti === 2 ? 0.5 : 0.75)); g.addColorStop(0.35, rgba(th.sun, 0.22)); g.addColorStop(1, rgba(th.sun, 0));
    x.fillStyle = g; x.fillRect(0, 0, d, d);
    if (ti !== 2) {
      if (ti === 0 || ti === 1 || ti === 5) {     // 햇살
        x.fillStyle = rgba(th.sun, 0.35);
        for (var i = 0; i < 12; i++) { var a = i * 0.5236; x.beginPath(); x.moveTo(m + Math.cos(a - 0.09) * r * 1.12, m + Math.sin(a - 0.09) * r * 1.12); x.lineTo(m + Math.cos(a) * r * (i % 2 ? 1.5 : 1.75), m + Math.sin(a) * r * (i % 2 ? 1.5 : 1.75)); x.lineTo(m + Math.cos(a + 0.09) * r * 1.12, m + Math.sin(a + 0.09) * r * 1.12); x.fill(); }
      }
      g = x.createRadialGradient(m - r * 0.3, m - r * 0.3, r * 0.1, m, m, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, ti === 3 ? '#ff8a4a' : th.sun);
      x.fillStyle = g; ell(x, m, m, r, r, 0); x.fill();
      if (ti === 4) {                 // 달 무늬
        x.fillStyle = rgba('#c9b98a', 0.45);
        ell(x, m - 14, m - 8, 9, 9, 0); x.fill(); ell(x, m + 12, m + 14, 6, 6, 0); x.fill(); ell(x, m + 16, m - 16, 4, 4, 0); x.fill(); ell(x, m - 8, m + 20, 4, 4, 0); x.fill();
      }
    }
    bgc[k] = c;
    return c;
  }
  function cloudSpr(ti, n) {
    var k = 'cl' + ti + n, c = bgc[k];
    if (c) return c;
    var th = R.THEMES[ti], w = 200, h = 90, rnd = rng(ti * 31 + n * 7 + 3), i;
    c = cv(w, h, Math.min(dpr, 1.5)); var x = c._x;
    var bumps = [];
    for (i = 0; i < 5; i++) bumps.push([28 + i * 36 + rnd() * 10, 54 - Math.sin((i + 0.5) / 5 * Math.PI) * (18 + rnd() * 10), 20 + Math.sin((i + 0.5) / 5 * Math.PI) * (12 + rnd() * 6)]);
    x.fillStyle = shade(th.cloud, ti >= 3 ? -0.25 : -0.12);
    for (i = 0; i < 5; i++) { ell(x, bumps[i][0], bumps[i][1] + 6, bumps[i][2], bumps[i][2], 0); x.fill(); }
    rr(x, 14, 52, w - 28, 26, 13); x.fill();
    x.fillStyle = th.cloud;
    for (i = 0; i < 5; i++) { ell(x, bumps[i][0], bumps[i][1], bumps[i][2], bumps[i][2], 0); x.fill(); }
    rr(x, 14, 46, w - 28, 24, 12); x.fill();
    x.fillStyle = rgba('#ffffff', ti >= 3 ? 0.1 : 0.7);
    for (i = 1; i < 4; i++) { ell(x, bumps[i][0] - 5, bumps[i][1] - bumps[i][2] * 0.4, bumps[i][2] * 0.45, bumps[i][2] * 0.25, -0.3); x.fill(); }
    bgc[k] = c;
    return c;
  }
  // 먼 풍경 띠 (옆으로 이어 붙여도 티가 안 나게 그린다). layer 0 먼 곳, 1 가까운 곳
  var SW = 960, nStrip = 0;
  function strip(ti, layer, H) {
    var k = 'st' + ti + layer + '|' + H, c = bgc[k];
    if (c) return c;
    if (++nStrip > 10) { for (var kk in bgc) if (kk.substr(0, 2) === 'st') delete bgc[kk]; nStrip = 1; }
    var th = R.THEMES[ti], rnd = rng(ti * 53 + layer * 17 + 11), col = layer ? th.near : th.far, i, n, bx, by, bw, bh;
    c = cv(SW, H, layer ? Math.min(dpr, 1.5) : 1); var x = c._x;
    var hi = shade(col, 0.14), lo = shade(col, -0.14), base = H * (layer ? 0.9 : 0.8);
    function hills(y0, amp, wl, fill) {       // 물결 언덕 (SW 에서 한 바퀴)
      x.fillStyle = fill; x.beginPath(); x.moveTo(0, H);
      for (var q = 0; q <= SW; q += 12) x.lineTo(q, y0 - Math.sin(q / SW * 6.2832 * wl + layer * 2 + ti) * amp - Math.sin(q / SW * 6.2832 * (wl * 2 + 1) + 1.3) * amp * 0.35);
      x.lineTo(SW, H); x.fill();
    }
    function island(cx, cy, w) {              // 떠 있는 섬
      x.fillStyle = lo; x.beginPath(); x.moveTo(cx - w / 2, cy); x.quadraticCurveTo(cx - w * 0.3, cy + w * 0.5, cx - w * 0.05, cy + w * 0.62); x.quadraticCurveTo(cx + w * 0.25, cy + w * 0.4, cx + w / 2, cy); x.fill();
      x.fillStyle = col; rr(x, cx - w / 2 - 4, cy - 8, w + 8, 16, 8); x.fill();
      x.fillStyle = hi; rr(x, cx - w / 2, cy - 8, w, 6, 3); x.fill();
    }
    if (ti === 0) {
      for (i = 0; i < (layer ? 3 : 4); i++) {
        bw = (layer ? 120 : 70) + rnd() * 60; bx = (i + 0.2 + rnd() * 0.5) * SW / (layer ? 3 : 4); by = H * (0.3 + rnd() * 0.38);
        bx = Math.max(bw, Math.min(SW - bw, bx));
        island(bx, by, bw);
        x.fillStyle = hi;                     // 나무
        for (n = 0; n < 2 + layer; n++) { var tx = bx - bw * 0.3 + n * bw * 0.28, tr = bw * (0.1 + rnd() * 0.06); x.fillStyle = lo; x.fillRect(tx - 2, by - 8 - tr, 4, tr); x.fillStyle = hi; ell(x, tx, by - 8 - tr * 1.5, tr, tr, 0); x.fill(); }
        if (layer && i === 1) { x.fillStyle = rgba('#ffffff', 0.55); x.fillRect(bx + bw * 0.2, by + 6, 6, H * 0.2); }
      }
      if (!layer) {                           // 열기구
        for (i = 0; i < 2; i++) {
          bx = SW * (0.3 + i * 0.45); by = H * (0.16 + i * 0.1); var br = 22 - i * 5;
          x.fillStyle = ['#ff9fb8', '#ffd36b'][i]; ell(x, bx, by, br, br * 1.15, 0); x.fill();
          x.fillStyle = rgba('#ffffff', 0.45); x.fillRect(bx - br * 0.2, by - br * 1.1, br * 0.4, br * 2.2);
          x.strokeStyle = lo; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx - br * 0.6, by + br * 0.8); x.lineTo(bx - 5, by + br * 1.6); x.moveTo(bx + br * 0.6, by + br * 0.8); x.lineTo(bx + 5, by + br * 1.6); x.stroke();
          x.fillStyle = '#b9814f'; x.fillRect(bx - 6, by + br * 1.6, 12, 9);
        }
      }
      // 구름 바다
      x.fillStyle = rgba('#ffffff', layer ? 0.85 : 0.5);
      for (i = 0; i < 16; i++) { bx = i * SW / 16; ell(x, bx + 30, H * (layer ? 0.97 : 0.9) + Math.sin(i * 0.785 * 2) * 8, 52, 30 + (i % 3) * 8, 0); x.fill(); }
      if (!layer) x.fillRect(0, H * 0.92, SW, H);
    } else if (ti === 1) {
      hills(base - H * 0.12, H * 0.07, 2, col);
      hills(base, H * 0.05, 3, hi);
      if (layer) for (i = 0; i < 9; i++) {              // 젤리 사탕
        bx = (i + 0.3 + rnd() * 0.4) * SW / 9; by = base - H * 0.01; bw = 12 + rnd() * 8;
        x.fillStyle = ['#ff7fb6', '#7be06b', '#ffd23f', '#9ad7ff', '#c79bff'][i % 5];
        x.beginPath(); x.moveTo(bx - bw, by); x.quadraticCurveTo(bx - bw, by - bw * 1.5, bx, by - bw * 1.5); x.quadraticCurveTo(bx + bw, by - bw * 1.5, bx + bw, by); x.fill();
        x.fillStyle = rgba('#ffffff', 0.5); ell(x, bx - bw * 0.35, by - bw * 1.05, bw * 0.2, bw * 0.3, -0.4); x.fill();
      }
      for (i = 0; i < (layer ? 5 : 6); i++) {           // 막대사탕·아이스크림
        bx = (i + 0.5) * SW / (layer ? 5 : 6) + (rnd() - 0.5) * 40; bh = (layer ? 90 : 60) + rnd() * 50; by = base - H * 0.04;
        x.fillStyle = '#fff7fb'; x.fillRect(bx - 3, by - bh, 6, bh);
        var cr = (layer ? 26 : 18) + rnd() * 8, cc = ['#ff8fb1', '#9ad7ff', '#ffe08a', '#b9f0b0', '#d9b3ff'][i % 5];
        if (i % 3 === 2) { x.fillStyle = '#f2c58a'; x.beginPath(); x.moveTo(bx - cr * 0.8, by - bh * 0.5); x.lineTo(bx, by); x.lineTo(bx + cr * 0.8, by - bh * 0.5); x.fill(); x.fillStyle = cc; ell(x, bx, by - bh * 0.5 - cr * 0.4, cr, cr, 0); x.fill(); x.fillStyle = rgba('#ffffff', 0.5); ell(x, bx - cr * 0.3, by - bh * 0.5 - cr * 0.75, cr * 0.3, cr * 0.18, -0.4); x.fill(); }
        else {
          x.fillStyle = cc; ell(x, bx, by - bh, cr, cr, 0); x.fill();
          x.strokeStyle = rgba('#ffffff', 0.75); x.lineWidth = 3; x.beginPath();
          for (n = 0; n < 40; n++) { var sa = n * 0.4, sr = cr * 0.88 * n / 40; if (n) x.lineTo(bx + Math.cos(sa) * sr, by - bh + Math.sin(sa) * sr); else x.moveTo(bx, by - bh); }
          x.stroke();
        }
      }
    } else if (ti === 2) {
      if (!layer) {                           // 오로라
        for (n = 0; n < 2; n++) {
          x.strokeStyle = rgba(n ? '#8fffd0' : '#9fd8ff', 0.18); x.lineWidth = 26 - n * 10; x.lineCap = 'round'; x.beginPath();
          for (i = 0; i <= SW; i += 16) { var ay2 = H * (0.2 + n * 0.06) + Math.sin(i / SW * 6.2832 * 2 + n) * 22 + Math.sin(i / SW * 6.2832 * 5) * 8; if (i) x.lineTo(i, ay2); else x.moveTo(i, ay2); }
          x.stroke(); x.lineCap = 'butt';
        }
      }
      // 종유석(위)과 얼음 봉우리(아래)
      for (i = 0; i < (layer ? 9 : 12); i++) {
        bx = (i + rnd() * 0.6) * SW / (layer ? 9 : 12); bw = (layer ? 46 : 34) + rnd() * 30; bh = H * (0.1 + rnd() * (layer ? 0.2 : 0.14));
        bx = Math.max(bw / 2, Math.min(SW - bw / 2, bx));
        x.fillStyle = col; x.beginPath(); x.moveTo(bx - bw / 2, 0); x.lineTo(bx + bw * 0.08, bh); x.lineTo(bx + bw / 2, 0); x.fill();
        x.fillStyle = hi; x.beginPath(); x.moveTo(bx - bw / 2, 0); x.lineTo(bx + bw * 0.08, bh); x.lineTo(bx - bw * 0.12, 0); x.fill();
      }
      for (i = 0; i < (layer ? 7 : 9); i++) {
        bx = (i + rnd() * 0.6) * SW / (layer ? 7 : 9); bw = (layer ? 110 : 80) + rnd() * 60; bh = H * (0.16 + rnd() * (layer ? 0.2 : 0.22));
        bx = Math.max(bw / 2, Math.min(SW - bw / 2, bx));
        x.fillStyle = col; x.beginPath(); x.moveTo(bx - bw / 2, H); x.lineTo(bx - bw * 0.06, H - bh); x.lineTo(bx + bw / 2, H); x.fill();
        x.fillStyle = hi; x.beginPath(); x.moveTo(bx - bw / 2, H); x.lineTo(bx - bw * 0.06, H - bh); x.lineTo(bx - bw * 0.02, H); x.fill();
        x.fillStyle = rgba('#ffffff', 0.5); x.beginPath(); x.moveTo(bx - bw * 0.06, H - bh); x.lineTo(bx - bw * 0.16, H - bh * 0.78); x.lineTo(bx - bw * 0.04, H - bh * 0.84); x.lineTo(bx + bw * 0.05, H - bh * 0.76); x.fill();
      }
      x.fillStyle = col; x.fillRect(0, H * 0.97, SW, H);
    } else if (ti === 3) {
      // 뾰족한 산과 화산
      x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
      var pk = layer ? 9 : 6, yv = [];
      for (i = 0; i <= pk * 2; i++) yv.push(i % 2 ? base - H * (0.12 + rnd() * (layer ? 0.1 : 0.2)) : base - H * rnd() * 0.05);
      yv[pk * 2] = yv[0];
      for (i = 0; i <= pk * 2; i++) x.lineTo(i * SW / (pk * 2), yv[i]);
      x.lineTo(SW, H); x.fill();
      if (!layer) {
        bx = SW * 0.58; by = H * 0.34; bw = 300;
        x.fillStyle = rgba('#ff8a3a', 0.28); ell(x, bx, by - 6, 120, 70, 0); x.fill();
        x.fillStyle = shade(col, -0.05); x.beginPath(); x.moveTo(bx - bw / 2, base); x.lineTo(bx - 34, by); x.lineTo(bx + 34, by); x.lineTo(bx + bw / 2, base); x.fill();
        x.fillStyle = '#ffb347'; x.beginPath(); x.moveTo(bx - 34, by); x.lineTo(bx - 20, by + 12); x.lineTo(bx - 6, by + 5); x.lineTo(bx + 8, by + 16); x.lineTo(bx + 22, by + 6); x.lineTo(bx + 34, by); x.fill();
        x.strokeStyle = '#ff7a2f'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx - 8, by + 8); x.quadraticCurveTo(bx - 30, by + 70, bx - 50, by + 120); x.moveTo(bx + 14, by + 12); x.quadraticCurveTo(bx + 30, by + 50, bx + 26, by + 90); x.stroke();
        x.fillStyle = rgba('#3a2030', 0.5);
        for (n = 0; n < 5; n++) { ell(x, bx + n * 16 - 10, by - 30 - n * 22, 22 + n * 7, 16 + n * 5, 0); x.fill(); }
      } else {
        x.fillStyle = rgba('#ff7a2f', 0.4); x.fillRect(0, H * 0.96, SW, H);
        x.strokeStyle = rgba('#ff9a3a', 0.55); x.lineWidth = 3; x.lineCap = 'round';   // 산을 타고 흐르는 용암 줄기
        for (i = 1; i < pk * 2; i += 4) { var lx3 = i * SW / (pk * 2); x.beginPath(); x.moveTo(lx3, yv[i] + 6); x.quadraticCurveTo(lx3 + 12, (yv[i] + H) / 2, lx3 - 4, H * 0.96); x.stroke(); }
        x.lineCap = 'butt';
      }
    } else if (ti === 5) {
      if (!layer) {
        hills(base - H * 0.02, H * 0.04, 2, lo);
        // 대관람차
        var fx = SW * 0.26, fr = Math.min(H * 0.2, 150), fy = base - H * 0.06 - fr;
        x.strokeStyle = lo; x.lineWidth = 7; x.lineCap = 'round';
        x.beginPath(); x.moveTo(fx - fr * 0.55, base); x.lineTo(fx, fy); x.lineTo(fx + fr * 0.55, base); x.stroke();
        x.strokeStyle = col; x.lineWidth = 6; ell(x, fx, fy, fr, fr, 0); x.stroke();
        x.lineWidth = 3; ell(x, fx, fy, fr * 0.62, fr * 0.62, 0); x.stroke();
        x.beginPath();
        for (i = 0; i < 12; i++) { var fa = i * 0.5236; x.moveTo(fx, fy); x.lineTo(fx + Math.cos(fa) * fr, fy + Math.sin(fa) * fr); }
        x.stroke();
        for (i = 0; i < 12; i++) { var ga = i * 0.5236 + 0.26; x.fillStyle = ['#ff9fc0', '#ffe08a', '#9ad7ff', '#b9f0b0'][i % 4]; rr(x, fx + Math.cos(ga) * fr - 9, fy + Math.sin(ga) * fr - 2, 18, 15, 5); x.fill(); }
        x.fillStyle = hi; ell(x, fx, fy, 12, 12, 0); x.fill();
        // 롤러코스터 길
        var cx0 = SW * 0.5, cx1 = SW * 0.96, q, ty2;
        function cy(q) { var u = (q - cx0) / (cx1 - cx0); return base - H * (0.06 + 0.26 * Math.pow(Math.sin(u * Math.PI), 2) * (0.6 + 0.4 * Math.cos(u * 9))); }
        x.strokeStyle = lo; x.lineWidth = 3; x.beginPath();
        for (q = cx0 + 10; q < cx1; q += 26) { x.moveTo(q, cy(q)); x.lineTo(q, base); }
        x.stroke();
        x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.moveTo(cx0, cy(cx0));
        for (q = cx0; q <= cx1; q += 8) x.lineTo(q, cy(q));
        x.stroke();
        q = cx0 + (cx1 - cx0) * 0.3; ty2 = cy(q);
        for (n = 0; n < 3; n++) { x.fillStyle = ['#ff7a9c', '#ffd23f', '#6fc8ff'][n]; rr(x, q - 30 + n * 20, cy(q - 30 + n * 20) - 14, 17, 12, 4); x.fill(); }
        void ty2;
      } else {
        hills(base + H * 0.02, H * 0.035, 3, col);
        // 서커스 천막
        for (i = 0; i < 3; i++) {
          bx = (i + 0.5) * SW / 3 + (rnd() - 0.5) * 60; bw = 120 + rnd() * 50; bh = 60 + rnd() * 30; by = base - H * 0.01;
          var c1 = ['#ff7a9c', '#7ec8ff', '#ffc04a'][i];
          x.save(); x.beginPath(); x.rect(bx - bw / 2, by - bh, bw, bh); x.clip();
          x.fillStyle = '#fff4e6'; x.fillRect(bx - bw / 2, by - bh, bw, bh);
          x.fillStyle = c1; for (n = 0; n < 8; n += 2) x.fillRect(bx - bw / 2 + n * bw / 8, by - bh, bw / 8, bh);
          x.restore();
          x.fillStyle = rgba('#3a2a55', 0.45); x.beginPath(); x.moveTo(bx - 14, by); x.quadraticCurveTo(bx, by - bh * 0.7, bx + 14, by); x.fill();
          x.beginPath(); x.moveTo(bx - bw / 2 - 10, by - bh + 2); x.lineTo(bx, by - bh - bw * 0.42); x.lineTo(bx + bw / 2 + 10, by - bh + 2); x.closePath();
          x.save(); x.clip();
          x.fillStyle = '#fff4e6'; x.fillRect(bx - bw, by - bh - bw, bw * 2, bw);
          x.fillStyle = c1; for (n = -8; n < 8; n += 2) { x.beginPath(); x.moveTo(bx, by - bh - bw * 0.42); x.lineTo(bx + n * bw / 14, by - bh + 4); x.lineTo(bx + (n + 1) * bw / 14, by - bh + 4); x.fill(); }
          x.restore();
          x.strokeStyle = lo; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by - bh - bw * 0.42); x.lineTo(bx, by - bh - bw * 0.42 - 22); x.stroke();
          x.fillStyle = c1; x.beginPath(); x.moveTo(bx, by - bh - bw * 0.42 - 22); x.lineTo(bx + 16, by - bh - bw * 0.42 - 17); x.lineTo(bx, by - bh - bw * 0.42 - 12); x.fill();
        }
        // 전구 줄
        x.lineWidth = 2;
        for (i = 0; i < 4; i++) {
          var p0 = i * SW / 4 + 20, p1 = p0 + SW / 4 - 40, py0 = base - H * 0.3;
          x.strokeStyle = lo; x.beginPath(); x.moveTo(p0, base); x.lineTo(p0, py0); x.moveTo(p1, base); x.lineTo(p1, py0); x.stroke();
          x.strokeStyle = rgba('#3a2a55', 0.5); x.beginPath(); x.moveTo(p0, py0); x.quadraticCurveTo((p0 + p1) / 2, py0 + 40, p1, py0); x.stroke();
          for (n = 1; n < 8; n++) { var u2 = n / 8, lx2 = p0 + (p1 - p0) * u2, ly2 = py0 + 40 * 2 * u2 * (1 - u2); x.fillStyle = rgba(['#ffe066', '#ff8fb1', '#8fd8ff'][n % 3], 0.35); ell(x, lx2, ly2 + 5, 9, 9, 0); x.fill(); x.fillStyle = ['#ffe066', '#ff8fb1', '#8fd8ff'][n % 3]; ell(x, lx2, ly2 + 5, 4, 5, 0); x.fill(); }
        }
      }
    } else {
      // 밤 언덕과 불 켜진 집
      hills(base - H * 0.06, H * 0.06, 2, col);
      for (i = 0; i < (layer ? 7 : 5); i++) {
        bx = (i + 0.5) * SW / (layer ? 7 : 5) + (rnd() - 0.5) * 50; by = base - H * 0.08;
        if (i % 2 === layer) {                // 나무
          x.fillStyle = lo;
          for (n = 0; n < 3; n++) { x.beginPath(); x.moveTo(bx - 26 + n * 5, by + 30 - n * 24); x.lineTo(bx, by - 30 - n * 22); x.lineTo(bx + 26 - n * 5, by + 30 - n * 24); x.fill(); }
        } else {                              // 탑
          bw = 34 + rnd() * 16; bh = 60 + rnd() * 50;
          x.fillStyle = lo; x.fillRect(bx - bw / 2, by - bh, bw, bh + 40);
          x.beginPath(); x.moveTo(bx - bw / 2 - 6, by - bh); x.lineTo(bx, by - bh - 30); x.lineTo(bx + bw / 2 + 6, by - bh); x.fill();
          x.fillStyle = '#ffe08a';
          for (n = 0; n < 3; n++) if (rnd() > 0.25) rr(x, bx - 5 + (n % 2 ? 6 : -6), by - bh + 12 + n * 20, 8, 11, 3), x.fill();
        }
      }
    }
    // 안개: 아래로 갈수록 하늘색에 녹는다
    x.globalCompositeOperation = 'source-atop';
    var g = x.createLinearGradient(0, H * 0.25, 0, H);
    g.addColorStop(0, rgba(th.sky[1], 0)); g.addColorStop(1, rgba(th.sky[1], layer ? 0.4 : 0.7));
    x.fillStyle = g; x.fillRect(0, 0, SW, H);
    x.globalCompositeOperation = 'source-over';
    // 위쪽 빈 줄은 그리지 않도록 그림이 시작하는 높이를 재 둔다
    c._top = 0;
    try {
      var cw2 = c.width, chh2 = c.height, data = x.getImageData(0, 0, cw2, chh2).data, row, col2;
      for (row = 0; row < chh2; row += 2) { for (col2 = 3; col2 < cw2 * 4; col2 += 32) if (data[row * cw2 * 4 + col2]) break; if (col2 < cw2 * 4) break; }
      c._top = Math.max(0, Math.floor((row - 2) / (chh2 / H)));
    } catch (e) {}
    bgc[k] = c;
    return c;
  }
  function blitStrip(ctx, s, off, W, HS) {
    var t = s._top || 0, sy = Math.floor(t * s.height / HS), i;
    if (t >= HS - 1) return;
    for (i = -off; i < W; i += SW) ctx.drawImage(s, 0, sy, s.width, s.height - sy, i, t, SW, HS - t);
  }
  var gradCache = {};
  function drawBg(ctx, W, H, ti, cam, ts, time, o) {
    var th = R.THEMES[ti], gk = ti + '|' + H + th.sky[0], grad = gradCache[gk], i, c;
    if (!grad) { grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.sky[0]); grad.addColorStop(0.55, mix(th.sky[0], th.sky[1], 0.6)); grad.addColorStop(1, th.sky[1]); gradCache = {}; gradCache[gk] = grad; }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    if (o.bare) return;
    var cx = cam.x * ts, small = o.thumb ? 0.45 : 1;
    // 해·달
    c = sunSpr(ti);
    var ss = (ti === 2 ? 1.5 : 0.8) * small * Math.min(1.25, Math.max(0.7, H / 520));
    ctx.drawImage(c, W * 0.78 - c._w * ss / 2 - cx * 0.01, H * 0.2 - c._h * ss / 2, c._w * ss, c._h * ss);
    if (ti === 4 || ti === 3) {     // 별
      ctx.fillStyle = ti === 4 ? '#ffffff' : '#ffd9a0';
      for (i = 0; i < (o.thumb ? 10 : 40); i++) {
        var sa = 0.35 + 0.65 * Math.abs(Math.sin(time * (0.6 + hash(i + 3)) + i)), sz = 1 + hash(i + 60) * 2;
        ctx.globalAlpha = sa * (ti === 4 ? 0.9 : 0.35);
        ctx.fillRect(hash(i + 11) * W, hash(i + 31) * H * 0.7, sz, sz);
      }
      ctx.globalAlpha = 1;
    }
    if (o.thumb) return;
    var HS = Math.round(H), s0 = strip(ti, 0, HS), s1, off;
    off = ((cx * 0.06) % SW + SW) % SW;
    blitStrip(ctx, s0, off, W, HS);
    // 구름
    for (i = 0; i < 7; i++) {
      var far = i < 4, sc = (far ? 0.45 : 0.8) + hash(i + 5) * 0.35, span = W + 320;
      var dx = hash(i + 1) * span * 3 - cx * (far ? 0.09 : 0.2) + time * (far ? 5 : 11) * (ti === 3 ? -1 : 1);
      dx = ((dx % span) + span) % span - 220;
      c = cloudSpr(ti, i % 3);
      ctx.globalAlpha = (far ? 0.6 : 0.9) * (ti === 2 ? 0.35 : 1);
      ctx.drawImage(c, dx, H * (0.05 + hash(i + 20) * (far ? 0.38 : 0.5)), c._w * sc, c._h * sc);
    }
    ctx.globalAlpha = 1;
    s1 = strip(ti, 1, HS);
    off = ((cx * 0.14) % SW + SW) % SW;
    blitStrip(ctx, s1, off, W, HS);
    // 떠다니는 장식
    ctx.globalAlpha = 0.8;
    for (i = 0; i < 3; i++) {
      var sp2 = W + 260, ex = hash(i + 71) * sp2 * 3 - cx * (0.16 + hash(i + 7) * 0.1) + time * (6 + i * 3);
      ex = ((ex % sp2) + sp2) % sp2 - 130;
      emoji(ctx, th.deco[i % th.deco.length], ex, H * (0.12 + hash(i + 24) * 0.4) + Math.sin(time * 0.8 + i * 2) * 8, 26 + hash(i + 40) * 22);
    }
    ctx.globalAlpha = 1;
    // 눈·불티·반딧불
    var np = ti === 2 ? 22 : ti === 3 ? 18 : ti === 4 ? 10 : ti === 1 ? 10 : ti === 5 ? 9 : 8, px, py, a;
    for (i = 0; i < np; i++) {
      var h1 = hash(i + 101), h2v = hash(i + 151), spd = 14 + h1 * 26;
      if (ti === 3) { py = H - ((time * spd * 1.6 + h2v * H) % H); px = (h1 * W * 1.3 + Math.sin(time * 1.5 + i) * 18 - cx * 0.3) % W; ctx.fillStyle = i % 3 ? '#ffb347' : '#ffe08a'; a = 0.75 * (py / H); sz = 2 + h2v * 2.5; }
      else if (ti === 5) {      // 두둥실 올라가는 작은 풍선
        py = H + 20 - ((time * spd * 0.9 + h2v * (H + 40)) % (H + 40)); px = (h1 * W * 1.3 + Math.sin(time * 1.1 + i) * 16 - cx * 0.35) % W; if (px < 0) px += W;
        ctx.globalAlpha = 0.6; ctx.fillStyle = CONF[i % 6]; ctx.beginPath(); ctx.ellipse(px, py, 4 + h2v * 3, 5 + h2v * 3.6, 0, 0, 6.3); ctx.fill();
        ctx.fillRect(px - 0.5, py + 5 + h2v * 3.6, 1, 8);
        continue;
      }
      else if (ti === 4) { px = (h1 * W + Math.sin(time * 0.5 + i * 2) * 40 - cx * 0.25) % W; py = H * (0.3 + h2v * 0.6) + Math.cos(time * 0.7 + i) * 24; ctx.fillStyle = '#fff6b0'; a = 0.25 + 0.6 * Math.abs(Math.sin(time * 1.5 + i * 1.7)); sz = 3; }
      else { py = (time * spd * (ti === 0 ? 0.7 : 1) + h2v * H) % H; px = (h1 * W * 1.3 + Math.sin(time * 1.2 + i) * 22 - cx * 0.3) % W; ctx.fillStyle = ti === 1 ? CONF[i % 6] : ti === 0 ? (i % 2 ? '#ffd3e6' : '#fffbe0') : '#ffffff'; a = ti === 2 ? 0.85 : 0.7; sz = 2 + h2v * 2.5; }
      if (px < 0) px += W;
      ctx.globalAlpha = a;
      if (ti === 2 || ti === 4 || ti === 3) { ctx.beginPath(); ctx.arc(px, py, sz * 0.7, 0, 6.3); ctx.fill(); }
      else ctx.fillRect(px, py, sz * 1.6, sz * 0.8);
    }
    ctx.globalAlpha = 1;
  }

  // ───────── 주인공 ─────────
  // fur 몸, in 귀 안쪽·배, shirt 옷, pack 가방, ear 귀 모양
  var SKINS = {
    '🐰': { fur: '#ffffff', inn: '#ffb3cc', shirt: '#ff8fb1', pack: '#6fb7ff', ear: 'long' },
    '🐱': { fur: '#ffb85c', inn: '#ffe3b8', shirt: '#5fc2e8', pack: '#ff7a6b', ear: 'cat', stripe: '#e8902a' },
    '🐶': { fur: '#d9a066', inn: '#8a5a2c', shirt: '#ff6b6b', pack: '#5fd08a', ear: 'flop', muzzle: '#fff1dc' },
    '🐸': { fur: '#7ad65f', inn: '#d9f7b0', shirt: '#ffd23f', pack: '#ff8a3c', ear: 'frog' },
    '🐼': { fur: '#ffffff', inn: '#3b3640', shirt: '#7be06b', pack: '#ff7fb6', ear: 'round', patch: '#3b3640' },
    '🦊': { fur: '#ff8a3c', inn: '#3b2f33', shirt: '#4d9dff', pack: '#ffd23f', ear: 'cat', muzzle: '#ffffff' },
    '🐧': { fur: '#3f4a66', inn: '#ffffff', shirt: '#ff5c5c', pack: '#ffc233', ear: 'none', mask: '#ffffff', beak: '#ffab2e' },
    '🐵': { fur: '#a8703a', inn: '#f6d2a6', shirt: '#ffc233', pack: '#4dc3ff', ear: 'side', mask: '#f6d2a6' },
    '🐯': { fur: '#ffa726', inn: '#fff1dc', shirt: '#7c6cf0', pack: '#5fd08a', ear: 'round', stripe: '#3b2f33', muzzle: '#fff1dc' },
    '👻': { fur: '#ffffff', inn: '#e6e0ff', shirt: '', pack: '', ear: 'none', ghost: 1 },
    '🦄': { fur: '#ffffff', inn: '#ffc4e2', shirt: '#b47bff', pack: '#ffd23f', ear: 'cat', horn: 1, mane: '#ff8fd0' },
    '🤖': { fur: '#c3cede', inn: '#8fa0b8', shirt: '#6f7f9c', pack: '#ff6b6b', ear: 'robot', robot: 1 },
    '🐲': { fur: '#58c470', inn: '#ffe08a', shirt: '#ff7a3c', pack: '#7c6cf0', ear: 'dragon', muzzle: '#bff0b0' },
    // 배지·보물상자 보상 캐릭터
    '🐨': { fur: '#b9bfcc', inn: '#f4d3df', shirt: '#7be06b', pack: '#ff8fb1', ear: 'round', muzzle: '#e9ecf3' },
    '🐹': { fur: '#f7c38a', inn: '#ffd9e4', shirt: '#4dc3ff', pack: '#ffd23f', ear: 'round', muzzle: '#fff4e4' },
    '🐷': { fur: '#ffc2d4', inn: '#ff8fb1', shirt: '#6fb7ff', pack: '#7be06b', ear: 'cat', muzzle: '#ff9fbd' },
    '🦁': { fur: '#f5b93f', inn: '#fff1dc', shirt: '#ff5c5c', pack: '#4dc3ff', ear: 'round', muzzle: '#fff1dc', mane: '#c9741f' },
    '🐻': { fur: '#b07a4a', inn: '#e8c39e', shirt: '#ffd23f', pack: '#ff7a6b', ear: 'round', muzzle: '#e8c39e' },
    '🌟': { fur: '#ffd84a', inn: '#fff1a8', shirt: '#b47bff', pack: '#ff8fb1', ear: 'long' }
  };
  // 발밑 가운데가 (0,0), 오른쪽을 보는 모습. p: { run(-1~1), moving, air(-1 오름, 1 내림, 0 땅), blink, t, wall }
  function drawHero(ctx, skin, u, p) {
    var S = SKINS[skin] || SKINS['🐰'], lw = Math.max(0.7, u * 0.05), run = p.moving ? p.run : 0, air = p.air || 0;
    var bob = p.moving && !air ? Math.abs(run) * 0.035 : air ? 0 : Math.sin(p.t * 3) * 0.012;
    var by = -0.25 - bob, hy = -0.64 - bob, lean = p.moving ? 0.05 : 0;
    ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var armA = air < 0 ? -2.3 : air > 0 ? -2.7 : run * 0.9, i;
    function arm(sx, ang, back) {
      ctx.save(); ctx.translate(sx * u, (by - 0.07) * u); ctx.rotate(ang);
      rr(ctx, -0.055 * u, -0.02 * u, 0.11 * u, 0.2 * u, 0.055 * u); fs(ctx, back ? shade(S.fur, -0.12) : S.fur);
      ctx.restore();
    }
    // 꼬리·가방 (뒤쪽)
    if (!S.ghost) {
      if (S.ear === 'cat' || S.ear === 'dragon' || S.ear === 'side' || S.stripe) {
        ctx.beginPath(); ctx.moveTo(-0.16 * u, (by + 0.1) * u); ctx.quadraticCurveTo(-0.42 * u, (by + 0.12) * u, -0.36 * u, (by - 0.14 + run * 0.03) * u);
        ctx.lineWidth = 0.1 * u + lw * 2; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 0.1 * u; ctx.strokeStyle = S.fur; ctx.stroke();
        ctx.lineWidth = lw; ctx.strokeStyle = OUT;
      } else if (S.ear === 'long') { ell(ctx, -0.22 * u, (by + 0.08) * u, 0.07 * u, 0.07 * u, 0); fs(ctx, '#ffffff'); }
      rr(ctx, -0.33 * u, (by - 0.16) * u, 0.2 * u, 0.26 * u, 0.07 * u); fs(ctx, S.pack);
      ctx.fillStyle = rgba('#ffffff', 0.4); ctx.fillRect(-0.3 * u, (by - 0.12) * u, 0.05 * u, 0.1 * u);
      arm(-0.1 + lean, -armA * 0.8 + (air ? 0.5 : 0), true);
      // 발
      var f1x = -0.1 + run * 0.13, f2x = 0.1 - run * 0.13, f1y = -0.055 - Math.max(0, run) * 0.09, f2y = -0.055 - Math.max(0, -run) * 0.09;
      if (air < 0) { f1x = -0.14; f2x = 0.1; f1y = -0.1; f2y = -0.03; } else if (air > 0) { f1x = -0.15; f2x = 0.15; f1y = -0.02; f2y = -0.02; }
      ell(ctx, f1x * u, f1y * u, 0.115 * u, 0.07 * u, air ? -0.4 : 0); fs(ctx, S.robot ? '#6f7f9c' : '#6b4a3a');
      ell(ctx, f2x * u, f2y * u, 0.115 * u, 0.07 * u, air ? 0.4 : 0); fs(ctx, S.robot ? '#6f7f9c' : '#6b4a3a');
      // 몸
      ell(ctx, lean * u, by * u, 0.2 * u, 0.19 * u, 0); fs(ctx, S.shirt);
      ctx.fillStyle = rgba('#ffffff', 0.85); ell(ctx, (lean + 0.06) * u, (by + 0.02) * u, 0.035 * u, 0.035 * u, 0); ctx.fill();
      ctx.fillStyle = rgba('#000000', 0.12); ctx.beginPath(); ctx.ellipse(lean * u, by * u, 0.2 * u - lw / 2, 0.19 * u - lw / 2, 0, 0.2, 2.6); ctx.fill();
    } else {
      // 유령: 다리 없이 흔들리는 자락
      ctx.beginPath(); ctx.moveTo(-0.24 * u, (by - 0.05) * u);
      for (i = 0; i <= 4; i++) ctx.lineTo((-0.24 + i * 0.12) * u, (by + 0.2 + (i % 2 ? 0.07 : 0) + Math.sin(p.t * 6 + i) * 0.02) * u);
      ctx.lineTo(0.24 * u, (by - 0.05) * u); ctx.closePath(); fs(ctx, S.fur);
    }
    // 귀 (머리 뒤)
    var ex = 0.04, hw = 0.37, hh = 0.33, wob = run * 0.12 + (air ? -air * 0.25 : 0);
    function ear(x0, rot, kind) {
      ctx.save(); ctx.translate(x0 * u, (hy - hh * 0.75) * u); ctx.rotate(rot);
      if (kind === 'long') { ell(ctx, 0, -0.2 * u, 0.085 * u, 0.24 * u, 0); fs(ctx, S.fur); ell(ctx, 0, -0.2 * u, 0.04 * u, 0.17 * u, 0); ctx.fillStyle = S.inn; ctx.fill(); }
      else if (kind === 'cat') { ctx.beginPath(); ctx.moveTo(-0.11 * u, 0.06 * u); ctx.lineTo(-0.02 * u, -0.18 * u); ctx.lineTo(0.12 * u, 0.04 * u); ctx.closePath(); fs(ctx, S.fur); ctx.beginPath(); ctx.moveTo(-0.05 * u, 0.03 * u); ctx.lineTo(-0.01 * u, -0.1 * u); ctx.lineTo(0.06 * u, 0.02 * u); ctx.fillStyle = S.inn; ctx.fill(); }
      else if (kind === 'round') { ell(ctx, 0, -0.02 * u, 0.11 * u, 0.11 * u, 0); fs(ctx, S.patch || S.fur); if (!S.patch) { ell(ctx, 0, -0.02 * u, 0.055 * u, 0.055 * u, 0); ctx.fillStyle = S.inn; ctx.fill(); } }
      else if (kind === 'dragon') { ctx.beginPath(); ctx.moveTo(-0.06 * u, 0.04 * u); ctx.quadraticCurveTo(-0.08 * u, -0.14 * u, 0.03 * u, -0.2 * u); ctx.quadraticCurveTo(0.03 * u, -0.05 * u, 0.07 * u, 0.04 * u); ctx.closePath(); fs(ctx, S.inn); }
      ctx.restore();
    }
    if (S.ear === 'long') { ear(ex - 0.13, -0.22 - wob, 'long'); ear(ex + 0.13, 0.22 - wob * 0.7, 'long'); }
    else if (S.ear === 'cat') { ear(ex - 0.2, -0.3, 'cat'); ear(ex + 0.2, 0.3, 'cat'); }
    else if (S.ear === 'round') { ear(ex - 0.26, 0, 'round'); ear(ex + 0.26, 0, 'round'); }
    else if (S.ear === 'dragon') { ear(ex - 0.16, -0.3, 'dragon'); ear(ex + 0.16, 0.3, 'dragon'); }
    else if (S.ear === 'side') { ell(ctx, (ex - 0.36) * u, hy * u, 0.09 * u, 0.1 * u, 0); fs(ctx, S.inn); ell(ctx, (ex + 0.36) * u, hy * u, 0.09 * u, 0.1 * u, 0); fs(ctx, S.inn); }
    else if (S.ear === 'flop') { ell(ctx, (ex - 0.33) * u, (hy + 0.04 - wob * 0.2) * u, 0.09 * u, 0.2 * u, 0.25 + wob); fs(ctx, S.inn); }
    else if (S.ear === 'frog') { ell(ctx, (ex - 0.17) * u, (hy - 0.27) * u, 0.12 * u, 0.12 * u, 0); fs(ctx, S.fur); ell(ctx, (ex + 0.19) * u, (hy - 0.27) * u, 0.12 * u, 0.12 * u, 0); fs(ctx, S.fur); }
    else if (S.ear === 'robot') {
      ctx.beginPath(); ctx.moveTo(ex * u, (hy - hh) * u); ctx.lineTo(ex * u, (hy - hh - 0.13) * u); ctx.stroke();
      ell(ctx, ex * u, (hy - hh - 0.16) * u, 0.05 * u, 0.05 * u, 0); fs(ctx, Math.sin(p.t * 6) > 0 ? '#ff5c5c' : '#ffd23f');
      rr(ctx, (ex - 0.43) * u, (hy - 0.08) * u, 0.1 * u, 0.16 * u, 0.03 * u); fs(ctx, S.inn); rr(ctx, (ex + 0.33) * u, (hy - 0.08) * u, 0.1 * u, 0.16 * u, 0.03 * u); fs(ctx, S.inn);
    }
    if (S.mane) { ctx.beginPath(); ctx.moveTo((ex - 0.1) * u, (hy - hh) * u); ctx.quadraticCurveTo((ex - 0.5) * u, (hy - 0.25) * u, (ex - 0.36) * u, (hy + 0.22) * u); ctx.quadraticCurveTo((ex - 0.3) * u, hy * u, (ex - 0.2) * u, (hy + 0.1) * u); ctx.closePath(); fs(ctx, S.mane); }
    // 머리
    if (S.robot) rr(ctx, (ex - hw) * u, (hy - hh) * u, hw * 2 * u, hh * 2 * u, 0.12 * u); else ell(ctx, ex * u, hy * u, hw * u, hh * u, 0);
    fs(ctx, S.fur);
    ctx.save(); ctx.clip();
    ctx.fillStyle = rgba('#000000', 0.1); ell(ctx, (ex - 0.1) * u, (hy + 0.32) * u, hw * 1.1 * u, hh * 0.6 * u, 0); ctx.fill();   // 턱 그늘
    if (S.mask) { ctx.fillStyle = S.mask; ell(ctx, (ex + 0.08) * u, (hy + 0.06) * u, 0.3 * u, 0.26 * u, 0); ctx.fill(); }
    if (S.muzzle) { ctx.fillStyle = S.muzzle; ell(ctx, (ex + 0.1) * u, (hy + 0.16) * u, 0.2 * u, 0.14 * u, 0); ctx.fill(); }
    if (S.stripe) {
      ctx.strokeStyle = S.stripe; ctx.lineWidth = 0.045 * u; ctx.beginPath();
      for (i = -1; i <= 1; i++) { ctx.moveTo((ex + 0.06 + i * 0.09) * u, (hy - hh) * u); ctx.lineTo((ex + 0.06 + i * 0.07) * u, (hy - hh + 0.13 - Math.abs(i) * 0.04) * u); }
      ctx.moveTo((ex - hw) * u, (hy + 0.02) * u); ctx.lineTo((ex - hw + 0.11) * u, (hy + 0.04) * u);
      ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    }
    if (S.robot) { ctx.fillStyle = '#2f3a52'; rr(ctx, (ex - 0.2) * u, (hy - 0.14) * u, 0.5 * u, 0.24 * u, 0.08 * u); ctx.fill(); }
    ctx.restore();
    if (S.horn) { ctx.beginPath(); ctx.moveTo((ex + 0.06) * u, (hy - hh + 0.03) * u); ctx.lineTo((ex + 0.17) * u, (hy - hh - 0.26) * u); ctx.lineTo((ex + 0.2) * u, (hy - hh + 0.05) * u); ctx.closePath(); fs(ctx, '#ffd23f'); }
    ctx.fillStyle = rgba('#ffffff', 0.55); ell(ctx, (ex - 0.14) * u, (hy - 0.2) * u, 0.1 * u, 0.05 * u, -0.5); ctx.fill();      // 머리 윤기
    // 얼굴: 보는 쪽으로 살짝 몰린다
    var fx = ex + 0.09, ey = S.ear === 'frog' ? hy - 0.27 : hy + 0.0, e1 = S.ear === 'frog' ? ex - 0.15 : fx - 0.14, e2 = S.ear === 'frog' ? ex + 0.21 : fx + 0.14;
    if (S.patch) { ctx.fillStyle = S.patch; ell(ctx, e1 * u, (ey + 0.01) * u, 0.085 * u, 0.1 * u, 0.4); ctx.fill(); ell(ctx, e2 * u, (ey + 0.01) * u, 0.085 * u, 0.1 * u, -0.4); ctx.fill(); }
    if (p.blink) {
      ctx.beginPath(); ctx.moveTo((e1 - 0.045) * u, ey * u); ctx.lineTo((e1 + 0.045) * u, ey * u); ctx.moveTo((e2 - 0.045) * u, ey * u); ctx.lineTo((e2 + 0.045) * u, ey * u);
      ctx.strokeStyle = S.robot ? '#7df9ff' : S.patch ? '#ffffff' : OUT; ctx.stroke(); ctx.strokeStyle = OUT;
    } else {
      ctx.fillStyle = S.robot ? '#7df9ff' : '#2b2233';
      ell(ctx, e1 * u, ey * u, 0.05 * u, 0.065 * u, 0); ctx.fill(); ell(ctx, e2 * u, ey * u, 0.05 * u, 0.065 * u, 0); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ell(ctx, (e1 + 0.018) * u, (ey - 0.025) * u, 0.02 * u, 0.02 * u, 0); ctx.fill(); ell(ctx, (e2 + 0.018) * u, (ey - 0.025) * u, 0.02 * u, 0.02 * u, 0); ctx.fill();
    }
    if (!S.robot) {     // 볼
      ctx.fillStyle = rgba('#ff6f9c', S.ghost || S.fur === '#ffffff' ? 0.5 : 0.42);
      ell(ctx, (fx - 0.24) * u, (hy + 0.12) * u, 0.065 * u, 0.045 * u, 0); ctx.fill(); ell(ctx, (fx + 0.23) * u, (hy + 0.12) * u, 0.065 * u, 0.045 * u, 0); ctx.fill();
    }
    // 코·입
    var my = hy + 0.13;
    if (S.beak) { ctx.beginPath(); ctx.moveTo((fx - 0.06) * u, (my - 0.04) * u); ctx.lineTo((fx + 0.1) * u, (my + 0.01) * u); ctx.lineTo((fx - 0.05) * u, (my + 0.06) * u); ctx.closePath(); fs(ctx, S.beak); }
    else if (S.robot) { ctx.strokeStyle = '#7df9ff'; ctx.beginPath(); ctx.moveTo((fx - 0.06) * u, (my + 0.04) * u); ctx.lineTo((fx + 0.06) * u, (my + 0.04) * u); ctx.stroke(); ctx.strokeStyle = OUT; }
    else {
      if (S.ear !== 'frog' && !S.ghost) { ctx.fillStyle = S.ear === 'long' || S.horn ? '#ff8fb1' : '#3b2f33'; ell(ctx, fx * u, (my - 0.02) * u, 0.03 * u, 0.022 * u, 0); ctx.fill(); }
      ctx.lineWidth = Math.max(1, lw * 0.8); ctx.beginPath();
      if (air || S.ghost) { ell(ctx, fx * u, (my + 0.05) * u, 0.035 * u, 0.045 * u, 0); ctx.fillStyle = '#7a2b3c'; ctx.fill(); }
      else if (S.ear === 'frog') { ctx.moveTo((fx - 0.14) * u, (my - 0.02) * u); ctx.quadraticCurveTo(fx * u, (my + 0.09) * u, (fx + 0.14) * u, (my - 0.02) * u); ctx.stroke(); }
      else { ctx.moveTo((fx - 0.06) * u, (my + 0.02) * u); ctx.quadraticCurveTo((fx - 0.03) * u, (my + 0.07) * u, fx * u, (my + 0.02) * u); ctx.quadraticCurveTo((fx + 0.03) * u, (my + 0.07) * u, (fx + 0.06) * u, (my + 0.02) * u); ctx.stroke(); }
      ctx.lineWidth = lw;
    }
    // 앞 팔
    if (!S.ghost) arm(0.12 + lean, armA + (air ? 0 : 0.15), false);
    else { ell(ctx, 0.24 * u, (by - 0.02 + Math.sin(p.t * 5) * 0.02) * u, 0.07 * u, 0.055 * u, 0.3); fs(ctx, S.fur); }
  }
  // 가만히 선 모습을 미리 그려 둔다 (잔상·메뉴)
  var heroC = {};
  function heroSpr(skin, u) {
    var k = skin + '|' + Math.round(u), c = heroC[k];
    if (c) return c;
    c = cv(u * 1.6, u * 1.6, dpr); var x = c._x;
    x.translate(u * 0.8, u * 1.5);
    drawHero(x, skin, u, { run: 0, moving: false, air: 0, blink: false, t: 0.5 });
    heroC[k] = c;
    return c;
  }
  // 메뉴에 놓는 주인공 그림
  R.heroIcon = function (skin, hat, px) {
    var d = Math.min(window.devicePixelRatio || 1, 2), old = dpr, c;
    R.setDpr(d);
    c = cv(px * 1.3, px * 1.5, d); var x = c._x;
    x.fillStyle = 'rgba(60,40,90,.16)'; ell(x, px * 0.65, px * 1.4, px * 0.36, px * 0.07, 0); x.fill();
    x.translate(px * 0.62, px * 1.4);
    drawHero(x, skin, px, { run: 0, moving: false, air: 0, blink: false, t: 0.5 });
    if (hat) emoji(x, hat, px * 0.04, -px * 1.02, px * 0.5);
    R.setDpr(old);
    return c;
  };

  // 도착 문: 줄무늬 기둥 두 개와 삼각 깃발 줄
  function goalArch(ts) {
    var k = 'arch' + Math.round(ts), c = bgc[k];
    if (c) return c;
    var wa = ts * 2.3, ha = ts * 2.2, i;
    c = cv(wa, ha, dpr); var x = c._x, lw = Math.max(1.5, ts * 0.05);
    x.lineJoin = 'round'; x.strokeStyle = OUT; x.lineWidth = lw;
    for (i = 0; i < 2; i++) {
      var px = i ? wa - ts * 0.24 : ts * 0.08;
      x.save(); rr(x, px, ts * 0.3, ts * 0.16, ha - ts * 0.3, ts * 0.06); x.fillStyle = '#ffffff'; x.fill(); x.clip();
      x.fillStyle = '#ff5c8a'; for (var q = 0; q < 12; q++) { x.beginPath(); x.moveTo(px - ts * 0.1, ts * 0.3 + q * ts * 0.3); x.lineTo(px + ts * 0.3, ts * 0.12 + q * ts * 0.3); x.lineTo(px + ts * 0.3, ts * 0.24 + q * ts * 0.3); x.lineTo(px - ts * 0.1, ts * 0.42 + q * ts * 0.3); x.fill(); }
      x.restore(); rr(x, px, ts * 0.3, ts * 0.16, ha - ts * 0.3, ts * 0.06); x.stroke();
      ell(x, px + ts * 0.08, ts * 0.26, ts * 0.11, ts * 0.11, 0); x.fillStyle = '#ffd23f'; x.fill(); x.stroke();
    }
    x.strokeStyle = '#6b5a8f'; x.lineWidth = Math.max(1, ts * 0.03);
    x.beginPath(); x.moveTo(ts * 0.16, ts * 0.32); x.quadraticCurveTo(wa / 2, ts * 0.75, wa - ts * 0.16, ts * 0.32); x.stroke();
    var cols = ['#ff5c8a', '#ffd23f', '#4dc3ff', '#7be06b', '#b47bff'];
    for (i = 0; i < 5; i++) {
      var u = (i + 0.5) / 5, fx = ts * 0.16 + (wa - ts * 0.32) * u, fy = ts * 0.32 + (ts * 0.43 - 0) * 2 * u * (1 - u) * 1.0 * 1.0;
      x.fillStyle = cols[i]; x.beginPath(); x.moveTo(fx - ts * 0.13, fy - ts * 0.02); x.lineTo(fx + ts * 0.13, fy - ts * 0.02); x.lineTo(fx, fy + ts * 0.26); x.closePath(); x.fill();
      x.lineWidth = Math.max(1, ts * 0.025); x.strokeStyle = OUT; x.stroke();
    }
    bgc[k] = c;
    return c;
  }

  var mp = { x: 0, y: 0 };
  var POSE = { run: 0, moving: false, air: 0, blink: false, t: 0, wall: 0 };

  // o: { ts, time, owned(이미 모은 별), skin, hat, pv:{sx,sy,show,blink}, editor, ghosts:[{x,y,a}], bare(한 칸 그림), thumb(작은 미리보기) }
  R.draw = function (ctx, W, H, L, st, cam, o) {
    var ts = o.ts, ti = R.THEMES[L.theme] ? L.theme : 0, th = R.THEMES[ti], time = o.time || 0, t = st.t;
    var i, n, lw = Math.max(1.5, ts * 0.055), w = L.w, hgt = L.h, g = L.g, bare = !!o.bare;
    drawBg(ctx, W, H, ti, cam, ts, time, o);
    useTs(ts);
    ctx.lineJoin = 'round';

    var tx0 = Math.max(0, Math.floor(cam.x)), tx1 = Math.min(w - 1, Math.floor(cam.x + W / ts));
    var ty0 = Math.max(0, Math.floor(cam.y)), ty1 = Math.min(hgt - 1, Math.floor(cam.y + H / ts));
    var tx, ty, k, c, px, py;
    var cpx = Math.round(cam.x * ts), cpy = Math.round(cam.y * ts), chunked = !bare && !o.thumb;
    function X(v) { return Math.round(v * ts) - cpx; }
    function Y(v) { return Math.round(v * ts) - cpy; }
    // 같은 종류가 붙어 있는지 (화면 밖 옆·아래는 이어진 것으로 본다)
    function same(x, y, code) {
      if (x < 0 || x >= w || y >= hgt) return !bare;
      if (y < 0) return false;
      return g[y * w + x] === code;
    }

    // 움직이지 않는 칸(블록·얼음·얇은 발판·가시)
    function stat(cx2, c, tx, ty, k, px, py) {
      var s, key;
      switch (c) {
        case C.BLOCK:
          var up = same(tx, ty - 1, C.BLOCK) || (ty > 0 && (g[k - w] === C.BSR || g[k - w] === C.BSL)), dep = !up ? 0 : same(tx, ty - 2, C.BLOCK) ? 2 : 1;
          var bl = !same(tx - 1, ty, C.BLOCK), br = !same(tx + 1, ty, C.BLOCK), bd = !same(tx, ty + 1, C.BLOCK);
          var v = Math.floor(hash(k + 3) * 4);
          if (dep === 0 && !bare && ty > 0 && g[k - w] === C.EMPTY && !L.wet[k - w] && hash(k + 9) > 0.72) v = 4 + Math.floor(hash(k + 5) * 3);
          var bi = ((((ti * 3 + dep) << 3) | (bl ? 4 : 0) | (br ? 2 : 0) | (bd ? 1 : 0)) << 3) | v;
          s = tb.B[bi] || (tb.B[bi] = tile('b' + bi, ts, (function (dep, bl, br, bd, v) { return function (x) { drawBlock(x, ts, ti, dep, bl, br, bd, v); }; })(dep, bl, br, bd, v)));
          put(cx2, s, px, py);
          break;
        case C.ICE:
          var iu = !same(tx, ty - 1, C.ICE) && !same(tx, ty - 1, C.BLOCK), il = !same(tx - 1, ty, C.ICE) && !same(tx - 1, ty, C.BLOCK), ir = !same(tx + 1, ty, C.ICE) && !same(tx + 1, ty, C.BLOCK), id = !same(tx, ty + 1, C.ICE) && !same(tx, ty + 1, C.BLOCK);
          key = 'i' + (iu ? 1 : 0) + (il ? 1 : 0) + (ir ? 1 : 0) + (id ? 1 : 0);
          s = tb[key] || tile(key, ts, (function (a, b, c2, d) { return function (x) { drawIce(x, ts, a, b, c2, d); }; })(iu, il, ir, id));
          put(cx2, s, px, py);
          break;
        case C.ONEWAY:
          var ol = !same(tx - 1, ty, C.ONEWAY), or = !same(tx + 1, ty, C.ONEWAY);
          key = 'ow' + ti + (ol ? 1 : 0) + (or ? 1 : 0);
          s = tb[key] || tile(key, ts, (function (ol, or) { return function (x) {
            var ww = or ? ts : ts + 1, hh = ts * 0.3, col = th.plank;
            // 받침 까치발
            x.fillStyle = shade(col, -0.35);
            if (ol) { x.beginPath(); x.moveTo(ts * 0.12, hh); x.lineTo(ts * 0.12, hh + ts * 0.2); x.lineTo(ts * 0.34, hh); x.fill(); }
            if (or) { x.beginPath(); x.moveTo(ts * 0.88, hh); x.lineTo(ts * 0.88, hh + ts * 0.2); x.lineTo(ts * 0.66, hh); x.fill(); }
            x.fillStyle = col; x.fillRect(0, 0, ww, hh);
            x.fillStyle = shade(col, 0.28); x.fillRect(0, 0, ww, hh * 0.3);
            x.fillStyle = shade(col, -0.22); x.fillRect(0, hh * 0.72, ww, hh * 0.28);
            x.strokeStyle = shade(col, -0.25); x.lineWidth = Math.max(1, ts * 0.03);
            x.beginPath(); x.moveTo(ts * 0.5, hh * 0.3); x.lineTo(ts * 0.5, hh); x.moveTo(ts * 0.1, hh * 0.5); x.lineTo(ts * 0.38, hh * 0.5); x.stroke();
            x.fillStyle = shade(col, -0.45); ell(x, ts * 0.2, hh * 0.5, ts * 0.03, ts * 0.03, 0); x.fill(); ell(x, ts * 0.8, hh * 0.5, ts * 0.03, ts * 0.03, 0); x.fill();
            x.strokeStyle = shade(col, -0.55); x.lineWidth = lw; x.beginPath();
            x.moveTo(0, lw / 2); x.lineTo(ww, lw / 2); x.moveTo(0, hh - lw / 2); x.lineTo(ww, hh - lw / 2);
            if (ol) { x.moveTo(lw / 2, 0); x.lineTo(lw / 2, hh); } if (or) { x.moveTo(ts - lw / 2, 0); x.lineTo(ts - lw / 2, hh); }
            x.stroke();
          }; })(ol, or));
          put(cx2, s, px, py);
          break;
        case C.SPIKE: case C.SPIKED:
          key = c === C.SPIKE ? 'sp' : 'sd';
          s = tb[key] || tile(key, ts, (function (upw) { return function (x) {
            if (!upw) { x.translate(0, ts); x.scale(1, -1); }
            x.lineWidth = Math.max(1.2, ts * 0.045); x.strokeStyle = '#4a5568';
            for (var q = 0; q < 3; q++) {
              var sx = ts * (0.08 + q * 0.28), sw = ts * 0.28;
              x.beginPath(); x.moveTo(sx, ts * 0.9); x.lineTo(sx + sw / 2, ts * 0.4); x.lineTo(sx + sw, ts * 0.9); x.closePath();
              x.fillStyle = '#f4f7fb'; x.fill();
              x.beginPath(); x.moveTo(sx + sw / 2, ts * 0.4); x.lineTo(sx + sw, ts * 0.9); x.lineTo(sx + sw * 0.55, ts * 0.9); x.closePath(); x.fillStyle = '#9aa7bb'; x.fill();
              x.beginPath(); x.moveTo(sx, ts * 0.9); x.lineTo(sx + sw / 2, ts * 0.4); x.lineTo(sx + sw, ts * 0.9); x.stroke();
              x.fillStyle = '#ff5c6e'; x.beginPath(); x.moveTo(sx + sw / 2, ts * 0.4); x.lineTo(sx + sw * 0.36, ts * 0.54); x.lineTo(sx + sw * 0.64, ts * 0.54); x.fill();
            }
            rr(x, ts * 0.03, ts * 0.86, ts * 0.94, ts * 0.14, ts * 0.05); x.fillStyle = '#6b7689'; x.fill(); x.stroke();
            x.fillStyle = rgba('#ffffff', 0.35); x.fillRect(ts * 0.1, ts * 0.89, ts * 0.8, ts * 0.03);
          }; })(c === C.SPIKE));
          put(cx2, s, px, py);
          break;
      }
    }
    // 움직이지 않는 칸은 8x8 칸 묶음으로 미리 그려 두고 한 번에 붙인다 (폰에서 그리기 횟수를 크게 줄인다)
    var CHN = 8;
    function isStat(c) { return c === C.BLOCK || c === C.ICE || c === C.ONEWAY || c === C.SPIKE || c === C.SPIKED; }
    function buildChunk(ci, cj) {
      var x0 = ci * CHN, y0 = cj * CHN, x1 = Math.min(w, x0 + CHN), y1 = Math.min(hgt, y0 + CHN), qx, qy, any = false;
      var ax0 = Math.max(0, x0 - 1), ax1 = Math.min(w - 1, x1), ay0 = Math.max(0, y0 - 1), ay1 = Math.min(hgt - 1, y1);
      for (qy = ay0; qy <= ay1 && !any; qy++) for (qx = ax0; qx <= ax1; qx++) if (isStat(g[qy * w + qx])) { any = true; break; }
      if (!any) return null;
      var px0 = Math.round(x0 * ts), py0 = Math.round(y0 * ts), pw = Math.round(x1 * ts) - px0 + 1, ph = Math.round(y1 * ts) - py0 + 1;
      var cc = document.createElement('canvas');
      cc.width = Math.ceil(pw * dpr); cc.height = Math.ceil(ph * dpr);
      var cx2 = cc.getContext('2d');
      cx2.scale(dpr, dpr); cx2.translate(-px0, -py0);
      cx2.beginPath(); cx2.rect(px0, py0, pw, ph); cx2.clip();
      cx2.lineJoin = 'round';
      for (qy = ay0; qy <= ay1; qy++) for (qx = ax0; qx <= ax1; qx++) {
        var kk = qy * w + qx, cq = g[kk];
        if (isStat(cq)) stat(cx2, cq, qx, qy, kk, Math.round(qx * ts), Math.round(qy * ts));
      }
      cc._px = px0; cc._py = py0; cc._w = pw; cc._h = ph;
      return cc;
    }
    // 움직이는 발판의 길
    for (i = 0; i < L.movers.length; i++) {
      var m = L.movers[i], hx0 = m.x0 + m.w / 2, hy0 = m.y0 + 0.2;
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = Math.max(2, ts * 0.07); ctx.lineCap = 'round';
      ctx.setLineDash([ts * 0.02, ts * 0.25]);
      ctx.beginPath(); ctx.moveTo(X(hx0), Y(hy0));
      if (m.ax === 0) ctx.lineTo(X(hx0 + m.len), Y(hy0)); else ctx.lineTo(X(hx0), Y(hy0 + m.len));
      ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      for (n = 0; n < 2; n++) { ctx.beginPath(); ctx.arc(X(m.ax === 0 ? hx0 + n * m.len : hx0), Y(m.ax === 0 ? hy0 : hy0 + n * m.len), Math.max(2.5, ts * 0.09), 0, 6.3); ctx.fill(); }
    }

    if (chunked) {
      var CC = L._cc;
      if (!CC || CC.ts !== ts || CC.dpr !== dpr) CC = L._cc = { ts: ts, dpr: dpr, m: {}, keys: [] };
      for (var cj = Math.floor(ty0 / CHN); cj <= Math.floor(ty1 / CHN); cj++) for (var ci = Math.floor(tx0 / CHN); ci <= Math.floor(tx1 / CHN); ci++) {
        var ck = ci * 1000 + cj, chk = CC.m[ck];
        if (chk === undefined) {
          chk = CC.m[ck] = buildChunk(ci, cj); CC.keys.push(ck);
          if (CC.keys.length > 48) delete CC.m[CC.keys.shift()];
        }
        if (chk) ctx.drawImage(chk, chk._px - cpx, chk._py - cpy, chk._w, chk._h);
      }
    }
    for (ty = ty0; ty <= ty1; ty++) for (tx = tx0; tx <= tx1; tx++) {
      k = ty * w + tx; c = g[k];
      if (c === C.EMPTY) continue;
      px = X(tx); py = Y(ty);
      var cxp = px + ts / 2, cyp = py + ts / 2, idx = L.ix[k], s, key;
      switch (c) {
        case C.BLOCK: case C.ICE: case C.ONEWAY: case C.SPIKE: case C.SPIKED:
          if (!chunked) stat(ctx, c, tx, ty, k, px, py);
          break;
        case C.LAVA:
          // 옆으로 이어진 용암은 한 번에 그린다 (앞 칸이 같은 줄 용암이면 이미 그렸다)
          var topL = ty === 0 || g[k - w] !== C.LAVA;
          if (tx > tx0 && g[k - 1] === C.LAVA && (ty === 0 || g[k - 1 - w] !== C.LAVA) === topL) break;
          var le = tx;
          while (le + 1 <= tx1 && g[k + le + 1 - tx] === C.LAVA && (ty === 0 || g[k + le + 1 - tx - w] !== C.LAVA) === topL) le++;
          var lx0 = px, lx1 = X(le + 1), ly1 = Y(ty + 1), q3;
          if (topL) {
            if (!bare) { var lgs = tb.lg || tile('lg', ts, function (x) { var gg = x.createLinearGradient(0, -M, 0, ts * 0.3); gg.addColorStop(0, 'rgba(255,150,40,0)'); gg.addColorStop(1, 'rgba(255,170,60,.5)'); x.fillStyle = gg; x.fillRect(0, -M, ts + 1, M + ts * 0.3); }); ctx.drawImage(lgs, (M + ts * 0.25) * dpr, 0, ts * 0.5 * dpr, lgs.height, lx0, py - M, lx1 - lx0, lgs._h); }
            for (var lp = 0; lp < 2; lp++) {
              var lo2 = lp * ts * 0.12;
              ctx.fillStyle = lp ? '#ff7a1a' : '#ffd23f'; ctx.beginPath();
              for (q3 = tx; q3 <= le; q3++) {
                var qa = X(q3), qb = X(q3 + 1), w1 = ts * (0.22 + 0.06 * Math.sin(time * 3 + q3 * 1.3)), w2 = ts * (0.22 + 0.06 * Math.sin(time * 3 + (q3 + 1) * 1.3)), wm = ts * (0.22 + 0.06 * Math.sin(time * 3 + (q3 + 0.5) * 1.3));
                if (q3 === tx) ctx.moveTo(qa, py + w1 + lo2);
                ctx.quadraticCurveTo((qa + qb) / 2, py + wm * 2 - (w1 + w2) / 2 + lo2, qb, py + w2 + lo2);
              }
              ctx.lineTo(lx1, ly1); ctx.lineTo(lx0, ly1); ctx.fill();
            }
            ctx.fillStyle = '#e84a12'; ctx.fillRect(lx0, py + ts * 0.62, lx1 - lx0, ly1 - py - ts * 0.62);
            ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = Math.max(1, ts * 0.04);
            for (q3 = tx; q3 <= le; q3++) {
              var kq3 = ty * w + q3, bp = (time * 0.9 + hash(kq3)) % 1;     // 터지는 방울
              if (hash(kq3 + 2) > 0.45) { ctx.globalAlpha = 1 - bp; ctx.beginPath(); ctx.arc(X(q3) + ts * (0.25 + hash(kq3 + 4) * 0.5), py + ts * 0.3 - bp * ts * 0.22, ts * (0.04 + bp * 0.07), 0, 6.3); ctx.stroke(); }
            }
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = '#e84a12'; ctx.fillRect(lx0, py, lx1 - lx0, ly1 - py);
            ctx.fillStyle = '#ff7a1a'; ctx.beginPath();
            for (q3 = tx; q3 <= le; q3++) {
              var kq4 = ty * w + q3, lo = (time * 0.35 + hash(kq4)) % 1, ex4 = X(q3) + ts * (0.2 + hash(kq4 + 1) * 0.6), ey4 = py + ts * (1 - lo);
              ctx.moveTo(ex4 + ts * 0.16, ey4); ctx.ellipse(ex4, ey4, ts * 0.16, ts * 0.07, 0, 0, 6.3);
            }
            ctx.fill();
          }
          break;
        case C.CR: case C.CL:
          var dirc = c === C.CR ? 1 : -1, fr = Math.floor((((time * 1.6 * dirc) % 0.5 + 0.5) % 0.5) * 12) % 6;
          key = 'cv' + (dirc > 0 ? 'r' : 'l') + fr + (same(tx - 1, ty, c) ? 0 : 1) + (same(tx + 1, ty, c) ? 0 : 1);
          s = tb[key] || tile(key, ts, (function (dirc, fr, el, er) { return function (x) {
            var ww = ts + 1, q;
            x.fillStyle = '#3a4050'; x.fillRect(0, 0, ww, ww);
            x.fillStyle = '#2a2f3b'; x.fillRect(0, ts * 0.34, ww, ts * 0.66 + 1);
            x.fillStyle = '#596275'; x.fillRect(0, ts * 0.34, ww, ts * 0.06);
            // 바퀴
            for (q = 0; q < 2; q++) { ell(x, ts * (0.25 + q * 0.5), ts * 0.68, ts * 0.17, ts * 0.17, 0); x.fillStyle = '#7d879b'; x.fill(); x.strokeStyle = '#1c2029'; x.lineWidth = Math.max(1, ts * 0.04); x.stroke(); ell(x, ts * (0.25 + q * 0.5), ts * 0.68, ts * 0.06, ts * 0.06, 0); x.fillStyle = '#d7dbe6'; x.fill(); }
            // 벨트 화살표
            x.save(); x.beginPath(); x.rect(0, 0, ww, ts * 0.32); x.clip();
            x.fillStyle = '#4b5263'; x.fillRect(0, 0, ww, ts * 0.32);
            x.strokeStyle = '#ffd84a'; x.lineWidth = Math.max(2, ts * 0.085); x.lineCap = 'round';
            for (q = -1; q < 3; q++) { var ax = (q * 0.5 + fr / 12) * ts, dd = dirc * ts * 0.11; x.beginPath(); x.moveTo(ax - dd, ts * 0.07); x.lineTo(ax + dd, ts * 0.16); x.lineTo(ax - dd, ts * 0.25); x.stroke(); }
            x.restore();
            x.fillStyle = rgba('#ffffff', 0.18); x.fillRect(0, 0, ww, ts * 0.045);
            x.strokeStyle = '#1c2029'; x.lineWidth = lw; x.beginPath(); x.moveTo(0, lw / 2); x.lineTo(ww, lw / 2);
            if (el) { x.moveTo(lw / 2, 0); x.lineTo(lw / 2, ww); } if (er) { x.moveTo(ts - lw / 2, 0); x.lineTo(ts - lw / 2, ww); }
            x.stroke();
          }; })(dirc, fr, !same(tx - 1, ty, c), !same(tx + 1, ty, c)));
          put(ctx, s, px, py);
          break;
        case C.SPRING:
          var sq = o.springT && o.springT[k] ? Math.max(0, 1 - (time - o.springT[k]) * 5) : 0;
          put(ctx, tb.sb || tile('sb', ts, function (x) {
            rr(x, ts * 0.04, ts * 0.5, ts * 0.92, ts * 0.5, ts * 0.08); x.fillStyle = '#6a7186'; x.fill();
            x.fillStyle = '#4c5265'; x.fillRect(ts * 0.06, ts * 0.8, ts * 0.88, ts * 0.18);
            x.fillStyle = rgba('#ffffff', 0.25); x.fillRect(ts * 0.1, ts * 0.54, ts * 0.8, ts * 0.05);
            x.strokeStyle = '#2f3440'; x.lineWidth = lw; rr(x, ts * 0.04, ts * 0.5, ts * 0.92, ts * 0.5, ts * 0.08); x.stroke();
            x.fillStyle = '#ffd84a'; ell(x, ts * 0.2, ts * 0.72, ts * 0.04, ts * 0.04, 0); x.fill(); ell(x, ts * 0.8, ts * 0.72, ts * 0.04, ts * 0.04, 0); x.fill();
          }), px, py);
          var padY = py + ts * 0.04 - sq * ts * 0.26, cy0 = py + ts * 0.5;
          ctx.strokeStyle = '#2f3440'; ctx.lineWidth = Math.max(3, ts * 0.13); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(px + ts * 0.32, cy0); ctx.lineTo(px + ts * 0.68, cy0 - (cy0 - padY - ts * 0.26) * 0.33); ctx.lineTo(px + ts * 0.32, cy0 - (cy0 - padY - ts * 0.26) * 0.66); ctx.lineTo(px + ts * 0.6, padY + ts * 0.26); ctx.stroke();
          ctx.strokeStyle = '#e3e7f0'; ctx.lineWidth = Math.max(1.5, ts * 0.07); ctx.stroke(); ctx.lineCap = 'butt';
          rr(ctx, px + ts * 0.03, padY, ts * 0.94, ts * 0.27, ts * 0.11); ctx.fillStyle = '#ff5a6e'; ctx.fill();
          ctx.fillStyle = '#ffd0d6'; rr(ctx, px + ts * 0.14, padY + ts * 0.05, ts * 0.72, ts * 0.06, ts * 0.03); ctx.fill();
          ctx.strokeStyle = '#8a1f33'; ctx.lineWidth = lw; rr(ctx, px + ts * 0.03, padY, ts * 0.94, ts * 0.27, ts * 0.11); ctx.stroke();
          break;
        case C.FALL:
          var cr = st.cr[idx] || 0, fy = 0, fa = 1;
          if (cr >= P.CRT) { var ft = cr - P.CRT; if (ft > 0.7) break; fy = ft * ft * 14 * ts; fa = 1 - ft / 0.7; }
          var shx = cr > 0 && cr < P.CRT ? Math.sin(time * 60) * ts * 0.05 : 0;
          ctx.globalAlpha = fa;
          put(ctx, tb.fl || tile('fl', ts, function (x) {
            rr(x, ts * 0.03, 0, ts * 0.94, ts * 0.62, ts * 0.13); x.fillStyle = '#e8cc98'; x.fill();
            x.save(); x.clip();
            x.fillStyle = '#fff0c9'; x.fillRect(0, 0, ts, ts * 0.12);
            x.fillStyle = '#c9a66b'; x.fillRect(0, ts * 0.46, ts, ts * 0.2);
            x.restore();
            x.strokeStyle = '#8a6a38'; x.lineWidth = Math.max(1.2, ts * 0.045);
            x.beginPath(); x.moveTo(ts * 0.3, ts * 0.02); x.lineTo(ts * 0.44, ts * 0.28); x.lineTo(ts * 0.34, ts * 0.6); x.moveTo(ts * 0.44, ts * 0.28); x.lineTo(ts * 0.68, ts * 0.38); x.lineTo(ts * 0.74, ts * 0.6); x.moveTo(ts * 0.68, ts * 0.38); x.lineTo(ts * 0.82, ts * 0.22); x.stroke();
            x.strokeStyle = '#6e5026'; x.lineWidth = lw; rr(x, ts * 0.03, lw / 2, ts * 0.94, ts * 0.62 - lw / 2, ts * 0.13); x.stroke();
          }), px + shx, py + fy);
          ctx.globalAlpha = 1;
          break;
        case C.TA: case C.TB:
          var on = O.timedOn(c, t), left = O.timedLeft(t), isA = c === C.TA, col = isA ? '#ff7fb6' : '#5fd0e8';
          if (on) {
            if (left < 0.6 && Math.floor(time * 10) % 2) ctx.globalAlpha = 0.45;
            put(ctx, tb[isA ? 'ta' : 'tb'] || tile(isA ? 'ta' : 'tb', ts, (function (col, isA) { return function (x) {
              rr(x, 1, 1, ts - 2, ts - 2, ts * 0.24); x.fillStyle = col; x.fill();
              x.save(); x.clip(); x.fillStyle = shade(col, -0.2); x.fillRect(0, ts * 0.74, ts, ts * 0.3); x.restore();
              x.fillStyle = rgba('#ffffff', 0.55); rr(x, ts * 0.16, ts * 0.12, ts * 0.46, ts * 0.14, ts * 0.07); x.fill(); ell(x, ts * 0.76, ts * 0.19, ts * 0.05, ts * 0.05, 0); x.fill();
              // 젤리 얼굴
              x.fillStyle = shade(col, -0.55);
              ell(x, ts * 0.36, ts * 0.52, ts * 0.045, ts * 0.06, 0); x.fill(); ell(x, ts * 0.64, ts * 0.52, ts * 0.045, ts * 0.06, 0); x.fill();
              x.strokeStyle = shade(col, -0.55); x.lineWidth = Math.max(1, ts * 0.04); x.lineCap = 'round';
              x.beginPath(); if (isA) { x.moveTo(ts * 0.43, ts * 0.63); x.quadraticCurveTo(ts * 0.5, ts * 0.7, ts * 0.57, ts * 0.63); } else { x.moveTo(ts * 0.44, ts * 0.66); x.lineTo(ts * 0.56, ts * 0.66); } x.stroke();
              x.strokeStyle = shade(col, -0.5); x.lineWidth = lw; rr(x, 1 + lw / 2, 1 + lw / 2, ts - 2 - lw, ts - 2 - lw, ts * 0.22); x.stroke();
            }; })(col, isA)), px, py);
            ctx.globalAlpha = 1;
          } else {
            ctx.strokeStyle = col; ctx.globalAlpha = left < 0.6 ? 0.9 : 0.4; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
            rr(ctx, px + 3, py + 3, ts - 6, ts - 6, ts * 0.2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
          break;
        case C.WUP: case C.WL: case C.WR:
          ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1.5, ts * 0.06); ctx.lineCap = 'round';
          for (n = 0; n < 3; n++) {
            var ph = ((time * 1.8 + hash(k + n * 9)) % 1), a1 = Math.sin(ph * Math.PI), wq = 0.2 + n * 0.3, wl2 = ts * (0.3 + hash(k + n) * 0.2);
            ctx.globalAlpha = a1 * 0.8;
            ctx.beginPath();
            if (c === C.WUP) { var wx = px + ts * wq, wy0 = py + ts * (1 - ph); ctx.moveTo(wx, wy0); ctx.quadraticCurveTo(wx + ts * 0.08, wy0 - wl2 / 2, wx, wy0 - wl2); }
            else { var wy = py + ts * wq, d2 = c === C.WR ? ph : 1 - ph, sg = c === C.WR ? 1 : -1; ctx.moveTo(px + ts * d2, wy); ctx.quadraticCurveTo(px + ts * d2 + sg * wl2 / 2, wy - ts * 0.08, px + ts * d2 + sg * wl2, wy); }
            ctx.stroke();
          }
          ctx.globalAlpha = 1; ctx.lineCap = 'butt';
          break;
        case C.GUP: case C.GDN:
          var isU = c === C.GUP, gc = isU ? '#b47bff' : '#48c98b', bob = Math.sin(time * 5 + tx) * ts * 0.06 * (isU ? -1 : 1);
          if (!bare) put(ctx, glowSpr(isU ? 'ggu' : 'ggd', ts, gc, 0.55), px, py);
          put(ctx, tb[isU ? 'gu' : 'gd'] || tile(isU ? 'gu' : 'gd', ts, (function (gc) { return function (x) {
            var gg = x.createRadialGradient(ts * 0.38, ts * 0.36, ts * 0.04, ts / 2, ts / 2, ts * 0.38);
            gg.addColorStop(0, shade(gc, 0.45)); gg.addColorStop(1, gc);
            ell(x, ts / 2, ts / 2, ts * 0.37, ts * 0.37, 0); x.fillStyle = gg; x.fill(); x.strokeStyle = shade(gc, -0.45); x.lineWidth = lw; x.stroke();
            x.fillStyle = rgba('#ffffff', 0.5); ell(x, ts * 0.36, ts * 0.3, ts * 0.1, ts * 0.05, -0.6); x.fill();
          }; })(gc)), px, py);
          ctx.fillStyle = '#fff'; ctx.beginPath();
          var sgn = isU ? -1 : 1;
          ctx.moveTo(cxp, cyp + sgn * ts * 0.24 + bob); ctx.lineTo(cxp - ts * 0.2, cyp - sgn * ts * 0.02 + bob); ctx.lineTo(cxp - ts * 0.08, cyp - sgn * ts * 0.02 + bob);
          ctx.lineTo(cxp - ts * 0.08, cyp - sgn * ts * 0.22 + bob); ctx.lineTo(cxp + ts * 0.08, cyp - sgn * ts * 0.22 + bob); ctx.lineTo(cxp + ts * 0.08, cyp - sgn * ts * 0.02 + bob);
          ctx.lineTo(cxp + ts * 0.2, cyp - sgn * ts * 0.02 + bob); ctx.closePath(); ctx.fill();
          break;
        case C.KEY:
          if (!((st.gotK >> idx) & 1)) {
            if (!bare) { ctx.globalAlpha = 0.6 + 0.3 * Math.sin(time * 4 + tx); put(ctx, glowSpr('gk', ts, '#ffe26b', 0.7), px, py); ctx.globalAlpha = 1; }
            emoji(ctx, '🔑', cxp, cyp + Math.sin(time * 4 + tx) * ts * 0.08, ts * 0.7);
          }
          break;
        case C.DOOR:
          if (!((st.open >> idx) & 1)) {
            var du = !same(tx, ty - 1, C.DOOR), dd2 = !same(tx, ty + 1, C.DOOR);
            key = 'dr' + (du ? 1 : 0) + (dd2 ? 1 : 0);
            put(ctx, tb[key] || tile(key, ts, (function (du, dd2) { return function (x) {
              var ww = ts + 1;
              x.fillStyle = '#b0773f'; x.fillRect(0, 0, ww, ww);
              x.fillStyle = '#c98f52'; x.fillRect(ts * 0.08, 0, ts * 0.24, ww); x.fillRect(ts * 0.68, 0, ts * 0.24, ww);
              x.strokeStyle = '#7a4d22'; x.lineWidth = Math.max(1, ts * 0.04);
              x.beginPath(); x.moveTo(ts * 0.36, 0); x.lineTo(ts * 0.36, ww); x.moveTo(ts * 0.64, 0); x.lineTo(ts * 0.64, ww); x.stroke();
              // 쇠 띠
              x.fillStyle = '#5b6170'; x.fillRect(0, ts * 0.08, ww, ts * 0.14); x.fillRect(0, ts * 0.78, ww, ts * 0.14);
              x.fillStyle = '#c9cfdb'; ell(x, ts * 0.14, ts * 0.15, ts * 0.035, ts * 0.035, 0); x.fill(); ell(x, ts * 0.86, ts * 0.15, ts * 0.035, ts * 0.035, 0); x.fill(); ell(x, ts * 0.14, ts * 0.85, ts * 0.035, ts * 0.035, 0); x.fill(); ell(x, ts * 0.86, ts * 0.85, ts * 0.035, ts * 0.035, 0); x.fill();
              x.strokeStyle = '#4a2c10'; x.lineWidth = lw; x.beginPath();
              x.moveTo(lw / 2, 0); x.lineTo(lw / 2, ww); x.moveTo(ts - lw / 2, 0); x.lineTo(ts - lw / 2, ww);
              if (du) { x.moveTo(0, lw / 2); x.lineTo(ts, lw / 2); } if (dd2) { x.moveTo(0, ts - lw / 2); x.lineTo(ts, ts - lw / 2); }
              x.stroke();
              emoji(x, '🔒', ts / 2, ts / 2, ts * 0.5);
            }; })(du, dd2)), px, py);
          }
          break;
        case C.SW:
          key = st.sw ? 'sw1' : 'sw0';
          put(ctx, tb[key] || tile(key, ts, (function (onS) { return function (x) {
            var bc2 = onS ? '#4d9dff' : '#ff5b5b', yy = onS ? ts * 0.58 : ts * 0.4;
            rr(x, ts * 0.2, yy, ts * 0.6, ts * 0.36, ts * 0.13); x.fillStyle = bc2; x.fill(); x.strokeStyle = shade(bc2, -0.5); x.lineWidth = lw; x.stroke();
            x.fillStyle = rgba('#ffffff', 0.55); rr(x, ts * 0.28, yy + ts * 0.05, ts * 0.3, ts * 0.06, ts * 0.03); x.fill();
            rr(x, ts * 0.08, ts * 0.72, ts * 0.84, ts * 0.28, ts * 0.08); x.fillStyle = '#5b6170'; x.fill(); x.strokeStyle = '#2f3440'; x.stroke();
            x.fillStyle = rgba('#ffffff', 0.25); x.fillRect(ts * 0.14, ts * 0.76, ts * 0.72, ts * 0.04);
          }; })(st.sw)), px, py);
          break;
        case C.BR: case C.BRI:
          var solid = c === C.BR ? st.sw : !st.sw, isB = c === C.BR;
          key = (isB ? 'br' : 'bi') + (solid ? 1 : 0);
          put(ctx, tb[key] || tile(key, ts, (function (bc, solid) { return function (x) {
            if (solid) {
              rr(x, 0, 0, ts, ts, ts * 0.14); x.fillStyle = bc; x.fill();
              x.save(); x.clip();
              x.fillStyle = shade(bc, 0.3); x.fillRect(0, 0, ts, ts * 0.14); x.fillRect(0, 0, ts * 0.12, ts);
              x.fillStyle = shade(bc, -0.25); x.fillRect(0, ts * 0.86, ts, ts * 0.14); x.fillRect(ts * 0.88, 0, ts * 0.12, ts);
              x.restore();
              // 가운데 단추 무늬
              rr(x, ts * 0.3, ts * 0.3, ts * 0.4, ts * 0.4, ts * 0.1); x.fillStyle = shade(bc, -0.14); x.fill();
              x.fillStyle = shade(bc, 0.35); rr(x, ts * 0.34, ts * 0.33, ts * 0.32, ts * 0.08, ts * 0.04); x.fill();
              x.strokeStyle = shade(bc, -0.55); x.lineWidth = lw; rr(x, lw / 2, lw / 2, ts - lw, ts - lw, ts * 0.13); x.stroke();
            } else {
              x.fillStyle = rgba(bc, 0.1); rr(x, 3, 3, ts - 6, ts - 6, ts * 0.12); x.fill();
              x.strokeStyle = rgba(bc, 0.6); x.lineWidth = 2; x.setLineDash([3, 4]); x.stroke(); x.setLineDash([]);
            }
          }; })(isB ? '#4d9dff' : '#ff5b5b', solid)), px, py);
          break;
        case C.CP:
          var act = st.cpi === idx, fc = act ? '#35c46a' : '#b9bfcc';
          if (act && !bare) put(ctx, glowSpr('gcp', ts, '#7dffa8', 0.55), px, py);
          put(ctx, tb.cpp || tile('cpp', ts, function (x) {
            rr(x, ts * 0.14, ts * 0.86, ts * 0.42, ts * 0.14, ts * 0.05); x.fillStyle = '#8f98aa'; x.fill(); x.strokeStyle = '#4a5568'; x.lineWidth = Math.max(1.2, ts * 0.045); x.stroke();
            rr(x, ts * 0.3, ts * 0.04, ts * 0.1, ts * 0.86, ts * 0.04); x.fillStyle = '#f4f6fa'; x.fill(); x.stroke();
            x.fillStyle = '#c3cad8'; x.fillRect(ts * 0.36, ts * 0.08, ts * 0.025, ts * 0.76);
            ell(x, ts * 0.35, ts * 0.04, ts * 0.075, ts * 0.075, 0); x.fillStyle = '#ffd23f'; x.fill(); x.stroke();
          }), px, py);
          var wvv = (act ? Math.sin(time * 8) : Math.sin(time * 2 + tx)) * ts * (act ? 0.05 : 0.02), wv2 = (act ? Math.cos(time * 8) : 0) * ts * 0.03;
          ctx.beginPath(); ctx.moveTo(px + ts * 0.4, py + ts * 0.1); ctx.quadraticCurveTo(px + ts * 0.62, py + ts * 0.06 + wv2, px + ts * 0.94, py + ts * 0.16 + wvv);
          ctx.lineTo(px + ts * 0.8, py + ts * 0.3 + wvv * 0.6); ctx.lineTo(px + ts * 0.94, py + ts * 0.46 + wvv); ctx.quadraticCurveTo(px + ts * 0.62, py + ts * 0.42 + wv2, px + ts * 0.4, py + ts * 0.5); ctx.closePath();
          ctx.fillStyle = fc; ctx.fill(); ctx.strokeStyle = act ? '#137a3c' : '#7b8496'; ctx.lineWidth = Math.max(1.2, ts * 0.045); ctx.stroke();
          if (act) twinkle(ctx, px + ts * 0.6, py + ts * 0.28 + wv2, ts * 0.11, '#ffffff');
          if (o.cpPop && o.cpPop.i === idx && !bare) {
            var pq = time - o.cpPop.t;
            if (pq >= 0 && pq < 0.9) {   // 깃발 위로 솟는 빛 기둥
              var pa = 1 - pq / 0.9, pwid = ts * (0.5 + pq * 0.6);
              ctx.fillStyle = 'rgba(160,255,190,' + (0.45 * pa) + ')'; ctx.fillRect(cxp - pwid / 2, py - ts * 5 * Math.min(1, pq * 4), pwid, ts * 5 * Math.min(1, pq * 4) + ts * 0.9);
              ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * pa) + ')'; ctx.fillRect(cxp - pwid * 0.15, py - ts * 5 * Math.min(1, pq * 4), pwid * 0.3, ts * 5 * Math.min(1, pq * 4) + ts * 0.9);
            }
          }
          if (o.cpPop && o.cpPop.i === idx) { var pp = (time - o.cpPop.t); if (pp < 0.5 && pp >= 0) { ctx.strokeStyle = '#35c46a'; ctx.globalAlpha = 1 - pp * 2; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cxp, cyp, ts * (0.4 + pp * 2), 0, 6.3); ctx.stroke(); ctx.globalAlpha = 1; } }
          break;
        case C.END:
          if (!bare) {
            // 돌아가는 빛살
            ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(time * 0.6);
            ctx.fillStyle = 'rgba(255,240,150,.32)'; ctx.beginPath();
            for (n = 0; n < 8; n++) { var ra = n * 0.7854; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ra - 0.16) * ts * 1.15, Math.sin(ra - 0.16) * ts * 1.15); ctx.lineTo(Math.cos(ra + 0.16) * ts * 1.15, Math.sin(ra + 0.16) * ts * 1.15); }
            ctx.fill(); ctx.restore();
            s = glowSpr('gend', ts, '#fff3a0', 0.9);
            var gs = 1.15 + Math.sin(time * 4) * 0.1;
            ctx.drawImage(s, cxp - s._w * gs / 2, cyp - s._h * gs / 2, s._w * gs, s._h * gs);
            for (n = 0; n < 4; n++) { var oa = time * 1.8 + n * 1.571; twinkle(ctx, cxp + Math.cos(oa) * ts * 0.72, cyp + Math.sin(oa) * ts * 0.5, ts * (0.1 + 0.04 * Math.sin(time * 6 + n)), n % 2 ? '#ffffff' : '#ffe26b'); }
          } else { ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); ctx.arc(cxp, cyp, ts * 0.62, 0, 6.3); ctx.fill(); }
          if (!bare) {
            var ga2 = goalArch(ts);
            ctx.drawImage(ga2, cxp - ga2._w / 2, py + ts - ga2._h, ga2._w, ga2._h);
          }
          emoji(ctx, '🏁', cxp, cyp + Math.sin(time * 3) * ts * 0.03, ts * 0.95);
          break;
        case C.STAR:
          if (!((st.stars >> idx) & 1)) {
            var had = (o.owned >> idx) & 1, sy = cyp + Math.sin(time * 3 + tx) * ts * 0.1;
            if (had) ctx.globalAlpha = 0.35;
            else if (!bare) {
              s = glowSpr('gst', ts, '#ffe26b', 0.75); var g2 = 1 + Math.sin(time * 5 + tx) * 0.12;
              ctx.drawImage(s, cxp - s._w * g2 / 2, sy - s._h * g2 / 2, s._w * g2, s._h * g2);
            }
            emoji(ctx, '⭐', cxp, sy, ts * 0.85);
            if (!had && !bare) { var tp = (time * 1.3 + tx * 0.37) % 1; twinkle(ctx, cxp + Math.cos(Math.floor(time * 1.3 + tx * 0.37) * 2.4) * ts * 0.42, sy + Math.sin(Math.floor(time * 1.3 + tx * 0.37) * 2.4) * ts * 0.38, ts * 0.13 * Math.sin(tp * Math.PI), '#ffffff'); }
            ctx.globalAlpha = 1;
          }
          break;
        case C.COIN:
          if (!st.coin[idx]) {
            if (!bare) { ctx.globalAlpha = 0.5; put(ctx, glowSpr('gco', ts, '#ffe26b', 0.45), px, py + Math.round(Math.sin(time * 3 + tx * 0.7) * ts * 0.05)); ctx.globalAlpha = 1; }
            var cf = Math.floor(((time * 3 + tx * 0.7) % Math.PI) / Math.PI * 8) % 8;
            key = 'co' + cf;
            put(ctx, tb[key] || tile(key, ts, (function (cf) { return function (x) {
              var cw = Math.abs(Math.cos(cf / 8 * Math.PI)) * 0.78 + 0.22, r0 = ts * 0.24;
              ell(x, ts / 2, ts / 2, r0 * cw, r0, 0); x.fillStyle = '#ffc928'; x.fill(); x.strokeStyle = '#a86a00'; x.lineWidth = Math.max(1.2, ts * 0.045); x.stroke();
              ell(x, ts / 2, ts / 2, r0 * 0.66 * cw, r0 * 0.66, 0); x.fillStyle = '#ffe27a'; x.fill();
              if (cw > 0.5) twinkle(x, ts / 2, ts / 2, r0 * 0.5 * cw, '#ffb300');
              x.fillStyle = rgba('#ffffff', 0.8); ell(x, ts / 2 - r0 * 0.4 * cw, ts / 2 - r0 * 0.45, r0 * 0.2 * cw, r0 * 0.14, -0.6); x.fill();
            }; })(cf)), px, py + Math.round(Math.sin(time * 3 + tx * 0.7) * ts * 0.05));
          }
          break;
        case C.BSR: case C.BSL:
          var bdr = c === C.BSR ? 1 : -1, bfr = Math.floor((((time * 2.4) % 1) + 1) % 1 * 6) % 6;
          key = 'bp' + (bdr > 0 ? 'r' : 'l') + bfr + (same(tx - 1, ty, c) ? 0 : 1) + (same(tx + 1, ty, c) ? 0 : 1) + (ty > 0 && g[k - w] !== C.EMPTY ? 0 : 1);
          put(ctx, tb[key] || tile(key, ts, (function (bdr, bfr, el, er) { return function (x) {
            var ww = ts + 1, q;
            x.fillStyle = '#5b4fb3'; x.fillRect(0, 0, ww, ww);
            x.fillStyle = '#463c93'; x.fillRect(0, ts * 0.42, ww, ts * 0.58 + 1);
            x.fillStyle = rgba('#ffffff', 0.12); x.fillRect(0, ts * 0.42, ww, ts * 0.05);
            ell(x, ts * 0.25, ts * 0.72, ts * 0.06, ts * 0.06, 0); x.fillStyle = '#ffd84a'; x.fill(); ell(x, ts * 0.75, ts * 0.72, ts * 0.06, ts * 0.06, 0); x.fill();
            // 빛나는 화살표 (앞으로 흐른다)
            x.save(); x.beginPath(); x.rect(0, 0, ww, ts * 0.38); x.clip();
            x.fillStyle = '#2d2766'; x.fillRect(0, 0, ww, ts * 0.38);
            x.lineCap = 'round'; x.lineJoin = 'round';
            for (q = -1; q < 3; q++) {
              var ax = (q * 0.5 + (bdr > 0 ? bfr : 5 - bfr) / 12) * ts, dd = bdr * ts * 0.12, al = 0.55 + 0.45 * Math.sin((q * 0.5 + bfr / 12) * Math.PI);
              x.strokeStyle = rgba('#7df9ff', al); x.lineWidth = Math.max(2, ts * 0.09);
              x.beginPath(); x.moveTo(ax - dd, ts * 0.08); x.lineTo(ax + dd, ts * 0.19); x.lineTo(ax - dd, ts * 0.3); x.stroke();
            }
            x.restore();
            x.fillStyle = rgba('#ffffff', 0.35); x.fillRect(0, 0, ww, ts * 0.04);
            x.strokeStyle = '#231d55'; x.lineWidth = lw; x.beginPath(); x.moveTo(0, lw / 2); x.lineTo(ww, lw / 2); x.moveTo(0, ts * 0.4); x.lineTo(ww, ts * 0.4);
            if (el) { x.moveTo(lw / 2, 0); x.lineTo(lw / 2, ww); } if (er) { x.moveTo(ts - lw / 2, 0); x.lineTo(ts - lw / 2, ww); }
            x.stroke();
          }; })(bdr, bfr, !same(tx - 1, ty, c), !same(tx + 1, ty, c))), px, py);
          if (!bare) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 6 + tx); put(ctx, glowSpr('gbp', ts, '#7df9ff', 0.4), px, py - ts * 0.45); ctx.globalAlpha = 1; }
          break;
        case C.BUB:
          var bq = o.bubT && o.bubT[k] !== undefined ? time - o.bubT[k] : 9, bsq = bq < 0.35 ? Math.sin(bq / 0.35 * Math.PI) * (1 - bq / 0.35) : 0;
          var bby = cyp + Math.sin(time * 2.6 + tx * 0.9) * ts * 0.07, bsx = 1 + bsq * 0.35 + Math.sin(time * 4 + tx) * 0.03, bsy = 1 - bsq * 0.3 - Math.sin(time * 4 + tx) * 0.03;
          if (!bare) put(ctx, glowSpr('gbb', ts, '#9fe8ff', 0.4), px, bby - ts / 2);
          s = tb.bub || tile('bub', ts, function (x) {
            var gg = x.createRadialGradient(ts * 0.38, ts * 0.34, ts * 0.04, ts / 2, ts / 2, ts * 0.44);
            gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(0.55, 'rgba(170,230,255,.32)'); gg.addColorStop(0.85, 'rgba(255,170,230,.45)'); gg.addColorStop(1, 'rgba(140,200,255,.75)');
            ell(x, ts / 2, ts / 2, ts * 0.42, ts * 0.42, 0); x.fillStyle = gg; x.fill();
            x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = Math.max(1.5, ts * 0.05); x.stroke();
            x.fillStyle = 'rgba(255,255,255,.9)'; ell(x, ts * 0.34, ts * 0.3, ts * 0.1, ts * 0.06, -0.6); x.fill(); ell(x, ts * 0.62, ts * 0.7, ts * 0.04, ts * 0.04, 0); x.fill();
            x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(2, ts * 0.07); x.lineCap = 'round';
            x.beginPath(); x.moveTo(ts / 2, ts * 0.64); x.lineTo(ts / 2, ts * 0.38); x.moveTo(ts * 0.4, ts * 0.47); x.lineTo(ts / 2, ts * 0.36); x.lineTo(ts * 0.6, ts * 0.47); x.stroke();
          });
          ctx.save(); ctx.translate(cxp, bby); ctx.scale(bsx, bsy); ctx.drawImage(s, -ts / 2 - M, -ts / 2 - M, s._w, s._h); ctx.restore();
          break;
        default:
          if (c >= C.D1 && c <= C.D4) {
            var tc = TELE[c - C.D1];
            if (!bare) put(ctx, glowSpr('gt' + (c - C.D1), ts, tc, 0.6), px, py);
            ctx.fillStyle = tc; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.44, ts * 0.5, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
            ctx.lineCap = 'round';
            ctx.strokeStyle = shade(tc, -0.35); ctx.lineWidth = Math.max(4, ts * 0.17);
            ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.36, ts * 0.44, 0, time * 3, time * 3 + 4.4); ctx.stroke();
            ctx.strokeStyle = tc; ctx.lineWidth = Math.max(3, ts * 0.11); ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, ts * 0.06);
            ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.2, ts * 0.26, 0, -time * 4, -time * 4 + 3.4); ctx.stroke();
            ctx.lineCap = 'butt';
            twinkle(ctx, cxp + Math.cos(time * 2.2) * ts * 0.1, cyp + Math.sin(time * 2.2) * ts * 0.12, ts * 0.09, '#ffffff');
          }
      }
    }

    // 움직이는 발판
    for (i = 0; i < L.movers.length; i++) {
      var mv = L.movers[i]; O.moverPos(mv, t, mp);
      px = X(mp.x); py = Y(mp.y);
      // 아래 불빛
      ctx.fillStyle = 'rgba(140,220,255,' + (0.55 + 0.25 * Math.sin(time * 20 + i)) + ')';
      for (n = 0; n < 2; n++) { ctx.beginPath(); ctx.ellipse(px + ts * (n ? mv.w - 0.3 : 0.3), py + ts * 0.45, ts * 0.1, ts * (0.07 + 0.03 * Math.sin(time * 25 + n)), 0, 0, 6.3); ctx.fill(); }
      key = 'mv' + mv.w + mv.ax;
      put(ctx, tb[key] || tile(key, ts, (function (mw, ax) { return function (x) {
        var ww = mw * ts, hh = ts * 0.4, q;
        rr(x, 0, 0, ww, hh, ts * 0.13); x.fillStyle = '#f6c453'; x.fill();
        x.save(); x.clip();
        x.fillStyle = '#ffe08a'; x.fillRect(0, 0, ww, hh * 0.26);
        x.fillStyle = '#d69a2a'; x.fillRect(0, hh * 0.7, ww, hh * 0.3);
        x.restore();
        // 가는 방향 화살표
        x.fillStyle = '#b87a12';
        for (q = 0; q < mw; q++) {
          var mx = (q + 0.5) * ts, my = hh * 0.48, a = ts * 0.1;
          x.beginPath();
          if (ax === 0) { var sg = q < mw / 2 ? -1 : 1; x.moveTo(mx + sg * a, my); x.lineTo(mx - sg * a * 0.6, my - a * 0.9); x.lineTo(mx - sg * a * 0.6, my + a * 0.9); }
          else { var sv = q % 2 ? 1 : -1; x.moveTo(mx, my + sv * a * 0.9); x.lineTo(mx - a, my - sv * a * 0.6); x.lineTo(mx + a, my - sv * a * 0.6); }
          x.fill();
        }
        x.fillStyle = '#fff3c4'; ell(x, ts * 0.14, hh * 0.5, ts * 0.035, ts * 0.035, 0); x.fill(); ell(x, ww - ts * 0.14, hh * 0.5, ts * 0.035, ts * 0.035, 0); x.fill();
        x.strokeStyle = '#7a4d0a'; x.lineWidth = lw; rr(x, lw / 2, lw / 2, ww - lw, hh - lw, ts * 0.12); x.stroke();
      }; })(mv.w, mv.ax), mv.w), px, py);
    }
    // 고슴도치
    for (i = 0; i < L.hogs.length; i++) {
      var hg = L.hogs[i], hgx = O.hogX(hg, t), hgx2 = O.hogX(hg, t + 0.05);
      ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.beginPath(); ctx.ellipse(X(hgx), Y(hg.y + 1), ts * 0.34, ts * 0.07, 0, 0, 6.3); ctx.fill();
      ctx.save(); ctx.translate(X(hgx), Y(hg.y + 0.62) + Math.abs(Math.sin(time * 9 + i)) * -ts * 0.05);
      if (hgx2 > hgx) ctx.scale(-1, 1);
      emoji(ctx, '🦔', 0, 0, ts * 0.9); ctx.restore();
    }
    // 도는 막대
    for (i = 0; i < L.rotors.length; i++) {
      var ro = L.rotors[i], an = O.rotAng(ro, t), ex = ro.x + Math.cos(an) * ro.len, ey = ro.y + Math.sin(an) * ro.len, fire = ti === 3;
      var rx0 = X(ro.x), ry0 = Y(ro.y), rx1 = X(ex), ry1 = Y(ey);
      ctx.lineCap = 'round';
      if (fire && !bare) { ctx.strokeStyle = 'rgba(255,140,40,.28)'; ctx.lineWidth = ts * 0.7; ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry1); ctx.stroke(); }
      ctx.strokeStyle = fire ? '#7a1f0a' : '#8a1f4a'; ctx.lineWidth = ts * 0.34 + lw * 2;
      ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry1); ctx.stroke();
      ctx.strokeStyle = fire ? '#ff7a2f' : '#ff5a8a'; ctx.lineWidth = ts * 0.34; ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.strokeStyle = fire ? '#ffd23f' : '#fff'; ctx.lineWidth = ts * 0.34; ctx.setLineDash([ts * 0.22, ts * 0.3]); ctx.lineDashOffset = -ts * 0.3;
      ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(X(ro.x + Math.cos(an) * (ro.len - 0.1)), Y(ro.y + Math.sin(an) * (ro.len - 0.1))); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      // 윤기
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = ts * 0.06; ctx.lineCap = 'round';
      var nx = -Math.sin(an) * ts * 0.09, ny = Math.cos(an) * ts * 0.09;
      ctx.beginPath(); ctx.moveTo(rx0 - nx, ry0 - ny); ctx.lineTo(rx1 - nx, ry1 - ny); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.strokeStyle = '#2f3440'; ctx.lineWidth = lw;
      ctx.fillStyle = '#6b7286'; ctx.beginPath(); ctx.arc(rx0, ry0, ts * 0.27, 0, 6.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d7dbe6'; ctx.beginPath(); ctx.arc(rx0, ry0, ts * 0.11, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(rx0 - ts * 0.09, ry0 - ts * 0.1, ts * 0.06, 0, 6.3); ctx.fill();
    }

    // 주인공
    var pv = o.pv;
    if (pv && pv.show) {
      var cxw = st.x + P.W / 2, gd = st.gd, u = ts * 0.98;
      // 발밑 그림자: 높이 뜰수록 작아진다 (내려설 곳을 알려 준다)
      var feet = gd > 0 ? st.y + P.H : st.y, best = 99, sxw, dist;
      var r0 = gd > 0 ? Math.floor(feet + 0.001) : Math.ceil(feet - 0.001) - 1;
      for (n = 0; n < 2; n++) {
        sxw = Math.floor(st.x + (n ? P.W - 0.12 : 0.12));
        if (sxw < 0 || sxw >= w) continue;
        for (i = 0; i < 9; i++) {
          ty = r0 + gd * i;
          if (ty < 0 || ty >= hgt) break;
          if (O.solid(L, st, sxw, ty) || g[ty * w + sxw] === C.ONEWAY) {
            dist = gd > 0 ? ty - feet : feet - (ty + 1);
            if (dist >= -0.05) { if (dist < best) best = Math.max(0, dist); break; }
          }
        }
      }
      for (i = 0; i < L.movers.length; i++) {
        var m2 = L.movers[i]; O.moverPos(m2, t, mp);
        if (cxw > mp.x && cxw < mp.x + m2.w) { var md = gd > 0 ? mp.y - feet : feet - (mp.y + m2.h); if (md > -0.05 && md < best) best = Math.max(0, md); }
      }
      if (best < 8) {
        var sk = 1 - best / 8;
        ctx.fillStyle = 'rgba(30,20,50,' + (0.1 + 0.22 * sk) + ')';
        ctx.beginPath(); ctx.ellipse(X(cxw), Y(feet + gd * best) , ts * (0.16 + 0.24 * sk) * Math.min(1.3, pv.sx), ts * (0.035 + 0.055 * sk), 0, 0, 6.3); ctx.fill();
      }
      var hs;
      if (o.ghosts && o.ghosts.length) {
        hs = heroSpr(o.skin, u);
        for (i = 0; i < o.ghosts.length; i++) {
          var gh = o.ghosts[i];
          ctx.globalAlpha = gh.a * 0.45;
          ctx.save(); ctx.translate(X(gh.x + P.W / 2), Y(gd > 0 ? gh.y + P.H : gh.y)); ctx.scale(st.face < 0 ? -1 : 1, gd);
          ctx.drawImage(hs, -u * 0.8, -u * 1.5, hs._w, hs._h); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      var bxp = X(cxw), byp = Y(feet), vrel = st.vy * gd;
      // 빠르게 떨어지거나 대시할 때 바람 줄
      var boosting = st.bst > 0.1 && !st.water;
      if (st.dashT > 0 || boosting || (!st.onG && vrel > 17)) {
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1.5, ts * 0.05); ctx.lineCap = 'round';
        ctx.beginPath();
        for (n = 0; n < 5; n++) {
          var lf = hash(n + Math.floor(time * 20) * 7), ll = ts * (0.5 + lf * 0.6);
          if (st.dashT > 0 || boosting) { var ddir = st.dashT > 0 ? st.dashDir : st.bdir, ly = byp - gd * ts * (0.1 + n * 0.2); ctx.moveTo(bxp - ddir * ts * (0.5 + lf * 0.4), ly); ctx.lineTo(bxp - ddir * ts * (0.5 + lf * 0.4) - ddir * ll * (boosting ? 1.4 : 1), ly); }
          else { var lx = bxp + ts * (n - 2) * 0.22; ctx.moveTo(lx, byp - gd * ts * (1.1 + lf * 0.3)); ctx.lineTo(lx, byp - gd * ts * (1.1 + lf * 0.3) - gd * ll); }
        }
        ctx.stroke(); ctx.lineCap = 'butt';
      }
      ctx.save(); ctx.translate(bxp, byp); ctx.scale(pv.sx * (st.face < 0 ? -1 : 1), pv.sy * gd);
      POSE.moving = st.onG && Math.abs(st.vx) > 0.5; POSE.run = Math.sin(time * 22);
      POSE.air = st.onG || st.water ? 0 : vrel < 0 ? -1 : 1; POSE.t = time;
      POSE.blink = (time % 3.2) > 3.05;
      drawHero(ctx, o.skin, u, POSE);
      ctx.restore();
      if (o.hat) { ctx.save(); ctx.translate(bxp, byp); ctx.scale(pv.sx, pv.sy * gd); emoji(ctx, o.hat, (st.face < 0 ? -1 : 1) * u * 0.04, -u * (1.03 + (POSE.moving ? Math.abs(POSE.run) * 0.035 : 0)), ts * 0.5); ctx.restore(); }
      if (st.keys > 0) emoji(ctx, '🔑', bxp + ts * 0.55, byp - gd * ts * 1.15 + Math.sin(time * 4) * ts * 0.04, ts * 0.4);
    }

    // 조각
    for (i = 0; i < parts.length; i++) {
      var p = parts[i], fl = p.life / p.max, al = Math.min(1, fl * 1.7);
      ctx.globalAlpha = al;
      if (p.txt) {
        ctx.font = '800 ' + Math.round(ts * p.s) + 'px system-ui, "Malgun Gothic", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(p.txt, X(p.x), Y(p.y)); ctx.fillStyle = p.color; ctx.fillText(p.txt, X(p.x), Y(p.y));
      } else if (p.ch) emoji(ctx, p.ch, X(p.x), Y(p.y), ts * p.s);
      else if (p.k === 1) {       // 색종이
        var cs = ts * p.s * 0.5, flip = Math.cos(p.r + p.life * 9);
        ctx.fillStyle = p.color; ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(p.r + p.life * 4); ctx.fillRect(-cs / 2, -cs * 0.3 * flip, cs, cs * 0.6 * flip); ctx.restore();
      } else if (p.k === 2) twinkle(ctx, X(p.x), Y(p.y), ts * p.s * (0.25 + 0.5 * Math.sin(Math.min(1, fl) * Math.PI)), p.color);
      else {                      // 먼지 구름: 커지면서 옅어진다
        ctx.globalAlpha = Math.min(1, fl * 1.3) * 0.85;
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), ts * p.s * (0.16 + 0.22 * (1 - Math.min(1, fl))), 0, 6.3); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 물 (앞에 덮는다). 이어진 칸은 한 번에 칠해서 칸 사이 줄이 겹쳐 보이지 않게 한다
    var wfill = 'rgba(70,160,255,.42)';
    for (ty = ty0; ty <= ty1; ty++) {
      for (tx = tx0; tx <= tx1; tx++) {
        k = ty * w + tx;
        if (!L.wet[k]) continue;
        var topW = ty === 0 || !L.wet[k - w], ex2 = tx;
        while (ex2 + 1 <= tx1 && L.wet[k + ex2 + 1 - tx] && (ty === 0 || !L.wet[k + ex2 + 1 - tx - w]) === topW) ex2++;
        var rx0 = X(tx), rx1 = X(ex2 + 1), ry0 = Y(ty), ry1 = Y(ty + 1), q2;
        if (topW) {
          for (var pass = 0; pass < 2; pass++) {
            ctx.beginPath();
            for (q2 = tx; q2 <= ex2; q2++) {
              var qx = X(q2), qx1 = X(q2 + 1), a0 = ts * (0.13 + 0.04 * Math.sin(time * 2.5 + q2)), a2 = ts * (0.13 + 0.04 * Math.sin(time * 2.5 + q2 + 1)), am = ts * (0.13 + 0.04 * Math.sin(time * 2.5 + q2 + 0.5));
              if (q2 === tx) ctx.moveTo(qx, ry0 + a0);
              ctx.quadraticCurveTo((qx + qx1) / 2, ry0 + am * 2 - (a0 + a2) / 2, qx1, ry0 + a2);
            }
            if (pass) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(2, ts * 0.06); ctx.stroke(); }
            else { ctx.lineTo(rx1, ry1); ctx.lineTo(rx0, ry1); ctx.closePath(); ctx.fillStyle = wfill; ctx.fill(); }
          }
        } else {
          ctx.fillStyle = wfill; ctx.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
          for (q2 = tx; q2 <= ex2; q2++) {
            var kq = ty * w + q2;
            if (hash(kq + 6) > 0.6) {     // 올라가는 공기 방울
              var wb = (time * 0.5 + hash(kq)) % 1, bpx = X(q2);
              ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 * Math.sin(wb * Math.PI)) + ')'; ctx.lineWidth = Math.max(1, ts * 0.035);
              ctx.beginPath(); ctx.arc(bpx + ts * (0.3 + hash(kq + 8) * 0.4) + Math.sin(time * 3 + kq) * ts * 0.05, ry0 + ts * (1 - wb), ts * 0.06, 0, 6.3); ctx.stroke();
            }
          }
        }
        tx = ex2;
      }
    }
  };

  // 편집기·가게에서 쓰는 한 칸짜리 그림
  R.icon = function (ch, px) {
    var c = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = Math.round(px * d);
    c.style.width = c.style.height = px + 'px';
    var x = c.getContext('2d');
    x.scale(d, d);
    var old = dpr; R.setDpr(d);
    if (ch === '.') { x.strokeStyle = '#c8c2d6'; x.setLineDash([3, 3]); x.strokeRect(4, 4, px - 8, px - 8); }
    else if (ch === 'S') emoji(x, '🚩', px / 2, px / 2, px * 0.7);
    else if (ch === '-' || ch === '|') {
      x.fillStyle = '#9aa3b5';
      for (var i = 0; i < 3; i++) { x.beginPath(); x.arc(ch === '-' ? px * (0.2 + i * 0.3) : px / 2, ch === '|' ? px * (0.2 + i * 0.3) : px / 2, px * 0.07, 0, 6.3); x.fill(); }
    } else {
      var map = ch === 'R' || ch === 'r' ? ['...', '.' + ch + '.', '...'] : [ch];
      var L = O.parse({ map: map, theme: 0 }), st = O.newState(L);
      var sc = map.length === 3 ? px / 3 : px;
      x.save(); x.beginPath(); x.rect(0, 0, px, px); x.clip();
      var keep = R.THEMES[0].sky; R.THEMES[0].sky = ['#ffffff', '#ffffff'];
      gradCache = {};
      var saveParts = parts.splice(0, parts.length);
      x.globalAlpha = 1;
      R.draw(x, px, px, L, st, { x: 0, y: 0 }, { ts: sc, time: 0.4, owned: 0, pv: null, bare: true });
      Array.prototype.push.apply(parts, saveParts);
      R.THEMES[0].sky = keep; gradCache = {};
      x.restore();
    }
    R.setDpr(old);
    return c;
  };

  // 스테이지 카드에 넣는 작은 미리보기 (출발 지점 둘레)
  R.thumb = function (def, cw, chh) {
    var d = Math.min(window.devicePixelRatio || 1, 2), c = cv(cw, chh, d), x = c._x, old = dpr;
    R.setDpr(d);
    var L = O.parse(def), st = O.newState(L), ts = Math.max(6, chh / 4.4);
    var vw = cw / ts, vh = chh / ts;
    var cx = Math.max(0, Math.min(L.w - vw, st.x - vw * 0.3)), cy = Math.max(0, Math.min(L.h - vh, st.y + P.H - vh * 0.72));
    var saveParts = parts.splice(0, parts.length);
    R.draw(x, cw, chh, L, st, { x: cx, y: cy }, { ts: ts, time: 0.4, owned: 0, skin: (JC.save && JC.save.use.skin) || '🐰', hat: '', pv: { sx: 1, sy: 1, show: true }, thumb: true });
    Array.prototype.push.apply(parts, saveParts);
    R.setDpr(old);
    return c;
  };
})();
