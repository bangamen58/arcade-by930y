// 화면 크기 점검(브라우저에서 실행): 모든 화면을 차례로 띄워 단추가 화면 밖으로 나가거나 44px 보다 작거나 스크롤이 생기는지 본다.
// 게임 쪽 콘솔에서  eval(await (await fetch('test/sizecheck.js')).text())  로 돌린다. 게임 파일에서는 불러오지 않는다.
(async () => {
  window.requestAnimationFrame = function (f) { return setTimeout(function () { f(performance.now()); }, 16); };
  const W = innerWidth, H = innerHeight, bad = [], seen = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const BOX = ['.panel', '.card', '.head > *', '.tabs > *', '.stage', '.hbtns > *', '.panel > .row > *', '.card > .row > *', '.card .col > button',
    '#pad', '#bJump', '#bDash', '.hud', '.pausebtn', '.edtop', '.edtop > *', '.edbot', '.tool', '.tip.on', 'body > button:not(.pausebtn)'];
  const BTN = ['.head > button', '.tabs > button', '.stage', '.hbtns > button', '.panel > .row > button', '.card > .row > button', '.card .col > button',
    '#pad', '#bJump', '#bDash', '.pausebtn', '.edtop > button', '.tool', '.pbtn', '.item', '.mycard button', 'body > button:not(.pausebtn)'];
  function vis(e) { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }
  function chk(tag) {
    let n = 0;
    for (const s of BOX) document.querySelectorAll(s).forEach(e => {
      if (!vis(e) || (e.closest('.scroll') && !e.classList.contains('scroll'))) return; n++;
      const r = e.getBoundingClientRect();
      if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) bad.push(tag + ' OUT ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    });
    for (const s of BTN) document.querySelectorAll(s).forEach(e => {
      if (!vis(e)) return;
      const r = e.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) bad.push(tag + ' SMALL ' + s + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + (e.textContent || '').slice(0, 8));
    });
    const de = document.documentElement;
    if (de.scrollWidth > W || de.scrollHeight > H || document.body.scrollHeight > H) bad.push(tag + ' SCROLL ' + de.scrollWidth + 'x' + de.scrollHeight);
    // 겹침: 위쪽 단추들
    const tops = ['.hud', '.pausebtn', 'body > button:not(.pausebtn)', '.edtop'].map(s => document.querySelector(s)).filter(e => e && vis(e)).map(e => e.getBoundingClientRect());
    for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) {
      const a = tops[i], b = tops[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(tag + ' OVERLAP top ' + i + ',' + j);
    }
    const ctl = ['#pad', '#bJump', '#bDash'].map(s => document.querySelector(s)).filter(e => e && vis(e)).map(e => e.getBoundingClientRect());
    for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
      const a = ctl[i], b = ctl[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(tag + ' OVERLAP ctl ' + i + ',' + j);
    }
    seen.push(tag + ':' + n);
  }
  const G = JC.game, E = JC.editor;
  JC.ui.closeDialog();
  JC.ui.home(); await wait(120); chk('home');
  JC.ui.worlds(0); await wait(80); chk('worlds');
  JC.ui.worlds(3); await wait(80); chk('worlds-locked');
  for (const t of ['skin', 'hat', 'trail']) { JC.ui.shop(t); await wait(80); chk('shop-' + t); }
  JC.ui.my(); await wait(80); chk('my');
  JC.ui.importCode(); await wait(80); chk('import'); JC.ui.closeDialog();
  E.open(JC.my[0] || E.create()); await wait(200); chk('editor');
  const gridBottom = (E.h - E.cam.y) * E.ts, botTop = document.querySelector('.edbot').getBoundingClientRect().top;
  if (gridBottom > botTop + 1) bad.push('editor grid hidden under bar ' + Math.round(gridBottom) + '>' + Math.round(botTop));
  document.querySelectorAll('.edtop > button')[1].click(); await wait(100); chk('editor-settings'); JC.ui.closeDialog();
  E.close();
  for (const wl of [[0, 0], [3, 0]]) {
    JC.ui.hide(); G.start({ kind: 'story', w: wl[0], l: wl[1] }); await wait(300); chk('play' + wl[0]);
    // 주인공이 단추에 가려지지 않는지 (세로 화면)
    const py = (G.st.y + 0.86 - G.cam.y) * G.ts, padTop = document.querySelector('#pad').getBoundingClientRect().top;
    if (H > W && py > padTop) bad.push('player under controls ' + Math.round(py) + '>' + Math.round(padTop));
    G.pause(); await wait(100); chk('pause' + wl[0]); JC.ui.closeDialog(); G.resume();
    G.st.x = G.L.ex - 0.3; G.st.y = G.L.ey; await wait(1800); chk('result' + wl[0]);
    if (G.mode !== 'result') bad.push('no result, mode ' + G.mode);
  }
  JC.ui.dialog({ emoji: '🍭', title: '사탕 나라', text: '2단 점프를 배웠어요! 공중에서 한 번 더 점프!', buttons: [{ text: '좋아!' }] }); await wait(80); chk('learn'); JC.ui.closeDialog();
  JC.ui.home();
  return JSON.stringify({ size: W + 'x' + H, bad, seen: seen.join(' ') });
})()
