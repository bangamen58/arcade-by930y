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
  UI.quest = function () {
    var q = BW.quests[G.quest], box = $('quest');
    box.textContent = '';
    if (!q) { box.textContent = '🏆 할 일 끝! 마음껏 지어요'; return; }
    box.appendChild(document.createTextNode('📋 ' + q.t + (q.n > 1 ? ' (' + Math.min(q.n, G.questCount(q)) + '/' + q.n + ')' : '')));
    box.appendChild(el('small', '', q.h));
  };
  UI.sync = function () {
    if (G.invDirty) { G.invDirty = false; renderHot(); if (!G.free) UI.quest(); }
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
    BW.quests.forEach(function (q, i) {
      var st = i < G.quest ? 'done' : (i === G.quest ? 'now' : 'later');
      var row = el('div', 'q ' + st), tx = el('div');
      row.appendChild(el('span', '', st === 'done' ? '✅' : (st === 'now' ? '👉' : '▫️')));
      tx.appendChild(document.createTextNode(q.t + (st === 'now' && q.n > 1 ? ' (' + Math.min(q.n, G.questCount(q)) + '/' + q.n + ')' : '')));
      if (st === 'now') tx.appendChild(el('small', '', q.h));
      row.appendChild(tx); body.appendChild(row);
    });
    var now = body.querySelector('.now'); if (now) now.scrollIntoView({ block: 'center' });
  }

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
  UI.enter = function () {
    $('menu').hidden = true;
    document.body.classList.add('play');
    document.body.classList.toggle('free', G.free);
    $('bFly').classList.toggle('off', !G.fly);
    $('bMode').textContent = '⛏️ 캐기'; $('bMode').classList.remove('place');
    $('toasts').textContent = '';
    renderHot(); renderBars(); if (!G.free) UI.quest();
    if (G.free) UI.toast('🏗️ 🎒 에서 블록을 고르고, 🧱 놓기로 바꿔 지어요!', 3500);
    else if (G.quest === 0) UI.toast('⛏️ 블록을 꾹 누르면 캐져요. 나무부터 캐 봐요!', 3500);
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
