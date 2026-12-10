// 모든 스테이지를 실제 물리로 달려 보는 시험. 도착과 별 3개를 각각 찾아간다.
//   node test/bot.js            전체
//   node test/bot.js 2-3        한 스테이지만
//   node test/bot.js 2-3 -v     막힌 곳 그림까지
// 봇은 4/60초마다만 단추를 바꿀 수 있고 점프·달리기 힘을 4% 깎아서 달린다(사람에게 여유를 남기려고).
'use strict';
const path = require('path');
const O = require(path.join(__dirname, '..', 'js', 'engine.js'));
const WORLDS = require(path.join(__dirname, '..', 'js', 'levels.js'));
const C = O.C, P = O.P;

const HANDICAP = process.env.HANDICAP ? +process.env.HANDICAP : 0.96;
const HOLD = 4, MAXN = +(process.env.MAXN || 600000);
P.JUMP *= HANDICAP; P.JUMP2 *= HANDICAP; P.WJUMP *= HANDICAP; P.RUN *= HANDICAP;

function Heap() { this.a = []; }
Heap.prototype.push = function (n) {
  const a = this.a; let i = a.length; a.push(n);
  while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= n.f) break; a[i] = a[p]; i = p; }
  a[i] = n;
};
Heap.prototype.pop = function () {
  const a = this.a, top = a[0], last = a.pop();
  if (a.length) {
    let i = 0;
    for (;;) {
      let c = 2 * i + 1; if (c >= a.length) break;
      if (c + 1 < a.length && a[c + 1].f < a[c].f) c++;
      if (a[c].f >= last.f) break;
      a[i] = a[c]; i = c;
    }
    a[i] = last;
  }
  return top;
};

function flood(L, open, targets, wallsToo) {
  const w = L.w, h = L.h, d = new Int32Array(w * h).fill(-1), q = [];
  function pass(k) {
    const c = L.g[k];
    if (c === C.BLOCK || c === C.ICE || c === C.CR || c === C.CL || c === C.SPRING || c === C.LAVA || c === C.BSR || c === C.BSL) return false;
    if (c === C.DOOR && !((open >> L.ix[k]) & 1)) return false;
    return true;
  }
  targets.forEach(t => { const k = t.y * w + t.x; if (d[k] < 0) { d[k] = 0; q.push(k); } });
  for (let i = 0; i < q.length; i++) {
    const k = q[i], x = k % w, y = (k / w) | 0, nd = d[k] + 1;
    const nb = [];
    if (x > 0) nb.push(k - 1); if (x < w - 1) nb.push(k + 1); if (y > 0) nb.push(k - w); if (y < h - 1) nb.push(k + w);
    const c = L.g[k];
    if (c >= C.D1 && c <= C.D4) { const pr = L.tele[String.fromCharCode(c)]; if (pr) pr.forEach(p => nb.push(p.y * w + p.x)); }
    for (const n of nb) if (d[n] < 0 && pass(n)) { d[n] = nd; q.push(n); }
  }
  return d;
}

