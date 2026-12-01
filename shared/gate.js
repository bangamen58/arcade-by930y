// 가족 암호 화면. 인터넷에 올린 주소(https)에서만 켜지고, 집 와이파이·PC 미리보기에서는 꺼져 있다.
// 암호를 한 번 맞히면 그 기기에는 다시 묻지 않는다.
// 가벼운 잠금이다: 주소를 우연히 알게 된 사람을 막는 용도이고, 코드를 뜯어보는 사람까지 막지는 못한다.
// 암호를 바꾸려면:  python tools/gate.py 새암호   (아래 KEY 줄을 그 스크립트가 고쳐 쓴다)
(function () {
  var KEY = {salt:"f1313b40fae20326",hash:"81b70161186a5cbd38296108950fcf59f18167bc5fabfcf47d1616f7b2dcc941"};
  // 가족 열쇠: 등수판·같이 하는 방이 저장소에서 쓰는 자리 이름(net.js). 암호가 바뀌면 같이 바뀐다.
  window.MINI_ARCADE_FAM = KEY.hash ? KEY.hash.slice(0, 20) : 'open';
  var STORE = 'mini-arcade:gate';
  var on = location.protocol === 'https:' || /[?&]gate=1/.test(location.search);
  if (!on || !KEY.hash) return;
  try { if (localStorage.getItem(STORE) === KEY.hash) return; } catch (e) {}

  // 검색에 걸리지 않게.
  var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow';
  document.head.appendChild(m);

  // 암호를 넣기 전에는 뒤 화면이 보이지 않게 가린다.
  var hide = document.createElement('style');
  hide.textContent = 'body>*:not(#gate){visibility:hidden!important}';
  document.head.appendChild(hide);

  var LEN = 6, typed = '';
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function check(code, done) {
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(KEY.salt + code)).then(function (buf) { done(hex(buf) === KEY.hash); });
  }

  function build() {
    var g = document.createElement('div');
    g.id = 'gate';
    g.innerHTML =
      '<style>' +
      '#gate{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2vmin;' +
      'background:linear-gradient(160deg,#ffd6e8,#fff3c4 50%,#c8f0ff);font-family:system-ui,"Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#3b3350;' +
      'touch-action:manipulation;-webkit-user-select:none;user-select:none;padding:10px;box-sizing:border-box}' +
      '#gate h1{margin:0;font-size:min(7vmin,30px)}#gate p{margin:0;font-size:min(4.2vmin,17px);color:#7a7092}' +
      '#gate .dots{display:flex;gap:2.4vmin;margin:1vmin 0}' +
      '#gate .dots i{width:min(4.4vmin,20px);height:min(4.4vmin,20px);border-radius:50%;background:#fff;box-shadow:inset 0 0 0 2px #e6a9c0}' +
      '#gate .dots i.f{background:#ff8fb1;box-shadow:none}' +
      '#gate .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:min(2.2vmin,12px)}' +
      '#gate button{width:min(19vmin,78px);height:min(15vmin,62px);border:0;border-radius:18px;background:#fff;color:#3b3350;' +
      'font:700 min(7vmin,28px) system-ui,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.1);cursor:pointer;touch-action:manipulation}' +
      '#gate button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.1)}' +
      '#gate.no .dots{animation:gate-no .35s}@keyframes gate-no{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}' +
      '@media (orientation:landscape) and (max-height:480px){#gate{flex-direction:row;gap:6vmin}#gate .side{display:flex;flex-direction:column;align-items:center;gap:2.2vmin}}' +
      '</style>' +
      '<div class="side"><h1>🔒 미니 오락실</h1><p>가족 암호를 넣어요</p><div class="dots"></div></div>' +
      '<div class="pad"></div>';
    var dots = g.querySelector('.dots'), pad = g.querySelector('.pad');
    for (var i = 0; i < LEN; i++) dots.appendChild(document.createElement('i'));
    function paint() {
      for (var i = 0; i < LEN; i++) dots.children[i].className = i < typed.length ? 'f' : '';
    }
    function press(k) {
      if (k === '⌫') typed = typed.slice(0, -1);
      else if (typed.length < LEN) typed += k;
      paint();
      if (typed.length < LEN) return;
      var code = typed;
      check(code, function (ok) {
        if (ok) {
          try { localStorage.setItem(STORE, KEY.hash); } catch (e) {}
          g.remove(); hide.remove();
          window.removeEventListener('keydown', onKey, true);
        } else {
          typed = ''; paint();
          g.classList.remove('no'); void g.offsetWidth; g.classList.add('no');
        }
      });
    }
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].forEach(function (k) {
      var b = document.createElement(k ? 'button' : 'span');
      if (k) { b.type = 'button'; b.textContent = k; b.addEventListener('click', function () { press(k); }); }
      pad.appendChild(b);
    });
    // 뒤에 깔린 게임이 누름·키를 받지 않게 여기서 멈춘다.
    ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'mousedown', 'mouseup'].forEach(function (n) {
      g.addEventListener(n, function (e) { e.stopPropagation(); });
    });
    function onKey(e) {
      e.stopPropagation();
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('⌫');
    }
    window.addEventListener('keydown', onKey, true);
    document.body.appendChild(g);
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
