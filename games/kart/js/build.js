// 꼬마 카트 — 코스 한 개의 그림 덩어리를 만든다: 길·길가·담·굴·점프대·꾸밈·하늘과 먼 산.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var MB = K.MB, sh = K.shade, mix = K.mix, FL = K.FL;
  var RAINBOW = ['#ff8a8a', '#ffc08a', '#fff09a', '#a8f0a8', '#9ad0ff', '#c8a8ff'];

  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  var nr = {};

  K.buildScene = function (T) {
    var def = T.def, th = K.THEMES[def.theme], P = T.main, N = P.n, hw = T.hw, fall = T.edge === 'fall', isVoid = th.base === null, base = T.base;
    var m = new MB(), mB = new MB(), mD = new MB(), rnd = K.rng(hash(def.id)), i, j, q;
    var gc0 = K.hex(th.ground[0]), tuft = th.tuft !== undefined ? th.tuft : isVoid ? null : gc0[1] > gc0[0] + 0.05 && gc0[1] > gc0[2] ? 'grass' : 'pebble';
    function pt(Q, a, lat, dy) { return [Q.x[a] + Q.vnx[a] * lat, Q.y[a] + (dy || 0), Q.z[a] + Q.vnz[a] * lat]; }
    function strip(mb, Q, a, b, l0, l1, d0, d1, col, up) { mb.quad(pt(Q, a, l0, d0), pt(Q, a, l1, d1), pt(Q, b, l1, d1), pt(Q, b, l0, d0), col, up === undefined ? true : up); }
    function skirtW(y) { return fall ? 1.5 + (y - base) * 0.3 : 5 + (y - base) * 1.25; }
    function inBranch(x, z, pad) {
      for (var b = 0; b < T.br.length; b++) { var B = T.br[b]; K.near(B, x, z, B.n >> 1, B.n, B.n, nr); if (Math.abs(nr.lat) < B.hw + B.mgc + pad && !((nr.i >= B.n - 2 && nr.t >= 0.999) || (nr.i === 0 && nr.t <= 0.001))) return true; }
      return false;
    }
    function mainDist(x, z, around) { K.near(P, x, z, around, 14, 14, nr); return Math.abs(nr.lat); }
    function roadCol(a) {
      var s = (a >> 1) & 1, fl = P.fl[a];
      if (fl & FL.RAMP) return a & 1 ? '#ff9a2a' : '#ffd23f';
      if (fl & FL.ICE) return (th.iceRoad || ['#c8ecff', '#b4e0fa'])[s];
      if (th.rainbow) return RAINBOW[(a / 3 | 0) % 6];
      return fl & FL.TUN ? sh(th.road[s], 0.72) : th.road[s];
    }

    // ----- 본길 -----
    for (i = 0; i < N; i++) {
      j = (i + 1) % N;
      var s2 = (i >> 1) & 1, mg = P.mg[i], mgj = P.mg[j], tun = (P.fl[i] & FL.TUN) && (P.fl[j] & FL.TUN), g = th.ground[s2];
      strip(m, P, i, j, -hw + 0.8, hw - 0.8, 0, 0, roadCol(i));
      strip(m, P, i, j, -hw, -hw + 0.8, 0, 0, th.rum[i & 1]); strip(m, P, i, j, hw - 0.8, hw, 0, 0, th.rum[i & 1]);
      for (q = -1; q <= 1; q += 2) {
        var e0 = pt(P, i, q * (hw + mg)), e1 = pt(P, j, q * (hw + mgj));
        if (isVoid) {
          m.quad(pt(P, i, q * hw), pt(P, j, q * hw), pt(P, j, q * hw, -0.8), pt(P, i, q * hw, -0.8), sh(roadCol(i), 0.6));
        } else {
          m.quad(pt(P, i, q * hw), e0, e1, pt(P, j, q * hw), tun ? sh(g, 0.6) : g, true);
          var S0 = skirtW(P.y[i]), S1 = skirtW(P.y[j]), o0 = pt(P, i, q * (hw + mg + S0)), o1 = pt(P, j, q * (hw + mgj + S1)); o0[1] = base; o1[1] = base;
          m.quad(e0, o0, o1, e1, fall ? sh(g, 0.7) : sh(g, 0.88), true);
        }
        var skip = inBranch((e0[0] + e1[0]) / 2, (e0[2] + e1[2]) / 2, 0.4);
        if (tun) continue;
        if (!fall && !skip) {
          var wc = th.wall[i & 1]; m.quad(e0, e1, [e1[0], e1[1] + 0.9, e1[2]], [e0[0], e0[1] + 0.9, e0[2]], wc, [-q * P.vnx[i] * 0.6, 0.8, -q * P.vnz[i] * 0.6]);
          // 담 위 반짝 기둥: 3토막마다 하나씩 휙휙 지나가서 빠르기가 느껴진다
          if (i % 3 === 0) { m.at(e0[0], e0[1] + 0.9, e0[2], 0, 1); m.cyl(0, 0, 0, 0.16, 0.12, 0.9, '#f4f4f8', 6); m.unlit = true; m.ball(0, 1.0, 0, 0.22, 0.22, 0.22, th.rum[0] === '#ffffff' ? th.rum[1] : th.rum[0], 6); m.unlit = false; m.at(); }
        }
        // 길가 풀·낙엽·조약돌 무늬(땅이 밋밋하지 않게, 지나갈 때 휙휙 보이게)
        if (tuft && !tun && mg > 2.5 && !skip) for (var tf = 0; tf < 3; tf++) {
          var tl = q * (hw + 0.9 + rnd() * (mg - 1.4)), tx = P.x[i] + P.vnx[i] * tl + P.tx[i] * rnd() * 3, tz = P.z[i] + P.vnz[i] * tl + P.tz[i] * rnd() * 3, ty = P.y[i] + 0.02, ta = rnd() * 6.28;
          if (tuft === 'grass') { var gcol = sh(g, rnd() < 0.5 ? 0.78 : 1.18), gh = 0.3 + rnd() * 0.3; for (var bl = 0; bl < 3; bl++) { var ba = ta + bl * 2.1, bx = Math.cos(ba) * 0.09, bz = Math.sin(ba) * 0.09; mD.tri([tx - bz, ty, tz + bx], [tx + bz, ty, tz - bx], [tx + bx * 2, ty + gh, tz + bz * 2], gcol); } }
          else { var pc = tuft === 'leaf' ? ['#ff5a2a', '#ffb020', '#e8402a', '#c8602a'][rnd() * 4 | 0] : sh(g, rnd() < 0.5 ? 0.8 : 1.12), pr = tuft === 'leaf' ? 0.34 : 0.14 + rnd() * 0.12, ca = Math.cos(ta) * pr, sa = Math.sin(ta) * pr;
            mD.quad([tx - ca, ty, tz - sa], [tx - sa * 0.6, ty, tz + ca * 0.6], [tx + ca, ty, tz + sa], [tx + sa * 0.6, ty, tz - ca * 0.6], pc, true); }
        }
      }
      // 굴: 안쪽 둥근 천장 + 바깥 흙덮개
      if (tun) {
        var w0 = hw + mg, w1 = hw + mgj, H = 6.4, tc = sh(th.tun, s2 ? 0.62 : 0.5);
        for (q = 0; q < 8; q++) {
          var a0 = Math.PI * q / 8, a1 = Math.PI * (q + 1) / 8;
          m.unlit = true;
          m.quad(pt(P, i, w0 * Math.cos(a0), H * Math.sin(a0)), pt(P, i, w0 * Math.cos(a1), H * Math.sin(a1)), pt(P, j, w1 * Math.cos(a1), H * Math.sin(a1)), pt(P, j, w1 * Math.cos(a0), H * Math.sin(a0)), q === 3 || q === 4 ? (i % 3 === 0 ? '#fff2a0' : sh(tc, 1.2)) : tc);
          m.unlit = false;
          m.quad(pt(P, i, (w0 + 1.6) * Math.cos(a0), (H + 1.6) * Math.sin(a0)), pt(P, i, (w0 + 1.6) * Math.cos(a1), (H + 1.6) * Math.sin(a1)), pt(P, j, (w1 + 1.6) * Math.cos(a1), (H + 1.6) * Math.sin(a1)), pt(P, j, (w1 + 1.6) * Math.cos(a0), (H + 1.6) * Math.sin(a0)), sh(g, 0.92), true);
        }
        var first = !(P.fl[(i + N - 1) % N] & FL.TUN), last = !(P.fl[(j + 1) % N] & FL.TUN);
        if (first || last) { var e = first ? i : j, we = first ? w0 : w1; for (q = 0; q < 8; q++) { var b0 = Math.PI * q / 8, b1 = Math.PI * (q + 1) / 8; m.quad(pt(P, e, we * Math.cos(b0), H * Math.sin(b0)), pt(P, e, we * Math.cos(b1), H * Math.sin(b1)), pt(P, e, (we + 1.6) * Math.cos(b1), (H + 1.6) * Math.sin(b1)), pt(P, e, (we + 1.6) * Math.cos(b0), (H + 1.6) * Math.sin(b0)), q & 1 ? th.rum[0] : th.rum[1]); } }
      }
      // 낭떠러지 길: 길 가장자리에 빛 구슬
      if (fall && i % 2 === 0 && !(P.fl[i] & FL.TUN)) { mD.unlit = true; for (q = -1; q <= 1; q += 2) { var lp = pt(P, i, q * (hw - 0.4), 0.06); mD.quad([lp[0] - 0.22, lp[1], lp[2] - 0.22], [lp[0] + 0.22, lp[1], lp[2] - 0.22], [lp[0] + 0.22, lp[1], lp[2] + 0.22], [lp[0] - 0.22, lp[1], lp[2] + 0.22], i % 4 ? '#ffffff' : th.wall[0], true); } mD.unlit = false; }
      // 가운데 점선
      if (i % 4 < 2 && !(P.fl[i] & FL.RAMP) && !th.rainbow) strip(mD, P, i, j, -0.18, 0.18, 0.02, 0.02, '#ffffff');
      if (P.fl[i] & FL.RAMP) { mD.unlit = true; mD.tri(pt(P, i, -2.2, 0.03), pt(P, j, 0, 0.03), pt(P, i, 2.2, 0.03), '#ffffff'); mD.unlit = false; }
    }
    // 출발선(바둑무늬)
    for (q = 0; q < 8; q++) for (j = 0; j < 2; j++) {
      var la = -hw + 0.8 + (2 * hw - 1.6) * q / 8, lb = -hw + 0.8 + (2 * hw - 1.6) * (q + 1) / 8, A = pt(P, 0, la, 0.02), B2 = pt(P, 0, lb, 0.02), C = pt(P, 1, lb, 0.02), D = pt(P, 1, la, 0.02);
      var f0 = j * 0.5, f1 = f0 + 0.5, L = function (p, r, f) { return [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f, p[2] + (r[2] - p[2]) * f]; };
      mD.quad(L(A, D, f0), L(B2, C, f0), L(B2, C, f1), L(A, D, f1), (q + j) & 1 ? '#ffffff' : '#22222a', true);
    }
    // 씽씽 발판
    function pad(Q, a, lat) {
      var b = Math.min(Q.closed ? a + 1 : Q.n - 2, a + 1), c = Q.closed ? (a + 2) % Q.n : Math.min(Q.n - 1, a + 2); a = a % Q.n; b = b % Q.n;
      mD.unlit = true;
      strip(mD, Q, a, b, lat - 1.8, lat + 1.8, 0.03, 0.03, '#ff7a1a'); strip(mD, Q, b, c, lat - 1.8, lat + 1.8, 0.03, 0.03, '#ff9a2a');
      mD.tri(pt(Q, a, lat - 1.3, 0.05), pt(Q, b, lat, 0.05), pt(Q, a, lat + 1.3, 0.05), '#fff06a'); mD.tri(pt(Q, b, lat - 1.3, 0.05), pt(Q, c, lat, 0.05), pt(Q, b, lat + 1.3, 0.05), '#fff06a');
      mD.unlit = false;
    }
    T.pads.forEach(function (p) { pad(p.br === undefined ? P : T.br[p.br], p.i, p.lat); });

    // ----- 샛길 -----
    T.br.forEach(function (B) {
      var dirt = B.surf === 'dirt', bw = B.hw, bm = B.mgc;
      for (i = 0; i < B.n - 1; i++) {
        j = i + 1;
        var s2 = (i >> 1) & 1, g = th.ground[s2], mi = Math.round(B.ms[i] / P.ds) % N;
        var rc = dirt ? mix(g, '#9a6a3a', s2 ? 0.5 : 0.42) : th.rainbow ? RAINBOW[(i / 3 | 0) % 6] : sh(th.road[s2], 1.1);
        strip(mB, B, i, j, -bw + 0.5, bw - 0.5, 0, 0, rc);
        strip(mB, B, i, j, -bw, -bw + 0.5, 0, 0, dirt ? sh(rc, 0.85) : th.rum[i & 1]); strip(mB, B, i, j, bw - 0.5, bw, 0, 0, dirt ? sh(rc, 0.85) : th.rum[i & 1]);
        for (q = -1; q <= 1; q += 2) {
          var e0 = pt(B, i, q * (bw + bm)), e1 = pt(B, j, q * (bw + bm)), c0 = pt(B, i, q * bw), c1 = pt(B, j, q * bw);
          var dOut = mainDist((e0[0] + e1[0]) / 2, (e0[2] + e1[2]) / 2, mi), dIn = mainDist((c0[0] + c1[0]) / 2, (c0[2] + c1[2]) / 2, mi);
          if (isVoid) { if (dIn > hw + 0.2) mB.quad(c0, c1, [c1[0], c1[1] - 0.8, c1[2]], [c0[0], c0[1] - 0.8, c0[2]], sh(rc, 0.6)); }
          else {
            if (dIn > hw - 0.3) mB.quad(c0, e0, e1, c1, g, true);
            if (dOut > hw + P.mg[mi] - 0.5) { var S0 = skirtW(B.y[i]), o0 = pt(B, i, q * (bw + bm + S0)), o1 = pt(B, j, q * (bw + bm + skirtW(B.y[j]))); o0[1] = base; o1[1] = base; mB.quad(e0, o0, o1, e1, sh(g, fall ? 0.7 : 0.88), true); }
          }
          if (dOut > hw + 0.6) {
            if (!fall) mB.quad(e0, e1, [e1[0], e1[1] + 0.9, e1[2]], [e0[0], e0[1] + 0.9, e0[2]], th.wall[i & 1], [-q * B.vnx[i] * 0.6, 0.8, -q * B.vnz[i] * 0.6]);
            else { mB.quad([e0[0], e0[1] + 0.55, e0[2]], [e1[0], e1[1] + 0.55, e1[2]], [e1[0], e1[1] + 0.95, e1[2]], [e0[0], e0[1] + 0.95, e0[2]], th.wall[0], [0, 1, 0]); if (!(i & 1)) { mB.at(e0[0], e0[1], e0[2], 0, 1); mB.cyl(0, 0, 0, 0.12, 0.12, 0.95, th.wall[1], 5); mB.at(); } }
          }
        }
      }
    });

    // ----- 넓은 바닥 -----
    if (!isVoid) { var gs = 2600, gc = th.base; if (th.baseUnlit) m.unlit = true; m.quad([-gs, base - 0.05, -gs], [-gs, base - 0.05, gs], [gs, base - 0.05, gs], [gs, base - 0.05, -gs], gc, [0, 1, 0]); m.unlit = false; }

    // ----- 꾸밈: 나무·건물·표지판 -----
    function clear(x, z, need, self) {
      for (var a = 0; a < N; a += 2) { if (self >= 0 && Math.abs(a - self) < 12) continue; var dx = P.x[a] - x, dz = P.z[a] - z; if (dx * dx + dz * dz < need * need) return false; }
      for (var b = 0; b < T.br.length; b++) { var B = T.br[b]; for (a = 0; a < B.n; a += 2) { var ex = B.x[a] - x, ez = B.z[a] - z; if (ex * ex + ez * ez < (need - 4) * (need - 4)) return false; } }
      return true;
    }
    function pick(list) { var t = 0, a; for (a = 0; a < list.length; a++) t += list[a][1]; var x = rnd() * t; for (a = 0; a < list.length; a++) { x -= list[a][1]; if (x < 0) return list[a][0]; } return list[0][0]; }
    var mP = new MB();
    for (i = 0; i < N; i += 2) {
      var tunHere = false; for (q = -3; q <= 3; q++) if (P.fl[(i + q + N) % N] & FL.TUN) tunHere = true;
      for (q = -1; q <= 1; q += 2) {
        var mgi = P.mg[i], S = isVoid ? 0 : skirtW(P.y[i]);
        if (!tunHere && !(fall && !isVoid) && rnd() < (isVoid ? 0.3 : 0.6)) {
          var dd = isVoid ? 0.2 : 1.2 + rnd() * Math.min(4, S - 1.5), lat = q * (hw + mgi + dd), x = P.x[i] + P.vnx[i] * lat, z = P.z[i] + P.vnz[i] * lat;
          var y = isVoid ? P.y[i] - 0.4 : P.y[i] - (dd / S) * (P.y[i] - base);
          if (!inBranch(x, z, 2.5) && clear(x, z, hw + def.mg + 2, i)) {
            if (isVoid) { mP.at(x, y, z, 0, 1); mP.cyl(0, 0, 0, 0.9, 0.6, 0.4, th.wall[1], 7); mP.at(); y += 0.4; }
            K.putProp(mP, pick(th.props), x, y, z, rnd() * 6.28, 0.9 + rnd() * 0.4, rnd);
          }
        }
        if (rnd() < 0.42) {
          var fd = S + 6 + rnd() * 60, fl2 = q * (hw + mgi + fd), fx = P.x[i] + P.vnx[i] * fl2, fz = P.z[i] + P.vnz[i] * fl2;
          if (clear(fx, fz, hw + def.mg + (isVoid ? 16 : 26), -1)) K.putProp(mP, pick(th.far), fx, isVoid ? P.y[i] - 14 - rnd() * 50 + (rnd() < 0.3 ? 60 : 0) : base, fz, rnd() * 6.28, 1 + rnd() * 0.7, rnd);
        }
      }
      // 급한 굽이에 화살표 표지판
      var kk = (P.k[i] + P.k[(i + 1) % N] + P.k[(i + 2) % N]) / 3;
      if (Math.abs(kk) > 0.017 && i % 4 === 0 && !tunHere) {
        var sg = kk > 0 ? 1 : -1, sl = -sg * (hw + P.mg[i] + (isVoid ? 0.2 : 0.7)), sx = P.x[i] + P.vnx[i] * sl, sz = P.z[i] + P.vnz[i] * sl;
        if (!inBranch(sx, sz, 1.5)) {
          mP.at(sx, P.y[i], sz, P.ang[i], 1);
          mP.cyl(0, 0, 0, 0.1, 0.1, 1.5, '#e8e8f0', 5); mP.unlit = true; mP.box(0, 2.2, 0, 2.6, 1.4, 0.12, '#ffd23f');
          mP.tri([-sg * 0.7, 2.75, 0.08], [sg * 0.8, 2.2, 0.08], [-sg * 0.7, 1.65, 0.08], '#22222a'); mP.tri([-sg * 0.7, 2.75, -0.08], [sg * 0.8, 2.2, -0.08], [-sg * 0.7, 1.65, -0.08], '#22222a');
          mP.unlit = false; mP.at();
        }
      }
    }
    // 출발문
    mP.at(P.x[0], P.y[0], P.z[0], P.ang[0], 1);
    var gw = hw + (isVoid ? 0.3 : Math.min(2, P.mg[0]));
    mP.cyl(-gw, 0, 0, 0.3, 0.3, 7, '#e8e8f0', 8); mP.cyl(gw, 0, 0, 0.3, 0.3, 7, '#e8e8f0', 8);
    for (q = 0; q < 12; q++) for (j = 0; j < 2; j++) mP.box(-gw + (q + 0.5) * gw / 6, 6.2 + j * 0.7, 0, gw / 6, 0.7, 0.3, (q + j) & 1 ? '#ffffff' : '#22222a');
    mP.ball(-gw, 7.3, 0, 0.5, 0.5, 0.5, def.theme === 'city' ? '#ff4a8a' : '#ffd23f', 8); mP.ball(gw, 7.3, 0, 0.5, 0.5, 0.5, def.theme === 'city' ? '#ff4a8a' : '#ffd23f', 8);
    mP.at();

    return { main: m, branch: mB, decal: mD, props: mP, sky: K.buildSky(th, hash(def.id)), tris: (m.count() + mB.count() + mD.count() + mP.count()) / 3 };
  };

  // 하늘·먼 산·해. 카메라를 따라다니게 원점 둘레에 만든다.
  K.buildSky = function (th, seed) {
    var m = new MB(), rnd = K.rng(seed + 99), R = 900, i, n = 24, top = K.hex(th.sky[0]), hor = K.hex(th.sky[1]), mid = mix(th.sky[1], th.sky[0], 0.6);
    m.unlit = true;
    function ring(y0, y1, c0, c1) {
      for (i = 0; i < n; i++) {
        var a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n, p = [Math.cos(a) * R, y0, Math.sin(a) * R], q = [Math.cos(b) * R, y0, Math.sin(b) * R], r = [Math.cos(b) * R, y1, Math.sin(b) * R], s = [Math.cos(a) * R, y1, Math.sin(a) * R];
        m.tri(p, q, r, c0); m.tri(p, r, s, c0);
        // 위쪽 두 점만 윗색으로 바꿔 부드럽게 번지게 한다
        var A = m.a, L = A.length; [2, 4, 5].forEach(function (v) { var o = L - (6 - v) * 9; A[o + 6] = c1[0]; A[o + 7] = c1[1]; A[o + 8] = c1[2]; });
      }
    }
    ring(-500, 0, hor, hor); ring(0, 220, hor, mid); ring(220, 800, mid, top);
    for (i = 0; i < n; i++) { var a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n; m.tri([Math.cos(a) * R, 800, Math.sin(a) * R], [Math.cos(b) * R, 800, Math.sin(b) * R], [0, 900, 0], top); }
    // 별
    if (th.night || th.stars) for (i = 0; i < 170; i++) { var az = rnd() * 6.283, el = 0.08 + rnd() * 1.3, d = 860, x = Math.cos(az) * Math.cos(el) * d, y = Math.sin(el) * d, z = Math.sin(az) * Math.cos(el) * d, s = 1.5 + rnd() * 3; m.tri([x - s, y, z], [x + s, y, z + s], [x, y + s * 1.6, z], rnd() < 0.2 ? '#ffe8a0' : '#ffffff'); }
    // 바닷속: 해 대신 위에서 내려오는 빛줄기
    if (th.under) {
      for (i = 0; i < 16; i++) { var ra = rnd() * 6.283, rw = 0.02 + rnd() * 0.03, rr = 880, rc = mix(th.sky[1], '#ffffff', 0.3 + rnd() * 0.2);
        m.quad([Math.cos(ra) * rr, 60, Math.sin(ra) * rr], [Math.cos(ra + rw) * rr, 60, Math.sin(ra + rw) * rr], [Math.cos(ra + rw * 3) * rr * 0.6, 820, Math.sin(ra + rw * 3) * rr * 0.6], [Math.cos(ra + rw * 2) * rr * 0.6, 820, Math.sin(ra + rw * 2) * rr * 0.6], rc); }
    }
    // 해·달
    if (!th.under) {
    var sa = 0.9, se = th.night ? 0.5 : 0.42, sd = 850, sx = Math.cos(sa) * Math.cos(se) * sd, sy = Math.sin(se) * sd, sz = Math.sin(sa) * Math.cos(se) * sd;
    m.at(sx, sy, sz, Math.atan2(sx, sz), 1);
    if (!th.night) m.cyl(0, 0, 0, 120, 120, 1, mix(th.sky[1], '#ffffff', 0.35), 20, 'z');
    m.cyl(0, 0, -2, th.night ? 46 : 62, th.night ? 46 : 62, 1, th.night === 1 ? '#fff8d8' : '#fffbe0', 20, 'z');
    m.at();
    }
    // 구름
    if (!th.night && !th.stars && !th.under) for (i = 0; i < 9; i++) { var ca = rnd() * 6.283, cy = 150 + rnd() * 220, cd = 760; m.at(Math.cos(ca) * cd, cy, Math.sin(ca) * cd, -ca, 1); m.ball(0, 0, 0, 30 + rnd() * 30, 14 + rnd() * 8, 70 + rnd() * 60, '#ffffff', 7); m.ball(10, -8, 50, 26, 12, 50, mix('#ffffff', th.sky[1], 0.4), 6); m.at(); }
    // 먼 산·도시
    if (th.mt) for (var layer = 0; layer < 2; layer++) {
      var segs = th.mtStyle === 'city' || th.mtStyle === 'blocks' ? 70 : 44, Rm = 840 - layer * 60, col = K.hex(th.mt[layer]), hs = [], st = th.mtStyle;
      for (i = 0; i < segs; i++) hs.push(st === 'peak' ? 60 + rnd() * 190 : st === 'hill' ? 40 + rnd() * 70 : st === 'round' ? 50 + rnd() * 60 : st === 'mesa' ? (rnd() < 0.4 ? 110 + rnd() * 50 : 30 + rnd() * 20) : st === 'city' ? 40 + rnd() * 170 : 50 + rnd() * 120);
      for (i = 0; i < segs; i++) {
        var a0 = 2 * Math.PI * i / segs + layer, a1 = 2 * Math.PI * (i + 1) / segs + layer, h0 = hs[i] * (1 - layer * 0.35), h1 = hs[(i + 1) % segs] * (1 - layer * 0.35);
        var flat = st === 'city' || st === 'blocks' || st === 'mesa', c = st === 'blocks' ? mix(col, ['#ff9a8a', '#8ac0ff', '#ffe08a', '#a0e0a0'][i % 4], 0.35) : col;
        var p0 = [Math.cos(a0) * Rm, -60, Math.sin(a0) * Rm], p1 = [Math.cos(a1) * Rm, -60, Math.sin(a1) * Rm];
        if (flat) { var gp = st === 'mesa' ? 0 : 0.12, ax = a0 + (a1 - a0) * gp, bx = a1 - (a1 - a0) * gp; m.quad([Math.cos(ax) * Rm, -60, Math.sin(ax) * Rm], [Math.cos(bx) * Rm, -60, Math.sin(bx) * Rm], [Math.cos(bx) * Rm, h0, Math.sin(bx) * Rm], [Math.cos(ax) * Rm, h0, Math.sin(ax) * Rm], c);
          if (st === 'city') for (var wy = 12; wy < h0 - 8; wy += 16) for (var wq = 0.25; wq < 0.8; wq += 0.25) if (rnd() < 0.5) { var wa = ax + (bx - ax) * wq, wr = Rm - 3; m.quad([Math.cos(wa) * wr, wy, Math.sin(wa) * wr], [Math.cos(wa + 0.012) * wr, wy, Math.sin(wa + 0.012) * wr], [Math.cos(wa + 0.012) * wr, wy + 8, Math.sin(wa + 0.012) * wr], [Math.cos(wa) * wr, wy + 8, Math.sin(wa) * wr], rnd() < 0.7 ? '#ffe890' : '#a0e8ff'); }
        } else {
          if (st === 'peak') {
            // 뾰족한 산: 세모 하나씩, 높은 산은 꼭대기에 눈
            var wd = (a1 - a0) * 1.5, am = (a0 + a1) / 2, L0 = [Math.cos(am - wd) * Rm, -60, Math.sin(am - wd) * Rm], L1 = [Math.cos(am + wd) * Rm, -60, Math.sin(am + wd) * Rm], ap = [Math.cos(am) * Rm, h0, Math.sin(am) * Rm];
            m.tri(L0, L1, ap, c);
            if (h0 > 120 && th.weather === 'snow') { var f = 0.3, lerp = function (p, q) { return [q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f, q[2] + (p[2] - q[2]) * f]; }, s0 = lerp(L0, ap), s1 = lerp(L1, ap); s0[0] *= 0.997; s0[2] *= 0.997; s1[0] *= 0.997; s1[2] *= 0.997; m.tri(s0, s1, [ap[0] * 0.997, ap[1], ap[2] * 0.997], '#ffffff'); }
          } else m.quad(p0, p1, [p1[0], h1, p1[2]], [p0[0], h0, p0[2]], c);
        }
      }
    }
    // 하늘 꾸밈: 새 떼·열기구·물고기 떼
    var dk = th.deco;
    if (dk === 'birds') for (i = 0; i < 7; i++) { var ba = rnd() * 6.283, bd = 640, bh = 140 + rnd() * 160; for (var bj = 0; bj < 5; bj++) { var bx = Math.cos(ba) * bd + (rnd() - 0.5) * 50, bz = Math.sin(ba) * bd + (rnd() - 0.5) * 50, by = bh + (rnd() - 0.5) * 30, bs = 5 + rnd() * 3, bc = th.night ? '#20203a' : '#3a3a50';
      m.tri([bx - bs, by + bs * 0.5, bz], [bx, by, bz], [bx - bs * 0.2, by - bs * 0.2, bz], bc); m.tri([bx + bs, by + bs * 0.5, bz], [bx + bs * 0.2, by - bs * 0.2, bz], [bx, by, bz], bc); } }
    if (dk === 'balloon') { m.unlit = false; for (i = 0; i < 6; i++) { var la = rnd() * 6.283, ld = 560 + rnd() * 140, lh = 90 + rnd() * 200, lc = ['#ff5a5a', '#ffd23f', '#4cc0ff', '#7be07b', '#c79bff', '#ff9a3a'][i % 6], lx = Math.cos(la) * ld, lz = Math.sin(la) * ld, ls = 14 + rnd() * 8;
      m.ball(lx, lh, lz, ls, ls * 1.15, ls, lc, 10); m.ball(lx, lh, lz, ls * 1.02, ls * 0.3, ls * 1.02, '#ffffff', 10); m.box(lx, lh - ls * 1.55, lz, ls * 0.45, ls * 0.35, ls * 0.45, '#a87848'); } m.unlit = true; }
    if (dk === 'fish') for (i = 0; i < 10; i++) { var fa = rnd() * 6.283, fdd = 600, fh = 80 + rnd() * 260, fc = ['#ffa030', '#ffd23f', '#5ad0ff', '#ff7ab0'][i % 4]; for (var fj = 0; fj < 6; fj++) { var fx = Math.cos(fa) * fdd + (rnd() - 0.5) * 60, fz = Math.sin(fa) * fdd + (rnd() - 0.5) * 60, fy = fh + (rnd() - 0.5) * 40, fs = 4 + rnd() * 3;
      m.tri([fx - fs, fy, fz], [fx + fs * 0.6, fy + fs * 0.5, fz], [fx + fs * 0.6, fy - fs * 0.5, fz], fc); m.tri([fx + fs * 0.6, fy, fz], [fx + fs * 1.3, fy + fs * 0.5, fz], [fx + fs * 1.3, fy - fs * 0.5, fz], sh(fc, 0.8)); } }
    return m;
  };
})();
