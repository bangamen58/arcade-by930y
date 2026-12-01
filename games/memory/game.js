// 카드 짝 맞추기: 같은 동물 두 장을 찾는다. 적게 뒤집을수록 좋은 기록.
// 아이템: 🔍 전체 보기(모든 카드를 잠깐 보여 줌) · 💡 짝 알려주기(한 쌍이 반짝). 연속으로 맞히면 💡 를 하나 더 얻는다.
(function () {
  var ANIMALS = ['🐶', '🐱', '🐰', '🐼', '🦊', '🐸', '🐧', '🐷', '🐵', '🦁', '🐯', '🐨'];
  var board = document.createElement('div');
  board.className = 'board';
  document.body.appendChild(board);
  var open = [], lock = false, tries = 0, found = 0, streak = 0, PAIRS = 8;

  var items = Kit.items([
    { id: 'peek', emoji: '🔍', name: '전체 보기', n: 1 },
    { id: 'hint', emoji: '💡', name: '짝 알려주기', n: 2 }
  ], function (id) {
    if (lock || found === PAIRS) return false;
    var closed = [].filter.call(board.children, function (b) { return !b.classList.contains('done'); });
    if (id === 'peek') {
      lock = true;
      closed.forEach(function (b) { b.classList.add('open'); });
      Kit.tune([500, 700, 900]);
      setTimeout(function () {
        closed.forEach(function (b) { if (open.indexOf(b) < 0) b.classList.remove('open'); });
        lock = false;
      }, 1300);
    } else {
      // 이미 한 장 뒤집어 놨으면 그 짝을, 아니면 아무 한 쌍을 알려 준다.
      var first = open[0] || closed[0];
      if (!first) return false;
      var pair = closed.filter(function (b) { return b.dataset.ch === first.dataset.ch; });
      pair.forEach(function (b) { b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); });
      Kit.tune([900, 1100]);
    }
  });

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function hud() { Kit.hud('🃏 ' + tries + '번   ✅ ' + found + '/' + PAIRS); }

  function start() {
    board.textContent = '';
    open = []; lock = false; tries = 0; found = 0; streak = 0;
    items.reset();
    var set = shuffle(ANIMALS.slice()).slice(0, PAIRS);
    shuffle(set.concat(set)).forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'card'; b.dataset.ch = ch;
      var s = document.createElement('span'); s.textContent = ch;
      b.appendChild(s);
      b.addEventListener('click', function () { flip(b); });
      board.appendChild(b);
    });
    hud();
  }

  function flip(b) {
    if (lock || b.classList.contains('open') || b.classList.contains('done')) return;
    b.classList.add('open');
    Kit.sound(600, 0.05);
    open.push(b);
    if (open.length < 2) return;
    tries++;
    var a = open[0], c = open[1];
    open = [];
    if (a.dataset.ch === c.dataset.ch) {
      a.classList.add('done'); c.classList.add('done');
      found++; streak++;
      Kit.sound(800 + streak * 100, 0.12, 'triangle');
      if (found === PAIRS) {
        var best = Kit.best('memory', tries, true);
        Kit.tune([600, 800, 1000, 1200], 90);
        setTimeout(function () {
          Kit.show({ emoji: '🎉', title: '다 찾았다!', text: tries + '번 만에 성공\n최고 기록 ' + best + '번', button: '다시 하기', onStart: start });
        }, 500);
      } else if (streak >= 2) {
        streak = 0;
        items.add('hint', 1);
        Kit.toast('👏 연속 성공! 💡 +1');
      }
    } else {
      streak = 0;
      lock = true;
      setTimeout(function () { a.classList.remove('open'); c.classList.remove('open'); lock = false; }, 750);
    }
    hud();
  }

  start();
  Kit.show({ emoji: '🃏', title: '카드 짝 맞추기', text: '두 장씩 뒤집어 같은 동물을 찾아요.\n🔍 전체 보기 · 💡 짝 알려주기\n연속으로 맞히면 💡 를 하나 더!', button: '시작', onStart: start });
})();
