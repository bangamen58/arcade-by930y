// 카드 짝 맞추기: 같은 동물 두 장을 찾는다. 적게 뒤집을수록 좋은 기록.
// 아이템: 🔍 전체 보기(모든 카드를 잠깐 보여 줌) · 💡 짝 알려주기(한 쌍이 반짝). 연속으로 맞히면 💡 를 하나 더 얻는다.
(function () {
  var ANIMALS = ['🐶', '🐱', '🐰', '🐼', '🦊', '🐸', '🐧', '🐷', '🐵', '🦁', '🐯', '🐨'];
  // 동물마다 카드 앞면 바탕색을 다르게 해서 한눈에 구별되게 한다.
  var TINT = { '🐶': '#ffe2bd', '🐱': '#dce6ff', '🐰': '#ffd9e8', '🐼': '#d9f3e0', '🦊': '#ffeab0', '🐸': '#dcf7c8', '🐧': '#d3eeff', '🐷': '#ffdcec', '🐵': '#f3e2c8', '🦁': '#fff0a8', '🐯': '#ffdfc2', '🐨': '#e6e0f5' };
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
    '🐰': function () {
      return mir('<ellipse cx="37" cy="24" rx="8.5" ry="21" transform="rotate(-7 37 24)" fill="#fffaf2"/><ellipse cx="37" cy="25" rx="4" ry="14" transform="rotate(-7 37 25)" fill="#ffb3c7" stroke="none"/>') +
        '<ellipse cx="50" cy="63" rx="28" ry="24" fill="#fffaf2"/>' +
        eyes(59, 12) + '<path d="M47 66h6l-3 3.500z" fill="#ff8fa8" stroke-width="2"/>' +
        '<path d="M50 70q-4 4-8 0M50 70q4 4 8 0" fill="none"/>' +
        '<rect x="46.5" y="72.5" width="7" height="6" rx="1.5" fill="#fff" stroke-width="2"/><path d="M50 72.500v6" stroke-width="1.5"/>' + blush(68, 19);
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
    '🐷': function () {
      return mir('<path d="M24 42L17 19 42 30z" fill="#ff9db5"/>') +
        '<ellipse cx="50" cy="56" rx="31" ry="28" fill="#ffc6d4"/>' +
        eyes(49, 14) + '<ellipse cx="50" cy="65" rx="13.5" ry="10" fill="#ff9db5"/>' +
        mir('<ellipse cx="45" cy="65" rx="2.3" ry="3.4" fill="#c9577a" stroke="none"/>') + blush(60, 24);
    },
    '🐵': function () {
      return mir('<circle cx="19" cy="54" r="10.5" fill="#a86b3c"/><circle cx="19" cy="54" r="5" fill="#f6d7ae" stroke="none"/>') +
        '<ellipse cx="50" cy="53" rx="29" ry="29" fill="#a86b3c"/>' +
        '<path d="M50 40c-5-7-21-5-21 8 0 6 3 9 4 11-2 3-3 6-3 9 0 9 10 13 20 13s20-4 20-13c0-3-1-6-3-9 1-2 4-5 4-11 0-13-16-15-21-8z" fill="#f6d7ae" stroke="none"/>' +
        eyes(50, 10) + mir('<circle cx="47" cy="61" r="1.3" fill="#3a2b33" stroke="none"/>') +
        '<path d="M39 67q11 10 22 0" fill="none"/>' + blush(60, 17);
    },
    '🦁': function () {
      var m = '';
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        m += '<circle cx="' + (50 + Math.cos(a) * 31).toFixed(1) + '" cy="' + (54 + Math.sin(a) * 31).toFixed(1) + '" r="10.5" fill="#d9822b"/>';
      }
      return m + '<circle cx="50" cy="54" r="31" fill="#d9822b" stroke="none"/>' +
        mir('<circle cx="31" cy="35" r="7" fill="#ffd465"/>') +
        '<circle cx="50" cy="56" r="25" fill="#ffd465"/>' +
        '<ellipse cx="50" cy="66" rx="11.5" ry="8.5" fill="#fff8ec" stroke="none"/>' +
        eyes(52, 10.5) + '<path d="M46 60h8l-4 5z" fill="#8a4b2a" stroke-width="2"/>' +
        '<path d="M50 65.500q-4 5-8 1M50 65.500q4 5 8 1" fill="none"/>' + blush(61, 18);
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
    '🐨': function () {
      return mir('<circle cx="21" cy="37" r="15" fill="#b9b3ba"/><circle cx="21" cy="38" r="8" fill="#f6dbe2" stroke="none"/>') +
        '<ellipse cx="50" cy="57" rx="29" ry="27" fill="#cbc5cb"/>' +
        eyes(52, 15, 3.8) + '<ellipse cx="50" cy="59" rx="7.5" ry="10.5" fill="#4a3f47"/>' +
        '<ellipse cx="48" cy="54" rx="2" ry="3" fill="#fff" opacity=".45" stroke="none"/>' +
        '<path d="M44 74q6 4 12 0" fill="none"/>' + blush(64, 20);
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

  // 카드·판 모양. 공용 board.css 위에 이 게임만의 꾸밈을 덧씌운다.
  var css = document.createElement('style');
  css.textContent =
    '.board::before{content:"";position:absolute;inset:-1.8%;z-index:-1;border-radius:7%;border:3px solid #5b3a29;box-sizing:border-box;' +
    'background:radial-gradient(rgba(255,255,255,.35) 1.5px,transparent 2px) 0 0/14px 14px,linear-gradient(160deg,#f7d9a8,#e9b877);' +
    'box-shadow:inset 0 4px 10px rgba(91,58,41,.35),inset 0 0 0 3px rgba(255,255,255,.35),0 4px 0 #a8743f,0 10px 18px rgba(91,58,41,.25)}' +
    '.board .card,.board .card.open,.board .card.done{position:relative;background:none;box-shadow:none;perspective:600px;transition:transform .18s cubic-bezier(.3,1.5,.5,1)}' +
    '.board .card::before{content:none}' +
    '.card .flip{position:absolute;inset:0;display:block;transform-style:preserve-3d;transition:transform .34s cubic-bezier(.35,1.35,.5,1)}' +
    '.card.open .flip,.card.done .flip{transform:rotateY(180deg)}' +
    '.card .cb,.card .cf{position:absolute;inset:0;border-radius:16%;box-sizing:border-box;border:2px solid #5b3a29;overflow:hidden;' +
    '-webkit-backface-visibility:hidden;backface-visibility:hidden;transition:opacity 0s .11s}' +
    // 뒷면: 물방울무늬 + 가운데 물음표 딱지
    '.card .cb{background:radial-gradient(rgba(255,255,255,.4) 11%,transparent 12%) 0 0/24cqw 24cqw,radial-gradient(rgba(255,255,255,.4) 11%,transparent 12%) 12cqw 12cqw/24cqw 24cqw,linear-gradient(150deg,#ffa3c4,#ff6b9d);' +
    'box-shadow:inset 0 0 0 3px rgba(255,255,255,.6),inset 0 -7cqw 0 rgba(170,30,90,.2),0 4px 0 #c24d79,0 7px 8px rgba(120,40,70,.25)}' +
    '.card .cb::before{content:"?";position:absolute;inset:19%;border-radius:50%;box-sizing:border-box;border:2px solid #5b3a29;background:radial-gradient(circle at 35% 28%,#fff,#ffe3ee 70%,#ffc9dc);' +
    'display:flex;align-items:center;justify-content:center;font:900 40cqw system-ui,sans-serif;color:#ff5c93;box-shadow:0 2px 0 rgba(120,40,70,.3)}' +
    '.card .cb::after{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:38%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.6),rgba(255,255,255,0));' +
    'transform:translateX(-170%) skewX(-18deg);animation:mem-sheen 4.8s ease-in-out var(--sd) infinite}' +
    '@keyframes mem-sheen{0%,72%{transform:translateX(-170%) skewX(-18deg)}100%{transform:translateX(380%) skewX(-18deg)}}' +
    // 앞면: 동물 그림
    '.card .cf{transform:rotateY(180deg);opacity:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 38%,#fff 25%,var(--tint) 95%);' +
    'box-shadow:inset 0 0 0 3px rgba(255,255,255,.85),inset 0 -6cqw 0 rgba(91,58,41,.07),0 4px 0 #b9a3a8,0 7px 8px rgba(80,50,60,.22)}' +
    '.card .cf svg{width:88%;height:88%;display:block}' +
    '.card.open .cf,.card.done .cf{opacity:1}.card.open .cb,.card.done .cb{opacity:0}' +
    '.card.done .cf{border-color:#2f7a3f;box-shadow:inset 0 0 0 3px #b4f0ae,inset 0 -6cqw 0 rgba(47,122,63,.1),0 4px 0 #5fb96c,0 7px 8px rgba(40,90,50,.22)}' +
    '.card.done .cf::after{content:"";position:absolute;right:4%;top:4%;width:26%;height:26%;border-radius:50%;box-sizing:border-box;border:1.5px solid #2f7a3f;' +
    'background:#4fc46a url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 20 20\'%3E%3Cpath d=\'M4.5 10.5l3.8 3.8 7.2-8.3\' fill=\'none\' stroke=\'white\' stroke-width=\'3.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E") center/72% no-repeat}' +
    '.card:not(.open):not(.done):active{transform:scale(.94)}' +
    '.card.pop{animation:mem-pop .45s cubic-bezier(.3,1.4,.5,1)}' +
    '@keyframes mem-pop{0%{transform:scale(1.03)}40%{transform:scale(1.2) rotate(-5deg)}70%{transform:scale(.97) rotate(3deg)}100%{transform:scale(1.03)}}' +
    '.card.no{animation:mem-no .38s .3s}' +
    '@keyframes mem-no{0%,100%{transform:scale(1.03)}20%{transform:scale(1.03) translateX(-7%) rotate(-4deg)}50%{transform:scale(1.03) translateX(7%) rotate(4deg)}80%{transform:scale(1.03) translateX(-4%) rotate(-2deg)}}' +
    '.board .card.hint{animation:mem-hint .45s 3}' +
    '@keyframes mem-hint{50%{box-shadow:0 0 0 5px #ffd24d,0 0 18px 8px rgba(255,210,77,.8);transform:scale(1.1) rotate(3deg)}}' +
    '.board.win .card{animation:mem-wave .7s var(--wd) cubic-bezier(.3,1.4,.5,1)}' +
    '@keyframes mem-wave{0%,100%{transform:scale(1.03)}40%{transform:scale(1.03) translateY(-16%) rotate(6deg)}}';
  document.head.appendChild(css);

  var board = document.createElement('div');
  board.className = 'board';
  document.body.appendChild(board);
  FX.bg(['paw', 'heart', 'star', 'dot'], ['#ffc2a8', '#ffb3cb', '#ffe08a', '#fff'], board);
  var GOOD = ['찰떡!', '짝꿍!', '딱 맞아!', '찾았다!'];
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
    board.classList.remove('win');
    open = []; lock = false; tries = 0; found = 0; streak = 0;
    items.reset();
    var set = shuffle(ANIMALS.slice()).slice(0, PAIRS);
    shuffle(set.concat(set)).forEach(function (ch, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'card'; b.dataset.ch = ch;
      // 뒷면(cb)과 앞면(cf)을 겹쳐 두고 통째로 돌려 뒤집는다.
      var f = document.createElement('b');
      f.className = 'flip';
      f.innerHTML = '<i class="cb"></i><i class="cf" style="--tint:' + TINT[ch] + '">' + face(ch) + '</i>';
      b.appendChild(f);
      var k = i % 4 + Math.floor(i / 4);
      b.style.setProperty('--sd', (k * 0.16 - 4.8).toFixed(2) + 's');
      b.style.setProperty('--wd', (k * 0.07).toFixed(2) + 's');
      b.addEventListener('click', function () { flip(b); });
      board.appendChild(b);
    });
    hud();
  }

  // 맞혔을 때: 두 장이 통통 튀고 별이 터진다.
  function cheer(a, c, quiet) {
    [a, c].forEach(function (b) {
      b.classList.add('pop');
      setTimeout(function () { b.classList.remove('pop'); }, 460);
      var m = FX.mid(b);
      FX.ring(m[0], m[1], m[2], '#ffd24d');
      FX.spark(m[0], m[1], 6, ['#ffd24d', '#ff8fb1', '#7ddc6f', '#74b9ff'], 'star', m[2] * 0.9);
    });
    if (quiet) return;   // 큰 알림이 뜰 때는 글자를 겹치지 않는다
    var p = FX.mid(a), q = FX.mid(c);
    FX.say((p[0] + q[0]) / 2, Math.min(p[1], q[1]) - p[2] * 0.3, Kit.pick(GOOD), '#ff5c8a');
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
      cheer(a, c, found !== PAIRS && streak >= 2);
      if (found === PAIRS) {
        var best = Kit.best('memory', tries, true);
        Kit.tune([600, 800, 1000, 1200], 90);
        board.classList.add('win');
        FX.confetti();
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
      a.classList.add('no'); c.classList.add('no');
      setTimeout(function () { a.classList.remove('open', 'no'); c.classList.remove('open', 'no'); lock = false; }, 750);
    }
    hud();
  }

  start();
  Kit.show({ emoji: '🃏', title: '카드 짝 맞추기', text: '두 장씩 뒤집어 같은 동물을 찾아요.\n🔍 전체 보기 · 💡 짝 알려주기\n연속으로 맞히면 💡 를 하나 더!', button: '시작', onStart: start });
})();
