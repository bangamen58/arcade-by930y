// 「앱 설치」 단추. 홈 화면에 아이콘을 만들어 앱처럼 열리게 한다(주소창 없이 꽉 찬 화면).
// - 안드로이드 크롬·삼성 인터넷·PC 크롬: 브라우저가 설치 창을 띄울 수 있으면 단추를 누를 때 그 창이 뜬다.
// - 아이폰·아이패드: 브라우저가 대신 해 줄 수 없어서 하는 법을 그림말로 알려 준다.
// - 이미 앱으로 열었을 때는 단추가 안 보인다.
(function () {
  var btn = document.getElementById('inst'), nav = document.getElementById('top');
  if (!btn || !nav) return;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone) return;
  var ua = navigator.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var phone = ios || /android/i.test(ua);
  var saved = null;

  function show() { btn.hidden = false; nav.hidden = false; }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); saved = e; show(); });
  window.addEventListener('appinstalled', function () { btn.hidden = true; saved = null; });
  // 폰에서는 설치 창을 못 띄우는 브라우저라도 하는 법을 알려 줄 수 있으니 단추를 보여 준다.
  if (phone) show();

  function help() {
    var steps;
    if (ios) {
      steps = ['사파리(Safari)로 이 화면을 열어요', '아래쪽 가운데 「공유」 단추(네모에서 화살표가 위로 나온 모양)를 눌러요', '목록을 내려 「홈 화면에 추가」를 눌러요', '오른쪽 위 「추가」를 누르면 끝!'];
    } else {
      steps = ['브라우저 오른쪽 위 ⋮ (또는 아래쪽 ≡) 메뉴를 눌러요', '「앱 설치」 또는 「홈 화면에 추가」를 눌러요', '「설치」를 누르면 끝!'];
    }
    var ov = document.createElement('div');
    ov.className = 'dlg';
    var card = document.createElement('div'); card.className = 'dlg-card';
    var h = document.createElement('h2'); h.textContent = '📲 앱처럼 설치하기';
    var p = document.createElement('p'); p.textContent = '홈 화면에 아이콘이 생겨요.';
    var ol = document.createElement('ol'); ol.className = 'steps';
    steps.forEach(function (s) { var li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
    var note = document.createElement('p'); note.className = 'small';
    note.textContent = '설치한 뒤 처음 열 때 가족 암호를 한 번 더 물어볼 수 있어요.';
    var row = document.createElement('div'); row.className = 'dlg-btns';
    var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'main'; ok.textContent = '알겠어요';
    ok.addEventListener('click', function () { ov.remove(); });
    row.appendChild(ok);
    card.appendChild(h); card.appendChild(p); card.appendChild(ol); card.appendChild(note); card.appendChild(row);
    ov.appendChild(card);
    document.body.appendChild(ov);
  }

  btn.addEventListener('click', function () {
    if (!saved) { help(); return; }
    var e = saved;
    saved = null;
    e.prompt();
    if (e.userChoice && e.userChoice.then) e.userChoice.then(function (r) { if (r && r.outcome === 'accepted') btn.hidden = true; });
  });
})();
