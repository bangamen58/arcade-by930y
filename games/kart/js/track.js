// 꼬마 카트 — 코스의 뼈대. 점들을 부드러운 고리로 잇고, 3칸(약 3m)마다 한 토막으로 잘라 둔다.
// 길 위 어디인지 찾기(locate), 갈림길, 점프대·발판·상자 자리.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var ICE = 1, TUN = 2, RAIL = 4, RAMP = 8;
  K.FL = { ICE: ICE, TUN: TUN, RAIL: RAIL, RAMP: RAMP };
  K.angDiff = function (a, b) { var d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; return d; };
  K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  // 씨앗이 같으면 늘 같은 수가 나오는 주사위(코스 꾸밈이 매번 같게).
  K.rng = function (seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  function cr(a, b, c, d, t) { var t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); }
  function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  // 점 목록(x,z,y)으로 길 하나의 자료를 채운다.
  function finish(P) {
    var n = P.n, m = P.closed ? n : n - 1, i;
    P.tx = new Float32Array(n); P.tz = new Float32Array(n); P.sl = new Float32Array(n); P.nx = new Float32Array(n); P.nz = new Float32Array(n);
    P.vnx = new Float32Array(n); P.vnz = new Float32Array(n); P.ang = new Float32Array(n); P.k = new Float32Array(n);
    for (i = 0; i < m; i++) {
      var j = (i + 1) % n, dx = P.x[j] - P.x[i], dz = P.z[j] - P.z[i], l = Math.hypot(dx, dz) || 1e-6;
      P.tx[i] = dx / l; P.tz[i] = dz / l; P.sl[i] = l; P.nx[i] = P.tz[i]; P.nz[i] = -P.tx[i]; P.ang[i] = Math.atan2(dx, dz);
    }
    if (!P.closed) { P.tx[n - 1] = P.tx[n - 2]; P.tz[n - 1] = P.tz[n - 2]; P.sl[n - 1] = P.sl[n - 2]; P.nx[n - 1] = P.nx[n - 2]; P.nz[n - 1] = P.nz[n - 2]; P.ang[n - 1] = P.ang[n - 2]; }
    for (i = 0; i < n; i++) {
      var p = P.closed ? (i + n - 1) % n : Math.max(0, i - 1);
      var ax = P.nx[i] + P.nx[p], az = P.nz[i] + P.nz[p], al = Math.hypot(ax, az) || 1;
      P.vnx[i] = ax / al; P.vnz[i] = az / al;
      P.k[i] = K.angDiff(P.ang[i], P.ang[p]) / P.ds;
    }
    return P;
  }
  // 촘촘한 꺾은선을 같은 간격으로 다시 자른다. extra = 같이 따라갈 값 배열들.
  function resample(X, Z, Y, closed, N, U) {
    var n = X.length, cum = [0], i, tot;
    var cnt = closed ? n : n - 1;
    for (i = 0; i < cnt; i++) { var j = (i + 1) % n; cum.push(cum[i] + Math.hypot(X[j] - X[i], Z[j] - Z[i])); }
    tot = cum[cnt];
    var pts = closed ? N : N + 1, P = { n: pts, x: new Float32Array(pts), y: new Float32Array(pts), z: new Float32Array(pts), u: U ? new Float32Array(pts) : null, closed: closed, len: tot, ds: tot / N };
    var s = 0;
    for (i = 0; i < pts; i++) {
      var d = Math.min(tot, i * tot / N);
      while (s < cnt - 1 && cum[s + 1] < d) s++;
      var a = s, b = (s + 1) % n, t = (d - cum[s]) / ((cum[s + 1] - cum[s]) || 1);
      P.x[i] = X[a] + (X[b] - X[a]) * t; P.z[i] = Z[a] + (Z[b] - Z[a]) * t; P.y[i] = Y[a] + (Y[b] - Y[a]) * t;
      if (U) P.u[i] = U[a] + (U[b] - U[a]) * t;
    }
    return P;
  }

  K.buildTrack = function (def) {
    var pts = def.pts, i, j;
    if (def.polar) {
      var po = def.polar; pts = [];
      for (i = 0; i < 40; i++) {
        var th = 2 * Math.PI * i / 40, r = po.R, y = po.y[0];
        for (j = 0; j < po.h.length; j++) r += po.h[j][1] * Math.cos(po.h[j][0] * th + po.h[j][2]);
        for (j = 1; j < po.y.length; j++) y += po.y[j][1] * Math.cos(po.y[j][0] * th + po.y[j][2]);
        pts.push([po.sx * r * Math.cos(th), po.sz * r * Math.sin(th), y]);
      }
    }
    var n = pts.length, X = [], Z = [], Y = [], SUB = 16;
    for (i = 0; i < n; i++) {
      var a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
      for (j = 0; j < SUB; j++) { var t = j / SUB; X.push(cr(a[0], b[0], c[0], d[0], t)); Z.push(cr(a[1], b[1], c[1], d[1], t)); Y.push(cr(a[2], b[2], c[2], d[2], t)); }
    }
    var L0 = 0; for (i = 0; i < X.length; i++) { j = (i + 1) % X.length; L0 += Math.hypot(X[j] - X[i], Z[j] - Z[i]); }
    var sc = def.len / L0; for (i = 0; i < X.length; i++) { X[i] *= sc; Z[i] *= sc; }
    var N = Math.round(def.len / 3), P = resample(X, Z, Y, true, N);
    finish(P);
    var T = { def: def, id: def.id, main: P, n: N, ds: P.ds, len: P.len, hw: def.hw, edge: def.edge || 'wall', grav: def.grav || 1, br: [], pads: [], boxes: [], jumps: [] };
    P.hw = def.hw; P.isMain = true;
    P.fl = new Uint8Array(N); P.mg = new Float32Array(N);
    function idx(f) { return ((Math.round(f * N) % N) + N) % N; }
    function range(list, fn) { (list || []).forEach(function (r) { var a = idx(r[0]), b = idx(r[1]); for (var q = a; q !== b; q = (q + 1) % N) fn(q); }); }
    for (i = 0; i < N; i++) P.mg[i] = def.mg;
    range(def.ice, function (q) { P.fl[q] |= ICE; });
    range(def.rails, function (q) { P.fl[q] |= RAIL; });
    range(def.tunnels, function (q) { P.fl[q] |= TUN; });
    // 굴 안은 길가가 좁다. 들머리에서 서서히 좁아지게.
    if (T.edge === 'wall') for (i = 0; i < N; i++) {
      var near = 99; for (j = -5; j <= 5; j++) if (P.fl[(i + j + N) % N] & TUN) near = Math.min(near, Math.abs(j));
      if (near < 99) P.mg[i] = 1.4 + (def.mg - 1.4) * smooth(near / 5);
    }
    // 점프대: 다섯 토막에 걸쳐 올라갔다가 뚝 끊긴다.
    (def.jumps || []).forEach(function (f) {
      var q = idx(f); T.jumps.push(q);
      for (var s = 0; s <= 5; s++) { var w = (q - 5 + s + N) % N; P.y[w] += 2.7 * s / 5; if (s < 5) P.fl[w] |= RAMP; }
    });
    T.minY = Infinity; T.maxY = -Infinity;
    for (i = 0; i < N; i++) { T.minY = Math.min(T.minY, P.y[i]); T.maxY = Math.max(T.maxY, P.y[i]); }
    T.base = T.minY - (T.edge === 'fall' ? 7 : 2.5);
    (def.pads || []).forEach(function (p) { T.pads.push({ i: idx(p[0]), lat: p[1] }); });
    (def.boxes || []).forEach(function (f) {
      var q = idx(f), w = def.hw * 0.62;
      [-w, -w / 3, w / 3, w].forEach(function (lat) { T.boxes.push({ x: P.x[q] + P.vnx[q] * lat, y: P.y[q], z: P.z[q] + P.vnz[q] * lat, t: 0 }); });
    });
    // 갈림길: 본길에서 옆으로 off 만큼 벌어졌다가 다시 붙는 샛길.
    (def.branches || []).forEach(function (bd, bi) {
      var ia = idx(bd.a), ib = idx(bd.b), cnt = ib - ia, bx = [], bz = [], by = [], bu = [];
      for (i = 0; i <= cnt; i++) {
        var u = i / cnt, q = ia + i, o = bd.off * smooth(Math.min(u, 1 - u) / 0.45);
        bx.push(P.x[q] + P.vnx[q] * o); bz.push(P.z[q] + P.vnz[q] * o); by.push(P.y[q]); bu.push(q * P.ds);
      }
      var l = 0; for (i = 0; i < cnt; i++) l += Math.hypot(bx[i + 1] - bx[i], bz[i + 1] - bz[i]);
      var B = resample(bx, bz, by, false, Math.max(4, Math.round(l / 3)), bu);
      finish(B);
      B.hw = bd.hw; B.mgc = T.edge === 'fall' ? 0 : 2.5; B.surf = bd.surf; B.ia = ia; B.ib = ib; B.idx = bi; B.ms = B.u; B.def = bd; B.rail = T.edge === 'fall';
      B.short = l - cnt * P.ds;
      if (bd.boxes) { var mid = B.n >> 1; [-1.7, 1.7].forEach(function (lat) { T.boxes.push({ x: B.x[mid] + B.vnx[mid] * lat, y: B.y[mid], z: B.z[mid] + B.vnz[mid] * lat, t: 0 }); }); }
      if (bd.surf === 'road') { var pq = Math.round(B.n * 0.7); T.pads.push({ i: pq, lat: 0, br: bi }); }
      T.br.push(B);
    });
    return T;
  };

  // 가장 가까운 토막을 from 둘레에서 찾는다.
  function near(P, x, z, from, back, fwd, out) {
    var best = 1e18, n = P.n, m = P.closed ? n : n - 1;
    if (!P.closed) from = from < 0 ? 0 : from > m - 1 ? m - 1 : from;
    for (var j = -back; j <= fwd; j++) {
      var i = from + j;
      if (P.closed) i = ((i % n) + n) % n; else if (i < 0 || i >= m) continue;
      var ax = x - P.x[i], az = z - P.z[i], sl = P.sl[i], t = (ax * P.tx[i] + az * P.tz[i]) / sl;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      var dx = ax - P.tx[i] * t * sl, dz = az - P.tz[i] * t * sl, d = dx * dx + dz * dz;
      if (d < best) { best = d; out.i = i; out.t = t; out.lat = (dx * P.nx[i] + dz * P.nz[i]) >= 0 ? Math.sqrt(d) : -Math.sqrt(d); }
    }
    out.d2 = best; return out;
  }
  K.near = near;
  var ra = {}, rb = {};
  // 차(또는 굴러가는 물건) k 가 길 어디에 있는지. k.seg/br/bseg 를 이어 가며 쓴다.
  K.locate = function (T, k) {
    var A = T.main, P = A, r = near(A, k.x, k.z, k.seg, 3, 6, ra), i, B;
    if (T.br.length) {
      if (k.br >= 0) {
        B = T.br[k.br]; near(B, k.x, k.z, k.bseg, 3, 6, rb);
        var atEnd = (rb.i >= B.n - 2 && rb.t >= 0.999) || (rb.i === 0 && rb.t <= 0.001);
        var mi = Math.floor((B.ms[rb.i] + (B.ms[rb.i + 1] - B.ms[rb.i]) * rb.t) / A.ds);
        near(A, k.x, k.z, mi, 8, 8, ra);
        var na = Math.abs(ra.lat) / A.hw, nb = Math.abs(rb.lat) / B.hw;
        if (atEnd || (na < 1 && na < nb)) { k.br = -1; k.seg = ra.i; r = ra; }
        else { P = B; r = rb; k.bseg = rb.i; k.seg = mi % A.n; }
      } else {
        k.seg = r.i;
        if (Math.abs(r.lat) > A.hw) for (i = 0; i < T.br.length; i++) {
          B = T.br[i];
          if (r.i < B.ia - 1 || r.i > B.ib + 1) continue;
          near(B, k.x, k.z, Math.round((r.i - B.ia) / (B.ib - B.ia) * (B.n - 1)), 8, 8, rb);
          if (Math.abs(rb.lat) < B.hw && !((rb.i >= B.n - 2 && rb.t >= 0.999) || (rb.i === 0 && rb.t <= 0.001))) { k.br = i; k.bseg = rb.i; P = B; r = rb; break; }
        }
      }
    } else k.seg = r.i;
    var a = r.i, b = P.closed ? (a + 1) % P.n : a + 1, t = r.t;
    k.pth = P; k.pi = a; k.pt = t; k.lat = r.lat;
    k.gy = P.y[a] + (P.y[b] - P.y[a]) * t;
    k.tx = P.tx[a]; k.tz = P.tz[a]; k.nx = P.nx[a]; k.nz = P.nz[a];
    if (P === A) { k.s = (a + t) * A.ds; k.hwc = A.hw; k.mgc = A.mg[a]; k.fl = A.fl[a]; k.dirt = false; }
    else { k.s = P.ms[a] + (P.ms[b] - P.ms[a]) * t; k.hwc = P.hw; k.mgc = P.mgc; k.fl = P.rail ? RAIL : 0; k.dirt = P.surf === 'dirt'; }
    return k;
  };

  // 길 P 의 처음부터 d 만큼 간 자리(옆으로 lat).
  K.pathPos = function (P, d, lat, out) {
    var n = P.n, f = d / P.ds, i = Math.floor(f), t = f - i, j;
    if (P.closed) { i = ((i % n) + n) % n; j = (i + 1) % n; }
    else { if (i < 0) { i = 0; t = 0; } else if (i > n - 2) { i = n - 2; t = 1; } j = i + 1; }
    out.x = P.x[i] + (P.x[j] - P.x[i]) * t + P.nx[i] * lat; out.z = P.z[i] + (P.z[j] - P.z[i]) * t + P.nz[i] * lat; out.y = P.y[i] + (P.y[j] - P.y[i]) * t;
    out.i = i; out.ang = P.ang[i];
    return out;
  };
  // 차 k 앞쪽으로 dist 만큼 떨어진 자리. plan = 타려는 샛길 번호(-1 이면 본길).
  K.ahead = function (T, k, dist, lat, plan, out) {
    var A = T.main, B;
    if (k.br >= 0) {
      B = T.br[k.br]; var d = (k.bseg + k.pt) * B.ds + dist;
      if (d < B.len) return K.pathPos(B, d, lat * 0.4, out);
      return K.pathPos(A, B.ib * A.ds + (d - B.len), lat, out);
    }
    if (plan >= 0) {
      B = T.br[plan]; var into = k.s + dist - B.ia * A.ds;
      if (into > 0 && k.s < B.ia * A.ds + 40) return K.pathPos(B, Math.min(into, B.len), 0, out);
    }
    return K.pathPos(A, k.s + dist, lat, out);
  };
  // 출발 자리. slot 0 이 맨 앞.
  K.gridPos = function (T, slot, out) {
    K.pathPos(T.main, T.len - 7 - slot * 4.4, (slot % 2 ? -1 : 1) * 2.8, out);
    out.seg = out.i; return out;
  };

  // 코스가 제대로 생겼는지: 가장 급한 굽이, 길끼리 가장 가까운 거리.
  K.checkTrack = function (T) {
    var P = T.main, N = P.n, i, j, maxK = 0, minSep = 1e9, gap = Math.round(130 / P.ds);
    for (i = 0; i < N; i++) { var kk = Math.abs(P.k[i] + P.k[(i + 1) % N] + P.k[(i + 2) % N]) / 3; if (kk > maxK) maxK = kk; }
    for (i = 0; i < N; i += 2) for (j = i + gap; j < N; j += 2) {
      if (N - j + i < gap) continue;
      var d = Math.hypot(P.x[i] - P.x[j], P.z[i] - P.z[j]); if (d < minSep) minSep = d;
    }
    var brSep = 1e9, brK = 0;
    T.br.forEach(function (B) {
      for (i = 0; i < B.n; i++) {
        if (Math.abs(B.k[i]) > brK && i > 1 && i < B.n - 2) brK = Math.abs(B.k[i]);
        for (j = 0; j < N; j += 2) { if (j > B.ia - gap && j < B.ib + gap) continue; var d = Math.hypot(B.x[i] - P.x[j], B.z[i] - P.z[j]); if (d < brSep) brSep = d; }
      }
    });
    var maxSlope = 0; for (i = 0; i < N; i++) { if (P.fl[i] & RAMP || P.fl[(i + 1) % N] & RAMP || P.fl[(i + N - 1) % N] & RAMP) continue; var s = Math.abs(P.y[(i + 1) % N] - P.y[i]) / P.ds; if (s > maxSlope) maxSlope = s; }
    return { len: T.len, n: N, minR: 1 / maxK, minSep: minSep, brSep: brSep, brMinR: brK ? 1 / brK : 999, maxSlope: maxSlope, short: T.br.map(function (B) { return Math.round(B.short); }) };
  };
})();
