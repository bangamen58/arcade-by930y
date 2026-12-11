// 미니 오락실 — 잔잔한 배경 음악.
// 전부 이 오락실을 위해 새로 지은 가락이고, 녹음 파일 없이 그 자리에서 소리를 만든다(저작권 걱정 없음).
// 첫 터치 뒤부터 난다. 첫 화면의 「🎵 음악」 단추로 켜고 끈다. 게임 안에서 소리를 끄면 음악도 같이 꺼진다.
// 꼬마 카트는 제 음악이 따로 있어서 여기서는 틀지 않는다.
(function () {
  'use strict';
  var KEY = 'mini-arcade:music';
  var m = location.pathname.match(/\/games\/([^\/]+)\//), id = m ? m[1] : 'home';
  if (id === 'kart') return;

  // lead: 반 박자마다 한 음(으뜸음에서 몇 반음 위, -1 은 쉼). ch: 네 마디 화음 [밑음, 0 장조 / 1 단조].
  // dr: 북 0 없음 · 1 가볍게 · 2 신나게. w: 가락 소리 모양.
  var T = {
    home:   { bpm: 108, root: 262, w: 'triangle', dr: 1, lead: [4, -1, 7, -1, 9, 7, 4, -1, 5, -1, 9, -1, 12, 9, 5, -1, 7, -1, 11, -1, 14, 11, 7, -1, 12, -1, 7, 4, 0, -1, -1, -1], ch: [[0, 0], [5, 0], [7, 0], [0, 0]] },
    calm:   { bpm: 84, root: 220, w: 'sine', dr: 0, lead: [7, -1, -1, 12, -1, -1, 10, -1, 8, -1, -1, 12, -1, 15, -1, -1, 10, -1, -1, 7, -1, 3, 5, -1, 7, -1, -1, 5, -1, 3, -1, -1], ch: [[0, 1], [8, 0], [3, 0], [10, 0]] },
    soft:   { bpm: 92, root: 247, w: 'triangle', dr: 0, lead: [0, -1, 4, -1, 7, -1, 11, -1, 9, -1, 7, -1, 4, -1, -1, -1, 5, -1, 9, -1, 12, -1, 9, -1, 7, -1, 4, -1, 2, -1, -1, -1], ch: [[0, 0], [9, 1], [5, 0], [7, 0]] },
    play:   { bpm: 120, root: 294, w: 'square', dr: 1, lead: [0, 4, 7, -1, 7, -1, 4, -1, 5, 9, 12, -1, 12, -1, 9, -1, 7, 11, 14, -1, 14, 12, 11, -1, 12, -1, 7, -1, 4, 2, 0, -1], ch: [[0, 0], [5, 0], [7, 0], [0, 0]] },
    bounce: { bpm: 132, root: 330, w: 'square', dr: 2, lead: [0, -1, 0, 7, -1, 7, 4, -1, 2, -1, 2, 9, -1, 9, 5, -1, 4, -1, 4, 11, -1, 11, 7, -1, 9, 7, 5, 4, 2, -1, 0, -1], ch: [[0, 0], [2, 1], [4, 1], [7, 0]] },
    action: { bpm: 144, root: 196, w: 'square', dr: 2, lead: [0, -1, 3, 7, -1, 7, 10, -1, 8, -1, 7, 3, -1, 3, 5, -1, 7, -1, 10, 12, -1, 12, 15, -1, 14, 12, 10, 7, 8, 7, 3, -1], ch: [[0, 1], [8, 0], [3, 0], [7, 0]] },
    march:  { bpm: 104, root: 233, w: 'triangle', dr: 1, lead: [0, -1, 0, 4, 7, -1, 7, -1, 9, -1, 7, -1, 4, -1, -1, -1, 5, -1, 5, 9, 12, -1, 12, -1, 11, -1, 9, -1, 7, -1, -1, -1], ch: [[0, 0], [0, 0], [5, 0], [7, 0]] },
    wander: { bpm: 96, root: 174, w: 'sine', dr: 0, lead: [12, -1, -1, 7, -1, 9, -1, -1, 4, -1, -1, 7, -1, -1, 5, -1, 9, -1, -1, 12, -1, 14, -1, -1, 16, -1, 14, -1, 12, -1, -1, -1], ch: [[0, 0], [9, 1], [5, 0], [0, 0]] },
    night:  { bpm: 138, root: 185, w: 'sawtooth', dr: 2, lead: [0, 0, -1, 7, -1, 5, 3, -1, 0, 0, -1, 10, -1, 8, 7, -1, 3, 3, -1, 10, -1, 8, 7, -1, 5, 7, 8, 10, 12, -1, 7, -1], ch: [[0, 1], [5, 1], [8, 0], [7, 0]] }
  };
  var MAP = { home: 'home', bubble: 'play', balloon: 'play', peek: 'bounce', jump: 'bounce', merge: 'soft', match: 'soft', memory: 'calm', slide: 'calm', follow: 'calm',
    '2048': 'soft', breakout: 'play', runner: 'bounce', snake: 'play', arena: 'action', blocks: 'wander', obby: 'bounce', village: 'march', swarm: 'night', slope: 'bounce' };
  var tu = T[MAP[id] || 'soft'];

  // 게임마다 소리 끄는 자리가 달라서, 그 값을 그때그때 읽는다.
  function gameMuted() {
    try {
      if (id === 'arena') return !!(window.Arena && Arena.save && Arena.save.sound === false);
      if (id === 'village') return !!(window.V && V.S && !V.S.snd);
      if (id === 'swarm') return !!(window.SW && SW.Save && SW.Save.data && SW.Save.data.opt && !SW.Save.data.opt.snd);
      if (id === 'obby') return !!(window.JC && JC.save && JC.save.mute);
      if (id === 'slope') return !!(window.SL && SL.save && SL.save.mute);
    } catch (e) {}
    return false;
  }
  function wanted() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }

  var ac = null, out = null, timer = null, next = 0, step = 0, vol = 0;
  function tone(f, dur, type, v, d) {
    var t0 = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  var noise = null;
  function drum(kind, d) {
    var t0 = ac.currentTime + d;
    if (kind === 0) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + 0.11); g.gain.setValueAtTime(0.4, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.18); return; }
    if (!noise) { noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); var a = noise.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain(), len = kind === 1 ? 0.11 : 0.03;
    s.buffer = noise; f.type = kind === 1 ? 'bandpass' : 'highpass'; f.frequency.value = kind === 1 ? 1800 : 7000;
    g2.gain.setValueAtTime(kind === 1 ? 0.16 : 0.05, t0); g2.gain.exponentialRampToValueAtTime(0.001, t0 + len);
    s.connect(f); f.connect(g2); g2.connect(out); s.start(t0); s.stop(t0 + len + 0.02);
  }
  function tick() {
    if (!ac || ac.state !== 'running') return;
    var on = wanted() && !gameMuted() && !document.hidden, t = ac.currentTime;
    var target = on ? 0.2 : 0;
    if (target !== vol) { vol = target; out.gain.setTargetAtTime(vol, t, 0.25); }
    if (!on) { next = 0; return; }
    var len = 60 / tu.bpm / 2, st = Math.pow(2, 1 / 12), soft = tu.dr === 0;
    if (next < t) next = t + 0.06;
    while (next < t + 0.3) {
      var i = step % 32, second = step % 64 >= 32, n = tu.lead[i], c = tu.ch[i >> 3], d = next - t, third = c[1] ? 3 : 4;
      var tones = [c[0], c[0] + third, c[0] + 7, c[0] + 12];
      if (n >= 0) { tone(tu.root * Math.pow(st, n), len * (soft ? 2.6 : 1.1), tu.w, tu.w === 'sine' ? 0.2 : tu.w === 'triangle' ? 0.17 : 0.07, d); if (second) tone(tu.root * 2 * Math.pow(st, n), len * 0.8, 'triangle', 0.045, d); }
      if (soft ? i % 2 === 0 : true) tone(tu.root / 2 * Math.pow(st, tones[(soft ? i >> 1 : i) % 4]), len * (soft ? 2.2 : 0.6), 'triangle', soft ? 0.09 : 0.06, d);
      if (i % 8 === 0 || (!soft && i % 8 === 6)) tone(tu.root / 4 * Math.pow(st, c[0] > 6 ? c[0] - 12 : c[0]) * 2, len * (soft ? 7 : 1.8), soft ? 'sine' : 'triangle', 0.2, d);
      if (tu.dr) { if (i % 8 === 0 || (tu.dr === 2 && i % 8 === 5)) drum(0, d); if (i % 8 === 4) drum(1, d); if (tu.dr === 2 ? i % 2 === 1 : i % 4 === 2) drum(2, d); }
      step++; next += len;
    }
  }
  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
        timer = setInterval(tick, 90);
      }
      if (ac.state === 'suspended' && !document.hidden) ac.resume();
    } catch (e) {}
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(function (n) { window.addEventListener(n, unlock, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!ac) return; try { if (document.hidden) ac.suspend(); else ac.resume(); } catch (e) {} });

  window.ArcadeMusic = { on: wanted, set: function (v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} if (v) unlock(); } };

  // 첫 화면: 켜고 끄는 단추
  if (id === 'home') document.addEventListener('DOMContentLoaded', function () {
    var nav = document.getElementById('top'); if (!nav) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'mus';
    function lab() { b.textContent = wanted() ? '🎵 음악 켬' : '🔇 음악 끔'; }
    b.addEventListener('click', function () { window.ArcadeMusic.set(!wanted()); lab(); });
    lab(); nav.appendChild(b); nav.hidden = false;
  });
})();
