// 꼬마 카트 — 밖에서 만든 3D 모델(카트+운전자 한 덩어리)을 불러온다.
// models/<이름>.bin : uint32 꼭짓점 수, uint32 번호 수, float32[꼭짓점×8](자리·방향·무늬 좌표), uint16[번호]
// models/<이름>.jpg : 무늬 그림(1024×1024)
// 다 불러오기 전에는 원래 덩어리 그림으로 그린다.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var AI = K.AI = { mesh: {}, ready: 0, total: 0 };
  var VER = '2612111700';

  function load(name, done) {
    var buf = null, img = null, left = 2;
    function fin() { if (--left === 0) done(buf, img); }
    fetch('models/' + name + '.bin?v=' + VER).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (b) { buf = b; fin(); }).catch(function () { left = -9; });
    img = new Image(); img.onload = fin; img.onerror = function () { left = -9; }; img.src = 'models/' + name + '.jpg?v=' + VER;
  }

  // 그림 그리기가 준비된 뒤(G.init 다음) 부른다.
  AI.start = function (onOne) {
    var G = K.G, seen = {};
    K.CHARS.forEach(function (c) {
      if (!c.ai || seen[c.ai]) return; seen[c.ai] = 1; AI.total++;
      load(c.ai, function (b, img) {
        var h = new Uint32Array(b, 0, 2), nv = h[0], ni = h[1];
        var v = new Float32Array(b, 8, nv * 8), ix = new Uint16Array(b, 8 + nv * 32, ni);
        AI.mesh[c.ai] = G.tmesh(v, ix, img); AI.ready++;
        if (onOne) onOne(c.ai);
      });
    });
  };
  // 이 캐릭터를 통째 모델로 그릴 수 있으면 그 모델을 준다.
  AI.of = function (ch) { var c = K.CHARS[ch]; return c && c.ai ? AI.mesh[c.ai] || null : null; };
})();
