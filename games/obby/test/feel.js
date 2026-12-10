// 조작감 약속을 숫자로 확인한다: 점프 높이 조절, 코요테 타임, 점프 예약, 2단 점프, 벽 차기, 대시, 떨어지는 발판, 다시 시작, 코스 코드.
//   node test/feel.js
'use strict';
const path = require('path');
const O = require(path.join(__dirname, '..', 'js', 'engine.js'));
const P = O.P;
let fail = 0;
function ok(name, cond, info) { console.log((cond ? '[OK] ' : '[FAIL] ') + name + (info ? '  ' + info : '')); if (!cond) fail++; }
function mk(map, abil) { const L = O.parse({ map, abil: abil || 0 }); const st = O.newState(L); return { L, st }; }
function run(g, inp, n) { for (let i = 0; i < n; i++) O.step(g.L, g.st, inp); }
const N = { l: false, r: false, jump: false, dash: false };
const RIGHT = { l: false, r: true, jump: false, dash: false };
const JUMP = { l: false, r: false, jump: true, dash: false };
const flat = ['....................', '....................', '....................', '....................', '....................', '....................', '.S..................', '####################'];

// 1. 누르는 길이에 따라 점프 높이가 달라진다
function jumpH(hold) {
  const g = mk(flat); run(g, N, 10); const y0 = g.st.y; let top = y0;
  for (let i = 0; i < 80; i++) { O.step(g.L, g.st, { l: false, r: false, jump: i < hold, dash: false }); if (g.st.y < top) top = g.st.y; }
  return y0 - top;
}
const hTap = jumpH(3), hFull = jumpH(40);
ok('variable jump height', hTap < hFull * 0.6 && hFull > 2.2 && hFull < 2.6, 'tap=' + hTap.toFixed(2) + ' full=' + hFull.toFixed(2));

// 2. 코요테 타임: 발판 끝을 지난 뒤 살짝 늦게 눌러도 뛴다
(function () {
  const map = ['..........', '..........', '..........', '.S........', '####......'];
  const g = mk(map); run(g, N, 10);
  let n = 0;
  while (g.st.onG && n++ < 200) O.step(g.L, g.st, RIGHT);
  run(g, RIGHT, 3);
  const vyBefore = g.st.vy;
  O.step(g.L, g.st, { l: false, r: true, jump: true, dash: false });
  ok('coyote time (jump 0.05s after leaving the edge)', vyBefore > 0 && g.st.vy < -10, 'vy ' + vyBefore.toFixed(1) + ' -> ' + g.st.vy.toFixed(1));
  const g2 = mk(map); run(g2, N, 10);
  n = 0;
  while (g2.st.onG && n++ < 200) O.step(g2.L, g2.st, RIGHT);
  run(g2, RIGHT, 12);
  O.step(g2.L, g2.st, { l: false, r: true, jump: true, dash: false });
  ok('coyote time runs out (no jump 0.2s later)', g2.st.vy > 0);
})();

// 3. 점프 예약: 착지 직전에 눌러도 닿자마자 뛴다
(function () {
  const g = mk(flat); run(g, N, 10);
  run(g, JUMP, 30);
  let i = 0;
  while (!(g.st.vy > 0 && g.st.y > g.L.sy - 0.25) && i++ < 200) O.step(g.L, g.st, N);
  const wasAir = !g.st.onG;
  let jumped = false;
  for (i = 0; i < 8; i++) { O.step(g.L, g.st, JUMP); if (g.st.vy < -10) jumped = true; }
  ok('jump buffer (press just before landing)', wasAir && jumped);
})();

// 4. 2단 점프는 기술이 열려야 된다
(function () {
  function twice(abil) {
    const g = mk(flat, abil); run(g, N, 10); const y0 = g.st.y; let top = y0;
    for (let i = 0; i < 120; i++) { O.step(g.L, g.st, { l: false, r: false, jump: i < 16 || (i > 18 && i < 60), dash: false }); if (g.st.y < top) top = g.st.y; }
    return y0 - top;
  }
  const a = twice(0), b = twice(1);
  ok('double jump only with the ability', a < 2.6 && b > 3.8, 'without=' + a.toFixed(2) + ' with=' + b.toFixed(2));
})();

