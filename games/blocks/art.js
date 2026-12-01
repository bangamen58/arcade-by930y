// 블록 세상 — 블록과 물건 그림을 점으로 직접 그린다 (16×16 칸, 한 칸 2픽셀).
(function () {
  var BW = window.BW, B = BW.blocks, IT = BW.items;
  var S = 32, P = 2;
  var A = (BW.art = { S: S });

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w || S; c.height = h || S; return c; }
  function rnd(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var g, r;
  function px(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x * P, y * P, w * P, h * P); }
  function speck(base, cols, dens, y0, y1) {
    y0 = y0 || 0; y1 = y1 || 16;
    px(0, y0, 16, y1 - y0, base);
    for (var y = y0; y < y1; y++) for (var x = 0; x < 16; x++) if (r() < dens) px(x, y, 1, 1, cols[(r() * cols.length) | 0]);
  }
  function stone() { speck('#8b8f98', ['#7a7e87', '#9aa0a9', '#80848d'], 0.3); }
  function dirt() { speck('#8a5a3a', ['#7a4c30', '#9b6a46', '#6f4429'], 0.3); }
  function ore(col, col2) {
    stone();
    for (var i = 0; i < 6; i++) {
      var x = 1 + ((r() * 12) | 0), y = 1 + ((r() * 12) | 0);
      px(x, y, 2, 2, col); px(x + 1, y, 1, 1, col2);
    }
  }
  function bricks(base, line, hi) {
    px(0, 0, 16, 16, base);
    for (var y = 0; y < 16; y += 4) {
      px(0, y + 3, 16, 1, line);
      var off = (y / 4) % 2 ? 4 : 0;
      for (var x = off; x < 16; x += 8) px(x, y, 1, 3, line);
      px(off + 1, y, 3, 1, hi);
    }
  }
  function plank() {
    px(0, 0, 16, 16, '#c89858');
    for (var y = 3; y < 16; y += 4) px(0, y, 16, 1, '#a57a40');
    px(5, 0, 1, 3, '#a57a40'); px(11, 4, 1, 3, '#a57a40'); px(3, 8, 1, 3, '#a57a40'); px(9, 12, 1, 3, '#a57a40');
  }
  function metal(base, hi, lo) {
    px(0, 0, 16, 16, base); px(0, 0, 16, 1, hi); px(0, 0, 1, 16, hi); px(0, 15, 16, 1, lo); px(15, 0, 1, 16, lo);
    px(3, 3, 4, 1, hi); px(3, 4, 1, 3, hi); px(9, 11, 4, 1, lo); px(12, 8, 1, 3, lo);
  }
  function flower(col) {
    px(7, 9, 2, 7, '#3c9a3c'); px(5, 12, 2, 1, '#3c9a3c'); px(9, 11, 2, 1, '#3c9a3c');
    px(6, 4, 4, 4, col); px(5, 5, 6, 2, col); px(7, 3, 2, 6, col); px(7, 5, 2, 2, '#fff2a8');
  }
  function leaves(snowy) {
    speck('#3f9a3f', ['#2f8030', '#56b556', '#2a7029'], 0.4);
    if (snowy) { speck('#f4f8ff', ['#dfe8f5'], 0.2, 0, 4); for (var x = 0; x < 16; x++) if (r() < 0.5) px(x, 4, 1, 1, '#f4f8ff'); }
  }

  var draw = {
    grass: function () {
      dirt(); px(0, 0, 16, 4, '#4caf50');
      for (var x = 0; x < 16; x++) { if (r() < 0.5) px(x, 4, 1, 1, '#4caf50'); if (r() < 0.3) px(x, 1, 1, 1, '#6cc96c'); if (r() < 0.2) px(x, 2, 1, 1, '#3c9a3c'); }
    },
    dirt: dirt,
    stone: stone,
    sand: function () { speck('#e8d08a', ['#dcc070', '#f2dea0', '#d4b868'], 0.3); },
    water: function () { g.globalAlpha = 0.62; px(0, 0, 16, 16, '#3b82e0'); px(2, 5, 4, 1, '#7ab4f5'); px(9, 11, 5, 1, '#7ab4f5'); g.globalAlpha = 1; },
    trunk: function () {
      px(3, 0, 10, 16, '#7a5230'); px(3, 0, 2, 16, '#644225'); px(11, 0, 2, 16, '#8f6540');
      px(7, 2, 1, 4, '#644225'); px(8, 9, 1, 5, '#644225'); px(6, 12, 1, 2, '#644225');
    },
    leaves: function () { leaves(false); },
    snowleaf: function () { leaves(true); },
    snow: function () { speck('#f4f8ff', ['#dfe8f5', '#ffffff', '#e8effa'], 0.3); },
    ice: function () { g.globalAlpha = 0.85; px(0, 0, 16, 16, '#a8d8f0'); g.globalAlpha = 1; px(2, 3, 5, 1, '#e6f6ff'); px(3, 4, 1, 3, '#e6f6ff'); px(9, 10, 5, 1, '#c8e8fa'); px(0, 15, 16, 1, '#8cc4e2'); },
    cactus: function () {
      px(3, 0, 10, 16, '#3f9d4a'); px(3, 0, 2, 16, '#2f8039'); px(11, 0, 2, 16, '#57b862');
      for (var y = 1; y < 16; y += 4) { px(6, y, 1, 1, '#eaf7c0'); px(10, y + 2, 1, 1, '#eaf7c0'); }
    },
    ore_coal: function () { ore('#26262b', '#44444c'); },
    ore_iron: function () { ore('#d9a066', '#f0c898'); },
    ore_gold: function () { ore('#ffd23c', '#fff3a8'); },
    ore_gem: function () { ore('#52e0d0', '#d8fffa'); },
    bedrock: function () { speck('#3a3a44', ['#2a2a32', '#4c4c58', '#22222a'], 0.45); },
    log: function () {
      px(0, 0, 16, 16, '#8a5c34');
      for (var y = 2; y < 16; y += 3) px(0, y, 16, 1, '#6e4726');
      px(4, 0, 1, 2, '#6e4726'); px(10, 3, 1, 2, '#6e4726'); px(6, 9, 1, 2, '#6e4726'); px(13, 12, 1, 2, '#6e4726');
    },
    plank: plank,
    bench: function () {
      plank(); px(0, 0, 16, 3, '#8a5c34'); px(0, 3, 16, 1, '#5f3d20');
      px(2, 6, 5, 1, '#8b8f98'); px(4, 7, 1, 5, '#6e4726'); px(10, 6, 3, 3, '#8b8f98'); px(11, 9, 1, 4, '#6e4726');
    },
    furnace: function () {
      bricks('#7f838c', '#5d6068', '#989ca6');
      px(4, 7, 8, 7, '#2a2a30'); px(5, 10, 6, 4, '#ff7a1a'); px(6, 11, 4, 3, '#ffd23c'); px(7, 9, 2, 2, '#ff7a1a');
    },
    chest: function () {
      px(1, 3, 14, 12, '#a8742e'); px(1, 3, 14, 1, '#6e4a1a'); px(1, 14, 14, 1, '#6e4a1a'); px(1, 3, 1, 12, '#6e4a1a'); px(14, 3, 1, 12, '#6e4a1a');
      px(1, 7, 14, 1, '#6e4a1a'); px(7, 6, 2, 4, '#ffd23c'); px(3, 5, 3, 1, '#c8914a');
    },
    torch: function () { px(7, 8, 2, 8, '#8a5c34'); px(6, 4, 4, 4, '#ff9a1a'); px(7, 3, 2, 4, '#ffe14a'); px(7, 2, 1, 1, '#ff9a1a'); },
    door: function () {
      px(2, 0, 12, 16, '#b8813f'); px(2, 0, 1, 16, '#7a5226'); px(13, 0, 1, 16, '#7a5226');
      px(4, 2, 8, 5, '#9a6a30'); px(4, 9, 8, 5, '#9a6a30'); px(11, 7, 1, 2, '#ffd23c');
    },
    door_open: function () { px(0, 0, 3, 16, '#b8813f'); px(2, 0, 1, 16, '#7a5226'); px(1, 7, 1, 2, '#ffd23c'); },
    ladder: function () {
      px(2, 0, 2, 16, '#a57a40'); px(12, 0, 2, 16, '#a57a40');
      for (var y = 2; y < 16; y += 4) px(2, y, 12, 2, '#c89858');
    },
    glass: function () {
      g.globalAlpha = 0.28; px(0, 0, 16, 16, '#cfeeff'); g.globalAlpha = 1;
      px(0, 0, 16, 1, '#e8f8ff'); px(0, 15, 16, 1, '#a8cfe6'); px(0, 0, 1, 16, '#e8f8ff'); px(15, 0, 1, 16, '#a8cfe6');
      px(3, 3, 3, 1, '#ffffff'); px(3, 4, 1, 2, '#ffffff'); px(10, 11, 3, 1, '#ffffff');
    },
    bed: function () {
      px(0, 8, 16, 5, '#e2504a'); px(0, 8, 5, 5, '#fafafa'); px(0, 13, 16, 1, '#8a5c34'); px(0, 14, 2, 2, '#8a5c34'); px(14, 14, 2, 2, '#8a5c34');
      px(0, 6, 1, 8, '#8a5c34'); px(6, 9, 9, 1, '#f08080');
    },
    brick: function () { bricks('#9a9ea8', '#6c7078', '#b4b8c2'); },
    red_block: function () { bricks('#d9534a', '#9a332c', '#f08078'); },
    yellow_block: function () { bricks('#f2c230', '#b88a14', '#ffe070'); },
    blue_block: function () { bricks('#4a8fe0', '#2a5fa8', '#80b8f8'); },
    bush: function () {
      px(2, 6, 12, 10, '#3f9a3f'); px(4, 4, 8, 2, '#3f9a3f'); px(3, 8, 2, 2, '#56b556'); px(9, 5, 2, 2, '#56b556');
      px(4, 7, 2, 2, '#e23a4a'); px(10, 9, 2, 2, '#e23a4a'); px(7, 12, 2, 2, '#e23a4a'); px(11, 13, 1, 1, '#e23a4a');
    },
    bush_empty: function () { px(2, 6, 12, 10, '#3f9a3f'); px(4, 4, 8, 2, '#3f9a3f'); px(3, 8, 2, 2, '#56b556'); px(9, 5, 2, 2, '#56b556'); px(8, 11, 2, 2, '#2f8030'); },
    flower_r: function () { flower('#e8404a'); },
    flower_y: function () { flower('#ffc928'); },
    flower_b: function () { flower('#5a8cf0'); },
    sandstone: function () {
      speck('#d8b870', ['#cba95f', '#e2c684'], 0.25);
      px(0, 4, 16, 1, '#b8974e'); px(0, 10, 16, 1, '#b8974e'); px(0, 15, 16, 1, '#b8974e');
    },
    mushroom: function () {
      px(7, 10, 2, 6, '#f0e6d2'); px(4, 6, 8, 4, '#e2504a'); px(5, 5, 6, 1, '#e2504a'); px(6, 4, 4, 1, '#e2504a');
      px(5, 7, 1, 1, '#fff'); px(9, 6, 2, 1, '#fff'); px(7, 8, 1, 1, '#fff');
    },
    sapling: function () { px(7, 8, 2, 8, '#7a5230'); px(4, 5, 4, 3, '#56b556'); px(8, 3, 4, 4, '#3f9a3f'); px(9, 8, 3, 2, '#56b556'); },
    lamp: function () {
      px(0, 0, 16, 16, '#fff3b0'); px(0, 0, 16, 1, '#c89a28'); px(0, 15, 16, 1, '#c89a28'); px(0, 0, 1, 16, '#c89a28'); px(15, 0, 1, 16, '#c89a28');
      px(5, 5, 6, 6, '#ffffff'); px(6, 4, 4, 8, '#ffffff'); px(7, 7, 2, 2, '#7af0e0');
    },
    iron_block: function () { metal('#d4d8e0', '#f2f4f8', '#a4a8b2'); },
    gold_block: function () { metal('#ffd23c', '#fff3a8', '#d09a18'); },
    gem_block: function () { metal('#52e0d0', '#d8fffa', '#28a898'); }
  };

  // 블록 그림 한 줄 (번호 × 32픽셀)
  var atlas = (A.atlas = mk(S * B.length, S));
  var ag = atlas.getContext('2d');
  B.forEach(function (b) {
    if (!draw[b.key]) return;
    var c = mk(); g = c.getContext('2d'); r = rnd(b.id * 977 + 13);
    draw[b.key]();
    ag.drawImage(c, b.id * S, 0);
  });

  // 블록이 아닌 물건 그림
  function handle() { for (var i = 0; i < 9; i++) px(3 + i, 12 - i, 2, 2, '#8a5c34'); }
  var HEAD = { wood: ['#c89858', '#a57a40'], stone: ['#9aa0a9', '#70747c'], iron: ['#e4e8f0', '#a4a8b2'], gem: ['#52e0d0', '#28a898'] };
  function lump(c1, c2) { px(4, 6, 8, 6, c1); px(6, 4, 5, 9, c1); px(3, 8, 2, 3, c1); px(6, 6, 2, 2, c2); px(9, 9, 2, 2, c2); }
  function ingot(c1, c2, c3) { px(3, 7, 11, 5, c1); px(4, 6, 9, 1, c2); px(3, 11, 11, 1, c3); px(5, 8, 4, 1, c2); }
  function emo(ch, tint) {
    g.font = '24px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, 16, 18);
    if (tint) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.7; g.fillStyle = tint; g.fillRect(0, 0, S, S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  var idraw = {
    stick: function () { for (var i = 0; i < 10; i++) px(3 + i, 12 - i, 2, 2, '#a57a40'); },
    coal: function () { lump('#26262b', '#4c4c56'); },
    raw_iron: function () { lump('#b08868', '#f0c898'); },
    raw_gold: function () { lump('#c8a040', '#fff3a8'); },
    iron: function () { ingot('#d4d8e0', '#f6f8fc', '#9499a4'); },
    gold: function () { ingot('#ffd23c', '#fff3a8', '#c8901a'); },
    gem: function () { px(5, 4, 6, 2, '#d8fffa'); px(3, 6, 10, 3, '#52e0d0'); px(4, 9, 8, 2, '#3cc8b8'); px(6, 11, 4, 2, '#28a898'); px(7, 13, 2, 1, '#28a898'); px(5, 6, 2, 2, '#ffffff'); },
    apple: function () { emo('🍎'); },
    berry: function () { emo('🍒'); },
    jelly: function () { emo('🍮'); },
    baked_apple: function () { emo('🥧'); },
    baked_mushroom: function () { emo('🍢'); },
    gold_apple: function () { emo('🍎', '#ffd23c'); },
    hammer: function () { emo('🔨'); }
  };
  function tool(kind, t) {
    return function () {
      var c = HEAD[t]; handle();
      if (kind === 'pick') {
        [[5, 3], [6, 2], [7, 2], [8, 2], [9, 2], [10, 3], [11, 4], [12, 5], [13, 6], [13, 7], [13, 8], [12, 9]].forEach(function (p) { px(p[0], p[1], 2, 2, c[0]); });
        px(7, 2, 3, 1, c[1]); px(13, 6, 1, 3, c[1]);
      } else if (kind === 'axe') {
        px(8, 2, 5, 6, c[0]); px(7, 3, 1, 4, c[0]); px(12, 3, 2, 5, c[0]); px(8, 2, 5, 1, c[1]); px(13, 4, 1, 4, c[1]);
      } else {
        px(9, 2, 5, 5, c[0]); px(10, 1, 3, 1, c[0]); px(13, 3, 1, 3, c[1]); px(9, 6, 5, 1, c[1]);
      }
    };
  }
  ['wood', 'stone', 'iron'].forEach(function (t) { ['pick', 'axe', 'shovel'].forEach(function (k) { idraw[k + '_' + t] = tool(k, t); }); });
  idraw.pick_gem = tool('pick', 'gem');

  var imgs = {}, urls = {};
  A.img = function (key) {
    if (imgs[key]) return imgs[key];
    var c = mk(); g = c.getContext('2d'); r = rnd(7);
    var it = IT[key];
    if (it && it.block !== undefined) g.drawImage(atlas, it.block * S, 0, S, S, 0, 0, S, S);
    else if (idraw[key]) idraw[key]();
    return (imgs[key] = c);
  };
  A.url = function (key) { return urls[key] || (urls[key] = A.img(key).toDataURL()); };
})();
