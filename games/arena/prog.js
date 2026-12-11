// 동물 대전 — 모험·오늘의 미션·꾸미기 모자·트로피 길. 저장과 규칙만 다룬다(화면은 panels.js).
(function () {
  var A = globalThis.Arena;
  var S = A.save;

  // 새 저장 칸(옛 저장에는 없으니 기본값으로 채워진다. 이름을 바꾸거나 지우지 말 것)
  var NEW = { adv: {}, hats: [], hat: '', day: '', dmP: [0, 0, 0], dmC: [0, 0, 0], dmBox: false, road: [], tut: false };
  for (var k in NEW) if (!(k in S)) S[k] = NEW[k];
  A.loadSave();
  // 손상된 값 고치기
  if (!S.adv || Array.isArray(S.adv)) S.adv = {};
  if (!Array.isArray(S.hats)) S.hats = [];
  if (!Array.isArray(S.road)) S.road = [];
  if (!Array.isArray(S.dmP) || S.dmP.length !== 3) S.dmP = [0, 0, 0];
  if (!Array.isArray(S.dmC) || S.dmC.length !== 3) S.dmC = [0, 0, 0];

  // ---- 모자 ----
  A.HATS = [
    { id: 'ribbon', e: '🎀', name: '리본', price: 80 },
    { id: 'flower', e: '🌼', name: '꽃핀', price: 120 },
    { id: 'cap', e: '🧢', name: '야구 모자', price: 160 },
    { id: 'tophat', e: '🎩', name: '마술 모자', price: 220 },
    { id: 'grad', e: '🎓', name: '박사 모자', price: 280 },
    { id: 'clover', e: '🍀', name: '네잎 클로버', from: '🎁 보물상자에서 나와요' },
    { id: 'sun', e: '🌻', name: '해바라기', from: '🗺️ 모험 1장 대장' },
    { id: 'lolly', e: '🍭', name: '막대사탕', from: '🗺️ 모험 2장 대장' },
    { id: 'crown', e: '👑', name: '대장 왕관', from: '🗺️ 모험 3장 대장' },
    { id: 'star', e: '⭐', name: '반짝 별', from: '🛣️ 트로피 120' },
    { id: 'snow', e: '❄️', name: '눈꽃', from: '🛣️ 트로피 200' },
    { id: 'rainbow', e: '🌈', name: '무지개', from: '🛣️ 트로피 300' }
  ];
  A.hatById = function (id) { for (var i = 0; i < A.HATS.length; i++) if (A.HATS[i].id === id) return A.HATS[i]; return null; };
  A.hasHat = function (id) { return S.hats.indexOf(id) >= 0; };
  A.giveHat = function (id) { if (!A.hasHat(id)) S.hats.push(id); };
  A.hatEmoji = function () { var h = S.hat && A.hasHat(S.hat) ? A.hatById(S.hat) : null; return h ? h.e : ''; };

  // ---- 모험 ----
  // foes: 상대(boss = 체력 몇 배), allies: 같은 편 도우미. diff 는 컴퓨터 솜씨(0~1).
  A.ADV = [
    { name: '풀잎 마을', emoji: '🌳', map: 0, story: '곰돌이 대장이 마을 꿀단지를 몽땅 가져갔어요! 되찾으러 가요.',
      stages: [
        { diff: 0.05, foes: [{ id: 'rabbit', lv: 1 }], sub: '연습! 한 마리를 퐁!' },
        { diff: 0.12, foes: [{ id: 'frog', lv: 1 }, { id: 'rabbit', lv: 1 }] },
        { diff: 0.2, allies: [{ id: 'chick', lv: 2 }], foes: [{ id: 'bear', lv: 1 }, { id: 'frog', lv: 1 }, { id: 'rabbit', lv: 1 }] },
        { diff: 0.25, boss: true, allies: [{ id: 'chick', lv: 2 }], foes: [{ id: 'bear', lv: 2, boss: 2.5, name: '꿀꿀 곰', hat: '🌻' }, { id: 'rabbit', lv: 1 }], sub: '대장 곰을 퐁!' }
      ], hat: 'sun' },
    { name: '사탕 동산', emoji: '🍭', map: 3, story: '사탕 동산의 사탕이 사라졌어요. 범인은 장난꾸러기 폴짝이 대장!',
      stages: [
        { diff: 0.3, foes: [{ id: 'chick', lv: 2 }, { id: 'fox', lv: 2 }] },
        { diff: 0.35, foes: [{ id: 'fox', lv: 3 }, { id: 'frog', lv: 2 }, { id: 'chick', lv: 2 }] },
        { diff: 0.4, allies: [{ id: 'bear', lv: 3 }], foes: [{ id: 'penguin', lv: 3 }, { id: 'fox', lv: 3 }, { id: 'rabbit', lv: 3 }, { id: 'chick', lv: 2 }] },
        { diff: 0.45, boss: true, allies: [{ id: 'bear', lv: 3 }], foes: [{ id: 'frog', lv: 3, boss: 3, name: '사탕 폴짝', hat: '🍭' }, { id: 'chick', lv: 2 }, { id: 'fox', lv: 2 }], sub: '대장 폴짝이를 퐁!' }
      ], hat: 'lolly' },
    { name: '눈꽃 호수', emoji: '❄️', map: 2, story: '호수가 꽁꽁 얼었어요. 왕관을 쓴 쿵쿵이 대장을 만나러 가요!',
      stages: [
        { diff: 0.5, foes: [{ id: 'penguin', lv: 4 }, { id: 'penguin', lv: 3 }] },
        { diff: 0.55, foes: [{ id: 'elephant', lv: 4 }, { id: 'fox', lv: 4 }, { id: 'frog', lv: 3 }] },
        { diff: 0.6, allies: [{ id: 'chick', lv: 4 }], foes: [{ id: 'bear', lv: 4 }, { id: 'penguin', lv: 4 }, { id: 'fox', lv: 4 }, { id: 'rabbit', lv: 4 }] },
        { diff: 0.65, boss: true, allies: [{ id: 'bear', lv: 4 }], foes: [{ id: 'elephant', lv: 5, boss: 2.8, name: '왕관 쿵쿵', hat: '👑' }, { id: 'penguin', lv: 3 }, { id: 'penguin', lv: 3 }], sub: '마지막 대장! 힘내요!' }
      ], hat: 'crown' }
  ];
  A.advKey = function (c, s) { return (c + 1) + '-' + (s + 1); };
  A.advStars = function (c, s) { return S.adv[A.advKey(c, s)] | 0; };
  A.advOpen = function (c, s) {
    if (c === 0 && s === 0) return true;
    if (s > 0) return A.advStars(c, s - 1) > 0;
    return A.advStars(c - 1, A.ADV[c - 1].stages.length - 1) > 0;
  };
  A.advNext = function () { // 아직 안 깬 첫 단계
    for (var c = 0; c < A.ADV.length; c++) for (var s = 0; s < A.ADV[c].stages.length; s++) if (!A.advStars(c, s)) return { c: c, s: s };
    return null;
  };
  // 판 결과 → 별과 선물. 별: 깨면 1, 체력 반 넘게 남기면 +1, 1분 안에 깨면 +1.
  A.advResult = function (c, s, res) {
    var out = { stars: 0, coins: 0, first: false, hat: null, best: A.advStars(c, s) };
    if (!res.win) { out.coins = 8 + res.kills * 2; return out; }
    out.stars = 1 + (res.hp >= 0.5 ? 1 : 0) + (res.time <= 60 ? 1 : 0);
    var st = A.ADV[c].stages[s];
    out.first = out.best === 0;
    out.coins = out.first ? 30 + c * 20 + s * 10 + (st.boss ? 100 : 0) : 12 + res.kills * 2;
    if (out.stars > out.best) { out.coins += (out.stars - Math.max(out.best, 0)) * 5; S.adv[A.advKey(c, s)] = out.stars; }
    if (st.boss && !A.hasHat(A.ADV[c].hat)) { A.giveHat(A.ADV[c].hat); out.hat = A.hatById(A.ADV[c].hat); }
    return out;
  };
  A.advTotalStars = function () { var n = 0; for (var k in S.adv) n += S.adv[k] | 0; return n; };

  // ---- 오늘의 미션 ----
  A.MISSIONS = [
    { id: 'play', t: '판 {n}번 하기', n: 3 },
    { id: 'ko', t: '상대를 {n}번 퐁!', n: 6 },
    { id: 'win', t: '1등·승리·클리어 {n}번', n: 1 },
    { id: 'cube', t: '힘 큐브 {n}개 줍기', n: 5 },
    { id: 'gem', t: '보석 {n}개 줍기', n: 10 },
    { id: 'sup', t: '필살기 {n}번 쓰기', n: 4 },
    { id: 'crate', t: '상자 {n}개 깨기', n: 4 },
    { id: 'adv', t: '모험 {n}판 하기', n: 2 }
  ];
  A.MISSION_COIN = 40;
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  A.checkDay = function () {
    var t = today();
    if (S.day === t) return false;
    S.day = t; S.dmP = [0, 0, 0]; S.dmC = [0, 0, 0]; S.dmBox = false; A.storeSave();
    return true;
  };
  A.todayMissions = function () { // 날짜로 정해지는 세 가지(서로 다르게)
    var h = 7, t = S.day || today(), i, out = [];
    for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    var pool = A.MISSIONS.slice();
    while (out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
    return out;
  };
  A.missionText = function (m) { return m.t.replace('{n}', m.n); };
  A.bump = function (id, n) { // 미션 진행
    A.checkDay();
    var ms = A.todayMissions(), ch = false;
    for (var i = 0; i < 3; i++) if (ms[i].id === id && S.dmP[i] < ms[i].n) { S.dmP[i] = Math.min(ms[i].n, S.dmP[i] + (n || 1)); ch = true; }
    return ch;
  };
  A.missionReady = function () { // 받을 수 있는 선물 개수
    A.checkDay();
    var ms = A.todayMissions(), n = 0;
    for (var i = 0; i < 3; i++) if (S.dmP[i] >= ms[i].n && !S.dmC[i]) n++;
    if (S.dmC[0] && S.dmC[1] && S.dmC[2] && !S.dmBox) n++;
    return n;
  };
  // 한 판 끝: { mode, good, kills, adv }
  A.Prog = {
    game: function (r) {
      A.bump('play');
      if (r.kills) A.bump('ko', r.kills);
      if (r.good) A.bump('win');
      if (r.mode === 'adv') A.bump('adv');
      A.storeSave();
    }
  };

  // 보물상자: 코인 또는 아직 없는 상자 모자
  A.openChest = function (big) {
    if (!A.hasHat('clover') && Math.random() < (big ? 0.5 : 0.3)) { A.giveHat('clover'); A.storeSave(); return { hat: A.hatById('clover') }; }
    var c = (big ? 120 : 60) + Math.floor(Math.random() * (big ? 9 : 7)) * 10;
    S.coins += c; A.storeSave();
    return { coins: c };
  };

  // ---- 트로피 길 ----
  A.ROAD = [
    { at: 10, coins: 50 }, { at: 20, ch: 'fox' }, { at: 35, coins: 80 }, { at: 50, ch: 'elephant' },
    { at: 70, chest: 1 }, { at: 90, ch: 'chick' }, { at: 120, hat: 'star' }, { at: 140, ch: 'penguin' },
    { at: 170, coins: 150 }, { at: 200, hat: 'snow' }, { at: 250, chest: 2 }, { at: 300, hat: 'rainbow' }
  ];
  A.roadClaimed = function (r) { return !!r.ch || S.road.indexOf(r.at) >= 0; };
  A.roadReady = function () {
    var n = 0;
    for (var i = 0; i < A.ROAD.length; i++) if (S.trophies >= A.ROAD[i].at && !A.roadClaimed(A.ROAD[i])) n++;
    return n;
  };
  A.claimRoad = function (r) { // 반환: 무엇을 받았는지
    if (S.trophies < r.at || A.roadClaimed(r)) return null;
    S.road.push(r.at);
    var got = {};
    if (r.coins) { S.coins += r.coins; got.coins = r.coins; }
    if (r.hat) { A.giveHat(r.hat); got.hat = A.hatById(r.hat); }
    A.storeSave();
    if (r.chest) got.chest = A.openChest(r.chest === 2);
    return got;
  };

  A.checkDay();
})();
