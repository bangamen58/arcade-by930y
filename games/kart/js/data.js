// 꼬마 카트 — 캐릭터·카트 부품·아이템·코스 자료. 전부 이 게임을 위해 새로 지은 것.
(function () {
  'use strict';
  var K = window.K = window.K || {};

  // 능력치 [속도, 가속, 핸들, 무게] 1~5
  K.CHARS = [
    { id: 'mongi', name: '몽이', kind: 'dog', ai: 'puppy', col: '#f0a850', col2: '#fff3dc', st: [3, 3, 3, 3], say: '뭐든 골고루 잘하는 강아지' },
    { id: 'tori', name: '토리', kind: 'squirrel', ai: 'bunny', col: '#c8703a', col2: '#ffe2c0', st: [2, 5, 3, 2], say: '출발이 번개 같은 토끼' },
    { id: 'mungchi', name: '뭉치', kind: 'bear', col: '#8b5a3c', col2: '#e8c9a0', st: [5, 2, 2, 4], say: '무겁고 빠른 곰' },
    { id: 'ppiyak', name: '삐약이', kind: 'chick', ai: 'chick', col: '#ffd84a', col2: '#ff9a3a', st: [2, 4, 5, 1], say: '가볍고 잘 도는 병아리' },
    { id: 'nyang', name: '냥냥', kind: 'cat', col: '#9aa8d0', col2: '#ffffff', st: [4, 3, 4, 2], say: '날쌘 고양이' },
    { id: 'gaegul', name: '개굴', kind: 'frog', col: '#62c048', col2: '#eaffc0', st: [3, 4, 4, 2], say: '폴짝폴짝 개구리' },
    { id: 'kkang', name: '깡통이', kind: 'robot', col: '#b4c2d2', col2: '#ffcf3a', st: [4, 2, 3, 5], say: '튼튼한 깡통 로봇', need: 3 },
    { id: 'byeol', name: '별똥이', kind: 'alien', col: '#b488f0', col2: '#8cf0e0', st: [4, 4, 4, 3], say: '별에서 온 친구', need: 9 }
  ];
  K.BODIES = [
    { id: 'roll', name: '또르르', d: [0, 0, 0, 0], col: '#e8483c', say: '기본 카트' },
    { id: 'flat', name: '납작이', d: [1, -1, 0, 0], col: '#3c78e8', say: '속도가 빨라요' },
    { id: 'tub', name: '통통이', d: [-1, 0, 1, 0], col: '#ffb020', say: '핸들이 잘 돌아요' },
    { id: 'tank', name: '튼튼이', d: [0, -1, 0, 2], col: '#3ea858', say: '부딪혀도 안 밀려요' },
    { id: 'zap', name: '번쩍이', d: [1, 1, -1, 0], col: '#a04ce0', say: '빠르고 잘 나가요', need: 5 },
    { id: 'cloud', name: '구름차', d: [0, 1, 1, -1], col: '#58c8e8', say: '가볍게 쌩쌩', need: 12 }
  ];
  K.WHEELS = [
    { id: 'norm', name: '보통 바퀴', d: [0, 0, 0, 0], off: -0, col: '#f2f2f2', say: '기본 바퀴' },
    { id: 'mini', name: '꼬마 바퀴', d: [-1, 1, 1, 0], off: -0, col: '#ffd23f', say: '출발·핸들이 좋아요' },
    { id: 'big', name: '왕바퀴', d: [1, -1, 0, 1], off: -0.12, col: '#ff7043', say: '풀밭에서도 덜 느려요' },
    { id: 'slick', name: '매끈 바퀴', d: [1, 0, -1, 0], off: 0.05, col: '#40c4ff', say: '길 위에서 빨라요', need: 2 },
    { id: 'puff', name: '뽀글 바퀴', d: [0, 1, 0, -1], off: -0.2, col: '#b2ff59', say: '풀밭·모래에 강해요', need: 7 }
  ];
  K.STAT_NAMES = ['속도', '가속', '핸들', '무게'];
  K.CLASSES = [{ name: '쉬움', v: 24 }, { name: '보통', v: 28 }, { name: '빠름', v: 32.5 }];
  K.POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

  K.ITEMS = {
    jelly: { name: '슝슝 젤리', say: '잠깐 엄청 빨라져요', col: '#ff5fa2' },
    jelly3: { name: '젤리 세 개', say: '세 번 빨라질 수 있어요', col: '#ff5fa2' },
    ball: { name: '통통 공', say: '앞으로 굴러가서 맞으면 빙글', col: '#3fb6ff' },
    soap: { name: '미끌 비누', say: '뒤에 놓으면 밟은 차가 빙글', col: '#ffe36b' },
    bubble: { name: '방울 방패', say: '한 번 막아 줘요', col: '#8be9ff' },
    bee: { name: '따라와 꿀벌', say: '앞차를 쫓아가요', col: '#ffc21a' },
    cloud: { name: '먹구름', say: '다른 차가 모두 느려져요', col: '#8a94a8' },
    wings: { name: '훨훨 날개', say: '알아서 길을 따라 날아가요', col: '#ffffff' },
    top: { name: '빙글 팽이', say: '가까운 차를 모두 빙글', col: '#9b6bff' },
    pepper: { name: '매운 고추', say: '불꽃처럼 달려요. 부딪힌 차는 빙글', col: '#ff3b30' }
  };
  K.ITEM_IDS = ['jelly', 'jelly3', 'ball', 'soap', 'bubble', 'bee', 'cloud', 'wings', 'top', 'pepper'];
  // 순위 묶음(앞→뒤)마다 나올 무게. 뒤에 있을수록 좋은 것이 잘 나온다.
  K.ITEM_ODDS = [
    [10, 0, 18, 40, 30, 0, 0, 0, 2, 0],
    [25, 3, 22, 18, 14, 12, 0, 0, 6, 0],
    [22, 12, 12, 6, 8, 18, 6, 3, 8, 5],
    [12, 22, 5, 2, 4, 14, 12, 12, 6, 11],
    [5, 24, 0, 0, 2, 8, 14, 25, 4, 18]
  ];

  K.CUPS = [
    { id: 'sprout', name: '새싹 컵', col: '#58c468', tracks: ['beach', 'candy', 'farm', 'forest'] },
    { id: 'star', name: '별빛 컵', col: '#4c8cf0', tracks: ['snow', 'city', 'desert', 'toy'] },
    { id: 'rainbow', name: '무지개 컵', col: '#e860b0', tracks: ['volcano', 'clock', 'space', 'rainbow'] },
    { id: 'treasure', name: '보물 컵', col: '#ffb020', tracks: ['jungle', 'autumn', 'ocean', 'park'] }
  ];

  // 분위기. props: 길 바로 옆에 서는 것, far: 멀리 서는 큰 것. [이름, 무게]
  K.THEMES = {
    beach: { sky: ['#2f8fe8', '#c8ecff'], fog: [150, 620], ground: ['#f3dca4', '#ead092'], base: '#35b0e0', baseUnlit: 0, road: ['#8f909c', '#868792'], rum: ['#ff6b5e', '#ffffff'], wall: ['#ffffff', '#35b0e0'],
      mt: ['#8fd0f0', '#6cb8e0'], mtStyle: 'hill', amb: 0.52, dif: 0.7, props: [['palm', 5], ['parasol', 2], ['rock', 2], ['ball', 1]], far: [['palm', 3], ['rock', 2]], off: -0.56, tun: '#c9a36a' },
    candy: { sky: ['#ff9fd0', '#ffe9f4'], fog: [150, 600], ground: ['#bdf0c8', '#a8e6b6'], base: '#ffd6ea', road: ['#f6a6c8', '#f29abf'], rum: ['#ffffff', '#ff5fa2'], wall: ['#ff5fa2', '#ffffff'],
      mt: ['#ffc2e0', '#f7a6cf'], mtStyle: 'round', amb: 0.56, dif: 0.66, props: [['cane', 4], ['lolli', 4], ['gum', 2]], far: [['cake', 3], ['lolli', 2], ['donut', 1]], off: -0.56, tun: '#d9853b' },
    farm: { sky: ['#4aa8f0', '#d8f2ff'], fog: [160, 640], ground: ['#7ccc5a', '#70c050'], base: '#68b84a', road: ['#b89a72', '#ae906a'], rum: ['#f4efe0', '#c0553a'], wall: ['#f4efe0', '#c0553a'],
      mt: ['#8ccf7a', '#6ab860'], mtStyle: 'hill', amb: 0.52, dif: 0.7, props: [['tree', 5], ['hay', 3], ['flower', 3]], far: [['tree', 4], ['mill', 1], ['barn', 1]], off: -0.56, tun: '#9a6a3c' },
    forest: { sky: ['#58b0a0', '#dff6d8'], fog: [110, 520], ground: ['#4e9e4a', '#469444'], base: '#3e8a40', road: ['#8a6e52', '#80664c'], rum: ['#e8d8a8', '#5a8a3a'], wall: ['#8a5a34', '#a8703c'],
      mt: ['#5aa070', '#3e8858'], mtStyle: 'hill', amb: 0.5, dif: 0.66, props: [['mush', 5], ['tree', 3], ['stump', 2], ['flower', 2]], far: [['bigmush', 3], ['tree', 3]], off: -0.54, tun: '#6a4426' },
    snow: { sky: ['#6aa8e8', '#eef6ff'], fog: [120, 540], ground: ['#f4f8ff', '#e4eefa'], base: '#dfeaf6', road: ['#8c94a4', '#848c9c'], rum: ['#4c8cf0', '#ffffff'], wall: ['#ffffff', '#4c8cf0'],
      mt: ['#c8d8ee', '#a8c0e0'], mtStyle: 'peak', amb: 0.58, dif: 0.62, props: [['pine', 6], ['snowman', 1], ['rock', 1]], far: [['pine', 5], ['igloo', 1]], off: -0.58, tun: '#9cc0e8', weather: 'snow', iceRoad: ['#bfe6ff', '#aedcfa'] },
    city: { sky: ['#141a40', '#4a3a78'], fog: [120, 560], ground: ['#3a4058', '#343a50'], base: '#262b40', road: ['#4a4e60', '#444858'], rum: ['#ffd23f', '#22263a'], wall: ['#ffd23f', '#22263a'],
      mt: ['#252a50', '#1a1e3c'], mtStyle: 'city', amb: 0.5, dif: 0.5, props: [['lamp', 4], ['sign', 2], ['bush', 2]], far: [['tower', 6], ['tower2', 3]], off: -0.58, tun: '#30364c', night: 1 },
    desert: { sky: ['#f08a4a', '#ffe6b8'], fog: [150, 600], ground: ['#eac27a', '#e0b66c'], base: '#dcae64', road: ['#a8845c', '#9e7a54'], rum: ['#f4e6c0', '#b0542a'], wall: ['#d8a860', '#b88848'],
      mt: ['#e0a060', '#c8854a'], mtStyle: 'mesa', amb: 0.54, dif: 0.7, props: [['cactus', 4], ['pillar', 3], ['rock', 3]], far: [['pyramid', 2], ['pillar', 2], ['rock', 3]], off: -0.54, tun: '#b88848' },
    toy: { sky: ['#ffe2a8', '#fff6e0'], fog: [170, 640], ground: ['#e8b878', '#e0ae6c'], base: '#d8a460', road: ['#5f86d8', '#587ecf'], rum: ['#ffffff', '#ff5a4a'], wall: ['#ff5a4a', '#ffd23f'],
      mt: ['#f4c890', '#e8b478'], mtStyle: 'blocks', amb: 0.58, dif: 0.64, props: [['block', 5], ['pencil', 2], ['ball', 2]], far: [['blocks', 4], ['ball', 2], ['pencil', 1]], off: -0.58, tun: '#8a5a34' },
    volcano: { sky: ['#3a1420', '#e0603a'], fog: [130, 560], ground: ['#5a4640', '#4e3c38'], base: '#ff7a1a', baseUnlit: 1, road: ['#6a5e60', '#625658'], rum: ['#ffb020', '#3a2a2a'], wall: ['#3a2a2a', '#ffb020'],
      mt: ['#5a2a2a', '#3e1c20'], mtStyle: 'peak', amb: 0.5, dif: 0.62, props: [['spire', 4], ['rock', 3]], far: [['spire', 3], ['cone', 1]], off: -0.56, tun: '#3a2a2a', weather: 'ember', night: 0.5 },
    clock: { sky: ['#e8b86a', '#fff0c8'], fog: [140, 560], ground: ['#b88a50', '#ae8048'], base: '#8a6238', road: ['#7a8088', '#727880'], rum: ['#ffd23f', '#5a4630'], wall: ['#c8a050', '#8a6238'],
      mt: ['#d09a58', '#b88048'], mtStyle: 'blocks', amb: 0.54, dif: 0.66, props: [['gear', 4], ['pipe', 3], ['crate', 2]], far: [['chimney', 3], ['gear', 2], ['clockt', 1]], off: -0.56, tun: '#5a4630' },
    space: { sky: ['#06061c', '#1a1440'], fog: [200, 700], ground: ['#4a5a8a', '#42527e'], base: null, road: ['#7888b8', '#6e7eae'], rum: ['#40e0ff', '#ffffff'], wall: ['#40e0ff', '#c8d4f0'],
      mt: null, mtStyle: 'none', amb: 0.5, dif: 0.6, props: [['antenna', 3], ['lightp', 3]], far: [['planet', 2], ['rockf', 5], ['sat', 2]], off: -0.6, tun: '#3a4670', night: 1, stars: 1 },
    rainbow: { sky: ['#5a8cf0', '#ffd8f0'], fog: [200, 700], ground: ['#ffffff', '#f0f4ff'], base: null, road: ['#ffffff', '#f4f4ff'], rum: ['#ffffff', '#ffd23f'], wall: ['#ffffff', '#ffd23f'],
      mt: ['#f4e0ff', '#e0c8f8'], mtStyle: 'round', amb: 0.6, dif: 0.6, props: [['starp', 4], ['cloudp', 3]], far: [['cloudf', 6], ['starp', 2], ['arc', 1]], off: -0.6, tun: '#ffffff', rainbow: 1, deco: 'birds' },
    jungle: { sky: ['#2e9a8e', '#dcf6d4'], fog: [100, 480], ground: ['#3e9a44', '#378e3e'], base: '#2f9ad0', road: ['#a8744a', '#9e6c44'], rum: ['#ffd23f', '#3e8a40'], wall: ['#7a5a34', '#5a8a3a'],
      mt: ['#3a8a5a', '#2a7048'], mtStyle: 'round', amb: 0.52, dif: 0.66, props: [['fern', 5], ['jtree', 3], ['bigflower', 2], ['mrock', 2]], far: [['jtree', 5], ['falls', 1], ['bigfern', 2]], off: -0.54, tun: '#6a4426', weather: 'firefly', deco: 'birds' },
    autumn: { sky: ['#f0965a', '#fff0d4'], fog: [140, 580], ground: ['#d89a3a', '#cc8e34'], base: '#c8842e', road: ['#8a7a70', '#827268'], rum: ['#ff6a2a', '#fff4e0'], wall: ['#a8582a', '#ffd08a'],
      mt: ['#d0703a', '#b85a30'], mtStyle: 'hill', amb: 0.54, dif: 0.7, props: [['maple', 5], ['pumpkin', 2], ['hay', 2], ['leafpile', 2]], far: [['maple', 6], ['barn', 1], ['mill', 1]], off: -0.56, tun: '#7a4a26', weather: 'leaf', deco: 'balloon' },
    ocean: { sky: ['#0a3a7a', '#48c4dc'], fog: [90, 420], ground: ['#f0dca0', '#e6d090'], base: '#e0c888', road: ['#4a8ab8', '#4482b0'], rum: ['#ff8a6a', '#ffffff'], wall: ['#ff8ab0', '#ffd23f'],
      mt: ['#2a7ab0', '#1e6a9e'], mtStyle: 'round', amb: 0.56, dif: 0.6, props: [['coral', 4], ['seaweed', 4], ['shell', 2], ['starfish', 1]], far: [['bigcoral', 4], ['clam', 1], ['ship', 1], ['seaweed', 2]], off: -0.56, tun: '#3a6a9a', weather: 'bubble', under: 1, deco: 'fish' },
    park: { sky: ['#3a2a7a', '#ffa0b8'], fog: [150, 600], ground: ['#5ab868', '#52ac60'], base: '#4aa058', road: ['#5a5a78', '#545474'], rum: ['#ff4a8a', '#ffe04a'], wall: ['#ff4a8a', '#ffffff'],
      mt: ['#6a4a9a', '#4e3a80'], mtStyle: 'round', amb: 0.54, dif: 0.6, props: [['balloons', 3], ['bulblamp', 3], ['flagpole', 2], ['icecream', 2]], far: [['ferris', 1], ['tent', 2], ['coaster', 1], ['balloons', 2]], off: -0.56, tun: '#8a3a6a', weather: 'confetti', night: 0.4, deco: 'balloon' }
  };

  // 하늘 꾸밈: birds 새 떼, balloon 열기구, fish 물고기 떼
  K.THEMES.autumn.tuft = 'leaf'; K.THEMES.snow.tuft = null; K.THEMES.city.tuft = null; K.THEMES.toy.tuft = null; K.THEMES.clock.tuft = null;
  [['beach', 'birds'], ['candy', 'balloon'], ['farm', 'balloon'], ['forest', 'birds'], ['snow', 'birds'], ['desert', 'balloon'], ['toy', 'balloon']].forEach(function (p) { K.THEMES[p[0]].deco = p[1]; });

  // 코스. pts = [x, z, 높이] (닫힌 고리) 또는 polar. 위치값 f 는 한 바퀴를 0~1 로 본 자리.
  K.TRACKS = [
    { id: 'beach', name: '솔바람 바닷가', theme: 'beach', len: 930, hw: 8, mg: 8, say: '넓고 쉬운 길. 게를 조심!',
      polar: { R: 150, sx: 1.3, sz: 0.85, h: [[2, 10, 0.6], [3, 12, 2.0]], y: [3, [1, 2.5, 0], [2, 1.5, 1]] },
      jumps: [0.68], pads: [[0.16, 0], [0.8, 3]], boxes: [0.1, 0.4, 0.74],
      branches: [{ a: 0.46, b: 0.6, off: -27, hw: 4.5, surf: 'dirt' }],
      movers: [{ k: 'crab', f: 0.33, amp: 5.5, w: 1.1 }, { k: 'crab', f: 0.88, amp: 5.5, w: 0.9, ph: 2 }] },
    { id: 'candy', name: '사탕 마을', theme: 'candy', len: 1010, hw: 7.5, mg: 8, say: '도넛 굴을 지나요. 굴러오는 풍선껌!',
      pts: [[0, 0, 0], [100, 0, 0], [200, 0, 1], [260, 40, 3], [260, 160, 6], [200, 200, 6], [162, 180, 5], [152, 130, 4], [135, 100, 3], [110, 90, 2], [85, 100, 3], [68, 130, 4], [58, 180, 5], [20, 200, 5], [-40, 160, 3], [-40, 40, 0]],
      jumps: [0.86], pads: [[0.3, -2], [0.62, 0]], boxes: [0.08, 0.38, 0.72], tunnels: [[0.44, 0.5]],
      branches: [{ a: 0.16, b: 0.3, off: -27, hw: 5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'gumball', f: 0.57, amp: 5, w: 1.3 }, { k: 'gumball', f: 0.95, amp: 5, w: 1.0, ph: 1.5 }] },
    { id: 'farm', name: '풀잎 목장', theme: 'farm', len: 1000, hw: 7.5, mg: 8, say: '오르락내리락 언덕. 양이 길을 건너요',
      polar: { R: 150, sx: 1.15, sz: 0.95, h: [[3, 24, 0.3], [5, 8, 1.5]], y: [8, [2, 6, 0.5], [3, 3, 2]] },
      jumps: [0.08, 0.78], pads: [[0.2, 0], [0.5, -3]], boxes: [0.16, 0.44, 0.68, 0.9],
      branches: [{ a: 0.28, b: 0.42, off: -27, hw: 4.5, surf: 'dirt' }],
      movers: [{ k: 'sheep', f: 0.22, amp: 5, w: 0.7 }, { k: 'sheep', f: 0.24, amp: 5, w: 0.7, ph: 1.6 }, { k: 'sheep', f: 0.73, amp: 5, w: 0.8, ph: 3 }] },
    { id: 'forest', name: '통통 버섯 숲', theme: 'forest', len: 1080, hw: 7, mg: 7, say: '통나무 굴과 통통 점프대',
      pts: [[0, 0, 2], [90, -10, 2], [170, 10, 3], [230, 60, 5], [240, 130, 8], [200, 180, 9], [140, 170, 8], [100, 130, 6], [50, 120, 5], [0, 150, 6], [-40, 210, 8], [-110, 220, 9], [-160, 170, 7], [-150, 100, 4], [-100, 40, 2], [-50, 10, 2]],
      jumps: [0.24, 0.62, 0.9], pads: [[0.47, 0], [0.76, 2]], boxes: [0.06, 0.34, 0.56, 0.82], tunnels: [[0.39, 0.44]],
      branches: [{ a: 0.67, b: 0.81, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'snail', f: 0.16, amp: 4.5, w: 0.5 }, { k: 'snail', f: 0.52, amp: 4.5, w: 0.5, ph: 2 }] },

    { id: 'snow', name: '눈꽃 산', theme: 'snow', len: 1260, hw: 7, mg: 7, say: '꼬불꼬불 산길. 얼음은 미끌!',
      pts: [[0, 0, 0], [100, 0, 0], [190, 10, 2], [240, 50, 6], [230, 110, 10], [170, 130, 13], [90, 120, 15], [30, 140, 18], [10, 190, 22], [50, 230, 26], [130, 235, 28], [210, 240, 28], [260, 280, 30], [240, 340, 32], [170, 360, 30], [80, 350, 26], [-10, 330, 20], [-70, 280, 14], [-90, 200, 8], [-90, 110, 3], [-70, 40, 0]],
      jumps: [0.8], pads: [[0.03, 0], [0.7, -2]], boxes: [0.1, 0.3, 0.52, 0.76], ice: [[0.2, 0.27], [0.62, 0.7]], tunnels: [[0.4, 0.45]],
      branches: [{ a: 0.48, b: 0.6, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'snowball', f: 0.36, amp: 5, w: 1.2 }, { k: 'snowball', f: 0.72, amp: 5, w: 1.0, ph: 2 }] },
    { id: 'city', name: '반짝 밤 도시', theme: 'city', len: 1160, hw: 7.5, mg: 5, say: '네모난 길모퉁이와 느린 차들',
      pts: [[0, 0, 0], [120, 0, 0], [200, 0, 0], [250, 30, 1], [260, 100, 3], [250, 170, 5], [200, 200, 5], [150, 230, 5], [140, 300, 3], [90, 340, 2], [20, 340, 2], [-40, 310, 3], [-50, 240, 5], [-50, 170, 5], [-100, 130, 3], [-170, 130, 1], [-220, 90, 0], [-220, 30, 0], [-180, 0, 0], [-90, 0, 0]],
      jumps: [0.6], pads: [[0.08, 3], [0.36, 0], [0.9, -3]], boxes: [0.12, 0.3, 0.55, 0.8], tunnels: [[0.2, 0.27]],
      branches: [{ a: 0.74, b: 0.88, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'car', f: 0.05, lat: -3.5, along: 9 }, { k: 'car', f: 0.4, lat: 3.5, along: 8 }, { k: 'car', f: 0.82, lat: -3.5, along: 10 }] },
    { id: 'desert', name: '모래바람 옛터', theme: 'desert', len: 1080, hw: 7, mg: 9, say: '모래 지름길과 굴러오는 풀뭉치',
      polar: { R: 155, sx: 1.35, sz: 0.8, h: [[2, 14, 1.0], [5, 11, 0.2], [4, 6, 2.2]], y: [6, [1, 4, 1], [3, 3, 0]] },
      jumps: [0.3, 0.85], pads: [[0.48, 0], [0.78, 2]], boxes: [0.08, 0.36, 0.6, 0.92], tunnels: [[0.68, 0.73]],
      branches: [{ a: 0.5, b: 0.64, off: -27, hw: 4.5, surf: 'dirt' }, { a: 0.09, b: 0.23, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'weed', f: 0.42, amp: 5.5, w: 1.4 }, { k: 'weed', f: 0.55, amp: 5.5, w: 1.1, ph: 1 }, { k: 'weed', f: 0.97, amp: 5, w: 1.2, ph: 2.5 }] },
    { id: 'toy', name: '장난감 방', theme: 'toy', len: 1200, hw: 7, mg: 6, say: '블록 사이를 요리조리. 기차 조심!',
      pts: [[0, 0, 0], [110, 0, 0], [180, 30, 2], [190, 100, 5], [140, 140, 7], [60, 130, 7], [0, 160, 5], [-10, 230, 3], [50, 270, 3], [140, 265, 5], [210, 300, 8], [215, 370, 10], [150, 410, 10], [50, 405, 8], [-50, 400, 6], [-120, 350, 5], [-130, 260, 4], [-130, 160, 2], [-125, 70, 0], [-80, 10, 0]],
      jumps: [0.28, 0.5, 0.74], pads: [[0.04, 0], [0.4, -2], [0.92, 2]], boxes: [0.1, 0.34, 0.58, 0.84], tunnels: [[0.64, 0.69]],
      branches: [{ a: 0.08, b: 0.22, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'train', f: 0.2, amp: 6, w: 0.8 }, { k: 'marble', f: 0.45, amp: 5, w: 1.5 }, { k: 'marble', f: 0.97, amp: 5, w: 1.2, ph: 2 }] },

    { id: 'volcano', name: '부글부글 화산', theme: 'volcano', len: 1120, hw: 7.5, mg: 2.5, edge: 'fall', say: '길 밖은 뜨거운 용암! 불기둥을 피해요',
      polar: { R: 150, sx: 1.2, sz: 0.9, h: [[3, 18, 1.1], [4, 12, 0.4]], y: [10, [1, 6, 0], [2, 4, 1.3]] },
      jumps: [0.4, 0.83], pads: [[0.1, 0], [0.6, 0]], boxes: [0.06, 0.3, 0.52, 0.76], rails: [[0.16, 0.26], [0.66, 0.74], [0.9, 0.97]],
      branches: [{ a: 0.43, b: 0.57, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'flame', f: 0.22, lat: -3.5, on: 1.3, off: -1.7 }, { k: 'flame', f: 0.23, lat: 3.5, on: 1.3, off: -1.7, ph: 1.5 }, { k: 'flame', f: 0.7, lat: 0, on: 1.2, off: -1.8 }, { k: 'lavarock', f: 0.47, amp: 5.5, w: 1.3 }] },
    { id: 'clock', name: '똑딱 시계 공장', theme: 'clock', len: 1150, hw: 7, mg: 5, say: '톱니바퀴와 씽씽 발판',
      pts: [[0, 0, 0], [100, 0, 0], [170, 20, 2], [200, 80, 5], [170, 140, 7], [100, 150, 7], [60, 200, 5], [90, 260, 4], [160, 280, 6], [190, 340, 9], [150, 400, 11], [70, 410, 10], [0, 380, 8], [-30, 310, 6], [-20, 230, 5], [-50, 160, 4], [-110, 130, 2], [-140, 70, 0], [-100, 10, 0]],
      jumps: [0.34, 0.7], pads: [[0.06, -3], [0.07, 3], [0.22, 0], [0.5, 0], [0.62, -2], [0.86, 2]], boxes: [0.12, 0.4, 0.58, 0.8], tunnels: [[0.26, 0.31]],
      branches: [{ a: 0.8, b: 0.94, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'gearm', f: 0.17, amp: 5.5, w: 1.0 }, { k: 'gearm', f: 0.45, amp: 5.5, w: 1.3, ph: 1 }, { k: 'gearm', f: 0.66, amp: 5.5, w: 1.1, ph: 2 }, { k: 'gearm', f: 0.93, amp: 5, w: 1.4, ph: 3 }] },
    { id: 'space', name: '둥둥 우주 정거장', theme: 'space', len: 1160, hw: 8, mg: 0, edge: 'fall', grav: 0.6, say: '몸이 가벼워서 멀리 뛰어요. 떨어지지 않게!',
      polar: { R: 160, sx: 1.1, sz: 1.0, h: [[4, 16, 0.2], [6, 7, 1.0], [2, 10, 2]], y: [12, [2, 6, 0], [3, 5, 1]] },
      jumps: [0.2, 0.58, 0.8], pads: [[0.02, 0], [0.34, 0], [0.68, 0]], boxes: [0.08, 0.28, 0.48, 0.74, 0.92],
      rails: [[0.1, 0.18], [0.24, 0.32], [0.6, 0.66], [0.84, 0.9]],
      branches: [{ a: 0.4, b: 0.54, off: -27, hw: 5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'asteroid', f: 0.13, amp: 6, w: 0.9 }, { k: 'asteroid', f: 0.58, amp: 6, w: 1.1, ph: 2 }, { k: 'asteroid', f: 0.96, amp: 5, w: 0.8, ph: 4 }] },
    { id: 'rainbow', name: '구름 위 무지개 길', theme: 'rainbow', len: 1200, hw: 8, mg: 0, edge: 'fall', say: '하늘 위 무지개 길. 마지막 코스!',
      pts: [[0, 0, 10], [120, 0, 10], [220, 30, 13], [280, 110, 18], [260, 210, 24], [170, 260, 28], [80, 230, 24], [30, 160, 18], [-40, 130, 14], [-120, 160, 16], [-150, 240, 22], [-230, 280, 26], [-310, 230, 22], [-320, 130, 16], [-260, 50, 12], [-160, 10, 10], [-80, 0, 10]],
      jumps: [0.16, 0.46, 0.72], pads: [[0.04, 0], [0.3, 0], [0.56, 0], [0.86, 0]], boxes: [0.08, 0.26, 0.5, 0.66, 0.9],
      rails: [[0.19, 0.3], [0.36, 0.44], [0.76, 0.84]],
      branches: [{ a: 0.56, b: 0.7, off: -27, hw: 5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'starm', f: 0.34, amp: 6, w: 1.0 }, { k: 'starm', f: 0.74, amp: 6, w: 1.2, ph: 2 }, { k: 'starm', f: 0.95, amp: 5, w: 0.9, ph: 4 }] },

    { id: 'jungle', name: '정글 폭포 길', theme: 'jungle', len: 1120, hw: 7.5, mg: 6, say: '통나무 굴과 굴러오는 코코넛',
      polar: { R: 150, sx: 1.25, sz: 0.9, h: [[3, 16, 0.8], [5, 7, 2.1]], y: [6, [2, 5, 0.3], [3, 3, 1.8]] },
      jumps: [0.2, 0.76], pads: [[0.12, 0], [0.6, -2], [0.9, 2]], boxes: [0.07, 0.36, 0.64, 0.86], tunnels: [[0.5, 0.55]],
      branches: [{ a: 0.31, b: 0.43, off: -27, hw: 4.5, surf: 'dirt' }],
      movers: [{ k: 'coconut', f: 0.22, amp: 5.5, w: 1.2 }, { k: 'coconut', f: 0.6, amp: 5.5, w: 1.0, ph: 2 }, { k: 'parrot', f: 0.95, amp: 5, w: 0.8 }] },
    { id: 'autumn', name: '단풍 언덕길', theme: 'autumn', len: 1150, hw: 7.5, mg: 7, say: '낙엽이 날리는 언덕. 도토리가 굴러와요',
      pts: [[0, 0, 0], [110, 0, 0], [200, 20, 3], [240, 90, 7], [210, 160, 10], [140, 180, 10], [90, 230, 8], [110, 300, 6], [190, 330, 8], [240, 390, 11], [190, 450, 12], [90, 440, 9], [10, 400, 6], [-50, 340, 4], [-70, 260, 5], [-130, 210, 6], [-160, 130, 4], [-130, 50, 1], [-70, 10, 0]],
      jumps: [0.22, 0.58], pads: [[0.04, 0], [0.4, 2], [0.8, -2]], boxes: [0.1, 0.32, 0.54, 0.76, 0.92], tunnels: [[0.68, 0.73]],
      branches: [{ a: 0.84, b: 0.96, off: -27, hw: 4.5, surf: 'dirt' }],
      movers: [{ k: 'acorn', f: 0.15, amp: 5.5, w: 1.1 }, { k: 'acorn', f: 0.47, amp: 5.5, w: 1.3, ph: 1 }, { k: 'hedgehog', f: 0.63, amp: 5, w: 0.7 }] },
    { id: 'ocean', name: '바닷속 산호 길', theme: 'ocean', len: 1140, hw: 8, mg: 6, grav: 0.75, say: '바닷속이라 붕~ 떠요. 해파리를 조심!',
      polar: { R: 160, sx: 1.15, sz: 0.95, h: [[2, 12, 0.3], [4, 13, 1.2], [6, 4, 0.5]], y: [8, [1, 5, 0.7], [3, 4, 2]] },
      jumps: [0.25, 0.7], pads: [[0.05, 0], [0.4, -2], [0.42, 2], [0.85, 0]], boxes: [0.1, 0.33, 0.56, 0.8], tunnels: [[0.6, 0.65]],
      branches: [{ a: 0.44, b: 0.56, off: -27, hw: 5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'jelly', f: 0.18, amp: 5.5, w: 0.9 }, { k: 'jelly', f: 0.5, amp: 5.5, w: 1.1, ph: 2 }, { k: 'fishm', f: 0.76, amp: 6, w: 1.3 }, { k: 'fishm', f: 0.93, amp: 6, w: 1.1, ph: 3 }] },
    { id: 'park', name: '반짝 놀이공원', theme: 'park', len: 1200, hw: 7.5, mg: 6, say: '대관람차 옆을 쌩쌩! 빙글빙글 찻잔 조심',
      pts: [[0, 0, 0], [120, 0, 0], [210, 10, 2], [260, 70, 5], [250, 150, 8], [180, 190, 9], [120, 170, 8], [70, 200, 6], [60, 270, 4], [120, 320, 5], [200, 330, 8], [250, 390, 11], [200, 450, 11], [110, 450, 9], [20, 420, 6], [-50, 380, 4], [-90, 300, 3], [-140, 230, 4], [-150, 140, 3], [-120, 60, 1], [-60, 10, 0]],
      jumps: [0.3, 0.6, 0.86], pads: [[0.06, 0], [0.2, -2], [0.46, 2], [0.72, 0]], boxes: [0.1, 0.36, 0.52, 0.78, 0.94], tunnels: [[0.4, 0.44]],
      branches: [{ a: 0.64, b: 0.76, off: -27, hw: 4.5, surf: 'road', boxes: 1 }],
      movers: [{ k: 'teacup', f: 0.16, amp: 5, w: 0.9 }, { k: 'teacup', f: 0.53, amp: 5, w: 1.1, ph: 2 }, { k: 'duck', f: 0.82, amp: 5.5, w: 0.8 }] }
  ];
  K.trackById = function (id) { for (var i = 0; i < K.TRACKS.length; i++) if (K.TRACKS[i].id === id) return K.TRACKS[i]; return null; };
})();
