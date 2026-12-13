// 가족 등수판: 이름 정하기, 이 기기의 기록 올리기, 등수판 그리기. 저장소는 net.js 를 쓴다.
(function () {
  var Rank = (window.Rank = {});
  // id, 이름, 그림, 단위, 작을수록 좋은가, 이 기기 기록을 읽는 법
  function kit(key) { return function () { try { return JSON.parse(localStorage.getItem('mini-arcade:' + key)); } catch (e) { return null; } }; }
  function json(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  Rank.GAMES = [
    { id: 'arena', name: '동물 대전', emoji: '🦊', unit: '트로피', read: function () { var s = json('mini-arcade:arena:save'); return s && s.games ? s.trophies : null; } },
    { id: 'obby', name: '점프 코스', emoji: '🚩', unit: '별', read: function () {
      var s = json('mini-arcade:obby:save'), n = 0, any = false;
      if (!s || !s.lv) return null;
      for (var k in s.lv) { var b = s.lv[k].stars || 0; any = true; n += (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1); }
      return any ? n : null;
    } },
    // 아래 셋은 게임이 스스로 기록을 올린다(Net.score). 여기서는 등수판에 자리만 만든다.
    { id: 'village', name: '꼬마 왕국', emoji: '🏰', unit: '트로피', read: function () { return null; } },
    { id: 'swarm', name: '별빛 용사', emoji: '🌟', unit: '점', read: function () { return null; } },
    { id: 'kart', name: '꼬마 카트', emoji: '🏎️', unit: '트로피', read: function () { return null; } },
    // 펭귄 미끄럼은 계곡판(코스 5개)부터 모은 별 개수로 겨룬다. 옛 거리 기록(slope)과 섞이지 않게 id 를 새로 쓴다.
    { id: 'valley', name: '펭귄 미끄럼', emoji: '🐧', unit: '별', read: function () {
      var s = json('mini-arcade:slope:save'), n = 0, any = false;
      if (!s || s.v !== 3 || !Array.isArray(s.c)) return null;
      (Array.isArray(s.c[0]) ? s.c : [s.c]).forEach(function (a) { a.forEach(function (c) { if (c && c.t > 0) { any = true; n += c.s | 0; } }); });
      return any ? n : null;
    } },
    { id: 'bubble', name: '방울 슈팅', emoji: '🐱', unit: '점', read: kit('bubble') },
    { id: '2048', name: '숫자 합치기', emoji: '🔢', unit: '점', read: function () { var v = Number(localStorage.getItem('bestScore')); return v > 0 ? v : null; } },
    { id: 'memory', name: '카드 짝 맞추기', emoji: '🃏', unit: '번', lower: true, read: kit('memory') },
    { id: 'slide', name: '그림 조각 밀기', emoji: '🧩', unit: '번', lower: true, read: kit('slide') },
    { id: 'balloon', name: '풍선 톡톡', emoji: '🎈', unit: '점', read: kit('balloon') },
    { id: 'runner', name: '토끼 달리기', emoji: '🐰', unit: '점', read: kit('runner') },
    { id: 'snake', name: '애벌레 키우기', emoji: '🐛', unit: '점', read: kit('snake') },
    { id: 'follow', name: '따라 해봐요', emoji: '🎵', unit: '단계', read: kit('follow') },
    { id: 'merge', name: '사탕 합치기', emoji: '🍬', unit: '점', read: kit('merge') },
    { id: 'jump', name: '하늘 점프', emoji: '🐸', unit: '점', read: kit('jump') },
    { id: 'peek', name: '까꿍 톡톡', emoji: '🐹', unit: '점', read: kit('peek') }
  ];
  var FACES = ['🐰', '🐱', '🐶', '🦊', '🐼', '🐸', '🐧', '🐯', '🦄', '🐵', '🐷', '🐨'];

  // 이 기기에 남아 있는 최고 기록을 전부 올린다(이름이 있을 때만).
  Rank.sync = function () {
    if (!window.Net || !Net.ok || !Net.me().name) return;
    Rank.GAMES.forEach(function (g) {
      var v = null;
      try { v = g.read(); } catch (e) {}
      if (typeof v === 'number' && isFinite(v)) Net.score(g.id, v, !!g.lower);
    });
  };

  // 이름·얼굴 정하는 창.
  Rank.askName = function (done) {
    var me = Net.me(), face = me.emoji || FACES[0];
    var ov = document.createElement('div');
    ov.className = 'dlg';
    ov.innerHTML = '<div class="dlg-card"><h2>내 이름 정하기</h2><p>등수판에 보일 이름이에요.</p>' +
      '<input type="text" maxlength="8" placeholder="이름 (8글자까지)" autocomplete="off">' +
      '<div class="faces"></div><div class="dlg-btns"><button type="button" class="sub">닫기</button><button type="button" class="main">정했어요</button></div></div>';
    var input = ov.querySelector('input'), faces = ov.querySelector('.faces');
    input.value = me.name || '';
    FACES.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = f;
      if (f === face) b.className = 'on';
      b.addEventListener('click', function () {
        face = f;
        [].forEach.call(faces.children, function (c) { c.className = c === b ? 'on' : ''; });
      });
      faces.appendChild(b);
    });
    function close() { ov.remove(); }
    ov.querySelector('.sub').addEventListener('click', close);
    ov.querySelector('.main').addEventListener('click', function () {
      var name = input.value.trim();
      if (!name) { input.focus(); return; }
      var old = Net.me();
      Net.setMe(name, face);
      // 이름을 바꿨으면 이미 올라간 기록의 이름도 바꾼다.
      if (old.name && (old.name !== name || old.emoji !== face)) {
        Net.get('scores').then(function (all) {
          var up = {};
          for (var g in all || {}) if (all[g] && all[g][old.id]) { up[g + '/' + old.id + '/n'] = Net.me().name; up[g + '/' + old.id + '/e'] = face; }
          if (Object.keys(up).length) Net.patch('scores', up);
        }).catch(function () {});
      }
      Rank.sync();
      close();
      if (done) done(Net.me());
    });
    document.body.appendChild(ov);
  };

  // 등수판 그리기. box 안에 종합 순위와 게임별 순위를 채우고, 기록이 바뀌면 다시 그린다.
  Rank.board = function (box) {
    var me = Net.me();
    function rows(list, unit) {
      var ol = document.createElement('ol');
      list.slice(0, 10).forEach(function (r, i) {
        var li = document.createElement('li');
        if (r.id === me.id) li.className = 'me';
        var a = document.createElement('span'); a.className = 'no'; a.textContent = ['🥇', '🥈', '🥉'][i] || (i + 1);
        var b = document.createElement('span'); b.className = 'who'; b.textContent = (r.e || '🐰') + ' ' + (r.n || '이름 없음');
        var c = document.createElement('span'); c.className = 'pt'; c.textContent = r.s + (unit ? ' ' + unit : '');
        li.appendChild(a); li.appendChild(b); li.appendChild(c);
        ol.appendChild(li);
      });
      return ol;
    }
    function card(title, list, unit, cls) {
      var d = document.createElement('section');
      d.className = 'rk' + (cls ? ' ' + cls : '');
      var h = document.createElement('h2'); h.textContent = title; d.appendChild(h);
      if (list.length) d.appendChild(rows(list, unit));
      else { var p = document.createElement('p'); p.textContent = '아직 기록이 없어요. 첫 번째가 되어 봐요!'; d.appendChild(p); }
      return d;
    }
    function draw(all) {
      all = all || {};
      box.textContent = '';
      var total = {}, cards = [];
      Rank.GAMES.forEach(function (g) {
        var list = [];
        for (var id in all[g.id] || {}) {
          var r = all[g.id][id];
          if (r && typeof r.s === 'number') list.push({ id: id, n: r.n, e: r.e, s: r.s });
        }
        list.sort(function (a, b) { return g.lower ? a.s - b.s : b.s - a.s; });
        // 종합 점수: 게임마다 1등 3점, 2등 2점, 3등 1점
        list.slice(0, 3).forEach(function (r, i) {
          var t = total[r.id] || (total[r.id] = { id: r.id, n: r.n, e: r.e, s: 0 });
          t.s += 3 - i; t.n = r.n; t.e = r.e;
        });
        cards.push(card(g.emoji + ' ' + g.name, list, g.unit));
      });
      var sum = Object.keys(total).map(function (k) { return total[k]; }).sort(function (a, b) { return b.s - a.s; });
      box.appendChild(card('🏆 종합 순위', sum, '점', 'sum'));
      var note = document.createElement('p'); note.className = 'rk-note';
      note.textContent = '종합 점수: 게임마다 1등 3점 · 2등 2점 · 3등 1점';
      box.appendChild(note);
      cards.forEach(function (c) { box.appendChild(c); });
    }
    draw(null);
    return Net.listen('scores', draw);
  };
})();
