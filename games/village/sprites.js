// 꼬마 왕국 — 그림 공장. 건물과 병사를 전부 코드로 그려 작은 캔버스에 담아 두고 다시 쓴다.
// 입체감: 윗면·왼쪽 면·오른쪽 면의 밝기를 다르게, 둥근 것은 빛이 왼쪽 위에서 오는 것처럼 칠한다.
(function () {
  var V = window.V, K = 2, HW = 32, HH = 16, ZH = 34;
  var Spr = (V.Spr = { K: K, HW: HW, HH: HH, ZH: ZH });
  var LINE = 'rgba(50,35,25,.45)';

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
    return '#' + (0x1000000 + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  Spr.shade = shade;
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

  // ---------- 입체 도형 붓 ----------
  function Pen(ctx, ox, oy, k) { this.c = ctx; this.ox = ox; this.oy = oy; this.hw = HW * k; this.hh = HH * k; this.zh = ZH * k; this.k = k; }
  var PP = Pen.prototype;
  PP.p = function (x, y, z) { return [this.ox + (x - y) * this.hw, this.oy + (x + y) * this.hh - (z || 0) * this.zh]; };
  PP.poly = function (pts, fill, noLine) {
    var c = this.c; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (!noLine) { c.strokeStyle = LINE; c.lineWidth = this.k * 0.9; c.lineJoin = 'round'; c.stroke(); }
  };
  PP.vgrad = function (pts, col, amt) {
    var y0 = 1e9, y1 = -1e9; pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var g = this.c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(col, 0.06)); g.addColorStop(1, shade(col, -(amt || 0.14)));
    return g;
  };
  PP.box = function (x, y, z, w, d, h, col, o) {
    o = o || {};
    var l = [this.p(x, y + d, z + h), this.p(x + w, y + d, z + h), this.p(x + w, y + d, z), this.p(x, y + d, z)];
    var r = [this.p(x + w, y, z + h), this.p(x + w, y + d, z + h), this.p(x + w, y + d, z), this.p(x + w, y, z)];
    var t = [this.p(x, y, z + h), this.p(x + w, y, z + h), this.p(x + w, y + d, z + h), this.p(x, y + d, z + h)];
    this.poly(l, this.vgrad(l, o.left || col));
    this.poly(r, this.vgrad(r, o.right || shade(col, -0.24)));
    this.poly(t, o.top || shade(col, 0.24));
  };
  PP.lface = function (x0, x1, yp, z0, z1, col) { this.poly([this.p(x0, yp, z1), this.p(x1, yp, z1), this.p(x1, yp, z0), this.p(x0, yp, z0)], col); };
  PP.rface = function (xp, y0, y1, z0, z1, col) { this.poly([this.p(xp, y0, z1), this.p(xp, y1, z1), this.p(xp, y1, z0), this.p(xp, y0, z0)], col); };
  PP.tface = function (x, y, w, d, z, col, nl) { this.poly([this.p(x, y, z), this.p(x + w, y, z), this.p(x + w, y + d, z), this.p(x, y + d, z)], col, nl); };
  PP.hgrad = function (x0, x1, col) {
    var g = this.c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, shade(col, 0.1)); g.addColorStop(0.28, shade(col, 0.28)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.36));
    return g;
  };
  PP.cyl = function (cx, cy, z, r, h, col, topCol) {
    var c = this.c, a = this.p(cx, cy, z), b = this.p(cx, cy, z + h), rx = r * 1.414 * this.hw, ry = r * 1.414 * this.hh;
    c.beginPath(); c.moveTo(b[0] - rx, b[1]); c.lineTo(a[0] - rx, a[1]); c.ellipse(a[0], a[1], rx, ry, 0, Math.PI, 0, true); c.lineTo(b[0] + rx, b[1]); c.ellipse(b[0], b[1], rx, ry, 0, 0, Math.PI, false); c.closePath();
    c.fillStyle = this.hgrad(a[0] - rx, a[0] + rx, col); c.fill();
    c.strokeStyle = LINE; c.lineWidth = this.k * 0.9; c.stroke();
    c.beginPath(); c.ellipse(b[0], b[1], rx, ry, 0, 0, 6.2832); c.fillStyle = topCol || shade(col, 0.3); c.fill(); c.stroke();
  };
  PP.cone = function (cx, cy, z, r, h, col) {
    var c = this.c, a = this.p(cx, cy, z), b = this.p(cx, cy, z + h), rx = r * 1.414 * this.hw, ry = r * 1.414 * this.hh;
    c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(a[0] - rx, a[1]); c.ellipse(a[0], a[1], rx, ry, 0, Math.PI, 0, true); c.closePath();
    c.fillStyle = this.hgrad(a[0] - rx, a[0] + rx, col); c.fill();
    c.strokeStyle = LINE; c.lineWidth = this.k * 0.9; c.stroke();
  };
  PP.ball = function (cx, cy, z, r, col, flat) {
    var q = this.p(cx, cy, z); ball(this.c, q[0], q[1], r * this.hw * 1.25, col, this.k, flat);
  };
  PP.pyr = function (x, y, z, w, d, h, col) {
    var a = this.p(x + w / 2, y + d / 2, z + h);
    this.poly([this.p(x, y, z), this.p(x + w, y, z), a], shade(col, 0.1));
    this.poly([this.p(x, y, z), this.p(x, y + d, z), a], shade(col, 0.2));
    var l = [this.p(x, y + d, z), this.p(x + w, y + d, z), a], r = [this.p(x + w, y, z), this.p(x + w, y + d, z), a];
    this.poly(l, this.vgrad(l, shade(col, 0.08)));
    this.poly(r, this.vgrad(r, shade(col, -0.22)));
  };
  // 맞배지붕. 용마루가 x 방향.
  PP.gable = function (x, y, z, w, d, h, col, wallCol) {
    var m = y + d / 2;
    this.poly([this.p(x, y, z), this.p(x + w, y, z), this.p(x + w, m, z + h), this.p(x, m, z + h)], shade(col, 0.22));
    var f = [this.p(x, m, z + h), this.p(x + w, m, z + h), this.p(x + w, y + d, z), this.p(x, y + d, z)];
    this.poly(f, this.vgrad(f, shade(col, 0.05)));
    this.poly([this.p(x + w, y, z), this.p(x + w, y + d, z), this.p(x + w, m, z + h)], shade(wallCol || col, -0.24));
  };
  PP.shadow = function (w, h, inset) {
    var t = Math.min(0.55, h * 0.22), i = inset || 0.12, c = this.c;
    var pts = [this.p(i, i), this.p(i + t, i - t), this.p(w - i + t, i - t), this.p(w - i + t, w - i - t), this.p(w - i, w - i), this.p(i, w - i)];
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < 6; k++) c.lineTo(pts[k][0], pts[k][1]); c.closePath();
    c.fillStyle = 'rgba(20,50,20,.26)'; c.fill();
  };
  PP.line = function (a, b, col, w) { var c = this.c; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = col; c.lineWidth = (w || 1.5) * this.k; c.lineCap = 'round'; c.stroke(); };

  // 빛 받은 공
  function ball(c, x, y, R, col, k, flat) {
    var g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.08, x, y, R * 1.05);
    g.addColorStop(0, shade(col, flat ? 0.3 : 0.55)); g.addColorStop(0.42, col); g.addColorStop(1, shade(col, -0.42));
    c.beginPath(); c.arc(x, y, R, 0, 6.2832); c.fillStyle = g; c.fill();
    c.strokeStyle = LINE; c.lineWidth = (k || 1) * 0.9; c.stroke();
  }
  function egg(c, x, y, rx, ry, col, k) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx); ball(c, 0, 0, rx, col, k); c.restore();
  }

  // ---------- 건물 ----------
  var ROOF = ['#dd5b4b', '#3f8ad9', '#8d58cc'], BAN = ['#f2c94c', '#ffffff', '#ffd23f'];
  function tier(lv) { return lv >= 6 ? 2 : lv >= 3 ? 1 : 0; }
  var HEI = { hq: 3.6, tower: 2.6, bell: 3.3, rocket: 2.2, lab: 2.6, well: 1.9, flag: 1.8, lamp: 1.5, tree: 1.5 };

  var DRAW = {
    hq: function (P, lv) {
      var T = tier(lv), st = '#eadfc6', rf = ROOF[T];
      P.shadow(3, 2.6, 0.15);
      P.box(0.12, 0.12, 0, 2.76, 2.76, 0.14, '#b7b0a0');
      tur(P, 0.5, 0.5, st, rf);
      P.box(0.5, 0.5, 0.14, 2.0, 2.0, 1.05, st);
      P.lface(1.2, 1.8, 2.5, 0.14, 0.82, '#7b4a2b'); P.lface(1.46, 1.54, 2.5, 0.14, 0.82, '#5b351d');
      P.rface(2.5, 0.9, 1.2, 0.55, 0.9, '#5a7fb8'); P.rface(2.5, 1.8, 2.1, 0.55, 0.9, '#5a7fb8');
      for (var i = 0; i < 4; i++) { P.box(0.5 + i * 0.55, 2.3, 1.19, 0.3, 0.2, 0.16, st); P.box(2.3, 0.5 + i * 0.55, 1.19, 0.2, 0.3, 0.16, st); }
      tur(P, 0.5, 2.5, st, rf); tur(P, 2.5, 0.5, st, rf);
      P.box(0.95, 0.95, 1.19, 1.1, 1.1, 0.75 + T * 0.12, shade(st, 0.08));
      P.lface(1.35, 1.65, 2.05, 1.45, 1.8, '#5a7fb8');
      P.pyr(0.8, 0.8, 1.94 + T * 0.12, 1.4, 1.4, 0.85, rf);
      var a = P.p(1.5, 1.5, 2.79 + T * 0.12), b = P.p(1.5, 1.5, 3.3 + T * 0.12);
      P.line(a, b, '#6b4a2b', 1.4);
      flag(P, b, BAN[T], 1.2);
      if (T === 2) P.ball(1.5, 1.5, 2.84, 0.09, '#ffd23f');
      tur(P, 2.5, 2.5, st, rf);
    },
    farm: function (P, lv) {
      var T = tier(lv), fr = T === 2 ? '#ffd23f' : '#e8443a';
      P.shadow(2, 0.5);
      P.box(0.14, 0.14, 0, 1.72, 1.72, 0.1, '#9c6b3f', { top: '#b98452' });
      for (var i = 0; i < 4; i++) P.line(P.p(0.3, 0.4 + i * 0.4, 0.1), P.p(1.7, 0.4 + i * 0.4, 0.1), 'rgba(90,55,25,.35)', 1);
      var tr = [[0.55, 0.55], [1.35, 0.6], [0.6, 1.3]]; if (T >= 1) tr.push([1.3, 1.25]);
      tr.forEach(function (q, j) {
        P.cyl(q[0], q[1], 0.1, 0.07, 0.36, '#7c4f2c');
        P.ball(q[0], q[1], 0.68, 0.3, j % 2 ? '#58b04a' : '#67bf55');
        [[-0.14, 0.02, 0.6], [0.1, 0.1, 0.74], [0.02, 0.16, 0.56]].forEach(function (f) { P.ball(q[0] + f[0], q[1] + f[1], f[2], 0.065, fr); });
      });
      if (T < 1) { P.cyl(1.4, 1.42, 0.1, 0.17, 0.2, '#d9a658', '#8a5a2b'); P.ball(1.36, 1.4, 0.36, 0.08, fr); P.ball(1.46, 1.46, 0.36, 0.08, fr); }
    },
    well: function (P, lv) {
      var T = tier(lv);
      P.shadow(2, 1.2);
      P.cyl(1, 1, 0, 0.78, 0.1, '#b8b3a6');
      P.box(0.5, 0.94, 0.1, 0.1, 0.1, 1.05, '#8a5a34');
      P.cyl(1, 1, 0.1, 0.52, 0.34, '#aab3c0', '#8e98a8');
      var q = P.p(1, 1, 0.42), c = P.c;
      c.beginPath(); c.ellipse(q[0], q[1], 0.4 * 1.414 * P.hw, 0.4 * 1.414 * P.hh, 0, 0, 6.2832); c.fillStyle = '#4db4f0'; c.fill(); c.strokeStyle = LINE; c.stroke();
      c.beginPath(); c.ellipse(q[0] - 6 * P.k, q[1] - 1 * P.k, 7 * P.k, 2.4 * P.k, 0, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
      P.box(1.4, 0.94, 0.1, 0.1, 0.1, 1.05, '#8a5a34');
      P.gable(0.3, 0.55, 1.12, 1.4, 0.9, 0.42, ROOF[T], '#e7d3a8');
      drop(P, P.p(1, 1, 1.78), 7 + T * 1.5);
    },
    fstore: function (P, lv) {
      var T = tier(lv);
      P.shadow(2, 1.3);
      P.box(0.22, 0.28, 0, 1.56, 1.44, 0.82, ['#cf5a40', '#d9713f', '#c94a6a'][T]);
      P.lface(0.7, 1.3, 1.72, 0, 0.62, '#f2e3bf'); P.lface(0.76, 1.24, 1.72, 0, 0.56, '#7b4a2b');
      P.rface(1.78, 0.8, 1.2, 0.3, 0.6, '#f2e3bf');
      P.gable(0.12, 0.18, 0.82, 1.76, 1.64, 0.6, ['#f1e4c3', '#e9eef5', '#ffe08a'][T], ['#cf5a40', '#d9713f', '#c94a6a'][T]);
      P.box(1.5, 1.62, 0, 0.3, 0.3, 0.26, '#d9a658');
      P.ball(1.6, 1.72, 0.36, 0.09, '#e8443a'); P.ball(1.72, 1.8, 0.34, 0.09, '#e8443a');
    },
    dstore: function (P, lv) {
      var T = tier(lv), gl = ['#56b6ee', '#49a3ea', '#6f8cf0'][T];
      P.shadow(2, 1.3);
      P.cyl(1, 1, 0, 0.72, 0.1, '#b8b3a6');
      P.cyl(1, 1, 0.1, 0.56, 0.62, gl, shade(gl, 0.2));
      P.cyl(1, 1, 0.3, 0.585, 0.1, ['#b98550', '#c7ccd6', '#ffd23f'][T]);
      P.ball(1, 1, 0.92, 0.6, gl);
      var q = P.p(1, 1, 0.92), c = P.c;
      c.beginPath(); c.ellipse(q[0] - 9 * P.k, q[1] - 8 * P.k, 4 * P.k, 7 * P.k, 0.5, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      P.cyl(1, 1, 1.5, 0.16, 0.08, ['#b98550', '#c7ccd6', '#ffd23f'][T]);
    },
    barracks: function (P, lv) {
      var T = tier(lv), st = ['#d0b68c', '#c3c8d2', '#d8c9f0'][T], bn = ['#dd5b4b', '#3f8ad9', '#8d58cc'][T];
      P.shadow(2, 1.2);
      P.box(0.2, 0.2, 0, 1.6, 1.6, 0.8, st);
      P.tface(0.34, 0.34, 1.32, 1.32, 0.8, shade(st, -0.12));
      P.lface(0.75, 1.25, 1.8, 0, 0.55, '#6b4429');
      P.rface(1.8, 0.55, 1.45, 0.25, 0.68, bn);
      var q = P.p(1.8, 1.0, 0.47); ball(P.c, q[0], q[1], 7 * P.k, '#ffd23f', P.k, true);
      [[0.2, 0.2], [1.5, 0.2], [0.2, 1.5], [1.5, 1.5]].forEach(function (m) { P.box(m[0], m[1], 0.8, 0.3, 0.3, 0.2, st); });
      P.box(0.85, 0.2, 0.8, 0.3, 0.3, 0.2, st); P.box(0.2, 0.85, 0.8, 0.3, 0.3, 0.2, st);
      var a = P.p(1.0, 1.0, 0.8), b = P.p(1.0, 1.0, 1.75);
      P.line(a, b, '#6b4a2b', 1.4); flag(P, b, bn, 1.1);
      // 훈련 허수아비
      P.line(P.p(0.45, 1.9, 0), P.p(0.45, 1.9, 0.45), '#8a5a34', 1.6); P.ball(0.45, 1.9, 0.52, 0.1, '#e7cf9a');
    },
    camp: function (P, lv) {
      var T = tier(lv), c = P.c, q = P.p(1.5, 1.5, 0.02);
      c.beginPath(); c.ellipse(q[0], q[1], 1.3 * 1.414 * P.hw, 1.3 * 1.414 * P.hh, 0, 0, 6.2832); c.fillStyle = '#d9c38c'; c.fill(); c.strokeStyle = 'rgba(120,90,40,.4)'; c.lineWidth = P.k; c.stroke();
      c.beginPath(); c.ellipse(q[0], q[1], 1.05 * 1.414 * P.hw, 1.05 * 1.414 * P.hh, 0, 0, 6.2832); c.fillStyle = '#e4d09c'; c.fill();
      P.pyr(0.25, 0.25, 0, 1.05, 1.05, 0.85, ['#e98b3a', '#3f8ad9', '#8d58cc'][T]);
      P.poly([P.p(0.62, 1.3, 0), P.p(0.98, 1.3, 0), P.p(0.8, 1.12, 0.42)], '#4a3424');
      if (T >= 1) { P.pyr(1.9, 0.15, 0, 0.85, 0.85, 0.7, ['#e98b3a', '#56b6ee', '#c06be0'][T]); P.poly([P.p(2.2, 1.0, 0), P.p(2.5, 1.0, 0), P.p(2.35, 0.86, 0.34)], '#4a3424'); }
      for (var i = 0; i < 6; i++) { var th = i * 1.047; P.ball(1.6 + Math.cos(th) * 0.3, 1.6 + Math.sin(th) * 0.3, 0.05, 0.07, '#9aa0aa'); }
      P.box(1.42, 1.56, 0.02, 0.36, 0.09, 0.08, '#7c4f2c'); P.box(1.56, 1.42, 0.02, 0.09, 0.36, 0.08, '#7c4f2c');
    },
    lab: function (P, lv) {
      var T = tier(lv), w = ['#9b7fe0', '#6f9fe8', '#e07fc8'][T], rf = ['#4d3b96', '#2f5aa8', '#7a2f8f'][T];
      P.shadow(2, 1.9);
      P.cyl(1, 1, 0, 0.74, 0.1, '#b8b3a6');
      P.cyl(1, 1, 0.1, 0.56, 1.0, w);
      P.lface(0.86, 1.14, 1.56, 0.1, 0.56, '#5b351d');
      var q = P.p(1.5, 1.2, 0.75); ball(P.c, q[0], q[1], 6 * P.k, '#ffe98a', P.k, true);
      P.cone(1, 1, 1.1, 0.72, 0.9, rf);
      var s = P.p(1, 1, 2.2); glow(P.c, s[0], s[1], 13 * P.k, 'rgba(255,230,120,.55)'); star(P.c, s[0], s[1], 8 * P.k, '#ffd23f');
      P.box(1.55, 1.62, 0, 0.3, 0.22, 0.08, '#dd5b4b'); P.box(1.57, 1.64, 0.08, 0.26, 0.2, 0.08, '#3f8ad9');
    },
    hut: function (P) {
      P.shadow(2, 0.9, 0.35);
      P.box(0.45, 0.45, 0, 1.1, 1.1, 0.55, '#e6cc9f');
      P.lface(0.85, 1.15, 1.55, 0, 0.4, '#7b4a2b');
      P.rface(1.55, 0.8, 1.1, 0.2, 0.42, '#5a7fb8');
      P.box(0.7, 0.62, 0.7, 0.2, 0.2, 0.42, '#b9b3a3');
      P.gable(0.33, 0.33, 0.55, 1.34, 1.34, 0.52, '#b9683f', '#e6cc9f');
    },
    tower: function (P, lv) {
      var T = tier(lv), st = ['#b9bec9', '#a9b6cc', '#c5b6de'][T], h = 1.35 + T * 0.18;
      P.shadow(2, 2);
      P.box(0.42, 0.42, 0, 1.16, 1.16, 0.16, shade(st, -0.1));
      P.box(0.58, 0.58, 0.16, 0.84, 0.84, h, st);
      P.lface(0.9, 1.1, 1.42, 0.16, 0.6, '#5b351d'); P.rface(1.42, 0.92, 1.08, 0.8, 1.1, '#39445a');
      P.box(0.42, 0.42, h + 0.16, 1.16, 1.16, 0.2, shade(st, -0.06));
      P.tface(0.56, 0.56, 0.88, 0.88, h + 0.36, shade(st, -0.2));
      P.box(0.42, 0.42, h + 0.36, 0.26, 0.26, 0.18, st);
      P.ball(0.92, 0.95, h + 0.46, 0.11, '#8f8f95'); P.ball(1.1, 1.0, h + 0.46, 0.11, '#a2a2a8'); P.ball(1.0, 1.1, h + 0.58, 0.11, '#9a9aa0');
      P.box(1.32, 0.42, h + 0.36, 0.26, 0.26, 0.18, st); P.box(0.42, 1.32, h + 0.36, 0.26, 0.26, 0.18, st); P.box(1.32, 1.32, h + 0.36, 0.26, 0.26, 0.18, st);
      P.rface(1.58, 0.75, 1.25, h - 0.25, h + 0.1, ROOF[T]);
    },
    cannon: function (P, lv) {
      var T = tier(lv), c = P.c, body = ['#f08a2c', '#ee7a2a', '#e85f5f'][T];
      P.shadow(2, 1.1);
      P.cyl(1, 1, 0, 0.7, 0.26, ['#8d93a1', '#7f8fb0', '#9a86c8'][T]);
      P.ball(1, 1, 0.78, 0.56, body);
      var q = P.p(1, 1, 0.78), R = 0.56 * P.hw * 1.25;
      c.strokeStyle = 'rgba(150,70,10,.45)'; c.lineWidth = P.k * 1.2;
      [-0.55, 0, 0.55].forEach(function (f) { c.beginPath(); c.ellipse(q[0] + f * R * 0.7, q[1], R * (0.5 - Math.abs(f) * 0.3), R * 0.98, 0, 0, 6.2832); c.stroke(); });
      c.beginPath(); c.ellipse(q[0] - R * 0.42, q[1] + R * 0.3, R * 0.36, R * 0.3, -0.4, 0, 6.2832); c.fillStyle = '#3a2a22'; c.fill(); c.strokeStyle = '#6b6f7a'; c.lineWidth = P.k * 3; c.stroke();
      P.cyl(1, 1, 1.3, 0.07, 0.14, '#4f9a3f');
    },
    rocket: function (P, lv) {
      var T = tier(lv), st = ['#8794b8', '#7f9fd0', '#a58ad8'][T];
      P.shadow(2, 1.7);
      P.box(0.5, 0.5, 0, 1.0, 1.0, 0.14, shade(st, -0.12));
      P.box(0.64, 0.64, 0.14, 0.72, 0.72, 0.8, st);
      P.lface(0.9, 1.1, 1.36, 0.14, 0.5, '#39445a');
      P.box(0.46, 0.46, 0.94, 1.08, 1.08, 0.14, '#a9764a');
      [[0.72, 0.72, '#e8443a'], [1.25, 0.8, '#ffd23f'], [0.8, 1.25, '#3f8ad9'], [1.28, 1.28, '#e8443a']].slice(0, 3 + (T > 0 ? 1 : 0)).forEach(function (r) {
        P.cyl(r[0], r[1], 1.08, 0.1, 0.5, '#f4f1ea'); P.cyl(r[0], r[1], 1.2, 0.105, 0.12, r[2]); P.cone(r[0], r[1], 1.58, 0.13, 0.3, r[2]);
      });
    },
    bell: function (P, lv) {
      var T = tier(lv), st = ['#dcd3ea', '#cdd9ee', '#f0d9e6'][T], rf = ['#5b4aa8', '#2f5aa8', '#a8324a'][T];
      P.shadow(2, 2.4);
      P.box(0.52, 0.52, 0, 0.96, 0.96, 0.14, shade(st, -0.14));
      P.box(0.66, 0.66, 0.14, 0.68, 0.68, 1.4, st);
      P.lface(0.9, 1.1, 1.34, 0.14, 0.55, '#5b351d');
      bolt(P.c, P.p(1.34, 1.0, 1.0), 9 * P.k);
      P.box(0.56, 0.56, 1.54, 0.88, 0.88, 0.1, shade(st, -0.08));
      P.box(0.58, 0.58, 1.64, 0.1, 0.1, 0.55, st);
      P.box(1.32, 0.58, 1.64, 0.1, 0.1, 0.55, st); P.box(0.58, 1.32, 1.64, 0.1, 0.1, 0.55, st);
      P.ball(1, 1, 1.92, 0.24, '#ffcf3a'); P.ball(1, 1, 1.72, 0.07, '#b8862a');
      P.box(1.32, 1.32, 1.64, 0.1, 0.1, 0.55, st);
      P.pyr(0.46, 0.46, 2.19, 1.08, 1.08, 0.62, rf);
      P.line(P.p(1, 1, 2.8), P.p(1, 1, 3.1), '#8a8f9c', 1.2); P.ball(1, 1, 3.12, 0.06, '#ffd23f');
    },
    fount: function (P, lv) {
      var T = tier(lv), st = ['#bcc6d2', '#c9c2dc', '#e6d7b0'][T], c = P.c;
      P.shadow(2, 0.9);
      P.cyl(1, 1, 0, 0.8, 0.26, st, shade(st, 0.1));
      var q = P.p(1, 1, 0.26);
      c.beginPath(); c.ellipse(q[0], q[1], 0.66 * 1.414 * P.hw, 0.66 * 1.414 * P.hh, 0, 0, 6.2832); c.fillStyle = '#58bdf2'; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.9; c.stroke();
      c.beginPath(); c.ellipse(q[0] - 10 * P.k, q[1] - 2 * P.k, 9 * P.k, 3 * P.k, 0, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      P.cyl(1, 1, 0.26, 0.14, 0.55, st);
      P.cyl(1, 1, 0.8, 0.36, 0.1, st, '#58bdf2');
      P.cyl(1, 1, 0.9, 0.09, 0.2, st);
      P.ball(1, 1, 1.24, 0.19, '#7fd2f8');
      [[-0.3, 0.2], [0.32, 0.1], [0.05, 0.4]].forEach(function (d) { drop(P, P.p(1 + d[0], 1 + d[1], 0.75), 3.2); });
    },
    spring: function (P, lv) {
      P.box(0.18, 0.18, 0, 0.64, 0.64, 0.06, '#8d93a1');
      for (var i = 0; i < 3; i++) { var z = 0.08 + i * 0.07; P.cyl(0.5, 0.5, z, 0.14, 0.02, '#c7ccd6'); }
      P.box(0.2, 0.2, 0.3, 0.6, 0.6, 0.07, lv >= 3 ? '#ffd23f' : '#ff7b54');
      var q = P.p(0.5, 0.5, 0.38); star(P.c, q[0], q[1], 5 * P.k, '#fff');
    },
    bomb: function (P, lv) {
      var c = P.c, q = P.p(0.5, 0.5, 0.26), R = 0.3 * P.hw * 1.25;
      shadowBlob(c, P.p(0.56, 0.5, 0), 11 * P.k);
      P.ball(0.5, 0.5, 0.26, 0.3, lv >= 4 ? '#e85f5f' : '#f08a2c');
      c.fillStyle = '#3a2418';
      c.beginPath(); c.moveTo(q[0] - R * 0.5, q[1] - R * 0.1); c.lineTo(q[0] - R * 0.15, q[1] - R * 0.1); c.lineTo(q[0] - R * 0.32, q[1] - R * 0.42); c.fill();
      c.beginPath(); c.moveTo(q[0] + R * 0.12, q[1] - R * 0.1); c.lineTo(q[0] + R * 0.48, q[1] - R * 0.1); c.lineTo(q[0] + R * 0.3, q[1] - R * 0.42); c.fill();
      c.beginPath(); c.arc(q[0], q[1] + R * 0.18, R * 0.42, 0.15, 2.99); c.fill();
      P.line(P.p(0.5, 0.5, 0.5), P.p(0.56, 0.5, 0.66), '#5b8a3a', 1.6);
      var s = P.p(0.56, 0.5, 0.68); star(c, s[0], s[1], 4 * P.k, '#ffe14a');
    },
    wall: function (P, lv, v) {
      var T = tier(lv), col = ['#bd8a55', '#aab3c2', '#8577dd'][T], cap = ['#a5713f', '#8f99aa', '#ffd23f'][T];
      P.shadow(1, 0.6, 0.25);
      P.box(0.25, 0.25, 0, 0.5, 0.5, 0.62, col);
      P.box(0.2, 0.2, 0.62, 0.6, 0.6, 0.1, cap);
      if (v & 1) P.box(0.75, 0.33, 0, 0.5, 0.34, 0.48, shade(col, -0.05));
      if (v & 2) P.box(0.33, 0.75, 0, 0.34, 0.5, 0.48, shade(col, -0.05));
    },
    flower: function (P) {
      P.box(0.15, 0.15, 0, 0.7, 0.7, 0.07, '#9c6b3f', { top: '#7fbf4d' });
      [[0.3, 0.3, '#ff7fa8'], [0.68, 0.34, '#ffd23f'], [0.36, 0.68, '#ffffff'], [0.7, 0.7, '#ff8f4a'], [0.5, 0.5, '#c58bff']].forEach(function (f) {
        P.line(P.p(f[0], f[1], 0.07), P.p(f[0], f[1], 0.24), '#3f8f3a', 1.1); P.ball(f[0], f[1], 0.27, 0.085, f[2]);
      });
    },
    tree: function (P) {
      shadowBlob(P.c, P.p(0.62, 0.42, 0), 15 * P.k);
      P.cyl(0.5, 0.5, 0, 0.09, 0.45, '#7c4f2c');
      P.ball(0.5, 0.5, 0.72, 0.36, '#4fa646'); P.ball(0.4, 0.6, 1.02, 0.25, '#62b955');
    },
    lamp: function (P) {
      shadowBlob(P.c, P.p(0.56, 0.46, 0), 7 * P.k);
      P.cyl(0.5, 0.5, 0, 0.1, 0.07, '#5a6070'); P.cyl(0.5, 0.5, 0.07, 0.035, 0.85, '#5a6070');
      var q = P.p(0.5, 0.5, 1.02); glow(P.c, q[0], q[1], 14 * P.k, 'rgba(255,235,140,.5)');
      P.ball(0.5, 0.5, 1.02, 0.12, '#ffe98a'); P.cone(0.5, 0.5, 1.1, 0.14, 0.12, '#5a6070');
    },
    flag: function (P) {
      shadowBlob(P.c, P.p(0.56, 0.46, 0), 7 * P.k);
      P.cyl(0.5, 0.5, 0, 0.12, 0.08, '#b9b3a3');
      var a = P.p(0.5, 0.5, 0.08), b = P.p(0.5, 0.5, 1.5); P.line(a, b, '#7c4f2c', 1.8);
      flag(P, b, '#e8443a', 1.7); P.ball(0.5, 0.5, 1.52, 0.05, '#ffd23f');
    },
    statue: function (P) {
      P.shadow(1, 0.7, 0.2);
      P.box(0.22, 0.22, 0, 0.56, 0.56, 0.3, '#d6d0c4');
      P.ball(0.5, 0.5, 0.56, 0.26, '#ffcf3a'); P.cyl(0.5, 0.5, 0.66, 0.2, 0.08, '#c9962a'); P.cyl(0.5, 0.5, 0.78, 0.035, 0.08, '#8a6a1a');
      var q = P.p(0.38, 0.5, 0.86); star(P.c, q[0] - 4 * P.k, q[1], 3.5 * P.k, '#fff');
    },
    rockO: function (P) {
      shadowBlob(P.c, P.p(0.6, 0.45, 0), 14 * P.k);
      P.ball(0.42, 0.45, 0.2, 0.3, '#9aa0a8'); P.ball(0.66, 0.6, 0.13, 0.2, '#8b9199'); P.ball(0.5, 0.7, 0.08, 0.12, '#a8aeb6');
    },
    bushO: function (P) {
      shadowBlob(P.c, P.p(0.6, 0.45, 0), 14 * P.k);
      P.ball(0.38, 0.45, 0.2, 0.26, '#3f8f3a'); P.ball(0.64, 0.5, 0.2, 0.26, '#479a41'); P.ball(0.5, 0.64, 0.26, 0.24, '#55a84c');
      P.ball(0.44, 0.62, 0.3, 0.05, '#ff7fa8'); P.ball(0.66, 0.6, 0.32, 0.05, '#ff7fa8');
    }
  };
  function tur(P, x, y, st, rf) { P.cyl(x, y, 0.14, 0.3, 1.45, st); P.cyl(x, y, 1.5, 0.35, 0.12, st); P.cone(x, y, 1.62, 0.4, 0.62, rf); }
  function flag(P, top, col, s) {
    var c = P.c, k = P.k * (s || 1);
    c.beginPath(); c.moveTo(top[0], top[1]); c.quadraticCurveTo(top[0] + 7 * k, top[1] - 2 * k, top[0] + 14 * k, top[1] + 3 * k); c.lineTo(top[0] + 12 * k, top[1] + 10 * k);
    c.quadraticCurveTo(top[0] + 6 * k, top[1] + 6 * k, top[0], top[1] + 9 * k); c.closePath();
    c.fillStyle = col; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.9; c.stroke();
  }
  function drop(P, q, r) {
    var c = P.c; r *= P.k;
    c.beginPath(); c.moveTo(q[0], q[1] - r * 1.5); c.quadraticCurveTo(q[0] + r * 1.3, q[1] + r * 0.3, q[0], q[1] + r); c.quadraticCurveTo(q[0] - r * 1.3, q[1] + r * 0.3, q[0], q[1] - r * 1.5);
    var g = c.createRadialGradient(q[0] - r * 0.3, q[1], r * 0.1, q[0], q[1], r * 1.3); g.addColorStop(0, '#e4f6ff'); g.addColorStop(0.5, '#58bdf2'); g.addColorStop(1, '#2b86c9');
    c.fillStyle = g; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.8; c.stroke();
  }
  function star(c, x, y, r, col) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var a = -1.5708 + i * 0.6283, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(120,80,0,.5)'; c.lineWidth = Math.max(1, r * 0.1); c.stroke();
  }
  Spr.star = star;
  function glow(c, x, y, r, col) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
  Spr.glow = glow;
  function bolt(c, q, s) {
    c.beginPath(); c.moveTo(q[0] + s * 0.1, q[1] - s); c.lineTo(q[0] - s * 0.45, q[1] + s * 0.1); c.lineTo(q[0] - s * 0.05, q[1] + s * 0.1); c.lineTo(q[0] - s * 0.25, q[1] + s); c.lineTo(q[0] + s * 0.45, q[1] - s * 0.2); c.lineTo(q[0] + s * 0.05, q[1] - s * 0.2); c.closePath();
    c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(120,80,0,.6)'; c.lineWidth = 1.2; c.stroke();
  }
  function shadowBlob(c, q, r) { c.beginPath(); c.ellipse(q[0], q[1], r, r * 0.5, 0, 0, 6.2832); c.fillStyle = 'rgba(20,50,20,.25)'; c.fill(); }

  var cache = {};
  function sprite(key, w, hTiles, fn) {
    if (cache[key]) return cache[key];
    var pad = 22 * K, ox = w * HW * K + pad, oy = hTiles * ZH * K + pad;
    var c = mk(2 * w * HW * K + 2 * pad, oy + 2 * w * HH * K + pad), ctx = c.getContext('2d');
    fn(new Pen(ctx, ox, oy, K));
    return (cache[key] = { c: c, ox: ox, oy: oy, k: K });
  }
  Spr.bld = function (t, lv, v) {
    var T = t === 'spring' ? (lv >= 3 ? 1 : 0) : t === 'bomb' ? (lv >= 4 ? 1 : 0) : tier(lv), d = V.BLD[t];
    return sprite(t + T + (v || 0), d.w, HEI[t] || (d.w === 1 ? 1.2 : 2), function (P) { DRAW[t](P, T === 0 ? 1 : T === 1 ? (t === 'spring' ? 3 : 4) : 6, v || 0); });
  };
  Spr.rubble = function (w) {
    return sprite('rub' + w, w, 0.6, function (P) {
      var r = V.rng(w * 77), n = w * w * 4;
      for (var i = 0; i < n; i++) {
        var x = 0.2 + r() * (w - 0.6), y = 0.2 + r() * (w - 0.6), s = 0.12 + r() * 0.22;
        P.box(x, y, 0, s, s, 0.06 + r() * 0.16, ['#a8a297', '#8f8a80', '#b99a78', '#9c9c9c'][i % 4]);
      }
    });
  };
  Spr.scaffold = function (w) {
    return sprite('scf' + w, w, 1.8, function (P) {
      var a = 0.12, b = w - 0.12, h = w === 1 ? 0.7 : 1.15, wd = '#c9955a', t = 0.09;
      P.box(a, a, 0, t, t, h, wd);
      P.box(b - t, a, 0, t, t, h, wd); P.box(a, b - t, 0, t, t, h, wd);
      P.line(P.p(a, b, 0.1), P.p(b, b, h - 0.1), '#a5713f', 2); P.line(P.p(b, a, 0.1), P.p(b, b, h - 0.1), '#8a5a34', 2);
      P.box(a, b - t, h * 0.5, b - a, t, 0.07, wd); P.box(b - t, a, h * 0.5, t, b - a, 0.07, wd);
      P.box(b - t, b - t, 0, t, t, h, wd);
      P.box(a, b - t, h, b - a, t, 0.07, wd); P.box(b - t, a, h, t, b - a, 0.07, wd); P.box(a, a, h, b - a, t, 0.07, wd); P.box(a, a, h, t, b - a, 0.07, wd);
    });
  };
  Spr.found = function (w) {
    return sprite('fnd' + w, w, 0.5, function (P) {
      P.box(0.15, 0.15, 0, w - 0.3, w - 0.3, 0.1, '#b99a78', { top: '#d2b48c' });
      P.box(w * 0.5 - 0.3, w * 0.5 - 0.2, 0.1, 0.5, 0.3, 0.2, '#c9955a'); P.box(w * 0.5, w * 0.5 + 0.15, 0.1, 0.4, 0.25, 0.14, '#b9bec9');
    });
  };

  // ---------- 땅 ----------
  Spr.ground = function () {
    if (cache.ground) return cache.ground;
    var k = 1.5, N = V.N, pad = 30 * k, cliff = 1.1;
    var c = mk(N * 2 * HW * k + pad * 2, N * 2 * HH * k + cliff * ZH * k + pad * 2), ctx = c.getContext('2d');
    var P = new Pen(ctx, N * HW * k + pad, pad, k), r = V.rng(99);
    // 떠 있는 섬의 옆면
    var L = [P.p(0, N, 0), P.p(N, N, 0), P.p(N, N, -cliff), P.p(N * 0.5, N + 0.4, -cliff * 1.25), P.p(0, N, -cliff)];
    var g1 = ctx.createLinearGradient(0, L[0][1], 0, L[2][1]); g1.addColorStop(0, '#a9774a'); g1.addColorStop(1, '#6f4a2c');
    P.poly(L, g1);
    var R = [P.p(N, 0, 0), P.p(N, N, 0), P.p(N, N, -cliff), P.p(N + 0.4, N * 0.5, -cliff * 1.25), P.p(N, 0, -cliff)];
    var g2 = ctx.createLinearGradient(0, R[0][1], 0, R[2][1]); g2.addColorStop(0, '#8a5f3a'); g2.addColorStop(1, '#553722');
    P.poly(R, g2);
    for (var s = 0; s < 40; s++) { var u = r() * N, zz = -r() * cliff * 0.8; if (s % 2) P.line(P.p(u, N, zz), P.p(u + 0.5, N, zz), 'rgba(60,35,15,.3)', 1.4); else P.line(P.p(N, u, zz), P.p(N, u + 0.5, zz), 'rgba(40,20,10,.3)', 1.4); }
    P.poly([P.p(0, N, 0), P.p(N, N, 0), P.p(N, N, -0.16), P.p(0, N, -0.16)], '#6fb347'); P.poly([P.p(N, 0, 0), P.p(N, N, 0), P.p(N, N, -0.16), P.p(N, 0, -0.16)], '#5a9c3b');
    P.poly([P.p(0, 0), P.p(N, 0), P.p(N, N), P.p(0, N)], '#86c955');
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var inb = x >= V.B0 && y >= V.B0 && x < V.B1 && y < V.B1, a = (x + y) % 2;
      P.poly([P.p(x, y), P.p(x + 1, y), P.p(x + 1, y + 1), P.p(x, y + 1)], inb ? (a ? '#9ad862' : '#92d15b') : (a ? '#82c552' : '#7cbf4d'), true);
    }
    P.c.setLineDash([6 * k, 6 * k]);
    P.c.beginPath(); var q = [P.p(V.B0, V.B0), P.p(V.B1, V.B0), P.p(V.B1, V.B1), P.p(V.B0, V.B1)];
    P.c.moveTo(q[0][0], q[0][1]); q.forEach(function (p) { P.c.lineTo(p[0], p[1]); }); P.c.closePath(); P.c.strokeStyle = 'rgba(255,255,255,.35)'; P.c.lineWidth = 1.5 * k; P.c.stroke();
    P.c.setLineDash([]);
    for (var i = 0; i < 150; i++) {
      var gx = r() * N, gy = r() * N, p = P.p(gx, gy);
      if (i % 5 === 0) { ctx.fillStyle = ['#fff', '#ffe14a', '#ffb3cf'][i % 3]; ctx.beginPath(); ctx.arc(p[0], p[1], 1.6 * k, 0, 6.2832); ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(60,130,40,.5)'; ctx.lineWidth = k; ctx.beginPath(); ctx.moveTo(p[0] - 2 * k, p[1]); ctx.lineTo(p[0] - 3 * k, p[1] - 4 * k); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 5 * k); ctx.moveTo(p[0] + 2 * k, p[1]); ctx.lineTo(p[0] + 3 * k, p[1] - 4 * k); ctx.stroke(); }
    }
    return (cache.ground = { c: c, ox: N * HW * k + pad, oy: pad, k: k });
  };

  // ---------- 병사 (통통한 피규어) ----------
  var LOOK = {
    pea: { body: '#62b84f', skin: '#ffe2c2', boot: '#3d6b34', s: 0.92 },
    sling: { body: '#3f8ad9', skin: '#ffe2c2', boot: '#2a4d7a', s: 0.9 },
    rock: { body: '#a58e78', skin: '#e9c9a6', boot: '#5e5046', s: 1.35, arm: 5.4 },
    boom: { body: '#f08a2c', skin: '#ffe2c2', boot: '#7a4a1a', s: 0.9 },
    thief: { body: '#8d58cc', skin: '#ffe2c2', boot: '#3d2a5e', s: 0.85 },
    cloud: { body: '#e9f3ff', skin: '#ffe2c2', boot: '#6f8fb5', s: 1.1 },
    wiz: { body: '#4b55c8', skin: '#ffe2c2', boot: '#2a2f6e', s: 1.0 },
    heal: { body: '#ff9cc4', skin: '#ffe9d6', boot: '#c9608d', s: 0.95 },
    bear: { body: '#a86a3c', skin: '#b87a48', boot: '#5e3a20', s: 1.55, arm: 5.2 },
    work: { body: '#e8b23a', skin: '#ffe2c2', boot: '#6b4a2b', s: 0.82 }
  };
  Spr.LOOK = LOOK;
  var UW = 110, UH = 128, UOX = 55, UOY = 104;

  // o: { back, step 0~3, atk -1|0|1|2, foe }
  function figure(c, id, o) {
    var L = LOOK[id], s = o.step || 0, a = o.atk === undefined ? -1 : o.atk, back = !!o.back, fly = id === 'cloud' || id === 'heal';
    var bob = (s === 1 || s === 3) ? -1.3 : 0, lean = a === 0 ? -1.6 : a === 2 ? 2.2 : 0;
    var fa = [3, 0, -3, 0][s], fb = -fa, la = s === 1 ? 2.2 : 0, lb = s === 3 ? 2.2 : 0;
    var arm = L.arm || 3.7, sw = [2, 0, -2, 0][s];
    var wang = a < 0 ? 0.35 : [-1.1, 0.3, 1.45][a], hx = 10 + lean * 0.6, hy = -14 + bob - (a === 0 ? 5 : a === 1 ? 2 : 0) + (a < 0 ? -sw * 0.6 : 0);
    if (fly) { fa = fb = la = lb = 0; }
    c.lineJoin = 'round'; c.lineCap = 'round';

    if (id === 'cloud') { // 타고 있는 구름
      ball(c, -11, 2 + bob * 0.5, 8, '#ffffff'); ball(c, 11, 2 + bob * 0.5, 8, '#f4f8ff'); ball(c, 0, 4 + bob * 0.5, 10.5, '#ffffff'); ball(c, -4, -2 + bob * 0.5, 7, '#ffffff');
    }
    if (id === 'heal') { // 날개
      c.save(); c.translate(0, -17 + bob); var wf = s % 2 ? 0.25 : -0.1;
      [[-1, wf], [1, -wf]].forEach(function (w) { c.save(); c.scale(w[0], 1); c.rotate(-0.5 + w[1]); c.beginPath(); c.ellipse(13, -3, 9, 5, 0, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.strokeStyle = 'rgba(120,150,200,.6)'; c.lineWidth = 0.8; c.stroke(); c.restore(); });
      c.restore();
    }
    if (id === 'thief' && !back) ball(c, -8, -15 + bob, 6.5, '#d9b77a');
    if (back) weapon(c, id, hx, hy, wang, a);
    // 발
    if (!fly) {
      egg(c, -5 + fb, -1.5 - lb, 4.6, 3.1, L.boot); egg(c, 5 + fa, -1.5 - la, 4.6, 3.1, L.boot);
    } else if (id === 'heal') { egg(c, -3.5, -3 + bob, 3, 3.6, L.boot); egg(c, 3.5, -3 + bob, 3, 3.6, L.boot); }
    // 뒤쪽 팔
    ball(c, -9.5 - lean * 0.3, -13 + bob + sw, arm, id === 'rock' || id === 'bear' ? L.body : L.skin);
    // 몸통
    c.save(); c.translate(lean * 0.5, 0);
    if (id === 'wiz') {
      c.beginPath(); c.moveTo(-6, -24 + bob); c.quadraticCurveTo(-13, -8, -11, -1); c.quadraticCurveTo(0, 3, 11, -1); c.quadraticCurveTo(13, -8, 6, -24 + bob); c.closePath();
      var g = c.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, shade(L.body, 0.2)); g.addColorStop(0.35, shade(L.body, 0.3)); g.addColorStop(1, shade(L.body, -0.4));
      c.fillStyle = g; c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.9; c.stroke();
      if (!back) star(c, 1, -9 + bob, 3, '#ffd23f');
    } else {
      egg(c, 0, -12.5 + bob, 10.2, 10.8, L.body);
      if (id === 'bear' && !back) { c.save(); c.translate(1.5, -11 + bob); c.scale(1, 1.1); c.beginPath(); c.arc(0, 0, 6, 0, 6.2832); c.fillStyle = '#e2b98a'; c.fill(); c.restore(); }
      if (id !== 'bear' && id !== 'cloud') { // 허리띠
        c.beginPath(); c.ellipse(0, -8.5 + bob, 9.6, 3.2, 0, 0.15, 2.99); c.strokeStyle = shade(L.body, -0.45); c.lineWidth = 1.8; c.stroke();
        if (!back) { c.fillStyle = '#ffd23f'; c.fillRect(0.5, -7.2 + bob, 3, 3); }
      }
      if (id === 'cloud' && !back) { c.beginPath(); c.ellipse(0, -19 + bob, 7.5, 2.6, 0, 0, 3.14); c.strokeStyle = '#e8443a'; c.lineWidth = 2.6; c.stroke(); }
    }
    if (o.foe) { c.beginPath(); c.ellipse(0, -20 + bob, 7.6, 2.4, 0, 0, 3.14); c.strokeStyle = '#d02c3c'; c.lineWidth = 3; c.stroke(); }
    if (id === 'thief' && back) ball(c, -2, -14 + bob, 7, '#d9b77a');
    c.restore();
    // 머리
    var mx = (back ? 0.5 : 1.6) + lean, my = -29.5 + bob + (id === 'wiz' ? -2 : 0);
    if (id === 'bear') { ball(c, mx - 8, my - 8, 4, L.skin); ball(c, mx + 8, my - 8, 4, L.skin); }
    ball(c, mx, my, 10.4, L.skin);
    if (!back) face(c, id, mx, my);
    hat(c, id, mx, my, back);
    // 앞쪽 팔과 든 것
    if (!back) weapon(c, id, hx, hy, wang, a);
    ball(c, hx, hy, arm, id === 'rock' || id === 'bear' ? L.body : L.skin);
  }
  function face(c, id, x, y) {
    var ex = x + 2.2, ey = y + 1.2;
    if (id === 'bear') { egg(c, x + 2.5, y + 4, 5, 3.8, '#e9c79c'); c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(x + 3, y + 2.4, 2, 1.4, 0, 0, 6.2832); c.fill(); ey -= 2.2; }
    if (id === 'thief') { c.fillStyle = '#3d2a5e'; c.beginPath(); c.ellipse(ex, ey, 9.2, 3.4, 0, 0, 6.2832); c.fill(); }
    c.fillStyle = '#2a1c14';
    c.beginPath(); c.ellipse(ex - 3.6, ey, 1.6, 2.3, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(ex + 3.4, ey, 1.6, 2.3, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(ex - 4.1, ey - 0.8, 0.7, 0, 6.2832); c.fill(); c.beginPath(); c.arc(ex + 2.9, ey - 0.8, 0.7, 0, 6.2832); c.fill();
    if (id !== 'thief') {
      c.fillStyle = 'rgba(255,120,130,.45)';
      c.beginPath(); c.ellipse(ex - 6.4, ey + 3.4, 2, 1.3, 0, 0, 6.2832); c.fill(); c.beginPath(); c.ellipse(ex + 6, ey + 3.4, 2, 1.3, 0, 0, 6.2832); c.fill();
    }
    if (id !== 'bear') { c.beginPath(); c.arc(ex, ey + 3.2, 1.8, 0.2, 2.94); c.strokeStyle = '#7a3b2a'; c.lineWidth = 0.9; c.stroke(); }
    if (id === 'rock') { c.beginPath(); c.moveTo(ex - 6, ey - 4); c.lineTo(ex - 1.5, ey - 2.6); c.moveTo(ex + 5.6, ey - 4); c.lineTo(ex + 1.5, ey - 2.6); c.strokeStyle = '#3a2a22'; c.lineWidth = 1.4; c.stroke(); }
  }
  function dome(c, x, y, R, col, cut) { // 머리 위 반쯤 덮는 모자
    c.save(); c.beginPath(); c.rect(x - R - 2, y - R - 3, R * 2 + 4, R + 3 + (cut || 0)); c.clip(); ball(c, x, y, R, col); c.restore();
  }
  function hat(c, id, x, y, back) {
    var d = back ? -1 : 1;
    switch (id) {
      case 'pea':
        dome(c, x, y, 11, '#4fa646', -2.5);
        c.beginPath(); c.moveTo(x, y - 10.5); c.quadraticCurveTo(x + 1, y - 15, x + 4, y - 16); c.strokeStyle = '#3d8a36'; c.lineWidth = 1.6; c.stroke();
        c.beginPath(); c.ellipse(x + 6.5, y - 17, 4, 2.2, -0.4, 0, 6.2832); c.fillStyle = '#7ed36a'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.7; c.stroke();
        break;
      case 'sling':
        dome(c, x, y, 11, '#e8443a', -2);
        c.beginPath(); c.ellipse(x + 7 * d, y - 3.5, 7, 2.6, 0.15 * d, 0, 6.2832); c.fillStyle = '#c93328'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.7; c.stroke();
        ball(c, x, y - 11, 1.8, '#fff');
        break;
      case 'rock':
        dome(c, x, y, 11.4, '#8f959f', -1);
        c.fillStyle = '#737984'; c.fillRect(x - 11, y - 3.2, 22, 2.6);
        ball(c, x - 6, y - 9, 2, '#a9afb9'); ball(c, x + 5, y - 10, 1.6, '#a9afb9');
        break;
      case 'boom':
        dome(c, x, y, 11.2, '#ffd23f', -2.5);
        c.fillStyle = '#e0a91e'; c.fillRect(x - 12, y - 4.4, 24, 2.4);
        if (!back) { ball(c, x - 1.6, y + 1.2, 3.6, '#7fd8f2'); ball(c, x + 6, y + 1.2, 3.6, '#7fd8f2'); }
        break;
      case 'thief':
        dome(c, x, y, 11, '#6b3fa8', -3);
        c.beginPath(); c.moveTo(x - 9 * d, y - 5); c.lineTo(x - 16 * d, y - 3); c.lineTo(x - 14 * d, y - 8); c.closePath(); c.fillStyle = '#6b3fa8'; c.fill();
        break;
      case 'cloud':
        dome(c, x, y, 11, '#9a6a44', -2);
        if (!back) { c.fillStyle = '#5e3f28'; c.fillRect(x - 10, y - 5.6, 21, 2.2); ball(c, x - 2, y - 6.5, 3, '#bfe9f7'); ball(c, x + 5.5, y - 6.5, 3, '#bfe9f7'); }
        ball(c, x - 10 * d, y + 2, 2.6, '#9a6a44');
        break;
      case 'wiz':
        c.beginPath(); c.ellipse(x, y - 5.5, 14, 4, 0, 0, 6.2832); c.fillStyle = '#3a43a8'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.8; c.stroke();
        c.beginPath(); c.moveTo(x - 9, y - 6.5); c.quadraticCurveTo(x - 2, y - 20, x + 5 * d, y - 27); c.quadraticCurveTo(x + 5, y - 15, x + 9, y - 6.5); c.closePath();
        var g = c.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, '#6a74e6'); g.addColorStop(1, '#2a2f86'); c.fillStyle = g; c.fill(); c.stroke();
        star(c, x + 1, y - 12, 2.8, '#ffd23f');
        break;
      case 'heal':
        dome(c, x, y, 11, '#fff3b0', -4);
        [-7, -2.5, 2.5, 7].forEach(function (dx, i) { ball(c, x + dx, y - 7.5 - (i === 1 || i === 2 ? 1.6 : 0), 2, ['#ff7fa8', '#ffffff', '#8fd3ff', '#ffd23f'][i]); });
        break;
      case 'bear':
        c.beginPath(); c.moveTo(x - 6, y - 8); c.lineTo(x - 7, y - 15); c.lineTo(x - 3, y - 11.5); c.lineTo(x, y - 16); c.lineTo(x + 3, y - 11.5); c.lineTo(x + 7, y - 15); c.lineTo(x + 6, y - 8); c.closePath();
        c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(120,80,0,.6)'; c.lineWidth = 0.8; c.stroke();
        ball(c, x, y - 10.5, 1.3, '#e8443a');
        break;
      case 'work':
        dome(c, x, y, 11.2, '#ff8f3a', -2.5); c.fillStyle = '#e0701e'; c.fillRect(x - 12, y - 4.4, 24, 2.2);
        break;
    }
  }
  function weapon(c, id, hx, hy, ang, a) {
    c.save(); c.translate(hx, hy);
    switch (id) {
      case 'pea':
        c.rotate(ang); c.fillStyle = '#d9b77a'; c.strokeStyle = LINE; c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(-1.6, 0); c.lineTo(-1.6, -15); c.lineTo(0, -18); c.lineTo(1.6, -15); c.lineTo(1.6, 0); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#8a5a34'; c.fillRect(-4, -2.4, 8, 2.2);
        break;
      case 'sling':
        c.rotate(ang * 0.5); c.strokeStyle = '#8a5a34'; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -7); c.moveTo(0, -7); c.lineTo(-4, -12); c.moveTo(0, -7); c.lineTo(4, -12); c.stroke();
        c.strokeStyle = '#3a2a22'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-4, -12); c.lineTo(a === 0 ? -6 : 0, a === 0 ? -6 : -10); c.lineTo(4, -12); c.stroke();
        break;
      case 'boom':
        c.translate(3, 2); ball(c, 0, 0, 6.6, '#3d4350');
        c.strokeStyle = '#c9a25a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2, -6); c.quadraticCurveTo(5, -10, 3, -12); c.stroke(); star(c, 3, -13, 3.2, '#ffe14a');
        break;
      case 'cloud':
        if (a >= 0) { c.translate(2, 6 + a * 3); c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(4.5, 1, 0, 4); c.quadraticCurveTo(-4.5, 1, 0, -5); c.fillStyle = '#58bdf2'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.7; c.stroke(); }
        break;
      case 'wiz':
        c.rotate(ang * 0.45); c.strokeStyle = '#8a5a34'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -15); c.stroke();
        glow(c, 0, -18, a >= 1 ? 11 : 7, 'rgba(120,230,255,.7)'); ball(c, 0, -18, 3.6, '#7fe6ff');
        break;
      case 'heal':
        c.rotate(ang * 0.45); c.strokeStyle = '#c9a25a'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -11); c.stroke();
        if (a >= 1) glow(c, 0, -14, 10, 'rgba(140,255,160,.7)');
        c.fillStyle = '#5fd66a'; c.beginPath(); c.moveTo(0, -11); c.bezierCurveTo(-6, -15, -3, -20, 0, -16.5); c.bezierCurveTo(3, -20, 6, -15, 0, -11); c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.7; c.stroke();
        break;
      case 'bear': case 'work':
        c.rotate(ang); var m = id === 'bear' ? 1 : 0.6;
        c.strokeStyle = '#8a5a34'; c.lineWidth = 2.6 * m; c.beginPath(); c.moveTo(0, 3); c.lineTo(0, -17 * m); c.stroke();
        c.fillStyle = id === 'bear' ? '#c9955a' : '#9aa0aa'; c.strokeStyle = LINE; c.lineWidth = 0.8;
        c.beginPath(); c.rect(-8 * m, -24 * m, 16 * m, 9 * m); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-8 * m, -24 * m, 16 * m, 3 * m);
        break;
    }
    c.restore();
  }
  // frame: 0~3 걷기, 4~6 치기
  Spr.unit = function (id, back, frame, foe) {
    var key = 'u' + id + (back ? 'b' : 'f') + frame + (foe ? 'x' : '');
    if (cache[key]) return cache[key];
    var c = mk(UW * K, UH * K), ctx = c.getContext('2d');
    ctx.scale(K, K); ctx.translate(UOX, UOY); ctx.scale(LOOK[id].s, LOOK[id].s);
    figure(ctx, id, { back: back, step: frame < 4 ? frame : 0, atk: frame >= 4 ? frame - 4 : -1, foe: foe });
    return (cache[key] = { c: c, ox: UOX * K, oy: UOY * K, k: K });
  };

  // ---------- 단추·창에 넣는 작은 그림 ----------
  function bbox(sp) {
    if (sp.bb) return sp.bb;
    var c = sp.c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (var y = 0; y < c.height; y += 2) for (var x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (sp.bb = [x0, y0, Math.max(1, x1 - x0 + 2), Math.max(1, y1 - y0 + 2)]);
  }
  Spr.icon = function (kind, id, px, lv) {
    var sp = kind === 'u' ? Spr.unit(id, false, 0, false) : Spr.bld(id, lv || 1, id === 'wall' ? 1 : 0), bb = bbox(sp);
    var d = Math.min(window.devicePixelRatio || 1, 2), c = mk(px * d, px * d), ctx = c.getContext('2d');
    c.style.width = px + 'px'; c.style.height = px + 'px'; c.className = 'ic';
    var s = Math.min(px * d / bb[2], px * d / bb[3]) * 0.94;
    ctx.drawImage(sp.c, bb[0], bb[1], bb[2], bb[3], (px * d - bb[2] * s) / 2, (px * d - bb[3] * s) / 2, bb[2] * s, bb[3] * s);
    return c;
  };
})();
