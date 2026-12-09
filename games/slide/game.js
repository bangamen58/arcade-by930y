// 그림 조각 밀기: 빈칸 옆 조각을 눌러 밀어서 그림을 완성한다.
// 아이템: 👀 그림 보기(완성 그림을 잠깐 보여 줌) · 🪄 요술봉(맞는 길로 세 번 대신 밀어 줌).
(function () {
  var N = 3;
  var PICS = ['🐶', '🐱', '🐼', '🦊', '🐸', '🦄', '🐧', '🐯'];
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
    '🐼': function () {
      return mir('<circle cx="25" cy="31" r="11.5" fill="#3b3340"/>') +
        '<ellipse cx="50" cy="56" rx="31" ry="28" fill="#ffffff"/>' +
        mir('<ellipse cx="36" cy="53" rx="8.5" ry="10.5" transform="rotate(18 36 53)" fill="#3b3340" stroke="none"/>') +
        mir('<circle cx="37" cy="52" r="3.6" fill="#fff" stroke="none"/><circle cx="37.5" cy="52.5" r="1.9" fill="#3a2b33" stroke="none"/>') +
        '<ellipse cx="50" cy="63" rx="5" ry="3.6" fill="#3b3340"/><path d="M50 66v3M44 70q3 4 6-1q3 5 6 1" fill="none"/>' + blush(66, 21);
    },
    '🦊': function () {
      return mir('<path d="M21 46L18 12 46 33z" fill="#f2793a"/><path d="M25 36l-1.5-15L38 31z" fill="#fff3df" stroke="none"/>') +
        '<path d="M50 86C34 80 17 68 17 52 18 38 34 31 50 31s32 7 33 21C83 68 66 80 50 86z" fill="#f2793a"/>' +
        mir('<path d="M18.5 54C28 56 41 68 50 84.5 35 79 19 68 18.5 54z" fill="#fff7ea" stroke="none"/>') +
        '<path d="M50 86C34 80 17 68 17 52 18 38 34 31 50 31s32 7 33 21C83 68 66 80 50 86z" fill="none"/>' +
        eyes(53, 13) + '<ellipse cx="50" cy="77" rx="5" ry="4" fill="#3a2b33"/>' + blush(64, 20);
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
    },
    '🐯': function () {
      return mir('<circle cx="26" cy="31" r="10.5" fill="#ff9d2e"/><circle cx="26" cy="31" r="5" fill="#fff3df" stroke="none"/>') +
        '<ellipse cx="50" cy="56" rx="31" ry="28" fill="#ff9d2e"/>' +
        mir('<ellipse cx="31" cy="66" rx="10" ry="9" fill="#fff3df" stroke="none"/>') +
        '<ellipse cx="50" cy="67" rx="15" ry="11" fill="#fff8ec" stroke="none"/>' +
        '<path d="M50 29v10M41.5 30.500l2 8M58.5 30.500l-2 8" fill="none" stroke-width="3.5"/>' +
        mir('<path d="M20 50l9 2.500M20.5 60l9-1" fill="none" stroke-width="3.5"/>') +
        eyes(50, 13) + '<path d="M46 59h8l-4 5z" fill="#ff7d9c" stroke-width="2"/>' +
        '<path d="M50 64.500q-4 5-8 1M50 64.500q4 5 8 1" fill="none"/>';
    },
    '🦄': function () {
      return '<path d="M50 4L42.5 32h15z" fill="#ffd24d"/><path d="M46.5 17l6 3M44.5 25l9 3.5" fill="none" stroke-width="2"/>' +
        '<path d="M28 36L27 18 42 30z" fill="#fffaf2"/><path d="M72 36L73 18 58 30z" fill="#fffaf2"/>' +
        '<ellipse cx="50" cy="60" rx="27" ry="27" fill="#fffaf2"/>' +
        '<circle cx="25" cy="44" r="9" fill="#ff9fc6"/><circle cx="19" cy="58" r="9" fill="#b79bff"/><circle cx="21" cy="73" r="8" fill="#7fd0ff"/>' +
        '<path d="M36 36c6-7 20-8 28-1-7 3-20 4-28 1z" fill="#ff9fc6"/>' +
        eyes(58, 11.5) + mir('<path d="M33 53l-3-3M36 51.500l-1.5-3.5" fill="none" stroke-width="2"/>') +
        mir('<circle cx="46" cy="72" r="1.4" fill="#3a2b33" stroke="none"/>') +
        '<path d="M43 77q7 5 14 0" fill="none"/>' + blush(68, 18);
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

  // 나무 틀에 담긴 판과 도톰한 조각. 공용 board.css 위에 이 게임만의 꾸밈을 덧씌운다.
  var css = document.createElement('style');
  css.textContent =
    '.board.slide{--f:clamp(4px,1.5vmin,8px);border-radius:5%;' +
    'background:repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 8px,rgba(255,255,255,0) 8px 16px),#6d4a34;' +
    'box-shadow:inset 0 5px 12px rgba(0,0,0,.5),0 0 0 2px #fff1cf,0 0 0 var(--f) #e9b877,0 0 0 calc(var(--f) + 3px) #5b3a29,0 calc(var(--f) + 6px) 0 0 #a8743f,0 calc(var(--f) + 10px) 16px rgba(60,40,20,.3)}' +
    '.board.slide .tile{border:2px solid transparent;border-radius:11%;background-clip:padding-box;background-origin:border-box;' +
    'transition:transform .18s cubic-bezier(.3,1.35,.55,1),border-width .3s,border-radius .3s}' +
    // 조각 테두리·광택은 그림 위에 덧씌운다
    '.board.slide .tile::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;' +
    'background:linear-gradient(135deg,rgba(255,255,255,.38),rgba(255,255,255,0) 42%);' +
    'box-shadow:inset 0 0 0 2px #5b3a29,inset 0 3px 0 2px rgba(255,255,255,.7),inset 0 -4px 0 2px rgba(60,30,10,.25);transition:opacity .3s}' +
    '.board.slide .tile:active::after{background:linear-gradient(135deg,rgba(255,255,255,.6),rgba(255,255,255,.15))}' +
    '.board.slide .tile i{left:7px;top:7px;z-index:1;font-style:normal;border:1.5px solid #5b3a29;box-sizing:border-box;line-height:23px;color:#5b3a29;' +
    'background:linear-gradient(#fff,#ffe9c4);box-shadow:0 2px 0 rgba(91,58,41,.35);transition:background .2s}' +
    '.board.slide .tile.home i{background:linear-gradient(#fff3a8,#ffd24d)}' +
    '.board.slide .tile.land i{animation:sl-badge .4s cubic-bezier(.3,1.5,.5,1)}' +
    '@keyframes sl-badge{40%{transform:scale(1.5) rotate(-12deg)}}' +
    '.board.slide .tile.land::after{animation:sl-flash .4s ease-out}' +
    '@keyframes sl-flash{0%{background-color:rgba(255,255,255,.75)}100%{background-color:rgba(255,255,255,0)}}' +
    '.board.slide .tile.magic{box-shadow:none}' +
    '.board.slide .tile.magic::after{box-shadow:inset 0 0 0 2px #5b3a29,inset 0 0 0 5px #ffd24d,inset 0 0 14px 6px #fff3a8}' +
    // 판 위를 가끔 지나가는 빛줄기
    '.board.slide::before{content:"";position:absolute;z-index:4;top:-10%;bottom:-10%;left:0;width:26%;pointer-events:none;' +
    'background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.35),rgba(255,255,255,0));transform:translateX(-160%) skewX(-16deg);animation:sl-sheen 6s ease-in-out infinite}' +
    '@keyframes sl-sheen{0%,78%{transform:translateX(-160%) skewX(-16deg)}100%{transform:translateX(520%) skewX(-16deg)}}' +
    '.board.slide.peek::after{border-radius:0}' +
    // 다 맞추면 조각 틈이 사라지고 빈칸까지 그림으로 채워진다
    '.board.slide.solved{background:var(--pic) center/100% 100% no-repeat}' +
    '.board.slide.solved .tile{border-width:0;border-radius:0}' +
    '.board.slide.solved .tile::after{opacity:0}' +
    '.board.slide.solved::before{animation:sl-win .9s ease-in-out 2}' +
    '@keyframes sl-win{0%{transform:translateX(-160%) skewX(-16deg)}100%{transform:translateX(520%) skewX(-16deg)}}';
  document.head.appendChild(css);

  var board = document.createElement('div');
  board.className = 'board slide';
  document.body.appendChild(board);
  FX.bg(['star', 'dot', 'heart', 'dot'], ['#b9ecc4', '#fff', '#ffe08a', '#c8f0ff'], board);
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
        var m = FX.mid(t.el);
        FX.spark(m[0], m[1], 5, ['#ffd24d', '#fff3a8', '#b79bff'], 'star', m[2] * 0.6);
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

  // 완성 그림(SVG): 해·구름·무지개·풍선·나비·꽃·버섯 사이에 동물 얼굴. 칸마다 다른 것이 보이게 놓았다.
  function picture(ch) {
    var L = ' stroke="' + OUT + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    var rays = '';
    for (var i = 0; i < 10; i++) {
      var a = i * Math.PI / 5;
      rays += '<path d="M' + (78 + Math.cos(a) * 50).toFixed(0) + ' ' + (78 + Math.sin(a) * 50).toFixed(0) + 'L' + (78 + Math.cos(a) * 66).toFixed(0) + ' ' + (78 + Math.sin(a) * 66).toFixed(0) + '" stroke="#ffb02e" stroke-width="9" stroke-linecap="round"/>';
    }
    function cloud(x, y, k) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-34 12a14 14 0 0 1 6-27a20 20 0 0 1 37-5a16 16 0 0 1 22 32z" fill="#fff"' + L + '/></g>';
    }
    function tulip(x, y, c) {
      return '<path d="M' + x + ' ' + y + 'v46" fill="none" stroke="#3f9a4a" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M' + x + ' ' + (y + 34) + 'q-16-2-18-16q14 0 18 16zM' + x + ' ' + (y + 34) + 'q16-2 18-16q-14 0-18 16z" fill="#6fcf63" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M' + (x - 15) + ' ' + (y - 22) + 'l8 9 7-12 7 12 8-9v14a15 15 0 0 1-30 0z" fill="' + c + '"' + L + '/>';
    }
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcff"/><stop offset=".65" stop-color="#e4f6ff"/><stop offset="1" stop-color="#fff3d6"/></linearGradient></defs>' +
      '<rect width="480" height="480" fill="url(#g)"/>' +
      // 해
      rays + '<circle cx="78" cy="78" r="40" fill="#ffd24d"' + L + '/><circle cx="65" cy="72" r="4.5" fill="' + OUT + '"/><circle cx="91" cy="72" r="4.5" fill="' + OUT + '"/><path d="M64 88q14 12 28 0" fill="none"' + L + '/>' +
      // 무지개와 구름
      '<g fill="none" stroke-width="13"><path d="M322 132a78 78 0 0 1 156 0" stroke="#ff6b7a"/><path d="M335 132a65 65 0 0 1 130 0" stroke="#ffb02e"/><path d="M348 132a52 52 0 0 1 104 0" stroke="#ffe14d"/><path d="M361 132a39 39 0 0 1 78 0" stroke="#6fd36b"/><path d="M374 132a26 26 0 0 1 52 0" stroke="#62b6ff"/></g>' +
      cloud(338, 132, 0.8) + cloud(452, 136, 0.7) + cloud(222, 44, 1) +
      // 언덕
      '<path d="M-6 392Q110 330 240 380T486 360V486H-6z" fill="#a5e887"' + L + '/>' +
      '<path d="M-6 440Q150 398 300 438T486 424V486H-6z" fill="#7fd56b"' + L + '/>' +
      // 풍선
      '<path d="M52 262q14 40 4 96" fill="none" stroke="' + OUT + '" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="52" cy="222" rx="31" ry="37" fill="#ff7a9c"' + L + '/><path d="M45 258h14l-7-9z" fill="#ff7a9c"' + L + '/><ellipse cx="41" cy="208" rx="7" ry="11" fill="#fff" opacity=".6"/>' +
      // 나비
      '<g transform="translate(428 236) rotate(12)"><path d="M0 0C-8-34-40-34-36-8-34 6-14 6 0 0zM0 0C8-34 40-34 36-8 34 6 14 6 0 0z" fill="#8fb8ff"' + L + '/>' +
      '<path d="M0 0C-6 24-30 28-28 10-26 0-10 0 0 0zM0 0C6 24 30 28 28 10 26 0 10 0 0 0z" fill="#b79bff"' + L + '/><path d="M0-12v26M0-12l-7-12M0-12l7-12" fill="none"' + L + '/></g>' +
      // 동물
      '<ellipse cx="240" cy="396" rx="92" ry="14" fill="#4c9a4a" opacity=".35"/>' +
      '<g transform="translate(92 100) scale(2.96)" stroke="' + OUT + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' + FACES[ch]() + '</g>' +
      // 나비넥타이
      '<path d="M240 402l-40-20v44zM240 402l40-20v44z" fill="#ff5d6c"' + L + '/><circle cx="240" cy="402" r="11" fill="#ffd24d"' + L + '/>' +
      // 꽃과 버섯
      tulip(40, 404, '#ff7ab8') + tulip(88, 420, '#ffd24d') + tulip(136, 408, '#b79bff') +
      '<path d="M398 446v-34h26v34a13 9 0 0 1-26 0z" fill="#fff6e0"' + L + '/><path d="M366 414a45 40 0 0 1 90 0q-45 12-90 0z" fill="#ff5d6c"' + L + '/>' +
      '<circle cx="392" cy="398" r="7" fill="#fff"/><circle cx="418" cy="388" r="8" fill="#fff"/><circle cx="436" cy="404" r="5" fill="#fff"/>' +
      '<path d="M330 452q6-16 12 0M344 456q6-14 12 0" fill="none" stroke="#3f9a4a" stroke-width="4" stroke-linecap="round"/>' +
      '</svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(s);
  }

  function place(t) {
    t.el.style.transform = 'translate(' + (t.pos % N) * 100 + '%,' + Math.floor(t.pos / N) * 100 + '%)';
    t.el.classList.toggle('home', t.pos === t.home);
  }
  function canMove(pos) {
    var r = Math.floor(pos / N), c = pos % N, br = Math.floor(blank / N), bc = blank % N;
    return Math.abs(r - br) + Math.abs(c - bc) === 1;
  }
  // 제자리에 들어간 조각은 번호표가 통 튀고 별이 조금 난다.
  function landed(t) {
    var el = t.el;
    el.classList.remove('land'); void el.offsetWidth; el.classList.add('land');
    setTimeout(function () { el.classList.remove('land'); }, 420);
    setTimeout(function () {
      var m = FX.mid(el);
      FX.spark(m[0], m[1], 4, ['#ffd24d', '#fff', '#7ddc6f'], 'star', m[2] * 0.5);
    }, 120);
  }
  function slide(t, quiet) {
    if (!canMove(t.pos)) return false;
    var p = t.pos; t.pos = blank; blank = p;
    place(t);
    if (!quiet) {
      moves++; Kit.sound(t.pos === t.home ? 760 : 500, 0.05, t.pos === t.home ? 'triangle' : 'sine'); Kit.hud('🧩 ' + moves + '번');
      if (t.pos === t.home) landed(t);
      check();
    }
    return true;
  }
  function check() {
    if (!tiles.every(function (t) { return t.pos === t.home; })) return;
    playing = false;
    board.classList.add('solved');
    var best = Kit.best('slide', moves, true);
    Kit.tune([600, 800, 1000, 1200], 90);
    FX.confetti();
    var m = FX.mid(board);
    FX.say(m[0], m[1] - m[2] * 0.3, '완성!', '#ff5c8a');
    FX.spark(m[0], m[1], 14, ['#ffd24d', '#ff8fb1', '#7ddc6f', '#74b9ff'], 'star', m[2] * 0.6);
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
    board.style.setProperty('--pic', 'url("' + url + '")');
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
