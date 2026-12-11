// 구슬 언덕 — 끝없이 이어지는 내리막 길에서 구슬을 굴린다.
// 조작: 화면 왼쪽·오른쪽을 꾹 누르면 그쪽으로(키보드 ← →). 길 밖으로 떨어지거나 블록에 부딪히면 하트가 준다.
// 길은 한 줄(가로 칸 여러 개)씩 만들어진다. 어느 줄이든 「안전한 칸」이 하나 있고, 그 칸은 바로 앞 몇 줄의 안전한 칸과
// 이어져 있다(구멍·블록이 거기에는 절대 생기지 않는다). 그래서 언제나 지나갈 길이 있다.
// 좌표: y 가 위, 앞은 +z, 왼쪽은 +x(카메라 뒤에서 보면 +x 가 화면 왼쪽). 길은 z 가 커질수록 S 만큼씩 내려간다.
(function () {
  'use strict';
  var K = window.K, M = K.M, G = K.G;
  var SL = window.SL = {};
  var cv = document.getElementById('cv');
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ri(a, b) { return Math.floor(rnd(a, b + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- 저장 ----------
  var KEY = 'mini-arcade:slope:save';
  var save = { best: 0, wallet: 0, skin: 0, own: [0], mute: false, runs: 0 };
  try { var sv = JSON.parse(localStorage.getItem(KEY)); if (sv && typeof sv === 'object') for (var sk in sv) save[sk] = sv[sk]; } catch (e) {}
  if (!Array.isArray(save.own)) save.own = [0];
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  SL.save = save;

  // ---------- 크기·규칙 ----------
  var RL = 2, TW = 1.6, S = 0.3, R = 0.42, GRAV = 26, CH = 16; // 줄 길이, 칸 너비, 내리막, 구슬 반지름, 중력, 덩어리 하나의 줄 수
  var AHEAD = 70, AIR = 0.7;                                     // 앞으로 보여 줄 줄 수, 발판을 밟았을 때 공중에 떠 있는 시간
  var LIGHT = (function () { var l = Math.hypot(0.4, 0.85, -0.35); return [0.4 / l, 0.85 / l, -0.35 / l]; })();
  function floorY(z) { return -S * z; }

  // ---------- 동네 ----------
  var THEME_LEN = 400;
  var TH = [
    { name: '🍬 사탕 언덕', sky: ['#ff9fcf', '#ffe3f1'], t: ['#ff8fc0', '#ffb8da'], side: '#d65f98', rim: '#ffffff', blk: ['#8f6bff', '#c2adff'], deco: 'candy', dc: ['#ffffff', '#ff6fae', '#7fd8ff', '#ffd84d'], amb: 0.62, dif: 0.55 },
    { name: '🌲 민트 숲', sky: ['#5fd3ae', '#dcfaef'], t: ['#43c497', '#7fe3c1'], side: '#2a9a73', rim: '#f0fff8', blk: ['#ff7a59', '#ffb8a3'], deco: 'tree', dc: ['#2f9e6a', '#8fe07a', '#b5763f', '#fff3a6'], amb: 0.6, dif: 0.58 },
    { name: '🌅 노을 바다', sky: ['#ff8f62', '#ffe2c2'], t: ['#ff9a4d', '#ffc37f'], side: '#cf6e24', rim: '#fff4e0', blk: ['#4a7dff', '#9ab8ff'], deco: 'balloon', dc: ['#ffd166', '#ff6f91', '#5ec8f0', '#ffffff'], amb: 0.62, dif: 0.55 },
    { name: '✨ 별빛 밤', sky: ['#17195a', '#4a4da6'], t: ['#5b5fd6', '#7f83f4'], side: '#3a3da6', rim: '#9ffcff', blk: ['#ff5fa2', '#ffa3cf'], deco: 'crystal', dc: ['#ffe66d', '#9ffcff', '#c39bff', '#ff9ccb'], amb: 0.68, dif: 0.45, glow: true },
    { name: '☁️ 구름 하늘', sky: ['#5db8ff', '#e6f5ff'], t: ['#f6f9ff', '#d6e9ff'], side: '#9fc3e8', rim: '#6cc0ff', blk: ['#ff9f1c', '#ffcf7a'], deco: 'cloud', dc: ['#ffffff', '#ffd6e8', '#fff3a6', '#bfe6ff'], amb: 0.62, dif: 0.5 }
  ];
  function thAt(z) { return Math.floor(Math.max(0, z) / THEME_LEN) % TH.length; }

  // ---------- 구슬 모양 ----------
  var PHI = (1 + Math.sqrt(5)) / 2, ICO = [];
  [[0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI], [1, PHI, 0], [1, -PHI, 0], [-1, PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, 1], [-PHI, 0, -1]]
    .forEach(function (v) { var l = Math.hypot(v[0], v[1], v[2]); ICO.push([v[0] / l, v[1] / l, v[2] / l]); });
  function dots(a, b, lim) { return function (x, y, z) { for (var i = 0; i < ICO.length; i++) if (x * ICO[i][0] + y * ICO[i][1] + z * ICO[i][2] > lim) return b; return a; }; }
  function hsl(h, s, l) {
    function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [f(0), f(8), f(4)];
  }
  var SKINS = [
    { n: '분홍 구슬', p: 0, f: function (x, y) { return Math.abs(y) < 0.26 ? '#ffffff' : '#ff6fae'; } },
    { n: '수박', p: 100, f: function (x, y, z) { return Math.sin(Math.atan2(z, x) * 7 + y * 2.2) > 0.35 ? '#1f8a3a' : '#4cc35e'; } },
    { n: '축구공', p: 250, f: dots('#ffffff', '#2b2b38', 0.93) },
    { n: '별사탕', p: 450, f: dots('#ffd23f', '#ff7a59', 0.9) },
    { n: '꿀벌', p: 700, f: function (x, y) { return Math.floor((y + 1) * 3.5) % 2 ? '#2b2b38' : '#ffcc2e'; } },
    { n: '파란 별', p: 1000, f: function (x, y, z) { return Math.abs(y) > 0.9 ? '#ffffff' : (Math.sin(3 * x + 1) * Math.sin(4 * y) + Math.sin(5 * z + 2) * 0.6 > 0.25 ? '#4fd16a' : '#3a8dff'); } },
    { n: '무지개', p: 1500, f: function (x, y, z) { return hsl(((Math.atan2(z, x) / (2 * Math.PI)) + 1) % 1, 0.85, 0.62); } }
  ];

  // ---------- 길 만들기 ----------
  var rows = {}, gen, minRow = 0;
  function diff(i) { return Math.min(1, i / 900); }
  function resetGen() {
    rows = {}; minRow = 0;
    gen = { i: 0, cx: 0, n: 5, nT: 5, safe: 2, pat: 'start', left: 20, ph: 0, amp: 0, sub: 0, hist: [2, 2, 2, 2], lastWalk: 0, starRun: 0, nextHeart: 240, gap: 0, side: 1 };
  }
  function tileX(r, k) { return r.cx + (k - (r.n - 1) / 2) * TW; }
  function choosePat() {
    var d = diff(gen.i), list = ['plain', 'curve', 'curve', 'holes', 'blocks'];
    if (d > 0.04) list.push('narrow', 'gap', 'boost');
    if (d > 0.15) list.push('split', 'holes', 'blocks', 'gap', 'curveholes');
    if (d > 0.3) list.push('zigzag', 'curveblocks', 'narrow');
    if (d > 0.5) list.push('zigzag', 'curveholes', 'gap');
    var p = pick(list);
    if (p === gen.pat) p = pick(list);
    gen.pat = p; gen.sub = 0;
    switch (p) {
      case 'plain': gen.left = ri(4, 7); gen.nT = 5; break;
      case 'curve': case 'curveholes': case 'curveblocks':
        gen.left = ri(16, 24); gen.amp = rnd(0.22, 0.32 + d * 0.12) * (Math.random() < 0.5 ? -1 : 1); gen.ph = 0;
        gen.nT = p === 'curve' ? pick([5, 5, 3]) : 5; break;
      case 'narrow': gen.left = ri(8, 12 + Math.round(d * 8)); gen.nT = d > 0.45 && Math.random() < 0.4 ? 1 : 3; break;
      case 'holes': case 'blocks': gen.left = ri(12, 18); gen.nT = pick([5, 5, 7]); break;
      case 'split': case 'zigzag': gen.left = ri(10, 15); gen.nT = 5; break;
      case 'gap': gen.gap = ri(2, 2 + Math.round(d * 2)); gen.left = 1 + gen.gap + 11; gen.nT = gen.n; break;
      case 'boost': gen.left = 7; gen.nT = 5; break;
    }
  }
  // 안전한 칸을 옆으로 한 칸 옮긴다(가끔만). 최근 몇 줄의 안전한 칸은 hist 에 남아 그 자리도 비워 둔다.
  function walk(prob) {
    if (gen.i - gen.lastWalk < 2 || Math.random() > prob) return;
    var to = gen.safe + (Math.random() < 0.5 ? -1 : 1);
    if (to < 0 || to > gen.n - 1) to = gen.safe * 2 - to;
    gen.safe = clamp(to, 0, gen.n - 1); gen.lastWalk = gen.i;
  }
  function kept(k) { if (k === gen.safe) return true; for (var j = 0; j < gen.hist.length; j++) if (gen.hist[j] === k) return true; return false; }
  function makeRow() {
    if (gen.left <= 0) choosePat();
    var i = gen.i, d = diff(i), p = gen.pat, k;
    // 너비는 한 줄에 양쪽 한 칸씩만 바뀐다(계단처럼).
    var n = gen.n, sh = 0;
    if (n < gen.nT) { n += 2; sh = 1; }
    else if (n > gen.nT) {
      // 좁아질 때: 사라질 바깥 칸에 안전한 길이 (최근 몇 줄 안에라도) 걸쳐 있으면 먼저 안쪽으로 옮기고, 다 빠진 뒤에 좁힌다.
      var edge = gen.safe === 0 || gen.safe === n - 1;
      for (k = 0; k < gen.hist.length; k++) if (gen.hist[k] === 0 || gen.hist[k] === n - 1) edge = true;
      if (!edge) { n -= 2; sh = -1; }
      else if ((gen.safe === 0 || gen.safe === n - 1) && gen.i - gen.lastWalk >= 2) { gen.safe += gen.safe === 0 ? 1 : -1; gen.lastWalk = gen.i; }
    }
    if (sh) { gen.safe += sh; for (k = 0; k < gen.hist.length; k++) gen.hist[k] += sh; }
    gen.n = n; gen.safe = clamp(gen.safe, 0, n - 1);
    for (k = 0; k < gen.hist.length; k++) gen.hist[k] = clamp(gen.hist[k], 0, n - 1);
    if (p.indexOf('curve') === 0) { gen.ph++; gen.cx += gen.amp * Math.sin(gen.ph * Math.PI / 10); }
    var r = { i: i, cx: gen.cx, n: n, t: [], blk: [], star: -1, heart: -1, th: thAt(i * RL), sf: 0, deco: null };
    for (k = 0; k < n; k++) { r.t.push(1); r.blk.push(0); }
    var s = gen.sub;
    if (p === 'holes' || p === 'curveholes') {
      if (s > 0) { walk(0.3); for (k = 0; k < n; k++) if (!kept(k) && Math.random() < 0.2 + 0.3 * d) r.t[k] = 0; }
    } else if (p === 'blocks' || p === 'curveblocks') {
      if (s > 0) {
        walk(0.35);
        if (s % 3 === 1) for (k = 0; k < n; k++) if (!kept(k) && Math.random() < 0.3 + 0.25 * d) r.blk[k] = 1;
      }
    } else if (p === 'split') {
      var mid = (n - 1) / 2;
      if (s === 0) { gen.side = gen.safe < mid ? -1 : gen.safe > mid ? 1 : pick([-1, 1]); }
      else {
        if (gen.safe === mid) { gen.safe = mid + gen.side; gen.lastWalk = i; }
        if (s > 2) r.t[mid] = 0; // 앞 두 줄은 옆 길로 옮겨 갈 틈
      }
    } else if (p === 'zigzag') {
      if (s > 0) { walk(0.6); for (k = 0; k < n; k++) if (!kept(k)) r.t[k] = 0; }
    } else if (p === 'gap') {
      if (s === 0) for (k = 0; k < n; k++) r.t[k] = 2;
      else if (s <= gen.gap) { for (k = 0; k < n; k++) r.t[k] = 0; r.gap = true; }
    } else if (p === 'boost') {
      if (s === 1) for (k = 0; k < n; k++) r.t[k] = 3;
    }
    // 별: 안전한 칸 위에 줄지어 놓는다.
    if (r.t[gen.safe] === 1 && !r.blk[gen.safe]) {
      if (gen.starRun > 0) { r.star = gen.safe; gen.starRun--; }
      else if (Math.random() < 0.09) gen.starRun = ri(3, 6);
      if (i >= gen.nextHeart && r.star < 0) { r.heart = gen.safe; gen.nextHeart = i + ri(200, 300); }
    }
    r.sf = gen.safe;
    if (i % 3 === 0) r.deco = { side: (gen.side2 = -(gen.side2 || 1)), off: rnd(5.5, 13), dy: rnd(1.5, 9), kind: ri(0, 3), s: rnd(0.8, 1.6) };
    gen.hist.push(gen.safe); if (gen.hist.length > 4) gen.hist.shift();
    rows[i] = r; gen.i++; gen.left--; gen.sub++;
  }
  function genTo(i) { while (gen.i <= i) makeRow(); }
  function rowOf(z) { return Math.floor(z / RL); }

  // ---------- 그림 조각 ----------
  var chunks = {}, meshes = {}, skinMesh = [];
  function V3(a) { return K.hex(a); }
  function buildChunk(c) {
    var mb = new K.MB(), D = 0.55;
    for (var i = c * CH; i < (c + 1) * CH; i++) {
      var r = rows[i]; if (!r) continue;
      var th = TH[r.th], z0 = i * RL, z1 = z0 + RL, y0 = floorY(z0), y1 = floorY(z1), sd = V3(th.side), fr = K.shade(th.side, 1.18);
      for (var k = 0; k < r.n; k++) {
        var tt = r.t[k]; if (!tt) continue;
        var x = tileX(r, k), xa = x - TW / 2 + 0.03, xb = x + TW / 2 - 0.03;
        var col = tt === 2 ? '#ffd23f' : tt === 3 ? '#5fd8ff' : ((i + k) & 1 ? th.t[0] : th.t[1]);
        mb.quad([xa, y0, z0], [xb, y0, z0], [xb, y1, z1], [xa, y1, z1], col, [0, 1, 0]);
        mb.quad([xa, y0, z0], [xa, y1, z1], [xa, y1 - D, z1], [xa, y0 - D, z0], sd, [-1, 0, 0]);
        mb.quad([xb, y0, z0], [xb, y1, z1], [xb, y1 - D, z1], [xb, y0 - D, z0], sd, [1, 0, 0]);
        mb.quad([xa, y0, z0], [xb, y0, z0], [xb, y0 - D, z0], [xa, y0 - D, z0], fr, [0, 0, -1]);
        // 바깥쪽 가장자리 띠
        var left = k === r.n - 1 || !r.t[k + 1], right = k === 0 || !r.t[k - 1];
        if (th.glow) mb.unlit = true;
        if (left) mb.quad([xb - 0.13, y0 + 0.015, z0], [xb, y0 + 0.015, z0], [xb, y1 + 0.015, z1], [xb - 0.13, y1 + 0.015, z1], th.rim, [0, 1, 0]);
        if (right) mb.quad([xa, y0 + 0.015, z0], [xa + 0.13, y0 + 0.015, z0], [xa + 0.13, y1 + 0.015, z1], [xa, y1 + 0.015, z1], th.rim, [0, 1, 0]);
        mb.unlit = false;
        // 발판·화살표 무늬
        if (tt === 2 || tt === 3) {
          var cc = tt === 2 ? '#fff6c9' : '#e8fbff', zz = tt === 2 ? [z0 + 1] : [z0 + 0.7, z0 + 1.5];
          zz.forEach(function (zm) {
            var yt = floorY(zm + 0.35) + 0.02, yb = floorY(zm - 0.3) + 0.02;
            mb.tri([x, yt, zm + 0.35], [x + 0.5, yb, zm - 0.3], [x + 0.25, yb, zm - 0.3], cc, [0, 1, 0]);
            mb.tri([x, yt, zm + 0.35], [x - 0.25, yb, zm - 0.3], [x - 0.5, yb, zm - 0.3], cc, [0, 1, 0]);
            mb.tri([x, yt, zm + 0.35], [x + 0.25, yb, zm - 0.3], [x, floorY(zm) + 0.02, zm], cc, [0, 1, 0]);
            mb.tri([x, yt, zm + 0.35], [x, floorY(zm) + 0.02, zm], [x - 0.25, yb, zm - 0.3], cc, [0, 1, 0]);
          });
        }
      }
      if (r.deco) deco(mb, r, th);
    }
    return G.mesh(mb);
  }
  // 길 옆에 떠 있는 꾸미개(동네마다 다르다).
  function deco(mb, r, th) {
    var d = r.deco, x = r.cx + d.side * (d.off + (r.n * TW) / 2), z = r.i * RL + 1, y = floorY(z) - d.dy, s = d.s, c = th.dc;
    var a = c[d.kind % c.length], b = c[(d.kind + 1) % c.length];
    if (th.deco === 'candy') {
      mb.cyl(x, y - 6 * s, z, 0.12 * s, 0.12 * s, 6 * s, '#ffffff', 6);
      mb.cyl(x, y, z, 1.1 * s, 1.1 * s, 0.35 * s, a, 14, 'z', b);
      mb.ball(x, y, z, 0.5 * s, 0.5 * s, 0.4 * s, b, 8);
    } else if (th.deco === 'tree') {
      mb.cyl(x, y - 2 * s, z, 0.3 * s, 0.25 * s, 2 * s, c[2], 6);
      mb.cyl(x, y, z, 1.5 * s, 0, 2.2 * s, c[0], 8);
      mb.cyl(x, y + 1.3 * s, z, 1.1 * s, 0, 1.8 * s, c[1], 8);
    } else if (th.deco === 'balloon') {
      mb.cyl(x, y - 3 * s, z, 0.03, 0.03, 3 * s, '#ffffff', 4);
      mb.ball(x, y + 0.9 * s, z, 0.9 * s, 1.1 * s, 0.9 * s, a, 12);
      mb.cyl(x, y - 0.2 * s, z, 0.1 * s, 0.25 * s, 0.25 * s, a, 6);
    } else if (th.deco === 'crystal') {
      mb.unlit = true;
      mb.cyl(x, y, z, 0.7 * s, 0, 2.4 * s, a, 4);
      mb.cyl(x, y, z, 0.7 * s, 0, -1.4 * s, b, 4);
      mb.unlit = false;
      if (d.kind === 2) mb.ball(x + 2.5 * d.side, y + 3, z + 3, 1.6 * s, 1.6 * s, 1.6 * s, c[2], 12);
    } else {
      mb.ball(x, y, z, 1.4 * s, 0.9 * s, 1.1 * s, a, 10);
      mb.ball(x + 1.1 * s, y - 0.2 * s, z + 0.3, 1 * s, 0.7 * s, 0.9 * s, a, 10);
      mb.ball(x - 1.1 * s, y - 0.25 * s, z - 0.2, 0.9 * s, 0.6 * s, 0.8 * s, b, 10);
    }
  }
  function ballMesh(f) {
    var mb = new K.MB(), n = 28, m = 16;
    function P(i, j) { var a = Math.PI * j / m, b = 2 * Math.PI * i / n; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; }
    function put(p, c) { mb.v(p[0] * R, p[1] * R, p[2] * R, p[0], p[1], p[2], c); }
    for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
      var p0 = P(i, j), p1 = P(i + 1, j), p2 = P(i + 1, j + 1), p3 = P(i, j + 1);
      var cx = p0[0] + p1[0] + p2[0] + p3[0], cy = p0[1] + p1[1] + p2[1] + p3[1], cz = p0[2] + p1[2] + p2[2] + p3[2], l = Math.hypot(cx, cy, cz) || 1;
      var c = K.hex(f(cx / l, cy / l, cz / l));
      put(p0, c); put(p1, c); put(p2, c); put(p0, c); put(p2, c); put(p3, c);
    }
    return G.mesh(mb);
  }
  function starMesh() {
    var mb = new K.MB(), c = '#ffd23f', e = '#f0a400', pts = [];
    for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.2 : 0.46; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    for (i = 0; i < 10; i++) {
      var p = pts[i], q = pts[(i + 1) % 10];
      mb.tri([0, 0, 0.13], [p[0], p[1], 0.05], [q[0], q[1], 0.05], c);
      mb.tri([0, 0, -0.13], [q[0], q[1], -0.05], [p[0], p[1], -0.05], c);
      mb.quad([p[0], p[1], 0.05], [q[0], q[1], 0.05], [q[0], q[1], -0.05], [p[0], p[1], -0.05], e);
    }
    return G.mesh(mb);
  }
  function heartMesh() {
    var mb = new K.MB(), c = '#ff4d6d';
    mb.ball(0.16, 0.1, 0, 0.22, 0.22, 0.17, c, 12); mb.ball(-0.16, 0.1, 0, 0.22, 0.22, 0.17, c, 12);
    mb.cyl(0, -0.4, 0, 0, 0.36, 0.48, c, 12);
    mb.ball(0.18, 0.2, 0.12, 0.06, 0.06, 0.04, '#ffd1dc', 6);
    return G.mesh(mb);
  }
  function blockMesh(th) {
    var mb = new K.MB(), w = TW * 0.78, h = 1.15, dz = RL * 0.62, a = th.blk[0], b = th.blk[1];
    mb.box(0, h / 2 - 0.5, 0, w, h + 1, dz, a, b);
    mb.box(0, h - 0.18, 0, w + 0.06, 0.16, dz + 0.06, b, b);
    mb.box(0, 0.25, 0, w + 0.04, 0.14, dz + 0.04, b, b);
    return G.mesh(mb);
  }
  function makeMeshes() {
    meshes.star = starMesh(); meshes.heart = heartMesh();
    meshes.blk = TH.map(blockMesh);
    skinMesh = SKINS.map(function (s) { return ballMesh(s.f); });
  }
  function clearChunks() { for (var c in chunks) G.free(chunks[c]); chunks = {}; }

  // ---------- 소리 ----------
  var ac = null;
  function unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  }
  function snd(f, d, type, vol, to) {
    if (!ac || save.mute) return;
    try {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }

  // ---------- 상태 ----------
  var st = { mode: 'menu', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: false, hearts: 3, inv: 0, stars: 0, t: 0, rx: 0, rz: 0, boost: 0, fallT: 0, shake: 0, th: 0, overT: 0, demo: true };
  SL.st = st; SL.auto = false;
  var P = [];   // 반짝이·먼지
  function burst(x, y, z, n, col, sp, life, add) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, b = rnd(-0.3, 1);
      P.push({ x: x, y: y, z: z, vx: Math.cos(a) * sp * rnd(0.4, 1), vy: b * sp, vz: Math.sin(a) * sp * rnd(0.4, 1) + st.vz * 0.6, l: life, m: life, c: col, s: rnd(0.12, 0.26), add: add !== false });
    }
  }

  function begin(demo) {
    resetGen(); clearChunks(); P.length = 0;
    genTo(AHEAD + CH * 2);
    var r = rows[2];
    st.demo = !!demo; st.mode = demo ? 'demo' : 'play';
    st.x = tileX(r, r.sf); st.z = 2 * RL + 1; st.y = floorY(st.z) + R; st.vx = 0; st.vy = 0; st.vz = 10;
    st.hearts = 3; st.inv = demo ? 0 : 1; st.stars = 0; st.t = 0; st.boost = 0; st.fallT = 0; st.shake = 0; st.th = 0; st.ground = true; st.overT = 0;
    camX = st.x;
    applyTheme(0, true);
  }
  SL.begin = begin;

  function support(x, z) {
    var r = rows[rowOf(z)]; if (!r) return null;
    var k = Math.round((x - r.cx) / TW + (r.n - 1) / 2);
    if (k < 0 || k >= r.n || !r.t[k]) return null;
    if (Math.abs(x - tileX(r, k)) > TW / 2 + R * 0.25) return null;
    return { r: r, k: k, t: r.t[k] };
  }
  function autoSteer() {
    var look = 1;
    var r = rows[rowOf(st.z) + look] || rows[rowOf(st.z)];
    if (!r) return 0;
    var tx = tileX(r, r.sf);
    return clamp((st.x - tx) * 1.6 + st.vx * 0.3, -1, 1);
  }
  function hurt() {
    st.hearts--; st.inv = 1.8; st.shake = 0.35;
    snd(150, 0.35, 'triangle', 0.2, 70);
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
    drawHearts();
  }
  function startFall() {
    if (st.mode === 'demo') { begin(true); return; }
    st.mode = 'fall'; st.fallT = 1.0; st.hearts--; drawHearts();
    snd(520, 0.8, 'sine', 0.14, 120);
  }
  function respawn() {
    var i = rowOf(st.z) + 2, r;
    for (var tries = 0; tries < 60; tries++, i++) { genTo(i + 1); r = rows[i]; if (r.t[r.sf] === 1 && !r.blk[r.sf] && !rows[i + 1].gap) break; }
    st.x = tileX(r, r.sf); st.z = i * RL + 1; st.y = floorY(st.z) + R + 1.2; st.vx = 0; st.vy = 0; st.vz = Math.max(10, st.vz * 0.6);
    st.inv = 2; st.mode = 'play'; st.ground = false; camX = st.x;
    burst(st.x, st.y, st.z, 14, [1, 1, 0.8], 3, 0.6);
  }
  function gameOver() {
    st.mode = 'over'; st.overT = 0.9;
    var m = Math.floor(st.z), rec = m > save.best;
    if (rec) save.best = m;
    save.wallet += st.stars; save.runs++; store();
    if (window.Net && Net.ok && Net.score) { try { Net.score('slope', save.best); } catch (e) {} }
    $('overTitle').textContent = rec ? '🎉 새 기록!' : '다 굴렀어요!';
    $('overDist').textContent = m;
    var nx = nextSkin();
    $('overInfo').textContent = '⭐ ' + st.stars + '개 모았어요 (모두 ' + save.wallet + '개)\n최고 기록 ' + save.best + 'm' + (nx ? '\n「' + nx.n + '」까지 ⭐ ' + Math.max(0, nx.p - save.wallet) + '개' : '');
    snd(rec ? 660 : 330, 0.5, 'triangle', 0.16, rec ? 990 : 200);
  }
  function nextSkin() { for (var i = 0; i < SKINS.length; i++) if (save.own.indexOf(i) < 0) return SKINS[i]; return null; }

  function step(dt) {
    st.t += dt;
    if (st.inv > 0) st.inv -= dt;
    if (st.shake > 0) st.shake -= dt;
    if (st.mode === 'over') { st.vz *= Math.exp(-2 * dt); st.z += st.vz * dt; st.vy -= GRAV * dt; st.y += st.vy * dt; return; }
    if (st.mode === 'fall') {
      st.vy -= GRAV * dt; st.y += st.vy * dt; st.z += st.vz * 0.5 * dt; st.x += st.vx * dt;
      st.fallT -= dt;
      if (st.fallT <= 0) { if (st.hearts > 0) respawn(); else gameOver(); }
      return;
    }
    genTo(rowOf(st.z) + AHEAD);
    var steer = (SL.auto || st.mode === 'demo') ? autoSteer() : inputSteer();
    var target = (st.mode === 'demo' ? 12 : 12 + 18 * (1 - Math.exp(-st.z / 1500))) + (st.boost > 0 ? 9 : 0);
    st.vz += (target - st.vz) * Math.min(1, dt * (st.boost > 0 ? 4 : 1.2));
    if (st.boost > 0) st.boost -= dt;
    var ctl = st.ground ? 1 : 0.6;
    st.vx += -steer * 50 * ctl * dt;
    st.vx *= Math.exp(-(st.ground ? 4.5 : 1.4) * dt);
    st.vx = clamp(st.vx, -11, 11);
    st.x += st.vx * dt; st.z += st.vz * dt;
    st.vy -= GRAV * dt; st.y += st.vy * dt;
    st.rx += st.vz * dt / R; st.rz += st.vx * dt / R;
    var fy = floorY(st.z), sup = support(st.x, st.z);
    if (sup && st.y <= fy + R + 0.03 && st.y > fy + R - 0.8) {
      if (!st.ground && st.vy < -S * st.vz - 5) { burst(st.x, fy + 0.05, st.z, 8, [1, 1, 1], 2.5, 0.4, false); snd(200, 0.08, 'sine', 0.12); }
      st.y = fy + R; st.vy = -S * st.vz; st.ground = true;
      if (sup.t === 2) { st.vy = GRAV * AIR / 2 - S * st.vz; st.ground = false; snd(300, 0.35, 'square', 0.08, 900); burst(st.x, fy + 0.1, st.z, 12, [1, 0.85, 0.3], 4, 0.5); }
      else if (sup.t === 3 && st.boost < 0.9) { st.boost = 1.3; snd(500, 0.4, 'sawtooth', 0.06, 1400); }
    } else st.ground = false;
    if (st.y < fy - 3.5) { startFall(); return; }
    // 블록·별·하트
    var r0 = rowOf(st.z);
    for (var i = r0 - 1; i <= r0 + 1; i++) {
      var r = rows[i]; if (!r) continue;
      var zc = i * RL + RL / 2;
      for (var k = 0; k < r.n; k++) {
        if (!r.blk[k]) continue;
        var bx = tileX(r, k);
        if (Math.abs(st.x - bx) < TW * 0.39 + R * 0.75 && Math.abs(st.z - zc) < RL * 0.31 + R * 0.75 && st.y - floorY(zc) < 1.15 + R * 0.6) {
          if (st.mode === 'demo') { r.blk[k] = 0; continue; }
          r.blk[k] = 0;
          burst(bx, floorY(zc) + 0.6, zc, 22, K.hex(TH[r.th].blk[0]), 5, 0.7, false);
          if (st.inv <= 0) { hurt(); st.vz *= 0.45; st.vx *= -0.4; if (st.hearts <= 0) { gameOver(); return; } }
        }
      }
      if (r.star >= 0) {
        var sx = tileX(r, r.star), sy = floorY(zc) + 0.75;
        if (Math.hypot(st.x - sx, st.y - sy, st.z - zc) < 1.0) {
          r.star = -1; st.stars++; burst(sx, sy, zc, 8, [1, 0.9, 0.3], 3, 0.45);
          snd(880 + (st.stars % 5) * 90, 0.12, 'sine', 0.09); drawStars();
        }
      }
      if (r.heart >= 0) {
        var hx = tileX(r, r.heart), hy = floorY(zc) + 0.8;
        if (Math.hypot(st.x - hx, st.y - hy, st.z - zc) < 1.0) {
          r.heart = -1; burst(hx, hy, zc, 14, [1, 0.4, 0.5], 3, 0.6);
          if (st.mode !== 'demo') { if (st.hearts < 3) { st.hearts++; drawHearts(); } else { st.stars += 5; drawStars(); } }
          snd(660, 0.25, 'triangle', 0.12, 1320);
        }
      }
    }
    var th = thAt(st.z);
    if (th !== st.th) { applyTheme(th); if (st.mode === 'play') { banner(TH[th].name); snd(784, 0.5, 'triangle', 0.1, 1568); } }
  }
  SL.step = step;

  // ---------- 입력 ----------
  var keys = {}, ptrs = {};
  function inputSteer() {
    var s = 0;
    for (var id in ptrs) s += ptrs[id];
    if (keys.ArrowLeft || keys.KeyA) s -= 1;
    if (keys.ArrowRight || keys.KeyD) s += 1;
    return clamp(s, -1, 1);
  }
  var zone = $('zone');
  function side(e) { return e.clientX < window.innerWidth / 2 ? -1 : 1; }
  zone.addEventListener('pointerdown', function (e) { unlock(); ptrs[e.pointerId] = side(e); arrows(); try { zone.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
  zone.addEventListener('pointermove', function (e) { if (e.pointerId in ptrs) { ptrs[e.pointerId] = side(e); arrows(); } });
  function up(e) { delete ptrs[e.pointerId]; arrows(); }
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up); zone.addEventListener('lostpointercapture', up);
  window.addEventListener('keydown', function (e) {
    keys[e.code] = true; unlock();
    if ((e.code === 'Space' || e.code === 'Enter') && !$('home').classList.contains('hide')) go();
    if (e.code === 'Escape' && st.mode === 'play') pause(true);
    arrows();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; arrows(); });
  window.addEventListener('blur', function () { keys = {}; ptrs = {}; if (st.mode === 'play') pause(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && st.mode === 'play') pause(true); });
  var arEl = document.querySelectorAll('.arrows i');
  function arrows() { var s = inputSteer(); arEl[0].className = s < 0 ? 'on' : ''; arEl[1].className = s > 0 ? 'on' : ''; }

  // ---------- 화면 ----------
  var vp = new Float32Array(16), proj = new Float32Array(16), view = new Float32Array(16), wm = new Float32Array(16), cam = {};
  var env = { vp: vp, light: LIGHT, amb: 0.6, dif: 0.55, fogC: [1, 1, 1], fog: [70, 135] };
  var OUT = { out: 0.035, flat: true, tint: [0.25, 0.18, 0.3] };
  var camX = 0, fogT = [1, 1, 1], alphaB = null, addB = null, paused = false;
  function applyTheme(th, now) {
    st.th = th; var t = TH[th];
    document.body.style.setProperty('--sky0', t.sky[0]); document.body.style.setProperty('--sky1', t.sky[1]);
    fogT = K.hex(t.sky[1]); env.amb = t.amb; env.dif = t.dif;
    if (now) env.fogC = fogT.slice();
  }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = window.innerWidth, h = window.innerHeight;
    if (w * h * dpr * dpr > 2.4e6) dpr = Math.sqrt(2.4e6 / (w * h));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  function drawOut(m, mat, o) { var gl = G.gl; gl.depthMask(false); G.draw(m, mat, OUT); gl.depthMask(true); G.draw(m, mat, o); }
  function render() {
    var gl = G.gl, w = cv.width, h = cv.height, asp = w / h;
    for (var i = 0; i < 3; i++) env.fogC[i] += (fogT[i] - env.fogC[i]) * 0.05;
    camX += (st.x - camX) * 0.12;
    var fz = floorY(st.z), sh = st.shake > 0 ? st.shake * 0.5 : 0;
    var back = asp < 0.8 ? 7.4 : 6.4, upY = asp < 0.8 ? 4.2 : 3.6;
    var ex = camX + rnd(-sh, sh), ey = fz + upY + rnd(-sh, sh), ez = st.z - back;
    M.persp(proj, asp < 0.8 ? 1.2 : 1.0, asp, 0.1, 180);
    M.look(view, ex, ey, ez, camX * 0.85 + st.x * 0.15, floorY(st.z + 9) + 0.2, st.z + 9, cam);
    M.mul(vp, proj, view);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    G.begin(env);
    // 길 덩어리
    var r0 = rowOf(st.z), c0 = Math.floor((r0 - 6) / CH), c1 = Math.floor((r0 + AHEAD) / CH);
    genTo((c1 + 1) * CH + 1);
    for (var c in chunks) if (c < c0) { G.free(chunks[c]); delete chunks[c]; }
    for (var cc = Math.max(0, c0); cc <= c1; cc++) { if (!chunks[cc]) chunks[cc] = buildChunk(cc); G.draw(chunks[cc]); }
    for (var d = minRow; d < r0 - 12; d++) delete rows[d];
    minRow = Math.max(minRow, r0 - 12);
    // 블록·별·하트
    var tt = st.t;
    for (i = Math.max(0, r0 - 3); i <= r0 + AHEAD; i++) {
      var r = rows[i]; if (!r) continue;
      var zc = i * RL + RL / 2, fy = floorY(zc);
      for (var k = 0; k < r.n; k++) if (r.blk[k]) { M.trs(wm, tileX(r, k), fy, zc, 0, 0, 0, 1); G.draw(meshes.blk[r.th], wm); }
      if (r.star >= 0) { M.trs(wm, tileX(r, r.star), fy + 0.75 + Math.sin(tt * 3 + i) * 0.08, zc, tt * 2.5 + i, 0, 0, 1); G.draw(meshes.star, wm, TH[r.th].glow ? { add: [0.15, 0.12, 0] } : G.NO); }
      if (r.heart >= 0) { M.trs(wm, tileX(r, r.heart), fy + 0.8 + Math.sin(tt * 3) * 0.1, zc, tt * 2, 0, 0, 1.1); G.draw(meshes.heart, wm); }
    }
    // 구슬
    var blink = st.inv > 0 && st.mode === 'play' && Math.floor(st.inv * 10) % 2 === 0;
    if (!blink) {
      M.trs(wm, st.x, st.y, st.z, 0, st.rx, -st.rz, 1);
      drawOut(skinMesh[save.skin] || skinMesh[0], wm);
    }
    // 그림자·입자
    if (!alphaB) { alphaB = new G.Batch(); addB = new G.Batch(); }
    var sup = support(st.x, st.z);
    if (sup && st.mode !== 'fall') {
      var hgt = Math.max(0, st.y - R - fz), a = Math.max(0, 0.35 - hgt * 0.12), ss = R * (1 + hgt * 0.15);
      alphaB.quad(st.x, fz + 0.03, st.z, ss, 0, 0, 0, -S * ss, ss, 0.1, 0.05, 0.15, a);
    }
    if (st.mode === 'play' || st.mode === 'demo') {
      if (st.ground && Math.random() < 0.35) P.push({ x: st.x + rnd(-0.2, 0.2), y: st.y - R * 0.7, z: st.z - 0.3, vx: rnd(-0.5, 0.5), vy: rnd(0.3, 1), vz: st.vz * 0.4, l: 0.35, m: 0.35, c: TH[st.th].glow ? [0.6, 1, 1] : [1, 1, 1], s: 0.07, add: true });
      if (st.boost > 0) burst(st.x, st.y, st.z - 0.4, 2, [0.5, 0.95, 1], 1, 0.3);
    }
    var DT = 1 / 60;
    for (i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.l -= DT;
      if (p.l <= 0) { P.splice(i, 1); continue; }
      p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; p.vy -= 4 * DT;
      var f = p.l / p.m, s2 = p.s * (0.5 + f * 0.5), B = p.add ? addB : alphaB;
      B.quad(p.x, p.y, p.z, cam.rx * s2, cam.ry * s2, cam.rz * s2, cam.ux * s2, cam.uy * s2, cam.uz * s2, p.c[0], p.c[1], p.c[2], f * (p.add ? 0.9 : 0.8));
    }
    G.flush(alphaB, vp, false); G.flush(addB, vp, true);
  }

  // 구슬 사진(고르는 창·첫 화면에 쓴다).
  function thumb(i, size) {
    var gl = G.gl, h = cv.height; size = Math.min(size, cv.width, h);
    gl.viewport(0, 0, size, size); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    var p = M.persp(new Float32Array(16), 0.55, 1, 0.1, 50), v = M.look(new Float32Array(16), 0, 1.1, -3.6, 0, 0, 0), m = new Float32Array(16);
    G.begin({ vp: M.mul(new Float32Array(16), p, v), light: LIGHT, amb: 0.62, dif: 0.6, fogC: [1, 1, 1], fog: [900, 1000] });
    M.trs(m, 0, 0, 0, 0.5, -0.45, 0.25, 0.95 / R);
    var gl2 = G.gl; gl2.depthMask(false); G.draw(skinMesh[i], m, { out: 0.018, flat: true, tint: OUT.tint }); gl2.depthMask(true); G.draw(skinMesh[i], m);
    var c2 = document.createElement('canvas'); c2.width = c2.height = size;
    c2.getContext('2d').drawImage(cv, 0, h - size, size, size, 0, 0, size, size);
    return c2.toDataURL();
  }

  // ---------- 창 ----------
  var SCR = ['home', 'skins', 'help', 'pause', 'over', 'nogl'];
  function show(id) { SCR.forEach(function (s) { $(s).classList.toggle('hide', s !== id); }); $('hud').classList.toggle('hide', !(st.mode === 'play' || st.mode === 'fall' || id === 'pause')); }
  function drawHearts() { var s = ''; for (var i = 0; i < 3; i++) s += '<i' + (i < st.hearts ? '' : ' class="off"') + '>❤️</i>'; $('hearts').innerHTML = s; }
  function drawStars() { $('runStars').textContent = st.stars; }
  var bannerT = 0;
  function banner(txt) { var b = $('banner'); b.textContent = txt; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(function () { b.classList.remove('on'); }, 1600); }
  var thumbs = [];
  function homeInfo() {
    $('bestN').textContent = save.best; $('walletN').textContent = save.wallet; $('walletN2').textContent = save.wallet;
    $('bSnd').textContent = save.mute ? '🔇' : '🔊';
    if (thumbs[save.skin]) $('pv').innerHTML = '<img alt="" src="' + thumbs[save.skin] + '">';
  }
  function go() {
    unlock(); begin(false); paused = false; show(null);
    drawHearts(); drawStars();
    $('bestTag').textContent = save.best ? '최고 ' + save.best + 'm' : '';
    var ar = document.querySelector('.arrows'); ar.classList.remove('fade'); setTimeout(function () { ar.classList.add('fade'); }, 4000);
    banner(TH[0].name);
    snd(523, 0.12, 'triangle', 0.1); setTimeout(function () { snd(784, 0.2, 'triangle', 0.1); }, 120);
  }
  SL.go = go;
  function toHome() { begin(true); paused = false; homeInfo(); show('home'); }
  function pause(on) {
    if (on && st.mode !== 'play') return;
    paused = on; keys = {}; ptrs = {}; arrows();
    show(on ? 'pause' : null);
  }
  function skinList() {
    var box = $('skinList'); box.innerHTML = '';
    SKINS.forEach(function (s, i) {
      var own = save.own.indexOf(i) >= 0, b = document.createElement('button');
      b.type = 'button';
      b.className = 'sk' + (i === save.skin ? ' on' : '') + (own ? '' : ' lock') + (!own && save.wallet >= s.p ? ' can' : '');
      b.innerHTML = '<img alt="" src="' + (thumbs[i] || '') + '"><b>' + s.n + '</b><small>' + (own ? (i === save.skin ? '쓰는 중' : '고르기') : '⭐ ' + s.p) + '</small>';
      b.addEventListener('click', function () {
        if (!own) {
          if (save.wallet < s.p) { snd(200, 0.15, 'square', 0.06); b.animate && b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return; }
          save.wallet -= s.p; save.own.push(i); snd(660, 0.3, 'triangle', 0.12, 1320);
        } else snd(520, 0.08, 'sine', 0.1);
        save.skin = i; store(); skinList(); homeInfo();
      });
      box.appendChild(b);
    });
    $('walletN2').textContent = save.wallet;
  }
  $('bGo').addEventListener('click', go);
  $('bSkins').addEventListener('click', function () { unlock(); skinList(); show('skins'); });
  $('bSkinBack').addEventListener('click', function () { homeInfo(); show('home'); });
  $('bHelp').addEventListener('click', function () { show('help'); });
  $('bHelpBack').addEventListener('click', function () { show('home'); });
  $('bSnd').addEventListener('click', function () { save.mute = !save.mute; store(); homeInfo(); unlock(); snd(600, 0.1); });
  $('bPause').addEventListener('click', function () { pause(true); });
  $('bResume').addEventListener('click', function () { pause(false); });
  $('bQuit').addEventListener('click', toHome);
  $('bAgain').addEventListener('click', go);
  $('bHome').addEventListener('click', toHome);

  // ---------- 시작 ----------
  var last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (!paused) {
      acc += dt;
      while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; }
      $('dist').textContent = Math.floor(st.z);
      if (st.mode === 'over' && st.overT > 0) { st.overT -= dt; if (st.overT <= 0) { homeInfo(); show('over'); } }
    }
    render();
  }
  function boot() {
    resize();
    if (!G.init(cv)) { show('nogl'); return; }
    window.addEventListener('resize', resize);
    makeMeshes();
    for (var i = 0; i < SKINS.length; i++) thumbs[i] = thumb(i, 300);
    begin(true); homeInfo(); show('home');
    requestAnimationFrame(frame);
    SL.ready = true;
  }
  SL.rows = function () { return rows; };
  SL.genTo = function (i) { genTo(i); };
  SL.gen = function () { return gen; };
  SL.SKINS = SKINS; SL.TH = TH; SL.support = support; SL.rowOf = rowOf; SL.tileX = tileX;
  boot();
})();
