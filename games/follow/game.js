// 따라 해봐요: 동물들이 반짝이는 순서를 기억했다가 똑같이 누른다. 한 판마다 하나씩 길어진다.
// 하트 2개: 틀려도 한 번은 다시 보여 준다. 아이템 🔁 다시 보기. 5단계마다 🔁 를 하나 더 얻는다.
(function () {
  var PADS = [
    { ch: '🐶', color: '#ffb3cb', tone: 392 },
    { ch: '🐱', color: '#ffe08a', tone: 494 },
    { ch: '🐸', color: '#a8e89f', tone: 587 },
    { ch: '🐧', color: '#a9d8ff', tone: 698 }
  ];
  var board = document.createElement('div');
  board.className = 'board pads';
  document.body.appendChild(board);
  var els = [], seq = [], at = 0, listening = false, timers = [], hearts = 2;

  PADS.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pad'; b.style.background = p.color;
    var s = document.createElement('span'); s.textContent = p.ch; b.appendChild(s);
    b.addEventListener('pointerdown', function () { press(i); });
    board.appendChild(b); els.push(b);
  });

  var items = Kit.items([
    { id: 'again', emoji: '🔁', name: '다시 보기', n: 2 }
  ], function () {
    if (!listening) return false;
    playSeq();
  });

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }
  function light(i, ms) {
    els[i].classList.add('on');
    Kit.sound(PADS[i].tone, ms / 1000, 'triangle');
    later(function () { els[i].classList.remove('on'); }, ms);
  }
  function hud(msg) { Kit.hud('🎵 ' + Math.max(0, seq.length - 1) + '단계 ' + '💗'.repeat(hearts) + ' ' + msg); }

  function playSeq() {
    listening = false; at = 0;
    hud('잘 봐요 👀');
    var gap = Math.max(320, 620 - seq.length * 20);
    seq.forEach(function (p, k) { later(function () { light(p, gap * 0.7); }, 600 + k * gap); });
    later(function () { listening = true; hud('따라 해요 👉'); }, 600 + seq.length * gap);
  }
  function next() {
    var done = seq.length;
    if (done > 0 && done % 5 === 0) { items.add('again', 1); Kit.toast('🎉 ' + done + '단계! 🔁 +1'); Kit.tune([700, 900, 1100]); }
    seq.push(Math.floor(Math.random() * 4));
    playSeq();
  }
  function start() { clearAll(); seq = []; hearts = 2; items.reset(); next(); }

  function press(i) {
    if (!listening) return;
    if (i !== seq[at]) {
      listening = false;
      hearts--;
      els[i].classList.remove('wrong'); void els[i].offsetWidth; els[i].classList.add('wrong');
      Kit.sound(160, 0.4, 'square');
      if (hearts > 0) {
        Kit.toast('💗 한 번 더!');
        hud('다시 봐요');
        later(playSeq, 900);
        return;
      }
      var score = seq.length - 1, best = Kit.best('follow', score);
      hud('');
      later(function () {
        Kit.show({ emoji: '🙈', title: '아쉬워요!', text: score + '단계까지 성공\n최고 기록 ' + best + '단계', button: '다시 하기', onStart: start });
      }, 500);
      return;
    }
    light(i, 220);
    at++;
    if (at === seq.length) { listening = false; hud('잘했어요 👏'); later(next, 900); }
  }

  Kit.hud('🎵 0단계 💗💗');
  Kit.show({ emoji: '🎵', title: '따라 해봐요', text: '동물들이 반짝이는 순서를 잘 보고\n똑같은 순서로 눌러요.\n💗 한 번은 틀려도 괜찮아요.\n🔁 다시 보기도 쓸 수 있어요.', button: '시작', onStart: start });
})();
