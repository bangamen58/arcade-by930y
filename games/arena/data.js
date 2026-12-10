// 동물 대전 — 캐릭터·맵·저장 자료. 화면(DOM)을 쓰지 않는다.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  A.TILE = 48;

  // speed·range 는 칸 단위, reload 는 탄 한 칸이 차는 시간(초), supNeed 는 필살기가 다 차는 데 필요한 피해량.
  A.CHARS = [
    { id: 'rabbit', emoji: '🐰', name: '깡총이', hp: 3200, speed: 4.1, reload: 1.3, unlock: 0, supNeed: 3400,
      atk: { n: 1, speed: 13, range: 8.5, dmg: 900, r: 7, icon: '🥕' },
      atkName: '당근 던지기', atkText: '멀리 한 발',
      sup: { kind: 'dash', dmg: 1100 }, supName: '깡총 돌진', supText: '앞으로 휙 달려가 부딪혀요' },
    { id: 'bear', emoji: '🐻', name: '곰돌이', hp: 5200, speed: 3.6, reload: 1.6, unlock: 0, supNeed: 3800,
      atk: { n: 5, spread: 0.7, speed: 11, range: 4.2, dmg: 400, r: 6, icon: '🍯' },
      atkName: '꿀방울 뿌리기', atkText: '가까이 부채꼴 다섯 발',
      sup: { kind: 'shield', time: 4.5 }, supName: '꿀 방패', supText: '잠깐 동안 덜 아파요' },
    { id: 'frog', emoji: '🐸', name: '폴짝이', hp: 3400, speed: 3.9, reload: 1.4, unlock: 0, supNeed: 3400,
      atk: { n: 1, speed: 11, range: 11, dmg: 820, r: 8, bounce: 3, icon: '💧' },
      atkName: '통통 물방울', atkText: '벽에 튕기는 공',
      sup: { kind: 'bomb', dmg: 1500, rad: 2.2, range: 6 }, supName: '물폭탄', supText: '벽 너머로 던져 넓게 터져요' },
    { id: 'fox', emoji: '🦊', name: '날쌘이', hp: 2800, speed: 4.5, reload: 1.25, unlock: 20, supNeed: 3200,
      atk: { n: 1, burst: 2, gap: 0.12, speed: 14, range: 7.5, dmg: 520, r: 6, icon: '⭐' },
      atkName: '별 두 개', atkText: '빠르게 두 발 연속',
      sup: { kind: 'stealth', time: 4.5 }, supName: '숨바꼭질', supText: '잠깐 안 보이고 빨라져요' },
    { id: 'elephant', emoji: '🐘', name: '쿵쿵이', hp: 6000, speed: 3.2, reload: 2.0, unlock: 50, supNeed: 4200,
      atk: { n: 1, speed: 8.5, range: 6.5, dmg: 1700, r: 13, icon: '🥜' },
      atkName: '땅콩 대포', atkText: '느리지만 큰 한 방',
      sup: { kind: 'quake', dmg: 1300, rad: 3 }, supName: '쿵! 땅울림', supText: '둘레를 흔들고 느리게 해요' },
    { id: 'chick', emoji: '🐥', name: '삐약이', hp: 3000, speed: 4.0, reload: 1.35, unlock: 90, supNeed: 3200,
      atk: { n: 3, spread: 0.36, speed: 12, range: 7, dmg: 430, r: 6, icon: '🌽' },
      atkName: '옥수수 세 알', atkText: '세 갈래로 한 번에',
      sup: { kind: 'heal', pct: 0.45 }, supName: '모이 먹기', supText: '나와 가까운 친구가 힘을 되찾아요' },
    { id: 'penguin', emoji: '🐧', name: '뒤뚱이', hp: 3600, speed: 3.8, reload: 1.5, unlock: 140, supNeed: 3600,
      atk: { n: 1, speed: 12, range: 8, dmg: 720, r: 8, pierce: true, icon: '❄️' },
      atkName: '눈덩이', atkText: '상대를 뚫고 지나가요',
      sup: { kind: 'blizzard', dmg: 600, n: 10, range: 6 }, supName: '눈보라', supText: '사방으로 눈을 날려 느리게 해요' }
  ];
  A.charById = function (id) {
    for (var i = 0; i < A.CHARS.length; i++) if (A.CHARS[i].id === id) return A.CHARS[i];
    return A.CHARS[0];
  };

  A.MAX_LEVEL = 9;
  A.LEVEL_COST = [0, 30, 60, 100, 150, 220, 300, 400, 520]; // [현재 레벨] → 다음 레벨 값
  A.levelMul = function (lv) { return 1 + 0.05 * (lv - 1); };

  A.MODES = [
    { id: 'survival', emoji: '👑', name: '서바이벌', text: '10마리 중 끝까지 남기' },
    { id: 'gem', emoji: '💎', name: '보석 모으기', text: '3대3, 보석 10개 지키기' }
  ];

  A.MAPS = [
    { id: 'grass', emoji: '🌳', name: '풀잎 마을', seed: 11, walls: 13, wallLen: 4, bushes: 9, water: 2, crates: 4,
      theme: { bg: '#3d6b2c', f1: '#a5dc74', f2: '#9bd46a', wall: '#7a5a3c', top: '#b58d63', bush: '#3f9b3a', bush2: '#57b54c', water: '#5cc3f0' } },
    { id: 'sand', emoji: '🏜️', name: '모래 미로', seed: 23, walls: 21, wallLen: 6, bushes: 5, water: 0, crates: 4,
      theme: { bg: '#8a6a3a', f1: '#f3d98f', f2: '#ecd083', wall: '#a8603a', top: '#de9a68', bush: '#8f9f36', bush2: '#a9b84a', water: '#5cc3f0' } },
    { id: 'snow', emoji: '❄️', name: '눈꽃 호수', seed: 37, walls: 8, wallLen: 3, bushes: 12, water: 6, crates: 4,
      theme: { bg: '#5a7393', f1: '#eef6fc', f2: '#e1eef8', wall: '#6f8bb3', top: '#a9c2e0', bush: '#4fa58f', bush2: '#6cc0a8', water: '#7fd0f5' } },
    // 새 맵(2026-12). feature 는 맵마다 다른 지형(같은 씨앗이면 어느 기기에서나 같은 모양).
    { id: 'candy', emoji: '🍭', name: '사탕 동산', seed: 53, walls: 7, wallLen: 3, bushes: 8, water: 2, crates: 4, feature: 'pillars',
      theme: { bg: '#9c4f86', f1: '#ffe3f0', f2: '#ffd6ea', wall: '#d9579a', top: '#ff9ccb', bush: '#b77fe0', bush2: '#d9adff', water: '#8fe6d6' } },
    { id: 'forest', emoji: '🍄', name: '반딧불 숲', seed: 71, walls: 10, wallLen: 4, bushes: 7, water: 2, crates: 4, feature: 'ring',
      theme: { bg: '#16241e', f1: '#79a860', f2: '#71a058', wall: '#6b4f36', top: '#94714f', bush: '#2f7a4c', bush2: '#46985f', water: '#4aa3c9' } },
    { id: 'coral', emoji: '🐠', name: '산호 바다', seed: 89, walls: 9, wallLen: 3, bushes: 8, water: 1, crates: 4, feature: 'river',
      theme: { bg: '#0d4a68', f1: '#cdeee6', f2: '#c1e7de', wall: '#e06a7e', top: '#ff9fa6', bush: '#2a9a78', bush2: '#45c18f', water: '#2f8fd0' } },
    { id: 'autumn', emoji: '🍁', name: '단풍 언덕', seed: 97, walls: 9, wallLen: 4, bushes: 9, water: 2, crates: 4, feature: 'bends',
      theme: { bg: '#5e3a1c', f1: '#f3d79a', f2: '#ecce8c', wall: '#8a5a3a', top: '#c38d5c', bush: '#d9622b', bush2: '#f28c3a', water: '#66c4e6' } }
  ];

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 맵마다 다른 지형(왼쪽 위 1/4 에만 놓고 네 귀퉁이로 펼친다). put 이 가운데 길·광장·출발 자리는 비워 둔다.
  function feature(kind, R, ri, put, q, H, c) {
    var x, y, k, a, r;
    if (kind === 'pillars') { // 사탕 기둥: 바둑판처럼 띄엄띄엄
      for (y = 3; y < H - 1; y += 3) for (x = 3; x < H - 1; x += 3) if (R() < 0.7) put(x, y, 1);
    } else if (kind === 'ring') { // 가운데를 두르는 풀숲 고리(군데군데 틈)
      for (r = 6.4; r <= 7.4; r += 1) for (a = Math.PI; a <= Math.PI * 1.5 + 0.01; a += 0.11) {
        if (R() < 0.18) continue;
        put(Math.round(c + Math.cos(a) * r), Math.round(c + Math.sin(a) * r), 2);
      }
    } else if (kind === 'river') { // 가로지르는 물길(징검다리 틈 두 곳)
      var y0 = 8 + ri(2), g1 = 2 + ri(4), g2 = 9 + ri(4);
      for (x = 1; x < H - 1; x++) {
        if ((x >= g1 && x <= g1 + 1) || (x >= g2 && x <= g2 + 1)) continue;
        put(x, y0, 3); put(x, y0 + 1, 3);
      }
    } else if (kind === 'bends') { // ㄱ자 담
      for (k = 0; k < 3; k++) {
        x = 2 + ri(10); y = 2 + ri(10);
        var dx = R() < 0.5 ? 1 : -1, dy = R() < 0.5 ? 1 : -1;
        for (a = 0; a < 3; a++) put(x + a * dx, y, 1);
        for (a = 1; a < 3; a++) put(x + 2 * dx, y + a * dy, 1);
      }
    }
  }

  // 칸 종류: 0 바닥, 1 벽, 2 풀숲, 3 물(못 지나가지만 탄은 지나감). 상자는 crates 목록으로 따로 준다.
  // 네 귀퉁이가 같은 모양(거울)이라 어느 자리에서 시작해도 공평하다.
  A.buildMap = function (def) {
    var N = 34, H = 17, c = (N - 1) / 2;
    for (var attempt = 0; attempt < 30; attempt++) {
      var R = rng(def.seed + attempt * 101);
      var q = new Uint8Array(H * H);
      var ri = function (n) { return Math.floor(R() * n); };
      var free = function (x, y) {
        if (x === H - 1 || y === H - 1) return true;                 // 가운데 십자 길
        if (Math.hypot(x - c, y - c) < 3.6) return true;            // 가운데 광장
        if (Math.abs(x - c) < 3.5 && y >= 2 && y <= 5) return true; // 팀 출발 자리
        return false;
      };
      var put = function (x, y, v) {
        if (x < 1 || y < 1 || x >= H || y >= H) return;
        if (v !== 2 && free(x, y)) return;
        if (v === 2 && Math.hypot(x - c, y - c) < 2.2) return;
        if (v === 2 && q[y * H + x] !== 0) return;
        if (v === 4 && q[y * H + x] !== 0) return;
        q[y * H + x] = v;
      };
      var i, k, x, y, w, h, xx, yy;
      for (i = 0; i < def.walls; i++) {
        x = 1 + ri(H - 1); y = 1 + ri(H - 1);
        var hor = R() < 0.5, len = 2 + ri(def.wallLen - 1);
        for (k = 0; k < len; k++) put(hor ? x + k : x, hor ? y : y + k, 1);
      }
      if (def.feature) feature(def.feature, R, ri, put, q, H, c);
      for (i = 0; i < def.water; i++) {
        x = 2 + ri(H - 4); y = 2 + ri(H - 4); w = 2 + ri(2); h = 2 + ri(2);
        for (yy = 0; yy < h; yy++) for (xx = 0; xx < w; xx++) put(x + xx, y + yy, 3);
      }
      for (i = 0; i < def.bushes; i++) {
        x = 1 + ri(H - 2); y = 1 + ri(H - 2); w = 2 + ri(3); h = 2 + ri(2);
        for (yy = 0; yy < h; yy++) for (xx = 0; xx < w; xx++) put(x + xx, y + yy, 2);
      }
      var placed = 0, guard = 0;
      while (placed < def.crates && guard++ < 200) {
        x = 2 + ri(H - 3); y = 2 + ri(H - 3);
        if (q[y * H + x] !== 0 || free(x, y)) continue;
        var near = false;
        for (yy = -1; yy <= 1; yy++) for (xx = -1; xx <= 1; xx++) {
          var ax = x + xx, ay = y + yy;
          if (ax >= 0 && ay >= 0 && ax < H && ay < H && q[ay * H + ax] === 4) near = true;
        }
        if (near) continue;
        q[y * H + x] = 4; placed++;
      }
      // 네 귀퉁이로 펼친다.
      var t = new Uint8Array(N * N);
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var qx = x < H ? x : N - 1 - x, qy = y < H ? y : N - 1 - y;
        t[y * N + x] = (x === 0 || y === 0 || x === N - 1 || y === N - 1) ? 1 : q[qy * H + qx];
      }
      // 가운데에서 걸어서 갈 수 있는 곳만 남긴다(막힌 구석은 벽으로 메운다).
      var seen = new Uint8Array(N * N), stack = [16 * N + 16], reach = 0;
      seen[16 * N + 16] = 1;
      while (stack.length) {
        var p = stack.pop(); reach++;
        var px = p % N, py = (p - px) / N;
        var nb = [p - 1, p + 1, p - N, p + N];
        for (k = 0; k < 4; k++) {
          var n = nb[k];
          if (k < 2 && Math.floor(n / N) !== py) continue;
          if (n < 0 || n >= N * N || seen[n]) continue;
          if (t[n] === 0 || t[n] === 2) { seen[n] = 1; stack.push(n); }
        }
      }
      if (reach < N * N * 0.5) continue;
      var crates = [];
      for (i = 0; i < N * N; i++) {
        if ((t[i] === 0 || t[i] === 2) && !seen[i]) t[i] = 1;
        else if (t[i] === 4) {
          var ok = seen[i - 1] || seen[i + 1] || seen[i - N] || seen[i + N];
          if (ok) { crates.push(i); t[i] = 0; } else t[i] = 1;
        }
      }
      return { w: N, h: N, t: t, crates: crates, def: def };
    }
    throw new Error('map');
  };

  // ---- 저장 ----
  var KEY = 'mini-arcade:arena:save';
  A.save = { trophies: 0, coins: 0, levels: {}, char: 'rabbit', mode: 'survival', map: -1, sound: true, games: 0, wins: 0 };
  A.loadSave = function () {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      if (o && typeof o === 'object') for (var k in A.save) if (o[k] !== undefined && typeof o[k] === typeof A.save[k]) A.save[k] = o[k];
    } catch (e) {}
    return A.save;
  };
  A.storeSave = function () { try { localStorage.setItem(KEY, JSON.stringify(A.save)); } catch (e) {} };
  A.levelOf = function (id) { return Math.max(1, Math.min(A.MAX_LEVEL, A.save.levels[id] | 0 || 1)); };
  A.isOpen = function (ch) { return A.save.trophies >= ch.unlock; };
  A.difficulty = function (trophies) { return Math.max(0, Math.min(1, trophies / 300)); };

  // 판 결과 → 트로피·코인. 어린이용이라 트로피가 깎이지는 않는다.
  A.reward = function (res) {
    var tr, co;
    if (res.mode === 'survival') {
      tr = [0, 10, 7, 5, 4, 3, 2, 1, 1, 0, 0][res.rank] || 0;
      co = 10 + (10 - res.rank) * 4 + res.kills * 3;
    } else {
      tr = res.win ? 8 : res.draw ? 3 : 1;
      co = (res.win ? 40 : res.draw ? 25 : 15) + res.kills * 2;
    }
    return { trophies: tr, coins: co };
  };

  A.BOT_NAMES = ['콩이', '보리', '초코', '구름', '별이', '호두', '모찌', '두부', '감자', '라떼', '우유', '망고', '밤톨', '솜이', '토리', '나비', '단추', '쿠키'];
})();
