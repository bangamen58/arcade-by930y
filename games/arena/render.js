// 동물 대전 — 그리기. 맵은 미리 한 장으로 그려 두고, 매 화면 캐릭터·탄·효과·안내를 얹는다.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  var T = A.TILE;
  var EF = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var TF = 'system-ui,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var cv, ctx, VW = 0, VH = 0, dpr = 1, scale = 1;
  var cam = { x: 0, y: 0 }, shake = 0, parts = [], feed = [], sprites = {}, layer = null;
  var R = (A.Render = { pscreen: { x: 0, y: 0 }, safe: { t: 0, r: 0, b: 0, l: 0 } });
  var C_ME = '#2f9bff', C_ALLY = '#63b9ff', C_FOE = '#ff5a5a';

  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
    fit();
  };
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
    cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    scale = Math.max(0.7, Math.min(2.2, Math.sqrt(VW * VH) / (12 * T)));
    var p = document.getElementById('safe');
    if (p) {
      var s = getComputedStyle(p);
      R.safe = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
    }
    R.VW = VW; R.VH = VH;
  }
  R.size = function () { return { w: VW, h: VH }; };

  function spr(ch, size) {
    var k = ch + size, c = sprites[k];
    if (!c) {
      c = document.createElement('canvas');
      var px = Math.ceil(size * 2.8);
      c.width = c.height = px;
      var g = c.getContext('2d');
      g.font = (size * 2) + 'px ' + EF; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, px / 2, px / 2 + size * 0.12);
      sprites[k] = c;
    }
    return c;
  }
  function emo(ch, x, y, size) { var s = size * 1.4; ctx.drawImage(spr(ch, size), x - s / 2, y - s / 2, s, s); }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function text(s, x, y, font, fill, stroke, lw) {
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }

  // 새 판: 맵 그림(바닥·물·벽 / 풀숲 / 작은 지도)을 만든다.
  R.setWorld = function (W) {
    var m = W.map, th = m.def.theme, w = m.w * T, h = m.h * T, x, y, i;
    var base = document.createElement('canvas'); base.width = w; base.height = h;
    var g = base.getContext('2d');
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      g.fillStyle = (x + y) % 2 ? th.f1 : th.f2;
      g.fillRect(x * T, y * T, T, T);
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      var t = m.t[y * m.w + x];
      if (t === 3) {
        g.fillStyle = th.water; g.fillRect(x * T, y * T, T, T);
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
        g.beginPath(); g.arc(x * T + 14, y * T + 18, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        g.beginPath(); g.arc(x * T + 32, y * T + 34, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      }
    }
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== 1) continue;
      g.fillStyle = th.wall; g.fillRect(x * T, y * T, T, T);
      g.fillStyle = th.top; g.fillRect(x * T, y * T - 10, T, T);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x * T + 4, y * T - 6, T - 8, 5);
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.strokeRect(x * T + 0.5, y * T - 9.5, T - 1, T - 1);
    }
    var bush = document.createElement('canvas'); bush.width = w; bush.height = h;
    g = bush.getContext('2d');
    var off = [[12, 14, 15], [34, 12, 14], [24, 26, 17], [10, 36, 13], [38, 36, 14]];
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      if (m.t[y * m.w + x] !== 2) continue;
      for (i = 0; i < off.length; i++) {
        g.fillStyle = (i + x + y) % 2 ? th.bush : th.bush2;
        g.beginPath(); g.arc(x * T + off[i][0], y * T + off[i][1], off[i][2], 0, 6.283); g.fill();
      }
    }
    var mini = document.createElement('canvas'); mini.width = m.w * 2; mini.height = m.h * 2;
    g = mini.getContext('2d');
    for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
      var tt = m.t[y * m.w + x];
      g.fillStyle = tt === 1 ? th.wall : tt === 3 ? th.water : tt === 2 ? th.bush2 : th.f1;
      g.fillRect(x * 2, y * 2, 2, 2);
    }
    layer = { base: base, bush: bush, mini: mini, th: th };
    parts.length = 0; feed.length = 0; shake = 0;
    var f = W.player || W.fighters[0];
    cam.x = f.x; cam.y = f.y;
  };

  // ---- 효과 ----
  function float(x, y, s, color, size) { parts.push({ k: 't', x: x, y: y, vy: -60, life: 0.8, max: 0.8, s: s, color: color, size: size || 18 }); }
  function burst(x, y, ch, n, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 70 + Math.random() * 150;
      parts.push({ k: 's', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6, max: 0.6, ch: ch, size: size || 14 });
    }
  }
  function ring(x, y, r0, r1, color, life, fill) { parts.push({ k: 'r', x: x, y: y, r0: r0, r1: r1, life: life || 0.4, max: life || 0.4, color: color, fill: fill }); }

  R.onEvent = function (e, W) {
    var me = W.player, mine;
    if (e.k === 'hit') {
      mine = e.to === me;
      float(e.x + (Math.random() - 0.5) * 16, e.y - 26, '' + e.dmg, mine ? '#ff4a4a' : e.by === me ? '#ffffff' : '#ffe9a8', e.by === me || mine ? 20 : 14);
      if (mine) shake = Math.max(shake, 7);
    } else if (e.k === 'ko') {
      burst(e.x, e.y, '⭐', 6, 15); burst(e.x, e.y, '💫', 3, 18);
      ring(e.x, e.y, 10, 60, '#ffffff', 0.45);
      float(e.x, e.y - 20, '퐁!', '#ffd23f', 30);
      parts.push({ k: 's', x: e.x, y: e.y, vx: 0, vy: -70, g: 0, life: 1.1, max: 1.1, ch: e.to.ch.emoji, size: 26 });
      feed.push({ s: (e.by ? e.by.name + ' 👉 ' : '안개 👉 ') + e.to.name + ' 퐁!', t: 3.2, mine: e.by === me || e.to === me });
      if (feed.length > 3) feed.shift();
      if (e.to === me || e.by === me) shake = Math.max(shake, 10);
    } else if (e.k === 'crate') {
      if (e.broke) { burst(e.x, e.y, '🟫', 6, 10); ring(e.x, e.y, 8, 40, '#ffe9a8', 0.3); } else ring(e.x, e.y, 14, 26, '#ffffff', 0.15);
    } else if (e.k === 'cube') { if (e.who === me) float(e.x, e.y - 30, '힘 +1!', '#3ddc6a', 20); ring(e.x, e.y, 8, 34, '#7dff9a', 0.3); }
    else if (e.k === 'gem') { float(e.x, e.y - 30, '+💎', '#b06cff', 18); }
    else if (e.k === 'super') { ring(e.x, e.y, 14, 70, '#ffd23f', 0.45); float(e.x, e.y - 44, e.who.ch.supName + '!', '#ffb300', 18); }
    else if (e.k === 'boom') { ring(e.x, e.y, 10, e.rad, '#ffffff', 0.4, 'rgba(255,240,180,.35)'); burst(e.x, e.y, '💥', 4, 18); if (me && Math.hypot(me.x - e.x, me.y - e.y) < 400) shake = Math.max(shake, 6); }
    else if (e.k === 'heal') float(e.x, e.y - 30, '+' + e.amt, '#3ddc6a', 18);
    else if (e.k === 'puff') ring(e.x, e.y, 3, 12, 'rgba(255,255,255,.8)', 0.18);
    else if (e.k === 'respawn') ring(e.x, e.y, 50, 16, '#9fd8ff', 0.5);
    else if (e.k === 'gemspawn') ring(e.x, e.y, 6, 30, '#d7a8ff', 0.4);
  };

  function drawParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      var a = Math.min(1, p.life / p.max * 1.7);
      ctx.globalAlpha = a;
      if (p.k === 't') { p.y += p.vy * dt; text(p.s, p.x, p.y, '900 ' + p.size + 'px ' + TF, p.color, 'rgba(30,20,50,.85)', 4); }
      else if (p.k === 's') { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g !== 0) p.vy += 380 * dt; emo(p.ch, p.x, p.y, p.size); }
      else {
        var q = 1 - p.life / p.max, r = p.r0 + (p.r1 - p.r0) * q;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, 6.283);
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
        ctx.lineWidth = 4; ctx.strokeStyle = p.color; ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFighter(W, f, me, now) {
    var ally = me ? f.team === me.team : f.team === 0;
    var col = f === me ? C_ME : ally ? C_ALLY : C_FOE;
    var hidden = (f.inBush || f.invis > 0) && f.reveal <= 0;
    var alpha = hidden ? 0.5 : 1;
    if (f.inv > 0 && Math.floor(now * 10) % 2) alpha *= 0.45;
    var moving = Math.abs(f.vx) + Math.abs(f.vy) > 20;
    var x = f.x, y = f.y + (moving ? Math.sin(f.walk) * 2 : 0);
    ctx.globalAlpha = alpha * 0.25; ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 16, 16, 6, 0, 0, 6.283); ctx.fill();
    ctx.globalAlpha = alpha;
    if (f === me) { // 내가 보는 쪽 화살표
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(f.ang) * 31, y + Math.sin(f.ang) * 31);
      ctx.lineTo(x + Math.cos(f.ang + 0.35) * 23, y + Math.sin(f.ang + 0.35) * 23);
      ctx.lineTo(x + Math.cos(f.ang - 0.35) * 23, y + Math.sin(f.ang - 0.35) * 23);
      ctx.fill();
    }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 20, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 16.5, 0, 6.283); ctx.fill();
    emo(f.ch.emoji, x, y, 25);
    if (f.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 6.283); ctx.fill(); }
    if (f.shield > 0) {
      ctx.fillStyle = 'rgba(255,214,70,.28)'; ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.283); ctx.fill(); ctx.stroke();
    }
    if (f.slow > 0) emo('❄️', x + 16, y + 12, 11);
    // 이름·체력
    var by = y - 33, bw = 46;
    text(f.name, x, by - 9, '800 11px ' + TF, '#fff', 'rgba(30,20,50,.8)', 3);
    ctx.fillStyle = 'rgba(30,20,50,.75)'; rr(ctx, x - bw / 2 - 1, by - 1, bw + 2, 8, 3); ctx.fill();
    ctx.fillStyle = ally ? '#4be07a' : '#ff6b6b';
    rr(ctx, x - bw / 2, by, Math.max(2, bw * Math.max(0, f.hp) / f.maxHp), 6, 2); ctx.fill();
    if (f === me) {
      for (var i = 0; i < 3; i++) {
        var fill = Math.max(0, Math.min(1, f.ammo - i));
        ctx.fillStyle = 'rgba(30,20,50,.7)'; ctx.fillRect(x - bw / 2 + i * 16, by + 9, 14, 4);
        ctx.fillStyle = fill >= 1 ? '#ffb020' : '#b98a3a'; ctx.fillRect(x - bw / 2 + i * 16, by + 9, 14 * fill, 4);
      }
    }
    if (f.cubes > 0) {
      ctx.fillStyle = '#35c95c'; rr(ctx, x + bw / 2 + 3, by - 4, 15, 13, 3); ctx.fill();
      text('' + f.cubes, x + bw / 2 + 10.5, by + 3, '800 10px ' + TF, '#fff');
    }
    if (f.gems > 0) { emo('💎', x - 8, by - 24, 12); text('' + f.gems, x + 8, by - 23, '900 14px ' + TF, '#fff', 'rgba(60,20,110,.9)', 3); }
    ctx.globalAlpha = 1;
  }

  function drawWorld(W, inp, now, dt) {
    var m = W.map, me = W.player, i, x, y;
    var focus = me || W.fighters[0];
    for (i = 0; !me && i < W.fighters.length; i++) if (W.fighters[i].alive) { focus = W.fighters[i]; break; }
    if (me && !me.alive && W.humans && W.mode === 'survival') // 내가 탈락하면 친구를 따라가며 본다
      for (i = 0; i < W.humans.length; i++) if (W.humans[i].alive) focus = W.humans[i];
    var k = Math.min(1, dt * 8);
    cam.x += (focus.x - cam.x) * k; cam.y += (focus.y - cam.y) * k;
    var hw = VW / 2 / scale, hh = VH / 2 / scale, mw = m.w * T, mh = m.h * T;
    var cx = mw > hw * 2 ? Math.max(hw, Math.min(mw - hw, cam.x)) : mw / 2;
    var cy = mh > hh * 2 ? Math.max(hh, Math.min(mh - hh, cam.y)) : mh / 2;
    var sx = 0, sy = 0;
    if (shake > 0.3) { sx = (Math.random() - 0.5) * shake; sy = (Math.random() - 0.5) * shake; shake *= Math.pow(0.002, dt); } else shake = 0;
    ctx.save();
    ctx.translate(VW / 2 + sx, VH / 2 + sy); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
    R.pscreen.x = VW / 2 + (focus.x - cx) * scale; R.pscreen.y = VH / 2 + (focus.y - cy) * scale;
    ctx.drawImage(layer.base, 0, 0);

    // 조준 미리보기
    if (me && me.alive && inp && inp.aimAng !== null && inp.aimAng !== undefined) {
      var a = me.ch.atk, len = a.range * T;
      ctx.save(); ctx.translate(me.x, me.y); ctx.rotate(inp.aimAng);
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      if (a.spread) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, len, -a.spread / 2 - 0.06, a.spread / 2 + 0.06); ctx.closePath(); ctx.fill(); }
      else ctx.fillRect(14, -a.r - 3, len - 14, a.r * 2 + 6);
      ctx.restore();
    }

    for (i = 0; i < W.cubes.length; i++) {
      var c = W.cubes[i], bob = Math.sin(now * 5 + i) * 2;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 12, 10, 4, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#35d663'; ctx.strokeStyle = '#eaffef'; ctx.lineWidth = 2.5;
      rr(ctx, c.x - 10, c.y - 10 + bob, 20, 20, 5); ctx.fill(); ctx.stroke();
      emo('⚡', c.x, c.y + bob, 10);
    }
    for (i = 0; i < W.gems.length; i++) {
      var g = W.gems[i];
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(g.x, g.y + 12, 9, 4, 0, 0, 6.283); ctx.fill();
      emo('💎', g.x, g.y + Math.sin(now * 5 + i * 2) * 2.5, 18);
    }
    for (i = 0; i < W.crates.length; i++) {
      var id = W.crates[i]; x = (id % m.w) * T; y = Math.floor(id / m.w) * T;
      ctx.fillStyle = '#8a5a2b'; rr(ctx, x + 3, y + 3, T - 6, T - 6, 6); ctx.fill();
      ctx.fillStyle = '#c98d4b'; rr(ctx, x + 3, y - 3, T - 6, T - 8, 6); ctx.fill();
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 9, y + 3); ctx.lineTo(x + T - 9, y + T - 17); ctx.moveTo(x + T - 9, y + 3); ctx.lineTo(x + 9, y + T - 17); ctx.stroke();
      emo('⚡', x + T / 2, y + T / 2 - 7, 11);
      var hp = W.crate[id] / 1800;
      if (hp < 1) { ctx.fillStyle = 'rgba(30,20,50,.7)'; ctx.fillRect(x + 6, y - 12, T - 12, 5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 6, y - 12, (T - 12) * hp, 5); }
    }
    if (W.bases) for (i = 0; i < 2; i++) { // 팀 자리
      ctx.strokeStyle = i === (me ? me.team : 0) ? 'rgba(47,155,255,.6)' : 'rgba(255,90,90,.6)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(W.bases[i].x, W.bases[i].y, 2.6 * T, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    }

    var list = [];
    for (i = 0; i < W.fighters.length; i++) {
      var f = W.fighters[i];
      if (!f.alive) continue;
      if (me && f.team !== me.team && !A.sees(W, me, f)) continue;
      list.push(f);
    }
    list.sort(function (p, q) { return p.y - q.y; });
    for (i = 0; i < list.length; i++) drawFighter(W, list[i], me, now);

    for (i = 0; i < W.bullets.length; i++) {
      var b = W.bullets[i], ally = me ? b.team === me.team : b.team === 0;
      if (b.lob) {
        ctx.strokeStyle = ally ? 'rgba(47,155,255,.8)' : 'rgba(255,70,70,.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(b.x1, b.y1, b.rad, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 10, 5, 0, 0, 6.283); ctx.fill();
        emo(b.icon, b.x, b.y - (b.h || 0), 22);
      } else {
        ctx.fillStyle = ally ? '#8fd3ff' : '#ff8f8f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, 6.283); ctx.fill(); ctx.stroke();
        emo(b.icon, b.x, b.y, b.r * 1.5);
      }
    }
    ctx.globalAlpha = 0.93; ctx.drawImage(layer.bush, 0, 0); ctx.globalAlpha = 1;
    drawParts(dt);

    if (W.mode === 'survival' && W.fogR < 5000) {
      ctx.fillStyle = 'rgba(150,95,225,.45)';
      ctx.beginPath(); ctx.rect(-3000, -3000, mw + 6000, mh + 6000); ctx.moveTo(W.cx + Math.max(0, W.fogR), W.cy); ctx.arc(W.cx, W.cy, Math.max(0, W.fogR), 0, 6.283); ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(235,215,255,.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(W.cx, W.cy, Math.max(0, W.fogR), 0, 6.283); ctx.stroke();
    }
    ctx.restore();
  }

  function pill(s, x, y, size, bg, fg) {
    ctx.font = '800 ' + size + 'px ' + TF;
    var w = ctx.measureText(s).width + 22, h = size + 14;
    ctx.fillStyle = bg || 'rgba(30,20,50,.72)'; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    text(s, x, y + 1, '800 ' + size + 'px ' + TF, fg || '#fff');
  }

  function drawHud(W, inp, now) {
    var me = W.player, sf = R.safe, top = 8 + sf.t, i;
    var mt = me && W.mode === 'gem' ? me.team : 0; // 내 팀(보석 모으기)
    // 위 가운데 안내
    if (W.mode === 'survival') {
      pill('🐾 남은 동물 ' + A.aliveCount(W) + (me ? '   ⭐ ' + me.kills : ''), VW / 2, top + 16, 14);
    } else {
      var tl = Math.ceil(W.timeLeft === undefined ? 170 : W.timeLeft);
      pill('우리 💎' + W.teamGems[mt] + ' : ' + W.teamGems[1 - mt] + ' 상대', VW / 2, top + 16, 14);
      pill('⏱ ' + Math.floor(tl / 60) + ':' + ('0' + tl % 60).slice(-2) + '  목표 10개', VW / 2, top + 46, 11);
      if (W.holdTeam >= 0 && !W.result) {
        var mine = W.holdTeam === mt;
        pill((mine ? '우리 팀 승리까지 ' : '상대 팀 승리까지 ') + Math.max(0, Math.ceil(W.holdT)), VW / 2, top + 78, 18, mine ? 'rgba(47,155,255,.9)' : 'rgba(255,80,80,.9)');
      }
    }
    // 알림 줄
    var fy = top + (W.mode === 'survival' ? 46 : 104);
    for (i = feed.length - 1; i >= 0; i--) {
      var fd = feed[i];
      fd.t -= 1 / 60;
      if (fd.t <= 0) { feed.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, fd.t);
      pill(fd.s, VW / 2, fy + (feed.length - 1 - i) * 24, 11, fd.mine ? 'rgba(255,170,30,.85)' : 'rgba(30,20,50,.55)');
      ctx.globalAlpha = 1;
    }
    // 작은 지도
    var ms = 72, mx = VW - ms - 8 - sf.r, my = top, m = W.map, q = ms / (m.w * T);
    ctx.fillStyle = 'rgba(30,20,50,.8)'; rr(ctx, mx - 3, my - 3, ms + 6, ms + 6, 8); ctx.fill();
    ctx.save(); rr(ctx, mx, my, ms, ms, 5); ctx.clip();
    ctx.globalAlpha = 0.9; ctx.drawImage(layer.mini, mx, my, ms, ms); ctx.globalAlpha = 1;
    if (W.mode === 'survival' && W.fogR < 5000) {
      ctx.fillStyle = 'rgba(150,95,225,.6)';
      ctx.beginPath(); ctx.rect(mx, my, ms, ms); ctx.moveTo(mx + W.cx * q + Math.max(0, W.fogR * q), my + W.cy * q); ctx.arc(mx + W.cx * q, my + W.cy * q, Math.max(0, W.fogR * q), 0, 6.283); ctx.fill('evenodd');
    }
    for (i = 0; i < W.gems.length; i++) { ctx.fillStyle = '#c56cff'; ctx.fillRect(mx + W.gems[i].x * q - 1.5, my + W.gems[i].y * q - 1.5, 3, 3); }
    for (i = 0; i < W.fighters.length; i++) {
      var f = W.fighters[i];
      if (!f.alive) continue;
      var ally = me ? f.team === me.team : f.team === 0;
      if (me && !ally && !A.sees(W, me, f)) continue;
      ctx.fillStyle = f === me ? '#fff' : ally ? C_ALLY : C_FOE;
      ctx.beginPath(); ctx.arc(mx + f.x * q, my + f.y * q, f === me ? 3.6 : 2.6, 0, 6.283); ctx.fill();
      if (f === me) { ctx.strokeStyle = C_ME; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    ctx.restore();

    // 조작 단추
    var L = A.Input.layout(VW, VH, sf);
    if (inp && inp.touch) {
      stick(inp.move, L.move); stick(inp.aim, L.aim);
      if (!inp.aim) text('쏘기', L.aim.x, L.aim.y, '800 13px ' + TF, 'rgba(255,255,255,.8)');
      if (!inp.move) text('이동', L.move.x, L.move.y, '800 13px ' + TF, 'rgba(255,255,255,.8)');
    }
    if (me) {
      var s = L.sup, ready = me.sup >= 1, pulse = ready ? 1 + Math.sin(now * 8) * 0.06 : 1;
      ctx.fillStyle = ready ? 'rgba(255,196,30,.95)' : 'rgba(30,20,50,.55)';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * pulse, 0, 6.283); ctx.fill();
      ctx.strokeStyle = ready ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.stroke();
      if (!ready) {
        ctx.strokeStyle = '#ffc41e'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 4, -Math.PI / 2, -Math.PI / 2 + me.sup * 6.283); ctx.stroke();
      }
      ctx.globalAlpha = ready ? 1 : 0.6; emo(me.ch.emoji, s.x, s.y - 5, 22); ctx.globalAlpha = 1;
      text(ready ? '필살기!' : Math.floor(me.sup * 100) + '%', s.x, s.y + 20, '900 11px ' + TF, ready ? '#5a3200' : '#fff');
      if (!inp.touch) text('스페이스', s.x, s.y + s.r + 11, '800 11px ' + TF, '#fff', 'rgba(30,20,50,.7)', 3);
    }

    // 가운데 큰 글자
    var big = null, sub = null, cy = VH * (VH < 500 ? 0.52 : 0.36);
    if (W.state === 'count') {
      var n = Math.ceil(W.countT - 0.3);
      big = n > 0 ? '' + Math.min(3, n) : '시작!';
      sub = W.mode === 'survival' ? '끝까지 살아남아요!' : '보석 10개를 모아 지켜요!';
    } else if (W.ending >= 0 || W.state === 'over') {
      var r = W.result;
      if (W.mode === 'survival') big = r.rank === 1 ? '🏆 1등!' : r.rank ? '퐁! ' + r.rank + '등' : '끝!';
      else big = r.draw ? '비겼어요' : r.win ? '🎉 승리!' : '아쉬워요';
    } else if (W.t < 0.7) big = '시작!';
    else if (me && !me.alive && W.humans && W.mode === 'survival') { big = '퐁! ' + me.rank + '등'; sub = '친구를 응원해요!'; }
    else if (me && !me.alive && W.mode === 'gem') { big = '' + Math.max(1, Math.ceil(me.respawn)); sub = '곧 다시 나와요'; }
    if (big) text(big, VW / 2, cy, '900 ' + Math.min(64, VW * 0.15) + 'px ' + TF, '#fff', 'rgba(30,20,50,.85)', 8);
    if (sub) pill(sub, VW / 2, cy + 56, 15);
    if (me && me.alive && me.fogged) {
      ctx.fillStyle = 'rgba(150,60,220,' + (0.14 + Math.sin(now * 8) * 0.06) + ')'; ctx.fillRect(0, 0, VW, VH);
      pill('안개 밖이에요! 안쪽으로!', VW / 2, VH * 0.24, 15, 'rgba(120,50,200,.9)');
    }
  }
  function stick(st, home) {
    var ox = st ? st.ox : home.x, oy = st ? st.oy : home.y;
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ox, oy, 48, 0, 6.283); ctx.fill(); ctx.stroke();
    if (st) {
      var dx = st.x - st.ox, dy = st.y - st.oy, l = Math.hypot(dx, dy), k = l > 48 ? 48 / l : 1;
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.arc(ox + dx * k, oy + dy * k, 22, 0, 6.283); ctx.fill();
    }
  }

  R.draw = function (W, inp, now, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = layer ? layer.th.bg : '#2b2440';
    ctx.fillRect(0, 0, VW, VH);
    if (!W || !layer) return;
    drawWorld(W, inp, now, dt);
    drawHud(W, inp, now);
  };
})();
