// 꼬마 카트 — 꾸미기(차고에서 사는 것): 카트 색칠, 모자, 깃발. 기본 모습은 그대로 두고 따로 덧그린다.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var MB = K.MB, sh = K.shade;
  // pr = 값(코인). 0 이면 살 수 없고 상으로만 받는다.
  K.COS = {
    paint: [
      { id: 'sky', name: '하늘색', col: '#4cb8f4', pr: 60 },
      { id: 'berry', name: '딸기색', col: '#ff6fa8', pr: 60 },
      { id: 'mint', name: '민트색', col: '#3ed8a4', pr: 60 },
      { id: 'lemon', name: '레몬색', col: '#ffd93a', pr: 80 },
      { id: 'grape', name: '포도색', col: '#9466f4', pr: 80 },
      { id: 'choco', name: '초코색', col: '#8a5634', pr: 100 },
      { id: 'snow', name: '눈송이색', col: '#f2f5ff', pr: 100 },
      { id: 'night', name: '밤하늘색', col: '#2c3a78', pr: 120 },
      { id: 'gold', name: '반짝 금색', col: '#f0b82c', pr: 200 }
    ],
    hat: [
      { id: 'sprout', name: '새싹', em: '🌱', pr: 60 },
      { id: 'party', name: '꼬깔모자', em: '🎉', pr: 80 },
      { id: 'ribbon', name: '리본', em: '🎀', pr: 80 },
      { id: 'flower', name: '꽃핀', em: '🌸', pr: 100 },
      { id: 'cap', name: '야구모자', em: '🧢', pr: 120 },
      { id: 'straw', name: '밀짚모자', em: '👒', pr: 150 },
      { id: 'wizard', name: '별 모자', em: '⭐', pr: 250 },
      { id: 'crown', name: '챔피언 왕관', em: '👑', pr: 0, how: '도전 여행을 끝까지 하면 받아요' }
    ],
    flag: [
      { id: 'red', name: '빨강 깃발', em: '🚩', pr: 50 },
      { id: 'heart', name: '하트 깃발', em: '💗', pr: 90 },
      { id: 'star', name: '별 깃발', em: '🌟', pr: 90 },
      { id: 'check', name: '체크 깃발', em: '🏁', pr: 120 },
      { id: 'rainbow', name: '무지개 깃발', em: '🌈', pr: 150 }
    ]
  };
  K.cosById = function (kind, id) { var L = K.COS[kind]; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; };

  // 모자가 놓일 머리 꼭대기(캐릭터마다 머리 크기가 조금 다르다)
  var TOP = { frog: 1.84, alien: 1.93, robot: 1.88, chick: 1.92 };
  // 모자 하나. 캐릭터 그림과 같은 자리(카트 기준)로 만든다. kind 가 없으면 0 높이에 만든다.
  K.buildHat = function (id, kind) {
    var m = new MB(), y = kind ? (TOP[kind] || 1.9) : 0, z = -0.14;
    m.at(0, y, z, 0, 1, -0.12, 0);
    if (id === 'sprout') {
      m.cyl(0, 0, 0, 0.03, 0.025, 0.2, '#5aa83a', 6);
      m.at(0, y, z, 0, 1, -0.12, 0); m.ball(-0.1, 0.22, 0, 0.12, 0.05, 0.07, '#7ad04a', 10); m.ball(0.1, 0.24, 0, 0.12, 0.05, 0.07, '#62c03a', 10);
    } else if (id === 'party') {
      m.cyl(0, 0, 0, 0.2, 0.1, 0.22, '#ff5fa2', 14); m.cyl(0, 0.22, 0, 0.1, 0.0, 0.22, '#4cc0ff', 14);
      m.ball(0, 0.45, 0, 0.065, 0.065, 0.065, '#ffd23f', 10); m.cyl(0, 0.1, 0, 0.17, 0.165, 0.04, '#ffd23f', 14);
    } else if (id === 'ribbon') {
      m.at(0.2, y - 0.04, z, 0.3, 1, -0.1, -0.35);
      m.ball(-0.1, 0, 0, 0.11, 0.08, 0.05, '#ff4a6a', 12); m.ball(0.1, 0, 0, 0.11, 0.08, 0.05, '#ff4a6a', 12); m.ball(0, 0, 0.01, 0.05, 0.05, 0.05, '#ff8aa0', 10);
    } else if (id === 'flower') {
      m.at(-0.2, y - 0.04, z + 0.05, -0.3, 1, -0.2, 0.35);
      for (var i = 0; i < 5; i++) { var a = i * 1.2566; m.ball(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0, 0.06, 0.06, 0.03, '#ffb0d0', 8); }
      m.ball(0, 0, 0.02, 0.045, 0.045, 0.03, '#ffd23f', 8);
    } else if (id === 'cap') {
      m.ball(0, 0, 0, 0.3, 0.17, 0.3, '#3a7af0', 16); m.box(0, 0.0, 0.32, 0.34, 0.03, 0.24, '#2a5ac8');
      m.ball(0, 0.17, 0, 0.04, 0.03, 0.04, '#ffffff', 8); m.ball(0, 0.08, 0.29, 0.07, 0.06, 0.02, '#ffffff', 10);
    } else if (id === 'straw') {
      m.cyl(0, 0, 0, 0.44, 0.44, 0.03, '#f2d27a', 20); m.cyl(0, 0.02, 0, 0.24, 0.21, 0.2, '#f6dc8a', 16, 'y', '#ecca6a');
      m.cyl(0, 0.03, 0, 0.245, 0.24, 0.06, '#ff5a4a', 16);
    } else if (id === 'wizard') {
      m.cyl(0, 0, 0, 0.4, 0.4, 0.03, '#5a3cd0', 18); m.cyl(0, 0.02, 0, 0.22, 0.12, 0.28, '#6a4ce0', 14);
      m.at(0, y + 0.3, z, 0, 1, -0.5, 0); m.cyl(0, 0, 0, 0.12, 0.0, 0.24, '#6a4ce0', 12); m.at(0, y, z, 0, 1, -0.12, 0);
      m.unlit = true; m.ball(0.1, 0.14, 0.18, 0.05, 0.05, 0.02, '#ffe04a', 6); m.ball(-0.12, 0.2, 0.14, 0.04, 0.04, 0.02, '#ffe04a', 6); m.ball(0.02, 0.3, 0.12, 0.035, 0.035, 0.02, '#ffffff', 6); m.unlit = false;
    } else if (id === 'crown') {
      m.cyl(0, 0, 0, 0.22, 0.24, 0.13, '#ffc21a', 16, 'y', '#e8a010');
      for (var j = 0; j < 5; j++) { var b = j * 1.2566 + 1.5708; m.cyl(Math.cos(b) * 0.2, 0.12, Math.sin(b) * 0.2, 0.06, 0.0, 0.13, '#ffc21a', 6); m.ball(Math.cos(b) * 0.2, 0.26, Math.sin(b) * 0.2, 0.03, 0.03, 0.03, '#fff2a0', 6); }
      m.unlit = true; m.ball(0, 0.07, 0.23, 0.045, 0.045, 0.02, '#ff3a6a', 8); m.ball(0.17, 0.07, 0.15, 0.035, 0.035, 0.02, '#3ab8ff', 8); m.ball(-0.17, 0.07, 0.15, 0.035, 0.035, 0.02, '#3ae07a', 8); m.unlit = false;
    }
    m.at();
    return m;
  };
  // 깃발: 운전석 오른쪽 뒤에 막대를 세우고 뒤로 휘날린다(카트 기준, 앞 = +z).
  K.buildFlag = function (id) {
    var m = new MB(), x = 0.46, z0 = -0.88, y0 = 1.42, H = 0.4, L = 0.56, W = 0.02;
    m.cyl(x, 0.55, z0, 0.025, 0.025, 1.36, '#c8ccd6', 6); m.ball(x, 1.93, z0, 0.05, 0.05, 0.05, '#ffd23f', 8);
    function cell(zc, yc, dz, dy, col) { m.box(x, yc, zc, W, dy, dz, col); }
    var zc = z0 - L / 2 - 0.02, yc = y0 + H / 2;
    if (id === 'red') { cell(zc, yc, L, H, '#ff3b30'); }
    else if (id === 'heart') {
      cell(zc, yc, L, H, '#ffffff');
      [-1, 1].forEach(function (q) { m.ball(x + q * 0.015, yc + 0.05, zc - 0.06, 0.006, 0.08, 0.08, '#ff4a8a', 8); m.ball(x + q * 0.015, yc + 0.05, zc + 0.06, 0.006, 0.08, 0.08, '#ff4a8a', 8);
        m.tri([x + q * 0.016, yc + 0.03, zc - 0.14], [x + q * 0.016, yc + 0.03, zc + 0.14], [x + q * 0.016, yc - 0.13, zc], '#ff4a8a'); });
    } else if (id === 'star') {
      cell(zc, yc, L, H, '#3a5ae0');
      [-1, 1].forEach(function (q) { for (var i = 0; i < 5; i++) { var a = i * 1.2566 + 1.5708, b = a + 0.6283, c = a - 0.6283;
        m.tri([x + q * 0.016, yc, zc], [x + q * 0.016, yc + Math.sin(a) * 0.13, zc + Math.cos(a) * 0.13], [x + q * 0.016, yc + Math.sin(b) * 0.05, zc + Math.cos(b) * 0.05], '#ffe04a');
        m.tri([x + q * 0.016, yc, zc], [x + q * 0.016, yc + Math.sin(c) * 0.05, zc + Math.cos(c) * 0.05], [x + q * 0.016, yc + Math.sin(a) * 0.13, zc + Math.cos(a) * 0.13], '#ffe04a'); } });
    } else if (id === 'check') {
      for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) cell(z0 - 0.02 - L / 8 - c * L / 4, y0 + H / 6 + r * H / 3, L / 4, H / 3, (r + c) & 1 ? '#22222a' : '#ffffff');
    } else {
      var RB = ['#ff4a4a', '#ff9a2a', '#ffe04a', '#4cd060', '#3a9af0', '#8a5ae0'];
      for (var s = 0; s < 6; s++) cell(zc, y0 + H - H / 12 - s * H / 6, L, H / 6, RB[s]);
    }
    return m;
  };
})();