function search(L, goal, opt) {
  // goal: {type:'end'} | {type:'star', i}
  const floods = new Map();
  const BIG = 400;
  function cellsOf(code) { const r = []; for (let k = 0; k < L.g.length; k++) if (L.g[k] === code) r.push({ x: k % L.w, y: (k / L.w) | 0 }); return r; }
  const swCells = cellsOf(C.SW), doorCells = cellsOf(C.DOOR);
  const goalCells = goal.type === 'end' ? cellsOf(C.END) : [L.stars[goal.i]];
  function fl(kind, st) {
    const key = kind + '|' + st.open + '|' + (kind === 'key' ? st.gotK : 0);
    let f = floods.get(key);
    if (!f) {
      let t;
      if (kind === 'goal') t = goalCells;
      else if (kind === 'key') t = L.keys.filter((k, i) => !((st.gotK >> i) & 1));
      else if (kind === 'door') t = doorCells.filter(c => !((st.open >> L.ix[c.y * L.w + c.x]) & 1));
      else t = swCells;
      f = flood(L, st.open, t);
      floods.set(key, f);
    }
    return f;
  }
  const hints = opt.hints || [];
  function hintTargets(hi, st) {
    const hh = hints[hi];
    if (hh === 'k') return L.keys.filter((k, i) => !((st.gotK >> i) & 1));
    if (hh === 'd') return doorCells.filter(c => !((st.open >> L.ix[c.y * L.w + c.x]) & 1));
    if (hh === 's') return swCells;
    return cellsOf(hh.charCodeAt(0));
  }
  function hintDone(hi, a, b) {
    const hh = hints[hi];
    if (hh === 'k') return a.gotK !== b.gotK;
    if (hh === 'd') return a.open !== b.open;
    if (hh === 's') return a.sw !== b.sw;
    const cx = Math.floor(b.x + P.W / 2), cy = Math.floor(b.y + P.H / 2);
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 2 && O.code(L, cx, cy) === hh.charCodeAt(0);
  }
  function hOf(st, hi) {
    if (hi < hints.length) {
      let cx0 = Math.min(L.w - 1, Math.max(0, Math.floor(st.x + P.W / 2))), cy0 = Math.min(L.h - 1, Math.max(0, Math.floor(st.y + P.H / 2)));
      const fk = 'h' + hi + '|' + st.open + '|' + st.gotK;
      let f = floods.get(fk);
      if (!f) { f = flood(L, st.open, hintTargets(hi, st)); floods.set(fk, f); }
      const dd = f[cy0 * L.w + cx0];
      return (dd < 0 ? BIG : dd) + BIG * 3 * (hints.length - hi);
    }
    let cx = Math.floor(st.x + P.W / 2), cy = Math.floor(st.y + P.H / 2);
    if (cx < 0) cx = 0; if (cx >= L.w) cx = L.w - 1; if (cy < 0) cy = 0; if (cy >= L.h) cy = L.h - 1;
    const k = cy * L.w + cx;
    let d = fl('goal', st)[k];
    if (d >= 0) return d;
    let best = -1, v;
    if (st.keys > 0) { v = fl('door', st)[k]; if (v >= 0) best = v; }
    else { v = fl('key', st)[k]; if (v >= 0) best = v; }
    if (swCells.length) { v = fl('sw', st)[k]; if (v >= 0 && (best < 0 || v < best)) best = v; }
    // 아직 길이 막혀 있으면, 남은 문·열쇠 수만큼 멀다고 본다(문을 열거나 열쇠를 집으면 가까워진다)
    let left = 0, i;
    for (i = 0; i < L.doors; i++) if (!((st.open >> i) & 1)) left++;
    for (i = 0; i < L.keys.length; i++) if (!((st.gotK >> i) & 1)) left++;
    return (best < 0 ? BIG : best) + BIG * (1 + left);
  }
  function keyOf(st) {
    let s = Math.floor(st.x * 4) + ',' + Math.floor(st.y * 4) + ',' + Math.round(st.vy / 5) + ',' + Math.round(st.vx / 4) + ',' +
      ((st.onG ? 1 : 0) | (st.jumps << 1) | (st.dashOK ? 4 : 0) | (st.pj ? 8 : 0) | (st.gd > 0 ? 16 : 0) | (st.wall ? 32 : 0) | (st.sw ? 64 : 0) | (st.water ? 128 : 0) | (st.swT ? 256 : 0) | (st.inO ? 512 : 0)) +
      ',' + st.keys + ',' + st.gotK + ',' + st.open;
    if (L.timed && dyn[Math.min(L.h - 1, Math.max(0, Math.floor(st.y))) * L.w + Math.min(L.w - 1, Math.max(0, Math.floor(st.x)))]) s += ',' + (Math.floor(st.t / 0.25) % 48);
    if (st.dashT > 0) s += 'd';
    if (st.bst > 0) s += 'b' + st.bdir + Math.round(st.bst * 10);
    return s;
  }
  // 움직이는 장치가 가까이 있을 때만 시간까지 따져서 같은 상태인지 본다
  const dyn = new Uint8Array(L.w * L.h);
  (function () {
    const src = [];
    for (let k = 0; k < L.g.length; k++) if (L.g[k] === C.TA || L.g[k] === C.TB) src.push([k % L.w, (k / L.w) | 0, 0, 0]);
    L.movers.forEach(m => src.push([m.x0, m.y0, m.ax === 0 ? m.len + m.w : m.w, m.ax === 1 ? m.len : 0]));
    L.rotors.forEach(r => src.push([Math.floor(r.x), Math.floor(r.y), 0, 0]));
    L.hogs.forEach(hg => src.push([Math.floor(hg.x0), hg.y, hg.len, 0]));
    const R = 10;
    src.forEach(q => {
      for (let y = Math.max(0, q[1] - R); y <= Math.min(L.h - 1, q[1] + q[3] + R); y++)
        for (let x = Math.max(0, q[0] - R); x <= Math.min(L.w - 1, q[0] + q[2] + R); x++) dyn[y * L.w + x] = 1;
    });
  })();
  const acts = [];
  for (const d of [1, 0, -1]) for (const j of [0, 1]) acts.push({ l: d < 0, r: d > 0, jump: !!j, dash: false });
  if (L.abil >= 3) for (const d of [1, -1]) for (const j of [0, 1]) acts.push({ l: d < 0, r: d > 0, jump: !!j, dash: true });
  const WT = opt.wt || 2.5;
  let heap = new Heap(), seen = new Set();
  const s0 = O.newState(L);
  let root = { st: s0, g: 0, f: 0, parent: null, act: null, hi: 0, h: hOf(s0, 0) };
  heap.push(root); seen.add('0|' + keyOf(s0));
  let n = 0, bestNode = root, done = null;
  function isGoal(st) { return goal.type === 'end' ? st.won : !!((st.stars >> goal.i) & 1); }
  while (heap.a.length && n < MAXN) {
    const node = heap.pop(); n++;
    for (const a of acts) {
      if (a.dash && !node.st.dashOK) continue;
      const st = O.clone(node.st);
      let ok = true;
      for (let i = 0; i < HOLD; i++) {
        O.step(L, st, a);
        if (st.dead) { ok = false; break; }
        if (isGoal(st)) break;
      }
      if (!ok) continue;
      const child = { st, g: node.g + HOLD, f: 0, parent: node, act: a, hi: node.hi, h: 0 };
      if (isGoal(st)) { done = child; break; }
      let jumped = false;
      if (child.hi < hints.length && hintDone(child.hi, node.st, st)) { child.hi++; jumped = true; }
      const k = child.hi + '|' + keyOf(st);
      if (seen.has(k)) continue;
      seen.add(k);
      child.h = hOf(st, child.hi);
      child.f = child.g + WT * 8 * child.h;
      if (child.h < bestNode.h) bestNode = child;
      if (jumped) { heap = new Heap(); seen = new Set(); seen.add(k); heap.push(child); bestNode = child; break; }
      if (goal.type === 'end' && st.cpi !== node.st.cpi && !(opt.cpSeen[st.cpi])) {
        // 새 체크포인트: 여기서부터 다시 찾는다
        opt.cpSeen[st.cpi] = true;
        heap = new Heap(); seen = new Set(); seen.add(k);
        heap.push(child);
        break;
      }
      heap.push(child);
    }
    if (done) break;
  }
  return { ok: !!done, n, node: done || bestNode, frames: done ? done.g : 0 };
}

