// 꼬마 카트 — 조작. 화면 왼쪽·오른쪽을 누르면 핸들, 아래 모서리 단추는 그쪽으로 드리프트, 아이템 단추.
// 컴퓨터: ←→ 또는 A·D 핸들, 스페이스 드리프트, Shift 또는 X 아이템, P/Esc 잠깐 멈춤.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var I = K.input = { steer: 0, drift: false, pressed: false, onPause: null };
  var keys = {}, touches = {}, dl = false, dr = false, itemQ = false, zone = null;

  function any() { I.pressed = true; if (K.audio) K.audio.unlock(); }
  window.addEventListener('keydown', function (e) {
    var c = e.code;
    if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'Space') e.preventDefault();
    if (e.repeat) return;
    keys[c] = true;
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyX') itemQ = true;
    if ((c === 'KeyP' || c === 'Escape') && I.onPause) I.onPause();
    if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'KeyA' || c === 'KeyD' || c === 'Space' || c === 'ArrowUp') any();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; touches = {}; dl = dr = false; });

  I.bind = function (z, bl, br, bi) {
    zone = z;
    function side(e) { return e.clientX < window.innerWidth / 2 ? 1 : -1; }
    z.addEventListener('pointerdown', function (e) { e.preventDefault(); touches[e.pointerId] = side(e); any(); try { z.setPointerCapture(e.pointerId); } catch (x) {} });
    z.addEventListener('pointermove', function (e) { if (touches[e.pointerId] !== undefined) touches[e.pointerId] = side(e); });
    function up(e) { delete touches[e.pointerId]; }
    z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('lostpointercapture', up);
    function hold(b, set) {
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); set(true); b.classList.add('on'); any(); try { b.setPointerCapture(e.pointerId); } catch (x) {} });
      function off(e) { set(false); b.classList.remove('on'); }
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    hold(bl, function (v) { dl = v; }); hold(br, function (v) { dr = v; });
    bi.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); itemQ = true; any(); });
    z.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };
  I.reset = function () { keys = {}; touches = {}; dl = dr = false; itemQ = false; I.pressed = false; };
  // 지금 조작 상태를 읽는다.
  I.read = function () {
    var s = 0, id;
    if (keys.ArrowLeft || keys.KeyA) s += 1;
    if (keys.ArrowRight || keys.KeyD) s -= 1;
    for (id in touches) s += touches[id];
    if (dl) s += 1; if (dr) s -= 1;
    I.steer = s > 1 ? 1 : s < -1 ? -1 : s;
    I.drift = !!keys.Space || dl || dr;
    return I;
  };
  I.takeItem = function () { var v = itemQ; itemQ = false; return v; };
  I.takePress = function () { var v = I.pressed; I.pressed = false; return v; };
})();
