// 별빛 용사 — 조작. 화면 아무 데나 누르고 끌면 그쪽으로 가는 떠다니는 조이스틱. 컴퓨터는 WASD·방향키.
(function () {
  const SW = globalThis.SW, W = SW.W;
  const RAD = 46;
  const I = (SW.Input = { joy: { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 }, enabled: false });
  let keys = {};

  I.enable = function (on) { I.enabled = on; I.joy.on = false; if (!on) keys = {}; };
  I.attach = function (cv) {
    cv.addEventListener('pointerdown', function (e) {
      if (!I.enabled) return;
      e.preventDefault();
      SW.Snd.unlock();
      if (I.joy.on) return;
      const j = I.joy;
      j.on = true; j.id = e.pointerId; j.ox = j.x = e.clientX; j.oy = j.y = e.clientY;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      const j = I.joy;
      if (!j.on || j.id !== e.pointerId) return;
      j.x = e.clientX; j.y = e.clientY;
      const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy);
      // 멀리 끌면 조이스틱 가운데가 따라온다.
      if (d > RAD) { j.ox = j.x - dx / d * RAD; j.oy = j.y - dy / d * RAD; }
    });
    function up(e) { if (I.joy.on && I.joy.id === e.pointerId) I.joy.on = false; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', function (e) {
      const c = e.code;
      if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) SW.Game.togglePause(); return; }
      if (!I.enabled) return;
      if (c === 'Space' || c.indexOf('Arrow') === 0) e.preventDefault();
      keys[c] = true;
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () { keys = {}; I.joy.on = false; });
  };
  // 이번 화면의 조작을 세계에 넣는다.
  I.read = function () {
    let x = 0, y = 0;
    if (keys.KeyA || keys.ArrowLeft) x -= 1;
    if (keys.KeyD || keys.ArrowRight) x += 1;
    if (keys.KeyW || keys.ArrowUp) y -= 1;
    if (keys.KeyS || keys.ArrowDown) y += 1;
    const j = I.joy;
    if (j.on) {
      const dx = (j.x - j.ox) / RAD, dy = (j.y - j.oy) / RAD, l = Math.hypot(dx, dy);
      if (l > 0.16) { const k = Math.min(1, l * 1.25) / l; x = dx * k; y = dy * k; }
    }
    W.inX = x; W.inY = y;
  };
})();
