// 모든 게임에 「나가기」 버튼을 붙인다. 한 번 누르면 "나가기?" 로 바뀌고, 한 번 더 누르면 첫 화면으로 간다.
// <script src=".../home.js" data-pos="tl|tr|bl|br" data-home="../../index.html">
(function () {
  var me = document.currentScript;
  var pos = (me && me.getAttribute('data-pos')) || 'tl';
  var home = (me && me.getAttribute('data-home')) || '../../index.html';
  function add() {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '🏠';
    b.setAttribute('aria-label', '나가기');
    var s = b.style;
    s.position = 'fixed';
    s.zIndex = '99999';
    s[pos[0] === 't' ? 'top' : 'bottom'] = 'calc(8px + env(safe-area-inset-' + (pos[0] === 't' ? 'top' : 'bottom') + ', 0px))';
    s[pos[1] === 'l' ? 'left' : 'right'] = 'calc(8px + env(safe-area-inset-' + (pos[1] === 'l' ? 'left' : 'right') + ', 0px))';
    s.height = '44px';
    s.minWidth = '44px';
    s.padding = '0 10px';
    s.border = '0';
    s.borderRadius = '22px';
    s.background = 'rgba(255,255,255,.85)';
    s.boxShadow = '0 2px 6px rgba(0,0,0,.25)';
    s.font = '700 18px/44px system-ui, "Malgun Gothic", sans-serif';
    s.color = '#333';
    s.cursor = 'pointer';
    s.touchAction = 'manipulation';
    var armed = false, timer = 0;
    function stop(e) { e.stopPropagation(); }
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup'].forEach(function (n) {
      b.addEventListener(n, stop);
    });
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      if (armed) { location.href = home; return; }
      armed = true;
      b.textContent = '🏠 나가기?';
      clearTimeout(timer);
      timer = setTimeout(function () { armed = false; b.textContent = '🏠'; }, 2500);
    });
    document.body.appendChild(b);
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