function draw(L, st) {
  const cx = Math.floor(st.x + P.W / 2), cy = Math.floor(st.y + P.H / 2);
  const out = [];
  for (let y = 0; y < L.h; y++) {
    let s = '';
    for (let x = Math.max(0, cx - 30); x < Math.min(L.w, cx + 30); x++) s += (x === cx && y === cy) ? '@' : String.fromCharCode(L.g[y * L.w + x]);
    out.push(s);
  }
  return out.join('\n');
}

// 퍼즐 스테이지는 들를 곳 순서를 알려 준다(k 열쇠, d 문, s 스위치, 숫자 순간이동 문). 달리는 것은 여전히 진짜 물리다.
const E45 = ['1', 's', '1', 'k', 'd', 's', 'k', 'd'];
const HINTS = {
  '4-5': { end: E45, s1: ['1'], s2: E45.concat(['2']), s3: E45.concat(['s']) }
};
const only = process.argv[2] && process.argv[2] !== '-v' ? process.argv[2] : null;
const verbose = process.argv.includes('-v');
let fail = 0, total = 0;
const t00 = Date.now();
WORLDS.forEach((W, wi) => W.levels.forEach((lv, li) => {
  const id = (wi + 1) + '-' + (li + 1);
  if (only && only !== id) return;
  total++;
  const L = O.parse({ map: lv.map, theme: W.theme, abil: W.abil });
  const problems = [];
  if (!L.hasStart) problems.push('no start');
  if (!L.hasEnd) problems.push('no end');
  if (L.stars.length !== 3) problems.push('stars=' + L.stars.length);
  if (L.cps.length < 2) problems.push('checkpoints=' + L.cps.length);
  for (const k in L.tele) if (L.tele[k].length !== 2) problems.push('teleport ' + k + ' x' + L.tele[k].length);
  const t0 = Date.now();
  const hint = HINTS[id] || {};
  const r = search(L, { type: 'end' }, { cpSeen: {}, hints: hint.end });
  if (process.argv.includes('-t') && r.ok) {
    const pts = []; let nd = r.node, i = 0;
    while (nd) { if (i++ % 8 === 0) pts.push(nd.st.x.toFixed(0) + ',' + nd.st.y.toFixed(0) + (nd.st.keys ? 'k' : '') + (nd.st.sw ? 's' : '')); nd = nd.parent; }
    console.log(pts.reverse().join(' '));
  }
  if (process.argv.includes('-p') && r.ok) {
    // 간 길을 글자로 내보낸다(브라우저에서 그대로 따라 달려 보는 시험용). 글자 하나 = 4/60초 동안 누른 단추.
    const seq = []; let nd = r.node;
    while (nd && nd.act) { seq.push(String.fromCharCode(65 + (nd.act.l ? 1 : 0) + (nd.act.r ? 2 : 0) + (nd.act.jump ? 4 : 0) + (nd.act.dash ? 8 : 0))); nd = nd.parent; }
    console.log('PATH ' + seq.reverse().join(''));
  }
  let line = id + ' ' + L.w + 'x' + L.h + ' end:' + (r.ok ? 'OK ' + (r.frames / 60).toFixed(1) + 's' : 'FAIL') + ' n=' + r.n;
  if (!r.ok) { problems.push('end unreachable, stuck near x=' + r.node.st.x.toFixed(1) + ' y=' + r.node.st.y.toFixed(1)); if (verbose) console.log(draw(L, r.node.st)); }
  for (let i = 0; i < L.stars.length; i++) {
    const rs = search(L, { type: 'star', i }, { cpSeen: {}, hints: hint['s' + (i + 1)] });
    line += ' s' + (i + 1) + ':' + (rs.ok ? 'OK' : 'FAIL') + '(' + rs.n + ')';
    if (!rs.ok) { problems.push('star' + (i + 1) + ' at ' + L.stars[i].x + ',' + L.stars[i].y + ' unreachable, stuck near x=' + rs.node.st.x.toFixed(1) + ' y=' + rs.node.st.y.toFixed(1)); if (verbose) console.log(draw(L, rs.node.st)); }
  }
  line += ' ' + ((Date.now() - t0) / 1000).toFixed(1) + 's';
  if (problems.length) { fail++; line = '[FAIL] ' + line + '  << ' + problems.join('; '); } else line = '[OK] ' + line;
  console.log(line);
}));
console.log((fail ? '[FAIL] ' : '[OK] ') + (total - fail) + '/' + total + ' stages pass, ' + ((Date.now() - t00) / 1000).toFixed(0) + 's');
process.exit(fail ? 1 : 0);
