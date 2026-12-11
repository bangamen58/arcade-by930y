// 동물 대전 — 모험 지도·오늘의 미션·꾸미기·트로피 길 창과 보물상자.
(function () {
  var A = globalThis.Arena, R = A.Render, S = A.save, U = A.UI;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function btn(cls, txt, fn) { var b = el('button', cls, txt); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }

  var reopen = null; // 보물상자를 닫으면 다시 그릴 창
  function open(title, fill) {
    $('pT').textContent = title;
    var b = $('pB'); b.textContent = ''; b.scrollTop = 0;
    fill(b);
    $('pnl').classList.remove('hide');
    U.drawMenu(); // 뒤 화면의 코인·알림도 맞춘다
  }
  function close() { $('pnl').classList.add('hide'); U.drawMenu(); }
  $('pX').addEventListener('click', function () { U.beep(500, 0.05, 'triangle'); close(); });
  $('pnl').addEventListener('click', function (e) { if (e.target === $('pnl')) close(); });

  // ---- 보물상자: 흔들흔들 → 펑! → 선물 ----
  function chest(res, title, after) {
    reopen = after || null;
    var box = $('cBox');
    box.className = 'cbox shake'; box.textContent = '🎁';
    $('cT').textContent = title || '보물상자!'; $('cP').textContent = '두근두근...';
    $('cOk').classList.add('hide');
    $('chest').classList.remove('hide');
    U.tune([392, 440, 494, 523], 120);
    setTimeout(function () {
      box.className = 'cbox pop';
      box.textContent = res.hat ? res.hat.e : '🪙';
      $('cT').textContent = res.hat ? '새 모자!' : '코인 ' + res.coins + '개!';
      $('cP').textContent = res.hat ? res.hat.e + ' ' + res.hat.name + ' 을(를) 받았어요. 꾸미기에서 써 봐요!' : '코인으로 레벨을 올리거나 모자를 사요.';
      $('cOk').classList.remove('hide');
      U.tune([523, 659, 784, 1047, 1319], 90);
    }, 1100);
  }
  $('cOk').addEventListener('click', function () {
    $('chest').classList.add('hide');
    if (reopen) { var f = reopen; reopen = null; f(); }
    U.drawMenu();
  });

  // ---- 모험 지도 ----
  var advC = 0, advS = -1;
  function chapterOpen(c) { return A.advOpen(c, 0); }
  function advPanel(c) {
    if (c !== undefined) { advC = c; advS = -1; }
    if (!chapterOpen(advC)) advC = 0;
    open('🗺️ 모험  ⭐ ' + A.advTotalStars() + '/36', function (b) {
      var tabs = el('div', 'row3 tabs');
      A.ADV.forEach(function (ad, i) {
        var ok = chapterOpen(i);
        var t = btn('opt tab' + (i === advC ? ' on' : '') + (ok ? '' : ' lock'), '', function () {
          if (!ok) { U.beep(130, 0.08, 'square', 0.04); return; }
          U.beep(600, 0.05, 'triangle'); advC = i; advS = -1; advPanel();
        });
        t.appendChild(el('b', '', ok ? ad.emoji : '🔒'));
        t.appendChild(el('small', '', (i + 1) + '장 ' + ad.name));
        tabs.appendChild(t);
      });
      b.appendChild(tabs);
      var ad = A.ADV[advC];
      b.appendChild(el('p', 'story', ad.story));
      var row = el('div', 'row4 stages');
      if (advS < 0) { var nx = A.advNext(); advS = nx && nx.c === advC ? nx.s : 0; }
      ad.stages.forEach(function (sg, s) {
        var ok = A.advOpen(advC, s), stars = A.advStars(advC, s);
        var t = btn('stg' + (s === advS ? ' on' : '') + (ok ? '' : ' lock') + (sg.boss ? ' boss' : ''), '', function () {
          if (!ok) { U.beep(130, 0.08, 'square', 0.04); return; }
          U.beep(600, 0.05, 'triangle'); advS = s; advPanel();
        });
        t.appendChild(el('b', '', ok ? (sg.boss ? '👑 ' : '') + A.advKey(advC, s) : '🔒'));
        var st = el('span', 'st');
        for (var k = 0; k < 3; k++) st.appendChild(el('i', k < stars ? 'on' : '', '★'));
        t.appendChild(st);
        row.appendChild(t);
      });
      b.appendChild(row);
      var sg = ad.stages[advS], info = el('div', 'sinfo');
      var foes = el('div', 'foes');
      foes.appendChild(el('small', '', '상대'));
      sg.foes.forEach(function (fd) {
        var ch = A.charById(fd.id), w = el('span', 'fo' + (fd.boss ? ' bossf' : ''));
        w.appendChild(R.pic(ch.emoji, 'e', 34));
        if (fd.hat) w.appendChild(el('i', 'fh', fd.hat));
        foes.appendChild(w);
      });
      if (sg.allies) {
        foes.appendChild(el('small', '', '· 도우미'));
        sg.allies.forEach(function (fd) { var w = el('span', 'fo ally'); w.appendChild(R.pic(A.charById(fd.id).emoji, 'e', 34)); foes.appendChild(w); });
      }
      info.appendChild(foes);
      info.appendChild(el('div', 'goal', '★ 깨기   ★ 체력 반 넘게 남기기   ★ 1분 안에 깨기'));
      b.appendChild(info);
      var me = A.charById(S.char);
      var go = btn('go', '', function () { U.beep(700, 0.06, 'triangle'); U.startAdv(advC, advS); });
      go.appendChild(R.pic(me.emoji, 'e', 40)); go.appendChild(el('span', '', A.advKey(advC, advS) + ' 출발!'));
      b.appendChild(go);
    });
  }

  // ---- 오늘의 미션 ----
  function missionPanel() {
    A.checkDay();
    open('📋 오늘의 미션', function (b) {
      var ms = A.todayMissions();
      ms.forEach(function (m, i) {
        var p = Math.min(m.n, S.dmP[i] | 0), done = p >= m.n, got = !!S.dmC[i];
        var row = el('div', 'mis' + (got ? ' got' : ''));
        var tx = el('div', 'mt');
        tx.appendChild(el('b', '', A.missionText(m)));
        var bar = el('div', 'bar2'), fill = el('i');
        fill.style.width = Math.round(p / m.n * 100) + '%';
        bar.appendChild(fill); tx.appendChild(bar);
        tx.appendChild(el('small', '', p + ' / ' + m.n));
        row.appendChild(tx);
        var bt = btn('take', got ? '받았어요 ✔' : '🪙 ' + A.MISSION_COIN, function () {
          if (!done || got) return;
          S.dmC[i] = 1; S.coins += A.MISSION_COIN; A.storeSave();
          U.tune([660, 880, 1100], 70); missionPanel();
        });
        bt.disabled = !done || got;
        if (done && !got) bt.classList.add('ready');
        row.appendChild(bt);
        b.appendChild(row);
      });
      var all = S.dmC[0] && S.dmC[1] && S.dmC[2];
      var cb = el('div', 'mis box' + (S.dmBox ? ' got' : ''));
      var t2 = el('div', 'mt');
      t2.appendChild(el('b', '', '🎁 미션 세 개를 다 하면 보물상자!'));
      t2.appendChild(el('small', '', '내일이 되면 새 미션이 나와요'));
      cb.appendChild(t2);
      var ob = btn('take', S.dmBox ? '열었어요 ✔' : '열기', function () {
        if (!all || S.dmBox) return;
        S.dmBox = true; A.storeSave();
        chest(A.openChest(false), '미션 보물상자!', missionPanel);
      });
      ob.disabled = !all || S.dmBox;
      if (all && !S.dmBox) ob.classList.add('ready');
      cb.appendChild(ob);
      b.appendChild(cb);
    });
  }

  // ---- 꾸미기(모자 가게 + 모자 도감) ----
  var hatSel = null;
  function hatPanel() {
    open('🎩 꾸미기  🪙 ' + S.coins, function (b) {
      var me = A.charById(S.char);
      if (hatSel === null) hatSel = S.hat || '';
      var top = el('div', 'hprev');
      var pv = el('div', 'pv');
      pv.appendChild(R.pic(me.emoji, 'e', 64));
      var cur = A.hatById(hatSel);
      if (cur && (A.hasHat(cur.id) || cur.price)) pv.appendChild(el('i', 'ph2', cur.e));
      top.appendChild(pv);
      var dt = el('div', 'hd');
      var act;
      if (!cur) {
        dt.appendChild(el('b', '', '모자 안 쓰기'));
        dt.appendChild(el('small', '', '모자는 혼자 할 때 내 캐릭터에 보여요'));
        act = btn('up', S.hat ? '모자 벗기' : '지금 안 쓰고 있어요', function () { S.hat = ''; A.storeSave(); U.beep(600, 0.05, 'triangle'); hatPanel(); });
        act.disabled = !S.hat;
      } else if (A.hasHat(cur.id)) {
        dt.appendChild(el('b', '', cur.e + ' ' + cur.name));
        dt.appendChild(el('small', '', S.hat === cur.id ? '지금 쓰고 있어요' : '내 모자예요'));
        act = btn('up', S.hat === cur.id ? '쓰고 있어요 ✔' : '쓰기', function () { S.hat = cur.id; A.storeSave(); U.tune([523, 784]); hatPanel(); });
        act.disabled = S.hat === cur.id;
      } else if (cur.price) {
        dt.appendChild(el('b', '', cur.e + ' ' + cur.name));
        dt.appendChild(el('small', '', '가게에서 살 수 있어요'));
        act = btn('up', '사기  🪙 ' + cur.price, function () {
          if (S.coins < cur.price) return;
          S.coins -= cur.price; A.giveHat(cur.id); S.hat = cur.id; A.storeSave(); U.tune([520, 660, 880, 1040]); hatPanel();
        });
        act.disabled = S.coins < cur.price;
      } else {
        dt.appendChild(el('b', '', '❔ ' + cur.name));
        dt.appendChild(el('small', '', cur.from));
        act = btn('up', '🔒 아직 없어요', null); act.disabled = true;
      }
      dt.appendChild(act);
      top.appendChild(dt);
      b.appendChild(top);
      b.appendChild(el('div', 'lab2', '모자 도감 ' + S.hats.length + '/' + A.HATS.length));
      var grid = el('div', 'hgrid');
      [{ id: '', e: '🚫', name: '안 쓰기' }].concat(A.HATS).forEach(function (h) {
        var own = !h.id || A.hasHat(h.id), cell = btn('hc' + (h.id === hatSel ? ' on' : '') + (own ? '' : h.price ? ' shop' : ' lock'), '', function () {
          U.beep(600, 0.05, 'triangle'); hatSel = h.id; hatPanel();
        });
        cell.appendChild(el('b', 'he', h.e));
        cell.appendChild(el('small', '', own ? (h.id && S.hat === h.id ? '쓰는 중' : h.name) : h.price ? '🪙' + h.price : '???'));
        grid.appendChild(cell);
      });
      b.appendChild(grid);
    });
  }

  // ---- 트로피 길 ----
  function roadPanel() {
    open('🛣️ 트로피 길  🏆 ' + S.trophies, function (b) {
      var list = el('div', 'road'), first = null, nextUp = null;
      A.ROAD.forEach(function (r) {
        var reached = S.trophies >= r.at, got = A.roadClaimed(r) && reached;
        var row = el('div', 'rd' + (reached ? ' ok' : ''));
        row.appendChild(el('span', 'ra', '🏆 ' + r.at));
        var what = el('span', 'rw2');
        if (r.ch) { var ch = A.charById(r.ch); what.appendChild(R.pic(ch.emoji, 'e', 30)); what.appendChild(el('b', '', '새 친구 ' + ch.name)); }
        else if (r.hat) { var h = A.hatById(r.hat); what.appendChild(el('i', 're', h.e)); what.appendChild(el('b', '', '모자 ' + h.name)); }
        else if (r.chest) { what.appendChild(el('i', 're', '🎁')); what.appendChild(el('b', '', r.chest === 2 ? '큰 보물상자' : '보물상자')); }
        else { what.appendChild(el('i', 're', '🪙')); what.appendChild(el('b', '', '코인 ' + r.coins)); }
        row.appendChild(what);
        var st;
        if (!reached) { st = el('small', 'rs', (r.at - S.trophies) + '개 더'); if (!nextUp) nextUp = row; }
        else if (r.ch) st = el('small', 'rs', '열렸어요 ✔');
        else if (got) st = el('small', 'rs', '받았어요 ✔');
        else {
          st = btn('take ready', '받기', function () {
            var g = A.claimRoad(r);
            if (!g) return;
            if (g.chest) chest(g.chest, r.chest === 2 ? '큰 보물상자!' : '보물상자!', roadPanel);
            else if (g.hat) chest({ hat: g.hat }, '트로피 선물!', roadPanel);
            else { U.tune([660, 880, 1100], 70); roadPanel(); }
          });
          if (!first) first = row;
        }
        row.appendChild(st);
        list.appendChild(row);
      });
      b.appendChild(list);
      b.appendChild(el('p', 'story', '트로피는 서바이벌·보석 모으기에서 모아요. 깎이지 않아요!'));
      var to = first || nextUp;
      if (to) setTimeout(function () { to.scrollIntoView({ block: 'nearest' }); }, 0);
    });
  }

  A.Panels = { adv: advPanel, missions: missionPanel, hats: function () { hatSel = null; hatPanel(); }, road: roadPanel, chest: chest };
})();
