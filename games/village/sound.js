// 꼬마 왕국 — 짧은 효과음(WebAudio). 첫 터치 뒤부터 소리가 난다. 끄는 단추는 설정 창에.
(function () {
  var V = window.V, ac = null, last = {};
  // [시작 음, 끝 음, 길이, 파형, 크기]
  var DEF = {
    tap: [520, 620, 0.06, 'triangle', 0.06], pop: [700, 1100, 0.09, 'sine', 0.08], coin: [880, 1320, 0.1, 'triangle', 0.07],
    build: [220, 330, 0.16, 'square', 0.05], done: [660, 990, 0.2, 'triangle', 0.09], no: [200, 150, 0.14, 'sawtooth', 0.05],
    drop: [300, 480, 0.08, 'triangle', 0.06], hit: [260, 180, 0.05, 'square', 0.03], thump: [120, 60, 0.16, 'sine', 0.12],
    crumble: [140, 50, 0.4, 'sawtooth', 0.09], wall: [200, 90, 0.14, 'square', 0.05], pong: [900, 1500, 0.1, 'sine', 0.06],
    boing: [300, 900, 0.22, 'sine', 0.08], fuse: [1200, 1400, 0.1, 'square', 0.03], boom: [160, 40, 0.35, 'sawtooth', 0.12],
    splat: [240, 90, 0.18, 'triangle', 0.08], water: [600, 300, 0.12, 'sine', 0.04], heal: [700, 1000, 0.15, 'sine', 0.05],
    bolt: [1400, 200, 0.2, 'sawtooth', 0.09], spark: [1000, 1800, 0.12, 'triangle', 0.05], orb: [800, 400, 0.1, 'sine', 0.05],
    fire: [180, 80, 0.2, 'square', 0.07], throw: [400, 300, 0.05, 'triangle', 0.03], whoosh: [500, 1200, 0.15, 'sawtooth', 0.03], shoot: [600, 500, 0.04, 'triangle', 0.03],
    star: [880, 1760, 0.25, 'triangle', 0.1], lose: [300, 150, 0.4, 'triangle', 0.08]
  };
  V.Sfx = {
    unlock: function () {
      try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {}
    },
    play: function (n) {
      if (!ac || ac.state !== 'running' || !V.S || !V.S.snd) return;
      var d = DEF[n], t = ac.currentTime; if (!d) return;
      if (last[n] && t - last[n] < 0.07) return;
      last[n] = t;
      try {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = d[3]; o.frequency.setValueAtTime(d[0], t); o.frequency.exponentialRampToValueAtTime(Math.max(30, d[1]), t + d[2]);
        g.gain.setValueAtTime(d[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + d[2]);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d[2] + 0.02);
      } catch (e) {}
    },
    tune: function (list, gap) { list.forEach(function (n, i) { setTimeout(function () { V.Sfx.play(n); }, i * (gap || 120)); }); }
  };
})();
