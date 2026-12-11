// 별빛 용사 — 자료: 용사, 무기, 보조 능력, 진화, 장난꾸러기, 무대, 영구 강화, 과제.
(function () {
  const SW = (globalThis.SW = globalThis.SW || {});

  // ---- 용사 ----
  SW.HEROES = [
    { id: 'byeol', name: '별이', job: '꼬마 별 마법사', w: 'star', perk: '경험 조각을 12% 더 받아요', mod: { growth: 0.12 },
      look: { body: '#7b6cf6', belly: '#b9b0ff', head: '#ffe0b8', ear: 'hat', acc: '#ffd23f' } },
    { id: 'gurumi', name: '구르미', job: '튼튼한 곰', w: 'orb', perk: '체력 +30, 덜 아파요', mod: { maxHp: 30, armor: 1 },
      look: { body: '#b98557', belly: '#f1d7b5', head: '#b98557', ear: 'bear', acc: '#e85d75' } },
    { id: 'ssing', name: '번쩍이', job: '날쌘 여우', w: 'tail', perk: '발이 20% 빨라요 (체력은 조금 적어요)', mod: { speed: 0.2, maxHp: -15 }, cost: 300,
      look: { body: '#ff8a3d', belly: '#fff1dc', head: '#ff8a3d', ear: 'fox', acc: '#3ec1d3' } },
    { id: 'muji', name: '무지', job: '무지개 고양이', w: 'rainbow', perk: '공격 범위 +20%', mod: { area: 0.2 }, quest: 'lv20',
      look: { body: '#f6f2ff', belly: '#ffffff', head: '#f6f2ff', ear: 'cat', acc: '#ff7ab8' } },
    { id: 'clover', name: '클로버', job: '행운 토끼', w: 'ball', perk: '행운 +30%, 별 +20%', mod: { luck: 0.3, greed: 0.2 }, cost: 800,
      look: { body: '#8fdc7a', belly: '#f3ffe9', head: '#fdfdfd', ear: 'bunny', acc: '#3fae4a' } },
    { id: 'jjirit', name: '찌릿', job: '번개 병아리', w: 'bolt', perk: '공격을 10% 더 자주 해요', mod: { haste: 0.1 }, quest: 'boss3',
      look: { body: '#ffe14d', belly: '#fff7c2', head: '#ffe14d', ear: 'chick', acc: '#ff9f1c' } },
    { id: 'pogeun', name: '포근이', job: '햇살 양', w: 'aura', perk: '체력이 천천히 차올라요', mod: { regen: 0.5, maxHp: 10 }, quest: 'win1',
      look: { body: '#fff6e6', belly: '#ffffff', head: '#ffd9c2', ear: 'sheep', acc: '#ffb347' } },
    { id: 'pokjuk', name: '폭죽이', job: '폭죽 펭귄', w: 'nova', perk: '공격 힘 +15%', mod: { might: 0.15 }, quest: 'win2',
      look: { body: '#39437a', belly: '#ffffff', head: '#39437a', ear: 'penguin', acc: '#ff5c8a' } }
  ];
  SW.HERO = {};
  SW.HEROES.forEach(function (h) { SW.HERO[h.id] = h; });

  // ---- 무기 (8단계) ----  base: 1단계 값, up: 2~8단계에서 더해지는 값
  SW.WEAPONS = {
    star: { name: '별똥별', d: '가장 가까운 장난꾸러기에게 별을 쏴요', open: 1, evo: 'meteor',
      base: { dmg: 10, cd: 1.0, n: 1, spd: 430, pierce: 0 },
      up: [{ n: 1 }, { dmg: 4 }, { cd: -0.12 }, { n: 1, pierce: 1 }, { dmg: 5 }, { cd: -0.12 }, { n: 1, dmg: 5 }] },
    orb: { name: '방패 구슬', d: '몸 둘레를 빙글빙글 도는 구슬', open: 1, evo: 'galaxy',
      base: { dmg: 10, cd: 3.6, n: 2, dur: 4, area: 1 },
      up: [{ n: 1 }, { dmg: 3 }, { dur: 0.8 }, { n: 1 }, { area: 0.2, dmg: 3 }, { cd: -1 }, { n: 1, dmg: 4 }] },
    rainbow: { name: '무지개 길', d: '지나간 자리에 무지개가 남아요', open: 1, evo: 'aurora',
      base: { dmg: 5, cd: 0.22, dur: 2.2, area: 1 },
      up: [{ dmg: 2 }, { dur: 0.6 }, { area: 0.2 }, { dmg: 3 }, { dur: 0.6 }, { area: 0.2 }, { dmg: 4 }] },
    ball: { name: '통통 공', d: '화면 끝에서 통통 튕겨요', open: 1, evo: 'superball',
      base: { dmg: 12, cd: 3.2, n: 1, dur: 4, spd: 310, area: 1 },
      up: [{ dmg: 4 }, { n: 1 }, { dur: 1 }, { dmg: 5 }, { n: 1 }, { area: 0.25 }, { n: 1, dmg: 5 }] },
    nova: { name: '반짝 폭죽', d: '둘레에 큰 원이 펑! 하고 터져요', open: 1, evo: 'supernova',
      base: { dmg: 18, cd: 4.5, area: 1 },
      up: [{ dmg: 7 }, { area: 0.15 }, { cd: -0.5 }, { dmg: 8 }, { area: 0.15 }, { cd: -0.5 }, { dmg: 12, area: 0.2 }] },
    boomerang: { name: '부메랑', d: '휙 날아갔다가 다시 돌아와요', open: 1, evo: 'whirl',
      base: { dmg: 12, cd: 2.2, n: 1, spd: 430, area: 1 },
      up: [{ dmg: 4 }, { n: 1 }, { area: 0.2 }, { dmg: 5 }, { n: 1 }, { cd: -0.3 }, { n: 1, dmg: 5 }] },
    bolt: { name: '찌릿 번개', d: '옆에 있는 친구들까지 이어 맞아요', evo: 'storm',
      base: { dmg: 16, cd: 1.9, n: 1, chain: 2 },
      up: [{ chain: 1 }, { dmg: 5 }, { n: 1 }, { chain: 1, dmg: 4 }, { cd: -0.3 }, { chain: 2 }, { n: 1, dmg: 6 }] },
    tail: { name: '꼬리별', d: '가는 방향 뒤쪽으로 쏴요', open: 1, evo: 'comet',
      base: { dmg: 16, cd: 1.0, n: 2, spd: 480, pierce: 1 },
      up: [{ dmg: 5 }, { n: 1 }, { pierce: 1 }, { dmg: 6 }, { n: 1 }, { cd: -0.2 }, { n: 2, dmg: 6 }] },
    bubble: { name: '비눗방울', d: '둥실 떠다니다 닿으면 팡! 밀어내요',
      base: { dmg: 20, cd: 3.6, n: 2, dur: 5, area: 1 },
      up: [{ dmg: 6 }, { n: 1 }, { area: 0.2 }, { dmg: 8 }, { n: 1 }, { cd: -0.5 }, { n: 1, dmg: 10 }] },
    rain: { name: '별비', d: '하늘에서 별이 뚝뚝 떨어져요', evo: 'shower',
      base: { dmg: 22, cd: 2.6, n: 2, area: 1 },
      up: [{ n: 1 }, { dmg: 7 }, { area: 0.2 }, { n: 1 }, { dmg: 8 }, { cd: -0.4 }, { n: 2, dmg: 8 }] },
    ribbon: { name: '리본 휘두르기', d: '보는 쪽으로 넓게 휙! 밀어내요', open: 1,
      base: { dmg: 14, cd: 1.3, n: 1, area: 1 },
      up: [{ dmg: 5 }, { area: 0.2 }, { n: 1 }, { dmg: 6 }, { area: 0.2 }, { cd: -0.25 }, { dmg: 10 }] },
    mine: { name: '깜짝 상자', d: '바닥에 두면 밟았을 때 펑!',
      base: { dmg: 30, cd: 2.4, n: 1, dur: 12, area: 1 },
      up: [{ dmg: 10 }, { n: 1 }, { area: 0.2 }, { dmg: 12 }, { n: 1 }, { cd: -0.4 }, { dmg: 18, area: 0.2 }] },
    beam: { name: '등대 빛', d: '빙글 도는 빛줄기',
      base: { dmg: 9, cd: 4.5, n: 1, dur: 3, area: 1 },
      up: [{ dmg: 3 }, { dur: 0.7 }, { area: 0.2 }, { n: 1 }, { dmg: 4 }, { cd: -1 }, { dmg: 5, dur: 1 }] },
    aura: { name: '포근 빛', d: '가까이 오면 따끔! 둘레를 지켜요', evo: 'sunhug',
      base: { dmg: 4, cd: 0.5, area: 1 },
      up: [{ dmg: 1.5 }, { area: 0.15 }, { dmg: 2 }, { area: 0.15 }, { dmg: 2 }, { area: 0.15 }, { dmg: 3, area: 0.15 }] }
  };
  SW.WLIST = Object.keys(SW.WEAPONS);
  SW.WLIST.forEach(function (id, i) { SW.WEAPONS[id].id = id; SW.WEAPONS[id].hi = i; });

  // ---- 보조 능력 ----
  SW.PASSIVES = {
    might: { name: '힘센 장갑', d: '공격 힘 +10%', max: 5 },
    haste: { name: '모래시계', d: '공격을 7% 더 자주', max: 5 },
    area: { name: '돋보기', d: '공격 범위 +10%', max: 5 },
    speed: { name: '운동화', d: '발 빠르기 +8%', max: 5 },
    dur: { name: '양초', d: '공격이 12% 더 오래 남아요', max: 5 },
    pspd: { name: '깃털', d: '날아가는 빠르기 +12%', max: 5 },
    amount: { name: '쌍둥이 거울', d: '쏘는 개수 +1', max: 2 },
    magnet: { name: '자석', d: '줍는 범위 +30%', max: 5 },
    armor: { name: '솜 갑옷', d: '맞을 때 1씩 덜 아파요', max: 5 },
    maxhp: { name: '하트 목걸이', d: '가장 큰 체력 +15%', max: 5 },
    regen: { name: '반창고', d: '체력이 조금씩 차올라요', max: 5 },
    luck: { name: '네잎클로버', d: '행운 +12% (세게 맞히기·좋은 카드)', max: 5 },
    growth: { name: '지혜의 책', d: '경험 조각 +8%', max: 5 },
    greed: { name: '저금통', d: '별 +15%', max: 5 }
  };
  SW.PLIST = Object.keys(SW.PASSIVES);
  SW.PLIST.forEach(function (id) { SW.PASSIVES[id].id = id; });

  // ---- 진화 ----  from 무기(8단계) + with 보조 능력(끝까지)
  SW.EVOS = {
    meteor: { name: '유성우', from: 'star', with: 'haste', d: '별이 쉬지 않고 쏟아지고 닿으면 터져요', s: { dmg: 26, cd: 0.2, n: 1, spd: 560, pierce: 3, boom: 34 } },
    galaxy: { name: '은하 고리', from: 'orb', with: 'area', d: '두 겹 구슬이 사라지지 않고 돌아요', s: { dmg: 24, cd: 0, n: 6, dur: 99, area: 1.5, perm: 1 } },
    aurora: { name: '오로라 길', from: 'rainbow', with: 'speed', d: '넓고 오래 남는 길, 밟으면 느려져요', s: { dmg: 20, cd: 0.2, dur: 5, area: 2, slow: 1 } },
    superball: { name: '슈퍼 탱탱볼', from: 'ball', with: 'dur', d: '커다란 공이 튕길 때마다 펑!', s: { dmg: 34, cd: 3, n: 5, dur: 7, spd: 380, area: 1.8, burst: 1 } },
    supernova: { name: '초신성', from: 'nova', with: 'might', d: '아주 큰 원이 두 번 터지고 조각을 끌어와요', s: { dmg: 85, cd: 3.2, area: 2.2, twin: 1 } },
    whirl: { name: '회오리 부메랑', from: 'boomerang', with: 'pspd', d: '부메랑이 멀리 가까이 계속 돌아요', s: { dmg: 26, cd: 0, n: 4, spd: 430, area: 1.4, perm: 1 } },
    storm: { name: '천둥 폭풍', from: 'bolt', with: 'amount', d: '번개가 길게 이어지고 터져요', s: { dmg: 38, cd: 1.1, n: 3, chain: 9, boom: 34 } },
    comet: { name: '혜성 꼬리', from: 'tail', with: 'magnet', d: '앞뒤로 다 뚫는 큰 별을 쏴요', s: { dmg: 40, cd: 0.7, n: 5, spd: 520, pierce: 99, both: 1 } },
    shower: { name: '별똥 소나기', from: 'rain', with: 'luck', d: '별이 잔뜩 떨어지고 별가루가 남아요', s: { dmg: 50, cd: 1.2, n: 8, area: 1.5, burn: 1 } },
    sunhug: { name: '햇살 포옹', from: 'aura', with: 'regen', d: '큰 빛이 느리게 만들고 체력을 채워 줘요', s: { dmg: 20, cd: 0.5, area: 2.1, slow: 1, heal: 1 } }
  };
  SW.ELIST = Object.keys(SW.EVOS);
  SW.ELIST.forEach(function (id) { SW.EVOS[id].id = id; });

  // ---- 장난꾸러기 ----  kb: 밀림 버티기(0~1)
  SW.ENEMIES = {
    jelly: { name: '분홍 젤리', hp: 8, spd: 42, dmg: 6, r: 12, xp: 1, ai: 'chase', kb: 0, d: '느릿느릿 따라와요' },
    bjelly: { name: '파랑 젤리', hp: 18, spd: 47, dmg: 7, r: 13, xp: 1, ai: 'chase', kb: 0, d: '분홍 젤리보다 조금 튼튼해요' },
    cloud: { name: '먹구름', hp: 14, spd: 56, dmg: 7, r: 14, xp: 1, ai: 'drift', kb: 0, d: '둥실둥실 흔들리며 와요' },
    shroom: { name: '심술 버섯', hp: 45, spd: 31, dmg: 10, r: 15, xp: 2, ai: 'chase', kb: 0.3, d: '느리지만 튼튼해요' },
    bee: { name: '붕붕 벌', hp: 6, spd: 98, dmg: 5, r: 9, xp: 1, ai: 'drift', kb: 0, d: '빠르게 떼로 몰려와요' },
    burr: { name: '데굴 밤송이', hp: 22, spd: 82, dmg: 8, r: 11, xp: 2, ai: 'chase', kb: 0.1, d: '데굴데굴 빨리 굴러와요' },
    frog: { name: '물총 개구리', hp: 20, spd: 52, dmg: 7, r: 13, xp: 2, ai: 'shoot', kb: 0, d: '멀리서 물방울을 쏴요' },
    mochi: { name: '찹쌀떡', hp: 60, spd: 37, dmg: 10, r: 18, xp: 3, ai: 'chase', kb: 0.4, d: '퐁 하면 꼬마 떡 셋으로 갈라져요', split: 'mini' },
    mini: { name: '꼬마 떡', hp: 10, spd: 72, dmg: 6, r: 8, xp: 1, ai: 'chase', kb: 0, d: '찹쌀떡에서 나온 꼬마' },
    hog: { name: '씽씽 고슴도치', hp: 25, spd: 215, dmg: 10, r: 12, xp: 2, ai: 'charge', kb: 1, d: '줄지어 쌩 하고 지나가요' },
    acorn: { name: '빙글 도토리', hp: 30, spd: 27, dmg: 8, r: 12, xp: 2, ai: 'chase', kb: 0.5, d: '동그랗게 둘러싸요' },
    ghost: { name: '까꿍 유령', hp: 28, spd: 62, dmg: 8, r: 13, xp: 2, ai: 'zig', kb: 0, d: '이리저리 흔들며 다가와요' },
    balloon: { name: '빵빵 풍선', hp: 16, spd: 64, dmg: 16, r: 13, xp: 2, ai: 'bomb', kb: 0, d: '가까이 오면 부풀다가 팡!' },
    snow: { name: '꽁꽁 눈덩이', hp: 110, spd: 29, dmg: 12, r: 18, xp: 4, ai: 'chase', kb: 0.8, d: '닿으면 잠깐 발이 느려져요', chill: 1 },
    hat: { name: '심술 모자', hp: 40, spd: 46, dmg: 8, r: 14, xp: 3, ai: 'shoot3', kb: 0.2, d: '구슬 셋을 한꺼번에 쏴요' },
    turtle: { name: '단단 거북', hp: 220, spd: 25, dmg: 14, r: 19, xp: 6, ai: 'chase', kb: 1, d: '아주 단단해서 안 밀려요' },
    bat: { name: '폴짝 박쥐', hp: 15, spd: 60, dmg: 7, r: 10, xp: 1, ai: 'hop', kb: 0, d: '쉬었다가 확 달려들어요' },
    gold: { name: '황금 젤리', hp: 70, spd: 105, dmg: 0, r: 13, xp: 5, ai: 'flee', kb: 0.3, d: '도망가요! 잡으면 별이 우수수' },
    kingjelly: { name: '왕 젤리', hp: 1, spd: 46, dmg: 18, r: 34, xp: 40, ai: 'boss', kb: 1, boss: 1, d: '쿵! 뛰어서 내려찍어요', pat: ['jump', 'summon:mini:5', 'jump', 'ring:10'] },
    thunder: { name: '천둥 구름 대왕', hp: 1, spd: 52, dmg: 18, r: 36, xp: 60, ai: 'boss', kb: 1, boss: 1, d: '번개 자리를 미리 보여 줘요', pat: ['strike:4', 'ring:12', 'strike:6', 'aim:3'] },
    shroomking: { name: '버섯 대장', hp: 1, spd: 44, dmg: 20, r: 36, xp: 80, ai: 'boss', kb: 1, boss: 1, d: '빙글빙글 포자와 돌진', pat: ['spiral', 'dash', 'summon:burr:5', 'aim:5'] },
    snowking: { name: '눈사람 대장', hp: 1, spd: 42, dmg: 22, r: 38, xp: 100, ai: 'boss', kb: 1, boss: 1, d: '미끄러지듯 돌진해요', pat: ['dash', 'ring:14', 'dash', 'strike:5', 'summon:bjelly:6'] },
    hatking: { name: '심술 대왕', hp: 1, spd: 50, dmg: 24, r: 40, xp: 200, ai: 'boss', kb: 1, boss: 1, d: '모든 장난을 다 부려요', pat: ['aim:5', 'jump', 'spiral', 'strike:7', 'dash', 'ring:18', 'summon:bat:8'] }
  };
  SW.ENLIST = Object.keys(SW.ENEMIES);
  SW.ENLIST.forEach(function (id) { SW.ENEMIES[id].id = id; });
  SW.BOSS_HP = [700, 2000, 4500, 8000, 14000];

  // ---- 무대 ----  waves: 분마다 [1초에 나오는 수, 한꺼번에 있는 수, 섞는 비율]
  function waves(list) {
    return list.map(function (w) {
      const mix = w[2].split(' ').map(function (s) { const a = s.split(':'); return [a[0], +(a[1] || 1)]; });
      let sum = 0; mix.forEach(function (m) { sum += m[1]; });
      return { rate: w[0], cap: w[1], mix: mix, sum: sum };
    });
  }
  SW.STAGES = [
    { id: 'meadow', name: '별빛 들판', d: '넓고 탁 트인 들판', hp: 1, star: 1, seed: 11, obC: 260, obP: 0.2, obJ: 60, obR0: 16, obR1: 26,
      col: ['#8fd36b', '#7cc45c'], boss: ['kingjelly', 'thunder', 'shroomking', 'snowking', 'hatking'],
      waves: waves([
        [1.1, 35, 'jelly'], [1.6, 55, 'jelly:4 bee:1'], [2.0, 80, 'jelly:3 bjelly:2 bee:1'], [2.1, 90, 'bjelly:3 cloud:2 jelly:1'],
        [2.6, 120, 'cloud:3 bjelly:2 shroom:1 burr:1'], [3.0, 150, 'shroom:2 burr:2 frog:1 bjelly:3'], [3.1, 165, 'cloud:3 frog:1 mochi:1 bjelly:2'],
        [3.6, 200, 'mochi:2 burr:3 balloon:1 shroom:2'], [4.2, 240, 'ghost:3 balloon:2 bjelly:3 frog:1'], [4.3, 260, 'shroom:4 hat:1 bat:3 cloud:2'],
        [5.0, 300, 'bat:3 snow:1 mochi:2 hat:1 burr:3'], [5.5, 340, 'turtle:1 ghost:3 balloon:2 bee:4'], [6.0, 360, 'snow:2 hat:2 burr:4 bjelly:4'],
        [7.0, 400, 'turtle:2 mochi:3 bat:4 ghost:3'], [8.0, 420, 'turtle:2 snow:2 hat:2 bat:5 balloon:3 ghost:4 burr:4']]) },
    { id: 'forest', name: '속삭이는 숲', d: '나무 사이 좁은 길', hp: 1.15, star: 1.3, seed: 23, obC: 200, obP: 0.5, obJ: 22, obR0: 40, obR1: 56,
      col: ['#5fae62', '#539c57'], boss: ['shroomking', 'kingjelly', 'thunder', 'snowking', 'hatking'],
      waves: waves([
        [1.2, 40, 'jelly:3 bjelly:1'], [1.7, 60, 'bjelly:3 bat:1 jelly:2'], [2.2, 85, 'bjelly:2 shroom:1 bat:2'], [2.3, 100, 'shroom:2 ghost:2 bjelly:2'],
        [2.8, 130, 'ghost:3 burr:2 shroom:1'], [3.2, 160, 'burr:3 frog:1 mochi:1 ghost:2'], [3.4, 180, 'mochi:2 frog:1 bat:3 shroom:2'],
        [3.8, 210, 'balloon:2 burr:3 ghost:3 hat:1'], [4.4, 250, 'shroom:4 hat:1 bat:4 mochi:1'], [4.6, 270, 'ghost:4 balloon:2 frog:2 burr:3'],
        [5.2, 310, 'turtle:1 bat:4 mochi:2 hat:1'], [5.8, 350, 'snow:1 ghost:4 burr:4 balloon:2'], [6.2, 370, 'turtle:1 hat:2 shroom:4 bat:4'],
        [7.2, 400, 'turtle:2 mochi:3 ghost:4 burr:4'], [8.0, 420, 'turtle:2 snow:2 hat:2 bat:5 balloon:3 ghost:4']]) },
    { id: 'ice', name: '반짝 얼음 호수', d: '미끌미끌 미끄러워요', hp: 1.2, rate: 0.85, star: 1.6, seed: 37, slip: 1, obC: 280, obP: 0.3, obJ: 70, obR0: 22, obR1: 36,
      col: ['#cfeeff', '#bfe4fb'], boss: ['snowking', 'thunder', 'kingjelly', 'shroomking', 'hatking'],
      waves: waves([
        [1.3, 45, 'bjelly:3 cloud:1 jelly:2'], [1.8, 65, 'cloud:3 bjelly:2 bee:1'], [2.3, 90, 'cloud:2 burr:2 bjelly:2'], [2.4, 105, 'snow:1 cloud:4 burr:3'],
        [2.9, 135, 'frog:2 burr:3 cloud:2 bee:2'], [3.3, 165, 'mochi:2 snow:1 burr:3 ghost:1'], [3.5, 185, 'hat:1 frog:2 cloud:3 mochi:1'],
        [4.0, 215, 'snow:2 balloon:2 bat:3 burr:3'], [4.5, 255, 'ghost:3 hat:2 mochi:2 bee:4'], [4.8, 275, 'turtle:1 snow:2 balloon:2 burr:4'],
        [5.4, 315, 'hat:2 bat:5 mochi:2 frog:2'], [6.0, 355, 'turtle:1 snow:2 ghost:4 balloon:3'], [6.4, 375, 'turtle:2 hat:2 burr:5 cloud:4'],
        [7.4, 405, 'turtle:2 snow:3 bat:5 mochi:3'], [8.2, 425, 'turtle:2 snow:3 hat:2 bat:5 balloon:3 ghost:4']]) },
    // 새 무대 셋: 규칙은 그대로, 바닥·장애물·떠다니는 것·장난꾸러기 빛깔만 다르다. 앞 무대를 깨면 열린다.
    // 사탕 마을은 얼음 호수보다 쉬웠다(시험 판 평균 828초 > 810초). 무대 순서대로 어려워지게 체력·나오는 빠르기를 올리고 붕붕 벌 일부를 밤송이·모자로 바꿨다.
    { id: 'candy', name: '사탕 마을', d: '알록달록 달콤한 길', hp: 1.54, rate: 1.23, star: 1.9, seed: 51, obC: 240, obP: 0.3, obJ: 60, obR0: 24, obR1: 36,
      col: ['#ffc9de', '#ffb3cf'], boss: ['kingjelly', 'shroomking', 'thunder', 'snowking', 'hatking'],
      waves: waves([
        [1.3, 45, 'jelly:3 bjelly:2'], [1.8, 65, 'jelly:2 bjelly:2 bee:2'], [2.3, 90, 'bjelly:2 mochi:1 bee:2 cloud:1'], [2.4, 105, 'mochi:1 balloon:1 cloud:3 bjelly:2'],
        [2.9, 135, 'balloon:2 burr:2 mochi:1 cloud:2'], [3.3, 165, 'mochi:2 frog:1 burr:3 bjelly:2'], [3.5, 185, 'balloon:2 hat:1 cloud:3 mochi:1'],
        [4.0, 215, 'mochi:3 burr:3 balloon:2 hat:1 ghost:2'], [4.5, 255, 'ghost:2 balloon:3 hat:1 bjelly:3'], [4.8, 275, 'turtle:1 mochi:3 bat:3 balloon:2'],
        [5.4, 315, 'hat:2 bat:4 mochi:2 balloon:3'], [6.0, 355, 'turtle:1 snow:1 ghost:3 balloon:3 burr:4'], [6.4, 375, 'turtle:2 hat:2 mochi:4 bat:4'],
        [7.4, 405, 'turtle:2 mochi:4 balloon:4 bat:4'], [8.2, 425, 'turtle:2 snow:2 hat:2 bat:5 balloon:4 mochi:3']]) },
    { id: 'night', name: '반딧불 정원', d: '반짝반짝 밤 정원', hp: 1.3, star: 2.2, seed: 67, obC: 210, obP: 0.4, obJ: 34, obR0: 30, obR1: 44,
      col: ['#3f6f7a', '#35606c'], boss: ['thunder', 'shroomking', 'kingjelly', 'snowking', 'hatking'],
      waves: waves([
        [1.3, 45, 'jelly:2 bjelly:2 bat:1'], [1.8, 65, 'bat:2 bjelly:2 cloud:1'], [2.3, 90, 'ghost:2 bat:2 bjelly:2'], [2.4, 105, 'ghost:3 cloud:2 shroom:1'],
        [2.9, 135, 'bat:3 frog:1 ghost:2 shroom:1'], [3.3, 165, 'hat:1 ghost:3 burr:2 bat:2'], [3.5, 185, 'frog:2 bat:4 cloud:2 mochi:1'],
        [4.0, 215, 'ghost:4 hat:1 shroom:2 bat:3'], [4.5, 255, 'balloon:2 ghost:3 bat:4 hat:1'], [4.8, 275, 'turtle:1 ghost:4 frog:2 bat:3'],
        [5.4, 315, 'hat:2 bat:5 ghost:3 shroom:2'], [6.0, 355, 'turtle:1 snow:1 ghost:4 bat:5'], [6.4, 375, 'turtle:2 hat:2 ghost:4 bat:5'],
        [7.4, 405, 'turtle:2 snow:2 ghost:5 bat:5'], [8.2, 425, 'turtle:2 snow:2 hat:3 bat:6 ghost:5 balloon:2']]) },
    { id: 'sea', name: '산호 바다', d: '뽀글뽀글 바닷속 마을', hp: 1.35, star: 2.5, seed: 79, obC: 250, obP: 0.32, obJ: 64, obR0: 24, obR1: 38,
      col: ['#7fd3cc', '#6cc5c0'], boss: ['snowking', 'kingjelly', 'thunder', 'shroomking', 'hatking'],
      waves: waves([
        [1.3, 45, 'bjelly:3 jelly:2'], [1.8, 65, 'bjelly:3 burr:1 jelly:1'], [2.3, 90, 'bjelly:2 frog:1 burr:2'], [2.4, 105, 'frog:2 cloud:2 bjelly:3'],
        [2.9, 135, 'burr:3 frog:2 bjelly:2 shroom:1'], [3.3, 165, 'turtle:1 burr:3 cloud:2 frog:1'], [3.5, 185, 'hat:1 frog:2 bjelly:3 mochi:1'],
        [4.0, 215, 'turtle:1 burr:4 frog:2 balloon:1'], [4.5, 255, 'ghost:2 hat:2 bjelly:3 burr:3'], [4.8, 275, 'turtle:2 frog:3 burr:4'],
        [5.4, 315, 'hat:2 bjelly:4 turtle:1 burr:4'], [6.0, 355, 'turtle:2 snow:1 frog:3 burr:4'], [6.4, 375, 'turtle:2 hat:3 burr:5 bjelly:3'],
        [7.4, 405, 'turtle:3 snow:2 burr:5 frog:3'], [8.2, 425, 'turtle:3 snow:2 hat:3 burr:5 frog:3 bat:3']]) }
  ];

  // 정해진 때에 일어나는 일 (초, 종류, 대상, 수)
  SW.EVENTS = [
    [90, 'elite'], [120, 'gold'], [140, 'swarm', 'bee', 18], [180, 'boss', 0], [240, 'ring', 'acorn', 18], [270, 'elite'], [300, 'gold'],
    [320, 'line', 'hog', 10], [360, 'boss', 1], [420, 'swarm', 'bat', 22], [450, 'elite'], [490, 'ring', 'acorn', 26], [510, 'gold'],
    [540, 'boss', 2], [600, 'line', 'hog', 14], [630, 'elite'], [680, 'swarm', 'bee', 40], [690, 'gold'], [720, 'boss', 3],
    [780, 'ring', 'acorn', 34], [790, 'line', 'hog', 14], [810, 'elite'], [815, 'elite'], [840, 'boss', 4]
  ];

  // ---- 영구 강화 ----
  SW.UPS = [
    { id: 'maxhp', name: '튼튼한 몸', d: '체력 +10', max: 5, cost: 40 },
    { id: 'speed', name: '가벼운 발', d: '발 빠르기 +3%', max: 5, cost: 60 },
    { id: 'magnet', name: '긴 팔', d: '줍는 범위 +10%', max: 5, cost: 40 },
    { id: 'growth', name: '똑똑이', d: '경험 조각 +4%', max: 5, cost: 80 },
    { id: 'might', name: '힘 기르기', d: '공격 힘 +4%', max: 5, cost: 80 },
    { id: 'haste', name: '빠른 손', d: '공격을 2.5% 더 자주', max: 5, cost: 100 },
    { id: 'area', name: '넓은 품', d: '공격 범위 +4%', max: 5, cost: 70 },
    { id: 'armor', name: '단단한 옷', d: '맞을 때 1씩 덜 아파요', max: 3, cost: 150 },
    { id: 'regen', name: '꿀잠', d: '체력이 조금씩 차올라요', max: 5, cost: 60 },
    { id: 'luck', name: '행운 부적', d: '행운 +5%', max: 5, cost: 70 },
    { id: 'greed', name: '별 주머니', d: '별 +8%', max: 5, cost: 60 },
    { id: 'revive', name: '다시 일어나기', d: '쓰러져도 한 번 다시 일어나요', max: 1, cost: 500 },
    { id: 'reroll', name: '다시 뽑기', d: '카드 다시 뽑기 +1번', max: 3, cost: 120 },
    { id: 'skip', name: '건너뛰기', d: '카드 건너뛰기 +1번', max: 3, cost: 80 }
  ];
  // 올릴수록 비싸진다: 1배, 3배, 6배, 10배, 15배
  SW.upCost = function (u, lv) { return u.cost * (lv + 1) * (lv + 2) / 2; };

  // ---- 과제 ----  c(S): [지금, 목표]   r: 별 / w: 무기 / h: 용사
  function Q(id, t, c, r) { return { id: id, t: t, c: c, r: r }; }
  function cnt(o) { let n = 0; for (const k in o) if (o[k]) n++; return n; }
  SW.QUESTS = [
    Q('first', '한 판 해 보기', function (S) { return [S.runs, 1]; }, { star: 30 }),
    Q('t1', '1분 버티기', function (S) { return [S.bestTime, 60]; }, { star: 30 }),
    Q('t3', '3분 버티기', function (S) { return [S.bestTime, 180]; }, { w: 'bubble' }),
    Q('t5', '5분 버티기', function (S) { return [S.bestTime, 300]; }, { star: 80 }),
    Q('t8', '8분 버티기', function (S) { return [S.bestTime, 480]; }, { w: 'rain' }),
    Q('t10', '10분 버티기', function (S) { return [S.bestTime, 600]; }, { star: 150 }),
    Q('t12', '12분 버티기', function (S) { return [S.bestTime, 720]; }, { star: 200 }),
    Q('win1', '15분을 버텨 무대 하나 깨기', function (S) { return [cnt(S.wins), 1]; }, { h: 'pogeun' }),
    Q('win2', '속삭이는 숲 깨기', function (S) { return [S.wins.forest ? 1 : 0, 1]; }, { h: 'pokjuk' }),
    Q('win3', '반짝 얼음 호수 깨기', function (S) { return [S.wins.ice ? 1 : 0, 1]; }, { star: 500 }),
    Q('win4', '사탕 마을 깨기', function (S) { return [S.wins.candy ? 1 : 0, 1]; }, { star: 600 }),
    Q('win5', '반딧불 정원 깨기', function (S) { return [S.wins.night ? 1 : 0, 1]; }, { star: 800 }),
    Q('win6', '산호 바다 깨기', function (S) { return [S.wins.sea ? 1 : 0, 1]; }, { star: 1000 }),
    Q('end20', '끝없는 도전에서 20분 버티기', function (S) { return [S.bestTime, 1200]; }, { star: 800 }),
    Q('k100', '장난꾸러기 모두 100 물리치기', function (S) { return [S.kills, 100]; }, { star: 30 }),
    Q('k1000', '장난꾸러기 모두 1,000 물리치기', function (S) { return [S.kills, 1000]; }, { w: 'mine' }),
    Q('k5000', '장난꾸러기 모두 5,000 물리치기', function (S) { return [S.kills, 5000]; }, { star: 200 }),
    Q('k20000', '장난꾸러기 모두 20,000 물리치기', function (S) { return [S.kills, 20000]; }, { star: 500 }),
    Q('r300', '한 판에 300 물리치기', function (S) { return [S.bestKills, 300]; }, { star: 50 }),
    Q('r1000', '한 판에 1,000 물리치기', function (S) { return [S.bestKills, 1000]; }, { w: 'beam' }),
    Q('r2500', '한 판에 2,500 물리치기', function (S) { return [S.bestKills, 2500]; }, { star: 300 }),
    Q('lv10', '한 판에서 레벨 10 되기', function (S) { return [S.bestLevel, 10]; }, { star: 30 }),
    Q('lv20', '한 판에서 레벨 20 되기', function (S) { return [S.bestLevel, 20]; }, { h: 'muji' }),
    Q('lv35', '한 판에서 레벨 35 되기', function (S) { return [S.bestLevel, 35]; }, { star: 150 }),
    Q('lv50', '한 판에서 레벨 50 되기', function (S) { return [S.bestLevel, 50]; }, { star: 300 }),
    Q('boss1', '대장 하나 물리치기', function (S) { return [S.boss, 1]; }, { w: 'bolt' }),
    Q('boss3', '대장 모두 3번 물리치기', function (S) { return [S.boss, 3]; }, { h: 'jjirit' }),
    Q('boss10', '대장 모두 10번 물리치기', function (S) { return [S.boss, 10]; }, { star: 300 }),
    Q('evo1', '무기를 처음 진화시키기', function (S) { return [S.evoN, 1]; }, { w: 'aura' }),
    Q('evo3', '진화 3가지 모으기', function (S) { return [S.evoKinds, 3]; }, { star: 200 }),
    Q('evo6', '진화 6가지 모으기', function (S) { return [S.evoKinds, 6]; }, { star: 500 }),
    Q('evoAll', '진화 10가지 모두 모으기', function (S) { return [S.evoKinds, 10]; }, { star: 1000 }),
    Q('evo2run', '한 판에 진화 2개 하기', function (S) { return [S.bestEvoRun, 2]; }, { star: 300 }),
    Q('slots', '한 판에 무기 6칸 다 채우기', function (S) { return [S.bestWeapons, 6]; }, { star: 80 }),
    Q('w8', '무기 하나를 8단계까지 올리기', function (S) { return [S.w8, 1]; }, { star: 50 }),
    Q('chest10', '보물 상자 10개 열기', function (S) { return [S.chests, 10]; }, { star: 100 }),
    Q('star1000', '별 모두 1,000개 모으기', function (S) { return [S.starsEarned, 1000]; }, { star: 100 }),
    Q('hero4', '용사 4명으로 한 판씩 하기', function (S) { return [cnt(S.heroes), 4]; }, { star: 150 }),
    Q('codex15', '장난꾸러기 15가지 만나기', function (S) { return [S.enemyKinds, 15]; }, { star: 150 }),
    Q('wp12', '무기 12가지 써 보기', function (S) { return [S.weaponKinds, 12]; }, { star: 200 }),
    Q('nohit', '시작하고 1분 동안 한 번도 안 맞기', function (S) { return [S.noHit, 1]; }, { star: 60 }),
    Q('ups10', '영구 강화 10번 하기', function (S) { return [S.upBuys, 10]; }, { star: 100 }),
    Q('rush1', '대장 연속 도전 성공하기', function (S) { return [S.rushWins, 1]; }, { star: 300 }),
    Q('daily7', '오늘의 미션 7번 다 하기', function (S) { return [S.dailyAll, 7]; }, { star: 400 })
  ];

  // ---- 오늘의 미션 ----  날짜마다 셋을 골라 준다. k: 오늘 모은 값 열쇠, sum: 하루 동안 더하기(아니면 한 판 최고)
  SW.DAILY = [
    { id: 'kill', t: '장난꾸러기 {n} 퐁!', k: 'kills', n: [300, 500, 800], sum: 1, star: 60 },
    { id: 'time', t: '한 판에 {m}분 버티기', k: 'time', n: [180, 300, 420], star: 70 },
    { id: 'boss', t: '대장 {n}번 물리치기', k: 'boss', n: [1, 2], sum: 1, star: 90 },
    { id: 'chest', t: '보물 상자 {n}개 열기', k: 'chests', n: [2, 3, 4], sum: 1, star: 60 },
    { id: 'evo', t: '무기 진화 한 번 하기', k: 'evos', n: [1], sum: 1, star: 100 },
    { id: 'lv', t: '한 판에서 레벨 {n} 되기', k: 'lv', n: [12, 16, 20], star: 60 },
    { id: 'gold', t: '황금 젤리 {n}마리 잡기', k: 'gold', n: [1, 2], sum: 1, star: 70 },
    { id: 'runs', t: '{n}판 놀기', k: 'runs', n: [2, 3], sum: 1, star: 50 },
    { id: 'heroes', t: '용사 {n}명으로 놀기', k: 'heroes', n: [2], star: 70 },
    { id: 'stars', t: '별 {n}개 모으기', k: 'stars', n: [100, 200, 300], sum: 1, star: 60 },
    { id: 'rush', t: '대장 연속 도전 해 보기', k: 'rush', n: [1], sum: 1, star: 80, need: 'rush' }
  ];
  SW.DAILY_GIFT = 120;   // 셋 다 하면 여는 선물 상자 기본 별

  // ---- 대장 연속 도전 ----  대장 다섯을 차례로. hp: 보통 판 대장 체력에 곱하는 값
  SW.RUSH = { n: 5, hp: [0.5, 0.55, 0.6, 0.65, 0.75], dmg: 1.3, startLv: 6, bonusLv: 2, rest: 6, wave: [1, 3, 5, 8, 11], rate: 0.8, growth: 1.4,
    clear: 150, again: 60, open: 1 };
})();
