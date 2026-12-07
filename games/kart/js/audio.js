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
    var f = k.sp / vmax, fr = 55 + 95 * f + (k.boost > 0 ? 25 : 0) + (k.air ? 18 : 0);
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

  // 배경 가락: 코스 묶음마다 다른 짧은 가락을 되풀이한다.
  var TUNES = [
    { bpm: 132, lead: [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, -1], bass: [0, 0, 5, 5, 7, 7, 0, 0], root: 262 },
    { bpm: 140, lead: [7, -1, 7, 9, 10, 9, 7, 5, 3, -1, 3, 5, 7, 5, 3, 2], bass: [0, 0, 8, 8, 3, 3, 10, 10], root: 220 },
    { bpm: 150, lead: [0, 3, 7, 10, 12, 10, 7, 3, 5, 8, 12, 15, 14, 12, 10, 7], bass: [0, 0, 5, 5, 3, 3, 7, 7], root: 247 }
  ];
  A.music = function (set) {
    A.stopMusic(); if (set < 0) return; musSet = set % TUNES.length; musI = 0; musOn = true;
    musT = setInterval(function () {
      if (!ac || ac.state !== 'running' || !musOn) return;
      var tu = TUNES[musSet], step = 60 / tu.bpm / 2;
      if (musNext < ac.currentTime) musNext = ac.currentTime + 0.05;
      while (musNext < ac.currentTime + 0.25) {
        var n = tu.lead[musI % 16], b = tu.bass[(musI >> 1) % 8], d = musNext - ac.currentTime;
        if (n >= 0) tone(tu.root * Math.pow(2, n / 12), step * 0.9, 'square', 0.028, 0, d);
        if (musI % 2 === 0) tone(tu.root / 2 * Math.pow(2, b / 12), step * 1.7, 'triangle', 0.06, 0, d);
        if (musI % 4 === 2) hiss(0.05, 6000, 0.03, d);
        musI++; musNext += step;
      }
    }, 80);
  };
  A.stopMusic = function () { musOn = false; if (musT) { clearInterval(musT); musT = null; } };
})();
