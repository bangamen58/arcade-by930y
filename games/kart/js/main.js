// 꼬마 카트 — 시작과 매 화면 돌리기. 계산은 1/60초씩 끊어서 하고, 그리기는 화면 주사율에 맞춘다.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var S = K.Scene, Gm = K.game, I = K.input, A = K.audio, H = K.hud, DT = K.DT;
  var cv = document.getElementById('cv'), cw = 0, ch = 0, dpr = 1, lastT = 0, t0 = 0;
  K.debug = K.debug || { speed: 1, autoDrive: false, noIntro: false };
  K.perf = { sim: 0, draw: 0, frame: 0, n: 0, simMax: 0, drawMax: 0 };

  // 폰에서 다른 앱을 쓰다 돌아오면 입체 화면이 꺼져 있는 경우가 있다. 그대로 두면 멈춘 화면이 되므로 새로 연다.
  function glWatch(canvas) {
    var lostAt = 0;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lostAt = Date.now(); });
    canvas.addEventListener('webglcontextrestored', function () { location.reload(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      setTimeout(function () { var gl = K.G.gl; if (lostAt || (gl && gl.isContextLost && gl.isContextLost())) location.reload(); }, 800);
    });
  }
  var TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function resize() {
    var w = window.innerWidth, h = window.innerHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    while (w * h * d * d > (TOUCH ? 1700000 : 2600000) && d > 1) d -= 0.25;   // 폰은 조금 덜 촘촘하게(입체 화면이 버거워 꺼지는 것을 막는다) // 아주 큰 화면에선 조금 덜 촘촘하게(빠르기 우선)
    var nw = Math.round(w * d), nh = Math.round(h * d);
    if (nw !== cw || nh !== ch) { cw = cv.width = nw; ch = cv.height = nh; dpr = d; }
  }

  // 경주에서 일어난 일 → 소리·글·효과
  var HITMSG = { soap: '미끌~!', ball: '쿵!', bee: '따끔!', mover: '앗!', top: '빙글빙글~', pepper: '앗 뜨거!' };
  K.onEvent = function (ev, k, a, b) {
    var race = Gm.race; if (!race) return;
    var hu = race.human, mine = k && k === hu;
    S.onEvent(ev, k, a, b);
    if (ev === 'count') { H.count(String(k)); A.sfx('count'); H.tip('「출발!」에 맞춰 누르면 로켓 출발'); }
    else if (ev === 'go') { H.count('출발!'); A.sfx('go'); H.tip(''); }
    else if (ev === 'over') Gm.overT = 0.01;
    if (!mine) { if (ev === 'hit' && hu && a === 'top' && Math.hypot(k.x - hu.x, k.z - hu.z) < 40) A.sfx('hit'); return; }
    if (ev === 'lap') { if (a >= 1 && a < race.laps - 1) { H.msg(a + 1 + '바퀴째!'); A.sfx('lap'); } else if (a === race.laps - 1 && a > 0) { H.msg('마지막 바퀴!', 2.2); A.sfx('final'); if (k && k.human) A.tempo(1.14); } }
    else if (ev === 'finish') { H.msg(race.karts.length > 1 ? '골인! ' + a + '등' : '골인!', 3); A.sfx('finish'); S.cam.mode = 'orbit'; }
    else if (ev === 'hit') { H.msg(HITMSG[a] || '앗!', 1); A.sfx('hit'); S.cam.shake = 0.5; }
    else if (ev === 'rocket') { H.msg('로켓 출발!', 1.2); A.sfx('rocket'); }
    else if (ev === 'stall') H.msg('너무 빨리 눌렀어요', 1.2);
    else if (ev === 'slowed') { H.msg('먹구름! 느려져요', 1.4); A.sfx('slowed'); }
    else if (ev === 'got') A.sfx('got');
    else if (ev === 'fall') { H.msg('앗, 떨어졌어요!', 1.2); A.sfx('fall'); }
    else if (ev === 'boost' || ev === 'dstage' || ev === 'bump' || ev === 'land' || ev === 'jump' || ev === 'box' || ev === 'use' || ev === 'pop') A.sfx(ev, a);
  };

  function stepGame(dt) {
    var race = Gm.race, hu = race.human, n = 0, sp = K.debug.speed || 1;
    Gm.acc += dt * sp;
    var max = sp > 1 ? sp * 3 : 4;
    I.read();
    if (I.takePress()) K.pressStart(race);
    if (I.takeItem()) Gm.itemQ = true;
    while (Gm.acc >= DT && n < max) {
      if (hu) {
        if (K.debug.autoDrive) hu.auto = true;
        if (!hu.auto) { hu.in.steer = I.steer; hu.in.drift = I.drift; hu.in.item = !!Gm.itemQ && n === 0; }
      }
      K.stepRace(race, DT); Gm.acc -= DT; n++;
    }
    if (n === max) Gm.acc = 0;
    if (n > 0) Gm.itemQ = false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    resize();
    if (!S.ready) return;
    var race = Gm.race, a, b, c;
    if ((Gm.state === 'race' || Gm.state === 'result') && race) {
      a = performance.now();
      var live = !Gm.paused && Gm.state === 'race';
      if (live) stepGame(dt);
      b = performance.now();
      S.draw(race, live || Gm.state === 'result' ? dt : 0, cw, ch);
      c = performance.now();
      if (live) {
        H.update(race, dt);
        A.engine(race.human && race.phase !== 'count' ? race.human : (race.human ? { sp: 0, boost: 0 } : null), race.V);
        var P = K.perf; P.n++; P.sim += b - a; P.draw += c - b; if (b - a > P.simMax) P.simMax = b - a; if (c - b > P.drawMax) P.drawMax = c - b;
        if (Gm.overT > 0) { Gm.overT += dt; if (Gm.overT > (race.human ? 1.2 : 0.3)) { Gm.overT = 0; K.showResult(); } }
      }
    } else {
      // 첫 화면은 내 카트, 차고는 입혀 보는 꾸미기를 받침대 위에서 돌린다
      var gar = Gm.state === 'garage', pv = document.getElementById(gar ? 'gpv' : 'pv');
      S.preview(K.meta ? K.meta.pvCfg(gar) : { ch: K.save.ch, body: K.save.body, wheel: K.save.wheel }, Gm.state === 'home' || gar ? pv.getBoundingClientRect() : null, cw, ch, dpr, (now - t0) / 1000 * 0.9);
    }
  }

  function boot() {
    resize();
    H.init();
    if (!S.init(cv)) { document.getElementById('nogl').classList.remove('hide'); return; }
    H.makeThumbs();
    // 밖에서 만든 3D 모델이 오면 얼굴 그림을 다시 그려 화면의 옛 그림을 바꾼다.
    if (K.AI) K.AI.start(function () {
      var old = H.thumbs.ch.slice(); H.makeThumbs();
      Array.prototype.forEach.call(document.querySelectorAll('img'), function (im) { var i = old.indexOf(im.getAttribute('src')); if (i >= 0) im.src = H.thumbs.ch[i]; });
    });
    I.bind(document.getElementById('zone'), document.getElementById('bDL'), document.getElementById('bDR'), document.getElementById('bItem'));
    ['pointerdown', 'keydown'].forEach(function (n) { window.addEventListener(n, function () { A.unlock(); }, { passive: true }); });
    K.initUI();
    window.addEventListener('resize', resize);
    glWatch(cv);
    t0 = performance.now();
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
