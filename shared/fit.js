// 화면 높이 보정.
// 일부 안드로이드 폰(앱으로 설치해 연 경우)에서 100dvh 가 실제로 보이는 화면보다 커서
// 맨 아래 단추 줄이 화면 밖으로 밀려났다. 보이는 높이 후보 중 가장 작은 값을 --app-h 로 둔다.
// CSS 는 height: var(--app-h, 100dvh) 로 쓴다.
(function () {
  var root = document.documentElement;
  var standalone = false;
  try { standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}

  function visibleHeight() {
    var c = [window.innerHeight];
    if (window.visualViewport && visualViewport.height) c.push(visualViewport.height * (visualViewport.scale || 1));
    if (root.clientHeight) c.push(root.clientHeight);
    // 설치한 앱 화면은 상태 줄·아래 단추 줄을 뺀 높이(availHeight)보다 클 수 없다.
    if (standalone && screen.availHeight && Math.abs(screen.availWidth - window.innerWidth) < 4) c.push(screen.availHeight);
    var h = Infinity;
    for (var i = 0; i < c.length; i++) if (c[i] > 100 && c[i] < h) h = c[i];
    return isFinite(h) ? Math.floor(h) : 0;
  }

  var last = 0;
  function fit() {
    var h = visibleHeight();
    if (h && h !== last) { last = h; root.style.setProperty('--app-h', h + 'px'); }
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  document.addEventListener('DOMContentLoaded', fit);
  window.addEventListener('load', fit);

  // 진단: 기기마다 한 번, 화면 크기 값들을 저장소에 남긴다(화면에는 안 보임).
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        if (!window.Net || !Net.ok || !Net.put) return;
        var key = 'mini-arcade:vpdiag2';
        if (localStorage.getItem(key)) return;
        var probe = document.createElement('div');
        probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100dvh;padding-bottom:env(safe-area-inset-bottom,0px);padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
        document.body.appendChild(probe);
        var cs = getComputedStyle(probe);
        var d = {
          t: Date.now(), ua: navigator.userAgent.slice(0, 160), standalone: standalone, dpr: window.devicePixelRatio,
          iw: window.innerWidth, ih: window.innerHeight, ch: root.clientHeight,
          vvh: window.visualViewport ? Math.round(visualViewport.height) : -1,
          sh: screen.height, sah: screen.availHeight, sw: screen.width, saw: screen.availWidth,
          dvh: parseFloat(cs.height), sib: parseFloat(cs.paddingBottom), sit: parseFloat(cs.paddingTop),
          apph: last, page: location.pathname.split('/').slice(-2).join('/')
        };
        probe.remove();
        Net.put('diag/vp/' + Net.me().id, d).then(function () { localStorage.setItem(key, '1'); }).catch(function () {});
      } catch (e) {}
    }, 1500);
  });
})();