// 5. 벽 차기로 좁은 굴을 올라간다
(function () {
  const map = ['#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '#S...#', '######'];
  function climb(abil) {
    const g = mk(map, abil); run(g, N, 10); let top = g.st.y, dir = -1, prev = false;
    for (let i = 0; i < 400; i++) {
      let jump = i < 12;
      if (i >= 13 && g.st.wall !== 0 && !g.st.onG && !prev) { jump = true; dir = -g.st.wall; }   // 벽에 닿으면 점프, 반대쪽으로
      O.step(g.L, g.st, { l: dir < 0, r: dir > 0, jump: jump, dash: false });
      prev = jump;
      if (g.st.y < top) top = g.st.y;
    }
    return g.L.sy - top;
  }
  const a = climb(1), b = climb(2);
  ok('wall kick climbs a shaft only with the ability', a < 4.6 && b > 7, 'without=' + a.toFixed(2) + ' with=' + b.toFixed(2));
})();

// 6. 대시
(function () {
  function far(abil, dash) {
    const row = '....................................................';
    const g = mk([row, row, row, row, '.S' + row.slice(2), '####' + row.slice(4), row, row, row, row, row, row], abil);
    run(g, N, 10);
    let x = 0;
    for (let i = 0; i < 300 && !g.st.dead; i++) {
      O.step(g.L, g.st, { l: false, r: true, jump: g.st.x > 3.25 && i < 80, dash: dash && g.st.vy > 0 && !g.st.onG });
      if (g.st.y <= g.L.sy + 0.001) x = g.st.x;
    }
    return x;
  }
  const a = far(3, false), b = far(3, true), c = far(2, true);
  ok('dash adds about 3 tiles, only with the ability', b - a > 2.5 && b - a < 3.5 && Math.abs(c - a) < 0.01, 'jump=' + a.toFixed(2) + ' jump+dash=' + b.toFixed(2) + ' no ability=' + c.toFixed(2));
})();

// 7. 떨어지는 발판 · 닿으면 체크포인트에서 바로 다시
(function () {
  const map = ['........', '.SC.....', '###FF###', '........', '........'];
  const g = mk(map); run(g, N, 5);
  run(g, RIGHT, 14);
  ok('checkpoint saved', g.st.cpi === 0);
  let n = 0;
  while (g.st.x < 3.2 && n++ < 200) O.step(g.L, g.st, RIGHT);
  run(g, N, 20);
  const stillOn = g.st.onG;
  run(g, N, 25);
  ok('crumbling block holds for a moment, then falls', stillOn && !g.st.onG);
  n = 0; while (!g.st.dead && n++ < 300) O.step(g.L, g.st, N);
  ok('falling out = pong', g.st.dead);
  O.respawn(g.L, g.st);
  ok('respawn at the checkpoint at once', !g.st.dead && Math.abs(g.st.x - (2.5 - P.W / 2)) < 0.01 && g.st.cr[0] === 0);
})();

// 7b. 슝 발판: 밟으면 세게 밀려 더 멀리 뛰고, 방울: 닿으면 튀어 오르며 공중 점프가 다시 생긴다
(function () {
  function far(row) {
    const map = ['..............................', '..............................', '..............................', '.S............................', row];
    const g = mk(map, 1); run(g, N, 5);
    let n = 0; while (g.st.x < 4 && n++ < 200) O.step(g.L, g.st, RIGHT);
    O.step(g.L, g.st, { l: false, r: true, jump: true, dash: false });
    n = 0; while (!g.st.onG && !g.st.dead && n++ < 300) O.step(g.L, g.st, { l: false, r: true, jump: true, dash: false });
    return g.st.x;
  }
  const plain = far('#####.........................'), boost = far('##}}}.........................');
  ok('boost pad sends you further', boost > plain + 3, 'plain=' + plain.toFixed(1) + ' boost=' + boost.toFixed(1));
  const g = mk(['.....', '.....', '..O..', '.....', '.....', '..S..', '#####'], 1); run(g, N, 5);
  for (let i = 0; i < 40 && !g.st.inO; i++) { O.step(g.L, g.st, { l: false, r: false, jump: i < 20, dash: false }); if (!g.st.onG && !g.st.inO) g.st.jumps = 0; }
  ok('bubble bounces and refills the air jump', g.st.inO && g.st.vy < -10 && g.st.jumps === 1, 'vy=' + g.st.vy.toFixed(1));
  run(g, N, 3);
  ok('bubble bounces once per touch', g.st.vy > -P.BUBBLE + 0.5);
})();

// 8. 코스 코드: 내보냈다 가져오면 같아야 한다 (전 스테이지)
(function () {
  const W = require(path.join(__dirname, '..', 'js', 'levels.js')); let n = 0, bad = 0, len = 0;
  W.forEach(function (w) {
    w.levels.forEach(function (lv) {
      const c = { name: lv.name, theme: w.theme, abil: w.abil, map: lv.map };
      const code = O.encode(c), d = O.decode('친구야 ' + code + ' 해 봐');
      n++; len += code.length;
      if (!d || d.map.join('\n') !== lv.map.join('\n') || d.name !== lv.name || d.theme !== w.theme || d.abil !== w.abil) bad++;
    });
  });
  ok('course code round trip for every stage', bad === 0, n + ' stages, average ' + Math.round(len / n) + ' letters');
  const good = O.encode({ name: 'a', theme: 0, abil: 0, map: W[0].levels[0].map });
  ok('broken code is refused', O.decode('JCabc') === null && O.decode('') === null && O.decode(good.slice(0, -2) + 'xx') === null);
})();

console.log(fail ? '[FAIL] ' + fail + ' failed' : '[OK] all feel tests pass');
process.exit(fail ? 1 : 0);
