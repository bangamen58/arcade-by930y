// 별빛 용사 — 그림. 전부 코드로 그려서 작은 캔버스에 미리 담아 두고 다시 쓴다.
(function () {
  const SW = globalThis.SW;
  const TAU = Math.PI * 2, SS = 2;
  const INK = '#2b2440';
  const Spr = (SW.Spr = { hero: {}, en: {}, ob: [], pat: [], vig: [], icons: {} });

  function mk(w, h, draw, oy) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * SS); c.height = Math.ceil(h * SS);
    const g = c.getContext('2d');
    g.scale(SS, SS); g.translate(w / 2, h / 2 + (oy || 0));
    g.lineJoin = 'round'; g.lineCap = 'round';
    draw(g);
    return reg({ c: c, w: w, h: h, oy: oy || 0 });
  }
  // 그림 하나하나를 큰 판(아틀라스) 한 장에 모은다. 한 장에서 꺼내 그리면 폰 그래픽 칩이 한꺼번에 처리해서 훨씬 빠르다.
  const ALL = [];
  let packing = true;
  function reg(s) { s.src = s.c; s.ax = 0; s.ay = 0; s.aw = s.c.width; s.ah = s.c.height; if (packing) ALL.push(s); return s; }
  function pack() {
    const list = ALL.slice().sort(function (a, b) { return b.ah - a.ah; }), WD = 2048;
    let x = 2, y = 2, rowH = 0;
    list.forEach(function (s) {
      if (x + s.aw + 2 > WD) { x = 2; y += rowH + 2; rowH = 0; }
      s.ax = x; s.ay = y; x += s.aw + 2; rowH = Math.max(rowH, s.ah);
    });
    const at = document.createElement('canvas'); at.width = WD; at.height = y + rowH + 2;
    const g = at.getContext('2d');
    list.forEach(function (s) { g.drawImage(s.c, s.ax, s.ay); s.src = at; });
    Spr.atlas = at;
    ALL.length = 0;
    // 그림 묶음(ImageBitmap)으로 바꿔 두면 조금 더 빠르다. 안 되는 브라우저는 캔버스 그대로 쓴다.
    if (window.createImageBitmap) { try { createImageBitmap(at).then(function (b) { list.forEach(function (s) { s.src = b; }); Spr.atlasBitmap = b; }, function () {}); } catch (e) {} }
  }
  function white(s) {
    const c = document.createElement('canvas');
    c.width = s.c.width; c.height = s.c.height;
    const g = c.getContext('2d');
    g.drawImage(s.c, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255,255,255,.82)'; g.fillRect(0, 0, c.width, c.height);
    return reg({ c: c, w: s.w, h: s.h, oy: s.oy });
  }
  function flip(s) {
    const c = document.createElement('canvas');
    c.width = s.c.width; c.height = s.c.height;
    const g = c.getContext('2d');
    g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(s.c, 0, 0);
    return reg({ c: c, w: s.w, h: s.h, oy: s.oy });
  }
  Spr.draw = function (ctx, s, x, y) { ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, x - s.w / 2, y - s.h / 2 - s.oy, s.w, s.h); };
  Spr.drawS = function (ctx, s, x, y, k) { ctx.drawImage(s.src, s.ax, s.ay, s.aw, s.ah, x - s.w * k / 2, y - (s.h / 2 + s.oy) * k, s.w * k, s.h * k); };

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function ell(g, x, y, rx, ry, fill, stroke, lw) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.5; g.stroke(); }
  }
  function fs(g, fill, stroke, lw) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.5; g.stroke(); }
  }
  // 그림자는 미뤄 두었다가 테두리를 두른 뒤 맨 밑에 깐다 (SHQ 가 켜져 있을 때)
  let SHQ = null, LIFT = 0, BL = 0;
  const OUTL = '#2f2650';
  function shadow(g, y, rx) {
    if (SHQ) { SHQ.push([g.getTransform(), y + LIFT, rx * (LIFT ? 0.86 : 1)]); return; }
    ell(g, 0, y, rx, rx * 0.3, 'rgba(20,30,50,.24)');
  }
  // 캐릭터 마무리: 위는 밝게·아래는 어둡게 물들이고, 진한 남색 테두리를 두르고, 그 밑에 그림자
  function finish(c, shq, o, lite) {
    const g = c.getContext('2d'), W = c.width, H = c.height;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(W * 0.3, H * 0.12, W * 0.55, H * 0.9);
    gr.addColorStop(0, 'rgba(255,255,255,' + (lite ? 0.16 : 0.24) + ')'); gr.addColorStop(0.42, 'rgba(255,255,255,0)');
    gr.addColorStop(0.58, 'rgba(60,20,100,0)'); gr.addColorStop(1, 'rgba(60,20,100,' + (lite ? 0.2 : 0.26) + ')');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    const tg = t.getContext('2d');
    tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = OUTL; tg.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-over';
    for (let i = 0; i < 8; i++) g.drawImage(t, Math.cos(i * TAU / 8) * o, Math.sin(i * TAU / 8) * o);
    (shq || []).forEach(function (q) { g.setTransform(q[0]); ell(g, 0, q[1], q[2], q[2] * 0.32, 'rgba(20,30,50,.3)'); });
    g.restore();
  }
  function mkC(w, h, draw, oy, lite) {
    let q;
    const s = mk(w, h, function (g) { SHQ = []; try { draw(g); } finally { q = SHQ; SHQ = null; } }, oy);
    finish(s.c, q, 1.25 * SS, lite);
    return s;
  }
  // mood 0: 순한 눈, 1: 장난꾸러기 눈썹
  function eyes(g, x, y, gap, r, mood) {
    for (let s = -1; s <= 1; s += 2) {
      if (BL) { g.beginPath(); g.arc(x + s * gap, y - r * 0.2, r, 0.12 * Math.PI, 0.88 * Math.PI); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, r * 0.55); g.stroke(); }
      else {
        ell(g, x + s * gap, y, r, r * 1.2, INK);
        ell(g, x + s * gap - r * 0.3, y - r * 0.4, r * 0.4, r * 0.4, '#fff');
        ell(g, x + s * gap + r * 0.35, y + r * 0.5, r * 0.18, r * 0.18, 'rgba(255,255,255,.75)');
      }
      if (mood === 1) {
        g.beginPath(); g.moveTo(x + s * (gap + r * 1.5), y - r * 2.5); g.lineTo(x + s * (gap - r * 1.1), y - r * 1.5);
        g.strokeStyle = INK; g.lineWidth = Math.max(1.2, r * 0.6); g.stroke();
      }
    }
  }
  function blush(g, x, y, gap, r) { for (let s = -1; s <= 1; s += 2) ell(g, x + s * gap, y, r, r * 0.65, 'rgba(255,110,150,.5)'); }
  function grin(g, x, y, w, tongue) {
    g.beginPath(); g.arc(x, y - w * 0.3, w, 0.15 * Math.PI, 0.85 * Math.PI);
    g.strokeStyle = INK; g.lineWidth = Math.max(1.2, w * 0.3); g.stroke();
    if (tongue) ell(g, x + w * 0.2, y + w * 0.75, w * 0.4, w * 0.45, '#ff7a9c');
  }
  function star(g, x, y, R, r, n, rot) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (rot || -Math.PI / 2) + i * Math.PI / n, d = i % 2 ? r : R;
      if (i) g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); else g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
  }
  Spr.star = star;
  function crown(g, x, y, w) {
    g.beginPath();
    g.moveTo(x - w, y); g.lineTo(x - w, y - w * 0.9); g.lineTo(x - w * 0.5, y - w * 0.4); g.lineTo(x, y - w * 1.1); g.lineTo(x + w * 0.5, y - w * 0.4); g.lineTo(x + w, y - w * 0.9); g.lineTo(x + w, y);
    g.closePath(); fs(g, '#ffd23f', '#c98f00', Math.max(1, w * 0.12));
    ell(g, x, y - w * 0.3, w * 0.16, w * 0.16, '#ff5c8a');
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  // ---- 장난꾸러기 ----
  function domeBlob(g, r, f, c1, c2, tall) {
    const h = r * (f ? 1.1 : 0.96) * (tall || 1), w = r * (f ? 0.95 : 1.05);
    g.beginPath(); g.moveTo(-w, r * 0.78);
    g.bezierCurveTo(-w * 1.08, -h * 1.25, w * 1.08, -h * 1.25, w, r * 0.78);
    g.quadraticCurveTo(w * 0.66, r * 1.05, w * 0.33, r * 0.8); g.quadraticCurveTo(0, r * 1.05, -w * 0.33, r * 0.8); g.quadraticCurveTo(-w * 0.66, r * 1.05, -w, r * 0.78);
    g.closePath(); fs(g, c1, c2, Math.max(1.5, r * 0.11));
    ell(g, -w * 0.42, -h * 0.38, w * 0.17, h * 0.1, 'rgba(255,255,255,.75)');
  }
  const P = {};
  P.jelly = function (g, r, f, o) {
    shadow(g, r * 0.92, r * 0.95);
    domeBlob(g, r, f, o.c1 || '#ff9ec4', o.c2 || '#d95f95');
    eyes(g, 0, r * 0.08, r * 0.36, r * 0.15, 1); grin(g, 0, r * 0.42, r * 0.2, o.tongue);
    blush(g, 0, r * 0.36, r * 0.62, r * 0.14);
    ell(g, r * 0.5, -r * 0.3, r * 0.09, r * 0.09, 'rgba(255,255,255,.6)'); ell(g, r * 0.64, -r * 0.05, r * 0.055, r * 0.055, 'rgba(255,255,255,.5)'); ell(g, -r * 0.55, r * 0.1, r * 0.05, r * 0.05, 'rgba(255,255,255,.45)');
    if (o.gold) { star(g, r * 0.6, -r * 0.7, r * 0.3, r * 0.12, 4); fs(g, '#fff', null); star(g, -r * 0.7, -r * 0.35, r * 0.18, r * 0.07, 4); fs(g, '#fff', null); }
  };
  P.cloud = function (g, r, f, o) {
    shadow(g, r * 1.0, r * 0.9);
    const c1 = o.c1 || '#8d90b0', c2 = o.c2 || '#55587a', by = f ? -r * 0.08 : 0;
    const cs = [[-0.55, 0.15, 0.55], [0.55, 0.15, 0.55], [0, -0.3, 0.68], [-0.1, 0.3, 0.6], [0.2, 0.32, 0.55]];
    cs.forEach(function (c) { ell(g, c[0] * r, c[1] * r + by, c[2] * r, c[2] * r, null, c2, Math.max(3, r * 0.22)); });
    cs.forEach(function (c) { ell(g, c[0] * r, c[1] * r + by, c[2] * r, c[2] * r, c1); });
    ell(g, -r * 0.2, -r * 0.55 + by, r * 0.25, r * 0.13, 'rgba(255,255,255,.35)');
    eyes(g, 0, r * 0.05 + by, r * 0.36, r * 0.15, 1); grin(g, 0, r * 0.42 + by, r * 0.18);
    blush(g, 0, r * 0.34 + by, r * 0.62, r * 0.13);
    ell(g, r * 0.55, -r * 0.1 + by, r * 0.3, r * 0.2, 'rgba(255,255,255,.14)');
    g.beginPath(); g.moveTo(r * 0.1, r * 0.8); g.lineTo(-r * 0.12, r * 1.05); g.lineTo(r * 0.08, r * 1.05); g.lineTo(-r * 0.08, r * 1.32);
    g.strokeStyle = '#ffe14d'; g.lineWidth = Math.max(1.6, r * 0.13); g.stroke();
  };
  P.shroom = function (g, r, f, o) {
    shadow(g, r * 0.95, r * 0.8);
    const by = f ? -r * 0.06 : 0;
    for (let s = -1; s <= 1; s += 2) ell(g, s * r * 0.3, r * 0.92, r * 0.22, r * 0.13, '#e9cfa8', '#c9a988', 1);
    rr(g, -r * 0.5, -r * 0.1, r, r * 1.0, r * 0.35); fs(g, '#fff3df', '#c9a988', Math.max(1.4, r * 0.1));
    g.beginPath(); g.ellipse(0, -r * 0.05 + by, r * 1.08, r * 0.95, 0, Math.PI, 0); g.quadraticCurveTo(0, r * 0.28 + by, -r * 1.08, -r * 0.05 + by); g.closePath();
    fs(g, o.c1 || '#ef5d55', o.c2 || '#a8332e', Math.max(1.5, r * 0.11));
    [[-0.55, -0.4, 0.2], [0.1, -0.68, 0.22], [0.62, -0.3, 0.16]].forEach(function (d) { ell(g, d[0] * r, d[1] * r + by, d[2] * r, d[2] * r * 0.9, '#fff'); });
    g.beginPath(); g.ellipse(0, -r * 0.05 + by, r * 0.8, r * 0.62, 0, Math.PI * 1.08, Math.PI * 1.5); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = Math.max(1.2, r * 0.1); g.stroke();
    eyes(g, 0, r * 0.38, r * 0.24, r * 0.12, 1); grin(g, 0, r * 0.62, r * 0.13);
    blush(g, 0, r * 0.56, r * 0.4, r * 0.09);
  };
  P.bee = function (g, r, f) {
    shadow(g, r * 1.3, r * 0.7);
    const wy = f ? -r * 0.9 : -r * 0.6;
    ell(g, -r * 0.5, wy, r * 0.5, r * 0.7, 'rgba(210,240,255,.85)', '#8fb8d6', 1);
    ell(g, r * 0.5, wy, r * 0.5, r * 0.7, 'rgba(210,240,255,.85)', '#8fb8d6', 1);
    ell(g, 0, 0, r, r * 0.85, '#ffd23f', '#a36a00', Math.max(1.4, r * 0.14));
    g.save(); g.beginPath(); g.ellipse(0, 0, r, r * 0.85, 0, 0, TAU); g.clip();
    g.fillStyle = '#4a3418'; g.fillRect(-r, -r * 0.85, r * 0.35, r * 2); g.fillRect(r * 0.6, -r * 0.85, r * 0.5, r * 2); g.restore();
    g.beginPath(); g.moveTo(r * 0.9, r * 0.1); g.lineTo(r * 1.3, r * 0.2); g.lineTo(r * 0.9, r * 0.35); g.closePath(); fs(g, '#4a3418', null);
    g.strokeStyle = '#4a3418'; g.lineWidth = Math.max(1.1, r * 0.09);
    for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.moveTo(-r * 0.05 + s * r * 0.22, -r * 0.75); g.quadraticCurveTo(-r * 0.05 + s * r * 0.3, -r * 1.1, -r * 0.05 + s * r * 0.5, -r * 1.12); g.stroke(); ell(g, -r * 0.05 + s * r * 0.5, -r * 1.12, r * 0.1, r * 0.1, '#4a3418'); }
    eyes(g, -r * 0.05, -r * 0.05, r * 0.3, r * 0.16, 1); grin(g, -r * 0.05, r * 0.38, r * 0.16);
    blush(g, -r * 0.05, r * 0.3, r * 0.52, r * 0.11);
  };
  P.burr = function (g, r, f) {
    shadow(g, r * 0.95, r * 0.9);
    star(g, 0, 0, r * 1.12, r * 0.74, 11, f ? 0.28 : 0); fs(g, '#b9824a', '#6e4622', Math.max(1.4, r * 0.12));
    ell(g, 0, r * 0.05, r * 0.62, r * 0.58, '#f6dcae');
    eyes(g, 0, 0, r * 0.25, r * 0.13, 1); grin(g, 0, r * 0.3, r * 0.14);
    blush(g, 0, r * 0.24, r * 0.42, r * 0.1);
  };
  P.frog = function (g, r, f) {
    shadow(g, r * 0.9, r * 0.95);
    const sq = f ? 0.92 : 1;
    ell(g, 0, r * 0.15, r * 1.02, r * 0.8 * sq, '#6fcf6a', '#35803a', Math.max(1.5, r * 0.11));
    ell(g, 0, r * 0.4, r * 0.6, r * 0.38 * sq, '#d8f5c4');
    for (let s = -1; s <= 1; s += 2) {
      ell(g, s * r * 0.5, -r * 0.5, r * 0.36, r * 0.36, '#6fcf6a', '#35803a', Math.max(1.5, r * 0.11));
      ell(g, s * r * 0.5, -r * 0.5, r * 0.22, r * 0.24, '#fff'); ell(g, s * r * 0.5, -r * 0.47, r * 0.11, r * 0.14, INK);
    }
    g.beginPath(); g.moveTo(-r * 0.45, r * 0.12); g.quadraticCurveTo(0, r * 0.4, r * 0.45, r * 0.12); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, r * 0.09); g.stroke();
    ell(g, r * 0.05, r * 0.02, r * 0.14, r * 0.14, '#7fd4ff', '#3d9ad1', 1);
    ell(g, -r * 0.72, r * 0.2, r * 0.1, r * 0.08, '#4fae52'); ell(g, r * 0.74, r * 0.3, r * 0.08, r * 0.07, '#4fae52'); ell(g, -r * 0.6, r * 0.45, r * 0.06, r * 0.05, '#4fae52');
    blush(g, 0, r * 0.2, r * 0.7, r * 0.11);
    for (let s = -1; s <= 1; s += 2) ell(g, s * r * 0.62, r * 0.86 * sq, r * 0.26, r * 0.12, '#6fcf6a', '#35803a', 1.2);
  };
  P.mochi = function (g, r, f) {
    shadow(g, r * 0.85, r * 0.95);
    const h = r * (f ? 0.86 : 0.76), w = r * (f ? 1.0 : 1.08);
    g.beginPath(); g.moveTo(-w, r * 0.7); g.bezierCurveTo(-w * 1.1, -h * 1.3, w * 1.1, -h * 1.3, w, r * 0.7); g.quadraticCurveTo(0, r * 0.95, -w, r * 0.7); g.closePath();
    fs(g, '#fffaf0', '#cfb69c', Math.max(1.5, r * 0.1));
    eyes(g, 0, r * 0.1, r * 0.34, r * 0.13, 1); grin(g, 0, r * 0.38, r * 0.15);
    blush(g, 0, r * 0.38, r * 0.6, r * 0.15);
    g.save(); g.translate(r * 0.12, -h * 0.82); g.rotate(-0.5); ell(g, r * 0.16, 0, r * 0.28, r * 0.14, '#7fcf6a', '#3f8a45', 1.1); g.restore();
    ell(g, -w * 0.5, -h * 0.2, w * 0.14, h * 0.1, 'rgba(255,255,255,.9)');
  };
  P.hog = function (g, r, f) {
    shadow(g, r * 0.95, r * 0.9);
    g.beginPath();
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI + i / 9 * Math.PI, a2 = a + Math.PI / 18;
      g.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0 + r * 0.3);
      if (i < 9) g.lineTo(Math.cos(a2) * r * (f ? 1.32 : 1.22), Math.sin(a2) * r * (f ? 1.32 : 1.22) + r * 0.3);
    }
    g.closePath(); fs(g, '#8a6a52', '#4f3a2b', Math.max(1.4, r * 0.11));
    ell(g, 0, r * 0.3, r * 0.82, r * 0.6, '#f3dcc0', '#b89878', 1.2);
    for (let s = -1; s <= 1; s += 2) { ell(g, s * r * 0.6, -r * 0.14, r * 0.16, r * 0.16, '#f3dcc0', '#b89878', 1.1); ell(g, s * r * 0.45, r * 0.9, r * 0.2, r * 0.11, '#e3c6a4', '#b89878', 1); }
    eyes(g, 0, r * 0.18, r * 0.3, r * 0.13, 1); ell(g, 0, r * 0.45, r * 0.13, r * 0.1, INK);
    blush(g, 0, r * 0.42, r * 0.52, r * 0.11);
  };
  P.acorn = function (g, r, f) {
    shadow(g, r * 0.98, r * 0.75);
    const by = f ? -r * 0.06 : 0;
    g.beginPath(); g.moveTo(-r * 0.85, -r * 0.1 + by); g.bezierCurveTo(-r * 0.9, r * 0.9, -r * 0.2, r * 1.1, 0, r * 1.05); g.bezierCurveTo(r * 0.2, r * 1.1, r * 0.9, r * 0.9, r * 0.85, -r * 0.1 + by); g.closePath();
    fs(g, '#e0ad62', '#9a6a2a', Math.max(1.4, r * 0.11));
    g.beginPath(); g.ellipse(0, -r * 0.1 + by, r * 0.98, r * 0.75, 0, Math.PI, 0); g.closePath(); fs(g, '#8a5a2b', '#5a3815', Math.max(1.4, r * 0.11));
    g.beginPath(); g.moveTo(0, -r * 0.85 + by); g.lineTo(r * 0.12, -r * 1.15 + by); g.strokeStyle = '#5a3815'; g.lineWidth = r * 0.16; g.stroke();
    g.strokeStyle = 'rgba(60,35,10,.45)'; g.lineWidth = Math.max(1, r * 0.06);
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * r * 0.36, -r * 0.14 + by); g.quadraticCurveTo(i * r * 0.3, -r * 0.55 + by, i * r * 0.12, -r * 0.8 + by); g.stroke(); }
    g.save(); g.translate(r * 0.12, -r * 1.12 + by); g.rotate(0.5); ell(g, r * 0.2, 0, r * 0.24, r * 0.12, '#7fcf6a', '#3f8a45', 1); g.restore();
    eyes(g, 0, r * 0.3 + by, r * 0.3, r * 0.13, 1); grin(g, 0, r * 0.6 + by, r * 0.13);
    blush(g, 0, r * 0.52 + by, r * 0.5, r * 0.11);
  };
  P.ghost = function (g, r, f) {
    shadow(g, r * 1.1, r * 0.7);
    g.globalAlpha = 0.9;
    g.save(); g.translate(0, f ? -r * 0.12 : 0);
    domeBlob(g, r, 0, '#f6f3ff', '#a9a2d6', 1.15);
    g.restore(); g.globalAlpha = 1;
    const by = f ? -r * 0.12 : 0;
    ell(g, -r * 0.34, -r * 0.1 + by, r * 0.17, r * 0.24, INK); ell(g, r * 0.34, -r * 0.1 + by, r * 0.17, r * 0.24, INK);
    ell(g, -r * 0.38, -r * 0.2 + by, r * 0.06, r * 0.06, '#fff'); ell(g, r * 0.3, -r * 0.2 + by, r * 0.06, r * 0.06, '#fff');
    ell(g, 0, r * 0.35 + by, r * 0.16, r * 0.2, '#ff7a9c', INK, 1);
    blush(g, 0, r * 0.22 + by, r * 0.62, r * 0.13);
  };
  P.balloon = function (g, r, f) {
    shadow(g, r * 1.3, r * 0.6);
    const k = f ? 1.1 : 1;
    g.beginPath(); g.moveTo(0, r * 0.75); g.quadraticCurveTo(r * 0.3, r * 1.0, 0, r * 1.25); g.strokeStyle = '#8a7aa8'; g.lineWidth = 1.2; g.stroke();
    ell(g, 0, -r * 0.1, r * 0.95 * k, r * 0.95 * k, '#ff6b81', '#c23a52', Math.max(1.5, r * 0.11));
    g.beginPath(); g.moveTo(-r * 0.15, r * 0.9); g.lineTo(0, r * 0.72); g.lineTo(r * 0.15, r * 0.9); g.closePath(); fs(g, '#ff6b81', '#c23a52', 1.2);
    ell(g, -r * 0.4, -r * 0.5, r * 0.2, r * 0.13, 'rgba(255,255,255,.75)');
    eyes(g, 0, -r * 0.1, r * 0.33, r * 0.14, 1); grin(g, 0, r * 0.25, r * 0.18, true);
  };
  P.snow = function (g, r, f, o) {
    shadow(g, r * 0.95, r * 0.95);
    const by = f ? -r * 0.05 : 0;
    ell(g, 0, r * 0.3, r * 0.98, r * 0.7, '#f4fcff', '#8fbcd8', Math.max(1.5, r * 0.1));
    ell(g, 0, -r * 0.4 + by, r * 0.66, r * 0.6, '#f4fcff', '#8fbcd8', Math.max(1.5, r * 0.1));
    eyes(g, 0, -r * 0.45 + by, r * 0.24, r * 0.1, 1);
    g.beginPath(); g.moveTo(0, -r * 0.32 + by); g.lineTo(r * 0.36, -r * 0.24 + by); g.lineTo(0, -r * 0.18 + by); g.closePath(); fs(g, '#ff9f1c', '#c96d00', 1);
    ell(g, 0, r * 0.2, r * 0.07, r * 0.07, INK); ell(g, 0, r * 0.5, r * 0.07, r * 0.07, INK);
    blush(g, 0, -r * 0.3 + by, r * 0.42, r * 0.09);
    g.strokeStyle = '#7a5230'; g.lineWidth = Math.max(1.3, r * 0.09);
    for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.moveTo(s * r * 0.85, r * 0.15); g.lineTo(s * r * 1.3, -r * 0.2 + by); g.moveTo(s * r * 1.12, -r * 0.05 + by * 0.5); g.lineTo(s * r * 1.3, r * 0.05); g.stroke(); }
    if (!o.king) { g.fillStyle = '#5ab8ff'; g.fillRect(-r * 0.5, -r * 0.0 + by, r * 1.0, r * 0.15); g.fillRect(r * 0.2, r * 0.1 + by, r * 0.16, r * 0.3); }
    if (o.king) {
      rr(g, -r * 0.42, -r * 1.28 + by, r * 0.84, r * 0.42, r * 0.08); fs(g, '#4f8fe0', '#2a5aa0', 1.5);
      g.fillStyle = '#e85d75'; g.fillRect(-r * 0.6, -r * 0.02 + by, r * 1.2, r * 0.16);
    }
  };
  P.hat = function (g, r, f, o) {
    shadow(g, r * 0.95, r * 0.9);
    const c1 = o.c1 || '#8257e6', c2 = o.c2 || '#4d2ea3', tip = f ? r * 0.35 : r * 0.2;
    ell(g, 0, r * 0.45, r * 0.6, r * 0.42, '#3a2d5c', INK, 1.2);
    for (let s = -1; s <= 1; s += 2) ell(g, s * r * 0.24, r * 0.42, r * 0.13, r * 0.15, '#ffe14d');
    g.beginPath(); g.moveTo(-r * 0.7, r * 0.12); g.quadraticCurveTo(-r * 0.2, -r * 0.6, tip, -r * 1.2); g.quadraticCurveTo(r * 0.3, -r * 0.4, r * 0.7, r * 0.12); g.closePath(); fs(g, c1, c2, Math.max(1.5, r * 0.1));
    ell(g, 0, r * 0.14, r * 1.08, r * 0.24, c1, c2, Math.max(1.5, r * 0.1));
    g.fillStyle = '#ffd23f'; g.fillRect(-r * 0.52, -r * 0.08, r * 1.04, r * 0.13);
    star(g, 0, -r * 0.42, r * 0.2, r * 0.09, 5); fs(g, '#ffd23f', null);
  };
  P.turtle = function (g, r, f) {
    shadow(g, r * 0.9, r * 1.0);
    const hx = f ? r * 0.08 : 0;
    for (let s = -1; s <= 1; s += 2) ell(g, s * r * 0.72, r * 0.62, r * 0.24, r * 0.2, '#9bd77f', '#4a8a3a', 1.2);
    ell(g, hx, r * 0.5, r * 0.44, r * 0.4, '#b6e59a', '#4a8a3a', 1.4);
    eyes(g, hx, r * 0.45, r * 0.18, r * 0.09, 1); grin(g, hx, r * 0.66, r * 0.1);
    g.beginPath(); g.ellipse(0, r * 0.2, r * 1.02, r * 1.0, 0, Math.PI, 0); g.quadraticCurveTo(0, r * 0.5, -r * 1.02, r * 0.2); g.closePath(); fs(g, '#4fae6a', '#2a7042', Math.max(1.6, r * 0.11));
    g.strokeStyle = '#2a7042'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-r * 0.3, -r * 0.7); g.lineTo(-r * 0.4, -r * 0.2); g.lineTo(0, r * 0.05); g.lineTo(r * 0.4, -r * 0.2); g.lineTo(r * 0.3, -r * 0.7); g.moveTo(-r * 0.4, -r * 0.2); g.lineTo(-r * 0.9, -r * 0.05); g.moveTo(r * 0.4, -r * 0.2); g.lineTo(r * 0.9, -r * 0.05); g.stroke();
    ell(g, -r * 0.4, -r * 0.5, r * 0.18, r * 0.1, 'rgba(255,255,255,.4)');
  };
  P.bat = function (g, r, f) {
    shadow(g, r * 1.35, r * 0.7);
    const wy = f ? -r * 0.5 : r * 0.15;
    for (let s = -1; s <= 1; s += 2) {
      g.beginPath(); g.moveTo(s * r * 0.5, -r * 0.1); g.quadraticCurveTo(s * r * 1.2, wy - r * 0.6, s * r * 1.6, wy);
      g.quadraticCurveTo(s * r * 1.3, wy + r * 0.1, s * r * 1.2, wy + r * 0.4); g.quadraticCurveTo(s * r * 0.95, wy + r * 0.15, s * r * 0.8, wy + r * 0.45); g.lineTo(s * r * 0.5, r * 0.3); g.closePath();
      fs(g, '#8a6fd0', '#4c3a86', 1.3);
      g.beginPath(); g.moveTo(s * r * 0.25, -r * 0.6); g.lineTo(s * r * 0.62, -r * 1.1); g.lineTo(s * r * 0.75, -r * 0.4); g.closePath(); fs(g, '#6b4fa8', '#4c3a86', 1.3);
    }
    ell(g, 0, 0, r * 0.82, r * 0.78, '#6b4fa8', '#4c3a86', Math.max(1.4, r * 0.13));
    eyes(g, 0, -r * 0.08, r * 0.3, r * 0.15, 1); grin(g, 0, r * 0.3, r * 0.15);
    for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.moveTo(s * r * 0.14 - r * 0.05, r * 0.36); g.lineTo(s * r * 0.14, r * 0.52); g.lineTo(s * r * 0.14 + r * 0.05, r * 0.36); g.closePath(); fs(g, '#fff', null); }
    blush(g, 0, r * 0.25, r * 0.52, r * 0.12);
  };
  const LOOK = {
    jelly: ['jelly', {}], bjelly: ['jelly', { c1: '#8fc7ff', c2: '#4a86d6' }], cloud: ['cloud', {}], shroom: ['shroom', {}], bee: ['bee', {}], burr: ['burr', {}],
    frog: ['frog', {}], mochi: ['mochi', {}], mini: ['mochi', {}], hog: ['hog', {}], acorn: ['acorn', {}], ghost: ['ghost', {}], balloon: ['balloon', {}],
    snow: ['snow', {}], hat: ['hat', {}], turtle: ['turtle', {}], bat: ['bat', {}], gold: ['jelly', { c1: '#ffd95a', c2: '#c9930a', gold: 1 }],
    kingjelly: ['jelly', { c1: '#c58cf0', c2: '#7d44b8', tongue: 1, crown: 1 }], thunder: ['cloud', { c1: '#6c6f96', c2: '#3a3c5e', crown: 1 }],
    shroomking: ['shroom', { c1: '#a05ad6', c2: '#6a2f9c', crown: 1 }], snowking: ['snow', { king: 1 }], hatking: ['hat', { c1: '#3b3f8f', c2: '#1f2259', crown: 1 }]
  };
  // 땅에서 폴짝 뛰는 정도 (두 번째 그림에서 몸만 살짝 뜨고 그림자는 그대로)
  const HOP = { jelly: 0.13, shroom: 0.09, burr: 0.08, frog: 0.2, mochi: 0.1, hog: 0.07, acorn: 0.13, snow: 0.06, hat: 0.09, turtle: 0.03 };
  function enemySprite(id, f, blink) {
    const d = SW.ENEMIES[id], r = d.r, L = LOOK[id], size = r * 3.6 + 8, hop = f ? (HOP[L[0]] || 0) * r : 0;
    return mkC(size, size, function (g) {
      BL = blink ? 1 : 0; LIFT = hop;
      try {
        if (f) { g.translate(0, r * 0.9 - hop); g.scale(0.97, 1.04); g.translate(0, -r * 0.9); }
        P[L[0]](g, r, f, L[1]);
        if (L[1].crown) crown(g, 0, -r * (L[0] === 'hat' ? 1.15 : L[0] === 'cloud' ? 0.92 : 0.88) - (f ? r * 0.06 : 0), r * 0.36);
      } finally { BL = 0; LIFT = 0; }
    });
  }

  // ---- 용사 ----
  // 용사마다 손에 든 것 (처음 무기에 맞춰)
  function heroProp(g, w, x, y) {
    g.save(); g.translate(x, y);
    if (w === 'orb') { ell(g, 3.5, -5, 4.8, 4.8, '#6fe3ff', '#1f8fc8', 1.3); ell(g, 2, -6.5, 1.6, 1.3, '#fff'); }
    else if (w === 'tail') { star(g, 4.5, -6, 5.4, 2.4, 5); fs(g, '#aee8ff', '#2f8fd0', 1.1); }
    else if (w === 'rainbow') { ['#ff6b6b', '#ffd23f', '#5ad67a', '#5ab8ff'].forEach(function (c, i) { g.beginPath(); g.arc(4.5, -3, 7 - i * 1.6, Math.PI, 0); g.strokeStyle = c; g.lineWidth = 1.7; g.stroke(); }); }
    else if (w === 'ball') { g.translate(4.5, -3); ballPaint(g, 4.8); }
    else if (w === 'bolt') { g.beginPath(); g.moveTo(6, -13.5); g.lineTo(1, -4.5); g.lineTo(4, -4.5); g.lineTo(2, 2.5); g.lineTo(8.5, -7.2); g.lineTo(5.2, -7.2); g.closePath(); fs(g, '#fffbe0', '#e8590c', 1.2); }
    else if (w === 'nova') { g.rotate(0.35); rr(g, 1, -9, 5.4, 10, 1.5); fs(g, '#ff5c8a', '#a8324a', 1.1); g.beginPath(); g.moveTo(0.2, -9); g.lineTo(3.7, -14.5); g.lineTo(7.2, -9); g.closePath(); fs(g, '#ffd23f', '#c98f00', 1); g.fillStyle = '#fff'; g.fillRect(1.2, -5.5, 5, 1.6); }
    g.restore();
  }
  function heroPaint(g, L, fr, wp) {
    const ph = [0, 1, 0, -1][fr], bob = fr % 2 ? -1.3 : 0;
    const out = shade(L.body, -0.42), hout = shade(L.head, -0.4);
    shadow(g, 17.5, 13);
    // 꼬리·망토 (몸 뒤)
    if (L.ear === 'fox') { g.beginPath(); g.moveTo(-8, 10 + bob); g.quadraticCurveTo(-22, 8 + bob, -19, -4 + bob); g.quadraticCurveTo(-10, 2 + bob, -6, 4 + bob); g.closePath(); fs(g, L.body, out, 1.5); ell(g, -18.5, -1 + bob, 3, 3.4, '#fff'); }
    if (L.ear === 'cat') { g.beginPath(); g.moveTo(-8, 12 + bob); g.quadraticCurveTo(-20, 12 + bob, -17, 0 + bob); g.strokeStyle = out; g.lineWidth = 5.5; g.stroke(); g.strokeStyle = L.body; g.lineWidth = 3; g.stroke(); }
    if (L.ear === 'bunny') ell(g, -10, 11 + bob, 3.6, 3.6, '#fff', out, 1.2);
    if (L.ear === 'hat') { g.beginPath(); g.moveTo(-6, 0 + bob); g.quadraticCurveTo(-17, 8 + bob, -13, 17 + bob); g.lineTo(-2, 15 + bob); g.closePath(); fs(g, '#5a4ad1', shade('#5a4ad1', -0.4), 1.5); }
    // 발
    const fc = L.ear === 'chick' || L.ear === 'penguin' ? '#ff9f1c' : shade(L.body, -0.25);
    ell(g, -5 + ph * 3, 15.5 - Math.max(0, ph) * 2.5, 4.4, 3, fc, out, 1.3);
    ell(g, 5.5 - ph * 3, 15.5 - Math.max(0, -ph) * 2.5, 4.4, 3, fc, out, 1.3);
    // 몸
    if (L.ear === 'sheep') { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ell(g, Math.cos(a) * 9, 7 + bob + Math.sin(a) * 7.5, 4.6, 4.6, L.body, out, 1.4); } ell(g, 0, 7 + bob, 9.5, 8.5, L.body); }
    else { ell(g, 0, 7.5 + bob, 10.8, 9.2, L.body, out, 1.6); ell(g, 1.5, 9.5 + bob, 6.4, 5.6, L.belly); }
    // 팔
    ell(g, -9.5 - ph, 7 + bob + ph, 3, 3.6, L.ear === 'hat' ? L.head : L.body, out, 1.3);
    ell(g, 10 + ph, 7 + bob - ph, 3, 3.6, L.ear === 'hat' ? L.head : L.body, out, 1.3);
    // 목도리
    if (L.ear !== 'hat' && L.ear !== 'sheep') { g.beginPath(); g.ellipse(0.5, 1.2 + bob, 8.6, 3, 0, 0, Math.PI); g.closePath(); fs(g, L.acc, shade(L.acc, -0.35), 1.2); }
    // 귀 (머리 뒤)
    const hy = -8.5 + bob;
    if (L.ear === 'bear') for (let s = -1; s <= 1; s += 2) { ell(g, 1 + s * 9.5, hy - 9, 4.6, 4.6, L.head, hout, 1.5); ell(g, 1 + s * 9.5, hy - 8.6, 2.3, 2.3, '#f1d7b5'); }
    if (L.ear === 'fox' || L.ear === 'cat') for (let s = -1; s <= 1; s += 2) {
      g.beginPath(); g.moveTo(1 + s * 3.5, hy - 9); g.lineTo(1 + s * 11.5, hy - 18.5); g.lineTo(1 + s * 12, hy - 5); g.closePath(); fs(g, L.head, hout, 1.5);
      g.beginPath(); g.moveTo(1 + s * 6.5, hy - 9.5); g.lineTo(1 + s * 10.5, hy - 15); g.lineTo(1 + s * 10.8, hy - 8); g.closePath(); fs(g, L.ear === 'fox' ? '#4a2c1a' : '#ffb3d0', null);
    }
    if (L.ear === 'bunny') for (let s = -1; s <= 1; s += 2) {
      g.save(); g.translate(1 + s * 5, hy - 17); g.rotate(s * 0.16 + (fr % 2 ? 0.05 : 0)); ell(g, 0, 0, 3.6, 10, L.head, hout, 1.5); ell(g, 0, 1, 1.6, 6.5, '#ffb3d0'); g.restore();
    }
    if (L.ear === 'sheep') for (let s = -1; s <= 1; s += 2) ell(g, 1 + s * 12.5, hy - 1, 3.6, 2.4, L.head, hout, 1.3);
    // 머리
    ell(g, 1, hy, 12.6, 11.4, L.head, hout, 1.6);
    ell(g, -3.5, hy - 6.2, 4.2, 2.2, 'rgba(255,255,255,.32)');
    if (L.ear === 'penguin') { ell(g, 2.5, hy + 1.5, 9.5, 8.6, '#fff'); }
    if (L.ear === 'sheep') { for (let i = 0; i < 6; i++) ell(g, -8 + i * 3.6, hy - 9 - Math.sin(i / 5 * Math.PI) * 2.5, 3.8, 3.6, L.body, shade(L.body, -0.3), 1.2); }
    if (L.ear === 'chick') { g.beginPath(); g.moveTo(-1, hy - 10.5); g.quadraticCurveTo(-3, hy - 17, 1, hy - 14); g.quadraticCurveTo(2, hy - 19, 4, hy - 13); g.quadraticCurveTo(7, hy - 16, 5, hy - 10.5); g.closePath(); fs(g, L.acc, shade(L.acc, -0.3), 1.2); }
    // 얼굴 (오른쪽을 본다)
    eyes(g, 3.6, hy + 0.5, 4.9, 2.4, 0);
    blush(g, 3.6, hy + 4.6, 8, 2.2);
    if (L.ear === 'chick' || L.ear === 'penguin') { g.beginPath(); g.moveTo(1.8, hy + 2.6); g.lineTo(5.6, hy + 2.6); g.lineTo(3.7, hy + 5.6); g.closePath(); fs(g, '#ff9f1c', '#c96d00', 1); }
    else { g.beginPath(); g.arc(3.6, hy + 3.2, 2, 0.15 * Math.PI, 0.85 * Math.PI); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
    if (L.ear === 'cat' || L.ear === 'fox' || L.ear === 'bear' || L.ear === 'bunny') ell(g, 3.6, hy + 3, 1.1, 0.8, L.ear === 'bunny' || L.ear === 'cat' ? '#ff7ab8' : INK);
    if (L.ear === 'cat') { g.fillStyle = '#ff7a59'; g.fillRect(-9, 1.5 + bob, 3, 2); g.fillStyle = '#ffd23f'; g.fillRect(-5, 2.6 + bob, 3, 2); g.fillStyle = '#5ad67a'; g.fillRect(-1, 3.2 + bob, 3, 2); g.fillStyle = '#4fa8ff'; g.fillRect(3, 3 + bob, 3, 2); }
    // 별이: 앞머리와 마법 모자, 지팡이
    if (L.ear === 'hat') {
      g.beginPath(); g.ellipse(1, hy - 3, 12.4, 9, 0, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(8, hy - 5, 4, hy - 4); g.quadraticCurveTo(0, hy - 7, -4, hy - 3.5); g.quadraticCurveTo(-8, hy - 6, -11.4, hy - 3); g.closePath(); fs(g, '#8a5a3c', '#5a3822', 1.2);
      g.beginPath(); g.moveTo(-10, hy - 8); g.quadraticCurveTo(-3, hy - 20, -7, hy - 29); g.quadraticCurveTo(6, hy - 22, 12, hy - 8); g.closePath(); fs(g, L.body, out, 1.6);
      ell(g, 1, hy - 8, 14.5, 3.6, L.body, out, 1.6);
      star(g, 1.5, hy - 14.5, 3.6, 1.6, 5); fs(g, L.acc, null);
      g.beginPath(); g.moveTo(11 + ph, 9 + bob - ph); g.lineTo(16 + ph, -4 + bob - ph); g.strokeStyle = '#8a5a3c'; g.lineWidth = 2; g.stroke();
      star(g, 16.5 + ph, -7 + bob - ph, 5, 2.2, 5); fs(g, L.acc, '#c98f00', 1);
      ell(g, 20.5 + ph, -11.5 + bob - ph, 1, 1, '#fff'); ell(g, 12.5 + ph, -10 + bob - ph, 0.8, 0.8, '#fff');
    } else {
      if (wp === 'aura') { ell(g, 1, hy - 15, 7.4, 2.3, null, '#c98f00', 2.6); ell(g, 1, hy - 15, 7.4, 2.3, null, '#ffe45c', 1.4); }
      heroProp(g, wp, 10 + ph, 7 + bob - ph);
    }
  }
  Spr.heroCanvas = function (id, size) {
    // 메뉴용 초상화
    const h = SW.HERO[id], c = document.createElement('canvas'), k = (window.devicePixelRatio || 1) > 1 ? 2 : 1.5;
    c.width = c.height = Math.round(size * k);
    c.style.width = c.style.height = size + 'px';
    const g = c.getContext('2d'), s = size * k / 64;
    g.scale(s, s); g.translate(32, 40); g.lineJoin = 'round'; g.lineCap = 'round';
    SHQ = [];
    try { heroPaint(g, h.look, 0, h.w); } finally { const q = SHQ; SHQ = null; finish(c, q, 1.25 * s); }
    return c;
  };

  // ---- 무기·보조 능력 아이콘 (가운데 0,0 / 반지름 26쯤) ----
  const IC = {};
  IC.star = function (g) { star(g, 0, 0, 22, 9.5, 5); fs(g, '#ffe45c', '#f2a800', 3); ell(g, -5, -6, 4, 3, 'rgba(255,255,255,.8)'); };
  IC.orb = function (g) { ell(g, 0, 0, 20, 20, null, 'rgba(255,255,255,.5)', 2.5); [[20, 0], [-10, 17], [-10, -17]].forEach(function (p) { ell(g, p[0], p[1], 8, 8, '#6fe3ff', '#1f9ed6', 2.5); ell(g, p[0] - 2, p[1] - 3, 2.5, 2, '#fff'); }); };
  IC.rainbow = function (g) { ['#ff6b6b', '#ffb347', '#ffe45c', '#6fdc7a', '#5ab8ff', '#b388ff'].forEach(function (c, i) { g.beginPath(); g.arc(0, 12, 26 - i * 4, Math.PI, 0); g.strokeStyle = c; g.lineWidth = 4.4; g.stroke(); }); };
  IC.ball = function (g) { ballPaint(g, 20); };
  IC.nova = function (g) { ell(g, 0, 0, 22, 22, 'rgba(255,220,120,.35)', '#ffd23f', 3.5); star(g, 0, 0, 16, 6, 8); fs(g, '#fff3b0', '#ff9f1c', 2); };
  IC.boomerang = function (g) { g.rotate(-0.5); boomPaint(g, 22); };
  IC.bolt = function (g) { g.beginPath(); g.moveTo(6, -25); g.lineTo(-12, 3); g.lineTo(-1, 3); g.lineTo(-7, 25); g.lineTo(13, -5); g.lineTo(2, -5); g.closePath(); fs(g, '#ffe45c', '#f29d00', 3); };
  IC.tail = function (g) { g.beginPath(); g.moveTo(-24, 20); g.quadraticCurveTo(-8, 12, 2, -2); g.lineTo(9, 5); g.quadraticCurveTo(-6, 16, -24, 20); fs(g, 'rgba(160,230,255,.8)', null); star(g, 9, -8, 15, 6.5, 5); fs(g, '#aee8ff', '#3d9ad1', 2.5); };
  IC.bubble = function (g) { ell(g, -4, 2, 19, 19, 'rgba(160,220,255,.45)', '#7fd4ff', 3); ell(g, -11, -6, 5, 3.4, '#fff'); ell(g, 16, -15, 7, 7, 'rgba(160,220,255,.45)', '#7fd4ff', 2.5); };
  IC.rain = function (g) { [[-13, 4, 9], [8, -8, 11], [10, 16, 7]].forEach(function (p) { g.beginPath(); g.moveTo(p[0] - 2, p[1] - 2); g.lineTo(p[0] - 12, p[1] - 20); g.strokeStyle = 'rgba(255,240,170,.8)'; g.lineWidth = 3.5; g.stroke(); star(g, p[0], p[1], p[2], p[2] * 0.45, 5); fs(g, '#ffe45c', '#f2a800', 2); }); };
  IC.ribbon = function (g) { g.beginPath(); g.moveTo(-24, 10); g.bezierCurveTo(-10, -30, 10, 30, 24, -10); g.strokeStyle = '#c2356e'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#ff7ab8'; g.lineWidth = 7.5; g.stroke(); };
  IC.mine = function (g) { minePaint(g, 20); };
  IC.beam = function (g) { g.beginPath(); g.moveTo(-18, 18); g.lineTo(24, -22); g.lineTo(26, 0); g.closePath(); fs(g, 'rgba(255,240,150,.85)', '#ffd23f', 2); ell(g, -16, 16, 8.5, 8.5, '#fff', '#f2a800', 3); };
  IC.aura = function (g) { ell(g, 0, 0, 24, 24, 'rgba(255,214,102,.35)', 'rgba(255,190,60,.9)', 2.5); ell(g, 0, 0, 13, 13, '#ffd95a', '#f2a800', 2.5); eyes(g, 0, -1, 4.6, 1.8, 0); };
  IC.might = function (g) { rr(g, -15, -14, 30, 26, 10); fs(g, '#ff6b6b', '#b83232', 3); rr(g, -10, 10, 20, 11, 3); fs(g, '#fff', '#b83232', 3); ell(g, -17, 1, 6, 7, '#ff6b6b', '#b83232', 3); };
  IC.haste = function (g) { g.beginPath(); g.moveTo(-14, -22); g.lineTo(14, -22); g.lineTo(2.5, 0); g.lineTo(14, 22); g.lineTo(-14, 22); g.lineTo(-2.5, 0); g.closePath(); fs(g, '#d9f3ff', '#3d7fb0', 3); g.beginPath(); g.moveTo(-9, 20); g.lineTo(9, 20); g.lineTo(0, 7); g.closePath(); fs(g, '#ffcf5a', null); g.fillStyle = '#8a5a2b'; g.fillRect(-17, -25, 34, 5); g.fillRect(-17, 20, 34, 5); };
  IC.area = function (g) { g.beginPath(); g.moveTo(8, 8); g.lineTo(23, 23); g.strokeStyle = '#8a5a2b'; g.lineWidth = 7; g.stroke(); ell(g, -5, -5, 16, 16, 'rgba(190,235,255,.7)', '#5a6a8a', 4.5); ell(g, -10, -10, 4, 3, '#fff'); };
  IC.speed = function (g) { g.beginPath(); g.moveTo(-22, -8); g.lineTo(-8, -8); g.lineTo(2, 2); g.quadraticCurveTo(22, 4, 22, 14); g.lineTo(-22, 14); g.closePath(); fs(g, '#5ab8ff', '#2a6aa8', 3); g.fillStyle = '#fff'; g.fillRect(-22, 13, 44, 5); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -2); g.lineTo(-9, 3); g.moveTo(1, 2); g.lineTo(-4, 7); g.stroke(); };
  IC.dur = function (g) { rr(g, -8, -6, 16, 28, 3); fs(g, '#fff3df', '#b89878', 3); g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(9, -12, 0, -7); g.quadraticCurveTo(-9, -12, 0, -24); fs(g, '#ffb020', '#e8590c', 2); };
  IC.pspd = function (g) { g.rotate(0.7); g.beginPath(); g.ellipse(0, -3, 9, 22, 0, 0, TAU); fs(g, '#eaf6ff', '#6a9ac8', 2.5); g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 27); g.strokeStyle = '#6a9ac8'; g.lineWidth = 2.5; g.stroke(); };
  IC.amount = function (g) { ell(g, -8, 0, 13, 18, '#cfeeff', '#7a5ad6', 3.5); ell(g, 9, 0, 13, 18, '#e9ddff', '#7a5ad6', 3.5); star(g, 9, 0, 7, 3, 5); fs(g, '#ffd23f', null); star(g, -8, 0, 7, 3, 5); fs(g, '#ffd23f', null); };
  IC.magnet = function (g) { magnetPaint(g, 20); };
  IC.armor = function (g) { g.beginPath(); g.moveTo(0, -24); g.lineTo(20, -16); g.quadraticCurveTo(20, 14, 0, 25); g.quadraticCurveTo(-20, 14, -20, -16); g.closePath(); fs(g, '#fff6e6', '#b89878', 3.5); star(g, 0, -1, 9, 4, 5); fs(g, '#ffb347', null); };
  IC.maxhp = function (g) { heartPaint(g, 21); };
  IC.regen = function (g) { g.rotate(-0.6); rr(g, -24, -9, 48, 18, 9); fs(g, '#ffd9b8', '#c98a5a', 3); rr(g, -8, -9, 16, 18, 2); fs(g, '#fff3df', '#c98a5a', 2); g.fillStyle = '#ff6b6b'; g.fillRect(-1.5, -5.5, 3, 11); g.fillRect(-5.5, -1.5, 11, 3); };
  IC.luck = function (g) { g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(6, 18, 12, 24); g.strokeStyle = '#2f8a3f'; g.lineWidth = 3.5; g.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ell(g, Math.cos(a) * 10, Math.sin(a) * 10 - 2, 9.5, 9.5, '#5ad67a', '#2f8a3f', 2.5); } };
  IC.growth = function (g) { rr(g, -20, -17, 40, 34, 4); fs(g, '#7a5ad6', '#4a2ea3', 3); g.fillStyle = '#fff'; g.fillRect(-15, -12, 30, 26); g.strokeStyle = '#4a2ea3'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 14); g.stroke(); star(g, 8, 0, 5.5, 2.4, 5); fs(g, '#ffd23f', null); };
  IC.greed = function (g) { ell(g, 0, 3, 21, 16, '#ffa8c5', '#c2567e', 3); ell(g, 9, 4, 7, 5.5, '#ffd0e0', '#c2567e', 2); ell(g, 7, 4, 1.2, 1.8, '#c2567e'); ell(g, 11, 4, 1.2, 1.8, '#c2567e'); ell(g, -3, -3, 2, 2.5, INK); g.fillStyle = '#c2567e'; g.fillRect(-7, -15, 10, 3); star(g, -2, -21, 6.5, 3, 5); fs(g, '#ffd23f', '#c98f00', 1.5); };
  IC.heal = function (g) { rr(g, -15, -8, 28, 26, 6); fs(g, '#fff', '#b89878', 3); g.beginPath(); g.arc(15, 4, 7, -1.2, 1.2); g.strokeStyle = '#b89878'; g.lineWidth = 3.5; g.stroke(); ell(g, -1, -7, 13, 4, '#8a5a3c'); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(-10, -19, -6, -24); g.moveTo(3, -14); g.quadraticCurveTo(-1, -19, 3, -24); g.stroke(); };
  IC.coin = function (g) { coinPaint(g, 21); };
  IC.chest = function (g) { chestPaint(g, 22); };

  function ballPaint(g, r) {
    ell(g, 0, 0, r, r, '#fff', null);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    ['#ff6b6b', '#ffd23f', '#5ab8ff'].forEach(function (c, i) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.2, i * TAU / 3, i * TAU / 3 + TAU / 6); g.closePath(); g.fillStyle = c; g.fill(); });
    g.restore();
    ell(g, 0, 0, r, r, null, '#3d4a7a', Math.max(1.3, r * 0.13)); ell(g, -r * 0.35, -r * 0.4, r * 0.22, r * 0.15, 'rgba(255,255,255,.85)');
  }
  function boomPaint(g, r) {
    g.beginPath(); g.moveTo(-r, r * 0.55); g.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r * 0.75); g.quadraticCurveTo(r * 0.2, -r * 0.2, r, r * 0.55);
    g.quadraticCurveTo(r * 0.75, r * 0.8, r * 0.55, r * 0.6); g.quadraticCurveTo(0, -r * 0.05, -r * 0.55, r * 0.6); g.quadraticCurveTo(-r * 0.75, r * 0.8, -r, r * 0.55); g.closePath();
    fs(g, '#ffb347', '#a8611a', Math.max(1.3, r * 0.13));
    g.beginPath(); g.moveTo(-r * 0.2, -r * 0.3); g.lineTo(r * 0.2, -r * 0.3); g.strokeStyle = '#e85d75'; g.lineWidth = r * 0.16; g.stroke();
  }
  function minePaint(g, r) {
    rr(g, -r * 0.8, -r * 0.5, r * 1.6, r * 1.3, r * 0.2); fs(g, '#ff6b81', '#a8324a', Math.max(1.3, r * 0.13));
    g.fillStyle = '#ffd23f'; g.fillRect(-r * 0.8, -r * 0.05, r * 1.6, r * 0.28);
    star(g, 0, r * 0.1, r * 0.42, r * 0.19, 5); fs(g, '#fff', '#c98f00', 1);
    g.beginPath(); g.moveTo(r * 0.3, -r * 0.5); g.quadraticCurveTo(r * 0.5, -r * 0.9, r * 0.2, -r * 1.0); g.strokeStyle = '#8a7aa8'; g.lineWidth = Math.max(1.2, r * 0.1); g.stroke();
    ell(g, r * 0.2, -r * 1.0, r * 0.16, r * 0.16, '#ffd23f');
  }
  function magnetPaint(g, r) {
    g.beginPath(); g.arc(0, -r * 0.1, r * 0.72, Math.PI, 0); g.lineTo(r * 0.72, r * 0.8); g.lineTo(r * 0.28, r * 0.8); g.lineTo(r * 0.28, -r * 0.1); g.arc(0, -r * 0.1, r * 0.28, 0, Math.PI, true); g.lineTo(-r * 0.28, r * 0.8); g.lineTo(-r * 0.72, r * 0.8); g.closePath();
    fs(g, '#ff5c5c', '#a82a2a', Math.max(1.3, r * 0.13));
    g.fillStyle = '#eef3ff'; g.fillRect(-r * 0.72, r * 0.5, r * 0.44, r * 0.3); g.fillRect(r * 0.28, r * 0.5, r * 0.44, r * 0.3);
  }
  function heartPaint(g, r) {
    g.beginPath(); g.moveTo(0, r * 0.85); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.4); g.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.85); g.closePath();
    fs(g, '#ff6b8a', '#c2305a', Math.max(1.3, r * 0.13)); ell(g, -r * 0.4, -r * 0.35, r * 0.18, r * 0.13, 'rgba(255,255,255,.8)');
  }
  function coinPaint(g, r) {
    ell(g, 0, 0, r, r, '#ffd23f', '#c98f00', Math.max(1.3, r * 0.13)); star(g, 0, 0, r * 0.6, r * 0.27, 5); fs(g, '#fff6c2', '#e0a800', 1);
  }
  function chestPaint(g, r) {
    rr(g, -r, -r * 0.2, r * 2, r * 1.0, r * 0.15); fs(g, '#b9763a', '#6e4220', Math.max(1.5, r * 0.1));
    g.beginPath(); g.moveTo(-r, -r * 0.2); g.quadraticCurveTo(-r, -r * 0.95, 0, -r * 0.95); g.quadraticCurveTo(r, -r * 0.95, r, -r * 0.2); g.closePath(); fs(g, '#d18a45', '#6e4220', Math.max(1.5, r * 0.1));
    g.fillStyle = '#ffd23f'; g.fillRect(-r, -r * 0.3, r * 2, r * 0.2); rr(g, -r * 0.22, -r * 0.45, r * 0.44, r * 0.5, r * 0.08); fs(g, '#ffd23f', '#c98f00', 1.2);
    star(g, r * 0.7, -r * 0.9, r * 0.25, r * 0.1, 4); fs(g, '#fff', null);
  }
  function bellPaint(g, r) {
    g.beginPath(); g.moveTo(-r * 0.9, r * 0.55); g.quadraticCurveTo(-r * 0.6, r * 0.3, -r * 0.6, -r * 0.2); g.quadraticCurveTo(-r * 0.6, -r * 0.9, 0, -r * 0.9); g.quadraticCurveTo(r * 0.6, -r * 0.9, r * 0.6, -r * 0.2); g.quadraticCurveTo(r * 0.6, r * 0.3, r * 0.9, r * 0.55); g.closePath();
    fs(g, '#ffd23f', '#c98f00', Math.max(1.3, r * 0.13)); ell(g, 0, r * 0.7, r * 0.2, r * 0.2, '#c98f00');
  }

  const BG = { w: ['#5a49b8', '#7b6cf6'], p: ['#1f8f8a', '#36c2b4'], e: ['#ff9f1c', '#ffd23f'], x: ['#8a7aa8', '#b9aed6'] };
  function iconKind(id) { return SW.WEAPONS[id] ? 'w' : SW.PASSIVES[id] ? 'p' : SW.EVOS[id] ? 'e' : 'x'; }
  Spr.icon = function (id) {
    if (Spr.icons[id]) return Spr.icons[id];
    const kind = iconKind(id), c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d');
    g.scale(96 / 72, 96 / 72); g.translate(36, 36); g.lineJoin = 'round'; g.lineCap = 'round';
    const gr = g.createLinearGradient(0, -34, 0, 34); gr.addColorStop(0, BG[kind][1]); gr.addColorStop(1, BG[kind][0]);
    if (kind === 'e') {
      g.save(); g.beginPath(); rr(g, -34, -34, 68, 68, 16); g.clip();
      for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 60, i * TAU / 12, i * TAU / 12 + TAU / 24); g.closePath(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(); }
      g.restore();
      g.save(); g.scale(0.92, 0.92); IC[SW.EVOS[id].from](g); g.restore();
      g.setTransform(96 / 72, 0, 0, 96 / 72, 48, 48);
      star(g, 22, -22, 9, 4, 4); fs(g, '#fff', '#ff5c8a', 1.5); star(g, -24, 22, 6, 2.6, 4); fs(g, '#fff', null);
    } else if (IC[id]) { g.save(); IC[id](g); g.restore(); }
    g.setTransform(96 / 72, 0, 0, 96 / 72, 48, 48);
    g.globalCompositeOperation = 'destination-over';
    g.save(); rr(g, -34, -34, 68, 68, 16); g.clip();
    const gl = g.createLinearGradient(0, -34, 0, 4); gl.addColorStop(0, 'rgba(255,255,255,.42)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.beginPath(); g.ellipse(0, -34, 52, 30, 0, 0, TAU); g.fillStyle = gl; g.fill();
    for (let i = 0; i < 5; i++) { star(g, [-24, 22, -14, 26, 4][i], [20, 24, -24, -6, 27][i], [3, 2.2, 2, 1.6, 1.6][i], 1, 4); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); }
    g.fillStyle = gr; g.fillRect(-34, -34, 68, 68);
    g.restore();
    g.globalCompositeOperation = 'source-over';
    rr(g, -33, -33, 66, 66, 15); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.stroke();
    rr(g, -34.5, -34.5, 69, 69, 16.5); g.strokeStyle = 'rgba(40,20,80,.35)'; g.lineWidth = 1.5; g.stroke();
    Spr.icons[id] = c;
    return c;
  };
  Spr.iconEl = function (id, size) {
    const src = Spr.icon(id), c = document.createElement('canvas');
    c.width = c.height = 96; c.className = 'ic';
    if (size) c.style.width = c.style.height = size + 'px';
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  };

  // ---- 바닥·장애물 ----
  // 바닥 한 장(512칸)을 1.5배로 또렷하게 그려 두고 이어 붙인다. 가장자리에 걸친 것은 반대쪽에도 그려 이음매가 안 보인다.
  const PS = 512, PQ = 1.5;
  Spr.PS = PS; Spr.PQ = PQ;
  function pattern(stage, idx) {
    const c = document.createElement('canvas'); c.width = c.height = PS * PQ;
    const g = c.getContext('2d');
    g.scale(PQ, PQ); g.lineJoin = 'round'; g.lineCap = 'round';
    let sd = 7 + idx * 13;
    const r = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const T = function (x, y, m, fn) {
      for (let ox = -PS; ox <= PS; ox += PS) for (let oy = -PS; oy <= PS; oy += PS) {
        if (x + ox < -m || x + ox > PS + m || y + oy < -m || y + oy > PS + m) continue;
        g.save(); g.translate(x + ox, y + oy); fn(); g.restore();
      }
    };
    const N = function (n, m, fn) { for (let i = 0; i < n; i++) { const x = r() * PS, y = r() * PS, a = r(), b = r(); T(x, y, m, function () { fn(a, b, i); }); } };
    const stone = function (a, b, snow) {
      const w = 5 + a * 6;
      ell(g, 1, w * 0.45, w * 1.05, w * 0.4, 'rgba(20,40,40,.22)');
      ell(g, 0, 0, w, w * 0.68, idx === 2 ? '#9fb6cc' : '#aab2bf', idx === 2 ? '#6f8aa6' : '#6e7688', 1.2);
      ell(g, -w * 0.3, -w * 0.25, w * 0.4, w * 0.2, 'rgba(255,255,255,.45)');
      if (snow) { g.beginPath(); g.ellipse(0, -w * 0.12, w * 0.92, w * 0.52, 0, Math.PI, 0); g.fillStyle = '#fff'; g.fill(); }
      else if (b > 0.5) ell(g, w * 0.35, -w * 0.3, w * 0.35, w * 0.2, 'rgba(90,160,80,.7)');
    };
    g.fillStyle = stage.col[0]; g.fillRect(0, 0, PS, PS);
    N(46, 50, function (a, b) { ell(g, 0, 0, 16 + a * 30, 10 + b * 18, stage.col[1]); });
    N(22, 50, function (a, b) { ell(g, 0, 0, 14 + a * 26, 8 + b * 14, shade(stage.col[0], idx === 2 ? 0.35 : 0.09)); });
    if (idx === 0) {
      N(5, 60, function (a, b) { ell(g, 0, 0, 22 + a * 20, 12 + b * 10, 'rgba(196,170,104,.38)'); ell(g, 3, 2, 12 + a * 10, 6 + b * 5, 'rgba(214,190,128,.4)'); for (let k = 0; k < 4; k++) ell(g, Math.cos(k * 1.9 + a * 6) * 14, Math.sin(k * 1.9 + a * 6) * 7, 1.6, 1.2, 'rgba(140,120,80,.6)'); });
      N(2, 60, function (a, b) {
        const w = 22 + a * 12;
        ell(g, 0, 1.5, w + 2, w * 0.5 + 2, 'rgba(70,130,70,.5)'); ell(g, 0, 0, w, w * 0.5, '#8fd6f2', '#5fb0d8', 1.5);
        ell(g, -w * 0.3, -w * 0.15, w * 0.3, w * 0.09, 'rgba(255,255,255,.65)'); ell(g, w * 0.35, w * 0.12, w * 0.14, w * 0.05, 'rgba(255,255,255,.4)');
        ell(g, w * 0.4, -w * 0.12, 5, 3.4, '#5fb85a', '#3f8a45', 1); ell(g, w * 0.44, -w * 0.15, 1.3, 1.3, '#ffb3d0');
      });
      N(420, 3, function (a, b) { ell(g, 0, 0, 0.9 + a, 0.9 + a, b > 0.5 ? 'rgba(60,130,50,.28)' : 'rgba(210,245,160,.35)'); });
      N(150, 12, function (a, b, i) {
        const k = 0.8 + a * 0.7; g.strokeStyle = i % 3 ? '#5fae4a' : '#4a9a40'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(-3 * k, 0); g.lineTo(-4.5 * k, -6 * k); g.moveTo(0, 0); g.lineTo(0, -8.5 * k); g.moveTo(3 * k, 0); g.lineTo(5 * k, -6 * k); g.stroke();
        if (b > 0.7) { g.strokeStyle = '#a8e07a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(1.2 * k, 0); g.lineTo(2 * k, -5 * k); g.stroke(); }
      });
      N(18, 10, function (a, b) { for (let k = 0; k < 3; k++) { const an = k * 2.094 + a * 6; ell(g, Math.cos(an) * 3, Math.sin(an) * 3, 2.9, 2.9, '#57a84c'); } ell(g, 0, 0, 1, 1, '#c9f0a0'); if (b > 0.6) for (let k = 0; k < 3; k++) { const an = k * 2.094 + b * 6; ell(g, 9 + Math.cos(an) * 2.2, 4 + Math.sin(an) * 2.2, 2.1, 2.1, '#62b356'); } });
      N(40, 10, function (a, b, i) {
        const col = ['#fff', '#ffe45c', '#ffb3d0', '#c9b8ff', '#ff8f8f'][i % 5], k = 0.8 + a * 0.6;
        g.strokeStyle = '#4a9a40'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 2); g.lineTo(1, 7 * k); g.stroke(); ell(g, 3, 5 * k, 2.4, 1.2, '#5fae4a');
        for (let q = 0; q < 5; q++) ell(g, Math.cos(q * 1.257 + b) * 3.3 * k, Math.sin(q * 1.257 + b) * 3.3 * k, 2.3 * k, 2.3 * k, col);
        ell(g, 0, 0, 1.9 * k, 1.9 * k, i % 5 === 1 ? '#ff9f1c' : '#ffd23f');
      });
      N(14, 16, function (a, b) { stone(a, b); });
      N(5, 10, function (a) { ell(g, 0, 3, 1.8, 3, '#fff3df'); g.beginPath(); g.ellipse(0, 0, 4.6, 3.8, 0, Math.PI, 0); g.fillStyle = a > 0.5 ? '#e8554e' : '#f2a03a'; g.fill(); ell(g, -1.5, -1.8, 0.9, 0.8, '#fff'); });
    } else if (idx === 1) {
      N(16, 60, function (a, b) { ell(g, 0, 0, 26 + a * 30, 14 + b * 16, 'rgba(24,70,52,.22)'); });
      N(6, 50, function (a, b) { ell(g, 0, 0, 20 + a * 16, 10 + b * 8, 'rgba(120,96,60,.35)'); });
      N(1, 60, function (a) { const w = 24 + a * 10; ell(g, 0, 1.5, w + 2, w * 0.5 + 2, 'rgba(30,70,50,.5)'); ell(g, 0, 0, w, w * 0.5, '#6fb8c9', '#3f8fa6', 1.5); ell(g, -w * 0.3, -w * 0.15, w * 0.3, w * 0.09, 'rgba(255,255,255,.5)'); ell(g, w * 0.3, 0, 5.5, 3.2, '#c9a24a'); });
      N(360, 3, function (a, b) { ell(g, 0, 0, 0.9 + a, 0.9 + a, b > 0.5 ? 'rgba(20,70,40,.3)' : 'rgba(190,230,140,.28)'); });
      N(70, 12, function (a, b, i) { const k = 0.8 + a * 0.6; g.strokeStyle = i % 2 ? '#3f8a45' : '#4a9a50'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-3 * k, 0); g.lineTo(-4.5 * k, -6 * k); g.moveTo(0, 0); g.lineTo(0, -8 * k); g.moveTo(3 * k, 0); g.lineTo(5 * k, -6 * k); g.stroke(); });
      N(16, 16, function (a, b) { g.strokeStyle = '#3d8a48'; g.lineWidth = 1.5; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * 3, -7, k * 5.5, -9 + Math.abs(k) * 2.2); g.stroke(); } ell(g, 0, 0, 1.6, 1.2, '#2f6a3a'); });
      N(110, 8, function (a, b, i) { g.rotate(a * 6.28); ell(g, 0, 0, 5 + b * 2, 2.7, ['#3f8a45', '#7fb85a', '#c9a24a', '#d97a3a', '#e0b84a', '#b85a3a'][i % 6]); g.strokeStyle = 'rgba(40,30,10,.35)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); });
      N(16, 16, function (a, b) { g.rotate(a * 6.28); g.strokeStyle = '#6e4a2c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(2, 0); g.lineTo(7, -4.5); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-8, -0.6); g.lineTo(5, -0.6); g.stroke(); });
      N(18, 10, function (a, b, i) { const k = 0.8 + a * 0.6; ell(g, 0.5, 6 * k, 5 * k, 1.6 * k, 'rgba(20,40,30,.25)'); ell(g, 0, 3 * k, 2 * k, 3.2 * k, '#fff3df'); g.beginPath(); g.ellipse(0, 0, 5.4 * k, 4.4 * k, 0, Math.PI, 0); g.fillStyle = ['#e8554e', '#f2a03a', '#b98be0'][i % 3]; g.fill(); ell(g, -2 * k, -2 * k, 1 * k, 0.9 * k, '#fff'); ell(g, 1.6 * k, -2.6 * k, 0.8 * k, 0.7 * k, '#fff'); });
      N(14, 8, function (a, b) { for (let q = 0; q < 5; q++) ell(g, Math.cos(q * 1.257) * 2.6, Math.sin(q * 1.257) * 2.6, 1.8, 1.8, b > 0.5 ? '#bcd6ff' : '#fff'); ell(g, 0, 0, 1.4, 1.4, '#ffe45c'); });
      N(14, 16, function (a, b) { stone(a, b + 0.3); });
    } else {
      N(14, 70, function (a, b) { ell(g, 0, 0, 30 + a * 34, 16 + b * 18, 'rgba(110,170,225,.26)'); ell(g, 4, 3, 16 + a * 16, 8 + b * 8, 'rgba(90,150,215,.2)'); });
      N(22, 60, function (a, b) { const w = 18 + a * 26; ell(g, 2, 3, w, w * 0.42, 'rgba(110,160,210,.4)'); ell(g, 0, 0, w, w * 0.4, '#f4fbff'); ell(g, -w * 0.2, -w * 0.1, w * 0.5, w * 0.14, '#fff'); });
      N(26, 44, function (a, b) {
        const an = a * 6.28;
        for (let pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? 'rgba(255,255,255,.85)' : 'rgba(90,150,210,.45)'; g.lineWidth = pass ? 1.4 : 2.6;
          g.beginPath(); g.moveTo(0, pass ? 0 : 1); g.lineTo(Math.cos(an) * 18, Math.sin(an) * 18 + (pass ? 0 : 1)); g.lineTo(Math.cos(an + 0.5) * 34, Math.sin(an + 0.5) * 34 + (pass ? 0 : 1));
          g.moveTo(Math.cos(an) * 18, Math.sin(an) * 18); g.lineTo(Math.cos(an - 0.7) * 30, Math.sin(an - 0.7) * 30); g.stroke();
        }
      });
      N(46, 8, function (a, b) { ell(g, 0, 0, 1.6 + a * 3, 1.6 + a * 3, null, 'rgba(255,255,255,.7)', 1); ell(g, -0.6 - a, -0.6 - a, 0.6, 0.6, '#fff'); });
      N(300, 3, function (a, b) { ell(g, 0, 0, 0.8 + a, 0.8 + a, b > 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(110,170,225,.35)'); });
      N(44, 8, function (a, b) { star(g, 0, 0, 2.6 + a * 3, 0.9 + a, 4); g.fillStyle = '#fff'; g.fill(); });
      N(12, 16, function (a, b) { stone(a, b, 1); });
      N(12, 14, function (a, b) { g.rotate(a * 2 - 1); g.beginPath(); g.moveTo(-3.5, 5); g.lineTo(-2, -5); g.lineTo(0, -9); g.lineTo(2.4, -4); g.lineTo(3.5, 5); g.closePath(); fs(g, '#b9e6ff', '#5fa6d8', 1.1); g.beginPath(); g.moveTo(0, -9); g.lineTo(-0.5, 5); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.stroke(); });
    }
    return c;
  }
  Spr.ground = function (i) { return Spr.pat[i] || (Spr.pat[i] = pattern(SW.STAGES[i], i)); };
  // 화면 가장자리를 살짝 어둡게 (무대마다 빛깔이 다르다). 작은 그림을 늘려서 쓴다.
  const VIG = ['28,60,70,.34', '8,30,40,.56', '60,80,170,.36'];
  Spr.vigOf = function (i) {
    if (Spr.vig[i]) return Spr.vig[i];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 34, 64, 64, 92);
    gr.addColorStop(0, 'rgba(' + VIG[i].replace(/,[^,]*$/, ',0)')); gr.addColorStop(0.55, 'rgba(' + VIG[i].replace(/,[^,]*$/, ',.12)')); gr.addColorStop(1, 'rgba(' + VIG[i] + ')');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (Spr.vig[i] = c);
  };
  function obstacle(idx, v) {
    const R = 40;
    return mkC(R * 2.7, R * 3.0, function (g) {
      if (idx === 0) {
        shadow(g, R * 0.62, R * 0.95);
        if (v === 0) { g.beginPath(); g.moveTo(-R * 0.9, R * 0.6); g.quadraticCurveTo(-R * 1.0, -R * 0.5, -R * 0.2, -R * 0.75); g.quadraticCurveTo(R * 0.8, -R * 0.9, R * 0.95, R * 0.1); g.quadraticCurveTo(R * 1.0, R * 0.6, R * 0.5, R * 0.65); g.closePath(); fs(g, '#a9b3c4', '#5e6880', 3); ell(g, -R * 0.25, -R * 0.3, R * 0.3, R * 0.16, 'rgba(255,255,255,.4)');
          g.strokeStyle = 'rgba(70,80,100,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(R * 0.25, -R * 0.7); g.lineTo(R * 0.1, -R * 0.25); g.lineTo(R * 0.35, R * 0.05); g.moveTo(R * 0.1, -R * 0.25); g.lineTo(-R * 0.15, -R * 0.1); g.stroke();
          ell(g, R * 0.5, -R * 0.45, R * 0.3, R * 0.15, '#7cc45c'); ell(g, -R * 0.6, R * 0.1, R * 0.2, R * 0.12, '#7cc45c');
          g.strokeStyle = '#4a9a40'; g.lineWidth = 2.5; [-0.8, -0.55, 0.6, 0.85].forEach(function (x) { g.beginPath(); g.moveTo(x * R, R * 0.66); g.lineTo(x * R - 2, R * 0.42); g.moveTo(x * R + 4, R * 0.66); g.lineTo(x * R + 7, R * 0.46); g.stroke(); }); }
        else { [[-0.45, 0.15, 0.55], [0.45, 0.15, 0.55], [0, -0.3, 0.65]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R * 0.9, null, '#2f7a3a', 6); }); [[-0.45, 0.15, 0.55], [0.45, 0.15, 0.55], [0, -0.3, 0.65]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R * 0.9, '#4fae5a'); });
          [[-0.55, -0.05, 0.3], [0.35, -0.05, 0.32], [-0.05, -0.5, 0.36]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R * 0.8, '#67c46e'); });
          g.strokeStyle = 'rgba(40,110,60,.6)'; g.lineWidth = 2; [[-0.5, 0.35], [0.1, 0.2], [0.55, 0.4], [-0.1, -0.15], [0.3, -0.55]].forEach(function (p) { g.beginPath(); g.arc(p[0] * R, p[1] * R, R * 0.14, 0.2, 2.6); g.stroke(); });
          if (v === 2) [[-0.4, 0], [0.3, -0.4], [0.5, 0.2], [-0.05, 0.3], [-0.6, 0.35]].forEach(function (p) { for (let q = 0; q < 5; q++) ell(g, p[0] * R + Math.cos(q * 1.257) * 3.4, p[1] * R + Math.sin(q * 1.257) * 3.4, 2.6, 2.6, '#ff9fc8'); ell(g, p[0] * R, p[1] * R, 2, 2, '#ffe45c'); });
          else { ell(g, -R * 0.2, -R * 0.5, R * 0.25, R * 0.12, 'rgba(255,255,255,.3)'); [[0.4, 0.1], [-0.45, 0.3], [0.1, -0.35]].forEach(function (p) { ell(g, p[0] * R, p[1] * R, R * 0.085, R * 0.085, '#e8455a', '#9a2238', 1); ell(g, p[0] * R - 1, p[1] * R - 1, 1, 1, '#fff'); }); } }
      } else if (idx === 1) {
        shadow(g, R * 0.7, R * 0.8);
        rr(g, -R * 0.2, R * 0.05, R * 0.4, R * 0.7, R * 0.08); fs(g, '#8a5a3c', '#4f3220', 3);
        g.strokeStyle = '#6a4228'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-R * 0.06, R * 0.3); g.lineTo(-R * 0.08, R * 0.68); g.moveTo(R * 0.08, R * 0.4); g.lineTo(R * 0.07, R * 0.6); g.stroke();
        g.beginPath(); g.moveTo(-R * 0.2, R * 0.7); g.quadraticCurveTo(-R * 0.42, R * 0.74, -R * 0.5, R * 0.8); g.moveTo(R * 0.2, R * 0.7); g.quadraticCurveTo(R * 0.42, R * 0.74, R * 0.5, R * 0.8); g.strokeStyle = '#4f3220'; g.lineWidth = 5; g.stroke();
        const col = ['#3f9a50', '#4faa48', '#2f8a58'][v], dk = ['#1f5a30', '#2a6a28', '#17523a'][v];
        [[-0.5, -0.1, 0.6], [0.5, -0.1, 0.6], [0, -0.55, 0.72], [0, 0.0, 0.62]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R, null, dk, 6); });
        [[-0.5, -0.1, 0.6], [0.5, -0.1, 0.6], [0, -0.55, 0.72], [0, 0.0, 0.62]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R, col); });
        [[-0.6, -0.25, 0.3], [0.38, -0.28, 0.34], [-0.08, -0.72, 0.42], [-0.1, -0.1, 0.3]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R * 0.8, shade(col, 0.16)); });
        g.strokeStyle = dk; g.globalAlpha = 0.55; g.lineWidth = 2; [[-0.6, 0.2], [0.05, 0.3], [0.6, 0.2], [-0.3, -0.35], [0.35, -0.6], [-0.2, -0.95], [0.75, -0.25]].forEach(function (p) { g.beginPath(); g.arc(p[0] * R, p[1] * R, R * 0.15, 0.2, 2.6); g.stroke(); }); g.globalAlpha = 1;
        ell(g, -R * 0.3, -R * 0.85, R * 0.3, R * 0.14, 'rgba(255,255,255,.26)');
        [[0.35, -0.1], [-0.5, 0.1], [0.1, -0.6], [-0.75, -0.3]].forEach(function (p, i) { if (v === 1 && i > 1) return; ell(g, p[0] * R, p[1] * R, R * 0.095, R * 0.095, v === 2 ? '#ffb347' : '#ff5f5f', v === 2 ? '#b86a10' : '#a82a2a', 1); ell(g, p[0] * R - 1.2, p[1] * R - 1.2, 1.1, 1.1, '#fff'); });
      } else {
        shadow(g, R * 0.62, R * 0.9);
        ell(g, 0, R * 0.6, R * 0.95, R * 0.24, '#f4fbff', '#9cc6e6', 2); ell(g, -R * 0.3, R * 0.55, R * 0.4, R * 0.08, '#fff');
        const pts = v === 0 ? [[-0.5, 0.6, -0.35, -0.6], [0.1, 0.65, 0.05, -1.1], [0.6, 0.6, 0.55, -0.4]] : v === 1 ? [[-0.3, 0.65, -0.3, -0.9], [0.4, 0.62, 0.5, -0.7]] : [[-0.6, 0.6, -0.6, -0.3], [-0.1, 0.65, -0.15, -1.0], [0.5, 0.62, 0.55, -0.75]];
        pts.forEach(function (p) { const w = R * 0.3; g.beginPath(); g.moveTo(p[0] * R - w, p[1] * R); g.lineTo(p[2] * R - w * 0.8, p[3] * R + w); g.lineTo(p[2] * R, p[3] * R); g.lineTo(p[2] * R + w * 0.8, p[3] * R + w); g.lineTo(p[0] * R + w, p[1] * R); g.closePath(); fs(g, '#9fdcff', '#4a94c8', 3); g.beginPath(); g.moveTo(p[2] * R, p[3] * R); g.lineTo(p[0] * R, p[1] * R); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.stroke();
          g.beginPath(); g.moveTo(p[2] * R - w * 0.8, p[3] * R + w); g.lineTo(p[2] * R + w * 0.8, p[3] * R + w); g.strokeStyle = 'rgba(74,148,200,.6)'; g.lineWidth = 1.5; g.stroke();
          g.beginPath(); g.moveTo(p[2] * R - w * 0.55, p[3] * R + w * 1.2); g.lineTo(p[0] * R - w * 0.6, p[1] * R - w * 0.3); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke();
          star(g, p[2] * R + w * 0.2, p[3] * R + w * 0.5, 4.5, 1.4, 4); g.fillStyle = '#fff'; g.fill(); });
      }
    }, 0, 1);
  }
  // 날아가는 방향 16가지를 미리 그려 둔다 (오른쪽이 앞)
  function dirSet(w, h, draw) { const a = []; for (let i = 0; i < 16; i++) a.push(mk(w, h, function (g) { g.rotate(i * TAU / 16); draw(g); })); return a; }
  function comet(g, len, wd, rgb) {
    const gr = g.createLinearGradient(-len, 0, 2, 0); gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(1, 'rgba(' + rgb + ',.85)');
    g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(-len * 0.4, -wd, 2, -wd * 0.85); g.lineTo(2, wd * 0.85); g.quadraticCurveTo(-len * 0.4, wd, -len, 0); g.closePath(); g.fillStyle = gr; g.fill();
    g.beginPath(); g.moveTo(-len * 0.8, 0); g.lineTo(0, 0); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = wd * 0.3; g.stroke();
  }
  function glow(g, r, rgb, a) { const gr = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); ell(g, 0, 0, r, r, gr); }
  function rays(g, n, r0, r1, wd, col) { for (let i = 0; i < n; i++) { const a = i * TAU / n; g.beginPath(); g.moveTo(Math.cos(a - wd) * r0, Math.sin(a - wd) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + wd) * r0, Math.sin(a + wd) * r0); g.closePath(); g.fillStyle = col; g.fill(); } }

  // 경험 조각: 빛무리 + 깎인 면
  function gemSpr(w, h, rx, ry, c, hi, lo, ol, rgb) {
    return mk(w, h, function (g) {
      glow(g, w / 2 - 0.5, rgb, 0.55);
      g.beginPath(); g.moveTo(0, -ry); g.lineTo(rx, 0); g.lineTo(0, ry); g.lineTo(-rx, 0); g.closePath(); fs(g, c, null);
      g.beginPath(); g.moveTo(0, -ry); g.lineTo(-rx, 0); g.lineTo(0, -ry * 0.1); g.closePath(); g.fillStyle = hi; g.fill();
      g.beginPath(); g.moveTo(0, ry); g.lineTo(rx, 0); g.lineTo(0, -ry * 0.1); g.closePath(); g.fillStyle = lo; g.fill();
      g.beginPath(); g.moveTo(0, -ry); g.lineTo(rx, 0); g.lineTo(0, ry); g.lineTo(-rx, 0); g.closePath(); g.strokeStyle = ol; g.lineWidth = 1.4; g.stroke();
      ell(g, -rx * 0.3, -ry * 0.4, 1.3, 1.3, '#fff');
    });
  }

  // ---- 한꺼번에 만들기 ----
  Spr.build = function () {
    packing = false;
    SW.HEROES.forEach(function (h) {
      const R = [], L = [];
      for (let f = 0; f < 4; f++) { const s = mkC(64, 76, function (g) { heroPaint(g, h.look, f, h.w); }, 6); R.push(s); L.push(flip(s)); }
      Spr.hero[h.id] = { r: R, l: L, w: white(R[0]) };
    });
    packing = true;
    SW.ENLIST.forEach(function (id) {
      const a = enemySprite(id, 0), b = enemySprite(id, 1);
      Spr.en[id] = [a, b, white(a), enemySprite(id, 0, 1)];
    });
    Spr.pStar = mk(26, 26, function (g) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 13); gr.addColorStop(0, 'rgba(255,240,150,.7)'); gr.addColorStop(1, 'rgba(255,240,150,0)'); ell(g, 0, 0, 13, 13, gr); star(g, 0, 0, 9, 4, 5); fs(g, '#ffe45c', '#e89a00', 1.6); });
    Spr.pTail = mk(28, 28, function (g) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 14); gr.addColorStop(0, 'rgba(150,230,255,.8)'); gr.addColorStop(1, 'rgba(150,230,255,0)'); ell(g, 0, 0, 14, 14, gr); star(g, 0, 0, 10, 4.5, 5); fs(g, '#d6f5ff', '#2f8fd0', 1.6); });
    Spr.pMeteor = mk(36, 36, function (g) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 18); gr.addColorStop(0, 'rgba(255,170,90,.85)'); gr.addColorStop(1, 'rgba(255,120,150,0)'); ell(g, 0, 0, 18, 18, gr); star(g, 0, 0, 12, 5.4, 5); fs(g, '#fff3b0', '#ff7a3d', 1.8); });
    Spr.pBall = mk(26, 26, function (g) { ballPaint(g, 11); });
    Spr.pOrb = mk(34, 34, function (g) { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 17); gr.addColorStop(0, 'rgba(120,230,255,.7)'); gr.addColorStop(1, 'rgba(120,230,255,0)'); ell(g, 0, 0, 17, 17, gr); ell(g, 0, 0, 10.5, 10.5, '#6fe3ff', '#1f8fc8', 2); ell(g, -3.5, -4, 3.4, 2.6, '#fff'); });
    Spr.pOrb2 = mk(34, 34, function (g) { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 17); gr.addColorStop(0, 'rgba(200,150,255,.75)'); gr.addColorStop(1, 'rgba(200,150,255,0)'); ell(g, 0, 0, 17, 17, gr); ell(g, 0, 0, 10.5, 10.5, '#c9a0ff', '#6a3fc8', 2); star(g, 0, 0, 6, 2.6, 4); fs(g, '#fff', null); });
    Spr.pBoom = mk(32, 32, function (g) { boomPaint(g, 13); });
    Spr.pBubble = mk(44, 44, function (g) {
      const gr = g.createRadialGradient(-5, -6, 2, 0, 0, 19); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(170,225,255,.3)'); gr.addColorStop(1, 'rgba(120,190,255,.55)');
      ell(g, 0, 0, 19, 19, gr, 'rgba(255,255,255,.9)', 2); ell(g, 0, 0, 20.5, 20.5, null, 'rgba(90,170,230,.8)', 1.2);
      g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, 15, 0.3, 1.3); g.strokeStyle = 'rgba(255,170,220,.8)'; g.stroke(); g.beginPath(); g.arc(0, 0, 12.5, 0.4, 1.2); g.strokeStyle = 'rgba(255,240,150,.8)'; g.stroke();
      ell(g, -7, -8, 5, 3.2, 'rgba(255,255,255,.95)'); ell(g, -11.5, -2, 1.6, 2.2, 'rgba(255,255,255,.8)');
    });
    Spr.dStar = dirSet(50, 50, function (g) { comet(g, 22, 6.5, '255,225,110'); glow(g, 12, '255,240,150', 0.7); star(g, 0, 0, 9, 4, 5, 0); fs(g, '#ffe45c', '#e89a00', 1.6); ell(g, -1.5, -2, 1.8, 1.4, '#fff'); });
    Spr.dTail = dirSet(60, 60, function (g) { comet(g, 27, 7.5, '140,225,255'); g.beginPath(); g.moveTo(-26, -5); g.quadraticCurveTo(-14, -9, -4, -5); g.moveTo(-24, 6); g.quadraticCurveTo(-12, 9, -4, 5); g.strokeStyle = 'rgba(210,245,255,.7)'; g.lineWidth = 1.4; g.stroke(); glow(g, 13, '150,230,255', 0.8); star(g, 0, 0, 10, 4.5, 5, 0); fs(g, '#e6faff', '#2f8fd0', 1.6); });
    Spr.dMeteor = dirSet(72, 72, function (g) { comet(g, 33, 10, '255,140,90'); comet(g, 22, 6, '255,225,120'); glow(g, 17, '255,170,90', 0.85); star(g, 0, 0, 12, 5.4, 5, 0); fs(g, '#fff3b0', '#ff7a3d', 1.8); ell(g, -2, -2.5, 2.4, 1.8, '#fff'); });
    Spr.pRain = mk(72, 72, function (g) { g.rotate(Math.atan2(1, -0.25)); comet(g, 32, 8, '255,235,150'); glow(g, 15, '255,240,170', 0.8); star(g, 0, 0, 11.5, 5, 5, 0); fs(g, '#fff3b0', '#f2a800', 1.7); });
    Spr.spark = mk(22, 22, function (g) { glow(g, 10, '255,255,255', 0.55); star(g, 0, 0, 10, 2, 4); g.fillStyle = '#fff'; g.fill(); });
    Spr.hit = mk(34, 34, function (g) { glow(g, 16, '255,250,200', 0.5); star(g, 0, 0, 15, 5, 8, 0.2); fs(g, '#fff', '#ffcf3f', 1.6); });
    Spr.puff = ['255,255,255', '255,225,240', '225,240,255'].map(function (c) { return mk(44, 44, function (g) { [[-8, 3, 9], [7, 4, 9.5], [0, -5, 11], [-1, 6, 8]].forEach(function (b) { const gr = g.createRadialGradient(b[0] - 2, b[1] - 3, 1, b[0], b[1], b[2]); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.7, 'rgba(' + c + ',.8)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); ell(g, b[0], b[1], b[2], b[2], gr); }); }); });
    Spr.dust = mk(18, 18, function (g) { glow(g, 8.5, '235,225,200', 0.75); });
    Spr.auraE = mk(120, 120, function (g) { glow(g, 58, '255,205,70', 0.55); rays(g, 10, 30, 56, 0.16, 'rgba(255,225,120,.5)'); ell(g, 0, 0, 40, 40, null, 'rgba(255,240,170,.55)', 2); });
    Spr.auraB = mk(210, 210, function (g) { glow(g, 103, '255,90,170', 0.5); rays(g, 14, 50, 100, 0.12, 'rgba(255,150,210,.42)'); rays(g, 14, 44, 76, 0.07, 'rgba(255,230,160,.45)'); ell(g, 0, 0, 70, 70, null, 'rgba(255,215,235,.5)', 2.5); });
    Spr.auraRing = mk(132, 132, function (g) { for (let i = 0; i < 16; i++) { const a = i * TAU / 16; g.save(); g.translate(Math.cos(a) * 57, Math.sin(a) * 57); g.rotate(a); if (i % 2) { star(g, 0, 0, 5.5, 1.6, 4); g.fillStyle = 'rgba(255,250,210,.95)'; g.fill(); } else { ell(g, 0, 0, 2.2, 5, 'rgba(255,225,130,.85)'); } g.restore(); } ell(g, 0, 0, 50, 50, null, 'rgba(255,235,160,.35)', 1.5); });
    Spr.mote = [
      mk(12, 12, function (g) { g.rotate(0.5); g.beginPath(); g.moveTo(-3.4, 0); g.quadraticCurveTo(0, -2.6, 3.4, 0); g.quadraticCurveTo(0, 1.6, -3.4, 0); g.closePath(); g.fillStyle = '#ffe3ef'; g.fill(); }),
      mk(20, 20, function (g) { glow(g, 9.5, '220,255,120', 0.7); ell(g, 0, 0, 2.2, 2.2, '#fbffd0'); }),
      mk(12, 12, function (g) { glow(g, 5.5, '255,255,255', 0.9); ell(g, 0, 0, 2, 2, '#fff'); }),
      mk(12, 12, function (g) { glow(g, 5, '255,250,200', 0.8); ell(g, 0, 0, 1.4, 1.4, '#fff'); })
    ];
    Spr.pMine = mk(30, 34, function (g) { shadow(g, 10, 11); minePaint(g, 11); });
    Spr.eBullet = mk(22, 22, function (g) { ell(g, 0, 0, 10, 10, 'rgba(255,60,160,.28)'); ell(g, 0, 0, 6.5, 6.5, '#ff4fa3', '#7a1250', 2); ell(g, -1.5, -2, 2.4, 2, '#ffd9ec'); });
    Spr.patch = [];
    ['255,107,107', '255,179,71', '255,228,92', '111,220,122', '90,184,255', '179,136,255', '255,122,184', '255,214,102'].forEach(function (c) {
      Spr.patch.push(mk(52, 40, function (g) { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 24); gr.addColorStop(0, 'rgba(' + c + ',.85)'); gr.addColorStop(0.7, 'rgba(' + c + ',.55)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.scale(1, 0.72); ell(g, 0, 0, 24, 24, gr); }));
    });
    Spr.aura = mk(128, 128, function (g) { const gr = g.createRadialGradient(0, 0, 10, 0, 0, 62); gr.addColorStop(0, 'rgba(255,225,130,0)'); gr.addColorStop(0.7, 'rgba(255,215,110,.22)'); gr.addColorStop(0.94, 'rgba(255,200,80,.5)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); ell(g, 0, 0, 62, 62, gr); });
    Spr.gem = [
      gemSpr(20, 22, 5, 6.2, '#6fd0ff', '#bfeaff', '#3fa0e6', '#1f6fb8', '120,210,255'),
      gemSpr(24, 26, 6.5, 8, '#7df09a', '#c8ffd4', '#3fc46a', '#1f8a44', '130,245,160'),
      mk(30, 30, function (g) { glow(g, 14.5, '255,150,210', 0.6); star(g, 0, 0, 10.5, 5.4, 5); fs(g, '#ff9ed0', '#d0408a', 1.8); star(g, 0, 0, 5.5, 2.8, 5); g.fillStyle = '#ffd0ea'; g.fill(); ell(g, -2, -2.5, 2.2, 2, '#fff'); })
    ];
    Spr.coin = mk(22, 22, function (g) { coinPaint(g, 9); });
    Spr.heart = mk(26, 26, function (g) { heartPaint(g, 10); });
    Spr.magnet = mk(26, 28, function (g) { magnetPaint(g, 12); });
    Spr.bell = mk(26, 28, function (g) { bellPaint(g, 11); });
    Spr.chest = mk(44, 44, function (g) { shadow(g, 14, 17); chestPaint(g, 16); });
    Spr.crown = mk(22, 18, function (g) { crown(g, 0, 6, 8); });
    Spr.bits = ['#ffe45c', '#ff9ed0', '#7fd4ff', '#9bf0a8', '#fff'].map(function (c) { return mk(12, 12, function (g) { star(g, 0, 0, 5.5, 2, 4); g.fillStyle = c; g.fill(); }); });
    Spr.num = [0, 1].map(function (k) {
      const a = [];
      for (let d = 0; d < 10; d++) a.push(mk(12, 18, function (g) { g.font = '900 15px system-ui, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = k ? '#a8380a' : '#2b2440'; g.strokeText(String(d), 0, 1); g.fillStyle = k ? '#ffd23f' : '#fff'; g.fillText(String(d), 0, 1); }));
      return a;
    });
    SW.STAGES.forEach(function (st, i) { Spr.ob[i] = [obstacle(i, 0), obstacle(i, 1), obstacle(i, 2)]; });
    pack();
  };
})();
