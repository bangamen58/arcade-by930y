// 동물 대전 — 조작. 폰: 왼쪽 이동 막대, 오른쪽 끌었다 놓아 쏘기(톡 누르면 자동 조준), 필살기 단추.
// PC: WASD·방향키 이동, 마우스로 겨누고 눌러 쏘기, 스페이스 필살기.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  var STICK = 48, DRAG = 14;
  var I = (A.Input = {
    touch: !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches),
    move: null, aim: null, enabled: false
  });
  var keys = {}, mouse = { x: 0, y: 0, seen: false }, fireQ = null, supQ = null;

  I.layout = function (VW, VH, sf) {
    var b = sf.b;
    return {
      move: { x: 86 + sf.l, y: VH - 96 - b },
      aim: { x: VW - 86 - sf.r, y: VH - 96 - b },
      sup: { x: VW - 52 - sf.r, y: VH - (VH < 500 ? 184 : 198) - b, r: 32 }
    };
  };
  function aimAng() {
    if (!I.aim) return null;
    var dx = I.aim.x - I.aim.ox, dy = I.aim.y - I.aim.oy;
    return Math.hypot(dx, dy) > DRAG ? Math.atan2(dy, dx) : null;
  }

  I.enable = function (on) { I.enabled = on; I.move = I.aim = null; keys = {}; fireQ = supQ = null; };

  I.attach = function (cv) {
    cv.addEventListener('pointerdown', function (e) {
      if (!I.enabled) return;
      e.preventDefault();
      var x = e.clientX, y = e.clientY, R = A.Render;
      var L = I.layout(R.VW, R.VH, R.safe), onSup = Math.hypot(x - L.sup.x, y - L.sup.y) < L.sup.r + 12;
      if (e.pointerType === 'mouse') {
        I.touch = false; mouse.x = x; mouse.y = y; mouse.seen = true;
        if (e.button !== 0) return;
        if (onSup) supQ = { mouse: true }; else fireQ = { sx: x, sy: y };
        return;
      }
      I.touch = true;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      if (onSup) { var a = aimAng(); supQ = a === null ? { auto: true } : { ang: a }; return; }
      if (x < R.VW / 2) { if (!I.move) I.move = { id: e.pointerId, ox: x, oy: y, x: x, y: y }; }
      else if (!I.aim) I.aim = { id: e.pointerId, ox: x, oy: y, x: x, y: y };
    });
    cv.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; return; }
      if (I.move && I.move.id === e.pointerId) { I.move.x = e.clientX; I.move.y = e.clientY; }
      if (I.aim && I.aim.id === e.pointerId) { I.aim.x = e.clientX; I.aim.y = e.clientY; }
    });
    function up(e) {
      if (I.move && I.move.id === e.pointerId) I.move = null;
      if (I.aim && I.aim.id === e.pointerId) {
        if (e.type === 'pointerup' && I.enabled) { var a = aimAng(); fireQ = a === null ? { auto: true } : { ang: a }; }
        I.aim = null;
      }
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', function (e) {
      if (!I.enabled) return;
      var c = e.code;
      if (c === 'Space' || c.indexOf('Arrow') === 0) e.preventDefault();
      if (e.repeat) return;
      keys[c] = true;
      if (c === 'Space') supQ = { mouse: true };
      if (c === 'KeyJ' || c === 'KeyF' || c === 'Enter') fireQ = { auto: true };
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () { keys = {}; I.move = I.aim = null; });
  };

  // 이번 화면의 조작을 읽는다. ps: 내 캐릭터의 화면 위치(마우스 방향 계산용).
  I.read = function (ps) {
    var mx = 0, my = 0;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (keys.KeyW || keys.ArrowUp) my -= 1;
    if (keys.KeyS || keys.ArrowDown) my += 1;
    if (I.move) {
      var dx = (I.move.x - I.move.ox) / STICK, dy = (I.move.y - I.move.oy) / STICK, l = Math.hypot(dx, dy);
      if (l > 0.18) { mx = dx; my = dy; }
    }
    var fire = null, sup = null;
    if (fireQ) fire = fireQ.sx !== undefined ? { ang: Math.atan2(fireQ.sy - ps.y, fireQ.sx - ps.x) } : fireQ;
    if (supQ) sup = supQ.mouse ? (mouse.seen ? { ang: Math.atan2(mouse.y - ps.y, mouse.x - ps.x) } : { auto: true }) : supQ;
    fireQ = supQ = null;
    return { mx: mx, my: my, fire: fire, sup: sup, touch: I.touch, move: I.move, aim: I.aim, aimAng: aimAng() };
  };
})();
