// 동물 대전 — 고르기 화면, 판 진행, 결과, 소리.
(function () {
  var A = globalThis.Arena, R = A.Render, I = A.Input;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  A.loadSave();
  var S = A.save, W = null, last = 0, acc = 0, lastCount = 9, done = false;
  var advRun = null; // 지금 하는 모험 단계 { c, s }
  if (!A.isOpen(A.charById(S.char))) S.char = 'rabbit';
  var viewChar = S.char; // 보고 있는 캐릭터(잠긴 것도 구경할 수 있다)

  // ---- 소리 ----
  var ac = null;
  function unlock() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  }
  function beep(f, d, type, vol, to) {
    if (!S.sound || !ac || ac.state !== 'running') return;
    try {
      var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      v.gain.setValueAtTime(vol || 0.06, t); v.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) {}
  }
  function tune(notes, gap) { notes.forEach(function (f, i) { setTimeout(function () { beep(f, 0.14, 'triangle', 0.07); }, i * (gap || 80)); }); }
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);

  function sound(e, W) {
    var me = W.player;
    var near = !me || Math.hypot(e.x - me.x, e.y - me.y) < 520;
    if (e.k === 'shoot') { if (e.who === me) beep(520, 0.08, 'square', 0.035, 240); }
    else if (e.k === 'hit') { if (e.to === me) beep(170, 0.12, 'sawtooth', 0.06, 90); else if (e.by === me) beep(760, 0.05, 'triangle', 0.06); }
    else if (e.k === 'ko') { if (e.to === me) tune([440, 330, 220], 110); else if (e.by === me) tune([660, 880, 1100], 70); else if (near) beep(500, 0.12, 'triangle', 0.04, 250); }
    else if (e.k === 'crate') { if (near && e.broke) beep(210, 0.12, 'square', 0.05, 120); }
    else if (e.k === 'cube') { if (e.who === me) tune([520, 780], 60); }
    else if (e.k === 'gem') { if (e.who === me) beep(1150, 0.09, 'triangle', 0.06); }
    else if (e.k === 'super') { if (e.who === me) beep(300, 0.3, 'sawtooth', 0.06, 900); }
    else if (e.k === 'boom') { if (near) beep(110, 0.28, 'sawtooth', 0.08, 40); }
    else if (e.k === 'empty') beep(130, 0.05, 'square', 0.03);
    else if (e.k === 'hold') tune(e.team === 0 ? [660, 880] : [330, 250], 120);
  }

  // 미션용: 내가 한 일 세기
  function count(e, W) {
    var me = W.player;
    if (!me) return;
    if (e.k === 'gem' && e.who === me) A.bump('gem');
    else if (e.k === 'cube' && e.who === me) A.bump('cube');
    else if (e.k === 'super' && e.who === me) A.bump('sup');
    else if (e.k === 'crate' && e.broke && e.by === me) A.bump('crate');
  }

  // ---- 고르기 화면 ----
  function speedWord(v) { return v >= 4.3 ? '아주 빠름' : v >= 3.9 ? '빠름' : v >= 3.5 ? '보통' : '느림'; }

  function drawMenu() {
    $('tr').textContent = S.trophies; $('co').textContent = S.coins;
    $('snd').textContent = S.sound ? '🔊' : '🔇';
    var box = $('chars'); box.textContent = '';
    A.CHARS.forEach(function (ch) {
      var open = A.isOpen(ch), b = el('button', 'ch' + (ch.id === viewChar ? ' on' : '') + (open ? '' : ' lock'));
      b.type = 'button';
      b.appendChild(R.pic(ch.emoji, 'e', 48));
      if (!open) b.appendChild(el('span', 'lk', '🔒'));
      b.setAttribute('aria-label', ch.name);
      b.addEventListener('click', function () { viewChar = ch.id; if (open) { S.char = ch.id; A.storeSave(); } beep(600, 0.05, 'triangle'); drawMenu(); });
      box.appendChild(b);
    });

    var ch = A.charById(viewChar), open = A.isOpen(ch), lv = A.levelOf(ch.id), m = A.levelMul(lv);
    var d = $('detail'); d.textContent = '';
    var head = el('div', 'dh');
    var pic = el('div', 'big'); pic.appendChild(R.pic(ch.emoji, 'e', 72));
    head.appendChild(pic);
    var hv = el('div', 'dn');
    hv.appendChild(el('b', '', ch.name + (open ? '  Lv.' + lv : '')));
    hv.appendChild(el('span', '', '❤️ ' + Math.round(ch.hp * m) + '   👟 ' + speedWord(ch.speed)));
    head.appendChild(hv);
    d.appendChild(head);
    d.appendChild(el('div', 'ln', ch.atk.icon + ' ' + ch.atkName + ' · ' + ch.atkText + ' (' + Math.round(ch.atk.dmg * m) + (ch.atk.n > 1 ? '×' + ch.atk.n : ch.atk.burst ? '×' + ch.atk.burst : '') + ')'));
    d.appendChild(el('div', 'ln', '✨ 필살기 ' + ch.supName + ' · ' + ch.supText));
    var up = el('button', 'up'); up.type = 'button';
    if (!open) { up.textContent = '🔒 트로피 ' + ch.unlock + '개를 모으면 열려요'; up.disabled = true; }
    else if (lv >= A.MAX_LEVEL) { up.textContent = '⭐ 가장 높은 레벨이에요'; up.disabled = true; }
    else {
      var cost = A.LEVEL_COST[lv];
      up.textContent = '레벨 올리기  🪙 ' + cost;
      up.disabled = S.coins < cost;
      up.addEventListener('click', function () {
        if (S.coins < cost) return;
        S.coins -= cost; S.levels[ch.id] = lv + 1; A.storeSave(); tune([520, 660, 880]); drawMenu();
      });
    }
    d.appendChild(up);

    drawFeats();
    var mo = $('modes'); mo.textContent = '';
    A.MODES.forEach(function (md) {
      var b = el('button', 'opt' + (S.mode === md.id ? ' on' : '')); b.type = 'button';
      b.appendChild(el('b', '', md.emoji + ' ' + md.name)); b.appendChild(el('small', '', md.text));
      b.addEventListener('click', function () { S.mode = md.id; A.storeSave(); beep(600, 0.05, 'triangle'); drawMenu(); });
      mo.appendChild(b);
    });
    var mp = $('maps'); mp.textContent = '';
    [{ emoji: '🎲', name: '아무 곳' }].concat(A.MAPS).forEach(function (md, i) {
      var b = el('button', 'opt sm' + (S.map === i - 1 ? ' on' : '')); b.type = 'button';
      b.appendChild(el('b', '', md.emoji)); b.appendChild(el('small', '', md.name));
      b.addEventListener('click', function () { S.map = i - 1; A.storeSave(); beep(600, 0.05, 'triangle'); drawMenu(); });
      mp.appendChild(b);
    });
    var mpOk = !!(window.Net && Net.ok && A.MP);
    $('mpb').classList.toggle('off', !mpOk);
    $('mpbText').textContent = mpOk ? '방을 만들거나 방 번호로 들어가요' : '아직 준비 중이에요';
    var sel = A.charById(S.char);
    $('go').textContent = ''; $('go').appendChild(R.pic(sel.emoji, 'e', 40)); $('go').appendChild(el('span', '', sel.name + ' 출발!'));
  }

  // 모험·미션·꾸미기·트로피 길 단추와 "다음 할 일" 한 줄
  function drawFeats() {
    A.checkDay();
    var box = $('feats'); box.textContent = '';
    var nx = A.advNext(), mr = A.missionReady(), rr = A.roadReady();
    [{ id: 'adv', e: '🗺️', n: '모험', dot: 0 }, { id: 'missions', e: '📋', n: '미션', dot: mr },
     { id: 'hats', e: '🎩', n: '꾸미기', dot: 0 }, { id: 'road', e: '🛣️', n: '트로피 길', dot: rr }].forEach(function (it) {
      var b = el('button', 'opt sm ft'); b.type = 'button';
      b.appendChild(el('b', '', it.e)); b.appendChild(el('small', '', it.n));
      if (it.dot) b.appendChild(el('i', 'dot', '' + it.dot));
      b.addEventListener('click', function () { beep(600, 0.05, 'triangle'); A.Panels[it.id](); });
      box.appendChild(b);
    });
    var hint;
    if (rr) hint = '🛣️ 트로피 길에 선물이 있어요!';
    else if (mr) hint = '📋 미션 선물을 받아요!';
    else if (S.games < 2) hint = '👉 먼저 서바이벌 한 판 해 봐요!';
    else if (nx) hint = '🗺️ 모험 ' + A.advKey(nx.c, nx.s) + ' 에 도전해 봐요!';
    else {
      var ms = A.todayMissions(), left = 0;
      for (var i = 0; i < 3; i++) if (S.dmP[i] < ms[i].n) left++;
      hint = left ? '📋 오늘 미션 ' + left + '개 남았어요' : '🌟 오늘 미션 끝! 내일 또 만나요';
    }
    $('hint').textContent = hint;
  }

  function showMenu() {
    W = null; I.enable(false);
    $('result').classList.add('hide'); $('menu').classList.remove('hide');
    viewChar = S.char;
    drawMenu();
    if (!S.tut) { S.tut = true; A.storeSave(); if (!S.games) $('help').classList.remove('hide'); } // 처음 온 친구에게 조작법
  }

  function start() {
    unlock();
    if (advRun) {
      var ad = A.ADV[advRun.c], sg = ad.stages[advRun.s];
      W = A.newWorld({ mode: 'adv', map: ad.map, char: A.charById(S.char), level: A.levelOf(S.char),
        adv: { foes: sg.foes, allies: sg.allies, sub: sg.sub || '상대를 모두 퐁!' } });
      W.diff = sg.diff;
    } else {
      var map = S.map >= 0 && S.map < A.MAPS.length ? S.map : Math.floor(Math.random() * A.MAPS.length);
      W = A.newWorld({ mode: S.mode, map: map, char: A.charById(S.char), level: A.levelOf(S.char), trophies: S.trophies });
    }
    if (W.player) W.player.hatE = A.hatEmoji(); // 꾸미기 모자(혼자 할 때만 보인다)
    R.setWorld(W);
    $('menu').classList.add('hide'); $('result').classList.add('hide'); $('help').classList.add('hide');
    if ($('pnl')) $('pnl').classList.add('hide');
    I.enable(true);
    acc = 0; lastCount = 9; done = false;
  }

  function finishAdv() {
    var res = W.result, c = advRun.c, s = advRun.s, o = A.advResult(c, s, res);
    S.coins += o.coins; S.games++;
    if (res.win) S.wins++;
    A.Prog.game({ mode: 'adv', good: !!res.win, kills: res.kills });
    A.storeSave();
    $('rEmoji').textContent = res.win ? (A.ADV[c].stages[s].boss ? '👑' : '🎉') : '💪';
    $('rEmoji').insertBefore(R.pic(A.charById(S.char).emoji, 'e', 64), $('rEmoji').firstChild);
    $('rTitle').textContent = '모험 ' + A.advKey(c, s) + (res.win ? ' 클리어!' : ' 아쉬워요');
    var st = $('rStars'); st.textContent = '';
    if (res.win) for (var i = 0; i < 3; i++) st.appendChild(el('i', i < o.stars ? 'on' : '', '★'));
    $('rText').textContent = res.win ? (o.stars < 3 ? (res.hp < 0.5 ? '체력을 반 넘게 남기면 별이 하나 더!' : '1분 안에 깨면 별이 하나 더!') : '별 세 개! 최고예요!')
      : '천천히 숨었다가 하나씩 퐁 해 봐요.';
    $('rTrBox').classList.add('hide'); $('rCo').textContent = '+' + o.coins;
    var next = res.win ? (s + 1 < A.ADV[c].stages.length ? { c: c, s: s + 1 } : c + 1 < A.ADV.length ? { c: c + 1, s: 0 } : null) : null;
    $('rNew').textContent = o.hat ? '🎁 새 모자를 받았어요: ' + o.hat.e + ' ' + o.hat.name : (res.win && !next ? '🎉 모험을 모두 깼어요!' : '');
    advRun.next = next;
    $('again').textContent = next ? '다음 단계!' : '한 판 더!';
    $('back').textContent = '모험 지도';
    $('result').classList.remove('hide');
    if (res.win) tune([523, 659, 784, 1047], 110); else tune([440, 392, 349], 130);
  }

  function finish() {
    done = true; I.enable(false);
    if (advRun) { finishAdv(); return; }
    $('rStars').textContent = ''; $('rTrBox').classList.remove('hide');
    $('again').textContent = '한 판 더!'; $('back').textContent = '캐릭터 고르기';
    var res = W.result, rw = A.reward(res), before = S.trophies;
    S.trophies += rw.trophies; S.coins += rw.coins; S.games++;
    var good = res.mode === 'survival' ? res.rank === 1 : res.win;
    if (good) S.wins++;
    A.Prog.game({ mode: res.mode, good: good, kills: res.kills });
    A.storeSave();
    var emoji, title, text;
    if (res.mode === 'survival') {
      emoji = res.rank === 1 ? '🏆' : res.rank <= 3 ? '🥈' : '🐾';
      title = res.rank + '등!';
      text = res.rank === 1 ? '끝까지 남았어요. 최고예요!' : res.rank <= 3 ? '아깝다! 거의 다 왔어요.' : '다음엔 풀숲에 숨어 봐요.';
    } else {
      emoji = res.win ? '🎉' : res.draw ? '🤝' : '💪';
      title = res.win ? '우리 팀 승리!' : res.draw ? '비겼어요' : '아쉬워요';
      text = res.win ? '보석을 잘 지켰어요!' : res.draw ? '보석 수가 같았어요.' : '보석을 든 상대를 먼저 노려 봐요.';
    }
    $('rEmoji').textContent = emoji; $('rEmoji').insertBefore(R.pic(A.charById(S.char).emoji, 'e', 64), $('rEmoji').firstChild); $('rTitle').textContent = title;
    $('rText').textContent = text + '  상대를 ' + res.kills + '번 퐁!';
    $('rTr').textContent = '+' + rw.trophies; $('rCo').textContent = '+' + rw.coins;
    var news = A.CHARS.filter(function (c) { return c.unlock > before && c.unlock <= S.trophies; });
    $('rNew').textContent = news.length ? '🎁 새 친구가 열렸어요: ' + news.map(function (c) { return c.emoji + ' ' + c.name; }).join(', ') : '';
    $('result').classList.remove('hide');
    if (good) tune([523, 659, 784, 1047], 110); else tune([440, 392, 349], 130);
  }

  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (t - last) / 1000 || 0);
    last = t;
    if (A.MP && A.MP.active) { A.MP.frame(t, dt); return; }
    if (!W) return;
    var inp = I.read(R.pscreen);
    if (W.state !== 'over') {
      acc += dt;
      var n = 0;
      while (acc >= 1 / 60 && n < 6) { A.step(W, 1 / 60, inp); inp.fire = null; inp.sup = null; acc -= 1 / 60; n++; }
      if (n === 6) acc = 0;
    }
    for (var i = 0; i < W.events.length; i++) { R.onEvent(W.events[i], W); sound(W.events[i], W); count(W.events[i], W); }
    W.events.length = 0;
    if (W.state === 'count') {
      var c = Math.ceil(W.countT - 0.3);
      if (c !== lastCount) { lastCount = c; if (c > 0) beep(440, 0.12, 'triangle', 0.07); else beep(880, 0.3, 'triangle', 0.08); }
    }
    R.draw(W, inp, t / 1000, dt);
    if (W.state === 'over' && !done) finish();
  }

  R.init($('cv'));
  I.attach($('cv'));
  $('go').addEventListener('click', function () { advRun = null; start(); });
  $('again').addEventListener('click', function () {
    if (advRun && advRun.next) advRun = { c: advRun.next.c, s: advRun.next.s };
    start();
  });
  $('back').addEventListener('click', function () {
    var wasAdv = advRun; advRun = null; showMenu();
    if (wasAdv) A.Panels.adv(wasAdv.next ? wasAdv.next.c : wasAdv.c);
  });
  function startAdv(c, s) { advRun = { c: c, s: s }; start(); }
  $('snd').addEventListener('click', function () { S.sound = !S.sound; A.storeSave(); drawMenu(); beep(660, 0.08, 'triangle'); });
  $('helpb').addEventListener('click', function () { $('help').classList.remove('hide'); });
  $('helpx').addEventListener('click', function () { $('help').classList.add('hide'); });
  $('mpb').addEventListener('click', function () { if (window.Net && Net.ok && A.MP) { unlock(); A.MP.open(); } else beep(130, 0.08, 'square', 0.04); });
  A.UI = { beep: beep, tune: tune, sound: sound, showMenu: showMenu, unlock: unlock, startAdv: startAdv, drawMenu: drawMenu };
  showMenu();
  requestAnimationFrame(frame);
})();
