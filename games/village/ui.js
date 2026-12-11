// 꼬마 왕국 — 단추와 창(상점, 설명, 훈련, 연구, 이야기, 할 일, 결과 …).
(function () {
  var V = window.V, UI = (V.UI = {}), live = null, liveSig = '', selSig = '';
  function $(id) { return document.getElementById(id); }
  function h(tag, cls, kids, on) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (kids !== undefined && kids !== null) (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (k === null || k === undefined || k === false) return; e.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k))); });
    if (on) e.addEventListener('click', function (ev) { V.Sfx.unlock(); on(ev); });
    if (tag === 'button') e.type = 'button';
    return e;
  }
  UI.h = h; UI.$ = $;
  function price(res, n, ok) { return h('span', 'price' + (ok === false ? ' bad' : ''), [V.RES[res].icon + ' ' + V.fmt(n)]); }
  function rwText(rw) { var a = []; ['fruit', 'dew', 'gem'].forEach(function (r) { if (rw[r]) a.push(V.RES[r].icon + ' ' + V.fmt(rw[r])); }); return a.join('  '); }
  function give(rw) { ['fruit', 'dew'].forEach(function (r) { if (rw[r]) V.S[r] += rw[r]; }); if (rw.gem) V.S.gem += rw.gem; V.saveSoon(); }
  UI.give = give;

  var toastT = 0;
  UI.toast = function (text, good) {
    var t = $('toast'); t.textContent = text; t.className = 'toast' + (good ? ' good' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast hide'; }, 1900);
  };
  UI.no = function (text) { UI.toast(text); V.Sfx.play('no'); };

  UI.open = function (title, body, o) {
    o = o || {};
    $('mTitle').textContent = title;
    var mb = $('mBody'); mb.innerHTML = ''; mb.appendChild(body); mb.scrollTop = 0;
    $('modal').className = 'ov' + (o.cls ? ' ' + o.cls : '');
    $('mClose').className = o.noClose ? 'hide' : '';
    UI.onClose = o.onClose || null;
    live = o.live || null; liveSig = live ? live.sig() : '';
    UI.isOpen = true;
  };
  UI.close = function () {
    if (!UI.isOpen) return;
    $('modal').className = 'ov hide'; live = null; UI.isOpen = false;
    var f = UI.onClose; UI.onClose = null; if (f) f();
  };

  // ---------- 위쪽 숫자 ----------
  function setChip(id, txt, f) { var c = $(id), b = c.querySelector('b'); if (b.textContent !== txt) b.textContent = txt; var u = c.querySelector('u'); if (u && f !== undefined) u.style.width = Math.round(Math.min(1, f) * 100) + '%'; }
  UI.refresh = function () {
    var S = V.S;
    setChip('chFruit', V.fmt(S.fruit), S.fruit / V.cap('fruit'));
    setChip('chDew', V.fmt(S.dew), S.dew / V.cap('dew'));
    setChip('chGem', V.fmt(S.gem));
    setChip('chTro', V.fmt(S.tro));
    setChip('chWork', (V.workers() - V.busy()) + '/' + V.workers());
    setChip('chArmy', V.armySize() + '/' + V.campCap());
    var sh = S.shield - V.now();
    $('chShield').className = 'chip sm' + (sh > 0 ? '' : ' hide');
    if (sh > 0) setChip('chShield', V.fmtTime(sh / 1000).split(' ')[0]);
    var n = 0; V.QUESTS.forEach(function (q) { if (!S.qd[q.id] && q.stat(S) >= q.need) n++; });
    $('qDot').className = 'dot' + (n ? '' : ' hide'); $('qDot').textContent = n;
    var nd = 0; S.def.forEach(function (d) { if (!d.seen) nd++; });
    $('lDot').className = 'dot' + (nd ? '' : ' hide'); $('lDot').textContent = nd;
    if (live && !UI.pressing) { var s = live.sig(); if (s !== liveSig) { liveSig = s; var mb = $('mBody'), sc = mb.scrollTop; mb.innerHTML = ''; mb.appendChild(live.render()); mb.scrollTop = sc; } }
    UI.selbar();
  };

  // ---------- 고른 건물 단추 줄 ----------
  UI.selbar = function () {
    var b = V.H.sel, bar = $('selbar');
    if (!b || V.H.ghost || V.mode !== 'home') { if (selSig) { bar.className = 'selbar hide'; selSig = ''; } return; }
    var d = V.BLD[b.t], S = V.S, now = V.now(), up = b.up ? Math.ceil((b.up - now) / 1000) : 0;
    var sig = b.id + '|' + b.lv + '|' + (b.up ? V.gemsFor(b.up - now) : 0) + '|' + Math.floor(V.stored(b) / 5) + '|' + (V.canUpgrade(b) ? 0 : 1);
    if (sig === selSig || UI.pressing) return;
    selSig = sig;
    bar.innerHTML = ''; bar.className = 'selbar';
    var kids = [];
    kids.push(h('div', 'sname', [h('b', null, d.name), h('small', null, d.cat === 'deco' || d.cat === 'obst' ? '' : b.lv < 1 ? '짓는 중' : b.lv + '레벨')]));
    function btn(ic, txt, fn, cls, sub) { kids.push(h('button', 'sb ' + (cls || ''), [h('i', null, ic), h('span', null, txt), sub || null], fn)); }
    if (d.cat === 'obst') btn('🧹', '치우기', function () { V.Home.clean(b); }, 'main', price('fruit', V.bCost(b.t, 1), S.fruit >= V.bCost(b.t, 1)));
    else {
      btn('ℹ️', '설명', function () { UI.info(b); });
      if (b.up) { var g = V.gemsFor(b.up - now); btn('⏩', '바로 끝', function () { V.Home.rush(b); }, 'main', price('gem', g, S.gem >= g)); }
      else {
        if (d.prod && V.stored(b) >= 1) btn('🧺', '모으기', function () { V.Home.collect(b); }, 'main');
        if (b.t === 'barracks') btn('⚔️', '훈련', function () { UI.barracks(); }, 'main');
        if (b.t === 'camp') btn('⚔️', '병사 보기', function () { UI.barracks(); });
        if (b.t === 'lab') btn('📚', '연구', function () { UI.lab(); }, 'main');
        var mx = d.maxLv || V.MAXHQ;
        if (d.cat !== 'deco' && b.t !== 'hut' && b.lv < mx) {
          var c = V.bCost(b.t, b.lv + 1), why = V.canUpgrade(b);
          btn('⬆️', '올리기', function () { V.Home.upgrade(b); }, why ? 'dim' : 'up', price(d.res, c, S[d.res] >= c));
        }
        if (d.cat === 'deco') btn('🗑️', '치우기', function () { V.removeB(b); V.H.sel = null; V.Sfx.play('pop'); });
      }
    }
    kids.forEach(function (k) { bar.appendChild(k); });
  };

  // ---------- 상점 ----------
  var shopTab = 0;
  UI.shop = function (tab) {
    if (tab !== undefined) shopTab = tab;
    function render() {
      var S = V.S, wrap = h('div', 'shop');
      var tabs = h('div', 'tabs', V.SHOP.map(function (g, i) { return h('button', 'tab' + (i === shopTab ? ' on' : ''), g.name, function () { shopTab = i; UI.shop(); }); }));
      wrap.appendChild(tabs);
      var grid = h('div', 'grid');
      V.SHOP[shopTab].ids.forEach(function (t) {
        var d = V.BLD[t], have = V.count(t), mx = V.maxCount(t), why = V.canBuild(t), cost = V.buildCost(t), locked = mx === 0;
        var card = h('button', 'card' + (why ? ' dim' : ''), [
          h('div', 'cimg', V.Spr.icon('b', t, 60)),
          h('b', null, d.name),
          h('small', null, locked ? '성 ' + (d.cnt.findIndex(function (c) { return c > 0; }) + 1) + '레벨부터' : have + ' / ' + mx),
          locked ? h('span', 'price bad', '🔒') : have >= mx ? h('span', 'price bad', '다 지었어요') : price(d.res, cost, S[d.res] >= cost),
          !locked && V.bTime(t, 1) ? h('small', 'tm', '⏱ ' + V.fmtTime(V.bTime(t, 1))) : null
        ], function () {
          if (why) return UI.no(why);
          UI.close(); V.Home.startPlace(t);
        });
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
      return wrap;
    }
    UI.open('🔨 짓기', render(), { live: { sig: function () { return shopTab + '|' + V.S.fruit + '|' + V.S.dew + '|' + V.S.gem + '|' + V.S.b.length + '|' + V.busy(); }, render: render } });
  };

  // ---------- 설명 창 ----------
  function statRow(name, val, next) { return h('div', 'srow', [h('span', null, name), h('b', null, [val, next ? h('em', null, ' → ' + next) : null])]); }
  function speedWord(s) { return s < 1.5 ? '느림' : s < 2.3 ? '보통' : s < 3 ? '빠름' : '아주 빠름'; }
  function prefWord(p) { return { any: '아무 건물이나', def: '지키는 건물 먼저', res: '농장·샘·창고 먼저', wall: '울타리', heal: '다친 친구' }[p]; }
  UI.info = function (b) {
    function render() {
      var d = V.BLD[b.t], lv = Math.max(1, b.lv), mx = d.maxLv || V.MAXHQ, nx = lv < mx && b.lv > 0 ? lv + 1 : 0, S = V.S;
      var body = h('div', 'info');
      body.appendChild(h('div', 'ihead', [h('div', 'iimg', V.Spr.icon('b', b.t, 96, lv)), h('div', null, [h('b', null, d.name + (d.cat === 'deco' || d.cat === 'obst' ? '' : ' · ' + (b.lv < 1 ? '짓는 중' : lv + '레벨'))), h('p', null, d.desc)])]));
      var st = h('div', 'stats');
      if (d.cat !== 'deco' && d.cat !== 'obst' && d.cat !== 'trap') st.appendChild(statRow('튼튼함', V.bHp(b.t, lv), nx && V.bHp(b.t, nx)));
      if (d.def) {
        var f = d.def;
        st.appendChild(statRow('힘', Math.round(V.bDmg(b.t, lv)) + ' (' + f.cd + '초마다)', nx && Math.round(V.bDmg(b.t, nx))));
        st.appendChild(statRow('닿는 거리', f.range + '칸' + (f.min ? ' (바로 앞 ' + f.min + '칸은 못 맞힘)' : '')));
        st.appendChild(statRow('맞히는 곳', (f.ground ? '땅 ' : '') + (f.air ? '하늘 ' : '') + (f.splash || f.all ? '· 여럿 한꺼번에' : '· 하나씩')));
      }
      if (d.prod) { st.appendChild(statRow('1분에 만드는 양', Math.round(V.prodRate(lv)), nx && Math.round(V.prodRate(nx)))); st.appendChild(statRow('쌓아 두는 양', V.fmt(V.prodCap(lv)), nx && V.fmt(V.prodCap(nx)))); }
      if (d.store) st.appendChild(statRow('보관', V.fmt(V.storeCap(lv)), nx && V.fmt(V.storeCap(nx))));
      if (b.t === 'hq') st.appendChild(statRow('보관(열매·이슬)', V.fmt(V.hqCap(lv)), nx && V.fmt(V.hqCap(nx))));
      if (b.t === 'camp') st.appendChild(statRow('병사 자리', V.campCapOf(lv), nx && V.campCapOf(nx)));
      if (b.t === 'bomb') st.appendChild(statRow('터지는 힘', Math.round(V.trapDmg(lv)), nx && Math.round(V.trapDmg(nx))));
      if (b.t === 'spring') st.appendChild(statRow('튕겨 내는 자리 수', V.springCap(lv), nx && V.springCap(nx)));
      if (b.t === 'barracks' && nx) { var nu = V.TROOP_IDS.filter(function (t) { return V.TROOP[t].unlock === nx; }).map(function (t) { return V.TROOP[t].name; }); if (nu.length) st.appendChild(statRow('다음 레벨에 새 병사', nu.join(', '))); }
      if (b.t === 'hq' && nx) {
        var news = []; for (var t in V.BLD) { var c = V.BLD[t].cnt; if (c[nx - 1] > c[lv - 1] && V.BLD[t].cat !== 'deco') news.push(V.BLD[t].name + ' +' + (c[nx - 1] - c[lv - 1])); }
        if (news.length) body.appendChild(h('div', 'note', ['성을 올리면: ' + news.join(', ')]));
      }
      body.appendChild(st);
      if (b.up) body.appendChild(h('div', 'note', '공사 중이에요 · 남은 시간 ' + V.fmtTime((b.up - V.now()) / 1000)));
      else if (nx && b.t !== 'hut') {
        var why = V.canUpgrade(b), cost = V.bCost(b.t, nx);
        body.appendChild(h('button', 'big ' + (why ? 'dim' : 'up'), ['⬆️ ' + nx + '레벨로 올리기  ', price(d.res, cost, S[d.res] >= cost), V.bTime(b.t, nx) ? h('small', null, '  ⏱ ' + V.fmtTime(V.bTime(b.t, nx))) : null], function () { if (V.Home.upgrade(b)) UI.close(); }));
        if (why) body.appendChild(h('div', 'note', why));
      } else if (!nx && d.cat !== 'deco' && d.cat !== 'obst' && b.t !== 'hut' && b.lv > 0) body.appendChild(h('div', 'note', '가장 높은 레벨이에요!'));
      return body;
    }
    UI.open(V.BLD[b.t].name, render(), { live: { sig: function () { return b.lv + '|' + (b.up ? Math.ceil((b.up - V.now()) / 1000) : 0) + '|' + V.S.fruit + '|' + V.S.dew; }, render: render } });
  };
  UI.troopInfo = function (t, back) {
    var d = V.TROOP[t], lv = V.resLv(t), body = h('div', 'info');
    body.appendChild(h('div', 'ihead', [h('div', 'iimg', V.Spr.icon('u', t, 96)), h('div', null, [h('b', null, d.name + ' · ' + lv + '레벨'), h('p', null, d.desc)])]));
    var st = h('div', 'stats');
    st.appendChild(statRow('튼튼함', V.tHp(t, lv)));
    st.appendChild(d.heal ? statRow('치료하는 힘', Math.round(V.tDmg(t, lv)) + ' (1초마다)') : statRow('힘', Math.round(V.tDmg(t, lv)) + ' (' + d.cd + '초마다)'));
    st.appendChild(statRow('빠르기', speedWord(d.spd)));
    st.appendChild(statRow('닿는 거리', d.range > 1 ? '멀리 ' + d.range + '칸' : '가까이'));
    st.appendChild(statRow('다니는 곳', d.air ? '하늘 (울타리를 넘어가요)' : '땅'));
    st.appendChild(statRow('노리는 것', prefWord(d.pref)));
    st.appendChild(statRow('차지하는 자리', d.house));
    st.appendChild(statRow('훈련', V.RES[d.res].icon + ' ' + d.cost + ' · ⏱ ' + V.fmtTime(d.time)));
    body.appendChild(st);
    body.appendChild(h('button', 'big', '돌아가기', back || UI.close));
    UI.open(d.name, body);
  };

  // ---------- 훈련 ----------
  UI.barracks = function () {
    function render() {
      var S = V.S, now = V.now(), body = h('div', 'train');
      body.appendChild(h('div', 'note', '쉼터 자리 ' + V.armySize(true) + ' / ' + V.campCap() + (V.barracksLv() < 1 ? ' · 훈련소를 먼저 지어요' : '')));
      var grid = h('div', 'grid tg');
      V.TROOP_IDS.forEach(function (t) {
        var d = V.TROOP[t], why = V.canTrain(t), locked = V.barracksLv() < d.unlock;
        var card = h('div', 'card tcard' + (why ? ' dim' : ''), [
          h('button', 'ti', 'ℹ️', function (e) { e.stopPropagation(); UI.troopInfo(t, UI.barracks); }),
          h('div', 'cimg', V.Spr.icon('u', t, 56)),
          h('b', null, d.name),
          locked ? h('small', null, '훈련소 ' + d.unlock + '레벨') : h('small', null, '자리 ' + d.house + ' · 가진 수 ' + (S.army[t] || 0)),
          locked ? h('span', 'price bad', '🔒') : price(d.res, d.cost, S[d.res] >= d.cost)
        ], function () {
          var w = V.train(t); if (w) return UI.no(w);
          V.Sfx.play('tap');
        });
        grid.appendChild(card);
      });
      body.appendChild(grid);
      if (S.q.length) {
        var left = S.qs - now, tot = 0; S.q.forEach(function (q) { tot += q.d; });
        var row = h('div', 'queue');
        S.q.slice(0, 12).forEach(function (q, i) { row.appendChild(h('button', 'qi', [V.Spr.icon('u', q.t, 34), i === 0 ? h('small', null, V.fmtTime((S.qs + q.d - now) / 1000)) : null, h('i', null, '✖')], function () { V.untrain(i); })); });
        if (S.q.length > 12) row.appendChild(h('span', 'more', '+' + (S.q.length - 12)));
        body.appendChild(h('div', 'note', '훈련 중 ' + S.q.length + '명 · 모두 끝나려면 ' + V.fmtTime((left + tot) / 1000)));
        body.appendChild(row);
        var g = V.gemsFor(left + tot);
        body.appendChild(h('button', 'big' + (S.gem >= g ? '' : ' dim'), ['⏩ 지금 바로 끝내기  ', price('gem', g, S.gem >= g)], function () { if (!V.rushTrain()) UI.no('반짝 보석이 모자라요'); else V.Sfx.play('done'); }));
      }
      return body;
    }
    UI.open('⚔️ 병사 훈련', render(), { live: { sig: function () { var S = V.S; return S.q.length + '|' + (S.q.length ? Math.ceil((S.qs + S.q[0].d - V.now()) / 1000) : 0) + '|' + S.fruit + '|' + S.dew + '|' + V.armySize() + '|' + S.gem; }, render: render } });
  };

  // ---------- 연구 ----------
  UI.lab = function () {
    function render() {
      var S = V.S, body = h('div', 'train');
      if (S.ru) {
        var g = V.gemsFor(S.ru.end - V.now());
        body.appendChild(h('div', 'note', '📚 ' + V.TROOP[S.ru.t].name + ' 연구 중 · ' + V.fmtTime((S.ru.end - V.now()) / 1000)));
        body.appendChild(h('button', 'big' + (S.gem >= g ? '' : ' dim'), ['⏩ 바로 끝내기  ', price('gem', g, S.gem >= g)], function () { if (V.pay('gem', g)) { S.ru.end = V.now(); V.Sfx.play('done'); } else UI.no('반짝 보석이 모자라요'); }));
      } else body.appendChild(h('div', 'note', '연구하면 그 병사가 더 튼튼하고 세져요. 책방을 올리면 더 높이 연구할 수 있어요.'));
      var grid = h('div', 'grid tg');
      V.TROOP_IDS.forEach(function (t) {
        var d = V.TROOP[t], lv = V.resLv(t), why = V.canResearch(t), locked = V.barracksLv() < d.unlock, mx = lv >= V.MAXRESEARCH, c = V.researchCost(t, lv + 1);
        grid.appendChild(h('button', 'card tcard' + (why ? ' dim' : ''), [
          h('div', 'cimg', V.Spr.icon('u', t, 56)), h('b', null, d.name), h('small', null, locked ? '아직 없는 병사' : lv + '레벨' + (mx ? ' (끝)' : ' → ' + (lv + 1))),
          locked || mx ? h('span', 'price bad', mx ? '⭐' : '🔒') : price('dew', c, S.dew >= c), locked || mx ? null : h('small', 'tm', '⏱ ' + V.fmtTime(V.researchTime(t, lv + 1)))
        ], function () { var w = V.research(t); if (w) return UI.no(w); V.Sfx.play('build'); }));
      });
      body.appendChild(grid);
      return body;
    }
    UI.open('📚 마법 책방 연구', render(), { live: { sig: function () { var S = V.S; return (S.ru ? Math.ceil((S.ru.end - V.now()) / 1000) : 'x') + '|' + S.dew + '|' + S.gem + '|' + JSON.stringify(S.res); }, render: render } });
  };

  // ---------- 이야기 ----------
  UI.story = function () {
    var S = V.S, body = h('div', 'story'), total = 0, open = 0;
    for (var i = 0; i < V.STORY_N; i++) { total += S.story[i] || 0; if (S.story[i]) open = i + 1; }
    body.appendChild(h('div', 'note', '차례대로 마을을 깨요. 모은 별 ' + total + ' / ' + V.STORY_N * 3 + ' · 새 별 하나마다 💎 1개 · 👑 보스 판을 처음 깨면 🎁 황금 상자!'));
    var grid = null;
    for (i = 0; i < V.STORY_N; i++) (function (i) {
      var st = S.story[i] || 0, lock = i > open, boss = i % 3 === 2;
      if (i % 3 === 0) {
        var ch = i / 3, T = V.themeOf(V.STORY_THEME[ch]), cs = 0;
        for (var k = i; k < i + 3; k++) cs += S.story[k] || 0;
        body.appendChild(h('div', 'chap', [T.icon + ' ' + (ch + 1) + '장 · ' + T.name, h('small', null, '★ ' + cs + ' / 9')]));
        grid = h('div', 'grid sg'); body.appendChild(grid);
      }
      grid.appendChild(h('button', 'stage' + (lock ? ' dim' : '') + (i === open ? ' next' : '') + (boss ? ' boss' : ''), [boss ? h('i', 'bt', i === V.STORY_N - 1 ? '👑 마지막 보스' : '👑 보스' + (st ? '' : ' 🎁')) : null, h('b', null, lock ? '🔒' : String(i + 1)), h('small', null, V.STORY_NAMES[i]), h('span', 'st', [h('em', st >= 1 ? 'on' : '', '★'), h('em', st >= 2 ? 'on' : '', '★'), h('em', st >= 3 ? 'on' : '', '★')])], function () {
        if (lock) return UI.no('앞 판을 먼저 깨요');
        if (V.armySize() < 1) return UI.no('병사가 없어요. 훈련소에서 훈련해요');
        UI.close(); V.BC.start('story', V.storyBase(i));
      }));
    })(i);
    UI.open('📖 이야기', body);
    var nx = body.querySelector('.stage.next'); if (nx && open > 2) setTimeout(function () { nx.scrollIntoView({ block: 'center' }); }, 30);
  };

  // ---------- 할 일 ----------
  var qTab = -1;
  UI.quests = function (tab) {
    if (tab !== undefined) qTab = tab;
    else { // 받을 것이 있는 칸부터 보여 준다
      var S0 = V.S, gn = 0; V.QUESTS.forEach(function (q) { if (!S0.qd[q.id] && q.stat(S0) >= q.need) gn++; });
      qTab = gn ? 1 : V.D && V.D.dClaimable() ? 0 : qTab < 0 ? 0 : qTab;
    }
    function render() {
      var wrap = h('div', null), tabs = h('div', 'tabs', ['☀️ 오늘의 모험', '✅ 목표'].map(function (nm, i) { var b = h('button', 'tab' + (qTab === i ? ' on' : ''), nm, function () { qTab = i; UI.quests(i); }); b.id = 'qt_' + i; return b; }));
      wrap.appendChild(tabs);
      wrap.appendChild(qTab === 0 && V.D ? V.D.dailyView() : goals());
      return wrap;
    }
    function goals() {
      var S = V.S, body = h('div', 'quests'), list = V.QUESTS.filter(function (q) { return !S.qd[q.id]; });
      list.sort(function (a, b) { return (b.stat(S) >= b.need ? 1 : 0) - (a.stat(S) >= a.need ? 1 : 0); });
      if (!list.length) body.appendChild(h('div', 'note', '모든 할 일을 끝냈어요! 대단해요!'));
      list.slice(0, 8).forEach(function (q) {
        var v = Math.min(q.need, q.stat(S)), ok = v >= q.need;
        body.appendChild(h('div', 'quest' + (ok ? ' ok' : ''), [
          h('div', 'qt', [h('b', null, q.text), h('small', null, V.fmt(v) + ' / ' + V.fmt(q.need) + '  ·  ' + rwText(q.rw)), h('div', 'qbar', h('u', null, null))]),
          h('button', ok ? 'get' : 'get dim', ok ? '받기' : '아직', function () {
            if (!ok) return UI.no('아직 다 못 했어요');
            S.qd[q.id] = 1; give(q.rw); V.Sfx.tune(['coin', 'star'], 110); UI.toast('보상: ' + rwText(q.rw), true);
          })
        ]));
        body.lastChild.querySelector('u').style.width = Math.round(v / q.need * 100) + '%';
      });
      return body;
    }
    UI.open('✅ 할 일', render(), { live: { sig: function () { var S = V.S, s = qTab + '|' + (V.D ? V.D.dailySig() : '') + '|' + Object.keys(S.qd).length + '|'; V.QUESTS.forEach(function (q) { if (!S.qd[q.id]) s += Math.min(q.need, q.stat(S)) + ','; }); return s; }, render: render } });
  };

  // ---------- 방어 기록 ----------
  UI.log = function () {
    var S = V.S, body = h('div', 'quests');
    body.appendChild(h('div', 'note', S.shield > V.now() ? '🛡️ 방패가 ' + V.fmtTime((S.shield - V.now()) / 1000) + ' 동안 마을을 지켜 줘요.' : '게임을 꺼 둔 동안 가끔 컴퓨터 습격대가 찾아와요. 다시 보기로 약한 곳을 찾아봐요.'));
    if (!S.def.length) body.appendChild(h('div', 'note', '아직 아무도 쳐들어오지 않았어요.'));
    S.def.slice().reverse().forEach(function (d) {
      d.seen = 1;
      var win = d.stars === 0;
      body.appendChild(h('div', 'quest' + (win ? ' ok' : ''), [
        h('div', 'qt', [h('b', null, (win ? '🛡️ 막아 냈어요!' : '😵 털렸어요') + '  ' + d.pct + '%  ' + '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars)),
          h('small', null, ago(d.at) + ' · ' + (d.lf || d.ld ? '잃은 것 🍎 ' + V.fmt(d.lf) + ' 💧 ' + V.fmt(d.ld) + ' · ' : '') + '🏆 ' + (d.tro >= 0 ? '+' : '') + d.tro)]),
        h('button', 'get', '다시 보기', function () { UI.close(); V.BC.replay(d); })
      ]));
    });
    V.saveSoon();
    UI.open('🛡️ 내 마을 방어 기록', body);
  };
  function ago(t) { var s = (V.now() - t) / 1000; return s < 90 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; }

  // ---------- 설정·도움말 ----------
  UI.settings = function () {
    var S = V.S, body = h('div', 'info');
    var sb = h('button', 'big', '', function () { S.snd = S.snd ? 0 : 1; lab(); V.saveSoon(); V.Sfx.play('tap'); });
    function lab() { sb.textContent = S.snd ? '🔊 소리 켜짐 (누르면 꺼요)' : '🔇 소리 꺼짐 (누르면 켜요)'; }
    lab(); body.appendChild(sb);
    // 우리 마을 땅 무늬 (보기만 바뀐다)
    body.appendChild(h('div', 'thtl', '🎨 우리 마을 땅'));
    var row = h('div', 'throw');
    V.THEME_IDS.forEach(function (id) {
      var T = V.THEMES[id], open = V.hqLv() >= T.lock, on = (S.theme || 'meadow') === id;
      var b = h('button', 'thb' + (on ? ' on' : '') + (open ? '' : ' dim'), [h('i', null, T.icon), h('span', null, T.name), h('small', null, open ? (on ? '지금 땅' : '바꾸기') : '🔒 성 ' + T.lock + '레벨')], function () {
        if (!open) return UI.no('꼬마 성 ' + T.lock + '레벨이 되면 열려요');
        if (on) return;
        S.theme = id; V.saveSoon(); V.Sfx.tune(['pop', 'star'], 90); UI.settings(); UI.toast(T.icon + ' ' + T.name + ' 땅으로 바꿨어요!');
      });
      b.id = 'th_' + id; b.setAttribute('aria-label', T.name);
      row.appendChild(b);
    });
    body.appendChild(row);
    body.appendChild(h('button', 'big', '❓ 하는 방법', UI.help));
    var armed = false, rb = h('button', 'big dim', '🗑️ 처음부터 다시 하기', function () {
      if (!armed) { armed = true; rb.textContent = '정말요? 마을이 모두 사라져요. 한 번 더 누르면 지워요'; rb.className = 'big bad'; return; }
      V.noSave = true; V.reset(); location.reload();
    });
    body.appendChild(rb);
    UI.open('⚙️ 설정', body);
  };
  UI.help = function () {
    var body = h('div', 'help');
    ['🏗️ <b>짓기</b> · 🔨 짓기에서 건물을 고르고, 땅에서 끌어 자리를 정한 뒤 ✔ 를 눌러요. 지은 건물은 눌러서 고른 다음 끌면 옮길 수 있어요.',
      '🍎 <b>모으기</b> · 농장과 샘 위에 풍선이 뜨면 톡 눌러요. 꺼 둔 동안에도 쌓여요.',
      '⚔️ <b>훈련</b> · 훈련소에서 병사를 뽑아요. 쉼터가 넓을수록 많이 데려가요.',
      '🏹 <b>습격</b> · 병사 그림을 고르고 마을 바깥 땅을 누르면 병사가 내려가요. 꾹 누르고 있으면 계속 내려가요. 병사는 알아서 싸워요. 별 하나: 절반 부수기 · 둘: 성 부수기 · 셋: 전부!',
      '🛡️ <b>지키기</b> · 탑과 울타리, 함정으로 내 마을을 지켜요. 꺼 둔 동안 다녀간 습격은 🛡️ 기록에서 다시 볼 수 있어요.',
      '🌟 <b>영웅</b> · 이야기 1판을 깨면 꼬마 영웅 별이가 와요. 싸울 때 금빛 단추로 한 번 내려요. 싸울수록 세져요.',
      '☀️ <b>오늘의 모험</b> · ✅ 할 일에서 날마다 새 모험 3개! 다 끝내면 은빛 상자를 받아요.',
      '🎁 <b>보물 상자</b> · 습격에서 이기거나 보스 판을 깨면 받아요. 스티커는 📒 도감에 붙어요.',
      '👆 <b>화면</b> · 끌면 움직이고, 두 손가락으로 벌리면 커져요. 컴퓨터는 마우스 휠로 크게·작게, 방향키로 움직여요.'].forEach(function (t) { var p = h('p'); p.innerHTML = t; body.appendChild(p); });
    body.appendChild(h('button', 'big up', '알았어요!', UI.close));
    UI.open('❓ 하는 방법', body);
  };

  // ---------- 결과 ----------
  UI.result = function (o) { // {title, stars, pct, loot, tro, lines[], buttons[]}
    var body = h('div', 'result');
    var st = h('div', 'bigstars', [0, 1, 2].map(function (i) { return h('em', i < o.stars ? 'on d' + i : '', '★'); }));
    body.appendChild(st);
    body.appendChild(h('div', 'pct', '부순 정도 ' + o.pct + '%'));
    var rows = h('div', 'stats');
    if (o.loot) rows.appendChild(statRow('얻은 것', '🍎 ' + V.fmt(o.loot.fruit) + '   💧 ' + V.fmt(o.loot.dew)));
    (o.lines || []).forEach(function (l) { rows.appendChild(statRow(l[0], l[1])); });
    body.appendChild(rows);
    var bt = h('div', 'btns', o.buttons.map(function (b) { return h('button', 'big ' + (b.cls || ''), b.text, function () { UI.close(); b.fn(); }); }));
    body.appendChild(bt);
    UI.open(o.title, body, { noClose: true, cls: 'res' });
  };

  // 안내 말풍선
  var gTarget = null;
  UI.guide = function (text, target) {
    var g = $('guide');
    if (!text) { g.className = 'guide hide'; } else { if (g.textContent !== text) g.textContent = text; g.className = 'guide'; }
    if (gTarget !== target) { if (gTarget && $(gTarget)) $(gTarget).classList.remove('pulse'); gTarget = target; if (target && $(target)) $(target).classList.add('pulse'); }
  };

  UI.init = function () {
    $('mClose').addEventListener('click', UI.close);
    $('modal').addEventListener('pointerdown', function (e) { if (e.target === $('modal') && !$('mClose').classList.contains('hide')) UI.close(); });
    function on(id, fn) { $(id).addEventListener('click', function () { V.Sfx.unlock(); V.Sfx.play('tap'); fn(); }); }
    on('bBuild', function () { UI.shop(); });
    on('bStory', UI.story);
    on('bQuest', UI.quests);
    on('bRaid', function () {
      if (V.armySize() < 1) return UI.no('병사가 없어요. 훈련소에서 훈련해요');
      V.BC.findRaid(true);
    });
    on('bLog', UI.log);
    on('bSet', UI.settings);
    on('chWork', function () { UI.toast('일꾼 ' + V.workers() + '명 중 ' + (V.workers() - V.busy()) + '명이 쉬고 있어요'); });
    on('chArmy', UI.barracks);
    on('chShield', function () { UI.toast('방패가 있는 동안은 아무도 쳐들어오지 못해요'); });
    on('chFruit', function () { UI.toast('열매 ' + V.fmt(V.S.fruit) + ' / 보관 ' + V.fmt(V.cap('fruit'))); });
    on('chDew', function () { UI.toast('이슬 ' + V.fmt(V.S.dew) + ' / 보관 ' + V.fmt(V.cap('dew'))); });
    on('chGem', function () { UI.toast('반짝 보석은 할 일·이야기 별·바윗돌 치우기로 얻어요'); });
    on('chTro', function () { UI.toast('습격에서 이기면 트로피가 늘어요'); });
  };
})();
