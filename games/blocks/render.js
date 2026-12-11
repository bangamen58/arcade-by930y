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
      GLOWC = radial(128, [[0, 'rgba(140,255,240,.85)'], [0.35, 'rgba(110,200,255,.3)'], [1, 'rgba(120,120,255,0)']]);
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
    // 먼 산 두 겹 × 낮·밤 (가로로 이어 붙는다). 가까운 산의 낮 그림은 땅마다 따로 (처음 볼 때 만든다)
    HH = Math.round(Math.max(120, R.VH * 0.42));
    HILLDEF = [
      { f: [2, 5, 9], a: [0.3, 0.16, 0.06], base: 0.5, day: ['#8ebfe8', '#b4dcf6'], night: ['#1b2650', '#243262'], tree: 0 },
      { f: [3, 7, 13], a: [0.2, 0.1, 0.05], base: 0.68, day: ['#63b07c', '#9ad6a0'], night: ['#121c3c', '#1a2850'], tree: 1 }
    ];
    HILL = [[null, hillCanvas(0, 'night', null)], [null, hillCanvas(1, 'night', null)]];
    NEARDAY = []; FARDAY = [];
    HILL.bot = HILLDEF.map(function (d) { return [d.day[1], d.night[1]]; });
  }
  // 땅마다 가까운 산 색과 산등성이 모양: 바탕 위·아래, 장식 색, 장식 모양
  var NEARPAL = [
    ['#63b07c', '#9ad6a0', '#4f9a68', 'round'], ['#e2b46a', '#f2d69c', '#b88a4a', 'cactus'], ['#b8d0ec', '#e6f0fc', '#6f8cb4', 'pine'],
    ['#86cc84', '#c2eab0', '#f49ac2', 'round'], ['#8a76c8', '#b4a4e0', '#e2504a', 'mush'], ['#58c4b4', '#a4e6da', '#2f8a46', 'palm'],
    ['#c49048', '#e6c27a', '#e0602a', 'round']
  ];
  // 먼 산 색 (땅마다): 위, 아래, 꼭대기 눈 덮기
  var FARPAL = [['#8ebfe8', '#b4dcf6', 1], ['#e6b48e', '#f4d6b4', 0], ['#a8c8ec', '#d4e8fa', 1], ['#b8a8e4', '#dcd2f4', 1], ['#9a86d0', '#c4b6ea', 0], ['#7cc4e4', '#b4e2f4', 0], ['#d4a07c', '#ecc8a4', 1]];
  var HILLDEF = null, NEARDAY = [], FARDAY = [];
  function hillY(li, px) { var d = HILLDEF[li], s = 0; for (var q = 0; q < 3; q++) s += Math.sin(px / HW * 6.2832 * d.f[q] + li * 2.1 + q * 1.7) * d.a[q]; return (d.base - s * 0.9) * HH; }
  function hillCanvas(li, key, np) {
    var d = HILLDEF[li], c2 = mk(HW, HH), g2 = c2.getContext('2d'), px, q2 = g2.createLinearGradient(0, HH * 0.1, 0, HH);
    var far = li === 0 && np, c0 = np ? np[0] : d[key][0], c1 = np ? np[1] : d[key][1];
    q2.addColorStop(0, c0); q2.addColorStop(1, c1);
    g2.fillStyle = q2; g2.beginPath(); g2.moveTo(0, HH);
    for (px = 0; px <= HW; px += 4) g2.lineTo(px, hillY(li, px));
    g2.lineTo(HW, HH); g2.closePath(); g2.fill();
    if (d.tree && !far) {                                        // 산등성이 장식 (나무·선인장·버섯…)
      var kind = np ? np[3] : 'round', col = np ? np[2] : '#0e1732';
      g2.fillStyle = col;
      for (px = 8; px < HW - 20; px += 22 + (hash(px, 3) % 26)) {
        var ty = hillY(li, px), s2 = 7 + (hash(px, 5) % 7);
        if (kind === 'round') {
          if (np && np[0] === '#c49048') g2.fillStyle = ['#e0602a', '#c8402a', '#e8a030'][hash(px, 9) % 3];
          g2.beginPath(); g2.arc(px, ty - s2 * 0.6, s2, 0, 6.3); g2.arc(px + s2 * 0.8, ty - s2 * 0.2, s2 * 0.7, 0, 6.3); g2.fill(); g2.fillRect(px - 1, ty - s2 * 0.4, 2, s2);
        } else if (kind === 'pine') {
          g2.beginPath(); g2.moveTo(px, ty - s2 * 2.2); g2.lineTo(px + s2 * 0.8, ty + 2); g2.lineTo(px - s2 * 0.8, ty + 2); g2.closePath(); g2.fill();
          g2.fillStyle = '#ffffff'; g2.beginPath(); g2.moveTo(px, ty - s2 * 2.2); g2.lineTo(px + s2 * 0.3, ty - s2 * 1.4); g2.lineTo(px - s2 * 0.3, ty - s2 * 1.4); g2.closePath(); g2.fill(); g2.fillStyle = col;
        } else if (kind === 'cactus') {
          if (hash(px, 7) % 3) continue;
          g2.fillRect(px - 2, ty - s2 * 1.8, 4, s2 * 1.8 + 2); g2.fillRect(px - 6, ty - s2 * 1.2, 3, s2 * 0.6); g2.fillRect(px - 6, ty - s2 * 1.2, 6, 2); g2.fillRect(px + 3, ty - s2 * 1.5, 3, s2 * 0.7); g2.fillRect(px, ty - s2 * 0.9, 6, 2);
        } else if (kind === 'mush') {
          g2.fillStyle = '#efe2c8'; g2.fillRect(px - 2, ty - s2 * 1.4, 4, s2 * 1.4 + 2);
          g2.fillStyle = hash(px, 11) % 3 ? col : '#3a8ae0'; g2.beginPath(); g2.ellipse(px, ty - s2 * 1.4, s2, s2 * 0.6, 0, Math.PI, 0); g2.fill();
          g2.fillStyle = '#fff6ea'; g2.fillRect(px - s2 * 0.4, ty - s2 * 1.7, 2, 2); g2.fillRect(px + s2 * 0.3, ty - s2 * 1.6, 2, 2);
        } else if (kind === 'palm') {
          if (hash(px, 13) % 2) continue;
          g2.strokeStyle = '#8a6a40'; g2.lineWidth = 2.5; g2.beginPath(); g2.moveTo(px, ty + 2); g2.quadraticCurveTo(px + 3, ty - s2, px + 5, ty - s2 * 2); g2.stroke();
          g2.strokeStyle = col; g2.lineWidth = 3; g2.lineCap = 'round';
          for (var fr = -2; fr <= 2; fr++) { g2.beginPath(); g2.moveTo(px + 5, ty - s2 * 2); g2.quadraticCurveTo(px + 5 + fr * 5, ty - s2 * 2.6, px + 5 + fr * 8, ty - s2 * 1.6); g2.stroke(); }
        }
      }
    } else if (far && np[2]) {                                   // 먼 산 꼭대기 눈 (부드러운 띠)
      var cut = HH * 0.2, run = [], y2, k3;
      g2.fillStyle = 'rgba(255,255,255,.6)';
      for (px = 0; px <= HW + 4; px += 4) {
        y2 = px <= HW ? hillY(li, px) : HH;
        if (y2 < cut) run.push(px, y2);
        else if (run.length) {
          g2.beginPath(); g2.moveTo(run[0], run[1]);
          for (k3 = 2; k3 < run.length; k3 += 2) g2.lineTo(run[k3], run[k3 + 1]);
          for (k3 = run.length - 2; k3 >= 0; k3 -= 2) g2.lineTo(run[k3], run[k3 + 1] + (cut - run[k3 + 1]) * 0.55 + Math.sin(run[k3] * 0.3) * 2);
          g2.closePath(); g2.fill(); run.length = 0;
        }
      }
    }
    return c2;
  }
  function farDay(b) { return FARDAY[b] || (FARDAY[b] = hillCanvas(0, 'day', FARPAL[b] || FARPAL[0])); }
  function nearDay(b) { return NEARDAY[b] || (NEARDAY[b] = hillCanvas(1, 'day', NEARPAL[b] || NEARPAL[0])); }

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
  // 땅마다 하늘 물들이기: [r, g, b, 세기]
  var TINT = [[0, 0, 0, 0], [255, 196, 120, 0.4], [226, 238, 255, 0.5], [255, 178, 214, 0.42], [178, 140, 240, 0.5], [110, 232, 222, 0.38], [255, 164, 96, 0.42]];
  var LB = { cur: 0, prev: 0, fade: 1 }, tintC = [0, 0, 0], tintA = 0;
  function landBlend(dt) {
    var c = Math.max(0, Math.min(world.W - 1, Math.floor(cam.x + R.VW / R.T / 2))), b = world.biome ? world.biome[c] : 0;
    if (b !== LB.cur) { LB.prev = LB.fade < 0.5 ? LB.prev : LB.cur; LB.cur = b; LB.fade = 0; }
    LB.fade = Math.min(1, LB.fade + dt * 0.9);
    var a = TINT[LB.prev] || TINT[0], q = TINT[LB.cur] || TINT[0], f = LB.fade;
    tintA = a[3] + (q[3] - a[3]) * f;
    var wa = a[3] * (1 - f), wq = q[3] * f, ws = wa + wq || 1;      // 색은 세기만큼 섞는다 (숲은 색 없음)
    tintC[0] = (a[0] * wa + q[0] * wq) / ws; tintC[1] = (a[1] * wa + q[1] * wq) / ws; tintC[2] = (a[2] * wa + q[2] * wq) / ws;
  }
  function sky(G) {
    var VW = R.VW, VH = R.VH, T = R.T, k = Math.max(0, Math.min(1, (G.dayF - 0.2) / 0.8)), ph = G.phase, t = G.time;
    var dusk = 1 - Math.abs(k - 0.5) * 2, ta = tintA * (0.3 + 0.7 * k);
    var top = mixA([9, 13, 44], [72, 160, 236], k), midc = mixA(mixA(mixA([20, 28, 74], [140, 204, 250], k), [255, 150, 110], dusk * 0.35), tintC, ta * 0.55);
    var bot = mixA(mixA(mixA([36, 44, 96], [206, 238, 255], k), [255, 170, 100], dusk * 0.7), tintC, ta);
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
      for (var pass = 0; pass < 3; pass++) {
        // 가까운 산의 낮: 0 = 앞서 있던 땅, 1 = 지금 땅 (서서히 바뀐다), 2 = 밤
        var img, bc;
        if (pass < 2) {
          var lb = pass ? LB.cur : LB.prev; a = pass ? LB.fade : 1;
          if (pass === 0 && LB.fade >= 1) continue;
          if (i === 0) { img = farDay(lb); bc = (FARPAL[lb] || FARPAL[0])[1]; }
          else { img = nearDay(lb); bc = (NEARPAL[lb] || NEARPAL[0])[1]; }
          if (k < 0.02) continue;
        } else { a = 1 - k; img = HILL[i][1]; bc = HILL.bot[i][1]; }
        if (a < 0.02) continue;
        ctx.globalAlpha = a;
        for (xx = off; xx < VW; xx += w2) ctx.drawImage(img, xx, yy, w2 + 1, h2);
        if (yy + h2 < VH) { ctx.fillStyle = bc; ctx.fillRect(0, yy + h2 - 1, VW, VH - yy - h2 + 1); }
      }
      ctx.globalAlpha = 1;
    }
  }

  // ── 땅마다 날리는 것 (눈·꽃잎·낙엽·포자·모래·반짝임). 시간으로 자리를 셈해서 따로 담아 두지 않는다 ──
  // [개수, 떨어지는 빠르기(음수는 위로), 흔들림, 바람]
  var WX = [[8, 26, 18, 6], [16, 6, 4, 90], [46, 38, 14, 8], [22, 30, 26, 14], [22, -14, 10, 2], [10, 0, 0, 0], [22, 34, 30, 12]];
  var PETAL = ['#ffb0d4', '#ff8ac0', '#ffd0e4'], AUT = ['#e8742a', '#d0402e', '#e8a828', '#f08a3a'], SPORE = ['#7af0f0', '#c4a8ff', '#a8ffcc'];
  function fr(v) { return v - Math.floor(v); }
  function weather(G, b, alpha, ox, oy) {
    var d = WX[b]; if (!d || alpha < 0.02) return;
    var VW = R.VW, VH = R.VH, T = R.T, t = G.time, k = Math.max(0, Math.min(1, (G.dayF - 0.2) / 0.8)), n = d[0], i, x, y, sp, px2, py2, col, rot, a;
    if (b === 0 && k < 0.5) return;                              // 숲: 밤에는 반딧불이 대신한다
    var mW = VW + 80, mH = VH + 60, surf = world.surf;
    for (i = 0; i < n; i++) {
      sp = 0.6 + fr(i * 0.7548) * 0.8;
      px2 = fr(i * 0.6180339) * mW - ox * 0.35 * sp + Math.sin(t * 0.9 * sp + i * 1.7) * d[2] + t * d[3] * sp;
      py2 = fr(i * 0.4142135 + 0.3) * mH - oy * 0.35 * sp + t * d[1] * sp;
      x = ((px2 % mW) + mW) % mW - 40; y = ((py2 % mH) + mH) % mH - 30;
      var col2 = Math.floor((x + ox) / T);                       // 땅속으로는 내리지 않는다
      if (col2 >= 0 && col2 < world.W && y + oy > surf[col2] * T + T * 0.2) continue;
      ctx.globalAlpha = alpha;
      if (b === 2) { ctx.fillStyle = '#ffffff'; a = 1.2 + sp * 1.6; ctx.beginPath(); ctx.arc(x, y, a, 0, 6.3); ctx.fill(); }
      else if (b === 3 || b === 6 || b === 0) {
        rot = t * (1.5 + sp) + i; col = b === 3 ? PETAL[i % 3] : (b === 6 ? AUT[i % 4] : '#5cb85c');
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, (b === 3 ? 3.2 : 4.2) * sp, (b === 3 ? 2 : 2.6) * sp * Math.abs(Math.cos(rot)) + 0.6, rot * 0.5, 0, 6.3); ctx.fill();
      } else if (b === 4) {
        a = 0.5 + 0.5 * Math.sin(t * 2 + i * 2.3);
        ctx.globalAlpha = alpha * (0.35 + 0.4 * a) * (1.3 - k * 0.5); ctx.drawImage(SUNG, x - 7, y - 7, 14, 14);
        ctx.globalAlpha = alpha * (0.6 + 0.4 * a); ctx.fillStyle = SPORE[i % 3]; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      } else if (b === 1) { ctx.globalAlpha = alpha * 0.55; ctx.fillStyle = '#f4dca0'; ctx.fillRect(x, y, 2 + sp * 3, 1.5); }
      else if (b === 5) {
        a = Math.sin(t * 1.6 + i * 2.1); if (a < 0.3) continue;
        ctx.globalAlpha = alpha * (a - 0.3); ctx.fillStyle = '#ffffff'; star(x, VH * 0.25 + (y % (VH * 0.5)), 4 + sp * 3);
      }
    }
    ctx.globalAlpha = 1;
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
    if (G.ex && G.ex.hat && !G.free) drawHat(G.ex.hat, u, hy);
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
  // 모자 (머리 왼쪽 위가 hy, 얼굴은 +x 쪽). 선 색과 굵기는 주인공 것을 그대로 쓴다.
  var CATEAR = [[-0.3, 0.12], [0.22, 0.1]], HATFL = [[-0.3, 0.1, '#ff7ab8'], [0.0, -0.03, '#ffd23c'], [0.3, 0.08, '#6ad0ff']];
  function drawHat(k, u, hy) {
    var i, j, x, y;
    ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = Math.max(1.5, u * 0.05); ctx.lineJoin = 'round';
    if (k === 'ribbon') {
      ctx.beginPath(); ctx.moveTo(-0.22 * u, hy + 0.06 * u); ctx.lineTo(-0.46 * u, hy - 0.12 * u); ctx.lineTo(-0.44 * u, hy + 0.22 * u); ctx.closePath(); paint('#ff7ab8');
      ctx.beginPath(); ctx.moveTo(-0.22 * u, hy + 0.06 * u); ctx.lineTo(0.0 * u, hy - 0.16 * u); ctx.lineTo(0.02 * u, hy + 0.2 * u); ctx.closePath(); paint('#ff7ab8');
      ctx.beginPath(); ctx.arc(-0.22 * u, hy + 0.05 * u, 0.08 * u, 0, 6.3); paint('#ffb0d4');
    } else if (k === 'straw') {
      ctx.beginPath(); ctx.ellipse(0.01 * u, hy + 0.1 * u, 0.62 * u, 0.12 * u, 0, 0, 6.3); paint('#f2d27a');
      ctx.beginPath(); ctx.moveTo(-0.3 * u, hy + 0.08 * u); ctx.quadraticCurveTo(-0.3 * u, hy - 0.32 * u, 0.01 * u, hy - 0.32 * u); ctx.quadraticCurveTo(0.32 * u, hy - 0.32 * u, 0.32 * u, hy + 0.08 * u); ctx.closePath(); paint('#f8e08e');
      ctx.fillStyle = '#e8404a'; ctx.fillRect(-0.3 * u, hy - 0.04 * u, 0.62 * u, 0.09 * u);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-0.2 * u, hy - 0.24 * u, 0.12 * u, 0.05 * u);
    } else if (k === 'cat') {
      for (j = 0; j < 2; j++) {
        x = CATEAR[j][0] * u; y = hy + CATEAR[j][1] * u;
        ctx.beginPath(); ctx.moveTo(x - 0.13 * u, y); ctx.lineTo(x + 0.02 * u, y - 0.34 * u); ctx.lineTo(x + 0.16 * u, y); ctx.closePath(); paint('#ffb26a');
        ctx.fillStyle = '#ff9ac8'; ctx.beginPath(); ctx.moveTo(x - 0.06 * u, y - 0.02 * u); ctx.lineTo(x + 0.02 * u, y - 0.22 * u); ctx.lineTo(x + 0.09 * u, y - 0.02 * u); ctx.closePath(); ctx.fill();
      }
    } else if (k === 'flower') {
      ctx.beginPath(); ctx.ellipse(0.01 * u, hy + 0.16 * u, 0.44 * u, 0.2 * u, 0, 3.3, 6.1); ctx.stroke();
      for (j = 0; j < 3; j++) {
        x = HATFL[j][0] * u; y = hy + HATFL[j][1] * u;
        ctx.fillStyle = HATFL[j][2];
        for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.257) * 0.07 * u, y + Math.sin(i * 1.257) * 0.07 * u, 0.06 * u, 0, 6.3); ctx.fill(); }
        ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(x, y, 0.045 * u, 0, 6.3); ctx.fill();
      }
    } else if (k === 'crown') {
      var y0 = hy + 0.06 * u;
      ctx.beginPath(); ctx.moveTo(-0.3 * u, y0); ctx.lineTo(-0.32 * u, y0 - 0.3 * u); ctx.lineTo(-0.16 * u, y0 - 0.14 * u); ctx.lineTo(0.01 * u, y0 - 0.36 * u);
      ctx.lineTo(0.18 * u, y0 - 0.14 * u); ctx.lineTo(0.34 * u, y0 - 0.3 * u); ctx.lineTo(0.32 * u, y0); ctx.closePath(); paint('#ffd23c');
      ctx.fillStyle = '#fff6b8'; ctx.fillRect(-0.26 * u, y0 - 0.08 * u, 0.54 * u, 0.04 * u);
      ctx.fillStyle = '#e8404a'; ctx.beginPath(); ctx.arc(0.01 * u, y0 - 0.12 * u, 0.05 * u, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#52e0d0'; ctx.beginPath(); ctx.arc(-0.2 * u, y0 - 0.06 * u, 0.035 * u, 0, 6.3); ctx.arc(0.22 * u, y0 - 0.06 * u, 0.035 * u, 0, 6.3); ctx.fill();
    } else if (k === 'astro') {
      var cx = 0.01 * u, cy = hy + 0.45 * u;
      ctx.fillStyle = 'rgba(190,230,255,.28)'; ctx.beginPath(); ctx.arc(cx, cy, 0.58 * u, 0, 6.3); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, u * 0.07); ctx.stroke();
      ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = Math.max(1, u * 0.03); ctx.beginPath(); ctx.arc(cx, cy, 0.62 * u, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1.5, u * 0.05); ctx.beginPath(); ctx.arc(cx, cy, 0.46 * u, 3.6, 4.4); ctx.stroke();
      ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = Math.max(1.2, u * 0.04); ctx.beginPath(); ctx.moveTo(cx, cy - 0.62 * u); ctx.lineTo(cx, cy - 0.82 * u); ctx.stroke();
      ctx.fillStyle = '#ff6a8a'; ctx.beginPath(); ctx.arc(cx, cy - 0.85 * u, 0.06 * u, 0, 6.3); ctx.fill();
    }
  }

  // ── 동물 친구 (어느 그림판에나 그린다: 놀이 화면과 도감 그림) ──
  // c: 그림판, sx/sy: 발밑 가운데, u: 한 칸 크기, f: 보는 쪽(1/-1), t: 시간, mv: 움직이는 중
  var PETCOL = {
    bunny: ['#fbf6f0', '#e2d8d0'], chick: ['#ffe14a', '#f2b830'], penguin: ['#34406a', '#222c4e'],
    crab: ['#f0645a', '#c8443e'], squirrel: ['#d8843a', '#a85e22'], shroom: ['#f6ead2', '#d8c8a8']
  };
  var CC = null;                                                // 지금 그리는 그림판 (E·D 가 쓴다)
  function E(x, y, a, b, r, fill) { CC.beginPath(); CC.ellipse(x, y, a, b, r || 0, 0, 6.3); CC.fillStyle = fill; CC.fill(); CC.stroke(); }
  function D(x, y, a, b, fill) { CC.beginPath(); CC.ellipse(x, y, a, b, 0, 0, 6.3); CC.fillStyle = fill; CC.fill(); }
  function drawCritter(c, k, sx, sy, u, f, t, mv) {
    var col = PETCOL[k] || PETCOL.bunny, bob = mv ? Math.abs(Math.sin(t * 10)) * 0.16 * u : Math.sin(t * 2.2) * 0.012 * u;
    var sq = mv ? 1 + Math.sin(t * 20) * 0.05 : 1;
    CC = c;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(sx, sy, 0.3 * u, 0.07 * u, 0, 0, 6.3); c.fill();
    c.translate(sx, sy - bob); c.scale(f, sq);
    c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#4a2a14'; c.lineWidth = Math.max(1.2, u * 0.045);
    var ey = -0.34 * u;
    if (k === 'bunny') {
      E(-0.12 * u, -0.72 * u, 0.075 * u, 0.24 * u, -0.15, col[0]); E(0.1 * u, -0.74 * u, 0.075 * u, 0.24 * u, 0.15, col[0]);
      D(-0.12 * u, -0.72 * u, 0.035 * u, 0.15 * u, '#ffb0c8'); D(0.1 * u, -0.74 * u, 0.035 * u, 0.15 * u, '#ffb0c8');
      E(-0.33 * u, -0.26 * u, 0.09 * u, 0.09 * u, 0, '#ffffff');
      E(0, -0.28 * u, 0.33 * u, 0.28 * u, 0, col[0]);
      D(0.27 * u, -0.27 * u, 0.04 * u, 0.03 * u, '#ff7aa0');
    } else if (k === 'chick') {
      E(0, -0.3 * u, 0.3 * u, 0.29 * u, 0, col[0]);
      c.beginPath(); c.moveTo(0, -0.58 * u); c.quadraticCurveTo(0.02 * u, -0.72 * u, 0.1 * u, -0.7 * u); c.moveTo(0, -0.58 * u); c.quadraticCurveTo(-0.08 * u, -0.72 * u, -0.12 * u, -0.66 * u); c.stroke();
      E(-0.1 * u, -0.24 * u, 0.13 * u, 0.09 * u, 0.4, col[1]);
      c.beginPath(); c.moveTo(0.27 * u, -0.34 * u); c.lineTo(0.42 * u, -0.29 * u); c.lineTo(0.27 * u, -0.24 * u); c.closePath(); c.fillStyle = '#ff8a1a'; c.fill(); c.stroke();
      c.fillStyle = '#ff8a1a'; c.fillRect(-0.1 * u, -0.03 * u, 0.06 * u, 0.04 * u); c.fillRect(0.06 * u, -0.03 * u, 0.06 * u, 0.04 * u);
      ey = -0.38 * u;
    } else if (k === 'penguin') {
      E(-0.27 * u, -0.32 * u, 0.07 * u, 0.17 * u, 0.4, col[1]);
      E(0, -0.36 * u, 0.29 * u, 0.36 * u, 0, col[0]);
      D(0.08 * u, -0.28 * u, 0.18 * u, 0.25 * u, '#ffffff');
      c.beginPath(); c.moveTo(0.24 * u, -0.44 * u); c.lineTo(0.4 * u, -0.4 * u); c.lineTo(0.24 * u, -0.36 * u); c.closePath(); c.fillStyle = '#ffa82e'; c.fill(); c.stroke();
      E(-0.08 * u, -0.01 * u, 0.09 * u, 0.04 * u, 0, '#ffa82e'); E(0.14 * u, -0.01 * u, 0.09 * u, 0.04 * u, 0, '#ffa82e');
      ey = -0.48 * u;
    } else if (k === 'crab') {
      var cl = mv ? Math.sin(t * 14) * 0.05 * u : Math.sin(t * 3) * 0.02 * u;
      c.beginPath(); for (var i = -1; i <= 1; i += 2) { c.moveTo(i * 0.25 * u, -0.12 * u); c.lineTo(i * 0.36 * u, 0); c.moveTo(i * 0.15 * u, -0.1 * u); c.lineTo(i * 0.22 * u, 0); } c.stroke();
      E(-0.42 * u, -0.34 * u + cl, 0.11 * u, 0.1 * u, 0, col[0]); E(0.42 * u, -0.34 * u - cl, 0.11 * u, 0.1 * u, 0, col[0]);
      E(0, -0.22 * u, 0.36 * u, 0.2 * u, 0, col[0]);
      c.beginPath(); c.moveTo(-0.08 * u, -0.38 * u); c.lineTo(-0.08 * u, -0.52 * u); c.moveTo(0.12 * u, -0.38 * u); c.lineTo(0.12 * u, -0.52 * u); c.stroke();
      E(-0.08 * u, -0.56 * u, 0.07 * u, 0.07 * u, 0, '#ffffff'); E(0.12 * u, -0.56 * u, 0.07 * u, 0.07 * u, 0, '#ffffff');
      D(-0.06 * u, -0.56 * u, 0.035 * u, 0.04 * u, '#2a2340'); D(0.14 * u, -0.56 * u, 0.035 * u, 0.04 * u, '#2a2340');
      D(-0.24 * u, -0.18 * u, 0.05 * u, 0.03 * u, 'rgba(255,170,190,.8)'); D(0.26 * u, -0.18 * u, 0.05 * u, 0.03 * u, 'rgba(255,170,190,.8)');
      c.beginPath(); c.arc(0.02 * u, -0.2 * u, 0.05 * u, 0.3, 2.84); c.stroke();
      c.restore(); return;
    } else if (k === 'squirrel') {
      E(-0.3 * u, -0.5 * u, 0.19 * u, 0.32 * u, -0.35, col[0]);
      D(-0.33 * u, -0.56 * u, 0.09 * u, 0.2 * u, '#f0b070');
      E(-0.06 * u, -0.6 * u, 0.06 * u, 0.09 * u, -0.3, col[0]); E(0.14 * u, -0.6 * u, 0.06 * u, 0.09 * u, 0.3, col[0]);
      E(0.04 * u, -0.3 * u, 0.27 * u, 0.28 * u, 0, col[0]);
      D(0.12 * u, -0.22 * u, 0.13 * u, 0.15 * u, '#fbe2c0');
      D(0.29 * u, -0.32 * u, 0.035 * u, 0.03 * u, '#5a2e14');
    } else if (k === 'shroom') {
      E(0, -0.22 * u, 0.22 * u, 0.22 * u, 0, col[0]);
      c.beginPath(); c.moveTo(-0.38 * u, -0.4 * u); c.quadraticCurveTo(-0.36 * u, -0.86 * u, 0, -0.86 * u); c.quadraticCurveTo(0.36 * u, -0.86 * u, 0.38 * u, -0.4 * u); c.closePath();
      c.fillStyle = '#e24a46'; c.fill(); c.stroke();
      D(-0.16 * u, -0.62 * u, 0.07 * u, 0.06 * u, '#fff6ea'); D(0.12 * u, -0.7 * u, 0.06 * u, 0.05 * u, '#fff6ea'); D(0.26 * u, -0.5 * u, 0.05 * u, 0.04 * u, '#fff6ea');
      ey = -0.26 * u;
    }
    // 눈과 볼
    var bl = ((t + sx * 0.01) % 3.3) < 0.12 ? 0.2 : 1;
    D(0.08 * u, ey, 0.04 * u, 0.055 * u * bl, '#2a2340'); D(0.22 * u, ey, 0.04 * u, 0.055 * u * bl, '#2a2340');
    if (bl === 1) { D(0.09 * u, ey - 0.02 * u, 0.015 * u, 0.015 * u, '#ffffff'); D(0.23 * u, ey - 0.02 * u, 0.015 * u, 0.015 * u, '#ffffff'); }
    D(0.0, ey + 0.09 * u, 0.05 * u, 0.03 * u, 'rgba(255,120,150,.6)'); D(0.29 * u, ey + 0.09 * u, 0.04 * u, 0.03 * u, 'rgba(255,120,150,.6)');
    c.restore();
  }
  R.drawCritter = drawCritter;
  var critUrls = {};
  R.critterUrl = function (k) {
    if (critUrls[k]) return critUrls[k];
    var c = mk(80, 80), g2 = c.getContext('2d');
    drawCritter(g2, k, 40, 70, 64, 1, 0.5, false);
    return (critUrls[k] = c.toDataURL());
  };
  function heart(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); ctx.fill();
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
  var fx = [], FXMAX = 110, lastT = 0, stepT = 0, bubT = 0, shk = 0, prev = { ground: true, water: false, vy: 0 };
  R.shake = function (a) { if (a > shk) shk = Math.min(1, a); };
  var CONF = ['#ff6a8a', '#ffd23c', '#6ad0ff', '#7ae07a', '#c48aff', '#ffffff'];
  R.confetti = function (x, y) {
    for (var i = 0; i < 26; i++) addFx({ k: 'conf', x: x + (Math.random() - 0.5) * 0.6, y: y, vx: (Math.random() - 0.5) * 9, vy: -5 - Math.random() * 6, life: 1.1 + Math.random() * 0.5, col: CONF[i % 6], s: 0.17 + Math.random() * 0.1, r: Math.random() * 6 });
  };
  R.hearts = function (x, y, n) {
    for (var i = 0; i < (n || 4); i++) addFx({ k: 'heart', x: x + (Math.random() - 0.5) * 0.8, y: y - Math.random() * 0.3, vx: (Math.random() - 0.5) * 1.2, vy: -1.4 - Math.random() * 1.2, life: 0.9 + Math.random() * 0.4, s: 0.13 + Math.random() * 0.07 });
  };
  R.stars = function (x, y) {
    for (var i = 0; i < 16; i++) addFx({ k: 'spark', x: x + (Math.random() - 0.5) * 1.4, y: y - Math.random(), vx: (Math.random() - 0.5) * 5, vy: -2 - Math.random() * 4, life: 0.8 + Math.random() * 0.5, col: i % 3 ? '#ffe14a' : '#ffffff', s: 0.2 + Math.random() * 0.12 });
  };
  R.onGrow = function (x, y) {
    addFx({ k: 'ring', x: x + 0.5, y: y + 0.5, life: 0.4 });
    for (var i = 0; i < 10; i++) addFx({ k: 'spark', x: x + 0.5 + (Math.random() - 0.5) * 2, y: y - Math.random() * 3, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2, life: 0.7, col: i % 2 ? '#b4ee98' : '#fff6b0', s: 0.18 });
  };
  function addFx(o) { if (fx.length >= FXMAX) fx.shift(); o.max = o.life; fx.push(o); }
  R.onPlace = function (x, y, b) {
    var pal = A.pal(b.key), i;
    addFx({ k: 'ring', x: x + 0.5, y: y + 0.5, life: 0.28 });
    for (i = 0; i < 6; i++) addFx({ k: 'dust', x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4, life: 0.35, col: pal[(Math.random() * pal.length) | 0], s: 0.12 });
  };
  var SPARK = { ore_coal: '#dfe2ea', ore_iron: '#ffe0b8', ore_gold: '#fff3a8', ore_gem: '#b8fff6', gold_block: '#fff3a8', gem_block: '#b8fff6', iron_block: '#ffffff', lamp: '#fff3a8' };
  R.onBreak = function (x, y, b, item) {
    var i, c = SPARK[b.key];
    addFx({ k: 'puff', x: x + 0.5, y: y + 0.5, life: 0.3 });
    if (b.key === 'ore_gem' || b.key === 'ore_gold') R.shake(0.35);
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
      if (B[world.get(Math.floor(p.x), Math.floor(p.y - 1.5))].liquid) {   // 물속에서 뽀글뽀글
        bubT += dt;
        if (bubT > 0.55) { bubT = 0; addFx({ k: 'bub', x: p.x + p.face * 0.25, y: p.y - 1.4, vx: (Math.random() - 0.5) * 0.4, vy: -1.6, life: 1.1, s: 0.07 + Math.random() * 0.06 }); }
      }
      prev.ground = p.ground; prev.water = water; prev.vy = p.vy;
    }
    for (i = fx.length - 1; i >= 0; i--) {
      var q = fx[i]; q.life -= dt;
      if (q.life <= 0) { fx.splice(i, 1); continue; }
      if (q.vx !== undefined) {
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.k === 'drop' || q.k === 'spark') q.vy += 12 * dt;
        else if (q.k === 'conf') { q.vy += 9 * dt; q.vx *= 1 - dt * 1.5; if (q.vy > 2.2) q.vy = 2.2; }
        else if (q.k === 'bub' && !B[world.get(Math.floor(q.x), Math.floor(q.y))].liquid) q.life = Math.min(q.life, 0.05);
      }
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
      else if (q.k === 'puff') { ctx.globalAlpha = k * 0.55; ctx.fillStyle = '#ffffff'; s = T * (0.25 + (1 - k) * 0.5); ctx.beginPath(); ctx.arc(x, y, s, 0, 6.3); ctx.fill(); }
      else if (q.k === 'conf') { ctx.globalAlpha = Math.min(1, k * 3); ctx.fillStyle = q.col; s = q.s * T; var cw = s * Math.abs(Math.cos(q.life * 9 + q.r)) + 1; ctx.fillRect(x - cw / 2, y - s * 0.35, cw, s * 0.7); }
      else if (q.k === 'bub') { ctx.globalAlpha = Math.min(1, k * 3) * 0.85; ctx.strokeStyle = '#eaf8ff'; ctx.lineWidth = 1.5; s = q.s * T; ctx.beginPath(); ctx.arc(x + Math.sin(q.life * 8) * 2, y, s, 0, 6.3); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - s * 0.4, y - s * 0.5, 2, 2); }
      else if (q.k === 'heart') { ctx.globalAlpha = Math.min(1, k * 2.5); ctx.fillStyle = '#ff5a8a'; heart(x, y, q.s * T); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - q.s * T * 0.55, y - q.s * T * 0.5, 2, 2); }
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
  var FULL = B.map(function (b) { return !!(b.opaque || b.key === 'glass' || b.key === 'ice' || b.key === 'lamp' || b.key === 'leaves' || b.key === 'snowleaf' || b.key === 'blossom' || b.key === 'maple' || b.key === 'mush_cap' || b.key === 'mush_cap_b'); });
  var TWINK = {}; ['ore_gold', 'ore_gem', 'ore_iron', 'gold_block', 'gem_block', 'iron_block'].forEach(function (k) { TWINK[ID[k]] = 1; });
  var FLOWER = {}; ['flower_r', 'flower_y', 'flower_b', 'flower_p'].forEach(function (k) { FLOWER[ID[k]] = 1; });
  var CORAL_ID = ID.coral;
  var eD = [], eL = [], glows = [], glowsC = [], late = [], lm = null, lmx = null, lmd = null, GLOWC = null;
  // 땅 위 꾸밈을 고르는 표 (아래 블록 번호 → 꾸밈 고르기)
  var DEC = {}; DEC[ID.grass] = 1; DEC[ID.moss] = 2; DEC[ID.snow] = 3; DEC[ID.sand] = 4;
  function decorOf(gid, x, h) {
    var d = DEC[gid], bi = world.biome[x], m;
    if (d === 1) {
      m = h % 13;
      if (bi === 6 && m < 6) return 3;
      if (bi === 3 && m < 5) return 4;
      return m < 3 ? 0 : m === 3 ? 1 : m === 4 ? 2 : -1;
    }
    if (d === 2) { m = h % 7; return m === 0 ? 7 : m < 3 ? 0 : -1; }
    if (d === 3) return h % 5 === 0 ? 5 : -1;
    if (d === 4) { m = h % 11; return m === 0 ? 6 : m === 1 ? 2 : (bi === 1 && m < 4) ? 8 : -1; }
    return -1;
  }
  var CORNERS = [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]];

  R.draw = function () {
    var G = BW.game, T = R.T, VW = R.VW, VH = R.VH, p = G.p, time = G.time;
    var dt = Math.max(0, Math.min(0.05, time - lastT)); lastT = time;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    landBlend(dt);

    var ox = Math.round(cam.x * T), oy = Math.round(cam.y * T);
    if (shk > 0) {                                               // 살짝 흔들기 (큰 일이 생겼을 때)
      ox += Math.round(Math.sin(time * 87) * shk * T * 0.12); oy += Math.round(Math.cos(time * 71) * shk * T * 0.09);
      shk = Math.max(0, shk - dt * 2.4);
    }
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
    eD.length = 0; eL.length = 0; glows.length = 0; glowsC.length = 0; late.length = 0;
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
          i = (x < 0 || x >= W) ? 3 : (y - surf[x] < 6 + (h >> 4 & 1) ? (world.biome[x] === 1 || world.biome[x] === 5 ? 2 : 0) : 1);
          ctx.drawImage(A.walls, i * S, v * S, S, S, sx, sy, T, T);
          if (!FULL[id]) {                                       // 뒷벽에 드리우는 블록 그늘
            if (up) ctx.drawImage(SH, 0, 0, T, T, sx, sy, T, T);
            if (lf) ctx.drawImage(SH, T, 0, T, T, sx, sy, T, T);
            if (rt) ctx.drawImage(SH, T * 2, 0, T, T, sx, sy, T, T);
            if (dn) ctx.drawImage(SH, T * 3, 0, T, T, sx, sy, T, T);
          }
        }
        if (!id) {
          if (!wall && y < world.H - 1) {                          // 땅 위 꾸밈: 풀포기·조약돌·낙엽·꽃잎·눈 반짝·조개
            i = decorOf(world.get(x, y + 1), x < 0 ? 0 : x >= W ? W - 1 : x, h >> 3);
            if (i >= 0) ctx.drawImage(A.decor, i * S, 0, S, S, sx, sy, T, T);
          }
          continue;
        }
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
        if (id === CORAL_ID && (world.get(x, y - 1) === bw || world.get(x - 1, y) === bw || world.get(x + 1, y) === bw)) ctx.drawImage(A.water, ((wf + x * 3 + y * 5) % A.WF) * S, 0, S, S, sx, sy, T, T);   // 산호 뒤 물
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
          } else if (b.key === 'treasure') {                    // 보물 상자: 금빛이 퍼지고 반짝반짝
            if (glows.length < 60) glows.push(sx + T / 2, sy + T * 0.6, T * 2.6, 0.32 + fl * 0.05);
            if (((time * 0.8 + (h % 40) / 40) % 1) < 0.25) late.push(0, sx + T * (0.2 + (h % 7) * 0.09), sy + T * (0.1 + ((h >> 3) % 5) * 0.08), T * 0.18);
          } else if (b.key === 'glowshroom' || b.key === 'crystal') {   // 푸른 빛이 숨 쉬듯
            if (glowsC.length < 80) glowsC.push(sx + T / 2, sy + T * 0.6, T * (b.key === 'crystal' ? 2.2 : 1.8), 0.2 + 0.08 * Math.sin(time * 1.7 + h));
            if (b.key === 'crystal' && ((time * 0.6 + (h % 50) / 50) % 1) < 0.12) late.push(0, sx + T * 0.45, sy + T * 0.3, T * 0.16);
          } else {
            ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.2 * Math.sin(time * 2 + h)) + ')'; ctx.fillRect(sx + T * 0.2, sy + T * 0.2, T * 0.6, T * 0.6);
            if (glows.length < 60) glows.push(sx + T / 2, sy + T / 2, T * 4.2, 0.22);
          }
        } else if (id === CORAL_ID && (h & 1)) late.push(3, sx + T * (0.3 + (h % 5) * 0.1), sy, h);
        else if (FLOWER[id] && k > 0.8 && h % 3 === 0) late.push(1, sx + T / 2 + Math.sin(time * 1.3 + h) * T * 0.9, sy + T * 0.1 + Math.sin(time * 2.1 + h * 2) * T * 0.4, h);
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
    if (G.crits) for (i = 0; i < G.crits.length; i++) { m = G.crits[i]; drawCritter(ctx, m.k, m.x * T - ox, m.y * T - oy, T, m.face, time + i * 0.7, m.mv); }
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
    if (glows.length || glowsC.length) {
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < glows.length; i += 4) { ctx.globalAlpha = glows[i + 3]; ctx.drawImage(GLOW, glows[i] - glows[i + 2], glows[i + 1] - glows[i + 2], glows[i + 2] * 2, glows[i + 2] * 2); }
      for (i = 0; i < glowsC.length; i += 4) { ctx.globalAlpha = glowsC[i + 3]; ctx.drawImage(GLOWC, glowsC[i] - glowsC[i + 2], glowsC[i + 1] - glowsC[i + 2], glowsC[i + 2] * 2, glowsC[i + 2] * 2); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    // 땅마다 날리는 것 (하늘이 보일 때만)
    if (needSky) {
      if (LB.fade < 1) weather(G, LB.prev, 1 - LB.fade, ox, oy);
      weather(G, LB.cur, LB.fade, ox, oy);
    }
    // 반짝임과 반딧불 (어둠 위에)
    for (i = 0; i < late.length; i += 4) {
      if (late[i] === 0) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; star(late[i + 1], late[i + 2], late[i + 3]); }
      else if (late[i] === 2) {
        fl = 0.5 + 0.5 * Math.sin(time * 3 + late[i + 3]);
        ctx.globalAlpha = fl * 0.5; ctx.drawImage(SUNG, late[i + 1] - T * 0.3, late[i + 2] - T * 0.3, T * 0.6, T * 0.6);
        ctx.globalAlpha = fl; ctx.fillStyle = '#eaff8a'; ctx.fillRect(late[i + 1] - 1.5, late[i + 2] - 1.5, 3, 3);
      } else if (late[i] === 3) {                                // 산호에서 올라오는 방울
        h = late[i + 3]; fl = (time * 0.5 + (h % 17) / 17) % 1;
        ctx.globalAlpha = (1 - fl) * 0.8; ctx.strokeStyle = '#eaf8ff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(late[i + 1] + Math.sin(time * 3 + h) * T * 0.08, late[i + 2] - fl * T * 1.6, T * (0.05 + fl * 0.05), 0, 6.3); ctx.stroke();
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
      a = m.max - m.life; a = a < 0.1 ? 0.5 + a * 7 : a < 0.2 ? 1.2 - (a - 0.1) * 2 : 1;   // 퐁 하고 커졌다가 자리 잡는다
      ctx.setTransform(dpr * a, 0, 0, dpr * a, (m.x * T - ox) * dpr, (m.y * T - oy) * dpr);
      ctx.strokeStyle = 'rgba(30,20,40,.75)'; ctx.strokeText(m.txt, 0, 0);
      ctx.fillStyle = m.col || '#fff'; ctx.fillText(m.txt, 0, 0);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
  };
})();
