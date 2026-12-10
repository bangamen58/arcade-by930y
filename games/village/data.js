// 꼬마 왕국 — 건물·병사·할 일 자료. 이름과 수치는 전부 이 게임에서 새로 지은 것.
(function () {
  var V = (window.V = window.V || {});
  V.N = 26;      // 땅 한 변(칸)
  V.B0 = 2;      // 지을 수 있는 곳: B0 ≤ 칸 < B1
  V.B1 = 24;
  V.MAXHQ = 8;

  V.RES = {
    fruit: { name: '열매', icon: '🍎', color: '#e8503a' },
    dew: { name: '이슬', icon: '💧', color: '#2f9fe8' },
    gem: { name: '반짝 보석', icon: '💎', color: '#b05cf0' }
  };

  // cnt: 성 레벨 1~8 일 때 지을 수 있는 개수.  cost/time: 1레벨 값(올릴수록 늘어남).
  V.BLD = {
    hq: { name: '꼬마 성', w: 3, cat: 'base', hp: 520, res: 'fruit', cnt: [1, 1, 1, 1, 1, 1, 1, 1], maxLv: 8,
      costs: [0, 250, 900, 2500, 6000, 14000, 30000, 60000], times: [0, 20, 90, 300, 720, 1500, 2700, 5400],
      desc: '왕국의 중심이에요. 성을 올리면 새 건물을 더 많이 지을 수 있어요. 열매와 이슬도 조금 보관해요.' },
    farm: { name: '열매 농장', w: 2, cat: 'res', hp: 110, res: 'dew', cost: 50, time: 3, cnt: [1, 2, 2, 3, 3, 4, 4, 5], prod: 'fruit',
      desc: '시간이 지나면 열매가 열려요. 톡 눌러서 모아요.' },
    well: { name: '이슬 샘', w: 2, cat: 'res', hp: 110, res: 'fruit', cost: 50, time: 3, cnt: [1, 2, 2, 3, 3, 4, 4, 5], prod: 'dew',
      desc: '맑은 이슬이 퐁퐁 솟아요. 톡 눌러서 모아요.' },
    fstore: { name: '열매 창고', w: 2, cat: 'res', hp: 170, res: 'dew', cost: 80, time: 4, cnt: [1, 1, 1, 2, 2, 2, 3, 3], store: 'fruit',
      desc: '열매를 더 많이 쌓아 둘 수 있어요.' },
    dstore: { name: '이슬 항아리', w: 2, cat: 'res', hp: 170, res: 'fruit', cost: 80, time: 4, cnt: [1, 1, 1, 2, 2, 2, 3, 3], store: 'dew',
      desc: '이슬을 더 많이 담아 둘 수 있어요.' },
    barracks: { name: '훈련소', w: 2, cat: 'army', hp: 160, res: 'fruit', cost: 100, time: 4, cnt: [1, 1, 1, 1, 1, 1, 1, 1], maxLv: 7,
      desc: '병사를 훈련해요. 훈련소를 올리면 새로운 병사가 나와요.' },
    camp: { name: '모닥불 쉼터', w: 3, cat: 'army', hp: 150, res: 'dew', cost: 120, time: 5, cnt: [1, 1, 2, 2, 2, 2, 3, 3],
      desc: '훈련을 마친 병사들이 쉬는 곳이에요. 올리면 병사를 더 많이 데리고 있을 수 있어요.' },
    lab: { name: '마법 책방', w: 2, cat: 'army', hp: 150, res: 'dew', cost: 400, time: 20, cnt: [0, 0, 1, 1, 1, 1, 1, 1], maxLv: 6,
      desc: '병사를 연구해서 더 튼튼하고 세게 만들어요.' },
    hut: { name: '일꾼 오두막', w: 2, cat: 'base', hp: 90, res: 'gem', cnt: [2, 2, 3, 3, 4, 4, 4, 4], maxLv: 1, gemCost: [0, 0, 15, 40],
      desc: '일꾼 한 명이 살아요. 일꾼이 많으면 여러 건물을 한꺼번에 지을 수 있어요.' },
    tower: { name: '돌멩이 탑', w: 2, cat: 'def', hp: 190, res: 'fruit', cost: 120, time: 5, cnt: [1, 2, 2, 3, 3, 4, 4, 5],
      def: { range: 5, dmg: 12, cd: 0.8, air: 1, ground: 1 },
      desc: '가까이 온 상대 하나에게 돌멩이를 빠르게 던져요. 땅과 하늘 모두 맞혀요.' },
    cannon: { name: '호박 대포', w: 2, cat: 'def', hp: 180, res: 'fruit', cost: 220, time: 8, cnt: [0, 1, 1, 2, 2, 3, 3, 3],
      def: { range: 6, min: 1.6, dmg: 13, cd: 2.4, splash: 1.0, air: 0, ground: 1 },
      desc: '커다란 호박을 쏴서 모여 있는 병사를 한꺼번에 맞혀요. 하늘은 못 맞히고, 바로 앞도 못 맞혀요.' },
    rocket: { name: '폭죽 탑', w: 2, cat: 'def', hp: 170, res: 'fruit', cost: 350, time: 12, cnt: [0, 0, 1, 1, 2, 2, 3, 3],
      def: { range: 7, dmg: 26, cd: 1.0, air: 1, ground: 0 },
      desc: '하늘을 나는 병사만 노려요. 아주 멀리까지 폭죽을 쏴요.' },
    bell: { name: '번개 종탑', w: 2, cat: 'def', hp: 160, res: 'fruit', cost: 700, time: 20, cnt: [0, 0, 0, 1, 1, 1, 2, 2],
      def: { range: 6.5, dmg: 110, cd: 4.2, air: 1, ground: 1, strong: 1 },
      desc: '종이 울리면 번개가 쾅! 느리지만 아주 세요. 가장 튼튼한 병사를 먼저 노려요.' },
    fount: { name: '물총 분수', w: 2, cat: 'def', hp: 210, res: 'fruit', cost: 900, time: 25, cnt: [0, 0, 0, 0, 1, 1, 2, 2],
      def: { range: 2.8, dmg: 4, cd: 0.5, air: 1, ground: 1, all: 1, slow: 1 },
      desc: '둘레에 있는 병사 모두에게 물을 뿌려요. 물에 맞으면 느려져요.' },
    spring: { name: '통통 발판', w: 1, cat: 'trap', hp: 1, res: 'fruit', cost: 150, time: 2, cnt: [0, 0, 1, 2, 2, 3, 3, 4], maxLv: 4,
      desc: '숨어 있다가 밟은 병사 몇 명을 멀리 통! 튕겨 보내요. 상대 눈에는 안 보여요.' },
    bomb: { name: '펑 호박', w: 1, cat: 'trap', hp: 1, res: 'fruit', cost: 100, time: 2, cnt: [0, 1, 2, 2, 3, 4, 4, 5], maxLv: 6,
      desc: '숨어 있다가 병사가 가까이 오면 펑! 터져요. 상대 눈에는 안 보여요.' },
    wall: { name: '울타리', w: 1, cat: 'wall', hp: 230, res: 'fruit', cost: 20, time: 0, cnt: [0, 10, 20, 30, 40, 50, 60, 70], maxLv: 6,
      desc: '병사가 지나가지 못하게 막아요. 이어서 둘러 세우면 좋아요.' },
    flower: { name: '꽃밭', w: 1, cat: 'deco', hp: 1, res: 'fruit', cost: 30, time: 0, cnt: [4, 6, 8, 10, 12, 12, 12, 12], maxLv: 1, desc: '알록달록 꽃밭이에요.' },
    tree: { name: '둥근 나무', w: 1, cat: 'deco', hp: 1, res: 'fruit', cost: 40, time: 0, cnt: [4, 6, 8, 10, 12, 12, 12, 12], maxLv: 1, desc: '그늘이 시원한 나무예요.' },
    lamp: { name: '가로등', w: 1, cat: 'deco', hp: 1, res: 'dew', cost: 60, time: 0, cnt: [2, 3, 4, 5, 6, 6, 6, 6], maxLv: 1, desc: '밤길을 밝혀 줘요.' },
    flag: { name: '왕국 깃발', w: 1, cat: 'deco', hp: 1, res: 'dew', cost: 80, time: 0, cnt: [1, 2, 2, 3, 3, 4, 4, 4], maxLv: 1, desc: '우리 왕국 깃발이 펄럭여요.' },
    statue: { name: '황금 도토리상', w: 1, cat: 'deco', hp: 1, res: 'gem', cost: 20, time: 0, cnt: [0, 1, 1, 1, 2, 2, 2, 2], maxLv: 1, desc: '반짝반짝 자랑거리!' },
    pinw: { name: '바람개비', w: 1, cat: 'deco', hp: 1, res: 'fruit', cost: 50, time: 0, cnt: [2, 3, 4, 4, 5, 5, 6, 6], maxLv: 1, desc: '바람이 불면 뱅글뱅글 돌아요.' },
    snowman: { name: '눈사람', w: 1, cat: 'deco', hp: 1, res: 'dew', cost: 70, time: 0, cnt: [1, 2, 2, 3, 3, 3, 4, 4], maxLv: 1, desc: '목도리를 두른 꼬마 눈사람이에요. 녹지 않아요!' },
    mushH: { name: '버섯 집', w: 1, cat: 'deco', hp: 1, res: 'dew', cost: 150, time: 0, cnt: [0, 1, 1, 2, 2, 2, 3, 3], maxLv: 1, desc: '빨간 버섯 지붕 아래 작은 친구가 살아요. 굴뚝에서 연기가 몽글몽글.' },
    rockO: { name: '바윗돌', w: 1, cat: 'obst', hp: 1, res: 'fruit', cost: 40, time: 0, cnt: [0, 0, 0, 0, 0, 0, 0, 0], maxLv: 1, desc: '치우면 반짝 보석이 나올지도 몰라요.' },
    bushO: { name: '덤불', w: 1, cat: 'obst', hp: 1, res: 'fruit', cost: 25, time: 0, cnt: [0, 0, 0, 0, 0, 0, 0, 0], maxLv: 1, desc: '치우면 반짝 보석이 나올지도 몰라요.' }
  };
  V.SHOP = [
    { name: '모으기', ids: ['farm', 'well', 'fstore', 'dstore', 'hut'] },
    { name: '병사', ids: ['barracks', 'camp', 'lab'] },
    { name: '지키기', ids: ['tower', 'cannon', 'rocket', 'bell', 'fount', 'wall', 'bomb', 'spring'] },
    { name: '꾸미기', ids: ['flower', 'tree', 'lamp', 'flag', 'statue', 'pinw', 'snowman', 'mushH'] }
  ];

  // pref: any 아무 건물 / def 지키는 건물 먼저 / res 자원 건물 먼저 / wall 울타리 / heal 친구 치료
  V.TROOP = {
    pea: { name: '콩알 병사', hp: 50, dmg: 9, cd: 1.0, range: 0.5, spd: 2.2, house: 1, res: 'fruit', cost: 20, time: 4, pref: 'any', unlock: 1,
      desc: '값싸고 씩씩해요. 가까이 가서 나무칼로 톡톡 때려요.' },
    sling: { name: '새총 꼬마', hp: 26, dmg: 8, cd: 1.0, range: 3.2, spd: 2.4, house: 1, res: 'fruit', cost: 35, time: 6, pref: 'any', unlock: 1,
      desc: '멀리서 새총을 쏴요. 울타리 너머도 맞히지만 몸은 약해요.' },
    rock: { name: '바위 덩치', hp: 330, dmg: 24, cd: 2.0, range: 0.6, spd: 1.35, house: 5, res: 'fruit', cost: 160, time: 20, pref: 'def', unlock: 2,
      desc: '아주 튼튼해요. 지키는 건물부터 찾아가서 대신 맞아 줘요.' },
    boom: { name: '펑펑이', hp: 24, dmg: 10, cd: 1.0, range: 0.5, spd: 2.9, house: 2, res: 'fruit', cost: 80, time: 10, pref: 'wall', unlock: 3, wallMul: 40, splash: 1.3,
      desc: '폭죽 통을 들고 울타리로 달려가 펑! 길을 뚫어 줘요.' },
    thief: { name: '날쌘돌이', hp: 32, dmg: 11, cd: 0.9, range: 0.5, spd: 3.7, house: 1, res: 'dew', cost: 30, time: 6, pref: 'res', unlock: 3, resMul: 2,
      desc: '아주 빨라요. 농장·샘·창고만 골라 털어요(자원 건물엔 두 배).' },
    cloud: { name: '솜구름 기사', hp: 120, dmg: 34, cd: 2.4, range: 0.7, spd: 1.5, house: 5, res: 'dew', cost: 220, time: 30, pref: 'def', unlock: 4, air: 1, splash: 0.7,
      desc: '구름을 타고 날아요. 울타리를 넘어가 지키는 건물에 물풍선을 떨어뜨려요.' },
    wiz: { name: '반짝 마법사', hp: 42, dmg: 30, cd: 1.5, range: 2.8, spd: 2.0, house: 4, res: 'dew', cost: 180, time: 25, pref: 'any', unlock: 5, splash: 0.9,
      desc: '반짝 구슬을 날려 둘레까지 한꺼번에 때려요. 몸은 약해요.' },
    heal: { name: '치료 요정', hp: 95, dmg: 0, heal: 16, cd: 1.0, range: 2.4, spd: 2.0, house: 8, res: 'dew', cost: 400, time: 45, pref: 'heal', unlock: 6, air: 1, splash: 1.6,
      desc: '하늘에서 따라다니며 땅 위 친구들의 힘을 채워 줘요. 싸우지는 못해요.' },
    bear: { name: '곰 대장', hp: 950, dmg: 90, cd: 1.6, range: 0.7, spd: 1.4, house: 18, res: 'dew', cost: 900, time: 90, pref: 'any', unlock: 7, splash: 0.6,
      desc: '느리지만 아주 세고 튼튼한 대장이에요. 큰 망치를 쿵!' }
  };
  V.TROOP_IDS = ['pea', 'sling', 'rock', 'boom', 'thief', 'cloud', 'wiz', 'heal', 'bear'];
  V.MAXRESEARCH = 6;

  function r5(v) { return v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50; }
  V.bMaxLv = function (t, hq) { var d = V.BLD[t]; return Math.min(d.maxLv || V.MAXHQ, t === 'hq' ? V.MAXHQ : hq); };
  // lv 레벨이 되는 데 드는 값
  V.bCost = function (t, lv) {
    var d = V.BLD[t];
    if (d.costs) return d.costs[lv - 1] || 0;
    if (t === 'hut') return 0;
    return r5(d.cost * Math.pow(t === 'wall' ? 2.4 : 2.05, lv - 1));
  };
  V.bTime = function (t, lv) { // 초
    var d = V.BLD[t];
    if (d.times) return d.times[lv - 1] || 0;
    if (!d.time) return 0;
    return Math.min(5400, Math.round(d.time * Math.pow(2.6, lv - 1)));
  };
  V.bHp = function (t, lv) { return Math.round(V.BLD[t].hp * Math.pow(t === 'wall' ? 1.32 : 1.2, lv - 1)); };
  V.bDmg = function (t, lv) { return V.BLD[t].def.dmg * Math.pow(1.2, lv - 1); };
  V.prodRate = function (lv) { return 40 * Math.pow(1.4, lv - 1); };          // 1분에
  V.prodCap = function (lv) { return Math.round(V.prodRate(lv) * 20); };
  V.storeCap = function (lv) { return r5(1500 * Math.pow(1.65, lv - 1)); };
  V.hqCap = function (lv) { return 1000 + 500 * lv; };
  V.campCapOf = function (lv) { return 12 + 3 * (lv - 1); };
  V.tHp = function (t, lv) { return Math.round(V.TROOP[t].hp * Math.pow(1.13, lv - 1)); };
  V.tDmg = function (t, lv) { return (V.TROOP[t].dmg || V.TROOP[t].heal) * Math.pow(1.13, lv - 1); };
  V.researchCost = function (t, lv) { return r5((100 + V.TROOP[t].cost * 4) * Math.pow(1.9, lv - 2)); };
  V.researchTime = function (t, lv) { return Math.min(5400, Math.round(20 * Math.pow(2.5, lv - 2))); };
  V.trapDmg = function (lv) { return 32 * Math.pow(1.22, lv - 1); };
  V.springCap = function (lv) { return 2 + lv; };

  V.fmt = function (n) {
    n = Math.floor(n);
    if (n >= 100000) return Math.floor(n / 10000) + '만';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  V.fmtTime = function (s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + '초';
    if (s < 3600) return Math.floor(s / 60) + '분' + (s % 60 ? ' ' + (s % 60) + '초' : '');
    return Math.floor(s / 3600) + '시간' + (Math.floor(s % 3600 / 60) ? ' ' + Math.floor(s % 3600 / 60) + '분' : '');
  };

  // 할 일 목록. stat(S) 가 need 이상이면 보상을 받을 수 있다.
  function cnt(t) { return function (S) { var n = 0; S.b.forEach(function (b) { if (b.t === t && b.lv > 0) n++; }); return n; }; }
  function st(k) { return function (S) { return S.stat[k] || 0; }; }
  function hq(S) { return V.hqLv(); }
  V.QUESTS = [
    { id: 'farm', text: '열매 농장 짓기', need: 1, stat: cnt('farm'), rw: { gem: 2, dew: 100 } },
    { id: 'well', text: '이슬 샘 짓기', need: 1, stat: cnt('well'), rw: { gem: 2, fruit: 100 } },
    { id: 'train5', text: '병사 5명 훈련하기', need: 5, stat: st('trained'), rw: { gem: 2, fruit: 100 } },
    { id: 'story1', text: '이야기 1판 깨기', need: 1, stat: st('storyClear'), rw: { gem: 3 } },
    { id: 'tower', text: '돌멩이 탑 짓기', need: 1, stat: cnt('tower'), rw: { gem: 2 } },
    { id: 'hq2', text: '꼬마 성 2레벨', need: 2, stat: hq, rw: { gem: 5, fruit: 300, dew: 300 } },
    { id: 'wall10', text: '울타리 10개 세우기', need: 10, stat: cnt('wall'), rw: { gem: 4 } },
    { id: 'raid1', text: '습격에서 이기기', need: 1, stat: st('raidWin'), rw: { gem: 3 } },
    { id: 'clean3', text: '바윗돌·덤불 3개 치우기', need: 3, stat: st('cleaned'), rw: { gem: 4 } },
    { id: 'collect', text: '열매 3,000개 모으기', need: 3000, stat: st('gotFruit'), rw: { gem: 4 } },
    { id: 'hq3', text: '꼬마 성 3레벨', need: 3, stat: hq, rw: { gem: 8, fruit: 800, dew: 800 } },
    { id: 'lab', text: '마법 책방에서 연구 한 번', need: 1, stat: st('research'), rw: { gem: 5 } },
    { id: 'star15', text: '이야기 별 15개', need: 15, stat: st('storyStars'), rw: { gem: 8 } },
    { id: 'raid5', text: '습격에서 5번 이기기', need: 5, stat: st('raidWin'), rw: { gem: 6 } },
    { id: 'train50', text: '병사 50명 훈련하기', need: 50, stat: st('trained'), rw: { gem: 5 } },
    { id: 'defend', text: '내 마을 한 번 지켜 내기', need: 1, stat: st('defended'), rw: { gem: 6 } },
    { id: 'hq5', text: '꼬마 성 5레벨', need: 5, stat: hq, rw: { gem: 15, fruit: 3000, dew: 3000 } },
    { id: 'tro200', text: '트로피 200개', need: 200, stat: function (S) { return S.tro; }, rw: { gem: 10 } },
    { id: 'star40', text: '이야기 별 40개', need: 40, stat: st('storyStars'), rw: { gem: 15 } },
    { id: 'raid20', text: '습격에서 20번 이기기', need: 20, stat: st('raidWin'), rw: { gem: 12 } },
    { id: 'hq8', text: '꼬마 성 8레벨', need: 8, stat: hq, rw: { gem: 30 } },
    { id: 'star72', text: '이야기 별 72개 전부', need: 72, stat: st('storyStars'), rw: { gem: 40 } }
  ];

  // 땅 무늬(테마). 보기만 바뀌고 규칙·수치는 그대로다. lock: 내 마을에서 고를 수 있게 되는 성 레벨.
  V.THEMES = {
    meadow: { id: 'meadow', name: '풀밭 섬', icon: '🌿', lock: 1,
      g: ['#99d761', '#93d25c', '#83c653', '#7ec24f', '#86c955'], patch: ['rgba(255,255,150,.09)', 'rgba(20,100,40,.07)', 'rgba(120,220,90,.1)'],
      cl: ['#b98452', '#a59c92', '#6fb347'], cr: ['#96673e', '#847c75', '#5a9c3b'], moss: 'rgba(90,160,80,.3)', edge: 'rgba(40,110,40,.16)',
      tuft: ['rgba(50,130,40,.5)', 'rgba(200,240,130,.55)'], peb: ['#b9bec6', '#cfc8ba'], flowers: ['#ffffff', '#ffe14a', '#ffb3cf', '#c9a8ff', '#ff8f6a'], nFl: 58,
      path: ['rgba(110,150,60,.32)', '#c7a76e', '#dbbf89'], pad: 'rgba(190,160,100,.5)', dust: '#d9cfc0',
      sea: ['#62cdf2', '#3fb0e8', '#2c95da'], shallow: 'rgba(180,250,240,.3)', ring: 'rgba(150,245,235,.055)',
      leaf: '#58b04a', tint: 'rgba(255,246,214,.05)', amb: 'bfly' },
    blossom: { id: 'blossom', name: '벚꽃 동산', icon: '🌸', lock: 2,
      g: ['#a6dd72', '#a0d86c', '#93cf63', '#8ecb5e', '#97d067'], patch: ['rgba(255,200,230,.14)', 'rgba(30,110,60,.06)', 'rgba(255,255,200,.1)'],
      cl: ['#c08e66', '#b3a2a8', '#7cbf5a'], cr: ['#9b6f4d', '#91808a', '#66a948'], moss: 'rgba(255,170,210,.25)', edge: 'rgba(60,120,60,.14)',
      tuft: ['rgba(60,140,60,.45)', 'rgba(230,250,170,.5)'], peb: ['#d4ccd8', '#e8dccf'], flowers: ['#ffffff', '#ffc4dc', '#ff9cc4', '#fff0f6', '#ffd6e6'], nFl: 70,
      path: ['rgba(140,120,90,.28)', '#d6b38a', '#ecd3ab'], pad: 'rgba(215,180,140,.5)', dust: '#f0dccf',
      sea: ['#7ad6f4', '#52bcec', '#3a9edc'], shallow: 'rgba(200,250,245,.32)', ring: 'rgba(170,240,240,.06)',
      leaf: '#ffb0cf', tint: 'rgba(255,214,232,.07)', amb: 'petal' },
    autumn: { id: 'autumn', name: '단풍 숲', icon: '🍁', lock: 3,
      g: ['#c6c25e', '#bfbb57', '#b3ab4c', '#aea647', '#b8b252'], patch: ['rgba(240,140,40,.12)', 'rgba(110,70,20,.08)', 'rgba(255,220,100,.1)'],
      cl: ['#a8703f', '#9a8d80', '#a89a3a'], cr: ['#875630', '#7c7066', '#8e8030'], moss: 'rgba(200,120,40,.28)', edge: 'rgba(110,80,30,.18)',
      tuft: ['rgba(140,110,30,.5)', 'rgba(250,220,120,.5)'], peb: ['#b8aca0', '#d1c2a8'], flowers: ['#ffe14a', '#ff9a3a', '#ffffff', '#e8603a', '#ffcf6a'], nFl: 26,
      path: ['rgba(120,90,40,.3)', '#c09a64', '#d8b886'], pad: 'rgba(170,130,80,.5)', dust: '#d9c3a0',
      sea: ['#5cc4da', '#3aa4cc', '#2a86ba'], shallow: 'rgba(170,240,225,.28)', ring: 'rgba(140,230,220,.05)',
      leaf: '#f08a2c', tint: 'rgba(255,190,110,.08)', amb: 'leaf' },
    desert: { id: 'desert', name: '모래 오아시스', icon: '🏜️', lock: 4,
      g: ['#f2d898', '#eed292', '#e4c27e', '#dfbc78', '#e9ca88'], patch: ['rgba(255,255,220,.14)', 'rgba(170,110,50,.08)', 'rgba(255,200,120,.1)'],
      cl: ['#e0a860', '#d49a62', '#f0cf88'], cr: ['#c08848', '#b07e52', '#d9b470'], moss: 'rgba(255,230,170,.3)', edge: 'rgba(170,110,40,.18)',
      tuft: ['rgba(150,130,50,.5)', 'rgba(200,180,90,.5)'], peb: ['#d9b48a', '#c99f74'], flowers: null, nFl: 0,
      path: ['rgba(180,120,60,.22)', '#d9b077', '#e8c896'], pad: 'rgba(200,150,90,.45)', dust: '#f0d7a8',
      sea: ['#66e0e0', '#36c2d2', '#1fa2c2'], shallow: 'rgba(200,255,235,.36)', ring: 'rgba(170,255,235,.07)',
      leaf: '#4fb04a', tint: 'rgba(255,214,150,.08)', amb: 'sand', pond: [1.0, 7.2] },
    snow: { id: 'snow', name: '눈꽃 마을', icon: '❄️', lock: 5,
      g: ['#f2f7fd', '#ebf2fa', '#e0eaf5', '#dbe6f2', '#e6eef8'], patch: ['rgba(190,215,245,.22)', 'rgba(255,255,255,.4)', 'rgba(170,200,235,.14)'],
      cl: ['#c9d8ea', '#9aa8bc', '#ffffff'], cr: ['#a9bcd4', '#7f8ea4', '#eef4fb'], moss: 'rgba(255,255,255,.45)', edge: 'rgba(120,150,200,.2)',
      tuft: ['rgba(150,175,210,.45)', 'rgba(255,255,255,.8)'], peb: ['#aeb8c8', '#c6cfdc'], flowers: null, nFl: 0,
      path: ['rgba(140,170,210,.22)', '#c8d4e4', '#dde6f1'], pad: 'rgba(170,190,215,.45)', dust: '#ffffff',
      sea: ['#a8def2', '#78c2e6', '#5aa2d2'], shallow: 'rgba(230,250,255,.4)', ring: 'rgba(220,245,255,.07)',
      leaf: '#3f8f5a', tint: 'rgba(210,230,255,.08)', amb: 'snow', pond: [24.9, 17.5] }
  };
  V.THEME_IDS = ['meadow', 'blossom', 'autumn', 'desert', 'snow'];
  V.themeOf = function (id) { return V.THEMES[id] || V.THEMES.meadow; };

  // 씨앗으로 정해지는 난수(같은 씨앗 = 같은 결과). 습격 다시 보기에 쓴다.
  V.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
})();
