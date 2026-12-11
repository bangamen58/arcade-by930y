// 별빛 용사 — 판의 흐름: 시작, 한 걸음씩 돌리기, 레벨 업·상자·멈춤·끝.
(function () {
  const SW = globalThis.SW, W = SW.W, UI = SW.UI, Save = SW.Save, R = SW.Render, DT = W.DT;
  const Game = (SW.Game = { state: 'menu', ext: false, cards: null, last: null, mode: 'normal' });
  let acc = 0, last = 0;

  SW.hook.sfx = function (n) { if (!Game.ext) SW.Snd.play(n); };
  SW.hook.on = function (ev, a) {
    if (ev === 'boss') UI.banner(W.mode === 'rush' ? '대장 ' + a.split(' · ')[0] + ' 등장!' : '대장 등장!', W.mode === 'rush' ? a.split(' · ')[1] : a, 'warn');
    else if (ev === 'bossdown') UI.banner(a + ' 퐁!', '보물 상자를 주워요', 'good');
    else if (ev === 'evo') UI.banner('진화! ' + a, '', 'good');
    else if (ev === 'revive') UI.banner('다시 일어났어요!', '', 'good');
    else if (ev === 'candy') UI.banner('꽁꽁 사탕!', '모두 느릿느릿해졌어요', 'good');
    else if (ev === 'idle') UI.banner('가만히 있으면 번개가 떨어져요!', '빨간 자리에서 얼른 비켜요', 'warn');
  };

  // mode: 'rush' = 대장 연속 도전. 빼면 보통 판.
  Game.start = function (heroId, stageIdx, seed, mode) {
    Save.data.opt.hero = heroId; Save.data.opt.stage = stageIdx; Save.store();
    Game.mode = mode === 'rush' ? 'rush' : 'normal';
    W.reset(heroId, stageIdx, seed, Game.mode);
    Game.state = 'play'; Game.cards = null; acc = 0;
    UI.setSel(heroId, stageIdx);
    UI.showGame(); SW.Input.enable(true);
  };
  Game.tick = function () { W.step(DT); Game.post(); };
  Game.post = function () {
    if (Game.state !== 'play') return;
    if (W.over) { Game.end(); return; }
    if (W.won && W.mode === 'rush') { Game.end(); return; }
    if (W.won && !W.wonShown) {
      W.wonShown = true; Game.state = 'victory'; SW.Input.enable(false);
      SW.hook.sfx('win'); UI.victory(); return;
    }
    if (W.chest) { Game.state = 'chest'; SW.Input.enable(false); UI.chest(W.chest); return; }
    if (W.pendingLv > 0) {
      Game.state = 'levelup'; SW.Input.enable(false);
      W.lvFlash = 0.3; W.vfx(0, W.p.x, W.p.y, 120, 0.5, 0, 1); SW.hook.sfx('level');
      Game.cards = W.makeCards(); UI.cards(Game.cards);
    }
  };
  function back() { Game.state = 'play'; SW.Input.enable(true); acc = 0; Game.post(); }
  function afterLv() {
    W.pendingLv--;
    if (W.pendingLv > 0) { Game.cards = W.makeCards(); UI.cards(Game.cards); }
    else { UI.hideCards(); back(); }
  }
  Game.choose = function (i) {
    if (Game.state !== 'levelup' || !Game.cards[i]) return;
    W.applyCard(Game.cards[i]); afterLv();
  };
  Game.reroll = function () {
    if (Game.state !== 'levelup' || W.p.rerolls <= 0) return;
    W.p.rerolls--; Game.cards = W.makeCards(); UI.cards(Game.cards);
  };
  Game.skip = function () {
    if (Game.state !== 'levelup' || W.p.skips <= 0) return;
    W.p.skips--; afterLv();
  };
  Game.closeChest = function () {
    if (Game.state !== 'chest') return;
    W.chest = null; UI.hideChest(); back();
  };
  Game.togglePause = function () {
    if (Game.state === 'play') { Game.state = 'pause'; SW.Input.enable(false); UI.pause(); }
    else if (Game.state === 'pause') Game.resume();
  };
  Game.resume = function () { if (Game.state === 'pause') { UI.hidePause(); back(); } };
  Game.continueEndless = function () { if (Game.state === 'victory') { UI.hideVictory(); back(); } };
  Game.finish = function () { if (Game.state === 'pause' || Game.state === 'victory') { UI.hidePause(); UI.hideVictory(); Game.end(); } };
  Game.toMenu = function () { Game.state = 'menu'; SW.Input.enable(false); UI.menu(); };

  // 판 끝: 기록을 모으고 저장하고 결과를 보여 준다.
  Game.end = function () {
    const d = Save.data, st = d.st, p = W.p, stage = W.stage;
    Game.state = 'over'; SW.Input.enable(false);
    const score = W.score(), stars = W.starsEarned();
    const wasOpen = SW.STAGES.map(function (s, i) { return UI.stageOpen(i); });
    st.runs++; st.kills += W.kills; st.time += W.t; st.boss += W.bossKills; st.chests += W.chests; st.starsEarned += stars;
    st.bestTime = Math.max(st.bestTime, Math.floor(W.t)); st.bestKills = Math.max(st.bestKills, W.kills); st.bestLevel = Math.max(st.bestLevel, p.lv);
    st.bestEvoRun = Math.max(st.bestEvoRun, W.evos); st.bestWeapons = Math.max(st.bestWeapons, p.weapons.length);
    if (p.weapons.some(function (w) { return w.lv >= 8; })) st.w8++;
    if (W.won && W.mode !== 'rush') st.wins[stage.id] = (st.wins[stage.id] || 0) + 1;   // 대장 연속 도전은 무대를 열지 않는다
    st.heroes[p.hero.id] = 1;
    if (W.noHit60) st.noHit = 1;
    const rush = W.mode === 'rush';
    let rushBonus = 0, rushRecord = false;
    if (rush) {
      st.rushRuns++;
      if (W.won) {
        rushBonus = st.rushWins ? SW.RUSH.again : SW.RUSH.clear;
        st.rushWins++;
        if (!st.rushBest || W.t < st.rushBest) { st.rushBest = Math.floor(W.t); rushRecord = true; }
      }
    }
    const dailyNew = Save.dailyAdd({ kills: W.kills, boss: W.bossKills, chests: W.chests, evos: W.evos, gold: W.goldK, runs: 1, stars: stars + rushBonus,
      rush: rush ? 1 : 0, time: rush ? 0 : W.t, lv: p.lv, hero: p.hero.id });
    d.stars += rushBonus;
    d.stars += stars;
    const newBest = score > d.best;
    if (newBest) d.best = score;
    const quests = Save.checkQuests();
    Save.store();
    let opened = '';
    SW.STAGES.forEach(function (s, i) { if (!wasOpen[i] && UI.stageOpen(i)) opened = s.name; });
    // 가족 등수판 (있을 때만)
    try { if (window.Net && Net.score) Net.score('swarm', d.best); } catch (e) {}
    const weapons = p.weapons.map(function (w) {
      const def = SW.WEAPONS[w.id];
      return { name: w.evo ? SW.EVOS[def.evo].name : def.name, icon: w.evo ? def.evo : w.id, dealt: w.dealt };
    }).sort(function (a, b) { return b.dealt - a.dealt; });
    Game.last = { won: W.won, time: W.t, kills: W.kills, level: p.lv, stars: stars + rushBonus, score: score, best: d.best, newBest: newBest, weapons: weapons, quests: quests, opened: opened,
      rush: rush, bosses: W.bossKills, rushRecord: rushRecord, daily: dailyNew };
    SW.hook.sfx(W.won ? 'win' : 'lose');
    UI.result(Game.last);
  };

  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
    if (Game.state === 'play' && !Game.ext) {
      R.perf(dt);
      SW.Input.read();
      acc += dt;
      let n = 0;
      while (acc >= DT && n < 4) { Game.tick(); acc -= DT; n++; if (Game.state !== 'play') { acc = 0; break; } }
      if (n === 4) acc = 0;
    }
    if (Game.state !== 'menu') { R.draw(SW.Input.joy); UI.hud(); }
  }

  function boot() {
    Save.load();
    SW.Spr.build();
    const cv = document.getElementById('cv');
    R.init(cv); SW.Input.attach(cv);
    UI.init(); UI.menu();
    document.addEventListener('visibilitychange', function () { if (document.hidden && Game.state === 'play') Game.togglePause(); });
    requestAnimationFrame(function (ts) { last = ts; requestAnimationFrame(frame); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
