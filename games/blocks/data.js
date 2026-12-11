// 블록 세상 — 블록·물건·만들기·할 일 자료.
(function () {
  var BW = (window.BW = window.BW || {});
  var B = (BW.blocks = []);   // 번호 → 블록 (번호 순서는 저장과 맞물려 있어 바꾸지 않는다. 새 블록은 맨 뒤에)
  var ID = (BW.ID = {});      // 이름표 → 번호
  var IT = (BW.items = {});   // 이름표 → 물건

  // solid: 몸이 막힘, opaque: 빛을 막음, hard: 맨손으로 캐는 데 걸리는 초, tool/tier: 맞는 도구와 꼭 필요한 단계
  function blk(key, name, o) {
    o = o || {};
    o.id = B.length; o.key = key; o.name = name;
    B.push(o); ID[key] = o.id;
    if (!o.noItem) IT[key] = { key: key, name: name, block: o.id, stack: 99, only: o.only };
    return o;
  }
  function item(key, name, o) {
    o = o || {};
    o.key = key; o.name = name; if (!o.stack) o.stack = 99;
    IT[key] = o;
  }

  blk('air', '빈 곳', { noItem: 1, pass: 1 });
  blk('grass', '풀밭', { solid: 1, opaque: 1, hard: 0.6, tool: 'shovel', drop: 'dirt' });
  blk('dirt', '흙', { solid: 1, opaque: 1, hard: 0.5, tool: 'shovel' });
  blk('stone', '돌', { solid: 1, opaque: 1, hard: 1.6, tool: 'pick', tier: 1 });
  blk('sand', '모래', { solid: 1, opaque: 1, hard: 0.45, tool: 'shovel' });
  blk('water', '물', { pass: 1, liquid: 1, only: 'free' });
  blk('trunk', '나무 줄기', { pass: 1, hard: 1.2, tool: 'axe', drop: 'log', noItem: 1 });
  blk('leaves', '나뭇잎', { pass: 1, hard: 0.25 });
  blk('snow', '눈', { solid: 1, opaque: 1, hard: 0.4, tool: 'shovel' });
  blk('ice', '얼음', { solid: 1, hard: 0.7, tool: 'pick' });
  blk('cactus', '선인장', { solid: 1, hard: 0.5, plant: 1 });
  blk('ore_coal', '석탄 박힌 돌', { solid: 1, opaque: 1, hard: 2, tool: 'pick', tier: 1, drop: 'coal', only: 'free' });
  blk('ore_iron', '철 박힌 돌', { solid: 1, opaque: 1, hard: 2.6, tool: 'pick', tier: 2, drop: 'raw_iron', only: 'free' });
  blk('ore_gold', '금 박힌 돌', { solid: 1, opaque: 1, hard: 3, tool: 'pick', tier: 3, drop: 'raw_gold', only: 'free' });
  blk('ore_gem', '별보석 박힌 돌', { solid: 1, opaque: 1, hard: 3.6, tool: 'pick', tier: 3, drop: 'gem', only: 'free' });
  blk('bedrock', '바닥돌', { solid: 1, opaque: 1, hard: 0, noItem: 1 });
  blk('log', '통나무', { solid: 1, opaque: 1, hard: 1.2, tool: 'axe' });
  blk('plank', '판자', { solid: 1, opaque: 1, hard: 1, tool: 'axe' });
  blk('bench', '작업대', { solid: 1, opaque: 1, hard: 1.2, tool: 'axe', act: 1 });
  blk('furnace', '화로', { solid: 1, opaque: 1, hard: 2, tool: 'pick', tier: 1, act: 1, light: 9 });
  blk('chest', '상자', { solid: 1, hard: 1.2, tool: 'axe', act: 1 });
  blk('torch', '횃불', { pass: 1, hard: 0.1, light: 14 });
  blk('door', '문', { solid: 1, hard: 0.8, tool: 'axe', act: 1 });
  blk('door_open', '열린 문', { pass: 1, hard: 0.8, tool: 'axe', act: 1, drop: 'door', noItem: 1 });
  blk('ladder', '사다리', { pass: 1, climb: 1, hard: 0.5, tool: 'axe' });
  blk('glass', '유리', { solid: 1, hard: 0.4 });
  blk('bed', '침대', { pass: 1, hard: 0.6, act: 1 });
  blk('brick', '돌벽돌', { solid: 1, opaque: 1, hard: 1.8, tool: 'pick', tier: 1 });
  blk('bush', '열매 덤불', { pass: 1, hard: 0.4, act: 1, plant: 1 });
  blk('bush_empty', '빈 덤불', { pass: 1, hard: 0.4, plant: 1, drop: 'bush', noItem: 1 });
  blk('flower_r', '빨간 꽃', { pass: 1, hard: 0.1, plant: 1 });
  blk('flower_y', '노란 꽃', { pass: 1, hard: 0.1, plant: 1 });
  blk('flower_b', '파란 꽃', { pass: 1, hard: 0.1, plant: 1 });
  blk('sandstone', '모래돌', { solid: 1, opaque: 1, hard: 1.4, tool: 'pick', tier: 1 });
  blk('mushroom', '버섯', { pass: 1, hard: 0.1, plant: 1 });
  blk('sapling', '묘목', { pass: 1, hard: 0.1, plant: 1 });
  blk('snowleaf', '눈 덮인 잎', { pass: 1, hard: 0.25 });
  blk('lamp', '보석등', { solid: 1, hard: 0.5, light: 15 });
  blk('iron_block', '철 블록', { solid: 1, opaque: 1, hard: 2.4, tool: 'pick', tier: 2 });
  blk('gold_block', '금 블록', { solid: 1, opaque: 1, hard: 2.4, tool: 'pick', tier: 2 });
  blk('gem_block', '별보석 블록', { solid: 1, opaque: 1, hard: 2.4, tool: 'pick', tier: 2 });
  blk('red_block', '빨간 벽돌', { solid: 1, opaque: 1, hard: 1.8, tool: 'pick', tier: 1 });
  blk('yellow_block', '노란 벽돌', { solid: 1, opaque: 1, hard: 1.8, tool: 'pick', tier: 1 });
  blk('blue_block', '파란 벽돌', { solid: 1, opaque: 1, hard: 1.8, tool: 'pick', tier: 1 });
  // ── 새 땅 (꽃동산·버섯 숲·야자 섬·단풍 숲)과 꾸미기 블록. 저장 번호가 바뀌지 않게 꼭 맨 뒤에만 붙인다 ──
  blk('blossom', '꽃잎 잎사귀', { pass: 1, hard: 0.25 });
  blk('flower_p', '분홍 꽃', { pass: 1, hard: 0.1, plant: 1 });
  blk('moss', '이끼 땅', { solid: 1, opaque: 1, hard: 0.6, tool: 'shovel', drop: 'dirt' });
  blk('mush_stem', '큰 버섯 기둥', { pass: 1, hard: 0.8, tool: 'axe' });
  blk('mush_cap', '빨간 버섯 갓', { solid: 1, hard: 0.5, tool: 'axe' });
  blk('mush_cap_b', '파란 버섯 갓', { solid: 1, hard: 0.5, tool: 'axe' });
  blk('glowshroom', '반짝 버섯', { pass: 1, hard: 0.1, plant: 1, light: 8 });
  blk('palm', '야자 줄기', { pass: 1, hard: 1.2, tool: 'axe', drop: 'log', noItem: 1 });
  blk('palm_leaf', '야자잎', { pass: 1, hard: 0.25 });
  blk('coral', '산호', { pass: 1, hard: 0.3, plant: 1 });
  blk('maple', '단풍잎', { pass: 1, hard: 0.25 });
  blk('pumpkin', '호박', { solid: 1, hard: 0.8, tool: 'axe' });
  blk('crystal', '수정', { pass: 1, hard: 0.6, tool: 'pick', plant: 1, light: 6 });
  blk('pink_block', '분홍 벽돌', { solid: 1, opaque: 1, hard: 1.8, tool: 'pick', tier: 1 });
  blk('fence', '울타리', { pass: 1, hard: 0.6, tool: 'axe' });
  blk('flowerpot', '화분', { pass: 1, hard: 0.2 });
  // ── 3장 이야기: 동굴 보물 상자와 로켓 (맨 뒤에만 붙인다) ──
  blk('treasure', '보물 상자', { pass: 1, hard: 0.3, act: 1, light: 7, noItem: 1 });
  blk('rocket', '별나라 로켓', { pass: 1, hard: 1.5, tool: 'pick', act: 1 });

  IT.mushroom.food = 1;

  item('stick', '막대');
  item('coal', '석탄');
  item('raw_iron', '철광석');
  item('iron', '철 덩이');
  item('raw_gold', '금광석');
  item('gold', '금 덩이');
  item('gem', '별보석');
  item('apple', '사과', { food: 2 });
  item('berry', '열매', { food: 1 });
  item('jelly', '말랑 젤리', { food: 2 });
  item('baked_apple', '사과 파이', { food: 5, heal: 1 });
  item('baked_mushroom', '버섯 꼬치', { food: 4, heal: 1 });
  item('gold_apple', '황금 사과', { food: 10, heal: 10 });
  var tiers = [['wood', '나무', 1], ['stone', '돌', 2], ['iron', '철', 3]];
  var kinds = [['pick', '곡괭이'], ['axe', '도끼'], ['shovel', '삽']];
  tiers.forEach(function (t) {
    kinds.forEach(function (k) {
      item(k[0] + '_' + t[0], t[1] + ' ' + k[1], { tool: k[0], tier: t[2], stack: 1 });
    });
  });
  item('pick_gem', '별보석 곡괭이', { tool: 'pick', tier: 4, stack: 1 });
  item('hammer', '뿅망치', { stack: 1, bonk: 3 });

  // 땅 이름 (world.biome 번호 순서). 0~2 는 처음부터 있던 땅
  BW.BIOMES = ['🌳 초록 숲', '🏜️ 모래 사막', '❄️ 눈 나라', '🌸 꽃동산', '🍄 버섯 숲', '🏝️ 야자 섬', '🍁 단풍 숲'];

  BW.SPEED =[1, 2, 3.5, 5.5, 9];               // 도구 단계별 캐는 빠르기
  BW.PICK_NAME = ['', '나무 곡괭이', '돌 곡괭이', '철 곡괭이'];

  // 만들기 목록. at: 가까이 있어야 하는 것 (bench 작업대 / furnace 화로)
  var R = (BW.recipes = []);
  function rc(out, n, ing, at) { R.push({ out: out, n: n, ing: ing, at: at || '' }); }
  rc('plank', 4, { log: 1 });
  rc('stick', 4, { plank: 2 });
  rc('bench', 1, { plank: 4 });
  rc('torch', 4, { coal: 1, stick: 1 });
  rc('shovel_wood', 1, { plank: 1, stick: 2 });
  rc('hammer', 1, { plank: 2, stick: 1 });
  rc('pick_wood', 1, { plank: 3, stick: 2 }, 'bench');
  rc('axe_wood', 1, { plank: 3, stick: 2 }, 'bench');
  rc('pick_stone', 1, { stone: 3, stick: 2 }, 'bench');
  rc('axe_stone', 1, { stone: 3, stick: 2 }, 'bench');
  rc('shovel_stone', 1, { stone: 1, stick: 2 }, 'bench');
  rc('pick_iron', 1, { iron: 3, stick: 2 }, 'bench');
  rc('axe_iron', 1, { iron: 3, stick: 2 }, 'bench');
  rc('shovel_iron', 1, { iron: 1, stick: 2 }, 'bench');
  rc('pick_gem', 1, { gem: 3, stick: 2 }, 'bench');
  rc('furnace', 1, { stone: 8 }, 'bench');
  rc('chest', 1, { plank: 8 }, 'bench');
  rc('door', 1, { plank: 6 }, 'bench');
  rc('ladder', 3, { stick: 4 }, 'bench');
  rc('bed', 1, { plank: 3, leaves: 6 }, 'bench');
  rc('brick', 4, { stone: 4 }, 'bench');
  rc('sandstone', 2, { sand: 4 }, 'bench');
  rc('red_block', 4, { brick: 4, flower_r: 1 }, 'bench');
  rc('yellow_block', 4, { brick: 4, flower_y: 1 }, 'bench');
  rc('blue_block', 4, { brick: 4, flower_b: 1 }, 'bench');
  rc('lamp', 1, { gem: 1, glass: 2, gold: 1 }, 'bench');
  rc('iron_block', 1, { iron: 4 }, 'bench');
  rc('gold_block', 1, { gold: 4 }, 'bench');
  rc('gem_block', 1, { gem: 4 }, 'bench');
  rc('gold_apple', 1, { apple: 1, gold: 2 }, 'bench');
  rc('pink_block', 4, { brick: 4, flower_p: 1 }, 'bench');
  rc('fence', 3, { stick: 3, plank: 1 }, 'bench');
  rc('flowerpot', 1, { brick: 1, flower_r: 1 }, 'bench');
  rc('rocket', 1, { iron_block: 2, gem: 1, glass: 2, coal: 4 }, 'bench');
  rc('coal', 1, { log: 2 }, 'furnace');
  rc('glass', 2, { sand: 2, coal: 1 }, 'furnace');
  rc('iron', 2, { raw_iron: 2, coal: 1 }, 'furnace');
  rc('gold', 2, { raw_gold: 2, coal: 1 }, 'furnace');
  rc('baked_apple', 2, { apple: 2, coal: 1 }, 'furnace');
  rc('baked_mushroom', 2, { mushroom: 2, coal: 1 }, 'furnace');

  // 할 일 목록. k: [통계 묶음, 이름표], n: 필요한 수
  BW.quests = [
    { t: '통나무 5개 모으기', h: '나무 줄기를 꾹 누르면 캐져요.', k: ['got', 'log'], n: 5 },
    { t: '판자 만들기', h: '위쪽 🔨 단추를 눌러 통나무로 판자를 만들어요.', k: ['made', 'plank'], n: 1 },
    { t: '작업대 만들어 땅에 놓기', h: '판자 4개로 만들고, 🧱 놓기로 바꿔 빈 곳을 눌러요.', k: ['placed', 'bench'], n: 1 },
    { t: '나무 곡괭이 만들기', h: '작업대 가까이에서 🔨 을 눌러요.', k: ['made', 'pick_wood'], n: 1 },
    { t: '돌 10개 캐기', h: '곡괭이를 고르고 돌을 꾹 눌러요.', k: ['got', 'stone'], n: 10 },
    { t: '돌 곡괭이 만들기', h: '돌 3개와 막대 2개가 필요해요.', k: ['made', 'pick_stone'], n: 1 },
    { t: '열매나 사과 먹기', h: '덤불을 톡 눌러 열매를 따고, 냠냠 단추를 눌러요.', k: ['ate', 'n'], n: 1 },
    { t: '석탄 구하기', h: '땅속 검은 점이 박힌 돌을 캐요. 화로에서 통나무를 구워도 돼요.', k: ['got', 'coal'], n: 1 },
    { t: '횃불 놓기', h: '석탄과 막대로 횃불을 만들어 어두운 곳에 놓아요.', k: ['placed', 'torch'], n: 1 },
    { t: '화로 놓기', h: '돌 8개로 만들어요. 광석과 음식을 구울 수 있어요.', k: ['placed', 'furnace'], n: 1 },
    { t: '집을 짓고 침대 놓기', h: '침대를 톡 누르면 다시 시작하는 자리가 돼요.', k: ['placed', 'bed'], n: 1 },
    { t: '집에 문 달기', h: '문은 톡 누르면 열리고 닫혀요.', k: ['placed', 'door'], n: 1 },
    { t: '철광석 찾기', h: '더 깊은 땅속에 있어요. 돌 곡괭이가 있어야 캐져요.', k: ['got', 'raw_iron'], n: 1 },
    { t: '철 덩이 굽기', h: '화로 가까이에서 철광석 2개와 석탄 1개로 구워요.', k: ['made', 'iron'], n: 1 },
    { t: '철 곡괭이 만들기', h: '철 덩이 3개와 막대 2개가 필요해요.', k: ['made', 'pick_iron'], n: 1 },
    { t: '금광석 찾기', h: '아주 깊은 곳에 있어요. 철 곡괭이가 있어야 캐져요.', k: ['got', 'raw_gold'], n: 1 },
    { t: '별보석 찾기', h: '세계의 가장 깊은 곳에서 반짝여요.', k: ['got', 'gem'], n: 1 },
    { t: '별보석 곡괭이 만들기', h: '가장 빠른 곡괭이예요!', k: ['made', 'pick_gem'], n: 1 },
    // 3장 — 새로 붙인 이야기 (k[0] 'ev' 는 사건 통계, 'book' 은 도감 칸 수)
    { t: '동굴에서 보물 상자 열기', h: '땅속 동굴을 다니면 반짝이는 보물 상자가 나타나요. 톡!', k: ['ev', 'treasure'], n: 1 },
    { t: '동물 친구 사귀기', h: '낮에 만난 동물에게 열매나 사과를 들고 톡 눌러요.', k: ['ev', 'friend'], n: 1 },
    { t: '오늘의 미션 1개 해내기', h: '📋 할 일 창 맨 위에 오늘의 미션이 있어요.', k: ['ev', 'daily'], n: 1 },
    { t: '도감 30칸 채우기', h: '📖 도감을 열어 봐요. 여러 땅을 다니며 모아요!', k: ['book', 'n'], n: 30 },
    { t: '별나라 로켓 만들어 놓기', h: '작업대 옆에서 철 블록 2, 별보석 1, 유리 2, 석탄 4.', k: ['placed', 'rocket'], n: 1 },
    { t: '로켓 타고 별나라 가기!', h: '놓은 로켓을 톡 눌러요. 3, 2, 1, 출발!', k: ['ev', 'launch'], n: 1 }
  ];
  // 이야기 장 (시작하는 할 일 번호)
  BW.CHAPTERS = [[0, '1장 · 숲속 첫걸음'], [12, '2장 · 깊은 땅속'], [18, '3장 · 별나라로!']];

  // 동물 친구. b: 사는 땅 번호, cave: 동굴에도 산다
  BW.PETS = [
    { k: 'bunny', n: '깡총 토끼', b: [0, 3], w: '숲·꽃동산' },
    { k: 'chick', n: '삐약 병아리', b: [0, 6, 3], w: '숲·단풍 숲' },
    { k: 'penguin', n: '뒤뚱 펭귄', b: [2], w: '눈 나라' },
    { k: 'crab', n: '집게 꽃게', b: [1, 5], w: '사막·야자 섬' },
    { k: 'squirrel', n: '도토리 다람쥐', b: [6, 0], w: '숲·단풍 숲' },
    { k: 'shroom', n: '버섯 꼬마', b: [4], cave: 1, w: '버섯 숲·동굴 속' }
  ];
  // 받침이 있으면 a, 없으면 b (예: josa('펭귄', '이', '가') → '펭귄이')
  BW.josa = function (w, a, b) { var c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  // 모자 (별 상점). p: 별 값, 0 이면 이야기 선물
  BW.HATS = [
    { k: 'ribbon', n: '분홍 리본', e: '🎀', p: 10 },
    { k: 'straw', n: '밀짚모자', e: '👒', p: 15 },
    { k: 'cat', n: '고양이 귀', e: '🐱', p: 20 },
    { k: 'flower', n: '꽃 머리띠', e: '🌸', p: 20 },
    { k: 'crown', n: '반짝 왕관', e: '👑', p: 40 },
    { k: 'astro', n: '우주 헬멧', e: '🚀', p: 0 }
  ];
  // 별 상점 물건
  BW.SHOP = [
    { k: 'torch', n: 8, p: 4 }, { k: 'baked_apple', n: 2, p: 5 }, { k: 'glass', n: 4, p: 6 },
    { k: 'iron', n: 3, p: 10 }, { k: 'gold_apple', n: 1, p: 15 }, { k: 'gem', n: 1, p: 25 }
  ];
  // 오늘의 미션 꾸러미. e: 사건 이름 (got:이름표 = 그 물건 얻기)
  BW.DAILY = [
    { t: '블록 30개 캐기', e: 'dig', n: 30 },
    { t: '통나무 8개 모으기', e: 'got:log', n: 8 },
    { t: '돌 15개 모으기', e: 'got:stone', n: 15 },
    { t: '블록 20개 놓기', e: 'place', n: 20 },
    { t: '무엇이든 3번 만들기', e: 'made', n: 3 },
    { t: '맛있게 2번 먹기', e: 'ate', n: 2 },
    { t: '열매 5개 따기', e: 'got:berry', n: 5 },
    { t: '꽃 3송이 모으기', e: 'flower', n: 3 },
    { t: '석탄 4개 모으기', e: 'got:coal', n: 4 },
    { t: '젤리 2마리 퐁!', e: 'jelly', n: 2 },
    { t: '동물에게 먹이 2번 주기', e: 'feed', n: 2 },
    { t: '보물 상자 1개 열기', e: 'treasure', n: 1 },
    { t: '횃불 3개 놓기', e: 'place:torch', n: 3 },
    { t: '나무 1그루 심기', e: 'place:sapling', n: 1 }
  ];
})();
