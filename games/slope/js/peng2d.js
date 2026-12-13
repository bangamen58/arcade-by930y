// 펭귄 미끄럼 — 스티커처럼 매끈한 2D 펭귄 그림.
// 꾸미기 값(o)으로 SVG 를 만든다. 앞모습(첫 화면·결승), 뒷모습(달릴 때), 날개(따로 움직인다).
// 그림 좌표: 몸 그림은 300×380, 스키가 눈에 닿는 점이 (150, 352). 날개는 60×120, 어깨 점이 (30, 10).
(function () {
  'use strict';
  var P = window.PENG = {};
  var VB_W = 300, VB_H = 380;
  P.W = VB_W; P.H = VB_H; P.FOOT = [150, 352];
  P.SHOULDER = [[62, 192], [238, 192]];   // 왼쪽·오른쪽 날개 어깨(몸 그림 좌표)
  P.WING = [30, 10];

  function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function shade(c, f) {   // f > 0 밝게, f < 0 어둡게
    var a = hex(c).map(function (v) { return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); });
    return '#' + a.map(function (v) { return ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join('');
  }
  var BODY = 'M150 44 C 232 44 262 122 258 204 C 254 292 214 338 150 338 C 86 338 46 292 42 204 C 38 122 68 44 150 44z';

  function defs(o) {
    var bk = o.back || '#2b3560', sk = o.ski || '#ff6f9a';
    return '<defs>' +
      '<radialGradient id="bk" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="' + shade(bk, 0.28) + '"/><stop offset=".55" stop-color="' + bk + '"/><stop offset="1" stop-color="' + shade(bk, -0.35) + '"/></radialGradient>' +
      '<radialGradient id="wh" cx="45%" cy="32%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6eef9"/></radialGradient>' +
      '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(sk, 0.3) + '"/><stop offset="1" stop-color="' + shade(sk, -0.1) + '"/></linearGradient>' +
      '<radialGradient id="be" cx="45%" cy="30%" r="80%"><stop offset="0" stop-color="#ffd877"/><stop offset="1" stop-color="' + (o.beak || '#ff9f1c') + '"/></radialGradient>' +
      '<radialGradient id="ey" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#3a3f66"/><stop offset="1" stop-color="#11142a"/></radialGradient>' +
      '<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff1ff"/><stop offset="1" stop-color="#3fb8f0"/></linearGradient>' +
      '<linearGradient id="au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#ffb81c"/></linearGradient>' +
      '</defs>';
  }
  function feet() { return '<ellipse cx="118" cy="336" rx="27" ry="12" fill="url(#be)"/><ellipse cx="182" cy="336" rx="27" ry="12" fill="url(#be)"/>'; }
  // 머리 위 꾸미기: 털모자·왕관·고글(아무것도 없을 때)
  function headwear(o, front) {
    var s = '';
    if (o.hat) {
      var cuff = o.pom || '#ffffff';
      s += '<path d="M70 104 C 74 34 226 34 230 104 C 190 88 110 88 70 104z" fill="' + o.hat + '"/>' +
        '<path d="M84 74 C 110 52 150 48 176 52" stroke="#ffffff" stroke-opacity=".35" stroke-width="8" fill="none" stroke-linecap="round"/>' +
        '<path d="M62 104 C 110 84 190 84 238 104 L 236 124 C 190 104 110 104 64 124z" fill="' + cuff + '"/>' +
        '<circle cx="150" cy="30" r="19" fill="' + cuff + '"/><circle cx="144" cy="24" r="6" fill="#ffffff" opacity=".6"/>';
    } else if (o.crown) {
      s += '<path d="M100 70 L 106 22 L 128 46 L 150 12 L 172 46 L 194 22 L 200 70 C 168 62 132 62 100 70z" fill="url(#au)" stroke="#e59a00" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="150" cy="50" r="8" fill="#ff4d7a"/><circle cx="122" cy="56" r="5.5" fill="#46c8ff"/><circle cx="178" cy="56" r="5.5" fill="#46c8ff"/>' +
        '<circle cx="106" cy="22" r="5" fill="#fff2a8"/><circle cx="150" cy="12" r="5" fill="#fff2a8"/><circle cx="194" cy="22" r="5" fill="#fff2a8"/>';
    } else if (!o.glasses) {
      var st = o.ski || '#ff6f9a';
      if (front) {
        s += '<path d="M48 100 C 100 84 200 84 252 100 L 250 114 C 200 100 100 100 50 114z" fill="' + st + '"/>' +
          '<rect x="94" y="78" width="54" height="36" rx="16" fill="#ffffff"/><rect x="152" y="78" width="54" height="36" rx="16" fill="#ffffff"/>' +
          '<rect x="100" y="83" width="42" height="26" rx="12" fill="url(#gl)"/><rect x="158" y="83" width="42" height="26" rx="12" fill="url(#gl)"/>' +
          '<path d="M108 90 l10 -4" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/><path d="M166 90 l10 -4" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>';
      } else {
        s += '<path d="M46 112 C 100 128 200 128 254 112 L 254 128 C 200 144 100 144 46 128z" fill="' + st + '"/>' +
          '<rect x="128" y="116" width="44" height="22" rx="8" fill="' + shade(st, -0.2) + '"/>';
      }
    }
    return s;
  }
  function scarf(o, front) {
    if (!o.scarf) return '';
    var c = o.scarf, d = shade(c, -0.18);
    var band = '<path d="M64 206 C 110 232 190 232 236 206 L 240 228 C 190 258 110 258 60 228z" fill="' + c + '"/>' +
      '<path d="M76 222 C 120 240 180 240 224 222" stroke="#ffffff" stroke-opacity=".3" stroke-width="5" fill="none"/>';
    var tail = front ? '<path d="M186 230 C 196 254 192 274 182 290 L 160 284 C 170 268 172 252 166 236z" fill="' + d + '"/><path d="M162 282 l22 6 l-4 10 l-20 -6z" fill="' + c + '"/>'
      : '<path d="M114 232 C 104 256 108 276 118 292 L 140 286 C 130 270 128 254 134 238z" fill="' + d + '"/>';
    return front ? band + tail : tail + band;
  }
  // 앞모습 몸(날개 빼고)
  function frontBody(o) {
    var s = '';
    // 스키: 앞에서 보면 양쪽으로 비스듬히
    s += '<g transform="rotate(-9 150 352)"><rect x="52" y="342" width="100" height="17" rx="8.5" fill="url(#sk)"/><path d="M58 350 q-20 0 -24 -16" stroke="' + shade(o.ski || '#ff6f9a', 0.1) + '" stroke-width="17" fill="none" stroke-linecap="round"/></g>' +
      '<g transform="rotate(9 150 352)"><rect x="148" y="342" width="100" height="17" rx="8.5" fill="url(#sk)"/><path d="M242 350 q20 0 24 -16" stroke="' + shade(o.ski || '#ff6f9a', 0.1) + '" stroke-width="17" fill="none" stroke-linecap="round"/></g>';
    s += feet();
    s += '<path d="' + BODY + '" fill="url(#bk)"/>';
    s += '<ellipse cx="150" cy="258" rx="80" ry="78" fill="url(#wh)"/>';
    if (o.yel) s += '<ellipse cx="86" cy="196" rx="20" ry="30" fill="' + o.yel + '" transform="rotate(-20 86 196)"/><ellipse cx="214" cy="196" rx="20" ry="30" fill="' + o.yel + '" transform="rotate(20 214 196)"/>' +
      '<ellipse cx="150" cy="214" rx="56" ry="20" fill="' + o.yel + '" opacity=".55"/>';
    // 하트 얼굴
    s += '<path d="M150 122 C 128 94 76 98 78 148 C 80 186 118 204 150 210 C 182 204 220 186 222 148 C 224 98 172 94 150 122z" fill="url(#wh)"/>';
    if (o.glasses) {
      s += '<path d="M86 138 C 86 124 140 124 142 138 C 144 168 120 176 108 174 C 92 172 86 156 86 138z" fill="#1d2140"/>' +
        '<path d="M158 138 C 160 124 214 124 214 138 C 214 156 208 172 192 174 C 180 176 156 168 158 138z" fill="#1d2140"/>' +
        '<path d="M140 136 q10 -6 20 0" stroke="#1d2140" stroke-width="6" fill="none"/>' +
        '<path d="M98 140 l22 -6" stroke="#8fd8ff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M170 140 l22 -6" stroke="#8fd8ff" stroke-width="5" stroke-linecap="round" opacity=".8"/>';
    } else {
      s += '<ellipse cx="116" cy="152" rx="16" ry="20" fill="url(#ey)"/><ellipse cx="184" cy="152" rx="16" ry="20" fill="url(#ey)"/>' +
        '<circle cx="122" cy="143" r="6.5" fill="#fff"/><circle cx="190" cy="143" r="6.5" fill="#fff"/>' +
        '<circle cx="111" cy="161" r="3" fill="#fff" opacity=".9"/><circle cx="179" cy="161" r="3" fill="#fff" opacity=".9"/>';
    }
    s += '<ellipse cx="92" cy="180" rx="15" ry="9" fill="#ff8fb0" opacity=".7"/><ellipse cx="208" cy="180" rx="15" ry="9" fill="#ff8fb0" opacity=".7"/>';
    s += '<path d="M136 174 C 142 190 158 190 164 174 C 156 168 144 168 136 174z" fill="url(#be)"/>';
    s += scarf(o, true);
    s += headwear(o, true);
    s += '<ellipse cx="94" cy="88" rx="22" ry="9" fill="#ffffff" opacity=".22" transform="rotate(-32 94 88)"/>';
    return s;
  }
  // 뒷모습 몸(날개 빼고)
  function backBody(o) {
    var s = '';
    s += '<rect x="96" y="300" width="30" height="76" rx="14" fill="url(#sk)"/><rect x="174" y="300" width="30" height="76" rx="14" fill="url(#sk)"/>';
    s += '<path d="M150 44 C 232 44 262 122 258 204 C 254 292 214 336 150 336 C 86 336 46 292 42 204 C 38 122 68 44 150 44z" fill="url(#bk)"/>';
    if (o.yel) s += '<ellipse cx="66" cy="176" rx="12" ry="26" fill="' + o.yel + '" transform="rotate(-14 66 176)"/><ellipse cx="234" cy="176" rx="12" ry="26" fill="' + o.yel + '" transform="rotate(14 234 176)"/>';
    s += '<path d="M128 326 C 140 348 160 348 172 326z" fill="' + shade(o.back || '#2b3560', -0.3) + '"/>';
    s += '<ellipse cx="122" cy="338" rx="24" ry="10" fill="url(#be)"/><ellipse cx="178" cy="338" rx="24" ry="10" fill="url(#be)"/>';
    s += scarf(o, false);
    s += headwear(o, false);
    s += '<ellipse cx="108" cy="140" rx="30" ry="13" fill="#ffffff" opacity=".17" transform="rotate(-34 108 140)"/>';
    return s;
  }
  var WING = 'M30 6 C 52 10 60 62 46 106 C 40 118 24 116 20 104 C 10 70 8 22 30 6z';
  // 옆모습(오른쪽을 본다). 점프대에서 한 바퀴 돌 때 뒤→옆→앞→옆 순서로 바꿔 끼워 입체감을 낸다.
  function sideBody(o) {
    var s = '', st = o.ski || '#ff6f9a', bk = o.back || '#2b3560';
    s += '<rect x="34" y="342" width="236" height="15" rx="7.5" fill="url(#sk)"/><path d="M262 350 q24 0 28 -20" stroke="' + shade(st, 0.1) + '" stroke-width="15" fill="none" stroke-linecap="round"/>';
    s += '<ellipse cx="168" cy="338" rx="32" ry="10" fill="url(#be)"/>';
    s += '<path d="M90 296 L 60 322 L 100 320z" fill="' + shade(bk, -0.3) + '"/>';
    s += '<path d="M150 46 C 206 46 230 108 226 176 C 224 228 238 268 224 304 C 210 334 182 340 150 340 C 110 340 82 322 78 282 C 74 242 86 212 88 172 C 90 102 104 46 150 46z" fill="url(#bk)"/>';
    s += '<path d="M194 150 C 228 172 238 240 222 300 C 208 330 178 338 150 336 C 188 300 194 222 176 172z" fill="url(#wh)"/>';
    if (o.yel) s += '<ellipse cx="184" cy="190" rx="16" ry="26" fill="' + o.yel + '" transform="rotate(12 184 190)"/>';
    s += '<path d="M168 92 C 212 84 234 122 226 160 C 216 188 186 192 170 178 C 158 150 158 110 168 92z" fill="url(#wh)"/>';
    if (o.glasses) {
      s += '<path d="M182 116 C 196 108 222 110 224 124 C 226 142 210 148 196 146 C 184 144 178 130 182 116z" fill="#1d2140"/>' +
        '<path d="M182 122 L 140 118" stroke="#1d2140" stroke-width="6" stroke-linecap="round"/><path d="M194 124 l16 -5" stroke="#8fd8ff" stroke-width="4" stroke-linecap="round" opacity=".8"/>';
    } else {
      s += '<ellipse cx="202" cy="128" rx="11" ry="16" fill="url(#ey)"/><circle cx="206" cy="121" r="4.5" fill="#fff"/><circle cx="199" cy="135" r="2.2" fill="#fff" opacity=".9"/>';
    }
    s += '<ellipse cx="210" cy="160" rx="11" ry="7" fill="#ff8fb0" opacity=".7"/>';
    s += '<path d="M220 138 C 242 140 256 148 256 153 C 244 160 228 160 220 156z" fill="url(#be)"/>';
    if (o.scarf) {
      var c = o.scarf, d = shade(c, -0.18);
      s += '<path d="M96 210 C 70 218 50 230 36 228 L 42 246 C 62 246 84 232 102 224z" fill="' + d + '"/>' +
        '<path d="M88 200 C 130 214 182 214 226 196 L 228 218 C 182 236 130 236 88 222z" fill="' + c + '"/>';
    }
    // 가까운 쪽 날개
    s += '<g transform="translate(132 196) rotate(14) translate(-30 -10)"><path d="' + WING + '" fill="' + shade(bk, -0.2) + '"/><path d="M28 18 C 20 40 20 70 26 96" stroke="#ffffff" stroke-opacity=".18" stroke-width="5" fill="none" stroke-linecap="round"/></g>';
    if (o.hat) {
      var cuff = o.pom || '#ffffff';
      s += '<path d="M96 100 C 98 30 218 30 220 100 C 184 88 132 88 96 100z" fill="' + o.hat + '"/>' +
        '<path d="M90 100 C 130 84 192 84 224 98 L 222 118 C 192 104 130 104 92 118z" fill="' + cuff + '"/><circle cx="142" cy="30" r="18" fill="' + cuff + '"/>';
    } else if (o.crown) {
      s += '<g transform="translate(160 40) scale(.78) translate(-150 -40)"><path d="M100 70 L 106 22 L 128 46 L 150 12 L 172 46 L 194 22 L 200 70 C 168 62 132 62 100 70z" fill="url(#au)" stroke="#e59a00" stroke-width="3" stroke-linejoin="round"/><circle cx="150" cy="50" r="8" fill="#ff4d7a"/></g>';
    } else if (!o.glasses) {
      s += '<path d="M98 106 C 140 92 192 92 226 104 L 224 120 C 192 110 140 110 100 122z" fill="' + st + '"/>' +
        '<rect x="194" y="84" width="38" height="32" rx="13" fill="#ffffff"/><rect x="199" y="89" width="28" height="22" rx="9" fill="url(#gl)"/>';
    }
    s += '<ellipse cx="120" cy="96" rx="22" ry="9" fill="#ffffff" opacity=".2" transform="rotate(-40 120 96)"/>';
    return s;
  }
  function wingSvg(o) {
    var bk = o.back || '#2b3560';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="120" viewBox="0 0 60 120"><defs><linearGradient id="w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + shade(bk, 0.15) + '"/><stop offset="1" stop-color="' + shade(bk, -0.35) + '"/></linearGradient></defs>' +
      '<path d="' + WING + '" fill="url(#w)"/><path d="M28 18 C 20 40 20 70 26 96" stroke="#ffffff" stroke-opacity=".18" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';
  }
  function wrap(o, inner, w, h, vb) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + vb + '">' + defs(o) + inner + '</svg>';
  }
  // 날개를 그림 안에 붙인 것(고르는 창·첫 화면용). a = 날개 든 각도(라디안)
  function wingsIn(o, a) {
    var bk = o.back || '#2b3560', g = '<linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + shade(bk, 0.15) + '"/><stop offset="1" stop-color="' + shade(bk, -0.35) + '"/></linearGradient>';
    var d = a * 180 / Math.PI, L = P.SHOULDER[0], R = P.SHOULDER[1];
    return '<defs>' + g + '</defs>' +
      '<g transform="translate(' + L[0] + ' ' + L[1] + ') rotate(' + (18 + d) + ') translate(-30 -10)"><path d="' + WING + '" fill="url(#wg)"/></g>' +
      '<g transform="translate(' + R[0] + ' ' + R[1] + ') rotate(' + (-18 - d) + ') scale(-1 1) translate(-30 -10)"><path d="' + WING + '" fill="url(#wg)"/></g>';
  }
  P.frontSvg = function (o, a) { return wrap(o, wingsIn(o, a || 0) + frontBody(o), VB_W, VB_H, '0 0 ' + VB_W + ' ' + VB_H); };
  P.backSvg = function (o) { return wrap(o, backBody(o), VB_W, VB_H, '0 0 ' + VB_W + ' ' + VB_H); };
  P.sideSvg = function (o) { return wrap(o, sideBody(o), VB_W, VB_H, '0 0 ' + VB_W + ' ' + VB_H); };
  P.frontBodySvg = function (o) { return wrap(o, frontBody(o), VB_W, VB_H, '0 0 ' + VB_W + ' ' + VB_H); };
  P.wingSvg = wingSvg;
  P.url = function (svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };

  // 게임 화면용: 그림을 미리 캔버스에 그려 둔다(매 장면마다 SVG 를 다시 그리지 않게).
  // 다 되면 sp.ok = true
  P.sprite = function (o, px) {
    var sp = { ok: false }, left = 4, k = px / VB_H;
    function bake(svg, w, h, key) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        sp[key] = c; if (--left === 0) sp.ok = true;
      };
      img.src = P.url(svg);
    }
    sp.k = k;
    bake(P.backSvg(o), VB_W, VB_H, 'back');
    bake(P.frontBodySvg(o), VB_W, VB_H, 'front');
    bake(wingSvg(o), 60, 120, 'wing');
    bake(P.sideSvg(o), VB_W, VB_H, 'side');
    return sp;
  };
  // 펭귄 한 마리 그리기. x,y = 스키가 닿는 화면 점, s = 그림 1칸이 몇 화면점인지,
  // rot = 기울기, fl·fr = 왼쪽·오른쪽 날개 든 각도, view = 0 뒷모습·1 앞모습·2 옆(오른쪽 봄)·3 옆(왼쪽 봄), sx·sy = 늘이기
  P.draw = function (ctx, sp, x, y, s, rot, fl, fr, view, sx, sy, alpha) {
    if (!sp.ok) return;
    var k = sp.k, F = P.FOOT;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * (sx || 1) * (view === 3 ? -1 : 1), s * (sy || 1)); ctx.translate(-F[0], -F[1]);
    if (view >= 2) { ctx.drawImage(sp.side, 0, 0, VB_W, VB_H); ctx.restore(); return; }
    var front = view === 1;
    // 앞모습은 날개가 몸 뒤, 뒷모습은 날개가 몸 앞(옆구리에 붙어 보인다)
    if (!front) ctx.drawImage(sp.back, 0, 0, VB_W, VB_H);
    for (var i = 0; i < 2; i++) {
      var sh = P.SHOULDER[i], a = (i === 0 ? fl : fr), dx = front ? 0 : (i === 0 ? -6 : 6);
      ctx.save(); ctx.translate(sh[0] + dx, sh[1]);
      if (i === 0) ctx.rotate(0.32 + a); else { ctx.scale(-1, 1); ctx.rotate(0.32 + a); }
      ctx.drawImage(sp.wing, -P.WING[0], -P.WING[1], 60, 120);
      ctx.restore();
    }
    if (front) ctx.drawImage(sp.front, 0, 0, VB_W, VB_H);
    ctx.restore();
  };
})();
