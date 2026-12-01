// 점프 코스 — 그리기. 그림은 전부 캔버스 도형과 이모지.
(function () {
  'use strict';
  var O = window.Obby, C = O.C, P = O.P;
  var JC = window.JC = window.JC || {};
  var R = JC.R = {};
  var FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  R.THEMES = [
    { name: '하늘 섬', sky: ['#7cc9ff', '#e6f7ff'], block: '#b9814f', top: '#6fcf5f', edge: '#96683c', deco: ['☁️', '☁️', '🎈'], plank: '#d9a066' },
    { name: '사탕 나라', sky: ['#ffbfe0', '#fff2c2'], block: '#ff9ec4', top: '#fffafc', edge: '#ee79a8', deco: ['🍭', '🍬', '🧁'], plank: '#c98be0' },
    { name: '얼음 동굴', sky: ['#35527f', '#a5d2f2'], block: '#7c9fc4', top: '#f4fbff', edge: '#5d82a8', deco: ['❄️', '❄️', '💎'], plank: '#9cc4dd' },
    { name: '불꽃 화산', sky: ['#40203a', '#e9824a'], block: '#6d4b4b', top: '#2f2327', edge: '#503636', deco: ['✨', '☄️', '🔥'], plank: '#b0703f' },
    { name: '밤하늘', sky: ['#1b2150', '#5c4d90'], block: '#6f6aa8', top: '#bdb8f2', edge: '#55508a', deco: ['⭐', '🌙', '🪐'], plank: '#8f8ad0' }
  ];
  var TELE = ['#ff6b9d', '#4dc3ff', '#ffc233', '#7be06b'];

  var sprites = {}, dpr = 1;
  R.setDpr = function (d) { if (d !== dpr) { dpr = d; sprites = {}; } };
  function spr(ch, size) {
    size = Math.max(8, Math.round(size));
    var k = ch + '|' + size, c = sprites[k];
    if (!c) {
      c = document.createElement('canvas');
      var d = Math.ceil(size * 1.5);
      c.width = c.height = Math.ceil(d * dpr);
      var x = c.getContext('2d');
      x.scale(dpr, dpr);
      x.font = size + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(ch, d / 2, d / 2 + size * 0.06);
      c._d = d;
      sprites[k] = c;
    }
    return c;
  }
  function emoji(ctx, ch, x, y, size) { var c = spr(ch, size); ctx.drawImage(c, x - c._d / 2, y - c._d / 2, c._d, c._d); }
  R.emoji = emoji;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ───────── 반짝 조각 ─────────
  var parts = R.parts = [];
  R.clearFx = function () { parts.length = 0; };
  R.burst = function (x, y, what, n, o) {
    o = o || {};
    for (var i = 0; i < n; i++) {
      var a = o.up ? -Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * 6.283, v = (o.v || 5) * (0.4 + Math.random() * 0.8);
      parts.push({
        x: x + (Math.random() - 0.5) * (o.spread || 0.2), y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        g: o.g === undefined ? 18 : o.g, life: (o.life || 0.5) * (0.7 + Math.random() * 0.6), max: o.life || 0.5,
        ch: what.length <= 3 && what[0] !== '#' ? what : null, color: what[0] === '#' ? what : null, s: (o.size || 0.35) * (0.7 + Math.random() * 0.6)
      });
    }
    if (parts.length > 260) parts.splice(0, parts.length - 260);
  };
  R.float = function (x, y, text, color) {
    parts.push({ x: x, y: y, vx: 0, vy: -2.2, g: 0, life: 0.8, max: 0.8, txt: text, color: color || '#ff5c8a', s: 0.6 });
  };
  R.stepFx = function (dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
  };

  var mp = { x: 0, y: 0 };
  var gradCache = {};

  function hash(n) { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }

  // o: { ts, time, owned(이미 모은 별), skin, hat, pv:{sx,sy,show,blink}, editor, ghosts:[{x,y,a}] }
  R.draw = function (ctx, W, H, L, st, cam, o) {
    var ts = o.ts, th = R.THEMES[L.theme] || R.THEMES[0], time = o.time || 0, t = st.t;
    var gk = L.theme + '|' + H, grad = gradCache[gk];
    if (!grad) { grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.sky[0]); grad.addColorStop(1, th.sky[1]); gradCache = {}; gradCache[gk] = grad; }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    var i, n;
    // 멀리 떠 있는 장식
    ctx.globalAlpha = 0.55;
    for (i = 0; i < (o.bare ? 0 : 9); i++) {
      var span = W + 260, dx = hash(i + 1) * span * 3 - cam.x * ts * (0.12 + hash(i + 7) * 0.2) + time * (4 + i) * (L.theme === 3 ? -1 : 1);
      dx = ((dx % span) + span) % span - 130;
      var dy = H * (0.06 + hash(i + 20) * 0.55) - cam.y * ts * 0.05;
      emoji(ctx, th.deco[i % th.deco.length], dx, dy, 26 + hash(i + 40) * 44);
    }
    ctx.globalAlpha = 1;

    var tx0 = Math.max(0, Math.floor(cam.x)), tx1 = Math.min(L.w - 1, Math.floor(cam.x + W / ts));
    var ty0 = Math.max(0, Math.floor(cam.y)), ty1 = Math.min(L.h - 1, Math.floor(cam.y + H / ts));
    var tx, ty, k, c, px, py;
    function X(v) { return Math.round((v - cam.x) * ts); }
    function Y(v) { return Math.round((v - cam.y) * ts); }

    // 움직이는 발판의 길
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (i = 0; i < L.movers.length; i++) {
      var m = L.movers[i];
      n = m.len;
      for (var q = 0; q <= n; q++) {
        var rx = m.ax === 0 ? m.x0 + q + m.w / 2 : m.x0 + m.w / 2, ry = m.ax === 0 ? m.y0 + 0.2 : m.y0 + q + 0.2;
        ctx.beginPath(); ctx.arc(X(rx), Y(ry), Math.max(2, ts * 0.06), 0, 6.3); ctx.fill();
      }
    }

    var bw = ts + 1;
    for (ty = ty0; ty <= ty1; ty++) for (tx = tx0; tx <= tx1; tx++) {
      k = ty * L.w + tx; c = L.g[k];
      if (c === C.EMPTY) continue;
      px = X(tx); py = Y(ty);
      var cxp = px + ts / 2, cyp = py + ts / 2, idx = L.ix[k];
      switch (c) {
        case C.BLOCK:
          ctx.fillStyle = th.block; ctx.fillRect(px, py, bw, bw);
          if (ty === 0 || L.g[k - L.w] !== C.BLOCK) { ctx.fillStyle = th.top; ctx.fillRect(px, py, bw, Math.ceil(ts * 0.22)); }
          else if (hash(k) > 0.7) { ctx.fillStyle = th.edge; ctx.fillRect(px + ts * 0.25, py + ts * 0.3, ts * 0.22, ts * 0.16); ctx.fillRect(px + ts * 0.6, py + ts * 0.62, ts * 0.18, ts * 0.14); }
          if (ty === L.h - 1 || L.g[k + L.w] !== C.BLOCK) { ctx.fillStyle = th.edge; ctx.fillRect(px, py + ts - Math.ceil(ts * 0.1), bw, Math.ceil(ts * 0.1) + 1); }
          break;
        case C.ICE:
          ctx.fillStyle = '#bfeaff'; ctx.fillRect(px, py, bw, bw);
          ctx.fillStyle = '#e9f9ff'; ctx.fillRect(px, py, bw, Math.ceil(ts * 0.18));
          ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(1.5, ts * 0.06);
          ctx.beginPath(); ctx.moveTo(px + ts * 0.25, py + ts * 0.75); ctx.lineTo(px + ts * 0.6, py + ts * 0.4); ctx.stroke();
          break;
        case C.ONEWAY:
          ctx.fillStyle = th.plank; rr(ctx, px, py, bw, ts * 0.3, ts * 0.1); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(px + 2, py + 2, ts - 4, Math.max(2, ts * 0.07));
          break;
        case C.SPIKE: case C.SPIKED:
          ctx.fillStyle = '#eef2f6'; ctx.strokeStyle = '#8492a6'; ctx.lineWidth = 1;
          for (n = 0; n < 3; n++) {
            var sx = px + ts * (0.1 + n * 0.8 / 3), sw = ts * 0.8 / 3;
            ctx.beginPath();
            if (c === C.SPIKE) { ctx.moveTo(sx, py + ts); ctx.lineTo(sx + sw / 2, py + ts * 0.42); ctx.lineTo(sx + sw, py + ts); }
            else { ctx.moveTo(sx, py); ctx.lineTo(sx + sw / 2, py + ts * 0.58); ctx.lineTo(sx + sw, py); }
            ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          break;
        case C.LAVA:
          var topL = ty === 0 || L.g[k - L.w] !== C.LAVA, wv = topL ? ts * (0.2 + 0.05 * Math.sin(time * 3 + tx * 1.3)) : 0;
          ctx.fillStyle = '#ff6a1a'; ctx.fillRect(px, py + wv, bw, bw - wv);
          if (topL) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(px, py + wv, bw, Math.ceil(ts * 0.14)); }
          else if (hash(k + Math.floor(time * 2)) > 0.86) { ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(cxp, cyp, ts * 0.12, 0, 6.3); ctx.fill(); }
          break;
        case C.CR: case C.CL:
          ctx.fillStyle = '#4b5263'; ctx.fillRect(px, py, bw, bw);
          ctx.fillStyle = '#2f3440'; ctx.fillRect(px, py + ts * 0.3, bw, ts * 0.7);
          ctx.strokeStyle = '#ffe26b'; ctx.lineWidth = Math.max(2, ts * 0.08);
          var off = ((time * 1.6 * (c === C.CR ? 1 : -1)) % 0.5 + 0.5) % 0.5;
          ctx.save(); ctx.beginPath(); ctx.rect(px, py, ts, ts * 0.3); ctx.clip();
          for (n = -1; n < 3; n++) {
            var ax = px + (n * 0.5 + off) * ts, dd = (c === C.CR ? 1 : -1) * ts * 0.12;
            ctx.beginPath(); ctx.moveTo(ax - dd, py + ts * 0.05); ctx.lineTo(ax + dd, py + ts * 0.15); ctx.lineTo(ax - dd, py + ts * 0.25); ctx.stroke();
          }
          ctx.restore();
          break;
        case C.SPRING:
          var sq = o.springT && o.springT[k] ? Math.max(0, 1 - (time - o.springT[k]) * 5) : 0;
          ctx.fillStyle = '#6a6f80'; ctx.fillRect(px, py + ts * 0.45, bw, ts * 0.55 + 1);
          ctx.fillStyle = '#ff5a6e'; rr(ctx, px + 1, py + ts * 0.02 - sq * ts * 0.25, ts - 2, ts * 0.28, ts * 0.1); ctx.fill();
          ctx.strokeStyle = '#d7dbe6'; ctx.lineWidth = Math.max(2, ts * 0.08);
          ctx.beginPath(); ctx.moveTo(px + ts * 0.3, py + ts * 0.45); ctx.lineTo(px + ts * 0.7, py + ts * 0.38); ctx.lineTo(px + ts * 0.3, py + ts * 0.31); ctx.stroke();
          break;
        case C.FALL:
          var cr = st.cr[idx] || 0, fy = 0, fa = 1;
          if (cr >= P.CRT) { var ft = cr - P.CRT; if (ft > 0.7) break; fy = ft * ft * 14 * ts; fa = 1 - ft / 0.7; }
          var shx = cr > 0 && cr < P.CRT ? Math.sin(time * 60) * ts * 0.05 : 0;
          ctx.globalAlpha = fa;
          ctx.fillStyle = '#e2c48f'; rr(ctx, px + 1 + shx, py + fy, ts - 2, ts * 0.6, ts * 0.12); ctx.fill();
          ctx.strokeStyle = '#a07c45'; ctx.lineWidth = Math.max(1.5, ts * 0.05);
          ctx.beginPath(); ctx.moveTo(px + ts * 0.3 + shx, py + fy); ctx.lineTo(px + ts * 0.45 + shx, py + ts * 0.3 + fy); ctx.lineTo(px + ts * 0.35 + shx, py + ts * 0.6 + fy);
          ctx.moveTo(px + ts * 0.45 + shx, py + ts * 0.3 + fy); ctx.lineTo(px + ts * 0.7 + shx, py + ts * 0.4 + fy); ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        case C.TA: case C.TB:
          var on = O.timedOn(c, t), left = O.timedLeft(t), col = c === C.TA ? '#ff7fb6' : '#5fd0e8';
          if (on) {
            if (left < 0.6 && Math.floor(time * 10) % 2) ctx.globalAlpha = 0.45;
            ctx.fillStyle = col; rr(ctx, px + 1, py + 1, ts - 2, ts - 2, ts * 0.22); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, px + ts * 0.18, py + ts * 0.14, ts * 0.4, ts * 0.16, ts * 0.08); ctx.fill();
            ctx.globalAlpha = 1;
          } else {
            ctx.strokeStyle = col; ctx.globalAlpha = left < 0.6 ? 0.9 : 0.4; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
            rr(ctx, px + 3, py + 3, ts - 6, ts - 6, ts * 0.2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
          break;
        case C.WUP: case C.WL: case C.WR:
          ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1.5, ts * 0.05);
          for (n = 0; n < 2; n++) {
            var ph = ((time * 1.8 + hash(k + n * 9)) % 1), a1 = Math.sin(ph * Math.PI);
            ctx.globalAlpha = a1 * 0.8;
            ctx.beginPath();
            if (c === C.WUP) { var wx = px + ts * (0.25 + n * 0.5); ctx.moveTo(wx, py + ts * (1 - ph)); ctx.lineTo(wx, py + ts * (1 - ph) - ts * 0.35); }
            else { var wy = py + ts * (0.25 + n * 0.5), d2 = c === C.WR ? ph : 1 - ph; ctx.moveTo(px + ts * d2, wy); ctx.lineTo(px + ts * d2 + (c === C.WR ? 1 : -1) * ts * 0.35, wy); }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          break;
        case C.GUP: case C.GDN:
          var gc = c === C.GUP ? '#b47bff' : '#48c98b', bob = Math.sin(time * 5 + tx) * ts * 0.06 * (c === C.GUP ? -1 : 1);
          ctx.fillStyle = gc; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(cxp, cyp, ts * 0.48, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.arc(cxp, cyp, ts * 0.36, 0, 6.3); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath();
          var sgn = c === C.GUP ? -1 : 1;
          ctx.moveTo(cxp, cyp + sgn * ts * 0.24 + bob); ctx.lineTo(cxp - ts * 0.2, cyp - sgn * ts * 0.02 + bob); ctx.lineTo(cxp - ts * 0.08, cyp - sgn * ts * 0.02 + bob);
          ctx.lineTo(cxp - ts * 0.08, cyp - sgn * ts * 0.22 + bob); ctx.lineTo(cxp + ts * 0.08, cyp - sgn * ts * 0.22 + bob); ctx.lineTo(cxp + ts * 0.08, cyp - sgn * ts * 0.02 + bob);
          ctx.lineTo(cxp + ts * 0.2, cyp - sgn * ts * 0.02 + bob); ctx.closePath(); ctx.fill();
          break;
        case C.KEY:
          if (!((st.gotK >> idx) & 1)) emoji(ctx, '🔑', cxp, cyp + Math.sin(time * 4 + tx) * ts * 0.08, ts * 0.7);
          break;
        case C.DOOR:
          if (!((st.open >> idx) & 1)) {
            ctx.fillStyle = '#a8703a'; ctx.fillRect(px, py, bw, bw);
            ctx.fillStyle = '#8a5a2c'; ctx.fillRect(px + ts * 0.12, py, ts * 0.08, bw); ctx.fillRect(px + ts * 0.8, py, ts * 0.08, bw);
            emoji(ctx, '🔒', cxp, cyp, ts * 0.55);
          }
          break;
        case C.SW:
          ctx.fillStyle = '#5b6170'; rr(ctx, px + ts * 0.1, py + ts * 0.7, ts * 0.8, ts * 0.3, ts * 0.08); ctx.fill();
          ctx.fillStyle = st.sw ? '#4d9dff' : '#ff5b5b';
          rr(ctx, px + ts * 0.22, py + (st.sw ? ts * 0.56 : ts * 0.4), ts * 0.56, ts * 0.34, ts * 0.12); ctx.fill();
          break;
        case C.BR: case C.BRI:
          var solid = c === C.BR ? st.sw : !st.sw, bc = c === C.BR ? '#4d9dff' : '#ff5b5b';
          if (solid) {
            ctx.fillStyle = bc; rr(ctx, px, py, bw, bw, ts * 0.12); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(px + ts * 0.15, py + ts * 0.12, ts * 0.7, ts * 0.12);
          } else {
            ctx.strokeStyle = bc; ctx.globalAlpha = 0.55; ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
            ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6); ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
          break;
        case C.CP:
          var act = st.cpi === idx, flip = st.cp && act ? st.cp.gd : 1;
          ctx.fillStyle = '#f2f2f2'; ctx.fillRect(px + ts * 0.3, py, Math.max(2, ts * 0.08), ts);
          ctx.fillStyle = act ? '#35c46a' : '#b9bfcc';
          var wvv = act ? Math.sin(time * 8) * ts * 0.05 : 0;
          ctx.beginPath(); ctx.moveTo(px + ts * 0.38, py + ts * 0.05); ctx.lineTo(px + ts * 0.9, py + ts * 0.22 + wvv); ctx.lineTo(px + ts * 0.38, py + ts * 0.45); ctx.closePath(); ctx.fill();
          if (o.cpPop && o.cpPop.i === idx) { var pp = (time - o.cpPop.t); if (pp < 0.5) { ctx.strokeStyle = '#35c46a'; ctx.globalAlpha = 1 - pp * 2; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cxp, cyp, ts * (0.4 + pp * 2), 0, 6.3); ctx.stroke(); ctx.globalAlpha = 1; } }
          break;
        case C.END:
          ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); ctx.arc(cxp, cyp, ts * (0.62 + Math.sin(time * 4) * 0.06), 0, 6.3); ctx.fill();
          emoji(ctx, '🏁', cxp, cyp, ts * 0.95);
          break;
        case C.STAR:
          if (!((st.stars >> idx) & 1)) {
            if ((o.owned >> idx) & 1) ctx.globalAlpha = 0.35;
            emoji(ctx, '⭐', cxp, cyp + Math.sin(time * 3 + tx) * ts * 0.1, ts * 0.85);
            ctx.globalAlpha = 1;
          }
          break;
        case C.COIN:
          if (!st.coin[idx]) {
            var cw = Math.abs(Math.cos(time * 3 + tx * 0.7)) * 0.7 + 0.3;
            ctx.fillStyle = '#ffc928'; ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.22 * cw, ts * 0.22, 0, 0, 6.3); ctx.fill();
            ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(cxp - ts * 0.05 * cw, cyp - ts * 0.05, ts * 0.08 * cw, ts * 0.08, 0, 0, 6.3); ctx.fill();
          }
          break;
        default:
          if (c >= C.D1 && c <= C.D4) {
            var tc = TELE[c - C.D1];
            ctx.fillStyle = tc; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.46, ts * 0.52, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
            ctx.strokeStyle = tc; ctx.lineWidth = Math.max(3, ts * 0.12);
            ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.36, ts * 0.44, 0, time * 3, time * 3 + 4.4); ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, ts * 0.06);
            ctx.beginPath(); ctx.ellipse(cxp, cyp, ts * 0.2, ts * 0.26, 0, -time * 4, -time * 4 + 3.4); ctx.stroke();
          }
      }
    }

    // 움직이는 발판
    for (i = 0; i < L.movers.length; i++) {
      var mv = L.movers[i]; O.moverPos(mv, t, mp);
      px = X(mp.x); py = Y(mp.y);
      ctx.fillStyle = '#f6c453'; rr(ctx, px, py, mv.w * ts, ts * 0.4, ts * 0.12); ctx.fill();
      ctx.fillStyle = '#d69a2a'; ctx.fillRect(px + ts * 0.1, py + ts * 0.26, mv.w * ts - ts * 0.2, ts * 0.08);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(px + ts * 0.1, py + ts * 0.06, mv.w * ts - ts * 0.2, ts * 0.07);
    }
    // 고슴도치
    for (i = 0; i < L.hogs.length; i++) {
      var hg = L.hogs[i], hx = O.hogX(hg, t), hx2 = O.hogX(hg, t + 0.05);
      ctx.save(); ctx.translate(X(hx), Y(hg.y + 0.62) + Math.abs(Math.sin(time * 9 + i)) * -ts * 0.05);
      if (hx2 > hx) ctx.scale(-1, 1);
      emoji(ctx, '🦔', 0, 0, ts * 0.9); ctx.restore();
    }
    // 도는 막대
    for (i = 0; i < L.rotors.length; i++) {
      var ro = L.rotors[i], an = O.rotAng(ro, t), ex = ro.x + Math.cos(an) * ro.len, ey = ro.y + Math.sin(an) * ro.len;
      ctx.lineCap = 'round';
      ctx.strokeStyle = L.theme === 3 ? '#ff7a2f' : '#ff5a8a'; ctx.lineWidth = ts * 0.34;
      ctx.beginPath(); ctx.moveTo(X(ro.x), Y(ro.y)); ctx.lineTo(X(ex), Y(ey)); ctx.stroke();
      ctx.strokeStyle = L.theme === 3 ? '#ffd23f' : '#fff'; ctx.lineWidth = ts * 0.12; ctx.setLineDash([ts * 0.25, ts * 0.3]);
      ctx.beginPath(); ctx.moveTo(X(ro.x), Y(ro.y)); ctx.lineTo(X(ex), Y(ey)); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#5b6170'; ctx.beginPath(); ctx.arc(X(ro.x), Y(ro.y), ts * 0.26, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#c9cfdb'; ctx.beginPath(); ctx.arc(X(ro.x), Y(ro.y), ts * 0.1, 0, 6.3); ctx.fill();
    }

    // 주인공
    var pv = o.pv;
    if (pv && pv.show) {
      if (o.ghosts) for (i = 0; i < o.ghosts.length; i++) {
        var gh = o.ghosts[i];
        ctx.globalAlpha = gh.a * 0.45; emoji(ctx, o.skin, X(gh.x + P.W / 2), Y(gh.y + P.H / 2), ts * 1.02);
      }
      ctx.globalAlpha = 1;
      var bxp = X(st.x + P.W / 2), byp = Y(st.gd > 0 ? st.y + P.H : st.y);
      ctx.save(); ctx.translate(bxp, byp); ctx.scale(pv.sx, pv.sy * st.gd);
      // 발
      var run = st.onG && Math.abs(st.vx) > 0.5 ? Math.sin(time * 22) : 0;
      ctx.fillStyle = '#5a4a42';
      ctx.beginPath(); ctx.ellipse(-ts * 0.17, -ts * 0.05 - Math.max(0, run) * ts * 0.1, ts * 0.13, ts * 0.08, 0, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.ellipse(ts * 0.17, -ts * 0.05 - Math.max(0, -run) * ts * 0.1, ts * 0.13, ts * 0.08, 0, 0, 6.3); ctx.fill();
      emoji(ctx, o.skin, 0, -ts * 0.5, ts * 0.98);
      if (o.hat) emoji(ctx, o.hat, 0, -ts * 1.02, ts * 0.56);
      ctx.restore();
      if (st.keys > 0) emoji(ctx, '🔑', bxp + ts * 0.5, byp - st.gd * ts * 1.1, ts * 0.4);
    }

    // 조각
    for (i = 0; i < parts.length; i++) {
      var p = parts[i], al = Math.min(1, p.life / p.max * 1.7);
      ctx.globalAlpha = al;
      if (p.txt) {
        ctx.font = '800 ' + Math.round(ts * p.s) + 'px system-ui, "Malgun Gothic", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(p.txt, X(p.x), Y(p.y)); ctx.fillStyle = p.color; ctx.fillText(p.txt, X(p.x), Y(p.y));
      } else if (p.ch) emoji(ctx, p.ch, X(p.x), Y(p.y), ts * p.s);
      else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), ts * p.s * 0.3 * al, 0, 6.3); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    // 물 (앞에 덮는다)
    for (ty = ty0; ty <= ty1; ty++) for (tx = tx0; tx <= tx1; tx++) {
      k = ty * L.w + tx;
      if (!L.wet[k]) continue;
      px = X(tx); py = Y(ty);
      var topW = ty === 0 || !L.wet[k - L.w], wo = topW ? ts * (0.12 + 0.04 * Math.sin(time * 2.5 + tx)) : 0;
      ctx.fillStyle = 'rgba(70,160,255,.42)'; ctx.fillRect(px, py + wo, bw, bw - wo);
      if (topW) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(px, py + wo, bw, Math.max(2, ts * 0.06)); }
    }
  };

  // 편집기·가게에서 쓰는 한 칸짜리 그림
  R.icon = function (ch, px) {
    var c = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = Math.round(px * d);
    c.style.width = c.style.height = px + 'px';
    var x = c.getContext('2d');
    x.scale(d, d);
    var old = dpr; R.setDpr(d);
    if (ch === '.') { x.strokeStyle = '#c8c2d6'; x.setLineDash([3, 3]); x.strokeRect(4, 4, px - 8, px - 8); }
    else if (ch === 'S') emoji(x, '🚩', px / 2, px / 2, px * 0.7);
    else if (ch === '-' || ch === '|') {
      x.fillStyle = '#9aa3b5';
      for (var i = 0; i < 3; i++) { x.beginPath(); x.arc(ch === '-' ? px * (0.2 + i * 0.3) : px / 2, ch === '|' ? px * (0.2 + i * 0.3) : px / 2, px * 0.07, 0, 6.3); x.fill(); }
    } else {
      var map = ch === 'R' || ch === 'r' ? ['...', '.' + ch + '.', '...'] : [ch];
      var L = O.parse({ map: map, theme: 0 }), st = O.newState(L);
      var sc = map.length === 3 ? px / 3 : px;
      x.save(); x.beginPath(); x.rect(0, 0, px, px); x.clip();
      var keep = R.THEMES[0].sky; R.THEMES[0].sky = ['#ffffff', '#ffffff'];
      gradCache = {};
      var saveParts = parts.splice(0, parts.length);
      x.globalAlpha = 1;
      R.draw(x, px, px, L, st, { x: 0, y: 0 }, { ts: sc, time: 0.4, owned: 0, pv: null, bare: true });
      Array.prototype.push.apply(parts, saveParts);
      R.THEMES[0].sky = keep; gradCache = {};
      x.restore();
    }
    R.setDpr(old);
    return c;
  };
})();
