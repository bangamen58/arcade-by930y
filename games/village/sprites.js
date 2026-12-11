// 꼬마 왕국 — 그림 공장. 건물과 병사를 전부 코드로 그려 작은 캔버스에 담아 두고 다시 쓴다.
// 입체감: 윗면·왼쪽 면·오른쪽 면의 밝기를 다르게, 둥근 것은 빛이 왼쪽 위에서 오는 것처럼 칠한다.
(function () {
  var V = window.V, K = 2, HW = 32, HH = 16, ZH = 34;
  var Spr = (V.Spr = { K: K, HW: HW, HH: HH, ZH: ZH });
  var LINE = 'rgba(58,36,24,.6)', OLW = 0.9;
  var GOLD = '#ffd23f', WOOD = '#8a5a34';
  // 지금 땅 무늬(테마). 나무·덤불·바위·꽃밭과 땅·바다 그림이 이 색을 따른다.
  var TH = V.themeOf('meadow'), SKIN = { tree: 1, bushO: 1, rockO: 1 };
  Spr.setTheme = function (id) { if (TH.id !== id) TH = V.themeOf(id); return TH; };
  Spr.theme = function () { return TH; };

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
    return '#' + (0x1000000 + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  Spr.shade = shade;
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  // ---------- 입체 도형 붓 ----------
  function Pen(ctx, ox, oy, k) { this.c = ctx; this.ox = ox; this.oy = oy; this.hw = HW * k; this.hh = HH * k; this.zh = ZH * k; this.k = k; this.an = []; this.still = false; }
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
  // 면 위의 점. s: 'l' 왼쪽 면(y=pl), 'r' 오른쪽 면(x=pl)
  PP.fp = function (s, u, pl, z) { return s === 'l' ? this.p(u, pl, z) : this.p(pl, u, z); };
  PP.fr = function (s, u0, u1, pl, z0, z1, col, nl) { this.poly([this.fp(s, u0, pl, z1), this.fp(s, u1, pl, z1), this.fp(s, u1, pl, z0), this.fp(s, u0, pl, z0)], col, nl); };
  PP.lface = function (x0, x1, yp, z0, z1, col) { this.fr('l', x0, x1, yp, z0, z1, col); };
  PP.rface = function (xp, y0, y1, z0, z1, col) { this.fr('r', y0, y1, xp, z0, z1, col); };
  PP.tface = function (x, y, w, d, z, col, nl) { this.poly([this.p(x, y, z), this.p(x + w, y, z), this.p(x + w, y + d, z), this.p(x, y + d, z)], col, nl); };
  PP.archPts = function (s, uc, pl, z0, w, h) { // 머리가 둥근 문·창
    var r = w / 2, rz = r * 0.94, pts = [this.fp(s, uc - r, pl, z0), this.fp(s, uc - r, pl, z0 + h - rz)];
    for (var i = 1; i < 6; i++) { var a = Math.PI - i * Math.PI / 6; pts.push(this.fp(s, uc + Math.cos(a) * r, pl, z0 + h - rz + Math.sin(a) * rz)); }
    pts.push(this.fp(s, uc + r, pl, z0 + h - rz), this.fp(s, uc + r, pl, z0));
    return pts;
  };
  PP.rectPts = function (s, uc, pl, z0, w, h) { return [this.fp(s, uc - w / 2, pl, z0 + h), this.fp(s, uc + w / 2, pl, z0 + h), this.fp(s, uc + w / 2, pl, z0), this.fp(s, uc - w / 2, pl, z0)]; };
  // 불 켜진 창
  PP.win = function (s, uc, pl, zc, w, h, o) {
    o = o || {};
    var c = this.c, z0 = zc - h / 2, fr = o.frame || '#7a5236', q = this.fp(s, uc, pl, zc), f = o.arch ? 'archPts' : 'rectPts';
    if (!o.dark) glow(c, q[0], q[1], w * this.hw * 1.7, 'rgba(255,214,110,.4)');
    this.poly(this[f](s, uc, pl, z0 - 0.03, w + 0.08, h + 0.07), fr);
    var inn = this[f](s, uc, pl, z0, w, h), g = c.createLinearGradient(0, q[1] - h * this.zh * 0.6, 0, q[1] + h * this.zh * 0.6);
    if (o.dark) { g.addColorStop(0, '#56688c'); g.addColorStop(1, '#2f3a58'); } else { g.addColorStop(0, '#fff8d0'); g.addColorStop(1, '#ffae3d'); }
    this.poly(inn, g, true);
    this.line(this.fp(s, uc, pl, z0), this.fp(s, uc, pl, z0 + h), fr, 0.8);
    this.line(this.fp(s, uc - w / 2, pl, zc), this.fp(s, uc + w / 2, pl, zc), fr, 0.8);
    this.fr(s, uc - w / 2 - 0.06, uc + w / 2 + 0.06, pl, z0 - 0.08, z0 - 0.03, shade(fr, 0.4));
  };
  PP.door = function (s, uc, pl, z0, w, h, col, o) {
    o = o || {};
    var c = this.c, pts;
    this.poly(this.archPts(s, uc, pl, z0, w + 0.12, h + 0.07), o.frame || '#8d8577');
    pts = this.archPts(s, uc, pl, z0, w, h); this.poly(pts, this.vgrad(pts, col, 0.3));
    this.line(this.fp(s, uc, pl, z0), this.fp(s, uc, pl, z0 + h - 0.02), shade(col, -0.4), 0.8);
    if (o.bars) { this.line(this.fp(s, uc - w / 2, pl, z0 + h * 0.3), this.fp(s, uc + w / 2, pl, z0 + h * 0.3), '#3d3a44', 1); this.line(this.fp(s, uc - w / 2, pl, z0 + h * 0.62), this.fp(s, uc + w / 2, pl, z0 + h * 0.62), '#3d3a44', 1); }
    var q = this.fp(s, uc + w * 0.2, pl, z0 + h * 0.42); c.beginPath(); c.arc(q[0], q[1], 1.5 * this.k, 0, 6.2832); c.fillStyle = GOLD; c.fill();
  };
  // 벽돌 몇 장 (밝고 어두운 조각)
  PP.bricks = function (s, u0, u1, pl, z0, z1, seed, n) {
    var r = V.rng(seed || 3);
    for (var i = 0; i < (n || 7); i++) {
      var bw = 0.13 + r() * 0.09, u = u0 + r() * (u1 - u0 - bw), z = z0 + Math.floor(r() * ((z1 - z0) / 0.085 - 1)) * 0.085;
      this.fr(s, u, u + bw, pl, z, z + 0.07, r() < 0.55 ? 'rgba(70,45,30,.15)' : 'rgba(255,255,255,.22)', true);
    }
  };
  PP.planks = function (s, u0, u1, pl, z0, z1, n, col) { for (var i = 1; i < n; i++) { var u = u0 + (u1 - u0) * i / n; this.line(this.fp(s, u, pl, z0), this.fp(s, u, pl, z1), col || 'rgba(70,35,20,.28)', 0.7); } };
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
  // 둥근 벽의 돌 줄눈
  PP.cylBands = function (cx, cy, z, r, h, n, col) {
    var c = this.c, rx = r * 1.414 * this.hw, ry = r * 1.414 * this.hh, st = h / n * this.zh;
    c.strokeStyle = col || 'rgba(70,50,40,.2)'; c.lineWidth = this.k * 0.7;
    for (var i = 1; i <= n; i++) {
      var q = this.p(cx, cy, z + h * i / n);
      if (i < n) { c.beginPath(); c.ellipse(q[0], q[1], rx, ry, 0, 0.2, Math.PI - 0.2); c.stroke(); }
      for (var j = 0; j < 3; j++) { var a = 0.55 + j * 0.95 + (i % 2) * 0.45; if (a > 2.8) continue; var x = q[0] + Math.cos(a) * rx, y = q[1] + Math.sin(a) * ry; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + st); c.stroke(); }
    }
  };
  // 둥근 벽에 난 창·문 (f: 왼쪽 -1 ~ 오른쪽 1)
  PP.slit = function (cx, cy, z, r, f, w, h, col) {
    var c = this.c, k = this.k, q = this.p(cx, cy, z), x = q[0] + r * 1.414 * this.hw * f, y = q[1] + r * 1.414 * this.hh * Math.sqrt(Math.max(0, 1 - f * f));
    w *= k; h *= k;
    if (!col) glow(c, x, y - h * 0.5, w * 3.4, 'rgba(255,214,110,.42)');
    c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w, y - h); c.arc(x, y - h, w, Math.PI, 0); c.lineTo(x + w, y); c.closePath();
    if (col) c.fillStyle = col; else { var g = c.createLinearGradient(0, y - h - w, 0, y); g.addColorStop(0, '#fff8d0'); g.addColorStop(1, '#ffae3d'); c.fillStyle = g; }
    c.fill(); c.strokeStyle = 'rgba(80,50,35,.85)'; c.lineWidth = k * 1.1; c.stroke();
  };
  PP.cone = function (cx, cy, z, r, h, col, rows) {
    var c = this.c, a = this.p(cx, cy, z), b = this.p(cx, cy, z + h), rx = r * 1.414 * this.hw, ry = r * 1.414 * this.hh;
    c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(a[0] - rx, a[1]); c.ellipse(a[0], a[1], rx, ry, 0, Math.PI, 0, true); c.closePath();
    c.fillStyle = this.hgrad(a[0] - rx, a[0] + rx, col); c.fill();
    c.strokeStyle = LINE; c.lineWidth = this.k * 0.9; c.stroke();
    c.strokeStyle = 'rgba(60,25,20,.26)'; c.lineWidth = this.k * 0.8;
    for (var i = 1; i <= (rows || 0); i++) { var t = i / (rows + 1); c.beginPath(); c.ellipse(a[0], a[1] + (b[1] - a[1]) * t, rx * (1 - t), ry * (1 - t), 0, 0.1, Math.PI - 0.1); c.stroke(); }
  };
  PP.ball = function (cx, cy, z, r, col, flat) {
    var q = this.p(cx, cy, z); ball(this.c, q[0], q[1], r * this.hw * 1.25, col, this.k, flat);
  };
  PP.rows = function (b0, b1, a, n) { // 세모 지붕면의 기와 줄
    for (var i = 1; i <= n; i++) { var t = i / (n + 1); this.line(mix(b0, a, t), mix(b1, a, t), 'rgba(60,25,20,.26)', 0.8); }
  };
  PP.pyr = function (x, y, z, w, d, h, col, rows) {
    var a = this.p(x + w / 2, y + d / 2, z + h);
    this.poly([this.p(x, y, z), this.p(x + w, y, z), a], shade(col, 0.1));
    this.poly([this.p(x, y, z), this.p(x, y + d, z), a], shade(col, 0.2));
    var l = [this.p(x, y + d, z), this.p(x + w, y + d, z), a], r = [this.p(x + w, y, z), this.p(x + w, y + d, z), a];
    this.poly(l, this.vgrad(l, shade(col, 0.08)));
    this.poly(r, this.vgrad(r, shade(col, -0.22)));
    if (rows !== 0) { rows = rows || Math.max(2, Math.round(h * 4.5)); this.rows(l[0], l[1], a, rows); this.rows(r[0], r[1], a, rows); this.line(l[1], a, 'rgba(255,255,255,.3)', 1); }
  };
  // 맞배지붕. 용마루가 x 방향. 기와 줄과 처마 테가 들어간다.
  PP.gable = function (x, y, z, w, d, h, col, wallCol) {
    var m = y + d / 2, i, j, n = Math.max(3, Math.round(d * 3)), cnt = Math.max(2, Math.round(w * 3));
    this.poly([this.p(x, y, z), this.p(x + w, y, z), this.p(x + w, m, z + h), this.p(x, m, z + h)], shade(col, 0.24));
    var f = [this.p(x, m, z + h), this.p(x + w, m, z + h), this.p(x + w, y + d, z), this.p(x, y + d, z)];
    this.poly(f, this.vgrad(f, shade(col, 0.06), 0.2));
    for (i = 1; i <= n; i++) {
      var t = i / n, t0 = (i - 1) / n;
      if (i < n) this.line(mix(f[3], f[0], t), mix(f[2], f[1], t), 'rgba(70,30,20,.28)', 0.8);
      for (j = 0; j < cnt; j++) { var u = (j + (i % 2 ? 0.5 : 0)) / cnt; if (u <= 0) continue; this.line(mix(mix(f[3], f[2], u), mix(f[0], f[1], u), t), mix(mix(f[3], f[2], u), mix(f[0], f[1], u), t0), 'rgba(70,30,20,.2)', 0.7); }
    }
    var g = [this.p(x + w, y, z), this.p(x + w, y + d, z), this.p(x + w, m, z + h)];
    this.poly(g, shade(wallCol || col, -0.2));
    var q = this.p(x + w, m, z + h * 0.36), c = this.c; c.beginPath(); c.ellipse(q[0], q[1], 3.2 * this.k, 3.8 * this.k, 0, 0, 6.2832); c.fillStyle = '#4a3a34'; c.fill(); c.strokeStyle = 'rgba(255,240,210,.7)'; c.lineWidth = this.k; c.stroke();
    this.line(f[0], f[1], shade(col, -0.34), 1.7); this.line(f[3], f[2], shade(col, -0.4), 1.5);
    this.line(g[1], g[2], shade(col, -0.12), 1.9); this.line(g[0], g[2], shade(col, 0.12), 1.6);
  };
  PP.shadow = function (w, h, inset) {
    var t = Math.min(0.62, h * 0.24), i = inset || 0.12, c = this.c;
    var pts = [this.p(i, i), this.p(i + t, i - t), this.p(w - i + t, i - t), this.p(w - i + t, w - i - t), this.p(w - i, w - i), this.p(i, w - i)];
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < 6; k++) c.lineTo(pts[k][0], pts[k][1]); c.closePath();
    c.fillStyle = 'rgba(18,48,24,.3)'; c.fill();
    this.tface(i - 0.07, i - 0.07, w - 2 * i + 0.14, w - 2 * i + 0.14, 0, 'rgba(18,48,24,.16)', true); // 발밑 그늘
  };
  PP.line = function (a, b, col, w) { var c = this.c; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = col; c.lineWidth = (w || 1.5) * this.k; c.lineCap = 'round'; c.stroke(); };
  PP.stick = function (a, b, col, w) { this.line(a, b, 'rgba(58,36,24,.75)', (w || 1.5) + 1); this.line(a, b, col, w); }; // 테두리 있는 막대

  // 빛 받은 공
  function ball(c, x, y, R, col, k, flat) {
    var g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.08, x, y, R * 1.05);
    g.addColorStop(0, shade(col, flat ? 0.3 : 0.55)); g.addColorStop(0.42, col); g.addColorStop(1, shade(col, -0.42));
    c.beginPath(); c.arc(x, y, R, 0, 6.2832); c.fillStyle = g; c.fill();
    c.strokeStyle = LINE; c.lineWidth = (k || 1) * OLW; c.stroke();
  }
  function egg(c, x, y, rx, ry, col, k) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx); ball(c, 0, 0, rx, col, k); c.restore();
  }

  // ---------- 건물 ----------
  // 단계 T: 0(처음) ~ 3(끝까지 올림). 올릴수록 지붕 색이 바뀌고 장식·금테가 붙는다.
  var ROOF = ['#d9603f', '#3f8ad9', '#8d58cc', '#1fa3a6'], BAN = ['#f2c94c', '#ffffff', '#ffd23f', '#ff5a7a'];
  var STONE = ['#eadfc6', '#e4e1da', '#e2d9f0', '#f7efd9'];
  var HEI = { hq: 4.4, tower: 3.5, bell: 3.5, rocket: 2.4, lab: 2.9, well: 2.1, flag: 1.9, lamp: 1.6, tree: 1.7, fstore: 2.3, barracks: 2.3, pinw: 1.8, mushH: 1.5 };

  function flagAt(P, x, y, z, col, s) { if (P.still) flag(P, P.p(x, y, z), col, s); else P.an.push({ k: 'flag', x: x, y: y, z: z, col: col, s: s || 1 }); }
  function smokeAt(P, x, y, z, col) { P.an.push({ k: 'smoke', x: x, y: y, z: z, col: col || '#f4f1ea' }); }
  function banner(P, s, uc, pl, zt, w, h, col) { // 벽에 건 걸개
    var pts = [P.fp(s, uc - w / 2, pl, zt), P.fp(s, uc + w / 2, pl, zt), P.fp(s, uc + w / 2, pl, zt - h), P.fp(s, uc, pl, zt - h + w * 0.4), P.fp(s, uc - w / 2, pl, zt - h)];
    P.poly(pts, P.vgrad(pts, col, 0.25));
    var q = P.fp(s, uc, pl, zt - h * 0.4); star(P.c, q[0], q[1], w * P.hw * 0.3, GOLD);
    P.line(P.fp(s, uc - w / 2 - 0.03, pl, zt), P.fp(s, uc + w / 2 + 0.03, pl, zt), '#6b4a2b', 1.3);
  }
  function shield(P, q, s, col) {
    var c = P.c; s *= P.k;
    c.beginPath(); c.moveTo(q[0] - s, q[1] - s); c.lineTo(q[0] + s, q[1] - s); c.lineTo(q[0] + s, q[1] + s * 0.2); c.quadraticCurveTo(q[0] + s * 0.8, q[1] + s * 1.1, q[0], q[1] + s * 1.4); c.quadraticCurveTo(q[0] - s * 0.8, q[1] + s * 1.1, q[0] - s, q[1] + s * 0.2); c.closePath();
    var g = c.createLinearGradient(q[0] - s, 0, q[0] + s, 0); g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.25)); c.fillStyle = g; c.fill();
    c.strokeStyle = '#e0a91e'; c.lineWidth = P.k * 1.6; c.stroke(); star(c, q[0], q[1], s * 0.6, GOLD);
  }
  function fence(P, x0, y0, x1, y1, col, gold) {
    var n = Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 0.43), i;
    P.line(P.p(x0, y0, 0.33), P.p(x1, y1, 0.33), shade(col, -0.25), 1.6); P.line(P.p(x0, y0, 0.22), P.p(x1, y1, 0.22), shade(col, -0.25), 1.6);
    for (i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; P.stick(P.p(x, y, 0.1), P.p(x, y, 0.42), col, 2); if (gold) P.ball(x, y, 0.46, 0.035, GOLD, true); }
  }
  function leafy(P, x, y, z, s, leaf, fr) { // 둥글둥글 나무
    var c = P.c;
    P.cyl(x, y, z, 0.075 * s, 0.42 * s, '#7c4f2c');
    P.ball(x - 0.13 * s, y + 0.02 * s, z + 0.6 * s, 0.24 * s, shade(leaf, -0.1)); P.ball(x + 0.13 * s, y - 0.04 * s, z + 0.64 * s, 0.24 * s, shade(leaf, -0.04));
    P.ball(x, y + 0.05 * s, z + 0.82 * s, 0.27 * s, leaf);
    var q = P.p(x, y + 0.05 * s, z + 0.82 * s), R = 0.27 * s * P.hw * 1.25;
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = P.k * 1.2; c.lineCap = 'round';
    c.beginPath(); c.arc(q[0], q[1], R * 0.68, 3.5, 4.5); c.stroke(); c.beginPath(); c.arc(q[0] + R * 0.5, q[1] + R * 0.9, R * 0.5, 3.6, 4.4); c.stroke();
    if (fr) [[-0.18, 0.05, 0.58], [0.13, 0.1, 0.72], [0.0, 0.17, 0.55], [0.17, -0.02, 0.86], [-0.08, 0.14, 0.9]].forEach(function (f) { P.ball(x + f[0] * s, y + f[1] * s, z + f[2] * s, 0.06 * s, fr); });
  }
  function tur(P, x, y, st, rf, T, h) { // 성 모서리 둥근 탑
    P.cyl(x, y, 0.14, 0.3, h, st); P.cylBands(x, y, 0.14, 0.3, h, 4);
    P.slit(x, y, 0.14 + h * 0.5, 0.3, -0.35, 2.3, 4.6);
    P.cyl(x, y, 0.14 + h, 0.36, 0.13, T >= 3 ? GOLD : shade(st, -0.05));
    P.cone(x, y, 0.27 + h, 0.42, 0.66, rf, 3);
    if (T >= 2) P.ball(x, y, 0.96 + h, 0.05, GOLD, true);
  }
  function tent(P, x, y, w, h, col) {
    P.pyr(x, y, 0, w, w, h, col, 0);
    var a = P.p(x + w / 2, y + w / 2, h), b0 = P.p(x, y + w, 0), b1 = P.p(x + w, y + w, 0), b2 = P.p(x + w, y, 0);
    [0.2, 0.8].forEach(function (u) { P.line(mix(b0, b1, u), a, 'rgba(255,255,255,.4)', 1.7); P.line(mix(b2, b1, 1 - u), a, 'rgba(255,255,255,.22)', 1.7); });
    P.poly([P.p(x + w * 0.33, y + w, 0), P.p(x + w * 0.67, y + w, 0), P.p(x + w * 0.5, y + w * 0.82, h * 0.52)], '#4a3424');
    P.line(P.p(x + w * 0.5, y + w, 0), P.p(x + w * 0.5, y + w * 0.82, h * 0.52), 'rgba(255,255,255,.5)', 1);
    P.line(a, [a[0], a[1] - 6 * P.k], '#6b4a2b', 1.3);
    P.poly([[a[0], a[1] - 6 * P.k], [a[0] + 6 * P.k, a[1] - 4 * P.k], [a[0], a[1] - 2 * P.k]], GOLD);
  }
  function water(P, cx, cy, z, r, col) { // 고인 물 + 잔물결
    var c = P.c, q = P.p(cx, cy, z), rx = r * 1.414 * P.hw, ry = r * 1.414 * P.hh;
    var g = c.createRadialGradient(q[0] - rx * 0.3, q[1] - ry * 0.3, 1, q[0], q[1], rx); g.addColorStop(0, shade(col, 0.4)); g.addColorStop(1, shade(col, -0.12));
    c.beginPath(); c.ellipse(q[0], q[1], rx, ry, 0, 0, 6.2832); c.fillStyle = g; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.9; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = P.k;
    c.beginPath(); c.ellipse(q[0], q[1], rx * 0.62, ry * 0.62, 0, 3.4, 4.9); c.stroke(); c.beginPath(); c.ellipse(q[0], q[1], rx * 0.8, ry * 0.8, 0, 0.3, 1.3); c.stroke();
  }

  var DRAW = {
    hq: function (P, T) {
      var st = STONE[T], rf = ROOF[T], th = 1.36 + T * 0.1, kh = 0.78 + T * 0.14, tr = T >= 3 ? GOLD : shade(st, -0.2), i, z;
      P.shadow(3, 2.9, 0.12);
      P.box(0.08, 0.08, 0, 2.84, 2.84, 0.14, '#b7b0a0');
      if (T >= 3) { P.line(P.p(0.08, 2.92, 0.14), P.p(2.92, 2.92, 0.14), GOLD, 1.4); P.line(P.p(2.92, 0.08, 0.14), P.p(2.92, 2.92, 0.14), '#e0a91e', 1.4); }
      tur(P, 0.5, 0.5, st, rf, T, th);
      P.box(0.5, 0.5, 0.14, 2.0, 2.0, 1.05, st);
      P.bricks('l', 0.8, 2.25, 2.5, 0.2, 1.15, 11, 10); P.bricks('r', 0.8, 2.25, 2.5, 0.2, 1.15, 12, 10);
      P.box(1.12, 2.5, 0.14, 0.76, 0.2, 0.06, '#d2cbbb');
      P.door('l', 1.5, 2.5, 0.14, 0.6, 0.76, '#7b4a2b', { frame: tr, bars: 1 });
      if (T >= 1) { banner(P, 'l', 0.98, 2.5, 1.04, 0.24, 0.5, rf); banner(P, 'l', 2.02, 2.5, 1.04, 0.24, 0.5, rf); }
      P.win('r', 1.08, 2.5, 0.7, 0.26, 0.42, { arch: 1 }); P.win('r', 1.92, 2.5, 0.7, 0.26, 0.42, { arch: 1 });
      if (T >= 2) shield(P, P.fp('r', 1.5, 2.5, 0.72), 6, rf);
      // 가운데 높은 집
      z = 1.19;
      P.box(0.95, 0.95, z, 1.1, 1.1, kh, shade(st, 0.06));
      P.bricks('l', 1.0, 2.0, 2.05, z + 0.05, z + kh, 13, 4); P.bricks('r', 1.0, 2.0, 2.05, z + 0.05, z + kh, 14, 4);
      P.win('l', 1.5, 2.05, z + kh * 0.55, 0.26, 0.36, { arch: 1 }); P.win('r', 1.5, 2.05, z + kh * 0.55, 0.26, 0.36, { arch: 1 });
      P.box(0.86, 0.86, z + kh, 1.28, 1.28, 0.08, T >= 2 ? tr : shade(st, -0.1));
      P.pyr(0.78, 0.78, z + kh + 0.08, 1.44, 1.44, 0.92, rf);
      P.line(P.p(1.5, 1.5, z + kh + 0.98), P.p(1.5, 1.5, z + kh + 1.52), '#6b4a2b', 1.5);
      if (T >= 2) P.ball(1.5, 1.5, z + kh + 1.03, 0.08, GOLD);
      flagAt(P, 1.5, 1.5, z + kh + 1.52, BAN[T], 1.3);
      for (i = 0; i < 4; i++) { P.box(0.5 + i * 0.55, 2.3, 1.19, 0.3, 0.2, 0.16, st); P.box(2.3, 0.5 + i * 0.55, 1.19, 0.2, 0.3, 0.16, st); }
      tur(P, 0.5, 2.5, st, rf, T, th); tur(P, 2.5, 0.5, st, rf, T, th);
      tur(P, 2.5, 2.5, st, rf, T, th);
      if (T >= 1) { P.ball(0.95, 2.78, 0.22, 0.1, '#4fa646'); P.ball(2.05, 2.78, 0.22, 0.1, '#4fa646'); }
    },
    farm: function (P, T) {
      var fr = T >= 3 ? GOLD : '#e8443a', fc = T >= 2 ? '#f4efe4' : '#b98550', i;
      P.shadow(2, 0.5);
      P.box(0.1, 0.1, 0, 1.8, 1.8, 0.1, '#8f5f38', { top: '#b98452' });
      for (i = 0; i < 5; i++) { var yy = 0.3 + i * 0.36; P.line(P.p(0.2, yy, 0.1), P.p(1.8, yy, 0.1), 'rgba(90,55,25,.42)', 1.7); P.line(P.p(0.2, yy - 0.08, 0.1), P.p(1.8, yy - 0.08, 0.1), 'rgba(255,225,170,.28)', 1); }
      fence(P, 0.16, 0.16, 1.84, 0.16, fc, T >= 3); fence(P, 0.16, 0.16, 0.16, 1.84, fc, T >= 3);
      var tr = [[0.58, 0.58], [1.38, 0.62], [0.62, 1.34]]; if (T >= 1) tr.push([1.32, 1.28]);
      tr.forEach(function (q, j) { leafy(P, q[0], q[1], 0.1, 1.08 + (T >= 2 ? 0.08 : 0), j % 2 ? '#58b04a' : '#67bf55', fr); });
      for (i = 0; i < 4; i++) { var s = P.p(0.95 + (i % 2) * 0.1, 0.4 + i * 0.36, 0.1); P.line(s, [s[0] - 3 * P.k, s[1] - 5 * P.k], '#4fa646', 1.2); P.line(s, [s[0] + 3 * P.k, s[1] - 5 * P.k], '#67bf55', 1.2); }
      if (T < 1) { P.cyl(1.42, 1.44, 0.1, 0.17, 0.2, '#d9a658', '#8a5a2b'); P.ball(1.38, 1.42, 0.36, 0.08, fr); P.ball(1.48, 1.48, 0.36, 0.08, fr); }
      if (T >= 2) { // 허수아비
        P.stick(P.p(1.72, 1.72, 0.1), P.p(1.72, 1.72, 0.7), WOOD, 1.6); P.stick(P.p(1.56, 1.72, 0.52), P.p(1.88, 1.72, 0.52), WOOD, 1.4);
        P.ball(1.72, 1.72, 0.78, 0.1, '#f0d9a0'); P.cone(1.72, 1.72, 0.84, 0.15, 0.16, '#c98a3a');
      }
    },
    well: function (P, T) {
      var st = ['#aab3c0', '#b9bec9', '#c5b6de', '#e9dfc4'][T];
      P.shadow(2, 1.3);
      P.cyl(1, 1, 0, 0.8, 0.08, '#b8b3a6');
      P.box(0.47, 0.94, 0.08, 0.11, 0.11, 1.1, WOOD);
      P.cyl(1, 1, 0.08, 0.54, 0.36, st, shade(st, -0.14)); P.cylBands(1, 1, 0.08, 0.54, 0.36, 3);
      water(P, 1, 1, 0.42, 0.42, '#4db4f0');
      if (T >= 3) { var q = P.p(1, 1, 0.44), c = P.c; c.beginPath(); c.ellipse(q[0], q[1], 0.54 * 1.414 * P.hw, 0.54 * 1.414 * P.hh, 0, 0, 6.2832); c.strokeStyle = GOLD; c.lineWidth = P.k * 1.6; c.stroke(); }
      P.box(1.42, 0.94, 0.08, 0.11, 0.11, 1.1, WOOD);
      P.stick(P.p(0.53, 1, 1.0), P.p(1.47, 1, 1.0), '#6b4429', 1.8);
      P.line(P.p(1, 1, 1.0), P.p(1, 1, 0.72), '#efe4c8', 0.9); P.cyl(1, 1, 0.58, 0.1, 0.14, '#b98550', '#4db4f0');
      P.gable(0.26, 0.5, 1.16, 1.48, 1.0, 0.46, ROOF[T], '#e7d3a8');
      drop(P, P.p(1, 1, 1.86), 6.5 + T);
      P.ball(0.34, 1.62, 0.07, 0.05, '#ff7fa8'); P.ball(0.48, 1.72, 0.07, 0.05, '#fff'); P.ball(1.7, 1.5, 0.07, 0.05, GOLD);
    },
    fstore: function (P, T) {
      var wl = ['#cf5a40', '#d9713f', '#c94a6a', '#b8433f'][T], rf = ['#f1e4c3', '#e9eef5', '#ffe08a', '#fff3c4'][T];
      P.shadow(2, 1.5);
      if (T >= 2) { P.cyl(0.46, 0.44, 0, 0.26, 1.3, '#ddd6c6'); P.cylBands(0.46, 0.44, 0, 0.26, 1.3, 5); P.cone(0.46, 0.44, 1.3, 0.3, 0.34, ROOF[T], 2); }
      P.box(0.16, 0.22, 0, 1.68, 1.56, 0.08, '#a8a297');
      P.box(0.22, 0.28, 0.08, 1.56, 1.44, 0.8, wl);
      P.planks('l', 0.22, 1.78, 1.72, 0.08, 0.88, 9); P.planks('r', 0.28, 1.72, 1.78, 0.08, 0.88, 8);
      P.fr('l', 0.64, 1.36, 1.72, 0.08, 0.72, '#f2e3bf'); P.fr('l', 0.7, 1.3, 1.72, 0.08, 0.66, '#8a5230');
      P.line(P.fp('l', 0.7, 1.72, 0.08), P.fp('l', 1.3, 1.72, 0.66), '#f2e3bf', 1.4); P.line(P.fp('l', 1.3, 1.72, 0.08), P.fp('l', 0.7, 1.72, 0.66), '#f2e3bf', 1.4);
      P.win('r', 1.0, 1.78, 0.5, 0.3, 0.28, { frame: '#f2e3bf' });
      P.gable(0.1, 0.16, 0.88, 1.8, 1.68, 0.64, rf, wl);
      if (T >= 3) { P.line(P.p(0.1, 1.84, 0.88), P.p(1.9, 1.84, 0.88), GOLD, 1.6); P.line(P.p(1.0, 1.0, 1.52), P.p(1.0, 1.0, 1.8), '#6b6f7a', 1.2); P.ball(1.0, 1.0, 1.82, 0.06, GOLD, true); }
      P.box(1.46, 1.74, 0, 0.3, 0.2, 0.24, '#d9a658'); P.planks('l', 1.46, 1.76, 1.94, 0, 0.24, 3);
      P.ball(1.54, 1.82, 0.32, 0.08, '#e8443a'); P.ball(1.66, 1.86, 0.31, 0.08, '#e8443a'); P.ball(1.6, 1.8, 0.4, 0.075, '#ff6b4a');
      if (T >= 1) { P.cyl(0.42, 1.86, 0, 0.12, 0.22, '#b98550', '#8a5a2b'); P.ball(0.42, 1.86, 0.27, 0.07, '#e8443a'); }
    },
    dstore: function (P, T) {
      var gl = ['#56b6ee', '#49a3ea', '#6f8cf0', '#4fc3e8'][T], mt = ['#b98550', '#c7ccd6', '#b9a7e8', GOLD][T], c = P.c, i;
      P.shadow(2, 1.4);
      P.cyl(1, 1, 0, 0.76, 0.1, '#b8b3a6');
      P.cyl(1, 1, 0.1, 0.62, 0.12, shade(mt, -0.12));
      P.cyl(1, 1, 0.22, 0.56, 0.5, gl, shade(gl, 0.2));
      P.cyl(1, 1, 0.34, 0.585, 0.1, mt);
      var b = P.p(1, 1, 0.39), rx = 0.585 * 1.414 * P.hw, ry = 0.585 * 1.414 * P.hh;
      for (i = 0; i < 5; i++) { var a = 0.5 + i * 0.54; c.beginPath(); c.arc(b[0] + Math.cos(a) * rx, b[1] + Math.sin(a) * ry, 1.4 * P.k, 0, 6.2832); c.fillStyle = shade(mt, -0.35); c.fill(); }
      P.ball(1, 1, 0.94, 0.6, gl);
      var q = P.p(1, 1, 0.94), R = 0.6 * P.hw * 1.25;
      c.save(); c.beginPath(); c.arc(q[0], q[1], R - P.k, 0, 6.2832); c.clip(); // 안에 찰랑이는 이슬
      c.beginPath(); c.moveTo(q[0] - R, q[1] + R * 0.1); c.quadraticCurveTo(q[0] - R * 0.5, q[1] - R * 0.1, q[0], q[1] + R * 0.08); c.quadraticCurveTo(q[0] + R * 0.5, q[1] + R * 0.26, q[0] + R, q[1] + R * 0.05); c.lineTo(q[0] + R, q[1] + R); c.lineTo(q[0] - R, q[1] + R); c.closePath();
      c.fillStyle = 'rgba(20,70,170,.24)'; c.fill(); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = P.k * 0.8;
      [[-0.2, 0.45, 2.2], [0.25, 0.55, 1.6], [0.05, 0.3, 1.3]].forEach(function (u) { c.beginPath(); c.arc(q[0] + u[0] * R, q[1] + u[1] * R, u[2] * P.k, 0, 6.2832); c.stroke(); });
      c.beginPath(); c.ellipse(q[0] - 9 * P.k, q[1] - 8 * P.k, 4 * P.k, 7 * P.k, 0.5, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
      P.cyl(1, 1, 1.5, 0.17, 0.09, mt); P.ball(1, 1, 1.66, 0.07, mt);
      if (T >= 3) { var s = P.p(1, 1, 1.86); star(c, s[0], s[1], 5 * P.k, GOLD); }
      if (T >= 1) { P.stick(P.p(1.5, 1.5, 0.3), P.p(1.72, 1.72, 0.3), '#8f99aa', 1.6); drop(P, P.p(1.74, 1.74, 0.12), 2.6); }
    },
    barracks: function (P, T) {
      var st = ['#d0b68c', '#c3c8d2', '#d8c9f0', '#efe6cf'][T], bn = ROOF[T], cp = T >= 3 ? GOLD : st, c = P.c;
      function cr(x, y) { P.box(x, y, 0.86, 0.3, 0.3, 0.2, st, { top: shade(cp, 0.2) }); }
      P.shadow(2, 1.3);
      P.box(0.14, 0.14, 0, 1.72, 1.72, 0.08, '#a8a297');
      P.box(0.2, 0.2, 0.08, 1.6, 1.6, 0.78, st);
      P.bricks('l', 0.25, 1.75, 1.8, 0.12, 0.84, 21, 8); P.bricks('r', 0.25, 1.75, 1.8, 0.12, 0.84, 22, 8);
      P.tface(0.34, 0.34, 1.32, 1.32, 0.86, shade(st, -0.14));
      P.door('l', 1.0, 1.8, 0.08, 0.5, 0.58, '#6b4429', { bars: 1 });
      shield(P, P.fp('r', 1.0, 1.8, 0.52), 7.5, bn);
      if (T >= 2) { [0.45, 1.55].forEach(function (u) { var q = P.fp('l', u, 1.8, 0.52); glow(c, q[0], q[1], 9 * P.k, 'rgba(255,190,80,.6)'); ball(c, q[0], q[1], 2.6 * P.k, '#ffcf5a', P.k, true); }); }
      cr(0.2, 0.2); cr(1.5, 0.2); cr(0.2, 1.5); cr(0.85, 0.2); cr(0.2, 0.85);
      P.line(P.p(1.0, 1.0, 0.86), P.p(1.0, 1.0, 1.82), '#6b4a2b', 1.5); flagAt(P, 1.0, 1.0, 1.82, bn, 1.15);
      cr(1.5, 0.85); cr(0.85, 1.5); cr(1.5, 1.5);
      // 훈련 허수아비와 과녁
      P.stick(P.p(0.42, 1.92, 0), P.p(0.42, 1.92, 0.46), WOOD, 1.6); P.stick(P.p(0.28, 1.92, 0.3), P.p(0.56, 1.92, 0.3), WOOD, 1.3); P.ball(0.42, 1.92, 0.54, 0.1, '#e7cf9a');
      if (T >= 1) { var q2 = P.p(1.93, 0.5, 0.3); ball(c, q2[0], q2[1], 6.5 * P.k, '#f4f1ea', P.k, true); ball(c, q2[0], q2[1], 4.2 * P.k, '#e8443a', P.k, true); ball(c, q2[0], q2[1], 1.8 * P.k, '#fff', P.k, true); }
    },
    camp: function (P, T) {
      var c = P.c, q = P.p(1.5, 1.5, 0.02), tc = ['#e98b3a', '#3f8ad9', '#8d58cc', '#1fa3a6'][T], r = V.rng(5), i;
      [[1.34, '#cdb57c'], [1.22, '#dcc68f'], [0.98, '#e8d5a2']].forEach(function (e, j) { c.beginPath(); c.ellipse(q[0], q[1], e[0] * 1.414 * P.hw, e[0] * 1.414 * P.hh, 0, 0, 6.2832); c.fillStyle = e[1]; c.fill(); if (!j) { c.strokeStyle = 'rgba(120,90,40,.45)'; c.lineWidth = P.k; c.stroke(); } });
      for (i = 0; i < 26; i++) { var a = r() * 6.28, d = r() * 1.15, s = P.p(1.5 + Math.cos(a) * d, 1.5 + Math.sin(a) * d); c.fillStyle = i % 2 ? 'rgba(150,115,60,.4)' : 'rgba(255,250,220,.5)'; c.fillRect(s[0], s[1], 2 * P.k, P.k); }
      tent(P, 0.22, 0.22, 1.1, 0.9, tc);
      if (T >= 1) tent(P, 1.9, 0.14, 0.88, 0.72, shade(tc, 0.2));
      if (T >= 2) tent(P, 0.14, 1.92, 0.8, 0.66, shade(tc, -0.12));
      P.box(1.0, 2.2, 0.02, 0.5, 0.15, 0.11, '#8a5a34', { top: '#c9955a' }); P.box(2.2, 1.1, 0.02, 0.15, 0.5, 0.11, '#8a5a34', { top: '#c9955a' });
      for (i = 0; i < 7; i++) { var th = i * 0.898; P.ball(1.6 + Math.cos(th) * 0.3, 1.6 + Math.sin(th) * 0.3, 0.05, 0.07, i % 2 ? '#9aa0aa' : '#b3b8c0'); }
      P.box(1.42, 1.56, 0.02, 0.36, 0.09, 0.08, '#7c4f2c'); P.box(1.56, 1.42, 0.02, 0.09, 0.36, 0.08, '#7c4f2c');
      if (T >= 3) { P.stick(P.p(2.5, 2.3, 0), P.p(2.5, 2.3, 1.1), '#7c4f2c', 1.6); flagAt(P, 2.5, 2.3, 1.1, BAN[3], 0.9); }
    },
    lab: function (P, T) {
      var w = ['#9b7fe0', '#6f9fe8', '#e07fc8', '#7fd6c8'][T], rf = ['#4d3b96', '#2f5aa8', '#7a2f8f', '#1f6f8f'][T], c = P.c;
      P.shadow(2, 2.0);
      P.cyl(1, 1, 0, 0.78, 0.1, '#b8b3a6');
      P.cyl(1, 1, 0.1, 0.56, 1.02, w); P.cylBands(1, 1, 0.1, 0.56, 1.02, 5, 'rgba(50,25,90,.18)');
      P.slit(1, 1, 0.1, 0.56, -0.42, 4.6, 10, '#5b351d');
      var q = P.p(1.5, 1.2, 0.76); glow(c, q[0], q[1], 13 * P.k, 'rgba(255,225,120,.55)'); ball(c, q[0], q[1], 6 * P.k, '#ffe98a', P.k, true);
      c.strokeStyle = 'rgba(90,55,35,.8)'; c.lineWidth = P.k; c.beginPath(); c.moveTo(q[0] - 6 * P.k, q[1]); c.lineTo(q[0] + 6 * P.k, q[1]); c.moveTo(q[0], q[1] - 6 * P.k); c.lineTo(q[0], q[1] + 6 * P.k); c.stroke();
      P.cyl(1, 1, 1.12, 0.61, 0.06, T >= 3 ? GOLD : shade(w, -0.25));
      P.cone(1, 1, 1.18, 0.76, 0.95, rf, 4);
      var r0 = P.p(1, 1, 1.5); star(c, r0[0] - 13 * P.k, r0[1] + 8 * P.k, 3 * P.k, '#ffe98a'); star(c, r0[0] + 9 * P.k, r0[1] + 2 * P.k, 2.4 * P.k, '#ffe98a'); if (T >= 2) star(c, r0[0] - 2 * P.k, r0[1] - 12 * P.k, 2.4 * P.k, '#ffe98a');
      P.cyl(0.62, 1.04, 1.36, 0.06, 0.36, '#6d6480'); smokeAt(P, 0.62, 1.04, 1.78, ['#e6d4ff', '#d4e6ff', '#ffd4f0', '#d4fff0'][T]);
      var s = P.p(1, 1, 2.32); glow(c, s[0], s[1], 14 * P.k, 'rgba(255,230,120,.6)'); star(c, s[0], s[1], 8 * P.k, GOLD);
      P.an.push({ k: 'tw', x: 1, y: 1, z: 2.32 });
      P.box(1.55, 1.62, 0, 0.3, 0.22, 0.08, '#dd5b4b'); P.box(1.57, 1.64, 0.08, 0.26, 0.2, 0.08, '#3f8ad9'); P.box(1.59, 1.65, 0.16, 0.22, 0.18, 0.07, '#f2c94c');
      if (T >= 1) { P.ball(0.42, 1.74, 0.12, 0.11, '#7de08a'); P.cyl(0.42, 1.74, 0.2, 0.04, 0.1, '#cfe9d4'); }
      if (T >= 2) { P.ball(0.66, 1.9, 0.1, 0.09, '#ff8fc4'); P.cyl(0.66, 1.9, 0.17, 0.035, 0.08, '#f4d9e6'); }
    },
    hut: function (P) {
      var bm = '#7a5236';
      P.shadow(2, 1.0, 0.32);
      P.box(0.4, 0.4, 0, 1.2, 1.2, 0.07, '#a8a297');
      P.box(0.45, 0.45, 0.07, 1.1, 1.1, 0.55, '#ecd7ae');
      [['l', 0.47], ['l', 1.53], ['r', 0.47], ['r', 1.53]].forEach(function (e) { P.line(P.fp(e[0], e[1], 1.55, 0.07), P.fp(e[0], e[1], 1.55, 0.62), bm, 1.5); });
      P.line(P.fp('r', 0.47, 1.55, 0.07), P.fp('r', 0.72, 1.55, 0.6), bm, 1.2); P.line(P.fp('r', 1.53, 1.55, 0.07), P.fp('r', 1.28, 1.55, 0.6), bm, 1.2);
      P.line(P.fp('l', 0.47, 1.55, 0.6), P.fp('l', 1.53, 1.55, 0.6), bm, 1.4);
      P.door('l', 0.82, 1.55, 0.07, 0.3, 0.44, '#7b4a2b', { frame: '#5b351d' });
      P.win('l', 1.27, 1.55, 0.38, 0.2, 0.2);
      P.win('r', 1.0, 1.55, 0.38, 0.3, 0.24);
      P.box(1.14, 1.55, 0.14, 0.26, 0.07, 0.06, '#8a5a34'); P.ball(1.2, 1.6, 0.24, 0.045, '#ff7fa8'); P.ball(1.32, 1.6, 0.24, 0.045, GOLD);
      P.box(0.64, 0.58, 0.62, 0.24, 0.24, 0.6, '#b9b3a3'); P.bricks('l', 0.64, 0.88, 0.82, 0.9, 1.2, 41, 3); P.tface(0.69, 0.63, 0.14, 0.14, 1.22, '#4a4038');
      smokeAt(P, 0.76, 0.7, 1.26);
      P.gable(0.3, 0.3, 0.62, 1.4, 1.4, 0.56, '#b9683f', '#ecd7ae');
      P.cyl(1.72, 0.62, 0, 0.07, 0.1, '#9c6b3f', '#e0b888'); P.cyl(1.72, 0.8, 0, 0.07, 0.1, '#8a5a34', '#e0b888'); P.cyl(1.72, 0.71, 0.1, 0.07, 0.1, '#9c6b3f', '#e0b888');
    },
    tower: function (P, T) {
      var st = ['#b9bec9', '#a9b6cc', '#c5b6de', '#e6dcc6'][T], h = 1.3 + T * 0.14, z = h + 0.36, cp = T >= 3 ? GOLD : st;
      function cr(x, y) { P.box(x, y, z, 0.26, 0.26, 0.18, st, { top: shade(cp, 0.2) }); }
      P.shadow(2, 2.2);
      P.box(0.4, 0.4, 0, 1.2, 1.2, 0.16, shade(st, -0.12));
      P.box(0.58, 0.58, 0.16, 0.84, 0.84, h, st);
      P.bricks('l', 0.6, 1.4, 1.42, 0.2, h + 0.1, 31, 8); P.bricks('r', 0.6, 1.4, 1.42, 0.2, h + 0.1, 32, 8);
      P.door('l', 1.0, 1.42, 0.16, 0.26, 0.46, '#5b351d');
      P.win('l', 1.0, 1.42, h - 0.12, 0.16, 0.28, { arch: 1 });
      P.win('r', 1.0, 1.42, 0.52, 0.13, 0.3, { arch: 1, dark: 1 });
      banner(P, 'r', 1.0, 1.42, h + 0.12, 0.32, 0.5, ROOF[T]);
      P.box(0.4, 0.4, h + 0.16, 1.2, 1.2, 0.2, T >= 1 ? shade(st, -0.06) : '#a5713f');
      if (T < 1) { P.planks('l', 0.4, 1.6, 1.6, h + 0.16, h + 0.36, 6); P.planks('r', 0.4, 1.6, 1.6, h + 0.16, h + 0.36, 6); }
      P.tface(0.55, 0.55, 0.9, 0.9, z, shade(st, -0.22));
      cr(0.4, 0.4); cr(1.34, 0.4); cr(0.4, 1.34);
      P.ball(0.92, 0.95, z + 0.1, 0.11, '#8f8f95'); P.ball(1.1, 1.0, z + 0.1, 0.11, '#a2a2a8'); P.ball(1.0, 1.1, z + 0.22, 0.11, '#9a9aa0');
      if (T >= 1) { cr(0.87, 1.34); cr(1.34, 0.87); }
      cr(1.34, 1.34);
      if (T >= 2) { // 지붕 얹은 망루
        [[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]].forEach(function (q) { P.stick(P.p(q[0], q[1], z + 0.18), P.p(q[0], q[1], z + 0.62), '#7a5236', 1.6); });
        P.pyr(0.34, 0.34, z + 0.6, 1.32, 1.32, 0.52, ROOF[T]);
        if (T >= 3) P.ball(1, 1, z + 1.16, 0.07, GOLD);
      }
    },
    cannon: function (P, T) {
      var c = P.c, body = ['#f08a2c', '#ee7a2a', '#e85f5f', '#f2a12c'][T], pl = ['#8d93a1', '#7f8fb0', '#9a86c8', '#a89a78'][T], i;
      P.shadow(2, 1.2);
      P.cyl(1, 1, 0, 0.72, 0.26, pl); P.cylBands(1, 1, 0, 0.72, 0.26, 2);
      if (T >= 3) { var e = P.p(1, 1, 0.26); c.beginPath(); c.ellipse(e[0], e[1], 0.72 * 1.414 * P.hw, 0.72 * 1.414 * P.hh, 0, 0, 6.2832); c.strokeStyle = GOLD; c.lineWidth = P.k * 1.6; c.stroke(); }
      P.ball(1, 1, 0.78, 0.56, body);
      var q = P.p(1, 1, 0.78), R = 0.56 * P.hw * 1.25;
      c.strokeStyle = 'rgba(150,70,10,.45)'; c.lineWidth = P.k * 1.2;
      [-0.55, 0, 0.55].forEach(function (f) { c.beginPath(); c.ellipse(q[0] + f * R * 0.7, q[1], R * (0.5 - Math.abs(f) * 0.3), R * 0.98, 0, 0, 6.2832); c.stroke(); });
      c.beginPath(); c.ellipse(q[0] - R * 0.5, q[1] - R * 0.45, R * 0.16, R * 0.28, 0.6, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
      c.beginPath(); c.ellipse(q[0] - R * 0.42, q[1] + R * 0.3, R * 0.36, R * 0.3, -0.4, 0, 6.2832); c.fillStyle = '#2a1c18'; c.fill(); c.strokeStyle = T >= 3 ? '#e0a91e' : '#6b6f7a'; c.lineWidth = P.k * 3.2; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = P.k; c.beginPath(); c.ellipse(q[0] - R * 0.42, q[1] + R * 0.3, R * 0.42, R * 0.36, -0.4, 3.3, 4.6); c.stroke();
      P.cyl(1, 1, 1.3, 0.07, 0.14, '#4f9a3f');
      var s = P.p(1, 1, 1.44); c.strokeStyle = '#4f9a3f'; c.lineWidth = P.k * 1.4; c.beginPath(); c.moveTo(s[0], s[1]); c.quadraticCurveTo(s[0] + 9 * P.k, s[1] - 6 * P.k, s[0] + 12 * P.k, s[1] + 2 * P.k); c.stroke();
      c.beginPath(); c.ellipse(s[0] + 8 * P.k, s[1] + 3 * P.k, 5 * P.k, 2.6 * P.k, 0.5, 0, 6.2832); c.fillStyle = '#67bf55'; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.8; c.stroke();
      if (T >= 1) for (i = 0; i < 3; i++) P.ball(1.66 + (i === 2 ? 0.06 : i * 0.14), 1.62 + (i === 2 ? 0.06 : 0), 0.1 + (i === 2 ? 0.12 : 0), 0.09, '#f08a2c');
    },
    rocket: function (P, T) {
      var st = ['#8794b8', '#7f9fd0', '#a58ad8', '#c9b98a'][T];
      P.shadow(2, 1.8);
      P.box(0.5, 0.5, 0, 1.0, 1.0, 0.14, shade(st, -0.12));
      P.box(0.64, 0.64, 0.14, 0.72, 0.72, 0.8, st);
      P.bricks('l', 0.66, 1.34, 1.36, 0.2, 0.9, 51, 5); P.bricks('r', 0.66, 1.34, 1.36, 0.2, 0.9, 52, 5);
      P.door('l', 1.0, 1.36, 0.14, 0.22, 0.4, '#39445a');
      var q = P.fp('r', 1.0, 1.36, 0.56); star(P.c, q[0], q[1], 6 * P.k, T >= 3 ? GOLD : '#fff');
      P.box(0.46, 0.46, 0.94, 1.08, 1.08, 0.14, T >= 3 ? '#c9962a' : '#a9764a');
      P.planks('l', 0.46, 1.54, 1.54, 0.94, 1.08, 6); P.planks('r', 0.46, 1.54, 1.54, 0.94, 1.08, 6);
      [[0.72, 0.72, '#e8443a'], [1.25, 0.8, GOLD], [0.8, 1.25, '#3f8ad9'], [1.28, 1.28, '#e8443a']].slice(0, 3 + (T > 0 ? 1 : 0)).forEach(function (r) {
        P.cyl(r[0], r[1], 1.08, 0.1, 0.5, '#f4f1ea'); P.cyl(r[0], r[1], 1.2, 0.105, 0.1, r[2]); P.cyl(r[0], r[1], 1.4, 0.105, 0.06, r[2]); P.cone(r[0], r[1], 1.58, 0.14, 0.32, r[2]);
        if (T >= 2) { var s = P.p(r[0], r[1], 1.94); star(P.c, s[0], s[1], 2.6 * P.k, '#ffe14a'); }
      });
    },
    bell: function (P, T) {
      var st = ['#dcd3ea', '#cdd9ee', '#f0d9e6', '#f4ecd6'][T], rf = ['#5b4aa8', '#2f5aa8', '#a8324a', '#1f8f8f'][T], po = T >= 3 ? GOLD : st;
      P.shadow(2, 2.5);
      P.box(0.52, 0.52, 0, 0.96, 0.96, 0.14, shade(st, -0.14));
      P.box(0.66, 0.66, 0.14, 0.68, 0.68, 1.4, st);
      P.bricks('l', 0.68, 1.32, 1.34, 0.2, 1.5, 61, 7); P.bricks('r', 0.68, 1.32, 1.34, 0.2, 1.5, 62, 7);
      P.door('l', 1.0, 1.34, 0.14, 0.24, 0.44, '#5b351d');
      P.win('l', 1.0, 1.34, 1.08, 0.15, 0.3, { arch: 1 });
      var q = P.fp('r', 1.0, 1.34, 0.95); glow(P.c, q[0], q[1], 13 * P.k, 'rgba(255,235,120,.5)'); bolt(P.c, q, 10 * P.k);
      P.box(0.54, 0.54, 1.54, 0.92, 0.92, 0.1, T >= 2 ? shade(rf, 0.1) : shade(st, -0.08));
      P.box(0.58, 0.58, 1.64, 0.1, 0.1, 0.55, po);
      P.box(1.32, 0.58, 1.64, 0.1, 0.1, 0.55, po); P.box(0.58, 1.32, 1.64, 0.1, 0.1, 0.55, po);
      P.ball(1, 1, 1.92, 0.25, '#ffcf3a'); P.cyl(1, 1, 1.76, 0.2, 0.03, '#e0a91e'); P.ball(1, 1, 1.7, 0.07, '#b8862a');
      P.box(1.32, 1.32, 1.64, 0.1, 0.1, 0.55, po);
      P.pyr(0.44, 0.44, 2.19, 1.12, 1.12, 0.66, rf);
      P.line(P.p(1, 1, 2.84), P.p(1, 1, 3.14), '#8a8f9c', 1.3); P.ball(1, 1, 3.16, 0.06, GOLD);
    },
    fount: function (P, T) {
      var st = ['#bcc6d2', '#c9c2dc', '#e6d7b0', '#f2e6c4'][T], c = P.c, tp = T >= 3 ? GOLD : st;
      P.shadow(2, 0.9);
      P.cyl(1, 1, 0, 0.82, 0.26, st, shade(st, 0.1)); P.cylBands(1, 1, 0, 0.82, 0.26, 2);
      water(P, 1, 1, 0.26, 0.68, '#58bdf2');
      P.cyl(1, 1, 0.26, 0.14, 0.55, st);
      P.cyl(1, 1, 0.8, 0.37, 0.1, tp, '#58bdf2');
      P.cyl(1, 1, 0.9, 0.09, 0.2, st);
      P.ball(1, 1, 1.24, 0.19, '#7fd2f8');
      c.strokeStyle = 'rgba(200,240,255,.75)'; c.lineWidth = P.k * 1.2; c.lineCap = 'round';
      [-1, 1].forEach(function (d) { var a = P.p(1, 1, 1.2), b = P.p(1, 1, 0.9); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + d * 12 * P.k, a[1] - 4 * P.k, b[0] + d * 15 * P.k, b[1] + 2 * P.k); c.stroke(); });
      [[-0.3, 0.2], [0.32, 0.1], [0.05, 0.4]].forEach(function (d) { drop(P, P.p(1 + d[0], 1 + d[1], 0.75), 3.2); });
    },
    spring: function (P, T) {
      P.box(0.16, 0.16, 0, 0.68, 0.68, 0.06, '#8d93a1');
      for (var i = 0; i < 4; i++) P.cyl(0.5, 0.5, 0.07 + i * 0.055, 0.15, 0.02, i % 2 ? '#aab0bc' : '#d5d9e0');
      P.box(0.2, 0.2, 0.3, 0.6, 0.6, 0.07, T ? GOLD : '#ff7b54');
      var q = P.p(0.5, 0.5, 0.38); star(P.c, q[0], q[1], 5 * P.k, '#fff');
    },
    bomb: function (P, T) {
      var c = P.c, q = P.p(0.5, 0.5, 0.26), R = 0.3 * P.hw * 1.25;
      shadowBlob(c, P.p(0.56, 0.5, 0), 11 * P.k);
      P.ball(0.5, 0.5, 0.26, 0.3, T ? '#e85f5f' : '#f08a2c');
      c.strokeStyle = 'rgba(120,50,10,.35)'; c.lineWidth = P.k; [-0.5, 0.5].forEach(function (f) { c.beginPath(); c.ellipse(q[0] + f * R * 0.6, q[1], R * 0.3, R * 0.96, 0, 0, 6.2832); c.stroke(); });
      c.fillStyle = '#3a2418';
      c.beginPath(); c.moveTo(q[0] - R * 0.5, q[1] - R * 0.1); c.lineTo(q[0] - R * 0.15, q[1] - R * 0.1); c.lineTo(q[0] - R * 0.32, q[1] - R * 0.42); c.fill();
      c.beginPath(); c.moveTo(q[0] + R * 0.12, q[1] - R * 0.1); c.lineTo(q[0] + R * 0.48, q[1] - R * 0.1); c.lineTo(q[0] + R * 0.3, q[1] - R * 0.42); c.fill();
      c.beginPath(); c.arc(q[0], q[1] + R * 0.18, R * 0.42, 0.15, 2.99); c.fill();
      P.line(P.p(0.5, 0.5, 0.5), P.p(0.56, 0.5, 0.66), '#5b8a3a', 1.6);
      var s = P.p(0.56, 0.5, 0.68); star(c, s[0], s[1], 4 * P.k, '#ffe14a');
    },
    wall: function (P, T, v) {
      var col = ['#bd8a55', '#aab3c2', '#8f84e0', '#b3a6f0'][T], cap = ['#a5713f', '#8f99aa', '#6e62c8', GOLD][T];
      function tex(s, u0, u1, pl, z1) {
        if (T < 1) P.planks(s, u0, u1, pl, 0, z1, 3, 'rgba(70,35,20,.32)');
        else { P.line(P.fp(s, u0, pl, z1 * 0.5), P.fp(s, u1, pl, z1 * 0.5), 'rgba(40,40,70,.22)', 0.8); P.line(P.fp(s, (u0 + u1) / 2, pl, 0), P.fp(s, (u0 + u1) / 2, pl, z1 * 0.5), 'rgba(40,40,70,.22)', 0.8); P.fr(s, u0 + 0.04, u0 + 0.2, pl, z1 * 0.6, z1 * 0.85, 'rgba(255,255,255,.2)', true); }
      }
      P.shadow(1, 0.6, 0.25);
      P.box(0.25, 0.25, 0, 0.5, 0.5, 0.62, col); tex('l', 0.25, 0.75, 0.75, 0.62); tex('r', 0.25, 0.75, 0.75, 0.62);
      P.box(0.2, 0.2, 0.62, 0.6, 0.6, 0.1, cap);
      if (T < 1) P.pyr(0.27, 0.27, 0.72, 0.46, 0.46, 0.13, shade(cap, 0.12), 0);
      else if (T >= 2) P.ball(0.5, 0.5, 0.8, 0.1, T >= 3 ? '#ff8fb8' : '#9fe8ff');
      if (v & 1) { P.box(0.75, 0.33, 0, 0.5, 0.34, 0.48, shade(col, -0.05)); tex('l', 0.75, 1.25, 0.67, 0.48); if (T >= 3) P.line(P.p(0.75, 0.67, 0.48), P.p(1.25, 0.67, 0.48), GOLD, 1.2); }
      if (v & 2) { P.box(0.33, 0.75, 0, 0.34, 0.5, 0.48, shade(col, -0.05)); tex('r', 0.75, 1.25, 0.67, 0.48); if (T >= 3) P.line(P.p(0.67, 0.75, 0.48), P.p(0.67, 1.25, 0.48), '#e0a91e', 1.2); }
    },
    flower: function (P) {
      var c = P.c;
      P.box(0.12, 0.12, 0, 0.76, 0.76, 0.08, '#9c6b3f', { top: '#7fbf4d' });
      [[0.28, 0.28, '#ff7fa8'], [0.7, 0.3, GOLD], [0.32, 0.7, '#ffffff'], [0.74, 0.72, '#ff8f4a'], [0.5, 0.5, '#c58bff'], [0.52, 0.2, '#ff5a6e'], [0.2, 0.5, '#8fd3ff']].forEach(function (f) {
        var a = P.p(f[0], f[1], 0.08), b = P.p(f[0], f[1], 0.27), r = 2.3 * P.k, i;
        P.line(a, b, '#3f8f3a', 1.1);
        c.beginPath(); c.ellipse(a[0] + 3 * P.k, a[1] - 3 * P.k, 3 * P.k, 1.4 * P.k, -0.5, 0, 6.2832); c.fillStyle = '#4fa646'; c.fill();
        for (i = 0; i < 5; i++) { c.beginPath(); c.arc(b[0] + Math.cos(i * 1.257) * r, b[1] + Math.sin(i * 1.257) * r * 0.8, r * 0.8, 0, 6.2832); c.fillStyle = f[2]; c.fill(); c.strokeStyle = 'rgba(58,36,24,.35)'; c.lineWidth = P.k * 0.5; c.stroke(); }
        c.beginPath(); c.arc(b[0], b[1], r * 0.6, 0, 6.2832); c.fillStyle = f[2] === GOLD ? '#e0701e' : '#ffe14a'; c.fill();
      });
    },
    tree: function (P) {
      shadowBlob(P.c, P.p(0.66, 0.4, 0), 17 * P.k);
      if (TH.id === 'desert') { palm(P, 0.5, 0.5, 1.05); return; }
      if (TH.id === 'snow') { pine(P, 0.5, 0.5, 1.15, true); return; }
      leafy(P, 0.5, 0.5, 0, 1.25, TH.leaf, TH.id === 'blossom' ? '#ffffff' : TH.id === 'autumn' ? '#e8443a' : null);
      if (TH.id === 'autumn') { [[0.26, 0.7, '#e8603a'], [0.74, 0.62, '#f2c33a'], [0.6, 0.84, '#f08a2c']].forEach(function (f) { fallen(P, f[0], f[1], f[2]); }); }
      else { P.ball(0.3, 0.66, 0.05, 0.04, '#ff7fa8'); P.ball(0.7, 0.72, 0.05, 0.04, '#fff'); }
    },
    lamp: function (P) {
      shadowBlob(P.c, P.p(0.56, 0.46, 0), 7 * P.k);
      P.cyl(0.5, 0.5, 0, 0.11, 0.07, '#4a5060'); P.cyl(0.5, 0.5, 0.07, 0.06, 0.06, '#5a6070'); P.cyl(0.5, 0.5, 0.13, 0.035, 0.78, '#5a6070');
      P.cyl(0.5, 0.5, 0.9, 0.09, 0.03, '#4a5060');
      var q = P.p(0.5, 0.5, 1.03); glow(P.c, q[0], q[1], 16 * P.k, 'rgba(255,235,140,.55)');
      P.ball(0.5, 0.5, 1.03, 0.12, '#ffe98a'); P.cone(0.5, 0.5, 1.11, 0.15, 0.13, '#4a5060'); P.ball(0.5, 0.5, 1.26, 0.03, GOLD, true);
    },
    flag: function (P) {
      shadowBlob(P.c, P.p(0.56, 0.46, 0), 7 * P.k);
      P.cyl(0.5, 0.5, 0, 0.14, 0.06, '#a8a297'); P.cyl(0.5, 0.5, 0.06, 0.09, 0.06, '#c9c3b3');
      P.stick(P.p(0.5, 0.5, 0.12), P.p(0.5, 0.5, 1.5), '#7c4f2c', 1.7);
      flagAt(P, 0.5, 0.5, 1.5, '#e8443a', 1.7); P.ball(0.5, 0.5, 1.53, 0.05, GOLD);
    },
    statue: function (P) {
      P.shadow(1, 0.7, 0.2);
      P.box(0.18, 0.18, 0, 0.64, 0.64, 0.1, '#bdb7aa'); P.box(0.24, 0.24, 0.1, 0.52, 0.52, 0.22, '#d6d0c4');
      P.fr('l', 0.36, 0.64, 0.76, 0.16, 0.26, GOLD);
      P.ball(0.5, 0.5, 0.58, 0.26, '#ffcf3a'); P.cyl(0.5, 0.5, 0.68, 0.2, 0.08, '#c9962a'); P.cylBands(0.5, 0.5, 0.68, 0.2, 0.08, 1, 'rgba(90,60,0,.4)'); P.cyl(0.5, 0.5, 0.8, 0.035, 0.08, '#8a6a1a');
      var q = P.p(0.38, 0.5, 0.88); star(P.c, q[0] - 4 * P.k, q[1], 3.5 * P.k, '#fff'); P.an.push({ k: 'tw', x: 0.5, y: 0.5, z: 0.62 });
    },
    rockO: function (P) {
      var c = P.c;
      shadowBlob(c, P.p(0.62, 0.45, 0), 15 * P.k);
      function rock(x, y, s, col) { // 각진 바위
        var q = P.p(x, y, 0), k = P.k * s, pts = [[-11, 0], [-9, -9], [-3, -15], [5, -13], [11, -6], [12, 1], [4, 5], [-6, 4]].map(function (e) { return [q[0] + e[0] * k, q[1] + e[1] * k]; });
        P.poly(pts, shade(col, -0.2));
        P.poly([pts[1], pts[2], pts[3], [q[0] + 2 * k, q[1] - 6 * k], [q[0] - 5 * k, q[1] - 4 * k]], shade(col, 0.2), true);
        P.poly([pts[0], pts[1], [q[0] - 5 * k, q[1] - 4 * k], pts[7]], col, true);
        P.line(pts[3], [q[0] + 2 * k, q[1] - 6 * k], 'rgba(50,40,40,.3)', 0.8); P.line([q[0] + 2 * k, q[1] - 6 * k], pts[6], 'rgba(50,40,40,.3)', 0.8);
      }
      var rc = TH.id === 'desert' ? ['#d9a066', '#c98f5a'] : TH.id === 'autumn' ? ['#a49a90', '#958b80'] : TH.id === 'snow' ? ['#a3acbb', '#949eae'] : ['#9aa0a8', '#8b9199'];
      rock(0.4, 0.5, 1.15, rc[0]); rock(0.72, 0.68, 0.7, rc[1]);
      var m = P.p(0.36, 0.44, 0.34), mc = TH.id === 'snow' ? 'rgba(255,255,255,.95)' : TH.id === 'desert' ? 'rgba(255,230,180,.6)' : TH.id === 'autumn' ? 'rgba(240,140,50,.8)' : 'rgba(100,180,80,.75)';
      c.beginPath(); c.ellipse(m[0], m[1], (TH.id === 'snow' ? 9 : 6) * P.k, (TH.id === 'snow' ? 4 : 2.6) * P.k, -0.3, 0, 6.2832); c.fillStyle = mc; c.fill();
      if (TH.id === 'snow') { var m2 = P.p(0.74, 0.66, 0.24); c.beginPath(); c.ellipse(m2[0], m2[1], 5 * P.k, 2.2 * P.k, -0.2, 0, 6.2832); c.fill(); }
      P.ball(0.5, 0.82, 0.05, 0.06, shade(rc[0], 0.1));
    },
    bushO: function (P) {
      shadowBlob(P.c, P.p(0.6, 0.45, 0), 15 * P.k);
      if (TH.id === 'desert') { barrel(P, 0.42, 0.5, 1); barrel(P, 0.7, 0.7, 0.7); return; }
      var bc = TH.id === 'autumn' ? ['#d9622e', '#e07a30', '#ef9a3a', '#f2b03f'] : TH.id === 'blossom' ? ['#4f9e48', '#58a650', '#ff9cc4', '#66b85c'] : TH.id === 'snow' ? ['#2f7a52', '#35845a', '#3d8f62', '#46996a'] : ['#3f8f3a', '#479a41', '#4fa646', '#5cb052'];
      P.ball(0.36, 0.45, 0.2, 0.27, bc[0]); P.ball(0.66, 0.5, 0.2, 0.27, bc[1]); P.ball(0.5, 0.42, 0.36, 0.22, bc[2]); P.ball(0.5, 0.66, 0.24, 0.25, bc[3]);
      if (TH.id === 'snow') { P.ball(0.42, 0.42, 0.5, 0.14, '#ffffff'); P.ball(0.62, 0.48, 0.44, 0.12, '#f4f8ff'); P.ball(0.5, 0.62, 0.42, 0.12, '#ffffff'); }
      var be = TH.id === 'autumn' ? '#ffe14a' : TH.id === 'blossom' ? '#ffffff' : '#ff5a7a';
      [[0.42, 0.64, 0.3], [0.68, 0.6, 0.32], [0.54, 0.74, 0.2], [0.34, 0.52, 0.36]].forEach(function (b) { P.ball(b[0], b[1], b[2], 0.05, be); });
    },
    // ---- 새 꾸미기 ----
    snowman: function (P) {
      var c = P.c, q;
      shadowBlob(c, P.p(0.6, 0.45, 0), 13 * P.k);
      P.stick(P.p(0.42, 0.56, 0.34), P.p(0.2, 0.76, 0.56), '#7c4f2c', 1.2); P.stick(P.p(0.58, 0.44, 0.34), P.p(0.8, 0.26, 0.58), '#7c4f2c', 1.2);
      P.ball(0.5, 0.5, 0.2, 0.22, '#ffffff');
      [0.28, 0.16].forEach(function (z) { P.ball(0.58, 0.58, z, 0.025, '#2a2230', true); });
      P.cyl(0.5, 0.5, 0.36, 0.13, 0.06, '#e8443a'); // 목도리
      P.poly([P.p(0.56, 0.62, 0.4), P.p(0.6, 0.7, 0.38), P.p(0.6, 0.72, 0.2), P.p(0.56, 0.64, 0.24)], '#d9382e');
      P.ball(0.5, 0.5, 0.56, 0.16, '#ffffff');
      q = P.p(0.5, 0.5, 0.56);
      c.fillStyle = '#2a2230'; [[-3.6, -1.5], [3, -1.5]].forEach(function (e) { c.beginPath(); c.arc(q[0] + e[0] * P.k, q[1] + e[1] * P.k, 1.3 * P.k, 0, 6.2832); c.fill(); });
      c.beginPath(); c.moveTo(q[0] - 0.6 * P.k, q[1] + 0.8 * P.k); c.lineTo(q[0] + 7 * P.k, q[1] + 2.4 * P.k); c.lineTo(q[0] - 0.2 * P.k, q[1] + 2.8 * P.k); c.closePath(); c.fillStyle = '#f08a2c'; c.fill();
      c.beginPath(); c.arc(q[0], q[1] + 2.6 * P.k, 4 * P.k, 0.5, 2.6); c.strokeStyle = '#2a2230'; c.lineWidth = P.k * 0.9; c.stroke();
      c.beginPath(); c.arc(q[0] - 6 * P.k, q[1] + 2 * P.k, 1.8 * P.k, 0, 6.2832); c.arc(q[0] + 6 * P.k, q[1] + 2 * P.k, 1.8 * P.k, 0, 6.2832); c.fillStyle = 'rgba(255,140,160,.5)'; c.fill();
      P.cyl(0.5, 0.5, 0.71, 0.16, 0.03, '#3a3448'); P.cyl(0.5, 0.5, 0.73, 0.1, 0.17, '#3a3448'); P.cyl(0.5, 0.5, 0.76, 0.105, 0.035, '#e8443a');
    },
    pinw: function (P) {
      shadowBlob(P.c, P.p(0.56, 0.46, 0), 7 * P.k);
      P.cyl(0.5, 0.5, 0, 0.1, 0.05, '#8a5a34');
      P.stick(P.p(0.5, 0.5, 0.05), P.p(0.5, 0.5, 1.2), '#f4ead6', 1.5);
      if (P.still) pinBlades(P.c, P.p(0.5, 0.5, 1.2), 13 * P.k, 0.4); else P.an.push({ k: 'spin', x: 0.5, y: 0.5, z: 1.2 });
    },
    mushH: function (P) {
      var c = P.c;
      shadowBlob(c, P.p(0.62, 0.45, 0), 16 * P.k);
      P.cyl(0.5, 0.5, 0, 0.27, 0.5, '#f4ead6');
      P.slit(0.5, 0.5, 0.0, 0.27, -0.3, 3.4, 7.5, '#a5713f');
      P.slit(0.5, 0.5, 0.22, 0.27, 0.5, 2.2, 4);
      var q = P.p(0.5, 0.5, 0.5), rx = 0.46 * 1.414 * P.hw, ry = 0.46 * 1.414 * P.hh;
      c.beginPath(); c.ellipse(q[0], q[1], rx, ry, 0, 0, Math.PI); c.ellipse(q[0], q[1] - 0.05 * P.zh, rx, rx * 0.95, 0, Math.PI, 0); c.closePath();
      var g = c.createRadialGradient(q[0] - rx * 0.35, q[1] - rx * 0.6, 2, q[0], q[1] - rx * 0.2, rx * 1.2); g.addColorStop(0, '#ff8a7a'); g.addColorStop(0.5, '#e8443a'); g.addColorStop(1, '#a8241c');
      c.fillStyle = g; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.9; c.stroke();
      [[-0.5, -0.45, 4.5], [0.35, -0.7, 3.6], [0.1, -0.2, 3], [-0.15, -0.85, 2.6], [0.62, -0.25, 2.6]].forEach(function (d) { c.beginPath(); c.ellipse(q[0] + d[0] * rx, q[1] + d[1] * rx, d[2] * P.k, d[2] * 0.8 * P.k, 0, 0, 6.2832); c.fillStyle = '#fff'; c.fill(); });
      P.box(0.66, 0.3, 0.72, 0.1, 0.1, 0.22, '#b9a58c'); smokeAt(P, 0.71, 0.35, 1.0);
    }
  };
  // ---- 테마 나무·선인장 ----
  function fallen(P, x, y, col) { var q = P.p(x, y, 0.01), c = P.c; c.beginPath(); c.ellipse(q[0], q[1], 3 * P.k, 1.6 * P.k, 0.6, 0, 6.2832); c.fillStyle = col; c.fill(); }
  function pine(P, x, y, s, snow) {
    P.cyl(x, y, 0, 0.07 * s, 0.24 * s, '#7c4f2c');
    [[0.16, 0.36, 0.44], [0.42, 0.29, 0.38], [0.66, 0.21, 0.34]].forEach(function (L, i) {
      var z = L[0] * s, r = L[1] * s, h = L[2] * s;
      P.cone(x, y, z, r, h, shade('#2f8a57', i * 0.07), 0);
      if (snow) { P.cone(x, y, z + h * 0.5, r * 0.5, h * 0.5, '#ffffff', 0); var q = P.p(x, y, z), c = P.c; c.beginPath(); c.ellipse(q[0], q[1] + 1 * P.k, r * 1.414 * P.hw * 0.9, r * 1.414 * P.hh * 0.55, 0, 0.15, Math.PI - 0.15); c.strokeStyle = '#ffffff'; c.lineWidth = 2.4 * P.k; c.stroke(); }
    });
    if (snow) P.ball(x, y, 1.03 * s, 0.05, '#ffffff', true); else P.ball(x, y, 1.02 * s, 0.05, GOLD, true);
  }
  function palm(P, x, y, s) {
    var c = P.c, k = P.k, i, top;
    for (i = 0; i < 6; i++) P.cyl(x + i * 0.025 * s, y - i * 0.025 * s, i * 0.19 * s, (0.085 - i * 0.006) * s, 0.2 * s, i % 2 ? '#a8743e' : '#c08a52', i % 2 ? '#c99a60' : '#d8aa70');
    top = P.p(x + 0.15 * s, y - 0.15 * s, 1.18 * s);
    [0.6, 1.1, 1.6, 2.2, 2.75, 3.3, 3.85].forEach(function (a, j) { // 잎
      var L = (24 + (j % 2) * 5) * k * s, ex = top[0] + Math.cos(a + Math.PI) * L, ey = top[1] + Math.sin(a + Math.PI) * L * 0.5 + 10 * k * s;
      var mx = top[0] + Math.cos(a + Math.PI) * L * 0.55, my = top[1] + Math.sin(a + Math.PI) * L * 0.28 - 7 * k * s;
      c.beginPath(); c.moveTo(top[0], top[1]); c.quadraticCurveTo(mx - 5 * k, my - 4 * k, ex, ey); c.quadraticCurveTo(mx + 5 * k, my + 5 * k, top[0], top[1]);
      c.fillStyle = j % 2 ? '#3f9a40' : '#55b34a'; c.fill(); c.strokeStyle = LINE; c.lineWidth = k * 0.8; c.stroke();
      c.beginPath(); c.moveTo(top[0], top[1]); c.quadraticCurveTo(mx, my, ex, ey); c.strokeStyle = 'rgba(220,255,180,.55)'; c.lineWidth = k * 0.8; c.stroke();
    });
    [[-3, 4], [3, 5], [0, 8]].forEach(function (d) { ball(c, top[0] + d[0] * k, top[1] + d[1] * k, 3.4 * k, '#7a4f2c', k); });
  }
  function cactus(P, x, y, s) {
    var g = '#5cae4a', c = P.c;
    P.cyl(x, y, 0, 0.12 * s, 0.85 * s, g); P.ball(x, y, 0.85 * s, 0.085 * s, shade(g, 0.05));
    P.ball(x - 0.13 * s, y + 0.06 * s, 0.36 * s, 0.07 * s, g); P.cyl(x - 0.2 * s, y + 0.08 * s, 0.36 * s, 0.065 * s, 0.26 * s, g); P.ball(x - 0.2 * s, y + 0.08 * s, 0.62 * s, 0.045 * s, g);
    P.ball(x + 0.12 * s, y - 0.08 * s, 0.5 * s, 0.065 * s, g); P.cyl(x + 0.19 * s, y - 0.12 * s, 0.5 * s, 0.06 * s, 0.2 * s, g); P.ball(x + 0.19 * s, y - 0.12 * s, 0.7 * s, 0.042 * s, g);
    var q = P.p(x, y, 0.4 * s); c.strokeStyle = 'rgba(40,90,30,.45)'; c.lineWidth = P.k * 0.8;
    [-0.4, 0.15].forEach(function (f) { c.beginPath(); c.moveTo(q[0] + f * 9 * P.k, q[1] + 12 * P.k); c.lineTo(q[0] + f * 9 * P.k, q[1] - 22 * P.k); c.stroke(); });
    P.ball(x, y, 0.95 * s, 0.05, '#ff7fa8', true);
  }
  function barrel(P, x, y, s) {
    var q = P.p(x, y, 0.16 * s), c = P.c, R = 0.2 * s * P.hw * 1.25, i;
    P.ball(x, y, 0.16 * s, 0.2 * s, '#62b04e');
    c.strokeStyle = 'rgba(30,80,30,.45)'; c.lineWidth = P.k * 0.8;
    for (i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(q[0] + i * R * 0.3, q[1], R * (0.55 - Math.abs(i) * 0.12), R * 0.96, 0, 0, 6.2832); c.stroke(); }
    P.ball(x, y, 0.4 * s, 0.045, '#ff9cc4', true);
  }
  // 바람개비 날개 (화면에서 돌린다)
  function pinBlades(c, q, r, a) {
    var cols = ['#ff5a7a', '#ffd23f', '#4fb0f0', '#62c84f'];
    for (var i = 0; i < 4; i++) {
      var b = a + i * 1.5708, x1 = q[0] + Math.cos(b) * r, y1 = q[1] + Math.sin(b) * r, x2 = q[0] + Math.cos(b + 0.9) * r * 0.62, y2 = q[1] + Math.sin(b + 0.9) * r * 0.62;
      c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(x1, y1); c.lineTo(x2, y2); c.closePath(); c.fillStyle = cols[i]; c.fill(); c.strokeStyle = 'rgba(58,36,24,.6)'; c.lineWidth = r * 0.07; c.stroke();
    }
    c.beginPath(); c.arc(q[0], q[1], r * 0.14, 0, 6.2832); c.fillStyle = GOLD; c.fill();
  }
  Spr.pinBlades = pinBlades;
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
  var NOGLOW = false;
  function glow(c, x, y, r, col) { if (NOGLOW) return; var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
  Spr.glow = glow;
  function bolt(c, q, s) {
    c.beginPath(); c.moveTo(q[0] + s * 0.1, q[1] - s); c.lineTo(q[0] - s * 0.45, q[1] + s * 0.1); c.lineTo(q[0] - s * 0.05, q[1] + s * 0.1); c.lineTo(q[0] - s * 0.25, q[1] + s); c.lineTo(q[0] + s * 0.45, q[1] - s * 0.2); c.lineTo(q[0] + s * 0.05, q[1] - s * 0.2); c.closePath();
    c.fillStyle = GOLD; c.fill(); c.strokeStyle = 'rgba(120,80,0,.6)'; c.lineWidth = 1.2; c.stroke();
  }
  function shadowBlob(c, q, r) { c.beginPath(); c.ellipse(q[0], q[1], r, r * 0.5, 0, 0, 6.2832); c.fillStyle = 'rgba(18,48,24,.28)'; c.fill(); }

  var cache = {};
  function sprite(key, w, hTiles, fn, still) {
    if (cache[key]) return cache[key];
    var pad = 32 * K, ox = w * HW * K + pad, oy = hTiles * ZH * K + pad;
    var c = mk(2 * w * HW * K + 2 * pad, oy + 2 * w * HH * K + pad), ctx = c.getContext('2d'), P = new Pen(ctx, ox, oy, K);
    P.still = !!still;
    fn(P);
    return (cache[key] = { c: c, ox: ox, oy: oy, k: K, an: P.an });
  }
  function tierOf(t, lv) {
    if (t === 'spring') return lv >= 3 ? 1 : 0;
    if (t === 'bomb') return lv >= 4 ? 1 : 0;
    var mx = V.BLD[t].maxLv || V.MAXHQ; if (mx <= 1) return 0;
    var f = (lv - 1) / (mx - 1);
    return f >= 0.85 ? 3 : f >= 0.55 ? 2 : f >= 0.28 ? 1 : 0;
  }
  // still: 깃발까지 그려 넣은 멈춘 그림(단추·창용). 아니면 깃발·연기 자리는 an 에 적어 두고 화면에서 움직인다.
  Spr.bld = function (t, lv, v, still) {
    var T = tierOf(t, lv), d = V.BLD[t];
    return sprite(t + T + (v || 0) + (still ? 's' : '') + (SKIN[t] ? TH.id : ''), d.w, HEI[t] || (d.w === 1 ? 1.3 : 2.2), function (P) { DRAW[t](P, T, v || 0); }, still);
  };
  // 펄럭이는 깃발 8장
  Spr.flagSpr = function (col, fr) {
    var key = 'fl' + col + fr; if (cache[key]) return cache[key];
    var c = mk(24 * K, 20 * K), x = c.getContext('2d'), ph = fr / 8 * 6.2832, n = 8, i, w = 17, h = 9.5;
    function wv(u) { return Math.sin(u * 5 - ph) * 2.3 * u + u * 1.5; }
    x.scale(K, K); x.translate(1, 5);
    x.beginPath();
    for (i = 0; i <= n; i++) x.lineTo(i / n * w, wv(i / n));
    x.lineTo(w - 4, h / 2 + wv(0.8));
    for (i = n; i >= 0; i--) x.lineTo(i / n * w, h - i / n * 1.2 + wv(i / n));
    x.closePath();
    var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, shade(col, 0.12)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.22));
    x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(58,36,24,.7)'; x.lineWidth = 0.9; x.lineJoin = 'round'; x.stroke();
    x.beginPath(); for (i = 1; i < n; i++) x.lineTo(i / n * w * 0.8, h * 0.5 - 0.4 + wv(i / n * 0.8)); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 1.6; x.stroke();
    return (cache[key] = { c: c, ox: K, oy: 5 * K, k: K });
  };
  Spr.rubble = function (w) {
    return sprite('rub' + w, w, 0.8, function (P) {
      var r = V.rng(w * 77), n = w * w * 4, c = P.c, q = P.p(w / 2, w / 2), i;
      c.beginPath(); c.ellipse(q[0], q[1], w * 0.6 * P.hw, w * 0.6 * P.hh, 0, 0, 6.2832); c.fillStyle = 'rgba(70,55,40,.3)'; c.fill();
      for (i = 0; i < n; i++) {
        var x = 0.2 + r() * (w - 0.6), y = 0.2 + r() * (w - 0.6), s = 0.12 + r() * 0.22;
        if (i % 5 === 4) { var a = P.p(x, y, 0.05), an = r() * 3; P.stick(a, [a[0] + Math.cos(an) * 14 * P.k, a[1] - Math.abs(Math.sin(an)) * 9 * P.k], i % 2 ? '#a5713f' : '#8a5a34', 2); }
        else P.box(x, y, 0, s, s, 0.06 + r() * 0.18, ['#a8a297', '#8f8a80', '#b99a78', '#9c9c9c'][i % 4]);
      }
      if (w > 1) { P.box(0.25, 0.3, 0, 0.3, 0.26, 0.42, '#a8a297'); P.box(w - 0.6, 0.35, 0, 0.26, 0.3, 0.3, '#9c958a'); }
    });
  };
  Spr.scaffold = function (w) {
    return sprite('scf' + w, w, 2, function (P) {
      var a = 0.1, b = w - 0.1, h = w === 1 ? 0.7 : 1.2, wd = '#c9955a', t = 0.09, i;
      P.box(a, a, 0, t, t, h, wd);
      P.box(b - t, a, 0, t, t, h, wd); P.box(a, b - t, 0, t, t, h, wd);
      P.stick(P.p(a, b, 0.08), P.p(b, b, h * 0.5), '#a5713f', 1.6); P.stick(P.p(b, a, 0.08), P.p(b, b, h * 0.5), '#8a5a34', 1.6);
      P.stick(P.p(b, b, h * 0.5 + 0.08), P.p(a, b, h - 0.04), '#a5713f', 1.6); P.stick(P.p(b, b, h * 0.5 + 0.08), P.p(b, a, h - 0.04), '#8a5a34', 1.6);
      P.box(a, b - t, h * 0.5, b - a, t, 0.07, wd); P.box(b - t, a, h * 0.5, t, b - a, 0.07, wd);
      P.box(b - t, b - t, 0, t, t, h, wd);
      P.box(a, a, h, b - a, t, 0.07, wd); P.box(a, a, h, t, b - a, 0.07, wd);
      if (w > 1) { // 발판, 사다리, 덮개 천
        P.box(a, b - 0.34, h, b - a, 0.34, 0.06, '#d9a968'); P.planks('l', a, b, b, h, h + 0.06, w * 3);
        var x0 = a + 0.28, x1 = a + 0.5;
        P.stick(P.p(x0, b + 0.16, 0), P.p(x0, b, h), '#8a5a34', 1.3); P.stick(P.p(x1, b + 0.16, 0), P.p(x1, b, h), '#8a5a34', 1.3);
        for (i = 1; i < 6; i++) P.line(P.p(x0, b + 0.16 * (1 - i / 6), h * i / 6), P.p(x1, b + 0.16 * (1 - i / 6), h * i / 6), '#8a5a34', 1.2);
        P.poly([P.p(b, a + 0.1, h + 0.07), P.p(b, a + 0.9, h + 0.07), P.p(b, a + 0.85, h - 0.34), P.p(b, a + 0.5, h - 0.26), P.p(b, a + 0.15, h - 0.36)], '#f2ead6');
        P.ball(b - 0.3, b - 0.17, h + 0.14, 0.07, '#8f99aa');
      } else { P.box(a, b - t, h, b - a, t, 0.07, wd); P.box(b - t, a, h, t, b - a, 0.07, wd); }
      if (w > 1) { P.box(a, b - t, h + 0.06, b - a, t, 0.05, wd); P.box(b - t, a, h, t, b - a, 0.07, wd); }
    });
  };
  Spr.found = function (w) {
    return sprite('fnd' + w, w, 0.6, function (P) {
      var i;
      P.box(0.12, 0.12, 0, w - 0.24, w - 0.24, 0.1, '#b99a78', { top: '#d2b48c' });
      P.tface(0.3, 0.3, w - 0.6, w - 0.6, 0.1, '#b08a5c');
      [[0.14, 0.14], [w - 0.14, 0.14], [0.14, w - 0.14], [w - 0.14, w - 0.14]].forEach(function (q) { P.stick(P.p(q[0], q[1], 0.1), P.p(q[0], q[1], 0.34), '#8a5a34', 1.4); });
      P.line(P.p(0.14, w - 0.14, 0.3), P.p(w - 0.14, w - 0.14, 0.3), '#e8443a', 0.8); P.line(P.p(w - 0.14, 0.14, 0.3), P.p(w - 0.14, w - 0.14, 0.3), '#e8443a', 0.8);
      for (i = 0; i < 3; i++) P.box(w * 0.5 - 0.34, w * 0.5 - 0.24 + i * 0.03, 0.1 + i * 0.06, 0.56, 0.3, 0.06, i % 2 ? '#c9955a' : '#d9a968');
      P.box(w * 0.5 + 0.02, w * 0.5 + 0.16, 0.1, 0.4, 0.25, 0.14, '#b9bec9'); P.box(w * 0.5 + 0.08, w * 0.5 + 0.2, 0.24, 0.26, 0.18, 0.08, '#c9ced8');
    });
  };

  // ---------- 땅 ----------
  Spr.CLIFF = 1.5;
  function cliffFace(P, s, N, cliff, r, soil, rock, grass, moss) {
    var c = P.c, zs = [0, -0.34, -0.56, -0.92, -1.22, -cliff - 0.1], cols = [soil, shade(soil, -0.16), rock, shade(rock, -0.12), shade(rock, -0.26)], bd = [], i, j, u;
    function F(u, z) { return P.fp(s, u, N, z); }
    for (j = 0; j < zs.length; j++) { bd[j] = []; for (i = 0; i <= N; i++) bd[j].push(zs[j] + (j && j < zs.length - 1 ? (r() - 0.5) * 0.12 : j ? (r() - 0.5) * 0.06 : 0)); }
    for (j = 0; j < cols.length; j++) {
      var pts = []; for (i = 0; i <= N; i++) pts.push(F(i, bd[j][i])); for (i = N; i >= 0; i--) pts.push(F(i, bd[j + 1][i]));
      P.poly(pts, cols[j], true);
      if (j >= 2) for (i = 0; i < N; i++) P.line(F(i, bd[j][i]), F(i + 1, bd[j][i + 1]), 'rgba(255,255,255,.2)', 1);
    }
    for (i = 0; i < 46; i++) { // 금과 박힌 돌
      u = r() * N; var z = -0.6 - r() * (cliff - 0.75);
      if (i % 3) P.line(F(u, z), F(u + (r() - 0.5) * 0.3, z - 0.1 - r() * 0.2), 'rgba(40,25,20,.3)', 1.1);
      else { var q = F(r() * N, -0.08 - r() * 0.4); c.beginPath(); c.ellipse(q[0], q[1], (3 + r() * 3) * P.k, (2 + r() * 2) * P.k, 0, 0, 6.2832); c.fillStyle = 'rgba(235,215,180,.45)'; c.fill(); }
    }
    for (i = 0; i < 9; i++) { var m = F(r() * N, -0.7 - r() * 0.5); c.beginPath(); c.ellipse(m[0], m[1], 9 * P.k, 4 * P.k, s === 'l' ? 0.46 : -0.46, 0, 6.2832); c.fillStyle = moss || 'rgba(90,160,80,.3)'; c.fill(); }
    // 흘러내린 풀
    var g = [F(0, 0)]; for (u = 0; u <= N; u += 0.5) g.push(F(u, (Math.round(u * 2) % 2 ? -0.26 : -0.12) - r() * 0.08)); g.push(F(N, 0));
    P.poly(g, grass, true);
    P.line(F(0, 0), F(N, 0), 'rgba(255,255,220,.35)', 1.2);
  }
  var gOrder = [];
  Spr.ground = function () {
    var key = 'ground' + TH.id;
    if (cache[key]) return cache[key];
    gOrder.push(key); while (gOrder.length > 2) delete cache[gOrder.shift()]; // 큰 그림은 둘(내 마을 + 습격 땅)까지만 들고 있는다
    var k = 1.5, N = V.N, pad = 30 * k, cliff = Spr.CLIFF, T = TH, G = T.g;
    var c = mk(N * 2 * HW * k + pad * 2, N * 2 * HH * k + cliff * ZH * k + pad * 2), ctx = c.getContext('2d');
    var P = new Pen(ctx, N * HW * k + pad, pad, k), r = V.rng(99), i, j, p, q;
    cliffFace(P, 'l', N, cliff, r, T.cl[0], T.cl[1], T.cl[2], T.moss);
    cliffFace(P, 'r', N, cliff, r, T.cr[0], T.cr[1], T.cr[2], T.moss);
    var top = [P.p(0, 0), P.p(N, 0), P.p(N, N), P.p(0, N)];
    P.poly(top, G[4]);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { // 칸마다 살짝 다른 밝기
      var inb = x >= V.B0 && y >= V.B0 && x < V.B1 && y < V.B1, a = (x + y) % 2, v = (r() - 0.5) * 0.05;
      P.poly([P.p(x, y), P.p(x + 1, y), P.p(x + 1, y + 1), P.p(x, y + 1)], shade(inb ? G[a ? 0 : 1] : G[a ? 2 : 3], v), true);
    }
    ctx.save(); ctx.beginPath(); top.forEach(function (t) { ctx.lineTo(t[0], t[1]); }); ctx.closePath(); ctx.clip();
    for (i = 0; i < 60; i++) { // 얼룩
      q = P.p(r() * N, r() * N); var rt = 0.8 + r() * 2.2;
      ctx.beginPath(); ctx.ellipse(q[0], q[1], rt * P.hw * 1.3, rt * P.hh * 1.3, 0, 0, 6.2832);
      ctx.fillStyle = T.patch[i % 3]; ctx.fill();
    }
    function dot(x, y, rr, col) { ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); }
    if (T.id === 'desert') { // 모래 물결
      ctx.lineCap = 'round';
      for (i = 0; i < 90; i++) {
        q = P.p(r() * N, r() * N); var wl = (10 + r() * 16) * k;
        ctx.beginPath(); ctx.moveTo(q[0] - wl, q[1]); ctx.quadraticCurveTo(q[0], q[1] - 4 * k, q[0] + wl, q[1]);
        ctx.strokeStyle = 'rgba(190,130,60,.22)'; ctx.lineWidth = 1.6 * k; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(q[0] - wl, q[1] - 1.6 * k); ctx.quadraticCurveTo(q[0], q[1] - 5.6 * k, q[0] + wl, q[1] - 1.6 * k);
        ctx.strokeStyle = 'rgba(255,250,220,.4)'; ctx.lineWidth = 1.1 * k; ctx.stroke();
      }
    } else if (T.id === 'snow') { // 눈 더미와 푸른 그늘
      for (i = 0; i < 70; i++) {
        q = P.p(r() * N, r() * N); var sr = (5 + r() * 9) * k;
        ctx.beginPath(); ctx.ellipse(q[0] + 1.5 * k, q[1] + 1.5 * k, sr, sr * 0.45, 0, 0, 6.2832); ctx.fillStyle = 'rgba(140,170,215,.22)'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(q[0], q[1], sr, sr * 0.45, 0, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
      }
    }
    ctx.beginPath(); top.forEach(function (t) { ctx.lineTo(t[0], t[1]); }); ctx.closePath();
    ctx.strokeStyle = T.edge; ctx.lineWidth = 26 * k; ctx.stroke(); ctx.lineWidth = 10 * k; ctx.stroke();
    ctx.restore();
    P.c.setLineDash([6 * k, 6 * k]);
    P.c.beginPath(); q = [P.p(V.B0, V.B0), P.p(V.B1, V.B0), P.p(V.B1, V.B1), P.p(V.B0, V.B1)];
    P.c.moveTo(q[0][0], q[0][1]); q.forEach(function (t) { P.c.lineTo(t[0], t[1]); }); P.c.closePath(); P.c.strokeStyle = T.id === 'snow' ? 'rgba(110,150,200,.35)' : 'rgba(255,255,255,.35)'; P.c.lineWidth = 1.5 * k; P.c.stroke();
    P.c.setLineDash([]);
    function tuft(p, col) { ctx.strokeStyle = col; ctx.lineWidth = k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0] - 2 * k, p[1]); ctx.lineTo(p[0] - 3.5 * k, p[1] - 4 * k); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 5.5 * k); ctx.moveTo(p[0] + 2 * k, p[1]); ctx.lineTo(p[0] + 3.5 * k, p[1] - 4 * k); ctx.stroke(); }
    var nt = T.id === 'snow' ? 70 : T.id === 'desert' ? 110 : 330;
    for (i = 0; i < nt; i++) tuft(P.p(0.2 + r() * (N - 0.4), 0.2 + r() * (N - 0.4)), T.tuft[i % 3 ? 0 : 1]);
    for (i = 0; i < 64; i++) { // 조약돌
      p = P.p(0.3 + r() * (N - 0.6), 0.3 + r() * (N - 0.6)); var pr = (1.6 + r() * 2.2) * k;
      ctx.beginPath(); ctx.ellipse(p[0] + k * 0.6, p[1] + k * 0.8, pr, pr * 0.6, 0, 0, 6.2832); ctx.fillStyle = 'rgba(30,50,40,.25)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(p[0], p[1], pr, pr * 0.62, 0, 0, 6.2832); ctx.fillStyle = T.peb[i % 2]; ctx.fill();
      ctx.beginPath(); ctx.ellipse(p[0] - pr * 0.25, p[1] - pr * 0.2, pr * 0.4, pr * 0.2, 0, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
    }
    var FC = T.flowers;
    for (i = 0; FC && i < T.nFl; i++) { // 꽃 무더기
      var gx = 0.4 + r() * (N - 0.8), gy = 0.4 + r() * (N - 0.8), fc = FC[i % 5], nf = 2 + Math.floor(r() * 4);
      for (j = 0; j < nf; j++) {
        p = P.p(gx + (r() - 0.5) * 0.7, gy + (r() - 0.5) * 0.7);
        for (var e = 0; e < 5; e++) dot(p[0] + Math.cos(e * 1.257) * 1.7 * k, p[1] + Math.sin(e * 1.257) * 1.3 * k, 1.25 * k, fc);
        dot(p[0], p[1], 0.9 * k, fc === '#ffe14a' ? '#f08a2c' : '#ffd23f');
      }
    }
    if (T.id === 'autumn' || T.id === 'blossom') { // 떨어진 잎·꽃잎
      var LC = T.id === 'autumn' ? ['#e8603a', '#f2a23a', '#f2c33a', '#c9452e', '#e07a30'] : ['#ffc4dc', '#ffffff', '#ff9cc4', '#ffd6e6', '#ffb0cf'];
      for (i = 0; i < (T.id === 'autumn' ? 420 : 260); i++) {
        p = P.p(0.2 + r() * (N - 0.4), 0.2 + r() * (N - 0.4)); var la = r() * 3.14, ls = (T.id === 'autumn' ? 2.6 : 1.8) + r() * 1.4;
        ctx.beginPath(); ctx.ellipse(p[0], p[1], ls * k, ls * 0.5 * k, la, 0, 6.2832); ctx.fillStyle = LC[i % 5]; ctx.fill();
      }
    }
    if (T.id === 'snow') for (i = 0; i < 120; i++) { p = P.p(r() * N, r() * N); dot(p[0], p[1], (0.6 + r() * 0.8) * k, 'rgba(255,255,255,.95)'); dot(p[0] + 1.2 * k, p[1] + 0.8 * k, 0.5 * k, 'rgba(150,190,240,.6)'); }
    if (T.id === 'meadow' || T.id === 'autumn' || T.id === 'blossom') for (i = 0; i < 12; i++) { // 가장자리 버섯
      var mu = r() * N, mv = r() < 0.5 ? 0.4 + r() * 1.2 : N - 0.4 - r() * 1.2; p = i % 2 ? P.p(mu, mv) : P.p(mv, mu);
      ctx.fillStyle = '#f4ead6'; ctx.fillRect(p[0] - k, p[1] - 3 * k, 2 * k, 3.4 * k);
      ctx.beginPath(); ctx.ellipse(p[0], p[1] - 3 * k, 3.6 * k, 2.6 * k, 0, Math.PI, 0); ctx.fillStyle = T.id === 'autumn' ? '#a8643a' : '#e8443a'; ctx.fill(); ctx.strokeStyle = 'rgba(58,36,24,.5)'; ctx.lineWidth = k * 0.6; ctx.stroke();
      dot(p[0] - 1.4 * k, p[1] - 4.2 * k, 0.7 * k, '#fff'); dot(p[0] + 1.3 * k, p[1] - 3.8 * k, 0.6 * k, '#fff');
    }
    if (T.pond) { // 오아시스 샘 / 꽁꽁 언 연못
      var pc = P.p(T.pond[0], T.pond[1]), prx = 0.95 * 1.414 * P.hw, pry = 0.95 * 1.414 * P.hh, ice = T.id === 'snow';
      ctx.beginPath(); ctx.ellipse(pc[0], pc[1] + 2 * k, prx * 1.12, pry * 1.15, 0, 0, 6.2832); ctx.fillStyle = ice ? 'rgba(150,180,220,.5)' : 'rgba(150,110,60,.45)'; ctx.fill();
      var pg = ctx.createRadialGradient(pc[0] - prx * 0.3, pc[1] - pry * 0.3, 2, pc[0], pc[1], prx);
      if (ice) { pg.addColorStop(0, '#f2fbff'); pg.addColorStop(0.6, '#bfe6f8'); pg.addColorStop(1, '#8cc8ea'); } else { pg.addColorStop(0, '#9ff4ee'); pg.addColorStop(0.6, '#3cc6d6'); pg.addColorStop(1, '#2496b8'); }
      ctx.beginPath(); ctx.ellipse(pc[0], pc[1], prx, pry, 0, 0, 6.2832); ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = ice ? 'rgba(90,130,180,.5)' : 'rgba(80,60,30,.45)'; ctx.lineWidth = 1.4 * k; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2 * k;
      if (ice) { ctx.beginPath(); ctx.moveTo(pc[0] - prx * 0.5, pc[1] - pry * 0.1); ctx.lineTo(pc[0] - prx * 0.1, pc[1] + pry * 0.2); ctx.lineTo(pc[0] + prx * 0.2, pc[1] - pry * 0.3); ctx.moveTo(pc[0] - prx * 0.1, pc[1] + pry * 0.2); ctx.lineTo(pc[0], pc[1] + pry * 0.6); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(pc[0], pc[1], prx * 0.6, pry * 0.6, 0, 3.4, 4.9); ctx.stroke(); }
    }
    return (cache[key] = { c: c, ox: N * HW * k + pad, oy: pad, k: k, th: TH.id });
  };
  // 바다(물빛 + 섬 둘레 얕은 물). 작게, 불투명하게 그려 두고 늘려 쓴다.
  Spr.sea = function () {
    var key = 'sea' + TH.id, T = TH;
    if (cache[key]) return cache[key];
    var N = V.N, f = 0.25, X0 = N * HW * 2.6, Y0 = N * HH * 3.5, c = mk(X0 * 2 * f, N * HH * 9 * f), x = c.getContext('2d', { alpha: false }), cz = Spr.CLIFF * ZH, r = V.rng(17), i;
    x.scale(f, f); x.translate(X0, Y0);
    var g = x.createLinearGradient(0, -N * HH * 1.6, 0, N * HH * 4.2); g.addColorStop(0, T.sea[0]); g.addColorStop(0.5, T.sea[1]); g.addColorStop(1, T.sea[2]);
    x.fillStyle = g; x.fillRect(-X0, -Y0, X0 * 2, N * HH * 9);
    function dia() { x.beginPath(); x.moveTo(0, cz); x.lineTo(N * HW, N * HH + cz); x.lineTo(0, 2 * N * HH + cz); x.lineTo(-N * HW, N * HH + cz); x.closePath(); }
    x.lineJoin = 'round';
    for (i = 9; i >= 1; i--) { dia(); x.strokeStyle = T.ring; x.lineWidth = i * 62; x.stroke(); }
    dia(); x.fillStyle = T.shallow; x.fill();
    x.lineCap = 'round';
    for (i = 0; i < 150; i++) { var wx = (r() - 0.5) * X0 * 2, wy = -Y0 + r() * N * HH * 9, wl = 30 + r() * 60; x.beginPath(); x.moveTo(wx, wy); x.quadraticCurveTo(wx + wl / 2, wy - 7, wx + wl, wy); x.strokeStyle = 'rgba(255,255,255,' + (0.05 + r() * 0.08) + ')'; x.lineWidth = 5; x.stroke(); }
    if (T.id === 'snow') for (i = 0; i < 26; i++) { // 떠다니는 얼음 조각
      var ix = (r() - 0.5) * X0 * 1.8, iy = -Y0 + r() * N * HH * 9, ir = 40 + r() * 70, n = 6, pts = [];
      if (Math.abs(ix) < N * HW * 1.25 && iy > -N * HH * 0.3 && iy < N * HH * 2.4) continue;
      for (var e = 0; e < n; e++) { var aa = e / n * 6.283 + r() * 0.5, rr = ir * (0.7 + r() * 0.4); pts.push([ix + Math.cos(aa) * rr, iy + Math.sin(aa) * rr * 0.5]); }
      x.beginPath(); pts.forEach(function (pp) { x.lineTo(pp[0], pp[1] + 14); }); x.closePath(); x.fillStyle = 'rgba(80,140,190,.45)'; x.fill();
      x.beginPath(); pts.forEach(function (pp) { x.lineTo(pp[0], pp[1]); }); x.closePath(); x.fillStyle = '#f4fbff'; x.fill(); x.strokeStyle = 'rgba(120,170,210,.8)'; x.lineWidth = 4; x.stroke();
    }
    return (cache[key] = { c: c, x0: -X0, y0: -Y0, f: f, sky: T.sea });
  };
  // 부드러운 뭉치(연기·먼지·구름 그림자)
  Spr.puff = function (col) {
    var key = 'pf' + col; if (cache[key]) return cache[key];
    var c = mk(48, 48), x = c.getContext('2d'), g = x.createRadialGradient(20, 19, 2, 24, 24, 24);
    g.addColorStop(0, shade(col, 0.35)); g.addColorStop(0.55, col); g.addColorStop(0.8, shade(col, -0.08)); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(24, 24, 24, 0, 6.2832); x.fill();
    return (cache[key] = c);
  };
  Spr.blob = function () {
    if (cache.blob) return cache.blob;
    var c = mk(128, 64), x = c.getContext('2d'); x.scale(1, 0.5);
    var g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(20,45,90,.2)'); g.addColorStop(0.6, 'rgba(20,45,90,.13)'); g.addColorStop(1, 'rgba(20,45,90,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return (cache.blob = c);
  };
  // 바다 꾸밈 조각: 0 물거품(왼쪽 벼랑) 1 물거품(오른쪽) 2 물결 고리 3 잔물결 4 반짝임
  Spr.seaBit = function (i) {
    var key = 'sb' + i; if (cache[key]) return cache[key];
    var c = mk(i === 2 ? 512 : 64, i === 2 ? 256 : i === 4 ? 64 : 32), x = c.getContext('2d'), w = c.width, h = c.height;
    x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
    if (i < 2) { x.beginPath(); x.ellipse(32, 16, 29, 10, i ? -0.46 : 0.46, 0, 6.2832); x.fill(); }
    else if (i === 2) { x.lineWidth = 5; x.beginPath(); x.moveTo(256, 4); x.lineTo(508, 128); x.lineTo(256, 252); x.lineTo(4, 128); x.closePath(); x.stroke(); }
    else if (i === 3) { x.lineWidth = 4; x.beginPath(); x.moveTo(4, 20); x.quadraticCurveTo(18, 6, 32, 20); x.quadraticCurveTo(46, 6, 60, 20); x.stroke(); }
    else { x.beginPath(); [[32, 2], [37, 27], [62, 32], [37, 37], [32, 62], [27, 37], [2, 32], [27, 27]].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.fill(); }
    return (cache[key] = c);
  };
  // 바다 바위 (테마마다 다르게: 눈 = 얼음 바위, 모래 = 야자수 바위)
  Spr.seaRock = function (i) {
    return sprite('srk' + i + TH.id, 1, 1.6, function (P) {
      var c = P.c, q = P.p(0.5, 0.5);
      c.beginPath(); c.ellipse(q[0], q[1] + 2 * P.k, 26 * P.k, 10 * P.k, 0, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      DRAW.rockO(P);
      if (i) { if (TH.id === 'desert') palm(P, 0.42, 0.46, 0.6); else if (TH.id === 'snow') pine(P, 0.42, 0.46, 0.55, true); else leafy(P, 0.42, 0.46, 0.3, 0.6, TH.leaf); }
    });
  };
  // ---------- 땅 가장자리 소품 (테마마다) ----------
  var PROP = {
    tree: function (P) { DRAW.tree(P); },
    tree2: function (P) {
      shadowBlob(P.c, P.p(0.66, 0.4, 0), 15 * P.k);
      if (TH.id === 'desert') cactus(P, 0.5, 0.5, 1);
      else if (TH.id === 'snow') pine(P, 0.5, 0.5, 0.8, true);
      else leafy(P, 0.5, 0.5, 0, 1.05, TH.id === 'autumn' ? '#d9452e' : TH.id === 'blossom' ? '#fff0f6' : '#3f9a45', TH.id === 'meadow' ? '#e8443a' : TH.id === 'blossom' ? '#ff9cc4' : null);
    },
    tree3: function (P) {
      shadowBlob(P.c, P.p(0.66, 0.4, 0), 15 * P.k);
      if (TH.id === 'desert') palm(P, 0.5, 0.5, 0.8);
      else if (TH.id === 'snow') pine(P, 0.5, 0.5, 1.3, true);
      else leafy(P, 0.5, 0.5, 0, 1.15, TH.id === 'autumn' ? '#f2c33a' : TH.id === 'blossom' ? '#ff9cc4' : '#6cbf4f', null);
    },
    bush: function (P) { DRAW.bushO(P); },
    rock: function (P) { DRAW.rockO(P); },
    mush: function (P) {
      var c = P.c, col = TH.id === 'autumn' ? '#a8643a' : '#e8443a';
      [[0.42, 0.5, 1], [0.66, 0.6, 0.7], [0.5, 0.74, 0.55]].forEach(function (m) {
        var s = m[2]; shadowBlob(c, P.p(m[0] + 0.05, m[1], 0), 7 * P.k * s);
        P.cyl(m[0], m[1], 0, 0.06 * s, 0.2 * s, '#f4ead6');
        var q = P.p(m[0], m[1], 0.2 * s), rx = 0.17 * s * 1.414 * P.hw; c.beginPath(); c.ellipse(q[0], q[1], rx, rx * 0.75, 0, Math.PI, 0); c.closePath();
        c.fillStyle = col; c.fill(); c.strokeStyle = LINE; c.lineWidth = P.k * 0.8; c.stroke();
        c.beginPath(); c.arc(q[0] - rx * 0.35, q[1] - rx * 0.35, rx * 0.16, 0, 6.2832); c.arc(q[0] + rx * 0.3, q[1] - rx * 0.45, rx * 0.12, 0, 6.2832); c.fillStyle = '#fff'; c.fill();
      });
    },
    flowers: function (P) {
      var c = P.c, F = TH.flowers || ['#ffffff', '#ffe14a', '#ffb3cf'];
      [[0.3, 0.4], [0.55, 0.3], [0.7, 0.6], [0.4, 0.68], [0.52, 0.52]].forEach(function (f, i) {
        var a = P.p(f[0], f[1], 0), b = P.p(f[0], f[1], 0.24), r = 2.4 * P.k, col = F[i % F.length], e;
        P.line(a, b, '#3f8f3a', 1.1);
        c.beginPath(); c.ellipse(a[0] + 3 * P.k, a[1] - 3 * P.k, 3 * P.k, 1.4 * P.k, -0.5, 0, 6.2832); c.fillStyle = '#4fa646'; c.fill();
        for (e = 0; e < 5; e++) { c.beginPath(); c.arc(b[0] + Math.cos(e * 1.257) * r, b[1] + Math.sin(e * 1.257) * r * 0.8, r * 0.8, 0, 6.2832); c.fillStyle = col; c.fill(); }
        c.beginPath(); c.arc(b[0], b[1], r * 0.6, 0, 6.2832); c.fillStyle = '#ffd23f'; c.fill();
      });
    },
    fence: function (P) { fence(P, 0.1, 0.5, 0.9, 0.5, '#c9955a'); },
    pump: function (P) { // 호박 더미
      [[0.36, 0.5, 0.2], [0.66, 0.46, 0.16], [0.5, 0.72, 0.14]].forEach(function (b) {
        var c = P.c, q = P.p(b[0], b[1], b[2]), R = b[2] * P.hw * 1.25;
        shadowBlob(c, P.p(b[0] + 0.05, b[1], 0), R * 1.1);
        P.ball(b[0], b[1], b[2], b[2], '#f08a2c');
        c.strokeStyle = 'rgba(140,60,10,.4)'; c.lineWidth = P.k; [-0.5, 0, 0.5].forEach(function (f) { c.beginPath(); c.ellipse(q[0] + f * R * 0.6, q[1], R * 0.32, R * 0.97, 0, 0, 6.2832); c.stroke(); });
        P.line(P.p(b[0], b[1], b[2] * 1.9), P.p(b[0] + 0.03, b[1], b[2] * 2.25), '#5b8a3a', 2);
      });
    },
    hay: function (P) { // 짚더미
      P.shadow(1, 0.5, 0.22);
      P.box(0.22, 0.28, 0, 0.56, 0.44, 0.34, '#e8c25a', { top: '#f2d47a' });
      P.planks('l', 0.22, 0.78, 0.72, 0, 0.34, 6, 'rgba(150,110,20,.35)'); P.planks('r', 0.28, 0.72, 0.78, 0, 0.34, 5, 'rgba(150,110,20,.35)');
      P.line(P.p(0.5, 0.72, 0), P.p(0.5, 0.72, 0.34), '#b0452e', 1.4); P.line(P.p(0.5, 0.28, 0.34), P.p(0.5, 0.72, 0.34), '#b0452e', 1.4);
    },
    pot: function (P) { // 질그릇 항아리
      [[0.4, 0.48, 1], [0.68, 0.66, 0.72]].forEach(function (b) {
        var s = b[2]; shadowBlob(P.c, P.p(b[0] + 0.06, b[1], 0), 10 * P.k * s);
        P.ball(b[0], b[1], 0.2 * s, 0.2 * s, '#d9773a'); P.cyl(b[0], b[1], 0.36 * s, 0.09 * s, 0.1 * s, '#c9672e', '#5a3420');
        var q = P.p(b[0], b[1], 0.2 * s), c = P.c; c.beginPath(); c.ellipse(q[0], q[1], 0.2 * s * P.hw * 1.2, 3 * P.k * s, 0, 0.2, Math.PI - 0.2); c.strokeStyle = '#ffe1a0'; c.lineWidth = 1.6 * P.k; c.stroke();
      });
    },
    snowman: function (P) { DRAW.snowman(P); },
    crystal: function (P) { // 얼음 결정
      var c = P.c;
      shadowBlob(c, P.p(0.58, 0.46, 0), 10 * P.k);
      [[0.42, 0.5, 0.6, -0.25], [0.6, 0.56, 0.42, 0.3], [0.5, 0.66, 0.3, 0]].forEach(function (s) {
        var a = P.p(s[0], s[1], 0), w = 5 * P.k, h = s[2] * P.zh, t = s[3] * h;
        c.beginPath(); c.moveTo(a[0] - w, a[1]); c.lineTo(a[0] - w + t * 0.3, a[1] - h * 0.8); c.lineTo(a[0] + t * 0.4, a[1] - h); c.lineTo(a[0] + w + t * 0.3, a[1] - h * 0.8); c.lineTo(a[0] + w, a[1]); c.closePath();
        var g = c.createLinearGradient(a[0] - w, 0, a[0] + w, 0); g.addColorStop(0, '#e8f8ff'); g.addColorStop(0.5, '#a8dcf8'); g.addColorStop(1, '#6fb2e0');
        c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(60,100,150,.6)'; c.lineWidth = P.k * 0.8; c.stroke();
        c.beginPath(); c.moveTo(a[0] - w * 0.4, a[1] - h * 0.2); c.lineTo(a[0] - w * 0.3 + t * 0.3, a[1] - h * 0.75); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = P.k; c.stroke();
      });
    }
  };
  Spr.PROPS = {
    meadow: ['tree', 'tree', 'tree2', 'tree2', 'tree3', 'bush', 'bush', 'rock', 'rock', 'mush', 'flowers', 'flowers', 'fence'],
    blossom: ['tree', 'tree', 'tree', 'tree2', 'tree2', 'tree3', 'bush', 'bush', 'rock', 'flowers', 'flowers', 'mush'],
    autumn: ['tree', 'tree', 'tree2', 'tree2', 'tree3', 'tree3', 'bush', 'pump', 'pump', 'hay', 'mush', 'mush', 'rock'],
    desert: ['tree', 'tree', 'tree3', 'tree2', 'tree2', 'tree2', 'bush', 'bush', 'rock', 'rock', 'rock', 'pot', 'pot'],
    snow: ['tree', 'tree', 'tree', 'tree3', 'tree2', 'tree2', 'bush', 'rock', 'rock', 'snowman', 'crystal', 'crystal']
  };
  Spr.prop = function (kind) { return sprite('pr' + TH.id + kind, 1, 1.9, function (P) { PROP[kind](P); }); };
  // 날리는 것: 0 단풍잎 1 꽃잎 2 눈송이
  Spr.flake = function (i) {
    var key = 'fk' + i; if (cache[key]) return cache[key];
    var c = mk(24, 24), x = c.getContext('2d');
    x.translate(12, 12);
    if (i === 0) {
      x.beginPath(); for (var e = 0; e < 5; e++) { var a = -1.5708 + e * 1.2566; x.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); x.lineTo(Math.cos(a + 0.63) * 4.5, Math.sin(a + 0.63) * 4.5); } x.closePath();
      x.fillStyle = '#fff'; x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; x.stroke();
    } else if (i === 1) {
      x.beginPath(); x.moveTo(0, -9); x.bezierCurveTo(8, -6, 7, 6, 0, 9); x.bezierCurveTo(-7, 6, -8, -6, 0, -9); x.fillStyle = '#ffc4dc'; x.fill();
      x.beginPath(); x.moveTo(0, -6); x.lineTo(0, 5); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.4; x.stroke();
    } else {
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 11); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 11, 0, 6.2832); x.fill();
    }
    return (cache[key] = c);
  };
  // 단풍잎은 색마다 따로
  Spr.leafCol = function (col) {
    var key = 'lc' + col; if (cache[key]) return cache[key];
    var src = Spr.flake(0), c = mk(24, 24), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, 24, 24);
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(120,50,10,.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(12, 21); x.lineTo(12, 6); x.stroke();
    return (cache[key] = c);
  };
  // 화면 가장자리를 살짝 어둡게 + 테마 빛깔 (작게 그려 늘려 쓴다)
  Spr.vignette = function (tint) {
    var key = 'vg' + tint; if (cache[key]) return cache[key];
    var c = mk(128, 128), x = c.getContext('2d');
    x.fillStyle = tint; x.fillRect(0, 0, 128, 128);
    var g = x.createRadialGradient(64, 60, 30, 64, 64, 92); g.addColorStop(0, 'rgba(20,30,60,0)'); g.addColorStop(1, 'rgba(20,30,60,.2)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return (cache[key] = c);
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
    work: { body: '#e8b23a', skin: '#ffe2c2', boot: '#6b4a2b', s: 0.82 },
    vilA: { body: '#ef8354', skin: '#ffe2c2', boot: '#7a4a2b', s: 0.78 }, // 마을 사람(화면 꾸밈용)
    vilB: { body: '#4f9fd8', skin: '#ffe2c2', boot: '#2a4d7a', s: 0.8 },
    // 꼬마 영웅 별이 (옷 세 벌)
    hero: { body: '#3f6fd8', skin: '#ffe2c2', boot: '#2a3d7a', s: 1.08, cape: '#e8443a', hair: '#7a4a2b' },
    hero2: { body: '#ffffff', skin: '#ffe2c2', boot: '#c9608d', s: 1.08, cape: '#ff8fbf', hair: '#7a4a2b' },
    hero3: { body: '#f2c230', skin: '#ffe2c2', boot: '#9a6a10', s: 1.08, cape: '#7a3fd0', hair: '#7a4a2b' }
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
    if (L.cape && !back) heroCape(c, L, bob, s);
    if (back) weapon(c, id, hx, hy, wang, a, o.carry);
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
    if (L.cape && back) heroCape(c, L, bob, s, true);
    if (L.cape && !back) star(c, -3.5, -14 + bob, 2.6, '#ffd23f');
    c.restore();
    // 머리
    var mx = (back ? 0.5 : 1.6) + lean, my = -29.5 + bob + (id === 'wiz' ? -2 : 0);
    c.save(); c.translate(mx, my + 4); c.scale(1.15, 1.15); c.translate(-mx, -my - 4); // 큰 머리
    if (id === 'bear') { ball(c, mx - 8, my - 8, 4, L.skin); ball(c, mx + 8, my - 8, 4, L.skin); }
    ball(c, mx, my, 10.4, L.skin);
    if (!back) face(c, id, mx, my);
    hat(c, id, mx, my, back);
    c.restore();
    // 앞쪽 팔과 든 것
    if (!back) weapon(c, id, hx, hy, wang, a, o.carry);
    ball(c, hx, hy, arm, id === 'rock' || id === 'bear' ? L.body : L.skin);
  }
  function heroCape(c, L, bob, s, front) { // 펄럭이는 망토
    var fl = [0, 1.5, 0, -1.5][s || 0];
    c.beginPath(); c.moveTo(-7, -22 + bob); c.quadraticCurveTo(-15 - fl, -10, -13 - fl, 1);
    c.quadraticCurveTo(0, front ? 4 : -1, 12 + fl, 1); c.quadraticCurveTo(14 + fl, -10, 7, -22 + bob); c.closePath();
    var g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, shade(L.cape, 0.15)); g.addColorStop(1, shade(L.cape, -0.35));
    c.fillStyle = g; c.fill(); c.strokeStyle = LINE; c.lineWidth = 0.9; c.stroke();
    if (front) { c.beginPath(); c.moveTo(0, -20 + bob); c.lineTo(0, -1); c.strokeStyle = shade(L.cape, -0.3); c.lineWidth = 1; c.stroke(); star(c, 0, -10 + bob, 3, '#ffd23f'); }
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
      case 'vilA':
        ball(c, x - 9 * d, y + 3, 4.2, '#8a5230'); dome(c, x, y, 11.2, '#e8443a', -3);
        ball(c, x - 5, y - 7, 1.3, '#fff'); ball(c, x + 3, y - 9, 1.3, '#fff'); ball(c, x + 7, y - 5.5, 1.2, '#fff');
        break;
      case 'vilB':
        c.beginPath(); c.ellipse(x, y - 4.6, 15, 4.2, 0, 0, 6.2832); c.fillStyle = '#e9c46a'; c.fill(); c.strokeStyle = LINE; c.lineWidth = OLW; c.stroke();
        dome(c, x, y - 2, 9.6, '#f2d383', -4); c.fillStyle = '#c0563e'; c.fillRect(x - 9, y - 7.6, 18, 2.2);
        break;
      case 'work':
        dome(c, x, y, 11.2, '#ff8f3a', -2.5); c.fillStyle = '#e0701e'; c.fillRect(x - 12, y - 4.4, 24, 2.2);
        break;
      case 'hero': case 'hero2': case 'hero3': // 곱슬머리 + 작은 별 왕관
        dome(c, x, y, 11, LOOK[id].hair, -3.5);
        ball(c, x - 9 * d, y - 2, 3.4, LOOK[id].hair); ball(c, x + 6 * d, y - 8, 3, LOOK[id].hair);
        c.beginPath(); c.moveTo(x - 6, y - 8.5); c.lineTo(x - 7, y - 15); c.lineTo(x - 3, y - 12); c.lineTo(x, y - 16.5); c.lineTo(x + 3, y - 12); c.lineTo(x + 7, y - 15); c.lineTo(x + 6, y - 8.5); c.closePath();
        c.fillStyle = id === 'hero3' ? '#ffffff' : '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(120,80,0,.7)'; c.lineWidth = 0.8; c.stroke();
        star(c, x, y - 11.2, 2.2, id === 'hero2' ? '#ff6b9a' : '#4fb4ff');
        break;
    }
  }
  function weapon(c, id, hx, hy, ang, a, cr) {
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
      case 'vilA': case 'vilB': // 들고 가는 바구니·물통
        if (cr === 'fruit') { c.translate(1, 3); egg(c, 0, 0, 7, 4.6, '#c9955a'); ball(c, -3, -3.4, 2.8, '#e8443a'); ball(c, 2.6, -3.8, 2.8, '#ff6b4a'); ball(c, 0, -5.6, 2.6, '#e8443a'); }
        else if (cr === 'dew') { c.translate(1, 3); c.fillStyle = '#9aa7b8'; c.strokeStyle = LINE; c.lineWidth = OLW; c.beginPath(); c.moveTo(-5.5, -4); c.lineTo(5.5, -4); c.lineTo(4.2, 4); c.lineTo(-4.2, 4); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, -4, 5.5, 1.8, 0, 0, 6.2832); c.fillStyle = '#58bdf2'; c.fill(); c.stroke(); }
        break;
      case 'hero': case 'hero2': case 'hero3': // 별 칼
        c.rotate(ang); c.strokeStyle = LINE; c.lineWidth = 0.8;
        var bl = c.createLinearGradient(-2, 0, 2, 0); bl.addColorStop(0, '#ffffff'); bl.addColorStop(1, '#b8c4d6');
        c.fillStyle = bl; c.beginPath(); c.moveTo(-1.9, -2); c.lineTo(-1.9, -18); c.lineTo(0, -21.5); c.lineTo(1.9, -18); c.lineTo(1.9, -2); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffd23f'; c.fillRect(-5, -3.2, 10, 2.6); c.strokeRect(-5, -3.2, 10, 2.6);
        if (a >= 1) glow(c, 0, -14, 10, 'rgba(255,230,120,.75)');
        star(c, 0, 1.8, 2.4, '#ffd23f');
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
  // 어두운 테두리를 둘러 스티커처럼 또렷하게
  function sticker(src, sil, r) { // sil: 빛 번짐 없이 그린 같은 그림
    var w = src.width, h = src.height, out = mk(w, h), oc = out.getContext('2d'), sc = sil.getContext('2d'), i;
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#342028'; sc.fillRect(0, 0, w, h);
    for (i = 0; i < 8; i++) oc.drawImage(sil, Math.cos(i * 0.7854) * r, Math.sin(i * 0.7854) * r);
    oc.drawImage(src, 0, 0);
    return out;
  }
  // frame: 0~3 걷기, 4~6 치기.  carry: 마을 사람이 든 것
  Spr.unit = function (id, back, frame, foe, carry) {
    var key = 'u' + id + (back ? 'b' : 'f') + frame + (foe ? 'x' : '') + (carry || '');
    if (cache[key]) return cache[key];
    var c = mk(UW * K, UH * K), c2 = mk(UW * K, UH * K), l0 = LINE, w0 = OLW;
    LINE = 'rgba(54,30,30,.85)'; OLW = 1.15;
    [c, c2].forEach(function (cv, i) {
      var ctx = cv.getContext('2d'); NOGLOW = i === 1;
      ctx.scale(K, K); ctx.translate(UOX, UOY); ctx.scale(LOOK[id].s, LOOK[id].s);
      figure(ctx, id, { back: back, step: frame < 4 ? frame : 0, atk: frame >= 4 ? frame - 4 : -1, foe: foe, carry: carry });
    });
    LINE = l0; OLW = w0; NOGLOW = false;
    return (cache[key] = { c: sticker(c, c2, 1.1 * K), ox: UOX * K, oy: UOY * K, k: K });
  };

  // ---------- 단추·창에 넣는 작은 그림 ----------
  function bbox(sp) {
    if (sp.bb) return sp.bb;
    var c = sp.c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (var y = 0; y < c.height; y += 2) for (var x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (sp.bb = [x0, y0, Math.max(1, x1 - x0 + 2), Math.max(1, y1 - y0 + 2)]);
  }
  Spr.icon = function (kind, id, px, lv) {
    var sp = kind === 'u' ? Spr.unit(id, false, 0, false) : Spr.bld(id, lv || 1, id === 'wall' ? 1 : 0, true), bb = bbox(sp);
    var d = Math.min(window.devicePixelRatio || 1, 2), c = mk(px * d, px * d), ctx = c.getContext('2d');
    c.style.width = px + 'px'; c.style.height = px + 'px'; c.className = 'ic';
    var s = Math.min(px * d / bb[2], px * d / bb[3]) * 0.94;
    ctx.drawImage(sp.c, bb[0], bb[1], bb[2], bb[3], (px * d - bb[2] * s) / 2, (px * d - bb[3] * s) / 2, bb[2] * s, bb[3] * s);
    return c;
  };
})();
