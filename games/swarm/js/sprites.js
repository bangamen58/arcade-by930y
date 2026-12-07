// 별빛 용사 — 그림. 전부 코드로 그려서 작은 캔버스에 미리 담아 두고 다시 쓴다.
(function () {
  const SW = globalThis.SW;
  const TAU = Math.PI * 2, SS = 2;
  const INK = '#2b2440';
  const Spr = (SW.Spr = { hero: {}, en: {}, ob: [], pat: [], icons: {} });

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
  function shadow(g, y, rx) { ell(g, 0, y, rx, rx * 0.3, 'rgba(20,30,50,.24)'); }
  // mood 0: 순한 눈, 1: 장난꾸러기 눈썹
  function eyes(g, x, y, gap, r, mood) {
    for (let s = -1; s <= 1; s += 2) {
      ell(g, x + s * gap, y, r, r * 1.2, INK);
      ell(g, x + s * gap - r * 0.3, y - r * 0.4, r * 0.38, r * 0.38, '#fff');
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
    if (o.gold) { star(g, r * 0.6, -r * 0.7, r * 0.3, r * 0.12, 4); fs(g, '#fff', null); }
  };
  P.cloud = function (g, r, f, o) {
    shadow(g, r * 1.0, r * 0.9);
    const c1 = o.c1 || '#8d90b0', c2 = o.c2 || '#55587a', by = f ? -r * 0.08 : 0;
    const cs = [[-0.55, 0.15, 0.55], [0.55, 0.15, 0.55], [0, -0.3, 0.68], [-0.1, 0.3, 0.6], [0.2, 0.32, 0.55]];
    cs.forEach(function (c) { ell(g, c[0] * r, c[1] * r + by, c[2] * r, c[2] * r, null, c2, Math.max(3, r * 0.22)); });
    cs.forEach(function (c) { ell(g, c[0] * r, c[1] * r + by, c[2] * r, c[2] * r, c1); });
    ell(g, -r * 0.2, -r * 0.55 + by, r * 0.25, r * 0.13, 'rgba(255,255,255,.35)');
    eyes(g, 0, r * 0.05 + by, r * 0.36, r * 0.15, 1); grin(g, 0, r * 0.42 + by, r * 0.18);
    g.beginPath(); g.moveTo(r * 0.1, r * 0.8); g.lineTo(-r * 0.12, r * 1.05); g.lineTo(r * 0.08, r * 1.05); g.lineTo(-r * 0.08, r * 1.32);
    g.strokeStyle = '#ffe14d'; g.lineWidth = Math.max(1.6, r * 0.13); g.stroke();
  };
  P.shroom = function (g, r, f, o) {
    shadow(g, r * 0.95, r * 0.8);
    const by = f ? -r * 0.06 : 0;
    rr(g, -r * 0.5, -r * 0.1, r, r * 1.0, r * 0.35); fs(g, '#fff3df', '#c9a988', Math.max(1.4, r * 0.1));
    g.beginPath(); g.ellipse(0, -r * 0.05 + by, r * 1.08, r * 0.95, 0, Math.PI, 0); g.quadraticCurveTo(0, r * 0.28 + by, -r * 1.08, -r * 0.05 + by); g.closePath();
    fs(g, o.c1 || '#ef5d55', o.c2 || '#a8332e', Math.max(1.5, r * 0.11));
    [[-0.55, -0.4, 0.2], [0.1, -0.68, 0.22], [0.62, -0.3, 0.16]].forEach(function (d) { ell(g, d[0] * r, d[1] * r + by, d[2] * r, d[2] * r * 0.9, '#fff'); });
    eyes(g, 0, r * 0.38, r * 0.24, r * 0.12, 1); grin(g, 0, r * 0.62, r * 0.13);
  };
  P.bee = function (g, r, f) {
    shadow(g, r * 1.3, r * 0.7);
    const wy = f ? -r * 0.9 : -r * 0.6;
    ell(g, -r * 0.5, wy, r * 0.5, r * 0.7, 'rgba(210,240,255,.85)', '#8fb8d6', 1);
    ell(g, r * 0.5, wy, r * 0.5, r * 0.7, 'rgba(210,240,255,.85)', '#8fb8d6', 1);
    ell(g, 0, 0, r, r * 0.85, '#ffd23f', '#a36a00', Math.max(1.4, r * 0.14));
    g.save(); g.beginPath(); g.ellipse(0, 0, r, r * 0.85, 0, 0, TAU); g.clip();
    g.fillStyle = '#4a3418'; g.fillRect(-r, -r * 0.85, r * 0.35, r * 2); g.fillRect(r * 0.6, -r * 0.85, r * 0.5, r * 2); g.restore();
    eyes(g, -r * 0.05, -r * 0.05, r * 0.3, r * 0.16, 1); grin(g, -r * 0.05, r * 0.38, r * 0.16);
  };
  P.burr = function (g, r, f) {
    shadow(g, r * 0.95, r * 0.9);
    star(g, 0, 0, r * 1.12, r * 0.74, 11, f ? 0.28 : 0); fs(g, '#b9824a', '#6e4622', Math.max(1.4, r * 0.12));
    ell(g, 0, r * 0.05, r * 0.62, r * 0.58, '#f6dcae');
    eyes(g, 0, 0, r * 0.25, r * 0.13, 1); grin(g, 0, r * 0.3, r * 0.14);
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
  };
  P.mochi = function (g, r, f) {
    shadow(g, r * 0.85, r * 0.95);
    const h = r * (f ? 0.86 : 0.76), w = r * (f ? 1.0 : 1.08);
    g.beginPath(); g.moveTo(-w, r * 0.7); g.bezierCurveTo(-w * 1.1, -h * 1.3, w * 1.1, -h * 1.3, w, r * 0.7); g.quadraticCurveTo(0, r * 0.95, -w, r * 0.7); g.closePath();
    fs(g, '#fffaf0', '#cfb69c', Math.max(1.5, r * 0.1));
    eyes(g, 0, r * 0.1, r * 0.34, r * 0.13, 1); grin(g, 0, r * 0.38, r * 0.15);
    blush(g, 0, r * 0.38, r * 0.6, r * 0.15);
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
    eyes(g, 0, r * 0.18, r * 0.3, r * 0.13, 1); ell(g, 0, r * 0.45, r * 0.13, r * 0.1, INK);
  };
  P.acorn = function (g, r, f) {
    shadow(g, r * 0.98, r * 0.75);
    const by = f ? -r * 0.06 : 0;
    g.beginPath(); g.moveTo(-r * 0.85, -r * 0.1 + by); g.bezierCurveTo(-r * 0.9, r * 0.9, -r * 0.2, r * 1.1, 0, r * 1.05); g.bezierCurveTo(r * 0.2, r * 1.1, r * 0.9, r * 0.9, r * 0.85, -r * 0.1 + by); g.closePath();
    fs(g, '#e0ad62', '#9a6a2a', Math.max(1.4, r * 0.11));
    g.beginPath(); g.ellipse(0, -r * 0.1 + by, r * 0.98, r * 0.75, 0, Math.PI, 0); g.closePath(); fs(g, '#8a5a2b', '#5a3815', Math.max(1.4, r * 0.11));
    g.beginPath(); g.moveTo(0, -r * 0.85 + by); g.lineTo(r * 0.12, -r * 1.15 + by); g.strokeStyle = '#5a3815'; g.lineWidth = r * 0.16; g.stroke();
    eyes(g, 0, r * 0.3 + by, r * 0.3, r * 0.13, 1); grin(g, 0, r * 0.6 + by, r * 0.13);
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
    blush(g, 0, r * 0.25, r * 0.52, r * 0.12);
  };
  const LOOK = {
    jelly: ['jelly', {}], bjelly: ['jelly', { c1: '#8fc7ff', c2: '#4a86d6' }], cloud: ['cloud', {}], shroom: ['shroom', {}], bee: ['bee', {}], burr: ['burr', {}],
    frog: ['frog', {}], mochi: ['mochi', {}], mini: ['mochi', {}], hog: ['hog', {}], acorn: ['acorn', {}], ghost: ['ghost', {}], balloon: ['balloon', {}],
    snow: ['snow', {}], hat: ['hat', {}], turtle: ['turtle', {}], bat: ['bat', {}], gold: ['jelly', { c1: '#ffd95a', c2: '#c9930a', gold: 1 }],
    kingjelly: ['jelly', { c1: '#c58cf0', c2: '#7d44b8', tongue: 1, crown: 1 }], thunder: ['cloud', { c1: '#6c6f96', c2: '#3a3c5e', crown: 1 }],
    shroomking: ['shroom', { c1: '#a05ad6', c2: '#6a2f9c', crown: 1 }], snowking: ['snow', { king: 1 }], hatking: ['hat', { c1: '#3b3f8f', c2: '#1f2259', crown: 1 }]
  };
  function enemySprite(id, f) {
    const d = SW.ENEMIES[id], r = d.r, L = LOOK[id], size = r * 3.6 + 8;
    return mk(size, size, function (g) {
      P[L[0]](g, r, f, L[1]);
      if (L[1].crown) crown(g, 0, -r * (L[0] === 'hat' ? 1.15 : L[0] === 'cloud' ? 0.92 : 0.88) - (f ? r * 0.06 : 0), r * 0.36);
    });
  }

  // ---- 용사 ----
  function heroPaint(g, L, fr) {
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
    if (L.ear === 'penguin') { ell(g, 2.5, hy + 1.5, 9.5, 8.6, '#fff'); }
    if (L.ear === 'sheep') { for (let i = 0; i < 6; i++) ell(g, -8 + i * 3.6, hy - 9 - Math.sin(i / 5 * Math.PI) * 2.5, 3.8, 3.6, L.body, shade(L.body, -0.3), 1.2); }
    if (L.ear === 'chick') { g.beginPath(); g.moveTo(-1, hy - 10.5); g.quadraticCurveTo(-3, hy - 17, 1, hy - 14); g.quadraticCurveTo(2, hy - 19, 4, hy - 13); g.quadraticCurveTo(7, hy - 16, 5, hy - 10.5); g.closePath(); fs(g, L.acc, shade(L.acc, -0.3), 1.2); }
    // 얼굴 (오른쪽을 본다)
    eyes(g, 3.6, hy + 0.5, 4.9, 2.2, 0);
    blush(g, 3.6, hy + 4.4, 8, 2.1);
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
    }
  }
  Spr.heroCanvas = function (id, size) {
    // 메뉴용 초상화
    const h = SW.HERO[id], c = document.createElement('canvas'), k = (window.devicePixelRatio || 1) > 1 ? 2 : 1.5;
    c.width = c.height = Math.round(size * k);
    c.style.width = c.style.height = size + 'px';
    const g = c.getContext('2d'), s = size * k / 64;
    g.scale(s, s); g.translate(32, 40); g.lineJoin = 'round'; g.lineCap = 'round';
    heroPaint(g, h.look, 0);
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
    rr(g, -34, -34, 68, 68, 16); g.fillStyle = gr; g.fill();
    if (kind === 'e') {
      g.save(); g.beginPath(); rr(g, -34, -34, 68, 68, 16); g.clip();
      for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 60, i * TAU / 12, i * TAU / 12 + TAU / 24); g.closePath(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(); }
      g.restore();
      g.save(); g.scale(0.92, 0.92); IC[SW.EVOS[id].from](g); g.restore();
      g.setTransform(96 / 72, 0, 0, 96 / 72, 48, 48);
      star(g, 22, -22, 9, 4, 4); fs(g, '#fff', '#ff5c8a', 1.5); star(g, -24, 22, 6, 2.6, 4); fs(g, '#fff', null);
    } else if (IC[id]) { g.save(); IC[id](g); g.restore(); }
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
  function pattern(stage, idx) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    let s = 7 + idx * 13;
    const r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.fillStyle = stage.col[0]; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 22; i++) { const x = r() * 256, y = r() * 256, a = 14 + r() * 22, b = 10 + r() * 14; for (let ox = -256; ox <= 256; ox += 256) for (let oy = -256; oy <= 256; oy += 256) ell(g, x + ox, y + oy, a, b, stage.col[1]); }
    if (idx === 0) {
      for (let i = 0; i < 34; i++) { const x = 8 + r() * 240, y = 8 + r() * 240; g.strokeStyle = '#5fae4a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 4, y - 6); g.moveTo(x, y); g.lineTo(x, y - 8); g.moveTo(x + 3, y); g.lineTo(x + 4.5, y - 6); g.stroke(); }
      for (let i = 0; i < 9; i++) { const x = 12 + r() * 232, y = 12 + r() * 232, col = ['#fff', '#ffe45c', '#ffb3d0'][i % 3]; for (let k = 0; k < 5; k++) ell(g, x + Math.cos(k * 1.257) * 3.2, y + Math.sin(k * 1.257) * 3.2, 2.2, 2.2, col); ell(g, x, y, 1.8, 1.8, '#ff9f1c'); }
    } else if (idx === 1) {
      for (let i = 0; i < 30; i++) { const x = 8 + r() * 240, y = 8 + r() * 240; g.save(); g.translate(x, y); g.rotate(r() * 6); ell(g, 0, 0, 5, 2.6, ['#3f8a45', '#7fb85a', '#c9a24a', '#d97a3a'][i % 4]); g.restore(); }
      for (let i = 0; i < 6; i++) { const x = 14 + r() * 228, y = 14 + r() * 228; ell(g, x, y + 3, 2, 3, '#fff3df'); g.beginPath(); g.ellipse(x, y, 5, 4, 0, Math.PI, 0); g.fillStyle = '#e8554e'; g.fill(); }
    } else {
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) { const x = 14 + r() * 228, y = 14 + r() * 228, a = r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); g.lineTo(x + Math.cos(a + 0.6) * 30, y + Math.sin(a + 0.6) * 30); g.stroke(); }
      for (let i = 0; i < 14; i++) { star(g, 8 + r() * 240, 8 + r() * 240, 3.5, 1.2, 4); g.fillStyle = '#fff'; g.fill(); }
    }
    return c;
  }
  function obstacle(idx, v) {
    const R = 40;
    return mk(R * 2.7, R * 3.0, function (g) {
      if (idx === 0) {
        shadow(g, R * 0.62, R * 0.95);
        if (v === 0) { g.beginPath(); g.moveTo(-R * 0.9, R * 0.6); g.quadraticCurveTo(-R * 1.0, -R * 0.5, -R * 0.2, -R * 0.75); g.quadraticCurveTo(R * 0.8, -R * 0.9, R * 0.95, R * 0.1); g.quadraticCurveTo(R * 1.0, R * 0.6, R * 0.5, R * 0.65); g.closePath(); fs(g, '#a9b3c4', '#5e6880', 3); ell(g, -R * 0.25, -R * 0.3, R * 0.3, R * 0.16, 'rgba(255,255,255,.4)'); }
        else { [[-0.45, 0.15, 0.55], [0.45, 0.15, 0.55], [0, -0.3, 0.65]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R * 0.9, null, '#2f7a3a', 6); }); [[-0.45, 0.15, 0.55], [0.45, 0.15, 0.55], [0, -0.3, 0.65]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R * 0.9, '#4fae5a'); });
          if (v === 2) [[-0.4, 0], [0.3, -0.4], [0.5, 0.2], [-0.05, 0.3]].forEach(function (p) { ell(g, p[0] * R, p[1] * R, R * 0.1, R * 0.1, '#ff7ab8'); }); else ell(g, -R * 0.2, -R * 0.5, R * 0.25, R * 0.12, 'rgba(255,255,255,.3)'); }
      } else if (idx === 1) {
        shadow(g, R * 0.7, R * 0.8);
        rr(g, -R * 0.2, R * 0.05, R * 0.4, R * 0.7, R * 0.08); fs(g, '#8a5a3c', '#4f3220', 3);
        const col = ['#3f9a50', '#4faa48', '#2f8a58'][v], dk = ['#1f5a30', '#2a6a28', '#17523a'][v];
        [[-0.5, -0.1, 0.6], [0.5, -0.1, 0.6], [0, -0.55, 0.72], [0, 0.0, 0.62]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R, null, dk, 6); });
        [[-0.5, -0.1, 0.6], [0.5, -0.1, 0.6], [0, -0.55, 0.72], [0, 0.0, 0.62]].forEach(function (c) { ell(g, c[0] * R, c[1] * R, c[2] * R, c[2] * R, col); });
        ell(g, -R * 0.3, -R * 0.75, R * 0.3, R * 0.16, 'rgba(255,255,255,.22)'); ell(g, R * 0.35, -R * 0.1, R * 0.08, R * 0.08, '#ff6b6b'); ell(g, -R * 0.5, 0.1 * R, R * 0.08, R * 0.08, '#ff6b6b');
      } else {
        shadow(g, R * 0.62, R * 0.9);
        const pts = v === 0 ? [[-0.5, 0.6, -0.35, -0.6], [0.1, 0.65, 0.05, -1.1], [0.6, 0.6, 0.55, -0.4]] : v === 1 ? [[-0.3, 0.65, -0.3, -0.9], [0.4, 0.62, 0.5, -0.7]] : [[-0.6, 0.6, -0.6, -0.3], [-0.1, 0.65, -0.15, -1.0], [0.5, 0.62, 0.55, -0.75]];
        pts.forEach(function (p) { const w = R * 0.3; g.beginPath(); g.moveTo(p[0] * R - w, p[1] * R); g.lineTo(p[2] * R - w * 0.8, p[3] * R + w); g.lineTo(p[2] * R, p[3] * R); g.lineTo(p[2] * R + w * 0.8, p[3] * R + w); g.lineTo(p[0] * R + w, p[1] * R); g.closePath(); fs(g, '#9fdcff', '#4a94c8', 3); g.beginPath(); g.moveTo(p[2] * R, p[3] * R); g.lineTo(p[0] * R, p[1] * R); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.stroke(); });
      }
    }, 0);
  }

  // ---- 한꺼번에 만들기 ----
  Spr.build = function () {
    packing = false;
    SW.HEROES.forEach(function (h) {
      const R = [], L = [];
      for (let f = 0; f < 4; f++) { const s = mk(64, 76, function (g) { heroPaint(g, h.look, f); }, 6); R.push(s); L.push(flip(s)); }
      Spr.hero[h.id] = { r: R, l: L, w: white(R[0]) };
    });
    packing = true;
    SW.ENLIST.forEach(function (id) {
      const a = enemySprite(id, 0), b = enemySprite(id, 1);
      Spr.en[id] = [a, b, white(a)];
    });
    Spr.pStar = mk(26, 26, function (g) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 13); gr.addColorStop(0, 'rgba(255,240,150,.7)'); gr.addColorStop(1, 'rgba(255,240,150,0)'); ell(g, 0, 0, 13, 13, gr); star(g, 0, 0, 9, 4, 5); fs(g, '#ffe45c', '#e89a00', 1.6); });
    Spr.pTail = mk(28, 28, function (g) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 14); gr.addColorStop(0, 'rgba(150,230,255,.8)'); gr.addColorStop(1, 'rgba(150,230,255,0)'); ell(g, 0, 0, 14, 14, gr); star(g, 0, 0, 10, 4.5, 5); fs(g, '#d6f5ff', '#2f8fd0', 1.6); });
    Spr.pMeteor = mk(36, 36, function (g) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 18); gr.addColorStop(0, 'rgba(255,170,90,.85)'); gr.addColorStop(1, 'rgba(255,120,150,0)'); ell(g, 0, 0, 18, 18, gr); star(g, 0, 0, 12, 5.4, 5); fs(g, '#fff3b0', '#ff7a3d', 1.8); });
    Spr.pBall = mk(26, 26, function (g) { ballPaint(g, 11); });
    Spr.pOrb = mk(34, 34, function (g) { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 17); gr.addColorStop(0, 'rgba(120,230,255,.7)'); gr.addColorStop(1, 'rgba(120,230,255,0)'); ell(g, 0, 0, 17, 17, gr); ell(g, 0, 0, 10.5, 10.5, '#6fe3ff', '#1f8fc8', 2); ell(g, -3.5, -4, 3.4, 2.6, '#fff'); });
    Spr.pOrb2 = mk(34, 34, function (g) { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 17); gr.addColorStop(0, 'rgba(200,150,255,.75)'); gr.addColorStop(1, 'rgba(200,150,255,0)'); ell(g, 0, 0, 17, 17, gr); ell(g, 0, 0, 10.5, 10.5, '#c9a0ff', '#6a3fc8', 2); star(g, 0, 0, 6, 2.6, 4); fs(g, '#fff', null); });
    Spr.pBoom = mk(32, 32, function (g) { boomPaint(g, 13); });
    Spr.pBubble = mk(44, 44, function (g) { ell(g, 0, 0, 19, 19, 'rgba(170,225,255,.38)', 'rgba(255,255,255,.9)', 2); ell(g, 0, 0, 20.5, 20.5, null, 'rgba(90,170,230,.8)', 1.2); ell(g, -7, -8, 5, 3.2, 'rgba(255,255,255,.9)'); });
    Spr.pMine = mk(30, 34, function (g) { shadow(g, 10, 11); minePaint(g, 11); });
    Spr.eBullet = mk(22, 22, function (g) { ell(g, 0, 0, 10, 10, 'rgba(255,60,160,.28)'); ell(g, 0, 0, 6.5, 6.5, '#ff4fa3', '#7a1250', 2); ell(g, -1.5, -2, 2.4, 2, '#ffd9ec'); });
    Spr.patch = [];
    ['255,107,107', '255,179,71', '255,228,92', '111,220,122', '90,184,255', '179,136,255', '255,122,184', '255,214,102'].forEach(function (c) {
      Spr.patch.push(mk(52, 40, function (g) { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 24); gr.addColorStop(0, 'rgba(' + c + ',.85)'); gr.addColorStop(0.7, 'rgba(' + c + ',.55)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.scale(1, 0.72); ell(g, 0, 0, 24, 24, gr); }));
    });
    Spr.aura = mk(128, 128, function (g) { const gr = g.createRadialGradient(0, 0, 10, 0, 0, 62); gr.addColorStop(0, 'rgba(255,225,130,0)'); gr.addColorStop(0.7, 'rgba(255,215,110,.22)'); gr.addColorStop(0.94, 'rgba(255,200,80,.5)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); ell(g, 0, 0, 62, 62, gr); });
    Spr.gem = [
      mk(14, 16, function (g) { g.beginPath(); g.moveTo(0, -6); g.lineTo(5, 0); g.lineTo(0, 6); g.lineTo(-5, 0); g.closePath(); fs(g, '#6fd0ff', '#1f7fc8', 1.5); ell(g, -1.2, -1.8, 1.4, 1.4, '#fff'); }),
      mk(18, 20, function (g) { g.beginPath(); g.moveTo(0, -8); g.lineTo(6.5, 0); g.lineTo(0, 8); g.lineTo(-6.5, 0); g.closePath(); fs(g, '#7df09a', '#1f9a4a', 1.6); ell(g, -1.6, -2.4, 1.8, 1.8, '#fff'); }),
      mk(24, 24, function (g) { star(g, 0, 0, 10.5, 5.4, 5); fs(g, '#ff9ed0', '#d0408a', 1.8); ell(g, -2, -2.5, 2.2, 2, '#fff'); })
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
    SW.STAGES.forEach(function (st, i) { Spr.pat[i] = pattern(st, i); Spr.ob[i] = [obstacle(i, 0), obstacle(i, 1), obstacle(i, 2)]; });
    pack();
  };
})();
