// 동물 대전 — 친구와 같이 하기(둘이 실시간).
// 방장 기기가 판을 돌리고(world.js 그대로), 손님은 조작만 보내고 방장이 보내 주는 상태를 받아 그린다.
// 손님 화면은 받은 상태 두 장 사이를 이어 그리고(보간), 자기 캐릭터는 먼저 움직여 보인다(예측).
// 방 자료: rooms/<번호>/h = 방장 { meta, init, sig, d },  rooms/<번호>/g = 손님 { info, sig, d }
(function () {
  var A = globalThis.Arena, R = A.Render, I = A.Input, T = A.TILE;
  var MP = (A.MP = { active: false });
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  var STALE = 10 * 60 * 1000;   // 이보다 오래 소식 없는 방은 없는 방으로 본다
  var LOBBY_LOST = 6000, PLAY_LOST = 5000, FN = 13;
  var ICONS = A.CHARS.map(function (c) { return c.atk.icon; }).concat(['❄️', '💦']);
  var MODES = [
    { mode: 'survival', same: true, emoji: '👑', name: '서바이벌', text: '둘 + 컴퓨터 8' },
    { mode: 'gem', same: true, emoji: '🤝', name: '보석 한 팀', text: '둘이 같은 팀' },
    { mode: 'gem', same: false, emoji: '⚔️', name: '보석 맞대결', text: '서로 다른 팀' }
  ];
  var Rm = null;   // 지금 들어가 있는 방
  var Ss = null;   // 지금 하고 있는 판
  var code = '';

  function S() { return A.save; }
  function myName() { var n = (Net.me().name || '').slice(0, 8); return n || (Rm && Rm.role === 'g' ? '친구2' : '친구1'); }
  function peerName() { var p = Rm && Rm.peer; return (p && p.name) || (Rm && Rm.role === 'g' ? '친구1' : '친구2'); }
  function path(sub) { return 'rooms/' + Rm.id + (sub ? '/' + sub : ''); }
  function quiet() {}

  // ---------- 방 자료 ----------
  function metaObj() {
    return { id: Net.me().id, name: myName(), char: S().char, lv: A.levelOf(S().char), mode: Rm.opt.mode, same: Rm.opt.same ? 1 : 0, map: Rm.opt.map,
      state: Rm.state, game: Rm.game, t: Date.now() };
  }
  function infoObj() {
    return { id: Net.me().id, sid: Rm.sid, name: myName(), char: S().char, lv: A.levelOf(S().char), ready: Rm.ready ? 1 : 0, state: Rm.state, mv: A.MAPS.length, t: Date.now() };
  }
  function beat() {
    if (!Rm) return;
    if (Rm.role === 'h') Net.put(path('h/meta'), metaObj()).catch(quiet);
    else Net.put(path('g/info'), infoObj()).catch(quiet);
  }
  function tick() {
    if (!Rm) return;
    if (Rm.link) Rm.link.tick();
    var lk = linkText();
    if ($('mpLink').textContent !== lk) $('mpLink').textContent = lk;
    // 방 화면에서 상대 소식이 끊겼는지 본다(판 중에는 frame 에서 본다)
    if (Rm.peer && !(Ss && !Ss.done) && performance.now() - Rm.peerSeen > LOBBY_LOST) {
      if (Rm.role === 'h') guestGone(); else hostGone('방장이 나갔어요.');
    }
  }
  function linkText() {
    if (!Rm || !Rm.peer || !Rm.link) return '';
    var m = Rm.link.mode;
    return m === 'direct' ? '⚡ 직접 연결' : m === 'relay' ? '☁️ 경유 연결' : '🔄 연결 중…';
  }
  function mkLink() { return A.Link(Rm.id, Rm.role, onData, function () { tick(); }); }

  function enter() {
    Rm.watch = Net.listen(path(Rm.role === 'h' ? 'g' : 'h'), onPeer);
    Rm.hb = setInterval(beat, 2000);
    Rm.tk = setInterval(tick, 250);
    if (Rm.role === 'g') Rm.link = mkLink();
    showRoom();
  }
  function newRoom(id, role) {
    return { id: id, role: role, sid: Math.random().toString(36).slice(2, 8), opt: { mode: 'survival', same: true, map: -1 }, state: 'lobby', game: 0,
      ready: false, peer: null, peerSeen: 0, peerT: 0, peerKey: '', link: null, watch: null, hb: 0, tk: 0, inN: 0 };
  }

  function create() {
    setErr('방을 만드는 중…');
    var tryId = function (n) {
      var id = '' + (1000 + Math.floor(Math.random() * 9000));
      return Net.get('rooms/' + id + '/h/meta').then(function (m) {
        if (m && m.t && Date.now() - m.t < STALE && n < 8) return tryId(n + 1);
        Rm = newRoom(id, 'h');
        return Net.put('rooms/' + id, { h: { meta: metaObj() } }).then(enter);
      });
    };
    tryId(0).catch(function () { Rm = null; setErr('연결이 안 돼요. 잠시 뒤 다시 해 봐요.'); });
  }
  function join(id) {
    setErr('방을 찾는 중…');
    Net.get('rooms/' + id).then(function (v) {
      var m = v && v.h && v.h.meta;
      if (!m || !m.t || Date.now() - m.t > STALE) { code = ''; paintCode(); return setErr('그런 방이 없어요. 번호를 다시 봐요.'); }
      var gi = v.g && v.g.info;
      if (gi && gi.t && Date.now() - gi.t < 8000 && Math.abs(Date.now() - m.t) < 8000) { code = ''; paintCode(); return setErr('방이 꽉 찼어요.'); }
      Rm = newRoom(id, 'g');
      Rm.peer = m; Rm.peerSeen = performance.now(); Rm.game = m.game || 0;
      Rm.opt = { mode: m.mode, same: !!m.same, map: m.map };
      return Net.put('rooms/' + id + '/g', { info: infoObj() }).then(enter);
    }).catch(function () { Rm = null; setErr('연결이 안 돼요. 잠시 뒤 다시 해 봐요.'); });
  }

  // 상대 쪽 자리가 바뀔 때마다 온다.
  function onPeer(val) {
    if (!Rm) return;
    var now = performance.now(), key;
    if (Rm.role === 'h') {
      var gi = val && val.info;
      if (!gi) { if (Rm.peer) guestGone(); return; }
      if (!Rm.peer || Rm.peer.sid !== gi.sid) { // 새 손님
        if (Rm.link) Rm.link.close();
        Rm.peer = gi; Rm.peerSeen = now;
        Rm.link = mkLink(); Rm.link.connect();
      }
      if (gi.t !== Rm.peerT) { Rm.peerT = gi.t; Rm.peerSeen = now; }
      Rm.peer = gi;
      Rm.link.peer(val);
      key = [gi.sid, gi.name, gi.char, gi.ready].join('|');
    } else {
      var m = val && val.meta;
      if (!m) { hostGone('방장이 나갔어요.'); return; }
      if (m.t !== Rm.peerT) { Rm.peerT = m.t; Rm.peerSeen = now; }
      Rm.peer = m; Rm.opt = { mode: m.mode, same: !!m.same, map: m.map };
      Rm.link.peer(val);
      if (!Ss && Rm.ready && m.state === 'play' && m.game > Rm.game && val.init && val.init.game === m.game) {
        var init; try { init = JSON.parse(val.init.z); } catch (e) { init = null; }
        if (init) { startGuest(init, m.game); return; }
      }
      key = [m.name, m.char, m.mode, m.same, m.map].join('|');
    }
    if (key !== Rm.peerKey) { Rm.peerKey = key; if (!Ss) drawRoom(); }
  }

  function guestGone() {
    if (!Rm || !Rm.peer) return;
    Rm.peer = null; Rm.peerKey = '';
    if (Rm.link) { Rm.link.close(); Rm.link = null; }
    Net.del(path('g')).catch(quiet);
    if (!Ss) drawRoom();
  }
  function hostGone(text) {
    if (!Rm) return;
    var msg = text;
    leave(true);
    notice(msg);
  }

  // 방에서 나간다. 방장이면 방을 통째로, 손님이면 자기 자리만 지운다.
  function leave(keepScreen) {
    if (Rm) {
      clearInterval(Rm.hb); clearInterval(Rm.tk);
      if (Rm.watch) Rm.watch.close();
      if (Rm.link) Rm.link.close();
      Net.del(Rm.role === 'h' ? path() : path('g')).catch(quiet);
    }
    Rm = null; Ss = null; MP.active = false;
    I.enable(false);
    $('mpres').classList.add('hide'); $('netpill').classList.add('hide'); $('mp').classList.add('hide');
    A.UI.showMenu();
    if (!keepScreen) code = '';
  }
  window.addEventListener('pagehide', function () {
    if (Rm) { try { Net.del(Rm.role === 'h' ? path() : path('g')).catch(quiet); } catch (e) {} }
  });

  // ---------- 화면: 들어가기 ----------
  function setErr(s) { $('mpErr').textContent = s || ''; }
  function paintCode() {
    var cells = $('mpCode').children;
    for (var i = 0; i < 4; i++) { cells[i].textContent = code[i] || ''; cells[i].className = i < code.length ? 'f' : ''; }
  }
  function buildPad() {
    var pad = $('mpPad');
    if (pad.children.length) return;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].forEach(function (k) {
      var b = el('button', k ? '' : 'none', k); b.type = 'button';
      if (k) b.addEventListener('click', function () {
        if (Rm) return;
        A.UI.beep(600, 0.04, 'triangle');
        if (k === '⌫') code = code.slice(0, -1); else if (code.length < 4) code += k;
        setErr(''); paintCode();
        if (code.length === 4) join(code);
      });
      pad.appendChild(b);
    });
  }
  MP.open = function () {
    buildPad();
    code = ''; paintCode(); setErr('');
    $('mpLink').textContent = '';
    $('mpEntry').classList.remove('hide'); $('mpRoom').classList.add('hide');
    $('mp').classList.remove('hide');
  };

  // ---------- 화면: 방 ----------
  function showRoom() {
    $('mpEntry').classList.add('hide'); $('mpRoom').classList.remove('hide'); $('mp').classList.remove('hide');
    $('mpres').classList.add('hide'); $('netpill').classList.add('hide');
    drawRoom();
  }
  function who(emoji, name, state, cls) {
    var c = el('div', 'who ' + (cls || ''));
    c.appendChild(R.pic(emoji, 'e', 44));
    var d = el('div');
    d.appendChild(el('b', '', name)); d.appendChild(el('small', '', state));
    c.appendChild(d);
    return c;
  }
  function changed() { // 내가 고른 것이 바뀌었으면 곧바로 알린다
    beat(); drawRoom();
  }
  function drawRoom() {
    if (!Rm) return;
    var host = Rm.role === 'h', p = Rm.peer, s = S();
    $('mpNo').textContent = Rm.id;
    var box = $('mpWho'); box.textContent = '';
    var mine = who(A.charById(s.char).emoji, myName() + ' (나)', host ? '방장' : Rm.ready ? '준비 완료!' : '고르는 중', 'me');
    var other = p ? who(A.charById(p.char).emoji, peerName(), host ? (p.ready ? '준비 완료!' : '고르는 중') : '방장', '')
      : who('❔', '친구를 기다려요', '방 번호를 알려 줘요', 'wait');
    box.appendChild(host ? mine : other); box.appendChild(host ? other : mine);

    var cs = $('mpChars'); cs.textContent = '';
    A.CHARS.forEach(function (ch) {
      var open = A.isOpen(ch), b = el('button', 'ch' + (ch.id === s.char ? ' on' : '') + (open ? '' : ' lock')); b.type = 'button';
      b.appendChild(R.pic(ch.emoji, 'e', 48));
      if (!open) b.appendChild(el('span', 'lk', '🔒'));
      b.disabled = !open || (!host && Rm.ready);
      b.addEventListener('click', function () { s.char = ch.id; A.storeSave(); A.UI.beep(600, 0.05, 'triangle'); changed(); });
      cs.appendChild(b);
    });

    var mo = $('mpModes'); mo.textContent = '';
    MODES.forEach(function (md) {
      var on = Rm.opt.mode === md.mode && (md.mode === 'survival' || !!Rm.opt.same === md.same);
      var b = el('button', 'opt' + (on ? ' on' : '')); b.type = 'button'; b.disabled = !host;
      b.appendChild(el('b', '', md.emoji + ' ' + md.name)); b.appendChild(el('small', '', md.text));
      b.addEventListener('click', function () { Rm.opt.mode = md.mode; Rm.opt.same = md.same; A.UI.beep(600, 0.05, 'triangle'); changed(); });
      mo.appendChild(b);
    });
    var mp = $('mpMaps'); mp.textContent = '';
    [{ emoji: '🎲', name: '아무 곳' }].concat(A.MAPS).forEach(function (md, i) {
      var b = el('button', 'opt sm' + (Rm.opt.map === i - 1 ? ' on' : '')); b.type = 'button'; b.disabled = !host;
      b.appendChild(el('b', '', md.emoji)); b.appendChild(el('small', '', md.name));
      b.addEventListener('click', function () { Rm.opt.map = i - 1; A.UI.beep(600, 0.05, 'triangle'); changed(); });
      mp.appendChild(b);
    });
    $('mpHint').textContent = host ? '놀이 방법과 맵은 방장이 골라요' : '방장이 고른 놀이 방법과 맵이에요';
    var go = $('mpGo');
    if (host) {
      go.textContent = !p ? '친구를 기다려요…' : p.ready ? '시작!' : '친구가 준비하면 시작해요';
      go.disabled = !(p && p.ready);
    } else {
      go.textContent = Rm.ready ? '준비 완료! (다시 누르면 취소)' : '준비!';
      go.disabled = false;
    }
    go.classList.toggle('wait', go.disabled || (!host && Rm.ready));
  }
  function goClick() {
    if (!Rm) return;
    A.UI.unlock();
    if (Rm.role === 'g') { Rm.ready = !Rm.ready; A.UI.beep(Rm.ready ? 880 : 440, 0.08, 'triangle'); changed(); return; }
    if (Rm.peer && Rm.peer.ready) startHost();
  }

  // ---------- 판: 공통 ----------
  function begin(W, role) {
    Ss = { role: role, W: W, clock: 0, acc: 0, done: false, lastCount: 9, peerPt: 0, peerPtAt: 0 };
    if (Rm.link) Rm.link.lastRx = performance.now(); // 방 화면에 있는 동안은 주고받은 것이 없으니, 여기서부터 다시 센다
    R.setWorld(W);
    $('mp').classList.add('hide'); $('menu').classList.add('hide'); $('mpres').classList.add('hide');
    $('netpill').classList.remove('hide');
    I.enable(true);
    MP.active = true;
    return Ss;
  }
  function countBeep(W) {
    if (W.state !== 'count') return;
    var c = Math.ceil(W.countT - 0.3);
    if (c !== Ss.lastCount) { Ss.lastCount = c; if (c > 0) A.UI.beep(440, 0.12, 'triangle', 0.07); else A.UI.beep(880, 0.3, 'triangle', 0.08); }
  }
  function ping(msg, now) { // 서로 시각을 되돌려 보내 왕복 시간을 잰다
    if (msg.pt) { Ss.peerPt = msg.pt; Ss.peerPtAt = now; }
    if (msg.pe && Rm.link) {
      var rtt = now - msg.pe - (msg.ph || 0);
      if (rtt >= 0 && rtt < 5000) Rm.link.rtt = Rm.link.rtt ? Rm.link.rtt + (rtt - Rm.link.rtt) * 0.2 : rtt;
    }
  }
  function stamp(msg, now) {
    msg.pt = Math.round(now);
    if (Ss.peerPt) { msg.pe = Ss.peerPt; msg.ph = Math.round(now - Ss.peerPtAt); }
    return msg;
  }
  function pill() {
    var lk = Rm && Rm.link, s;
    if (!lk) s = '친구 없음';
    else s = (lk.mode === 'direct' ? '⚡ 직접' : lk.mode === 'relay' ? '☁️ 경유' : '🔄 연결 중') + (lk.rtt ? ' · ' + Math.round(lk.rtt) + 'ms' : '');
    if ($('netpill').textContent !== s) $('netpill').textContent = s;
  }
  var toastT = 0;
  function toast(s) {
    var t = $('mptoast');
    t.textContent = s; t.classList.remove('hide');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.add('hide'); }, 3000);
  }
  function notice(s) { $('mpmsgText').textContent = s; $('mpmsg').classList.remove('hide'); }

  function onData(msg) {
    if (!Rm || !Ss || !msg || msg.gm !== Rm.game) return;
    if (Ss.role === 'h') hostData(msg); else guestData(msg);
  }

  // ---------- 판: 방장 ----------
  function startHost() {
    var s = S(), p = Rm.peer;
    // 친구 기기가 옛 판(맵 3개)이면 그 친구가 아는 맵 안에서만 고른다
    var nm = Math.min(A.MAPS.length, p && p.mv ? p.mv : 3);
    var map = Rm.opt.map >= 0 && Rm.opt.map < nm ? Rm.opt.map : Math.floor(Math.random() * nm);
    var W = A.newWorld({ mode: Rm.opt.mode, map: map, char: A.charById(s.char), level: A.levelOf(s.char), trophies: s.trophies,
      mp: { char: A.charById(p.char), level: Math.max(1, Math.min(A.MAX_LEVEL, p.lv | 0 || 1)), name: peerName(), same: Rm.opt.same } });
    Rm.game++; Rm.state = 'play';
    var init = { mode: W.mode, map: map, me: W.guest.id, host: W.player.id,
      f: W.fighters.map(function (f) { return [f.ch.id, f.lv, f.team, f === W.player ? myName() : f.name, Math.round(f.x), Math.round(f.y), f.maxHp]; }) };
    Net.put(path('h/init'), { game: Rm.game, z: JSON.stringify(init) }).then(beat, quiet);
    var ss = begin(W, 'h');
    ss.seq = 0; ss.sendAt = 0; ss.ev = []; ss.evId = 0; ss.gN = 0; ss.fc = 0; ss.sc = 0;
  }
  function hostData(msg) {
    if (msg.n <= Ss.gN) return;
    Ss.gN = msg.n;
    var g = Ss.W.guest;
    if (!g.remote && !Ss.done) { g.remote = true; toast('친구가 돌아왔어요!'); }
    g.inp.mx = +msg.mx || 0; g.inp.my = +msg.my || 0;
    if (msg.fc !== Ss.fc) { Ss.fc = msg.fc; g.inp.fire = msg.fa === 9 ? { auto: true } : { ang: +msg.fa || 0 }; }
    if (msg.sc !== Ss.sc) { Ss.sc = msg.sc; g.inp.sup = msg.sa === 9 ? { auto: true } : { ang: +msg.sa || 0 }; }
    ping(msg, performance.now());
  }
  function idx(f) { return f ? f.id : -1; }
  var SKIP = { shoot: 1, puff: 1, bounce: 1, empty: 1, end: 1 };
  function encEvent(e) {
    return { i: ++Ss.evId, c: r2(Ss.clock), k: e.k, x: Math.round(e.x), y: Math.round(e.y), to: idx(e.to), by: idx(e.by), who: idx(e.who),
      v: e.dmg || e.amt || (e.rad ? Math.round(e.rad) : 0), b: e.broke ? 1 : 0, tm: e.team === undefined ? -1 : e.team };
  }
  function mkRes(W) {
    var r = W.result;
    return { team: r.team === undefined ? -1 : r.team, draw: r.draw ? 1 : 0,
      rk: W.fighters.map(function (f) { return W.mode === 'survival' && f.alive ? 1 : f.rank; }),
      kl: W.fighters.map(function (f) { return f.kills; }), gm: W.fighters.map(function (f) { return f.gems; }),
      lost: W.guest.remote ? 0 : 1 };
  }
  function snap(W) {
    var f = [], b = [], l = [], cu = [], g = [], cr = [], i, q;
    for (i = 0; i < W.fighters.length; i++) {
      q = W.fighters[i];
      f.push(r1(q.x), r1(q.y), r2(q.ang), Math.round(q.hp), q.maxHp,
        (q.alive ? 1 : 0) | (q.inBush ? 2 : 0) | (q.reveal > 0 ? 4 : 0) | (q.invis > 0 ? 8 : 0) | (q.shield > 0 ? 16 : 0) | (q.slow > 0 ? 32 : 0) |
        (q.inv > 0 ? 64 : 0) | (q.fogged ? 128 : 0) | (q.dash ? 256 : 0),
        Math.round(q.ammo * 10), Math.round(q.sup * 100), q.cubes, q.gems, q.kills, Math.round(Math.max(0, q.respawn) * 10), q.rank);
    }
    for (i = 0; i < W.bullets.length; i++) {
      q = W.bullets[i];
      if (q.lob) l.push(Math.round(q.x0), Math.round(q.y0), Math.round(q.x1), Math.round(q.y1), r2(q.t), q.dur, Math.round(q.rad), q.team);
      else b.push(r1(q.x), r1(q.y), Math.round(q.vx), Math.round(q.vy), q.r, q.team, Math.max(0, ICONS.indexOf(q.icon)));
    }
    for (i = 0; i < W.cubes.length; i++) cu.push(Math.round(W.cubes[i].x), Math.round(W.cubes[i].y));
    for (i = 0; i < W.gems.length; i++) g.push(Math.round(W.gems[i].x), Math.round(W.gems[i].y));
    for (i = 0; i < W.crates.length; i++) cr.push(W.crates[i], Math.round(W.crate[W.crates[i]]));
    var win = Rm.link.mode === 'direct' ? 0.6 : 2.5;
    while (Ss.ev.length && Ss.ev[0].c < Ss.clock - win) Ss.ev.shift();
    var s = { gm: Rm.game, n: ++Ss.seq, c: r2(Ss.clock * 10) / 10, st: W.state === 'count' ? 0 : W.state === 'play' ? 1 : 2, ct: r2(W.countT), t: r2(W.t),
      fg: Math.round(Math.min(99999, W.fogR)), tg: W.teamGems, ht: W.holdTeam, hT: r1(W.holdT), tl: Math.round(W.timeLeft || 0), en: W.result ? 1 : 0,
      f: f, b: b, l: l, cu: cu, g: g, cr: cr, e: Ss.ev };
    s.c = Math.round(Ss.clock * 1000) / 1000;
    if (W.result) s.res = mkRes(W);
    return stamp(s, performance.now());
  }

  function hostFrame(t, dt) {
    var ss = Ss, W = ss.W, now = performance.now(), i;
    ss.clock += dt;
    var inp = I.read(R.pscreen);
    if (W.state !== 'over') {
      ss.acc += dt;
      var n = 0;
      while (ss.acc >= 1 / 60 && n < 6) { A.step(W, 1 / 60, inp); inp.fire = null; inp.sup = null; ss.acc -= 1 / 60; n++; }
      if (n === 6) ss.acc = 0;
    }
    for (i = 0; i < W.events.length; i++) {
      var e = W.events[i];
      R.onEvent(e, W); A.UI.sound(e, W);
      if (!SKIP[e.k]) ss.ev.push(encEvent(e));
    }
    W.events.length = 0;
    countBeep(W);
    // 친구 소식이 5초 넘게 없으면 컴퓨터가 이어받는다
    var lk = Rm.link, g = W.guest;
    var seen = Math.max(Rm.peerSeen, lk ? lk.lastRx : 0);
    if (g.remote && !ss.done && (!Rm.peer || now - seen > PLAY_LOST)) {
      g.remote = false; g.inp.mx = g.inp.my = 0; g.inp.fire = g.inp.sup = null;
      toast('친구 연결이 끊겼어요. 컴퓨터가 이어서 해요.');
    }
    if (lk) {
      if (lk.mode === 'direct' && lk.lastRx && now - lk.lastRx > 2500) lk.demote();
      if (lk.mode !== 'wait' && now >= ss.sendAt && lk.ready()) {
        ss.sendAt = now + (W.state === 'over' ? 400 : lk.mode === 'direct' ? 50 : 0);
        lk.send(snap(W));
      }
    }
    R.draw(W, inp, t / 1000, dt);
    if (W.state === 'over' && !ss.done) showResult(W, mkRes(W));
  }

  // ---------- 판: 손님 ----------
  function startGuest(init, game) {
    var map = A.buildMap(A.MAPS[init.map]), n = map.w * map.h, i;
    var W = { mode: init.mode, map: map, mapIndex: init.map, crate: new Float32Array(n), crates: map.crates.slice(), t: 0, state: 'count', countT: 3.3,
      fighters: [], bullets: [], cubes: [], gems: [], events: [], navVer: 0, diff: 0, player: null, ending: -1, result: null, teamGems: [0, 0],
      holdTeam: -1, holdT: 0, cx: map.w * T / 2, cy: map.h * T / 2, fogR: 1e9, bases: null };
    for (i = 0; i < W.crates.length; i++) W.crate[W.crates[i]] = 1800;
    if (init.mode === 'gem') W.bases = [{ x: W.cx, y: (map.h - 3.5) * T }, { x: W.cx, y: 3.5 * T }];
    init.f.forEach(function (a, k) {
      var ch = A.charById(a[0]);
      W.fighters.push({ id: k, ch: ch, lv: a[1], team: a[2], name: k === init.me ? '나' : a[3], x: a[4], y: a[5], maxHp: a[6], hp: a[6], r: 17,
        speed: ch.speed * T, ammo: 3, sup: 0, ang: Math.atan2(W.cy - a[5], W.cx - a[4]), vx: 0, vy: 0, alive: true, respawn: 0, inBush: false, reveal: 0,
        invis: 0, shield: 0, slow: 0, inv: 0, dash: null, flash: 0, kills: 0, gems: 0, cubes: 0, rank: 0, walk: 0, fogged: false, isPlayer: k === init.me });
    });
    W.player = W.fighters[init.me];
    W.humans = [W.fighters[init.host], W.player];
    Rm.game = game; Rm.state = 'play'; beat();
    var ss = begin(W, 'g');
    ss.snaps = []; ss.off = null; ss.lastN = 0; ss.evSeen = 0; ss.evQ = []; ss.iv = 0.06;
    ss.pred = { x: W.player.x, y: W.player.y, r: 17 };
    ss.fc = 0; ss.fa = 0; ss.sc = 0; ss.sa = 0; ss.key = ''; ss.sentAt = 0; ss.t0 = performance.now();
  }
  function guestData(msg) {
    var ss = Ss;
    if (!msg.f || msg.n <= ss.lastN) return;
    ss.lastN = msg.n;
    var nowS = performance.now() / 1000, sample = nowS - msg.c;
    ss.off = ss.off === null ? sample : Math.min(sample, ss.off + 0.004); // 가장 빨리 온 것 기준으로 방장 시계를 맞춘다
    if (ss.snaps.length) { var d = msg.c - ss.snaps[ss.snaps.length - 1].c; if (d > 0 && d < 2) ss.iv += (d - ss.iv) * 0.2; }
    ss.snaps.push(msg);
    if (ss.snaps.length > 40) ss.snaps.shift();
    var ev = msg.e || [];
    for (var i = 0; i < ev.length; i++) if (ev[i].i > ss.evSeen) { ss.evSeen = ev[i].i; ss.evQ.push(ev[i]); }
    ping(msg, performance.now());
  }
  function lerpAng(a, b, k) { var d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return a + d * k; }
  function resFor(W, res) { // 방장이 보낸 결과를 내 눈으로 바꾼다
    var me = W.player;
    return { mode: W.mode, rank: res.rk[me.id], win: W.mode === 'survival' ? res.rk[me.id] === 1 : res.team === me.team, draw: !!res.draw, kills: res.kl[me.id], team: res.team };
  }
  // 받은 상태 a(와 그다음 b) 사이, a 에서 tb 초 지난 모습을 그림용 판에 옮긴다.
  function applySnap(W, a, b, k, tb, last, dt) {
    var F = W.fighters, i, o, f, fl, me = W.player;
    W.state = a.st === 0 ? 'count' : a.st === 1 ? 'play' : 'over';
    W.countT = a.ct - (a.st === 0 ? tb : 0);
    W.t = a.t + (a.st === 1 ? tb : 0);
    W.fogR = a.fg >= 99999 ? 1e9 : (b ? a.fg + (b.fg - a.fg) * k : a.fg);
    W.teamGems = a.tg || [0, 0]; W.holdTeam = a.ht; W.holdT = a.hT - (a.ht >= 0 ? tb : 0); W.timeLeft = a.tl;
    W.ending = a.en ? 1 : -1;
    if (a.res && !W.result) { W.result = resFor(W, a.res); W.resRaw = a.res; }
    var span = b ? Math.max(0.001, b.c - a.c) : 1;
    for (i = 0; i < F.length; i++) {
      f = F[i]; o = i * FN;
      var src = f === me ? last : a; // 내 것은 가장 새 상태를 쓴다
      fl = src.f[o + 5];
      var ax = a.f[o], ay = a.f[o + 1], x = ax, y = ay, ang = a.f[o + 2];
      f.vx = f.vy = 0;
      if (b && ((a.f[o + 5] ^ b.f[o + 5]) & 1) === 0) {
        var bx = b.f[o], by = b.f[o + 1];
        if (Math.abs(bx - ax) + Math.abs(by - ay) < 240) {
          x = ax + (bx - ax) * k; y = ay + (by - ay) * k; ang = lerpAng(ang, b.f[o + 2], k);
          f.vx = (bx - ax) / span; f.vy = (by - ay) / span;
        }
      }
      if (f !== me) { f.x = x; f.y = y; f.ang = ang; }
      f.sx = x; f.sy = y; f.sang = ang;
      f.hp = src.f[o + 3]; f.maxHp = src.f[o + 4];
      f.alive = !!(fl & 1); f.inBush = !!(fl & 2); f.reveal = fl & 4 ? 1 : 0; f.invis = fl & 8 ? 1 : 0; f.shield = fl & 16 ? 1 : 0;
      f.slow = fl & 32 ? 1 : 0; f.inv = fl & 64 ? 1 : 0; f.fogged = !!(fl & 128); f.dash = fl & 256 ? f.dash || {} : null;
      f.ammo = src.f[o + 6] / 10; f.sup = src.f[o + 7] / 100; f.cubes = src.f[o + 8]; f.gems = src.f[o + 9]; f.kills = src.f[o + 10];
      f.respawn = src.f[o + 11] / 10; f.rank = src.f[o + 12];
      if (f.flash > 0) f.flash -= dt;
      if (Math.abs(f.vx) + Math.abs(f.vy) > 20) f.walk += dt * 10;
    }
    for (i = 0; i < W.crates.length; i++) W.crate[W.crates[i]] = 0;
    W.crates.length = 0;
    var cr = a.cr || [];
    for (i = 0; i < cr.length; i += 2) { W.crates.push(cr[i]); W.crate[cr[i]] = cr[i + 1]; }
    var B = W.bullets; B.length = 0;
    var ab = a.b || [], al = a.l || [];
    for (i = 0; i < ab.length; i += 7)
      B.push({ x: ab[i] + ab[i + 2] * tb, y: ab[i + 1] + ab[i + 3] * tb, r: ab[i + 4], team: ab[i + 5], icon: ICONS[ab[i + 6]] });
    for (i = 0; i < al.length; i += 8) {
      var p = Math.min(1, (al[i + 4] + tb) / al[i + 5]);
      B.push({ lob: true, x: al[i] + (al[i + 2] - al[i]) * p, y: al[i + 1] + (al[i + 3] - al[i + 1]) * p, h: Math.sin(p * Math.PI) * 70,
        x1: al[i + 2], y1: al[i + 3], rad: al[i + 6], team: al[i + 7], icon: '💦', r: 12 });
    }
    W.cubes.length = 0; W.gems.length = 0;
    var cu = a.cu || [], g = a.g || [];
    for (i = 0; i < cu.length; i += 2) W.cubes.push({ x: cu[i], y: cu[i + 1] });
    for (i = 0; i < g.length; i += 2) W.gems.push({ x: g[i], y: g[i + 1] });
  }
  function decEvent(W, e) {
    var F = W.fighters;
    return { k: e.k, x: e.x, y: e.y, to: F[e.to], by: F[e.by], who: F[e.who], dmg: e.v, amt: e.v, rad: e.v, broke: !!e.b, team: e.tm };
  }

  function guestFrame(t, dt) {
    var ss = Ss, W = ss.W, me = W.player, lk = Rm.link, now = performance.now(), nowS = now / 1000;
    ss.clock += dt;
    var inp = I.read(R.pscreen);
    // 조작 보내기: 이동은 지금 값, 발사·필살기는 횟수(놓쳐도 다음 것에 실려 간다)
    if (inp.fire) { ss.fc++; ss.fa = inp.fire.auto ? 9 : r2(inp.fire.ang); if (me.alive && me.ammo >= 1 && W.state === 'play') A.UI.beep(520, 0.08, 'square', 0.035, 240); }
    if (inp.sup) { ss.sc++; ss.sa = inp.sup.auto ? 9 : r2(inp.sup.ang); }
    var msg = { gm: Rm.game, mx: r2(inp.mx), my: r2(inp.my), fc: ss.fc, fa: ss.fa, sc: ss.sc, sa: ss.sa };
    var key = msg.mx + ',' + msg.my + ',' + msg.fc + ',' + msg.sc;
    if (lk.mode !== 'wait' && lk.ready() && (key !== ss.key ? now - ss.sentAt >= (lk.mode === 'direct' ? 33 : 0) : now - ss.sentAt > 500)) {
      ss.key = key; ss.sentAt = now; msg.n = ++Rm.inN;
      lk.send(stamp(msg, now));
    }
    if (lk.mode === 'direct' && lk.lastRx && now - lk.lastRx > 2500) lk.demote();

    var n = ss.snaps.length;
    if (n) {
      var delay = lk.mode === 'direct' ? 0.1 : Math.max(0.15, Math.min(0.7, ss.iv * 2.2));
      var rc = nowS - ss.off - delay, a = null, b = null, i;
      for (i = n - 1; i >= 0; i--) if (ss.snaps[i].c <= rc) { a = ss.snaps[i]; b = ss.snaps[i + 1] || null; break; }
      if (!a) { a = ss.snaps[0]; rc = a.c; }
      var tb = Math.max(0, Math.min(0.5, rc - a.c)), k = b ? Math.min(1, (rc - a.c) / Math.max(0.001, b.c - a.c)) : 0;
      var last = ss.snaps[n - 1];
      applySnap(W, a, b, k, tb, last, dt);

      // 내 캐릭터는 먼저 움직여 보이고, 방장이 알려 준 자리 쪽으로 조금씩 맞춘다
      var o = me.id * FN, sx = last.f[o], sy = last.f[o + 1], P = ss.pred;
      if (!me.alive || me.dash || W.state !== 'play') { P.x = sx; P.y = sy; me.ang = last.f[o + 2]; }
      else {
        var mx = inp.mx, my = inp.my, l = Math.hypot(mx, my);
        if (l > 1) { mx /= l; my /= l; l = 1; }
        var sp = me.speed * (me.slow ? 0.55 : 1) * (me.invis ? 1.3 : 1);
        if (l > 0.05) { A.moveF(W, P, mx * sp * dt, my * sp * dt); me.ang = Math.atan2(my, mx); me.walk += dt * 10; }
        else { mx = my = 0; me.ang = lerpAng(me.ang, last.f[o + 2], Math.min(1, dt * 10)); }
        var lag = Math.min(0.6, (lk.rtt || 100) / 1000 + (lk.mode === 'direct' ? 0.03 : 0.1));
        var ex = sx + mx * sp * lag - P.x, ey = sy + my * sp * lag - P.y, ed = Math.hypot(ex, ey);
        if (ed > 170) { P.x = sx; P.y = sy; }
        else if (ed > 8) { var c = Math.min(1, dt * 4); P.x += ex * c; P.y += ey * c; }
        me.vx = mx * sp; me.vy = my * sp;
      }
      me.x = P.x; me.y = P.y;

      while (ss.evQ.length && (ss.evQ[0].c <= rc || ss.evQ.length > 40)) {
        var e = decEvent(W, ss.evQ.shift());
        if (e.k === 'hit' && e.to) e.to.flash = 0.12;
        R.onEvent(e, W); A.UI.sound(e, W);
      }
    }
    countBeep(W);
    R.draw(W, inp, t / 1000, dt);

    if (!ss.done) {
      var seen = Math.max(Rm.peerSeen, lk.lastRx, ss.t0);
      if (now - seen > PLAY_LOST) { hostGone('친구 연결이 끊겼어요.'); return; }
      if (W.state === 'over' && W.resRaw) showResult(W, W.resRaw);
    }
  }

  MP.frame = function (t, dt) {
    if (!Ss || !Rm) return;
    if (Rm.link) Rm.link.tick();
    if (Ss.role === 'h') hostFrame(t, dt); else guestFrame(t, dt);
    if (Ss) pill();
  };

  // ---------- 결과 ----------
  function showResult(W, res) {
    Ss.done = true;
    I.enable(false);
    var me = W.player, own = Ss.role === 'h' ? { mode: W.mode, rank: res.rk[me.id], win: W.mode === 'survival' ? res.rk[me.id] === 1 : res.team === me.team, draw: !!res.draw, kills: res.kl[me.id] } : resFor(W, res);
    var coins = A.reward(own).coins, s = S();
    s.coins += coins; s.games++; A.storeSave();
    var emoji, title, good;
    if (W.mode === 'survival') { good = own.rank === 1; emoji = good ? '🏆' : own.rank <= 3 ? '🥈' : '🐾'; title = own.rank + '등!'; }
    else { good = own.win; emoji = own.win ? '🎉' : own.draw ? '🤝' : '💪'; title = own.win ? '우리 팀 승리!' : own.draw ? '비겼어요' : '아쉬워요'; }
    if (A.Prog) { A.Prog.game({ mode: W.mode, good: good, kills: own.kills | 0 }); A.storeSave(); } // 오늘의 미션(내 기기에만 저장)
    $('mEmoji').textContent = emoji; $('mTitle').textContent = title;
    var rows = $('mRows'); rows.textContent = '';
    W.humans.forEach(function (f) {
      var row = el('div', 'mrow' + (f === me ? ' me' : ''));
      row.appendChild(R.pic(f.ch.emoji, 'e', 36));
      var isGuest = Ss.role === 'h' ? f !== me : f === me;
      row.appendChild(el('b', '', (f === me ? myName() + ' (나)' : peerName()) + (isGuest && res.lost ? ' · 끊김' : '')));
      var sc = W.mode === 'survival' ? res.rk[f.id] + '등 · 퐁 ' + res.kl[f.id] + '번'
        : (res.draw ? '비김' : res.team === f.team ? '승리' : '패배') + ' · 퐁 ' + res.kl[f.id] + '번 · 💎' + res.gm[f.id];
      row.appendChild(el('span', 'sc', sc));
      rows.appendChild(row);
    });
    $('mCo').textContent = '+' + coins;
    $('mpres').classList.remove('hide');
    if (good) A.UI.tune([523, 659, 784, 1047], 110); else A.UI.tune([440, 392, 349], 130);
  }
  // 같은 방으로 돌아가 한 판 더.
  function again() {
    if (!Rm) return;
    Ss = null; MP.active = false;
    Rm.state = 'lobby'; Rm.ready = false; Rm.peerKey = '';
    beat();
    showRoom();
  }

  $('mpCreate').addEventListener('click', function () { if (!Rm) { A.UI.unlock(); create(); } });
  $('mpBack').addEventListener('click', function () { if (!Rm) { $('mp').classList.add('hide'); } });
  $('mpLeave').addEventListener('click', function () { leave(); });
  $('mpGo').addEventListener('click', goClick);
  $('mAgain').addEventListener('click', again);
  $('mQuit').addEventListener('click', function () { leave(); });
  $('mpmsgOk').addEventListener('click', function () { $('mpmsg').classList.add('hide'); });
})();
