// 별빛 용사 — 화면: 첫 화면, 강화·도감·과제, 레벨 업 카드, 멈춤, 결과.
(function () {
  const SW = globalThis.SW, W = SW.W, Spr = SW.Spr, Save = SW.Save;
  const $ = function (id) { return document.getElementById(id); };
  const UI = (SW.UI = {});
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function show(id, on) { $(id).classList.toggle('hide', !on); }
  function num(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function mmss(t) { const s = Math.floor(t); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  UI.mmss = mmss;
  function click(e, fn) { e.addEventListener('click', function (ev) { SW.Snd.unlock(); SW.Snd.play('ui'); fn(ev); }); }
  function stageOpen(i) { return i === 0 || !!Save.data.st.wins[SW.STAGES[i - 1].id]; }
  UI.stageOpen = stageOpen;
  function questText(id) { for (let i = 0; i < SW.QUESTS.length; i++) if (SW.QUESTS[i].id === id) return SW.QUESTS[i].t; return ''; }

  // ---- 첫 화면 ----
  let selHero = 'byeol', selStage = 0;
  UI.menu = function () {
    const d = Save.data;
    if (!SW.HERO[selHero]) selHero = 'byeol';
    if (!stageOpen(selStage)) selStage = 0;
    show('menu', true); show('sub', false); show('hud', false);
    ['lvup', 'chest', 'pause', 'victory', 'result', 'help', 'banner'].forEach(function (id) { show(id, false); });
    $('mStars').textContent = num(d.stars); $('mBest').textContent = num(d.best);
    const hs = $('heroes'); hs.textContent = '';
    SW.HEROES.forEach(function (h) {
      const b = el('button', 'hb' + (h.id === selHero ? ' on' : '') + (d.heroes[h.id] ? '' : ' lock'));
      b.type = 'button'; b.setAttribute('aria-label', h.name);
      b.appendChild(Spr.heroCanvas(h.id, 52));
      if (!d.heroes[h.id]) b.appendChild(el('span', 'lk', h.cost ? '★' + h.cost : '과제'));
      click(b, function () { selHero = h.id; UI.menu(); });
      hs.appendChild(b);
    });
    const h = SW.HERO[selHero], dt = $('hdetail'), own = !!d.heroes[h.id];
    dt.textContent = '';
    dt.appendChild(Spr.heroCanvas(h.id, 76));
    const dn = el('div', 'dn');
    const nm = el('b', '', h.name); nm.appendChild(el('small', '', h.job)); dn.appendChild(nm);
    dn.appendChild(el('div', 'ln', h.perk));
    const wl = el('div', 'wl'); wl.appendChild(Spr.iconEl(h.w)); wl.appendChild(document.createTextNode('처음 무기: ' + SW.WEAPONS[h.w].name)); dn.appendChild(wl);
    if (!own) {
      if (h.cost) {
        const b = el('button', 'up', '★ ' + h.cost + ' 으로 친구 되기'); b.type = 'button'; b.id = 'heroBuy'; b.disabled = d.stars < h.cost;
        click(b, function () { if (d.stars >= h.cost) { d.stars -= h.cost; d.heroes[h.id] = 1; Save.store(); SW.Snd.play('chest'); UI.menu(); } });
        dn.appendChild(b);
      } else dn.appendChild(el('div', 'need', '과제: ' + questText(h.quest)));
    }
    dt.appendChild(dn);
    const sg = $('stages'); sg.textContent = '';
    SW.STAGES.forEach(function (s, i) {
      const open = stageOpen(i), b = el('button', 'opt stage' + (i === selStage ? ' on' : '') + (open ? '' : ' lock'));
      b.type = 'button';
      const sw = el('i'); sw.style.background = 'linear-gradient(90deg,' + s.col[0] + ',' + s.col[1] + ')'; b.appendChild(sw);
      b.appendChild(el('b', '', s.name));
      b.appendChild(el('small', '', open ? (d.st.wins[s.id] ? '★ 깼어요!' : s.d) : '앞 무대를 깨면 열려요'));
      click(b, function () { if (open) { selStage = i; UI.menu(); } });
      sg.appendChild(b);
    });
    let met = 0; for (const k in d.codex.en) met++;
    $('mCodex').textContent = '만난 친구 ' + met + '/' + SW.ENLIST.length;
    let done = 0; for (const k in d.q) done++;
    $('mQuest').textContent = done + '/' + SW.QUESTS.length + ' 달성';
    const ready = Save.dailyReady(), dy = Save.daily();
    let dn2 = 0; dy.list.forEach(function (it) { if (Save.dailyNow(it) >= it.n) dn2++; });
    $('mDaily').textContent = dy.gift ? '오늘 다 했어요!' : dn2 + '/3 했어요';
    $('bDaily').classList.toggle('ready', ready > 0);
    $('dBadge').textContent = ready > 0 ? String(ready) : ''; show('dBadge', ready > 0);
    const ro = Save.rushOpen();
    $('bRush').classList.toggle('lock', !ro);
    $('mRush').textContent = !ro ? '대장 하나 물리치면' : d.st.rushBest ? '최고 ' + mmss(d.st.rushBest) : '대장 다섯과 승부!';
    $('mNext').textContent = nextHint();
    $('go').disabled = !own; $('go').textContent = own ? '시작!' : '아직 못 골라요';
    $('snd').textContent = d.opt.snd ? '🔊' : '🔇';
  };
  // 첫 화면 "다음 할 일": 받을 상 → 처음이면 하는 법 → 가장 가까운 과제.
  function nextHint() {
    const d = Save.data;
    if (Save.dailyReady() > 0) return '🎁 오늘의 미션 상을 받아요!';
    if (!d.st.runs) return '처음이에요? ? 를 눌러 하는 법을 보고 시작!';
    const S = Save.stats();
    let best = null, bk = -1;
    SW.QUESTS.forEach(function (q) {
      if (d.q[q.id]) return;
      const c = q.c(S), k = Math.min(0.99, c[0] / c[1]) + (q.r.h || q.r.w ? 0.15 : 0);
      if (k > bk) { bk = k; best = q; }
    });
    return best ? '다음 목표 · ' + best.t + ' → ' + SW.rewardText(best.r) : '모든 과제를 다 했어요! 대단해요!';
  }
  UI.sel = function () { return { hero: selHero, stage: selStage }; };
  UI.setSel = function (h, s) { selHero = h; selStage = s; };

  // ---- 강화·도감·과제 ----
  let subKind = '', subTab = 0;
  function openSub(kind) { subKind = kind; subTab = 0; show('sub', true); show('menu', false); drawSub(); }
  function row(icon, title, text, extra) {
    const it = el('div', 'it');
    if (icon) it.appendChild(icon);
    const tx = el('div', 'tx'); tx.appendChild(el('b', '', title)); if (text) tx.appendChild(el('span', '', text));
    it.appendChild(tx);
    if (extra) it.appendChild(extra);
    return it;
  }
  function enemyCanvas(id, known) {
    const s = Spr.en[id][0], c = el('canvas', 'enc' + (known ? '' : ' sil'));
    c.width = c.height = 104;
    const g = c.getContext('2d'), k = Math.min(1.5, 150 / s.c.width);
    g.drawImage(s.c, 52 - s.c.width * k / 2, 52 - s.c.height * k / 2, s.c.width * k, s.c.height * k);
    return c;
  }
  function drawSub() {
    const d = Save.data, body = $('subBody');
    body.textContent = ''; body.scrollTop = 0;
    $('sStars').textContent = num(d.stars);
    const tabs = $('subTabs'); tabs.textContent = '';
    show('subTabs', subKind === 'codex');
    if (subKind === 'daily') drawDaily(body);
    else if (subKind === 'rush') drawRush(body);
    else if (subKind === 'up') {
      $('subTitle').textContent = '강화';
      SW.UPS.forEach(function (u) {
        const lv = d.up[u.id] || 0, max = lv >= u.max, cost = SW.upCost(u, lv);
        const b = el('button', 'buy', max ? '끝!' : '★ ' + cost); b.type = 'button'; b.disabled = max || d.stars < cost;
        click(b, function () { if (!max && d.stars >= cost) { d.stars -= cost; d.up[u.id] = lv + 1; d.st.upBuys++; Save.store(); Save.checkQuests(); SW.Snd.play('pick'); drawSub(); } });
        const it = row(null, u.name, u.d, b);
        const pips = el('div', 'pips'); for (let i = 0; i < u.max; i++) pips.appendChild(el('i', i < lv ? 'f' : ''));
        it.querySelector('.tx').appendChild(pips);
        body.appendChild(it);
      });
    } else if (subKind === 'quest') {
      $('subTitle').textContent = '과제';
      const S = Save.stats();
      SW.QUESTS.forEach(function (q) {
        const c = q.c(S), ok = !!d.q[q.id];
        const it = row(null, q.t, '상: ' + SW.rewardText(q.r), ok ? el('span', 'mark', '✓') : null);
        if (ok) it.classList.add('done');
        else { const bar = el('div', 'qbar'), f = el('i'); f.style.width = Math.min(100, c[0] / c[1] * 100) + '%'; bar.appendChild(f); it.querySelector('.tx').appendChild(bar); }
        body.appendChild(it);
      });
    } else {
      $('subTitle').textContent = '도감';
      ['장난꾸러기', '무기·능력', '진화'].forEach(function (t, i) {
        const b = el('button', i === subTab ? 'on' : '', t); b.type = 'button';
        click(b, function () { subTab = i; drawSub(); });
        tabs.appendChild(b);
      });
      if (subTab === 0) SW.ENLIST.forEach(function (id) {
        const e = SW.ENEMIES[id], n = d.codex.en[id] || 0;
        const it = row(enemyCanvas(id, n > 0), n ? e.name + (e.boss ? ' (대장)' : '') : '???', n ? e.d : '아직 못 만났어요');
        if (n) it.querySelector('.tx').appendChild(el('em', '', '퐁! ' + num(n) + '번')); else it.classList.add('dim');
        body.appendChild(it);
      });
      else if (subTab === 1) {
        SW.WLIST.forEach(function (id) {
          const w = SW.WEAPONS[id], open = !!d.weapons[id], used = !!d.codex.wp[id];
          const it = row(Spr.iconEl(id), w.name, w.d);
          if (!open) { it.classList.add('dim'); it.querySelector('.tx').appendChild(el('em', '', '과제를 이루면 열려요')); }
          else if (!used) it.querySelector('.tx').appendChild(el('em', '', '아직 안 써 봤어요'));
          body.appendChild(it);
        });
        SW.PLIST.forEach(function (id) { const p = SW.PASSIVES[id]; body.appendChild(row(Spr.iconEl(id), p.name, p.d + ' (' + p.max + '단계까지)')); });
      } else SW.ELIST.forEach(function (id) {
        const ev = SW.EVOS[id], got = !!d.codex.evo[id], w = SW.WEAPONS[ev.from], p = SW.PASSIVES[ev.with];
        const it = row(Spr.iconEl(got ? id : ev.from), got ? ev.name : '??? (' + w.name + '의 진화)', got ? ev.d : '힌트: ' + w.name + ' 8단계 + 「' + p.d + '」 능력을 끝까지');
        if (got) { it.classList.add('done'); it.querySelector('.tx').appendChild(el('em', '', w.name + ' + ' + p.name)); } else it.classList.add('dim');
        body.appendChild(it);
      });
    }
  }

  // ---- 오늘의 미션 ----
  function drawDaily(body) {
    const d = Save.data, dy = Save.daily();
    $('subTitle').textContent = '오늘의 미션';
    const head = el('div', 'dhead');
    head.appendChild(el('b', '', '날마다 새 미션 셋!'));
    head.appendChild(el('span', '', '셋 다 하면 선물 상자가 열려요' + (dy.streak > 0 && dy.lastAll ? ' · 연속 ' + dy.streak + '일' : '')));
    body.appendChild(head);
    dy.list.forEach(function (it, i) {
      const m = Save.dailyDef(it.id), now = Math.min(it.n, Save.dailyNow(it)), done = now >= it.n, got = !!dy.got[i];
      const b = el('button', 'buy', got ? '받았어요' : '★ ' + m.star + ' 받기'); b.type = 'button'; b.disabled = got || !done;
      if (done && !got) b.classList.add('glow');
      click(b, function () { const st = Save.dailyClaim(i); if (st) { SW.Snd.play('coin'); drawSub(); } });
      const r = row(Spr.iconEl(DICON[m.id] || 'coin'), Save.dailyText(it), (m.k === 'time' ? mmss(now) + ' / ' + mmss(it.n) : num(now) + ' / ' + num(it.n)), b);
      r.classList.add('dm');
      if (got) r.classList.add('done');
      else { const bar = el('div', 'qbar'), f = el('i'); f.style.width = Math.min(100, now / it.n * 100) + '%'; bar.appendChild(f); r.querySelector('.tx').appendChild(bar); }
      body.appendChild(r);
    });
    const all = dy.got.every(function (g) { return g; });
    const gb = el('button', 'gift' + (all && !dy.gift ? ' ready' : '') + (dy.gift ? ' opened' : ''));
    gb.type = 'button'; gb.id = 'dGift';
    gb.appendChild(Spr.iconEl('chest'));
    const gt = el('div', 'tx');
    gt.appendChild(el('b', '', dy.gift ? '오늘 선물은 받았어요!' : all ? '선물 상자 열기!' : '선물 상자'));
    gt.appendChild(el('span', '', dy.gift ? '내일 또 새 미션이 와요' : '별 ' + (SW.DAILY_GIFT + 20 * Math.min(6, (dy.lastAll && dy.streak) || 0)) + '개쯤 + 강화 한 단계'));
    gb.appendChild(gt);
    gb.disabled = !all || !!dy.gift;
    click(gb, function () {
      const g = Save.dailyGift(); if (!g) return;
      const rows = [{ icon: 'coin', name: '별 ' + g.stars + '개', tag: g.streak > 1 ? '연속 ' + g.streak + '일!' : '' }];
      if (g.up) rows.push({ icon: UPICON[g.up.id] || 'might', name: '강화 「' + g.up.name + '」', tag: '+1단계' });
      g.quests.forEach(function (q) { rows.push({ icon: 'coin', name: q.t, tag: SW.rewardText(q.r) }); });
      UI.chestShow('오늘의 선물 상자!', rows, '내일 또 만나요!', function () { drawSub(); });
    });
    body.appendChild(gb);
  }
  const DICON = { kill: 'star', time: 'beam', boss: 'nova', chest: 'chest', evo: 'meteor', lv: 'growth', gold: 'coin', runs: 'speed', heroes: 'amount', stars: 'greed', rush: 'storm' };
  const UPICON = { maxhp: 'maxhp', speed: 'speed', magnet: 'magnet', growth: 'growth', might: 'might', haste: 'haste', area: 'area', armor: 'armor', regen: 'regen', luck: 'luck', greed: 'greed', reroll: 'luck', skip: 'pspd' };

  // ---- 대장 연속 도전 ----
  function drawRush(body) {
    const d = Save.data, st = d.st, open = Save.rushOpen(), h = SW.HERO[selHero], own = !!d.heroes[selHero], stg = SW.STAGES[selStage];
    $('subTitle').textContent = '대장 연속 도전';
    const head = el('div', 'dhead');
    head.appendChild(el('b', '', '대장 다섯을 차례로 물리쳐요!'));
    head.appendChild(el('span', '', '레벨 ' + SW.RUSH.startLv + '부터 시작 · 대장을 이길 때마다 카드 ' + SW.RUSH.bonusLv + '장'));
    body.appendChild(head);
    const bl = el('div', 'rbosses');
    stg.boss.forEach(function (id, i) {
      const c = el('div', 'rb'); c.appendChild(enemyCanvas(id, !!d.codex.en[id]));
      c.appendChild(el('small', '', (i + 1) + '. ' + (d.codex.en[id] ? SW.ENEMIES[id].name : '???')));
      bl.appendChild(c);
    });
    body.appendChild(bl);
    body.appendChild(row(Spr.heroCanvas(h.id, 52), h.name + ' · ' + stg.name, '첫 화면에서 고른 용사와 무대로 해요'));
    body.appendChild(row(Spr.iconEl('coin'), '처음 성공하면 별 ' + SW.RUSH.clear + '개', '다음부터는 ' + SW.RUSH.again + '개 · 무대를 열지는 않아요'));
    body.appendChild(row(Spr.iconEl('beam'), '가장 빠른 성공', st.rushBest ? mmss(st.rushBest) + ' · 성공 ' + st.rushWins + '번' : '아직 없어요 · 도전 ' + st.rushRuns + '번'));
    const go = el('button', 'go rgo', !open ? '대장 하나를 물리치면 열려요' : own ? '도전!' : '용사를 먼저 골라요');
    go.type = 'button'; go.id = 'rushGo'; go.disabled = !open || !own;
    click(go, function () { if (Save.rushOpen() && Save.data.heroes[selHero]) SW.Game.start(selHero, selStage, undefined, 'rush'); });
    body.appendChild(go);
  }

  // ---- 판 위 ----
  let hudT = -1, hudLv = -1, hudXp = -1, hudK = -1, hudS = -1, bannerTimer = 0;
  UI.showGame = function () {
    show('menu', false); show('sub', false); show('hud', true);
    ['lvup', 'chest', 'pause', 'victory', 'result', 'help', 'banner'].forEach(function (id) { show(id, false); });
    hudT = hudLv = hudXp = hudK = hudS = -1;
  };
  UI.hud = function () {
    const p = W.p, t = Math.floor(W.t);
    if (t !== hudT) { hudT = t; $('hTime').textContent = mmss(t); }
    if (p.lv !== hudLv) { hudLv = p.lv; $('hLv').textContent = 'Lv ' + p.lv; }
    const x = Math.round(p.xp / p.next * 100);
    if (x !== hudXp) { hudXp = x; $('xpfill').style.width = x + '%'; }
    if (W.mode === 'rush') { const k = 1000000 + W.bossKills; if (k !== hudK) { hudK = k; $('hKill').textContent = '대장 ' + W.bossKills + '/' + SW.RUSH.n; } }
    else if (W.kills !== hudK) { hudK = W.kills; $('hKill').textContent = '퐁 ' + W.kills; }
    if (W.coins !== hudS) { hudS = W.coins; $('hStar').textContent = '★ ' + W.coins; }
  };
  UI.banner = function (text, small, cls) {
    const b = $('banner');
    b.className = cls || ''; b.textContent = text;
    if (small) b.appendChild(el('small', '', small));
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { b.classList.add('hide'); }, 2400);
  };

  function iconFor(c) { return c.type === 'heal' ? 'heal' : c.type === 'coin' ? 'coin' : c.id; }
  UI.cards = function (cards) {
    const p = W.p, box = $('cards');
    box.textContent = '';
    $('lvTitle').textContent = '레벨 ' + (p.lv - W.pendingLv + 1) + '!';
    cards.forEach(function (c, i) {
      const b = el('button', 'cd' + (c.type === 'evo' ? ' evo' : '') + (c.lv === 1 ? ' new' : '') + (c.bonus ? ' luck' : ''));
      b.type = 'button';
      b.appendChild(Spr.iconEl(iconFor(c)));
      const tx = el('div', 'tx'); tx.appendChild(el('b', '', c.name)); tx.appendChild(el('span', '', c.txt));
      if (c.link) tx.appendChild(el('em', '', '짝꿍: ' + c.link));
      b.appendChild(tx); b.appendChild(el('span', 'tag', c.tag));
      b.addEventListener('click', function () { SW.Snd.play('pick'); SW.Game.choose(i); });
      box.appendChild(b);
    });
    $('reroll').textContent = '다시 뽑기 (' + p.rerolls + ')'; $('reroll').disabled = p.rerolls <= 0;
    $('skip').textContent = '건너뛰기 (' + p.skips + ')'; $('skip').disabled = p.skips <= 0;
    show('lvup', true);
  };
  UI.hideCards = function () { show('lvup', false); };
  // 보물 상자: 먼저 닫힌 상자가 흔들리고, 누르면 뚜껑이 펑! 열리며 하나씩 나온다.
  let chestOpen = false, chestDone = null, chestText = '';
  UI.chestShow = function (title, rows, text, onClose) {
    $('chestTitle').textContent = title;
    const ic = $('chestIcon'); ic.textContent = ''; ic.className = 'cicon shut'; ic.appendChild(el('i', 'rays')); ic.appendChild(Spr.iconEl('chest'));
    const box = $('chestItems'); box.textContent = ''; box.className = 'citems hid';
    rows.forEach(function (c, i) {
      const r = el('div', 'ci'); r.style.animationDelay = (0.25 + i * 0.22) + 's';
      r.appendChild(Spr.iconEl(c.icon)); r.appendChild(document.createTextNode(c.name)); if (c.tag) r.appendChild(el('span', '', c.tag));
      box.appendChild(r);
    });
    $('chestStars').textContent = '상자를 톡! 눌러 열어요'; chestText = text;
    $('chestOk').textContent = '열어 보기!';
    chestOpen = false; chestDone = onClose || null;
    show('chest', true);
  };
  UI.chestOpen = function () {
    if (chestOpen) return;
    chestOpen = true;
    $('chestIcon').className = 'cicon open';
    $('chestItems').className = 'citems show';
    $('chestStars').textContent = chestText;
    $('chestOk').textContent = '좋아요!';
    SW.Snd.play('chest');
  };
  UI.chest = function (ch) {
    UI.chestShow('보물 상자!', ch.items.map(function (c) { return { icon: iconFor(c), name: c.name, tag: c.tag }; }), '별 ' + ch.stars + '개도 들어 있었어요!', function () { SW.Game.closeChest(); });
  };
  UI.hideChest = function () { show('chest', false); };
  UI.pause = function () {
    const p = W.p;
    [['pWeapons', p.weapons, true], ['pPassives', p.passives, false]].forEach(function (a) {
      const box = $(a[0]); box.textContent = '';
      for (let i = 0; i < 6; i++) {
        const x = a[1][i], c = el('div', 'pi' + (x ? '' : ' empty'));
        if (x) {
          const evo = a[2] && x.evo, def = a[2] ? SW.WEAPONS[x.id] : SW.PASSIVES[x.id];
          c.appendChild(Spr.iconEl(evo ? def.evo : x.id));
          c.appendChild(el('small', '', evo ? '진화' : x.lv + '단계'));
          const nm = evo ? SW.EVOS[def.evo].name : def.name, ds = evo ? SW.EVOS[def.evo].d : def.d;
          c.addEventListener('click', function () { $('pStats').textContent = '「' + nm + '」 ' + ds; });
        }
        box.appendChild(c);
      }
    });
    $('pStats').textContent = '체력 ' + Math.ceil(p.hp) + '/' + p.maxHp + ' · 다시 일어나기 ' + p.revives + '번 · 그림을 누르면 설명이 나와요';
    $('pSnd').textContent = Save.data.opt.snd ? '소리 켜짐' : '소리 꺼짐';
    show('pause', true);
  };
  UI.hidePause = function () { show('pause', false); };
  UI.victory = function () {
    $('vText').textContent = W.stage.name + '을(를) 지켜 냈어요! 여기서 끝낼까요, 아니면 얼마나 더 버티는지 끝없이 도전할까요?';
    show('victory', true);
  };
  UI.hideVictory = function () { show('victory', false); };
  UI.result = function (r) {
    $('rTitle').textContent = r.rush ? (r.won ? '대장 다섯 모두 퐁!' : '대장 ' + r.bosses + '/' + SW.RUSH.n + ' 물리쳤어요!') : r.won ? '승리! 멋져요!' : '수고했어요!';
    const rows = $('rRows'); rows.textContent = '';
    [['버틴 시간', mmss(r.time)], ['물리친 수', num(r.kills)], ['레벨', r.level], ['받은 별', '★ ' + num(r.stars)], ['점수', num(r.score), r.newBest], ['최고 점수', num(r.best)]].forEach(function (a) {
      const d = el('div', a[2] ? 'hl' : '', a[0]); d.appendChild(el('b', '', a[1])); rows.appendChild(d);
    });
    $('rNew').textContent = r.rushRecord ? '대장 연속 도전 새 기록! ' + mmss(r.time) : r.newBest ? '새 최고 기록이에요!' : '';
    const wb = $('rWeapons'); wb.textContent = '';
    let sum = 0; r.weapons.forEach(function (w) { sum += w.dealt; });
    r.weapons.slice(0, 6).forEach(function (w) {
      const row = el('div', 'rw'), pc = sum > 0 ? w.dealt / sum * 100 : 0;
      row.appendChild(Spr.iconEl(w.icon)); row.appendChild(el('span', 'nm', w.name));
      const br = el('div', 'br'), f = el('i'); f.style.width = Math.max(2, pc) + '%'; br.appendChild(f); row.appendChild(br);
      row.appendChild(el('span', 'pc', Math.round(pc) + '%'));
      wb.appendChild(row);
    });
    const qb = $('rQuests'); qb.textContent = '';
    r.quests.forEach(function (q) { const d = el('div', '', '✓ ' + q.t + ' → '); d.appendChild(el('b', '', SW.rewardText(q.r))); qb.appendChild(d); });
    if (r.opened) qb.appendChild(el('div', '', '새 무대 「' + r.opened + '」이(가) 열렸어요!'));
    (r.daily || []).forEach(function (t) { const d = el('div', '', '★ 오늘의 미션 「' + t + '」 → '); d.appendChild(el('b', '', '첫 화면에서 받아요')); qb.appendChild(d); });
    show('result', true);
  };

  UI.init = function () {
    const d = Save.data;
    selHero = d.opt.hero; selStage = d.opt.stage;
    click($('go'), function () { if (Save.data.heroes[selHero]) SW.Game.start(selHero, selStage); });
    click($('bUp'), function () { openSub('up'); });
    click($('bCodex'), function () { openSub('codex'); });
    click($('bQuest'), function () { openSub('quest'); });
    click($('subClose'), function () { UI.menu(); });
    click($('helpb'), function () { show('help', true); });
    click($('helpx'), function () { show('help', false); });
    function snd() { Save.data.opt.snd = Save.data.opt.snd ? 0 : 1; Save.store(); $('snd').textContent = Save.data.opt.snd ? '🔊' : '🔇'; $('pSnd').textContent = Save.data.opt.snd ? '소리 켜짐' : '소리 꺼짐'; }
    click($('snd'), snd); click($('pSnd'), snd);
    click($('pauseb'), function () { SW.Game.togglePause(); });
    click($('pResume'), function () { SW.Game.resume(); });
    click($('pQuit'), function () { SW.Game.finish(); });
    click($('reroll'), function () { SW.Game.reroll(); });
    click($('skip'), function () { SW.Game.skip(); });
    click($('chestOk'), function () {
      if (!chestOpen) { UI.chestOpen(); return; }
      const f = chestDone; chestDone = null; show('chest', false); if (f) f();
    });
    click($('chestIcon'), function () { UI.chestOpen(); });
    click($('bDaily'), function () { openSub('daily'); });
    click($('bRush'), function () { openSub('rush'); });
    click($('vMore'), function () { SW.Game.continueEndless(); });
    click($('vEnd'), function () { SW.Game.finish(); });
    click($('rBack'), function () { SW.Game.toMenu(); });
    click($('rAgain'), function () { SW.Game.start(selHero, selStage, undefined, SW.Game.mode); });
  };
})();
