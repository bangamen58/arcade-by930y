// 블록 세상 — 씨앗값으로 세계를 만들고, 바뀐 칸만 저장한다.
(function () {
  var BW = window.BW, B = BW.blocks, ID = BW.ID;
  var W = 320, H = 96, SEA = 40;

  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function h2(x, y, s) {
    var n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function sm(t) { return t * t * (3 - 2 * t); }
  function n2(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    var a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y, s) { return n2(x, y, s) * 0.5 + n2(x * 2, y * 2, s + 7) * 0.3 + n2(x * 4, y * 4, s + 13) * 0.2; }

  // 나무 한 그루. put(x, y, 번호) 는 빈 곳일 때만 놓는다.
  function tree(x, gy, snowy, hgt, put) {
    var top = gy - hgt, i, dx;
    for (i = 1; i <= hgt; i++) put(x, gy - i, ID.trunk, true);
    if (snowy) {
      var half = [0, 1, 1, 2, 2];
      for (i = 0; i < 5; i++) for (dx = -half[i]; dx <= half[i]; dx++) put(x + dx, top - 1 + i, ID.snowleaf);
    } else {
      var rows = [1, 2, 2, 1];
      for (i = 0; i < 4; i++) for (dx = -rows[i]; dx <= rows[i]; dx++) put(x + dx, top - 2 + i, ID.leaves);
    }
  }

  // 생태: 0 숲, 1 사막, 2 눈
  function generate(seed) {
    var r = rng(seed), t = new Uint8Array(W * H), surf = new Int16Array(W), biome = new Uint8Array(W);
    var x, y, i;

    // 1) 지역 나누기 — 가운데는 숲, 사막과 눈 지역이 꼭 하나씩은 있다
    var segs = [], sx = 0, last = -1;
    while (sx < W) {
      var w = 36 + ((r() * 30) | 0), b;
      do { b = (r() * 3) | 0; } while (b === last);
      if (W - sx - w < 30) w = W - sx;
      segs.push({ x: sx, w: w, b: b }); last = b; sx += w;
    }
    var mid = 0;
    segs.forEach(function (s, k) { if (s.x <= W / 2 && W / 2 < s.x + s.w) mid = k; });
    segs[mid].b = 0;
    function has(b) { return segs.some(function (s) { return s.b === b; }); }
    if (!has(1)) segs[mid > 0 ? 0 : segs.length - 1].b = 1;
    if (!has(2)) segs[mid < segs.length - 1 ? segs.length - 1 : 0].b = 2;
    segs.forEach(function (s) { for (var k = s.x; k < s.x + s.w; k++) biome[k] = s.b; });

    // 2) 땅 높낮이
    var AMP = [9, 4, 13], amp = new Float32Array(W);
    for (x = 0; x < W; x++) {
      var sum = 0, cnt = 0;
      for (i = -8; i <= 8; i++) { var xx = x + i; if (xx >= 0 && xx < W) { sum += AMP[biome[xx]]; cnt++; } }
      amp[x] = sum / cnt;
    }
    for (x = 0; x < W; x++) {
      var hh = 36 + (fbm(x * 0.03, 0.5, seed) - 0.5) * 2.4 * amp[x] + (n2(x * 0.11, 9.5, seed + 3) - 0.5) * 3;
      surf[x] = Math.max(14, Math.min(52, Math.round(hh)));
    }

    // 3) 땅 채우기
    for (x = 0; x < W; x++) {
      var h = surf[x], bi = biome[x], under = h > SEA, deep = 3 + ((h2(x, 1, seed) * 3) | 0);
      for (y = SEA; y < h; y++) t[y * W + x] = (bi === 2 && y === SEA) ? ID.ice : ID.water;
      for (y = h; y < H; y++) {
        var d = y - h, id = ID.stone;
        if (bi === 1) { if (d < deep + 2) id = ID.sand; else if (d < deep + 6) id = ID.sandstone; }
        else if (bi === 2) { if (d === 0) id = under ? ID.dirt : ID.snow; else if (d <= deep) id = ID.dirt; }
        else { if (d === 0) id = (under || h >= SEA - 1) ? ID.sand : ID.grass; else if (d <= deep) id = ID.dirt; }
        t[y * W + x] = id;
      }
    }

    // 4) 동굴
    for (x = 1; x < W - 1; x++) {
      var open = n2(x * 0.06, 3.3, seed + 21) > 0.72 ? 1 : 5;   // 가끔 땅 위로 뚫린 입구
      if (surf[x] > SEA) open = 6;
      for (y = surf[x] + open; y < H - 3; y++) {
        var a = fbm(x * 0.055, y * 0.075, seed + 31), c = fbm(x * 0.03, y * 0.045, seed + 47);
        var wide = 0.024 + Math.min(0.016, (y - surf[x]) * 0.0005);
        if (Math.abs(a - 0.5) < wide || c > 0.69) t[y * W + x] = 0;
      }
    }

    // 5) 광물 — 깊을수록 귀한 것
    function ores(id, tries, dmin, size) {
      for (var k = 0; k < tries; k++) {
        var ox = 2 + ((r() * (W - 4)) | 0), y0 = surf[ox] + dmin, oy = y0 + ((r() * (H - 4 - y0)) | 0), n = size + ((r() * size) | 0);
        if (y0 >= H - 4) continue;
        for (var j = 0; j < n; j++) {
          if (ox > 0 && ox < W - 1 && oy > 0 && oy < H - 3 && t[oy * W + ox] === ID.stone) t[oy * W + ox] = id;
          if (r() < 0.5) ox += r() < 0.5 ? -1 : 1; else oy += r() < 0.5 ? -1 : 1;
        }
      }
    }
    ores(ID.ore_coal, 230, 3, 4);
    ores(ID.ore_iron, 150, 12, 3);
    ores(ID.ore_gold, 80, 26, 3);
    ores(ID.ore_gem, 60, 38, 2);

    // 6) 바닥돌
    for (x = 0; x < W; x++) {
      t[(H - 1) * W + x] = ID.bedrock; t[(H - 2) * W + x] = ID.bedrock;
      if (r() < 0.5) t[(H - 3) * W + x] = ID.bedrock;
    }

    // 7) 나무·풀·버섯
    function put(px, py, id, force) {
      if (px < 0 || px >= W || py < 0 || py >= H) return;
      var cur = t[py * W + px];
      if (cur === 0 || (force && !B[cur].solid)) t[py * W + px] = id;
    }
    var gap = 0;
    for (x = 3; x < W - 3; x++) {
      var gy = surf[x], top = t[gy * W + x], bi2 = biome[x], q = r();
      gap--;
      if (gy >= SEA || t[(gy - 1) * W + x] !== 0) continue;
      if (top === ID.grass) {
        if (q < 0.13 && gap <= 0) { tree(x, gy, false, 4 + ((r() * 3) | 0), put); gap = 4; }
        else if (q < 0.19) put(x, gy - 1, ID.bush);
        else if (q < 0.30) put(x, gy - 1, [ID.flower_r, ID.flower_y, ID.flower_b][(r() * 3) | 0]);
      } else if (top === ID.snow) {
        if (q < 0.10 && gap <= 0) { tree(x, gy, true, 5 + ((r() * 3) | 0), put); gap = 4; }
        else if (q < 0.13) put(x, gy - 1, ID.bush);
        else if (q < 0.16) put(x, gy - 1, ID.flower_b);
      } else if (top === ID.sand && bi2 === 1) {
        if (q < 0.06) { var ch = 2 + ((r() * 2) | 0); for (i = 1; i <= ch; i++) put(x, gy - i, ID.cactus); }
        else if (q < 0.08) put(x, gy - 1, ID.flower_y);
      }
    }
    for (x = 1; x < W - 1; x++) for (y = surf[x] + 6; y < H - 3; y++) {
      if (t[y * W + x] === 0 && t[(y + 1) * W + x] === ID.stone && r() < 0.035) t[y * W + x] = ID.mushroom;
    }

    // 8) 시작 자리 — 가운데에서 가장 가까운 마른 숲 땅
    var spx = W >> 1;
    for (i = 0; i < W / 2; i++) {
      var cand = [(W >> 1) + i, (W >> 1) - i], ok = false;
      for (var c2 = 0; c2 < 2; c2++) {
        var cx = cand[c2];
        if (cx > 4 && cx < W - 4 && biome[cx] === 0 && surf[cx] < SEA && t[surf[cx] * W + cx] === ID.grass) { spx = cx; ok = true; break; }
      }
      if (ok) break;
    }
    return { t: t, surf: surf, biome: biome, spawn: [spx + 0.5, surf[spx] - 0.01] };
  }

  var world = (BW.world = {
    W: W, H: H, SEA: SEA, t: null, base: null, surf: null, biome: null, top: new Int16Array(W),
    changed: {}, chests: {}, lightDirty: true, dirty: false,
    get: function (x, y) {
      if (x < 0 || x >= W || y >= H) return ID.bedrock;
      if (y < 0) return 0;
      return this.t[y * W + x];
    },
    set: function (x, y, id) {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      var i = y * W + x;
      if (this.t[i] === id) return;
      this.t[i] = id;
      if (this.base[i] === id) delete this.changed[i]; else this.changed[i] = 1;
      this.calcTop(x);
      this.lightDirty = true; this.dirty = true;
    },
    calcTop: function (x) {
      var y = 0;
      while (y < H && !B[this.t[y * W + x]].opaque) y++;
      this.top[x] = y;
    },
    // 씨앗값으로 다시 만들고, 저장해 둔 바뀐 칸을 덮어쓴다
    load: function (seed, diffs) {
      var g = generate(seed);
      this.t = g.t; this.base = new Uint8Array(g.t); this.surf = g.surf; this.biome = g.biome;
      this.spawn = g.spawn; this.changed = {}; this.chests = {};
      if (diffs) for (var i = 0; i + 1 < diffs.length; i += 2) {
        var k = diffs[i], id = diffs[i + 1];
        if (k >= 0 && k < W * H && B[id]) { this.t[k] = id; this.changed[k] = 1; }
      }
      for (var x = 0; x < W; x++) this.calcTop(x);
      this.lightDirty = true; this.dirty = false;
    },
    diffs: function () {
      var out = [];
      for (var k in this.changed) { k = +k; if (this.t[k] !== this.base[k]) out.push(k, this.t[k]); }
      return out;
    },
    tree: tree,
    generate: generate
  });

  // 저장 칸 3개
  var PRE = 'mini-arcade:blocks:';
  BW.store = {
    meta: function () {
      try { var m = JSON.parse(localStorage.getItem(PRE + 'slots')); if (m && m.length === 3) return m; } catch (e) {}
      return [null, null, null];
    },
    setMeta: function (m) { try { localStorage.setItem(PRE + 'slots', JSON.stringify(m)); } catch (e) {} },
    load: function (i) { try { return JSON.parse(localStorage.getItem(PRE + 'w' + i)); } catch (e) { return null; } },
    save: function (i, data) {
      try { localStorage.setItem(PRE + 'w' + i, JSON.stringify(data)); return true; } catch (e) { return false; }
    },
    del: function (i) {
      try { localStorage.removeItem(PRE + 'w' + i); } catch (e) {}
      var m = this.meta(); m[i] = null; this.setMeta(m);
    }
  };
})();
