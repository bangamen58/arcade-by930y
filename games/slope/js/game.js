// 펭귄 미끄럼 — 스키 탄 펭귄이 눈 덮인 계곡을 쌩쌩 내려간다. 장애물을 피해 결승선까지 가는 시간 겨루기.
// 조작: 화면 왼쪽·오른쪽을 꾹 누르면 그쪽으로(키보드 ← →).
// 코스는 5개이고, 코스마다 길이 늘 같다(씨앗 값으로 만든다). 그래서 외워서 기록을 줄일 수 있다.
// 장애물(얼음덩이·눈사람·고드름·바위)에 부딪히거나 얼음 틈에 빠지면 그 코스를 처음부터 다시 한다.
// 물길(파란 칸)을 타면 빨라지고, 언덕 꼭대기를 빠르게 넘으면 붕 뜬다.
// 길은 한 줄(가로 칸 여러 개)씩 만든다. 어느 줄이든 「안전한 칸」이 하나 있고, 바로 앞 몇 줄의 안전한 칸과 이어져 있다.
// 좌표: y 가 위, 앞은 +z, 왼쪽은 +x(카메라 뒤에서 보면 +x 가 화면 왼쪽). 바닥 높이 = 내리막 + 언덕(hill).
(function () {
  'use strict';
  var K = window.K, M = K.M, G = K.G;
  var SL = window.SL = {};
  var cv = document.getElementById('cv');
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------- 코스 ----------
  // v: 기본 빠르기(m/초), hill: 언덕 크기, d0→d1: 처음→끝 어려움, par: ⭐3 기준 시간(초)
  var CO = [
    { name: '얼음 계곡', emo: '🐧', th: 0, len: 1000, v: 22, hill: 1.0, d0: 0.0, d1: 0.35, seed: 1101, par: 0 },
    { name: '눈꽃 숲', emo: '🌲', th: 1, len: 1300, v: 24, hill: 1.1, d0: 0.2, d1: 0.5, seed: 2203, par: 0 },
    { name: '노을 빙하', emo: '🌅', th: 2, len: 1600, v: 25.5, hill: 1.2, d0: 0.35, d1: 0.65, seed: 3307, par: 0 },
    { name: '오로라 밤', emo: '🌌', th: 3, len: 2000, v: 27, hill: 1.25, d0: 0.5, d1: 0.8, seed: 4409, par: 0 },
    { name: '이글루 마을', emo: '🏠', th: 4, len: 2400, v: 28, hill: 1.3, d0: 0.6, d1: 1.0, seed: 5501, par: 0 }
  ];
  // 난이도: sp = 빠르기 배수, ob = 장애물 더 촘촘히(어려움 값에 더한다)
  var DIFF = [
    { n: '쉬움', e: '🙂', sp: 1.0, ob: 0 },
    { n: '보통', e: '😎', sp: 1.22, ob: 0.12 },
    { n: '어려움', e: '🔥', sp: 1.45, ob: 0.22 }
  ];
  // ⭐3 기준(초) [난이도][코스]. 자동 운전 완주 시간에 2% 정도 여유를 준 값
  var PAR = [[43.5, 51.5, 59.5, 68, 83], [34.5, 44.5, 47.5, 57.5, 64.5], [31, 33.5, 41, 47, 55.5]];
  function parOf(c, lv) { return PAR[lv][c] || Math.round(CO[c].len / ((CO[c].v + 3) * DIFF[lv].sp) * 10) / 10; }
  function starsOf(c, t, lv) { var p = parOf(c, lv); return t <= p ? 3 : t <= p * 1.15 ? 2 : 1; }

  // ---------- 펭귄 꾸미기 ----------
  // need.c = 그 코스를 완주하면 열림, need.s = 별 개수
  var SKINS = [
    { n: '꼬마 펭귄', o: { ski: '#ff4d5e' }, need: null },
    { n: '빨간 목도리', o: { scarf: '#ff4d5e', ski: '#4d8dff' }, need: { c: 0 } },
    { n: '털모자', o: { hat: '#4d8dff', pom: '#ffffff', scarf: '#ffd23f', ski: '#ffd23f' }, need: { c: 1 } },
    { n: '황제 펭귄', o: { back: '#3c4458', yel: '#ffc93c', ski: '#ffffff' }, need: { c: 2 } },
    { n: '선글라스', o: { glasses: true, scarf: '#ff7ac6', ski: '#38d39f' }, need: { c: 3 } },
    { n: '분홍 펭귄', o: { back: '#ff7ab3', beak: '#ffb02e', hat: '#ffffff', pom: '#ff7ab3', ski: '#ffffff' }, need: { c: 4 } },
    { n: '왕관 펭귄', o: { crown: true, back: '#4b3fa8', scarf: '#ff4d5e', ski: '#ffd23f' }, need: { s: 15 } }
  ];

  // ---------- 저장 ----------
  // v3 = 계곡판. 그 전 판(v2 펭귄판·구슬판)에서 넘어오면 꾸미기·소리만 가져오고 기록은 새로 시작한다.
  var KEY = 'mini-arcade:slope:save';
  function blankC() { return CO.map(function () { return { t: 0, s: 0 }; }); }
  function blankAll() { return DIFF.map(blankC); }
  var save = { v: 3, skin: 0, own: [0], mute: false, runs: 0, sel: 0, lv: 0, c: blankAll() }, old = null;
  try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (old && typeof old === 'object') {
    if (old.v === 3) { for (var sk in old) save[sk] = old[sk]; }
    else { save.mute = !!old.mute; save.runs = old.runs | 0; if (old.v === 2) { save.own = old.own; save.skin = old.skin | 0; } }
  }
  if (!Array.isArray(save.own)) save.own = [0];
  // 기록은 [난이도][코스]. 난이도가 없던 판(코스 기록만)은 「쉬움」 기록으로 옮긴다.
  if (Array.isArray(save.c) && save.c.length === CO.length && save.c[0] && !Array.isArray(save.c[0])) save.c = [save.c, blankC(), blankC()];
  if (!Array.isArray(save.c) || save.c.length !== DIFF.length || !Array.isArray(save.c[0])) save.c = blankAll();
  save.lv = clamp(save.lv | 0, 0, DIFF.length - 1);
  var LV = save.lv;
  save.sel = clamp(save.sel | 0, 0, CO.length - 1);
  if (!(save.skin >= 0 && save.skin < SKINS.length)) save.skin = 0;
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  function totalStars() { var n = 0; save.c.forEach(function (a) { a.forEach(function (c) { n += c.s | 0; }); }); return n; }
  function doneAny(c) { for (var l = 0; l < DIFF.length; l++) if (save.c[l][c].t > 0) return true; return false; }
  function isOpen(c) { return c === 0 || doneAny(c - 1); }
  function skinOk(i) {
    var nd = SKINS[i].need;
    return !nd || save.own.indexOf(i) >= 0 || (nd.c !== undefined ? doneAny(nd.c) : totalStars() >= nd.s);
  }
  if (!old || old.v !== 3) store();
  SL.save = save;

  // ---------- 크기·규칙 ----------
  var RL = 2, TW = 1.6, S = 0.32, R = 0.42, GRAV = 26, CH = 16; // 줄 길이, 칸 너비, 내리막, 펭귄 크기(부딪힘), 중력, 덩어리 하나의 줄 수
  var AHEAD = 80, AIR = 0.75, BANK = 0.35, CREV = 1.6;        // 앞으로 보여 줄 줄 수, 점프대 공중 시간, 눈 둑 높이, 얼음 틈 깊이
  var LIGHT = (function () { var l = Math.hypot(0.4, 0.85, -0.35); return [0.4 / l, 0.85 / l, -0.35 / l]; })();

  // 언덕: 길게 굽이치는 것 + 중간 것 + 잔 것. 출발 60m 는 평평하게 들어간다.
  var HA = 0, HP = [0, 0, 0], HW = [0.045, 0.13, 0.21], HK = [5, 1.3, 0.35];
  function ease(z) { var u = clamp(z / 60, 0, 1); return u * u * (3 - 2 * u); }
  function hill(z) { if (!HA) return 0; var h = 0; for (var j = 0; j < 3; j++) h += HK[j] * (Math.sin(z * HW[j] + HP[j]) - Math.sin(HP[j])); return h * HA * ease(z); }
  function hillD(z) { if (!HA) return 0; var h = 0; for (var j = 0; j < 3; j++) h += HK[j] * HW[j] * Math.cos(z * HW[j] + HP[j]); return h * HA * ease(z); }
  function hillDD(z) { if (!HA) return 0; var h = 0; for (var j = 0; j < 3; j++) h -= HK[j] * HW[j] * HW[j] * Math.sin(z * HW[j] + HP[j]); return h * HA * ease(z); }
  function floorY(z) { return -S * z + hill(z); }
  function slopeY(z) { return -S + hillD(z); }
  // 계곡 벽 높이(양쪽이 조금씩 다르게 출렁인다)
  function wallH(z, g) { return 8.5 + 3 * Math.sin(z * 0.05 + g * 1.7 + HP[1]) + 1.2 * Math.sin(z * 0.17 + g * 0.6); }
  function slopeH(z, g) { return 22 + 9 * Math.sin(z * 0.021 + g * 2.3 + HP[2]); }   // 절벽 위 산비탈이 바깥으로 더 솟는 높이

  // ---------- 동네(코스마다 하나) ----------
  var TH = [
    { sky: ['#6ec3ff', '#e6f6ff'], t: ['#d3f0ff', '#b4e3ff'], side: '#6aaee0', snow: '#f6fbff', rock: ['#7f8fa6', '#97a6bb'], water: '#38b6f2', crev: '#1f5fa8', rim: '#ffffff', deco: 'pine', amb: 0.64, dif: 0.48 },
    { sky: ['#78d2bf', '#eafff8'], t: ['#d6f8f3', '#b6ebe3'], side: '#58ada3', snow: '#f3fffc', rock: ['#6b877f', '#82a097'], water: '#2fc7c0', crev: '#1d6f72', rim: '#ffffff', deco: 'forest', amb: 0.64, dif: 0.48 },
    { sky: ['#ff9a76', '#ffe4d2'], t: ['#ffe6ee', '#ffcedb'], side: '#d58aa0', snow: '#fff5f1', rock: ['#a0707a', '#b98a90'], water: '#4f9cf0', crev: '#3a5aa8', rim: '#ffffff', deco: 'berg', amb: 0.64, dif: 0.48 },
    { sky: ['#0c1a45', '#2b5c8c'], t: ['#8fe3ff', '#64c7ef'], side: '#2f6ea0', snow: '#a8c2e8', rock: ['#2c3f70', '#3a5288'], water: '#39e0ff', crev: '#0d2450', rim: '#9ffcff', deco: 'crystal', amb: 0.7, dif: 0.42, glow: true },
    { sky: ['#58b8f0', '#dff3ff'], t: ['#e2f4ff', '#c4e7ff'], side: '#78acd6', snow: '#ffffff', rock: ['#7a95b5', '#90aac8'], water: '#3aa8f0', crev: '#1f5fa8', rim: '#ffffff', deco: 'igloo', amb: 0.64, dif: 0.48 }
  ];

  // ---------- 씨앗 난수(코스마다 같은 길) ----------
  var seedS = 1;
  function gr() { seedS |= 0; seedS = seedS + 0x6D2B79F5 | 0; var t = Math.imul(seedS ^ seedS >>> 15, 1 | seedS); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function grnd(a, b) { return a + gr() * (b - a); }
  function gri(a, b) { return Math.floor(grnd(a, b + 1)); }
  function gpick(a) { return a[Math.floor(gr() * a.length)]; }

  // ---------- 길 만들기 ----------
  var rows = {}, gen, minRow = 0, CUR = CO[0], FIN = 500;
  function diffAt(i) { return Math.min(1.1, CUR.d0 + (CUR.d1 - CUR.d0) * clamp(i / FIN, 0, 1) + DIFF[LV].ob * clamp(i / 40, 0, 1)); }
  function resetGen(c) {
    CUR = CO[c]; FIN = Math.round(CUR.len / RL); seedS = CUR.seed + LV * 7919;
    HA = CUR.hill; HP = [grnd(0, 6.28), grnd(0, 6.28), grnd(0, 6.28)];
    rows = {}; minRow = 0;
    gen = { i: 0, cx: 0, n: 5, nT: 5, safe: 2, pat: 'start', left: 22, ph: 0, amp: 0, sub: 0, hist: [2, 2, 2, 2], lastWalk: 0, gap: 0, side2: 1 };
  }
  function tileX(r, k) { return r.cx + (k - (r.n - 1) / 2) * TW; }
  function choosePat() {
    var i = gen.i, d = diffAt(i), endRow = FIN - 16;
    if (i >= endRow) { gen.pat = 'end'; gen.left = 99999; gen.nT = 7; gen.sub = 0; return; }
    var list = ['plain', 'curve', 'curve', 'blocks', 'blocks', 'stream', 'curveblocks'];
    if (d > 0.08) list.push('jump', 'river', 'narrow', 'stream');
    if (d > 0.3) list.push('gates', 'curveblocks', 'blocks', 'jump');
    if (d > 0.55) list.push('gates', 'curvegates', 'curvestream');
    var p = gpick(list);
    if (p === gen.pat) p = gpick(list);
    gen.pat = p; gen.sub = 0;
    switch (p) {
      case 'plain': gen.left = gri(5, 8); gen.nT = 5; break;
      case 'curve': case 'curveblocks': case 'curvegates': case 'curvestream':
        gen.left = gri(18, 26); gen.amp = grnd(0.2, 0.28 + d * 0.1) * (gr() < 0.5 ? -1 : 1); gen.ph = 0;
        gen.nT = gpick([5, 5, 7]); break;
      case 'narrow': gen.left = gri(10, 14); gen.nT = 3; break;
      case 'blocks': gen.left = gri(15, 22); gen.nT = gpick([5, 5, 7]); break;
      case 'gates': gen.left = gri(18, 26); gen.nT = 5; break;
      case 'stream': gen.left = gri(16, 26); gen.nT = gpick([5, 7]); break;
      case 'river': gen.left = gri(9, 14); gen.nT = 5; break;
      case 'jump': gen.gap = gri(2, 3); gen.left = 1 + gen.gap + 10; gen.nT = gen.n; break;
    }
    if (i + gen.left > endRow) { gen.pat = 'plain'; gen.left = Math.max(1, endRow - i); gen.nT = 5; }
  }
  // 안전한 칸을 옆으로 한 칸 옮긴다(5줄에 한 번까지). 최근 몇 줄의 안전한 칸은 hist 에 남아 그 자리도 비워 둔다.
  function walk(prob) {
    if (gen.i - gen.lastWalk < Math.round(5 * DIFF[LV].sp) || gr() > prob) return;
    var to = gen.safe + (gr() < 0.5 ? -1 : 1);
    if (to < 0 || to > gen.n - 1) to = gen.safe * 2 - to;
    gen.safe = clamp(to, 0, gen.n - 1); gen.lastWalk = gen.i;
  }
  function kept(k) { if (k === gen.safe) return true; for (var j = 0; j < gen.hist.length; j++) if (gen.hist[j] === k) return true; return false; }
  function makeRow() {
    if (gen.left <= 0) choosePat();
    var i = gen.i, d = diffAt(i), p = gen.pat, k;
    // 너비는 한 줄에 양쪽 한 칸씩만 바뀐다(계단처럼).
    var n = gen.n, sh = 0;
    if (n < gen.nT) { n += 2; sh = 1; }
    else if (n > gen.nT) {
      // 좁아질 때: 사라질 바깥 칸에 안전한 길이 걸쳐 있으면 먼저 안쪽으로 옮기고, 다 빠진 뒤에 좁힌다.
      var edge = gen.safe === 0 || gen.safe === n - 1;
      for (k = 0; k < gen.hist.length; k++) if (gen.hist[k] === 0 || gen.hist[k] === n - 1) edge = true;
      if (!edge) { n -= 2; sh = -1; }
      else if ((gen.safe === 0 || gen.safe === n - 1) && gen.i - gen.lastWalk >= 2) { gen.safe += gen.safe === 0 ? 1 : -1; gen.lastWalk = gen.i; }
    }
    if (sh) { gen.safe += sh; for (k = 0; k < gen.hist.length; k++) gen.hist[k] += sh; }
    gen.n = n; gen.safe = clamp(gen.safe, 0, n - 1);
    for (k = 0; k < gen.hist.length; k++) gen.hist[k] = clamp(gen.hist[k], 0, n - 1);
    if (p.indexOf('curve') === 0) { gen.ph++; gen.cx += gen.amp * Math.sin(gen.ph * Math.PI / 10); }
    var r = { i: i, cx: gen.cx, n: n, t: [], blk: [], th: CUR.th, sf: 0, deco: null, gap: false, hole: false, fin: i === FIN };
    for (k = 0; k < n; k++) { r.t.push(1); r.blk.push(0); }
    // 빠른 난이도일수록 장애물 줄 사이를 넓혀, 걸리는 「시간」 간격은 비슷하게 한다.
    var s = gen.sub, OB, sp = DIFF[LV].sp, G6 = Math.round(6 * sp), G5 = Math.round(5 * sp);
    if (p === 'blocks' || p === 'curveblocks') {
      OB = Math.round((d < 0.45 ? 5 : 4) * sp);
      if (s > 0) {
        if (s % OB === OB - 2) walk(0.6);
        if (s % OB === 0) for (k = 0; k < n; k++) if (!kept(k) && gr() < 0.32 + 0.33 * d) r.blk[k] = gri(1, 4);
      }
    } else if (p === 'gates' || p === 'curvegates') {
      if (s > 0) { if (s % G6 === G6 - 3) walk(0.8); if (s % G6 === 0) for (k = 0; k < n; k++) if (!kept(k)) r.blk[k] = gri(1, 4); }
    } else if (p === 'stream' || p === 'curvestream') {
      if (s % G5 === 2) walk(0.5);
      for (k = 0; k < n; k++) if (kept(k)) r.t[k] = 3;
      if (s > 0 && s % G5 === 0) for (k = 0; k < n; k++) if (!kept(k) && gr() < 0.2 + 0.25 * d) r.blk[k] = gri(1, 4);
    } else if (p === 'river') {
      for (k = 0; k < n; k++) r.t[k] = 3;
      if (d > 0.5 && s % G6 === 3) for (k = 0; k < n; k++) if (!kept(k) && gr() < 0.3) r.blk[k] = gri(1, 4);
    } else if (p === 'jump') {
      if (s === 0) for (k = 0; k < n; k++) r.t[k] = 2;
      else if (s <= gen.gap) { for (k = 0; k < n; k++) r.t[k] = 0; r.gap = true; }
    }
    for (k = 0; k < n; k++) if (!r.t[k]) r.hole = true;
    r.sf = gen.safe;
    if (i % 2 === 0) { gen.side2 = -gen.side2; r.deco = { side: gen.side2, off: grnd(0.3, 13), kind: gri(0, 3), s: grnd(0.8, 1.5) }; }
    gen.hist.push(gen.safe); if (gen.hist.length > Math.round(4 * DIFF[LV].sp * DIFF[LV].sp)) gen.hist.shift();
    rows[i] = r; gen.i++; gen.left--; gen.sub++;
  }
  function genTo(i) { while (gen.i <= i) makeRow(); }
  function rowOf(z) { return Math.floor(z / RL); }
  function edgeL(r) { return tileX(r, r.n - 1) + TW / 2; }   // +x 쪽(화면 왼쪽) 끝
  function edgeR(r) { return tileX(r, 0) - TW / 2; }         // -x 쪽(화면 오른쪽) 끝

  // ---------- 그림 조각 ----------
  var chunks = {}, meshes = {}, peng = [];
  // 계곡 벽 단면(길 끝 x 에서 바깥으로): 눈 둑 → 바위 절벽 두 층 → 눈 처마 → 산비탈 → 높은 산비탈
  var NP = 8;
  function wallProf(x, y, g, h, u) {
    return [[x, y], [x + g * 0.35, y + BANK], [x + g * 0.9, y + BANK + 0.2], [x + g * 1.5, y + h * 0.55], [x + g * 2.2, y + h], [x + g * 3.1, y + h + 0.3],
      [x + g * 16, y + h + u * 0.3], [x + g * 50, y + h + u]];
  }
  function profAt(z, g) { return [wallH(z, g), slopeH(z, g)]; }
  function wallCols(th) { return [K.shade(th.snow, 0.96), th.snow, th.rock[0], th.rock[1], th.snow, K.shade(th.snow, 0.97), th.snow]; }
  function segN(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; if (ny < 0) { nx = -nx; ny = -ny; } return [nx * 0.92, ny * 0.92 + 0.08, -0.2]; }
  function buildChunk(c) {
    var mb = new K.MB(), D = 0.55;
    for (var i = c * CH; i < (c + 1) * CH; i++) {
      var r = rows[i]; if (!r) continue;
      var th = TH[r.th], z0 = i * RL, z1 = z0 + RL, y0 = floorY(z0), y1 = floorY(z1), sd = K.hex(th.side), fr = K.shade(th.side, 1.18);
      var xl = edgeL(r), xr = edgeR(r), pv = rows[i - 1], cols = wallCols(th);
      // 얼음 틈 아래 깊은 물
      if (r.hole) {
        mb.quad([xr, y0 - CREV, z0], [xl, y0 - CREV, z0], [xl, y1 - CREV, z1], [xr, y1 - CREV, z1], th.crev, [0, 1, 0]);
        mb.quad([xr, y1 - CREV, z1], [xl, y1 - CREV, z1], [xl, y1, z1], [xr, y1, z1], K.shade(th.t[1], 0.8), [0, 0.2, -1]);
      }
      // 양쪽 계곡 벽
      [[xl, 1], [xr, -1]].forEach(function (e) {
        var x = e[0], g = e[1];
        var a0 = profAt(z0, g), a1 = profAt(z1, g), A = wallProf(x, y0, g, a0[0], a0[1]), B = wallProf(x, y1, g, a1[0], a1[1]), j;
        for (j = 0; j < NP - 1; j++) mb.quad([A[j][0], A[j][1], z0], [B[j][0], B[j][1], z1], [B[j + 1][0], B[j + 1][1], z1], [A[j + 1][0], A[j + 1][1], z0], cols[j], segN(A[j], A[j + 1]));
        // 앞 줄과 길 끝이 달라진 곳: 단면 사이를 막는다.
        if (pv) {
          var px = g > 0 ? edgeL(pv) : edgeR(pv);
          if (Math.abs(px - x) > 0.01) {
            var P = wallProf(px, y0, g, a0[0], a0[1]);
            for (j = 0; j < NP - 1; j++) mb.quad([P[j][0], P[j][1], z0], [A[j][0], A[j][1], z0], [A[j + 1][0], A[j + 1][1], z0], [P[j + 1][0], P[j + 1][1], z0], K.shade(cols[j], 0.9), [0, 0.3, -0.95]);
          }
        }
      });
      for (var k = 0; k < r.n; k++) {
        var tt = r.t[k]; if (!tt) continue;
        var x = tileX(r, k), xa = x - TW / 2 + 0.02, xb2 = x + TW / 2 - 0.02;
        if (tt === 2) {
          // 점프대: 앞으로 갈수록 솟는 노란 비탈
          var col = '#ffe27a', h = 0.5;
          mb.quad([xa, y0, z0], [xb2, y0, z0], [xb2, y1 + h, z1], [xa, y1 + h, z1], col, [0, 1, 0]);
          mb.tri([xa, y0, z0], [xa, y1 + h, z1], [xa, y1 - D, z1], '#e0b84a', [-1, 0, 0]);
          mb.tri([xb2, y0, z0], [xb2, y1 - D, z1], [xb2, y1 + h, z1], '#e0b84a', [1, 0, 0]);
          mb.quad([xa, y1 + h, z1], [xb2, y1 + h, z1], [xb2, y1 - CREV, z1], [xa, y1 - CREV, z1], '#e0b84a', [0, 0, 1]);
          var zm = z0 + 1, ym = (y0 + y1 + h) / 2 + 0.03;
          mb.tri([x, ym + 0.12, zm + 0.4], [x + 0.45, ym - 0.1, zm - 0.3], [x - 0.45, ym - 0.1, zm - 0.3], '#ff9f1c', [0, 1, 0]);
          continue;
        }
        if (tt === 3) {
          // 물길: 얼음보다 살짝 낮고, 흐르는 줄무늬
          var wy0 = y0 - 0.07, wy1 = y1 - 0.07;
          mb.unlit = !!th.glow;
          mb.quad([xa - 0.02, wy0, z0], [xb2 + 0.02, wy0, z0], [xb2 + 0.02, wy1, z1], [xa - 0.02, wy1, z1], th.water, [0, 1, 0]);
          var off = ((i * 5 + k * 3) % 4) * 0.4;
          [0.15, 1.05].forEach(function (q) {
            var za = z0 + q + off * 0.2, zb = za + 0.55, sx = x + (((i + k) % 3) - 1) * 0.35;
            mb.quad([sx - 0.07, floorY(za) - 0.06, za], [sx + 0.07, floorY(za) - 0.06, za], [sx + 0.07, floorY(zb) - 0.06, zb], [sx - 0.07, floorY(zb) - 0.06, zb], th.glow ? '#e6fdff' : '#c8f1ff', [0, 1, 0]);
          });
          mb.unlit = false;
          mb.quad([xa, wy0, z0], [xa, wy1, z1], [xa, y1 - D, z1], [xa, y0 - D, z0], sd, [-1, 0, 0]);
          mb.quad([xb2, wy0, z0], [xb2, wy1, z1], [xb2, y1 - D, z1], [xb2, y0 - D, z0], sd, [1, 0, 0]);
          continue;
        }
        var top = (i + k) & 1 ? th.t[0] : th.t[1];
        if (r.fin) top = ((k * 2) & 2) ? '#2b2b38' : '#ffffff';
        mb.quad([xa, y0, z0], [xb2, y0, z0], [xb2, y1, z1], [xa, y1, z1], top, [0, 1, 0]);
        if (r.fin) {
          // 결승선 바둑판: 칸을 반으로 나눠 엇갈리게
          var xm = x, zz0 = z0 + RL / 2, ym2 = floorY(zz0) + 0.005;
          mb.quad([xa, floorY(z0) + 0.005, z0], [xm, floorY(z0) + 0.005, z0], [xm, ym2, zz0], [xa, ym2, zz0], ((k * 2) & 2) ? '#ffffff' : '#2b2b38', [0, 1, 0]);
          mb.quad([xm, ym2, zz0], [xb2, ym2, zz0], [xb2, floorY(z1) + 0.005, z1], [xm, floorY(z1) + 0.005, z1], ((k * 2) & 2) ? '#ffffff' : '#2b2b38', [0, 1, 0]);
        }
        mb.quad([xa, y0, z0], [xa, y1, z1], [xa, y1 - D, z1], [xa, y0 - D, z0], sd, [-1, 0, 0]);
        mb.quad([xb2, y0, z0], [xb2, y1, z1], [xb2, y1 - D, z1], [xb2, y0 - D, z0], sd, [1, 0, 0]);
        mb.quad([xa, y0, z0], [xb2, y0, z0], [xb2, y0 - CREV, z0], [xa, y0 - CREV, z0], fr, [0, 0, -1]);
        // 얼음 반짝 줄(비스듬한 흰 줄)
        if (!r.fin && (i * 7 + k * 3) % 5 === 0) {
          var sz = z0 + 0.5, sx2 = x + 0.3;
          mb.unlit = !!th.glow;
          mb.quad([sx2 - 0.5, floorY(sz) + 0.01, sz], [sx2 - 0.38, floorY(sz) + 0.01, sz], [sx2 + 0.12, floorY(sz + 0.9) + 0.01, sz + 0.9], [sx2, floorY(sz + 0.9) + 0.01, sz + 0.9], th.glow ? '#c9f6ff' : '#ffffff', [0, 1, 0]);
          mb.unlit = false;
        }
      }
      if (r.fin) finArch(mb, r);
      if (r.deco) deco(mb, r, th);
    }
    return G.mesh(mb);
  }
  // 결승 아치: 양쪽 기둥 + 위 띠
  function finArch(mb, r) {
    var z = r.i * RL + RL / 2, y = floorY(z), xl = edgeL(r) + 0.2, xr = edgeR(r) - 0.2, h = 5.2;
    mb.cyl(xl, y, z, 0.22, 0.22, h, '#ffd23f', 10); mb.cyl(xr, y, z, 0.22, 0.22, h, '#ffd23f', 10);
    mb.box((xl + xr) / 2, y + h - 0.3, z, xl - xr + 0.6, 1.0, 0.25, '#ff4d6d');
    for (var j = 0; j < 10; j++) {
      var bx = xr + (xl - xr) * (j + 0.5) / 10;
      mb.box(bx, y + h - 0.3, z - 0.14, (xl - xr) / 20, 0.5, 0.04, j & 1 ? '#ffffff' : '#2b2b38');
    }
    mb.ball(xl, y + h + 0.1, z, 0.35, 0.35, 0.35, '#ff9f1c', 10); mb.ball(xr, y + h + 0.1, z, 0.35, 0.35, 0.35, '#ff9f1c', 10);
  }
  // 벽 위 눈밭 꾸미개(코스마다 다르다).
  function deco(mb, r, th) {
    var d = r.deco, z = r.i * RL + 1, s = d.s, g = d.side;
    // 산비탈 위 자리: 처마(3.1) 바깥 off 만큼, 높이는 비탈을 따라
    var e = 3.6 + d.off * 2.2, h = wallH(z, g), u = slopeH(z, g);
    var x = (g > 0 ? edgeL(r) : edgeR(r)) + g * e, y = floorY(z) + h + 0.3 + (u * 0.3 - 0.3) * clamp((e - 3.1) / 12.9, 0, 1) - 0.15;
    if (e > 16) y = floorY(z) + h + u * 0.3 + u * 0.7 * (e - 16) / 34 - 0.15;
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
        mb.ball(x, y, z, 1.3 * s, 1.0 * s, 1.3 * s, '#ffffff', 14);
        mb.ball(x - g * 0.9 * s, y + 0.1, z - 0.6 * s, 0.45 * s, 0.5 * s, 0.45 * s, '#ffffff', 10);
        mb.ball(x - g * 1.2 * s, y + 0.1, z - 0.85 * s, 0.2 * s, 0.35 * s, 0.12 * s, '#3a4a6a', 8);
      } else {
        mb.ball(x, y + 0.4 * s, z, 0.45 * s, 0.42 * s, 0.45 * s, '#ffffff', 10);
        mb.ball(x, y + 1.0 * s, z, 0.32 * s, 0.3 * s, 0.32 * s, '#ffffff', 10);
        mb.cyl(x, y + 1.0 * s, z - 0.4 * s, 0, 0.06 * s, 0.25 * s, '#ff8a1c', 6, 'z');
      }
    }
  }
  // 스키 탄 펭귄(서 있는 모양, 머리 큰 아기 펭귄). 앞이 +z, 발이 y=0. 날개는 따로 만들어 균형 잡듯 든다.
  // 매끈하게 보이게: 동그라미 조각을 촘촘히(32) 하고, 캐릭터 전용 그림 방식(smooth)으로 그린다.
  // 테두리(shell)는 큰 덩어리(몸·머리)만 둘러서, 눈·볼 같은 작은 조각 둘레가 지저분해지지 않게 한다.
  var SEG = 32;
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  // 색을 칠한 둥근 덩어리: 겹친 공의 경계가 톱니처럼 깨지지 않게, 흰 배·얼굴 무늬를 꼭짓점 색으로 칠한다.
  // fn(x,y,z) 는 단위 방향을 받아 색을 돌려준다.
  function ballF(mb, cx, cy, cz, rx, ry, rz, fn, n) {
    var m = Math.max(4, Math.round(n * 0.6));
    function P(i, j) {
      var a = Math.PI * j / m, b = 2 * Math.PI * i / n, sa = Math.sin(a), x = sa * Math.cos(b), y = Math.cos(a), z = sa * Math.sin(b);
      var nx = x / rx, ny = y / ry, nz = z / rz, l = Math.hypot(nx, ny, nz) || 1;
      mb.v(cx + x * rx, cy + y * ry, cz + z * rz, nx / l, ny / l, nz / l, fn(x, y, z));
    }
    for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
      if (j > 0) { P(i, j); P(i + 1, j); P(i + 1, j + 1); }
      if (j < m - 1) { P(i, j); P(i + 1, j + 1); P(i, j + 1); }
    }
  }
  function penguinMesh(o) {
    var mb = new K.MB(), sh = new K.MB(), bk = o.back || '#26304f', wh = '#ffffff', bc = o.beak || '#ffa62b', ink = '#141a2e', ski = o.ski || '#ff4d5e', cream = '#fff7ec';
    // 스키: 길쭉한 둥근 판, 앞코가 살짝 들린다
    [1, -1].forEach(function (g) {
      mb.ball(g * 0.15, 0.035, 0.08, 0.085, 0.028, 0.62, ski, 24);
      mb.ball(g * 0.15, 0.065, 0.66, 0.07, 0.035, 0.09, K.shade(ski, 1.12), 16);
      mb.ball(g * 0.15, 0.05, 0.1, 0.04, 0.012, 0.36, K.shade(ski, 1.25), 12);   // 윗면 반짝 줄
      mb.ball(g * 0.14, 0.09, 0.1, 0.1, 0.06, 0.15, bc, 18);                     // 발
    });
    // 몸통(콩 모양) + 배
    var BK = K.hex(bk), CR = K.hex(cream), WH = K.hex(wh), PK = K.hex('#ff9fb6'), gog = !o.hat && !o.crown && !o.glasses, STR = K.hex(ski);
    ballF(mb, 0, 0.47, 0, 0.35, 0.4, 0.33, function (x, y, z) {
      var e = (x / 0.72) * (x / 0.72) + ((y + 0.12) / 0.92) * ((y + 0.12) / 0.92);
      return mixc(BK, CR, sstep(0.05, 0.3, z) * (1 - sstep(0.82, 1.0, e)));
    }, 48);
    sh.ball(0, 0.47, 0, 0.35, 0.4, 0.33, bk, 20);
    // 머리(크게) + 하트 모양 얼굴
    // 머리: 하트 모양 흰 얼굴과 분홍 볼을 머리 공에 바로 칠한다
    ballF(mb, 0, 0.98, 0.01, 0.35, 0.32, 0.33, function (x, y, z) {
      var d1 = Math.hypot(x - 0.3, y + 0.02) / 0.38, d2 = Math.hypot(x + 0.3, y + 0.02) / 0.38, d3 = Math.hypot(x, (y + 0.3) / 1.1) / 0.42;
      var f = (1 - sstep(0.9, 1.0, Math.min(d1, d2, d3))) * sstep(0.12, 0.28, z);
      var c = mixc(BK, WH, f);
      var bl = 1 - sstep(0.7, 1.0, Math.min(Math.hypot(x - 0.55, y + 0.22), Math.hypot(x + 0.55, y + 0.22)) / 0.17);
      c = mixc(c, PK, bl * f * 0.85);
      if (gog) c = mixc(c, STR, sstep(0.36, 0.42, y) * (1 - sstep(0.58, 0.64, y)));   // 고글 끈
      return c;
    }, 48);
    sh.ball(0, 0.98, 0.01, 0.35, 0.32, 0.33, bk, 20);
    if (o.yel) { mb.ball(0.27, 0.98, 0.1, 0.07, 0.12, 0.07, o.yel, 16); mb.ball(-0.27, 0.98, 0.1, 0.07, 0.12, 0.07, o.yel, 16); }
    // 눈: 크고 동그랗게, 반짝이 두 개
    if (o.glasses) {
      [1, -1].forEach(function (g) {
        mb.ball(g * 0.11, 1.0, 0.31, 0.1, 0.075, 0.035, ink, 20);
        mb.ball(g * 0.08, 1.03, 0.34, 0.03, 0.018, 0.01, '#9fd8ff', 10);
      });
      mb.ball(0, 1.02, 0.33, 0.05, 0.018, 0.015, ink, 10);
    } else {
      [1, -1].forEach(function (g) {
        mb.ball(g * 0.105, 1.0, 0.3, 0.068, 0.085, 0.045, ink, 22);
        mb.ball(g * 0.105 - 0.022, 1.03, 0.338, 0.026, 0.028, 0.012, wh, 12);
        mb.ball(g * 0.105 + 0.022, 0.975, 0.338, 0.012, 0.012, 0.008, wh, 8);
      });
    }
    // 볼 · 부리(작고 동그란 코)
    mb.ball(0, 0.925, 0.35, 0.075, 0.045, 0.06, bc, 18);
    mb.ball(0, 0.94, 0.385, 0.03, 0.012, 0.015, K.shade(bc, 1.25), 8);
    if (o.scarf) {
      mb.cyl(0, 0.68, 0, 0.32, 0.31, 0.11, o.scarf, SEG);
      mb.ball(0.13, 0.7, -0.36, 0.075, 0.03, 0.2, o.scarf, 16);                   // 뒤로 날리는 끝
      mb.ball(0.13, 0.7, -0.55, 0.085, 0.033, 0.05, K.shade(o.scarf, 0.82), 12);
    }
    if (o.hat) {
      mb.ball(0, 1.17, -0.01, 0.34, 0.2, 0.33, o.hat, SEG);
      mb.cyl(0, 1.1, -0.01, 0.35, 0.35, 0.08, o.pom || '#ffffff', SEG);
      mb.ball(0, 1.4, -0.02, 0.085, 0.085, 0.085, o.pom || '#ffffff', 18);
    } else if (o.crown) {
      mb.cyl(0, 1.25, 0, 0.16, 0.18, 0.12, '#ffd23f', 20);
      for (var j = 0; j < 5; j++) { var a = j * Math.PI * 2 / 5; mb.ball(Math.cos(a) * 0.16, 1.39, Math.sin(a) * 0.16, 0.035, 0.05, 0.035, '#ffd23f', 12); }
      mb.ball(0, 1.31, 0.18, 0.04, 0.04, 0.02, '#ff4d6d', 12);
    } else if (!o.glasses) {
      // 이마 위 스키 고글(이 게임의 표시)
      var gc = o.gog || '#7fdcff';
      [1, -1].forEach(function (g) {
        mb.ball(g * 0.12, 1.16, 0.25, 0.1, 0.075, 0.07, '#ffffff', 22);
        mb.ball(g * 0.12, 1.16, 0.29, 0.08, 0.058, 0.05, gc, 22);
        mb.ball(g * 0.12 - 0.03, 1.18, 0.335, 0.025, 0.013, 0.008, '#ffffff', 8);
      });
    }
    return { body: G.mesh(mb), shell: G.mesh(sh) };
  }
  function flipperMesh(o, g) {
    var mb = new K.MB();
    mb.ball(g * 0.05, -0.19, 0, 0.07, 0.24, 0.13, o.back || '#26304f', 22);
    return G.mesh(mb);
  }
  // 장애물 1 얼음덩이 · 2 눈사람 · 3 고드름 · 4 바위 (앞이 -z, 플레이어 쪽)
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
    var d = new K.MB();
    d.ball(0, 0.4, 0, 0.62, 0.5, 0.58, '#8d95a6', 9);
    d.ball(0.3, 0.3, -0.25, 0.36, 0.3, 0.34, '#9aa3b4', 8);
    d.ball(-0.28, 0.25, 0.2, 0.34, 0.28, 0.32, '#7f8798', 8);
    d.ball(0, 0.78, 0, 0.45, 0.16, 0.42, '#ffffff', 10);
    return [G.mesh(a), G.mesh(b), G.mesh(c), G.mesh(d)];
  }
  function makeMeshes() {
    meshes.blk = obstacleMeshes();
    peng = SKINS.map(function (s) { var m = penguinMesh(s.o); return { body: m.body, shell: m.shell, fl: flipperMesh(s.o, 1), fr: flipperMesh(s.o, -1) }; });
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
  // mode: demo(첫 화면 뒤) · ready(셋 둘 하나) · play · crash(꽈당) · fall(틈에 빠짐) · fin(결승 통과)
  var st = { mode: 'demo', course: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, t: 0, time: 0, cd: 0, shake: 0, endT: 0, demo: true,
    spin: 0, steer: 0, splashed: false, water: false, tries: 0, rec: null, tumble: 0 };
  SL.st = st; SL.auto = false;
  var P = [];   // 반짝이·눈가루·물보라
  function burst(x, y, z, n, col, sp, life, add, sz) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, b = rnd(-0.3, 1);
      P.push({ x: x, y: y, z: z, vx: Math.cos(a) * sp * rnd(0.4, 1), vy: b * sp, vz: Math.sin(a) * sp * rnd(0.4, 1) + st.vz * 0.95, l: life, m: life, c: col, s: sz || rnd(0.09, 0.17), add: add !== false });
    }
  }

  // 코스 시작. quick 이면 「다시!」(짧은 셋둘하나).
  function begin(c, demo, quick) {
    resetGen(c); clearChunks(); P.length = 0;
    genTo(AHEAD + CH * 2);
    var r = rows[2];
    st.course = c; st.demo = !!demo; st.mode = demo ? 'demo' : 'ready'; st.cd = demo ? 0 : quick ? 1.2 : 2.4;
    st.x = tileX(r, r.sf); st.z = 2 * RL + 1; st.y = floorY(st.z) + R; st.vx = 0; st.vy = 0; st.vz = demo ? CUR.v * DIFF[LV].sp * 0.8 : 0;
    st.t = 0; st.time = 0; st.shake = 0; st.ground = true; st.endT = 0; st.spin = 0; st.steer = 0; st.splashed = false; st.water = false; st.tumble = 0;
    camX = st.x; camY = floorY(st.z) + 3.2; camA = 0;
    applyTheme(CUR.th, true);
    lastCd = -1;
  }
  SL.begin = begin;

  // 발밑: 칸이 있으면 그 칸, 길 바깥(눈 둑)이면 둑, 틈이면 null.
  function support(x, z) {
    var r = rows[rowOf(z)]; if (!r) return null;
    var k = Math.round((x - r.cx) / TW + (r.n - 1) / 2);
    if (k < 0 || k >= r.n) return { r: r, k: -1, t: 1 };
    if (!r.t[k]) return null;
    return { r: r, k: k, t: r.t[k] };
  }
  // 자동 운전: 조금 앞 줄의 안전한 칸을 따라간다.
  function autoSteer() {
    // 가장 가까운 장애물 줄을 찾아 그 줄의 안전한 칸으로 미리 옮긴다. 없으면 조금 앞 줄의 안전한 칸.
    var r0 = rowOf(st.z), far = r0 + Math.ceil(st.vz * 0.55 / RL) + 1, r = null;
    for (var i = r0; i <= far; i++) { var q = rows[i]; if (!q) break; if (q.blk.some(function (v) { return v; })) { if (Math.abs(i * RL + RL / 2 - st.z) > 0.2) { r = q; break; } } }
    if (!r) r = rows[rowOf(st.z + Math.max(2, st.vz * 0.22))] || rows[r0];
    if (!r) return 0;
    var tx = tileX(r, r.sf);
    return clamp((st.x - tx) * 1.5 + st.vx * 0.22, -1, 1);
  }
  function crash(why) {
    if (st.mode === 'demo') return;
    st.mode = 'crash'; st.endT = 1.1; st.shake = 0.4; st.tumble = 0;
    st.vy = 5.5; st.vz *= 0.35; st.vx *= -0.3; st.ground = false;
    burst(st.x, st.y + 0.3, st.z, 26, why === 2 ? [1, 1, 1] : [0.75, 0.92, 1], 5, 0.7, false);
    snd(180, 0.35, 'triangle', 0.2, 70);
    if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {}
    pop('꽈당! 다시~');
  }
  function startFall() {
    if (st.mode === 'demo') { begin(st.course, true); return; }
    st.mode = 'fall'; st.endT = 1.1; st.splashed = false;
    snd(620, 0.5, 'sine', 0.12, 160);
    pop('풍덩! 다시~');
  }
  function restart() { st.tries++; begin(st.course, false, true); hudCourse(); }
  // 결승 통과
  function finish() {
    st.mode = 'fin'; st.endT = 1.8;
    var c = st.course, t = Math.round(st.time * 100) / 100, sc = save.c[LV][c], first = !sc.t, rec = !sc.t || t < sc.t;
    var stars = starsOf(c, t, LV), newSkins = [];
    var had = SKINS.map(function (s, i) { return skinOk(i); }), opened = isOpen(c + 1) || c + 1 >= CO.length;
    if (rec) sc.t = t;
    if (stars > (sc.s | 0)) sc.s = stars;
    SKINS.forEach(function (s, i) { if (!had[i] && skinOk(i)) { save.own.push(i); newSkins.push(s.n); } });
    save.runs++; store();
    if (window.Net && Net.ok && Net.score) { try { Net.score('valley', totalStars()); } catch (e) {} }
    st.rec = { c: c, lv: LV, t: t, rec: rec, first: first, stars: stars, newSkins: newSkins, open: !opened };
    burst(st.x, st.y + 2, st.z + 2, 40, [1, 0.85, 0.3], 6, 1.0);
    burst(st.x, st.y + 2, st.z + 2, 30, [1, 0.45, 0.6], 6, 1.0);
    snd(523, 0.15, 'triangle', 0.14); setTimeout(function () { snd(659, 0.15, 'triangle', 0.14); }, 130); setTimeout(function () { snd(784, 0.15, 'triangle', 0.14); }, 260); setTimeout(function () { snd(1047, 0.4, 'triangle', 0.14); }, 390);
  }
  var bumpT = 0;
  function bump(g) {
    if (st.t - bumpT < 0.25) return; bumpT = st.t;
    burst(st.x + g * 0.4, st.y, st.z, 8, [1, 1, 1], 2, 0.35, false, 0.12);
    snd(160, 0.08, 'sine', 0.08);
  }

  function step(dt) {
    st.t += dt;
    if (st.shake > 0) st.shake -= dt;
    if (st.mode === 'ready') {
      st.cd -= dt;
      if (st.cd <= 0) { st.mode = 'play'; st.time = 0; st.vz = CUR.v * DIFF[LV].sp * 0.55; snd(1047, 0.35, 'square', 0.07); squeak(); }
      return;
    }
    if (st.mode === 'crash') {
      st.tumble += dt;
      st.vz *= Math.exp(-2 * dt); st.z += st.vz * dt; st.x += st.vx * dt;
      st.vy -= GRAV * dt; st.y += st.vy * dt;
      var fc = floorY(st.z) + R; if (st.y < fc) { st.y = fc; st.vy = Math.abs(st.vy) * 0.3; }
      st.endT -= dt; if (st.endT <= 0) restart();
      return;
    }
    if (st.mode === 'fall') {
      var wl = floorY(st.z) - CREV;
      st.z += st.vz * 0.3 * dt;
      if (st.y > wl) { st.vy -= GRAV * dt; st.y += st.vy * dt; }
      if (st.y <= wl) {
        if (!st.splashed) { st.splashed = true; burst(st.x, wl + 0.1, st.z, 26, [0.75, 0.92, 1], 4.5, 0.7, false, 0.16); snd(300, 0.35, 'sawtooth', 0.05, 90); }
        st.y -= 0.7 * dt; st.vy = 0;
      }
      st.endT -= dt; if (st.endT <= 0) restart();
      return;
    }
    if (st.mode === 'play') st.time += dt;
    if (st.mode === 'fin') st.endT -= dt;
    genTo(rowOf(st.z) + AHEAD);
    var steer = (SL.auto || st.mode === 'demo' || st.mode === 'fin') ? autoSteer() : inputSteer();
    if (st.mode === 'fin') steer *= 0.3;
    st.steer = steer;
    // 빠르기: 내리막이 가파를수록 빨라지고 오르막이면 느려진다. 물길 위에서는 쌩~
    var sup0 = support(st.x, st.z), onW = st.ground && sup0 && sup0.t === 3;
    if (onW && !st.water) { snd(420, 0.3, 'sawtooth', 0.04, 900); burst(st.x, st.y - 0.2, st.z, 10, [0.6, 0.9, 1], 3, 0.4, false); }
    st.water = onW;
    var SP = DIFF[LV].sp, SQ = Math.pow(SP, 0.7);
    var tv = st.mode === 'fin' ? 5 : clamp(CUR.v - 22 * hillD(st.z) + (onW ? 9 : 0), 12, 46) * SP;
    if (st.ground) st.vz += (tv - st.vz) * Math.min(1, dt * (onW ? 2.2 : st.mode === 'fin' ? 1.5 : 0.9));
    var ctl = st.ground ? 1 : 0.55;
    st.vx += -steer * 62 * SQ * ctl * dt;
    st.vx *= Math.exp(-(st.ground ? 5 : 1.4) * dt);
    st.vx = clamp(st.vx, -12 * SQ, 12 * SQ);
    st.x += st.vx * dt; st.z += st.vz * dt;
    if (st.spin > 0) st.spin -= dt;
    // 언덕 꼭대기: 땅이 중력보다 빨리 꺾여 내려가면 붕 뜬다.
    if (st.ground && hillDD(st.z) * st.vz * st.vz < -GRAV * 0.85) { st.ground = false; st.vy = slopeY(st.z) * st.vz; }
    if (!st.ground) { st.vy -= GRAV * dt; st.y += st.vy * dt; }
    // 계곡 벽 아래 눈 둑: 길 밖으로 못 나간다(부드럽게 밀어 넣는다).
    var rw = rows[rowOf(st.z)];
    if (rw) {
      var hi = edgeL(rw) - R * 0.8, lo = edgeR(rw) + R * 0.8, ov;
      if (st.x > hi) { ov = st.x - hi; st.x -= ov > 0.25 ? ov * Math.min(1, dt * 14) : ov; if (st.vx > 3) bump(1); if (st.vx > 0) st.vx = -st.vx * 0.25; }
      else if (st.x < lo) { ov = lo - st.x; st.x += ov > 0.25 ? ov * Math.min(1, dt * 14) : ov; if (st.vx < -3) bump(-1); if (st.vx < 0) st.vx = -st.vx * 0.25; }
    }
    var fy = floorY(st.z), sup = support(st.x, st.z);
    if (st.ground) {
      if (sup) { st.y = fy + R; st.vy = slopeY(st.z) * st.vz; }
      else st.ground = false;
    } else if (sup && st.y <= fy + R + 0.03 && st.y > fy + R - 0.8) {
      if (st.vy < slopeY(st.z) * st.vz - 4) { burst(st.x, fy + 0.05, st.z, 8, [1, 1, 1], 2.5, 0.4, false); snd(220, 0.08, 'sine', 0.12); }
      st.y = fy + R; st.vy = slopeY(st.z) * st.vz; st.ground = true;
    }
    if (st.ground && sup && sup.t === 2) {
      st.vy = GRAV * AIR / 2 + slopeY(st.z) * st.vz; st.ground = false; st.spin = AIR;
      squeak(); burst(st.x, fy + 0.4, st.z + 0.5, 14, [1, 0.9, 0.5], 4, 0.5);
    }
    if (!sup && st.y < fy + R - 0.8) { startFall(); return; }
    // 장애물
    var r0 = rowOf(st.z);
    for (var i = r0 - 1; i <= r0 + 1; i++) {
      var r = rows[i]; if (!r) continue;
      var zc = i * RL + RL / 2;
      for (var k = 0; k < r.n; k++) {
        if (!r.blk[k]) continue;
        var bx = tileX(r, k);
        if (Math.abs(st.x - bx) < TW * 0.33 + R * 0.6 && Math.abs(st.z - zc) < RL * 0.3 + R * 0.6 && st.y - floorY(zc) < 1.15 + R * 0.6) {
          if (st.mode === 'demo') { r.blk[k] = 0; burst(bx, floorY(zc) + 0.6, zc, 16, [0.8, 0.95, 1], 4, 0.6, false); continue; }
          if (st.mode === 'play') { crash(r.blk[k]); return; }
        }
      }
    }
    if (st.mode === 'play' && st.z >= FIN * RL + RL / 2) finish();
    if (st.mode === 'demo' && st.z > FIN * RL + 40) begin(st.course, true);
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
  function playing() { return st.mode === 'play' || st.mode === 'ready' || st.mode === 'crash' || st.mode === 'fall'; }
  window.addEventListener('keydown', function (e) {
    keys[e.code] = true; unlock();
    if ((e.code === 'Space' || e.code === 'Enter') && !$('home').classList.contains('hide')) go();
    if (e.code === 'Escape' && playing()) pause(true);
    arrows();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; arrows(); });
  window.addEventListener('blur', function () { keys = {}; ptrs = {}; if (playing()) pause(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing()) pause(true); });
  var arEl = document.querySelectorAll('.arrows i');
  function arrows() { var s = inputSteer(); arEl[0].className = s < 0 ? 'on' : ''; arEl[1].className = s > 0 ? 'on' : ''; }

  // ---------- 화면 ----------
  var vp = new Float32Array(16), proj = new Float32Array(16), view = new Float32Array(16), wm = new Float32Array(16), lm = new Float32Array(16), fm = new Float32Array(16), fm2 = new Float32Array(16), cam = {};
  var env = { vp: vp, light: LIGHT, amb: 0.62, dif: 0.5, fogC: [1, 1, 1], fog: [85, 165] };
  var OUT = { out: 0.022, flat: true, tint: [0.1, 0.12, 0.24] };
  var camX = 0, camY = 0, camA = 0, fogT = [1, 1, 1], alphaB = null, addB = null, paused = false, fov = 1;
  function applyTheme(th, now) {
    var t = TH[th];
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
  var SM = { smooth: true };
  function drawPeng(pm, mat, flapL, flapR) {
    var gl = G.gl;
    gl.depthMask(false); G.draw(pm.shell, mat, OUT);
    M.trs(lm, 0.32, 0.66, 0, 0, 0, flapL); M.mul(fm, mat, lm); G.draw(pm.fl, fm, OUT);
    M.trs(lm, -0.32, 0.66, 0, 0, 0, -flapR); M.mul(fm2, mat, lm); G.draw(pm.fr, fm2, OUT);
    gl.depthMask(true);
    G.draw(pm.body, mat, SM); G.draw(pm.fl, fm, SM); G.draw(pm.fr, fm2, SM);
  }
  function render(fdt) {
    var gl = G.gl, w = cv.width, h = cv.height, asp = w / h, i;
    for (i = 0; i < 3; i++) env.fogC[i] += (fogT[i] - env.fogC[i]) * 0.05;
    camX += (st.x - camX) * 0.12;
    var fz = floorY(st.z), sh = st.shake > 0 ? st.shake * 0.5 : 0, tall = asp < 0.8;
    var back = tall ? 7.0 : 6.4, upY = tall ? 4.4 : 3.7;
    // 가파른 내리막에서는 카메라를 비탈을 따라 기울여(앞으로 당기고 위로) 펭귄이 작아지지 않게 한다.
    var slb = (floorY(st.z - 8) - fz) / 8, aim = clamp((Math.atan(slb) - Math.atan(S)) * 0.6, 0, 0.45);
    camA += (aim - camA) * 0.08;
    var ez = st.z - (back * Math.cos(camA) - upY * Math.sin(camA));
    var wantY = Math.max(fz + back * Math.sin(camA) + upY * Math.cos(camA), floorY(ez) + 1.3);
    camY += (wantY - camY) * 0.18;
    var ex = camX + rnd(-sh, sh), ey = camY + rnd(-sh, sh);
    var ft = (tall ? 1.12 : 0.95) + clamp((st.vz - 20) * 0.006, 0, 0.12);
    fov += (ft - fov) * 0.08;
    M.persp(proj, fov, asp, 0.1, 230);
    M.look(view, ex, ey, ez, camX * 0.85 + st.x * 0.15, floorY(st.z + 15) + 0.5, st.z + 15, cam);
    M.mul(vp, proj, view);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    env.eye = [ex, ey, ez];
    G.begin(env);
    // 길 덩어리
    var r0 = rowOf(st.z), c0 = Math.floor((r0 - 6) / CH), c1 = Math.floor((r0 + AHEAD) / CH);
    genTo((c1 + 1) * CH + 1);
    for (var c in chunks) if (c < c0) { G.free(chunks[c]); delete chunks[c]; }
    for (var cc = Math.max(0, c0); cc <= c1; cc++) { if (!chunks[cc]) chunks[cc] = buildChunk(cc); G.draw(chunks[cc]); }
    for (var d = minRow; d < r0 - 12; d++) delete rows[d];
    minRow = Math.max(minRow, r0 - 12);
    // 장애물
    var tt = st.t;
    for (i = Math.max(0, r0 - 1); i <= r0 + AHEAD; i++) {
      var r = rows[i]; if (!r) continue;
      var zc = i * RL + RL / 2, fy = floorY(zc), glow = TH[r.th].glow;
      for (var k = 0; k < r.n; k++) if (r.blk[k]) { M.trs(wm, tileX(r, k), fy, zc, (i * 3 + k) % 2 ? 0.3 : -0.2, 0, 0, 1); G.draw(meshes.blk[r.blk[k] - 1], wm, glow ? { add: [0.05, 0.12, 0.2] } : G.NO); }
    }
    // 펭귄
    var sunk = st.mode === 'fall' && st.splashed && st.endT < 0.55;
    if (!sunk) {
      var pm = peng[save.skin] || peng[0];
      var yaw = clamp(Math.atan2(st.vx, Math.max(4, st.vz)) * 0.9, -0.6, 0.6) + (st.spin > 0 ? Math.PI * 2 * (1 - st.spin / AIR) : 0);
      var pitch = st.ground ? Math.atan(-slopeY(st.z)) + 0.08 : clamp(Math.atan2(-st.vy, Math.max(4, st.vz)) * 0.8, -0.3, 0.8);
      var roll = clamp(-st.vx * 0.05, -0.5, 0.5);
      if (st.mode === 'crash') { roll = st.tumble * 11; pitch = st.tumble * 5; }
      if (st.mode === 'ready') { pitch = Math.atan(-slopeY(st.z)); roll = Math.sin(tt * 6) * 0.05; }
      M.trs(wm, st.x, st.y - R, st.z, yaw, pitch, roll, 0.78);
      var air = !st.ground && st.mode !== 'crash';
      var fb = air ? 0.9 + Math.sin(tt * 26) * 0.4 : 0.35 + Math.sin(tt * 7) * 0.08;
      // 꺾는 쪽 반대 날개를 들어 균형을 잡는다
      var fl = fb + (st.steer > 0 ? 0.5 : 0), fr = fb + (st.steer < 0 ? 0.5 : 0);
      if (st.mode === 'fin') fl = fr = 1.6 + Math.sin(tt * 12) * 0.4;   // 만세!
      drawPeng(pm, wm, fl, fr);
    }
    // 그림자·입자
    if (!alphaB) { alphaB = new G.Batch(); addB = new G.Batch(); }
    var sup = support(st.x, st.z);
    if (sup && st.mode !== 'fall') {
      var hgt = Math.max(0, st.y - R - fz), a = Math.max(0, 0.32 - hgt * 0.1), ss = 0.55 * (1 + hgt * 0.15), sl = slopeY(st.z);
      alphaB.quad(st.x, fz + 0.03, st.z, ss, 0, 0, 0, sl * ss * 1.4, ss * 1.4, 0.1, 0.15, 0.3, a);
    }
    if ((st.mode === 'play' || st.mode === 'demo' || st.mode === 'fin') && st.ground) {
      var spray = 0.5 + Math.abs(st.steer) * 0.5, wcol = st.water ? [0.55, 0.88, 1] : TH[CUR.th].glow ? [0.7, 0.95, 1] : [1, 1, 1];
      for (var q = 0; q < (st.water ? 2 : 1); q++) {
        if (Math.random() < spray) P.push({ x: st.x + rnd(-0.35, 0.35), y: st.y - R + 0.1, z: st.z - 0.7, vx: rnd(-1.4, 1.4) + st.vx * 0.3, vy: rnd(0.5, st.water ? 2.6 : 1.6), vz: st.vz * 0.85, l: 0.32, m: 0.32, c: wcol, s: st.water ? 0.12 : 0.09, add: false });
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
    var p = M.persp(new Float32Array(16), 0.62, 1, 0.1, 50), v = M.look(new Float32Array(16), 0, 1.55, -3.3, 0, 0.66, 0), m = new Float32Array(16);
    G.begin({ vp: M.mul(new Float32Array(16), p, v), light: [-0.3, 0.85, -0.45], amb: 0.62, dif: 0.55, fogC: [1, 1, 1], fog: [900, 1000], eye: [0, 1.55, -3.3] });
    M.trs(m, 0, 0, 0, Math.PI + 0.45, 0, 0, 1.05);
    var o = OUT; OUT = { out: 0.02, flat: true, tint: o.tint };
    drawPeng(peng[i], m, 0.55, 0.55);
    OUT = o;
    var c2 = document.createElement('canvas'); c2.width = c2.height = size;
    c2.getContext('2d').drawImage(cv, 0, h - size, size, size, 0, 0, size, size);
    return c2.toDataURL();
  }

  // ---------- 창 ----------
  function fmt(t) { var m = Math.floor(t / 60), s = t - m * 60; return m > 0 ? m + ':' + (s < 10 ? '0' : '') + s.toFixed(2) : s.toFixed(2); }
  function fmtK(t) { var m = Math.floor(t / 60), s = t - m * 60; return m > 0 ? m + '분 ' + s.toFixed(2) + '초' : s.toFixed(2) + '초'; }
  function starStr(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '⭐' : '☆'; return s; }
  var SCR = ['home', 'skins', 'help', 'pause', 'over', 'nogl'];
  function show(id) { SCR.forEach(function (s) { $(s).classList.toggle('hide', s !== id); }); $('hud').classList.toggle('hide', !(st.mode !== 'demo' || id === 'pause')); }
  function hudCourse() {
    var c = st.course, sc = save.c[LV][c];
    $('ctag').textContent = (c + 1) + '코스 ' + DIFF[LV].e + ' ' + DIFF[LV].n;
    $('bestTag').textContent = (sc.t ? '최고 ' + fmt(sc.t) : '첫 도전') + (st.tries > 1 ? ' · ' + st.tries + '번째' : '');
  }
  var lastCd = -1, lastTime = '', lastProg = -1;
  function hudTick() {
    var cdN = st.mode === 'ready' ? (st.cd > 1.6 ? 3 : st.cd > 0.8 ? 2 : 1) : 0;
    if (cdN !== lastCd) {
      var el = $('cd');
      if (cdN > 0) { el.textContent = cdN; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); snd(660, 0.12, 'square', 0.06); }
      else if (lastCd > 0) { el.textContent = '출발!'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
      lastCd = cdN;
    }
    var ts = fmt(st.mode === 'ready' ? 0 : st.time);
    if (ts !== lastTime) { $('time').textContent = ts; lastTime = ts; }
    var pg = Math.round(clamp((st.z - 5) / (FIN * RL - 5), 0, 1) * 200);
    if (pg !== lastProg) { $('progBar').style.width = (pg / 2) + '%'; lastProg = pg; }
  }
  var popT = 0;
  function pop(txt) { if (st.mode === 'demo') return; var b = $('pop'); b.textContent = txt; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(popT); popT = setTimeout(function () { b.classList.remove('on'); }, 1200); }
  var thumbs = [];
  function courseList() {
    var box = $('courses'); box.innerHTML = '';
    CO.forEach(function (co, i) {
      var open = isOpen(i), sc = save.c[save.lv][i], b = document.createElement('button');
      b.type = 'button';
      b.className = 'co' + (i === save.sel ? ' on' : '') + (open ? '' : ' lock');
      b.innerHTML = '<b>' + (open ? co.emo : '🔒') + '</b><span>' + (i + 1) + '코스</span><small>' + (open ? (sc.t ? starStr(sc.s) : '새 코스') : '잠김') + '</small>';
      b.addEventListener('click', function () {
        unlock();
        if (!open) { snd(200, 0.15, 'square', 0.06); $('selName').textContent = '🔒 ' + i + '코스를 완주하면 열려요'; b.animate && b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return; }
        save.sel = i; store(); squeak(); homeInfo();
      });
      box.appendChild(b);
    });
  }
  function homeInfo() {
    var c = save.sel, sc = save.c[save.lv][c];
    lvList();
    $('selName').textContent = (c + 1) + '코스 ' + CO[c].name + ' · ' + CO[c].len + 'm' + (sc.t ? ' · 최고 ' + fmt(sc.t) : '');
    $('starN').textContent = totalStars();
    $('bSnd').textContent = save.mute ? '🔇' : '🔊';
    if (!skinOk(save.skin)) save.skin = 0;
    if (thumbs[save.skin]) $('pv').innerHTML = '<img alt="" src="' + thumbs[save.skin] + '">';
    courseList();
  }
  // 난이도 고르기 단추
  function lvList() {
    var box = $('lvs'); box.innerHTML = '';
    DIFF.forEach(function (d, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'lv' + (i === save.lv ? ' on' : '');
      b.innerHTML = d.e + ' ' + d.n;
      b.addEventListener('click', function () { unlock(); save.lv = LV = i; store(); squeak(); homeInfo(); begin(save.sel, true, false); });
      box.appendChild(b);
    });
  }
  function go(c) {
    if (typeof c !== 'number') c = save.sel;
    LV = save.lv;
    if (!isOpen(c)) c = 0;
    save.sel = c; store();
    unlock(); st.tries = 1; begin(c, false); paused = false; show(null);
    hudCourse(); lastTime = ''; lastProg = -1; hudTick();
    var ar = document.querySelector('.arrows'); ar.classList.remove('fade'); setTimeout(function () { ar.classList.add('fade'); }, 4500);
  }
  SL.go = go;
  function toHome() { LV = save.lv; begin(save.sel, true); paused = false; homeInfo(); show('home'); }
  function pause(on) {
    if (on && !playing()) return;
    paused = on; keys = {}; ptrs = {}; arrows();
    show(on ? 'pause' : null);
  }
  function showOver() {
    var R2 = st.rec, c = R2.c;
    $('overTitle').textContent = R2.rec && !R2.first ? '🎉 새 기록!' : '🏁 완주!';
    $('overTime').textContent = fmtK(R2.t);
    $('overStars').textContent = starStr(R2.stars);
    var lines = [(c + 1) + '코스 ' + CO[c].name + ' · ' + DIFF[R2.lv].e + ' ' + DIFF[R2.lv].n + ' · 최고 ' + fmt(save.c[R2.lv][c].t)];
    if (R2.stars < 3) lines.push('⭐3개는 ' + fmtK(parOf(c, R2.lv)) + ' 안에!');
    if (R2.open) lines.push('🔓 ' + (c + 2) + '코스가 열렸어요!');
    R2.newSkins.forEach(function (n) { lines.push('🎁 「' + n + '」 펭귄을 얻었어요!'); });
    $('overInfo').textContent = lines.join('\n');
    var nx = c + 1 < CO.length && isOpen(c + 1);
    $('bNext').classList.toggle('hide', !nx);
    $('bAgain').className = nx ? 'sb' : 'go';
    show('over');
  }
  function skinList() {
    var box = $('skinList'); box.innerHTML = '';
    SKINS.forEach(function (s, i) {
      var own = skinOk(i), b = document.createElement('button');
      b.type = 'button';
      b.className = 'sk' + (i === save.skin ? ' on' : '') + (own ? '' : ' lock');
      var need = s.need ? (s.need.c !== undefined ? '🏁 ' + (s.need.c + 1) + '코스 완주' : '⭐ ' + s.need.s + '개 모으기') : '';
      b.innerHTML = '<img alt="" src="' + (thumbs[i] || '') + '"><b>' + s.n + '</b><small>' + (own ? (i === save.skin ? '쓰는 중' : '고르기') : need) + '</small>';
      b.addEventListener('click', function () {
        if (!own) { snd(200, 0.15, 'square', 0.06); b.animate && b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return; }
        squeak(); save.skin = i; store(); skinList(); homeInfo();
      });
      box.appendChild(b);
    });
    $('starN2').textContent = totalStars();
  }
  $('bGo').addEventListener('click', function () { go(); });
  $('bSkins').addEventListener('click', function () { unlock(); skinList(); show('skins'); });
  $('bSkinBack').addEventListener('click', function () { homeInfo(); show('home'); });
  $('bHelp').addEventListener('click', function () { show('help'); });
  $('bHelpBack').addEventListener('click', function () { show('home'); });
  $('bSnd').addEventListener('click', function () { save.mute = !save.mute; store(); homeInfo(); unlock(); snd(600, 0.1); });
  $('bPause').addEventListener('click', function () { pause(true); });
  $('bResume').addEventListener('click', function () { pause(false); });
  $('bQuit').addEventListener('click', toHome);
  $('bAgain').addEventListener('click', function () { go(st.course); });
  $('bNext').addEventListener('click', function () { go(st.course + 1); });
  $('bHome').addEventListener('click', toHome);

  // ---------- 시작 ----------
  var last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (!paused) {
      acc += dt;
      while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; }
      if (st.mode !== 'demo') hudTick();
      if (st.mode === 'fin' && st.endT <= 0 && st.rec) { st.endT = 99; homeInfo(); showOver(); }
    }
    render(dt);
  }
  function boot() {
    resize();
    if (!G.init(cv)) { show('nogl'); return; }
    window.addEventListener('resize', resize);
    makeMeshes();
    for (var i = 0; i < SKINS.length; i++) thumbs[i] = thumb(i, 300);
    begin(save.sel, true); homeInfo(); show('home');
    requestAnimationFrame(frame);
    SL.ready = true;
  }
  SL.rows = function () { return rows; };
  SL.genTo = function (i) { genTo(i); };
  SL.gen = function () { return gen; };
  SL.FIN = function () { return FIN; };
  SL.thumbs = thumbs; SL.CO = CO; SL.PAR = PAR; SL.DIFF = DIFF; SL.setLv = function (l) { save.lv = LV = l; }; SL.parOf = parOf; SL.fmt = fmt;
  SL.SKINS = SKINS; SL.TH = TH; SL.support = support; SL.rowOf = rowOf; SL.tileX = tileX; SL.floorY = floorY;
  boot();
})();
