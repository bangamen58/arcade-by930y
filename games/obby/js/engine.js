// 점프 코스 — 물리와 장치. 화면(DOM) 을 쓰지 않아 브라우저와 시험(node) 양쪽에서 똑같이 돈다.
(function (root) {
  'use strict';
  var O = {};
  var P = O.P = {
    W: 0.7, H: 0.86, RUN: 7.5, G: 60, JUMP: 17, JUMP2: 15, WJUMP: 15.5, WKICK: 9.5,
    FALL: 22, DASH: 20, DASHT: 0.15, SPRING: 24.5, COY: 0.1, BUF: 0.13,
    TPERIOD: 4, CRT: 0.5, CRBACK: 3, MOVER: 3, HOG: 2, ROT: Math.PI / 2,
    BOOST: 9, BOOSTT: 0.8, BUBBLE: 15.5
  };
  O.DT = 1 / 60;
  var EPS = 1e-4;

  // 글자 → 번호. 코드 내보내기에도 이 순서를 쓰니 뒤에만 덧붙인다.
  var ORDER = O.ORDER = '.#=^v~wi><JFTtHV-|RrA()UD1234kdsbBCSE*om}{O';
  function cc(ch) { return ch.charCodeAt(0); }
  var C = {
    EMPTY: cc('.'), BLOCK: cc('#'), ONEWAY: cc('='), SPIKE: cc('^'), SPIKED: cc('v'), LAVA: cc('~'), WATER: cc('w'),
    ICE: cc('i'), CR: cc('>'), CL: cc('<'), SPRING: cc('J'), FALL: cc('F'), TA: cc('T'), TB: cc('t'),
    WUP: cc('A'), WL: cc('('), WR: cc(')'), GUP: cc('U'), GDN: cc('D'),
    KEY: cc('k'), DOOR: cc('d'), SW: cc('s'), BR: cc('b'), BRI: cc('B'),
    CP: cc('C'), END: cc('E'), STAR: cc('*'), COIN: cc('o'), D1: cc('1'), D4: cc('4'),
    BSR: cc('}'), BSL: cc('{'), BUB: cc('O')
  };
  O.C = C;

  function tri(u, len) {
    if (len <= 0) return 0;
    var p = 2 * len;
    u = u % p; if (u < 0) u += p;
    return u > len ? p - u : u;
  }

  // def: { map: [줄, 줄, ...], theme, abil }
  O.parse = function (def) {
    var rows = def.map, h = rows.length, w = 0, x, y, i;
    for (y = 0; y < h; y++) if (rows[y].length > w) w = rows[y].length;
    var L = {
      w: w, h: h, theme: def.theme || 0, abil: def.abil || 0, name: def.name || '',
      g: new Uint8Array(w * h), ix: new Int16Array(w * h),
      movers: [], rotors: [], hogs: [], tele: {}, cps: [], stars: [], keys: [], coins: 0, doors: 0, crumbles: 0,
      wet: new Uint8Array(w * h),
      sx: 1, sy: 1, hasStart: false, hasEnd: false, ex: 0, ey: 0, timed: false
    };
    var raw = [];
    for (y = 0; y < h; y++) {
      raw.push([]);
      for (x = 0; x < w; x++) raw[y].push(x < rows[y].length ? rows[y][x] : '.');
    }
    function at(xx, yy) { return (xx < 0 || xx >= w || yy < 0 || yy >= h) ? '#' : raw[yy][xx]; }
    function standable(ch) { return ch === '#' || ch === 'i' || ch === '>' || ch === '<' || ch === '=' || ch === '}' || ch === '{'; }
    var used = {};
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var ch = raw[y][x], k = y * w + x, out = ch;
      if (ORDER.indexOf(ch) < 0) out = '.';
      if (ch === 'S') { L.sx = x + 0.5 - P.W / 2; L.sy = y + 1 - P.H; L.hasStart = true; out = '.'; }
      else if (ch === 'E') { L.hasEnd = true; L.ex = x; L.ey = y; }
      else if (ch === 'H' && !used[k]) {
        var n = 0; while (at(x + n, y) === 'H') { used[y * w + x + n] = 1; n++; }
        var a = x, b = x + n - 1;
        while (a > 0 && raw[y][a - 1] === '-') a--;
        while (b < w - 1 && raw[y][b + 1] === '-') b++;
        L.movers.push({ ax: 0, x0: a, y0: y, len: b - a + 1 - n, u0: x - a, w: n, h: 0.4 });
        out = '.';
      } else if (ch === 'V' && !used[k]) {
        var n2 = 0; while (at(x + n2, y) === 'V') { used[y * w + x + n2] = 1; n2++; }
        var t0 = y, b0 = y;
        while (t0 > 0 && raw[t0 - 1][x] === '|') t0--;
        while (b0 < h - 1 && raw[b0 + 1][x] === '|') b0++;
        L.movers.push({ ax: 1, x0: x, y0: t0, len: b0 - t0, u0: y - t0, w: n2, h: 0.4 });
        out = '.';
      } else if (ch === 'H' || ch === 'V' || ch === '-' || ch === '|') out = '.';
      else if (ch === 'R' || ch === 'r') { L.rotors.push({ x: x + 0.5, y: y + 0.5, len: ch === 'R' ? 3 : 2, dir: ch === 'R' ? 1 : -1 }); out = '.'; }
      else if (ch === 'm') {
        var l = x, r = x;
        while (l > 0 && !standable(raw[y][l - 1]) && raw[y][l - 1] !== 'd' && standable(at(l - 1, y + 1)) && y + 1 < h) l--;
        while (r < w - 1 && !standable(raw[y][r + 1]) && raw[y][r + 1] !== 'd' && standable(at(r + 1, y + 1)) && y + 1 < h) r++;
        L.hogs.push({ x0: l + 0.5, len: r - l, u0: x - l, y: y });
        out = '.';
      } else if (ch >= '1' && ch <= '4') { (L.tele[ch] = L.tele[ch] || []).push({ x: x, y: y }); }
      else if (ch === 'C') { L.ix[k] = L.cps.length; L.cps.push({ x: x, y: y }); }
      else if (ch === '*') { if (L.stars.length < 3) { L.ix[k] = L.stars.length; L.stars.push({ x: x, y: y }); } else out = '.'; }
      else if (ch === 'k') { if (L.keys.length < 30) { L.ix[k] = L.keys.length; L.keys.push({ x: x, y: y }); } else out = '.'; }
      else if (ch === 'o') { L.ix[k] = L.coins++; }
      else if (ch === 'F') { L.ix[k] = L.crumbles++; }
      L.g[k] = cc(out);
    }
    // 물속에 놓인 별·가시 등도 물로 친다
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var kk = y * w + x, rc = raw[y][x];
      if (rc === 'w') { L.wet[kk] = 1; continue; }
      if (rc === '#' || rc === 'i' || rc === '<' || rc === '>' || rc === 'J' || rc === '~' || rc === '}' || rc === '{') continue;
      var nw = 0;
      if (x > 0 && raw[y][x - 1] === 'w') nw++;
      if (x < w - 1 && raw[y][x + 1] === 'w') nw++;
      if (y > 0 && raw[y - 1][x] === 'w') nw++;
      if (y < h - 1 && raw[y + 1][x] === 'w') nw++;
      if (nw >= 2 && rc !== '.') L.wet[kk] = 1;
    }
    // 문 묶음: 붙어 있는 문 칸은 열쇠 하나로 같이 열린다
    var seen = new Uint8Array(w * h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (L.g[y * w + x] !== C.DOOR || seen[y * w + x]) continue;
      var id = Math.min(L.doors++, 29), stack = [[x, y]];
      seen[y * w + x] = 1;
      while (stack.length) {
        var q = stack.pop(); L.ix[q[1] * w + q[0]] = id;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = q[0] + d[0], ny = q[1] + d[1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
          if (L.g[ny * w + nx] === C.DOOR && !seen[ny * w + nx]) { seen[ny * w + nx] = 1; stack.push([nx, ny]); }
        });
      }
    }
    for (i = 0; i < L.g.length; i++) if (L.g[i] === C.TA || L.g[i] === C.TB) L.timed = true;
    if (L.movers.length || L.rotors.length || L.hogs.length) L.timed = true;
    return L;
  };

  O.moverPos = function (m, t, out) {
    var u = tri(m.u0 + P.MOVER * t, m.len);
    if (m.ax === 0) { out.x = m.x0 + u; out.y = m.y0; }
    else { out.x = m.x0; out.y = m.y0 + u; }
    return out;
  };
  O.hogX = function (hg, t) { return hg.x0 + tri(hg.u0 + P.HOG * t, hg.len); };
  O.rotAng = function (r, t) { return -Math.PI / 2 + r.dir * P.ROT * t; };
  O.timedOn = function (code, t) {
    var a = (t % P.TPERIOD) < P.TPERIOD / 2;
    return code === C.TA ? a : !a;
  };
  // 깜빡임 경고용: 바뀌기까지 남은 시간
  O.timedLeft = function (t) { var hp = P.TPERIOD / 2; return hp - (t % hp); };

  O.newState = function (L) {
    var st = {
      x: L.sx, y: L.sy, vx: 0, vy: 0, gd: 1, onG: false, coy: 0, buf: 0, jumps: 0, cut: false,
      dashOK: true, dashT: 0, dashDir: 1, wall: 0, wcoy: 0, wside: 0, lock: 0, face: 1, water: false,
      tp: 0, pj: false, pd: false, ride: -1, t: 0, ice: false, conv: 0, bst: 0, bdir: 0, inO: false,
      keys: 0, gotK: 0, open: 0, sw: false, swT: false, stars: 0, ncoin: 0,
      coin: new Uint8Array(L.coins), cr: new Float32Array(L.crumbles),
      cpi: -1, cp: null, dead: false, won: false, ev: null
    };
    st.cp = { x: st.x, y: st.y, gd: 1, keys: 0, gotK: 0, open: 0, sw: false };
    return st;
  };
  O.clone = function (st) {
    var n = {
      x: st.x, y: st.y, vx: st.vx, vy: st.vy, gd: st.gd, onG: st.onG, coy: st.coy, buf: st.buf, jumps: st.jumps, cut: st.cut,
      dashOK: st.dashOK, dashT: st.dashT, dashDir: st.dashDir, wall: st.wall, wcoy: st.wcoy, wside: st.wside, lock: st.lock,
      face: st.face, water: st.water, tp: st.tp, pj: st.pj, pd: st.pd, ride: st.ride, t: st.t, ice: st.ice, conv: st.conv,
      bst: st.bst, bdir: st.bdir, inO: st.inO,
      keys: st.keys, gotK: st.gotK, open: st.open, sw: st.sw, swT: st.swT, stars: st.stars, ncoin: st.ncoin,
      coin: st.coin, cr: st.cr.length ? st.cr.slice() : st.cr,
      cpi: st.cpi, cp: st.cp, dead: st.dead, won: st.won, ev: null
    };
    return n;
  };
  // 마지막 체크포인트에서 바로 다시 시작
  O.respawn = function (L, st) {
    var c = st.cp;
    st.x = c.x; st.y = c.y; st.vx = 0; st.vy = 0; st.gd = c.gd;
    st.keys = c.keys; st.gotK = c.gotK; st.open = c.open; st.sw = c.sw;
    st.onG = false; st.coy = 0; st.buf = 0; st.jumps = 0; st.cut = false; st.dashOK = true; st.dashT = 0;
    st.wall = 0; st.wcoy = 0; st.lock = 0; st.water = false; st.swT = true; st.tp = 0; st.ride = -1; st.dead = false; st.ice = false;
    st.bst = 0; st.bdir = 0; st.inO = false;
    for (var i = 0; i < st.cr.length; i++) st.cr[i] = 0;
  };

  function code(L, tx, ty) {
    if (tx < 0 || tx >= L.w) return C.BLOCK;
    if (ty < 0 || ty >= L.h) return C.EMPTY;
    return L.g[ty * L.w + tx];
  }
  O.code = code;
  function solid(L, st, tx, ty) {
    if (tx < 0 || tx >= L.w) return true;
    if (ty < 0 || ty >= L.h) return false;
    var k = ty * L.w + tx, c = L.g[k];
    if (c === C.EMPTY) return false;
    switch (c) {
      case C.BLOCK: case C.ICE: case C.CR: case C.CL: case C.SPRING: case C.BSR: case C.BSL: return true;
      case C.FALL: return st.cr[L.ix[k]] < P.CRT;
      case C.TA: return (st.t % P.TPERIOD) < P.TPERIOD / 2;
      case C.TB: return (st.t % P.TPERIOD) >= P.TPERIOD / 2;
      case C.DOOR: return !((st.open >> L.ix[k]) & 1);
      case C.BR: return st.sw;
      case C.BRI: return !st.sw;
    }
    return false;
  }
  O.solid = solid;

  function ev(st, type, x, y, v) { if (st.ev) st.ev.push({ t: type, x: x, y: y, v: v }); }

  function moveX(L, st, dx) {
    if (!dx) return false;
    var ox = st.x, nx = ox + dx, ty0 = Math.floor(st.y + EPS), ty1 = Math.floor(st.y + P.H - EPS), ty, tx, otx;
    if (dx > 0) {
      otx = Math.floor(ox + P.W - EPS); tx = Math.floor(nx + P.W - EPS);
      if (tx > otx) for (ty = ty0; ty <= ty1; ty++) if (solid(L, st, tx, ty)) { st.x = tx - P.W; return true; }
    } else {
      otx = Math.floor(ox + EPS); tx = Math.floor(nx + EPS);
      if (tx < otx) for (ty = ty0; ty <= ty1; ty++) if (solid(L, st, tx, ty)) { st.x = tx + 1; return true; }
    }
    st.x = nx;
    return false;
  }
  // 돌려주는 값: 0 안 부딪힘, 1 부딪힘, 2 점프대에 부딪힘
  function moveY(L, st, dy) {
    if (!dy) return 0;
    var oy = st.y, ny = oy + dy, tx0 = Math.floor(st.x + EPS), tx1 = Math.floor(st.x + P.W - EPS), tx, orow, nrow, c, hit = 0, spring = false;
    var mid = Math.floor(st.x + P.W / 2);
    var falling = dy * st.gd > 0;
    if (dy > 0) { orow = Math.floor(oy + P.H - EPS); nrow = Math.floor(ny + P.H - EPS); if (nrow <= orow) { st.y = ny; return 0; } }
    else { orow = Math.floor(oy + EPS); nrow = Math.floor(ny + EPS); if (nrow >= orow) { st.y = ny; return 0; } }
    var midHit = false, midSpring = false, anySpring = false;
    for (tx = tx0; tx <= tx1; tx++) {
      c = code(L, tx, nrow);
      if (solid(L, st, tx, nrow) || (c === C.ONEWAY && falling)) {
        hit = 1;
        if (c === C.SPRING) anySpring = true;
        if (tx === mid) { midHit = true; midSpring = c === C.SPRING; }
      }
    }
    spring = falling && (midSpring || (!midHit && anySpring));
    if (!hit) { st.y = ny; return 0; }
    st.y = dy > 0 ? nrow - P.H : nrow + 1;
    return spring ? 2 : 1;
  }

  var mp = { x: 0, y: 0 }, mq = { x: 0, y: 0 };

  // input: { l, r, jump, dash } (누르고 있는지)
  O.step = function (L, st, inp) {
    var dt = O.DT, i, gd = st.gd, abil = L.abil;
    if (st.dead || st.won) return;
    var tPrev = st.t;
    st.t += dt;
    var jp = inp.jump && !st.pj, jr = !inp.jump && st.pj, dp = inp.dash && !st.pd;
    st.pj = !!inp.jump; st.pd = !!inp.dash;
    if (jp) st.buf = P.BUF; else if (st.buf > 0) st.buf -= dt;
    if (st.lock > 0) st.lock -= dt;

    // 움직이는 발판에 타고 있으면 같이 간다
    var y0 = st.y;
    if (st.ride >= 0) {
      var m = L.movers[st.ride];
      O.moverPos(m, tPrev, mp); O.moverPos(m, st.t, mq);
      moveX(L, st, mq.x - mp.x);
      st.y += mq.y - mp.y;
    }

    // 지금 있는 칸
    var cx = Math.floor(st.x + P.W / 2), cy = Math.floor(st.y + P.H / 2);
    var here = code(L, cx, cy);
    var wasWater = st.water;
    st.water = cx >= 0 && cx < L.w && cy >= 0 && cy < L.h && L.wet[cy * L.w + cx] === 1;
    if (st.water) { st.jumps = abil >= 1 ? 1 : 0; st.dashOK = true; if (!wasWater) ev(st, 'splash', st.x + P.W / 2, st.y + P.H / 2); }

    // 좌우
    var dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (dir) st.face = dir;
    if (st.lock <= 0 && st.dashT <= 0) {
      var target = dir * P.RUN * (st.water ? 0.62 : 1), acc;
      if (st.water) acc = 30;
      else if (st.onG) acc = st.ice ? (dir ? 9 : 2.5) : (dir ? 90 : 80);
      else acc = dir ? 55 : 30;
      if (st.vx < target) st.vx = Math.min(target, st.vx + acc * dt);
      else if (st.vx > target) st.vx = Math.max(target, st.vx - acc * dt);
    }

    // 대시
    if (dp && abil >= 3 && st.dashOK && st.dashT <= 0) {
      st.dashT = P.DASHT; st.dashDir = dir || st.face; st.dashOK = false; st.vy = 0; st.lock = 0;
      ev(st, 'dash', st.x + P.W / 2, st.y + P.H / 2);
    }
    if (st.dashT > 0) {
      st.dashT -= dt; st.vx = st.dashDir * P.DASH; st.vy = 0;
      if (st.dashT <= 0) st.vx = st.dashDir * P.RUN;
    } else {
      if (st.water) {
        st.vy += gd * 14 * dt;
        if (inp.jump) st.vy -= gd * 50 * dt;
        var rel = st.vy * gd; if (rel > 4.5) rel = 4.5; if (rel < -6) rel = Math.min(-6, rel + 40 * dt);
        st.vy = rel * gd;
      } else {
        st.vy += gd * P.G * dt;
        var cap = P.FALL;
        if (abil >= 2 && st.wall && dir === st.wall && st.vy * gd > 0) cap = 3.5;
        if (st.vy * gd > cap) st.vy = cap * gd;
        if (wasWater && inp.jump && st.vy * gd < 0) { st.vy = -gd * 13; st.cut = false; }
      }
      if (here === C.WUP) { st.vy -= 110 * dt; if (st.vy < -11) st.vy = -11; }
    }

    // 점프 (예약 · 코요테 · 벽 차기 · 2단)
    if (st.buf > 0 && !st.water && st.dashT <= 0) {
      if (st.onG || st.coy > 0) {
        st.vy = -gd * P.JUMP; st.coy = 0; st.buf = 0; st.onG = false; st.cut = true; st.ride = -1;
        ev(st, 'jump', st.x + P.W / 2, gd > 0 ? st.y + P.H : st.y);
      } else if (abil >= 2 && (st.wall || st.wcoy > 0)) {
        var side = st.wall || st.wside;
        st.vy = -gd * P.WJUMP; st.vx = -side * P.WKICK; st.lock = 0.14; st.face = -side; st.buf = 0; st.cut = false;   // 벽 차기는 살짝 눌러도 끝까지 찬다
        st.wcoy = 0;
        ev(st, 'wjump', side > 0 ? st.x + P.W : st.x, st.y + P.H / 2);
      } else if (abil >= 1 && st.jumps > 0) {
        st.vy = -gd * P.JUMP2; st.jumps--; st.buf = 0; st.cut = true;
        ev(st, 'djump', st.x + P.W / 2, gd > 0 ? st.y + P.H : st.y);
      }
    }
    if (jr && st.cut && st.vy * gd < 0) { st.vy *= 0.45; st.cut = false; }

    // 밀어 주는 것: 컨베이어, 옆바람
    var ext = 0;
    if (st.onG && st.conv) ext += st.conv * 4.5;
    if (here === C.WL) ext -= 5.5; else if (here === C.WR) ext += 5.5;
    // 슝 발판: 밟으면 그쪽으로 세게 밀어 주고, 떠난 뒤에도 잠깐 이어진다
    if (st.bst > 0) { ext += st.bdir * P.BOOST * Math.min(1, st.bst / P.BOOSTT * 1.6); st.bst -= dt; if (st.bst < 0) st.bst = 0; }

    var feet0 = gd > 0 ? y0 + P.H : y0;
    if (moveX(L, st, (st.vx + ext) * dt)) { if (st.dashT > 0) st.dashT = 0; st.vx = 0; st.bst = 0; }
    var wasG = st.onG, vyIn = st.vy;
    var hy = moveY(L, st, st.vy * dt);
    st.onG = false;
    var sprung = false;
    if (hy) {
      if (st.vy * gd > 0) {
        if (hy === 2) { st.vy = -gd * P.SPRING; sprung = true; }
        else { st.onG = true; st.vy = 0; }
      } else st.vy = 0;
    }
    // 움직이는 발판에 내려앉기 (위에서만)
    var ride = -1;
    if (!st.onG && !sprung && st.vy * gd >= 0) {
      var feet = gd > 0 ? st.y + P.H : st.y;
      for (i = 0; i < L.movers.length; i++) {
        var mm = L.movers[i];
        O.moverPos(mm, tPrev, mp); O.moverPos(mm, st.t, mq);
        var s0 = gd > 0 ? mp.y : mp.y + mm.h, s1 = gd > 0 ? mq.y : mq.y + mm.h;
        if ((feet0 - s0) * gd <= 0.06 && (feet - s1) * gd >= -0.001 && st.x + P.W > mq.x + 0.02 && st.x < mq.x + mm.w - 0.02) {
          st.y = gd > 0 ? s1 - P.H : s1; st.vy = 0; st.onG = true; ride = i; break;
        }
      }
    }
    st.ride = ride;

    // 발밑 칸 종류
    st.ice = false; st.conv = 0;
    if (sprung) {
      st.jumps = abil >= 1 ? 1 : 0; st.dashOK = true; st.cut = false;
      ev(st, 'spring', st.x + P.W / 2, gd > 0 ? st.y + P.H : st.y);
    }
    if (st.onG) {
      if (!wasG) ev(st, 'land', st.x + P.W / 2, gd > 0 ? st.y + P.H : st.y, vyIn);
      st.coy = P.COY; st.jumps = abil >= 1 ? 1 : 0; if (st.dashT <= 0) st.dashOK = true; st.cut = false;
      if (ride < 0) {
        var row = gd > 0 ? Math.floor(st.y + P.H + 0.05) : Math.floor(st.y - 0.05);
        var tx0 = Math.floor(st.x + EPS), tx1 = Math.floor(st.x + P.W - EPS), tx, c, best = 0;
        for (tx = tx0; tx <= tx1; tx++) {
          c = code(L, tx, row);
          if (c === C.FALL) { var ci = L.ix[row * L.w + tx]; if (st.cr[ci] === 0) { st.cr[ci] = 0.001; ev(st, 'crack', tx + 0.5, row + 0.5); } }
          if (solid(L, st, tx, row) && (!best || tx === cx)) best = c;
        }
        if (best === C.ICE) st.ice = true;
        else if (best === C.CR) st.conv = 1; else if (best === C.CL) st.conv = -1;
        else if (best === C.BSR || best === C.BSL) {
          var bd = best === C.BSR ? 1 : -1;
          if (st.bst < P.BOOSTT * 0.5 || st.bdir !== bd) ev(st, 'boost', st.x + P.W / 2, gd > 0 ? st.y + P.H : st.y);
          st.bst = P.BOOSTT; st.bdir = bd;
        }
      }
    } else if (st.coy > 0) st.coy -= dt;

    // 벽에 붙었는지
    st.wall = 0;
    if (!st.onG && abil >= 2) {
      var wy0 = Math.floor(st.y + 0.15), wy1 = Math.floor(st.y + P.H - 0.15), wy;
      var lx = Math.floor(st.x - 0.06), rx = Math.floor(st.x + P.W + 0.06);
      for (wy = wy0; wy <= wy1; wy++) {
        if (lx >= 0 && solid(L, st, lx, wy)) st.wall = -1;
        if (rx < L.w && solid(L, st, rx, wy)) st.wall = 1;
      }
      if (st.wall) { st.wcoy = 0.1; st.wside = st.wall; } else if (st.wcoy > 0) st.wcoy -= dt;
    } else st.wcoy = 0;

    // 떨어지는 발판 시간
    for (i = 0; i < st.cr.length; i++) if (st.cr[i] > 0) {
      var before = st.cr[i];
      st.cr[i] += dt;
      if (before < P.CRT && st.cr[i] >= P.CRT) ev(st, 'crumble', i, 0);
      if (st.cr[i] >= P.CRT + P.CRBACK) st.cr[i] = 0;
    }

    interact(L, st);
    hazards(L, st);
  };

  function interact(L, st) {
    var x0 = st.x + 0.08, x1 = st.x + P.W - 0.08, y0 = st.y + 0.08, y1 = st.y + P.H - 0.08;
    var tx, ty, c, k, idx, onSw = false, onO = false;
    for (ty = Math.floor(y0); ty <= Math.floor(y1); ty++) for (tx = Math.floor(x0); tx <= Math.floor(x1); tx++) {
      if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) continue;
      k = ty * L.w + tx; c = L.g[k];
      if (c === C.EMPTY || c === C.BLOCK) continue;
      idx = L.ix[k];
      if (c === C.COIN) { if (!st.coin[idx]) { st.coin = st.coin.slice(); st.coin[idx] = 1; st.ncoin++; ev(st, 'coin', tx + 0.5, ty + 0.5); } }
      else if (c === C.STAR) { if (!((st.stars >> idx) & 1)) { st.stars |= 1 << idx; ev(st, 'star', tx + 0.5, ty + 0.5); } }
      else if (c === C.KEY) { if (!((st.gotK >> idx) & 1)) { st.gotK |= 1 << idx; st.keys++; ev(st, 'key', tx + 0.5, ty + 0.5); } }
      else if (c === C.SW) { onSw = true; if (!st.swT) { st.sw = !st.sw; ev(st, 'switch', tx + 0.5, ty + 0.5); } }
      else if (c === C.CP) {
        if (st.cpi !== idx) {
          st.cpi = idx;
          st.cp = { x: tx + 0.5 - P.W / 2, y: st.gd > 0 ? ty + 1 - P.H : ty, gd: st.gd, keys: st.keys, gotK: st.gotK, open: st.open, sw: st.sw };
          ev(st, 'cp', tx + 0.5, ty + 0.5);
        }
      }
      else if (c === C.END) { st.won = true; ev(st, 'win', tx + 0.5, ty + 0.5); }
      else if (c === C.BUB) {
        onO = true;
        if (!st.inO) {
          // 방울: 닿으면 퐁 튀어 오르고 공중 점프·대시가 다시 채워진다
          st.vy = -st.gd * P.BUBBLE; st.dashT = 0; st.lock = 0; st.onG = false; st.coy = 0; st.cut = false; st.ride = -1;
          st.jumps = L.abil >= 1 ? 1 : 0; st.dashOK = true; st.inO = true;
          ev(st, 'bubble', tx + 0.5, ty + 0.5);
        }
      }
      else if (c === C.GUP) { if (st.gd > 0) { st.gd = -1; st.onG = false; st.coy = 0; ev(st, 'grav', tx + 0.5, ty + 0.5); } }
      else if (c === C.GDN) { if (st.gd < 0) { st.gd = 1; st.onG = false; st.coy = 0; ev(st, 'grav', tx + 0.5, ty + 0.5); } }
    }
    st.swT = onSw; st.inO = onO;
    // 순간이동 문: 몸 가운데가 들어가면 짝으로 나온다
    var cx = Math.floor(st.x + P.W / 2), cy = Math.floor(st.y + P.H / 2);
    c = code(L, cx, cy);
    if (c >= C.D1 && c <= C.D4) {
      if (!st.tp) {
        var pair = L.tele[String.fromCharCode(c)], dst = null;
        if (pair && pair.length >= 2) {
          for (var i = 0; i < pair.length; i++) if (pair[i].x === cx && pair[i].y === cy) { dst = pair[(i + 1) % pair.length]; break; }
        }
        if (dst) {
          ev(st, 'tele', cx + 0.5, cy + 0.5);
          st.x = dst.x + 0.5 - P.W / 2; st.y = dst.y + (1 - P.H) / 2; st.ride = -1;
          ev(st, 'tele', dst.x + 0.5, dst.y + 0.5);
        }
        st.tp = 1;
      }
    } else st.tp = 0;
    // 문: 열쇠가 있으면 닿을 때 열린다
    if (st.keys > 0 && L.doors) {
      var ex0 = Math.floor(st.x - 0.1), ex1 = Math.floor(st.x + P.W + 0.1), ey0 = Math.floor(st.y - 0.1), ey1 = Math.floor(st.y + P.H + 0.1);
      for (ty = ey0; ty <= ey1 && st.keys > 0; ty++) for (tx = ex0; tx <= ex1; tx++) {
        if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) continue;
        k = ty * L.w + tx;
        if (L.g[k] === C.DOOR && !((st.open >> L.ix[k]) & 1)) { st.open |= 1 << L.ix[k]; st.keys--; ev(st, 'door', tx + 0.5, ty + 0.5); break; }
      }
    }
  }

  function hazards(L, st) {
    var x0 = st.x + 0.14, x1 = st.x + P.W - 0.14, y0 = st.y + 0.14, y1 = st.y + P.H - 0.14, tx, ty, c, i;
    if (st.y > L.h + 1 || st.y < -P.H - 3) { st.dead = true; ev(st, 'pong', st.x + P.W / 2, Math.max(0, Math.min(L.h, st.y))); return; }
    for (ty = Math.floor(y0); ty <= Math.floor(y1); ty++) for (tx = Math.floor(x0); tx <= Math.floor(x1); tx++) {
      c = code(L, tx, ty);
      var hit = false;
      if (c === C.SPIKE) hit = y1 > ty + 0.5 && x1 > tx + 0.1 && x0 < tx + 0.9;
      else if (c === C.SPIKED) hit = y0 < ty + 0.5 && x1 > tx + 0.1 && x0 < tx + 0.9;
      else if (c === C.LAVA) hit = y1 > ty + 0.25;
      if (hit) { die(st); return; }
    }
    var px = st.x + P.W / 2, py = st.y + P.H / 2;
    for (i = 0; i < L.rotors.length; i++) {
      var r = L.rotors[i], a = O.rotAng(r, st.t), bx = Math.cos(a) * r.len, by = Math.sin(a) * r.len;
      var u = ((px - r.x) * bx + (py - r.y) * by) / (r.len * r.len);
      if (u < 0) u = 0; else if (u > 1) u = 1;
      var ddx = px - (r.x + bx * u), ddy = py - (r.y + by * u);
      if (ddx * ddx + ddy * ddy < 0.4 * 0.4) { die(st); return; }
    }
    for (i = 0; i < L.hogs.length; i++) {
      var hg = L.hogs[i], hx = O.hogX(hg, st.t);
      if (x1 > hx - 0.33 && x0 < hx + 0.33 && y1 > hg.y + 0.35 && y0 < hg.y + 1) { die(st); return; }
    }
  }
  function die(st) { st.dead = true; ev(st, 'pong', st.x + P.W / 2, st.y + P.H / 2); }

  // ───────── 코스 코드 (친구에게 보내는 짧은 글) ─────────
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function toB64(bytes) {
    var s = '', i, n;
    for (i = 0; i < bytes.length; i += 3) {
      n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
      s += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '') + (i + 2 < bytes.length ? B64[n & 63] : '');
    }
    return s;
  }
  function fromB64(s) {
    var out = [], i, n, k, v, len;
    for (i = 0; i < s.length; i += 4) {
      n = 0; len = Math.min(4, s.length - i);
      for (k = 0; k < 4; k++) {
        v = k < len ? B64.indexOf(s[i + k]) : 0;
        if (v < 0) return null;
        n = (n << 6) | v;
      }
      out.push((n >> 16) & 255); if (len > 2) out.push((n >> 8) & 255); if (len > 3) out.push(n & 255);
    }
    return out;
  }
  function utf8(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.codePointAt(i);
      if (c > 0xffff) i++;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function unutf8(b) {
    var s = '', i = 0, c;
    while (i < b.length) {
      c = b[i++];
      if (c >= 0xf0) c = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
      else if (c >= 0xe0) c = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
      else if (c >= 0xc0) c = ((c & 31) << 6) | (b[i++] & 63);
      s += String.fromCodePoint(c);
    }
    return s;
  }
  // course: { name, theme, abil, map }
  O.encode = function (course) {
    var map = course.map, h = map.length, w = 0, y, x;
    for (y = 0; y < h; y++) w = Math.max(w, map[y].length);
    var name = utf8((course.name || '').slice(0, 20));
    var bytes = [1, w, h, (course.theme & 7) | ((course.abil & 3) << 3), name.length].concat(name);
    var prev = -1, run = 0;
    function flush() {
      if (run <= 0) return;
      if (run <= 3) bytes.push(prev | ((run - 1) << 6)); else { bytes.push(prev | 0xc0, run - 4); }
      run = 0;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var v = ORDER.indexOf(x < map[y].length ? map[y][x] : '.');
      if (v < 0) v = 0;
      if (v === prev && run < 259) run++; else { flush(); prev = v; run = 1; }
    }
    flush();
    var sum = 0;
    for (x = 0; x < bytes.length; x++) sum = (sum * 31 + bytes[x]) & 255;
    bytes.push(sum);
    return 'JC' + toB64(bytes);
  };
  O.decode = function (text) {
    var s = String(text || '').replace(/[^A-Za-z0-9\-_]/g, '');
    var at = s.indexOf('JC');
    if (at < 0) return null;
    var b = fromB64(s.slice(at + 2));
    if (!b || b.length < 7) return null;
    var sum = 0, i;
    for (i = 0; i < b.length - 1; i++) sum = (sum * 31 + b[i]) & 255;
    if (sum !== b[b.length - 1] || b[0] !== 1) return null;
    var w = b[1], h = b[2], theme = b[3] & 7, abil = (b[3] >> 3) & 3, nl = b[4];
    if (w < 8 || h < 6 || w > 200 || h > 40) return null;
    var name = unutf8(b.slice(5, 5 + nl)), cells = [], p = 5 + nl;
    while (p < b.length - 1) {
      var v = b[p++], t = v & 63, mode = v >> 6, run = mode + 1;
      if (mode === 3) run = b[p++] + 4;
      if (t >= ORDER.length) return null;
      while (run-- > 0) cells.push(ORDER[t]);
    }
    if (cells.length !== w * h) return null;
    var map = [];
    for (i = 0; i < h; i++) map.push(cells.slice(i * w, (i + 1) * w).join(''));
    return { name: name, theme: theme, abil: abil, map: map };
  };

  root.Obby = O;
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof window !== 'undefined' ? window : this);
