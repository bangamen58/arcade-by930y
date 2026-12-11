// 블록 세상 — 단추, 빠른 칸, 가방·만들기·할 일 창, 세계 고르기.
(function () {
  var BW = window.BW, B = BW.blocks, IT = BW.items, A = BW.art;
  var UI = (BW.ui = {});
  var G;                       // BW.game (game.js 가 뒤에 실린다)
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function icon(k) { var i = el('i', 'ic'); i.style.backgroundImage = 'url(' + A.url(k) + ')'; return i; }
  function slotEl(s, cls, cnt) {
    var b = el('button', 'slot' + (cls ? ' ' + cls : '')); b.type = 'button';
    if (s) {
      b.appendChild(icon(s.k)); b.title = IT[s.k].name;
      var t = cnt !== undefined ? cnt : (s.n > 1 ? s.n : '');
      if (t !== '') b.appendChild(el('b', '', t));
    }
    return b;
  }

  // ── 알림 ───────────────────────────────────────────
  UI.toast = function (text, ms, big) {
    var box = $('toasts'), t = el('div', 'toast' + (big ? ' big' : ''), text);
    while (box.children.length >= 3) box.removeChild(box.firstChild);
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 2000);
  };
  UI.celebrate = function (text) { UI.toast('🎉 해냈어요! ' + text, 3200, true); };
  UI.shake = function () {
    var c = $('cv'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
  };

  // ── 빠른 칸과 위쪽 표시 ─────────────────────────────
  function renderHot() {
    var hot = $('hot');
    hot.textContent = '';
    for (var i = 0; i < 8; i++) (function (i) {
      var s = G.inv[i], b = slotEl(s, (i === G.sel ? 'on' : '') + (s && G.popKey && s.k === G.popKey ? ' pop' : ''), s && G.free ? '∞' : undefined);
      b.addEventListener('click', function () {
        G.unlock();
        if (G.sel === i && s && IT[s.k].food && !G.free) G.eat(); else { G.sel = i; G.invDirty = true; if (s) UI.toast(IT[s.k].name, 900); }
      });
      hot.appendChild(b);
    })(i);
    G.popKey = null;
    var cur = G.inv[G.sel];
    $('bEat').classList.toggle('show', !!(cur && IT[cur.k].food && !G.free));
  }
  function renderBars() {
    $('fHp').style.width = Math.max(0, G.p.hp * 10) + '%';
    $('fHun').style.width = Math.max(0, G.p.hun * 10) + '%';
  }
  UI.stars = function () { $('bStar').textContent = '⭐ ' + (G.ex ? G.ex.stars : 0); };
  function dailyLeft() { var n = 0; if (G.ex && G.ex.dm) G.ex.dm.list.forEach(function (m) { if (!m.done) n++; }); return n; }
  UI.quest = function () {
    var q = BW.quests[G.quest], box = $('quest');
    box.textContent = '';
    if (!q) {
      var left = dailyLeft();
      box.appendChild(document.createTextNode('🏆 이야기 끝! 마음껏 지어요'));
      box.appendChild(el('small', '', left ? '📅 오늘의 미션 ' + (3 - left) + '/3 — 눌러서 봐요' : '📅 오늘의 미션 모두 해냈어요!'));
      return;
    }
    box.appendChild(document.createTextNode('📋 ' + q.t + (q.n > 1 ? ' (' + Math.min(q.n, G.questCount(q)) + '/' + q.n + ')' : '')));
    box.appendChild(el('small', '', q.h));
  };
  UI.sync = function () {
    if (G.invDirty) { G.invDirty = false; renderHot(); if (!G.free) { UI.quest(); UI.stars(); } }
    if (G.hudDirty) { G.hudDirty = false; renderBars(); }
  };
  UI.toggleMode = function () {
    G.digMode = G.digMode === 'dig' ? 'place' : 'dig';
    var b = $('bMode');
    b.textContent = G.digMode === 'dig' ? '⛏️ 캐기' : '🧱 놓기';
    b.classList.toggle('place', G.digMode === 'place');
  };

  // ── 창 ─────────────────────────────────────────────
  var panelKind = '';
  function openPanel(kind, title) {
    panelKind = kind;
    G.paused = true; G.keys = {}; G.cancelPointer();
    $('pTitle').textContent = title;
    $('pBody').textContent = ''; $('pFoot').textContent = '';
    $('panel').hidden = false;
    [].forEach.call(document.querySelectorAll('.pad button'), function (b) { b.classList.remove('on'); });
  }
  UI.closePanel = function () {
    if ($('panel').hidden) return;
    $('panel').hidden = true; panelKind = '';
    if (G.on) { G.paused = false; G.invDirty = true; G.save(); }
  };

  // 가방 (상자를 열면 상자 칸도 같이 보인다). 칸을 누르고 → 옮길 칸을 누른다.
  var pick = null;
  UI.openBag = function (chest) {
    if (G.free) { openPalette(); return; }
    if (chest) for (var i = 0; i < 16; i++) if (chest[i] === undefined) chest[i] = null;
    pick = null;
    openPanel('bag', chest ? '📦 상자' : '🎒 가방');
    drawBag(chest);
  };
  function drawBag(chest) {
    var body = $('pBody'), foot = $('pFoot');
    body.textContent = ''; foot.textContent = '';
    function grid(title, arr, from, to) {
      body.appendChild(el('div', 'sec', title));
      var g = el('div', 'grid');
      for (var i = from; i < to; i++) (function (i) {
        var cls = (pick && pick.arr === arr && pick.i === i ? 'pick' : '') + (arr === G.inv && i === G.sel ? ' on' : '');
        var b = slotEl(arr[i], cls);
        b.addEventListener('click', function () { slotClick(arr, i); drawBag(chest); });
        g.appendChild(b);
      })(i);
      body.appendChild(g);
    }
    if (chest) grid('상자 안', chest, 0, 16);
    grid('빠른 칸', G.inv, 0, 8);
    grid('가방', G.inv, 8, 32);
    var ps = pick && pick.arr[pick.i];
    foot.appendChild(el('div', 'info', ps ? IT[ps.k].name + ' ' + ps.n + '개 — 옮길 칸을 눌러요' : '칸을 누르고, 옮길 칸을 눌러요'));
    if (ps) {
      var del = el('button', 'btn red', '🗑 버리기'); del.type = 'button';
      del.addEventListener('click', function () { pick.arr[pick.i] = null; pick = null; G.invDirty = true; drawBag(chest); });
      foot.appendChild(del);
    } else if (!chest) {
      var out = el('button', 'btn gray', '🌍 세계 목록'); out.type = 'button';
      out.addEventListener('click', function () { $('panel').hidden = true; panelKind = ''; G.stop(); });
      foot.appendChild(out);
    }
  }
  function slotClick(arr, i) {
    if (!pick) { if (arr[i]) pick = { arr: arr, i: i }; return; }
    if (pick.arr === arr && pick.i === i) { pick = null; return; }
    var a = pick.arr[pick.i], b = arr[i];
    if (b && a && b.k === a.k && IT[a.k].stack > 1) {
      var m = Math.min(a.n, IT[a.k].stack - b.n);
      b.n += m; a.n -= m;
      if (!a.n) pick.arr[pick.i] = null;
    } else { pick.arr[pick.i] = b || null; arr[i] = a; }
    pick = null; G.invDirty = true;
  }

  // 자유 건축: 모든 블록 고르기
  function openPalette() {
    openPanel('bag', '🧱 블록 고르기');
    drawPalette();
  }
  function drawPalette() {
    var body = $('pBody'), foot = $('pFoot'), g, k;
    body.textContent = ''; foot.textContent = '';
    body.appendChild(el('div', 'sec', '넣을 빠른 칸'));
    g = el('div', 'grid');
    for (var i = 0; i < 8; i++) (function (i) {
      var b = slotEl(G.inv[i], i === G.sel ? 'on' : '', '');
      b.addEventListener('click', function () { G.sel = i; G.invDirty = true; drawPalette(); });
      g.appendChild(b);
    })(i);
    body.appendChild(g);
    body.appendChild(el('div', 'sec', '블록 (누르면 고른 칸에 들어가요)'));
    g = el('div', 'grid');
    for (k in IT) (function (k) {
      if (IT[k].block === undefined) return;
      var b = slotEl({ k: k, n: 1 }, '', '');
      b.addEventListener('click', function () { G.inv[G.sel] = { k: k, n: 1 }; G.invDirty = true; UI.toast(IT[k].name, 900); drawPalette(); });
      g.appendChild(b);
    })(k);
    body.appendChild(g);
    foot.appendChild(el('div', 'info', '모든 블록을 마음껏 쓸 수 있어요'));
    var out = el('button', 'btn gray', '🌍 세계 목록'); out.type = 'button';
    out.addEventListener('click', function () { $('panel').hidden = true; panelKind = ''; G.stop(); });
    foot.appendChild(out);
  }

  // 만들기
  var GROUPS = [['', '🖐️ 어디서나'], ['bench', '🛠️ 작업대 가까이에서'], ['furnace', '🔥 화로 가까이에서']];
  UI.openCraft = function () {
    if (G.free) { openPalette(); return; }
    openPanel('craft', '🔨 만들기');
    drawCraft();
  };
  function drawCraft() {
    var body = $('pBody'), top = body.scrollTop;
    body.textContent = '';
    GROUPS.forEach(function (gr) {
      var near = !gr[0] || G.nearStation(gr[0]);
      body.appendChild(el('div', 'sec', gr[1] + (near ? '' : ' — 지금은 멀어요')));
      BW.recipes.forEach(function (r) {
        if (r.at !== gr[0]) return;
        var why = G.craftBlock(r), row = el('button', 'rc' + (why ? ' dim' : '')), big = el('span', 'big'), ing = el('span', 'ing');
        row.type = 'button';
        big.appendChild(icon(r.out));
        row.appendChild(big);
        row.appendChild(el('span', 'nm', IT[r.out].name + (r.n > 1 ? ' ×' + r.n : '')));
        for (var k in r.ing) {
          var have = G.count(k), c = el('span', 'chip' + (have < r.ing[k] ? ' no' : ''), Math.min(have, 99) + '/' + r.ing[k]);
          c.title = IT[k].name; c.appendChild(icon(k)); ing.appendChild(c);
        }
        row.appendChild(ing);
        row.addEventListener('click', function () {
          if (G.craft(r)) { UI.toast('✨ ' + IT[r.out].name + ' 완성!', 1200); drawCraft(); }
          else UI.toast(needText(r), 2600);
        });
        body.appendChild(row);
      });
    });
    body.scrollTop = top;
    $('pFoot').textContent = '';
    $('pFoot').appendChild(el('div', 'info', '흐린 것은 재료가 모자라거나, 작업대·화로가 멀어요'));
  }
  function needText(r) {
    var parts = [];
    for (var k in r.ing) parts.push(IT[k].name + ' ' + r.ing[k] + '개');
    return IT[r.out].name + ': ' + parts.join(', ') + (r.at ? (r.at === 'bench' ? ' · 작업대 옆' : ' · 화로 옆') : '');
  }

  // 할 일
  function openQuests() {
    openPanel('quest', '📋 할 일');
    var body = $('pBody');
    if (G.ex && G.ex.dm) {
      body.appendChild(el('div', 'sec', '📅 오늘의 미션 (하나에 ⭐5, 모두 하면 ⭐10 더!)'));
      G.ex.dm.list.forEach(function (m) {
        var d = BW.DAILY[m.i], row = el('div', 'dm' + (m.done ? ' done' : '')), bar = el('div', 'dmbar'), f = el('i');
        row.appendChild(el('span', 'dmic', m.done ? '✅' : '⭐'));
        var tx = el('div', 'dmtx'); tx.appendChild(el('b', '', d.t)); f.style.width = Math.round(Math.min(1, m.c / d.n) * 100) + '%'; bar.appendChild(f); tx.appendChild(bar);
        row.appendChild(tx); row.appendChild(el('span', 'dmn', m.c + '/' + d.n));
        body.appendChild(row);
      });
    }
    BW.quests.forEach(function (q, i) {
      BW.CHAPTERS.forEach(function (c) { if (c[0] === i) body.appendChild(el('div', 'sec ch', (i > G.quest ? '🔒 ' : '📖 ') + c[1])); });
      var st = i < G.quest ? 'done' : (i === G.quest ? 'now' : 'later');
      var row = el('div', 'q ' + st), tx = el('div');
      row.appendChild(el('span', '', st === 'done' ? '✅' : (st === 'now' ? '👉' : '▫️')));
      tx.appendChild(document.createTextNode(q.t + (st === 'now' && q.n > 1 ? ' (' + Math.min(q.n, G.questCount(q)) + '/' + q.n + ')' : '')));
      if (st === 'now') tx.appendChild(el('small', '', q.h));
      row.appendChild(tx); body.appendChild(row);
    });
    var now = body.querySelector('.now'); if (now) now.scrollIntoView({ block: 'center' });
  }

  // ── 도감 ───────────────────────────────────────────
  var bookTab = 'item';
  function tabs(list, cur, fn) {
    var row = el('div', 'tabs');
    list.forEach(function (t) {
      var b = el('button', 'tab' + (t[0] === cur ? ' on' : ''), t[1]); b.type = 'button';
      b.addEventListener('click', function () { fn(t[0]); });
      row.appendChild(b);
    });
    return row;
  }
  function openBook(tab) {
    if (tab) bookTab = tab;
    openPanel('book', '📖 도감');
    drawBook();
  }
  UI.openBook = openBook;
  function catOf(it) { return it.tool || it.bonk ? 3 : it.food ? 2 : it.block !== undefined ? (B[it.block].plant || ['grass', 'dirt', 'stone', 'sand', 'snow', 'ice', 'leaves', 'log', 'snowleaf', 'sandstone', 'blossom', 'moss', 'mush_stem', 'mush_cap', 'mush_cap_b', 'palm_leaf', 'maple', 'pumpkin', 'crystal', 'coral'].indexOf(it.key) >= 0 ? 0 : 1) : 4; }
  var CATS = ['🌿 자연에서', '🧱 만든 블록', '🍎 먹을 것', '⛏️ 도구', '💎 재료'];
  function drawBook() {
    var body = $('pBody'), foot = $('pFoot');
    body.textContent = ''; foot.textContent = '';
    body.appendChild(tabs([['item', '📦 물건'], ['pet', '🐾 동물 친구']], bookTab, function (t) { bookTab = t; drawBook(); }));
    if (bookTab === 'pet') { drawFriends(body, foot); return; }
    var L = G.bookList(), n = G.bookCount(), groups = [[], [], [], [], []];
    L.forEach(function (k) { groups[catOf(IT[k])].push(k); });
    var top = el('div', 'bkbar'), f = el('i');
    f.style.width = Math.round(n / L.length * 100) + '%'; top.appendChild(f); top.appendChild(el('b', '', '📖 ' + n + ' / ' + L.length + '칸'));
    body.appendChild(top);
    groups.forEach(function (gr, gi) {
      if (!gr.length) return;
      body.appendChild(el('div', 'sec', CATS[gi]));
      var g = el('div', 'grid');
      gr.forEach(function (k) {
        var has = G.bookHas(k), b = slotEl({ k: k, n: 1 }, has ? '' : 'lock', '');
        b.addEventListener('click', function () { UI.toast(has ? IT[k].name : '❓ 아직 못 찾았어요', 1200); });
        g.appendChild(b);
      });
      body.appendChild(g);
    });
    var can = Math.floor(n / 10) - G.ex.bookR;
    if (can > 0) {
      var gb = el('button', 'btn green', '🎁 ' + (G.ex.bookR + 1) * 10 + '칸 선물 받기 ⭐5'); gb.type = 'button';
      gb.addEventListener('click', function () { G.ex.bookR++; G.addStars(5); G.tune([659, 880, 1175]); UI.toast('🎁 도감 선물! ⭐+5', 1800, true); drawBook(); });
      foot.appendChild(gb);
    } else foot.appendChild(el('div', 'info', '10칸 모을 때마다 ⭐5 선물! (다음 선물까지 ' + (10 - n % 10) + '칸)'));
  }
  function drawFriends(body, foot) {
    var have = 0;
    BW.PETS.forEach(function (d) {
      var got = !!G.ex.pets[d.k], row = el('div', 'rc pet' + (got ? '' : ' dim')), big = el('span', 'big'), im = el('i', 'ic' + (got ? '' : ' sil'));
      if (got) have++;
      im.style.backgroundImage = 'url(' + R().critterUrl(d.k) + ')'; big.appendChild(im); row.appendChild(big);
      var nm = el('span', 'nm', got ? d.n : '❓ ???'); nm.appendChild(el('small', '', d.w + '에 살아요')); row.appendChild(nm);
      if (got) {
        var on = G.ex.pet === d.k, b = el('button', 'btn ' + (on ? 'gray' : 'green'), on ? '함께 다니는 중' : '함께 다니기'); b.type = 'button';
        b.addEventListener('click', function () { if (on) return; G.setPet(d.k); G.tune([659, 784]); UI.toast('🐾 ' + BW.josa(d.n, '과', '와') + ' 함께 다녀요!', 1600); drawBook(); });
        row.appendChild(b);
      }
      body.appendChild(row);
    });
    if (G.ex.pet) {
      var alone = el('button', 'btn gray', '🚶 혼자 다니기'); alone.type = 'button';
      alone.addEventListener('click', function () { G.setPet(''); drawBook(); });
      foot.appendChild(alone);
    }
    foot.appendChild(el('div', 'info', '🐾 ' + have + ' / ' + BW.PETS.length + ' · 먹이를 들고 두 번 톡! 친구는 가끔 선물을 물어 와요'));
  }
  function R() { return BW.render; }

  // ── 별 상점 ─────────────────────────────────────────
  function openShop() {
    openPanel('shop', '⭐ 별 상점');
    drawShop();
  }
  function drawShop() {
    var body = $('pBody'), foot = $('pFoot'), top = body.scrollTop;
    body.textContent = ''; foot.textContent = '';
    body.appendChild(el('div', 'bkbar star', '')).appendChild(el('b', '', '⭐ ' + G.ex.stars + '개 있어요'));
    body.appendChild(el('div', 'sec', '🎩 모자 (주인공이 써요)'));
    BW.HATS.forEach(function (h) {
      var own = !!G.ex.hats[h.k], on = G.ex.hat === h.k, row = el('div', 'rc'), b;
      row.appendChild(el('span', 'big emo', h.e)); row.appendChild(el('span', 'nm', h.n));
      if (own) {
        b = el('button', 'btn ' + (on ? 'gray' : 'green'), on ? '벗기' : '쓰기');
        b.addEventListener('click', function () { G.ex.hat = on ? '' : h.k; G.snd(660, 0.08, 'triangle', 0.06); drawShop(); });
      } else if (!h.p) {
        b = el('button', 'btn gray', '🚀 이야기 끝 선물'); b.disabled = true;
      } else {
        b = el('button', 'btn' + (G.ex.stars < h.p ? ' gray' : ''), '⭐' + h.p + ' 사기');
        b.addEventListener('click', function () {
          if (G.ex.stars < h.p) { UI.toast('별이 ' + (h.p - G.ex.stars) + '개 모자라요', 1600); return; }
          G.ex.stars -= h.p; G.ex.hats[h.k] = 1; G.ex.hat = h.k; G.tune([523, 659, 784, 1047]); UI.toast('🎉 ' + BW.josa(h.n, '을', '를') + ' 썼어요!', 1800, true); UI.stars(); G.save(); drawShop();
        });
      }
      b.type = 'button'; row.appendChild(b); body.appendChild(row);
    });
    body.appendChild(el('div', 'sec', '🎒 쓸모 있는 것'));
    BW.SHOP.forEach(function (o) {
      var row = el('div', 'rc'), big = el('span', 'big'), b = el('button', 'btn' + (G.ex.stars < o.p ? ' gray' : ''), '⭐' + o.p);
      big.appendChild(icon(o.k)); row.appendChild(big); row.appendChild(el('span', 'nm', IT[o.k].name + ' ×' + o.n));
      b.type = 'button';
      b.addEventListener('click', function () {
        if (G.ex.stars < o.p) { UI.toast('별이 ' + (o.p - G.ex.stars) + '개 모자라요', 1600); return; }
        if (!G.canAdd(o.k, o.n)) { UI.toast('가방이 가득 찼어요!', 1600); return; }
        G.ex.stars -= o.p; G.add(o.k, o.n, true); G.snd(780, 0.1, 'triangle', 0.07); UI.toast('🛍️ ' + IT[o.k].name + ' ×' + o.n, 1400); UI.stars(); drawShop();
      });
      row.appendChild(b); body.appendChild(row);
    });
    body.scrollTop = top;
    foot.appendChild(el('div', 'info', '별은 오늘의 미션·보물 상자·이야기·도감으로 모아요'));
  }

  // ── 보물 상자 열기 ──────────────────────────────────
  UI.treasure = function (loot, stars, lost) {
    openPanel('treasure', '✨ 보물 상자');
    var body = $('pBody'), foot = $('pFoot'), st = el('div', 'tstage'), ch = el('div', 'tchest'), got = el('div', 'tloot');
    ch.style.backgroundImage = 'url(' + A.tileUrl('treasure') + ')';
    st.appendChild(el('div', 'tray')); st.appendChild(ch); body.appendChild(st);
    loot.forEach(function (l, i) {
      var c = el('div', 'tl'); c.style.animationDelay = (0.75 + i * 0.25) + 's';
      var sl = slotEl({ k: l[0], n: l[1] }); c.appendChild(sl); c.appendChild(el('span', '', IT[l[0]].name)); got.appendChild(c);
    });
    var sc = el('div', 'tl star'); sc.style.animationDelay = (0.75 + loot.length * 0.25) + 's'; sc.appendChild(el('b', '', '⭐ +' + stars)); sc.appendChild(el('span', '', '별')); got.appendChild(sc);
    body.appendChild(got);
    if (lost) body.appendChild(el('div', 'sec', '가방이 가득 차서 ' + lost + '개는 못 담았어요'));
    var ok = el('button', 'btn green', '✨ 좋아요!'); ok.type = 'button';
    ok.addEventListener('click', UI.closePanel);
    foot.appendChild(ok);
  };

  // ── 로켓 발사 (3장 끝) ──────────────────────────────
  UI.launch = function (first) {
    G.paused = true; G.keys = {}; G.cancelPointer();
    var ov = el('div', ''), sky = el('div', 'lsky'), rk = el('div', 'lrock'), msg = el('div', 'lmsg', '3');
    ov.id = 'launch';
    rk.style.backgroundImage = 'url(' + A.url('rocket') + ')';
    rk.appendChild(el('i', 'flame'));
    sky.appendChild(el('div', 'planet p1')); sky.appendChild(el('div', 'planet p2')); sky.appendChild(el('div', 'planet p3'));
    ov.appendChild(sky); ov.appendChild(rk); ov.appendChild(msg);
    document.body.appendChild(ov);
    var steps = ['3', '2', '1', '출발! 🚀'], i = 0;
    G.tune([392]);
    var tm = setInterval(function () {
      i++;
      if (i < steps.length) { msg.textContent = steps[i]; G.tune([i === 3 ? 784 : 392]); if (i === 3) ov.classList.add('go'); return; }
      clearInterval(tm);
      setTimeout(function () {
        ov.classList.add('space'); msg.textContent = '🌟 별나라에 도착!'; G.tune([523, 659, 784, 1047, 1319]);
        setTimeout(function () {
          var card = el('div', 'lcard');
          card.appendChild(el('h2', '', first ? '🎉 이야기 끝!' : '🌟 또 다녀왔어요!'));
          card.appendChild(el('p', '', first ? '숲에서 시작해 땅속을 지나 별나라까지! 멋진 탐험가예요.' : '별나라는 언제나 반짝여요. 또 놀러 와요!'));
          if (first) card.appendChild(el('p', 'gift', '🎁 우주 헬멧 🚀 + ⭐30'));
          var b = el('button', 'btn green', '🏠 블록 세상으로'); b.type = 'button';
          b.addEventListener('click', function () {
            if (ov.parentNode) ov.parentNode.removeChild(ov);
            G.paused = false; G.launchDone(first); G.invDirty = true;
          });
          card.appendChild(b); ov.appendChild(card);
        }, 1500);
      }, 1500);
    }, 900);
  };

  // ── 세계 고르기 ─────────────────────────────────────
  var armed = -1, armT = 0;
  UI.showMenu = function () {
    var menu = $('menu'), meta = BW.store.meta();
    document.body.classList.remove('play');
    $('panel').hidden = true;
    menu.hidden = false; menu.textContent = '';
    menu.appendChild(el('h1', '', '⛏️ 블록 세상'));
    menu.appendChild(el('p', '', '캐고, 쌓고, 만들고, 집을 지어요. 세계는 3개까지 저장돼요.'));
    var cards = el('div', 'cards');
    meta.forEach(function (m, i) {
      var c = el('div', 'card'), row = el('div', 'row'), b1, b2;
      c.appendChild(el('h3', '', '🌍 세계 ' + (i + 1)));
      if (m) {
        var d = new Date(m.when);
        c.appendChild(el('div', 'sub', (m.mode === 'free' ? '🏗️ 자유 건축' : '🗺️ 모험') + ' · ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 · 씨앗 ' + m.seed));
        if (m.mode !== 'free' && m.st !== undefined) {
          c.appendChild(el('div', 'sub prog', '⭐ ' + m.st + ' · 📖 ' + m.bk + '칸' + (m.pet && G.petDef(m.pet) ? ' · 🐾 ' + G.petDef(m.pet).n : '')));
          c.appendChild(el('div', 'next', m.qt ? '👉 ' + m.qt : '🏆 이야기 끝! 오늘의 미션을 해 봐요'));
        }
        b1 = el('button', 'btn green', '▶ 들어가기'); b2 = el('button', 'btn ' + (armed === i ? 'red' : 'gray'), armed === i ? '정말 지울까요?' : '🗑 지우기');
        b1.addEventListener('click', function () { G.unlock(); G.start(i); });
        b2.addEventListener('click', function () {
          clearTimeout(armT);
          if (armed === i) { armed = -1; BW.store.del(i); UI.showMenu(); return; }
          armed = i; UI.showMenu();
          armT = setTimeout(function () { armed = -1; if (!$('menu').hidden) UI.showMenu(); }, 3000);
        });
      } else {
        c.appendChild(el('div', 'sub', '비어 있어요. 새로 만들어요!'));
        b1 = el('button', 'btn', '🗺️ 모험'); b2 = el('button', 'btn green', '🏗️ 자유 건축');
        b1.addEventListener('click', function () { G.unlock(); G.start(i, 'adv'); });
        b2.addEventListener('click', function () { G.unlock(); G.start(i, 'free'); });
      }
      b1.type = b2.type = 'button';
      row.appendChild(b1); row.appendChild(b2); c.appendChild(row); cards.appendChild(c);
    });
    menu.appendChild(cards);
    menu.appendChild(el('p', '', '모험: 재료를 모으고 밤을 버텨요 · 자유 건축: 모든 블록 무제한, 날기'));
  };
  UI.enter = function (newDay) {
    $('menu').hidden = true;
    document.body.classList.add('play');
    document.body.classList.toggle('free', G.free);
    $('bFly').classList.toggle('off', !G.fly);
    $('bMode').textContent = '⛏️ 캐기'; $('bMode').classList.remove('place');
    $('toasts').textContent = '';
    renderHot(); renderBars(); if (!G.free) UI.quest();
    if (!G.free) UI.stars();
    if (G.free) UI.toast('🏗️ 🎒 에서 블록을 고르고, 🧱 놓기로 바꿔 지어요!', 3500);
    else if (G.quest === 0) UI.toast('⛏️ 블록을 꾹 누르면 캐져요. 나무부터 캐 봐요!', 3500);
    else if (G.quest >= 18 && !G.ex.ch3) { G.ex.ch3 = 1; UI.toast('📖 새 이야기 3장 · 별나라로! 가 열렸어요', 4000, true); }
    if (!G.free && newDay) UI.toast('📅 새 날! 오늘의 미션이 왔어요 (📋)', 3000);
  };

  // ── 단추 연결 ───────────────────────────────────────
  function hold(id, key) {
    var b = $(id);
    function on(e) { e.preventDefault(); G.unlock(); G.keys[key] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} }
    function off() { G.keys[key] = false; b.classList.remove('on'); }
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  UI.init = function () {
    G = BW.game;
    hold('bL', 'left'); hold('bR', 'right'); hold('bUp', 'up'); hold('bDown', 'down');
    $('bMode').addEventListener('click', UI.toggleMode);
    $('bEat').addEventListener('click', function () { G.eat(); });
    $('bBag').addEventListener('click', function () { UI.openBag(); });
    $('bCraft').addEventListener('click', UI.openCraft);
    $('bQuest').addEventListener('click', openQuests);
    $('bBook').addEventListener('click', function () { openBook(); });
    $('bStar').addEventListener('click', openShop);
    $('quest').addEventListener('click', openQuests);
    $('bFly').addEventListener('click', function () {
      G.fly = !G.fly; $('bFly').classList.toggle('off', !G.fly);
      UI.toast(G.fly ? '🕊️ 날기 켬 — ▲▼ 로 오르내려요' : '🚶 걷기');
    });
    $('pClose').addEventListener('click', UI.closePanel);
    $('panel').addEventListener('pointerdown', function (e) { if (e.target === $('panel')) UI.closePanel(); });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };
})();
