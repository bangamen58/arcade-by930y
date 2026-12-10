// 점프 코스 — 코스 만들기(편집기). 격자에 블록·장치를 찍고 바로 해 본다.
(function () {
  'use strict';
  var JC = window.JC, O = window.Obby, R = JC.R, ui = JC.ui, el = ui.el, btn = ui.btn, add = ui.add;
  var cv = JC.$('cv'), box = JC.$('edui');
  var E = JC.editor = { active: false, course: null, grid: null, w: 0, h: 0, cam: { x: 0, y: 0 }, ts: 28, tool: 'draw', sel: '#', L: null, st: null };

  var PALETTE = [
    ['#', '블록'], ['=', '얇은 발판'], ['S', '출발'], ['E', '도착'], ['C', '깃발'], ['*', '별'], ['o', '코인'],
    ['^', '가시'], ['v', '천장 가시'], ['~', '용암'], ['w', '물'], ['i', '얼음'], ['>', '오른쪽 벨트'], ['<', '왼쪽 벨트'],
    ['J', '점프대'], ['F', '떨어지는 발판'], ['T', '깜빡 발판 1'], ['t', '깜빡 발판 2'],
    ['H', '옆 발판'], ['-', '옆 길'], ['V', '위아래 발판'], ['|', '위아래 길'],
    ['R', '긴 막대'], ['r', '짧은 막대'], ['m', '고슴도치'], ['A', '위 바람'], [')', '오른 바람'], ['(', '왼 바람'],
    ['U', '중력 위로'], ['D', '중력 아래로'], ['1', '순간이동 1'], ['2', '순간이동 2'], ['3', '순간이동 3'], ['4', '순간이동 4'],
    ['k', '열쇠'], ['d', '문'], ['s', '스위치'], ['b', '파란 블록'], ['B', '빨간 블록'],
    ['}', '슝 발판 ▶'], ['{', '슝 발판 ◀'], ['O', '방울']
  ];
  var ABIL = ['점프만', '2단 점프', '2단 점프 + 벽 차기', '2단 점프 + 벽 차기 + 대시'];

  E.create = function () {
    var w = 40, h = 14, map = [], y, row;
    for (y = 0; y < h; y++) {
      row = '';
      for (var x = 0; x < w; x++) row += y >= 11 ? '#' : (y === 10 && x === 2 ? 'S' : y === 10 && x === w - 3 ? 'E' : '.');
      map.push(row);
    }
    var c = { id: Date.now().toString(36), name: '내 코스 ' + (JC.my.length + 1), theme: 0, abil: 1, map: map, done: false };
    JC.my.unshift(c); JC.persistMy();
    return c;
  };

  function toGrid(map) {
    var w = 0, g = [];
    map.forEach(function (r) { if (r.length > w) w = r.length; });
    map.forEach(function (r) { var a = r.split(''); while (a.length < w) a.push('.'); g.push(a); });
    return g;
  }
  function commit(changed) {
    var c = E.course;
    c.map = E.grid.map(function (r) { return r.join(''); });
    if (changed) c.done = false;
    E.L = O.parse({ map: c.map, theme: c.theme, abil: c.abil });
    E.st = O.newState(E.L);
    clearTimeout(E.saveT);
    E.saveT = setTimeout(function () { if (!JC.persistMy()) JC.toast('저장 공간이 모자라요'); }, 400);
    paintTop();
  }
  function fitView() {
    var s = JC.size(), top = 60, bot = s.H > s.W ? 190 : 130;
    var te = box.querySelector('.edtop'), be = box.querySelector('.edbot');
    if (te && be && be.getBoundingClientRect().height > 0) { top = te.getBoundingClientRect().bottom + 8; bot = s.H - be.getBoundingClientRect().top + 8; }
    E.ts = Math.max(24, Math.min(48, (s.H - top - bot) / E.h));
    // 다 안 들어가면 땅 쪽(아래)을 먼저 보여 준다. 위쪽은 ✋ 옮기기나 두 손가락으로 본다.
    E.cam.y = Math.max(-top / E.ts, E.h - (s.H - bot) / E.ts);
    E.cam.x = Math.max(-1, Math.min(E.cam.x, E.w - 4));
  }
  E.onResize = function () { if (E.active) fitView(); };

  E.open = function (course) {
    JC.game.stop(); ui.hide(); ui.closeDialog();
    E.course = course; E.grid = toGrid(course.map); E.h = E.grid.length; E.w = E.grid[0].length;
    E.active = true; E.cam.x = -1;
    build();
    commit(false);
    box.className = 'edui on';
    fitView();
    JC.menuTheme = course.theme;
  };
  E.close = function () {
    if (!E.active) return;
    E.active = false; box.className = 'edui';
    clearTimeout(E.saveT); JC.persistMy();
  };
  // 도착까지 깼을 때 부른다
  E.markDone = function (course) { course.done = true; JC.persistMy(); return true; };

  var topName, topState, palBox;
  function paintTop() {
    if (!topName) return;
    topName.textContent = E.course.name;
    topState.textContent = E.course.done ? '✅ 완성' : '🛠️ 만드는 중';
  }
  function build() {
    box.innerHTML = '';
    var top = el('div', 'edtop');
    topName = el('div', 'edname'); topState = el('div', 'edstate');
    var mid = el('div', 'edmid'); add(mid, topName, topState);
    add(top, btn('back', '←', function () { E.close(); ui.my(); }), mid,
      btn('edb', '⚙️', settings),
      btn('edb play', '▶ 해 보기', test));
    var bot = el('div', 'edbot');
    var tools = el('div', 'edtools');
    [['draw', '✏️', '찍기'], ['erase', '🧽', '지우기'], ['move', '✋', '옮기기']].forEach(function (t) {
      var b = btn('tool' + (E.tool === t[0] ? ' on' : ''), '', function () {
        E.tool = t[0];
        Array.prototype.forEach.call(tools.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
      add(b, el('span', '', t[1]), el('span', 'lbl', ' ' + t[2]));
      add(tools, b);
    });
    palBox = el('div', 'pal');
    PALETTE.forEach(function (p) {
      var b = btn('pbtn' + (E.sel === p[0] ? ' on' : ''), '', function () {
        E.sel = p[0];
        Array.prototype.forEach.call(palBox.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        if (E.tool !== 'draw') tools.children[0].click();
      });
      add(b, R.icon(p[0], 34), el('small', '', p[1]));
      add(palBox, b);
    });
    add(bot, tools, palBox);
    add(box, top, bot);
  }

  function count(ch) { var n = 0; E.grid.forEach(function (r) { r.forEach(function (c) { if (c === ch) n++; }); }); return n; }
  function clearAll(ch, keepX, keepY) {
    for (var y = 0; y < E.h; y++) for (var x = 0; x < E.w; x++) if (E.grid[y][x] === ch && !(x === keepX && y === keepY)) { E.grid[y][x] = '.'; return true; }
    return false;
  }
  function put(x, y, ch) {
    if (x < 0 || y < 0 || x >= E.w || y >= E.h) return false;
    if (E.grid[y][x] === ch) return false;
    if (ch === 'S' || ch === 'E') { while (clearAll(ch, x, y)) { /* 하나만 둔다 */ } }
    else if (ch === '*' && count('*') >= 3) { JC.toast('별은 3개까지 놓을 수 있어요'); return false; }
    else if (ch >= '1' && ch <= '4' && count(ch) >= 2) clearAll(ch, x, y);
    else if (ch === 'k' && count('k') >= 30) { JC.toast('열쇠가 너무 많아요'); return false; }
    E.grid[y][x] = ch;
    return true;
  }
  function paintLine(x0, y0, x1, y1, ch) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), ok = false, i;
    for (i = 0; i <= n; i++) {
      var x = n ? Math.round(x0 + (x1 - x0) * i / n) : x0, y = n ? Math.round(y0 + (y1 - y0) * i / n) : y0;
      if (put(x, y, ch)) ok = true;
      if (ch === 'S' || ch === 'E' || (ch >= '1' && ch <= '4')) break;
    }
    if (ok) commit(true);
  }

  // ───────── 손가락·마우스 ─────────
  var pts = {}, np = 0, last = null, pinch = null;
  function cell(e) { return { x: Math.floor(E.cam.x + e.clientX / E.ts), y: Math.floor(E.cam.y + e.clientY / E.ts) }; }
  function clampCam() {
    var s = JC.size();
    E.cam.x = Math.max(-2, Math.min(E.w - s.W / E.ts + 2, E.cam.x));
    if (E.w + 4 < s.W / E.ts) E.cam.x = (E.w - s.W / E.ts) / 2;
    E.cam.y = Math.max(-6, Math.min(E.h - 3, E.cam.y));
  }
  cv.addEventListener('pointerdown', function (e) {
    if (!E.active) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    pts[e.pointerId] = { x: e.clientX, y: e.clientY, pan: e.button === 1 || e.button === 2 || E.tool === 'move' };
    np++;
    if (np === 2) {
      var ids = Object.keys(pts), a = pts[ids[0]], b = pts[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), ts: E.ts };
      last = null;
    } else if (np === 1 && !pts[e.pointerId].pan) {
      var c = cell(e), ch = E.tool === 'erase' ? '.' : E.sel;
      last = c; paintLine(c.x, c.y, c.x, c.y, ch);
    }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!E.active) return;
    var p = pts[e.pointerId];
    if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (np >= 2) {
      E.cam.x -= dx / E.ts / 2; E.cam.y -= dy / E.ts / 2;
      p.x = e.clientX; p.y = e.clientY;
      var ids = Object.keys(pts), a = pts[ids[0]], b = pts[ids[1]];
      if (pinch && a && b) {
        var d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        var nts = Math.max(12, Math.min(56, pinch.ts * d / pinch.d));
        var wx = E.cam.x + mx / E.ts, wy = E.cam.y + my / E.ts;
        E.ts = nts; E.cam.x = wx - mx / nts; E.cam.y = wy - my / nts;
      }
      clampCam();
    } else if (p.pan) {
      E.cam.x -= dx / E.ts; E.cam.y -= dy / E.ts; p.x = e.clientX; p.y = e.clientY; clampCam();
    } else if (last) {
      var c = cell(e);
      if (c.x !== last.x || c.y !== last.y) { paintLine(last.x, last.y, c.x, c.y, E.tool === 'erase' ? '.' : E.sel); last = c; }
    }
  });
  function up(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId]; np = Math.max(0, np - 1);
    if (np < 2) pinch = null;
    if (np === 0) last = null;
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', function (e) {
    if (!E.active) return;
    e.preventDefault();
    if (e.ctrlKey) {
      var nts = Math.max(12, Math.min(56, E.ts * (e.deltaY < 0 ? 1.1 : 0.9)));
      var wx = E.cam.x + e.clientX / E.ts, wy = E.cam.y + e.clientY / E.ts;
      E.ts = nts; E.cam.x = wx - e.clientX / nts; E.cam.y = wy - e.clientY / nts;
    } else { E.cam.x += (e.deltaX + (e.shiftKey ? 0 : e.deltaY)) / E.ts; if (e.shiftKey) E.cam.y += e.deltaY / E.ts; }
    clampCam();
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (!E.active || (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT'))) return;
    var s = 2;
    if (e.key === 'ArrowLeft') E.cam.x -= s; else if (e.key === 'ArrowRight') E.cam.x += s;
    else if (e.key === 'ArrowUp') E.cam.y -= s; else if (e.key === 'ArrowDown') E.cam.y += s; else return;
    clampCam(); e.preventDefault();
  });

  // ───────── 해 보기 · 설정 ─────────
  function test() {
    if (count('S') !== 1) { JC.toast('출발 🚩 을 하나 놓아요'); return; }
    if (count('E') < 1) { JC.toast('도착 🏁 을 놓아요'); return; }
    var c = E.course;
    E.close();
    JC.game.start({ kind: 'custom', course: c, test: true });
  }
  function resize(dw, dh) {
    var nw = Math.max(20, Math.min(150, E.w + dw)), nh = Math.max(10, Math.min(36, E.h + dh)), y;
    if (nw === E.w && nh === E.h) { JC.toast('더는 바꿀 수 없어요'); return; }
    E.grid.forEach(function (r) { while (r.length < nw) r.push('.'); r.length = nw; });
    while (E.grid.length < nh) { var row = []; for (y = 0; y < nw; y++) row.push('.'); E.grid.unshift(row); }
    while (E.grid.length > nh) E.grid.shift();
    E.w = nw; E.h = nh;
    fitView(); commit(true);
  }
  function settings() {
    var c = E.course, body = el('div', 'col setbox scroll');
    function seg(title, items, cur, fn) {
      var wrap = el('div', 'seg'); add(wrap, el('div', 'segt', title));
      var r = el('div', 'row wrap');
      items.forEach(function (name, i) {
        var b = btn('mini ' + (i === cur ? 'main' : 'alt'), name, function () { fn(i); settings(); });
        add(r, b);
      });
      add(wrap, r); add(body, wrap);
    }
    var nm = el('div', 'seg'), inp = el('input', 'name');
    inp.type = 'text'; inp.maxLength = 14; inp.value = c.name;
    inp.addEventListener('input', function () { c.name = inp.value.slice(0, 14) || '내 코스'; paintTop(); clearTimeout(E.saveT); E.saveT = setTimeout(JC.persistMy, 400); });
    add(nm, el('div', 'segt', '이름'), inp); add(body, nm);
    seg('배경', R.THEMES.map(function (t) { return t.name; }), c.theme, function (i) { c.theme = i; JC.menuTheme = i; commit(false); });
    seg('쓸 수 있는 기술', ABIL, c.abil, function (i) { c.abil = i; commit(true); });
    seg('길이 ' + E.w + '칸 · 높이 ' + E.h + '칸', ['길게 +10', '짧게 −10', '높게 +2', '낮게 −2'], -1, function (i) { resize(i === 0 ? 10 : i === 1 ? -10 : 0, i === 2 ? 2 : i === 3 ? -2 : 0); });
    var wipe = btn('mini ghost', '🗑 모두 지우기', function (b) {
      if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = '정말 지울까요?'; return; }
      for (var y = 0; y < E.h; y++) for (var x = 0; x < E.w; x++) E.grid[y][x] = y >= E.h - 3 ? '#' : '.';
      E.grid[E.h - 4][2] = 'S'; E.grid[E.h - 4][E.w - 3] = 'E';
      commit(true); ui.closeDialog();
    });
    add(body, wipe);
    ui.dialog({ title: '코스 설정', body: body, buttons: [{ text: '닫기' }] });
  }

  // ───────── 그리기 ─────────
  E.draw = function (ctx, W, H, time) {
    var ts = E.ts, cam = E.cam, x, y;
    R.draw(ctx, W, H, E.L, E.st, cam, { ts: ts, time: time, owned: 0, pv: null });
    var x0 = Math.max(0, Math.floor(cam.x)), x1 = Math.min(E.w, Math.ceil(cam.x + W / ts));
    var y0 = Math.max(0, Math.floor(cam.y)), y1 = Math.min(E.h, Math.ceil(cam.y + H / ts));
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (x = x0; x <= x1; x++) { ctx.moveTo(Math.round((x - cam.x) * ts) + 0.5, (y0 - cam.y) * ts); ctx.lineTo(Math.round((x - cam.x) * ts) + 0.5, (y1 - cam.y) * ts); }
    for (y = y0; y <= y1; y++) { ctx.moveTo((x0 - cam.x) * ts, Math.round((y - cam.y) * ts) + 0.5); ctx.lineTo((x1 - cam.x) * ts, Math.round((y - cam.y) * ts) + 0.5); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    ctx.strokeRect((0 - cam.x) * ts, (0 - cam.y) * ts, E.w * ts, E.h * ts);
    for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
      var ch = E.grid[y][x], px = (x - cam.x + 0.5) * ts, py = (y - cam.y + 0.5) * ts;
      if (ch === 'S') R.emoji(ctx, '🚩', px, py, ts * 0.8);
      else if (ch === '-' || ch === '|') { ctx.fillStyle = 'rgba(60,60,90,.55)'; ctx.beginPath(); ctx.arc(px, ch === '-' ? py - ts * 0.3 : py - ts * 0.3, Math.max(2, ts * 0.09), 0, 6.3); ctx.fill(); }
    }
  };
})();
