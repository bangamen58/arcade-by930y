// 직접 만든 게임들이 같이 쓰는 작은 도구 모음.
(function () {
  var Kit = (window.Kit = {});
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  // 화면 전체를 덮는 캔버스. 화면 크기가 바뀌면 g.W, g.H 가 따라 바뀐다.
  Kit.canvas = function () {
    var c = document.createElement('canvas');
    document.body.appendChild(c);
    var ctx = c.getContext('2d');
    var g = { c: c, ctx: ctx, W: 0, H: 0, onresize: null };
    function fit() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      g.W = window.innerWidth;
      g.H = window.innerHeight;
      c.width = Math.round(g.W * d);
      c.height = Math.round(g.H * d);
      c.style.width = g.W + 'px';
      c.style.height = g.H + 'px';
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (g.onresize) g.onresize();
    }
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 200); });
    fit();
    return g;
  };

  // 최고 기록. lower=true 면 작을수록 좋은 기록(횟수 등).
  Kit.best = function (key, value, lower) {
    var k = 'mini-arcade:' + key, old = null;
    try { old = JSON.parse(localStorage.getItem(k)); } catch (e) {}
    if (typeof value === 'number') {
      var better = old === null || (lower ? value < old : value > old);
      if (better) {
        old = value;
        try { localStorage.setItem(k, JSON.stringify(value)); } catch (e) {}
      }
    }
    // 가족 등수판에도 올린다(이름을 정했고 저장소가 있을 때만, net.js).
    if (typeof value === 'number' && old !== null && window.Net && Net.score) Net.score(key, old, !!lower);
    return old;
  };

  // 시작·끝 안내 창.
  var ov = null;
  Kit.show = function (o) {
    Kit.hide();
    ov = document.createElement('div');
    ov.className = 'kit-ov';
    var card = document.createElement('div');
    card.className = 'kit-card';
    var e = document.createElement('div'); e.className = 'kit-emoji'; e.textContent = o.emoji || '';
    var h = document.createElement('h1'); h.textContent = o.title || '';
    var p = document.createElement('p'); p.textContent = o.text || '';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = o.button || '시작';
    b.addEventListener('click', function () { Kit.unlockSound(); Kit.hide(); if (o.onStart) o.onStart(); });
    card.appendChild(e); card.appendChild(h); card.appendChild(p); card.appendChild(b);
    ov.appendChild(card);
    document.body.appendChild(ov);
  };
  Kit.hide = function () { if (ov) { ov.remove(); ov = null; } };

  // 위쪽 가운데 점수 표시.
  var hud = null;
  Kit.hud = function (text) {
    if (!hud) { hud = document.createElement('div'); hud.className = 'kit-hud'; document.body.appendChild(hud); }
    if (hud.textContent !== text) hud.textContent = text;
  };

  // 매 화면마다 fn(지난 시간 초) 를 부른다.
  Kit.loop = function (fn) {
    var last = performance.now();
    function f(t) {
      var dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      fn(dt);
      requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  };

  Kit.emoji = function (ctx, ch, x, y, size) {
    ctx.font = size + 'px ' + EMOJI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, x, y);
  };

  // 짧은 효과음. 첫 터치 뒤부터 소리가 난다.
  var ac = null;
  Kit.unlockSound = function () {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  };
  Kit.sound = function (freq, dur, type) {
    if (!ac || ac.state !== 'running') return;
    try {
      var o = ac.createOscillator(), v = ac.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      v.gain.setValueAtTime(0.08, ac.currentTime);
      v.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (dur || 0.1));
      o.connect(v); v.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + (dur || 0.1));
    } catch (e) {}
  };

  // 음 여러 개를 이어서 낸다 (아이템을 먹었을 때 등).
  Kit.tune = function (notes, gap) {
    notes.forEach(function (f, i) { setTimeout(function () { Kit.sound(f, 0.12, 'triangle'); }, i * (gap || 70)); });
  };

  // 캔버스 게임용 반짝 효과: 튀는 조각(burst)과 떠오르는 글자(float). 매 화면 Kit.fx(ctx, dt) 로 그린다.
  var parts = [];
  Kit.burst = function (x, y, ch, n) {
    for (var i = 0; i < (n || 6); i++) {
      var a = Math.random() * 6.28, v = 80 + Math.random() * 160;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.55, max: 0.55, ch: ch || '✨', s: 14 + Math.random() * 12 });
    }
  };
  Kit.float = function (x, y, text, color) {
    parts.push({ x: x, y: y, vx: 0, vy: -70, life: 0.8, max: 0.8, txt: text, color: color || '#ff5c8a' });
  };
  Kit.fx = function (ctx, dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.txt) p.vy += 420 * dt;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.6);
      if (p.txt) {
        ctx.font = '800 22px system-ui, "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(p.txt, p.x, p.y);
        ctx.fillStyle = p.color; ctx.fillText(p.txt, p.x, p.y);
      } else {
        ctx.fillStyle = '#000';
        Kit.emoji(ctx, p.ch, p.x, p.y, p.s);
      }
      ctx.globalAlpha = 1;
    }
  };
  Kit.clearFx = function () { parts.length = 0; };

  // 화면 가운데에 잠깐 뜨는 큰 알림 ("콤보 ×2!" 등).
  var toastEl = null;
  Kit.toast = function (text) {
    if (toastEl) toastEl.remove();
    toastEl = document.createElement('div');
    toastEl.className = 'kit-toast';
    toastEl.textContent = text;
    document.body.appendChild(toastEl);
    var me = toastEl;
    setTimeout(function () { me.remove(); if (toastEl === me) toastEl = null; }, 1200);
  };

  // 화면이 살짝 흔들린다 (부딪혔을 때).
  Kit.shake = function () {
    var b = document.body;
    b.classList.remove('kit-shake');
    void b.offsetWidth;
    b.classList.add('kit-shake');
    setTimeout(function () { b.classList.remove('kit-shake'); }, 320);
  };

  // 눌러서 쓰는 아이템 단추 줄. list: [{id, emoji, name, n}], onUse(id) 가 false 를 돌려주면 개수를 깎지 않는다.
  Kit.items = function (list, onUse) {
    var bar = document.createElement('div');
    bar.className = 'kit-items';
    document.body.appendChild(bar);
    document.body.classList.add('has-items');
    var map = {};
    list.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      var e = document.createElement('span'); e.textContent = it.emoji;
      var nm = document.createElement('small'); nm.textContent = it.name;
      var c = document.createElement('b');
      b.appendChild(e); b.appendChild(nm); b.appendChild(c);
      bar.appendChild(b);
      var o = map[it.id] = { n: it.n, start: it.n, btn: b, c: c };
      b.addEventListener('click', function () {
        if (o.n <= 0) return;
        if (onUse(it.id) === false) return;
        o.n--; paint(o);
      });
      paint(o);
    });
    function paint(o) { o.c.textContent = o.n; o.btn.disabled = o.n <= 0; }
    return {
      add: function (id, k) { var o = map[id]; o.n += k; paint(o); o.btn.classList.remove('got'); void o.btn.offsetWidth; o.btn.classList.add('got'); },
      count: function (id) { return map[id].n; },
      reset: function () { for (var id in map) { map[id].n = map[id].start; paint(map[id]); } }
    };
  };

  Kit.rand = function (a, b) { return a + Math.random() * (b - a); };
  Kit.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
})();
