// 꼬마 왕국 — 더 오래 즐길 거리: 꼬마 영웅 별이, 오늘의 모험(하루 3개), 보물 상자, 도감.
// 이름·그림·수치는 전부 이 게임에서 새로 지은 것. 기존 건물·병사 수치는 건드리지 않는다.
(function () {
  var V = window.V, UI = V.UI, h = UI.h, $ = UI.$;
  var D = (V.D = {});

  // ---------- 꼬마 영웅 별이 (한 판에 한 번, 공짜로 함께 싸운다) ----------
  V.TROOP.hero = { name: '꼬마 영웅 별이', hp: 300, dmg: 26, cd: 1.0, range: 0.6, spd: 2.3, house: 0, res: 'fruit', cost: 0, time: 0, pref: 'any', unlock: 1, splash: 0.5, hero: 1,
    desc: '별 칼을 든 우리 왕국의 꼬마 영웅이에요. 싸울수록 레벨이 올라 점점 세져요.' };
  V.TROOP.hero2 = V.TROOP.hero; V.TROOP.hero3 = V.TROOP.hero; // 옷만 다르다
  V.HERO_MAX = 10;
  V.HERO_SKINS = [
    { id: 'hero', name: '파랑 망토', need: '처음부터 입고 있어요', ok: function () { return true; } },
    { id: 'hero2', name: '꽃잎 망토', need: '스티커 12종 모으기', ok: function () { return D.stkKinds() >= 12; } },
    { id: 'hero3', name: '황금 갑옷', need: '별이 10레벨', ok: function (S) { return S.hero.lv >= V.HERO_MAX; } }
  ];
  D.heroOpen = function () { var S = V.S; return (S.story[0] || 0) > 0 || (S.stat.raidWin || 0) > 0; };
  D.heroNeed = function (lv) { return 40 + lv * 30; }; // lv → lv+1 에 필요한 경험치
  D.heroSkin = function () { var S = V.S, s = S.hero.skin; for (var i = 0; i < V.HERO_SKINS.length; i++) if (V.HERO_SKINS[i].id === s && V.HERO_SKINS[i].ok(S)) return s; return 'hero'; };
  // 경험치를 주고 오른 레벨 수를 돌려준다. 레벨이 오를 때마다 💎 3
  D.heroXp = function (n) {
    var H = V.S.hero, up = 0;
    if (H.lv >= V.HERO_MAX) return 0;
    H.xp += n;
    while (H.lv < V.HERO_MAX && H.xp >= D.heroNeed(H.lv)) { H.xp -= D.heroNeed(H.lv); H.lv++; up++; V.S.gem += 3; }
    if (H.lv >= V.HERO_MAX) H.xp = 0;
    V.saveSoon();
    return up;
  };

  // ---------- 스티커 (보물 상자에서 나온다) ----------
  // r: 0 흔함 · 1 귀함 · 2 아주 귀함
  V.STICKERS = [
    ['lady', '🐞', '점박이 무당벌레', 0], ['snail', '🐌', '느림보 달팽이', 0], ['frog', '🐸', '풀잎 개구리', 0], ['chick', '🐤', '아기 병아리', 0],
    ['bee', '🐝', '붕붕 꿀벌', 0], ['bfly', '🦋', '팔랑 나비', 0], ['squir', '🐿️', '도토리 다람쥐', 0], ['hedge', '🦔', '가시 고슴도치', 0],
    ['bunny', '🐰', '깡총 토끼', 0], ['turtle', '🐢', '느긋 거북이', 0], ['duck', '🦆', '꽥꽥 오리', 0], ['mouse', '🐭', '치즈 생쥐', 0],
    ['piggy', '🐷', '분홍 아기 돼지', 0], ['puppy', '🐶', '멍멍 강아지', 0],
    ['owl', '🦉', '밤하늘 부엉이', 1], ['fox', '🦊', '꼬리 여우', 1], ['peng', '🐧', '뒤뚱 펭귄', 1], ['panda', '🐼', '대나무 판다', 1],
    ['koala', '🐨', '졸린 코알라', 1], ['octo', '🐙', '여덟 팔 문어', 1], ['whale', '🐳', '물뿜 고래', 1],
    ['uni', '🦄', '꿈꾸는 유니콘', 2], ['dino', '🦕', '아기 공룡', 2], ['rainbow', '🌈', '일곱 빛 무지개', 2]
  ].map(function (a) { return { id: a[0], icon: a[1], name: a[2], r: a[3] }; });
  D.stkKinds = function () { var n = 0, s = V.S.stk; for (var k in s) if (s[k] > 0) n++; return n; };
  function rollSticker() {
    var w = [10, 4, 1], tot = 0, i;
    for (i = 0; i < V.STICKERS.length; i++) tot += w[V.STICKERS[i].r];
    var x = Math.random() * tot;
    for (i = 0; i < V.STICKERS.length; i++) { x -= w[V.STICKERS[i].r]; if (x <= 0) return V.STICKERS[i]; }
    return V.STICKERS[0];
  }

  // ---------- 저장 칸 (옛 저장에도 기본값을 채운다. 있던 칸은 그대로) ----------
  D.fix = function (S) {
    if (!S.hero || typeof S.hero !== 'object') S.hero = { lv: 1, xp: 0, skin: 'hero' };
    if (!(S.hero.lv >= 1)) S.hero.lv = 1; if (!(S.hero.xp >= 0)) S.hero.xp = 0; if (!S.hero.skin) S.hero.skin = 'hero';
    if (!S.chest || typeof S.chest !== 'object') S.chest = { w: 0, s: 0, g: 0 };
    ['w', 's', 'g'].forEach(function (k) { if (!(S.chest[k] >= 0)) S.chest[k] = 0; });
    ['stk', 'book', 'seenT', 'seenB', 'daily'].forEach(function (k) { if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {}; });
    D.sync(S);
  };
  var oldLoad = V.load;
  V.load = function () { var S = oldLoad.apply(this, arguments); D.fix(S); return S; };
  // 본 적 있는 병사·건물 (도감)
  D.sync = function (S) {
    S = S || V.S;
    for (var t in S.army) if (S.army[t] > 0 && V.TROOP[t]) S.seenT[t] = 1;
    for (t in S.res) if (S.res[t] > 1 && V.TROOP[t]) S.seenT[t] = 1;
    for (var i = 0; i < S.q.length; i++) S.seenT[S.q[i].t] = 1;
    for (i = 0; i < S.b.length; i++) { var b = S.b[i]; if (b.lv > 0 && V.BLD[b.t].cat !== 'obst') S.seenB[b.t] = 1; }
  };

  // ---------- 오늘의 모험 (날짜가 바뀌면 새 3개) ----------
  D.POOL = [
    { id: 'fruit', k: 'gotFruit', n: function (L) { return 400 * L; }, t: function (n) { return '열매 ' + V.fmt(n) + '개 모으기'; }, ic: '🍎' },
    { id: 'collect', k: 'collects', n: function () { return 5; }, t: function (n) { return '농장·샘에서 ' + n + '번 모으기'; }, ic: '🧺' },
    { id: 'train', k: 'trained', n: function (L) { return Math.min(20, 6 + 2 * L); }, t: function (n) { return '병사 ' + n + '명 훈련하기'; }, ic: '⚔️' },
    { id: 'battle', k: 'battles', n: function () { return 2; }, t: function (n) { return '습격이나 이야기 ' + n + '판 하기'; }, ic: '🗺️' },
    { id: 'stars', k: 'starsGot', n: function () { return 4; }, t: function (n) { return '싸움에서 별 ' + n + '개 따기'; }, ic: '⭐' },
    { id: 'build', k: 'builds', n: function () { return 2; }, t: function (n) { return '건물 ' + n + '번 짓거나 올리기'; }, ic: '🔨' },
    { id: 'hero', k: 'heroRuns', n: function () { return 2; }, t: function (n) { return '별이와 함께 ' + n + '번 싸우기'; }, ic: '🌟', hero: 1 },
    { id: 'raid', k: 'raidWin', n: function () { return 1; }, t: function (n) { return '습격에서 ' + n + '번 이기기'; }, ic: '🏆' }
  ];
  D.dayKey = function () { var d = new Date(V.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function poolOf(id) { for (var i = 0; i < D.POOL.length; i++) if (D.POOL[i].id === id) return D.POOL[i]; return null; }
  D.daily = function () {
    var S = V.S, key = D.dayKey(), Dy = S.daily;
    if (Dy.d === key && Array.isArray(Dy.list)) return Dy;
    var d = new Date(V.now()), rnd = V.rng(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() + 77), L = V.hqLv();
    var can = D.POOL.filter(function (p) { return !p.hero || D.heroOpen(); }), list = [];
    while (list.length < 3 && can.length) { var i = Math.floor(rnd() * can.length); list.push({ id: can[i].id, n: can[i].n(L) }); can.splice(i, 1); }
    var base = {}; D.POOL.forEach(function (p) { base[p.k] = S.stat[p.k] || 0; });
    S.daily = { d: key, list: list, base: base, got: {}, bonus: 0, L: L };
    V.saveSoon();
    return S.daily;
  };
  D.dProg = function (m) { var S = V.S, p = poolOf(m.id), Dy = S.daily; return Math.max(0, Math.min(m.n, (S.stat[p.k] || 0) - (Dy.base[p.k] || 0))); };
  D.dReward = function () { var L = V.S.daily.L || 1; return { gem: 2, fruit: 100 * L, dew: 100 * L }; };
  D.dClaimable = function () {
    var Dy = D.daily(), n = 0, all = true;
    Dy.list.forEach(function (m) { if (Dy.got[m.id]) return; all = false; if (D.dProg(m) >= m.n) n++; });
    if (all && Dy.list.length && !Dy.bonus) n++;
    return n;
  };
  function rwText(rw) { var a = []; ['fruit', 'dew', 'gem'].forEach(function (r) { if (rw[r]) a.push(V.RES[r].icon + ' ' + V.fmt(rw[r])); }); return a.join('  '); }
  // 할 일 창의 「오늘의 모험」 칸
  D.dailyView = function () {
    var S = V.S, Dy = D.daily(), body = h('div', 'quests'), done = 0;
    Dy.list.forEach(function (m) { if (Dy.got[m.id]) done++; });
    body.appendChild(h('div', 'note dnote', ['☀️ 오늘의 모험 ' + done + ' / 3 · 날마다 새 모험이 와요. 셋 다 끝내면 ', h('b', null, '은빛 보물 상자'), '!']));
    Dy.list.forEach(function (m) {
      var p = poolOf(m.id), v = D.dProg(m), ok = v >= m.n, got = !!Dy.got[m.id], rw = D.dReward();
      var row = h('div', 'quest daily' + (got ? ' done' : ok ? ' ok' : ''), [
        h('i', 'dic', p.ic),
        h('div', 'qt', [h('b', null, p.t(m.n)), h('small', null, V.fmt(v) + ' / ' + V.fmt(m.n) + '  ·  ' + rwText(rw)), h('div', 'qbar', h('u', null, null))]),
        got ? h('span', 'dok', '✔ 끝') : h('button', ok ? 'get' : 'get dim', ok ? '받기' : '아직', function () {
          if (!ok) return UI.no('아직 다 못 했어요');
          Dy.got[m.id] = 1; UI.give(rw); V.Sfx.tune(['coin', 'star'], 110); UI.toast('보상: ' + rwText(rw), true); UI.refresh();
        })
      ]);
      row.querySelector('u').style.width = Math.round(v / m.n * 100) + '%';
      body.appendChild(row);
    });
    var all = done === Dy.list.length && Dy.list.length;
    body.appendChild(h('div', 'quest dbonus' + (Dy.bonus ? ' done' : all ? ' ok' : ''), [
      D.chestEl('s', 'mini'),
      h('div', 'qt', [h('b', null, '모험 3개 다 끝내기'), h('small', null, Dy.bonus ? '오늘 상자를 받았어요. 내일 또 만나요!' : '은빛 보물 상자 1개')]),
      Dy.bonus ? h('span', 'dok', '✔ 끝') : h('button', all ? 'get' : 'get dim', all ? '받기' : '아직', function () {
        if (!all) return UI.no('모험 3개를 먼저 끝내요');
        Dy.bonus = 1; S.chest.s++; V.saveSoon(); V.Sfx.tune(['pop', 'star', 'coin'], 110); UI.toast('🎁 은빛 보물 상자를 받았어요!', true); UI.refresh();
      })
    ]));
    return body;
  };
  D.dailySig = function () { var Dy = D.daily(), s = Dy.d + Dy.bonus; Dy.list.forEach(function (m) { s += '|' + D.dProg(m) + (Dy.got[m.id] ? 'g' : ''); }); return s; };

  // ---------- 보물 상자 ----------
  V.CHESTS = {
    w: { name: '나무 상자', from: '습격에서 이기면 (5개까지)', max: 5 },
    s: { name: '은빛 상자', from: '오늘의 모험 3개를 끝내면', max: 9 },
    g: { name: '황금 상자', from: '이야기 보스 판을 처음 깨면', max: 9 }
  };
  D.chestN = function () { var c = V.S.chest; return c.w + c.s + c.g; };
  D.addChest = function (k) { var c = V.S.chest; if (c[k] >= V.CHESTS[k].max) return false; c[k]++; V.saveSoon(); return true; };
  D.chestEl = function (k, cls) {
    return h('div', 'chest k' + k + (cls ? ' ' + cls : ''), [h('div', 'lid', h('i', 'band', null)), h('div', 'cbody', [h('i', 'band', null), h('i', 'lock', null)])]);
  };
  // 상자 안에 든 것을 정하고 바로 준다
  D.openChest = function (k) {
    var S = V.S, L = V.hqLv(), base = Math.round(120 * Math.pow(L, 1.4) / 10) * 10, out = [], m = { w: 1, s: 2.5, g: 5 }[k];
    if (!(S.chest[k] > 0)) return null;
    S.chest[k]--;
    var f = Math.round(base * m * (0.8 + Math.random() * 0.4) / 10) * 10, dw = Math.round(base * m * (0.8 + Math.random() * 0.4) / 10) * 10;
    S.fruit += f; S.dew += dw; out.push({ ic: '🍎', t: '+' + V.fmt(f) }, { ic: '💧', t: '+' + V.fmt(dw) });
    var g = k === 'w' ? (Math.random() < 0.35 ? 1 + Math.floor(Math.random() * 2) : 0) : k === 's' ? 3 + Math.floor(Math.random() * 3) : 8 + Math.floor(Math.random() * 5);
    if (g) { S.gem += g; out.push({ ic: '💎', t: '+' + g }); }
    if (D.heroOpen() && S.hero.lv < V.HERO_MAX) {
      var xp = { w: 20, s: 50, g: 120 }[k], lv0 = S.hero.lv, up = D.heroXp(xp);
      out.push({ ic: '🌟', t: '별이 +' + xp, sub: up ? lv0 + up + '레벨!' : '' });
    }
    var ns = k === 'w' ? (Math.random() < 0.4 ? 1 : 0) : k === 's' ? 1 + (Math.random() < 0.3 ? 1 : 0) : 2;
    for (var i = 0; i < ns; i++) {
      var st = rollSticker(), had = S.stk[st.id] > 0;
      S.stk[st.id] = (S.stk[st.id] || 0) + 1;
      if (had) { S.gem += 2; out.push({ ic: st.icon, t: st.name, sub: '또 나왔어요 💎+2', r: st.r }); }
      else out.push({ ic: st.icon, t: st.name, sub: '새 스티커!', r: st.r, nw: 1 });
    }
    V.bump('chestOpen');
    V.save();
    return out;
  };
  UI.chests = function () {
    var S = V.S, body = h('div', 'chests');
    body.appendChild(h('div', 'note', '상자를 눌러서 열어요! 열매·이슬·반짝 보석, 별이 경험치, 귀여운 스티커가 들어 있어요.'));
    var grid = h('div', 'cgrid');
    ['w', 's', 'g'].forEach(function (k) {
      var C = V.CHESTS[k], n = S.chest[k];
      var card = h('button', 'ccard' + (n ? '' : ' empty'), [D.chestEl(k, n ? 'idle' : ''), h('b', null, C.name), h('span', 'cn', n ? n + '개' : '없어요'), h('small', null, C.from)], function () {
        if (!S.chest[k]) return UI.no(C.name + '가 없어요. ' + C.from + ' 받아요');
        UI.chestOpen(k);
      });
      card.id = 'ch_' + k;
      grid.appendChild(card);
    });
    body.appendChild(grid);
    body.appendChild(h('div', 'note', '스티커는 📒 도감에 붙어요. 스티커 12종을 모으면 별이의 새 옷이 열려요!'));
    UI.open('🎁 보물 상자', body);
  };
  // 상자 여는 장면: 흔들흔들 → 톡 누르면 뚜껑이 펑 → 하나씩 튀어나온다
  UI.chestOpen = function (k) {
    var C = V.CHESTS[k], body = h('div', 'copen'), stage = h('div', 'cstage'), rays = h('div', 'rays', null), box = D.chestEl(k, 'big shake');
    var tip = h('div', 'ctip', '상자를 톡 눌러요!'), items = h('div', 'citems'), btns = h('div', 'btns hide');
    stage.appendChild(rays); stage.appendChild(box);
    body.appendChild(stage); body.appendChild(tip); body.appendChild(items); body.appendChild(btns);
    var opened = false;
    function open() {
      if (opened) return; opened = true;
      var out = D.openChest(k);
      if (!out) { UI.close(); return; }
      box.className = 'chest k' + k + ' big open'; rays.className = 'rays on'; tip.textContent = C.name + '에서 나온 것';
      V.Sfx.tune(['pop', 'boing', 'star'], 120);
      out.forEach(function (o, i) {
        var it = h('div', 'citem' + (o.r === 2 ? ' leg' : o.r === 1 ? ' rare' : '') + (o.nw ? ' nw' : ''), [h('i', null, o.ic), h('b', null, o.t), o.sub ? h('small', null, o.sub) : null]);
        it.style.animationDelay = (0.35 + i * 0.22) + 's';
        items.appendChild(it);
        setTimeout(function () { V.Sfx.play(o.nw ? 'star' : 'coin'); }, 350 + i * 220);
      });
      btns.innerHTML = '';
      if (V.S.chest[k] > 0) btns.appendChild(h('button', 'big up', '하나 더 열기 (' + V.S.chest[k] + ')', function () { UI.chestOpen(k); }));
      btns.appendChild(h('button', 'big', '좋아요!', function () { UI.chests(); }));
      setTimeout(function () { btns.className = 'btns'; }, 350 + out.length * 220);
      UI.refresh();
    }
    box.addEventListener('click', function () { V.Sfx.unlock(); open(); });
    stage.addEventListener('click', function () { V.Sfx.unlock(); open(); });
    UI.open('🎁 ' + C.name, body, { onClose: function () {} });
  };

  // ---------- 영웅 창 ----------
  function statRow(name, val) { return h('div', 'srow', [h('span', null, name), h('b', null, val)]); }
  UI.hero = function () {
    var S = V.S, H = S.hero, open = D.heroOpen(), skin = D.heroSkin(), body = h('div', 'info hero');
    var pic = h('div', 'hpic' + (open ? '' : ' sil'), V.Spr.icon('u', skin, 104));
    var need = D.heroNeed(H.lv), mx = H.lv >= V.HERO_MAX;
    var bar = h('div', 'xpbar', h('u', null, null));
    bar.firstChild.style.width = (mx ? 100 : Math.round(H.xp / need * 100)) + '%';
    body.appendChild(h('div', 'ihead', [pic, h('div', 'hmeta', open ? [h('b', null, '꼬마 영웅 별이 · ' + H.lv + '레벨'), bar, h('small', null, mx ? '가장 높은 레벨이에요!' : '경험치 ' + H.xp + ' / ' + need), h('p', null, V.TROOP.hero.desc)]
      : [h('b', null, '??? 영웅'), h('p', null, '이야기 1판을 깨면 우리 왕국에 꼬마 영웅이 찾아와요!')])]));
    if (open) {
      var st = h('div', 'stats');
      st.appendChild(statRow('튼튼함', V.tHp('hero', H.lv) + (mx ? '' : '  → ' + V.tHp('hero', H.lv + 1))));
      st.appendChild(statRow('힘', Math.round(V.tDmg('hero', H.lv)) + ' (둘레까지 휘둘러요)'));
      st.appendChild(statRow('싸우는 법', '한 판에 한 번 · 자리 차지 안 함'));
      st.appendChild(statRow('경험치 얻기', '함께 싸우기 · 보물 상자'));
      body.appendChild(st);
      body.appendChild(h('div', 'note', '💡 싸울 때 아래 줄 맨 앞 금빛 단추를 누르고 땅을 톡! 별이가 내려가요.'));
    }
    body.appendChild(h('div', 'thtl', '👕 별이 옷장'));
    var row = h('div', 'throw');
    V.HERO_SKINS.forEach(function (sk) {
      var ok = open && sk.ok(S), on = skin === sk.id;
      var b = h('button', 'thb skin' + (on ? ' on' : '') + (ok ? '' : ' dim'), [h('span', 'sic' + (ok ? '' : ' sil'), V.Spr.icon('u', sk.id, 40)), h('span', null, sk.name), h('small', null, ok ? (on ? '입고 있어요' : '갈아입기') : '🔒 ' + sk.need)], function () {
        if (!ok) return UI.no(open ? sk.need + ' 하면 열려요' : '먼저 별이를 만나요');
        if (on) return;
        S.hero.skin = sk.id; V.saveSoon(); V.Sfx.tune(['pop', 'star'], 90); UI.hero(); UI.toast('별이가 「' + sk.name + '」로 갈아입었어요!', true);
      });
      b.id = 'sk_' + sk.id;
      row.appendChild(b);
    });
    body.appendChild(row);
    UI.open('🌟 꼬마 영웅', body);
  };

  // ---------- 도감 ----------
  var bookTab = 0;
  D.bookEntries = function (tab) {
    var S = V.S, out = [];
    if (tab === 0) {
      out.push({ key: 'u:hero', name: '꼬마 영웅 별이', seen: D.heroOpen(), el: function (px) { return V.Spr.icon('u', D.heroSkin(), px); }, desc: V.TROOP.hero.desc });
      V.TROOP_IDS.forEach(function (t) { out.push({ key: 'u:' + t, name: V.TROOP[t].name, seen: !!S.seenT[t], el: function (px) { return V.Spr.icon('u', t, px); }, desc: V.TROOP[t].desc }); });
    } else if (tab === 1) {
      V.SHOP.forEach(function (g) { g.ids.forEach(function (t) { out.push({ key: 'b:' + t, name: V.BLD[t].name, seen: !!S.seenB[t], el: function (px) { return V.Spr.icon('b', t, px); }, desc: V.BLD[t].desc }); }); });
      out.unshift({ key: 'b:hq', name: V.BLD.hq.name, seen: true, el: function (px) { return V.Spr.icon('b', 'hq', px); }, desc: V.BLD.hq.desc });
    } else {
      V.STICKERS.forEach(function (s) { out.push({ key: 's:' + s.id, name: s.name, seen: S.stk[s.id] > 0, emo: s.icon, r: s.r, n: S.stk[s.id] || 0, desc: ['흔한', '귀한', '아주 귀한'][s.r] + ' 스티커예요.' + (S.stk[s.id] > 1 ? ' ' + S.stk[s.id] + '번 나왔어요.' : '') }); });
    }
    return out;
  };
  D.bookClaimable = function () { var S = V.S, n = 0; for (var t = 0; t < 3; t++) D.bookEntries(t).forEach(function (e) { if (e.seen && !S.book[e.key]) n++; }); return n; };
  UI.book = function (tab) {
    if (tab !== undefined) bookTab = tab;
    function render() {
      var S = V.S, wrap = h('div', 'book'), all = 0, got = 0;
      for (var t = 0; t < 3; t++) D.bookEntries(t).forEach(function (e) { all++; if (e.seen) got++; });
      var names = ['병사', '건물', '스티커'];
      wrap.appendChild(h('div', 'tabs', names.map(function (nm, i) {
        var nn = 0; D.bookEntries(i).forEach(function (e) { if (e.seen && !S.book[e.key]) nn++; });
        var b = h('button', 'tab' + (i === bookTab ? ' on' : ''), [nm, nn ? h('i', 'dot in', String(nn)) : null], function () { bookTab = i; UI.book(); });
        b.id = 'bk_' + i; return b;
      })));
      wrap.appendChild(h('div', 'note', '📒 모은 칸 ' + got + ' / ' + all + ' · 처음 채운 칸을 누르면 💎 1개!'));
      var grid = h('div', 'bgrid');
      D.bookEntries(bookTab).forEach(function (e) {
        var nw = e.seen && !S.book[e.key];
        var pic = e.emo ? h('span', 'bemo', e.emo) : e.el(52);
        var cell = h('button', 'bcell' + (e.seen ? '' : ' lk') + (nw ? ' nw' : '') + (e.r === 2 ? ' leg' : e.r === 1 ? ' rare' : ''), [h('div', 'bpic', pic), h('small', null, e.seen ? e.name : '???'), nw ? h('i', 'bnew', '💎 받기') : null, e.n > 1 ? h('i', 'bcnt', '×' + e.n) : null], function () {
          if (!e.seen) return UI.toast(bookTab === 2 ? '보물 상자에서 나올지도 몰라요!' : bookTab === 1 ? '지어 보면 도감에 채워져요' : '훈련해 보면 도감에 채워져요');
          if (nw) { S.book[e.key] = 1; S.gem += 1; V.saveSoon(); V.Sfx.tune(['pop', 'coin'], 90); UI.toast(e.name + ' 칸 완성! 💎 +1', true); UI.refresh(); return; }
          UI.toast(e.name + ' · ' + e.desc.split('.')[0]);
        });
        grid.appendChild(cell);
      });
      wrap.appendChild(grid);
      return wrap;
    }
    UI.open('📒 도감', render(), { live: { sig: function () { var S = V.S; return bookTab + '|' + Object.keys(S.book).length + '|' + Object.keys(S.seenT).length + '|' + Object.keys(S.seenB).length + '|' + JSON.stringify(S.stk); }, render: render } });
  };

  // ---------- 싸움 결과에 덧붙이기 (raid.js 에서 부른다) ----------
  // 돌려주는 값: 결과 창에 보탤 줄 [[이름, 값], ...]
  D.afterBattle = function (kind, stars, heroUsed, storyIdx, firstClear) {
    var S = V.S, lines = [];
    if (stars > 0) V.bump('starsGot', stars);
    if (heroUsed) {
      V.bump('heroRuns');
      if (S.hero.lv < V.HERO_MAX) {
        var xp = 10 + stars * 10, lv0 = S.hero.lv, up = D.heroXp(xp);
        lines.push(['별이 경험치', '🌟 +' + xp + (up ? '  → ' + (lv0 + up) + '레벨! 💎+' + up * 3 : '')]);
      }
    }
    if (kind === 'raid' && stars > 0) { if (D.addChest('w')) lines.push(['보물 상자', '📦 나무 상자 +1']); else lines.push(['보물 상자', '나무 상자가 가득해요. 열어 주세요!']); }
    if (kind === 'story' && firstClear && storyIdx % 3 === 2) { D.addChest('g'); lines.push(['보스를 이겼어요!', '🎁 황금 상자 +1']); }
    return lines;
  };
  D.isBoss = function (i) { return i % 3 === 2; };

  // ---------- 오른쪽 단추·빨간 점 ----------
  D.refresh = function () {
    var S = V.S; if (!S || !$('bChest')) return;
    D.sync(S);
    var nc = D.chestN(), nb = D.bookClaimable();
    $('cDot').className = 'dot' + (nc ? '' : ' hide'); if ($('cDot').textContent !== String(nc)) $('cDot').textContent = nc;
    $('bkDot').className = 'dot' + (nb ? '' : ' hide'); if ($('bkDot').textContent !== String(nb)) $('bkDot').textContent = nb;
    var hn = D.heroOpen() && !S.hero.met ? 1 : 0;
    $('hDot').className = 'dot' + (hn ? '' : ' hide');
    // 할 일 점: 목표 + 오늘의 모험
    var n = 0; V.QUESTS.forEach(function (q) { if (!S.qd[q.id] && q.stat(S) >= q.need) n++; });
    n += D.dClaimable();
    $('qDot').className = 'dot' + (n ? '' : ' hide'); if ($('qDot').textContent !== String(n)) $('qDot').textContent = n;
    var hi = $('bHero'); if (hi && hi._skin !== D.heroSkin() + D.heroOpen()) { hi._skin = D.heroSkin() + D.heroOpen(); var c = hi.querySelector('canvas'); if (c) c.remove(); var ic = V.Spr.icon('u', D.heroSkin(), 34); if (!D.heroOpen()) ic.className += ' sil'; hi.insertBefore(ic, hi.firstChild); }
  };
  D.init = function () {
    function on(id, fn) { $(id).addEventListener('click', function () { V.Sfx.unlock(); V.Sfx.play('tap'); fn(); }); }
    on('bHero', function () { if (D.heroOpen() && !V.S.hero.met) { V.S.hero.met = 1; V.saveSoon(); } UI.hero(); });
    on('bChest', UI.chests);
    on('bBook', function () { UI.book(); });
    D.daily();
    var oldRefresh = UI.refresh;
    UI.refresh = function () { oldRefresh(); D.refresh(); };
  };
})();
