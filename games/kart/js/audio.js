// 꼬마 카트 — 소리. 전부 WebAudio 로 그 자리에서 만든다(엔진 소리, 효과음, 짧은 배경 가락).
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var A = K.audio = { on: true, ac: null };
  var ac = null, master, eng, engG, engF, eng2, noiseG, noiseF, noiseSrc, musT = null, musI = 0, musOn = false, musNext = 0, musSet = 0;

  A.unlock = function () {
    try {
      if (!ac) {
        ac = A.ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = A.on ? 0.9 : 0; master.connect(ac.destination);
        // 엔진: 톱니 소리 두 개 + 낮은 음만 통과
        engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500;
        engG = ac.createGain(); engG.gain.value = 0; engF.connect(engG); engG.connect(master);
        eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 60; eng.connect(engF); eng.start();
        eng2 = ac.createOscillator(); eng2.type = 'square'; eng2.frequency.value = 30; var g2 = ac.createGain(); g2.gain.value = 0.5; eng2.connect(g2); g2.connect(engF); eng2.start();
        // 바퀴 끌리는 소리·풀밭 소리: 잡음
        var buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        noiseSrc = ac.createBufferSource(); noiseSrc.buffer = buf; noiseSrc.loop = true;
        noiseF = ac.createBiquadFilter(); noiseF.type = 'bandpass'; noiseF.frequency.value = 1800; noiseF.Q.value = 1.2;
        noiseG = ac.createGain(); noiseG.gain.value = 0; noiseSrc.connect(noiseF); noiseF.connect(noiseG); noiseG.connect(master); noiseSrc.start();
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  };
  A.setOn = function (v) { A.on = v; if (master) master.gain.value = v ? 0.9 : 0; };
  // 매 화면: 빠르기에 맞춰 엔진 소리를 바꾼다. k 가 없으면 끈다.
  A.engine = function (k, vmax) {
    if (!ac || ac.state !== 'running') return;
    var t = ac.currentTime;
    if (!k) { engG.gain.setTargetAtTime(0, t, 0.05); noiseG.gain.setTargetAtTime(0, t, 0.05); return; }
    var f = k.sp / vmax, fr = 55 + 120 * f + (k.boost > 0 ? 45 : 0) + (k.air ? 18 : 0);
    eng.frequency.setTargetAtTime(fr, t, 0.05); eng2.frequency.setTargetAtTime(fr * 0.5, t, 0.05);
    engF.frequency.setTargetAtTime(350 + 900 * f, t, 0.05);
    engG.gain.setTargetAtTime(0.05 + 0.05 * f, t, 0.05);
    var n = 0, nf = 1800;
    if (k.drift && !k.air) { n = 0.07; nf = 2300 + k.dstage * 500; } else if (k.off && k.sp > 5 && !k.air) { n = 0.06; nf = 500; } else if (k.spin > 0) { n = 0.08; nf = 1500; }
    noiseG.gain.setTargetAtTime(n, t, 0.04); noiseF.frequency.setTargetAtTime(nf, t, 0.05);
  };
  function tone(f, dur, type, vol, slide, delay) {
    if (!ac || ac.state !== 'running' || !A.on) return;
    var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(dur, freq, vol, delay) {
    if (!ac || ac.state !== 'running' || !A.on) return;
    var t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseSrc.buffer; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.4, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  var SFX = {
    count: function () { tone(440, 0.18, 'square', 0.12); },
    go: function () { tone(880, 0.5, 'square', 0.14); tone(1320, 0.5, 'triangle', 0.08); },
    boost: function () { hiss(0.5, 2500, 0.2); tone(300, 0.35, 'sawtooth', 0.07, 900); },
    rocket: function () { hiss(0.8, 3000, 0.25); tone(200, 0.6, 'sawtooth', 0.09, 1200); },
    dstage: function (s) { tone(s === 2 ? 1100 : 800, 0.12, 'triangle', 0.12); },
    hit: function () { tone(500, 0.5, 'sawtooth', 0.14, 90); hiss(0.3, 900, 0.18); },
    bump: function () { tone(140, 0.12, 'square', 0.12, 70); },
    land: function () { tone(110, 0.14, 'sine', 0.2, 50); },
    jump: function () { tone(330, 0.25, 'triangle', 0.1, 660); },
    box: function () { tone(660, 0.07, 'square', 0.08); tone(990, 0.09, 'square', 0.08, 0, 0.07); },
    tick: function () { tone(1200, 0.03, 'square', 0.05); },
    got: function () { tone(784, 0.1, 'triangle', 0.12); tone(1047, 0.1, 'triangle', 0.12, 0, 0.1); tone(1319, 0.16, 'triangle', 0.12, 0, 0.2); },
    use: function () { tone(520, 0.15, 'square', 0.09, 1040); },
    pop: function () { tone(900, 0.1, 'sine', 0.15, 200); },
    fall: function () { tone(700, 0.8, 'sine', 0.12, 80); },
    lap: function () { tone(660, 0.12, 'square', 0.1); tone(880, 0.2, 'square', 0.1, 0, 0.13); },
    final: function () { [660, 880, 660, 880, 1100].forEach(function (f, i) { tone(f, 0.12, 'square', 0.11, 0, i * 0.12); }); },
    warn: function () { tone(1000, 0.08, 'square', 0.1); tone(1000, 0.08, 'square', 0.1, 0, 0.14); },
    finish: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, 0, i * 0.15); }); },
    trophy: function () { [523, 523, 523, 659, 784, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.14, 0, i * 0.16); }); },
    click: function () { tone(700, 0.05, 'square', 0.06); },
    slowed: function () { tone(300, 0.5, 'sine', 0.12, 120); },
    wrong: function () { tone(220, 0.2, 'square', 0.1); tone(220, 0.2, 'square', 0.1, 0, 0.3); }
  };
  A.sfx = function (n, a) { if (SFX[n]) try { SFX[n](a); } catch (e) {} };

  // 배경 음악: 전부 이 게임을 위해 새로 지은 가락. 녹음 파일 없이 그 자리에서 소리를 만든다.
  // lead = 반 박자마다 한 음(으뜸음에서 몇 반음 위, -1 은 쉼). ch = 네 마디 화음(밑음, 장조 0 / 단조 1).
  var TUNES = [
    { bpm: 138, root: 262, lead: [0, -1, 4, 7, 9, 7, 4, -1, 5, -1, 9, 12, 9, 5, 9, -1, 7, -1, 11, 14, 11, 7, 11, -1, 12, 11, 9, 7, 4, 2, 0, -1], ch: [[0, 0], [5, 0], [7, 0], [0, 0]] },
    { bpm: 146, root: 220, lead: [0, 3, 7, -1, 7, 8, 7, 3, 5, 8, 12, -1, 12, 10, 8, 5, 3, 7, 10, -1, 10, 12, 10, 7, 8, 7, 5, 3, 2, 3, 0, -1], ch: [[0, 1], [8, 0], [3, 0], [7, 0]] },
    { bpm: 154, root: 294, lead: [7, 7, -1, 4, 7, 9, -1, 7, 5, 5, -1, 2, 5, 9, -1, 5, 4, 4, -1, 0, 4, 7, 12, -1, 11, 9, 7, 5, 4, 2, 0, -1], ch: [[0, 0], [5, 0], [9, 1], [7, 0]] },
    { bpm: 132, root: 196, lead: [12, -1, 7, -1, 9, 7, 4, -1, 5, 7, 9, -1, 12, -1, 9, -1, 14, -1, 11, -1, 12, 11, 7, -1, 9, 11, 12, 14, 16, 14, 12, -1], ch: [[0, 0], [9, 1], [5, 0], [7, 0]] }
  ];
  var musRate = 1, musG = null;
  A.tempo = function (m) { musRate = m || 1; };
  function mtone(f, dur, type, vol, d) {
    var t0 = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(musG); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function mdrum(kind, d) {
    var t0 = ac.currentTime + d;
    if (kind === 0) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + 0.12); g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16); o.connect(g); g.connect(musG); o.start(t0); o.stop(t0 + 0.2); return; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain(), len = kind === 1 ? 0.13 : 0.035;
    s.buffer = noiseSrc.buffer; f.type = kind === 1 ? 'bandpass' : 'highpass'; f.frequency.value = kind === 1 ? 1900 : 7000;
    g2.gain.setValueAtTime(kind === 1 ? 0.22 : 0.07, t0); g2.gain.exponentialRampToValueAtTime(0.001, t0 + len);
    s.connect(f); f.connect(g2); g2.connect(musG); s.start(t0, Math.random() * 0.5); s.stop(t0 + len + 0.02);
  }
  A.music = function (set) {
    A.stopMusic(); if (set < 0) set = 0; musSet = set % TUNES.length; musI = 0; musOn = true; musRate = 1;
    musT = setInterval(function () {
      if (!ac || ac.state !== 'running' || !musOn || !A.on) return;
      if (!musG) { musG = ac.createGain(); musG.gain.value = 0.3; musG.connect(master); }
      var tu = TUNES[musSet], step = 60 / (tu.bpm * musRate) / 2, st = Math.pow(2, 1 / 12);
      if (musNext < ac.currentTime) musNext = ac.currentTime + 0.05;
      while (musNext < ac.currentTime + 0.25) {
        var i = musI % 32, bar = musI % 64 >= 32, n = tu.lead[i], c = tu.ch[i >> 3], d = musNext - ac.currentTime;
        var third = c[1] ? 3 : 4, tones = [c[0], c[0] + third, c[0] + 7, c[0] + 12];
        if (n >= 0) { mtone(tu.root * Math.pow(st, n + (bar && i >= 24 ? 0 : 0)) * (bar ? 2 : 1) / (bar ? 2 : 1), step * 0.95, 'square', 0.085, d); mtone(tu.root * 2 * Math.pow(st, n), step * 0.6, 'triangle', bar ? 0.06 : 0.03, d); }
        mtone(tu.root * Math.pow(st, tones[(i + (bar ? 1 : 0)) % 4]) / 2 * 2, step * 0.5, 'triangle', 0.05, d);
        if (i % 4 === 0 || i % 8 === 6) mtone(tu.root / 2 * Math.pow(st, c[0]) / (c[0] > 6 ? 2 : 1), step * 1.6, 'triangle', 0.22, d);
        if (i % 4 === 0) mdrum(0, d); if (i % 8 === 4) mdrum(1, d); if (i % 2 === 1 || musRate > 1) mdrum(2, d);
        musI++; musNext += step;
      }
    }, 80);
  };
  A.stopMusic = function () { musOn = false; if (musT) { clearInterval(musT); musT = null; } };
})();
