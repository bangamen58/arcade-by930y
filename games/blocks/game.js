// 블록 세상 — 놀이 본체: 주인공, 캐기·놓기, 가방, 몹, 낮과 밤, 저장.
(function () {
  var BW = window.BW, B = BW.blocks, ID = BW.ID, IT = BW.items, world = BW.world, R = BW.render, UI = BW.ui;
  var DAY = 420, PW = 0.6, PH = 1.8, GRAV = 32, JUMP = 10, SLOTS = 32;

  var G = (BW.game = {
    on: false, paused: false, mode: 'adv', free: false, fly: false, slot: -1, seed: 0,
    inv: [], sel: 0, digMode: 'dig', time: 0, phase: 0, dayF: 1,
    p: { x: 0, y: 0, vx: 0, vy: 0, kb: 0, face: 1, walk: 0, moving: false, ground: false, hitX: false, hp: 10, hun: 10, inv: 0, fallTop: 0 },
    mobs: [], parts: [], mine: { x: 0, y: 0, p: 0 }, aim: null, keys: {},
    ptr: { down: false, x: 0, y: 0, btn: 0, t0: 0, sx: 0, sy: 0, last: '', used: false }, hover: { on: false, x: 0, y: 0 },
    stats: null, quest: 0, bed: null, invDirty: true, hudDirty: true
  });
  var p = G.p;

  // ── 소리 ───────────────────────────────────────────
  var ac = null;
  function unlock() {
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {}
  }
  function snd(f, d, type, vol) {
    if (!ac || ac.state !== 'running') return;
    try {
      var o = ac.createOscillator(), v = ac.createGain();
      o.type = type || 'square'; o.frequency.value = f;
      v.gain.setValueAtTime(vol || 0.05, ac.currentTime);
      v.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
      o.connect(v); v.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  function tune(notes) { notes.forEach(function (f, i) { setTimeout(function () { snd(f, 0.14, 'triangle', 0.08); }, i * 90); }); }
  G.snd = snd; G.tune = tune; G.unlock = unlock;

  // ── 가방 ───────────────────────────────────────────
  G.count = function (k) {
    if (G.free) return 999;
    var n = 0;
    for (var i = 0; i < SLOTS; i++) if (G.inv[i] && G.inv[i].k === k) n += G.inv[i].n;
    return n;
  };
  G.canAdd = function (k, n) {
    if (G.free) return true;
    var st = IT[k].stack, room = 0;
    for (var i = 0; i < SLOTS; i++) { var s = G.inv[i]; if (!s) room += st; else if (s.k === k) room += st - s.n; }
    return room >= n;
  };
  // src 가 있으면 '얻은 것' 통계에 넣는다 (캐기·만들기·따기)
  G.add = function (k, n, src) {
    if (G.free) return 0;
    var st = IT[k].stack, i, s, m;
    if (src) { G.stats.got[k] = (G.stats.got[k] || 0) + n; G.popKey = k; }
    for (i = 0; i < SLOTS && n > 0; i++) { s = G.inv[i]; if (s && s.k === k && s.n < st) { m = Math.min(n, st - s.n); s.n += m; n -= m; } }
    for (i = 0; i < SLOTS && n > 0; i++) { if (!G.inv[i]) { m = Math.min(n, st); G.inv[i] = { k: k, n: m }; n -= m; } }
    G.invDirty = true;
    if (src) G.checkQuest();
    return n;
  };
  G.take = function (k, n) {
    if (G.free) return;
    for (var i = SLOTS - 1; i >= 0 && n > 0; i--) {
      var s = G.inv[i];
      if (s && s.k === k) { var m = Math.min(n, s.n); s.n -= m; n -= m; if (!s.n) G.inv[i] = null; }
    }
    G.invDirty = true;
  };
  function takeSel() {
    if (G.free) return;
    var s = G.inv[G.sel];
    if (s) { s.n--; if (!s.n) G.inv[G.sel] = null; G.invDirty = true; }
  }

  // ── 할 일 ──────────────────────────────────────────
  G.questCount = function (q) { return (G.stats[q.k[0]] || {})[q.k[1]] || 0; };
  G.checkQuest = function () {
    if (G.free || !G.on) return;
    var Q = BW.quests, done = 0;
    while (G.quest < Q.length && G.questCount(Q[G.quest]) >= Q[G.quest].n) {
      UI.celebrate(Q[G.quest].t); G.quest++; done++; R.confetti(p.x, p.y - 1.4); R.shake(0.6);
    }
    if (done) { tune([523, 659, 784, 1047]); if (G.quest >= Q.length) UI.toast('🏆 할 일을 모두 해냈어요! 이제 마음껏 지어 봐요.', 4000); }
    UI.quest();
  };
  function stat(group, k, n) { G.stats[group][k] = (G.stats[group][k] || 0) + (n || 1); G.checkQuest(); }

  // ── 부딪힘 ─────────────────────────────────────────
  function solid(x, y) { return B[world.get(x, y)].solid; }
  function hits(x, y, w, h) {
    var x0 = Math.floor(x - w / 2), x1 = Math.floor(x + w / 2 - 1e-6), y0 = Math.floor(y - h), y1 = Math.floor(y - 1e-6);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (solid(tx, ty)) return true;
    return false;
  }
  function moveEnt(e, dx, dy, w, h) {
    var n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.4) || 1, sx = dx / n, sy = dy / n;
    e.hitX = false; e.ground = false;
    for (var i = 0; i < n; i++) {
      if (sx) {
        e.x += sx;
        if (hits(e.x, e.y, w, h)) {
          e.x = sx > 0 ? Math.floor(e.x + w / 2) - w / 2 - 0.001 : Math.floor(e.x - w / 2) + 1 + w / 2 + 0.001;
          e.vx = 0; e.hitX = true; sx = 0;
        }
      }
      if (sy) {
        e.y += sy;
        if (hits(e.x, e.y, w, h)) {
          if (sy > 0) { e.y = Math.floor(e.y) - 0.001; e.ground = true; } else e.y = Math.floor(e.y - h) + 1 + h + 0.001;
          e.vy = 0; sy = 0;
        }
      }
    }
  }
  function overlapsPlayer(x, y) { return x + 1 > p.x - PW / 2 && x < p.x + PW / 2 && y + 1 > p.y - PH && y < p.y; }

  // ── 효과 ───────────────────────────────────────────
  // col 은 색 하나 또는 색 묶음(블록 그림에서 뽑은 색). 부스러기는 200개까지만.
  function bits(x, y, col, n) {
    for (var i = 0; i < (n || 8) && G.parts.length < 200; i++) {
      var c = typeof col === 'string' ? col : col[(Math.random() * col.length) | 0], life = 0.45 + Math.random() * 0.25;
      G.parts.push({ x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 5, vy: -2 - Math.random() * 4, life: life, max: life, col: c, s: 3 + Math.random() * 5 });
    }
  }
  function pal(key) { return BW.art.pal(key); }
  function floatText(x, y, txt, col) { G.parts.push({ x: x, y: y, vx: 0, vy: -1.6, life: 1, max: 1, txt: txt, col: col }); }
  G.floatText = floatText;

  // ── 캐기 ───────────────────────────────────────────
  function canDig(id) { var b = B[id]; return id && !b.liquid && b.key !== 'bedrock'; }
  // 걸리는 초. 맞는 곡괭이가 없어 못 캐면 -1
  function digTime(b) {
    if (G.free) return 0.12;
    var s = G.inv[G.sel], it = s && IT[s.k], tier = it && it.tool === b.tool ? it.tier : 0;
    if (b.tier && tier < b.tier) return -1;
    return b.hard / BW.SPEED[tier];
  }
  var LEAF = { leaves: 'apple', snowleaf: 'stick', blossom: 'flower_p', maple: 'apple', palm_leaf: 'stick' };
  var TRUNK = {}; [ID.trunk, ID.palm, ID.mush_stem].forEach(function (i) { TRUNK[i] = 1; });
  var CROWN = {}; [ID.leaves, ID.snowleaf, ID.blossom, ID.maple, ID.palm_leaf, ID.mush_cap, ID.mush_cap_b].forEach(function (i) { CROWN[i] = 1; });
  function dropsOf(b) {
    var q = Math.random();
    if (LEAF[b.key]) {
      if (q < 0.12) return LEAF[b.key];
      if (q < 0.19) return 'sapling';
      if (q < 0.27) return 'stick';
      if (q < 0.5) return b.key === 'snowleaf' ? 'leaves' : b.key;
      return null;
    }
    return b.drop !== undefined ? b.drop : b.key;
  }
  function give(k, x, y) {
    if (!k || G.free) return;
    var left = G.add(k, 1, true);
    if (left) { warn('가방이 가득 찼어요!'); return; }
    floatText(x + 0.5, y + 0.2, '+' + IT[k].name);
  }
  var warnT = 0;
  function warn(t) { if (G.time - warnT > 1.5 || G.time < warnT) { warnT = G.time; UI.toast(t); snd(160, 0.12, 'square', 0.04); } }

  function removeTile(x, y) {
    var w = B[world.get(x - 1, y)].liquid || B[world.get(x + 1, y)].liquid || B[world.get(x, y - 1)].liquid;
    world.set(x, y, w ? ID.water : 0);
  }
  function breakBlock(x, y, forced) {
    var id = world.get(x, y), b = B[id], i = y * world.W + x, k;
    if (!canDig(id)) return false;
    if (b.key === 'chest') {
      var c = world.chests[i];
      if (c && c.some(function (s) { return s; })) { warn('상자를 먼저 비워요.'); return false; }
      delete world.chests[i];
    }
    k = dropsOf(b);
    if (!forced && k && !G.canAdd(k, 1)) { warn('가방이 가득 찼어요!'); return false; }
    removeTile(x, y);
    give(k, x, y);
    bits(x, y, pal(b.key));
    R.onBreak(x, y, b, G.free ? null : k);
    if (G.bed && G.bed[0] === x && G.bed[1] === y) G.bed = null;
    if (TRUNK[id]) fell(x, y, id);
    if (b.key === 'door' || b.key === 'door_open') {     // 문은 위아래 붙은 칸이 같이 떨어진다
      [-1, 1].forEach(function (d) {
        var yy = y + d, bb = B[world.get(x, yy)];
        if (bb.key === 'door' || bb.key === 'door_open') { removeTile(x, yy); bits(x, yy, pal('door')); }
      });
    }
    if (B[world.get(x, y - 1)].plant) breakBlock(x, y - 1, true);
    return true;
  }
  // 나무 줄기를 캐면 위쪽 줄기도 같이 쓰러지고, 줄기를 잃은 잎은 사라진다
  function fell(x, y, tid) {
    var yy = y - 1, top = y, lx, ly, dx, dy, near, id, n = 0, tb = B[tid];
    for (;;) {                                                   // 야자는 꼭대기에서 한 칸 옆으로 굽는다
      if (world.get(x, yy) !== tid) { if (tid === ID.palm && world.get(x + 1, yy) === tid) x++; else break; }
      removeTile(x, yy); give(dropsOf(tb), x, yy); bits(x, yy, pal(tb.key), 3); top = yy; yy--; n++;
    }
    for (ly = top - 4; ly <= y + 1; ly++) for (lx = x - 4; lx <= x + 4; lx++) {
      id = world.get(lx, ly);
      if (!CROWN[id]) continue;
      near = false;
      for (dy = -2; dy <= 3 && !near; dy++) for (dx = -2; dx <= 2; dx++) if (TRUNK[world.get(lx + dx, ly + dy)]) { near = true; break; }
      if (!near) { removeTile(lx, ly); give(dropsOf(B[id]), lx, ly); bits(lx, ly, pal(B[id].key), 3); }
    }
    snd(120, 0.3, 'sawtooth', 0.05);
    if (n >= 2) { R.shake(0.5); floatText(x + 0.5, top - 0.6, '쿵!', '#ffe9a0'); }
  }

  // ── 놓기 ───────────────────────────────────────────
  function tryPlace(x, y) {
    var s = G.inv[G.sel], it = s && IT[s.k];
    if (!it || it.block === undefined) { if (s) warn('이건 놓는 블록이 아니에요.'); return false; }
    if (y < 0 || y >= world.H || x < 0 || x >= world.W) return false;
    var cur = B[world.get(x, y)], b = B[it.block];
    if (cur.id !== 0 && !cur.liquid && !(cur.plant && cur.hard <= 0.1)) return false;   // 꽃·버섯 자리는 덮어 놓을 수 있다
    if (b.solid && overlapsPlayer(x, y)) return false;
    if (b.plant && !solid(x, y + 1)) { warn('땅 위에만 심을 수 있어요.'); return false; }
    if (!G.free) {
      var near = world.get(x - 1, y) || world.get(x + 1, y) || world.get(x, y - 1) || world.get(x, y + 1) || y > world.surf[x];
      if (!near) { warn('다른 블록 옆에 붙여서 놓아요.'); return false; }
    }
    world.set(x, y, b.id);
    R.onPlace(x, y, b);
    if (b.key === 'chest') world.chests[y * world.W + x] = [];
    if (b.key === 'door' && world.get(x, y - 1) === 0 && !overlapsPlayer(x, y - 1)) world.set(x, y - 1, b.id);
    takeSel();
    if (!G.free) stat('placed', b.key);
    snd(300, 0.06, 'square', 0.04);
    return true;
  }

  // ── 톡 눌러 쓰기 ────────────────────────────────────
  function interact(x, y) {
    var id = world.get(x, y), b = B[id], yy;
    if (b.key === 'door' || b.key === 'door_open') {
      var to = b.key === 'door' ? ID.door_open : ID.door, cells = [y];
      for (yy = y - 1; B[world.get(x, yy)].key === b.key; yy--) cells.push(yy);
      for (yy = y + 1; B[world.get(x, yy)].key === b.key; yy++) cells.push(yy);
      if (to === ID.door && cells.some(function (cy) { return overlapsPlayer(x, cy); })) return;
      cells.forEach(function (cy) { world.set(x, cy, to); });
      snd(to === ID.door ? 180 : 260, 0.08, 'square', 0.05);
    } else if (b.key === 'chest') {
      var i = y * world.W + x;
      if (!world.chests[i]) world.chests[i] = [];
      UI.openBag(world.chests[i]);
    } else if (b.key === 'bench' || b.key === 'furnace') {
      UI.openCraft();
    } else if (b.key === 'bed') {
      G.bed = [x, y];
      if (G.phase > 0.6) {
        G.time += (1.03 - G.phase) * DAY; G.mobs.length = 0;
        UI.toast('😴 잘 잤어요! 아침이에요 ☀️', 2500); tune([392, 523, 659]);
      } else UI.toast('🛏️ 이제 여기서 다시 시작해요. 밤에 누르면 잠을 자요.', 2500);
    } else if (b.key === 'bush') {
      var n = 1 + ((Math.random() * 2) | 0);
      if (!G.free && !G.canAdd('berry', n)) { warn('가방이 가득 찼어요!'); return; }
      world.set(x, y, ID.bush_empty);
      if (!G.free) { G.add('berry', n, true); floatText(x + 0.5, y, '+열매 ' + n); }
      snd(660, 0.08, 'triangle', 0.06);
    }
  }

  // ── 먹기 ───────────────────────────────────────────
  G.eat = function () {
    var s = G.inv[G.sel], it = s && IT[s.k];
    if (!it || !it.food || G.free) return;
    if (p.hun >= 10 && (p.hp >= 10 || !it.heal)) { UI.toast('지금은 배불러요.'); return; }
    p.hun = Math.min(10, p.hun + it.food);
    if (it.heal) p.hp = Math.min(10, p.hp + it.heal);
    takeSel(); G.hudDirty = true;
    floatText(p.x, p.y - 2, '냠냠!', '#ffe14a'); snd(440, 0.08, 'triangle', 0.07); snd(550, 0.1, 'triangle', 0.07);
    stat('ate', 'n');
  };

  // ── 몹 (장난꾸러기 젤리) ─────────────────────────────
  var spawnT = 0;
  function isNight() { return G.phase > 0.64 && G.phase < 0.95; }
  function trySpawn() {
    var deep = p.y > world.surf[Math.max(0, Math.min(world.W - 1, Math.floor(p.x)))] + 8;
    var night = isNight();
    if (!night && !deep) return;
    if (G.mobs.length >= (night ? 4 : 2)) return;
    var x = Math.floor(p.x + (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 12));
    if (x < 2 || x > world.W - 3) return;
    for (var t = 0; t < 12; t++) {
      var y = Math.floor(p.y - 8 + Math.random() * 16);
      if (y < 2 || y > world.H - 4) continue;
      if (world.get(x, y) !== 0 || world.get(x, y - 1) !== 0 || !solid(x, y + 1)) continue;
      var under = y > world.top[x];
      if (!night && !under) continue;
      var l = R.lightAt(x, y, G.dayF);
      if (l >= 5) continue;
      if (l < 0 && nearLight(x, y)) continue;
      G.mobs.push({ x: x + 0.5, y: y + 0.99, vx: 0, vy: 0, hp: 3, t: 1, hurt: 0, face: 1, ground: false, hitX: false });
      return;
    }
  }
  function nearLight(x, y) {
    for (var dy = -6; dy <= 6; dy++) for (var dx = -6; dx <= 6; dx++) if (B[world.get(x + dx, y + dy)].light) return true;
    return false;
  }
  function poof(m, i, drop) {
    G.mobs.splice(i, 1);
    bits(m.x - 0.5, m.y - 0.8, '#b684f5', 8); floatText(m.x, m.y - 1, '퐁!', '#e0c8ff'); snd(700, 0.12, 'sine', 0.08);
    if (drop && Math.random() < 0.6 && G.canAdd('jelly', 1)) { G.add('jelly', 1, true); floatText(m.x, m.y - 1.6, '+말랑 젤리'); }
  }
  function updateMobs(dt) {
    spawnT -= dt;
    if (spawnT <= 0) { spawnT = 3 + Math.random() * 3; trySpawn(); }
    for (var i = G.mobs.length - 1; i >= 0; i--) {
      var m = G.mobs[i], dx = p.x - m.x, tx = Math.floor(m.x), ty = Math.floor(m.y - 0.3);
      if (Math.abs(dx) > 46 || (G.dayF > 0.85 && ty < world.top[Math.max(0, Math.min(world.W - 1, tx))])) { poof(m, i, false); continue; }
      m.hurt -= dt; m.t -= dt;
      if (B[world.get(tx, ty)].liquid) m.vy = -3; else m.vy = Math.min(24, m.vy + GRAV * dt);
      if (m.ground) {
        m.vx *= 0.6;
        if (m.t <= 0) {
          m.face = Math.abs(dx) < 18 ? (dx > 0 ? 1 : -1) : (Math.random() < 0.5 ? 1 : -1);
          m.vx = m.face * 3.2; m.vy = -9; m.t = 0.7 + Math.random() * 0.9;
        }
      }
      moveEnt(m, m.vx * dt, m.vy * dt, 0.8, 0.7);
      if (p.inv <= 0 && Math.abs(dx) < 0.65 && m.y > p.y - PH && m.y - 0.7 < p.y) {
        hurt(1); p.kb = dx > 0 ? 7 : -7; p.vy = -6;
      }
    }
  }
  function hitMob(m, i) {
    var s = G.inv[G.sel], dmg = (s && IT[s.k].bonk) || 1;
    m.hp -= dmg; m.hurt = 0.2; m.vx = (m.x > p.x ? 1 : -1) * 5; m.vy = -6; m.t = 0.8;
    snd(500, 0.07, 'square', 0.06);
    if (m.hp <= 0) poof(m, i, true);
  }
  function hurt(n) {
    if (G.free) return;
    p.hp -= n; p.inv = 1.2; G.hudDirty = true;
    UI.shake(); snd(200, 0.18, 'sawtooth', 0.06);
    if (p.hp <= 0) respawn();
  }
  function respawn() {
    var s = world.spawn;
    if (G.bed && world.get(G.bed[0], G.bed[1]) === ID.bed) s = [G.bed[0] + 0.5, G.bed[1] + 0.99];
    else G.bed = null;
    p.x = s[0]; p.y = s[1]; p.vx = p.vy = p.kb = 0; p.hp = 10; p.hun = Math.max(p.hun, 6); p.inv = 2.5; p.fallTop = p.y;
    G.mobs.length = 0; snapCam(); G.hudDirty = true;
    UI.toast('💫 쓰러졌어요… 푹 쉬고 다시 시작! 가방은 그대로예요.', 3500);
  }

  // ── 주인공 ─────────────────────────────────────────
  var hunT = 0, healT = 0, starveT = 0;
  function updatePlayer(dt) {
    var k = G.keys, ax = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    var mid = B[world.get(Math.floor(p.x), Math.floor(p.y - 0.9))], feet = B[world.get(Math.floor(p.x), Math.floor(p.y - 0.15))];
    var inWater = mid.liquid || feet.liquid, onLadder = mid.climb || feet.climb;
    if (ax) p.face = ax;
    p.moving = !!ax; if (ax) p.walk += dt;
    p.kb *= Math.pow(0.02, dt);
    if (G.fly) {
      p.vx = ax * 9; p.vy = ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * 9;
    } else {
      p.vx = ax * (inWater ? 3 : 5) + p.kb;
      if (onLadder) p.vy = k.up ? -4.5 : (k.down ? 4.5 : 0);
      else if (inWater) {
        p.vy = Math.min(3.5, p.vy + 12 * dt);
        if (k.up) p.vy = mid.liquid ? -5 : -7.5;
      } else {
        p.vy = Math.min(26, p.vy + GRAV * dt);
        if (k.up && p.ground) { p.vy = -JUMP; snd(330, 0.06, 'triangle', 0.03); }
        else if (p.ground && ax && p.hitX) {                      // 한 칸 턱은 저절로 올라간다
          var tx = Math.floor(p.x + ax * (PW / 2 + 0.2)), fy = Math.floor(p.y - 0.5);
          if (solid(tx, fy) && !solid(tx, fy - 1) && !solid(tx, fy - 2) && !solid(Math.floor(p.x), fy - 2)) p.vy = -JUMP;
        }
      }
    }
    var wasGround = p.ground, vy0 = p.vy;
    moveEnt(p, p.vx * dt, p.vy * dt, PW, PH);
    if (p.y > world.H + 5) { p.y = world.spawn[1]; p.x = world.spawn[0]; }
    if (p.y < -40) { p.y = -40; p.vy = 0; }

    if (G.free) return;
    // 높은 데서 떨어지면 조금 아프다
    if (p.ground || inWater || onLadder) {
      if (p.ground && !wasGround && !inWater) {
        var d = p.y - p.fallTop;
        if (d > 7 && vy0 > 12) { hurt(Math.min(6, Math.floor((d - 5) / 2))); if (p.hp > 0) UI.toast('아야! 너무 높아요.'); }
      }
      p.fallTop = p.y;
    } else if (p.y < p.fallTop) p.fallTop = p.y;
    p.inv -= dt;
    // 배고픔
    hunT += dt;
    if (hunT > 45) { hunT = 0; if (p.hun > 0) { p.hun--; G.hudDirty = true; if (p.hun === 3) UI.toast('🍗 배가 고파요. 열매나 음식을 먹어요.'); } }
    if (p.hun >= 7 && p.hp < 10) { healT += dt; if (healT > 6) { healT = 0; p.hp++; G.hudDirty = true; } }
    if (p.hun <= 0 && p.hp > 2) { starveT += dt; if (starveT > 10) { starveT = 0; p.hp--; G.hudDirty = true; UI.toast('🍗 너무 배고파요!'); } }
  }

  // ── 누르기 처리 ─────────────────────────────────────
  function reach() { return G.free ? 9 : 5.5; }
  function inReach(x, y) { var dx = x + 0.5 - p.x, dy = y + 0.5 - (p.y - 0.9); return dx * dx + dy * dy <= reach() * reach(); }
  function ptrTile(o) { var w = R.toWorld(o.x, o.y); return [Math.floor(w[0]), Math.floor(w[1])]; }
  function handlePointer(dt) {
    var ptr = G.ptr, mn = G.mine, t, id, b;
    G.aim = null;
    if (!ptr.down) {
      mn.p = 0;
      if (G.hover.on) { t = ptrTile(G.hover); G.aim = { x: t[0], y: t[1], ok: inReach(t[0], t[1]) }; }
      return;
    }
    t = ptrTile(ptr);
    var ok = inReach(t[0], t[1]);
    G.aim = { x: t[0], y: t[1], ok: ok };
    if (!ok || ptr.used) { mn.p = 0; return; }
    id = world.get(t[0], t[1]); b = B[id];
    var act = ptr.btn === 2 ? 'place' : G.digMode;
    if (act === 'dig') {
      if (!canDig(id)) { mn.p = 0; return; }
      if (mn.x !== t[0] || mn.y !== t[1]) { mn.x = t[0]; mn.y = t[1]; mn.p = 0; }
      var tm = digTime(b);
      if (tm < 0) { mn.p = 0; warn('⛏️ ' + BW.PICK_NAME[b.tier] + '가 있어야 캐져요.'); return; }
      mn.p += dt / Math.max(0.05, tm);
      if (((mn.p * 5) | 0) !== (((mn.p - dt / Math.max(0.05, tm)) * 5) | 0)) snd(180 + Math.random() * 60, 0.04, 'square', 0.03);
      if (mn.p >= 1) { mn.p = 0; if (breakBlock(t[0], t[1])) snd(240, 0.08, 'square', 0.05); }
    } else {
      mn.p = 0;
      var key = t[0] + ',' + t[1];
      if (key !== ptr.last) { ptr.last = key; tryPlace(t[0], t[1]); }
    }
  }
  function pointerDown(e) {
    if (!G.on || G.paused) return;
    unlock();
    var ptr = G.ptr;
    if (ptr.down) return;
    ptr.down = true; ptr.id = e.pointerId; ptr.x = e.clientX; ptr.y = e.clientY; ptr.btn = e.button; ptr.t0 = performance.now(); ptr.last = ''; ptr.used = false;
    var t = ptrTile(ptr); ptr.sx = t[0]; ptr.sy = t[1];
    ptr.act = !!B[world.get(t[0], t[1])].act;      // 누를 때 이미 있던 것만 '톡 눌러 쓰기' 가 된다
    var w = R.toWorld(ptr.x, ptr.y);
    for (var i = 0; i < G.mobs.length; i++) {
      var m = G.mobs[i];
      if (Math.abs(w[0] - m.x) < 0.7 && w[1] > m.y - 1.1 && w[1] < m.y + 0.3 && inReach(Math.floor(m.x), Math.floor(m.y - 0.4))) { hitMob(m, i); ptr.used = true; break; }
    }
  }
  function pointerUp(e) {
    var ptr = G.ptr;
    if (!ptr.down || (e && e.pointerId !== ptr.id)) return;
    ptr.down = false;
    if (!G.on || G.paused || ptr.used) return;
    var t = ptrTile(ptr);
    if (ptr.act && performance.now() - ptr.t0 < 320 && t[0] === ptr.sx && t[1] === ptr.sy && B[world.get(t[0], t[1])].act && inReach(t[0], t[1])) {
      G.mine.p = 0; interact(t[0], t[1]);
    }
  }
  G.cancelPointer = function () { G.ptr.down = false; G.mine.p = 0; };

  // ── 자라기 (묘목, 덤불) ─────────────────────────────
  var tickAcc = 0;
  function put(x, y, id, force) { var c = world.get(x, y); if (c === 0 || (force && !B[c].solid)) world.set(x, y, id); }
  function randomTicks(dt) {
    tickAcc += dt * 60;
    while (tickAcc >= 1) {
      tickAcc--;
      var x = Math.floor(p.x - 50 + Math.random() * 100), y = Math.floor(p.y - 30 + Math.random() * 60), id = world.get(x, y);
      if (id === ID.bush_empty && Math.random() < 0.3) world.set(x, y, ID.bush);
      else if (id === ID.sapling && Math.random() < 0.5) {
        var h = 4 + ((Math.random() * 3) | 0), free = true;
        for (var i = 1; i <= h + 1; i++) if (solid(x, y - i)) free = false;
        if (free) { world.set(x, y, 0); world.tree(x, y + 1, world.treeKind(x), h, put); R.onGrow(x, y); }
      }
    }
  }

  // ── 시간과 화면 ─────────────────────────────────────
  var DAYPTS = [[0, 0.55], [0.06, 1], [0.56, 1], [0.64, 0.2], [0.94, 0.2], [1, 0.55]];
  function calcDay() {
    G.phase = (G.time % DAY) / DAY;
    for (var i = 1; i < DAYPTS.length; i++) if (G.phase <= DAYPTS[i][0]) {
      var a = DAYPTS[i - 1], b = DAYPTS[i];
      G.dayF = a[1] + (b[1] - a[1]) * (G.phase - a[0]) / (b[0] - a[0]);
      break;
    }
    if (G.free) G.dayF = Math.max(0.5, G.dayF);
  }
  function camTarget() {
    var T = R.T, vw = R.VW / T, vh = R.VH / T;
    var x = p.x - vw / 2, y = p.y - 0.9 - vh * 0.44;
    x = Math.max(0, Math.min(world.W - vw, x));
    y = Math.min(world.H - vh, y);
    return [x, y];
  }
  function snapCam() { var c = camTarget(); R.cam.x = c[0]; R.cam.y = c[1]; }

  var saveT = 0, nightSaid = false, landNow = -1, landSaid = -1, landT = 0;
  // 다른 땅에 들어서면 이름을 살짝 알려 준다 (잠깐 스친 곳은 말하지 않는다)
  function landCheck(dt) {
    var bx = Math.max(0, Math.min(world.W - 1, Math.floor(p.x))), b = world.biome[bx];
    if (p.y > world.surf[bx] + 6) return;
    if (b !== landNow) { landNow = b; landT = 0; }
    landT += dt;
    if (landT > 0.8 && landSaid !== b) {
      if (landSaid >= 0) { UI.toast(BW.BIOMES[b] || '', 1600); snd(660, 0.1, 'triangle', 0.05); snd(880, 0.12, 'triangle', 0.05); }
      landSaid = b;
    }
  }
  function update(dt) {
    G.time += dt; calcDay(); landCheck(dt);
    if (!G.free) { if (isNight() && !nightSaid) { nightSaid = true; UI.toast('🌙 밤이 됐어요. 장난꾸러기 젤리를 조심해요!', 3000); } else if (G.phase < 0.5) nightSaid = false; }
    updatePlayer(dt);
    handlePointer(dt);
    if (!G.free) updateMobs(dt);
    randomTicks(dt);
    for (var i = G.parts.length - 1; i >= 0; i--) {
      var q = G.parts[i]; q.life -= dt;
      if (q.life <= 0) { G.parts.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; if (!q.txt) q.vy += 14 * dt;
    }
    var c = camTarget(), kf = Math.min(1, dt * 9);
    R.cam.x += (c[0] - R.cam.x) * kf; R.cam.y += (c[1] - R.cam.y) * kf;
    saveT += dt; if (saveT > 10) { saveT = 0; G.save(); }
  }
  G.update = update;

  // ── 저장 ───────────────────────────────────────────
  function packInv(a) { return a.map(function (s) { return s ? [s.k, s.n] : 0; }); }
  function unpackInv(a, n) {
    var out = [];
    for (var i = 0; i < n; i++) { var s = a && a[i]; out.push(s && IT[s[0]] ? { k: s[0], n: s[1] } : null); }
    return out;
  }
  G.save = function () {
    if (!G.on) return;
    var ch = {};
    for (var k in world.chests) if (world.t[k] === ID.chest) ch[k] = packInv(world.chests[k]);
    var ok = BW.store.save(G.slot, {
      v: 1, gen: world.gen, seed: G.seed, mode: G.mode, d: world.diffs(), inv: packInv(G.inv), sel: G.sel,
      p: [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100], hp: p.hp, hun: p.hun, time: Math.round(G.time),
      bed: G.bed, ch: ch, q: G.quest, st: G.stats, fly: G.fly
    });
    var m = BW.store.meta(); m[G.slot] = { mode: G.mode, seed: G.seed, when: Date.now() }; BW.store.setMeta(m);
    if (!ok) warn('저장할 자리가 모자라요.');
  };
  G.start = function (slot, mode) {
    var d = BW.store.load(slot), i;
    G.slot = slot;
    if (d && d.v === 1) {
      G.seed = d.seed; G.mode = d.mode;
      world.load(d.seed, d.d, d.gen || 1);     // gen 이 없는 옛 저장은 옛 방식 그대로 다시 만든다
      G.inv = unpackInv(d.inv, SLOTS); G.sel = d.sel || 0;
      p.x = d.p[0]; p.y = d.p[1]; p.hp = d.hp; p.hun = d.hun; G.time = d.time || 0; G.bed = d.bed || null;
      for (var k in d.ch || {}) world.chests[k] = unpackInv(d.ch[k], 16);
      G.quest = d.q || 0; G.stats = d.st || { got: {}, made: {}, placed: {}, ate: {} };
      G.fly = d.mode === 'free' && d.fly !== false;
    } else {
      G.seed = ((Date.now() % 1000000) * 1000 + Math.floor(Math.random() * 1000)) % 2000000000; G.mode = mode;
      world.load(G.seed, null, 2);
      G.inv = unpackInv(null, SLOTS); G.sel = 0;
      p.x = world.spawn[0]; p.y = world.spawn[1]; p.hp = 10; p.hun = 10; G.time = 0.08 * DAY; G.bed = null;
      G.quest = 0; G.stats = { got: {}, made: {}, placed: {}, ate: {} };
      G.fly = mode === 'free';
      if (mode === 'free') ['grass', 'stone', 'plank', 'brick', 'glass', 'torch', 'door', 'ladder'].forEach(function (k2, j) { G.inv[j] = { k: k2, n: 1 }; });
    }
    ['got', 'made', 'placed', 'ate'].forEach(function (g) { if (!G.stats[g]) G.stats[g] = {}; });
    G.free = G.mode === 'free';
    p.vx = p.vy = p.kb = 0; p.inv = 1; p.fallTop = p.y; p.ground = false;
    while (hits(p.x, p.y, PW, PH) && p.y > 2) p.y -= 1;   // 혹시 블록 속이면 위로
    G.mobs.length = 0; G.parts.length = 0; G.mine.p = 0; G.ptr.down = false; G.keys = {}; G.digMode = 'dig';
    hunT = healT = starveT = 0; saveT = 0; nightSaid = false; landNow = landSaid = -1; landT = 0;
    G.on = true; G.paused = false; G.invDirty = G.hudDirty = true;
    calcDay(); snapCam();
    UI.enter();
    G.save();
  };
  G.stop = function () { G.save(); G.on = false; UI.showMenu(); };

  // ── 만들기 ─────────────────────────────────────────
  G.nearStation = function (key) {
    var id = ID[key], cx = Math.floor(p.x), cy = Math.floor(p.y - 0.9);
    for (var y = cy - 4; y <= cy + 4; y++) for (var x = cx - 5; x <= cx + 5; x++) if (world.get(x, y) === id) return true;
    return false;
  };
  // 만들 수 있으면 '', 아니면 까닭
  G.craftBlock = function (r) {
    if (r.at && !G.nearStation(r.at)) return r.at === 'bench' ? '작업대 가까이에서 만들어요' : '화로 가까이에서 구워요';
    for (var k in r.ing) if (G.count(k) < r.ing[k]) return '재료가 모자라요';
    return '';
  };
  G.craft = function (r) {
    var why = G.craftBlock(r);
    if (why) { UI.toast(why); return false; }
    for (var k in r.ing) G.take(k, r.ing[k]);
    if (G.add(r.out, r.n, true)) { UI.toast('가방이 가득 차서 일부가 넘쳤어요!'); }
    snd(520, 0.07, 'triangle', 0.07); snd(780, 0.1, 'triangle', 0.07);
    stat('made', r.out, r.n);
    return true;
  };

  // ── 조작 연결 ───────────────────────────────────────
  var KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', Space: 'up', KeyS: 'down', ArrowDown: 'down' };
  function init() {
    R.init(); UI.init();
    var cv = document.getElementById('cv');
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} pointerDown(e); });
    cv.addEventListener('pointermove', function (e) {
      if (G.ptr.down && e.pointerId === G.ptr.id) { G.ptr.x = e.clientX; G.ptr.y = e.clientY; }
      if (e.pointerType === 'mouse') { G.hover.on = true; G.hover.x = e.clientX; G.hover.y = e.clientY; }
    });
    cv.addEventListener('pointerup', pointerUp);
    cv.addEventListener('pointercancel', function (e) { if (e.pointerId === G.ptr.id) G.cancelPointer(); });
    cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') G.hover.on = false; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('wheel', function (e) { if (G.on && !G.paused) { G.sel = (G.sel + (e.deltaY > 0 ? 1 : 7)) % 8; G.invDirty = true; } }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (!G.on) return;
      if (e.code === 'Escape') { UI.closePanel(); return; }
      if (G.paused) { if (e.code === 'KeyE' || e.code === 'KeyC') UI.closePanel(); return; }
      unlock();
      if (KEYS[e.code]) { G.keys[KEYS[e.code]] = true; e.preventDefault(); }
      else if (/^Digit[1-8]$/.test(e.code)) { G.sel = +e.code.slice(5) - 1; G.invDirty = true; }
      else if (e.code === 'KeyE') UI.openBag();
      else if (e.code === 'KeyC') UI.openCraft();
      else if (e.code === 'KeyQ') UI.toggleMode();
      else if (e.code === 'KeyF') G.eat();
    });
    window.addEventListener('keyup', function (e) { if (KEYS[e.code]) G.keys[KEYS[e.code]] = false; });
    window.addEventListener('blur', function () { G.keys = {}; G.cancelPointer(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { G.keys = {}; G.save(); } });
    window.addEventListener('pagehide', function () { G.save(); });

    var last = performance.now();
    function frame(t) {
      var dt = Math.min((t - last) / 1000, 0.05); last = t;
      if (G.on) {
        if (!G.paused && dt > 0) update(dt);
        R.draw();
        UI.sync();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    UI.showMenu();
  }
  init();
})();
