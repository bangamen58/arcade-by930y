// 따라 해봐요: 동물들이 반짝이는 순서를 기억했다가 똑같이 누른다. 한 판마다 하나씩 길어진다.
// 하트 2개: 틀려도 한 번은 다시 보여 준다. 아이템 🔁 다시 보기. 5단계마다 🔁 를 하나 더 얻는다.
(function () {
  // color: 단추 바탕, hi: 밝은 쪽, lo: 어두운 쪽(아래 턱)
  var PADS = [
    { ch: '🐶', color: '#ff8fb1', hi: '#ffc4d6', lo: '#d95a84', tone: 392 },
    { ch: '🐱', color: '#ffd24d', hi: '#fff0a8', lo: '#d99a1c', tone: 494 },
    { ch: '🐸', color: '#7ddc6f', hi: '#c0f5b0', lo: '#3fa64a', tone: 587 },
    { ch: '🐧', color: '#74b9ff', hi: '#c0e2ff', lo: '#3d7fd0', tone: 698 }
  ];
  // 동물 얼굴 그림(SVG). 폰마다 다르게 보이는 이모지 대신 직접 그린다.
  var OUT = '#5b3a29';
  function mir(s) { return s + '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>'; }
  function eyes(y, dx, r) {
    r = r || 4.4;
    return mir('<circle cx="' + (50 - dx) + '" cy="' + y + '" r="' + r + '" fill="#3a2b33" stroke="none"/>' +
      '<circle cx="' + (50 - dx + r * 0.32) + '" cy="' + (y - r * 0.36) + '" r="' + r * 0.36 + '" fill="#fff" stroke="none"/>');
  }
  function blush(y, dx) { return mir('<ellipse cx="' + (50 - dx) + '" cy="' + y + '" rx="5.5" ry="3.6" fill="#ff8fa8" opacity=".55" stroke="none"/>'); }
  var MOUTH = '<path d="M50 64v4M43 69q3.5 4.5 7-1q3.5 5.5 7 1" fill="none"/>';
  var FACES = {
    '🐶': function () {
      return mir('<ellipse cx="21" cy="50" rx="10" ry="20" transform="rotate(16 21 50)" fill="#9a6238"/>') +
        '<ellipse cx="50" cy="54" rx="30" ry="28" fill="#f3c98f"/>' +
        '<ellipse cx="36.5" cy="48" rx="9.5" ry="11" fill="#d3945a" stroke="none"/>' +
        '<ellipse cx="50" cy="66" rx="15" ry="11.5" fill="#fff8ec" stroke="none"/>' +
        eyes(48, 13) + '<ellipse cx="50" cy="59.5" rx="5.5" ry="4" fill="#3a2b33"/>' + MOUTH +
        '<path d="M46.5 70.500q3.5 8 7 0z" fill="#ff7d9c" stroke-width="2"/>' + blush(60, 22);
    },
    '🐱': function () {
      return mir('<path d="M23 42L21 14 45 30z" fill="#a9b9e0"/><path d="M27 34l-.5-12L37 30z" fill="#ffb3c7" stroke="none"/>') +
        '<ellipse cx="50" cy="56" rx="31" ry="27" fill="#a9b9e0"/>' +
        '<path d="M50 30v8M42 31l1.5 7M58 31l-1.5 7" stroke="#7c8fc0" fill="none"/>' +
        '<ellipse cx="50" cy="67" rx="13" ry="9" fill="#eef2ff" stroke="none"/>' +
        eyes(52, 13) + '<path d="M46.5 60h7l-3.5 4.500z" fill="#ff8fa8" stroke-width="2"/>' +
        '<path d="M50 65q-4 5-8 1M50 65q4 5 8 1" fill="none"/>' +
        mir('<path d="M27 60l-13-3M27 65l-13 2" fill="none" stroke-width="2"/>') + blush(62, 21);
    },
    '🐸': function () {
      return mir('<circle cx="31" cy="33" r="13.5" fill="#7ed56a"/>') +
        '<ellipse cx="50" cy="60" rx="33" ry="25" fill="#7ed56a"/>' +
        mir('<circle cx="31" cy="33" r="13.5" fill="#7ed56a" stroke="none" transform="translate(0 4)"/>') +
        mir('<circle cx="31" cy="33" r="8.5" fill="#fff" stroke-width="2"/><circle cx="32" cy="34" r="4.6" fill="#3a2b33" stroke="none"/><circle cx="33.5" cy="32.3" r="1.6" fill="#fff" stroke="none"/>') +
        '<ellipse cx="50" cy="70" rx="20" ry="10" fill="#b9ee9f" stroke="none"/>' +
        '<path d="M30 62q20 17 40 0" fill="none"/>' +
        mir('<circle cx="46.5" cy="55" r="1.3" fill="#3a2b33" stroke="none"/>') + blush(63, 25);
    },
    '🐧': function () {
      return '<ellipse cx="50" cy="55" rx="31" ry="30" fill="#46558a"/>' +
        '<path d="M50 45C45 34 25 37 27 57c1.5 15 14 23 23 23s21.5-8 23-23C75 37 55 34 50 45z" fill="#fff" stroke="none"/>' +
        eyes(54, 12) + '<path d="M42 63q8-6 16 0q-8 11-16 0z" fill="#ffb02e"/>' + blush(64, 19) +
        '<path d="M44 26q6-8 12 0" fill="none"/>';
    }
  };
  function face(ch) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + FACES[ch]() + '</g></svg>';
  }
  // 꾸밈 효과: 떠다니는 배경, 반짝 조각, 떠오르는 글자, 색종이. 위치(transform)와 투명도만 움직여 가볍다.
  var FX = (function () {
    var SH = {
      star: '<path d="M10 1.5l2.5 5.6 6.1.6-4.6 4.1 1.3 6L10 14.7l-5.3 3.1 1.3-6L1.4 7.7l6.1-.6z"/>',
      heart: '<path d="M10 17.5C3 12.5 1.5 9 1.5 6.3 1.5 3.8 3.4 2 5.8 2 7.5 2 9 2.9 10 4.4 11 2.9 12.5 2 14.2 2c2.4 0 4.3 1.8 4.3 4.3 0 2.7-1.5 6.2-8.5 11.200z"/>',
      dot: '<circle cx="10" cy="10" r="7"/>',
      paw: '<ellipse cx="10" cy="13.5" rx="5" ry="4"/><circle cx="3.8" cy="8.5" r="2.2"/><circle cx="7.8" cy="4.8" r="2.2"/><circle cx="12.2" cy="4.8" r="2.2"/><circle cx="16.2" cy="8.5" r="2.2"/>',
      note: '<path d="M8 3.500l8-2v10.500a3 2.5 0 1 1-2-2.300V5.500l-4 1v7.500a3 2.5 0 1 1-2-2.300z"/>'
    };
    function shape(k, fill, line) {
      return '<svg viewBox="0 0 20 20"><g fill="' + fill + '"' + (line ? ' stroke="#5b3a29" stroke-width="1.2" stroke-linejoin="round"' : '') + '>' + SH[k] + '</g></svg>';
    }
    var css = document.createElement('style');
    css.textContent =
      '.fx-bg{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0;background:radial-gradient(circle at 50% -10%,rgba(255,255,255,.8),rgba(255,255,255,0) 55%),radial-gradient(rgba(255,255,255,.55) 1.5px,transparent 2px) 0 0/22px 22px}' +
      '.fx-bg i{position:absolute;bottom:-14vmin;width:var(--s);height:var(--s);opacity:0;animation:fx-drift var(--t) linear var(--d) infinite}' +
      '.fx-bg svg,.fx-p svg{display:block;width:100%;height:100%}' +
      '@keyframes fx-drift{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:0}8%{opacity:var(--o)}92%{opacity:var(--o)}100%{transform:translate3d(var(--x),-130vh,0) rotate(var(--r));opacity:0}}' +
      '.fx-top{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:1100}' +
      '.fx-p{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);animation:fx-fly var(--t) cubic-bezier(.15,.7,.3,1) forwards}' +
      '@keyframes fx-fly{0%{transform:translate(var(--x0),var(--y0)) scale(.2) rotate(0deg);opacity:1}70%{opacity:1}100%{transform:translate(var(--x1),var(--y1)) scale(1) rotate(var(--r));opacity:0}}' +
      '.fx-t{position:absolute;left:0;top:0;white-space:nowrap;font:900 clamp(18px,6vmin,30px) system-ui,"Malgun Gothic",sans-serif;color:var(--c);' +
      'text-shadow:-2px 0 #fff,2px 0 #fff,0 -2px #fff,0 2px #fff,-1.5px -1.5px #fff,1.5px -1.5px #fff,-1.5px 1.5px #fff,1.5px 1.5px #fff,0 4px 0 rgba(75,59,120,.25);animation:fx-rise .95s ease-out forwards}' +
      '@keyframes fx-rise{0%{transform:translate(var(--x),var(--y)) translate(-50%,-50%) scale(.3);opacity:0}20%{transform:translate(var(--x),var(--y)) translate(-50%,-80%) scale(1.25);opacity:1}35%{transform:translate(var(--x),var(--y)) translate(-50%,-90%) scale(1)}75%{opacity:1}100%{transform:translate(var(--x),var(--y)) translate(-50%,-200%) scale(1);opacity:0}}' +
      '.fx-ring{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;border:4px solid var(--c);box-sizing:border-box;animation:fx-ring .5s ease-out forwards}' +
      '@keyframes fx-ring{0%{transform:translate(var(--x),var(--y)) scale(.5);opacity:.9}100%{transform:translate(var(--x),var(--y)) scale(1.5);opacity:0}}' +
      '.fx-c{position:absolute;top:-24px;left:var(--l);width:var(--s);height:calc(var(--s) * 1.5);border-radius:3px;background:var(--c);opacity:0;animation:fx-fall var(--t) linear var(--d) forwards}' +
      '@keyframes fx-fall{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:1}85%{opacity:1}100%{transform:translate3d(var(--x),108vh,0) rotate(var(--r));opacity:0}}' +
      '@media (prefers-reduced-motion:reduce){.fx-bg i{animation:none}}';
    document.head.appendChild(css);
    var back = document.createElement('div'); back.className = 'fx-bg';
    var top = document.createElement('div'); top.className = 'fx-top';
    var live = 0;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function put(el, ms) {
      live++;
      top.appendChild(el);
      setTimeout(function () { el.remove(); live--; }, ms);
    }
    return {
      shape: shape,
      // 배경에 천천히 떠오르는 모양들.
      bg: function (kinds, colors, before) {
        for (var i = 0; i < 12; i++) {
          var s = document.createElement('i');
          s.innerHTML = shape(kinds[i % kinds.length], colors[i % colors.length]);
          s.style.cssText = 'left:' + (i * 8.3 + rnd(-2, 2)).toFixed(1) + '%;--s:' + rnd(5, 11).toFixed(1) + 'vmin;--t:' + rnd(16, 28).toFixed(1) +
            's;--d:-' + rnd(0, 28).toFixed(1) + 's;--x:' + rnd(-12, 12).toFixed(1) + 'vw;--r:' + rnd(-200, 200).toFixed(0) + 'deg;--o:' + rnd(0.35, 0.6).toFixed(2);
          back.appendChild(s);
        }
        document.body.insertBefore(back, before);
        document.body.appendChild(top);
      },
      mid: function (el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; },
      // 한 점에서 튀어 나가는 조각. 한꺼번에 너무 많아지지 않게 막는다.
      spark: function (x, y, n, colors, kind, far) {
        for (var i = 0; i < n && live < 40; i++) {
          var p = document.createElement('i'), a = rnd(0, 6.283), d = rnd(0.5, 1) * (far || 60);
          p.className = 'fx-p';
          p.innerHTML = shape(kind || 'star', colors[i % colors.length], true);
          p.style.cssText = '--s:' + rnd(12, 22).toFixed(0) + 'px;--x0:' + x.toFixed(0) + 'px;--y0:' + y.toFixed(0) + 'px;--x1:' + (x + Math.cos(a) * d).toFixed(0) +
            'px;--y1:' + (y + Math.sin(a) * d + d * 0.25).toFixed(0) + 'px;--r:' + rnd(-240, 240).toFixed(0) + 'deg;--t:' + rnd(0.5, 0.8).toFixed(2) + 's';
          put(p, 820);
        }
      },
      ring: function (x, y, size, color) {
        if (live >= 40) return;
        var p = document.createElement('i');
        p.className = 'fx-ring';
        p.style.cssText = '--s:' + size.toFixed(0) + 'px;--x:' + x.toFixed(0) + 'px;--y:' + y.toFixed(0) + 'px;--c:' + color;
        put(p, 520);
      },
      say: function (x, y, text, color) {
        var p = document.createElement('div');
        p.className = 'fx-t';
        p.textContent = text;
        x = Math.max(70, Math.min(window.innerWidth - 70, x));
        p.style.cssText = '--x:' + x.toFixed(0) + 'px;--y:' + Math.max(70, y).toFixed(0) + 'px;--c:' + (color || '#ff5c8a');
        put(p, 960);
      },
      confetti: function () {
        var cs = ['#ff8fb1', '#ffd24d', '#7ddc6f', '#74b9ff', '#b79bff', '#ff9d5c'];
        for (var i = 0; i < 34; i++) {
          var p = document.createElement('i');
          p.className = 'fx-c';
          p.style.cssText = '--l:' + rnd(0, 100).toFixed(1) + '%;--s:' + rnd(7, 12).toFixed(0) + 'px;--c:' + cs[i % cs.length] + ';--t:' + rnd(1.3, 2.3).toFixed(2) +
            's;--d:' + rnd(0, 0.7).toFixed(2) + 's;--x:' + rnd(-60, 60).toFixed(0) + 'px;--r:' + rnd(-720, 720).toFixed(0) + 'deg';
          top.appendChild(p);
          (function (p) { setTimeout(function () { p.remove(); }, 3100); })(p);
        }
      }
    };
  })();

  // 장난감 건반 같은 판과 볼록한 단추. 공용 board.css 위에 이 게임만의 꾸밈을 덧씌운다.
  var css = document.createElement('style');
  css.textContent =
    // 밤하늘 배경: 위쪽은 보랏빛으로 은은하게, 점은 별처럼
    '.fx-bg{background:radial-gradient(circle at 50% -10%,rgba(150,130,255,.4),rgba(150,130,255,0) 60%),radial-gradient(rgba(255,255,255,.4) 1.5px,transparent 2px) 0 0/26px 26px}' +
    '.board.pads{gap:5%;padding:4.5%}' +
    '.board.pads::before{content:"";position:absolute;inset:-1.5%;z-index:-1;border-radius:11%;border:3px solid #241c44;box-sizing:border-box;' +
    'background:radial-gradient(rgba(255,255,255,.16) 1.5px,transparent 2px) 0 0/16px 16px,linear-gradient(160deg,#8a78d6,#5e4ea8);' +
    'box-shadow:inset 0 0 0 3px rgba(255,255,255,.28),inset 0 -8px 14px rgba(30,20,70,.45),0 4px 0 #3a2f70,0 10px 20px rgba(10,8,30,.45);transition:box-shadow .25s}' +
    '.board.pads.go::before{box-shadow:inset 0 0 0 3px #ffe98a,inset 0 -8px 14px rgba(30,20,70,.45),0 4px 0 #3a2f70,0 0 22px 4px rgba(255,233,138,.55)}' +
    '.board .pad{position:relative;opacity:1;border:3px solid #241c44;border-radius:22%;' +
    'background:radial-gradient(circle at 32% 24%,var(--hi),var(--c) 55%,var(--lo) 120%);' +
    'box-shadow:inset 0 -7cqw 0 rgba(0,0,0,.14),inset 0 2.5cqw 0 rgba(255,255,255,.5),0 5px 0 #241c44,0 9px 10px rgba(10,8,30,.4);' +
    'transition:transform .1s cubic-bezier(.3,1.6,.5,1),box-shadow .1s}' +
    // 꺼진 단추는 어둡게 덮고, 켜지면 덮개가 걷히며 빛난다
    '.board .pad::after{content:"";position:absolute;inset:-3px;border-radius:inherit;background:rgba(36,28,68,.3);transition:opacity .08s,background-color .1s;pointer-events:none}' +
    '.board .pad.on::after{opacity:0}' +
    '.board .pad.on{transform:scale(1.07);box-shadow:inset 0 -7cqw 0 rgba(0,0,0,.1),inset 0 2.5cqw 0 rgba(255,255,255,.7),0 0 0 5px #fff,0 0 26px 12px var(--c)}' +
    '.board .pad span{width:72%;height:72%;border-radius:50%;box-sizing:border-box;border:3px solid #241c44;display:flex;align-items:center;justify-content:center;' +
    'background:radial-gradient(circle at 40% 30%,#fff,#fff 55%,#ece6ff);box-shadow:inset 0 -3cqw 0 rgba(36,28,68,.1),0 3px 0 rgba(36,28,68,.3);' +
    'animation:fo-bob 3.2s ease-in-out var(--bd) infinite}' +
    '@keyframes fo-bob{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-3.5%) rotate(2.5deg)}}' +
    '.board .pad svg{width:88%;height:88%;display:block;transition:transform .12s cubic-bezier(.3,1.6,.5,1)}' +
    '.board .pad.on svg{transform:scale(1.14) rotate(-6deg)}' +
    '.board .pad.wrong::after{opacity:1;background:rgba(255,50,80,.55)}';
  document.head.appendChild(css);

  var board = document.createElement('div');
  board.className = 'board pads';
  document.body.appendChild(board);
  FX.bg(['note', 'star', 'dot', 'star'], ['#ffe98a', '#b9a8ff', '#8fd0ff', '#ffb3d1'], board);
  var els = [], seq = [], at = 0, listening = false, timers = [], hearts = 2;

  PADS.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pad';
    b.style.setProperty('--c', p.color); b.style.setProperty('--hi', p.hi); b.style.setProperty('--lo', p.lo);
    b.style.setProperty('--bd', (-i * 0.8) + 's');
    var s = document.createElement('span'); s.innerHTML = face(p.ch); b.appendChild(s);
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
  // 내 차례일 때는 판 테두리가 노랗게 빛난다.
  function glow() { board.classList.toggle('go', listening); }
  function light(i, ms) {
    els[i].classList.add('on');
    Kit.sound(PADS[i].tone, ms / 1000, 'triangle');
    var m = FX.mid(els[i]);
    FX.ring(m[0], m[1], m[2], PADS[i].hi);
    later(function () { els[i].classList.remove('on'); }, ms);
  }
  function hud(msg) { Kit.hud('🎵 ' + Math.max(0, seq.length - 1) + '단계 ' + '💗'.repeat(hearts) + ' ' + msg); }

  function playSeq() {
    listening = false; at = 0; glow();
    hud('잘 봐요 👀');
    var gap = Math.max(320, 620 - seq.length * 20);
    seq.forEach(function (p, k) { later(function () { light(p, gap * 0.7); }, 600 + k * gap); });
    later(function () { listening = true; glow(); hud('따라 해요 👉'); }, 600 + seq.length * gap);
  }
  function next() {
    var done = seq.length;
    if (done > 0 && done % 5 === 0) { items.add('again', 1); Kit.toast('🎉 ' + done + '단계! 🔁 +1'); Kit.tune([700, 900, 1100]); FX.confetti(); }
    seq.push(Math.floor(Math.random() * 4));
    playSeq();
  }
  function start() { clearAll(); seq = []; hearts = 2; items.reset(); next(); }

  function press(i) {
    if (!listening) return;
    if (i !== seq[at]) {
      listening = false; glow();
      hearts--;
      els[i].classList.remove('wrong'); void els[i].offsetWidth; els[i].classList.add('wrong');
      setTimeout(function () { els[i].classList.remove('wrong'); }, 450);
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
    var m = FX.mid(els[i]);
    FX.spark(m[0], m[1], 3, [PADS[i].hi, '#fff', '#ffe98a'], at % 2 ? 'star' : 'note', m[2] * 0.6);
    at++;
    if (at === seq.length) {
      listening = false; glow(); hud('잘했어요 👏'); later(next, 900);
      var c = FX.mid(board);
      FX.say(c[0], c[1], '잘했어요!', '#ff5c8a');
      FX.spark(c[0], c[1], 8, ['#ffd24d', '#ff8fb1', '#7ddc6f', '#74b9ff'], 'star', c[2] * 0.45);
    }
  }

  Kit.hud('🎵 0단계 💗💗');
  Kit.show({ emoji: '🎵', title: '따라 해봐요', text: '동물들이 반짝이는 순서를 잘 보고\n똑같은 순서로 눌러요.\n💗 한 번은 틀려도 괜찮아요.\n🔁 다시 보기도 쓸 수 있어요.', button: '시작', onStart: start });
})();
