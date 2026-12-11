// 별빛 용사 — 저장(localStorage)과 소리.
(function () {
  const SW = globalThis.SW;
  const KEY = 'mini-arcade:swarm:save';

  function fresh() {
    return {
      v: 1, stars: 0, best: 0,
      heroes: { byeol: 1, gurumi: 1 }, weapons: {}, up: {}, q: {},
      st: { runs: 0, kills: 0, time: 0, bestTime: 0, bestKills: 0, bestLevel: 0, boss: 0, chests: 0, starsEarned: 0,
        evoN: 0, bestEvoRun: 0, bestWeapons: 0, w8: 0, wins: {}, heroes: {}, noHit: 0, upBuys: 0,
        rushRuns: 0, rushWins: 0, rushBest: 0, dailyAll: 0 },
      daily: { date: '', list: [], prog: {}, got: [], gift: 0, streak: 0, lastAll: '' },
      codex: { en: {}, wp: {}, evo: {} },
      opt: { snd: 1, hero: 'byeol', stage: 0 }
    };
  }
  const Save = (SW.Save = { data: fresh() });

  Save.load = function () {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    const f = fresh();
    if (d && d.v === 1) {
      // 빠진 칸은 새 값으로 채운다.
      for (const k in f) if (d[k] === undefined) d[k] = f[k];
      for (const k in f.st) if (d.st[k] === undefined) d.st[k] = f.st[k];
      for (const k in f.codex) if (!d.codex[k]) d.codex[k] = {};
      for (const k in f.opt) if (d.opt[k] === undefined) d.opt[k] = f.opt[k];
      if (!d.daily || typeof d.daily !== 'object') d.daily = f.daily;
      for (const k in f.daily) if (d.daily[k] === undefined) d.daily[k] = f.daily[k];
      Save.data = d;
    } else Save.data = f;
    for (const id in SW.WEAPONS) if (SW.WEAPONS[id].open) Save.data.weapons[id] = 1;
    return Save.data;
  };
  Save.store = function () {
    try { localStorage.setItem(KEY, JSON.stringify(Save.data)); } catch (e) {}
  };
  Save.up = function (id) { return Save.data.up[id] || 0; };

  // 과제용 숫자 묶음.
  Save.stats = function () {
    const d = Save.data, S = Object.assign({}, d.st);
    const n = function (o) { let c = 0; for (const k in o) if (o[k]) c++; return c; };
    S.evoKinds = n(d.codex.evo); S.enemyKinds = n(d.codex.en); S.weaponKinds = n(d.codex.wp);
    return S;
  };
  // 새로 이룬 과제를 찾아 상을 준다. 돌려주는 값: 새로 이룬 과제 목록.
  Save.checkQuests = function () {
    const d = Save.data, got = [];
    for (let guard = 0; guard < 4; guard++) {
      const S = Save.stats();
      let any = false;
      SW.QUESTS.forEach(function (q) {
        if (d.q[q.id]) return;
        const c = q.c(S);
        if (c[0] >= c[1]) {
          d.q[q.id] = 1; any = true; got.push(q);
          if (q.r.star) { d.stars += q.r.star; }
          if (q.r.w) d.weapons[q.r.w] = 1;
          if (q.r.h) d.heroes[q.r.h] = 1;
        }
      });
      if (!any) break;
    }
    if (got.length) Save.store();
    return got;
  };
  SW.rewardText = function (r) {
    if (r.star) return '별 ' + r.star + '개';
    if (r.w) return '새 무기 「' + SW.WEAPONS[r.w].name + '」';
    if (r.h) return '새 용사 「' + SW.HERO[r.h].name + '」';
    return '';
  };

  // ---- 오늘의 미션 ----
  function dkey(dt) { return dt.getFullYear() + '-' + (dt.getMonth() + 1) + '-' + dt.getDate(); }
  Save.today = function () { return dkey(new Date()); };
  function yesterday() { const t = new Date(); t.setDate(t.getDate() - 1); return dkey(t); }
  function dhash(str, k) { let h = 2166136261 ^ k; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
  Save.rushOpen = function () { return Save.data.st.boss >= SW.RUSH.open; };
  // 날짜가 바뀌었으면 새 미션 셋을 고른다. 같은 날에는 언제 열어도 같은 셋.
  Save.daily = function () {
    const d = Save.data, dy = d.daily, today = Save.today();
    if (dy.date === today && dy.list.length === 3) return dy;
    const pool = SW.DAILY.filter(function (m) { return !(m.need === 'rush' && !Save.rushOpen()); });
    const list = [];
    for (let k = 0; list.length < 3 && k < 50; k++) {
      const m = pool[dhash(today, k) % pool.length];
      if (list.some(function (x) { return x.id === m.id; })) continue;
      list.push({ id: m.id, n: m.n[dhash(today, 100 + k) % m.n.length] });
    }
    dy.date = today; dy.list = list; dy.prog = {}; dy.got = [0, 0, 0]; dy.gift = 0;
    Save.store();
    return dy;
  };
  Save.dailyDef = function (id) { for (let i = 0; i < SW.DAILY.length; i++) if (SW.DAILY[i].id === id) return SW.DAILY[i]; return null; };
  Save.dailyText = function (it) {
    const m = Save.dailyDef(it.id);
    return m.t.replace('{n}', String(it.n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')).replace('{m}', String(Math.round(it.n / 60)));
  };
  Save.dailyNow = function (it) {
    const m = Save.dailyDef(it.id), v = Save.data.daily.prog[m.k];
    if (m.k === 'heroes') { let c = 0; for (const h in (v || {})) c++; return c; }
    return Math.floor(v || 0);
  };
  Save.dailyDone = function (i) { const dy = Save.daily(), it = dy.list[i]; return !!it && Save.dailyNow(it) >= it.n; };
  // 한 판이 끝나면 오늘 값에 더한다. 돌려주는 값: 이번에 새로 다 한 미션 글자들.
  Save.dailyAdd = function (r) {
    const dy = Save.daily(), pr = dy.prog, before = dy.list.map(function (it) { return Save.dailyNow(it) >= it.n; });
    ['kills', 'boss', 'chests', 'evos', 'gold', 'runs', 'stars', 'rush'].forEach(function (k) { pr[k] = (pr[k] || 0) + (r[k] || 0); });
    ['time', 'lv'].forEach(function (k) { pr[k] = Math.max(pr[k] || 0, r[k] || 0); });
    if (!pr.heroes || typeof pr.heroes !== 'object') pr.heroes = {};
    if (r.hero) pr.heroes[r.hero] = 1;
    const out = [];
    dy.list.forEach(function (it, i) { if (!before[i] && Save.dailyNow(it) >= it.n) out.push(Save.dailyText(it)); });
    return out;
  };
  Save.dailyReady = function () {   // 받을 수 있는 상 수 (첫 화면 알림)
    const dy = Save.daily(); let n = 0;
    dy.list.forEach(function (it, i) { if (!dy.got[i] && Save.dailyNow(it) >= it.n) n++; });
    if (!dy.gift && dy.got.every(function (g) { return g; })) n++;
    return n;
  };
  Save.dailyClaim = function (i) {
    const dy = Save.daily(), it = dy.list[i];
    if (!it || dy.got[i] || Save.dailyNow(it) < it.n) return 0;
    const st = Save.dailyDef(it.id).star;
    dy.got[i] = 1; Save.data.stars += st; Save.store();
    return st;
  };
  // 셋 다 받으면 선물 상자: 별 + 영구 강화 한 단계 (끝까지 올린 것과 다시 일어나기는 빼고).
  Save.dailyGift = function () {
    const d = Save.data, dy = Save.daily();
    if (dy.gift || !dy.got.every(function (g) { return g; })) return null;
    dy.gift = 1;
    dy.streak = dy.lastAll === yesterday() ? dy.streak + 1 : 1;
    dy.lastAll = dy.date;
    d.st.dailyAll++;
    const stars = SW.DAILY_GIFT + 20 * Math.min(6, dy.streak - 1);
    d.stars += stars;
    const opts = SW.UPS.filter(function (u) { return u.id !== 'revive' && (d.up[u.id] || 0) < u.max; });
    let up = null;
    if (opts.length) { up = opts[dhash(dy.date, 999) % opts.length]; d.up[up.id] = (d.up[up.id] || 0) + 1; }
    const quests = Save.checkQuests();
    Save.store();
    return { stars: stars, up: up, streak: dy.streak, quests: quests };
  };

  // ---- 소리 ----
  let ac = null;
  const last = {};
  const Snd = (SW.Snd = {});
  Snd.unlock = function () {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  };
  function tone(f0, f1, dur, type, vol, delay) {
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const DEF = {
    pop: [0.05, function () { tone(520 + Math.random() * 200, 900, 0.07, 'sine', 0.05); }],
    hit: [0.06, function () { tone(300, 220, 0.04, 'triangle', 0.03); }],
    gem: [0.04, function () { tone(880 + Math.random() * 240, 1200, 0.05, 'sine', 0.035); }],
    coin: [0.05, function () { tone(1200, 1600, 0.08, 'square', 0.03); }],
    hurt: [0.2, function () { tone(220, 110, 0.18, 'sawtooth', 0.07); }],
    level: [0.3, function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.14, 'triangle', 0.08, i * 0.07); }); }],
    pick: [0.05, function () { tone(660, 990, 0.1, 'triangle', 0.07); }],
    chest: [0.3, function () { [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, f, 0.16, 'triangle', 0.08, i * 0.08); }); }],
    evo: [0.3, function () { [523, 784, 1047, 1568, 2093].forEach(function (f, i) { tone(f, f * 1.01, 0.25, 'sine', 0.09, i * 0.09); }); }],
    boss: [0.5, function () { [196, 185, 196, 185].forEach(function (f, i) { tone(f, f, 0.22, 'sawtooth', 0.07, i * 0.24); }); }],
    nova: [0.1, function () { tone(180, 60, 0.25, 'sine', 0.09); }],
    bolt: [0.08, function () { tone(1400, 300, 0.07, 'square', 0.03); }],
    warn: [0.15, function () { tone(700, 700, 0.07, 'square', 0.03); }],
    win: [1, function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, f, 0.2, 'triangle', 0.09, i * 0.12); }); }],
    lose: [1, function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, f, 0.26, 'triangle', 0.08, i * 0.16); }); }],
    ui: [0.03, function () { tone(500, 700, 0.05, 'triangle', 0.05); }]
  };
  Snd.play = function (name) {
    if (!ac || ac.state !== 'running' || !Save.data.opt.snd || Snd.mute) return;
    const d = DEF[name]; if (!d) return;
    const now = ac.currentTime;
    if (last[name] && now - last[name] < d[0]) return;
    last[name] = now;
    try { d[1](); } catch (e) {}
  };
})();
