// 꼬마 왕국 — 화면 그리기. 깊이(뒤→앞) 순서로 건물과 병사를 그리고, 그 위에 효과를 올린다.
(function () {
  var V = window.V, Spr = V.Spr, N = V.N, HW = Spr.HW, HH = Spr.HH, ZH = Spr.ZH, USC = 0.78;
  var R = (V.R = { fx: [], shake: 0, time: 0, th: 'meadow' });
  var TH = V.themeOf('meadow'), POOL = [];
  var cam = (V.cam = { x: 0, y: N * HH, s: 0.6 });
  var cv, ctx, W = 0, H = 0, dpr = 1, sky = null, dtNow = 0.016, tick = 0;

  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    R.resize();
    window.addEventListener('resize', R.resize);
    window.addEventListener('orientationchange', function () { setTimeout(R.resize, 250); });
  };
  R.resize = function () {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    skyTh = ''; // 바다 그림 바깥을 메울 색은 테마에 맞춰 다시 만든다
    R.W = W; R.H = H;
    R.clampCam();
  };
  R.minScale = function () { return Math.max(0.26, Math.min(W / (N * 64 * 0.78), H / (N * 32 * 0.95))); };
  R.clampCam = function () {
    var mn = R.minScale();
    cam.s = Math.max(mn, Math.min(2.2, cam.s));
    cam.x = Math.max(-N * HW * 0.8, Math.min(N * HW * 0.8, cam.x));
    cam.y = Math.max(N * HH * 0.2, Math.min(N * HH * 1.8, cam.y));
  };
  R.fit = function (z) { cam.x = 0; cam.y = N * HH - 10; cam.s = Math.max(R.minScale(), Math.min(1.1, Math.min(W / 1000, H / 560) * (z || 1))); R.clampCam(); };
  // 칸 범위(x0,y0)~(x1,y1)가 화면에 들어오게. top/bottom: 단추가 가리는 높이
  R.fitBox = function (x0, y0, x1, y1, top, bottom, maxS, minS) {
    var sx0 = (x0 - y1) * HW, sx1 = (x1 - y0) * HW, sy0 = (x0 + y0) * HH - 2 * ZH, sy1 = (x1 + y1) * HH;
    var ah = Math.max(120, H - top - bottom);
    cam.s = Math.max(minS || 0, Math.min(maxS || 1.2, (W - 16) / (sx1 - sx0), ah / (sy1 - sy0)));
    R.clampCam();
    cam.x = (sx0 + sx1) / 2; cam.y = (sy0 + sy1) / 2 - ((top - bottom) / 2) / cam.s;
    R.clampCam();
  };
  R.toScreen = function (x, y, z) { return [((x - y) * HW - cam.x) * cam.s + W / 2, ((x + y) * HH - (z || 0) * ZH - cam.y) * cam.s + H / 2]; };
  R.toWorld = function (px, py) {
    var sx = (px - W / 2) / cam.s + cam.x, sy = (py - H / 2) / cam.s + cam.y;
    return { x: (sx / HW + sy / HH) / 2, y: (sy / HH - sx / HW) / 2 };
  };
  R.zoomAt = function (px, py, f) {
    var a = R.toWorld(px, py);
    cam.s *= f; R.clampCam();
    var b = R.toScreen(a.x, a.y);
    cam.x += (b[0] - px) / cam.s; cam.y += (b[1] - py) / cam.s; R.clampCam();
  };

  function spr(sp, x, y, z, sc, alpha, sy) {
    var p = R.toScreen(x, y, z), f = cam.s / sp.k * (sc || 1), fy = f * (sy || 1);
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.drawImage(sp.c, p[0] - sp.ox * f, p[1] - sp.oy * fy, sp.c.width * f, sp.c.height * fy);
    if (alpha !== undefined) ctx.globalAlpha = 1;
  }
  // 건물 그림 + 움직이는 것(깃발, 굴뚝 연기, 반짝임)
  function bldSpr(sp, x, y, z, sc, id, live, alpha, sy) {
    spr(sp, x, y, z, sc, alpha, sy);
    var an = sp.an; if (!an || !an.length) return;
    for (var i = 0; i < an.length; i++) {
      var a = an[i];
      if (a.k === 'flag') {
        var p = R.toScreen(x + a.x, y + a.y, z + a.z), f = Spr.flagSpr(a.col, (Math.floor(R.time * 9) + id * 3) & 7), s = cam.s / f.k * a.s;
        ctx.drawImage(f.c, p[0] - f.ox * s, p[1] - f.oy * s, f.c.width * s, f.c.height * s);
      } else if (a.k === 'smoke') {
        if (live && R.fx.length < 200 && Math.random() < dtNow * 2.4) R.fx.push({ k: 'smoke', x: x + a.x, y: y + a.y, z: z + a.z, vx: 0.14, vy: -0.14, vz: 0.5, life: 2.3, max: 2.3, col: a.col, size: 5 });
      } else if (a.k === 'spin') {
        var sq = R.toScreen(x + a.x, y + a.y, z + a.z); Spr.pinBlades(ctx, sq, 13 * cam.s * (sc || 1), R.time * 4 + id);
      } else if (a.k === 'tw') {
        var v = Math.sin(R.time * 3 + id * 1.7);
        if (v > 0.2) { var q = R.toScreen(x + a.x, y + a.y, z + a.z); ctx.globalAlpha = v - 0.2; Spr.glow(ctx, q[0], q[1], 17 * cam.s, 'rgba(255,245,180,.95)'); ctx.globalAlpha = 1; }
      }
    }
  }
  // 나무·덤불·꽃은 바람에 살짝 흔들린다
  function swaySpr(sp, x, y, id) {
    var p = R.toScreen(x + 0.5, y + 0.5, 0), sh = Math.sin(R.time * 1.5 + id * 2.1) * 0.04;
    ctx.save(); ctx.transform(1, 0, sh, 1, -sh * p[1], 0); spr(sp, x, y, 0, 1); ctx.restore();
  }
  var SWAY = { tree: 1, bushO: 1, flower: 1 };
  function unitSpr(id, x, y, z, fx, fy, frame, foe, alpha, carry) {
    var sdx = fx - fy, sdy = fx + fy, back = sdy < -0.15, sp = Spr.unit(id, back, frame, foe, carry);
    var p = R.toScreen(x, y, z), f = cam.s / sp.k * USC;
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    if (sdx < 0) {
      ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(-1, 1);
      ctx.drawImage(sp.c, -sp.ox * f, -sp.oy * f, sp.c.width * f, sp.c.height * f);
      ctx.restore();
    } else ctx.drawImage(sp.c, p[0] - sp.ox * f, p[1] - sp.oy * f, sp.c.width * f, sp.c.height * f);
    if (alpha !== undefined) ctx.globalAlpha = 1;
  }
  function shadowAt(x, y, r, a) {
    var p = R.toScreen(x, y, 0);
    ctx.beginPath(); ctx.ellipse(p[0], p[1], r * cam.s, r * 0.5 * cam.s, 0, 0, 6.2832); ctx.fillStyle = 'rgba(20,50,20,' + (a || 0.28) + ')'; ctx.fill();
  }
  function diamond(x, y, w, fill, stroke, lw) {
    var a = R.toScreen(x, y), b = R.toScreen(x + w, y), c = R.toScreen(x + w, y + w), d = R.toScreen(x, y + w);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function ring(x, y, r, fill, stroke, lw, dash) {
    var p = R.toScreen(x, y);
    ctx.beginPath(); ctx.ellipse(p[0], p[1], r * 1.414 * HW * cam.s, r * 1.414 * HH * cam.s, 0, 0, 6.2832);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { if (dash) ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); if (dash) ctx.setLineDash([]); }
  }
  function bar(x, y, z, w, f, col, h) {
    var p = R.toScreen(x, y, z), bw = w * cam.s, bh = (h || 5) * Math.max(0.8, cam.s);
    ctx.fillStyle = 'rgba(30,25,40,.75)'; rr(p[0] - bw / 2 - 1.5, p[1] - 1.5, bw + 3, bh + 3, 3); ctx.fill();
    ctx.fillStyle = col; rr(p[0] - bw / 2, p[1], Math.max(0, bw * f), bh, 2); ctx.fill();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function label(txt, px, py, size, col) {
    ctx.font = '800 ' + size + 'px system-ui,"Malgun Gothic","Apple SD Gothic Neo",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size * 0.28); ctx.strokeStyle = 'rgba(30,25,40,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(txt, px, py);
    ctx.fillStyle = col || '#fff'; ctx.fillText(txt, px, py);
  }
  R.label = label;

  function begin(dt, list) {
    R.time += dt;
    TH = Spr.setTheme(R.th);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dtNow = dt; tick++;
    if (R.shake > 0) { R.shake -= dt; ctx.translate((Math.random() - 0.5) * 8 * R.shake / 0.3, (Math.random() - 0.5) * 8 * R.shake / 0.3); }
    drawSea();
    var g = groundFor(list), p = R.toScreen(0, 0, 0), f = cam.s / g.k;
    ctx.drawImage(g.c, p[0] - g.ox * f, p[1] - g.oy * f, g.c.width * f, g.c.height * f);
    foam();
  }
  // 바다: 얕은 물빛, 밀려오는 물결 고리, 잔물결, 반짝임, 바위
  var skyTh = '', seaPts = null, ROCKS = [[-6, 9], [31, 19], [9, 33], [-8, 25], [22, -7]];
  function drawSea() {
    var s = Spr.sea(), f = cam.s / s.f, t = R.time, cz = Spr.CLIFF, k = cam.s, i, p;
    if (skyTh !== TH.id) { skyTh = TH.id; sky = ctx.createLinearGradient(0, 0, 0, H * dpr); sky.addColorStop(0, TH.sea[0]); sky.addColorStop(0.55, TH.sea[1]); sky.addColorStop(1, TH.sea[2]); }
    var sx = (s.x0 - cam.x) * k + W / 2, sy = (s.y0 - cam.y) * k + H / 2, sw = s.c.width * f, sh = s.c.height * f;
    if (sx > -10 || sy > -10 || sx + sw < W + 10 || sy + sh < H + 10) { ctx.fillStyle = sky; ctx.fillRect(-10, -10, W + 20, H + 20); } // 그림이 화면을 다 못 덮을 때만
    ctx.drawImage(s.c, sx, sy, sw, sh);
    if (!seaPts) { var r = V.rng(41); seaPts = []; for (i = 0; i < 54; i++) { var a = r() * 6.283, d = N * (0.8 + r() * 1.0); seaPts.push({ x: N / 2 + Math.cos(a) * d, y: N / 2 + Math.sin(a) * d, ph: r() * 6.28, sp: i % 3 === 0 }); } }
    var wv = Spr.seaBit(3), tw = Spr.seaBit(4);
    ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round';
    for (i = 0; i < 2; i++) { // 밀려 나가는 물결 고리 (가는 선 네 개)
      var ph = (t * 0.13 + i / 2) % 1, e = 0.5 + ph * 2.8, A = R.toScreen(-e, -e, -cz), B = R.toScreen(N + e, -e, -cz), C = R.toScreen(N + e, N + e, -cz), D = R.toScreen(-e, N + e, -cz);
      ctx.globalAlpha = (1 - ph) * 0.5 * Math.min(1, ph * 6); ctx.lineWidth = Math.max(1.5, (5 - ph * 3) * k);
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.lineTo(D[0], D[1]); ctx.closePath(); ctx.stroke();
    }
    for (i = 0; i < seaPts.length; i++) {
      var w = seaPts[i]; p = R.toScreen(w.x, w.y, -cz);
      if (p[0] < -40 || p[0] > W + 40 || p[1] < -20 || p[1] > H + 20) continue;
      var v = Math.sin(t * (w.sp ? 2.3 : 1.1) + w.ph);
      if (w.sp) {
        if (v < 0.5) continue;
        var r2 = (v - 0.5) * 15 * Math.max(0.7, k); ctx.globalAlpha = 0.95;
        ctx.drawImage(tw, p[0] - r2, p[1] - r2, r2 * 2, r2 * 2);
      } else {
        var wl = 15 * k, dx = Math.sin(t * 0.6 + w.ph) * 7 * k; ctx.globalAlpha = 0.3 + v * 0.22;
        ctx.drawImage(wv, p[0] - wl + dx, p[1] - wl * 0.5, wl * 2, wl);
      }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < ROCKS.length; i++) spr(Spr.seaRock(i % 2), ROCKS[i][0], ROCKS[i][1], -cz + 0.04 * Math.sin(t * 1.3 + i));
  }
  // 벼랑 아래 하얀 물거품
  function foam() {
    var cz = Spr.CLIFF + 0.06, t = R.time, k = cam.s, i, j;
    ctx.globalAlpha = 0.9;
    for (j = 0; j < 2; j++) {
      var sp = Spr.seaBit(j);
      for (i = 0; i < N; i++) {
        var b = 0.14 + 0.07 * Math.sin(t * 1.7 + i * 1.3 + j), p = j ? R.toScreen(N + b, i + 0.5, -cz) : R.toScreen(i + 0.5, N + b, -cz), r = (10 + 3.5 * Math.sin(t * 2.2 + i * 2.2 + j * 2)) * k * 1.6;
        if (p[0] < -40 || p[0] > W + 40 || p[1] > H + 30) continue;
        ctx.drawImage(sp, p[0] - r, p[1] - r * 0.5, r * 2, r);
      }
    }
    ctx.globalAlpha = 1;
  }
  // 땅 + 건물 사이 흙길. 건물 자리가 바뀔 때만 다시 그린다.
  var gcomp = null, gsig = null, gth = '';
  function groundFor(list) {
    var g = Spr.ground(), sig = list.length, i, j, b, d;
    for (i = 0; i < list.length; i++) { b = list[i]; sig = (sig * 31 + b.x * 53 + b.y * 97 + b.t.charCodeAt(0)) | 0; }
    if (sig === gsig && gcomp && gth === TH.id) return gcomp;
    gsig = sig; gth = TH.id;
    if (!gcomp) { gcomp = { c: document.createElement('canvas'), ox: g.ox, oy: g.oy, k: g.k }; gcomp.c.width = g.c.width; gcomp.c.height = g.c.height; }
    var x = gcomp.c.getContext('2d'), k = g.k, nodes = [], paths = [];
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, g.c.width, g.c.height); x.drawImage(g.c, 0, 0);
    x.setTransform(HW * k, HH * k, -HW * k, HH * k, g.ox, g.oy); // 칸 좌표
    for (i = 0; i < list.length; i++) { b = list[i]; d = V.BLD[b.t]; if (d.w >= 2) nodes.push({ x: b.x + d.w / 2, y: b.y + d.w + 0.45, b: b, w: d.w }); }
    var inT = nodes.length ? [0] : [], used = { 0: 1 };
    while (inT.length < nodes.length) { // 가까운 것끼리 잇기
      var best = 1e9, ba = 0, bb = 0;
      for (i = 0; i < inT.length; i++) for (j = 0; j < nodes.length; j++) {
        if (used[j]) continue;
        var dd = Math.abs(nodes[inT[i]].x - nodes[j].x) + Math.abs(nodes[inT[i]].y - nodes[j].y);
        if (dd < best) { best = dd; ba = inT[i]; bb = j; }
      }
      used[bb] = 1; inT.push(bb);
      var A = nodes[ba], B = nodes[bb], sw = A.y > B.y; if (sw) { A = nodes[bb]; B = nodes[ba]; }
      paths.push({ a: sw ? bb : ba, b: sw ? ba : bb, pts: [[A.x, A.y], [A.x, B.y], [B.x, B.y]] });
    }
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (i = 0; i < nodes.length; i++) { // 건물 둘레 다져진 땅
      b = nodes[i]; if (b.b.t === 'camp') continue;
      x.strokeStyle = TH.pad; x.fillStyle = TH.pad; x.lineWidth = 0.5;
      x.strokeRect(b.b.x + 0.12, b.b.y + 0.12, b.w - 0.24, b.w - 0.24); x.fillRect(b.b.x + 0.12, b.b.y + 0.12, b.w - 0.24, b.w - 0.24);
    }
    [[0.86, TH.path[0]], [0.64, TH.path[1]], [0.44, TH.path[2]]].forEach(function (st) {
      x.strokeStyle = st[1]; x.lineWidth = st[0]; x.beginPath();
      for (i = 0; i < paths.length; i++) { var q = paths[i].pts; x.moveTo(q[0][0], q[0][1]); x.lineTo(q[1][0], q[1][1]); x.lineTo(q[2][0], q[2][1]); }
      for (i = 0; i < nodes.length; i++) { x.moveTo(nodes[i].x, nodes[i].y - 0.3); x.lineTo(nodes[i].x, nodes[i].y); }
      x.stroke();
    });
    var r = V.rng(7); // 길 위 잔돌
    for (i = 0; i < paths.length; i++) for (j = 0; j < 5; j++) {
      var pt = paths[i].pts, s = r() < 0.5 ? 0 : 1, u = r(), px = pt[s][0] + (pt[s + 1][0] - pt[s][0]) * u + (r() - 0.5) * 0.3, py = pt[s][1] + (pt[s + 1][1] - pt[s][1]) * u + (r() - 0.5) * 0.3;
      x.fillStyle = j % 2 ? 'rgba(255,245,215,.7)' : 'rgba(150,120,80,.55)'; x.beginPath(); x.arc(px, py, 0.05 + r() * 0.04, 0, 6.2832); x.fill();
    }
    R.paths = paths; R.nodes = nodes; R.pathSig = sig;
    return gcomp;
  }
  // 떠가는 구름 그림자
  function cloudShadows() {
    var bl = Spr.blob();
    for (var i = 0; i < 2; i++) {
      var u = ((R.time * (0.4 + i * 0.13) + i * 19) % 52) - 13, p = R.toScreen(u, 3 + i * 9 + u * 0.25, 0), w = (560 + i * 170) * cam.s;
      ctx.drawImage(bl, p[0] - w / 2, p[1] - w / 4, w, w / 2);
    }
  }
  // ---------- 땅 가장자리 소품 (테마마다 한 번만 자리를 정한다) ----------
  var propTh = '', props = [];
  var PSWAY = { tree: 1, tree2: 1, tree3: 1, bush: 1, flowers: 1 };
  function edgeProps() {
    if (propTh === TH.id) return props;
    propTh = TH.id; props = [];
    var list = Spr.PROPS[TH.id] || Spr.PROPS.meadow, r = V.rng(300 + V.THEME_IDS.indexOf(TH.id) * 17), cand = [], i, x, y, used = new Uint8Array(N * N);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (x < V.B0 || y < V.B0 || x >= V.B1 || y >= V.B1) cand.push(x, y);
    for (i = 0; i < 400 && props.length < 34; i++) {
      var j = Math.floor(r() * cand.length / 2) * 2; x = cand[j]; y = cand[j + 1];
      if (TH.pond && Math.abs(x + 0.5 - TH.pond[0]) < 1.6 && Math.abs(y + 0.5 - TH.pond[1]) < 1.6) continue;
      var bad = false; for (var yy = y - 1; yy <= y + 1 && !bad; yy++) for (var xx = x - 1; xx <= x + 1; xx++) if (xx >= 0 && yy >= 0 && xx < N && yy < N && used[yy * N + xx]) { bad = true; break; }
      if (bad) continue;
      used[y * N + x] = 1;
      var kd = list[Math.floor(r() * list.length)];
      props.push({ k: kd, x: x + (r() - 0.5) * 0.3, y: y + (r() - 0.5) * 0.3, id: i, sw: !!PSWAY[kd] });
    }
    if (TH.pond) { // 샘가 나무
      var pk = TH.id === 'desert' ? ['tree', 'tree3', 'bush'] : ['tree2', 'crystal', 'snowman'];
      [[-1.2, -1.1], [0.6, -1.5], [-1.5, 0.7]].forEach(function (d, n) { var px = TH.pond[0] + d[0] - 0.5, py = TH.pond[1] + d[1] - 0.5; if (px > -0.6 && py > -0.6 && px < N - 0.4 && py < N - 0.4) props.push({ k: pk[n], x: px, y: py, id: 90 + n, sw: !!PSWAY[pk[n]] }); });
    }
    return props;
  }
  function addProps() {
    var P = edgeProps();
    for (var i = 0; i < P.length; i++) item(P[i].x + P[i].y + 0.7, 4, P[i]);
  }
  function drawProp(pp) {
    var sp = Spr.prop(pp.k);
    if (pp.sw) swaySpr(sp, pp.x, pp.y, pp.id); else spr(sp, pp.x, pp.y, 0, 1);
  }

  // ---------- 날씨·빛 (화면 좌표, 미리 만들어 둔 것만 다시 쓴다) ----------
  var AMB = [], ambTh = '', birds = { t: 4, x: 0, y: 0, n: 0, d: 1 };
  for (var ai = 0; ai < 56; ai++) AMB.push({ x: 0, y: 0, vx: 0, vy: 0, r: 0, a: 0, va: 0, ph: 0, c: 0 });
  function ambCount() {
    var area = W * H, a = TH.amb;
    return Math.min(a === 'snow' ? 56 : a === 'sand' ? 30 : a === 'petal' ? 26 : a === 'leaf' ? 18 : 6, Math.round(area / (a === 'snow' ? 8500 : a === 'sand' ? 12000 : a === 'bfly' ? 60000 : 16000)) + 2);
  }
  function ambReset(f, top) {
    var a = TH.amb, rnd = Math.random;
    f.x = rnd() * (W + 80) - 40; f.y = top ? -20 - rnd() * 40 : rnd() * H; f.ph = rnd() * 6.28; f.a = rnd() * 6.28; f.c = Math.floor(rnd() * 3);
    if (a === 'snow') { f.vx = -6 + rnd() * 14; f.vy = 22 + rnd() * 34; f.r = 2 + rnd() * 3.4; }
    else if (a === 'leaf') { f.vx = 18 + rnd() * 26; f.vy = 26 + rnd() * 22; f.r = 6 + rnd() * 3; f.va = (rnd() - 0.5) * 3; }
    else if (a === 'petal') { f.vx = 14 + rnd() * 22; f.vy = 18 + rnd() * 20; f.r = 4 + rnd() * 2.5; f.va = (rnd() - 0.5) * 2.4; }
    else if (a === 'sand') { f.x = top ? -30 - rnd() * 60 : f.x; f.y = rnd() * H; f.vx = 150 + rnd() * 120; f.vy = 6 + rnd() * 10; f.r = 10 + rnd() * 18; }
    else { f.x = 3 + rnd() * (N - 6); f.y = 3 + rnd() * (N - 6); f.vx = rnd() * 6.28; f.r = 0.7 + rnd() * 0.5; f.c = Math.floor(rnd() * 4); }
  }
  var LEAFC = ['#e8603a', '#f2a23a', '#f2c33a'], BFLYC = ['#ffd23f', '#ff9cc4', '#8fd3ff', '#ffffff'];
  function atmos(dt) {
    var a = TH.amb, n = ambCount(), i, f, t = R.time, k = cam.s;
    if (ambTh !== TH.id) { ambTh = TH.id; for (i = 0; i < AMB.length; i++) ambReset(AMB[i], false); }
    // 샘 반짝임
    if (TH.pond) {
      var tw = Spr.seaBit(4);
      for (i = 0; i < 3; i++) { var v = Math.sin(t * 2.1 + i * 2.2); if (v < 0.35) continue; var q = R.toScreen(TH.pond[0] + (i - 1) * 0.35, TH.pond[1] + (i % 2 ? 0.25 : -0.2), 0), rr = (v - 0.35) * 14 * Math.max(0.6, k); ctx.globalAlpha = 0.9; ctx.drawImage(tw, q[0] - rr, q[1] - rr, rr * 2, rr * 2); }
      ctx.globalAlpha = 1;
    }
    if (a === 'bfly') { // 나비 (땅 위 좌표)
      for (i = 0; i < n; i++) {
        f = AMB[i]; f.vx += Math.sin(t * 0.7 + f.ph) * dt * 1.6; f.x += Math.cos(f.vx) * 0.7 * dt; f.y += Math.sin(f.vx) * 0.7 * dt;
        if (f.x < 1 || f.x > N - 1 || f.y < 1 || f.y > N - 1) { f.vx += 3.14; f.x = Math.max(1, Math.min(N - 1, f.x)); f.y = Math.max(1, Math.min(N - 1, f.y)); }
        var bp = R.toScreen(f.x, f.y, 0.9 + Math.sin(t * 2 + f.ph) * 0.25), fl = Math.abs(Math.sin(t * 14 + f.ph)), bs = 5 * Math.max(0.6, k);
        if (bp[0] < -20 || bp[0] > W + 20 || bp[1] < -20 || bp[1] > H + 20) continue;
        ctx.fillStyle = BFLYC[f.c];
        ctx.beginPath(); ctx.ellipse(bp[0] - bs * 0.55 * fl, bp[1], bs * 0.6 * fl + 0.5, bs * 0.8, 0.3, 0, 6.2832); ctx.ellipse(bp[0] + bs * 0.55 * fl, bp[1], bs * 0.6 * fl + 0.5, bs * 0.8, -0.3, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#4a3424'; ctx.fillRect(bp[0] - 0.6, bp[1] - bs * 0.6, 1.2, bs * 1.2);
      }
    }
    // 테마 빛깔 + 가장자리 그늘 (작은 그림 한 장을 늘려서)
    ctx.drawImage(Spr.vignette(TH.tint), -12, -12, W + 24, H + 24);
    if (a === 'snow' || a === 'leaf' || a === 'petal') {
      var img = a === 'snow' ? Spr.flake(2) : a === 'petal' ? Spr.flake(1) : null;
      for (i = 0; i < n; i++) {
        f = AMB[i]; f.y += f.vy * dt; f.x += (f.vx + Math.sin(t * 1.3 + f.ph) * 18) * dt; f.a += f.va * dt;
        if (f.y > H + 20 || f.x > W + 40 || f.x < -60) ambReset(f, true);
        if (a === 'snow') { ctx.globalAlpha = 0.85; ctx.drawImage(img, f.x - f.r * 1.6, f.y - f.r * 1.6, f.r * 3.2, f.r * 3.2); continue; }
        var src = a === 'leaf' ? Spr.leafCol(LEAFC[f.c]) : img, cs = Math.cos(f.a), sn = Math.sin(f.a), fx2 = a === 'petal' ? Math.cos(t * 3 + f.ph) : 1;
        ctx.save(); ctx.transform(cs * fx2, sn * fx2, -sn, cs, f.x, f.y); ctx.globalAlpha = 0.92; ctx.drawImage(src, -f.r, -f.r, f.r * 2, f.r * 2); ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (a === 'sand') {
      ctx.beginPath();
      for (i = 0; i < n; i++) {
        f = AMB[i]; f.x += f.vx * dt; f.y += (f.vy + Math.sin(t * 2 + f.ph) * 10) * dt;
        if (f.x > W + 40 || f.y > H + 10) ambReset(f, true);
        ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.r, f.y - f.r * 0.08);
      }
      ctx.strokeStyle = 'rgba(255,244,214,.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
    }
    // 새 떼: 가끔 하늘을 가로지른다
    birds.t -= dt;
    if (birds.t <= 0 && birds.n === 0) { birds.n = 3; birds.d = Math.random() < 0.5 ? 1 : -1; birds.x = birds.d > 0 ? -60 : W + 60; birds.y = H * (0.12 + Math.random() * 0.25); }
    if (birds.n) {
      birds.x += birds.d * 70 * dt; birds.y -= 6 * dt;
      ctx.strokeStyle = TH.id === 'snow' ? 'rgba(60,70,100,.75)' : 'rgba(50,40,50,.7)'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.beginPath();
      for (i = 0; i < birds.n; i++) {
        var bx = birds.x - birds.d * i * 22, by = birds.y + (i % 2 ? 10 : -4) * (i ? 1 : 0) + i * 6, wf = Math.sin(t * 9 + i * 1.7) * 5, ws = 7;
        ctx.moveTo(bx - ws, by - wf); ctx.quadraticCurveTo(bx - ws * 0.4, by - wf * 0.4 - 2, bx, by); ctx.quadraticCurveTo(bx + ws * 0.4, by - wf * 0.4 - 2, bx + ws, by - wf);
      }
      ctx.stroke();
      if (birds.x < -120 || birds.x > W + 120) { birds.n = 0; birds.t = 10 + Math.random() * 12; }
    }
  }
  // 재사용하는 효과 조각 (발자국 먼지, 콩 별)
  function fxp(kind, x, y, z, vx, vy, vz, g, life, col, size) {
    if (R.fx.length > 300) return;
    var f = POOL.pop() || {};
    f.k = kind; f.x = x; f.y = y; f.z = z; f.vx = vx; f.vy = vy; f.vz = vz; f.g = g; f.life = life; f.max = life; f.col = col; f.size = size; f.el = null;
    R.fx.push(f);
  }
  // 마을 사람: 흙길을 따라 오가며 열매·이슬을 나른다 (보기만 하는 꾸밈)
  var vils = [], vilSig = null;
  function stepVils(dt) {
    var P = R.paths || [], want = Math.min(6, P.length), i, v;
    if (R.pathSig !== vilSig) { vilSig = R.pathSig; vils.length = 0; }
    while (vils.length < want) { i = vils.length; vils.push({ t: i % 2 ? 'vilB' : 'vilA', pi: (i * 3) % P.length, rev: i % 2 === 1, d: Math.random() * 2, wait: 0, x: 0, y: 0, fx: 1, fy: 0, id: i, carry: '' }); }
    for (i = 0; i < vils.length; i++) {
      v = vils[i];
      var pa = P[v.pi], q = pa.pts, a = v.rev ? q[2] : q[0], m = q[1], b = v.rev ? q[0] : q[2];
      var l1 = Math.abs(m[0] - a[0]) + Math.abs(m[1] - a[1]), l2 = Math.abs(b[0] - m[0]) + Math.abs(b[1] - m[1]);
      if (v.wait > 0) v.wait -= dt; else v.d += dt * 1.05;
      if (v.d >= l1 + l2) { // 도착: 잠깐 쉬고 다음 길로
        var at = v.rev ? pa.a : pa.b, nx = [], src = R.nodes[at].b.t;
        for (var j = 0; j < P.length; j++) if (P[j].a === at || P[j].b === at) nx.push(j);
        var pick = nx[Math.floor(Math.random() * nx.length)]; if (pick === v.pi && nx.length > 1) pick = nx[(nx.indexOf(pick) + 1) % nx.length];
        v.pi = pick; v.rev = P[pick].b === at; v.d = 0; v.wait = 0.8 + Math.random() * 2.2;
        v.carry = src === 'farm' ? 'fruit' : src === 'well' ? 'dew' : '';
        v.x = b[0]; v.y = b[1]; continue;
      }
      var s0 = v.d < l1 ? a : m, s1 = v.d < l1 ? m : b, sl = v.d < l1 ? l1 : l2, u = sl > 0 ? (v.d < l1 ? v.d : v.d - l1) / sl : 0;
      v.x = s0[0] + (s1[0] - s0[0]) * u; v.y = s0[1] + (s1[1] - s0[1]) * u;
      if (sl > 0.01) { v.fx = Math.sign(s1[0] - s0[0]); v.fy = Math.sign(s1[1] - s0[1]); }
      v.fr = v.wait > 0 ? 0 : Math.floor(v.d * 4.5) % 4;
    }
    return vils;
  }

  var items = [], nItems = 0, wallGrid = new Uint8Array(N * N);
  function item(d, kind, ref, a, b) {
    var it = items[nItems] || (items[nItems] = {});
    it.d = d; it.kind = kind; it.ref = ref; it.a = a; it.b = b; nItems++;
  }
  function sortItems() { items.length = nItems; items.sort(function (p, q) { return p.d - q.d; }); }
  function wallVar(x, y) { return (x + 1 < N && wallGrid[y * N + x + 1] ? 1 : 0) | (y + 1 < N && wallGrid[(y + 1) * N + x] ? 2 : 0); }

  // ---------- 내 마을 ----------
  var bubbleFruit = null;
  function bubble(px, py, res, s) {
    ctx.beginPath(); ctx.arc(px, py, 15 * s, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); ctx.strokeStyle = 'rgba(60,50,80,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px - 5 * s, py + 13 * s); ctx.lineTo(px, py + 21 * s); ctx.lineTo(px + 5 * s, py + 13 * s); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    resIcon(px, py, res, 9 * s);
  }
  function resIcon(px, py, res, r) {
    if (res === 'fruit') {
      var g = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.1, px, py, r); g.addColorStop(0, '#ff9a8a'); g.addColorStop(0.5, '#e8443a'); g.addColorStop(1, '#a8241c');
      ctx.beginPath(); ctx.arc(px, py + r * 0.1, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + r * 0.45, py - r * 0.95, r * 0.5, r * 0.25, -0.5, 0, 6.2832); ctx.fillStyle = '#4fa646'; ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(px, py - r * 1.3); ctx.quadraticCurveTo(px + r * 1.3, py + r * 0.3, px, py + r); ctx.quadraticCurveTo(px - r * 1.3, py + r * 0.3, px, py - r * 1.3);
      var g2 = ctx.createRadialGradient(px - r * 0.3, py, r * 0.1, px, py, r * 1.3); g2.addColorStop(0, '#e4f6ff'); g2.addColorStop(0.5, '#58bdf2'); g2.addColorStop(1, '#2b86c9');
      ctx.fillStyle = g2; ctx.fill();
    }
  }
  R.resIcon = function (c2, px, py, res, r) { var o = ctx; ctx = c2; resIcon(px, py, res, r); ctx = o; };

  R.home = function (dt, H0) { // H0: { sel, move:{b,x,y,ok}, ghost:{t,x,y,ok} }
    R.th = V.S.theme || 'meadow';
    begin(dt, V.S.b);
    var S = V.S, bs = S.b, now = V.now(), i, b;
    wallGrid.fill(0);
    for (i = 0; i < bs.length; i++) if (bs[i].t === 'wall' && !(H0.move && H0.move.b === bs[i])) wallGrid[bs[i].y * N + bs[i].x] = 1;
    if (H0.move || H0.ghost) { // 지을 수 있는 땅 격자
      ctx.globalAlpha = 0.22;
      for (i = V.B0; i <= V.B1; i++) {
        var a = R.toScreen(i, V.B0), c = R.toScreen(i, V.B1), d = R.toScreen(V.B0, i), e = R.toScreen(V.B1, i);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.moveTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    var rb = H0.ghost || H0.sel;
    if (rb && V.BLD[rb.t].def) {
      var rd = V.BLD[rb.t].def, rw = V.BLD[rb.t].w, rx = (H0.move && H0.move.b === rb ? H0.move.x : rb.x) + rw / 2, ry = (H0.move && H0.move.b === rb ? H0.move.y : rb.y) + rw / 2;
      ring(rx, ry, rd.range, 'rgba(255,255,255,.1)', 'rgba(255,255,255,.7)', 1.5, [6, 5]);
      if (rd.min) ring(rx, ry, rd.min, 'rgba(255,90,90,.12)', 'rgba(255,90,90,.5)', 1, [3, 4]);
    }
    nItems = 0;
    for (i = 0; i < bs.length; i++) {
      b = bs[i];
      var w = V.BLD[b.t].w, mv = H0.move && H0.move.b === b;
      item((mv ? H0.move.x + H0.move.y : b.x + b.y) + w + (w === 1 ? -0.3 : 0), 0, b);
    }
    if (H0.ghost) item(H0.ghost.x + H0.ghost.y + V.BLD[H0.ghost.t].w, 2, H0.ghost);
    var camps = homeArmy();
    for (i = 0; i < camps.length; i++) item(camps[i].x + camps[i].y + 0.2, 1, camps[i]);
    var vl = stepVils(dt);
    for (i = 0; i < vl.length; i++) item(vl[i].x + vl[i].y + 0.2, 3, vl[i]);
    addProps();
    sortItems();
    for (i = 0; i < nItems; i++) {
      var it = items[i];
      if (it.kind === 0) homeBld(it.ref, H0, now);
      else if (it.kind === 1) { var u = it.ref; shadowAt(u.x, u.y, 7); unitSpr(u.t, u.x, u.y, 0, u.fx, u.fy, u.fr, false); }
      else if (it.kind === 4) drawProp(it.ref);
      else if (it.kind === 3) { var vv = it.ref; shadowAt(vv.x, vv.y, 6); unitSpr(vv.t, vv.x, vv.y, 0, vv.fx, vv.fy, vv.fr || 0, false, undefined, vv.carry); }
      else { var g = it.ref, gw = V.BLD[g.t].w; diamond(g.x, g.y, gw, g.ok ? 'rgba(120,255,120,.45)' : 'rgba(255,80,80,.5)', '#fff', 2); bldSpr(Spr.bld(g.t, 1, 0), g.x, g.y, 0, 1, 0, false, 0.8); }
    }
    cloudShadows();
    atmos(dt);
    // 건물 위 표시(공사 시간, 모으기 풍선)
    for (i = 0; i < bs.length; i++) {
      b = bs[i];
      var d2 = V.BLD[b.t], cx = b.x + d2.w / 2, cy = b.y + d2.w / 2;
      if (H0.move && H0.move.b === b) continue;
      if (b.up) {
        var f = Math.max(0, Math.min(1, (now - b.us) / Math.max(1, b.up - b.us))), p = R.toScreen(cx, cy, d2.w === 3 ? 2.6 : 1.9);
        bar(cx, cy, d2.w === 3 ? 2.6 : 1.9, 54, f, '#ffd23f', 6);
        label(V.fmtTime((b.up - now) / 1000), p[0], p[1] - 11 * Math.max(0.8, cam.s), Math.max(11, 13 * Math.min(1.3, cam.s + 0.3)));
      } else if (d2.prod) {
        var st = V.stored(b);
        if (st >= Math.max(8, V.prodCap(b.lv) * 0.04)) {
          var q = R.toScreen(cx, cy, 1.7), full = st >= V.prodCap(b.lv) - 1, sc = Math.max(0.75, Math.min(1.2, cam.s + 0.25));
          var by = q[1] + Math.sin(R.time * 3 + b.id) * 3 - (full ? Math.abs(Math.sin(R.time * 5)) * 5 : 0);
          bubble(q[0], by, d2.prod, sc);
          var tw2 = Math.sin(R.time * 4 + b.id * 1.3); // 반짝
          if (tw2 > 0.3) { ctx.globalAlpha = (tw2 - 0.3) * 1.4; Spr.star(ctx, q[0] + 10 * sc, by - 11 * sc, 4.5 * sc * tw2, '#fff'); ctx.globalAlpha = 1; }
        }
      }
    }
    drawFx(dt);
  };
  function homeBld(b, H0, now) {
    var d = V.BLD[b.t], w = d.w, mv = H0.move && H0.move.b === b, x = mv ? H0.move.x : b.x, y = mv ? H0.move.y : b.y;
    var sel = H0.sel === b;
    if (mv) diamond(x, y, w, H0.move.ok ? 'rgba(120,255,120,.45)' : 'rgba(255,80,80,.5)', '#fff', 2);
    else if (sel) diamond(x, y, w, 'rgba(255,255,255,.35)', '#fff', 2);
    var pop = b._pop ? Math.min(0.6, Math.max(0, b._pop - R.time)) : 0, sc = 1 + (pop > 0 ? Math.sin(pop * 12) * 0.08 * pop * 2 : 0) + (sel && !mv ? Math.sin(R.time * 5) * 0.012 : 0), z = mv ? 0.18 : 0;
    if (b.lv < 1) { spr(Spr.found(w), x, y, z, sc); spr(Spr.scaffold(w), x, y, z, sc); }
    else {
      if (SWAY[b.t] && !mv && sc === 1) swaySpr(Spr.bld(b.t, b.lv, 0), x, y, b.id);
      else bldSpr(Spr.bld(b.t, b.lv, b.t === 'wall' ? wallVar(x, y) : 0), x, y, z, sc, b.id, !b.up);
      if (b.up) spr(Spr.scaffold(w), x, y, z, sc);
      if (b.t === 'camp') fire(x + 1.6, y + 1.6);
    }
    if (b.up && w > 1) { // 뚝딱뚝딱 일꾼
      var ph = (R.time * 2.4 + b.id) % 1, fr = ph < 0.4 ? 4 : ph < 0.6 ? 5 : 6;
      shadowAt(x + w + 0.05, y + w * 0.45, 7);
      unitSpr('work', x + w + 0.05, y + w * 0.45, 0, -1, 0.2, fr, false);
      if (fr === 6 && !b._tk) { b._tk = 1; if (Math.random() < 0.5) R.puff(x + w - 0.2, y + w * 0.5, 0.5, 1, '#e9d9b8'); } else if (fr !== 6) b._tk = 0;
    }
  }
  function fire(x, y) {
    var p = R.toScreen(x, y, 0.12), s = cam.s, fl = Math.sin(R.time * 11) * 1.5 + Math.sin(R.time * 17) * 1;
    Spr.glow(ctx, p[0], p[1] - 6 * s, 26 * s, 'rgba(255,170,60,.35)');
    ctx.beginPath(); ctx.moveTo(p[0] - 7 * s, p[1]); ctx.quadraticCurveTo(p[0] - 8 * s, p[1] - 10 * s, p[0] + fl * s * 0.5, p[1] - (20 + fl) * s); ctx.quadraticCurveTo(p[0] + 8 * s, p[1] - 10 * s, p[0] + 7 * s, p[1]); ctx.closePath(); ctx.fillStyle = '#ff8a2a'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(p[0] - 4 * s, p[1]); ctx.quadraticCurveTo(p[0] - 4 * s, p[1] - 6 * s, p[0] - fl * s * 0.4, p[1] - (12 + fl * 0.6) * s); ctx.quadraticCurveTo(p[0] + 4 * s, p[1] - 6 * s, p[0] + 4 * s, p[1]); ctx.closePath(); ctx.fillStyle = '#ffe14a'; ctx.fill();
  }
  var armyKey = '', armyList = [];
  function homeArmy() {
    var S = V.S, key = '', camps = [], i;
    for (i = 0; i < S.b.length; i++) if (S.b[i].t === 'camp' && S.b[i].lv > 0) { camps.push(S.b[i]); key += S.b[i].x + ',' + S.b[i].y + ';'; }
    V.TROOP_IDS.forEach(function (t) { key += (S.army[t] || 0) + '.'; });
    if (key !== armyKey) {
      armyKey = key; armyList = [];
      var all = [];
      V.TROOP_IDS.forEach(function (t) { for (var k = 0; k < (S.army[t] || 0); k++) all.push(t); });
      var r = V.rng(7), per = 13;
      for (i = 0; i < all.length && camps.length; i++) {
        var c = camps[i % camps.length], k = Math.floor(i / camps.length);
        if (k >= per) continue;
        var th = -0.5 + k * 0.48 + (k >= 7 ? 0.24 : 0), rad = k >= 7 ? 1.22 : 0.82;
        var ux = c.x + 1.6 + Math.cos(th) * rad, uy = c.y + 1.6 + Math.sin(th) * rad;
        armyList.push({ t: all[i], x: ux, y: uy, fx: c.x + 1.6 - ux, fy: c.y + 1.6 - uy, fr: 0, ph: r() * 6 });
      }
    }
    for (i = 0; i < armyList.length; i++) armyList[i].fr = (Math.sin(R.time * 2 + armyList[i].ph) > 0.6) ? 1 : 0;
    return armyList;
  }

  // ---------- 습격 ----------
  R.battle = function (dt, B, o) { // o: { alpha(보간), ranges, foe, zoneT, selDef, theme }
    R.th = o.theme || 'meadow';
    begin(dt, B.blds);
    var bs = B.blds, us = B.units, i, b, u, al = o.alpha === undefined ? 1 : o.alpha;
    if (B !== starB) { starB = B; starN = B.stars; } else if (B.stars > starN) { starN = B.stars; awardStar(starN); }
    wallGrid.fill(0);
    for (i = 0; i < bs.length; i++) if (bs[i].t === 'wall' && !bs[i].dead) wallGrid[bs[i].y * N + bs[i].x] = 1;
    if (o.zoneT > 0) {
      ctx.globalAlpha = Math.min(0.5, o.zoneT);
      ctx.fillStyle = '#ff4a4a';
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (B.zone[y * N + x]) { var a = R.toScreen(x, y), c = R.toScreen(x + 1, y), d = R.toScreen(x + 1, y + 1), e = R.toScreen(x, y + 1); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    if (o.ranges) for (i = 0; i < bs.length; i++) {
      b = bs[i]; if (b.dead || !b.def) continue;
      var col = b.t === 'rocket' ? '120,170,255' : b.t === 'fount' ? '80,200,255' : '255,255,255';
      ring(b.cx, b.cy, b.def.range, 'rgba(' + col + ',.07)', 'rgba(' + col + ',.55)', 1.5, [6, 5]);
      if (b.def.min) ring(b.cx, b.cy, b.def.min, 'rgba(255,90,90,.12)', 'rgba(255,90,90,.5)', 1, [3, 4]);
    }
    nItems = 0;
    for (i = 0; i < bs.length; i++) {
      b = bs[i];
      if (b.dead && !b.counted) continue;
      if (b.hidden && !B.showTraps) continue;
      item(b.x + b.y + b.w + (b.w === 1 ? -0.3 : 0), 0, b);
    }
    for (i = 0; i < us.length; i++) { u = us[i]; item(u.x + u.y + (u.air ? 1.6 : 0.2), 1, u); }
    addProps();
    sortItems();
    for (i = 0; i < nItems; i++) {
      var it = items[i];
      if (it.kind === 0) {
        b = it.ref;
        if (b.dead) { spr(Spr.rubble(b.w), b.x, b.y, 0); continue; }
        var sh = b.shake > 0 ? Math.sin(b.shake * 60) * 0.02 : 0, wb = b.flash > 0 ? Math.sin(R.time * 40 + b.id) * 0.04 : 0;
        if (b.hidden) ctx.globalAlpha = 0.6;
        if (SWAY[b.t]) swaySpr(Spr.bld(b.t, b.lv, 0), b.x, b.y, b.id);
        else bldSpr(Spr.bld(b.t, b.lv, b.t === 'wall' ? wallVar(b.x, b.y) : 0), b.x + sh, b.y - sh, 0, 1 + wb, b.id, true, undefined, (1 - wb) / (1 + wb));
        ctx.globalAlpha = 1;
        if (b.hp < b.max * 0.45 && b.w > 1 && R.fx.length < 200 && Math.random() < dt * 2) R.fx.push({ k: 'smoke', x: b.cx + (Math.random() - 0.5) * 0.8, y: b.cy + (Math.random() - 0.5) * 0.8, z: 0.9, vx: 0.2, vy: -0.2, vz: 0.7, life: 1.6, max: 1.6, col: '#6e6862', size: 6 });
        if (b.t === 'camp') fire(b.x + 1.6, b.y + 1.6);
      } else if (it.kind === 4) drawProp(it.ref);
      else {
        u = it.ref;
        var x2 = u.px + (u.x - u.px) * al, y2 = u.py + (u.y - u.py) * al, z = u.air ? 1.45 + Math.sin(R.time * 3 + u.id) * 0.08 : 0;
        var grow = Math.min(1, (B.clock - u.born) / 0.25);
        if (grow < 1) z += (1 - grow) * 1.2;
        shadowAt(x2, y2, (u.t === 'bear' ? 12 : u.t === 'rock' ? 10 : 7) * (u.air ? 0.8 : 1), u.air ? 0.2 : 0.28);
        var fr = u.atkT > 0 ? (u.atkT > 0.22 ? 4 : u.atkT > 0.1 ? 5 : 6) : u.moving ? Math.floor(u.walk) % 4 : 0;
        unitSpr(u.t, x2, y2, z, u.fx, u.fy, fr, o.foe);
        if (!u.air && u.moving) { // 발자국 먼지
          var stp = Math.floor(u.walk); if (stp !== u._st) { u._st = stp; if ((stp & 1) === 0 && R.fx.length < 170) fxp('dust', x2 - u.fx * 0.15, y2 - u.fy * 0.15, 0.05, -u.fx * 0.3, -u.fy * 0.3, 0.35, 0, 0.42, TH.dust, u.t === 'bear' || u.t === 'rock' ? 6 : 3.6); }
        }
        if (u.slowT > 0) { var sp2 = R.toScreen(x2, y2, z + 0.2); ctx.fillStyle = 'rgba(90,190,255,.4)'; ctx.beginPath(); ctx.arc(sp2[0], sp2[1], 9 * cam.s, 0, 6.2832); ctx.fill(); }
      }
    }
    cloudShadows();
    atmos(dt);
    // 체력 막대
    for (i = 0; i < bs.length; i++) { b = bs[i]; if (!b.dead && b.hp < b.max && b.cat !== 'trap') bar(b.cx, b.cy, b.w === 1 ? 0.95 : b.w === 3 ? 2.9 : (b.t === 'bell' ? 3.2 : 2.1), b.w === 1 ? 20 : 40, b.hp / b.max, b.cat === 'wall' ? '#c9d2e0' : '#ff6b5a', 4); }
    for (i = 0; i < us.length; i++) { u = us[i]; if (u.hp < u.max) bar(u.px + (u.x - u.px) * al, u.py + (u.y - u.py) * al, (u.air ? 1.45 : 0) + 1.25 * Spr.LOOK[u.t].s, 22, Math.max(0, u.hp / u.max), '#5fe06a', 3.5); }
    // 날아가는 것
    var sh2 = B.shots;
    for (i = 0; i < sh2.length; i++) {
      var s = sh2[i], p = R.toScreen(s.x, s.y, s.z), k = cam.s;
      if (s.k !== 'fw' && (tick + i) % 2 === 0 && R.fx.length < 240) R.fx.push({ k: 'spark', x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, life: 0.24, max: 0.24, col: TRAIL[s.k] || '#fff', size: s.k === 'pump' ? 5 : 2.6 });
      if (s.k === 'stone' || s.k === 'peb') { ball2(p[0], p[1], (s.k === 'stone' ? 4.5 : 3) * k, '#8f8f95'); }
      else if (s.k === 'pump') { shadowAt(s.x, s.y, 6, 0.2); ball2(p[0], p[1], 8 * k, '#f08a2c'); }
      else if (s.k === 'fw') { Spr.glow(ctx, p[0], p[1], 12 * k, 'rgba(255,220,90,.8)'); ball2(p[0], p[1], 3.5 * k, '#e8443a'); if (Math.random() < 0.6) R.fx.push({ k: 'spark', x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, life: 0.3, max: 0.3, col: '#ffe14a', size: 3 }); }
      else if (s.k === 'orb') { Spr.glow(ctx, p[0], p[1], 14 * k, 'rgba(120,230,255,.8)'); ball2(p[0], p[1], 4 * k, '#bff3ff'); }
      else if (s.k === 'drop') { ctx.beginPath(); ctx.moveTo(p[0], p[1] - 9 * k); ctx.quadraticCurveTo(p[0] + 7 * k, p[1] + 2 * k, p[0], p[1] + 6 * k); ctx.quadraticCurveTo(p[0] - 7 * k, p[1] + 2 * k, p[0], p[1] - 9 * k); ctx.fillStyle = '#58bdf2'; ctx.fill(); ctx.strokeStyle = 'rgba(30,60,120,.5)'; ctx.lineWidth = 1; ctx.stroke(); }
    }
    if (o.ghostU) { ctx.globalAlpha = 0.6; unitSpr(o.ghostU.t, o.ghostU.x, o.ghostU.y, 0, 1, 1, 0, o.foe); ctx.globalAlpha = 1; }
    drawFx(dt);
  };
  var TRAIL = { stone: '#e4e4ea', peb: '#f0e6d0', pump: '#ffc27a', orb: '#bff3ff', drop: '#bfe9ff' };
  // 별을 땄을 때: 큰 별이 위쪽 별 칸으로 날아간다
  var starB = null, starN = 0;
  function awardStar(n) {
    var el = document.querySelectorAll('#bStars em')[n - 1], rc = el ? el.getBoundingClientRect() : null, ok = rc && rc.width > 0;
    R.fx.push({ k: 'hud', res: 'star', sx: W / 2, sy: H * 0.45, cx: W / 2 + 60, cy: H * 0.2, tx: ok ? rc.left + rc.width / 2 : W / 2, ty: ok ? rc.top + rc.height / 2 : 20, life: 1.1, max: 1.1, size: 34, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, el: ok ? el : null });
    for (var i = 0; i < 10; i++) { var a = i * 0.628; R.fx.push({ k: 'hud', res: 'star', sx: W / 2, sy: H * 0.45, cx: W / 2 + Math.cos(a) * 90, cy: H * 0.45 + Math.sin(a) * 90, tx: W / 2 + Math.cos(a) * 150, ty: H * 0.45 + Math.sin(a) * 150, life: 0.6, max: 0.6, size: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }); }
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function ball2(x, y, r, col) {
    var g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, Spr.shade(col, 0.5)); g.addColorStop(0.5, col); g.addColorStop(1, Spr.shade(col, -0.4));
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
  }

  // ---------- 효과 ----------
  R.puff = function (x, y, z, n, col) {
    n = Math.min(n, Math.max(0, 320 - R.fx.length));
    for (var i = 0; i < n; i++) R.fx.push({ k: 'dust', x: x + (Math.random() - 0.5) * 0.5, y: y + (Math.random() - 0.5) * 0.5, z: z || 0.2, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2, vz: 0.5 + Math.random() * 0.9, life: 0.7, max: 0.7, col: col || '#d9cfc0', size: 7 + Math.random() * 7 });
  };
  R.stars = function (x, y, z, n, col) {
    n = Math.min(n, Math.max(0, 320 - R.fx.length));
    for (var i = 0; i < n; i++) R.fx.push({ k: 'star', x: x, y: y, z: z || 0.5, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, vz: 2 + Math.random() * 2.5, g: 7, life: 0.8, max: 0.8, col: col || '#ffd23f', size: 5 + Math.random() * 4 });
  };
  R.text = function (x, y, z, txt, col, size) { R.fx.push({ k: 'txt', x: x, y: y, z: z || 1, vx: 0, vy: 0, vz: 1.1, life: 1.1, max: 1.1, txt: txt, col: col || '#fff', size: size || 15 }); };
  R.ringFx = function (x, y, r, col) { R.fx.push({ k: 'ring', x: x, y: y, z: 0, r: r, life: 0.45, max: 0.45, col: col, vx: 0, vy: 0, vz: 0 }); };
  R.fly = function (x, y, res, n) { // 자원이 포물선을 그리며 위쪽 숫자 칸으로
    var el = document.getElementById(res === 'fruit' ? 'chFruit' : 'chDew'), rc = el ? el.getBoundingClientRect() : null, s = R.toScreen(x, y, 1), i;
    if (rc && rc.width > 0) {
      for (i = 0; i < n; i++) R.fx.push({ k: 'hud', res: res, sx: s[0], sy: s[1], cx: s[0] + (Math.random() - 0.5) * 190, cy: s[1] - 50 - Math.random() * 110, tx: rc.left + 18, ty: rc.top + rc.height / 2, life: 0.62 + i * 0.07, max: 0.62 + i * 0.07, size: 7, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, el: el });
      R.stars(x, y, 1, 3, res === 'fruit' ? '#ffb3a8' : '#bfe9ff'); R.ringFx(x, y, 1.1, res === 'fruit' ? '#ffd9a0' : '#bfe9ff');
      return;
    }
    for (i = 0; i < n; i++) R.fx.push({ k: 'res', res: res, x: x, y: y, z: 0.8, vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4, vz: 3 + Math.random() * 2, g: 9, life: 0.7 + Math.random() * 0.2, max: 0.9, size: 7 });
  };
  // 다 지었을 때: 빛기둥 + 반짝이 고리
  R.sparkRing = function (x, y, w) {
    R.fx.push({ k: 'beam', x: x, y: y, z: 0, w: w, vx: 0, vy: 0, vz: 0, life: 0.9, max: 0.9 });
    R.ringFx(x, y, w * 1.1, '#fff3a8'); R.fx.push({ k: 'ring', x: x, y: y, z: 0, r: w * 1.6, life: 0.7, max: 0.7, col: '#ffd23f', vx: 0, vy: 0, vz: 0 });
    for (var i = 0; i < 12; i++) { var a = i * 0.5236; R.fx.push({ k: 'star', x: x + Math.cos(a) * w * 0.5, y: y + Math.sin(a) * w * 0.5, z: 0.3, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, vz: 2.6, g: 5, life: 0.9, max: 0.9, col: i % 2 ? '#fff7b0' : '#ffd23f', size: 5 }); }
  };
  // 꽃가루 (성을 올렸을 때)
  var CONF = ['#ff5a7a', '#ffd23f', '#4fb0f0', '#62c84f', '#c58bff'];
  R.confetti = function (x, y, z) {
    for (var i = 0; i < 26; i++) { var a = Math.random() * 6.283, sp = 0.8 + Math.random() * 2.2; fxp('conf', x, y, z, Math.cos(a) * sp, Math.sin(a) * sp, 2.5 + Math.random() * 3, 4.5, 1.4 + Math.random() * 0.6, CONF[i % 5], 4 + Math.random() * 2.5); }
  };
  R.clearFx = function () { R.fx.length = 0; };
  function drawFx(dt) {
    var fx = R.fx, w = 0;
    for (var i = 0; i < fx.length; i++) {
      var f = fx[i];
      f.life -= dt; if (f.life <= 0) { if (f.el) bump(f.el); if (POOL.length < 300) POOL.push(f); continue; }
      fx[w++] = f;
      if (f.k === 'hud') { // 화면 좌표로 날아가는 것
        var hu = 1 - f.life / f.max, he = hu * hu * (3 - 2 * hu), hm = 1 - he, hx = hm * hm * f.sx + 2 * hm * he * f.cx + he * he * f.tx, hy = hm * hm * f.sy + 2 * hm * he * f.cy + he * he * f.ty, hs = f.size * Math.min(1, hu * 6) * (1.3 - he * 0.5);
        if (f.res === 'star') { Spr.glow(ctx, hx, hy, hs * 1.8, 'rgba(255,240,150,.5)'); Spr.star(ctx, hx, hy, hs, '#ffd23f'); }
        else { ctx.beginPath(); ctx.arc(hx, hy, hs * 1.5, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill(); resIcon(hx, hy, f.res, hs); }
        continue;
      }
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.g) f.vz -= f.g * dt;
      var a = Math.min(1, f.life / f.max * 1.8), p = R.toScreen(f.x, f.y, f.z), k = Math.max(0.6, cam.s);
      ctx.globalAlpha = a;
      if (f.k === 'dust') { var dr = f.size * k * (1.4 - f.life / f.max * 0.7) * 1.3; ctx.drawImage(Spr.puff(f.col), p[0] - dr, p[1] - dr, dr * 2, dr * 2); }
      else if (f.k === 'smoke') { var sr = f.size * k * (0.9 + (1 - f.life / f.max) * 1.8); ctx.globalAlpha = Math.min(1, f.life / f.max * 1.6) * Math.min(1, (f.max - f.life) * 3) * 0.6; ctx.drawImage(Spr.puff(f.col), p[0] - sr, p[1] - sr, sr * 2, sr * 2); }
      else if (f.k === 'beam') {
        var bw = f.w * HW * cam.s * 0.9, bh = 190 * cam.s, bg = ctx.createLinearGradient(0, p[1] - bh, 0, p[1]);
        bg.addColorStop(0, 'rgba(255,245,170,0)'); bg.addColorStop(1, 'rgba(255,245,170,.75)');
        ctx.globalAlpha = Math.min(1, f.life / f.max * 2); ctx.fillStyle = bg; ctx.fillRect(p[0] - bw, p[1] - bh, bw * 2, bh);
      }
      else if (f.k === 'star') Spr.star(ctx, p[0], p[1], f.size * k, f.col);
      else if (f.k === 'conf') { var cw = f.size * k, ch = cw * (0.25 + Math.abs(Math.sin(f.life * 9 + f.size))); ctx.fillStyle = f.col; ctx.fillRect(p[0] - cw / 2, p[1] - ch / 2, cw, ch); }
      else if (f.k === 'spark') { ctx.beginPath(); ctx.arc(p[0], p[1], f.size * k * a, 0, 6.2832); ctx.fillStyle = f.col; ctx.fill(); }
      else if (f.k === 'res') resIcon(p[0], p[1], f.res, f.size * k);
      else if (f.k === 'txt') label(f.txt, p[0], p[1], f.size * Math.max(0.85, Math.min(1.4, cam.s + 0.3)), f.col);
      else if (f.k === 'ring') { var t = 1 - f.life / f.max; ctx.globalAlpha = a * 0.8; ring(f.x, f.y, f.r * (0.3 + t * 0.7), null, f.col, 3 * k); }
      else if (f.k === 'bolt') {
        var q = R.toScreen(f.tx, f.ty, f.tz); ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        for (var j = 1; j < 6; j++) ctx.lineTo(p[0] + (q[0] - p[0]) * j / 6 + (f.jx[j] || 0) * k, p[1] + (q[1] - p[1]) * j / 6 + (f.jy[j] || 0) * k);
        ctx.lineTo(q[0], q[1]); ctx.strokeStyle = '#fff7b0'; ctx.lineWidth = 5 * k; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2 * k; ctx.stroke();
        Spr.glow(ctx, q[0], q[1], 22 * k, 'rgba(255,240,150,.9)');
      }
      ctx.globalAlpha = 1;
    }
    fx.length = w;
  }

  // 콩! 맞은 자리에 별이 빙글
  var bonkN = 0;
  function bonk(x, y, z) {
    for (var j = 0; j < 3; j++) { var a = j * 2.094 + Math.random(); fxp('star', x, y, z, Math.cos(a) * 1.4, Math.sin(a) * 1.4, 2.2, 6, 0.5, j ? '#fff7b0' : '#ffd23f', 3.6); }
  }
  // 습격에서 일어난 일을 효과와 소리로
  R.battleEvents = function (B) {
    var ev = B.ev, S = V.Sfx, many = ev.length > 14;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      switch (e.k) {
        case 'drop': R.puff(e.x, e.y, 0.1, 3); S.play('drop'); break;
        case 'hit': if (!many || i % 3 === 0) { fxp('spark', e.x, e.y, 0.5, 0, 0, 0.5, 0, 0.2, '#fff', 6); if ((bonkN++ & 3) === 0) bonk(e.x, e.y, 0.7); S.play('hit'); } break;
        case 'thump': R.puff(e.x, e.y, 0.2, 4); R.shake = Math.max(R.shake, 0.12); S.play('thump'); break;
        case 'crumble': R.puff(e.x, e.y, 0.5, 12 + e.w * 4, '#cfc6b6'); R.stars(e.x, e.y, 0.8, 5 + e.w * 2); R.ringFx(e.x, e.y, e.w * 1.1, '#ffffff'); R.text(e.x, e.y, 1.6, e.w >= 3 ? '와르르르!' : '와르르!', '#ffe9a8', e.w >= 3 ? 21 : 16); R.shake = e.w >= 3 ? 0.5 : 0.3; S.play('crumble'); break;
        case 'wallbreak': R.puff(e.x, e.y, 0.3, 4, '#d9c2a0'); S.play('wall'); break;
        case 'pong': R.puff(e.x, e.y, e.air ? 1.5 : 0.4, 4, '#ffffff'); R.stars(e.x, e.y, e.air ? 1.5 : 0.6, 2, '#fff7b0'); R.text(e.x, e.y, e.air ? 2.3 : 1.3, '퐁!', '#fff', 13); S.play('pong'); break;
        case 'boing': R.fx.push({ k: 'star', x: e.x, y: e.y, z: 0.5, vx: 2, vy: -2, vz: 9, g: 6, life: 0.9, max: 0.9, col: '#fff7b0', size: 7 }); R.text(e.x, e.y, 1.3, '통~!', '#ffe14a', 14); S.play('boing'); break;
        case 'spring': R.puff(e.x, e.y, 0.2, 5); break;
        case 'fuse': R.text(e.x, e.y, 1, '!', '#ff5a4a', 20); S.play('fuse'); break;
        case 'boom': R.puff(e.x, e.y, 0.4, 14, '#ffd9a0'); R.ringFx(e.x, e.y, e.r, '#ffb347'); R.stars(e.x, e.y, 0.5, 6, '#ff9a3a'); R.text(e.x, e.y, 1.5, '펑!', '#ffb347', 18); R.shake = 0.25; S.play('boom'); break;
        case 'splat': R.puff(e.x, e.y, 0.2, 7, '#f6b56a'); R.ringFx(e.x, e.y, e.r, '#f08a2c'); S.play('splat'); break;
        case 'water': R.ringFx(e.x, e.y, e.r, '#7fd2f8'); S.play('water'); break;
        case 'heal': R.ringFx(e.x, e.y, e.r, '#7dff8f'); R.fx.push({ k: 'txt', x: e.x, y: e.y, z: 1, vx: 0, vy: 0, vz: 1.2, life: 0.7, max: 0.7, txt: '+', col: '#7dff8f', size: 16 }); S.play('heal'); break;
        case 'bolt':
          var jx = [], jy = []; for (var j = 0; j < 6; j++) { jx.push((Math.random() - 0.5) * 22); jy.push((Math.random() - 0.5) * 22); }
          R.fx.push({ k: 'bolt', x: e.x, y: e.y, z: e.z, tx: e.tx, ty: e.ty, tz: e.tz, vx: 0, vy: 0, vz: 0, life: 0.22, max: 0.22, jx: jx, jy: jy }); R.shake = Math.max(R.shake, 0.15); S.play('bolt'); break;
        case 'spark': R.stars(e.x, e.y, e.z, 4, ['#ff7fa8', '#ffe14a', '#8fd3ff'][i % 3]); S.play('spark'); break;
        case 'hitU': if (!many || i % 2 === 0) { fxp('spark', e.x, e.y, e.z, 0, 0, 0.5, 0, 0.18, '#ffd9c0', 5); if ((bonkN++ % 5) === 0) bonk(e.x, e.y, (e.z || 0) + 0.5); } break;
        case 'orbhit': R.ringFx(e.x, e.y, 0.9, '#7fe6ff'); S.play('orb'); break;
        case 'splash': R.ringFx(e.x, e.y, 0.7, '#58bdf2'); R.puff(e.x, e.y, 0.2, 3, '#bfe9ff'); S.play('water'); break;
        case 'fire': S.play('fire'); R.puff(e.x, e.y, 1.1, 3, '#e0e0e0'); break;
        case 'throw': if (!many) S.play('throw'); break;
        case 'whoosh': S.play('whoosh'); break;
        case 'shoot': if (!many || i % 4 === 0) S.play('shoot'); break;
      }
    }
    ev.length = 0;
  };
  R.ctx = function () { return ctx; };
})();
