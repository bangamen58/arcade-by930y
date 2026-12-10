// 꼬마 왕국 — 컴퓨터 마을 만들기(습격 상대·이야기 판)와 컴퓨터 습격대 짜기.
(function () {
  var V = window.V, N = V.N;

  V.STORY_NAMES = ['첫걸음 풀밭', '돌멩이 언덕', '도토리 마을', '졸졸 시냇가', '호박 밭 마을', '울타리 골목', '폭죽 고개', '쌍둥이 탑 마을', '안개 숲 요새',
    '종소리 마을', '함정 골짜기', '번개 언덕 성', '물보라 광장', '다섯 탑 마을', '분수 요새', '높은 담 마을', '구름 다리 성', '천둥 요새',
    '별빛 미로', '쇠문 요새', '폭풍 언덕 성', '황금 창고 마을', '무지개 성벽', '꼬마 대왕의 성'];

  // L: 성 레벨, o: { seed, dm 지키는 건물 양(0~1.2), lvf 건물 레벨 정도, tiny 아주 작은 마을 }
  V.genBase = function (L, o) {
    o = o || {};
    var rnd = V.rng(o.seed || 1), occ = new Uint8Array(N * N), out = [];
    var dm = o.dm === undefined ? 1 : o.dm, lvf = o.lvf || 0.85;
    function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
    function free(x, y, w, m) {
      m = m || 0;
      if (x < V.B0 || y < V.B0 || x + w > V.B1 || y + w > V.B1) return false;
      for (var yy = y - m; yy < y + w + m; yy++) for (var xx = x - m; xx < x + w + m; xx++) {
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
        if (occ[yy * N + xx]) return false;
      }
      return true;
    }
    function lvOf(t) {
      var mx = Math.min(L, V.BLD[t].maxLv || V.MAXHQ);
      return Math.max(1, Math.min(mx, Math.round(L * lvf - rnd() * 1.1 + 0.3)));
    }
    function put(t, x, y, lv) {
      var w = V.BLD[t].w;
      for (var yy = y; yy < y + w; yy++) for (var xx = x; xx < x + w; xx++) occ[yy * N + xx] = 1;
      out.push({ t: t, lv: lv || lvOf(t), x: x, y: y });
    }
    var hx = 11 + ri(-2, 2), hy = 11 + ri(-2, 2);
    put('hq', hx, hy, Math.max(1, Math.min(L, Math.round(L * Math.min(1, lvf + 0.15)))));
    var cx = hx + 1.5, cy = hy + 1.5;

    // 울타리 고리
    var W = Math.round(V.BLD.wall.cnt[L - 1] * (o.wm === undefined ? 1 : o.wm)), a = W >= 40 ? 4 : W >= 32 ? 3 : W >= 24 ? 2 : 0, ring = [], used = 0;
    if (a) {
      var x0 = hx - a, y0 = hy - a, x1 = hx + 2 + a, y1 = hy + 2 + a, gaps = o.gaps || 0, gapAt = [];
      for (var gi = 0; gi < gaps; gi++) gapAt.push(ri(0, (x1 - x0) * 4 - 1));
      var idx = 0;
      for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) {
        if (x !== x0 && x !== x1 && y !== y0 && y !== y1) continue;
        idx++;
        var skip = false;
        gapAt.forEach(function (g) { if (idx === g || idx === g + 1) skip = true; });
        if (skip) continue;
        ring.push([x, y]);
      }
      ring.forEach(function (p) { occ[p[1] * N + p[0]] = 1; });
      used = ring.length;
    }
    function spot(w, rmin, rmax, m, inside) {
      for (var tr = 0; tr < 90; tr++) {
        var th = rnd() * 6.283, r = rmin + rnd() * (rmax - rmin);
        var x = Math.round(cx + Math.cos(th) * r - w / 2), y = Math.round(cy + Math.sin(th) * r - w / 2);
        if (inside && (x <= hx - a || y <= hy - a || x + w > hx + 2 + a || y + w > hy + 2 + a)) continue;
        if (free(x, y, w, tr < 50 ? m : 0)) return [x, y];
      }
      return null;
    }
    // 지키는 건물: 고리 안쪽부터
    var defs = [];
    ['bell', 'fount', 'cannon', 'rocket', 'tower'].forEach(function (t) {
      var n = Math.round(V.BLD[t].cnt[L - 1] * dm);
      if (t === 'tower' && dm > 0 && n < 1) n = 1;
      for (var i = 0; i < n; i++) defs.push(t);
    });
    defs.forEach(function (t) {
      var p = a ? spot(2, 2.2, a + 0.6, 0, true) : null;
      if (!p) p = spot(2, a + 2.2, a + 5.5, 0) || spot(2, 2.5, 9, 0);
      if (p) put(t, p[0], p[1]);
    });
    // 나머지 건물은 바깥에 둘러서
    var others = [];
    function addN(t, n) { for (var i = 0; i < n; i++) others.push(t); }
    if (o.tiny) { addN('farm', 1); addN('well', 1); addN('fstore', 1); }
    else {
      ['farm', 'well', 'fstore', 'dstore', 'camp'].forEach(function (t) { addN(t, V.BLD[t].cnt[L - 1]); });
      addN('barracks', 1); addN('hut', 2); if (L >= 3) addN('lab', 1);
    }
    others.forEach(function (t) {
      var w = V.BLD[t].w, p = spot(w, a + 2.5, a + 5.5, 1) || spot(w, 3, 10, 0);
      if (p) put(t, p[0], p[1]);
    });
    // 남은 울타리: 바깥 건물 앞에 짧은 줄
    var left = W - used, guard = 0;
    while (left >= 3 && guard++ < 40) {
      var len = Math.min(left, ri(3, 6)), th = rnd() * 6.283, r = a + ri(3, 7);
      var sx = Math.round(cx + Math.cos(th) * r), sy = Math.round(cy + Math.sin(th) * r), hor = Math.abs(Math.sin(th)) > 0.7, ok = true, k;
      for (k = 0; k < len; k++) if (!free(hor ? sx + k : sx, hor ? sy : sy + k, 1)) ok = false;
      if (!ok) continue;
      for (k = 0; k < len; k++) { var wx = hor ? sx + k : sx, wy = hor ? sy : sy + k; ring.push([wx, wy]); occ[wy * N + wx] = 1; }
      left -= len;
    }
    var wlv = Math.max(1, Math.min(6, Math.round(L * lvf - 0.5)));
    ring.forEach(function (p) { out.push({ t: 'wall', lv: wlv, x: p[0], y: p[1] }); });
    // 함정
    ['bomb', 'spring'].forEach(function (t) {
      var n = o.noTrap ? 0 : Math.round(V.BLD[t].cnt[L - 1] * dm);
      for (var i = 0; i < n; i++) { var p = spot(1, 2, a + 6, 0); if (p) put(t, p[0], p[1], Math.max(1, Math.min(V.BLD[t].maxLv, L - 1))); }
    });
    // 꾸미기 조금
    var DECO = { meadow: ['tree', 'flower', 'tree', 'pinw'], blossom: ['tree', 'flower', 'flower', 'pinw'], autumn: ['tree', 'tree', 'mushH', 'flower'], desert: ['tree', 'tree', 'flower', 'pinw'], snow: ['tree', 'snowman', 'tree', 'snowman'] }[o.theme || 'meadow'] || ['tree', 'flower'];
    for (var di = 0; di < 5; di++) { var q = spot(1, 5, 11, 0); if (q) put(DECO[Math.floor(rnd() * DECO.length)], q[0], q[1], 1); }
    var lootBase = (o.loot || 1) * 170 * Math.pow(L, 1.7);
    var th = o.theme || 'meadow';
    return { layout: out, L: L, theme: o.theme || 'meadow', loot: { fruit: Math.round(lootBase * (0.8 + rnd() * 0.5)), dew: Math.round(lootBase * (0.8 + rnd() * 0.5)) } };
  };

  V.STORY_N = 24;
  V.STORY_THEME = ['meadow', 'blossom', 'autumn', 'meadow', 'desert', 'snow', 'autumn', 'snow']; // 성 레벨(1~8)마다 이야기 판의 땅
  V.storyBase = function (i) {
    var L = 1 + Math.floor(i / 3), j = i % 3;
    var o = { theme: V.STORY_THEME[L - 1], seed: 5000 + i * 37, dm: (i < 6 ? [0.5, 0.6, 1.0] : [0.72, 0.9, 1.1])[j], lvf: (i < 6 ? [0.7, 0.85, 1.0] : [0.82, 0.92, 1.0])[j], gaps: j === 0 ? 2 : j === 1 ? 1 : 0, loot: 1.2 + j * 0.3 };
    if (i === 0) { o.dm = 0; o.tiny = true; o.noTrap = true; }
    if (i === 1) { o.dm = 1; o.tiny = true; o.noTrap = true; }
    if (i === 2) { o.dm = 1; o.noTrap = true; }
    var base = V.genBase(L, o);
    base.name = V.STORY_NAMES[i]; base.story = i; base.buff = 1 + Math.max(0, i - 4) * 0.055;
    return base;
  };
  V.storyReward = function (i) { var L = 1 + Math.floor(i / 3); return { fruit: Math.round(120 * Math.pow(L, 1.6) / 10) * 10, dew: Math.round(120 * Math.pow(L, 1.6) / 10) * 10 }; };

  // 습격 상대 (내 성 레벨·트로피에 맞춤)
  V.raidBase = function (hq, tro, seed) {
    var rnd = V.rng(seed), L = Math.max(1, Math.min(V.MAXHQ, hq + (rnd() < 0.25 ? -1 : rnd() < 0.8 ? 0 : 1)));
    var k = Math.min(1, tro / 600), th = V.THEME_IDS[Math.floor(V.rng(seed + 777)() * V.THEME_IDS.length)];
    var base = V.genBase(L, { theme: th, seed: seed + 11, dm: 0.55 + k * 0.55 + (rnd() - 0.5) * 0.15, lvf: 0.65 + k * 0.35, gaps: rnd() < 0.5 - k * 0.4 ? 2 : rnd() < 0.5 ? 1 : 0, loot: 1 + rnd() * 0.4 });
    var names = { meadow: ['도토리', '조약돌', '민들레', '보리', '감자', '옹달샘', '뭉게', '새싹'], blossom: ['벚꽃', '꽃잎', '나비', '봄비', '분홍', '솜사탕'], autumn: ['단풍', '솔방울', '밤송이', '호박', '은행잎', '다람쥐'], desert: ['모래', '선인장', '야자', '낙타', '햇살', '오아시스'], snow: ['눈송이', '고드름', '얼음', '털모자', '눈사람', '썰매'] }[th], ends = ['마을', '왕국', '성', '골짜기'];
    base.name = names[Math.floor(rnd() * names.length)] + ' ' + ends[Math.floor(rnd() * ends.length)];
    base.tro = Math.max(0, Math.round(tro + (rnd() - 0.5) * 40));
    base.buff = 1 + Math.min(1, tro / 1500) * 0.6;
    return base;
  };

  V.raiderHousing = function (L, tro) { return Math.round(V.BLD.camp.cnt[L - 1] * V.campCapOf(L) * (0.6 + Math.min(0.5, tro / 1000))); };
  // 컴퓨터 습격대. housing 만큼 채운다.
  V.genArmy = function (L, housing, seed) {
    var rnd = V.rng(seed), bl = Math.min(7, L), lv = Math.max(1, L - 2), army = {}, left = housing;
    var can = V.TROOP_IDS.filter(function (t) { return V.TROOP[t].unlock <= bl && t !== 'heal'; });
    function add(t, n) { n = Math.min(n, Math.floor(left / V.TROOP[t].house)); if (n > 0) { army[t] = (army[t] || 0) + n; left -= n * V.TROOP[t].house; } }
    if (can.indexOf('bear') >= 0 && housing >= 60 && rnd() < 0.6) add('bear', 1);
    if (can.indexOf('rock') >= 0) add('rock', Math.round(housing * 0.3 / 5));
    if (can.indexOf('boom') >= 0) add('boom', ri2(1, 3));
    if (can.indexOf('cloud') >= 0 && rnd() < 0.5) add('cloud', ri2(1, 3));
    if (can.indexOf('wiz') >= 0) add('wiz', ri2(1, 3));
    if (can.indexOf('thief') >= 0) add('thief', ri2(2, 5));
    add('sling', Math.floor(left * 0.45));
    add('pea', left);
    function ri2(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
    return V.TROOP_IDS.filter(function (t) { return army[t]; }).map(function (t) { return { t: t, n: army[t], lv: lv }; });
  };
})();
