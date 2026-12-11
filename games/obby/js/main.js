// 점프 코스 — 게임 진행(달리기 화면), 조작, 소리, 저장.
(function () {
  'use strict';
  var JC = window.JC, O = window.Obby, R = JC.R, P = O.P, WORLDS = window.ObbyWorlds;
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  function $(id) { return document.getElementById(id); }
  JC.$ = $;

  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    R.setDpr(dpr);
    if (JC.editor && JC.editor.onResize) JC.editor.onResize();
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  JC.size = function () { return { W: W, H: H, dpr: dpr }; };
  JC.ctx = ctx;

  // ───────── 저장 ─────────
  var SKEY = 'mini-arcade:obby:save', MKEY = 'mini-arcade:obby:my';
  function load(key, def) { try { var v = JSON.parse(localStorage.getItem(key)); return v || def; } catch (e) { return def; } }
  var save = JC.save = load(SKEY, null) || {};
  if (!save.lv) save.lv = {};
  if (!save.own) save.own = { skin: ['🐰'], hat: [''], trail: [''] };
  if (!save.use) save.use = { skin: '🐰', hat: '', trail: '' };
  if (typeof save.coins !== 'number') save.coins = 0;
  if (!save.seen) save.seen = {};
  JC.persist = function () { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) {} };
  JC.my = load(MKEY, []);
  if (!Array.isArray(JC.my)) JC.my = [];
  JC.persistMy = function () { try { localStorage.setItem(MKEY, JSON.stringify(JC.my)); return true; } catch (e) { return false; } };
  JC.totalStars = function () {
    var n = 0, k, b;
    for (k in save.lv) { b = save.lv[k].stars || 0; n += (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1); }
    return n;
  };
  JC.worldOpen = function (wi) { return JC.totalStars() >= WORLDS[wi].need; };

  // ───────── 소리 ─────────
  var ac = null;
  JC.unlockSound = function () {
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {}
  };
  function beep(f0, f1, dur, type, vol) {
    if (save.mute || !ac || ac.state !== 'running') return;
    try {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol || 0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function tune(notes, gap) { notes.forEach(function (f, i) { setTimeout(function () { beep(f, f, 0.13, 'triangle', 0.08); }, i * (gap || 80)); }); }
  JC.beep = beep; JC.tune = tune;
  window.addEventListener('pointerdown', JC.unlockSound, true);
  window.addEventListener('keydown', JC.unlockSound, true);

  // ───────── 알림 ─────────
  var toastT = 0;
  JC.toast = function (text) {
    var el = $('toast');
    el.textContent = text; el.className = 'toast on';
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.className = 'toast'; }, 1500);
  };

  // ───────── 조작 ─────────
  var keys = {}, touch = { l: false, r: false, jump: false, dash: false };
  var inp = { l: false, r: false, jump: false, dash: false };
  var KEYMAP = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ' ': 'jump', ArrowUp: 'jump', w: 'jump', W: 'jump', z: 'jump', Z: 'jump', Shift: 'dash', x: 'dash', X: 'dash' };
  window.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
    var k = KEYMAP[e.key];
    if (G.mode === 'play') {
      if (k) { keys[k] = true; e.preventDefault(); }
      else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') G.pause();
      else if (e.key === 'r' || e.key === 'R') G.toCheckpoint();
    }
  });
  window.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });
  window.addEventListener('blur', function () { keys = {}; touch.l = touch.r = touch.jump = touch.dash = false; paintPad(); });

  var pad = $('pad');
  function paintPad() {
    pad.classList.toggle('L', touch.l); pad.classList.toggle('R', touch.r);
    $('bJump').classList.toggle('on', touch.jump); $('bDash').classList.toggle('on', touch.dash);
  }
  function padDir(e) {
    var r = pad.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2);
    touch.l = x < 0; touch.r = x >= 0; paintPad();
  }
  var padId = null;
  pad.addEventListener('pointerdown', function (e) { e.preventDefault(); padId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) {} padDir(e); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padDir(e); });
  function padUp(e) { if (e.pointerId === padId) { padId = null; touch.l = touch.r = false; paintPad(); } }
  pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
  function hold(el, name) {
    var id = null;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (x) {} touch[name] = true; paintPad(); });
    function up(e) { if (e.pointerId === id) { id = null; touch[name] = false; paintPad(); } }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  hold($('bJump'), 'jump'); hold($('bDash'), 'dash');
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ───────── 게임 ─────────
  var G = JC.game = {
    mode: 'idle', L: null, st: null, ref: null, cam: { x: 0, y: 0 }, ts: 32, deaths: 0, time: 0, clock: 0,
    pv: { sx: 1, sy: 1, show: true }, ghosts: [], springT: {}, bubT: {}, cpPop: null, owned: 0, look: 0, shake: 0, wonT: 0, label: ''
  };
  var acc = 0, hudT = 0, trailT = 0, dustT = 0, ghostN = 0, menuL = null, menuSt = null;

  function calcTs() { return Math.max(20, Math.min(64, Math.min(W / 13, H / 9.5))); }
  function bottomPad() { return H > W * 1.1 ? 150 : 0; }

  // ref: { kind:'story', w, l } 또는 { kind:'custom', course, test }
  G.start = function (ref) {
    var def, lv;
    if (ref.kind === 'story') {
      lv = WORLDS[ref.w].levels[ref.l];
      def = { map: lv.map, theme: WORLDS[ref.w].theme, abil: WORLDS[ref.w].abil };
      G.id = (ref.w + 1) + '-' + (ref.l + 1);
      G.label = G.id;
      G.owned = (save.lv[G.id] && save.lv[G.id].stars) || 0;
    } else {
      def = { map: ref.course.map, theme: ref.course.theme, abil: ref.course.abil };
      G.id = null; G.label = ref.test ? '해 보기' : '내 코스'; G.owned = 0;
    }
    G.ref = ref;
    if (JC.goals) JC.goals.startRun(ref.kind === 'story');
    G.L = O.parse(def);
    G.st = O.newState(G.L); G.st.ev = [];
    G.deaths = 0; G.time = 0; G.springT = {}; G.bubT = {}; G.cpPop = null; G.ghosts = []; G.wonT = 0; G.shake = 0;
    G.pv.sx = G.pv.sy = 1; G.pv.show = true;
    R.clearFx();
    G.ts = calcTs();
    snapCam();
    keys = {}; acc = 0;
    G.mode = 'play';
    showPlayUi(true);
    $('bDash').style.display = G.L.abil >= 3 ? '' : 'none';
    var tip = lv && lv.tip;
    if (ref.kind === 'custom') tip = ['점프만 쓸 수 있어요.', '2단 점프까지 쓸 수 있어요.', '2단 점프와 벽 차기를 쓸 수 있어요.', '2단 점프 · 벽 차기 · 대시를 모두 쓸 수 있어요.'][G.L.abil];
    var te = $('tip');
    if (tip) { te.textContent = tip; te.className = 'tip on'; clearTimeout(G.tipT); G.tipT = setTimeout(function () { te.className = 'tip'; }, 4500); }
    else te.className = 'tip';
    hud();
  };
  function showPlayUi(on) {
    $('ctl').classList.toggle('hidden', !on);
    $('hud').classList.toggle('hidden', !on);
    $('bPause').classList.toggle('hidden', !on);
    if (!on) $('tip').className = 'tip';
  }
  G.stop = function () { if (JC.goals) JC.goals.flush(); G.mode = 'idle'; showPlayUi(false); touch.l = touch.r = touch.jump = touch.dash = false; paintPad(); };
  G.pause = function () { if (G.mode !== 'play') return; G.mode = 'pause'; JC.ui.pause(); };
  G.resume = function () { if (G.mode === 'pause') { G.mode = 'play'; keys = {}; } };
  G.toCheckpoint = function () { if (!G.st) return; O.respawn(G.L, G.st); G.pv.sx = 0.3; G.pv.sy = 0.3; R.poof(G.st.x + P.W / 2, G.st.y + P.H / 2); G.mode = 'play'; };
  G.restart = function () { G.start(G.ref); };
  $('bPause').addEventListener('click', function () { G.pause(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && G.mode === 'play') G.pause(); });

  function camTarget(out) {
    var st = G.st, L = G.L, ts = G.ts, vw = W / ts, vh = H / ts, pad = bottomPad() / ts;
    var x = st.x + P.W / 2 + G.look - vw / 2, y = st.y + P.H / 2 - (vh - pad) * 0.56;
    if (L.w <= vw) x = (L.w - vw) / 2; else x = Math.max(0, Math.min(L.w - vw, x));
    var maxY = L.h - (vh - pad);
    if (maxY <= -0.5) y = maxY; else y = Math.max(-1.5, Math.min(maxY, y));
    out.x = x; out.y = y;
  }
  var ct = { x: 0, y: 0 };
  function snapCam() { G.look = 0; camTarget(ct); G.cam.x = ct.x; G.cam.y = ct.y; }

  function hud() {
    var st = G.st, b = st.stars | G.owned, n = (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1);
    $('hud').textContent = G.label + '  ⭐' + n + '/' + G.L.stars.length + '  🪙' + st.ncoin + '  ⏱' + G.time.toFixed(1) + '  💥' + G.deaths;
  }

  function events() {
    var st = G.st, ev = st.ev, i, e, tr = save.use.trail, gl = JC.goals;
    for (i = 0; i < ev.length; i++) {
      e = ev[i];
      if (gl) gl.onEvent(e.t);
      switch (e.t) {
        case 'jump': G.pv.sx = 0.78; G.pv.sy = 1.26; R.burst(e.x, e.y, '#ffffff', 4, { up: true, v: 2.5, life: 0.3, g: 6 }); beep(430, 700, 0.12, 'square', 0.035); break;
        case 'djump': G.pv.sx = 0.8; G.pv.sy = 1.24; R.burst(e.x, e.y, '✨', 5, { v: 3, life: 0.4, g: 4, size: 0.4 }); beep(620, 980, 0.13, 'square', 0.035); break;
        case 'wjump': G.pv.sx = 0.8; G.pv.sy = 1.2; R.burst(e.x, e.y, '#ffffff', 5, { v: 3, life: 0.3, g: 6 }); beep(520, 820, 0.1, 'square', 0.035); break;
        case 'land':
          var big = Math.abs(e.v || 0) > 18.5;
          G.pv.sx = big ? 1.4 : 1.28; G.pv.sy = big ? 0.64 : 0.74;
          R.burst(e.x, e.y, '#ffffff', big ? 9 : 5, { up: true, v: big ? 3.4 : 2.2, life: big ? 0.42 : 0.32, g: 5, spread: big ? 0.9 : 0.6 });
          if (big) { G.shake = Math.max(G.shake, 0.09); beep(140, 70, 0.12, 'triangle', 0.06); } else beep(170, 110, 0.07, 'triangle', 0.05);
          break;
        case 'boost':
          G.pv.sx = 1.25; G.pv.sy = 0.82; R.burst(e.x, e.y, '#7df9ff', 7, { up: true, v: 3.5, life: 0.35, g: 4, spread: 0.6 }); R.sparkle(e.x, e.y - 0.3, '#ffffff', 3, 3);
          beep(300, 1200, 0.18, 'sawtooth', 0.03); break;
        case 'bubble':
          G.pv.sx = 0.74; G.pv.sy = 1.3;
          G.bubT[Math.floor(e.y) * G.L.w + Math.floor(e.x)] = G.clock;
          R.burst(e.x, e.y, '#bff0ff', 8, { v: 4, life: 0.4, g: -2, size: 0.4 }); R.sparkle(e.x, e.y, '#ffffff', 4, 4);
          beep(500, 1300, 0.14, 'sine', 0.07); break;
        case 'spring':
          G.pv.sx = 0.7; G.pv.sy = 1.35;
          G.springT[Math.floor(st.gd > 0 ? e.y + 0.1 : e.y - 0.1) * G.L.w + Math.floor(e.x)] = G.clock;
          R.burst(e.x, e.y, '💫', 3, { up: true, v: 4, life: 0.4, size: 0.4 }); beep(260, 1000, 0.2, 'sine', 0.08); break;
        case 'dash': beep(500, 160, 0.16, 'sawtooth', 0.03); R.burst(e.x, e.y, '💨', 2, { v: 1.5, life: 0.35, g: 0, size: 0.6 }); break;
        case 'coin': R.float(e.x, e.y - 0.3, '+1', '#e39a00'); R.sparkle(e.x, e.y, '#fff3b0', 4, 3); beep(1250, 1700, 0.08, 'triangle', 0.06); break;
        case 'star': R.burst(e.x, e.y, '⭐', 8, { v: 6, life: 0.7, size: 0.45 }); tune([880, 1100, 1320, 1760]); JC.toast('⭐ 별을 찾았다!'); break;
        case 'key': R.burst(e.x, e.y, '✨', 5, { v: 3, life: 0.4 }); tune([700, 1050]); JC.toast('🔑 열쇠!'); break;
        case 'door': R.burst(e.x, e.y, '#c58a4a', 10, { v: 5, life: 0.5 }); beep(300, 600, 0.2, 'square', 0.05); break;
        case 'switch': beep(st.sw ? 660 : 440, st.sw ? 880 : 330, 0.12, 'square', 0.05); R.burst(e.x, e.y, st.sw ? '#4d9dff' : '#ff5b5b', 8, { v: 4, life: 0.4 }); break;
        case 'cp':
          G.cpPop = { i: st.cpi, t: G.clock }; R.sparkle(e.x, e.y, '#7dffa8', 8, 5); R.confetti(e.x, e.y - 0.5, 14); R.burst(e.x, e.y, '🎉', 6, { up: true, v: 6, life: 0.7, size: 0.45 });
          tune([660, 880, 1100]); R.float(e.x, e.y - 1, '체크포인트!', '#1fa85a'); break;
        case 'tele': R.burst(e.x, e.y, '🌀', 4, { v: 2, life: 0.4, g: 0, size: 0.5 }); beep(900, 300, 0.2, 'sine', 0.06); break;
        case 'grav': beep(300, 900, 0.25, 'sine', 0.07); G.pv.sx = 0.8; G.pv.sy = 1.25; break;
        case 'crack': beep(240, 180, 0.08, 'square', 0.03); break;
        case 'splash': R.burst(e.x, e.y, '#9bd6ff', 8, { up: true, v: 4, life: 0.45 }); beep(500, 200, 0.15, 'sine', 0.05); break;
        case 'pong':
          R.burst(e.x, e.y, '💨', 6, { v: 4, life: 0.5, g: 0, size: 0.55 }); R.float(e.x, e.y - 0.6, '퐁!', '#ff5c8a');
          beep(520, 110, 0.22, 'triangle', 0.09); G.shake = 0.25; break;
        case 'win':
          R.confetti(e.x, e.y, 40);
          for (var q = 0; q < 5; q++) R.burst(e.x + (Math.random() - 0.5) * 4, e.y - Math.random() * 2, ['🎉', '⭐', '🎊', '✨'][q % 4], 5, { v: 8, life: 1.1, size: 0.5 });
          tune([660, 880, 990, 1320, 1760], 110); break;
      }
    }
    ev.length = 0;
    void tr;
  }

  function stepPlay() {
    var st = G.st;
    inp.l = !!keys.l || touch.l; inp.r = !!keys.r || touch.r; inp.jump = !!keys.jump || touch.jump; inp.dash = !!keys.dash || touch.dash;
    O.step(G.L, st, inp);
    G.time += O.DT;
    events();
    if (st.dashT > 0) G.ghosts.push({ x: st.x, y: st.y, a: 1 });
    else if (st.bst > 0.1 && ++ghostN % 3 === 0) G.ghosts.push({ x: st.x, y: st.y, a: 0.8 });
    if (G.ghosts.length > 14) G.ghosts.splice(0, G.ghosts.length - 14);
    // 빨리 달리면 발밑에 먼지가 퐁퐁
    if (st.onG && !st.water && Math.abs(st.vx) > 6.5 && (dustT += O.DT) > 0.14) {
      dustT = 0; R.burst(st.x + P.W / 2 - st.face * 0.2, st.gd > 0 ? st.y + P.H : st.y, '#ffffff', 1, { up: true, v: 1.2, life: 0.3, g: 2, size: 0.3, spread: 0.2 });
    }
    if (st.dead) {
      G.deaths++;
      O.respawn(G.L, st);
      G.pv.sx = 0.2; G.pv.sy = 0.2;
      R.poof(st.x + P.W / 2, st.y + P.H / 2);
    }
    if (st.won) { G.mode = 'won'; G.wonT = 0; showPlayUi(false); }
    // 꼬리 효과
    var tr = save.use.trail;
    if (tr && (Math.abs(st.vx) > 2 || Math.abs(st.vy) > 2)) {
      trailT += O.DT;
      if (trailT > 0.07) {
        trailT = 0;
        if (tr === '🌈') R.burst(st.x + P.W / 2, st.y + P.H / 2, ['#ff5c5c', '#ffb03a', '#ffe14a', '#58d66b', '#4aa8ff', '#a66bff'][Math.floor(G.time * 12) % 6], 1, { v: 0.4, life: 0.5, g: 0, size: 0.7 });
        else R.burst(st.x + P.W / 2, st.y + P.H / 2, tr, 1, { v: 0.6, life: 0.5, g: 0, size: 0.38 });
      }
    }
  }

  function finish() {
    var st = G.st, ref = G.ref, info = { time: G.time, deaths: G.deaths, stars: st.stars, nstar: G.L.stars.length, coins: st.ncoin, bonus: 0, kind: ref.kind, test: !!ref.test };
    if (ref.kind === 'story') {
      var rec = save.lv[G.id] || { stars: 0 }, fresh = st.stars & ~rec.stars, nf = (fresh & 1) + ((fresh >> 1) & 1) + ((fresh >> 2) & 1);
      info.first = !rec.done; info.bonus = (rec.done ? 0 : 10) + nf * 10;
      info.newBest = rec.time === undefined || G.time < rec.time;
      info.prev = rec.time;
      var prevTime = rec.done ? rec.time : undefined;
      rec.done = true; rec.stars |= st.stars;
      if (rec.time === undefined || G.time < rec.time) rec.time = Math.round(G.time * 100) / 100;
      if (rec.deaths === undefined || G.deaths < rec.deaths) rec.deaths = G.deaths;
      save.lv[G.id] = rec;
      save.coins += st.ncoin + info.bonus;
      info.best = rec.time; info.bestDeaths = rec.deaths; info.allStars = rec.stars;
      JC.persist();
      if (JC.goals) JC.goals.finish(info, G.id, prevTime);
    } else if (JC.editor) {
      info.completed = JC.editor.markDone(ref.course);
    }
    JC.ui.result(info);
  }

  function frame(now) {
    var dt = Math.min(0.1, (now - (frame.last || now)) / 1000);
    frame.last = now;
    G.clock += dt;
    if (G.mode === 'play') {
      acc += dt;
      var n = 0;
      while (acc >= O.DT && n < 6 && G.mode === 'play') { stepPlay(); acc -= O.DT; n++; }
      if (n === 6) acc = 0;
      if (++hudT % 6 === 0) hud();
    } else if (G.mode === 'won') {
      G.wonT += dt;
      if (G.wonT > 0.9) { G.mode = 'result'; finish(); }
    }
    R.stepFx(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (JC.editor && JC.editor.active) JC.editor.draw(ctx, W, H, G.clock);
    else if (G.L && G.mode !== 'idle') {
      var pv = G.pv, k = Math.min(1, dt * 10);
      pv.sx += (1 - pv.sx) * k; pv.sy += (1 - pv.sy) * k;
      for (var i = G.ghosts.length - 1; i >= 0; i--) { G.ghosts[i].a -= dt * 5; if (G.ghosts[i].a <= 0) G.ghosts.splice(i, 1); }
      var ts = calcTs();
      if (ts !== G.ts) { G.ts = ts; snapCam(); }
      G.look += (G.st.face * 1.6 - G.look) * Math.min(1, dt * 2.5);
      camTarget(ct);
      var ck = Math.min(1, dt * 7);
      G.cam.x += (ct.x - G.cam.x) * ck; G.cam.y += (ct.y - G.cam.y) * ck;
      var sx = 0, sy = 0;
      if (G.shake > 0) { G.shake -= dt; sx = (Math.random() - 0.5) * 0.3 * G.shake * 4; sy = (Math.random() - 0.5) * 0.3 * G.shake * 4; }
      R.draw(ctx, W, H, G.L, G.st, { x: G.cam.x + sx, y: G.cam.y + sy }, {
        ts: G.ts, time: G.clock, owned: G.owned, skin: save.use.skin, hat: save.use.hat, pv: pv, ghosts: G.ghosts, springT: G.springT, bubT: G.bubT, cpPop: G.cpPop
      });
    } else {
      // 메뉴 뒤 배경
      if (!menuL || menuL.theme !== (JC.menuTheme || 0)) { menuL = O.parse({ map: ['........', '........'], theme: JC.menuTheme || 0 }); menuSt = O.newState(menuL); }
      R.draw(ctx, W, H, menuL, menuSt, { x: -G.clock * 0.6, y: -40 }, { ts: 32, time: G.clock, owned: 0, pv: null });
    }
    requestAnimationFrame(frame);
  }

  JC.boot = function () {
    fit();
    JC.ui.home();
    requestAnimationFrame(frame);
  };
})();
