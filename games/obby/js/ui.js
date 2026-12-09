// 점프 코스 — 메뉴 화면들 (첫 화면, 세계·스테이지 고르기, 가게, 결과, 멈춤, 내 코스 목록).
(function () {
  'use strict';
  var JC = window.JC, O = window.Obby, WORLDS = window.ObbyWorlds, save = JC.save, G = JC.game;
  var ui = JC.ui = {};
  var scr = JC.$('screen'), dlg = JC.$('dlg');

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function btn(cls, text, fn) {
    var b = el('button', cls, text); b.type = 'button';
    b.addEventListener('click', function () { JC.beep(700, 900, 0.05, 'triangle', 0.04); fn(b); });
    return b;
  }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  ui.el = el; ui.btn = btn; ui.add = add;

  function show(node) {
    scr.innerHTML = '';
    if (node) { scr.appendChild(node); scr.className = 'screen on'; } else scr.className = 'screen';
  }
  ui.hide = function () { show(null); };
  function fmt(t) { return t < 60 ? t.toFixed(1) + '초' : Math.floor(t / 60) + '분 ' + Math.floor(t % 60) + '초'; }
  function bits(b) { return (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1); }
  function hero(size) {
    var h = el('div', 'hero');
    h.style.fontSize = size + 'px';
    var c = JC.R.heroIcon(save.use.skin, save.use.hat, 96);
    c.className = 'heroc';
    add(h, c);
    return h;
  }
  function header(title, back, right) {
    var hd = el('div', 'head');
    add(hd, btn('back', '←', back), el('div', 'htitle', title), el('div', 'hright', right || ''));
    return hd;
  }

  // ───────── 알림 창 ─────────
  ui.dialog = function (o) {
    dlg.innerHTML = '';
    var card = el('div', 'card');
    if (o.emoji) add(card, el('div', 'demoji', o.emoji));
    if (o.title) add(card, el('h2', '', o.title));
    if (o.text) add(card, el('p', '', o.text));
    if (o.body) add(card, o.body);
    var row = el('div', 'row');
    (o.buttons || [{ text: '확인' }]).forEach(function (b) {
      add(row, btn(b.cls || 'main', b.text, function () { if (!b.keep) ui.closeDialog(); if (b.fn) b.fn(); }));
    });
    add(card, row); add(dlg, card);
    dlg.className = 'dlg on';
  };
  ui.closeDialog = function () { dlg.className = 'dlg'; dlg.innerHTML = ''; };

  // ───────── 첫 화면 ─────────
  ui.home = function () {
    G.stop(); JC.menuTheme = 0;
    var p = el('div', 'panel home');
    var left = el('div', 'hleft'), right = el('div', 'hbtns');
    add(left, el('div', 'title', '점프 코스'), hero(84), el('div', 'stats', '⭐ ' + JC.totalStars() + ' / ' + (WORLDS.length * 18) + '   🪙 ' + save.coins));
    add(right,
      btn('main big', '▶ 모험 떠나기', function () { ui.worlds(); }),
      btn('alt', '🛠️ 코스 만들기', function () { ui.my(); }),
      btn('alt', '👕 꾸미기', function () { ui.shop('skin'); }),
      btn('ghost', save.mute ? '🔇 소리 꺼짐' : '🔊 소리 켜짐', function (b) { save.mute = !save.mute; JC.persist(); b.textContent = save.mute ? '🔇 소리 꺼짐' : '🔊 소리 켜짐'; }));
    add(p, left, right);
    show(p);
  };

  // ───────── 세계·스테이지 고르기 ─────────
  var lastWorld = 0;
  ui.worlds = function (wi) {
    G.stop();
    if (wi === undefined) wi = lastWorld;
    lastWorld = wi; JC.menuTheme = WORLDS[wi].theme;
    var total = JC.totalStars(), W = WORLDS[wi], open = total >= W.need;
    var p = el('div', 'panel wide');
    add(p, header('모험', ui.home, '⭐ ' + total));
    var tabs = el('div', 'tabs');
    WORLDS.forEach(function (w, i) {
      var ok = total >= w.need;
      var t = btn('tab' + (i === wi ? ' on' : ''), '', function () { ui.worlds(i); });
      add(t, el('span', 'te', ok ? w.emoji : '🔒'), el('span', 'tn', w.name));
      add(tabs, t);
    });
    add(p, tabs);
    if (!open) {
      add(p, el('div', 'locked', '🔒 별 ⭐ ' + W.need + '개를 모으면 열려요.\n지금 ' + total + '개 — ' + (W.need - total) + '개만 더!'));
    } else {
      var grid = el('div', 'stages');
      W.levels.forEach(function (lv, li) {
        var id = (wi + 1) + '-' + (li + 1), rec = save.lv[id] || {};
        var b = btn('stage' + (rec.done ? ' done' : ''), '', function () { ui.play(wi, li); });
        var s = '';
        for (var k = 0; k < 3; k++) s += ((rec.stars || 0) >> k) & 1 ? '★' : '☆';
        var pv = JC.R.thumb({ map: lv.map, theme: W.theme, abil: W.abil }, 104, 46);   // 작은 미리보기
        pv.className = 'sprev';
        add(b, pv, el('span', 'sn', id), el('span', 'sname', lv.name), el('span', 'ss', s), el('span', 'st', rec.done ? '⏱ ' + fmt(rec.time) : '아직'));
        add(grid, b);
      });
      add(p, grid);
    }
    show(p);
  };
  ui.play = function (wi, li) {
    var W = WORLDS[wi];
    function go() { ui.hide(); G.start({ kind: 'story', w: wi, l: li }); }
    if (W.learn && !save.seen['w' + wi]) {
      save.seen['w' + wi] = 1; JC.persist();
      ui.dialog({ emoji: W.emoji, title: W.name, text: W.learn, buttons: [{ text: '좋아!', fn: go }] });
    } else go();
  };

  // ───────── 꾸미기 가게 ─────────
  var SHOP = {
    skin: { name: '캐릭터', items: [['🐰', 0, '토끼'], ['🐱', 30, '고양이'], ['🐶', 30, '강아지'], ['🐸', 50, '개구리'], ['🐼', 80, '판다'], ['🦊', 80, '여우'], ['🐧', 120, '펭귄'], ['🐵', 120, '원숭이'], ['🐯', 150, '호랑이'], ['👻', 200, '유령'], ['🦄', 250, '유니콘'], ['🤖', 250, '로봇'], ['🐲', 350, '용']] },
    hat: { name: '모자', items: [['', 0, '없음'], ['🧢', 30, '야구 모자'], ['🎀', 40, '리본'], ['🎩', 50, '신사 모자'], ['🌸', 50, '꽃'], ['⛑️', 60, '안전모'], ['🍄', 70, '버섯'], ['🎓', 90, '학사모'], ['👑', 200, '왕관']] },
    trail: { name: '꼬리 효과', items: [['', 0, '없음'], ['✨', 60, '반짝이'], ['❤️', 80, '하트'], ['🫧', 80, '방울'], ['🎵', 100, '음표'], ['🔥', 120, '불꽃'], ['⭐', 150, '별'], ['🌈', 220, '무지개']] }
  };
  ui.shop = function (tab) {
    G.stop(); JC.menuTheme = 1;
    var p = el('div', 'panel wide');
    add(p, header('꾸미기', ui.home, '🪙 ' + save.coins));
    var top = el('div', 'shoptop');
    add(top, hero(56));
    var tabs = el('div', 'tabs three');
    ['skin', 'hat', 'trail'].forEach(function (k) { add(tabs, btn('tab' + (k === tab ? ' on' : ''), SHOP[k].name, function () { ui.shop(k); })); });
    add(top, tabs); add(p, top);
    var grid = el('div', 'items scroll');
    SHOP[tab].items.forEach(function (it) {
      var id = it[0], price = it[1], own = save.own[tab].indexOf(id) >= 0, using = save.use[tab] === id;
      var b = btn('item' + (using ? ' using' : '') + (own ? ' own' : ''), '', function () {
        if (own) { save.use[tab] = id; JC.persist(); ui.shop(tab); return; }
        if (save.coins < price) { JC.toast('🪙 ' + (price - save.coins) + '개가 모자라요'); return; }
        save.coins -= price; save.own[tab].push(id); save.use[tab] = id; JC.persist();
        JC.tune([660, 880, 1320]); JC.toast(it[2] + ' 얻었다!');
        ui.shop(tab);
      });
      var ic = el('span', 'ie', id || '🚫');
      if (tab === 'skin') { ic = JC.R.heroIcon(id, '', 40); ic.className = 'iec'; }
      add(b, ic, el('span', 'in', it[2]), el('span', 'ip', using ? '쓰는 중' : own ? '쓰기' : '🪙 ' + price));
      add(grid, b);
    });
    add(p, grid);
    show(p);
  };

  // ───────── 멈춤 ─────────
  ui.pause = function () {
    var body = el('div', 'col');
    add(body,
      btn('main', '▶ 계속하기', function () { ui.closeDialog(); G.resume(); }),
      btn('alt', '🚩 마지막 깃발에서 다시', function () { ui.closeDialog(); G.toCheckpoint(); }),
      btn('alt', '🔄 처음부터', function () { ui.closeDialog(); G.restart(); }),
      btn('ghost', save.mute ? '🔇 소리 꺼짐' : '🔊 소리 켜짐', function (b) { save.mute = !save.mute; JC.persist(); b.textContent = save.mute ? '🔇 소리 꺼짐' : '🔊 소리 켜짐'; }),
      btn('ghost', '← 나가기', function () { ui.closeDialog(); ui.leave(); }));
    ui.dialog({ title: '잠깐 멈춤', body: body, buttons: [] });
  };
  ui.leave = function () {
    var ref = G.ref;
    G.stop();
    if (ref && ref.kind === 'story') ui.worlds(ref.w);
    else if (ref && ref.test) JC.editor.open(ref.course);
    else ui.my();
  };

  // ───────── 결과 ─────────
  ui.result = function (info) {
    var ref = G.ref, p = el('div', 'panel result');
    add(p, el('div', 'rtitle', info.kind === 'story' ? '도착! 🎉' : info.test ? '코스 완성! ✅' : '도착! 🎉'));
    var stars = el('div', 'rstars');
    for (var k = 0; k < 3; k++) {
      if (k >= info.nstar) continue;
      var got = (info.stars >> k) & 1, had = ((info.allStars || 0) >> k) & 1;
      var s = el('span', got ? 'got' : had ? 'had' : '', '⭐');
      s.style.animationDelay = (0.15 + k * 0.18) + 's';
      add(stars, s);
    }
    add(p, stars);
    var tb = el('div', 'rtable');
    function line(a, b, c) { var r = el('div', 'rline'); add(r, el('span', '', a), el('b', '', b), el('small', '', c || '')); add(tb, r); }
    line('⏱ 걸린 시간', fmt(info.time), info.kind === 'story' ? (info.newBest ? '새 기록!' : '최고 ' + fmt(info.best)) : '');
    line('💥 넘어진 횟수', info.deaths + '번', info.kind === 'story' ? '가장 적게 ' + info.bestDeaths + '번' : '');
    if (info.kind === 'story') line('🪙 코인', '+' + (info.coins + info.bonus), info.bonus ? '보너스 ' + info.bonus + ' 포함' : '');
    add(p, tb);
    var row = el('div', 'row wrap');
    if (info.kind === 'story') {
      var w = ref.w, l = ref.l, nw = w, nl = l + 1;
      if (nl >= WORLDS[w].levels.length) { nw = w + 1; nl = 0; }
      if (nw < WORLDS.length && JC.worldOpen(nw)) add(row, btn('main', '다음 ▶', function () { ui.play(nw, nl); }));
      else if (nw < WORLDS.length) add(p, el('div', 'rnote', '별 ⭐ ' + (WORLDS[nw].need - JC.totalStars()) + '개를 더 모으면 다음 세계가 열려요!'));
      else add(p, el('div', 'rnote', '모든 세계를 다 돌았어요! 대단해요! 🏆'));
      add(row, btn('alt', '🔄 다시', function () { ui.hide(); G.restart(); }), btn('alt', '목록', function () { ui.worlds(w); }));
    } else if (info.test) {
      add(p, el('div', 'rnote', '직접 깼으니 이제 친구에게 코드를 보낼 수 있어요.'));
      add(row, btn('main', '✏️ 계속 만들기', function () { ui.hide(); JC.editor.open(ref.course); }), btn('alt', '🔄 다시', function () { ui.hide(); G.restart(); }), btn('alt', '목록', function () { ui.my(); }));
    } else {
      add(row, btn('main', '🔄 다시', function () { ui.hide(); G.restart(); }), btn('alt', '목록', function () { ui.my(); }));
    }
    add(p, row);
    show(p);
  };

  // ───────── 내 코스 목록 ─────────
  ui.my = function () {
    G.stop(); JC.menuTheme = 4;
    if (JC.editor) JC.editor.close();
    var p = el('div', 'panel wide');
    add(p, header('코스 만들기', ui.home, JC.my.length + '개'));
    var row = el('div', 'row');
    add(row, btn('main', '＋ 새 코스', function () {
      if (JC.my.length >= 30) { JC.toast('코스는 30개까지 만들 수 있어요'); return; }
      JC.editor.open(JC.editor.create());
    }), btn('alt', '📥 코드로 가져오기', ui.importCode));
    add(p, row);
    var list = el('div', 'mylist scroll');
    if (!JC.my.length) add(list, el('div', 'locked', '아직 만든 코스가 없어요.\n「＋ 새 코스」로 나만의 코스를 만들어 봐요!'));
    JC.my.forEach(function (c, i) {
      var card = el('div', 'mycard');
      add(card, el('div', 'mname', (c.done ? '✅ ' : '🛠️ ') + (c.name || '이름 없는 코스')), el('div', 'msub', (c.from ? '친구 코스 · ' : '') + (c.done ? '완성' : '아직 못 깸') + ' · ' + c.map[0].length + '칸'));
      var r = el('div', 'row');
      add(r,
        btn('mini main', '▶ 하기', function () {
          var j = c.map.join('');
          if (j.indexOf('S') < 0 || j.indexOf('E') < 0) { JC.toast('출발 🚩 과 도착 🏁 이 있어야 해요'); return; }
          ui.hide(); G.start({ kind: 'custom', course: c, test: false });
        }),
        btn('mini alt', '✏️ 고치기', function () { JC.editor.open(c); }),
        btn('mini alt', '📤 코드', function () { ui.exportCode(c); }),
        btn('mini ghost', '🗑', function (b) {
          if (b.dataset.arm) { JC.my.splice(i, 1); JC.persistMy(); ui.my(); }
          else { b.dataset.arm = '1'; b.textContent = '지울까요?'; setTimeout(function () { b.dataset.arm = ''; b.textContent = '🗑'; }, 2500); }
        }));
      add(card, r); add(list, card);
    });
    add(p, list);
    show(p);
  };
  ui.exportCode = function (c) {
    if (!c.done) { ui.dialog({ emoji: '🏁', title: '먼저 깨야 해요', text: '내 코스를 도착까지 직접 한 번 깨면\n친구에게 보낼 코드를 만들 수 있어요.' }); return; }
    var code = O.encode(c), ta = el('textarea', 'code');
    ta.value = code; ta.readOnly = true;
    ui.dialog({
      title: '코스 코드', text: '이 글자를 복사해서 친구에게 보내요.\n친구는 「코드로 가져오기」에 붙여 넣으면 돼요.', body: ta,
      buttons: [{
        text: '📋 복사', keep: true, fn: function () {
          ta.focus(); ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) {}
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { JC.toast('복사했어요!'); }, function () { if (!ok) JC.toast('글자를 길게 눌러 복사해요'); });
          else JC.toast(ok ? '복사했어요!' : '글자를 길게 눌러 복사해요');
        }
      }, { text: '닫기', cls: 'alt' }]
    });
  };
  ui.importCode = function () {
    var ta = el('textarea', 'code');
    ta.placeholder = 'JC 로 시작하는 코드를 여기에 붙여 넣어요';
    ui.dialog({
      title: '코드로 가져오기', text: '친구가 보낸 코스 코드를 붙여 넣어요.', body: ta,
      buttons: [{
        text: '가져오기', keep: true, fn: function () {
          var c = O.decode(ta.value);
          if (!c) { JC.toast('코드가 맞지 않아요. 다시 확인해요'); return; }
          if (JC.my.length >= 30) { JC.toast('코스는 30개까지예요'); return; }
          c.id = Date.now().toString(36); c.done = false; c.from = 1;
          if (!c.name) c.name = '친구 코스';
          JC.my.unshift(c); JC.persistMy();
          ui.closeDialog(); JC.toast('가져왔어요!'); ui.my();
        }
      }, { text: '닫기', cls: 'alt' }]
    });
  };
})();
