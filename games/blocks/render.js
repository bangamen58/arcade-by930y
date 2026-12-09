// 블록 세상 — 그리기. 화면에 보이는 칸만 그리고, 빛은 보이는 둘레만 계산한다.
(function () {
  var BW = window.BW, B = BW.blocks, ID = BW.ID, world = BW.world, A = BW.art;
  var R = (BW.render = { T: 32, VW: 0, VH: 0, cam: { x: 0, y: 0 } });
  var cv, ctx, dpr = 1, cam = R.cam;

  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function hash(x, y) {
    var n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }

  R.init = function () {
    cv = document.getElementById('cv'); ctx = cv.getContext('2d');
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 200); });
  };
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    R.VW = window.innerWidth; R.VH = window.innerHeight;
    cv.width = Math.round(R.VW * dpr); cv.height = Math.round(R.VH * dpr);
    R.T = Math.max(26, Math.min(48, Math.round(Math.min(R.VW, R.VH) / 11.5)));
    sprites();
  }
  R.toWorld = function (px, py) { return [px / R.T + cam.x, py / R.T + cam.y]; };

  // ── 미리 그려 두는 그림 (화면 크기가 바뀔 때만 다시 만든다) ──
  var SH = null, GLOW = null, SUNG = null, CLOUD = [], HILL = [], HW = 1024, HH = 200;
  function radial(size, stops) {
    var c = mk(size, size), x = c.getContext('2d'), gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    x.fillStyle = gr; x.fillRect(0, 0, size, size);
    return c;
  }
  function sprites() {
    var T = R.T, x, i, c, gr;
    // 그늘 4방향: 0 위에서, 1 왼쪽에서, 2 오른쪽에서, 3 아래에서
    SH = mk(T * 4, T); x = SH.getContext('2d');
    [[0, 0, 0, 0.6], [0, 0, 0.5, 0], [1, 0, 0.5, 0], [0, 1, 0, 0.5]].forEach(function (d, k) {
      gr = x.createLinearGradient(k * T + d[0] * T, d[1] * T, k * T + d[2] * T, d[3] * T);
      gr.addColorStop(0, 'rgba(0,0,8,' + (k === 0 ? 0.5 : 0.36) + ')'); gr.addColorStop(1, 'rgba(0,0,8,0)');
      x.fillStyle = gr; x.fillRect(k * T, 0, T, T);
    });
    if (!GLOW) {
      GLOW = radial(128, [[0, 'rgba(255,190,90,.9)'], [0.35, 'rgba(255,150,50,.35)'], [1, 'rgba(255,120,30,0)']]);
      SUNG = radial(128, [[0, 'rgba(255,255,255,.95)'], [0.25, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
      for (i = 0; i < 3; i++) {                                  // 뭉게구름 3가지
        c = mk(180, 76); x = c.getContext('2d'); x.fillStyle = '#fff';
        var n = 5 + i, j, bx;
        for (j = 0; j < n; j++) { bx = 28 + j * (124 / (n - 1)); x.beginPath(); x.arc(bx, 48 - Math.sin((j + 0.5) / n * Math.PI) * (14 + ((i * 7 + j * 5) % 9)), 17 + ((j * 13 + i * 5) % 9), 0, 6.3); x.fill(); }
        x.fillRect(22, 46, 136, 18); x.beginPath(); x.arc(22, 55, 9, 0, 6.3); x.arc(158, 55, 9, 0, 6.3); x.fill();
        x.globalCompositeOperation = 'source-atop';
        gr = x.createLinearGradient(0, 30, 0, 66); gr.addColorStop(0, 'rgba(190,214,240,0)'); gr.addColorStop(1, 'rgba(170,200,234,.85)');
        x.fillStyle = gr; x.fillRect(0, 0, 180, 76);
        CLOUD[i] = c;
      }
    }
    // 먼 산 두 겹 × 낮·밤 (가로로 이어 붙는다)
    HH = Math.round(Math.max(120, R.VH * 0.42));
    var defs = [
      { f: [2, 5, 9], a: [0.3, 0.16, 0.06], base: 0.5, day: ['#8ebfe8', '#b4dcf6'], night: ['#1b2650', '#243262'], tree: 0 },
      { f: [3, 7, 13], a: [0.2, 0.1, 0.05], base: 0.68, day: ['#63b07c', '#9ad6a0'], night: ['#121c3c', '#1a2850'], tree: 1 }
    ];
    HILL = defs.map(function (d, li) {
      function hy(px) { var s = 0; for (var q = 0; q < 3; q++) s += Math.sin(px / HW * 6.2832 * d.f[q] + li * 2.1 + q * 1.7) * d.a[q]; return (d.base - s * 0.9) * HH; }
      return ['day', 'night'].map(function (key) {
        var c2 = mk(HW, HH), g2 = c2.getContext('2d'), px, q2 = g2.createLinearGradient(0, HH * 0.1, 0, HH);
        q2.addColorStop(0, d[key][0]); q2.addColorStop(1, d[key][1]);
        g2.fillStyle = q2; g2.beginPath(); g2.moveTo(0, HH);
        for (px = 0; px <= HW; px += 4) g2.lineTo(px, hy(px));
        g2.lineTo(HW, HH); g2.closePath(); g2.fill();
        if (d.tree) {                                            // 산등성이 나무
          g2.fillStyle = key === 'day' ? '#4f9a68' : '#0e1732';
          for (px = 8; px < HW - 20; px += 22 + (hash(px, 3) % 26)) { var ty = hy(px), s2 = 7 + (hash(px, 5) % 7); g2.beginPath(); g2.arc(px, ty - s2 * 0.6, s2, 0, 6.3); g2.arc(px + s2 * 0.8, ty - s2 * 0.2, s2 * 0.7, 0, 6.3); g2.fill(); g2.fillRect(px - 1, ty - s2 * 0.4, 2, s2); }
        } else if (key === 'day') {                              // 먼 산 꼭대기 눈
          g2.globalCompositeOperation = 'source-atop'; g2.fillStyle = 'rgba(255,255,255,.55)';
          for (px = 0; px < HW; px += 4) { var y2 = hy(px); if (y2 < HH * 0.2) g2.fillRect(px, y2, 4, (HH * 0.2 - y2) * 0.8); }
        }
        return c2;
      });
    });
    HILL.bot = defs.map(function (d) { return [d.day[1], d.night[1]]; });
  }

  // ── 빛 ─────────────────────────────────────────────
  var L = { x0: 0, y0: 0, w: 0, h: 0, sky: null, blk: null, att: null, px: -1, py: -1, held: 0 };
  var queue = [];
  function flood(arr) {
    var w = L.w, h = L.h, att = L.att, head = 0, i, l, x, y, j, nl;
    while (head < queue.length) {
      i = queue[head++]; l = arr[i];
      if (l <= 1) continue;
      x = i % w; y = (i / w) | 0;
      if (x > 0) { j = i - 1; nl = l - att[j]; if (nl > arr[j]) { arr[j] = nl; queue.push(j); } }
      if (x < w - 1) { j = i + 1; nl = l - att[j]; if (nl > arr[j]) { arr[j] = nl; queue.push(j); } }
      if (y > 0) { j = i - w; nl = l - att[j]; if (nl > arr[j]) { arr[j] = nl; queue.push(j); } }
      if (y < h - 1) { j = i + w; nl = l - att[j]; if (nl > arr[j]) { arr[j] = nl; queue.push(j); } }
    }
  }
  function relight(vx0, vy0, vx1, vy1, held, ptx, pty) {
    var M = 16;
    L.x0 = vx0 - M; L.y0 = vy0 - M; L.w = vx1 - vx0 + 2 * M; L.h = vy1 - vy0 + 2 * M;
    var n = L.w * L.h;
    if (!L.sky || L.sky.length < n) { L.sky = new Uint8Array(n); L.blk = new Uint8Array(n); L.att = new Uint8Array(n); }
    var sky = L.sky, blk = L.blk, att = L.att, x, y, i, wx, wy, b;
    for (y = 0; y < L.h; y++) {
      wy = L.y0 + y;
      for (x = 0; x < L.w; x++) {
        wx = L.x0 + x; i = y * L.w + x;
        b = B[world.get(wx, wy)];
        att[i] = b.opaque ? 3 : (b.liquid ? 2 : 1);
        sky[i] = (wx >= 0 && wx < world.W && wy < world.top[wx]) ? 15 : 0;
        blk[i] = b.light || 0;
      }
    }
    if (held) {
      x = ptx - L.x0; y = pty - L.y0;
      if (x >= 0 && x < L.w && y >= 0 && y < L.h && blk[y * L.w + x] < held) blk[y * L.w + x] = held;
    }
    queue.length = 0;
    for (i = 0; i < n; i++) if (sky[i]) queue.push(i);
    flood(sky);
    queue.length = 0;
    for (i = 0; i < n; i++) if (blk[i]) queue.push(i);
    flood(blk);
    L.px = ptx; L.py = pty; L.held = held;
    world.lightDirty = false;
  }
  // 그 칸의 밝기 0~15 (계산해 둔 둘레 밖이면 -1)
  R.lightAt = function (wx, wy, dayF) {
    var x = wx - L.x0, y = wy - L.y0;
    if (!L.sky || x < 0 || y < 0 || x >= L.w || y >= L.h) return -1;
    var i = y * L.w + x;
    return Math.max(Math.round(L.sky[i] * dayF), L.blk[i]);
  };

  // ── 하늘 ───────────────────────────────────────────
  function rgb(a) { return 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'; }
  function mixA(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function sky(G) {
    var VW = R.VW, VH = R.VH, T = R.T, k = Math.max(0, Math.min(1, (G.dayF - 0.2) / 0.8)), ph = G.phase, t = G.time;
    var dusk = 1 - Math.abs(k - 0.5) * 2;
    var top = mixA([9, 13, 44], [72, 160, 236], k), midc = mixA(mixA([20, 28, 74], [140, 204, 250], k), [255, 150, 110], dusk * 0.35);
    var bot = mixA(mixA([36, 44, 96], [206, 238, 255], k), [255, 170, 100], dusk * 0.7);
    var gr = ctx.createLinearGradient(0, 0, 0, VH * 0.8);
    gr.addColorStop(0, rgb(top)); gr.addColorStop(0.55, rgb(midc)); gr.addColorStop(1, rgb(bot));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
    var i, a;
    if (k < 0.7) {                                               // 별
      ctx.fillStyle = '#fff';
      for (i = 0; i < 70; i++) {
        a = (1 - k / 0.7) * (0.35 + ((i * 37) % 10) / 16) * (0.65 + 0.35 * Math.sin(t * (1.5 + (i % 5) * 0.4) + i));
        if (a <= 0.02) continue;
        ctx.globalAlpha = Math.min(1, a);
        var stx = (i * 9973) % VW, sty = (i * 6151) % Math.round(VH * 0.72), ss = i % 9 === 0 ? 3 : (i % 3 === 0 ? 2 : 1.5);
        ctx.fillRect(stx, sty, ss, ss);
        if (i % 9 === 0) { ctx.fillRect(stx - 2, sty + 1, 7, 1); ctx.fillRect(stx + 1, sty - 2, 1, 7); }
      }
      ctx.globalAlpha = 1;
    }
    var day = ph < 0.62, q = day ? ph / 0.62 : (ph - 0.62) / 0.38;
    var sx = VW * q, sy = VH * 0.5 - Math.sin(Math.PI * q) * VH * 0.4, rad = Math.max(16, T * 0.7);
    if (day) {
      ctx.globalAlpha = 0.75; ctx.drawImage(SUNG, sx - rad * 4, sy - rad * 4, rad * 8, rad * 8); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,240,150,.5)';                    // 햇살
      for (i = 0; i < 8; i++) {
        a = t * 0.15 + i * 0.7854;
        ctx.beginPath(); ctx.moveTo(sx + Math.cos(a - 0.12) * rad * 1.2, sy + Math.sin(a - 0.12) * rad * 1.2);
        ctx.lineTo(sx + Math.cos(a) * rad * (1.75 + 0.1 * Math.sin(t * 2 + i)), sy + Math.sin(a) * rad * (1.75 + 0.1 * Math.sin(t * 2 + i)));
        ctx.lineTo(sx + Math.cos(a + 0.12) * rad * 1.2, sy + Math.sin(a + 0.12) * rad * 1.2); ctx.fill();
      }
      ctx.fillStyle = '#ffb52e'; ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(sx, sy, rad * 0.9, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(sx - rad * 0.25, sy - rad * 0.25, rad * 0.5, 0, 6.3); ctx.fill();
    } else {
      ctx.globalAlpha = 0.35; ctx.drawImage(SUNG, sx - rad * 3, sy - rad * 3, rad * 6, rad * 6); ctx.globalAlpha = 1;
      ctx.fillStyle = '#f4f6ff'; ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#d4daf2';                                  // 달 무늬
      ctx.beginPath(); ctx.arc(sx - rad * 0.35, sy - rad * 0.2, rad * 0.22, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + rad * 0.3, sy + rad * 0.3, rad * 0.28, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + rad * 0.2, sy - rad * 0.5, rad * 0.13, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(sx - rad * 0.25, sy + rad * 0.5, rad * 0.12, 0, 6.3); ctx.fill();
    }
    // 구름: 뒤쪽은 작고 느리게
    for (i = 0; i < 7; i++) {
      var far = i % 2, cw = (far ? 110 : 170) * (0.8 + ((i * 29) % 50) / 100) * Math.max(0.7, T / 40), chh = cw * 0.42;
      var cx = ((i * 263 + t * (far ? 3 : 7 + i)) % (VW + cw * 2)) - cw, cy = 14 + (i * 71) % Math.round(VH * 0.32);
      ctx.globalAlpha = (0.16 + 0.74 * k) * (far ? 0.7 : 1);
      ctx.drawImage(CLOUD[i % 3], cx, cy, cw, chh);
    }
    ctx.globalAlpha = 1;
    // 새
    if (k > 0.8) {
      ctx.strokeStyle = 'rgba(50,60,90,.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (i = 0; i < 3; i++) {
        var bx = ((t * (22 + i * 6) + i * 431) % (VW + 200)) - 100, by = VH * (0.1 + i * 0.07) + Math.sin(t * 0.8 + i * 2) * 12, fl = Math.sin(t * 9 + i * 2) * 5, bs = 7 + i * 2;
        ctx.beginPath(); ctx.moveTo(bx - bs, by - fl); ctx.quadraticCurveTo(bx - bs * 0.4, by - 3 - fl * 0.3, bx, by); ctx.quadraticCurveTo(bx + bs * 0.4, by - 3 - fl * 0.3, bx + bs, by - fl); ctx.stroke();
      }
    }
    // 먼 산
    var vh = VH / T, hz = VH * 0.5 + (38 - (cam.y + vh * 0.44)) * T;
    for (i = 0; i < 2; i++) {
      var par = i ? 0.3 : 0.14, sc = Math.max(1, VH / 420), w2 = HW * sc, h2 = HH * sc;
      var yy = VH * 0.5 + (hz - VH * 0.5) * (i ? 0.45 : 0.28) - h2 * (i ? 0.62 : 0.5), off = -((((cam.x * T * par) % w2) + w2) % w2), xx;
      for (var pass = 0; pass < 2; pass++) {
        a = pass ? 1 - k : 1;
        if ((pass === 0 && k < 0.02) || (pass === 1 && a < 0.02)) continue;
        ctx.globalAlpha = a;
        for (xx = off; xx < VW; xx += w2) ctx.drawImage(HILL[i][pass], xx, yy, w2 + 1, h2);
        if (yy + h2 < VH) { ctx.fillStyle = HILL.bot[i][pass]; ctx.fillRect(0, yy + h2 - 1, VW, VH - yy - h2 + 1); }
      }
      ctx.globalAlpha = 1;
    }
  }

  // ── 주인공과 몹 ─────────────────────────────────────
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  function paint(col) { ctx.fillStyle = col; ctx.fill(); ctx.stroke(); }
  function shadow(sx, sy, w) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(sx, sy, w, w * 0.28, 0, 0, 6.3); ctx.fill(); }

  function drawPlayer(G, sx, sy) {
    var p = G.p, u = R.T, t = G.time, air = !p.ground && !G.fly;
    if (p.inv > 0 && ((p.inv * 12) | 0) % 2) return;
    var s = p.moving ? Math.sin(p.walk * 12) : 0, bob = p.moving && p.ground ? Math.abs(Math.cos(p.walk * 12)) * 0.035 * u : (p.ground ? Math.sin(t * 2.4) * 0.012 * u : 0);
    if (G.fly) bob = Math.sin(t * 3) * 0.05 * u;
    if (air) s = 0.8;
    if (p.ground) shadow(sx, sy, 0.34 * u);
    ctx.save(); ctx.translate(sx, sy); ctx.scale(p.face, 1);
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = Math.max(1.5, u * 0.055);
    var mining = G.mine.p > 0, ang, held = G.inv[G.sel];
    // 다리와 신발
    [-1, 1].forEach(function (d) {
      var lx = d * 0.1 * u + d * s * 0.09 * u, lift = Math.max(0, d * s) * 0.07 * u + (air ? 0.05 * u : 0);
      rr(lx - 0.085 * u, -0.38 * u - bob, 0.17 * u, 0.3 * u - lift + bob, 0.05 * u); paint(d < 0 ? '#3152ad' : '#3b5fc0');
      rr(lx - 0.095 * u, -0.12 * u - lift, 0.22 * u, 0.12 * u, 0.05 * u); paint('#7a4a26');
    });
    // 뒤쪽 팔
    ctx.save(); ctx.translate(-0.17 * u, -0.9 * u - bob); ctx.rotate(air ? 2.3 : s * 0.6);
    rr(-0.07 * u, 0, 0.14 * u, 0.36 * u, 0.07 * u); paint('#f2bf92'); ctx.restore();
    // 몸
    rr(-0.25 * u, -1.0 * u - bob, 0.5 * u, 0.66 * u, 0.14 * u); paint('#ff8a3c');
    ctx.fillStyle = '#ffb26a'; rr(-0.19 * u, -0.9 * u - bob, 0.1 * u, 0.4 * u, 0.05 * u); ctx.fill();
    ctx.fillStyle = '#e06a22'; ctx.fillRect(-0.23 * u, -0.5 * u - bob, 0.46 * u, 0.06 * u);
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(0.02 * u, -0.51 * u - bob, 0.09 * u, 0.08 * u);
    // 머리
    var hy = -1.8 * u - bob;
    rr(-0.4 * u, hy + 0.04 * u, 0.82 * u, 0.84 * u, 0.3 * u); paint('#ffd9b0');
    ctx.fillStyle = '#6b3f1d';                                  // 머리카락
    ctx.beginPath(); ctx.moveTo(-0.42 * u, hy + 0.56 * u); ctx.quadraticCurveTo(-0.5 * u, hy - 0.02 * u, 0.02 * u, hy - 0.02 * u); ctx.quadraticCurveTo(0.46 * u, hy, 0.43 * u, hy + 0.34 * u);
    ctx.quadraticCurveTo(0.3 * u, hy + 0.2 * u, 0.2 * u, hy + 0.36 * u); ctx.quadraticCurveTo(0.08 * u, hy + 0.2 * u, -0.06 * u, hy + 0.38 * u); ctx.quadraticCurveTo(-0.16 * u, hy + 0.3 * u, -0.2 * u, hy + 0.5 * u);
    ctx.quadraticCurveTo(-0.3 * u, hy + 0.66 * u, -0.42 * u, hy + 0.56 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.02 * u, hy); ctx.quadraticCurveTo(0.02 * u, hy - 0.2 * u, 0.2 * u, hy - 0.12 * u); ctx.quadraticCurveTo(0.08 * u, hy - 0.08 * u, 0.1 * u, hy + 0.02 * u); ctx.fill(); ctx.stroke();   // 삐친 머리
    ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.ellipse(-0.1 * u, hy + 0.14 * u, 0.16 * u, 0.06 * u, -0.3, 0, 6.3); ctx.fill();
    // 얼굴
    var blink = (t % 3.7) < 0.12 ? 0.15 : 1, ey = hy + 0.56 * u;
    ctx.fillStyle = '#2a2340';
    ctx.beginPath(); ctx.ellipse(0.06 * u, ey, 0.05 * u, 0.085 * u * blink, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.29 * u, ey, 0.05 * u, 0.085 * u * blink, 0, 0, 6.3); ctx.fill();
    if (blink === 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0.075 * u, ey - 0.035 * u, 0.022 * u, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(0.305 * u, ey - 0.035 * u, 0.022 * u, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,120,130,.55)';
    ctx.beginPath(); ctx.ellipse(-0.06 * u, ey + 0.14 * u, 0.07 * u, 0.045 * u, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.35 * u, ey + 0.14 * u, 0.055 * u, 0.045 * u, 0, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#8a3a2a'; ctx.lineWidth = Math.max(1.2, u * 0.035); ctx.lineCap = 'round';
    ctx.beginPath();
    if (mining || air) ctx.ellipse(0.18 * u, ey + 0.17 * u, 0.035 * u, 0.04 * u, 0, 0, 6.3); else ctx.arc(0.18 * u, ey + 0.11 * u, 0.06 * u, 0.5, 2.6);
    ctx.stroke();
    // 앞쪽 팔과 든 물건
    ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = Math.max(1.5, u * 0.055);
    ang = mining ? -1.5 + Math.sin(t * 15) * 0.75 : (air ? -2.5 : -0.15 - s * 0.6 + (G.fly ? -0.9 : 0));
    ctx.save(); ctx.translate(0.1 * u, -0.9 * u - bob); ctx.rotate(ang);
    if (held) { ctx.save(); ctx.translate(0, 0.34 * u); ctx.rotate(1.35); ctx.drawImage(A.img(held.k), -0.12 * u, -0.5 * u, 0.52 * u, 0.52 * u); ctx.restore(); }
    rr(-0.07 * u, 0, 0.14 * u, 0.38 * u, 0.07 * u); paint('#ffd9b0');
    rr(-0.085 * u, -0.03 * u, 0.17 * u, 0.17 * u, 0.06 * u); paint('#ff8a3c');
    ctx.restore();
    ctx.restore();
  }
  function drawMob(m, sx, sy, time) {
    var u = R.T, sq = m.ground ? 1 + Math.sin(time * 6 + m.x) * 0.07 : 0.88, w = 0.86 * u * (2 - sq), h = 0.72 * u * sq, f = m.face;
    function el(x, y, a, b, r) { ctx.beginPath(); ctx.ellipse(x, y, a, b, r || 0, 0, 6.3); ctx.fill(); }
    if (m.ground) shadow(sx, sy, w * 0.5);
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#4b2a8a'; ctx.lineWidth = Math.max(1.5, u * 0.055);
    ctx.fillStyle = '#8a56d0';                                   // 뿔
    el(sx - w * 0.26, sy - h * 0.98, 0.07 * u, 0.1 * u, -0.4); ctx.stroke();
    el(sx + w * 0.26, sy - h * 0.98, 0.07 * u, 0.1 * u, 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - w / 2, sy - h * 0.12);
    ctx.bezierCurveTo(sx - w / 2, sy - h * 1.3, sx + w / 2, sy - h * 1.3, sx + w / 2, sy - h * 0.12);
    ctx.quadraticCurveTo(sx + w / 2, sy, sx + w * 0.36, sy); ctx.lineTo(sx - w * 0.36, sy); ctx.quadraticCurveTo(sx - w / 2, sy, sx - w / 2, sy - h * 0.12); ctx.closePath();
    paint(m.hurt > 0 ? '#ffffff' : '#b684f5');
    if (m.hurt <= 0) {
      ctx.fillStyle = 'rgba(120,70,200,.55)'; el(sx, sy - h * 0.1, w * 0.4, h * 0.1);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; el(sx - w * 0.2, sy - h * 0.78, w * 0.13, h * 0.08, -0.5);
    }
    var ex = f * 0.07 * u, ey = sy - h * 0.55, bl = ((time + m.x) % 3.1) < 0.12 ? 0.15 : 1;
    ctx.fillStyle = '#fff'; el(sx - 0.15 * u + ex, ey, 0.085 * u, 0.1 * u * bl); el(sx + 0.15 * u + ex, ey, 0.085 * u, 0.1 * u * bl);
    ctx.fillStyle = '#2a2340'; el(sx - 0.14 * u + ex * 1.5, ey + 0.01 * u, 0.045 * u, 0.06 * u * bl); el(sx + 0.16 * u + ex * 1.5, ey + 0.01 * u, 0.045 * u, 0.06 * u * bl);
    ctx.fillStyle = '#fff'; ctx.fillRect(sx - 0.15 * u + ex * 1.5, ey - 0.04 * u, 0.03 * u, 0.03 * u); ctx.fillRect(sx + 0.15 * u + ex * 1.5, ey - 0.04 * u, 0.03 * u, 0.03 * u);
    ctx.fillStyle = 'rgba(255,110,160,.6)'; el(sx - 0.27 * u + ex, ey + 0.14 * u, 0.06 * u, 0.04 * u); el(sx + 0.27 * u + ex, ey + 0.14 * u, 0.06 * u, 0.04 * u);
    ctx.strokeStyle = '#4b2a8a'; ctx.lineWidth = Math.max(1.2, u * 0.035); ctx.beginPath(); ctx.arc(sx + ex, ey + 0.1 * u, 0.06 * u, 0.3, 2.84); ctx.stroke();
  }

  // ── 꾸밈 효과 (그리기 쪽에서만 쓰고 놀이에는 영향이 없다) ──
  var fx = [], FXMAX = 90, lastT = 0, stepT = 0, prev = { ground: true, water: false, vy: 0 };
  function addFx(o) { if (fx.length >= FXMAX) fx.shift(); o.max = o.life; fx.push(o); }
  R.onPlace = function (x, y, b) {
    var pal = A.pal(b.key), i;
    addFx({ k: 'ring', x: x + 0.5, y: y + 0.5, life: 0.28 });
    for (i = 0; i < 6; i++) addFx({ k: 'dust', x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4, life: 0.35, col: pal[(Math.random() * pal.length) | 0], s: 0.12 });
  };
  var SPARK = { ore_coal: '#dfe2ea', ore_iron: '#ffe0b8', ore_gold: '#fff3a8', ore_gem: '#b8fff6', gold_block: '#fff3a8', gem_block: '#b8fff6', iron_block: '#ffffff', lamp: '#fff3a8' };
  R.onBreak = function (x, y, b, item) {
    var i, c = SPARK[b.key];
    if (c) for (i = 0; i < (b.key === 'ore_coal' ? 4 : 9); i++) addFx({ k: 'spark', x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2.5, life: 0.5 + Math.random() * 0.4, col: c, s: 0.16 + Math.random() * 0.12 });
    if (item) addFx({ k: 'item', x: x + 0.5, y: y + 0.5, x0: x + 0.5, y0: y + 0.5, life: 0.62, item: item });
  };
  function feetCol(p) { var pal = A.pal(B[world.get(Math.floor(p.x), Math.floor(p.y + 0.3))].key); return pal[Math.min(pal.length - 1, 3)]; }
  function ambient(G, dt) {
    var p = G.p, i, water = !!B[world.get(Math.floor(p.x), Math.floor(p.y - 0.5))].liquid;
    if (dt > 0) {
      if (p.ground && p.moving && !water) {
        stepT += dt;
        if (stepT > 0.2) { stepT = 0; addFx({ k: 'dust', x: p.x - p.face * 0.2, y: p.y - 0.05, vx: -p.face * 0.8, vy: -0.6, life: 0.4, col: feetCol(p), s: 0.13 }); }
      }
      if (p.ground && !prev.ground && prev.vy > 7 && !water) for (i = 0; i < 6; i++) addFx({ k: 'dust', x: p.x + (Math.random() - 0.5) * 0.5, y: p.y - 0.05, vx: (Math.random() - 0.5) * 3.2, vy: -0.4 - Math.random(), life: 0.45, col: feetCol(p), s: 0.16 });
      if (water !== prev.water && Math.abs(prev.vy) > 2.5) {
        for (i = 0; i < 9; i++) addFx({ k: 'drop', x: p.x + (Math.random() - 0.5) * 0.6, y: Math.floor(p.y - 0.5) + 0.1, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 4, life: 0.6, s: 0.1 + Math.random() * 0.06 });
        addFx({ k: 'ripple', x: p.x, y: Math.floor(p.y - 0.5) + 0.12, life: 0.5 });
      }
      prev.ground = p.ground; prev.water = water; prev.vy = p.vy;
    }
    for (i = fx.length - 1; i >= 0; i--) {
      var q = fx[i]; q.life -= dt;
      if (q.life <= 0) { fx.splice(i, 1); continue; }
      if (q.vx !== undefined) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.k === 'drop' || q.k === 'spark') q.vy += 12 * dt; }
    }
  }
  function star(x, y, s) { ctx.fillRect(x - s, y - s * 0.16, s * 2, s * 0.32); ctx.fillRect(x - s * 0.16, y - s, s * 0.32, s * 2); ctx.fillRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6); }
  function drawFx(G, ox, oy) {
    var T = R.T, i, q, k, x, y, s;
    for (i = 0; i < fx.length; i++) {
      q = fx[i]; k = q.life / q.max; x = q.x * T - ox; y = q.y * T - oy;
      if (q.k === 'dust') { ctx.globalAlpha = k * 0.7; ctx.fillStyle = q.col; s = q.s * T * (1.6 - k * 0.8); ctx.beginPath(); ctx.arc(x, y, s, 0, 6.3); ctx.fill(); }
      else if (q.k === 'ring') { ctx.globalAlpha = k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * k + 1; s = T * (0.5 + (1 - k) * 0.42); ctx.strokeRect(x - s, y - s, s * 2, s * 2); ctx.fillStyle = '#fff6b0'; star(x - s, y - s, T * 0.14 * k); star(x + s, y - s, T * 0.14 * k); star(x - s, y + s, T * 0.14 * k); star(x + s, y + s, T * 0.14 * k); }
      else if (q.k === 'spark') { ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = q.col; star(x, y, q.s * T * (0.5 + 0.5 * Math.abs(Math.sin(q.life * 14)))); }
      else if (q.k === 'drop') { ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = '#bfe2ff'; ctx.beginPath(); ctx.arc(x, y, q.s * T, 0, 6.3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - q.s * T * 0.6, 2, 2); }
      else if (q.k === 'ripple') { ctx.globalAlpha = k; ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, T * (0.3 + (1 - k) * 0.9), T * 0.1, 0, 0, 6.3); ctx.stroke(); }
      else if (q.k === 'item') {                                  // 얻은 물건이 통 튀어 올랐다가 주인공에게 날아온다
        var e = 1 - k, px2, py2, sz, m;
        if (e < 0.45) { px2 = q.x0; py2 = q.y0 - Math.sin(e / 0.45 * Math.PI) * 0.55; sz = 0.55; }
        else { m = (e - 0.45) / 0.55; m = m * m; px2 = q.x0 + (G.p.x - q.x0) * m; py2 = q.y0 + (G.p.y - 0.9 - q.y0) * m; sz = 0.55 - m * 0.3; }
        x = px2 * T - ox; y = py2 * T - oy; ctx.globalAlpha = Math.min(1, k * 5);
        ctx.drawImage(A.img(q.item), x - sz * T / 2, y - sz * T / 2, sz * T, sz * T);
        ctx.fillStyle = '#fff'; star(x + sz * T * 0.4, y - sz * T * 0.4, T * 0.1 * Math.abs(Math.sin(e * 12)));
      }
    }
    ctx.globalAlpha = 1;
  }

  var DARK = [];
  (function () { for (var i = 0; i < 16; i++) DARK[i] = i >= 15 ? 0 : Math.round(Math.pow(1 - i / 15, 1.25) * 94) / 100; })();
  // 칸을 꽉 채우는 블록 (가장자리 그늘을 넣을 것)
  var FULL = B.map(function (b) { return !!(b.opaque || b.key === 'glass' || b.key === 'ice' || b.key === 'lamp' || b.key === 'leaves' || b.key === 'snowleaf'); });
  var TWINK = {}; ['ore_gold', 'ore_gem', 'ore_iron', 'gold_block', 'gem_block', 'iron_block'].forEach(function (k) { TWINK[ID[k]] = 1; });
  var FLOWER = {}; ['flower_r', 'flower_y', 'flower_b'].forEach(function (k) { FLOWER[ID[k]] = 1; });
  var eD = [], eL = [], glows = [], late = [], lm = null, lmx = null, lmd = null;
  var CORNERS = [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]];

  R.draw = function () {
    var G = BW.game, T = R.T, VW = R.VW, VH = R.VH, p = G.p, time = G.time;
    var dt = Math.max(0, Math.min(0.05, time - lastT)); lastT = time;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;

    var ox = Math.round(cam.x * T), oy = Math.round(cam.y * T);
    var x0 = Math.floor(ox / T), y0 = Math.floor(oy / T), x1 = Math.floor((ox + VW - 1) / T) + 1, y1 = Math.floor((oy + VH - 1) / T) + 1;
    var x, y, id, b, sx, sy, S = A.S, atlas = A.atlas, surf = world.surf, W = world.W, i, m, h, v;
    var needSky = false;                                        // 화면이 온통 땅속이면 하늘은 그리지 않는다
    for (x = x0; x < x1 && !needSky; x++) if (x >= 0 && x < W && surf[x] >= y0) needSky = true;
    if (needSky) sky(G);
    ctx.imageSmoothingEnabled = false;

    var ptx = Math.floor(p.x), pty = Math.floor(p.y - 0.9);
    var hk = G.inv[G.sel], held = hk && hk.k === 'torch' ? 11 : hk && hk.k === 'lamp' ? 13 : 6;   // 맨손이어도 주인공 둘레는 살짝 보인다
    if (world.lightDirty || !L.sky || x0 < L.x0 + 4 || y0 < L.y0 + 4 || x1 > L.x0 + L.w - 4 || y1 > L.y0 + L.h - 4 ||
        held !== L.held || (held && (ptx !== L.px || pty !== L.py))) relight(x0, y0, x1, y1, held, ptx, pty);

    var e = Math.max(2, Math.round(T / 14)), k = Math.max(0, Math.min(1, (G.dayF - 0.2) / 0.8)), wf = Math.floor(time * 6);
    var up, dn, lf, rt, wall, fl, bw = ID.water;
    eD.length = 0; eL.length = 0; glows.length = 0; late.length = 0;
    for (y = Math.max(0, y0); y < y1; y++) {
      sy = y * T - oy;
      for (x = x0; x < x1; x++) {
        sx = x * T - ox;
        id = world.get(x, y); b = B[id];
        h = hash(x, y); v = h & 3;
        wall = !b.opaque && (x < 0 || x >= W || y > surf[x]);
        if (wall || FULL[id]) {
          up = FULL[world.get(x, y - 1)]; dn = FULL[world.get(x, y + 1)]; lf = FULL[world.get(x - 1, y)]; rt = FULL[world.get(x + 1, y)];
        }
        if (wall) {
          i = (x < 0 || x >= W) ? 3 : (y - surf[x] < 6 + (h >> 4 & 1) ? (world.biome[x] === 1 ? 2 : 0) : 1);
          ctx.drawImage(A.walls, i * S, v * S, S, S, sx, sy, T, T);
          if (!FULL[id]) {                                       // 뒷벽에 드리우는 블록 그늘
            if (up) ctx.drawImage(SH, 0, 0, T, T, sx, sy, T, T);
            if (lf) ctx.drawImage(SH, T, 0, T, T, sx, sy, T, T);
            if (rt) ctx.drawImage(SH, T * 2, 0, T, T, sx, sy, T, T);
            if (dn) ctx.drawImage(SH, T * 3, 0, T, T, sx, sy, T, T);
          }
        }
        if (!id) continue;
        if (id === bw) {
          ctx.drawImage(A.water, ((wf + x * 3 + y * 5) % A.WF) * S, 0, S, S, sx, sy, T, T);
          i = world.get(x, y - 1);
          if (i !== bw && !B[i].solid) {                          // 물 위쪽 잔물결
            fl = Math.sin(time * 2.5 + x * 1.3) * e * 0.5;
            ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(sx, sy + fl + e * 0.5, T, e);
            ctx.fillStyle = 'rgba(160,210,255,.5)'; ctx.fillRect(sx + ((h % 5) * T) / 8, sy + fl + e * 2.2, T * 0.4, e * 0.7);
          }
          continue;
        }
        ctx.drawImage(atlas, id * S, v * S, S, S, sx, sy, T, T);
        if (FULL[id]) {
          if (!up) eL.push(sx, sy, T, e);
          if (!dn) eD.push(sx, sy + T - e, T, e);
          if (!lf) eD.push(sx, sy, e, T);
          if (!rt) eD.push(sx + T - e, sy, e, T);
          if (TWINK[id]) {                                       // 광물 반짝임
            fl = (time * 0.45 + (h % 97) / 97) % 1;
            if (fl < 0.16) late.push(0, sx + T * (0.2 + ((h >> 5) % 60) / 100), sy + T * (0.2 + ((h >> 11) % 60) / 100), T * 0.2 * Math.sin(fl / 0.16 * Math.PI));
          }
        }
        if (b.light) {
          fl = Math.sin(time * 11 + h) * 0.5 + Math.sin(time * 23 + h * 3) * 0.5;
          if (b.key === 'torch') {                                // 불꽃이 일렁인다
            ctx.fillStyle = '#ff8a1a'; ctx.fillRect(sx + T * 0.375 - fl * e * 0.3, sy + T * (0.2 - 0.03 * fl), T * 0.25, T * 0.3);
            ctx.fillStyle = '#ffd23c'; ctx.fillRect(sx + T * 0.44, sy + T * (0.12 + 0.04 * fl), T * 0.125, T * 0.34);
            ctx.fillStyle = '#fff6c8'; ctx.fillRect(sx + T * 0.45, sy + T * 0.3, T * 0.1, T * 0.12);
            i = (time * 0.9 + (h % 10) / 10) % 1;
            ctx.fillStyle = 'rgba(255,200,80,' + (1 - i) + ')'; ctx.fillRect(sx + T * (0.45 + Math.sin(i * 9 + h) * 0.12), sy + T * (0.12 - i * 0.5), e, e);
            if (glows.length < 60) glows.push(sx + T / 2, sy + T * 0.3, T * 3.4, 0.26 + fl * 0.03);
          } else if (b.key === 'furnace') {
            ctx.fillStyle = 'rgba(255,240,150,' + (0.35 + fl * 0.25) + ')'; ctx.fillRect(sx + T * 0.3, sy + T * (0.62 - 0.05 * fl), T * 0.4, T * 0.25);
            if (glows.length < 60) glows.push(sx + T / 2, sy + T * 0.7, T * 2.4, 0.2 + fl * 0.04);
          } else {
            ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.2 * Math.sin(time * 2 + h)) + ')'; ctx.fillRect(sx + T * 0.2, sy + T * 0.2, T * 0.6, T * 0.6);
            if (glows.length < 60) glows.push(sx + T / 2, sy + T / 2, T * 4.2, 0.22);
          }
        } else if (FLOWER[id] && k > 0.8 && h % 3 === 0) late.push(1, sx + T / 2 + Math.sin(time * 1.3 + h) * T * 0.9, sy + T * 0.1 + Math.sin(time * 2.1 + h * 2) * T * 0.4, h);
        else if (k < 0.3 && (id === ID.bush || id === ID.leaves || id === ID.bush_empty) && h % 5 === 0) late.push(2, sx + T / 2 + Math.sin(time * 0.7 + h) * T * 1.2, sy + T / 2 + Math.cos(time * 0.9 + h * 3) * T * 0.8, h);
      }
    }
    // 블록 가장자리: 위는 밝게, 옆·아래는 어둡게
    ctx.fillStyle = 'rgba(8,6,20,.3)';
    for (i = 0; i < eD.length; i += 4) ctx.fillRect(eD[i], eD[i + 1], eD[i + 2], eD[i + 3]);
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    for (i = 0; i < eL.length; i += 4) ctx.fillRect(eL[i], eL[i + 1], eL[i + 2], eL[i + 3]);

    ambient(G, dt);
    for (i = 0; i < G.mobs.length; i++) { m = G.mobs[i]; drawMob(m, m.x * T - ox, m.y * T - oy, time); }
    drawPlayer(G, p.x * T - ox, p.y * T - oy);
    if (held > 6 && glows.length < 64) glows.push(p.x * T - ox, (p.y - 0.9) * T - oy, T * (held > 11 ? 4.2 : 3.4), 0.2);

    // 나비 (낮, 꽃 둘레)
    for (i = 0; i < late.length; i += 4) if (late[i] === 1) {
      sx = late[i + 1]; sy = late[i + 2]; h = late[i + 3]; fl = Math.abs(Math.sin(time * 13 + h)) * T * 0.14 + 1;
      ctx.fillStyle = ['#ffd23c', '#ff8ab0', '#8ad0ff', '#ffffff'][h % 4];
      ctx.fillRect(sx - fl, sy - T * 0.08, fl, T * 0.16); ctx.fillRect(sx + 1, sy - T * 0.08, fl, T * 0.16);
      ctx.fillStyle = '#3a2414'; ctx.fillRect(sx - 0.5, sy - T * 0.07, 2, T * 0.14);
    }

    // 부스러기: 작은 블록 조각처럼 그림자와 밝은 윗면을 넣는다
    for (i = 0; i < G.parts.length; i++) {
      m = G.parts[i]; if (m.txt) continue;
      ctx.globalAlpha = Math.min(1, m.life / m.max * 2);
      sx = m.x * T - ox - m.s / 2; sy = m.y * T - oy - m.s / 2;
      ctx.fillStyle = 'rgba(20,12,10,.55)'; ctx.fillRect(sx + 1, sy + 1, m.s, m.s);
      ctx.fillStyle = m.col; ctx.fillRect(sx, sy, m.s, m.s);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(sx, sy, m.s, 1.5);
    }
    ctx.globalAlpha = 1;
    drawFx(G, ox, oy);

    // 어둠 덮기 — 칸마다 한 점짜리 작은 그림을 만들어 부드럽게 늘려 덮는다. 밤의 땅 위는 푸르스름하게.
    var dayF = G.dayF, lw = x1 - x0 + 2, lh = y1 - y0 + 2, li, lv, a, s2, d, w = L.w;
    if (!lm || lm.width !== lw || lm.height !== lh) { lm = mk(lw, lh); lmx = lm.getContext('2d'); lmd = lmx.createImageData(lw, lh); }
    d = lmd.data; i = 0;
    for (y = y0 - 1; y <= y1; y++) for (x = x0 - 1; x <= x1; x++, i += 4) {
      li = (y - L.y0) * w + (x - L.x0);
      s2 = L.sky[li]; lv = Math.max(Math.round(s2 * dayF), L.blk[li]);
      a = DARK[lv];
      if (s2 === 15) a *= 0.42;                                  // 뻥 뚫린 하늘은 덜 어둡게 (밤하늘의 별과 달이 보이도록)
      s2 /= 15;
      d[i] = 5 + 5 * s2; d[i + 1] = 6 + 12 * s2; d[i + 2] = 12 + 36 * s2; d[i + 3] = a * 255;
    }
    lmx.putImageData(lmd, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lm, (x0 - 1) * T - ox, (y0 - 1) * T - oy, lw * T, lh * T);

    // 불빛 번짐
    if (glows.length) {
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < glows.length; i += 4) { ctx.globalAlpha = glows[i + 3]; ctx.drawImage(GLOW, glows[i] - glows[i + 2], glows[i + 1] - glows[i + 2], glows[i + 2] * 2, glows[i + 2] * 2); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    // 반짝임과 반딧불 (어둠 위에)
    for (i = 0; i < late.length; i += 4) {
      if (late[i] === 0) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; star(late[i + 1], late[i + 2], late[i + 3]); }
      else if (late[i] === 2) {
        fl = 0.5 + 0.5 * Math.sin(time * 3 + late[i + 3]);
        ctx.globalAlpha = fl * 0.5; ctx.drawImage(SUNG, late[i + 1] - T * 0.3, late[i + 2] - T * 0.3, T * 0.6, T * 0.6);
        ctx.globalAlpha = fl; ctx.fillStyle = '#eaff8a'; ctx.fillRect(late[i + 1] - 1.5, late[i + 2] - 1.5, 3, 3);
      }
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;

    // 겨냥한 칸과 캐는 중 표시
    var aim = G.aim, c, pad, th;
    if (aim && aim.ok) {
      sx = aim.x * T - ox; sy = aim.y * T - oy; c = Math.round(T * 0.3); a = Math.sin(time * 5) + 1;
      for (i = 0; i < 2; i++) {
        ctx.fillStyle = i ? '#ffffff' : 'rgba(20,16,30,.6)'; pad = i ? 0 : 1.5; th = 3;
        for (m = 0; m < 4; m++) {
          var q = CORNERS[m], cx = sx + q[0] * T - q[2] * a, cy = sy + q[1] * T - q[3] * a;
          ctx.fillRect(Math.min(cx, cx + q[2] * c) - pad, Math.min(cy, cy + q[3] * th) - pad, c + pad * 2, th + pad * 2);
          ctx.fillRect(Math.min(cx, cx + q[2] * th) - pad, Math.min(cy, cy + q[3] * c) - pad, th + pad * 2, c + pad * 2);
        }
      }
    }
    var mn = G.mine;
    if (mn.p > 0) {
      sx = mn.x * T - ox; sy = mn.y * T - oy;
      ctx.fillStyle = 'rgba(0,0,0,' + (0.06 + mn.p * 0.14) + ')'; ctx.fillRect(sx, sy, T, T);
      ctx.drawImage(A.cracks, Math.min(4, (mn.p * 5) | 0) * S, 0, S, S, sx, sy, T, T);
      ctx.fillStyle = 'rgba(20,16,30,.75)'; rr(sx + 2, sy + T - 10, T - 4, 8, 4); ctx.fill();
      ctx.fillStyle = '#ffe14a'; rr(sx + 4, sy + T - 8, Math.max(4, (T - 8) * mn.p), 4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(sx + 6, sy + T - 8, Math.max(0, (T - 12) * mn.p), 1);
    }

    ctx.font = '800 ' + Math.max(14, Math.round(T * 0.5)) + 'px system-ui,"Malgun Gothic",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    for (i = 0; i < G.parts.length; i++) {
      m = G.parts[i]; if (!m.txt) continue;
      ctx.globalAlpha = Math.min(1, m.life / m.max * 2);
      ctx.strokeStyle = 'rgba(30,20,40,.75)'; ctx.strokeText(m.txt, m.x * T - ox, m.y * T - oy);
      ctx.fillStyle = m.col || '#fff'; ctx.fillText(m.txt, m.x * T - ox, m.y * T - oy);
    }
    ctx.globalAlpha = 1;
  };
})();
