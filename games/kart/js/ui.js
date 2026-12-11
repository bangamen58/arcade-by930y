// 꼬마 카트 — 메뉴와 놀이 흐름: 캐릭터·카트 고르기, 컵 대회·혼자 달리기·자유 한 판, 결과표, 저장.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'mini-arcade:kart:save', GKEY = 'mini-arcade:kart:ghost:';
  var sv = K.save = { ch: 0, body: 0, wheel: 0, cls: 0, cups: {}, best: {}, sound: true, opp: 7, track: 'beach', cup: 0,
    // 더한 것(옛 저장에는 없다 → 기본값): 코인·산 것·꾸미기·도전 여행 별·오늘 미션·기록·배지
    coins: 0, own: {}, paint: '', hat: '', flag: '', adv: {}, advSel: 0, day: '', dm: {}, rec: {}, badges: {} };
  try { var o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (var n in sv) if (o[n] !== undefined && typeof o[n] === typeof sv[n]) sv[n] = o[n]; } catch (e) {}
  function store() { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) {} }
  K.store = store;
  K.trophies = function () { var t = 0; for (var k in sv.cups) t += sv.cups[k] || 0; return t; };
  // 트로피로 열리고, 차고에서 코인으로 산 부품(own['p:id'])도 열린다
  function open(x) { return !x.need || K.trophies() >= x.need || !!sv.own['p:' + x.id]; }
  K.isOpen = open;
  if (!K.CHARS[sv.ch] || !open(K.CHARS[sv.ch])) sv.ch = 0;
  if (!K.BODIES[sv.body] || !open(K.BODIES[sv.body])) sv.body = 0;
  if (!K.WHEELS[sv.wheel] || !open(K.WHEELS[sv.wheel])) sv.wheel = 0;
  if (!K.trackById(sv.track)) sv.track = 'beach';

  var Gm = K.game = { state: 'home', race: null, cup: null, mode: 'cup', paused: false, opt: null, overT: 0 };
  var sfx = function (n) { if (K.audio) K.audio.sfx(n); };
  function show(id, on) { $(id).classList.toggle('hide', !on); }
  function btn(cls, html, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.addEventListener('click', function () { if (K.audio) K.audio.unlock(); sfx('click'); fn(b); }); return b; }

  // ---------- 첫 화면 ----------
  function drawHome() {
    $('trN').textContent = K.trophies();
    var box = $('chars'); box.innerHTML = '';
    K.CHARS.forEach(function (c, i) {
      var ok = open(c), b = btn('ch' + (i === sv.ch ? ' on' : '') + (ok ? '' : ' lock'), '<img alt="' + c.name + '" src="' + (K.hud.thumbs.ch[i] || '') + '">' + (ok ? '' : '<span class="lk">🏆 ' + c.need + '</span>'), function () {
        if (!ok) { $('say').textContent = c.name + ' · 트로피 ' + c.need + '개를 모으면 열려요'; return; }
        sv.ch = i; store(); drawHome();
      });
      b.setAttribute('aria-label', c.name); box.appendChild(b);
    });
    var c = K.CHARS[sv.ch], b = K.BODIES[sv.body], w = K.WHEELS[sv.wheel];
    $('pvName').textContent = c.name;
    $('say').textContent = c.say + ' · ' + b.say;
    $('bodyN').textContent = b.name; $('wheelN').textContent = w.name;
    var st = K.kartStats(sv.ch, sv.body, sv.wheel), h = '';
    K.STAT_NAMES.forEach(function (nm, i) { h += '<div class="st"><span>' + nm + '</span><i><u style="width:' + Math.round(st[i] / 6 * 100) + '%"></u></i></div>'; });
    $('stats').innerHTML = h;
    if (K.meta) K.meta.drawHome();
  }
  function cycle(list, key, dir, label) {
    var i = sv[key];
    for (var n = 0; n < list.length; n++) { i = (i + dir + list.length) % list.length; if (open(list[i])) break; }
    // 잠긴 것은 건너뛰되, 무엇이 남았는지 알려 준다
    var locked = list.filter(function (x) { return !open(x); });
    sv[key] = i; store(); drawHome();
    if (locked.length) $('say').textContent = list[i].say + ' · 「' + locked[0].name + '」 ' + label + '은(는) 트로피 ' + locked[0].need + '개에 열려요';
    else $('say').textContent = list[i].say;
  }

  // ---------- 고르는 화면 ----------
  var MED = ['', '🥉 동', '🥈 은', '🥇 금'];
  function drawSetup() {
    var mode = Gm.mode, list = $('suList'); list.innerHTML = '';
    $('suTitle').textContent = mode === 'cup' ? '🏆 컵 대회' : mode === 'time' ? '⏱ 혼자 달리기' : '🚩 자유 한 판';
    $('suChip').textContent = mode === 'cup' ? '4코스 · 8대' : mode === 'time' ? '내 기록과 겨루기' : '코스·상대 고르기';
    list.className = 'list' + (mode === 'cup' ? ' cups' : '');
    if (mode === 'cup') {
      K.CUPS.forEach(function (cup, i) {
        var md = sv.cups[cup.id + ':' + sv.cls] || 0, names = cup.tracks.map(function (t) { return K.trackById(t).name; }).join(' · ');
        list.appendChild(btn('cup' + (i === sv.cup ? ' on' : ''), '<span class="em">' + (md === 3 ? '🥇' : md === 2 ? '🥈' : md === 1 ? '🥉' : '🏁') + '</span><span class="tx"><b>' + cup.name + '</b><small>' + names + '</small></span>', function () { sv.cup = i; store(); drawSetup(); }));
      });
      var cur = K.CUPS[sv.cup], m = sv.cups[cur.id + ':' + sv.cls] || 0;
      $('suInfo').textContent = m ? '이 빠르기에서 ' + MED[m] + ' 트로피를 받았어요' : '3등 안에 들면 트로피! 금 3개 · 은 2개 · 동 1개';
    } else {
      K.TRACKS.forEach(function (t) {
        var b = btn('tk' + (t.id === sv.track ? ' on' : ''), '<canvas width="88" height="88"></canvas><b>' + t.name + '</b>', function () { sv.track = t.id; store(); drawSetup(); });
        list.appendChild(b);
        var cx = b.firstChild.getContext('2d'); K.hud.drawTrack(cx, K.getTrack(t.id), 88, 88, 9, 5, t.id === sv.track ? '#3a66e0' : '#ffffff');
      });
      var td = K.trackById(sv.track), best = sv.best[sv.track + ':' + sv.cls];
      $('suInfo').textContent = td.say + (mode === 'time' ? (best ? ' · 내 기록 ' + K.hud.fmt(best) : ' · 아직 기록이 없어요') : '');
    }
    var cl = $('suCls'); cl.innerHTML = '';
    K.CLASSES.forEach(function (c, i) { cl.appendChild(btn(i === sv.cls ? 'on' : '', c.name, function () { sv.cls = i; store(); drawSetup(); })); });
    show('suOppW', mode === 'free');
    var op = $('suOpp'); op.innerHTML = '';
    [1, 3, 5, 7].forEach(function (n) { op.appendChild(btn(n === sv.opp ? 'on' : '', n + '대', function () { sv.opp = n; store(); drawSetup(); })); });
  }
  function go(state) {
    Gm.state = state;
    show('home', state === 'home'); show('setup', state === 'setup'); show('zone', state === 'race'); show('adv', state === 'adv'); show('garage', state === 'garage');
    document.body.classList.toggle('racing', state === 'race');
    if (state !== 'race') { K.hud.stop(); if (K.audio) { K.audio.engine(null); K.audio.stopMusic(); } }
    if (state === 'home') drawHome(); else if (state === 'setup') drawSetup(); else if (K.meta) K.meta.draw(state);
  }
  K.goHome = function (to) { if (K.meta) K.meta.flush(); ['pause', 'result'].forEach(function (i) { show(i, false); }); Gm.race = null; Gm.cup = null; Gm.paused = false; go(typeof to === 'string' ? to : 'home'); };
  // 도전 여행에서 그만두면 도전 지도로 돌아간다
  function quit() { K.goHome(Gm.mode === 'adv' ? 'adv' : 'home'); }

  // ---------- 경주 시작 ----------
  function me(human) { return { ch: sv.ch, body: sv.body, wheel: sv.wheel, human: human !== false, cos: { paint: sv.paint, hat: sv.hat, flag: sv.flag } }; }
  function rivals(n, cls, rnd) {
    var chs = [], i; for (i = 0; i < K.CHARS.length; i++) if (i !== sv.ch) chs.push(i);
    chs.sort(function () { return rnd() - 0.5; });
    var lo = [0.8, 0.9, 0.95][cls], hi = [0.92, 0.985, 1.02][cls], out = [];
    for (i = 0; i < n; i++) out.push({ ch: chs[i % chs.length], body: Math.floor(rnd() * 4), wheel: Math.floor(rnd() * 3), skill: n > 1 ? lo + (hi - lo) * i / (n - 1) : (lo + hi) / 2 });
    return out;
  }
  function begin(opt) {
    Gm.opt = opt;
    var T = K.getTrack(opt.track);
    K.Scene.load(T);
    if (K.meta) K.meta.flush();
    var race = Gm.race = K.newRace(opt);
    opt.karts.forEach(function (c, i) { if (c.cos) race.karts[i].cos = c.cos; });
    Gm.paused = false; Gm.overT = 0; Gm.acc = 0;
    K.input.reset();
    go('race');
    K.hud.start(race);
    K.Scene.resetCam(race.human || race.karts[0], K.debug && K.debug.noIntro ? 'chase' : 'intro');
    K.hud.msg(T.def.name, 2.4);
    if (K.audio) K.audio.music(K.CUPS.findIndex(function (c) { return c.tracks.indexOf(opt.track) >= 0; }));
  }
  K.startCup = function (ci, cls) {
    var rnd = K.rng(Date.now() & 0xfffff), cup = Gm.cup = { ci: ci, cls: cls, round: 0, racers: [me()].concat(rivals(7, cls, rnd)), pts: [0, 0, 0, 0, 0, 0, 0, 0] };
    Gm.mode = 'cup'; cupRace();
  };
  function cupRace() {
    var cup = Gm.cup, ord = [1, 2, 3, 4, 5, 6, 7, 0];
    if (cup.round > 0) ord = [0, 1, 2, 3, 4, 5, 6, 7].sort(function (a, b) { return cup.pts[b] - cup.pts[a]; });
    else ord = [1, 2, 3, 4, 5, 6, 7].sort(function () { return Math.random() - 0.5; }).concat([0]);
    cup.ord = ord;
    begin({ track: K.CUPS[cup.ci].tracks[cup.round], cls: cup.cls, mode: 'cup', karts: ord.map(function (i) { return cup.racers[i]; }) });
  }
  K.startTime = function (track, cls) {
    var ghost = null; try { ghost = JSON.parse(localStorage.getItem(GKEY + track + ':' + cls)); } catch (e) {}
    Gm.mode = 'time'; Gm.cup = null;
    begin({ track: track, cls: cls, mode: 'time', karts: [me()], ghost: Array.isArray(ghost) ? ghost : null });
  };
  K.startFree = function (track, cls, n) {
    Gm.mode = 'free'; Gm.cup = null;
    begin({ track: track, cls: cls, mode: 'free', karts: rivals(n, cls, Math.random).sort(function () { return Math.random() - 0.5; }).concat([me()]) });
  };

  // ---------- 결과 ----------
  function row(place, k, right1, right2, mine) {
    return '<div class="rw' + (mine ? ' me' : '') + '"><span class="p">' + place + '등</span><img alt="" src="' + K.hud.thumbs.ch[k.ch] + '"><span class="n">' + K.CHARS[k.ch].name + (mine ? ' (나)' : '') + '</span><span class="a">' + right1 + '</span><span class="t">' + right2 + '</span></div>';
  }
  K.showResult = function () {
    var race = Gm.race, hu = race.human, mode = Gm.mode, h = '', cup = Gm.cup, title, sub = '', next = false, again = mode !== 'cup', fin = false;
    Gm.state = 'result';
    if (K.audio) { K.audio.engine(null); K.audio.stopMusic(); }
    if (mode === 'time') {
      var key = race.def.id + ':' + race.cls, old = sv.best[key], t = hu.ftime, rec = !old || t < old;
      title = '⏱ ' + K.hud.fmt(t);
      sub = rec ? (old ? '새 기록! 전 기록 ' + K.hud.fmt(old) : '첫 기록을 세웠어요!') : '내 최고 기록 ' + K.hud.fmt(old);
      if (rec) { sv.best[key] = Math.round(t * 100) / 100; store(); try { localStorage.setItem(GKEY + key, JSON.stringify(race.rec)); } catch (e) {} sfx('trophy'); } else sfx('finish');
      h = '<div class="rw"><span class="n">' + race.def.name + ' · ' + K.CLASSES[race.cls].name + '</span><span class="t">' + race.laps + '바퀴</span></div>' + (rec ? '<div class="rw me"><span class="n">다음엔 이 기록의 유령과 겨뤄요</span></div>' : '');
    } else if (mode === 'free') {
      title = hu.place + '등!'; sub = race.def.name;
      race.order.forEach(function (k, i) { h += row(i + 1, k, '', K.hud.fmt(k.ftime), k === hu); });
      sfx(hu.place <= 3 ? 'trophy' : 'finish');
    } else if (mode === 'cup') {
      race.order.forEach(function (k, i) { var ri = cup.ord[k.idx]; k.gain = K.POINTS[i]; cup.pts[ri] += k.gain; k.total = cup.pts[ri]; k.ri = ri; });
      fin = cup.round >= 3;
      if (!fin) {
        title = hu.place + '등!'; sub = K.CUPS[cup.ci].name + ' ' + (cup.round + 1) + '/4 · ' + race.def.name; next = true;
        race.order.forEach(function (k, i) { h += row(i + 1, k, '+' + k.gain, k.total + '점', k === hu); });
        sfx(hu.place <= 3 ? 'trophy' : 'finish');
      } else {
        var rank = race.karts.slice().sort(function (a, b) { return b.total - a.total || a.place - b.place; }), my = rank.indexOf(hu) + 1, md = my === 1 ? 3 : my === 2 ? 2 : my === 3 ? 1 : 0;
        var ck = K.CUPS[cup.ci].id + ':' + cup.cls, before = K.trophies();
        if (md > (sv.cups[ck] || 0)) { sv.cups[ck] = md; store(); }
        var tot = K.trophies();
        title = (md === 3 ? '🥇 금' : md === 2 ? '🥈 은' : md === 1 ? '🥉 동' : '') + (md ? ' 트로피!' : '최종 ' + my + '등');
        sub = K.CUPS[cup.ci].name + ' 끝! ' + (md ? '모은 트로피 ' + tot + '개' : '3등 안에 들면 트로피를 받아요');
        var news = []; [K.CHARS, K.BODIES, K.WHEELS].forEach(function (L) { L.forEach(function (x) { if (x.need && before < x.need && tot >= x.need) news.push(x.name); }); });
        if (news.length) sub += ' · 새로 열림: ' + news.join(', ');
        rank.forEach(function (k, i) { h += row(i + 1, k, '', k.total + '점', k === hu); });
        sfx(md ? 'trophy' : 'finish');
        // 가족 등수판: 모은 트로피 총합
        if (window.Net && Net.score) { try { Net.score('kart', tot); } catch (e) {} }
      }
    }
    if (mode === 'adv' && K.meta) { var ar = K.meta.advResult(race, row); title = ar.title; sub = ar.sub; h = ar.h; next = ar.next; again = true; }
    var gain = K.meta ? K.meta.afterRace(race, mode, { fin: fin, md: md || 0, rec: !!rec }) : '';
    $('rGain').innerHTML = gain; show('rGain', !!gain);
    $('rNext').textContent = mode === 'adv' ? '다음 도전' : '다음 코스'; $('rAgain').textContent = mode === 'adv' ? '다시 도전' : '다시 달리기';
    $('rTitle').textContent = title; $('rSub').textContent = sub; $('rRows').innerHTML = h;
    show('rNext', next); show('rAgain', again); $('rQuit').textContent = mode === 'adv' ? '도전 지도' : fin || mode !== 'cup' ? '첫 화면으로' : '그만하기';
    $('rQuit').classList.toggle('main', !next && !again);
    show('result', true);
  };

  K.setPause = function (on) {
    if (Gm.state !== 'race' || !Gm.race || Gm.race.phase === 'over') return;
    Gm.paused = on; show('pause', on);
    $('pSnd').textContent = sv.sound ? '소리 끄기' : '소리 켜기';
    if (K.audio && on) K.audio.engine(null);
    if (K.audio) { if (on) K.audio.stopMusic(); else K.audio.music(K.CUPS.findIndex(function (c) { return c.tracks.indexOf(Gm.opt.track) >= 0; })); }
  };
  function setSound(v) { sv.sound = v; store(); if (K.audio) K.audio.setOn(v); $('bSnd').textContent = v ? '🔊' : '🔇'; $('pSnd').textContent = v ? '소리 끄기' : '소리 켜기'; }

  K.ui = { begin: begin, me: me, rivals: rivals, go: go, drawHome: drawHome, show: show, btn: btn, sfx: sfx };
  K.initUI = function () {
    function on(id, fn) { $(id).addEventListener('click', function () { if (K.audio) K.audio.unlock(); sfx('click'); fn(); }); }
    on('bodyL', function () { cycle(K.BODIES, 'body', -1, '몸체'); }); on('bodyR', function () { cycle(K.BODIES, 'body', 1, '몸체'); });
    on('wheelL', function () { cycle(K.WHEELS, 'wheel', -1, '바퀴'); }); on('wheelR', function () { cycle(K.WHEELS, 'wheel', 1, '바퀴'); });
    on('mCup', function () { Gm.mode = 'cup'; go('setup'); }); on('mTime', function () { Gm.mode = 'time'; go('setup'); }); on('mFree', function () { Gm.mode = 'free'; go('setup'); });
    on('suBack', function () { go('home'); });
    on('suGo', function () { if (Gm.mode === 'cup') K.startCup(sv.cup, sv.cls); else if (Gm.mode === 'time') K.startTime(sv.track, sv.cls); else K.startFree(sv.track, sv.cls, sv.opp); });
    on('bSnd', function () { setSound(!sv.sound); }); on('pSnd', function () { setSound(!sv.sound); });
    on('bHelp', function () { show('help', true); }); on('helpX', function () { show('help', false); });
    on('bPause', function () { K.setPause(true); }); on('pGo', function () { K.setPause(false); });
    on('pRe', function () { show('pause', false); if (Gm.mode === 'cup') { Gm.cup.round = 0; Gm.cup.pts = [0, 0, 0, 0, 0, 0, 0, 0]; cupRace(); } else begin(Gm.opt.mode === 'time' ? Object.assign({}, Gm.opt, { ghost: Gm.opt.ghost }) : Gm.opt); });
    on('pQuit', quit); on('rQuit', quit);
    on('rAgain', function () { show('result', false); if (Gm.mode === 'time') K.startTime(Gm.opt.track, Gm.opt.cls); else if (Gm.mode === 'adv') K.meta.startAdv(Gm.advStage); else begin(Gm.opt); });
    on('rNext', function () { show('result', false); if (Gm.mode === 'adv') { K.meta.startAdv(Gm.advStage + 1); return; } Gm.cup.round++; cupRace(); });
    K.input.onPause = function () { if (Gm.state === 'race') K.setPause(!Gm.paused); };
    document.addEventListener('visibilitychange', function () { if (document.hidden && Gm.state === 'race' && !(K.debug && K.debug.noAutoPause)) K.setPause(true); });
    setSound(sv.sound);
    if (K.meta) K.meta.init();
    go('home');
  };
})();
