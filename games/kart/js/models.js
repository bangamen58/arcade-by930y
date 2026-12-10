// 꼬마 카트 — 모든 그림은 여기서 덩어리(공·상자·기둥)를 붙여 만든다. 사진·그림 파일 없음.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var MB = K.MB, sh = K.shade;
  var DARK = '#2a2c36', SILVER = '#c8ccd6', WHITE = '#ffffff', BLACK = '#18181c';

  // 뒤에서 읽는 숫자 하나(막대 7개). 뒤에서 보면 좌우가 바뀌므로 x 를 뒤집어 놓는다.
  var SEG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' };
  K.digit = function (m, n, cy, z, col, s) {
    var w = 0.075 * s, h = 0.075 * s, t = 0.026 * s;
    var P = { a: [0, h, w, t], d: [0, -h, w, t], g: [0, 0, w, t], b: [-w / 2, h / 2, t, h], c: [-w / 2, -h / 2, t, h], f: [w / 2, h / 2, t, h], e: [w / 2, -h / 2, t, h] };
    SEG[n].split('').forEach(function (k) { var q = P[k]; m.box(q[0], cy + q[1], z, q[2] + t, q[3] + t * 0.6, 0.02, col); });
  };
  // ---------- 카트 몸체 (앞 = +z) ----------
  K.buildBody = function (bi, accent, ci) {
    var m = new MB(), b = K.BODIES[bi], c = b.col, c2 = sh(c, 0.72), id = b.id;
    if (id === 'roll') {
      m.ball(0, 0.44, 0, 0.6, 0.27, 1.02, c, 12); m.ball(0, 0.46, 0.72, 0.42, 0.2, 0.42, c2, 10);
      m.ball(-0.52, 0.36, -0.1, 0.17, 0.15, 0.55, accent); m.ball(0.52, 0.36, -0.1, 0.17, 0.15, 0.55, accent);
      m.box(0, 0.56, -0.86, 0.62, 0.3, 0.3, SILVER);
    } else if (id === 'flat') {
      m.ball(0, 0.38, 0.05, 0.56, 0.2, 1.2, c, 12); m.ball(0, 0.4, 0.95, 0.3, 0.14, 0.34, accent, 8);
      m.box(-0.42, 0.66, -0.92, 0.07, 0.36, 0.2, DARK); m.box(0.42, 0.66, -0.92, 0.07, 0.36, 0.2, DARK); m.box(0, 0.86, -0.95, 1.14, 0.07, 0.34, c2);
      m.box(0, 0.5, -0.8, 0.5, 0.24, 0.3, SILVER);
    } else if (id === 'tub') {
      m.ball(0, 0.5, 0, 0.7, 0.36, 0.95, c, 12); m.ball(0, 0.66, 0, 0.56, 0.16, 0.8, sh(c, 0.55), 12);
      m.ball(0, 0.5, 0.86, 0.2, 0.2, 0.14, accent, 8); m.cyl(0, 0.52, -0.98, 0.1, 0.1, 0.3, SILVER, 8, 'z');
    } else if (id === 'tank') {
      m.box(0, 0.5, 0, 1.12, 0.42, 1.78, c, sh(c, 1.15)); m.box(0, 0.36, 1.0, 1.24, 0.2, 0.16, SILVER); m.box(0, 0.78, -0.72, 1.0, 0.2, 0.3, c2);
      m.ball(-0.4, 0.74, 0.86, 0.1, 0.1, 0.1, '#fff2a0', 6); m.ball(0.4, 0.74, 0.86, 0.1, 0.1, 0.1, '#fff2a0', 6); m.box(0, 0.52, 0.2, 1.16, 0.12, 0.6, accent);
    } else if (id === 'zap') {
      m.ball(0, 0.42, -0.1, 0.56, 0.24, 0.9, c, 12); m.cyl(0, 0.42, 0.75, 0.34, 0.06, 0.9, c2, 10, 'z');
      m.tri([0, 0.5, -0.5], [0, 1.15, -1.1], [0, 0.5, -1.1], accent); m.tri([0.001, 0.5, -0.5], [0.001, 0.5, -1.1], [0.001, 1.15, -1.1], accent);
      m.box(-0.62, 0.42, -0.5, 0.3, 0.05, 0.5, accent); m.box(0.62, 0.42, -0.5, 0.3, 0.05, 0.5, accent); m.cyl(0, 0.46, -1.0, 0.16, 0.2, 0.3, SILVER, 8, 'z');
    } else {
      m.ball(0, 0.46, 0.1, 0.62, 0.3, 0.9, WHITE, 10); m.ball(-0.4, 0.44, -0.6, 0.36, 0.28, 0.4, '#eaf6ff', 8); m.ball(0.4, 0.44, -0.6, 0.36, 0.28, 0.4, '#eaf6ff', 8);
      m.ball(0, 0.44, 0.8, 0.4, 0.26, 0.36, '#eaf6ff', 8); m.ball(-0.55, 0.4, 0.3, 0.26, 0.22, 0.34, c, 8); m.ball(0.55, 0.4, 0.3, 0.26, 0.22, 0.34, c, 8);
    }
    // 의자·핸들·바닥·배기통은 다 같다
    m.box(0, 0.8, -0.56, 0.66, 0.5, 0.13, DARK); m.box(0, 0.26, 0, 0.9, 0.1, 1.6, DARK);
    m.cyl(0, 0.84, 0.3, 0.17, 0.17, 0.05, BLACK, 10, 'z'); m.box(0, 0.7, 0.36, 0.06, 0.26, 0.06, DARK);
    m.cyl(-0.22, 0.6, -1.02, 0.07, 0.09, 0.26, SILVER, 6, 'z'); m.cyl(0.22, 0.6, -1.02, 0.07, 0.09, 0.26, SILVER, 6, 'z');
    m.cyl(0, 0.3, 0.74, 0.05, 0.05, 1.3, DARK, 6, 'x'); m.cyl(0, 0.3, -0.64, 0.05, 0.05, 1.3, DARK, 6, 'x');
    // 앞 범퍼·번호판·전조등·뒷등
    m.cyl(0, 0.3, 1.08, 0.085, 0.085, 1.05, SILVER, 8, 'x'); m.ball(-0.52, 0.3, 1.08, 0.09, 0.09, 0.09, SILVER, 6); m.ball(0.52, 0.3, 1.08, 0.09, 0.09, 0.09, SILVER, 6);
    m.box(0, 0.44, 1.1, 0.44, 0.24, 0.05, WHITE); m.cyl(0, 0.44, 1.13, 0.085, 0.085, 0.03, accent, 10, 'z');
    m.unlit = true; m.ball(-0.33, 0.52, 0.98, 0.09, 0.08, 0.07, '#fff6c0', 8); m.ball(0.33, 0.52, 0.98, 0.09, 0.08, 0.07, '#fff6c0', 8);
    m.ball(-0.3, 0.52, -1.1, 0.08, 0.05, 0.03, '#ff3a3a', 6); m.ball(0.3, 0.52, -1.1, 0.08, 0.05, 0.03, '#ff3a3a', 6); m.unlit = false;
    // 바퀴 덮개(몸체 색)
    [[0.68, 0.74], [-0.68, 0.74], [0.68, -0.64], [-0.68, -0.64]].forEach(function (p) { m.ball(p[0], 0.66, p[1], 0.2, 0.08, 0.36, c, 8); m.ball(p[0] * 1.03, 0.66, p[1] + 0.3, 0.17, 0.05, 0.06, c2, 5); });
    // 머리받이·핸들 테·배기구 속
    m.ball(0, 1.12, -0.6, 0.22, 0.15, 0.08, DARK, 8);
    // 의자 뒤 번호판: 뒤에서 따라갈 때 누구인지 보인다
    if (ci !== undefined) { m.cyl(0, 0.84, -0.63, 0.2, 0.2, 0.03, accent, 14, 'z'); m.cyl(0, 0.84, -0.645, 0.16, 0.16, 0.03, WHITE, 14, 'z'); K.digit(m, ci + 1, 0.84, -0.665, '#22222a', 1.5); }
    m.cyl(0, 0.84, 0.29, 0.21, 0.21, 0.03, '#3a3a44', 14, 'z'); m.ball(0, 0.84, 0.32, 0.06, 0.06, 0.03, accent, 6);
    m.cyl(-0.22, 0.6, -1.16, 0.05, 0.05, 0.02, '#1a1a1e', 6, 'z'); m.cyl(0.22, 0.6, -1.16, 0.05, 0.05, 0.02, '#1a1a1e', 6, 'z');
    // 뒤 깃발: 뒤에서 봐도 누구 차인지
    m.cyl(0.42, 0.55, -0.98, 0.025, 0.025, 1.25, SILVER, 5); m.ball(0.42, 1.82, -0.98, 0.05, 0.05, 0.05, '#ffd23f', 5);
    m.tri([0.42, 1.78, -0.98], [0.42, 1.48, -0.98], [0.9, 1.6, -1.1], accent); m.tri([0.42, 1.78, -0.981], [0.9, 1.6, -1.101], [0.42, 1.48, -0.981], accent);
    return m;
  };
  K.buildWheel = function (wi) {
    var m = new MB(), w = K.WHEELS[wi], r = w.id === 'mini' ? 0.25 : w.id === 'big' ? 0.38 : 0.31, wd = w.id === 'slick' ? 0.34 : w.id === 'puff' ? 0.36 : 0.27;
    m.cyl(0, 0, 0, r, r, wd, w.id === 'puff' ? '#4a4a58' : '#26262e', 12, 'x', '#33333d');
    m.cyl(0, 0, 0, r * 0.58, r * 0.58, wd + 0.04, w.col, 8, 'x', w.col);
    m.box(0, 0, 0, wd + 0.07, r * 0.2, r * 1.0, sh(w.col, 0.6));
    // 타이어 무늬(울퉁불퉁)·바퀴살·가운데 뚜껑
    for (var i = 0; i < 12; i++) { var a = i * 0.5236; m.box(0, Math.cos(a) * r, Math.sin(a) * r, wd * 0.9, r * 0.16, r * 0.16, '#16161a'); }
    for (var q = -1; q <= 1; q += 2) for (i = 0; i < 5; i++) { var b = i * 1.2566 + 0.3, cy = Math.cos(b), sz2 = Math.sin(b), px = q * (wd / 2 + 0.03), py = -sz2 * r * 0.06, pz = cy * r * 0.06;
      m.quad([px, py, pz], [px, cy * r * 0.56 + py, sz2 * r * 0.56 + pz], [px, cy * r * 0.56 - py, sz2 * r * 0.56 - pz], [px, -py, -pz], sh(w.col, 0.75)); }
    m.cyl(0, 0, 0, r * 0.2, r * 0.2, wd + 0.1, SILVER, 8, 'x');
    return { mb: m, r: r };
  };
  // ---------- 캐릭터(앉은 모습). 머리가 크고 몸이 작은 둥글둥글한 모습. 뒤에서도 누군지 알게 귀·꼬리가 다르다 ----------
  K.CHAR_PIVOT = [0, 0.62, -0.2];
  K.buildChar = function (ci) {
    var m = new MB(), ch = K.CHARS[ci], c = ch.col, c2 = ch.col2, k = ch.kind, d = sh(c, 0.72), HY = 1.42, HZ = -0.1;
    var RX = 0.47, RY = 0.42, RZ = 0.42, PINK = '#ff9db0', MOUTH = '#8a3b44', EYE = '#1c1418';
    // 머리 겉면에서 (x, HY+dy) 자리의 z
    function fz(x, dy) { var q = 1 - (x / RX) * (x / RX) - (dy / RY) * (dy / RY); return HZ + RZ * Math.sqrt(Math.max(0.03, q)); }
    function eyes(sp, dy, s) {
      s = s || 1;
      [-1, 1].forEach(function (q) {
        var z = fz(q * sp, dy);
        m.ball(q * sp, HY + dy, z, 0.052 * s, 0.068 * s, 0.028, EYE, 8);
        m.unlit = true; m.ball(q * sp + 0.016 * s, HY + dy + 0.028 * s, z + 0.024, 0.018 * s, 0.02 * s, 0.01, WHITE, 6); m.ball(q * sp - 0.018 * s, HY + dy - 0.022 * s, z + 0.024, 0.009 * s, 0.01 * s, 0.006, WHITE, 5); m.unlit = false;
      });
    }
    function blush(sp, dy) { [-1, 1].forEach(function (q) { m.ball(q * sp, HY + dy, fz(q * sp, dy) - 0.004, 0.078, 0.046, 0.016, PINK, 8); }); }
    function mouth(dy) { var z = fz(0, dy); m.ball(-0.028, HY + dy, z, 0.03, 0.02, 0.012, MOUTH, 6); m.ball(0.028, HY + dy, z, 0.03, 0.02, 0.012, MOUTH, 6); }
    function muzzle(dy, col, nose) { var z = fz(0, dy); m.ball(0, HY + dy, z - 0.02, 0.14, 0.095, 0.075, col, 9); m.ball(0, HY + dy + 0.035, z + 0.05, 0.042, 0.03, 0.022, nose, 6); m.ball(0, HY + dy - 0.035, z + 0.045, 0.026, 0.016, 0.012, MOUTH, 5); }
    function body(col, belly) {
      m.ball(0, 0.85, -0.2, 0.28, 0.3, 0.25, col, 10); m.ball(0, 0.81, -0.05, 0.19, 0.21, 0.13, belly, 8);
      [-1, 1].forEach(function (q) {
        m.ball(q * 0.27, 0.89, 0.05, 0.08, 0.08, 0.2, col, 7); m.ball(q * 0.19, 0.87, 0.26, 0.078, 0.078, 0.078, col, 7); m.ball(q * 0.19, 0.86, 0.3, 0.045, 0.045, 0.03, belly, 5);
        m.ball(q * 0.15, 0.63, 0.1, 0.085, 0.065, 0.14, col, 6); m.ball(q * 0.15, 0.62, 0.2, 0.05, 0.04, 0.03, belly, 5);
      });
    }
    function scarf(col) { m.cyl(0, 1.03, -0.16, 0.22, 0.2, 0.09, col, 10); m.ball(0.16, 0.98, 0.02, 0.06, 0.1, 0.04, col, 6); }
    // 경주 조끼: 등에 큰 번호(뒤에서 따라갈 때 누구인지 보이게)
    function digit(n, cy, z, col) { K.digit(m, n, cy, z, col, 1); }
    function vest(col, n) {
      m.ball(0, 0.87, -0.215, 0.292, 0.27, 0.258, col, 12); m.ball(0, 0.99, -0.2, 0.25, 0.08, 0.23, sh(col, 0.8), 10);
      [-1, 1].forEach(function (q) { m.ball(q * 0.2, 0.82, -0.02, 0.05, 0.2, 0.05, WHITE, 5); });
      m.cyl(0, 0.95, -0.455, 0.13, 0.13, 0.03, WHITE, 12, 'z'); digit(n, 0.95, -0.475, '#22222a');
    }
    function goggles(dy, col) {
      m.ball(0, HY + dy, HZ, RX * 0.97, 0.05, RZ * 0.97, '#33333d', 14);
      [-1, 1].forEach(function (q) { var z = fz(q * 0.15, dy); m.ball(q * 0.15, HY + dy, z, 0.1, 0.085, 0.05, col, 9); m.unlit = true; m.ball(q * 0.15, HY + dy, z + 0.025, 0.072, 0.06, 0.04, '#9fe8ff', 8); m.ball(q * 0.15 + 0.03, HY + dy + 0.025, z + 0.05, 0.022, 0.018, 0.01, WHITE, 4); m.unlit = false; });
    }
    function brows(dy, sp, col) { [-1, 1].forEach(function (q) { var z = fz(q * sp, dy); m.at(q * sp, HY + dy, z, 0, 1, 0, -q * 0.25); m.ball(0, 0, 0, 0.055, 0.016, 0.012, col, 5); m.at(); }); }
    function collar(col, tag) { m.cyl(0, 1.04, -0.16, 0.2, 0.2, 0.055, col, 10); m.ball(0, 1.03, 0.05, 0.04, 0.045, 0.03, tag, 6); }

    if (k === 'robot') {
      m.box(0, 0.84, -0.2, 0.5, 0.46, 0.4, c, sh(c, 1.1)); m.box(0, 0.86, 0.01, 0.26, 0.2, 0.02, DARK);
      m.unlit = true; m.ball(-0.06, 0.88, 0.03, 0.03, 0.03, 0.01, '#ff5a6a', 6); m.ball(0.04, 0.88, 0.03, 0.03, 0.03, 0.01, '#ffd23f', 6); m.unlit = false;
      [-1, 1].forEach(function (q) { m.ball(q * 0.3, 0.89, 0.05, 0.075, 0.075, 0.2, d, 6); m.ball(q * 0.2, 0.87, 0.27, 0.085, 0.085, 0.085, c2, 6); m.ball(q * 0.15, 0.63, 0.12, 0.09, 0.07, 0.14, d, 6); });
      m.ball(0, HY, HZ, 0.46, 0.4, 0.4, c, 12); m.box(0, HY - 0.01, HZ + 0.36, 0.56, 0.36, 0.08, DARK);
      m.unlit = true;
      [-1, 1].forEach(function (q) { m.ball(q * 0.15, HY + 0.03, HZ + 0.4, 0.065, 0.075, 0.02, '#40f0ff', 8); m.ball(q * 0.15 + 0.02, HY + 0.055, HZ + 0.42, 0.02, 0.022, 0.01, WHITE, 5); m.ball(q * 0.25, HY - 0.09, HZ + 0.4, 0.05, 0.028, 0.012, '#ff7a9a', 6); });
      m.ball(0, HY - 0.1, HZ + 0.4, 0.05, 0.022, 0.012, '#40f0ff', 6);
      m.ball(0, HY + 0.62, HZ, 0.08, 0.08, 0.08, c2, 8); m.unlit = false;
      m.cyl(0, HY + 0.38, HZ, 0.03, 0.03, 0.2, DARK, 6); [-1, 1].forEach(function (q) { m.cyl(q * 0.47, HY, HZ, 0.11, 0.11, 0.1, c2, 8, 'x'); });
      m.box(0, 0.88, -0.42, 0.3, 0.26, 0.08, c2); digit(ci + 1, 0.88, -0.465, '#22222a');
      return m;
    }
    body(c, c2);
    var VEST = { dog: '#e8483c', squirrel: '#58c468', bear: '#3c78e8', chick: '#4cc0ff', cat: '#ff7ab0', frog: '#ffb020', alien: '#4ad8c8' };
    vest(VEST[k] || '#e8483c', ci + 1);
    if (k === 'frog') {
      m.ball(0, HY - 0.04, HZ, 0.48, 0.36, 0.42, c, 12); m.ball(0, HY - 0.17, HZ + 0.08, 0.38, 0.19, 0.34, c2, 10);
      [-1, 1].forEach(function (q) {
        m.ball(q * 0.24, HY + 0.3, HZ + 0.04, 0.17, 0.17, 0.17, c, 9); m.ball(q * 0.24, HY + 0.32, HZ + 0.13, 0.12, 0.125, 0.1, WHITE, 8); m.ball(q * 0.24, HY + 0.32, HZ + 0.215, 0.06, 0.07, 0.03, EYE, 7);
        m.unlit = true; m.ball(q * 0.24 + 0.02, HY + 0.35, HZ + 0.24, 0.02, 0.022, 0.01, WHITE, 5); m.unlit = false;
        m.ball(q * 0.34, HY - 0.06, HZ + 0.27, 0.075, 0.045, 0.02, PINK, 7);
      });
      m.box(0, HY - 0.07, HZ + 0.405, 0.22, 0.022, 0.02, '#2a6a20'); m.ball(-0.11, HY - 0.06, HZ + 0.4, 0.02, 0.025, 0.014, '#2a6a20', 5); m.ball(0.11, HY - 0.06, HZ + 0.4, 0.02, 0.025, 0.014, '#2a6a20', 5);
      m.ball(0.12, HY + 0.33, HZ - 0.1, 0.05, 0.03, 0.05, sh(c, 0.82), 5); m.ball(-0.18, HY + 0.2, HZ - 0.24, 0.06, 0.03, 0.05, sh(c, 0.82), 5);
      scarf('#ffd23f'); m.ball(0, HY + 0.1, HZ, 0.495, 0.05, 0.435, '#ff5a5a', 14);
      return m;
    }
    if (k === 'alien') {
      m.ball(0, HY + 0.02, HZ, 0.48, 0.42, 0.42, c, 12);
      [-1, 1].forEach(function (q) {
        m.cyl(q * 0.2, HY + 0.38, HZ, 0.028, 0.028, 0.24, d, 5); m.unlit = true; m.ball(q * 0.2, HY + 0.66, HZ, 0.085, 0.085, 0.085, c2, 8); m.unlit = false;
        var z = fz(q * 0.19, 0.02); m.ball(q * 0.19, HY + 0.02, z, 0.095, 0.125, 0.03, EYE, 9);
        m.unlit = true; m.ball(q * 0.19 + 0.03, HY + 0.07, z + 0.028, 0.03, 0.034, 0.012, WHITE, 6); m.ball(q * 0.19 - 0.03, HY - 0.04, z + 0.028, 0.014, 0.016, 0.008, c2, 5); m.unlit = false;
      });
      blush(0.33, -0.13); mouth(-0.15);
      m.ball(0, HY + 0.3, HZ + 0.26, 0.05, 0.035, 0.02, c2, 6); m.ball(0, 0.68, -0.44, 0.12, 0.12, 0.06, c2, 6); collar(c2, '#ffe04a');
      return m;
    }
    m.ball(0, HY, HZ, RX, RY, RZ, c, 16);
    if (k === 'dog') {
      [-1, 1].forEach(function (q) { m.ball(q * 0.43, HY - 0.02, HZ - 0.02, 0.1, 0.27, 0.17, d, 8); });
      m.ball(-0.2, HY + 0.02, fz(-0.2, 0.02) - 0.055, 0.14, 0.15, 0.07, c2, 8);
      eyes(0.2, 0.01); muzzle(-0.1, c2, EYE); blush(0.34, -0.11);
      m.unlit = true; m.ball(0, HY - 0.19, fz(0, -0.19) - 0.01, 0.03, 0.035, 0.02, '#ff7a8a', 5); m.unlit = false;
      m.at(0, 0.7, -0.5, 0, 1, -0.9, 0); m.ball(0, 0, -0.12, 0.06, 0.06, 0.2, c2, 6); m.ball(0, 0, -0.32, 0.08, 0.08, 0.08, c2, 6); m.at(); collar('#e8483c', '#ffd23f'); goggles(0.25, '#ffd23f'); brows(0.13, 0.2, sh(c, 0.5));
    } else if (k === 'squirrel') {
      [-1, 1].forEach(function (q) { m.cyl(q * 0.26, HY + 0.3, HZ - 0.02, 0.12, 0.02, 0.26, c, 6); m.cyl(q * 0.26, HY + 0.32, HZ + 0.03, 0.065, 0.01, 0.17, '#ffb0a0', 5); m.ball(q * 0.33, HY - 0.14, HZ + 0.2, 0.15, 0.12, 0.14, c2, 8); });
      m.ball(0, HY + 0.26, HZ + 0.1, 0.07, 0.16, 0.22, d, 6);
      eyes(0.19, 0.02); blush(0.33, -0.1);
      var nz = fz(0, -0.07); m.ball(0, HY - 0.07, nz, 0.03, 0.022, 0.016, '#6a3020', 6); m.ball(0, HY - 0.15, fz(0, -0.15), 0.028, 0.035, 0.012, WHITE, 5);
      m.ball(0, 1.0, -0.62, 0.2, 0.36, 0.2, d, 8); m.ball(0, 1.42, -0.74, 0.27, 0.34, 0.24, c, 9); m.ball(0, 1.74, -0.62, 0.19, 0.19, 0.19, c, 8); m.ball(0, 1.76, -0.5, 0.1, 0.1, 0.09, c2, 6);
      m.ball(0, 1.3, -0.96, 0.08, 0.3, 0.05, c2, 6); scarf('#58c468'); brows(0.14, 0.19, sh(c, 0.5));
    } else if (k === 'bear') {
      [-1, 1].forEach(function (q) { m.ball(q * 0.34, HY + 0.33, HZ, 0.15, 0.15, 0.1, c, 9); m.ball(q * 0.34, HY + 0.33, HZ + 0.05, 0.085, 0.085, 0.07, c2, 7); });
      eyes(0.19, 0.03); muzzle(-0.09, c2, EYE); blush(0.34, -0.1);
      m.ball(0, 0.8, -0.48, 0.1, 0.1, 0.1, c2, 6); scarf('#e8483c'); goggles(0.24, '#ff8a2a'); brows(0.14, 0.19, sh(c, 0.55));
    } else if (k === 'chick') {
      eyes(0.2, 0.0); blush(0.34, -0.11);
      var bz = fz(0, -0.08); m.cyl(0, HY - 0.08, bz + 0.05, 0.07, 0, 0.12, c2, 6, 'z'); m.ball(0, HY - 0.08, bz, 0.075, 0.05, 0.04, c2, 6);
      m.ball(0.02, HY + 0.44, HZ + 0.02, 0.06, 0.13, 0.06, c, 6); m.ball(-0.07, HY + 0.42, HZ - 0.04, 0.05, 0.1, 0.05, c, 6); m.ball(0.1, HY + 0.4, HZ - 0.06, 0.045, 0.09, 0.045, c, 6);
      [-1, 1].forEach(function (q) { m.ball(q * 0.33, 0.9, -0.2, 0.08, 0.2, 0.2, sh(c, 0.88), 7); });
      m.cyl(0, 0.7, -0.46, 0.1, 0, 0.26, sh(c, 0.88), 6, 'z');
      // 머리에 얹은 달걀 껍데기 모자
      m.ball(-0.02, HY + 0.3, HZ - 0.12, 0.3, 0.14, 0.26, '#fffaf0', 9); [-0.2, 0, 0.2].forEach(function (x) { m.cyl(x - 0.02, HY + 0.36, HZ - 0.1, 0.09, 0, 0.13, '#fffaf0', 4); });
    } else if (k === 'cat') {
      [-1, 1].forEach(function (q) { m.cyl(q * 0.27, HY + 0.24, HZ, 0.15, 0.01, 0.3, c, 4); m.cyl(q * 0.27, HY + 0.27, HZ + 0.05, 0.08, 0.01, 0.19, '#ffb0c0', 4);
        var wz = fz(q * 0.3, -0.08); m.box(q * 0.4, HY - 0.06, wz - 0.02, 0.2, 0.012, 0.012, WHITE); m.box(q * 0.4, HY - 0.11, wz - 0.02, 0.18, 0.012, 0.012, WHITE); });
      eyes(0.2, 0.02, 1.05); blush(0.33, -0.12);
      m.ball(0, HY - 0.09, fz(0, -0.09) - 0.02, 0.12, 0.08, 0.05, c2, 8); m.ball(0, HY - 0.06, fz(0, -0.06) + 0.02, 0.03, 0.022, 0.016, '#ff8aa0', 6); mouth(-0.12);
      [-0.11, 0, 0.11].forEach(function (x, i) { m.ball(x, HY + 0.36 - Math.abs(x) * 0.35, HZ + 0.12, 0.028, 0.03, i === 1 ? 0.13 : 0.1, d, 5); });
      m.ball(0.24, 1.0, -0.5, 0.06, 0.32, 0.06, c, 6); m.ball(0.24, 1.32, -0.5, 0.075, 0.09, 0.075, c2, 6); collar('#4c9cf0', '#ffd23f'); brows(0.15, 0.2, sh(c, 0.55));
    }
    return m;
  };

  // ---------- 길가 꾸밈 (밑바닥이 y=0) ----------
  var PR = K.PROPS = {};
  PR.palm = function (m, r) { var h = 5 + r() * 2.5; m.cyl(0, 0, 0, 0.3, 0.2, h, '#a87848', 6); for (var i = 0; i < 6; i++) { var a = i * 1.047 + r(); m.ball(Math.cos(a) * 1.3, h - 0.1, Math.sin(a) * 1.3, 1.5, 0.22, 0.5, i % 2 ? '#3fae54' : '#56c468', 6); } m.ball(0, h - 0.2, 0, 0.36, 0.3, 0.36, '#7a4a28', 6); };
  PR.parasol = function (m, r) { var c = ['#ff5a5a', '#ffd23f', '#4cc0ff'][r() * 3 | 0]; m.cyl(0, 0, 0, 0.07, 0.07, 2.6, WHITE, 5); m.cyl(0, 2.3, 0, 1.9, 0, 0.8, c, 8); m.box(0.9, 0.25, 0.4, 0.7, 0.14, 1.6, '#ffffff'); };
  PR.rock = function (m, r) { var s = 0.8 + r() * 1.4; m.ball(0, s * 0.45, 0, s, s * 0.7, s * 0.9, '#9a938c', 6); m.ball(s * 0.7, s * 0.25, 0.3, s * 0.5, s * 0.4, s * 0.5, '#8a837c', 5); };
  PR.ball = function (m, r) { var c = ['#ff5a5a', '#4cc0ff', '#ffd23f', '#7be07b'][r() * 4 | 0]; m.ball(0, 0.9, 0, 0.9, 0.9, 0.9, c, 10); m.ball(0, 1.2, 0, 0.74, 0.62, 0.74, WHITE, 8); };
  PR.cane = function (m, r) { for (var i = 0; i < 6; i++) m.cyl(0, i * 0.6, 0, 0.22, 0.22, 0.6, i % 2 ? '#ff4a6a' : WHITE, 7); m.ball(0.3, 3.7, 0, 0.5, 0.26, 0.24, '#ff4a6a', 6); m.ball(0.7, 3.4, 0, 0.22, 0.34, 0.22, WHITE, 6); };
  PR.lolli = function (m, r) { var c = ['#ff7ab8', '#7ad0ff', '#ffe04a', '#a0f090', '#c79bff'][r() * 5 | 0], h = 3 + r() * 2; m.cyl(0, 0, 0, 0.1, 0.1, h, WHITE, 5); m.ball(0, h + 0.9, 0, 1.1, 1.1, 0.4, c, 10); m.ball(0, h + 0.9, 0, 0.6, 0.6, 0.46, WHITE, 8); };
  PR.gum = function (m, r) { [['#ff5a8a', 0, 0], ['#5ac8ff', 0.9, 0.3], ['#ffe04a', 0.3, 0.9]].forEach(function (g) { m.ball(g[1], 0.5, g[2], 0.5, 0.5, 0.5, g[0], 8); }); };
  PR.cake = function (m, r) { var c = ['#fff0d8', '#ffd0e4', '#d8f0ff'][r() * 3 | 0]; m.box(0, 2, 0, 5, 4, 5, '#d89858'); m.box(0, 4.2, 0, 5.6, 0.6, 5.6, c); m.cyl(0, 4.4, 0, 3.8, 0, 3, c, 4); m.ball(0, 7.6, 0, 0.6, 0.6, 0.6, '#ff4a6a', 8); m.box(0, 1.2, 2.52, 1.2, 2.4, 0.1, '#8a4a2a'); m.unlit = true; m.box(-1.5, 2.6, 2.52, 0.9, 0.9, 0.1, '#fff2a0'); m.box(1.5, 2.6, 2.52, 0.9, 0.9, 0.1, '#fff2a0'); m.unlit = false; };
  PR.donut = function (m, r) { for (var i = 0; i < 10; i++) { var a = i * 0.628; m.ball(Math.cos(a) * 2.2, 2.9 + Math.sin(a) * 2.2, 0, 0.95, 0.95, 0.8, i % 2 ? '#ff8ac0' : '#ffa8d0', 6); } };
  PR.tree = function (m, r) { var h = 2 + r() * 1.5, c = r() < 0.5 ? '#3f9e4a' : '#4fb858'; m.cyl(0, 0, 0, 0.35, 0.25, h, '#8a5a34', 6); m.ball(0, h + 1.4, 0, 2, 1.9, 2, c, 8); m.ball(0.9, h + 2.4, 0.4, 1.2, 1.1, 1.2, sh(c, 1.12), 6); };
  PR.hay = function (m, r) { m.cyl(0, 0.9, 0, 0.9, 0.9, 1.5, '#e8c85a', 10, 'x', '#d8b44a'); };
  PR.flower = function (m, r) { var c = ['#ff6a8a', '#ffd23f', WHITE, '#c79bff'][r() * 4 | 0]; for (var i = 0; i < 3; i++) { var x = (r() - 0.5) * 1.6, z = (r() - 0.5) * 1.6; m.cyl(x, 0, z, 0.04, 0.04, 0.5, '#3f9e4a', 4); m.ball(x, 0.6, z, 0.22, 0.12, 0.22, c, 6); m.ball(x, 0.66, z, 0.09, 0.08, 0.09, '#ffb020', 5); } };
  PR.mill = function (m, r) { m.cyl(0, 0, 0, 2.2, 1.4, 8, '#f4efe0', 8); m.cyl(0, 8, 0, 1.7, 0, 2, '#c0553a', 8); for (var i = 0; i < 4; i++) { m.at(m.bx, m.by + 7.5 * m.bs, m.bz, m.byaw, m.bs, 0, i * 1.5708 + 0.4); m.box(0, 2.6, 1.6, 0.9, 5, 0.1, '#fff8e8'); } m.at(m.bx, m.by, m.bz, m.byaw, m.bs); };
  PR.barn = function (m, r) { m.box(0, 2.2, 0, 7, 4.4, 5, '#c8483a'); m.cyl(0, 4.4, 0, 4.6, 0, 2.4, '#8a3a2e', 4); m.box(0, 1.5, 2.52, 2, 3, 0.1, '#f4efe0'); };
  PR.mush = function (m, r) { var s = 0.7 + r() * 0.9, c = ['#e8483c', '#ff9a3a', '#c468e0'][r() * 3 | 0]; m.cyl(0, 0, 0, 0.3 * s, 0.24 * s, 1.1 * s, '#f6ecd8', 7); m.ball(0, 1.1 * s, 0, 0.95 * s, 0.6 * s, 0.95 * s, c, 9); m.ball(0.4 * s, 1.52 * s, 0.3 * s, 0.2 * s, 0.1 * s, 0.2 * s, WHITE, 5); m.ball(-0.45 * s, 1.42 * s, -0.2 * s, 0.17 * s, 0.1 * s, 0.17 * s, WHITE, 5); m.ball(0, 1.68 * s, -0.1 * s, 0.18 * s, 0.07 * s, 0.18 * s, WHITE, 5); };
  PR.bigmush = function (m, r) { var c = ['#e8483c', '#4c9cf0', '#ffb020'][r() * 3 | 0]; m.cyl(0, 0, 0, 1.3, 0.9, 7, '#f6ecd8', 8); m.ball(0, 7, 0, 4.6, 2.4, 4.6, c, 10); for (var i = 0; i < 5; i++) { var a = i * 1.257; m.ball(Math.cos(a) * 2.8, 8.3, Math.sin(a) * 2.8, 0.8, 0.4, 0.8, WHITE, 6); } };
  PR.stump = function (m, r) { m.cyl(0, 0, 0, 0.9, 0.8, 0.8, '#8a5a34', 8, 'y', '#d8b888'); };
  PR.pine = function (m, r) { var s = 0.8 + r() * 0.7; m.cyl(0, 0, 0, 0.3 * s, 0.25 * s, 1.2 * s, '#7a4a2a', 5); for (var i = 0; i < 3; i++) { m.cyl(0, (1 + i * 1.4) * s, 0, (2 - i * 0.5) * s, 0, 2.2 * s, '#2f8a5a', 7); m.cyl(0, (2.2 + i * 1.4) * s, 0, (1.0 - i * 0.26) * s, 0, 1.0 * s, WHITE, 7); } };
  PR.snowman = function (m, r) { m.ball(0, 0.8, 0, 0.9, 0.85, 0.9, WHITE, 8); m.ball(0, 2.0, 0, 0.62, 0.6, 0.62, WHITE, 8); m.cyl(0, 2.0, 0.55, 0.1, 0, 0.4, '#ff8a3a', 5, 'z'); m.ball(-0.2, 2.2, 0.52, 0.07, 0.07, 0.05, BLACK, 5); m.ball(0.2, 2.2, 0.52, 0.07, 0.07, 0.05, BLACK, 5); m.cyl(0, 2.5, 0, 0.5, 0.4, 0.6, '#3a6ae0', 7); };
  PR.igloo = function (m, r) { m.ball(0, 0, 0, 3.4, 2.8, 3.4, '#eef6ff', 10); m.box(0, 0.8, 3.2, 1.6, 1.6, 1.4, '#dcecfc'); m.box(0, 0.7, 3.92, 1, 1.3, 0.05, '#3a4a6a'); };
  PR.lamp = function (m, r) { m.cyl(0, 0, 0, 0.12, 0.09, 5, '#5a6078', 5); m.box(0.6, 5, 0, 1.4, 0.12, 0.2, '#5a6078'); m.unlit = true; m.ball(1.2, 4.8, 0, 0.3, 0.2, 0.3, '#fff2a0', 6); m.unlit = false; };
  PR.sign = function (m, r) { var c = ['#ff4a8a', '#40e0ff', '#a0ff5a', '#ffd23f'][r() * 4 | 0]; m.cyl(0, 0, 0, 0.1, 0.1, 3, '#5a6078', 5); m.unlit = true; m.box(0, 3.6, 0, 2.4, 1.3, 0.2, c); m.box(0, 3.6, 0.02, 1.8, 0.3, 0.22, WHITE); m.unlit = false; };
  PR.bush = function (m, r) { m.ball(0, 0.5, 0, 1.1, 0.8, 1, '#2a6a4a', 7); m.ball(0.8, 0.4, 0.3, 0.7, 0.6, 0.7, '#2f7a52', 6); };
  function tower(m, r, w, h, col) {
    m.box(0, h / 2, 0, w, h, w, col); m.unlit = true;
    var cols = ['#ffe890', '#ffd060', '#a0e8ff', '#ff9ac0'];
    for (var y = 1.5; y < h - 1; y += 2.2) for (var s = 0; s < 4; s++) for (var q = -1; q <= 1; q++) {
      if (r() < 0.45) continue; var c = cols[r() * 4 | 0], o = q * w * 0.3, e = w / 2 + 0.03;
      var hw2 = w * 0.1, p = s === 0 ? [[o - hw2, e], [o + hw2, e]] : s === 1 ? [[o - hw2, -e], [o + hw2, -e]] : s === 2 ? [[e, o - hw2], [e, o + hw2]] : [[-e, o - hw2], [-e, o + hw2]];
      m.quad([p[0][0], y - 0.55, p[0][1]], [p[1][0], y - 0.55, p[1][1]], [p[1][0], y + 0.55, p[1][1]], [p[0][0], y + 0.55, p[0][1]], c);
    }
    m.unlit = false;
  }
  PR.tower = function (m, r) { tower(m, r, 6 + r() * 4, 12 + r() * 20, ['#343a5c', '#3c3460', '#2c3a58'][r() * 3 | 0]); };
  PR.tower2 = function (m, r) { var h = 22 + r() * 16; tower(m, r, 7, h, '#2e3454'); m.cyl(0, h, 0, 0.15, 0.05, 6, '#8a90a8', 4); m.unlit = true; m.ball(0, h + 6, 0, 0.4, 0.4, 0.4, '#ff4a4a', 5); m.unlit = false; };
  PR.cactus = function (m, r) { var h = 2.4 + r() * 2; m.cyl(0, 0, 0, 0.45, 0.4, h, '#4a9a50', 7); m.ball(0, h, 0, 0.42, 0.4, 0.42, '#4a9a50', 7); m.cyl(0.6, h * 0.45, 0, 0.2, 0.2, 0.9, '#4a9a50', 6, 'x'); m.cyl(1.0, h * 0.45, 0, 0.22, 0.2, 1.2, '#57a85c', 6); m.cyl(-0.6, h * 0.6, 0, 0.2, 0.2, 0.9, '#4a9a50', 6, 'x'); m.cyl(-1.0, h * 0.6, 0, 0.22, 0.2, 0.9, '#57a85c', 6); };
  PR.pillar = function (m, r) { var h = 3 + r() * 4; m.box(0, 0.25, 0, 1.8, 0.5, 1.8, '#e0c898'); m.cyl(0, 0.5, 0, 0.6, 0.55, h, '#ecd8a8', 8); if (r() < 0.6) m.box(0, h + 0.75, 0, 1.7, 0.5, 1.7, '#e0c898'); };
  PR.pyramid = function (m, r) { var s = 14 + r() * 10; m.cyl(0, 0, 0, s, 0, s * 0.8, '#e2b868', 4); };
  PR.block = function (m, r) { var c = ['#ff5a4a', '#4c9cf0', '#ffd23f', '#58c468', '#c468e0'], s = 1.2 + r() * 0.6; m.box(0, s / 2, 0, s, s, s, c[r() * 5 | 0]); if (r() < 0.5) m.box(0.1, s * 1.5, 0.1, s * 0.9, s, s * 0.9, c[r() * 5 | 0]); };
  PR.blocks = function (m, r) { var c = ['#ff5a4a', '#4c9cf0', '#ffd23f', '#58c468', '#c468e0']; for (var i = 0; i < 4; i++) { var s = 4 - i * 0.5; m.box((r() - 0.5), s / 2 + i * 3.6, (r() - 0.5), s, 3.6, s, c[r() * 5 | 0]); } if (r() < 0.5) m.cyl(0, 14.4, 0, 2.4, 0, 3, c[r() * 5 | 0], 4); };
  PR.pencil = function (m, r) { var c = ['#ffd23f', '#ff7a5a', '#5ac8ff'][r() * 3 | 0]; m.cyl(0, 0, 0, 0.4, 0.4, 5, c, 6); m.cyl(0, 5, 0, 0.4, 0.1, 0.9, '#f0d8b0', 6); m.cyl(0, 5.9, 0, 0.1, 0, 0.25, DARK, 6); };
  PR.spire = function (m, r) { var h = 3 + r() * 6; m.cyl(0, 0, 0, 1.2 + r(), 0.2, h, '#4a3a38', 5); m.cyl(0.9, 0, 0.5, 0.8, 0, h * 0.5, '#3e3030', 5); };
  PR.cone = function (m, r) { m.cyl(0, 0, 0, 22, 7, 22, '#4a3432', 9); m.unlit = true; m.cyl(0, 22, 0, 6.6, 0, 1.5, '#ff8a2a', 9); m.cyl(3, 10, 6, 1.5, 0.6, 12, '#ff7a1a', 5); m.unlit = false; };
  PR.gear = function (m, r) { var R = 1.6 + r() * 1.6, c = ['#c8a050', '#a8b0b8', '#b87848'][r() * 3 | 0]; m.cyl(0, R + 0.3, 0, R, R, 0.5, c, 12, 'x'); for (var i = 0; i < 8; i++) { var a = i * 0.785; m.box(0, R + 0.3 + Math.cos(a) * R, Math.sin(a) * R, 0.5, 0.6, 0.6, sh(c, 0.85)); } m.cyl(0, R + 0.3, 0, 0.3, 0.3, 0.8, DARK, 6, 'x'); };
  PR.pipe = function (m, r) { var h = 2 + r() * 3; m.cyl(0, 0, 0, 0.5, 0.5, h, '#a86a3a', 8); m.cyl(0, h, 0, 0.65, 0.65, 0.3, '#c88a4a', 8); };
  PR.crate = function (m, r) { m.box(0, 0.7, 0, 1.4, 1.4, 1.4, '#b88a50'); m.box(0, 0.7, 0, 1.46, 0.2, 1.46, '#8a6238'); };
  PR.chimney = function (m, r) { var h = 14 + r() * 12; m.cyl(0, 0, 0, 2.4, 1.6, h, '#a8623a', 8); m.cyl(0, h, 0, 1.9, 1.9, 0.8, '#5a4630', 8); m.ball(0.5, h + 2.4, 0, 1.6, 1.3, 1.6, '#f4ead8', 6); m.ball(1.6, h + 4.6, 0.4, 2.1, 1.6, 2.1, '#fff6e8', 6); };
  PR.clockt = function (m, r) { m.box(0, 9, 0, 6, 18, 6, '#b88048'); m.cyl(0, 18, 0, 4.6, 0, 5, '#8a4a2a', 4); m.unlit = true; m.cyl(0, 14, 3.05, 2.2, 2.2, 0.1, '#fff6d8', 12, 'z'); m.box(0, 14.7, 3.12, 0.2, 1.5, 0.05, DARK); m.box(0.5, 14, 3.12, 1.1, 0.2, 0.05, DARK); m.unlit = false; };
  PR.antenna = function (m, r) { m.cyl(0, 0, 0, 0.1, 0.06, 3.6, '#c8d4f0', 5); m.unlit = true; m.ball(0, 3.7, 0, 0.2, 0.2, 0.2, r() < 0.5 ? '#ff4a6a' : '#40e0ff', 6); m.unlit = false; };
  PR.lightp = function (m, r) { m.cyl(0, 0, 0, 0.3, 0.3, 0.5, '#5a6aa0', 6); m.unlit = true; m.cyl(0, 0.5, 0, 0.2, 0.2, 1.4, ['#40e0ff', '#ff7ae0', '#a0ff5a'][r() * 3 | 0], 6); m.unlit = false; };
  PR.planet = function (m, r) { var c = ['#ff9a5a', '#7ac0ff', '#c79bff', '#ffd880'][r() * 4 | 0], s = 7 + r() * 9; m.ball(0, 0, 0, s, s, s, c, 14); if (r() < 0.6) m.cyl(0, -0.3, 0, s * 1.7, s * 1.25, 0.6, sh(c, 1.2), 18); };
  PR.rockf = function (m, r) { var s = 1.5 + r() * 3; m.ball(0, 0, 0, s, s * 0.7, s * 0.85, '#6a6480', 6); m.ball(s * 0.6, s * 0.3, 0, s * 0.5, s * 0.4, s * 0.5, '#5a546e', 5); };
  PR.sat = function (m, r) { m.box(0, 0, 0, 2, 2, 3, '#c8d4f0'); m.box(-4, 0, 0, 5, 0.1, 2, '#3a5ae0'); m.box(4, 0, 0, 5, 0.1, 2, '#3a5ae0'); m.cyl(0, 1, 0, 1.2, 0.2, 1, WHITE, 8); };
  PR.starp = function (m, r) { var c = ['#ffe04a', '#ff9ad0', '#9ae0ff'][r() * 3 | 0], s = 0.4 + r() * 0.3; m.cyl(0, 0, 0, 0.06, 0.06, 1.6, WHITE, 4); m.unlit = true; m.cyl(0, 1.6 + s * 1.3, 0, s, 0, s * 1.3, c, 5); m.cyl(0, 1.6 + s * 1.3, 0, s, 0, -s * 1.3, c, 5); m.unlit = false; };
  PR.cloudp = function (m, r) { m.ball(0, 0.4, 0, 1.6, 1, 1.3, WHITE, 7); m.ball(1.3, 0.2, 0.3, 1.1, 0.8, 1, '#f4f6ff', 6); m.ball(-1.2, 0.1, -0.2, 1, 0.7, 0.9, '#f4f6ff', 6); };
  PR.cloudf = function (m, r) { var s = 4 + r() * 6; m.ball(0, 0, 0, s * 1.6, s * 0.7, s * 1.2, WHITE, 8); m.ball(s * 1.3, -s * 0.1, s * 0.3, s, s * 0.6, s, '#f4f0ff', 7); m.ball(-s * 1.2, -s * 0.15, -s * 0.2, s * 1.1, s * 0.55, s * 0.9, '#fff0f8', 7); };
  PR.arc = function (m, r) { var cs = ['#ff5a5a', '#ffa03a', '#ffe04a', '#6ad06a', '#4c9cf0', '#a070e0']; m.unlit = true; for (var b = 0; b < 6; b++) for (var i = 0; i < 14; i++) { var a = Math.PI * i / 13, R = 26 - b * 1.6; m.box(Math.cos(a) * R, Math.sin(a) * R - 6, 0, 6.2, 1.7, 1.2, cs[b]); } m.unlit = false; };

  // 정글
  PR.fern = function (m, r) { var c = r() < 0.5 ? '#2f8a3a' : '#3fa048'; for (var i = 0; i < 7; i++) { var a = i * 0.9 + r(); m.at(m.bx, m.by, m.bz, m.byaw + a, m.bs, 0.7, 0); m.ball(0, 0.5, 0.9, 0.22, 0.08, 1.0, i % 2 ? c : sh(c, 1.15), 5); } m.at(m.bx, m.by, m.bz, m.byaw, m.bs); };
  PR.bigfern = function (m, r) { for (var i = 0; i < 8; i++) { var a = i * 0.785; m.at(m.bx, m.by, m.bz, m.byaw + a, m.bs * 3.2, 0.8, 0); m.ball(0, 0.5, 0.9, 0.22, 0.08, 1.0, i % 2 ? '#2a7a36' : '#3a9442', 5); } m.at(m.bx, m.by, m.bz, m.byaw, m.bs); };
  PR.jtree = function (m, r) { var h = 6 + r() * 5; m.cyl(0, 0, 0, 0.6, 0.35, h, '#7a5432', 7); m.cyl(0.3, h * 0.5, 0, 0.05, 0.05, h * 0.5, '#4a8a3a', 4); m.cyl(-0.3, h * 0.6, 0.2, 0.05, 0.05, h * 0.4, '#4a8a3a', 4);
    m.ball(0, h + 1, 0, 3.2, 1.6, 3.2, '#2f8a3a', 9); m.ball(1.4, h + 1.8, 0.6, 2, 1.2, 2, '#3fa048', 7); m.ball(-1.3, h + 1.6, -0.8, 1.9, 1.1, 1.9, '#2a7a36', 7); m.ball(0.4, h + 0.2, 1.8, 0.3, 0.3, 0.3, '#ff5a5a', 5); m.ball(-1.6, h + 0.4, 0.6, 0.3, 0.3, 0.3, '#ffd23f', 5); };
  PR.bigflower = function (m, r) { var c = ['#ff4a8a', '#ff8a2a', '#c45ae0'][r() * 3 | 0]; m.cyl(0, 0, 0, 0.08, 0.08, 1.6, '#3f9e4a', 5); for (var i = 0; i < 5; i++) { var a = i * 1.257; m.ball(Math.cos(a) * 0.55, 1.7, Math.sin(a) * 0.55, 0.5, 0.15, 0.5, c, 6); } m.ball(0, 1.78, 0, 0.3, 0.2, 0.3, '#ffe04a', 6); m.ball(0.6, 0.3, 0, 0.6, 0.1, 0.3, '#3f9e4a', 5); };
  PR.mrock = function (m, r) { var s = 0.9 + r(); m.ball(0, s * 0.45, 0, s, s * 0.7, s * 0.9, '#8a8a80', 6); m.ball(0, s * 0.85, 0, s * 0.8, s * 0.25, s * 0.7, '#4fa048', 6); };
  PR.falls = function (m, r) { m.box(0, 14, 0, 22, 28, 10, '#8a7a5a', '#4f9a48'); m.box(-7, 22, 0, 8, 16, 11, '#7a6a4e', '#4f9a48'); [[-9, 8], [8, 18], [-4, 26], [10, 6]].forEach(function (p) { m.ball(p[0], p[1], 5.2, 2.6, 1.6, 0.8, '#3f9a48', 6); m.ball(p[0], p[1], -5.2, 2.6, 1.6, 0.8, '#3f9a48', 6); }); m.unlit = true; m.box(2, 13, 5.1, 7, 26, 0.3, '#bff0ff'); m.box(2, 13, 5.2, 2.4, 26, 0.3, '#ffffff'); m.unlit = false; m.ball(2, 0.6, 7, 6, 1.2, 4, '#e8faff', 8); m.ball(9, 28, 0, 4, 2, 4, '#3fa048', 7); m.ball(-6, 31, 0, 5, 2.4, 5, '#2f8a3a', 7); };
  // 가을
  PR.maple = function (m, r) { var h = 2.4 + r() * 1.6, c = ['#ff5a2a', '#ff8a1a', '#ffc02a', '#e8402a'][r() * 4 | 0]; m.cyl(0, 0, 0, 0.35, 0.25, h, '#6a4028', 6); m.ball(0, h + 1.5, 0, 2.2, 1.9, 2.2, c, 8); m.ball(1, h + 2.4, 0.4, 1.3, 1.1, 1.3, sh(c, 1.12), 6); m.ball(-0.9, h + 2.1, -0.6, 1.2, 1, 1.2, sh(c, 0.9), 6); };
  PR.pumpkin = function (m, r) { var s = 0.7 + r() * 0.5; for (var i = 0; i < 6; i++) { var a = i * 1.047; m.ball(Math.cos(a) * 0.35 * s, 0.55 * s, Math.sin(a) * 0.35 * s, 0.45 * s, 0.55 * s, 0.45 * s, i % 2 ? '#ff8a1a' : '#f07a10', 7); } m.cyl(0, 1.0 * s, 0, 0.08 * s, 0.06 * s, 0.35 * s, '#4a7a2a', 5); };
  PR.leafpile = function (m, r) { ['#ff6a2a', '#ffb020', '#e84a2a'].forEach(function (c, i) { m.ball((i - 1) * 0.7, 0.25, (r() - 0.5) * 0.6, 0.9, 0.35, 0.8, c, 6); }); };
  // 바닷속
  PR.coral = function (m, r) { var c = ['#ff6a8a', '#ff9a4a', '#c46ae0', '#ffd23f'][r() * 4 | 0]; m.cyl(0, 0, 0, 0.3, 0.22, 1.6, c, 6); for (var i = 0; i < 4; i++) { var a = i * 1.57 + r(); m.at(m.bx, m.by, m.bz, m.byaw + a, m.bs, 0.6, 0); m.cyl(0, 0.8, 0, 0.18, 0.12, 1.4, sh(c, 1.1), 5); m.ball(0, 2.2, 0, 0.24, 0.24, 0.24, sh(c, 1.25), 5); } m.at(m.bx, m.by, m.bz, m.byaw, m.bs); m.ball(0, 1.7, 0, 0.3, 0.3, 0.3, sh(c, 1.25), 5); };
  PR.seaweed = function (m, r) { var n = 2 + (r() * 3 | 0); for (var j = 0; j < n; j++) { var x = (r() - 0.5) * 1.4, z = (r() - 0.5) * 1.4, h = 2 + r() * 3; for (var i = 0; i < 5; i++) m.ball(x + Math.sin(i * 1.3 + j) * 0.25, h * (i + 0.5) / 5, z, 0.2, h / 7, 0.12, i % 2 ? '#3aa858' : '#2f9a4a', 5); } };
  PR.shell = function (m, r) { var c = ['#ffd0c0', '#fff0d8', '#ffb8d0'][r() * 3 | 0]; for (var i = 0; i < 5; i++) { var a = -0.9 + i * 0.45; m.at(m.bx, m.by, m.bz, m.byaw + a, m.bs, 0, 0); m.ball(0, 0.15, 0.4, 0.16, 0.12, 0.45, i % 2 ? c : sh(c, 0.9), 5); } m.at(m.bx, m.by, m.bz, m.byaw, m.bs); };
  PR.starfish = function (m, r) { var c = ['#ff7a5a', '#ffb040', '#ff6aa0'][r() * 3 | 0]; for (var i = 0; i < 5; i++) { var a = i * 1.257; m.ball(Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4, 0.4, 0.08, 0.14, c, 5); } m.ball(0, 0.12, 0, 0.22, 0.1, 0.22, c, 6); };
  PR.bigcoral = function (m, r) { var c = ['#ff6a8a', '#ff9a4a', '#c46ae0', '#5ad0e0'][r() * 4 | 0], h = 6 + r() * 8; m.cyl(0, 0, 0, 1.6, 1.0, h, c, 7); for (var i = 0; i < 5; i++) { var a = i * 1.257 + r(), y = h * (0.35 + r() * 0.5); m.ball(Math.cos(a) * 2.2, y, Math.sin(a) * 2.2, 1.4, 0.9, 1.4, sh(c, 1.15), 6); } m.ball(0, h, 0, 2.2, 1.4, 2.2, sh(c, 1.2), 7); };
  PR.clam = function (m, r) { m.ball(0, 2, 0, 6, 2.2, 5, '#c8a8e0', 9); m.at(m.bx, m.by + 2 * m.bs, m.bz, m.byaw, m.bs, -0.5, 0); m.ball(0, 0.2, -1, 6, 1.6, 5, '#d8b8f0', 9); m.at(m.bx, m.by, m.bz, m.byaw, m.bs); m.unlit = true; m.ball(0, 3.2, 1.4, 1.6, 1.6, 1.6, '#fff8ff', 10); };
  PR.ship = function (m, r) { m.at(m.bx, m.by, m.bz, m.byaw, m.bs * 1.6, 0, 0.25); m.box(0, 2, 0, 5, 3, 13, '#8a5a34', '#6a4426'); m.cyl(0, 2, 6.5, 2.5, 0.3, 3, '#7a4a2a', 6, 'z'); m.cyl(0, 3.5, 0, 0.3, 0.25, 11, '#6a4426', 6); m.box(0, 10, 0.2, 6, 4, 0.2, '#f4ead8'); m.box(0, 4, -5, 4, 2, 3, '#7a4a2a'); m.unlit = true; m.ball(-2.55, 2.6, 2, 0.5, 0.5, 0.5, '#ffe890', 6); m.ball(-2.55, 2.6, -1, 0.5, 0.5, 0.5, '#ffe890', 6); m.unlit = false; m.at(m.bx, m.by, m.bz, m.byaw, m.bs); };
  // 놀이공원
  PR.balloons = function (m, r) { var cs = ['#ff4a6a', '#ffd23f', '#4cc0ff', '#7be07b', '#c79bff']; m.cyl(0, 0, 0, 0.05, 0.05, 2.2, WHITE, 4); for (var i = 0; i < 5; i++) { var a = i * 1.257, x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55; m.ball(x, 3 + (i % 2) * 0.5, z, 0.5, 0.6, 0.5, cs[i], 7); } };
  PR.bulblamp = function (m, r) { m.cyl(0, 0, 0, 0.14, 0.1, 4.2, '#ffd23f', 6); m.ball(0, 4.3, 0, 0.3, 0.3, 0.3, '#ffd23f', 6); m.unlit = true; var cs = ['#ff6a9a', '#fff2a0', '#7ae0ff']; for (var i = 0; i < 3; i++) { var a = i * 2.094; m.box(Math.cos(a) * 0.6, 3.8, Math.sin(a) * 0.6, 0.1, 0.1, 0.1, WHITE); m.ball(Math.cos(a) * 0.8, 3.5, Math.sin(a) * 0.8, 0.28, 0.32, 0.28, cs[i], 6); } m.unlit = false; };
  PR.flagpole = function (m, r) { var c = ['#ff4a8a', '#4cc0ff', '#ffd23f'][r() * 3 | 0]; m.cyl(0, 0, 0, 0.08, 0.08, 5, WHITE, 5); m.tri([0, 5, 0], [0, 4, 0], [1.6, 4.5, 0], c); m.tri([0, 5, 0.01], [1.6, 4.5, 0.01], [0, 4, 0.01], c); m.ball(0, 5.1, 0, 0.15, 0.15, 0.15, '#ffd23f', 5); };
  PR.icecream = function (m, r) { var cs = ['#ffb0d0', '#a8e8ff', '#fff0a0', '#b8f0b0']; m.cyl(0, 0, 0, 0.1, 0.7, 2, '#e0a860', 7); m.ball(0, 2.3, 0, 0.85, 0.7, 0.85, cs[r() * 4 | 0], 8); m.ball(0, 3, 0, 0.65, 0.55, 0.65, cs[r() * 4 | 0], 8); m.ball(0, 3.6, 0, 0.18, 0.18, 0.18, '#ff3a5a', 5); };
  PR.ferris = function (m, r) { var R = 16, cs = ['#ff4a6a', '#ffd23f', '#4cc0ff', '#7be07b', '#c79bff', '#ff9a3a']; m.cyl(-6, 0, 0, 0.5, 0.4, R + 2, '#e8e8f0', 6); m.cyl(6, 0, 0, 0.5, 0.4, R + 2, '#e8e8f0', 6); m.cyl(0, R + 2, 0, 1, 1, 13, '#c8ccd6', 8, 'x');
    m.unlit = true; for (var i = 0; i < 24; i++) { var a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12; m.quad([-0.3, R + 2 + Math.sin(a) * R, Math.cos(a) * R], [-0.3, R + 2 + Math.sin(b) * R, Math.cos(b) * R], [-0.3, R + 2 + Math.sin(b) * (R - 0.8), Math.cos(b) * (R - 0.8)], [-0.3, R + 2 + Math.sin(a) * (R - 0.8), Math.cos(a) * (R - 0.8)], i % 2 ? '#fff2a0' : '#ff8ac0'); } m.unlit = false;
    for (i = 0; i < 8; i++) { var c = i * Math.PI / 4; var sy = Math.sin(c), sz = Math.cos(c), py = -sz * 0.25, pz = sy * 0.25; m.quad([0.2, R + 2 + py, pz], [0.2, R + 2 + sy * R + py, sz * R + pz], [0.2, R + 2 + sy * R - py, sz * R - pz], [0.2, R + 2 - py, -pz], '#e8e8f0'); m.quad([-0.2, R + 2 - py, -pz], [-0.2, R + 2 + sy * R - py, sz * R - pz], [-0.2, R + 2 + sy * R + py, sz * R + pz], [-0.2, R + 2 + py, pz], '#e8e8f0'); m.box(0, R + 2 + Math.sin(c) * R - 1.6, Math.cos(c) * R, 2.4, 2.2, 2.4, cs[i % 6], WHITE); } };
  PR.tent = function (m, r) { var cs = [['#ff4a6a', WHITE], ['#4c8cf0', '#ffd23f'], ['#a04ce0', WHITE]][r() * 3 | 0]; for (var i = 0; i < 12; i++) { var a = i * 0.5236, b = a + 0.5236; m.quad([Math.cos(a) * 8, 0, Math.sin(a) * 8], [Math.cos(b) * 8, 0, Math.sin(b) * 8], [Math.cos(b) * 8, 6, Math.sin(b) * 8], [Math.cos(a) * 8, 6, Math.sin(a) * 8], cs[i % 2]); m.tri([Math.cos(a) * 8.6, 6, Math.sin(a) * 8.6], [0, 13, 0], [Math.cos(b) * 8.6, 6, Math.sin(b) * 8.6], cs[(i + 1) % 2]); } m.cyl(0, 13, 0, 0.1, 0.1, 2.4, WHITE, 4); m.tri([0, 15.4, 0], [0, 14.4, 0], [1.8, 14.9, 0], '#ffd23f'); };
  PR.coaster = function (m, r) { var cs = '#ff4a6a'; for (var i = 0; i < 26; i++) { var t = i / 26, x = (t - 0.5) * 30, h = 6 + 12 * Math.abs(Math.sin(t * Math.PI * 2.2)), t2 = (i + 1) / 26, x2 = (t2 - 0.5) * 30, h2 = 6 + 12 * Math.abs(Math.sin(t2 * Math.PI * 2.2));
    m.quad([x, h, -1.2], [x2, h2, -1.2], [x2, h2, 1.2], [x, h, 1.2], cs, true); m.quad([x, h - 0.6, -1.2], [x2, h2 - 0.6, -1.2], [x2, h2, -1.2], [x, h, -1.2], '#c8304a'); if (i % 2 === 0) m.cyl(x, 0, 0, 0.3, 0.3, h, '#e8e8f0', 5); } };

  // ---------- 움직이는 장애물 ----------
  var MV = K.MOVERS = {};
  MV.crab = function (m) { m.ball(0, 0.6, 0, 1.1, 0.6, 0.8, '#ff5a4a', 9); [-1, 1].forEach(function (q) { m.ball(q * 1.3, 0.9, 0.5, 0.45, 0.35, 0.3, '#ff7a5a', 6); m.cyl(q * 0.4, 1.0, 0.3, 0.06, 0.06, 0.5, '#ff5a4a', 4); m.ball(q * 0.4, 1.6, 0.3, 0.18, 0.18, 0.18, WHITE, 6); m.ball(q * 0.4, 1.62, 0.44, 0.09, 0.09, 0.06, BLACK, 5); for (var i = -1; i <= 1; i++) m.ball(q * 1.1, 0.25, i * 0.4 - 0.2, 0.4, 0.1, 0.08, '#e8483c', 4); }); };
  MV.sheep = function (m) { m.ball(0, 1.0, 0, 1.0, 0.85, 1.25, WHITE, 8); m.ball(0.5, 1.5, 0.3, 0.5, 0.4, 0.5, '#f4f4f4', 6); m.ball(-0.5, 1.4, -0.4, 0.5, 0.4, 0.5, '#f4f4f4', 6); m.ball(0, 1.3, 1.2, 0.4, 0.42, 0.45, '#3a3438', 7); m.ball(-0.16, 1.4, 1.6, 0.07, 0.08, 0.04, WHITE, 5); m.ball(0.16, 1.4, 1.6, 0.07, 0.08, 0.04, WHITE, 5); [[-0.5, 0.7], [0.5, 0.7], [-0.5, -0.7], [0.5, -0.7]].forEach(function (p) { m.cyl(p[0], 0, p[1], 0.12, 0.12, 0.5, '#3a3438', 5); }); };
  MV.gumball = function (m) { m.ball(0, 1.3, 0, 1.3, 1.3, 1.3, '#ff5a9a', 12); m.ball(0.5, 1.9, 0.5, 0.4, 0.3, 0.4, '#ffb0d0', 6); m.ball(0, 1.3, 0, 1.33, 0.25, 1.33, WHITE, 12); };
  MV.snail = function (m) { m.ball(0, 0.35, 0.3, 0.5, 0.35, 1.2, '#f0d890', 7); m.ball(0, 1.1, -0.2, 0.4, 0.95, 0.95, '#c8703a', 10); m.ball(0.02, 1.1, -0.2, 0.42, 0.55, 0.55, '#e8a05a', 8); [-1, 1].forEach(function (q) { m.cyl(q * 0.2, 0.5, 1.2, 0.05, 0.05, 0.6, '#f0d890', 4); m.ball(q * 0.2, 1.15, 1.2, 0.13, 0.13, 0.13, BLACK, 5); }); };
  MV.snowball = function (m) { m.ball(0, 1.3, 0, 1.3, 1.3, 1.3, WHITE, 10); m.ball(0.6, 1.8, 0.3, 0.5, 0.4, 0.5, '#dcecfc', 6); m.ball(-0.5, 0.8, -0.6, 0.5, 0.5, 0.5, '#dcecfc', 6); };
  MV.car = function (m) { var c = '#ffd23f'; m.box(0, 0.7, 0, 1.7, 0.7, 3.2, c); m.box(0, 1.35, -0.2, 1.5, 0.7, 1.7, '#fff2a0'); m.box(0, 1.4, -0.2, 1.54, 0.4, 1.3, '#3a4a6a'); m.unlit = true; m.box(-0.5, 0.8, -1.62, 0.4, 0.25, 0.05, '#ff3a3a'); m.box(0.5, 0.8, -1.62, 0.4, 0.25, 0.05, '#ff3a3a'); m.box(-0.5, 0.8, 1.62, 0.4, 0.25, 0.05, '#fff8c0'); m.box(0.5, 0.8, 1.62, 0.4, 0.25, 0.05, '#fff8c0'); m.unlit = false; [[-0.85, 1], [0.85, 1], [-0.85, -1], [0.85, -1]].forEach(function (p) { m.cyl(p[0], 0.35, p[1], 0.35, 0.35, 0.3, DARK, 8, 'x'); }); };
  MV.weed = function (m) { m.ball(0, 1.2, 0, 1.2, 1.2, 1.2, '#b08a4a', 7); m.ball(0, 1.2, 0, 1.3, 0.5, 0.9, '#98743a', 6); m.ball(0, 1.2, 0, 0.6, 1.3, 1.0, '#c09a5a', 6); };
  MV.train = function (m) { m.box(0, 1.1, 0.9, 1.6, 1.3, 2.2, '#e8483c'); m.cyl(0, 1.1, 2.6, 0.7, 0.7, 1.4, '#3c78e8', 8, 'z'); m.cyl(0, 1.7, 2.8, 0.2, 0.3, 0.7, DARK, 6); m.box(0, 2.0, 0.6, 1.8, 0.2, 1.8, '#ffd23f'); m.box(0, 1.0, -1.9, 1.5, 1.1, 2.4, '#58c468'); [[-0.85, 2.4], [0.85, 2.4], [-0.85, 0.6], [0.85, 0.6], [-0.85, -1.2], [0.85, -1.2], [-0.85, -2.6], [0.85, -2.6]].forEach(function (p) { m.cyl(p[0], 0.4, p[1], 0.4, 0.4, 0.2, DARK, 8, 'x', '#ffd23f'); }); };
  MV.marble = function (m) { m.ball(0, 1.2, 0, 1.2, 1.2, 1.2, '#5ac8ff', 12); m.ball(0, 1.2, 0, 0.5, 1.23, 1.23, '#ffffff', 10); m.ball(0, 1.2, 0, 1.23, 0.4, 0.6, '#3a6ae0', 8); };
  MV.flame = function (m) { m.unlit = true; m.cyl(0, 0, 0, 1.3, 0, 4.2, '#ff6a1a', 7); m.cyl(0, 0, 0, 0.8, 0, 3, '#ffc83a', 6); m.cyl(0, 0, 0, 0.4, 0, 1.8, '#fff6c0', 5); m.unlit = false; };
  MV.vent = function (m) { m.cyl(0, 0, 0, 1.5, 1.2, 0.3, '#2a2020', 8, 'y', '#ff6a1a'); };
  MV.lavarock = function (m) { m.ball(0, 1.2, 0, 1.25, 1.2, 1.25, '#3a2a2a', 7); m.unlit = true; m.ball(0, 1.2, 0, 1.28, 0.2, 0.9, '#ff7a1a', 6); m.ball(0, 1.2, 0, 0.3, 1.28, 0.9, '#ffb03a', 6); m.unlit = false; };
  MV.gearm = function (m) { var c = '#c8a050'; m.cyl(0, 1.4, 0, 1.3, 1.3, 0.6, c, 12, 'z', '#d8b468'); for (var i = 0; i < 8; i++) { var a = i * 0.785; m.box(Math.cos(a) * 1.35, 1.4 + Math.sin(a) * 1.35, 0, 0.5, 0.5, 0.6, '#a88038'); } m.cyl(0, 1.4, 0, 0.3, 0.3, 0.8, DARK, 6, 'z'); };
  MV.asteroid = function (m) { m.ball(0, 1.3, 0, 1.3, 1.1, 1.2, '#8a84a0', 7); m.ball(0.7, 1.7, 0.4, 0.6, 0.5, 0.6, '#7a748e', 5); m.ball(-0.6, 0.9, -0.5, 0.7, 0.5, 0.6, '#9a94b0', 5); };
  function face(m, y, z, s) { m.ball(-0.22 * s, y, z, 0.09 * s, 0.12 * s, 0.05, BLACK, 5); m.ball(0.22 * s, y, z, 0.09 * s, 0.12 * s, 0.05, BLACK, 5); m.unlit = true; m.ball(-0.19 * s, y + 0.04 * s, z + 0.04, 0.03 * s, 0.035 * s, 0.02, WHITE, 4); m.ball(0.25 * s, y + 0.04 * s, z + 0.04, 0.03 * s, 0.035 * s, 0.02, WHITE, 4); m.unlit = false; m.ball(-0.34 * s, y - 0.14 * s, z - 0.02, 0.09 * s, 0.05 * s, 0.03, '#ff9db0', 5); m.ball(0.34 * s, y - 0.14 * s, z - 0.02, 0.09 * s, 0.05 * s, 0.03, '#ff9db0', 5); }
  K.face = face;
  MV.coconut = function (m) { m.ball(0, 1.2, 0, 1.2, 1.15, 1.2, '#7a4a28', 9); m.ball(0, 1.2, 0, 1.22, 0.3, 1.22, '#8a5a34', 9); m.ball(0, 2.3, 0.2, 0.18, 0.12, 0.18, '#4a2a18', 5); m.ball(0.3, 2.25, -0.1, 0.16, 0.1, 0.16, '#4a2a18', 5); };
  MV.parrot = function (m) { m.ball(0, 1.3, 0, 0.7, 0.9, 0.7, '#ff3a3a', 9); m.ball(0, 2.3, 0.15, 0.55, 0.5, 0.55, '#ff3a3a', 8); m.cyl(0, 2.15, 0.65, 0.18, 0, 0.4, '#ffd23f', 6, 'z'); [-1, 1].forEach(function (q) { m.ball(q * 0.75, 1.5, -0.1, 0.2, 0.7, 0.5, q > 0 ? '#3a8af0' : '#ffd23f', 6); }); m.ball(0, 0.5, -0.6, 0.25, 0.7, 0.15, '#3ac05a', 6); face(m, 2.4, 0.62, 0.9); m.cyl(-0.25, 0, 0, 0.06, 0.06, 0.6, '#ffb020', 4); m.cyl(0.25, 0, 0, 0.06, 0.06, 0.6, '#ffb020', 4); };
  MV.acorn = function (m) { m.ball(0, 1.0, 0, 1.0, 1.15, 1.0, '#c8843a', 9); m.ball(0, 1.75, 0, 1.08, 0.55, 1.08, '#7a4a28', 9); m.cyl(0, 2.2, 0, 0.12, 0.08, 0.4, '#5a3418', 5); face(m, 1.0, 0.98, 1.4); };
  MV.hedgehog = function (m) { m.ball(0, 0.9, -0.1, 1.1, 0.85, 1.2, '#8a5a3a', 8); for (var i = 0; i < 12; i++) { var a = i * 0.52; m.cyl(Math.cos(a) * 0.6, 1.0 + Math.sin(i) * 0.2, Math.sin(a) * 0.6 - 0.2, 0.25, 0, 0.9, '#5a3a24', 4); } m.ball(0, 0.8, 0.9, 0.55, 0.5, 0.5, '#f0d0a8', 7); m.ball(0, 0.85, 1.38, 0.1, 0.09, 0.08, BLACK, 5); face(m, 0.98, 1.2, 0.8); };
  MV.jelly = function (m) { m.unlit = false; m.ball(0, 2.4, 0, 1.3, 0.9, 1.3, '#d88aff', 10); m.ball(0, 2.1, 0, 1.15, 0.35, 1.15, '#f0c0ff', 10); for (var i = 0; i < 6; i++) { var a = i * 1.047; for (var j = 0; j < 3; j++) m.ball(Math.cos(a) * 0.8 + Math.sin(j * 1.5) * 0.12, 1.5 - j * 0.45, Math.sin(a) * 0.8, 0.12, 0.25, 0.12, '#e8a8ff', 4); } face(m, 2.4, 1.28, 1.3); };
  MV.fishm = function (m) { m.ball(0, 1.4, 0, 0.6, 0.9, 1.3, '#ffa030', 9); m.ball(0, 1.4, 0.15, 0.62, 0.92, 0.25, WHITE, 8); m.ball(0, 1.4, -0.55, 0.62, 0.92, 0.2, WHITE, 8); m.tri([0, 1.4, -1.1], [0, 2.4, -2], [0, 0.4, -2], '#ff7a20'); m.tri([0.001, 1.4, -1.1], [0.001, 0.4, -2], [0.001, 2.4, -2], '#ff7a20'); m.tri([0, 2.2, 0.2], [0, 2.9, -0.6], [0, 2.2, -0.6], '#ff7a20'); face(m, 1.6, 1.15, 0.9); };
  MV.teacup = function (m) { m.cyl(0, 0, 0, 1.4, 1.4, 0.3, '#e8e8f0', 12); m.cyl(0, 0.3, 0, 1.2, 2.0, 1.9, '#ff8ac0', 12, 'y', '#c8507a'); m.cyl(0, 2.2, 0, 2.0, 2.0, 0.15, WHITE, 12); for (var i = 0; i < 6; i++) { var a = i * 1.047; m.ball(Math.cos(a) * 1.75, 1.3, Math.sin(a) * 1.75, 0.22, 0.22, 0.22, '#ffd23f', 5); } m.cyl(2.1, 1.3, 0, 0.5, 0.5, 0.25, '#ff8ac0', 8, 'z'); };
  MV.duck = function (m) { m.ball(0, 1.1, 0, 1.1, 0.9, 1.4, '#ffd23f', 9); m.ball(0, 2.3, 0.7, 0.75, 0.7, 0.7, '#ffd23f', 8); m.ball(0, 2.1, 1.4, 0.35, 0.14, 0.35, '#ff8a1a', 6); m.ball(0, 1.7, -1.2, 0.4, 0.5, 0.3, '#ffd23f', 6); face(m, 2.5, 1.32, 1.0); };
  MV.starm = function (m) { m.unlit = true; var c = '#ffe04a'; m.cyl(0, 1.4, 0, 1.0, 0, 1.4, c, 5); m.cyl(0, 1.4, 0, 1.0, 0, -1.4, c, 5); for (var i = 0; i < 5; i++) { var a = i * 1.257; m.ball(Math.cos(a) * 1.1, 1.4, Math.sin(a) * 1.1, 0.5, 0.3, 0.5, '#fff2a0', 5); } m.unlit = false; m.ball(-0.25, 1.5, 0.75, 0.1, 0.13, 0.06, BLACK, 5); m.ball(0.25, 1.5, 0.75, 0.1, 0.13, 0.06, BLACK, 5); };

  // ---------- 아이템 (가운데가 원점쯤) ----------
  var IT = K.ITEMM = {};
  // 선물 상자: 무지개 띠 상자 + 위에 별, 모서리에 반짝 구슬
  IT.box = function (m) { var cs = ['#ff5a8a', '#ffd23f', '#5ac8ff', '#7be07b', '#b07aff'];
    m.box(0, 0, 0, 1.3, 1.3, 1.3, '#7a5af0', '#9a7aff'); m.box(0, 0, 0, 1.34, 1.34, 0.36, cs[0]); m.box(0, 0, 0, 0.36, 1.34, 1.34, cs[1]); m.box(0, 0, 0, 1.36, 0.36, 1.36, cs[2], cs[1]);
    m.unlit = true; [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (p, i) { m.ball(p[0] * 0.65, 0.65, p[1] * 0.65, 0.13, 0.13, 0.13, cs[i], 5); m.ball(p[0] * 0.65, -0.65, p[1] * 0.65, 0.13, 0.13, 0.13, cs[3 - i], 5); });
    m.cyl(0, 0.68, 0, 0.42, 0, 0.5, '#fff06a', 5); m.cyl(0, 1.18, 0, 0.42, 0, -0.5, '#fff06a', 5); m.unlit = false; };
  IT.jelly = function (m) { m.ball(0, 0, 0, 0.5, 0.6, 0.5, '#ff5fa2', 10); m.ball(0, 0.45, 0, 0.3, 0.25, 0.3, '#ff9ac8', 8); m.unlit = true; m.cyl(0, -0.3, 0, 0.3, 0, -0.7, '#ffd23f', 6); m.unlit = false; m.ball(0.22, 0.3, 0.36, 0.08, 0.11, 0.05, WHITE, 5); face(m, 0.05, 0.47, 0.75); };
  IT.jelly3 = function (m) { [[-0.42, -0.2], [0.42, -0.2], [0, 0.35]].forEach(function (p) { m.ball(p[0], p[1], 0, 0.36, 0.42, 0.36, '#ff5fa2', 8); m.ball(p[0], p[1] + 0.3, 0, 0.2, 0.18, 0.2, '#ff9ac8', 6); m.ball(p[0] - 0.1, p[1] + 0.02, 0.33, 0.05, 0.07, 0.03, BLACK, 4); m.ball(p[0] + 0.1, p[1] + 0.02, 0.33, 0.05, 0.07, 0.03, BLACK, 4); }); };
  IT.ball = function (m) { m.ball(0, 0, 0, 0.75, 0.75, 0.75, '#3fb6ff', 12); m.ball(0, 0, 0, 0.78, 0.2, 0.78, WHITE, 12); m.ball(0, 0, 0, 0.2, 0.78, 0.78, '#ffd23f', 10); m.unlit = true; m.ball(0.3, 0.35, 0.55, 0.14, 0.1, 0.06, WHITE, 5); m.unlit = false; };
  IT.soap = function (m) { m.ball(0, 0.25, 0, 0.9, 0.3, 0.6, '#ffe36b', 10); m.ball(0, 0.4, 0, 0.5, 0.2, 0.3, '#fff2a0', 8); m.ball(0.5, 0.7, 0.2, 0.22, 0.22, 0.22, '#d8f6ff', 6); m.ball(-0.4, 0.8, -0.1, 0.16, 0.16, 0.16, '#d8f6ff', 6); m.ball(0.1, 1.0, 0, 0.12, 0.12, 0.12, WHITE, 6); face(m, 0.32, 0.56, 0.7); };
  IT.bubble = function (m) { m.ball(0, 0, 0, 0.75, 0.75, 0.75, '#8be9ff', 12); m.ball(0.25, 0.3, 0.5, 0.2, 0.26, 0.12, WHITE, 6); m.ball(-0.3, -0.3, 0.55, 0.08, 0.1, 0.05, WHITE, 5); };
  IT.bee = function (m) { m.ball(0, 0, 0, 0.5, 0.48, 0.75, '#ffc21a', 10); m.ball(0, 0, 0.1, 0.52, 0.5, 0.14, BLACK, 10); m.ball(0, 0, -0.35, 0.44, 0.42, 0.12, BLACK, 10); m.ball(0, 0.05, 0.62, 0.36, 0.34, 0.3, '#ffd85a', 8); m.ball(-0.16, 0.14, 0.86, 0.09, 0.11, 0.05, BLACK, 5); m.ball(0.16, 0.14, 0.86, 0.09, 0.11, 0.05, BLACK, 5); m.ball(-0.5, 0.5, 0, 0.5, 0.06, 0.3, '#e8f8ff', 6); m.ball(0.5, 0.5, 0, 0.5, 0.06, 0.3, '#e8f8ff', 6); m.cyl(0, 0, -0.75, 0.1, 0, -0.3, BLACK, 5, 'z'); };
  IT.cloud = function (m) { m.ball(0, 0, 0, 0.8, 0.5, 0.6, '#8a94a8', 8); m.ball(0.6, -0.1, 0.1, 0.5, 0.4, 0.5, '#7a8498', 7); m.ball(-0.6, -0.1, -0.1, 0.5, 0.36, 0.45, '#9aa4b8', 7); m.unlit = true; m.box(-0.3, -0.75, 0, 0.08, 0.3, 0.08, '#5ac8ff'); m.box(0.1, -0.85, 0, 0.08, 0.3, 0.08, '#5ac8ff'); m.box(0.5, -0.7, 0, 0.08, 0.3, 0.08, '#5ac8ff'); m.unlit = false; face(m, 0.05, 0.6, 0.8); };
  IT.wings = function (m) { [-1, 1].forEach(function (q) { m.ball(q * 0.6, 0.1, 0, 0.6, 0.12, 0.4, WHITE, 8); m.ball(q * 1.1, 0.25, -0.1, 0.45, 0.1, 0.3, '#eaf6ff', 6); m.ball(q * 0.5, -0.05, -0.3, 0.4, 0.08, 0.3, '#d8ecff', 6); }); m.ball(0, 0, 0, 0.2, 0.2, 0.3, '#ffd23f', 6); };
  IT.top = function (m) { m.cyl(0, -0.7, 0, 0.02, 0.75, 0.8, '#9b6bff', 10); m.cyl(0, 0.1, 0, 0.75, 0.5, 0.25, '#ffd23f', 10); m.cyl(0, 0.35, 0, 0.12, 0.12, 0.5, '#ff5a8a', 6); };
  IT.pepper = function (m) { m.ball(0, 0, 0, 0.36, 0.7, 0.36, '#ff3b30', 9); m.ball(0.12, -0.6, 0, 0.2, 0.3, 0.2, '#e82a20', 7); m.cyl(0, 0.6, 0, 0.14, 0.06, 0.3, '#3fae54', 6); m.ball(0.14, 0.32, 0.3, 0.06, 0.14, 0.04, '#ff9a8a', 5); face(m, 0.0, 0.34, 0.55); };

  // 바닥 자리(x,y,z)에 꾸밈 하나를 세운다.
  K.putProp = function (m, name, x, y, z, yaw, s, rnd) {
    m.bx = x; m.by = y; m.bz = z; m.byaw = yaw; m.bs = s;
    m.at(x, y, z, yaw, s); PR[name](m, rnd); m.unlit = false; m.at();
  };
  K.simpleMesh = function (table, name) { var m = new MB(); table[name](m, Math.random); m.unlit = false; return m; };
})();
