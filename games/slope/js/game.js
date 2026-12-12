// 펭귄 미끄럼 — 끝없이 이어지는 얼음 미끄럼틀을 펭귄이 배로 쭉 미끄러져 내려간다.
// 조작: 화면 왼쪽·오른쪽을 꾹 누르면 그쪽으로(키보드 ← →).
// 길 양옆은 눈 둑이라 길 밖으로 떨어지지 않는다. 얼음 구멍(물)에 빠지거나 얼음덩이·눈사람·고드름에 부딪히면 하트가 준다.
// 길은 한 줄(가로 칸 여러 개)씩 만들어진다. 어느 줄이든 「안전한 칸」이 하나 있고, 그 칸은 바로 앞 몇 줄의 안전한 칸과
// 이어져 있다(구멍·장애물이 거기에는 절대 생기지 않는다). 그래서 언제나 지나갈 길이 있다.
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
  // v2 = 펭귄판. 구슬판(v 없음)에서 넘어오면 최고 기록·모은 수·소리만 가져오고 꾸미기는 새로 시작한다.
  var KEY = 'mini-arcade:slope:save';
  var save = { v: 2, best: 0, wallet: 0, skin: 0, own: [0], mute: false, runs: 0 }, old = null;
  try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (old && typeof old === 'object') {
    if (old.v === 2) { for (var sk in old) save[sk] = old[sk]; }
    else { save.best = old.best | 0; save.wallet = old.wallet | 0; save.mute = !!old.mute; save.runs = old.runs | 0; }
  }
  if (!Array.isArray(save.own)) save.own = [0];
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  if (old && old.v !== 2) store();
  SL.save = save;

  // ---------- 크기·규칙 ----------
  var RL = 2, TW = 1.6, S = 0.3, R = 0.42, GRAV = 26, CH = 16; // 줄 길이, 칸 너비, 내리막, 펭귄 크기(부딪힘), 중력, 덩어리 하나의 줄 수
  var AHEAD = 70, AIR = 0.75;                                    // 앞으로 보여 줄 줄 수, 점프대에서 공중에 떠 있는 시간
  var BANK = 0.42, WATER = 0.45;                                 // 눈 둑 높이, 물 깊이
  var LIGHT = (function () { var l = Math.hypot(0.4, 0.85, -0.35); return [0.4 / l, 0.85 / l, -0.35 / l]; })();
  function floorY(z) { return -S * z; }

  // ---------- 동네 ----------
  var THEME_LEN = 400;
  var TH = [
    { name: '🐧 얼음 언덕', sky: ['#6ec3ff', '#e6f6ff'], t: ['#d3f0ff', '#b4e3ff'], side: '#6aaee0', snow: '#f6fbff', water: '#2f86d6', rim: '#ffffff', deco: 'pine', amb: 0.64, dif: 0.48 },
    { name: '🌲 눈꽃 숲', sky: ['#78d2bf', '#eafff8'], t: ['#d6f8f3', '#b6ebe3'], side: '#58ada3', snow: '#f3fffc', water: '#269b9b', rim: '#ffffff', deco: 'forest', amb: 0.64, dif: 0.48 },
    { name: '🌅 노을 빙하', sky: ['#ff9a76', '#ffe4d2'], t: ['#ffe6ee', '#ffcedb'], side: '#d58aa0', snow: '#fff5f1', water: '#4a7fd0', rim: '#ffffff', deco: 'berg', amb: 0.64, dif: 0.48 },
    { name: '🌌 오로라 밤', sky: ['#0c1a45', '#2b5c8c'], t: ['#8fe3ff', '#64c7ef'], side: '#2f6ea0', snow: '#a8c2e8', water: '#163a73', rim: '#9ffcff', deco: 'crystal', amb: 0.7, dif: 0.42, glow: true },
    { name: '🏠 이글루 마을', sky: ['#58b8f0', '#dff3ff'], t: ['#e2f4ff', '#c4e7ff'], side: '#78acd6', snow: '#ffffff', water: '#2f7fd0', rim: '#ffffff', deco: 'igloo', amb: 0.64, dif: 0.48 }
  ];
  function thAt(z) { return Math.floor(Math.max(0, z) / THEME_LEN) % TH.length; }

  // ---------- 펭귄 꾸미기 ----------
  var SKINS = [
    { n: '꼬마 펭귄', p: 0, o: {} },
    { n: '빨간 목도리', p: 80, o: { scarf: '#ff4d5e' } },
    { n: '털모자', p: 200, o: { hat: '#4d8dff', pom: '#ffffff', scarf: '#ffd23f' } },
    { n: '황제 펭귄', p: 400, o: { back: '#3c4458', yel: '#ffc93c' } },
    { n: '선글라스', p: 650, o: { glasses: true, scarf: '#ff7ac6' } },
    { n: '분홍 펭귄', p: 1000, o: { back: '#ff7ab3', beak: '#ffb02e', hat: '#ffffff', pom: '#ff7ab3' } },
    { n: '왕관 펭귄', p: 1500, o: { crown: true, back: '#4b3fa8', scarf: '#ff4d5e' } }
  ];

  // ---------- 길 만들기 ----------
  var rows = {}, gen, minRow = 0;
  function diff(i) { return Math.min(1, i / 1400); }
  function resetGen() {
    rows = {}; minRow = 0;
    gen = { i: 0, cx: 0, n: 5, nT: 5, safe: 2, pat: 'start', left: 22, ph: 0, amp: 0, sub: 0, hist: [2, 2, 2, 2], lastWalk: 0, fishRun: 0, nextHeart: 180, nextItem: 110, itemK: 0, gap: 0, side: 1, side2: 1 };
  }
  function tileX(r, k) { return r.cx + (k - (r.n - 1) / 2) * TW; }
  function choosePat() {
    var d = diff(gen.i), list = ['plain', 'curve', 'curve', 'holes', 'blocks', 'blocks'];
    if (d > 0.05) list.push('gap', 'boost', 'narrow');
    if (d > 0.18) list.push('split', 'holes', 'gap', 'curveblocks');
    if (d > 0.35) list.push('curveholes', 'blocks', 'zigzag');
    if (d > 0.6) list.push('zigzag', 'curveholes', 'gap');
    var p = pick(list);
    if (p === gen.pat) p = pick(list);
    gen.pat = p; gen.sub = 0;
    switch (p) {
      case 'plain': gen.left = ri(5, 8); gen.nT = 5; break;
      case 'curve': case 'curveholes': case 'curveblocks':
        gen.left = ri(16, 24); gen.amp = rnd(0.22, 0.3 + d * 0.1) * (Math.random() < 0.5 ? -1 : 1); gen.ph = 0;
        gen.nT = 5; break;
      case 'narrow': gen.left = ri(8, 12); gen.nT = 3; break;
      case 'holes': case 'blocks': gen.left = ri(12, 18); gen.nT = pick([5, 5, 7]); break;
      case 'split': case 'zigzag': gen.left = ri(10, 14); gen.nT = 5; break;
      case 'gap': gen.gap = ri(2, 2 + Math.round(d)); gen.left = 1 + gen.gap + 11; gen.nT = gen.n; break;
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
  var GAPH = [0, 1.0, 1.45, 1.45, 1.0];   // 구멍 위 물고기 높이(점프 곡선을 따라)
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
    var r = { i: i, cx: gen.cx, n: n, t: [], blk: [], fish: -1, fh: 0, heart: -1, item: 0, th: thAt(i * RL), sf: 0, deco: null, gap: false, hole: false };
    for (k = 0; k < n; k++) { r.t.push(1); r.blk.push(0); }
    var s = gen.sub;
    if (p === 'holes' || p === 'curveholes') {
      if (s > 0) { walk(0.3); for (k = 0; k < n; k++) if (!kept(k) && Math.random() < 0.14 + 0.22 * d) r.t[k] = 0; }
    } else if (p === 'blocks' || p === 'curveblocks') {
      if (s > 0) {
        walk(0.35);
        if (s % 3 === 1) for (k = 0; k < n; k++) if (!kept(k) && Math.random() < 0.24 + 0.22 * d) r.blk[k] = ri(1, 3);
      }
    } else if (p === 'split') {
      var mid = (n - 1) / 2;
      if (s === 0) { gen.side = gen.safe < mid ? -1 : gen.safe > mid ? 1 : pick([-1, 1]); }
      else {
        if (gen.safe === mid) { gen.safe = mid + gen.side; gen.lastWalk = i; }
        if (s > 2) r.t[mid] = 0; // 앞 두 줄은 옆 길로 옮겨 갈 틈
      }
    } else if (p === 'zigzag') {
      if (s > 0) { walk(0.45); for (k = 0; k < n; k++) if (!kept(k)) r.t[k] = 0; }
    } else if (p === 'gap') {
      if (s === 0) for (k = 0; k < n; k++) r.t[k] = 2;
      else if (s <= gen.gap) { for (k = 0; k < n; k++) r.t[k] = 0; r.gap = true; r.fish = gen.safe; r.fh = GAPH[s] || 1; }
    } else if (p === 'boost') {
      if (s === 1) for (k = 0; k < n; k++) r.t[k] = 3;
    }
    for (k = 0; k < n; k++) if (!r.t[k]) r.hole = true;
    // 물고기: 안전한 칸 위에 줄지어 놓는다. 하트·자석·방울은 가끔.
    if (!r.gap && r.t[gen.safe] === 1 && !r.blk[gen.safe]) {
      if (gen.fishRun > 0) { r.fish = gen.safe; gen.fishRun--; }
      else if (Math.random() < 0.13) gen.fishRun = ri(4, 8);
      if (r.fish < 0) {
        if (i >= gen.nextHeart) { r.heart = gen.safe; gen.nextHeart = i + ri(160, 240); }
        else if (i >= gen.nextItem) { r.item = gen.itemK + 1; gen.itemK = 1 - gen.itemK; gen.nextItem = i + ri(150, 230); }
      }
    }
    r.sf = gen.safe;
    if (i % 2 === 0) { gen.side2 = -gen.side2; r.deco = { side: gen.side2, off: rnd(2.6, 15), kind: ri(0, 3), s: rnd(0.8, 1.5) }; }
    gen.hist.push(gen.safe); if (gen.hist.length > 4) gen.hist.shift();
    rows[i] = r; gen.i++; gen.left--; gen.sub++;
  }
  function genTo(i) { while (gen.i <= i) makeRow(); }
  function rowOf(z) { return Math.floor(z / RL); }
  function edgeL(r) { return tileX(r, r.n - 1) + TW / 2; }   // +x 쪽(화면 왼쪽) 끝
  function edgeR(r) { return tileX(r, 0) - TW / 2; }         // -x 쪽(화면 오른쪽) 끝

  // ---------- 그림 조각 ----------
  var chunks = {}, meshes = {}, peng = [];
  function buildChunk(c) {
    var mb = new K.MB(), D = 0.55, FAR = 46;
    for (var i = c * CH; i < (c + 1) * CH; i++) {
      var r = rows[i]; if (!r) continue;
      var th = TH[r.th], z0 = i * RL, z1 = z0 + RL, y0 = floorY(z0), y1 = floorY(z1), sd = K.hex(th.side), fr = K.shade(th.side, 1.18);
      var xl = edgeL(r), xr = edgeR(r), pv = rows[i - 1];
      // 물(구멍 아래)
      if (r.hole) mb.quad([xr, y0 - WATER, z0], [xl, y0 - WATER, z0], [xl, y1 - WATER, z1], [xr, y1 - WATER, z1], th.water, [0, 1, 0]);
      // 양옆 눈 둑: 안쪽 비탈 + 바깥으로 넓은 눈밭
      [[xl, 1], [xr, -1]].forEach(function (e) {
        var x = e[0], g = e[1], xb = x + g * 0.32;
        mb.quad([x, y0, z0], [x, y1, z1], [xb, y1 + BANK, z1], [xb, y0 + BANK, z0], K.shade(th.snow, 0.97), [-g * 0.35, 0.94, 0]);
        mb.quad([xb, y0 + BANK, z0], [xb, y1 + BANK, z1], [x + g * FAR, y1 + BANK, z1], [x + g * FAR, y0 + BANK, z0], th.snow, [0, 1, 0]);
        // 앞 줄보다 좁아진 곳: 둑 앞면을 막는다.
        if (pv) {
          var px = g > 0 ? edgeL(pv) : edgeR(pv);
          if ((px - x) * g > 0.01) mb.quad([x, y0, z0], [px, y0, z0], [px, y0 + BANK, z0], [x, y0 + BANK, z0], K.shade(th.snow, 0.93), [0, 0.8, -0.6]);
        }
      });
      for (var k = 0; k < r.n; k++) {
        var tt = r.t[k]; if (!tt) continue;
        var x = tileX(r, k), xa = x - TW / 2 + 0.02, xb2 = x + TW / 2 - 0.02;
        if (tt === 2) {
          // 점프대: 앞으로 갈수록 솟는 눈 비탈
          var col = '#ffe27a', h = 0.5;
          mb.quad([xa, y0, z0], [xb2, y0, z0], [xb2, y1 + h, z1], [xa, y1 + h, z1], col, [0, 1, 0]);
          mb.tri([xa, y0, z0], [xa, y1 + h, z1], [xa, y1 - D, z1], '#e0b84a', [-1, 0, 0]);
          mb.tri([xb2, y0, z0], [xb2, y1 - D, z1], [xb2, y1 + h, z1], '#e0b84a', [1, 0, 0]);
          mb.quad([xa, y1 + h, z1], [xb2, y1 + h, z1], [xb2, y1 - D, z1], [xa, y1 - D, z1], '#e0b84a', [0, 0, 1]);
          var zm = z0 + 1, ym = (y0 + y1 + h) / 2 + 0.03;
          mb.tri([x, ym + 0.12, zm + 0.4], [x + 0.45, ym - 0.1, zm - 0.3], [x - 0.45, ym - 0.1, zm - 0.3], '#ff9f1c', [0, 1, 0]);
          continue;
        }
        var top = tt === 3 ? '#5fd8ff' : ((i + k) & 1 ? th.t[0] : th.t[1]);
        mb.quad([xa, y0, z0], [xb2, y0, z0], [xb2, y1, z1], [xa, y1, z1], top, [0, 1, 0]);
        mb.quad([xa, y0, z0], [xa, y1, z1], [xa, y1 - D, z1], [xa, y0 - D, z0], sd, [-1, 0, 0]);
        mb.quad([xb2, y0, z0], [xb2, y1, z1], [xb2, y1 - D, z1], [xb2, y0 - D, z0], sd, [1, 0, 0]);
        mb.quad([xa, y0, z0], [xb2, y0, z0], [xb2, y0 - D, z0], [xa, y0 - D, z0], fr, [0, 0, -1]);
        // 얼음 반짝 줄(비스듬한 흰 줄)
        if (tt === 1 && (i * 7 + k * 3) % 5 === 0) {
          var sz = z0 + 0.5, sx = x + 0.3;
          mb.unlit = !!th.glow;
          mb.quad([sx - 0.5, floorY(sz) + 0.01, sz], [sx - 0.38, floorY(sz) + 0.01, sz], [sx + 0.12, floorY(sz + 0.9) + 0.01, sz + 0.9], [sx, floorY(sz + 0.9) + 0.01, sz + 0.9], th.glow ? '#c9f6ff' : '#ffffff', [0, 1, 0]);
          mb.unlit = false;
        }
        // 구멍 옆 가장자리 띠
        if (th.glow) mb.unlit = true;
        if (k < r.n - 1 && !r.t[k + 1]) mb.quad([xb2 - 0.12, y0 + 0.012, z0], [xb2, y0 + 0.012, z0], [xb2, y1 + 0.012, z1], [xb2 - 0.12, y1 + 0.012, z1], th.rim, [0, 1, 0]);
        if (k > 0 && !r.t[k - 1]) mb.quad([xa, y0 + 0.012, z0], [xa + 0.12, y0 + 0.012, z0], [xa + 0.12, y1 + 0.012, z1], [xa, y1 + 0.012, z1], th.rim, [0, 1, 0]);
        mb.unlit = false;
        // 가속판 화살표
        if (tt === 3) {
          [z0 + 0.55, z0 + 1.35].forEach(function (zz) {
            var yt = floorY(zz + 0.35) + 0.02, yb = floorY(zz - 0.3) + 0.02;
            mb.tri([x, yt, zz + 0.35], [x + 0.5, yb, zz - 0.3], [x, floorY(zz) + 0.02, zz], '#e8fbff', [0, 1, 0]);
            mb.tri([x, yt, zz + 0.35], [x, floorY(zz) + 0.02, zz], [x - 0.5, yb, zz - 0.3], '#e8fbff', [0, 1, 0]);
          });
        }
      }
      if (r.deco) deco(mb, r, th);
    }
    return G.mesh(mb);
  }
  // 눈밭 위 꾸미개(동네마다 다르다).
  function deco(mb, r, th) {
    var d = r.deco, z = r.i * RL + 1, s = d.s;
    var x = (d.side > 0 ? edgeL(r) : edgeR(r)) + d.side * (0.9 + d.off), y = floorY(z) + BANK;
    if (th.deco === 'pine' || th.deco === 'forest') {
      var gc = th.deco === 'pine' ? ['#2f9e6a', '#3cb27a'] : ['#3f8f7a', '#56a88f'];
      mb.cyl(x, y, z, 0.18 * s, 0.14 * s, 0.6 * s, '#8a5a35', 6);
      for (var j = 0; j < 3; j++) {
        var yy = y + (0.5 + j * 0.75) * s, rr = (1.1 - j * 0.28) * s;
        mb.cyl(x, yy, z, rr, 0, 1.1 * s, gc[j & 1], 8);
        mb.cyl(x, yy + 0.55 * s, z, rr * 0.5, 0, 0.55 * s, '#ffffff', 8);
      }
      if (th.deco === 'forest' && d.kind === 1) { mb.ball(x + 1.3 * s, y + 0.15, z + 0.6, 0.55 * s, 0.3 * s, 0.5 * s, '#ffffff', 10); }
    } else if (th.deco === 'berg') {
      mb.cyl(x, y - 0.2, z, 1.6 * s, 0.35 * s, 2.6 * s, d.kind & 1 ? '#bfe9ff' : '#ffe0ea', 5);
      mb.cyl(x + 1.2 * s, y - 0.2, z + 0.8, 1.0 * s, 0.2 * s, 1.6 * s, '#ffffff', 5);
    } else if (th.deco === 'crystal') {
      var cc = ['#9ffcff', '#c39bff', '#ff9ccb', '#ffe66d'];
      mb.unlit = true;
      mb.cyl(x, y - 0.1, z, 0.45 * s, 0, 2.2 * s, cc[d.kind], 5);
      mb.cyl(x + 0.6 * s, y - 0.1, z + 0.3, 0.3 * s, 0, 1.3 * s, cc[(d.kind + 1) % 4], 5);
      mb.unlit = false;
    } else {
      if (d.kind < 2) {
        // 이글루
        mb.ball(x, y, z, 1.3 * s, 1.0 * s, 1.3 * s, '#ffffff', 14);
        mb.ball(x - d.side * 0.9 * s, y + 0.1, z - 0.6 * s, 0.45 * s, 0.5 * s, 0.45 * s, '#ffffff', 10);
        mb.ball(x - d.side * 1.2 * s, y + 0.1, z - 0.85 * s, 0.2 * s, 0.35 * s, 0.12 * s, '#3a4a6a', 8);
      } else {
        // 작은 눈사람
        mb.ball(x, y + 0.4 * s, z, 0.45 * s, 0.42 * s, 0.45 * s, '#ffffff', 10);
        mb.ball(x, y + 1.0 * s, z, 0.32 * s, 0.3 * s, 0.32 * s, '#ffffff', 10);
        mb.cyl(x, y + 1.0 * s, z - 0.4 * s, 0, 0.06 * s, 0.25 * s, '#ff8a1c', 6, 'z');
      }
    }
  }
  // 펭귄(배를 깔고 엎드린 모양). 머리가 +z, 등이 +y. 날개는 따로 만들어 펄럭인다.
  function penguinMesh(o) {
    var mb = new K.MB(), bk = o.back || '#2d3350', wh = '#ffffff', bc = o.beak || '#ff9f1c', ink = '#1c1c2a';
    mb.ball(0, 0, 0, 0.4, 0.3, 0.62, bk, 18);
    mb.ball(0, -0.07, 0.05, 0.35, 0.25, 0.57, wh, 16);
    mb.ball(0, 0.03, -0.6, 0.13, 0.06, 0.12, bk, 8);
    mb.ball(0.14, -0.1, -0.66, 0.09, 0.04, 0.15, bc, 8); mb.ball(-0.14, -0.1, -0.66, 0.09, 0.04, 0.15, bc, 8);
    mb.ball(0, 0.13, 0.58, 0.3, 0.28, 0.28, bk, 16);
    mb.ball(0, 0.08, 0.68, 0.235, 0.2, 0.2, wh, 14);
    if (o.yel) { mb.ball(0.22, 0.1, 0.64, 0.06, 0.12, 0.09, o.yel, 8); mb.ball(-0.22, 0.1, 0.64, 0.06, 0.12, 0.09, o.yel, 8); }
    if (o.glasses) {
      mb.ball(0.1, 0.17, 0.86, 0.09, 0.07, 0.03, ink, 10); mb.ball(-0.1, 0.17, 0.86, 0.09, 0.07, 0.03, ink, 10);
      mb.box(0, 0.19, 0.875, 0.08, 0.025, 0.02, ink);
    } else {
      [1, -1].forEach(function (g) {
        mb.ball(g * 0.1, 0.17, 0.84, 0.068, 0.075, 0.05, wh, 10);
        mb.ball(g * 0.1, 0.165, 0.885, 0.04, 0.046, 0.02, ink, 8);
        mb.ball(g * 0.088, 0.19, 0.9, 0.014, 0.014, 0.01, wh, 5);
      });
    }
    mb.ball(0.17, 0.03, 0.8, 0.05, 0.035, 0.03, '#ffa3b8', 6); mb.ball(-0.17, 0.03, 0.8, 0.05, 0.035, 0.03, '#ffa3b8', 6);
    mb.cyl(0, 0.07, 0.94, 0.075, 0, 0.16, bc, 8, 'z');
    if (o.scarf) {
      mb.cyl(0, 0.08, 0.36, 0.33, 0.33, 0.13, o.scarf, 14, 'z');
      mb.box(0.13, 0.29, 0.12, 0.11, 0.04, 0.38, o.scarf);
      mb.box(0.13, 0.3, -0.08, 0.13, 0.045, 0.05, K.shade(o.scarf, 0.8));
    }
    if (o.hat) {
      mb.ball(0, 0.3, 0.57, 0.27, 0.16, 0.26, o.hat, 14);
      mb.cyl(0, 0.25, 0.57, 0.285, 0.285, 0.07, o.pom || '#ffffff', 14);
      mb.ball(0, 0.47, 0.55, 0.085, 0.085, 0.085, o.pom || '#ffffff', 8);
    }
    if (o.crown) {
      mb.cyl(0, 0.34, 0.57, 0.16, 0.18, 0.12, '#ffd23f', 10);
      for (var j = 0; j < 5; j++) { var a = j * Math.PI * 2 / 5; mb.ball(Math.cos(a) * 0.16, 0.48, 0.57 + Math.sin(a) * 0.16, 0.035, 0.05, 0.035, '#ffd23f', 6); }
      mb.ball(0, 0.4, 0.75, 0.04, 0.04, 0.02, '#ff4d6d', 6);
    }
    return G.mesh(mb);
  }
  function flipperMesh(o, g) {
    var mb = new K.MB();
    mb.ball(g * 0.2, 0, 0, 0.24, 0.05, 0.13, o.back || '#2d3350', 10);
    return G.mesh(mb);
  }
  function fishMesh() {
    var mb = new K.MB(), c = '#ff9f43', t = '#ff7a2e';
    mb.ball(0, 0, 0, 0.09, 0.2, 0.3, c, 12);
    mb.ball(0, -0.06, 0.03, 0.07, 0.12, 0.22, '#ffd59e', 10);
    mb.tri([0, 0, -0.24], [0, 0.22, -0.5], [0, -0.22, -0.5], t, [1, 0, 0]);
    mb.tri([0, 0, -0.24], [0, -0.22, -0.5], [0, 0.22, -0.5], t, [-1, 0, 0]);
    mb.tri([0, 0.16, -0.02], [0, 0.3, -0.12], [0, 0.18, 0.12], t, [1, 0, 0]);
    mb.ball(0.075, 0.06, 0.17, 0.03, 0.035, 0.03, '#1c1c2a', 6); mb.ball(-0.075, 0.06, 0.17, 0.03, 0.035, 0.03, '#1c1c2a', 6);
    return G.mesh(mb);
  }
  function heartMesh() {
    var mb = new K.MB(), c = '#ff4d6d';
    mb.ball(0.16, 0.1, 0, 0.22, 0.22, 0.17, c, 12); mb.ball(-0.16, 0.1, 0, 0.22, 0.22, 0.17, c, 12);
    mb.cyl(0, -0.4, 0, 0, 0.36, 0.48, c, 12);
    mb.ball(0.18, 0.2, 0.12, 0.06, 0.06, 0.04, '#ffd1dc', 6);
    return G.mesh(mb);
  }
  function magnetMesh() {
    var mb = new K.MB(), c = '#ff4d5e';
    mb.cyl(0.17, -0.3, 0, 0.09, 0.09, 0.42, c, 8); mb.cyl(-0.17, -0.3, 0, 0.09, 0.09, 0.42, c, 8);
    mb.cyl(0.17, -0.44, 0, 0.095, 0.095, 0.14, '#eef3fb', 8); mb.cyl(-0.17, -0.44, 0, 0.095, 0.095, 0.14, '#eef3fb', 8);
    mb.box(0, 0.17, 0, 0.53, 0.17, 0.18, c);
    return G.mesh(mb);
  }
  function bubbleMesh() {
    var mb = new K.MB();
    mb.cyl(0, 0, 0, 0.38, 0.38, 0.1, '#4da6ff', 18, 'z', '#8fd0ff');
    mb.cyl(0, 0, -0.06, 0.26, 0.26, 0.04, '#ffffff', 18, 'z', '#ffffff');
    mb.cyl(0, 0, -0.08, 0.15, 0.15, 0.04, '#ffd23f', 5, 'z', '#ffd23f');
    return G.mesh(mb);
  }
  // 장애물 1 얼음덩이 · 2 눈사람 · 3 고드름 무더기 (앞이 -z, 플레이어 쪽)
  function obstacleMeshes() {
    var a = new K.MB();
    a.ball(0, 0.02, 0, 0.75, 0.15, 0.7, '#ffffff', 10);
    a.box(0, 0.5, 0, 1.15, 1.0, 1.1, '#b4ebff', '#f2fdff');
    a.box(-0.22, 0.62, -0.56, 0.42, 0.5, 0.02, '#ffffff');
    a.box(0.3, 0.35, -0.56, 0.16, 0.25, 0.02, '#ffffff');
    var b = new K.MB();
    b.ball(0, 0.38, 0, 0.5, 0.45, 0.5, '#ffffff', 12);
    b.ball(0, 0.98, 0, 0.36, 0.33, 0.36, '#ffffff', 12);
    b.ball(0, 1.42, 0, 0.26, 0.25, 0.26, '#ffffff', 12);
    b.cyl(0, 1.2, 0, 0.3, 0.3, 0.1, '#ff4d5e', 12);
    b.cyl(0, 1.62, 0, 0.2, 0.2, 0.05, '#2b2b38', 10); b.cyl(0, 1.66, 0, 0.13, 0.13, 0.22, '#2b2b38', 10);
    b.cyl(0, 1.4, -0.32, 0, 0.06, 0.24, '#ff8a1c', 6, 'z');
    b.ball(0.09, 1.5, -0.22, 0.035, 0.035, 0.02, '#2b2b38', 6); b.ball(-0.09, 1.5, -0.22, 0.035, 0.035, 0.02, '#2b2b38', 6);
    b.ball(0, 0.98, -0.35, 0.04, 0.04, 0.02, '#2b2b38', 6); b.ball(0, 0.5, -0.48, 0.045, 0.045, 0.02, '#2b2b38', 6);
    var c = new K.MB();
    c.ball(0, 0.02, 0, 0.75, 0.15, 0.7, '#ffffff', 10);
    c.cyl(0, 0, 0, 0.3, 0, 1.35, '#bdeeff', 6);
    c.cyl(0.33, 0, 0.12, 0.22, 0, 0.95, '#9fe0ff', 6);
    c.cyl(-0.32, 0, -0.1, 0.24, 0, 1.05, '#d8f6ff', 6);
    c.cyl(0.05, 0, -0.35, 0.17, 0, 0.7, '#e8faff', 6);
    return [G.mesh(a), G.mesh(b), G.mesh(c)];
  }
  function makeMeshes() {
    meshes.fish = fishMesh(); meshes.heart = heartMesh(); meshes.mag = magnetMesh(); meshes.bub = bubbleMesh();
    meshes.blk = obstacleMeshes();
    peng = SKINS.map(function (s) { return { body: penguinMesh(s.o), fl: flipperMesh(s.o, 1), fr: flipperMesh(s.o, -1) }; });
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
  function squeak() { snd(880, 0.09, 'square', 0.05, 1320); setTimeout(function () { snd(1180, 0.08, 'square', 0.045, 1600); }, 80); }

  // ---------- 상태 ----------
  var st = { mode: 'menu', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: false, hearts: 3, inv: 0, fish: 0, t: 0, boost: 0, fallT: 0, shake: 0, th: 0, overT: 0, demo: true,
    spin: 0, trick: false, dizzy: 0, mag: 0, shield: false, combo: 0, comboT: 0, best: 0, steer: 0, splashed: false };
  SL.st = st; SL.auto = false;
  var P = [];   // 반짝이·눈가루·물보라
  function burst(x, y, z, n, col, sp, life, add, sz) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, b = rnd(-0.3, 1);
      P.push({ x: x, y: y, z: z, vx: Math.cos(a) * sp * rnd(0.4, 1), vy: b * sp, vz: Math.sin(a) * sp * rnd(0.4, 1) + st.vz * 0.95, l: life, m: life, c: col, s: sz || rnd(0.09, 0.17), add: add !== false });
    }
  }

  function begin(demo) {
    resetGen(); clearChunks(); P.length = 0;
    genTo(AHEAD + CH * 2);
    var r = rows[2];
    st.demo = !!demo; st.mode = demo ? 'demo' : 'play';
    st.x = tileX(r, r.sf); st.z = 2 * RL + 1; st.y = floorY(st.z) + R; st.vx = 0; st.vy = 0; st.vz = 9;
    st.hearts = 3; st.inv = demo ? 0 : 1; st.fish = 0; st.t = 0; st.boost = 0; st.fallT = 0; st.shake = 0; st.th = 0; st.ground = true; st.overT = 0;
    st.spin = 0; st.trick = false; st.dizzy = 0; st.mag = 0; st.shield = false; st.combo = 0; st.comboT = 0; st.steer = 0; st.splashed = false;
    camX = st.x;
    applyTheme(0, true);
    hudPw();
  }
  SL.begin = begin;

  // 발밑: 칸이 있으면 그 칸, 길 바깥(눈 둑)이면 둑, 구멍이면 null.
  function support(x, z) {
    var r = rows[rowOf(z)]; if (!r) return null;
    var k = Math.round((x - r.cx) / TW + (r.n - 1) / 2);
    if (k < 0 || k >= r.n) return { r: r, k: -1, t: 1 };
    if (!r.t[k]) {
      // 구멍 가장자리에 살짝 걸친 것은 옆 칸이 받쳐 준다.
      var kk = x > tileX(r, k) ? k + 1 : k - 1;
      if (kk >= 0 && kk < r.n && r.t[kk] && Math.abs(x - tileX(r, kk)) < TW / 2 + R * 0.3) return { r: r, k: kk, t: r.t[kk] };
      if (kk < 0 || kk >= r.n) { if (Math.abs(x - tileX(r, k)) > TW / 2 - R * 0.3) return { r: r, k: -1, t: 1 }; }
      return null;
    }
    return { r: r, k: k, t: r.t[k] };
  }
  function autoSteer() {
    var r = rows[rowOf(st.z) + 1] || rows[rowOf(st.z)];
    if (!r) return 0;
    var tx = tileX(r, r.sf);
    return clamp((st.x - tx) * 1.6 + st.vx * 0.3, -1, 1);
  }
  function hurt() {
    st.hearts--; st.inv = 1.8; st.shake = 0.35; st.dizzy = 0.9; st.combo = 0; st.comboT = 0; hudCombo();
    snd(180, 0.3, 'triangle', 0.2, 80);
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
    drawHearts();
  }
  function startFall() {
    if (st.mode === 'demo') { begin(true); return; }
    st.mode = 'fall'; st.fallT = 1.1; st.splashed = false; st.combo = 0; st.comboT = 0; hudCombo();
    if (st.shield) { st.shield = false; hudPw(); pop('🛡️ 방패가 구해 줬어요!'); }
    else { st.hearts--; drawHearts(); }
    snd(620, 0.5, 'sine', 0.12, 160);
  }
  function respawn() {
    var i = rowOf(st.z) + 2, r;
    for (var tries = 0; tries < 60; tries++, i++) { genTo(i + 2); r = rows[i]; if (r.t[r.sf] === 1 && !r.blk[r.sf] && !rows[i + 1].gap && !rows[i + 1].hole) break; }
    st.x = tileX(r, r.sf); st.z = i * RL + 1; st.y = floorY(st.z) + R + 1.2; st.vx = 0; st.vy = 0; st.vz = Math.max(9, st.vz * 0.6);
    st.inv = 2; st.mode = 'play'; st.ground = false; st.spin = 0; st.trick = false; camX = st.x;
    burst(st.x, st.y, st.z, 14, [1, 1, 0.85], 3, 0.6);
  }
  function gameOver() {
    st.mode = 'over'; st.overT = 1.0;
    var m = Math.floor(st.z), rec = m > save.best;
    if (rec) save.best = m;
    save.wallet += st.fish; save.runs++; store();
    if (window.Net && Net.ok && Net.score) { try { Net.score('slope', save.best); } catch (e) {} }
    $('overTitle').textContent = rec ? '🎉 새 기록!' : '쭉~ 잘 미끄러졌어요!';
    $('overDist').textContent = m;
    var nx = nextSkin();
    $('overInfo').textContent = '🐟 ' + st.fish + '마리 모았어요 (모두 ' + save.wallet + '마리)\n최고 콤보 ' + st.best + ' · 최고 기록 ' + save.best + 'm' + (nx ? '\n「' + nx.n + '」까지 🐟 ' + Math.max(0, nx.p - save.wallet) + '마리' : '');
    snd(rec ? 660 : 392, 0.5, 'triangle', 0.16, rec ? 990 : 262);
  }
  function nextSkin() { for (var i = 0; i < SKINS.length; i++) if (save.own.indexOf(i) < 0) return SKINS[i]; return null; }
  function gotFish(x, y, z) {
    st.fish++;
    if (st.comboT > 0) st.combo++; else st.combo = 1;
    st.comboT = 1.6; if (st.combo > st.best) st.best = st.combo;
    burst(x, y, z, 6, [1, 0.78, 0.35], 2, 0.3, true, 0.09);
    snd(700 + Math.min(st.combo, 12) * 45, 0.1, 'sine', 0.09);
    if (st.mode === 'play' && st.combo % 10 === 0) { st.fish += 5; pop('콤보 ' + st.combo + '! 🐟+5'); snd(988, 0.3, 'triangle', 0.1, 1480); }
    drawFish(); hudCombo();
  }

  function step(dt) {
    st.t += dt;
    if (st.inv > 0) st.inv -= dt;
    if (st.shake > 0) st.shake -= dt;
    if (st.dizzy > 0) st.dizzy -= dt;
    if (st.comboT > 0) { st.comboT -= dt; if (st.comboT <= 0) { st.combo = 0; hudCombo(); } }
    if (st.mag > 0) { st.mag -= dt; if (st.mag <= 0) hudPw(); }
    if (st.mode === 'over') { st.vz *= Math.exp(-2.5 * dt); st.z += st.vz * dt; var fo = floorY(st.z) + R; st.y = Math.max(fo, st.y + (st.vy -= GRAV * dt) * dt); return; }
    if (st.mode === 'fall') {
      var wl = floorY(st.z) - WATER;
      st.z += st.vz * 0.3 * dt;
      if (st.y > wl) { st.vy -= GRAV * dt; st.y += st.vy * dt; }
      if (st.y <= wl) {
        if (!st.splashed) { st.splashed = true; burst(st.x, wl + 0.1, st.z, 26, [0.75, 0.92, 1], 4.5, 0.7, false, 0.16); snd(300, 0.35, 'sawtooth', 0.05, 90); }
        st.y -= 0.7 * dt; st.vy = 0;
      }
      st.fallT -= dt;
      if (st.fallT <= 0) { if (st.hearts > 0) respawn(); else gameOver(); }
      return;
    }
    genTo(rowOf(st.z) + AHEAD);
    var steer = (SL.auto || st.mode === 'demo') ? autoSteer() : inputSteer();
    st.steer = steer;
    var target = (st.mode === 'demo' ? 11 : 11 + 9 * (1 - Math.exp(-st.z / 1800))) + (st.boost > 0 ? 7 : 0);
    st.vz += (target - st.vz) * Math.min(1, dt * (st.boost > 0 ? 4 : 1.2));
    if (st.boost > 0) st.boost -= dt;
    var ctl = st.ground ? 1 : 0.6;
    st.vx += -steer * 48 * ctl * dt;
    st.vx *= Math.exp(-(st.ground ? 4.5 : 1.4) * dt);
    st.vx = clamp(st.vx, -10, 10);
    st.x += st.vx * dt; st.z += st.vz * dt;
    st.vy -= GRAV * dt; st.y += st.vy * dt;
    if (st.spin > 0) st.spin -= dt;
    // 눈 둑: 길 밖으로 못 나간다(부드럽게 밀어 넣는다).
    var rw = rows[rowOf(st.z)];
    if (rw) {
      var hi = edgeL(rw) - R * 0.8, lo = edgeR(rw) + R * 0.8, ov;
      if (st.x > hi) { ov = st.x - hi; st.x -= ov > 0.25 ? ov * Math.min(1, dt * 14) : ov; if (st.vx > 3) bump(1); if (st.vx > 0) st.vx = -st.vx * 0.25; }
      else if (st.x < lo) { ov = lo - st.x; st.x += ov > 0.25 ? ov * Math.min(1, dt * 14) : ov; if (st.vx < -3) bump(-1); if (st.vx < 0) st.vx = -st.vx * 0.25; }
    }
    var fy = floorY(st.z), sup = support(st.x, st.z);
    if (sup && st.y <= fy + R + 0.03 && st.y > fy + R - 0.8) {
      if (!st.ground && st.vy < -S * st.vz - 5) { burst(st.x, fy + 0.05, st.z, 8, [1, 1, 1], 2.5, 0.4, false); snd(220, 0.08, 'sine', 0.12); }
      if (!st.ground && st.trick) { st.trick = false; if (st.mode === 'play') { st.fish += 2; drawFish(); pop('빙글~ 🐟+2'); } }
      st.y = fy + R; st.vy = -S * st.vz; st.ground = true;
      if (sup.t === 2) {
        st.vy = GRAV * AIR / 2 - S * st.vz; st.ground = false; st.spin = AIR; st.trick = true;
        squeak(); burst(st.x, fy + 0.4, st.z + 0.5, 14, [1, 0.9, 0.5], 4, 0.5);
      } else if (sup.t === 3 && st.boost < 0.9) { st.boost = 1.3; snd(500, 0.4, 'sawtooth', 0.05, 1400); }
    } else st.ground = false;
    if (!sup && st.y < fy + R - 0.8) { startFall(); return; }
    // 장애물·물고기·하트·아이템
    var r0 = rowOf(st.z), grab = st.mag > 0 ? 3.6 : 1.1;
    for (var i = r0 - 1; i <= r0 + (st.mag > 0 ? 3 : 1); i++) {
      var r = rows[i]; if (!r) continue;
      var zc = i * RL + RL / 2;
      if (i <= r0 + 1) for (var k = 0; k < r.n; k++) {
        if (!r.blk[k]) continue;
        var bx = tileX(r, k);
        if (Math.abs(st.x - bx) < TW * 0.37 + R * 0.7 && Math.abs(st.z - zc) < RL * 0.3 + R * 0.7 && st.y - floorY(zc) < 1.15 + R * 0.6) {
          var kind = r.blk[k]; r.blk[k] = 0;
          burst(bx, floorY(zc) + 0.6, zc, 22, kind === 2 ? [1, 1, 1] : [0.7, 0.9, 1], 5, 0.7, false);
          if (st.mode === 'demo') continue;
          if (st.shield) { st.shield = false; hudPw(); pop('🛡️ 펑!'); snd(700, 0.2, 'sine', 0.1, 300); st.inv = 0.6; }
          else if (st.inv <= 0) { hurt(); st.vz *= 0.5; st.vx *= -0.4; if (st.hearts <= 0) { gameOver(); return; } }
        }
      }
      if (r.fish >= 0) {
        var sx = tileX(r, r.fish), sy = floorY(zc) + 0.7 + r.fh;
        var dd = Math.hypot(st.x - sx, (st.y - sy) * (st.mag > 0 ? 0.4 : 1), st.z - zc);
        if (dd < grab) { r.fish = -1; gotFish(sx, sy, zc); if (st.mag > 0) burst(sx, sy, zc, 4, [0.6, 0.8, 1], 1.5, 0.3); }
      }
      if (i > r0 + 1) continue;
      if (r.heart >= 0) {
        var hx = tileX(r, r.heart), hy = floorY(zc) + 0.8;
        if (Math.hypot(st.x - hx, st.y - hy, st.z - zc) < 1.1) {
          r.heart = -1; burst(hx, hy, zc, 14, [1, 0.4, 0.5], 3, 0.6);
          if (st.mode !== 'demo') { if (st.hearts < 3) { st.hearts++; drawHearts(); } else { st.fish += 5; drawFish(); pop('❤️ 가득! 🐟+5'); } }
          snd(660, 0.25, 'triangle', 0.12, 1320);
        }
      }
      if (r.item) {
        var ix = tileX(r, r.sf), iy = floorY(zc) + 0.8;
        if (Math.hypot(st.x - ix, st.y - iy, st.z - zc) < 1.2) {
          if (st.mode !== 'demo') {
            if (r.item === 1) { st.mag = 8; pop('🧲 자석! 물고기가 따라와요'); } else { st.shield = true; pop('🛡️ 방패! 한 번 지켜 줘요'); }
            hudPw();
          }
          r.item = 0; burst(ix, iy, zc, 16, [0.6, 0.95, 1], 3.5, 0.6);
          snd(523, 0.12, 'triangle', 0.1); setTimeout(function () { snd(784, 0.18, 'triangle', 0.1); }, 100);
        }
      }
    }
    var th = thAt(st.z);
    if (th !== st.th) { applyTheme(th); if (st.mode === 'play') { banner(TH[th].name); snd(784, 0.5, 'triangle', 0.1, 1568); } }
  }
  SL.step = step;
  var bumpT = 0;
  function bump(g) {
    if (st.t - bumpT < 0.25) return; bumpT = st.t;
    burst(st.x + g * 0.4, st.y, st.z, 8, [1, 1, 1], 2, 0.35, false, 0.12);
    snd(160, 0.08, 'sine', 0.08);
  }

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
  var vp = new Float32Array(16), proj = new Float32Array(16), view = new Float32Array(16), wm = new Float32Array(16), lm = new Float32Array(16), fm = new Float32Array(16), cam = {};
  var env = { vp: vp, light: LIGHT, amb: 0.62, dif: 0.5, fogC: [1, 1, 1], fog: [70, 135] };
  var OUT = { out: 0.03, flat: true, tint: [0.16, 0.2, 0.34] };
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
  // 펭귄 하나 그리기(몸 + 날개 둘). flap: 날개 든 각도.
  function drawPeng(pm, mat, flapL, flapR) {
    drawOut(pm.body, mat);
    M.trs(lm, 0.26, 0.04, 0.12, 0, 0, flapL); M.mul(fm, mat, lm); drawOut(pm.fl, fm);
    M.trs(lm, -0.26, 0.04, 0.12, 0, 0, -flapR); M.mul(fm, mat, lm); drawOut(pm.fr, fm);
  }
  function render(fdt) {
    var gl = G.gl, w = cv.width, h = cv.height, asp = w / h, i;
    for (i = 0; i < 3; i++) env.fogC[i] += (fogT[i] - env.fogC[i]) * 0.05;
    camX += (st.x - camX) * 0.12;
    var fz = floorY(st.z), sh = st.shake > 0 ? st.shake * 0.5 : 0;
    var back = asp < 0.8 ? 7.2 : 6.2, upY = asp < 0.8 ? 4.0 : 3.4;
    var ex = camX + rnd(-sh, sh), ey = fz + upY + rnd(-sh, sh), ez = st.z - back;
    M.persp(proj, asp < 0.8 ? 1.15 : 0.98, asp, 0.1, 180);
    M.look(view, ex, ey, ez, camX * 0.85 + st.x * 0.15, floorY(st.z + 9) + 0.3, st.z + 9, cam);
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
    // 장애물·물고기·하트·아이템
    var tt = st.t;
    for (i = Math.max(0, r0 - 1); i <= r0 + AHEAD; i++) {
      var r = rows[i]; if (!r) continue;
      var zc = i * RL + RL / 2, fy = floorY(zc), glow = TH[r.th].glow;
      for (var k = 0; k < r.n; k++) if (r.blk[k]) { M.trs(wm, tileX(r, k), fy, zc, 0, 0, 0, 1); G.draw(meshes.blk[r.blk[k] - 1], wm, glow ? { add: [0.05, 0.12, 0.2] } : G.NO); }
      if (r.fish >= 0) {
        var fx = tileX(r, r.fish), fyy = fy + 0.7 + r.fh + Math.sin(tt * 4 + i) * 0.08;
        if (st.mag > 0 && i > r0 && i <= r0 + 3) fx += (st.x - fx) * 0.15 * (r0 + 4 - i);
        M.trs(wm, fx, fyy, zc, tt * 3 + i, 0, Math.sin(tt * 6 + i) * 0.25, 1.15); G.draw(meshes.fish, wm, glow ? { add: [0.15, 0.08, 0] } : G.NO);
      }
      if (r.heart >= 0) { M.trs(wm, tileX(r, r.heart), fy + 0.8 + Math.sin(tt * 3) * 0.1, zc, tt * 2, 0, 0, 1.1); G.draw(meshes.heart, wm); }
      if (r.item) { M.trs(wm, tileX(r, r.sf), fy + 0.85 + Math.sin(tt * 3) * 0.12, zc, tt * 2.2, 0, 0, 1.15); G.draw(r.item === 1 ? meshes.mag : meshes.bub, wm, { add: [0.12, 0.12, 0.15] }); }
    }
    // 펭귄
    var blink = st.inv > 0 && st.mode === 'play' && Math.floor(st.inv * 10) % 2 === 0;
    var sunk = st.mode === 'fall' && st.splashed && st.fallT < 0.55;
    if (!blink && !sunk) {
      var pm = peng[save.skin] || peng[0];
      var yaw = clamp(Math.atan2(st.vx, Math.max(4, st.vz)) * 0.9, -0.6, 0.6) + (st.dizzy > 0 ? Math.sin(tt * 30) * 0.35 * st.dizzy : 0);
      var pitch = st.ground ? 0.29 : clamp(0.29 - st.vy * 0.025, -0.25, 0.7);
      var roll = -st.vx * 0.04 + (st.spin > 0 ? Math.PI * 2 * (1 - st.spin / AIR) : 0);
      if (st.mode === 'over') { pitch = 0.29; roll = 0; }
      M.trs(wm, st.x, st.y - R + 0.36, st.z, yaw, pitch, roll, 1.2);
      var air = !st.ground && st.mode !== 'over';
      var fb = air ? 0.55 + Math.sin(tt * 28) * 0.5 : 0.1 + Math.sin(tt * 7) * 0.1;
      // 꺾는 쪽 반대 날개를 들어 균형을 잡는다
      var fl = fb + (st.steer > 0 ? 0.35 : 0), fr = fb + (st.steer < 0 ? 0.35 : 0);
      drawPeng(pm, wm, fl, fr);
    }
    // 그림자·입자
    if (!alphaB) { alphaB = new G.Batch(); addB = new G.Batch(); }
    var sup = support(st.x, st.z);
    if (sup && st.mode !== 'fall') {
      var hgt = Math.max(0, st.y - R - fz), a = Math.max(0, 0.32 - hgt * 0.1), ss = 0.5 * (1 + hgt * 0.15);
      alphaB.quad(st.x, fz + 0.03, st.z, ss, 0, 0, 0, -S * ss * 1.4, ss * 1.4, 0.1, 0.15, 0.3, a);
    }
    if (st.mode === 'play' || st.mode === 'demo') {
      if (st.ground) {
        var spray = 0.5 + Math.abs(st.steer) * 0.5;
        if (Math.random() < spray) P.push({ x: st.x + rnd(-0.3, 0.3), y: st.y - R + 0.1, z: st.z - 0.7, vx: rnd(-1.2, 1.2) + st.vx * 0.3, vy: rnd(0.5, 1.6), vz: st.vz * 0.85, l: 0.32, m: 0.32, c: TH[st.th].glow ? [0.7, 0.95, 1] : [1, 1, 1], s: 0.09, add: false });
      }
      if (st.boost > 0) burst(st.x, st.y, st.z - 0.6, 2, [0.5, 0.95, 1], 1, 0.3);
      if (st.mag > 0 && Math.random() < 0.5) { var aa = tt * 9; P.push({ x: st.x + Math.cos(aa) * 0.9, y: st.y + 0.3, z: st.z + Math.sin(aa) * 0.9, vx: 0, vy: 0.4, vz: st.vz, l: 0.3, m: 0.3, c: [1, 0.45, 0.5], s: 0.1, add: true }); }
    }
    if (st.shield && st.mode !== 'over') {
      for (i = 0; i < 12; i++) {
        var b = tt * 2.5 + i * Math.PI / 6, px = st.x + Math.cos(b) * 0.85, py = st.y + 0.05 + Math.sin(b * 2) * 0.12, pz = st.z + Math.sin(b) * 0.85, s3 = 0.11;
        addB.quad(px, py, pz, cam.rx * s3, cam.ry * s3, cam.rz * s3, cam.ux * s3, cam.uy * s3, cam.uz * s3, 0.5, 0.9, 1, 0.8);
      }
    }
    var DT = paused ? 0 : clamp(fdt || 1 / 60, 0, 0.05);   // 입자는 실제로 흐른 시간만큼 움직인다(느린 기기에서 뒤에 처지지 않게)
    for (i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.l -= DT;
      if (p.l <= 0) { P.splice(i, 1); continue; }
      p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; p.vy -= 4 * DT;
      var f = p.l / p.m, s2 = p.s * (0.5 + f * 0.5), B = p.add ? addB : alphaB;
      B.quad(p.x, p.y, p.z, cam.rx * s2, cam.ry * s2, cam.rz * s2, cam.ux * s2, cam.uy * s2, cam.uz * s2, p.c[0], p.c[1], p.c[2], f * (p.add ? 0.9 : 0.85));
    }
    G.flush(alphaB, vp, false); G.flush(addB, vp, true);
  }

  // 펭귄 사진(고르는 창·첫 화면에 쓴다). 얼굴이 보이게 비스듬히 앞에서 찍는다.
  function thumb(i, size) {
    var gl = G.gl, h = cv.height; size = Math.min(size, cv.width, h);
    gl.viewport(0, 0, size, size); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    var p = M.persp(new Float32Array(16), 0.55, 1, 0.1, 50), v = M.look(new Float32Array(16), 0, 1.7, -3.4, 0, 0.05, 0), m = new Float32Array(16);
    G.begin({ vp: M.mul(new Float32Array(16), p, v), light: [-0.3, 0.85, -0.45], amb: 0.62, dif: 0.55, fogC: [1, 1, 1], fog: [900, 1000] });
    M.trs(m, 0, -0.1, 0.05, Math.PI + 0.38, -0.1, 0, 1.15);
    var o = OUT; OUT = { out: 0.02, flat: true, tint: o.tint };
    drawPeng(peng[i], m, 0.45, 0.45);
    OUT = o;
    var c2 = document.createElement('canvas'); c2.width = c2.height = size;
    c2.getContext('2d').drawImage(cv, 0, h - size, size, size, 0, 0, size, size);
    return c2.toDataURL();
  }

  // ---------- 창 ----------
  var SCR = ['home', 'skins', 'help', 'pause', 'over', 'nogl'];
  function show(id) { SCR.forEach(function (s) { $(s).classList.toggle('hide', s !== id); }); $('hud').classList.toggle('hide', !(st.mode === 'play' || st.mode === 'fall' || id === 'pause')); }
  function drawHearts() { var s = ''; for (var i = 0; i < 3; i++) s += '<i' + (i < st.hearts ? '' : ' class="off"') + '>❤️</i>'; $('hearts').innerHTML = s; }
  function drawFish() { $('runFish').textContent = st.fish; }
  var lastCombo = -1;
  function hudCombo() {
    var c = st.combo >= 3 ? st.combo : 0; if (c === lastCombo) return; lastCombo = c;
    var el = $('combo'); el.classList.toggle('hide', !c); if (c) { el.textContent = '콤보 ' + c; el.classList.remove('bounce'); void el.offsetWidth; el.classList.add('bounce'); }
  }
  var lastPw = '';
  function hudPw() {
    var s = (st.mag > 0 ? '🧲 ' + Math.ceil(st.mag) : '') + (st.shield ? (st.mag > 0 ? ' ' : '') + '🛡️' : '');
    if (s === lastPw) return; lastPw = s;
    $('pw').textContent = s; $('pw').classList.toggle('hide', !s);
  }
  var bannerT = 0, popT = 0;
  function banner(txt) { var b = $('banner'); b.textContent = txt; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(function () { b.classList.remove('on'); }, 1600); }
  function pop(txt) { if (st.mode === 'demo') return; var b = $('pop'); b.textContent = txt; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(popT); popT = setTimeout(function () { b.classList.remove('on'); }, 1200); }
  var thumbs = [];
  function homeInfo() {
    $('bestN').textContent = save.best; $('walletN').textContent = save.wallet; $('walletN2').textContent = save.wallet;
    $('bSnd').textContent = save.mute ? '🔇' : '🔊';
    if (thumbs[save.skin]) $('pv').innerHTML = '<img alt="" src="' + thumbs[save.skin] + '">';
  }
  function go() {
    unlock(); begin(false); paused = false; show(null);
    drawHearts(); drawFish(); lastCombo = -1; hudCombo(); lastPw = '-'; hudPw();
    $('bestTag').textContent = save.best ? '최고 ' + save.best + 'm' : '';
    var ar = document.querySelector('.arrows'); ar.classList.remove('fade'); setTimeout(function () { ar.classList.add('fade'); }, 4000);
    banner(TH[0].name);
    squeak();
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
      b.innerHTML = '<img alt="" src="' + (thumbs[i] || '') + '"><b>' + s.n + '</b><small>' + (own ? (i === save.skin ? '쓰는 중' : '고르기') : '🐟 ' + s.p) + '</small>';
      b.addEventListener('click', function () {
        if (!own) {
          if (save.wallet < s.p) { snd(200, 0.15, 'square', 0.06); b.animate && b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return; }
          save.wallet -= s.p; save.own.push(i); snd(660, 0.3, 'triangle', 0.12, 1320);
        } else squeak();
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
      if (st.mag > 0) hudPw();
      if (st.mode === 'over' && st.overT > 0) { st.overT -= dt; if (st.overT <= 0) { homeInfo(); show('over'); } }
    }
    render(dt);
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
  SL.thumbs = thumbs;
  SL.SKINS = SKINS; SL.TH = TH; SL.support = support; SL.rowOf = rowOf; SL.tileX = tileX;
  boot();
})();
