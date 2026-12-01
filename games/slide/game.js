// 그림 조각 밀기: 빈칸 옆 조각을 눌러 밀어서 그림을 완성한다.
// 아이템: 👀 그림 보기(완성 그림을 잠깐 보여 줌) · 🪄 요술봉(맞는 길로 세 번 대신 밀어 줌).
(function () {
  var N = 3;
  var PICS = ['🐶', '🐱', '🐼', '🦊', '🐸', '🦄', '🐧', '🐯'];
  var board = document.createElement('div');
  board.className = 'board slide';
  document.body.appendChild(board);
  var tiles, blank, moves, playing = false, busy = false;

  var items = Kit.items([
    { id: 'peek', emoji: '👀', name: '그림 보기', n: 3 },
    { id: 'magic', emoji: '🪄', name: '요술봉', n: 2 }
  ], function (id) {
    if (!playing || busy) return false;
    if (id === 'peek') {
      busy = true;
      board.classList.add('peek');
      Kit.tune([500, 700]);
      setTimeout(function () { board.classList.remove('peek'); busy = false; }, 1600);
      return;
    }
    var path = solve();
    if (!path || !path.length) return false;
    busy = true;
    Kit.toast('🪄 얍!');
    Kit.tune([700, 900, 1100, 1300], 60);
    var steps = path.slice(0, 3);
    steps.forEach(function (pos, k) {
      setTimeout(function () {
        var t = tiles.filter(function (x) { return x.pos === pos; })[0];
        t.el.classList.add('magic');
        setTimeout(function () { t.el.classList.remove('magic'); }, 350);
        if (k === steps.length - 1) busy = false;
        slide(t);
      }, 250 + k * 380);
    });
  });

  // 지금 모양에서 완성까지 가장 짧은 길을 찾는다. 돌려주는 값: 차례로 밀 조각의 자리 번호.
  // 3×3 은 모양이 18만 가지뿐이라 다 뒤져도 금방 끝난다.
  function solve() {
    var cur = [];
    tiles.forEach(function (t) { cur[t.pos] = t.home; });
    cur[blank] = N * N - 1;
    var goal = '012345678', s0 = cur.join('');
    if (s0 === goal) return [];
    var prev = {}, q = [s0], head = 0;
    prev[s0] = null;
    while (head < q.length) {
      var s = q[head++], z = s.indexOf('8'), r = Math.floor(z / N), c = z % N;
      var nb = [];
      if (r > 0) nb.push(z - N);
      if (r < N - 1) nb.push(z + N);
      if (c > 0) nb.push(z - 1);
      if (c < N - 1) nb.push(z + 1);
      for (var i = 0; i < nb.length; i++) {
        var a = s.split(''); a[z] = a[nb[i]]; a[nb[i]] = '8';
        var n = a.join('');
        if (n in prev) continue;
        prev[n] = [s, nb[i]];
        if (n === goal) {
          var path = [];
          while (prev[n]) { path.unshift(prev[n][1]); n = prev[n][0]; }
          return path;
        }
        q.push(n);
      }
    }
    return null;
  }

  function picture(ch) {
    var c = document.createElement('canvas');
    c.width = c.height = 480;
    var x = c.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 480, 480);
    gr.addColorStop(0, '#ffd6e8'); gr.addColorStop(0.5, '#fff3c4'); gr.addColorStop(1, '#c8f0ff');
    x.fillStyle = gr; x.fillRect(0, 0, 480, 480);
    x.fillStyle = '#000';
    Kit.emoji(x, '☀️', 80, 80, 90);
    Kit.emoji(x, '🌈', 400, 90, 100);
    Kit.emoji(x, '🌷', 70, 410, 80);
    Kit.emoji(x, '🍀', 410, 410, 80);
    Kit.emoji(x, ch, 240, 255, 280);
    return c.toDataURL('image/png');
  }

  function place(t) {
    t.el.style.transform = 'translate(' + (t.pos % N) * 100 + '%,' + Math.floor(t.pos / N) * 100 + '%)';
  }
  function canMove(pos) {
    var r = Math.floor(pos / N), c = pos % N, br = Math.floor(blank / N), bc = blank % N;
    return Math.abs(r - br) + Math.abs(c - bc) === 1;
  }
  function slide(t, quiet) {
    if (!canMove(t.pos)) return false;
    var p = t.pos; t.pos = blank; blank = p;
    place(t);
    if (!quiet) { moves++; Kit.sound(t.pos === t.home ? 760 : 500, 0.05, t.pos === t.home ? 'triangle' : 'sine'); Kit.hud('🧩 ' + moves + '번'); check(); }
    return true;
  }
  function check() {
    if (!tiles.every(function (t) { return t.pos === t.home; })) return;
    playing = false;
    board.classList.add('solved');
    var best = Kit.best('slide', moves, true);
    Kit.tune([600, 800, 1000, 1200], 90);
    setTimeout(function () {
      Kit.show({ emoji: '🎉', title: '완성!', text: moves + '번 만에 성공\n최고 기록 ' + best + '번', button: '새 그림', onStart: start });
    }, 900);
  }

  function start() {
    board.textContent = '';
    board.classList.remove('solved');
    board.classList.remove('peek');
    busy = false;
    items.reset();
    var url = picture(Kit.pick(PICS));
    board.style.setProperty('--pic', 'url(' + url + ')');
    tiles = [];
    for (var i = 0; i < N * N - 1; i++) (function (i) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'tile';
      el.style.width = el.style.height = 100 / N + '%';
      el.style.backgroundSize = N * 100 + '%';
      el.style.backgroundPosition = (i % N) * 100 / (N - 1) + '% ' + Math.floor(i / N) * 100 / (N - 1) + '%';
      var n = document.createElement('i'); n.textContent = i + 1; el.appendChild(n);
      var t = { el: el, pos: i, home: i };
      el.addEventListener('click', function () { if (playing && !busy) slide(t); });
      board.appendChild(el);
      tiles.push(t);
    })(i);
    blank = N * N - 1;
    // 빈칸을 실제로 움직여 섞으므로 항상 풀 수 있다.
    var last = null;
    for (var k = 0; k < 150; k++) {
      var cand = tiles.filter(function (t) { return canMove(t.pos) && t !== last; });
      last = Kit.pick(cand);
      slide(last, true);
    }
    if (tiles.every(function (t) { return t.pos === t.home; })) slide(tiles.filter(function (t) { return canMove(t.pos); })[0], true);
    moves = 0; playing = true;
    Kit.hud('🧩 0번');
  }

  start();
  playing = false;
  Kit.show({ emoji: '🧩', title: '그림 조각 밀기', text: '빈칸 옆 조각을 누르면 밀려요.\n숫자 순서대로 맞추면 완성!\n👀 그림 보기 · 🪄 요술봉이 세 번 도와줘요', button: '시작', onStart: function () { playing = true; } });
})();
