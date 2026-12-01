// 블록 세상 — 그리기. 화면에 보이는 칸만 그리고, 빛은 보이는 둘레만 계산한다.
(function () {
  var BW = window.BW, B = BW.blocks, ID = BW.ID, world = BW.world, A = BW.art;
  var R = (BW.render = { T: 32, VW: 0, VH: 0, cam: { x: 0, y: 0 } });
  var cv, ctx, dpr = 1, cam = R.cam;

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
  }
  R.toWorld = function (px, py) { return [px / R.T + cam.x, py / R.T + cam.y]; };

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
  function mix(a, b, k) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * k) + ',' + Math.round(a[1] + (b[1] - a[1]) * k) + ',' + Math.round(a[2] + (b[2] - a[2]) * k) + ')'; }
  function mixA(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function sky(G) {
    var VW = R.VW, VH = R.VH, k = Math.max(0, Math.min(1, (G.dayF - 0.2) / 0.8)), ph = G.phase;
    var dusk = 1 - Math.abs(k - 0.5) * 2;
    var top = mixA([11, 16, 48], [95, 180, 240], k), bot = mixA(mixA([26, 36, 80], [191, 230, 255], k), [255, 154, 92], dusk * 0.6);
    var gr = ctx.createLinearGradient(0, 0, 0, VH);
    gr.addColorStop(0, mix(top, top, 0)); gr.addColorStop(1, mix(bot, bot, 0));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
    var i;
    if (k < 0.7) {
      ctx.fillStyle = '#fff';
      for (i = 0; i < 50; i++) {
        ctx.globalAlpha = (1 - k / 0.7) * (0.4 + ((i * 37) % 10) / 16);
        ctx.fillRect((i * 9973) % VW, (i * 6151) % Math.round(VH * 0.7), 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    var day = ph < 0.62, q = day ? ph / 0.62 : (ph - 0.62) / 0.38;
    var sx = VW * q, sy = VH * 0.5 - Math.sin(Math.PI * q) * VH * 0.4, rad = Math.max(16, R.T * 0.7);
    ctx.fillStyle = day ? '#ffe14a' : '#f2f4ff';
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.3); ctx.fill();
    if (!day) { ctx.fillStyle = mix(top, top, 0); ctx.beginPath(); ctx.arc(sx + rad * 0.4, sy - rad * 0.2, rad * 0.8, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.25 + 0.6 * k;
    for (i = 0; i < 6; i++) {
      var cx = ((i * 263 + G.time * (5 + i)) % (VW + 240)) - 120, cy = 24 + (i * 71) % Math.round(VH * 0.3), cw = 70 + (i * 29) % 60;
      ctx.fillRect(cx, cy, cw, 16); ctx.fillRect(cx + 14, cy - 10, cw - 34, 12);
    }
    ctx.globalAlpha = 1;
  }

  // ── 주인공과 몹 ─────────────────────────────────────
  function drawPlayer(G, sx, sy) {
    var p = G.p, u = R.T, f = p.face, sw = p.moving ? Math.sin(p.walk * 12) : 0;
    if (p.inv > 0 && ((p.inv * 12) | 0) % 2) return;
    ctx.fillStyle = '#3b5fc0';
    ctx.fillRect(sx - 0.24 * u + sw * 0.1 * u, sy - 0.6 * u, 0.22 * u, 0.6 * u);
    ctx.fillRect(sx + 0.02 * u - sw * 0.1 * u, sy - 0.6 * u, 0.22 * u, 0.6 * u);
    ctx.fillStyle = '#ff8a3c'; ctx.fillRect(sx - 0.27 * u, sy - 1.22 * u, 0.54 * u, 0.64 * u);
    ctx.fillStyle = '#ffd2a8'; ctx.fillRect(sx - 0.3 * u, sy - 1.8 * u, 0.6 * u, 0.6 * u);
    ctx.fillStyle = '#6b3f1d'; ctx.fillRect(sx - 0.3 * u, sy - 1.8 * u, 0.6 * u, 0.17 * u);
    ctx.fillRect(f > 0 ? sx - 0.3 * u : sx + 0.18 * u, sy - 1.8 * u, 0.12 * u, 0.4 * u);
    ctx.fillStyle = '#222'; ctx.fillRect(sx + f * 0.14 * u - 0.04 * u, sy - 1.5 * u, 0.08 * u, 0.12 * u);
    ctx.fillStyle = '#e06a5a'; ctx.fillRect(sx + f * 0.12 * u - 0.06 * u, sy - 1.32 * u, 0.12 * u, 0.04 * u);
    var held = G.inv[G.sel];
    var ay = sy - 1.16 * u + (G.mine.p > 0 ? Math.sin(G.time * 20) * 0.08 * u : sw * 0.05 * u);
    ctx.fillStyle = '#ffd2a8'; ctx.fillRect(sx + f * 0.1 * u - 0.09 * u, ay, 0.18 * u, 0.46 * u);
    if (held) ctx.drawImage(A.img(held.k), sx + f * 0.34 * u - 0.24 * u, ay + 0.1 * u, 0.48 * u, 0.48 * u);
  }
  function drawMob(m, sx, sy, time) {
    var u = R.T, sq = m.ground ? 1 + Math.sin(time * 6 + m.x) * 0.06 : 0.9, w = 0.84 * u * (2 - sq), h = 0.7 * u * sq;
    ctx.fillStyle = m.hurt > 0 ? '#fff' : '#b684f5';
    ctx.beginPath(); ctx.ellipse(sx, sy - h / 2, w / 2, h / 2, 0, 0, 6.3); ctx.fill();
    ctx.fillRect(sx - w / 2, sy - h / 2, w, h / 2);
    ctx.fillStyle = '#8a56d0';
    ctx.fillRect(sx - w * 0.3, sy - h - 0.08 * u, 0.1 * u, 0.14 * u); ctx.fillRect(sx + w * 0.3 - 0.1 * u, sy - h - 0.08 * u, 0.1 * u, 0.14 * u);
    var f = m.face;
    ctx.fillStyle = '#fff'; ctx.fillRect(sx - 0.2 * u + f * 0.06 * u, sy - h * 0.7, 0.14 * u, 0.16 * u); ctx.fillRect(sx + 0.06 * u + f * 0.06 * u, sy - h * 0.7, 0.14 * u, 0.16 * u);
    ctx.fillStyle = '#222'; ctx.fillRect(sx - 0.15 * u + f * 0.1 * u, sy - h * 0.7 + 0.05 * u, 0.07 * u, 0.09 * u); ctx.fillRect(sx + 0.11 * u + f * 0.1 * u, sy - h * 0.7 + 0.05 * u, 0.07 * u, 0.09 * u);
    ctx.fillStyle = '#ff7a9a'; ctx.fillRect(sx - 0.05 * u + f * 0.08 * u, sy - h * 0.34, 0.1 * u, 0.1 * u);
  }

  var DARK = [];
  (function () { for (var i = 0; i < 16; i++) DARK[i] = i >= 15 ? 0 : Math.round(Math.pow(1 - i / 15, 1.25) * 94) / 100; })();

  R.draw = function () {
    var G = BW.game, T = R.T, VW = R.VW, VH = R.VH, p = G.p;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    sky(G);

    var ox = Math.round(cam.x * T), oy = Math.round(cam.y * T);
    var x0 = Math.floor(ox / T), y0 = Math.floor(oy / T), x1 = Math.floor((ox + VW - 1) / T) + 1, y1 = Math.floor((oy + VH - 1) / T) + 1;
    var ptx = Math.floor(p.x), pty = Math.floor(p.y - 0.9);
    var hk = G.inv[G.sel], held = hk && hk.k === 'torch' ? 11 : hk && hk.k === 'lamp' ? 13 : 6;   // 맨손이어도 주인공 둘레는 살짝 보인다
    if (world.lightDirty || !L.sky || x0 < L.x0 + 4 || y0 < L.y0 + 4 || x1 > L.x0 + L.w - 4 || y1 > L.y0 + L.h - 4 ||
        held !== L.held || (held && (ptx !== L.px || pty !== L.py))) relight(x0, y0, x1, y1, held, ptx, pty);

    var x, y, id, b, sx, sy, S = A.S, atlas = A.atlas, surf = world.surf, W = world.W;
    for (y = Math.max(0, y0); y < y1; y++) {
      sy = y * T - oy;
      for (x = x0; x < x1; x++) {
        sx = x * T - ox;
        id = world.get(x, y); b = B[id];
        if (!b.opaque && (x < 0 || x >= W || y > surf[x])) {
          ctx.fillStyle = (x < 0 || x >= W) ? '#2a2a32' : (y - surf[x] < 7 ? (world.biome[x] === 1 ? '#7a6a44' : '#4d3626') : '#3d4048');
          ctx.fillRect(sx, sy, T, T);
        }
        if (id) ctx.drawImage(atlas, id * S, 0, S, S, sx, sy, T, T);
      }
    }

    var i, m;
    for (i = 0; i < G.mobs.length; i++) { m = G.mobs[i]; drawMob(m, m.x * T - ox, m.y * T - oy, G.time); }
    drawPlayer(G, p.x * T - ox, p.y * T - oy);

    for (i = 0; i < G.parts.length; i++) {
      m = G.parts[i]; if (m.txt) continue;
      ctx.globalAlpha = Math.min(1, m.life / m.max * 2); ctx.fillStyle = m.col;
      ctx.fillRect(m.x * T - ox - m.s / 2, m.y * T - oy - m.s / 2, m.s, m.s);
    }
    ctx.globalAlpha = 1;

    // 어둠 덮기 — 같은 밝기가 이어지는 칸은 한 번에 칠한다
    var dayF = G.dayF, w = L.w, li, lv, run, runA, a;
    ctx.fillStyle = '#05060c';
    for (y = y0; y < y1; y++) {
      sy = y * T - oy; run = x0; runA = -1;
      for (x = x0; x <= x1; x++) {
        if (x < x1) {
          li = (y - L.y0) * w + (x - L.x0);
          lv = Math.max(Math.round(L.sky[li] * dayF), L.blk[li]);
          a = DARK[lv];
        } else a = -2;
        if (a !== runA) {
          if (runA > 0) { ctx.globalAlpha = runA; ctx.fillRect(run * T - ox, sy, (x - run) * T, T); }
          run = x; runA = a;
        }
      }
    }
    ctx.globalAlpha = 1;

    // 겨냥한 칸과 캐는 중 표시
    var aim = G.aim;
    if (aim && aim.ok) {
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
      ctx.strokeRect(aim.x * T - ox + 1, aim.y * T - oy + 1, T - 2, T - 2);
    }
    var mn = G.mine;
    if (mn.p > 0) {
      sx = mn.x * T - ox; sy = mn.y * T - oy;
      ctx.fillStyle = 'rgba(0,0,0,' + (0.15 + mn.p * 0.3) + ')'; ctx.fillRect(sx, sy, T, T);
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(sx + 3, sy + T - 9, T - 6, 6);
      ctx.fillStyle = '#ffe14a'; ctx.fillRect(sx + 4, sy + T - 8, (T - 8) * mn.p, 4);
    }

    ctx.font = '800 ' + Math.max(14, Math.round(T * 0.5)) + 'px system-ui,"Malgun Gothic",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4;
    for (i = 0; i < G.parts.length; i++) {
      m = G.parts[i]; if (!m.txt) continue;
      ctx.globalAlpha = Math.min(1, m.life / m.max * 2);
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(m.txt, m.x * T - ox, m.y * T - oy);
      ctx.fillStyle = m.col || '#fff'; ctx.fillText(m.txt, m.x * T - ox, m.y * T - oy);
    }
    ctx.globalAlpha = 1;
  };
})();
