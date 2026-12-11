// 블록 세상 — 블록과 물건 그림을 점으로 직접 그린다 (16×16 칸, 한 칸 2픽셀. 잔무늬는 1픽셀).
// 블록마다 그림을 NV 가지 만들어 두고, 그리는 쪽에서 자리마다 골라 쓴다 (넓은 땅이 바둑판처럼 보이지 않게).
(function () {
  var BW = window.BW, B = BW.blocks, IT = BW.items;
  var S = 32, P = 2, NV = 4;
  var A = (BW.art = { S: S, NV: NV });

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w || S; c.height = h || S; return c; }
  function rnd(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var g, r, V = 0;
  function px(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x * P, y * P, w * P, h * P); }
  function p1(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }       // 1픽셀 단위
  function ri(a, b) { return a + ((r() * (b - a + 1)) | 0); }
  function pick(a) { return a[(r() * a.length) | 0]; }
  // 밝게(+) 어둡게(-)
  function tone(hex, k) {
    var n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255], t = k > 0 ? 255 : 0, a = Math.abs(k);
    return 'rgb(' + c.map(function (v) { return Math.round(v + (t - v) * a); }).join(',') + ')';
  }
  function speck(base, cols, dens, y0, y1) {
    y0 = y0 || 0; y1 = y1 || 16;
    px(0, y0, 16, y1 - y0, base);
    for (var y = y0; y < y1; y++) for (var x = 0; x < 16; x++) if (r() < dens) px(x, y, 1, 1, cols[(r() * cols.length) | 0]);
  }
  function blobs(cols, n, wm, hm) { for (var i = 0; i < n; i++) px(ri(0, 14), ri(0, 14), ri(1, wm), ri(1, hm), pick(cols)); }
  // 칠해진 곳에만 잔 알갱이를 뿌려 붓질한 느낌을 낸다
  function grain(n, a) {
    g.globalCompositeOperation = 'source-atop';
    for (var i = 0; i < n; i++) p1((r() * S) | 0, (r() * S) | 0, 1, 1, r() < 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')');
    g.globalCompositeOperation = 'source-over';
  }
  // 그림 둘레에 짙은 테두리 한 줄
  function outline(c, rgb) {
    var x = c.getContext('2d'), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), i, X, Y;
    function a(X, Y) { return X < 0 || Y < 0 || X >= w || Y >= h ? 0 : src[(Y * w + X) * 4 + 3]; }
    for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) {
      i = (Y * w + X) * 4;
      if (src[i + 3] < 40 && (a(X - 1, Y) > 90 || a(X + 1, Y) > 90 || a(X, Y - 1) > 90 || a(X, Y + 1) > 90)) { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 235; }
    }
    x.putImageData(im, 0, 0);
  }
  var LINE = [58, 36, 20];

  // ── 땅 ─────────────────────────────────────────────
  function dirt(skipTop) {
    speck('#8a5a3a', ['#7d5033', '#96643f', '#7a4c30'], 0.35);
    blobs(['#74472b', '#9b6a46', '#80512f'], 6, 3, 2);
    var n = V === 1 ? 2 : (V === 3 ? 1 : 0), i, x, y;
    for (i = 0; i < n; i++) {                                   // 자갈 (몇몇 칸에만)
      x = ri(1, 13); y = ri(skipTop ? 7 : 2, 13);
      px(x, y + 1, 2, 1, '#633e25'); px(x, y, 2, 1, pick(['#a58a70', '#9c8672', '#ae9478'])); p1(x * 2, y * 2, 1, 1, '#c8b49a');
    }
    if (r() < 0.5) { x = ri(2, 12); y = ri(8, 12); px(x, y, 1, 2, '#6a4024'); px(x + 1, y + 2, 1, 1, '#6a4024'); }   // 잔뿌리
    grain(60, 0.06);
  }
  function grass() {
    dirt(true);
    var x, d, fl = V === 1 || V === 3;
    for (x = 0; x < 16; x++) {
      d = 3 + (r() < 0.4 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
      px(x, 0, 1, d, '#4cae4c'); px(x, d - 1, 1, 1, '#3a8f3c'); px(x, d, 1, 1, '#6a4126');
      px(x, 0, 1, 1, r() < 0.6 ? '#8ada74' : '#6fca62');
      if (r() < 0.45) px(x, 1, 1, 1, '#62c25c');
      if (r() < 0.3) p1(x * 2 + ri(0, 1), 2, 1, 3, '#7ed56f');     // 풀잎
      if (r() < 0.2) p1(x * 2 + ri(0, 1), 4, 1, 2, '#2f7f33');
    }
    if (fl) for (x = 0; x < (V === 3 ? 2 : 1); x++) {             // 작은 들꽃
      var X = ri(3, 28), c = pick(['#ffffff', '#ffe9a0', '#ffc4dc']);
      p1(X - 1, 2, 3, 1, c); p1(X, 1, 1, 3, c); p1(X, 2, 1, 1, '#ffb52e');
    }
    grain(40, 0.05);
  }
  function stone() {
    speck('#8b8f98', ['#80848d', '#959aa3', '#868a93'], 0.3);
    blobs(['#9aa0a9', '#7c8089', '#a2a7b0', '#777b84'], 6, 4, 2);
    var n = ri(1, 2), i, j, x, y, len;
    for (i = 0; i < n; i++) {                                   // 금 간 자리
      x = ri(2, 12); y = ri(1, 9); len = ri(3, 6);
      for (j = 0; j < len; j++) {
        px(x, y, 1, 1, '#5d616a'); p1(x * 2 + 2, y * 2 + 1, 1, 1, '#b4b9c2');
        if (r() < 0.6) y++; if (r() < 0.6) x += r() < 0.5 ? -1 : 1;
        if (x < 0 || x > 15 || y > 15) break;
      }
    }
    grain(70, 0.05);
  }
  function sand() {
    speck('#e8d08a', ['#dfc478', '#f0dc9c', '#e3ca80'], 0.3);
    var ph = r() * 6, k, x, y;
    for (k = 0; k < 3; k++) for (x = 0; x < 16; x++) {            // 바람결
      y = 3 + k * 5 + Math.round(Math.sin((x + ph + k * 2) * 0.8));
      if (r() < 0.75) px(x, y, 1, 1, '#d0b262'); if (r() < 0.5) px(x, y - 1, 1, 1, '#f8eab8');
    }
    if (r() < 0.5) { x = ri(2, 12); y = ri(2, 13); px(x, y, 2, 1, '#fbe9dc'); p1(x * 2 + 1, y * 2 + 2, 2, 1, '#c8a488'); }   // 조개 조각
    for (k = 0; k < 5; k++) p1(ri(0, 31), ri(0, 31), 1, 1, '#b89648');
    grain(50, 0.05);
  }
  function waterFrame(f) {
    var y, c = ['#58a2f0', '#4f98ea', '#468ee4', '#3e84de', '#387cd8', '#3274d0', '#2e6cc8', '#2a66c0'];
    g.globalAlpha = 0.62;
    for (y = 0; y < 16; y++) px(0, y, 16, 1, c[y >> 1]);
    g.globalAlpha = 0.75;
    function streak(x, y, w, col) { x = ((x % 16) + 16) % 16; px(x, y, w, 1, col); if (x + w > 16) px(x - 16, y, w, 1, col); }
    streak(2 + f * 2, 4, 4, '#9fd0ff'); streak(3 + f * 2, 5, 2, '#7ab8f8');
    streak(10 - f * 2, 10, 5, '#8cc4fa'); streak(12 - f * 2, 11, 2, '#6aaaf0');
    streak(7 + f * 4, 14, 2, '#7ab8f8');
    g.globalAlpha = 1;
    p1(((6 + f * 4) % 32), 8, 1, 1, '#ffffff'); p1(((22 - f * 4 + 32) % 32), 20, 1, 1, '#e8f6ff');
  }
  function trunk() {
    px(3, 0, 10, 16, '#7a5230'); px(3, 0, 2, 16, '#5f3f22'); px(11, 0, 2, 16, '#93683f'); px(12, 0, 1, 16, '#a2764a');
    var i, x, y, l;
    for (i = 0; i < 7; i++) { x = ri(5, 10); y = ri(0, 13); l = ri(2, 5); px(x, y, 1, Math.min(l, 16 - y), i % 3 ? '#5a3a1f' : '#8c6238'); }
    if (V === 2) { px(6, 6, 3, 3, '#553519'); px(7, 7, 1, 1, '#93683f'); }                 // 옹이
    if (V === 3) { px(2, 9, 1, 2, '#7a5230'); px(1, 9, 1, 1, '#4cae4c'); }                  // 곁가지 싹
    grain(40, 0.06);
  }
  // 잎 색 묶음: 바탕, 잔점 3, 그늘, 뭉치, 밝은 면, 반짝, 깊은 그늘
  var LEAFC = {
    green: ['#2f8a36', ['#267a2e', '#22702a', '#35933b'], '#1d6325', '#46a548', '#6cc55e', '#a8e88c', '#174d1e'],
    pink: ['#f08cb8', ['#e67eac', '#f49ac2', '#ea84b2'], '#c85a8c', '#f8aacc', '#ffc8e0', '#fff2f8', '#b04c7c'],
    orange: ['#e0702a', ['#d86424', '#e87e34', '#d0601e'], '#a8401a', '#f08a3a', '#ffb060', '#ffe0a0', '#8a3214'],
    red: ['#d0402e', ['#c43828', '#da4c38', '#c03024'], '#962218', '#e85a42', '#ff8a6a', '#ffd0b8', '#7a1a12'],
    gold: ['#e8a828', ['#dc9c20', '#f0b434', '#d8961c'], '#b07010', '#f4c040', '#ffdc70', '#fff4c0', '#8a5a0a']
  };
  function leaves(snowy, pc) {
    var L = LEAFC[pc || 'green'];
    speck(L[0], L[1], 0.35);
    var i, x, y;
    for (i = 0; i < 10; i++) {                                  // 잎 뭉치: 왼쪽 위가 밝고 아래가 어둡다
      x = ri(0, 14); y = ri(0, 13);
      px(x, y + 2, 2, 1, L[2]); px(x, y, 2, 2, L[3]); px(x, y, 1, 1, L[4]); p1(x * 2, y * 2, 1, 1, L[5]);
    }
    for (i = 0; i < 4; i++) px(ri(0, 15), ri(0, 15), 1, 1, L[6]);
    if (pc === 'pink') for (i = 0; i < 3; i++) { x = ri(1, 13); y = ri(1, 13); px(x, y, 1, 1, '#ffffff'); p1(x * 2 + 2, y * 2, 1, 1, '#ffffff'); p1(x * 2 + 1, y * 2 + 2, 1, 1, '#ffd84a'); }   // 작은 꽃
    if (pc && pc !== 'pink') for (i = 0; i < 2; i++) { x = ri(1, 13); y = ri(1, 13); p1(x * 2 + 1, y * 2, 1, 4, L[2]); p1(x * 2, y * 2 + 1, 3, 1, L[2]); }   // 잎맥
    if (snowy) {
      for (x = 0; x < 16; x++) {
        y = 3 + (r() < 0.5 ? 1 : 0) + (r() < 0.2 ? 1 : 0);
        px(x, 0, 1, y, '#f6faff'); px(x, y - 1, 1, 1, '#cfdcf0'); if (r() < 0.3) px(x, 1, 1, 1, '#e6eefa');
      }
      for (i = 0; i < 3; i++) px(ri(1, 14), ri(7, 14), 1, 1, '#eef4fc');
      p1(ri(4, 26), 2, 1, 1, '#ffffff');
    }
    grain(40, 0.05);
  }
  function snow() {
    speck('#f2f6fd', ['#e6edf9', '#ffffff', '#ecf2fb'], 0.3);
    blobs(['#dbe6f6', '#e2ebf8'], 4, 4, 1);
    px(0, 0, 16, 1, '#ffffff');
    for (var i = 0; i < 3; i++) { var X = ri(3, 28), Y = ri(4, 28); p1(X - 1, Y, 3, 1, '#ffffff'); p1(X, Y - 1, 1, 3, '#ffffff'); p1(X + 2, Y + 2, 1, 1, '#b8cdee'); }
  }
  function ice() {
    var y, i;
    g.globalAlpha = 0.86;
    for (y = 0; y < 16; y++) px(0, y, 16, 1, y < 5 ? '#b8e0f6' : (y < 11 ? '#a6d4ef' : '#93c8e8'));
    g.globalAlpha = 1;
    for (i = 0; i < 4; i++) { px(2 + i, 6 - i, 1, 1, '#f0fbff'); px(3 + i, 6 - i, 1, 1, '#d4eefc'); }
    for (i = 0; i < 3; i++) px(10 + i, 12 - i, 1, 1, '#e2f5ff');
    var x = ri(6, 11); y = ri(2, 6);
    for (i = 0; i < 5; i++) { p1(x * 2 + i, y * 2 + i * 2, 1, 2, '#7fb6d8'); }
    px(0, 15, 16, 1, '#7fbbe0'); px(0, 0, 16, 1, '#d8f0fc'); p1(ri(4, 26), ri(16, 28), 1, 1, '#ffffff');
  }
  function cactus() {
    px(3, 0, 10, 16, '#3f9d4a'); px(3, 0, 2, 16, '#2c7a36'); px(11, 0, 2, 16, '#5cc068'); px(12, 0, 1, 16, '#72d07c');
    px(6, 0, 1, 16, '#348a40'); px(9, 0, 1, 16, '#4bae56');
    for (var y = 1; y < 16; y += 4) { p1(13, y * 2, 1, 2, '#f6ffd4'); p1(12, y * 2 + 1, 3, 1, '#f6ffd4'); p1(21, y * 2 + 4, 1, 2, '#f6ffd4'); p1(20, y * 2 + 5, 3, 1, '#f6ffd4'); }
    if (V === 1) { px(12, 5, 2, 2, '#ff7ab0'); p1(25, 11, 1, 1, '#ffe14a'); px(13, 4, 1, 1, '#ffa8cc'); }   // 선인장 꽃
  }
  var ORE = { coal: ['#24252c', '#555865', '#0e0f13'], iron: ['#d9a066', '#f8dab4', '#935f33'], gold: ['#ffcf33', '#fff8c4', '#b07c0c'], gem: ['#3fdccb', '#e6fffc', '#15877a'] };
  function ore(kind) {
    stone();
    var c = ORE[kind], cells = [[3, 3], [10, 3], [4, 10], [11, 10], [7, 7]], n = ri(3, 4), i, x, y, s = ri(0, 4);
    for (i = 0; i < n; i++) {
      x = cells[(i + s) % 5][0] + ri(-1, 1); y = cells[(i + s) % 5][1] + ri(-1, 1);
      if (kind === 'gem') {                                    // 마름모 보석
        px(x, y + 1, 3, 2, c[2]); px(x + 1, y + 3, 1, 1, c[2]);
        px(x + 1, y - 1, 1, 1, c[0]); px(x, y, 3, 2, c[0]); px(x + 1, y + 2, 1, 1, c[0]);
        px(x, y, 1, 1, c[1]); px(x + 1, y - 1, 1, 1, c[1]); p1(x * 2 + 2, y * 2 + 1, 1, 1, '#ffffff');
      } else {
        px(x, y + 1, 3, 2, c[2]); px(x - 1 + ri(0, 1), y + 1, 1, 1, c[2]);
        px(x, y, 3, 2, c[0]); px(x + ri(0, 1), y - 1, 2, 1, c[0]); px(x + 3 - ri(0, 1) * 4, y + ri(0, 1), 1, 1, c[0]);
        px(x, y, 1, 1, c[1]); p1(x * 2 + 2, y * 2 - 1, 1, 1, c[1]);
        if (kind !== 'coal') p1(x * 2 + 1, y * 2 + 1, 1, 1, '#ffffff');
      }
    }
  }
  function bedrock() {
    speck('#3a3a44', ['#2e2e37', '#464652', '#33333c'], 0.45);
    blobs(['#26262e', '#50505c', '#1e1e25'], 9, 3, 2);
    for (var i = 0; i < 4; i++) { var x = ri(0, 14), y = ri(0, 14); px(x, y, 2, 1, '#5c5c69'); px(x, y + 1, 2, 1, '#1a1a20'); }
  }

  // ── 나무·돌 가공 ────────────────────────────────────
  function log() {
    px(0, 0, 16, 16, '#7a5230');
    var i;
    for (i = 0; i < 10; i++) { var s = ri(0, 3), q = ri(0, 14); if (s === 0) px(q, 0, 2, 1, '#5a3a1f'); else if (s === 1) px(q, 15, 2, 1, '#5a3a1f'); else if (s === 2) px(0, q, 1, 2, '#5a3a1f'); else px(15, q, 1, 2, '#93683f'); }
    px(1, 1, 14, 14, '#6a4526'); px(2, 2, 12, 12, '#d6a96c');
    px(3, 3, 10, 10, '#b98a4c'); px(4, 4, 8, 8, '#d0a062'); px(5, 5, 6, 6, '#b98a4c'); px(6, 6, 4, 4, '#cc9c5e'); px(7, 7, 2, 2, '#946634');
    px(2, 2, 1, 1, '#6a4526'); px(13, 2, 1, 1, '#6a4526'); px(2, 13, 1, 1, '#6a4526'); px(13, 13, 1, 1, '#6a4526');
    px(2, 2, 12, 1, '#e6be84'); px(2, 2, 1, 1, '#6a4526'); px(13, 2, 1, 1, '#6a4526');
    var x = ri(9, 11); for (i = 0; i < 4; i++) p1(x * 2 + i, 16 - i * 2 + ri(0, 1), 1, 2, '#946634');     // 갈라진 금
    grain(60, 0.05);
  }
  function plank() {
    var y, i, c;
    for (y = 0; y < 16; y += 4) {
      c = pick(['#c89858', '#cfa062', '#c19050', '#c69656']);
      px(0, y, 16, 3, c); px(0, y, 16, 1, tone(c, 0.2)); px(0, y + 3, 16, 1, '#8f6436');
      for (i = 0; i < 3; i++) p1(ri(0, 22), y * 2 + ri(2, 5), ri(4, 10), 1, tone(c, -0.14));       // 나뭇결
      var e = ri(2, 13); px(e, y, 1, 3, '#8f6436'); p1(e * 2 - 2, y * 2 + 2, 1, 1, '#6e4a26'); p1(e * 2 + 3, y * 2 + 2, 1, 1, '#6e4a26');
    }
    grain(40, 0.05);
  }
  function bricks(base, v) {
    var line = tone(base, -0.36), y, x, off, c;
    px(0, 0, 16, 16, line);
    for (y = 0; y < 16; y += 4) {
      off = (y / 4) % 2 ? -4 : 0;
      for (x = off; x < 16; x += 8) {
        c = tone(base, (r() - 0.5) * (v || 0.22));
        px(x + 1, y, 7, 3, c); px(x + 1, y, 7, 1, tone(base, 0.24)); px(x + 1, y + 2, 7, 1, tone(base, -0.14));
        if (r() < 0.5) p1((x + ri(2, 6)) * 2, y * 2 + ri(2, 3), ri(1, 3), 1, tone(base, -0.26));     // 이 빠진 자리
        if (r() < 0.3) p1((x + ri(2, 6)) * 2, y * 2 + 3, 2, 1, tone(base, 0.34));
      }
    }
    grain(50, 0.05);
  }
  function metal(base, hi, lo, gem) {
    px(0, 0, 16, 16, base); px(0, 0, 16, 1, hi); px(0, 0, 1, 16, hi); px(0, 15, 16, 1, lo); px(15, 0, 1, 16, lo);
    px(3, 3, 10, 10, tone(base, -0.07)); px(3, 3, 10, 1, lo); px(3, 3, 1, 10, lo); px(3, 12, 10, 1, hi); px(12, 3, 1, 10, hi);
    var i;
    if (gem) {                                                  // 보석 깎인 면
      for (i = 0; i < 8; i++) { px(4 + i, 11 - i, 1, 1, hi); if (i < 6) px(5 + i, 11 - i, 1, 1, tone(base, 0.3)); }
      px(4, 4, 3, 1, hi); px(4, 4, 1, 3, hi); px(9, 9, 3, 3, tone(base, -0.2)); p1(11, 9, 2, 2, '#ffffff');
    } else {
      for (i = 0; i < 5; i++) { px(5 + i, 9 - i, 1, 1, hi); px(7 + i, 10 - i, 1, 1, tone(base, 0.25)); }
      p1(3, 3, 2, 2, lo); p1(27, 3, 2, 2, lo); p1(3, 27, 2, 2, lo); p1(27, 27, 2, 2, lo);           // 못
      p1(3, 3, 1, 1, hi); p1(27, 3, 1, 1, hi); p1(3, 27, 1, 1, hi); p1(27, 27, 1, 1, hi);
    }
    grain(30, 0.05);
  }
  function flower(col) {
    var d = V % 3, hi = tone(col, 0.35), lo = tone(col, -0.25);
    p1(15, 18 + d * 2, 2, 14 - d * 2, '#3c9a3c'); p1(15, 18 + d * 2, 1, 14 - d * 2, '#57b857');
    px(5, 12, 2, 1, '#3c9a3c'); px(4, 11, 2, 1, '#57b857'); px(9, 11 + (V & 1), 2, 1, '#3c9a3c'); px(10, 10 + (V & 1), 2, 1, '#57b857');
    var y = 3 + d;
    px(7, y, 2, 2, col); px(7, y + 4, 2, 2, col); px(5, y + 2, 2, 2, col); px(9, y + 2, 2, 2, col);
    px(6, y + 1, 1, 1, lo); px(9, y + 1, 1, 1, lo); px(6, y + 4, 1, 1, lo); px(9, y + 4, 1, 1, lo);
    px(7, y, 2, 1, hi); px(5, y + 2, 1, 1, hi); p1(14, y * 2, 1, 1, '#ffffff');
    px(7, y + 2, 2, 2, '#ffe98a'); p1(15, y * 2 + 5, 2, 2, '#e8a420');
  }
  function bushBody() {
    var rows = [[5, 10], [3, 12], [2, 13], [2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [2, 13], [3, 12]], i, x, y;
    for (i = 0; i < rows.length; i++) px(rows[i][0], 5 + i, rows[i][1] - rows[i][0] + 1, 1, '#2f8a36');
    px(3, 14, 10, 2, '#22702a'); px(2, 13, 12, 1, '#267a2e');
    for (i = 0; i < 7; i++) { x = ri(3, 11); y = ri(6, 11); px(x, y, 2, 2, '#46a548'); px(x, y, 1, 1, '#6cc55e'); }
    px(5, 5, 3, 1, '#6cc55e'); px(3, 7, 1, 2, '#57b857'); p1(11, 11, 1, 1, '#b4ee98');
  }
  function berryDot(x, y) { px(x, y, 2, 2, '#e23a4a'); px(x, y + 2, 2, 1, '#1d6325'); p1(x * 2 + 3, y * 2 + 3, 1, 1, '#9c1f30'); p1(x * 2, y * 2, 1, 1, '#ffc4cc'); }


  // ── 새 땅 블록 ──────────────────────────────────────
  function moss() {
    dirt(true);
    var x, d;
    for (x = 0; x < 16; x++) {
      d = 3 + (r() < 0.45 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
      px(x, 0, 1, d, '#5aa88a'); px(x, d - 1, 1, 1, '#3e8670'); px(x, d, 1, 1, '#4a3424');
      px(x, 0, 1, 1, r() < 0.5 ? '#8ad4b0' : '#74c4a0');
      if (r() < 0.3) px(x, 1, 1, 1, '#9c7ad8');                   // 보랏빛 이끼 알갱이
      if (r() < 0.25) p1(x * 2 + ri(0, 1), ri(5, 9), 1, 2, '#3e8670');
    }
    for (x = 0; x < 3; x++) { var X = ri(2, 28); p1(X, 1, 2, 2, '#d8f0ff'); p1(X, 1, 1, 1, '#ffffff'); }   // 이슬
    grain(40, 0.05);
  }
  function mushStem() {
    px(5, 0, 6, 16, '#f2e6cc'); px(5, 0, 1, 16, '#d6c4a0'); px(10, 0, 1, 16, '#fff8e8');
    var y; for (y = 2; y < 16; y += 5) { px(5, y, 6, 1, '#e0cfac'); p1(12, y * 2 + 2, 6, 1, '#fffaf0'); }
    if (V & 1) { px(4, 9, 1, 3, '#f2e6cc'); px(3, 10, 1, 1, '#d6c4a0'); }
    p1(14, ri(4, 24), 1, 3, '#c8b48c');
  }
  function mushCap(base, hi, lo, dot) {
    px(0, 0, 16, 16, base);
    px(0, 0, 16, 2, hi); px(0, 13, 16, 3, lo); px(0, 12, 16, 1, tone(base, -0.12));
    var spots = [[2, 3], [9, 2], [5, 7], [12, 8], [1, 10], [8, 11]], i, q;
    for (i = 0; i < spots.length; i++) {
      if ((i + V) % 4 === 3) continue;
      q = spots[i]; px(q[0], q[1], 3, 2, dot); px(q[0] + 1, q[1] - 1, 1, 1, dot); px(q[0] + 2, q[1] + 1, 1, 1, tone(dot, -0.15));
      p1(q[0] * 2, q[1] * 2, 1, 1, '#ffffff');
    }
    for (i = 0; i < 16; i += 3) p1(i * 2 + 1, 30, 2, 2, tone(lo, -0.2));   // 갓 아래 주름
    grain(30, 0.05);
  }
  function glowshroom() {
    var caps = [[3, 9, 4], [8, 6, 5], [11, 10, 3]], i, c;
    for (i = 0; i < caps.length; i++) {
      c = caps[i]; if (V === 2 && i === 2) continue;
      px(c[0] + (c[2] >> 1) - 0 , c[1] + 2, 1, 16 - c[1] - 2, '#e8f4ff');
      px(c[0], c[1], c[2], 2, '#4ae0e0'); px(c[0] + 1, c[1] - 1, c[2] - 2, 1, '#4ae0e0'); px(c[0], c[1] + 1, c[2], 1, '#2ab0c0');
      px(c[0] + 1, c[1] - 1, 1, 1, '#c8ffff'); p1(c[0] * 2 + 2, c[1] * 2, 1, 1, '#ffffff');
    }
    px(2, 15, 12, 1, '#3e8670');
  }
  function palmTrunk() {
    px(5, 0, 6, 16, '#b08050'); px(5, 0, 1, 16, '#8a6038'); px(10, 0, 1, 16, '#d0a070');
    for (var y = 1; y < 16; y += 3) { px(4, y, 8, 1, '#8a6038'); px(5, y + 1, 6, 1, '#c89868'); p1(20, y * 2, 2, 1, '#e4b888'); }
  }
  function palmLeaf() {
    // 가운데에서 사방으로 뻗어 늘어지는 뾰족한 잎 (어느 쪽에 붙어도 어울리게)
    var tips = [[0, 9], [3, 24], [11, 31], [21, 31], [29, 24], [32, 9], [25, 1], [7, 1]], cx = 16 + (V & 1 ? 1 : -1), cy = 11 + (V >> 1), i, j, tx, ty, x, y, w;
    for (i = 0; i < tips.length; i++) {
      if ((i + V) % 5 === 4) continue;
      tx = tips[i][0]; ty = tips[i][1];
      for (j = 0; j <= 16; j++) {
        var q = j / 16; x = cx + (tx - cx) * q; y = cy + (ty - cy) * q + Math.sin(Math.PI * q) * 4; w = Math.max(1, Math.round(4.5 * (1 - q) + 1));
        p1(Math.round(x - w / 2), Math.round(y - w / 2) + 1, w, w, '#1f7030');
        p1(Math.round(x - w / 2), Math.round(y - w / 2), w, w, j % 4 === 1 ? '#5cc85a' : '#3fae4a');
        if (j % 3 === 0 && j > 2) p1(Math.round(x), Math.round(y - w / 2), 1, 1, '#9ae88a');
      }
    }
    p1(cx - 3, cy - 2, 6, 5, '#2a8a3a'); p1(cx - 2, cy - 2, 3, 1, '#7ad86a');
    if (V === 3) { p1(cx - 4, cy + 3, 4, 4, '#8a5a2a'); p1(cx + 1, cy + 4, 4, 4, '#7a4a20'); p1(cx - 3, cy + 3, 1, 1, '#c89a60'); }   // 야자 열매
  }
  var CORAL = [['#ff7aa8', '#ffc0d8', '#d04a7a'], ['#ff9a4a', '#ffd0a0', '#d06a20'], ['#b07aff', '#e0c8ff', '#7a48d0'], ['#ffd84a', '#fff4b0', '#c8a020']];
  function coral() {
    var c = CORAL[V], i, b;
    px(7, 6, 2, 10, c[0]); px(7, 6, 1, 10, c[1]);
    px(3, 9, 5, 2, c[0]); px(3, 4, 2, 6, c[0]); px(3, 4, 1, 6, c[1]);
    px(9, 8, 4, 2, c[0]); px(11, 3, 2, 6, c[0]); px(12, 3, 1, 6, c[2]);
    px(7, 3, 2, 3, c[0]); px(7, 3, 1, 1, c[1]);
    for (i = 0; i < 4; i++) { b = [[3, 3], [11, 2], [7, 2], [5, 12]][i]; px(b[0], b[1], 2, 1, c[1]); }
    px(8, 11, 1, 1, c[2]); px(4, 9, 1, 1, c[2]); p1(6, 10, 1, 1, '#ffffff');
  }
  function pumpkin() {
    px(2, 6, 12, 9, '#f08a24'); px(1, 8, 14, 5, '#f08a24'); px(3, 5, 10, 1, '#f08a24'); px(3, 15, 10, 1, '#c8661a');
    px(5, 6, 1, 9, '#d0701a'); px(10, 6, 1, 9, '#d0701a'); px(7, 5, 2, 10, '#ffa040');
    px(2, 7, 2, 3, '#ffb060'); px(12, 11, 2, 3, '#c8661a'); p1(16, 12, 2, 2, '#ffe0a0');
    px(7, 2, 2, 4, '#5a7a2a'); px(8, 1, 2, 1, '#4a6a20'); px(9, 3, 3, 1, '#62b04a'); px(11, 2, 1, 1, '#62b04a');
  }
  function crystal() {
    var c = V & 1 ? ['#b48cff', '#efe2ff', '#7a50d8'] : ['#6ae0ff', '#e2fbff', '#2aa0d0'];
    px(6, 4, 3, 12, c[0]); px(7, 2, 1, 2, c[0]); px(6, 4, 1, 12, c[1]); px(8, 5, 1, 11, c[2]);
    px(3, 9, 2, 7, c[0]); px(3, 8, 1, 1, c[0]); px(3, 9, 1, 7, c[1]);
    px(10, 7, 3, 9, c[0]); px(11, 6, 1, 1, c[0]); px(12, 8, 1, 8, c[2]); px(10, 7, 1, 9, c[1]);
    px(2, 15, 12, 1, '#5d616a'); p1(13, 8, 1, 3, '#ffffff'); p1(21, 16, 1, 2, '#ffffff');
  }
  function fence() {
    [2, 11].forEach(function (x) { px(x, 2, 3, 14, '#b8864a'); px(x, 2, 1, 14, '#d8a868'); px(x + 2, 2, 1, 14, '#8a5c30'); px(x + 1, 1, 1, 1, '#b8864a'); });
    [5, 11].forEach(function (y) { px(0, y, 16, 2, '#c8965a'); px(0, y, 16, 1, '#e0b47a'); px(0, y + 2, 16, 1, '#7a5028'); });
    p1(7, 24, 1, 1, '#5f3d1c'); p1(25, 24, 1, 1, '#5f3d1c');
  }
  function flowerpot() {
    px(4, 10, 8, 5, '#d06a3a'); px(3, 9, 10, 2, '#e8844a'); px(3, 9, 10, 1, '#ffa870'); px(5, 15, 6, 1, '#a04a24'); px(10, 11, 1, 4, '#a85028');
    px(5, 11, 1, 3, '#f09a64');
    px(7, 4, 2, 5, '#3c9a3c'); px(5, 6, 2, 1, '#57b857'); px(9, 5, 2, 1, '#57b857');
    var c = ['#ff6a8a', '#ffd23c', '#8ab4ff', '#ff9ac8'][V];
    px(6, 1, 4, 3, c); px(7, 0, 2, 5, c); px(7, 2, 2, 1, '#fff0a0'); p1(14, 2, 1, 1, '#ffffff');
  }

  var draw = {
    grass: grass,
    dirt: function () { dirt(false); },
    stone: stone,
    sand: sand,
    water: function () { waterFrame(0); },
    trunk: trunk,
    leaves: function () { leaves(false); },
    snowleaf: function () { leaves(true); },
    snow: snow,
    ice: ice,
    cactus: cactus,
    ore_coal: function () { ore('coal'); },
    ore_iron: function () { ore('iron'); },
    ore_gold: function () { ore('gold'); },
    ore_gem: function () { ore('gem'); },
    bedrock: bedrock,
    log: log,
    plank: plank,
    bench: function () {
      plank();
      px(0, 0, 16, 3, '#a06c3a'); px(0, 0, 16, 1, '#c89058'); px(0, 3, 16, 1, '#553519');
      px(0, 4, 2, 12, '#8a5c34'); px(14, 4, 2, 12, '#8a5c34'); px(0, 4, 1, 12, '#a87444'); px(15, 4, 1, 12, '#6a4526');
      px(3, 6, 4, 2, '#9aa0a9'); px(3, 6, 4, 1, '#c8ccd4'); px(4, 8, 2, 5, '#6e4726'); p1(8, 16, 1, 10, '#8a5c34');      // 망치
      px(9, 6, 4, 2, '#c8ccd4'); px(9, 8, 1, 1, '#8b8f98'); px(11, 8, 1, 1, '#8b8f98'); px(12, 6, 1, 2, '#8b8f98'); px(9, 9, 2, 3, '#6e4726'); // 톱
    },
    furnace: function () {
      bricks('#7f838c', 0.16);
      px(0, 0, 16, 2, '#6a6e77'); px(0, 0, 16, 1, '#a9adb6'); px(0, 2, 16, 1, '#4c4f57');
      px(3, 6, 10, 9, '#1c1c22'); px(4, 5, 8, 1, '#1c1c22'); px(2, 14, 12, 1, '#3a3a44');
      px(4, 10, 8, 4, '#ff7a1a'); px(5, 11, 6, 3, '#ffc23c'); px(7, 12, 2, 2, '#fff3a8');
      px(5, 9, 1, 1, '#ff7a1a'); px(8, 8, 2, 2, '#ff7a1a'); px(10, 9, 1, 1, '#ff7a1a'); px(8, 9, 1, 1, '#ffc23c');
      p1(8, 28, 16, 1, '#55555f'); p1(11, 26, 1, 3, '#2a2a30'); p1(16, 26, 1, 3, '#2a2a30'); p1(21, 26, 1, 3, '#2a2a30');
    },
    chest: function () {
      px(1, 4, 14, 11, '#b07a32'); px(1, 3, 14, 4, '#c48a3c'); px(2, 3, 12, 1, '#e4b062');
      px(1, 9, 14, 1, '#96672a'); px(1, 12, 14, 1, '#96672a'); px(1, 14, 14, 1, '#7a5226'); px(1, 7, 14, 1, '#5f3d1c');
      px(3, 3, 2, 12, '#8f949e'); px(11, 3, 2, 12, '#8f949e'); px(3, 3, 1, 12, '#c5c9d1'); px(11, 3, 1, 12, '#c5c9d1'); px(3, 7, 2, 1, '#5c6068'); px(11, 7, 2, 1, '#5c6068');
      px(7, 6, 2, 3, '#ffd23c'); px(7, 6, 1, 1, '#fff3a8'); p1(15, 14, 2, 2, '#6e4a1a'); px(7, 9, 2, 1, '#b8860e');
    },
    torch: function () {
      px(7, 8, 2, 8, '#8a5c34'); p1(14, 16, 1, 16, '#a87444'); p1(17, 16, 1, 16, '#6a4526'); px(7, 8, 2, 1, '#553519');
      px(6, 5, 4, 3, '#ff8a1a'); px(7, 3, 2, 5, '#ffc23c'); px(7, 2, 1, 1, '#ff8a1a'); px(7, 5, 2, 2, '#fff3a8'); px(6, 7, 4, 1, '#e8601a');
    },
    door: function () {
      px(2, 0, 12, 16, '#b8813f'); px(2, 0, 1, 16, '#6e4a22'); px(13, 0, 1, 16, '#6e4a22'); px(3, 0, 1, 16, '#d09a56');
      [1, 9].forEach(function (y) { px(5, y, 7, 6, '#a06e32'); px(5, y, 7, 1, '#7a5226'); px(5, y, 1, 6, '#7a5226'); px(5, y + 5, 7, 1, '#d09a56'); px(11, y, 1, 6, '#d09a56'); p1(14, y * 2 + 5, 6, 1, '#8f6230'); });
      px(11, 7, 1, 2, '#ffd23c'); p1(22, 14, 1, 1, '#fff3a8'); px(2, 3, 1, 2, '#8f949e'); px(2, 11, 1, 2, '#8f949e');
    },
    door_open: function () { px(0, 0, 3, 16, '#b8813f'); px(2, 0, 1, 16, '#6e4a22'); px(0, 0, 1, 16, '#d09a56'); px(1, 7, 1, 2, '#ffd23c'); px(0, 3, 1, 2, '#8f949e'); px(0, 11, 1, 2, '#8f949e'); },
    ladder: function () {
      [2, 12].forEach(function (x) { px(x, 0, 2, 16, '#a57a40'); p1(x * 2, 0, 1, 32, '#c89858'); p1(x * 2 + 3, 0, 1, 32, '#7a5630'); });
      for (var y = 2; y < 16; y += 4) { px(2, y, 12, 2, '#c89858'); px(2, y + 1, 12, 1, '#9a6f38'); p1(4, y * 2, 24, 1, '#e0b474'); p1(5, y * 2 + 1, 1, 1, '#6e4a26'); p1(26, y * 2 + 1, 1, 1, '#6e4a26'); }
    },
    glass: function () {
      var i;
      g.globalAlpha = 0.22; px(0, 0, 16, 16, '#d6f1ff');
      g.globalAlpha = 0.3; for (i = 0; i < 10; i++) px(3 + i, 12 - i, 3, 1, '#ffffff');
      g.globalAlpha = 1;
      px(0, 0, 16, 1, '#eefaff'); px(0, 15, 16, 1, '#9fc8e0'); px(0, 0, 1, 16, '#eefaff'); px(15, 0, 1, 16, '#9fc8e0');
      p1(2, 2, 28, 1, 'rgba(255,255,255,.5)'); p1(2, 2, 1, 28, 'rgba(255,255,255,.5)');
      for (i = 0; i < 4; i++) px(3 + i, 6 - i, 1, 1, '#ffffff');
      px(10, 12, 2, 1, '#ffffff'); px(12, 11, 1, 1, '#ffffff');
    },
    bed: function () {
      px(0, 13, 16, 1, '#8a5c34'); px(0, 14, 2, 2, '#6a4526'); px(14, 14, 2, 2, '#6a4526'); px(0, 5, 1, 9, '#8a5c34'); px(15, 7, 1, 7, '#8a5c34'); px(0, 5, 1, 1, '#a87444');
      px(1, 10, 14, 3, '#f4f4f8'); px(1, 12, 14, 1, '#d4d8e6');
      px(1, 7, 4, 3, '#ffffff'); px(1, 9, 4, 1, '#d8dcea'); px(2, 7, 2, 1, '#ffffff');
      px(5, 8, 10, 5, '#e2504a'); px(5, 8, 10, 1, '#f8b8b0'); px(5, 12, 10, 1, '#b53a36'); px(5, 9, 1, 3, '#f47a70');
      px(7, 10, 1, 1, '#ffd6d0'); px(10, 10, 1, 1, '#ffd6d0'); px(13, 10, 1, 1, '#ffd6d0'); p1(17, 23, 1, 1, '#ffd6d0'); p1(23, 23, 1, 1, '#ffd6d0');
    },
    brick: function () { bricks('#9a9ea8'); },
    red_block: function () { bricks('#d9534a'); },
    yellow_block: function () { bricks('#f2c230'); },
    blue_block: function () { bricks('#4a8fe0'); },
    bush: function () { bushBody(); berryDot(4, 8); berryDot(10, 9); berryDot(7, 12); berryDot(8, 6); px(12, 13, 1, 1, '#e23a4a'); },
    bush_empty: function () { bushBody(); },
    flower_r: function () { flower('#e8404a'); },
    flower_y: function () { flower('#ffc928'); },
    flower_b: function () { flower('#5a8cf0'); },
    sandstone: function () {
      speck('#d8b870', ['#cfae64', '#e0c27c', '#d4b46a'], 0.3);
      var x;
      [4, 10, 15].forEach(function (y) { px(0, y, 16, 1, '#b08e46'); if (y < 15) px(0, y + 1, 16, 1, '#ecd292'); });
      for (x = 0; x < 16; x++) px(x, 7 + ((x + V) % 4 < 2 ? 0 : 1), 1, 1, '#b8974e');             // 새긴 물결무늬
      for (x = 1; x < 16; x += 4) { px(x, 1, 2, 1, '#c4a258'); px(x + 2, 12, 2, 1, '#c4a258'); }
      grain(50, 0.05);
    },
    mushroom: function () {
      px(7, 11, 2, 5, '#f3ead8'); p1(17, 22, 1, 10, '#d6c8ac'); px(6, 15, 4, 1, '#e4d8c0');
      px(5, 6, 6, 1, '#e2504a'); px(4, 7, 8, 1, '#e2504a'); px(3, 8, 10, 2, '#e2504a'); px(4, 10, 8, 1, '#b53a36'); px(5, 10, 6, 1, '#f0dcc4');
      px(5, 6, 3, 1, '#f47a70'); px(4, 7, 2, 1, '#f47a70'); px(3, 9, 10, 1, '#c8423e');
      px(5, 8, 1, 1, '#fff'); px(8, 7, 2, 1, '#fff'); px(11, 8, 1, 1, '#fff'); p1(14, 18, 2, 1, '#fff');
    },
    sapling: function () {
      px(7, 9, 2, 7, '#7a5230'); p1(14, 18, 1, 14, '#93683f');
      px(4, 6, 4, 3, '#46a548'); px(4, 6, 3, 1, '#6cc55e'); px(4, 8, 4, 1, '#2f8a36');
      px(8, 3, 4, 4, '#3f9a3f'); px(8, 3, 3, 1, '#6cc55e'); px(8, 6, 4, 1, '#2f8a36'); px(9, 8, 3, 2, '#46a548'); px(9, 8, 2, 1, '#6cc55e'); p1(17, 7, 1, 1, '#b4ee98');
    },
    lamp: function () {
      px(0, 0, 16, 16, '#ffe98a'); px(2, 2, 12, 12, '#fff3b0'); px(4, 4, 8, 8, '#fffbe0'); px(5, 5, 6, 6, '#ffffff'); px(7, 7, 2, 2, '#7af0e0'); p1(14, 14, 1, 1, '#ffffff');
      px(0, 0, 16, 2, '#c89a28'); px(0, 0, 16, 1, '#f0c850'); px(0, 14, 16, 2, '#c89a28'); px(0, 15, 16, 1, '#946c14');
      px(0, 0, 1, 16, '#c89a28'); px(15, 0, 1, 16, '#946c14'); p1(2, 4, 1, 24, '#f0c850'); p1(4, 5, 2, 1, '#ffffff'); p1(4, 5, 1, 3, '#ffffff');
    },
    iron_block: function () { metal('#d4d8e0', '#f6f8fc', '#a0a4ae'); },
    gold_block: function () { metal('#ffd23c', '#fff6b8', '#cc9416'); },
    gem_block: function () { metal('#52e0d0', '#e2fffb', '#249c8e', true); },
    blossom: function () { leaves(false, 'pink'); },
    flower_p: function () { flower('#ff7ab8'); },
    moss: moss,
    mush_stem: mushStem,
    mush_cap: function () { mushCap('#e24a46', '#ff8a7a', '#a8302e', '#fff6ea'); },
    mush_cap_b: function () { mushCap('#3a8ae0', '#7ac0ff', '#2458a8', '#d8f4ff'); },
    glowshroom: glowshroom,
    palm: palmTrunk,
    palm_leaf: palmLeaf,
    coral: coral,
    maple: function () { leaves(false, ['orange', 'red', 'gold', 'orange'][V]); },
    pumpkin: pumpkin,
    crystal: crystal,
    pink_block: function () { bricks('#f490c0'); },
    fence: fence,
    flowerpot: flowerpot,
    treasure: function () {                                     // 금테 두른 보물 상자 + 빛나는 보석
      px(1, 6, 14, 9, '#8a3fb8'); px(1, 3, 14, 4, '#a456d4'); px(2, 2, 12, 1, '#c88af0'); px(2, 3, 12, 1, '#c88af0');
      px(1, 10, 14, 1, '#6e2c98'); px(1, 14, 14, 1, '#4e1c70'); px(1, 7, 14, 1, '#3a1452');
      px(1, 2, 1, 13, '#ffd23c'); px(14, 2, 1, 13, '#c8901a'); px(1, 6, 14, 1, '#ffd23c'); px(1, 15, 14, 1, '#c8901a'); px(2, 1, 12, 1, '#ffe98a');
      px(6, 5, 4, 5, '#ffd23c'); px(6, 5, 4, 1, '#fff6b8'); px(9, 6, 1, 4, '#c8901a'); px(7, 7, 2, 2, '#52e0d0'); p1(14, 14, 1, 1, '#ffffff');
      p1(6, 6, 2, 1, '#ffffff'); p1(6, 6, 1, 2, '#ffffff'); p1(26, 26, 2, 1, 'rgba(255,255,255,.6)');
    },
    rocket: function () {                                       // 작고 통통한 로켓
      px(6, 1, 4, 1, '#e8404a'); px(5, 2, 6, 2, '#e8404a'); px(6, 1, 2, 1, '#ff9a9a');
      px(4, 4, 8, 8, '#eef0f6'); px(4, 4, 2, 8, '#ffffff'); px(11, 4, 1, 8, '#b8bcc8'); px(5, 3, 6, 1, '#eef0f6');
      px(6, 5, 4, 4, '#3a7ad0'); px(7, 5, 2, 1, '#8ac4ff'); px(6, 5, 1, 1, '#2a2340'); px(9, 8, 1, 1, '#2a2340'); p1(14, 12, 2, 2, '#ffffff');
      px(2, 9, 2, 4, '#e8404a'); px(12, 9, 2, 4, '#e8404a'); px(1, 11, 1, 2, '#b82a38'); px(14, 11, 1, 2, '#b82a38');
      px(4, 12, 8, 1, '#8f949e'); px(5, 13, 6, 1, '#6e737c'); px(6, 14, 4, 1, '#ff8a1a'); px(7, 15, 2, 1, '#ffd23c');
    }
  };
  // 테두리를 둘러 줄 것 (네모 칸을 다 채우지 않는 그림)
  var CUT = { treasure: 1, rocket: 1, glowshroom: 1, mush_stem: 1, palm: 1, palm_leaf: 1, coral: 1, pumpkin: 1, crystal: 1, fence: 1, flowerpot: 1, flower_p: 1, torch: 1, bush: 1, bush_empty: 1, flower_r: 1, flower_y: 1, flower_b: 1, mushroom: 1, sapling: 1, bed: 1, chest: 1, cactus: 1, trunk: 1, door: 1, door_open: 1, ladder: 1 };

  // 블록 그림판: 가로 = 번호, 세로 = 가지 수
  var atlas = (A.atlas = mk(S * B.length, S * NV));
  var ag = atlas.getContext('2d');
  function tile(fn, seed, cut) {
    var c = mk(); g = c.getContext('2d'); r = rnd(seed);
    fn();
    if (cut) outline(c, LINE);
    return c;
  }
  B.forEach(function (b) {
    if (!draw[b.key]) return;
    for (V = 0; V < NV; V++) ag.drawImage(tile(draw[b.key], b.id * 977 + 13 + V * 7919, CUT[b.key]), b.id * S, V * S);
  });
  V = 0;

  // 물결 8장
  A.WF = 8;
  A.water = mk(S * A.WF, S);
  (function () { var wg = A.water.getContext('2d'); for (var f = 0; f < A.WF; f++) wg.drawImage(tile(function () { waterFrame(f); }, 5), f * S, 0); })();

  // 땅속 뒷벽 (0 흙, 1 돌, 2 모래, 3 세계 끝)
  A.walls = mk(S * 4, S * NV);
  (function () {
    var wg = A.walls.getContext('2d'), kinds = [[function () { dirt(false); }, 'rgba(22,12,8,.56)'], [stone, 'rgba(12,14,24,.6)'], [draw.sandstone, 'rgba(46,30,8,.56)'], [bedrock, 'rgba(6,6,10,.45)']];
    kinds.forEach(function (k, i) {
      for (V = 0; V < NV; V++) {
        wg.drawImage(tile(k[0], 4000 + i * 131 + V * 17), i * S, V * S);
        wg.fillStyle = k[1]; wg.fillRect(i * S, V * S, S, S);
      }
    });
    V = 0;
  })();

  // 땅 위 꾸밈 (놀이와 상관없이 그림에만): 0 풀포기, 1 큰 풀포기, 2 조약돌, 3 낙엽, 4 꽃잎, 5 눈 반짝, 6 조개, 7 이끼 버섯
  A.ND = 9;
  A.decor = mk(S * A.ND, S);
  (function () {
    var dg = A.decor.getContext('2d'), fns = [
      function () { p1(10, 24, 2, 8, '#4cae4c'); p1(14, 20, 2, 12, '#62c25c'); p1(18, 25, 2, 7, '#3a8f3c'); p1(14, 20, 1, 3, '#a8e88c'); },
      function () { p1(6, 22, 2, 10, '#3a8f3c'); p1(9, 17, 2, 15, '#4cae4c'); p1(13, 20, 2, 12, '#62c25c'); p1(17, 15, 2, 17, '#4cae4c'); p1(21, 22, 2, 10, '#3a8f3c'); p1(9, 17, 1, 3, '#a8e88c'); p1(17, 15, 1, 3, '#a8e88c'); },
      function () { p1(12, 27, 8, 5, '#80848d'); p1(13, 26, 6, 1, '#a2a7b0'); p1(13, 27, 3, 2, '#c8ccd4'); p1(12, 31, 8, 1, '#5d616a'); p1(21, 29, 4, 3, '#959aa3'); p1(21, 29, 2, 1, '#c8ccd4'); },
      function () { p1(6, 28, 6, 3, '#e8742a'); p1(7, 27, 4, 1, '#ffb060'); p1(16, 29, 6, 3, '#d0402e'); p1(17, 28, 3, 1, '#ff8a6a'); p1(22, 27, 5, 3, '#e8a828'); p1(23, 26, 3, 1, '#ffdc70'); },
      function () { p1(5, 29, 4, 2, '#ff9ac8'); p1(6, 28, 2, 1, '#ffd0e4'); p1(14, 30, 4, 2, '#f08cb8'); p1(22, 28, 4, 2, '#ffb0d4'); p1(23, 27, 2, 1, '#ffffff'); },
      function () { p1(8, 27, 1, 5, '#ffffff'); p1(6, 29, 5, 1, '#ffffff'); p1(22, 29, 1, 3, '#e8f6ff'); p1(21, 30, 3, 1, '#e8f6ff'); },
      function () { p1(12, 28, 8, 4, '#fbe9dc'); p1(13, 27, 6, 1, '#fff6ee'); p1(14, 28, 1, 4, '#d8b8a0'); p1(17, 28, 1, 4, '#d8b8a0'); p1(11, 31, 10, 1, '#c8a488'); },
      function () { p1(14, 26, 3, 6, '#f2e6cc'); p1(11, 23, 9, 3, '#9c7ad8'); p1(12, 22, 7, 1, '#c4a8f0'); p1(13, 23, 2, 1, '#ffffff'); p1(21, 28, 2, 4, '#f2e6cc'); p1(20, 26, 4, 2, '#4ae0e0'); },
      function () { p1(15, 22, 2, 10, '#b89050'); p1(11, 25, 2, 7, '#c8a060'); p1(19, 24, 2, 8, '#a88040'); p1(12, 25, 1, 2, '#e8d090'); p1(9, 23, 2, 2, '#c8a060'); p1(21, 22, 2, 2, '#a88040'); }
    ];
    fns.forEach(function (fn, i) { var c = mk(); g = c.getContext('2d'); r = rnd(i + 99); fn(); outline(c, LINE); dg.drawImage(c, i * S, 0); });
  })();

  // 캐는 중 금 5단계
  A.cracks = mk(S * 5, S);
  (function () {
    var c = mk(); g = c.getContext('2d'); r = rnd(4242);
    var cg = A.cracks.getContext('2d'), st, i, arms = [];
    for (i = 0; i < 6; i++) arms.push({ x: 7 + ri(0, 1), y: 7 + ri(0, 1), dx: [1, -1, 1, -1, 0, 1][i], dy: [1, 1, -1, -1, 1, 0][i] });
    for (st = 0; st < 5; st++) {
      arms.forEach(function (a, k) {
        if (k > st + 1) return;
        for (var j = 0; j < 2; j++) {
          if (a.x < 0 || a.x > 15 || a.y < 0 || a.y > 15) return;
          px(a.x, a.y, 1, 1, 'rgba(24,18,14,.82)'); p1(a.x * 2 + 2, a.y * 2 + 1, 1, 1, 'rgba(255,255,255,.55)');
          if (r() < 0.7) a.x += a.dx || (r() < 0.5 ? 1 : -1); if (r() < 0.7) a.y += a.dy || (r() < 0.5 ? 1 : -1);
        }
      });
      cg.drawImage(c, st * S, 0);
    }
  })();

  // 부스러기 색: 블록 그림에서 어두운·중간·밝은 색을 뽑는다
  var pals = {}, adata = null;
  A.pal = function (key) {
    if (pals[key]) return pals[key];
    var b = B[BW.ID[key]], out = [];
    if (b && draw[key]) {
      if (!adata) adata = ag.getImageData(0, 0, atlas.width, S).data;
      var cols = [], x, y, i;
      for (y = 1; y < S; y += 3) for (x = 1; x < S; x += 3) {
        i = (y * atlas.width + b.id * S + x) * 4;
        if (adata[i + 3] > 200 || (adata[i + 3] > 90 && b.liquid)) cols.push([adata[i], adata[i + 1], adata[i + 2]]);
      }
      cols.sort(function (p, q) { return (p[0] * 3 + p[1] * 6 + p[2]) - (q[0] * 3 + q[1] * 6 + q[2]); });
      [0.12, 0.35, 0.6, 0.85, 0.97].forEach(function (k) { var c = cols[(cols.length * k) | 0]; if (c) out.push('rgb(' + c.join(',') + ')'); });
    }
    if (!out.length) out = ['#b0b0b0', '#8c8c8c', '#d0d0d0'];
    return (pals[key] = out);
  };

  // ── 블록이 아닌 물건 그림 ────────────────────────────
  function handle(c1) { for (var i = 0; i < 9; i++) { px(3 + i, 12 - i, 2, 2, c1 || '#8a5c34'); p1((3 + i) * 2, (12 - i) * 2, 1, 1, '#b07c48'); } px(3, 13, 1, 1, '#5f3d1c'); }
  var HEAD = { wood: ['#c89858', '#946c38', '#e8c488'], stone: ['#9aa0a9', '#666a72', '#c8ccd4'], iron: ['#e4e8f0', '#989ca8', '#ffffff'], gem: ['#52e0d0', '#1c9a8c', '#e2fffb'] };
  function lump(c1, c2, c3) {
    px(4, 6, 8, 6, c1); px(6, 4, 5, 9, c1); px(3, 8, 2, 3, c1); px(5, 5, 2, 1, c1);
    px(5, 11, 6, 1, c3); px(10, 9, 2, 3, c3); px(8, 12, 3, 1, c3);
    px(6, 6, 2, 2, c2); px(9, 8, 2, 1, c2); px(5, 9, 1, 1, c2); p1(12, 12, 1, 1, '#ffffff');
  }
  function ingot(c1, c2, c3) {
    px(3, 7, 11, 5, c1); px(4, 6, 9, 1, c2); px(3, 11, 11, 1, c3); px(13, 7, 1, 5, c3); px(4, 7, 9, 1, c2); px(5, 9, 4, 1, c2);
    p1(8, 14, 1, 1, '#ffffff'); p1(22, 20, 3, 1, c3);
  }
  function apple(c, hi, lo) {
    px(5, 5, 2, 1, c); px(9, 5, 2, 1, c); px(4, 6, 8, 6, c); px(5, 12, 6, 1, c); px(6, 13, 4, 1, lo);
    px(10, 7, 2, 5, lo); px(8, 12, 3, 1, lo); px(5, 7, 2, 2, hi); p1(10, 14, 1, 1, '#ffffff');
    px(8, 3, 1, 3, '#6e4726'); px(9, 3, 2, 1, '#4cae4c'); px(10, 2, 2, 1, '#6fca62');
  }
  var idraw = {
    stick: function () { for (var i = 0; i < 10; i++) { px(3 + i, 12 - i, 2, 2, '#a57a40'); p1((3 + i) * 2, (12 - i) * 2, 1, 1, '#d4a868'); } px(3, 13, 1, 1, '#7a5630'); px(8, 7, 1, 1, '#7a5630'); },
    coal: function () { lump('#2a2b33', '#5a5d6a', '#121318'); },
    raw_iron: function () { lump('#b08868', '#f4d0a4', '#7c5a40'); px(7, 9, 1, 1, '#e8eaf0'); },
    raw_gold: function () { lump('#c8a040', '#fff6b8', '#8f6c1c'); px(7, 9, 1, 1, '#ffffff'); },
    iron: function () { ingot('#d4d8e0', '#f6f8fc', '#9499a4'); },
    gold: function () { ingot('#ffd23c', '#fff6b8', '#c8901a'); },
    gem: function () {
      px(5, 4, 6, 2, '#b8fff6'); px(3, 6, 10, 3, '#52e0d0'); px(4, 9, 8, 2, '#3cc8b8'); px(6, 11, 4, 2, '#28a898'); px(7, 13, 2, 1, '#1c8a7c');
      px(5, 6, 2, 2, '#ffffff'); px(8, 6, 1, 5, '#7af0e2'); px(11, 6, 2, 3, '#34b8a8'); px(4, 5, 1, 1, '#b8fff6'); px(11, 5, 1, 1, '#b8fff6'); p1(8, 9, 1, 1, '#ffffff');
    },
    apple: function () { apple('#e8404a', '#ff9a9a', '#b82a38'); },
    gold_apple: function () { apple('#ffd23c', '#fff8c8', '#d09210'); p1(24, 8, 1, 3, '#ffffff'); p1(23, 9, 3, 1, '#ffffff'); p1(8, 22, 1, 1, '#ffffff'); },
    berry: function () {
      px(8, 3, 1, 4, '#3c9a3c'); px(6, 4, 2, 1, '#3c9a3c'); px(5, 5, 1, 3, '#3c9a3c'); px(9, 2, 3, 2, '#4cae4c'); px(10, 2, 2, 1, '#6fca62');
      [[3, 8], [8, 9]].forEach(function (q) {
        px(q[0] + 1, q[1], 3, 5, '#e23a4a'); px(q[0], q[1] + 1, 5, 3, '#e23a4a'); px(q[0] + 3, q[1] + 2, 2, 2, '#b02238'); px(q[0] + 1, q[1] + 4, 3, 1, '#b02238');
        px(q[0] + 1, q[1] + 1, 1, 1, '#ffb8c0'); p1(q[0] * 2 + 2, q[1] * 2 + 2, 1, 1, '#ffffff');
      });
    },
    jelly: function () {
      px(2, 13, 12, 1, '#f0f0f6'); px(3, 14, 10, 1, '#c4c8d6');
      px(5, 6, 6, 1, '#b684f5'); px(4, 7, 8, 1, '#b684f5'); px(3, 8, 10, 5, '#b684f5');
      px(11, 8, 2, 5, '#8a56d0'); px(3, 12, 10, 1, '#8a56d0'); px(5, 6, 3, 1, '#dcc2ff'); px(4, 7, 2, 2, '#dcc2ff'); p1(9, 15, 1, 1, '#ffffff');
      px(6, 9, 1, 2, '#3a2060'); px(9, 9, 1, 2, '#3a2060'); p1(12, 18, 1, 1, '#ffffff'); p1(18, 18, 1, 1, '#ffffff'); px(7, 11, 2, 1, '#ff8ab0');
    },
    baked_apple: function () {
      px(5, 7, 6, 1, '#e8b060'); px(3, 8, 10, 1, '#e8b060'); px(2, 9, 12, 2, '#e0a050'); px(2, 11, 12, 1, '#b8742e'); px(3, 12, 10, 1, '#9aa0a9'); px(4, 13, 8, 1, '#70747c');
      px(5, 7, 3, 1, '#f8d090'); px(3, 8, 2, 1, '#f8d090');
      px(5, 9, 1, 1, '#d8404a'); px(8, 8, 1, 1, '#d8404a'); px(10, 9, 1, 1, '#d8404a'); px(7, 10, 1, 1, '#d8404a');
      px(4, 10, 1, 1, '#c07a30'); px(6, 8, 1, 1, '#c07a30'); px(9, 10, 1, 1, '#c07a30'); px(12, 9, 1, 1, '#c07a30');
      p1(12, 6, 1, 4, 'rgba(255,255,255,.8)'); p1(13, 3, 1, 3, 'rgba(255,255,255,.8)'); p1(19, 7, 1, 4, 'rgba(255,255,255,.8)'); p1(20, 4, 1, 3, 'rgba(255,255,255,.8)');
    },
    baked_mushroom: function () {
      var i;
      for (i = 0; i < 12; i++) px(2 + i, 13 - i, 1, 1, '#c89858');
      [[4, 8], [7, 5], [10, 2]].forEach(function (q, k) {
        px(q[0], q[1], 3, 3, '#e8c49a'); px(q[0], q[1], 3, 1, k === 1 ? '#c2553a' : '#d06a48'); px(q[0] + 2, q[1] + 1, 1, 2, '#b88a5c'); px(q[0], q[1] + 1, 1, 1, '#fff0d8');
        p1(q[0] * 2 + 2, q[1] * 2, 1, 1, '#ffffff');
      });
    },
    hammer: function () {
      px(7, 7, 2, 8, '#ffd23c'); p1(14, 14, 1, 16, '#fff3a8'); p1(17, 14, 1, 16, '#c8901a'); px(7, 13, 2, 1, '#e8404a');
      px(3, 2, 10, 5, '#e8404a'); px(3, 2, 10, 1, '#ff9a9a'); px(3, 6, 10, 1, '#b82a38'); px(5, 2, 1, 5, '#b82a38'); px(10, 2, 1, 5, '#b82a38');
      px(2, 3, 1, 3, '#ffd23c'); px(13, 3, 1, 3, '#ffd23c'); p1(13, 7, 1, 1, '#ffffff'); px(7, 4, 2, 1, '#ffe98a');
    }
  };
  function tool(kind, t) {
    return function () {
      var c = HEAD[t]; handle();
      if (kind === 'pick') {
        [[5, 3], [6, 2], [7, 2], [8, 2], [9, 2], [10, 3], [11, 4], [12, 5], [13, 6], [13, 7], [13, 8], [12, 9]].forEach(function (p) { px(p[0], p[1], 2, 2, c[0]); });
        px(7, 2, 3, 1, c[2]); px(11, 4, 1, 1, c[2]); px(14, 7, 1, 3, c[1]); px(5, 4, 2, 1, c[1]); px(12, 10, 2, 1, c[1]);
      } else if (kind === 'axe') {
        px(8, 2, 5, 6, c[0]); px(7, 3, 1, 4, c[0]); px(12, 3, 2, 5, c[0]); px(8, 2, 5, 1, c[2]); px(7, 3, 1, 2, c[2]); px(13, 4, 1, 4, c[1]); px(8, 7, 5, 1, c[1]);
      } else {
        px(9, 2, 5, 5, c[0]); px(10, 1, 3, 1, c[0]); px(10, 1, 2, 1, c[2]); px(9, 2, 1, 3, c[2]); px(13, 3, 1, 4, c[1]); px(9, 6, 5, 1, c[1]);
      }
      px(9, 6, 1, 1, '#5f3d1c');
    };
  }
  ['wood', 'stone', 'iron'].forEach(function (t) { ['pick', 'axe', 'shovel'].forEach(function (k) { idraw[k + '_' + t] = tool(k, t); }); });
  idraw.pick_gem = tool('pick', 'gem');

  // 블록 아이콘: 모서리를 둥글린 타일 + 윗면 빛 + 아랫면 그늘 + 짙은 테두리 + 반짝 점
  function rpath(x, y, w, h, rr) {
    g.beginPath(); g.moveTo(x + rr, y); g.lineTo(x + w - rr, y); g.quadraticCurveTo(x + w, y, x + w, y + rr); g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h); g.lineTo(x + rr, y + h); g.quadraticCurveTo(x, y + h, x, y + h - rr); g.lineTo(x, y + rr); g.quadraticCurveTo(x, y, x + rr, y); g.closePath();
  }
  function candy(id) {
    var gr;
    g.imageSmoothingEnabled = false;
    rpath(2, 3, 28, 28, 6); g.fillStyle = 'rgba(30,18,24,.45)'; g.fill();                    // 바닥 그림자
    g.save(); rpath(2, 1, 28, 28, 6); g.clip();
    g.drawImage(atlas, id * S, 0, S, S, 2, 1, 28, 28);
    gr = g.createLinearGradient(0, 1, 0, 29);
    gr.addColorStop(0, 'rgba(255,255,255,.42)'); gr.addColorStop(0.3, 'rgba(255,255,255,0)'); gr.addColorStop(0.72, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,30,.34)');
    g.fillStyle = gr; g.fillRect(2, 1, 28, 28);
    g.restore();
    rpath(2.5, 1.5, 27, 27, 5.5); g.lineWidth = 1.6; g.strokeStyle = 'rgb(46,30,30)'; g.stroke();
    rpath(4, 3, 24, 24, 4); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(6, 5, 4, 2); g.fillRect(6, 5, 2, 4);
  }

  var imgs = {}, urls = {};
  A.img = function (key) {
    if (imgs[key]) return imgs[key];
    var c = mk(), it = IT[key];
    g = c.getContext('2d'); r = rnd(7); V = 0;
    if (it && it.block !== undefined) {
      var bk = B[it.block];
      if (CUT[bk.key] || bk.liquid) g.drawImage(atlas, it.block * S, 0, S, S, 0, 0, S, S);
      else candy(it.block);                                   // 네모 블록은 동글동글 사탕 타일로
    } else if (idraw[key]) { idraw[key](); outline(c, LINE); }
    return (imgs[key] = c);
  };
  A.url = function (key) { return urls[key] || (urls[key] = A.img(key).toDataURL()); };
  // 가방에 넣지 않는 블록(보물 상자 등)의 그림
  A.tileUrl = function (key) {
    if (urls['@' + key]) return urls['@' + key];
    var c = mk(); c.getContext('2d').drawImage(atlas, BW.ID[key] * S, 0, S, S, 0, 0, S, S);
    return (urls['@' + key] = c.toDataURL());
  };

  // 화면 꾸밈(CSS)에서 쓰는 무늬
  function tex(name, id) {
    var c = mk(); c.getContext('2d').drawImage(atlas, id * S, 0, S, S, 0, 0, S, S);
    try { document.documentElement.style.setProperty('--tx-' + name, 'url(' + c.toDataURL() + ')'); } catch (e) {}
  }
  tex('grass', BW.ID.grass); tex('dirt', BW.ID.dirt); tex('plank', BW.ID.plank); tex('stone', BW.ID.stone);
})();
