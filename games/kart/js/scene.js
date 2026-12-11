// 꼬마 카트 — 한 장면 그리기: 카메라, 차·물건, 연기·불꽃·그림자, 날씨, 메뉴의 미리보기.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var M = K.M, G = K.G, angDiff = K.angDiff, clamp = K.clamp;
  var S = K.Scene = { cam: { x: 0, y: 5, z: 0, yaw: 0, fov: 1, ty: 0, shake: 0, mode: 'chase', t: 0 }, parts: [], ready: false };
  var proj = M.ident(), view = M.ident(), vp = M.ident(), km = M.ident(), wm = M.ident(), tm = M.ident(), skyM = M.ident(), cm = M.ident(), rollM = M.ident(), pr2 = M.ident();
  var OUT = { out: 0.03, flat: true, tint: [0.2, 0.15, 0.18] };
  var LIGHT = (function () { var l = Math.hypot(0.45, 0.8, 0.35); return [0.45 / l, 0.8 / l, 0.35 / l]; })();
  var alphaB, addB, meshes = {}, kartMeshes = {}, cur = null, env = { vp: vp, light: LIGHT, amb: 0.5, dif: 0.7, fogC: [1, 1, 1], fog: [100, 500] };
  var ROLL = { gumball: 1.3, snowball: 1.3, weed: 1.2, marble: 1.2, lavarock: 1.2, asteroid: 1.3, gearm: 1.4, coconut: 1.2, acorn: 1.2 };

  S.init = function (canvas) {
    if (!G.init(canvas)) return false;
    alphaB = new G.Batch(); addB = new G.Batch();
    var n;
    for (n in K.ITEMM) meshes['i_' + n] = G.mesh(K.simpleMesh(K.ITEMM, n));
    for (n in K.MOVERS) { var mb = new K.MB(); if (ROLL[n]) mb.at(0, -ROLL[n], 0, 0, 1); K.MOVERS[n](mb); meshes['m_' + n] = G.mesh(mb); }
    var ped = new K.MB(); ped.cyl(0, -0.3, 0, 2.3, 2.5, 0.3, '#ffffff', 24, 'y', '#f2f4ff'); ped.cyl(0, -0.02, 0, 1.9, 1.9, 0.03, '#ffd23f', 24); meshes.ped = G.mesh(ped);
    var ring = new K.MB(); ring.unlit = true; for (var i = 0; i < 20; i++) { var a = i * 0.314, b = (i + 1) * 0.314; ring.quad([Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [Math.cos(b) * 0.82, 0.5, Math.sin(b) * 0.82], [Math.cos(a) * 0.82, 0.5, Math.sin(a) * 0.82], i & 1 ? '#c79bff' : '#ffffff'); } meshes.ring = G.mesh(ring);
    S.ready = true;
    return true;
  };
  S.kartMesh = function (ch, body, paint) {
    var key = ch + '_' + body + (paint ? '_' + paint : ''), pc = paint && K.cosById ? K.cosById('paint', paint) : null;
    if (!kartMeshes[key]) kartMeshes[key] = G.mesh(K.buildBody(body, K.CHARS[ch].col, ch, pc ? pc.col : undefined));
    return kartMeshes[key];
  };
  // 꾸미기: 모자(캐릭터 종류마다 머리 높이가 달라 따로 만든다)·깃발
  S.hatMesh = function (id, ch) { var kd = K.CHARS[ch].kind, key = 'h_' + id + '_' + kd; if (!meshes[key]) meshes[key] = G.mesh(K.buildHat(id, kd)); return meshes[key]; };
  S.flagMesh = function (id) { var key = 'f_' + id; if (!meshes[key]) meshes[key] = G.mesh(K.buildFlag(id)); return meshes[key]; };
  S.charMesh = function (ch) { if (!meshes['c' + ch]) meshes['c' + ch] = G.mesh(K.buildChar(ch)); return meshes['c' + ch]; };
  // 만화처럼 어두운 테두리선을 먼저 깔고 그 위에 그린다.
  function drawOut(m, mat, opt) {
    if (!opt || opt.alpha === undefined) { var gl = G.gl; gl.depthMask(false); G.draw(m, mat, OUT); gl.depthMask(true); }
    G.draw(m, mat, opt);
  }
  // 운전하는 캐릭터: 핸들 쪽으로 기울고, 달리면 통통 튀고, 빨라지면 뒤로 젖혀진다.
  function drawChar(ch, base, t, a, opt, cos) {
    var P = K.CHAR_PIVOT;
    M.trs(tm, P[0], P[1] + a.up, P[2], a.yaw, a.pitch, a.roll, a.sx, a.sy, a.sx); M.mul(wm, base, tm);
    M.trs(tm, -P[0], -P[1], -P[2], 0, 0, 0, 1); M.mul(cm, wm, tm);
    drawOut(S.charMesh(ch), cm, opt);
    if (cos && cos.hat) drawOut(S.hatMesh(cos.hat, ch), cm, opt);
  }
  var CA = { up: 0, yaw: 0, pitch: 0, roll: 0, sx: 1, sy: 1 };
  S.wheelMesh = function (w) { if (!meshes['w' + w]) { var o = K.buildWheel(w); meshes['w' + w] = G.mesh(o.mb); meshes['w' + w].r = o.r; } return meshes['w' + w]; };

  // 코스를 바꿀 때: 전 코스 그림을 지우고 새로 만든다.
  S.load = function (T) {
    if (cur && cur.id === T.id) return;
    if (cur) ['main', 'branch', 'decal', 'props', 'sky'].forEach(function (n) { G.free(cur[n]); });
    var b = K.buildScene(T), th = K.THEMES[T.def.theme];
    cur = { id: T.id, th: th, main: G.mesh(b.main), branch: G.mesh(b.branch), decal: G.mesh(b.decal), props: G.mesh(b.props), sky: G.mesh(b.sky), tris: b.tris };
    S.tris = b.tris; S.parts.length = 0; S.weather = null;
  };
  function setEnv(th) { env.amb = th.amb; env.dif = th.dif; env.fogC = K.hex(th.sky[1]); env.fog = th.fog; }

  // ---------- 입자 ----------
  function spawn(x, y, z, vx, vy, vz, life, size, grow, col, a, add, grav) {
    if (S.parts.length > 520) return null;
    var p = { x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, t: 0, life: life, s: size, g: grow, r: col[0], gg: col[1], b: col[2], a: a, add: add, gr: grav || 0, len: 0 };
    S.parts.push(p); return p;
  }
  S.spawn = spawn;
  var C = { white: [1, 1, 1], smoke: [0.92, 0.92, 0.95], blue: [0.35, 0.75, 1], orange: [1, 0.6, 0.15], yellow: [1, 0.9, 0.3], red: [1, 0.3, 0.15], pink: [1, 0.5, 0.75], dust: [0.8, 0.7, 0.5] };
  S.burst = function (x, y, z, n, col, sp, add, size) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, e = Math.random() * 1.2, v = sp * (0.4 + Math.random() * 0.6); spawn(x, y, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 2, Math.sin(a) * Math.cos(e) * v, 0.5 + Math.random() * 0.4, size || 0.3, -0.2, col, 1, add, 9); } };
  function stepParts(dt) {
    var ps = S.parts, i, p;
    for (i = ps.length - 1; i >= 0; i--) {
      p = ps[i]; p.t += dt;
      if (p.t >= p.life) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
      p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s = Math.max(0.01, p.s + p.g * dt);
    }
  }
  function drawParts(c) {
    var ps = S.parts, i, p;
    for (i = 0; i < ps.length; i++) {
      p = ps[i]; var f = 1 - p.t / p.life, al = p.a * (f < 0.5 ? f * 2 : 1), B = p.add ? addB : alphaB, s = p.s;
      if (p.len) { var l = Math.hypot(p.vx, p.vy, p.vz) || 1, q = p.len / l; B.quad(p.x, p.y, p.z, p.vx * q, p.vy * q, p.vz * q, c.rx * s, c.ry * s, c.rz * s, p.r, p.gg, p.b, al); }
      else B.quad(p.x, p.y, p.z, c.rx * s, c.ry * s, c.rz * s, c.ux * s, c.uy * s, c.uz * s, p.r, p.gg, p.b, al);
    }
  }
  // 차에서 나오는 연기·불꽃
  function kartFx(k, dt, near) {
    var sh = Math.sin(k.h), ch = Math.cos(k.h), bx = k.x - sh * 1.0, bz = k.z - ch * 1.0, gcol = cur.th.ground[0];
    var vx = Math.sin(k.vd) * k.sp, vz = Math.cos(k.vd) * k.sp;
    if (k.fall > 0) return;
    var rate = Math.min(2, dt * 60); // 화면 주사율이 달라도 같은 양이 나오게
    if (k.drift && !k.air) {
      var col = k.dstage === 2 ? C.orange : k.dstage === 1 ? C.blue : C.smoke;
      for (var q = -1; q <= 1; q += 2) {
        var wx = bx + ch * q * 0.66, wz = bz - sh * q * 0.66;
        if (Math.random() < 0.3 * rate) spawn(wx, k.y + 0.2, wz, vx * 0.5 + (Math.random() - 0.5) * 2, 0.8 + Math.random(), vz * 0.5 + (Math.random() - 0.5) * 2, 0.4, 0.22, 0.9, C.smoke, 0.3, false, 0);
        if (k.dstage > 0 && near && Math.random() < rate) spawn(wx, k.y + 0.15, wz, vx * 0.8 - sh * 3 + (Math.random() - 0.5) * 4, 2 + Math.random() * 3, vz * 0.8 - ch * 3 + (Math.random() - 0.5) * 4, 0.3, 0.15, -0.2, col, 1, true, 12);
      }
    }
    if ((k.boost > 0 || k.pepper > 0 || k.wings > 0) && Math.random() < rate) {
      var bc = k.pepper > 0 ? C.red : k.bkind === 1 ? C.blue : C.orange;
      for (var e = -1; e <= 1; e += 2) { var fx = bx + ch * e * 0.22 - sh * 0.25, fz = bz - sh * e * 0.22 - ch * 0.25; spawn(fx, k.y + 0.6, fz, vx * 0.86 + (Math.random() - 0.5), (Math.random() - 0.3) * 1.5, vz * 0.86 + (Math.random() - 0.5), 0.2, 0.36, -1.2, bc, 0.95, true, 0); if (near) spawn(fx, k.y + 0.6, fz, vx * 0.93, 0.4, vz * 0.93, 0.13, 0.2, -0.8, C.yellow, 1, true, 0); }
    }
    if (k.off && k.sp > 8 && !k.air && Math.random() < 0.5 * rate) spawn(bx + (Math.random() - 0.5), k.y + 0.2, bz + (Math.random() - 0.5), (Math.random() - 0.5) * 2, 1.5 + Math.random(), (Math.random() - 0.5) * 2, 0.5, 0.3, 1.2, K.hex(gcol), 0.6, false, 2);
    if (k.spin > 0 && Math.random() < 0.4 * rate) spawn(k.x + (Math.random() - 0.5) * 1.5, k.y + 1.9, k.z + (Math.random() - 0.5) * 1.5, 0, 1, 0, 0.5, 0.16, 0, C.yellow, 1, true, 0);
    if (k.slow > 0 && Math.random() < 0.6 * rate) spawn(k.x + (Math.random() - 0.5) * 1.4, k.y + 2.5, k.z + (Math.random() - 0.5) * 1.4, 0, -7, 0, 0.3, 0.07, 0, C.blue, 0.9, false, 0);
    if (k.slipT > 1 && near && Math.random() < 0.5 * rate) streak(k, 0.5);
  }
  function streak(k, a) {
    var c = S.cam, sh = Math.sin(c.yaw), ch = Math.cos(c.yaw), ox = (Math.random() - 0.5) * 9, oy = Math.random() * 4.5, p;
    if (Math.abs(ox) < 1.6 && oy < 2.2) return;
    p = spawn(k.x + sh * 26 + ch * ox, k.y + oy, k.z + ch * 26 - sh * ox, -sh * 14, 0, -ch * 14, 0.4, 0.03, 0, C.white, a, true, 0); if (p) p.len = 2.6;
  }
  // 날씨: 카메라 둘레에 눈·불티·낙엽·물방울·꽃가루·반딧불이 떠다닌다
  var WX = {
    snow: { n: 70, col: [[1, 1, 1]], up: -1, s: 0.11, add: false, sway: 0.8 },
    ember: { n: 70, col: [[1, 0.6, 0.15], [1, 0.8, 0.3]], up: 1, s: 0.09, add: true, sway: 0.8 },
    leaf: { n: 60, col: [[1, 0.42, 0.16], [1, 0.7, 0.13], [0.9, 0.28, 0.15], [0.95, 0.55, 0.1]], up: -0.5, s: 0.2, add: false, sway: 2.2 },
    bubble: { n: 60, col: [[0.85, 0.97, 1], [0.7, 0.9, 1]], up: 1.2, s: 0.16, add: true, sway: 0.5 },
    confetti: { n: 80, col: [[1, 0.3, 0.55], [1, 0.85, 0.25], [0.3, 0.8, 1], [0.5, 0.95, 0.45], [0.75, 0.55, 1]], up: -0.7, s: 0.13, add: false, sway: 1.5 },
    firefly: { n: 45, col: [[0.85, 1, 0.45], [1, 0.95, 0.5]], up: 0.15, s: 0.1, add: true, sway: 1.6 }
  };
  function weatherFx(dt) {
    var w = cur.th.weather, c = S.cam, W = WX[w]; if (!W) return;
    if (!S.weather) { S.weather = []; for (var i = 0; i < W.n; i++) S.weather.push({ x: (Math.random() - 0.5) * 60, y: Math.random() * 22, z: (Math.random() - 0.5) * 60, v: 2 + Math.random() * 3, ph: Math.random() * 6, c: W.col[i % W.col.length] }); }
    var B = W.add ? addB : alphaB;
    S.weather.forEach(function (f) {
      f.y += W.up * f.v * dt; if (f.y < 0) f.y += 22; if (f.y > 22) f.y -= 22;
      var sw = Math.sin(c.t * 1.7 + f.ph), x = c.x + ((f.x - c.x) % 60 + 90) % 60 - 30 + sw * W.sway, z = c.z + ((f.z - c.z) % 60 + 90) % 60 - 30 + Math.cos(c.t * 1.3 + f.ph) * W.sway * 0.5, s = W.s;
      var a = w === 'firefly' ? 0.45 + 0.55 * Math.max(0, Math.sin(c.t * 3 + f.ph * 2)) : 0.9;
      // 낙엽·꽃가루는 팔랑팔랑 납작해졌다 넓어졌다
      var fl = w === 'leaf' || w === 'confetti' ? 0.35 + 0.65 * Math.abs(Math.sin(c.t * 4 + f.ph)) : 1;
      B.quad(x, c.y - 6 + f.y, z, c.rx * s * fl, c.ry * s * fl, c.rz * s * fl, c.ux * s, c.uy * s, c.uz * s, f.c[0], f.c[1], f.c[2], a);
    });
  }

  // 경주에서 일어난 일 → 효과
  S.onEvent = function (ev, k, a) {
    if (!cur || !k) return;
    if (ev === 'hit') { S.burst(k.x, k.y + 1, k.z, 16, C.yellow, 8, true, 0.24); if (k.human) S.cam.shake = 0.4; }
    else if (ev === 'land') { for (var i = 0; i < 8; i++) { var an = i * 0.785; spawn(k.x, k.y + 0.2, k.z, Math.cos(an) * 4, 0.6, Math.sin(an) * 4, 0.4, 0.3, 1.5, C.smoke, 0.6, false, 0); } if (k.human) S.cam.shake = 0.3; if (k.vis) k.vis.land = 0.28; }
    else if (ev === 'box') S.burst(a.x, a.y + 1.2, a.z, 12, C.pink, 6, true, 0.25);
    else if (ev === 'pop') S.burst(k.x, k.y + 1, k.z, 14, C.blue, 6, false, 0.35);
    else if (ev === 'boost') { if (k.vis) k.vis.kick = 0.3; if (k.human) { S.cam.kick = 1; S.cam.shake = Math.max(S.cam.shake, 0.16); } S.burst(k.x - Math.sin(k.h) * 1.1, k.y + 0.6, k.z - Math.cos(k.h) * 1.1, 8, a === 1 ? C.blue : C.orange, 6, true, 0.28); }
    else if (ev === 'itemHit' || ev === 'itemGone') S.burst(k.x, k.y + 0.6, k.z, 5, C.white, 4, false, 0.2);
    else if (ev === 'bump' && k.human) S.cam.shake = Math.max(S.cam.shake, 0.2);
    else if (ev === 'respawn') S.burst(k.x, k.y + 1, k.z, 12, C.white, 4, false, 0.4);
    else if (ev === 'finish') { for (var j = 0; j < 40; j++) spawn(k.x + (Math.random() - 0.5) * 12, k.y + 5 + Math.random() * 3, k.z + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 3, -1, (Math.random() - 0.5) * 3, 2.2, 0.16, 0, [Math.random(), Math.random(), Math.random()], 1, false, 2); }
  };

  // ---------- 카메라 ----------
  S.resetCam = function (k, mode) { var c = S.cam; c.yaw = k.vd; c.ty = k.y; c.mode = mode || 'chase'; c.t = 0; c.fovK = 0; c.shake = 0; c.kick = 0; c.roll = 0; c.spf = 0; };
  function updateCam(race, k, dt, asp) {
    var c = S.cam; c.t += dt;
    var portrait = asp < 1, dist = portrait ? 7.0 : 6.2, hgt = portrait ? 3.5 : 2.6, lookA = portrait ? 11 : 6, lookY = portrait ? 1.5 : 0.8;
    var fast = k.boost > 0 || k.wings > 0 || k.pepper > 0 ? 1 : 0;
    c.fovK += (fast - c.fovK) * Math.min(1, dt * (fast ? 7 : 2.5));
    var spf = clamp(k.sp / (race.V * 1.05), 0, 1);
    if (c.mode === 'orbit') { c.yaw += dt * 0.5; dist = portrait ? 9 : 7.5; hgt = 2.6; lookA = 0; lookY = 1; }
    else if (c.mode === 'intro') { var f = clamp(c.t / 2.6, 0, 1), e = f * f * (3 - 2 * f); c.yaw = k.h + Math.PI * (1 - e) * 0.9; dist = dist + 10 * (1 - e); hgt = hgt + 5 * (1 - e); if (f >= 1) c.mode = 'chase'; }
    else c.yaw += angDiff(k.vd + k.drift * 0.2, c.yaw) * Math.min(1, dt * 5);
    c.ty += (k.y - c.ty) * Math.min(1, dt * (k.air ? 2.5 : 7));
    // 빨라질수록 차가 앞으로 튀어 나가고 화면이 넓어진다
    c.kick = Math.max(0, (c.kick || 0) - dt * 2.2);
    c.spf = (c.spf || 0) + (spf - (c.spf || 0)) * Math.min(1, dt * 3);
    dist += c.fovK * 0.6 + c.kick * 1.1 + c.spf * 0.45; hgt -= c.spf * 0.35;
    var chase = c.mode === 'chase' && race.phase !== 'count';
    c.roll = (c.roll || 0) + ((chase ? -(k.steer * 0.035 + k.drift * 0.05) : 0) - (c.roll || 0)) * Math.min(1, dt * 4);
    if (chase && dt > 0) c.shake = Math.max(c.shake, (spf > 0.9 ? 0.018 : 0) + c.fovK * 0.05);
    var sh = Math.sin(c.yaw), ch = Math.cos(c.yaw), shk = c.shake > 0 ? (Math.random() - 0.5) * c.shake : 0;
    if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 0.8);
    c.x = k.x - sh * dist; c.z = k.z - ch * dist; c.y = c.ty + hgt + shk;
    var slope = k.air ? 0 : k.slope;
    var hf = (57 + c.spf * c.spf * 17 + c.fovK * 20) * Math.PI / 180, vf = portrait ? Math.min(1.72, 2 * Math.atan(Math.tan(hf / 2) / asp)) : hf / Math.max(1, Math.min(asp, 1.9) / 1.6);
    M.persp(proj, vf, asp, 0.4, 1900);
    M.look(view, c.x, c.y, c.z, k.x + sh * lookA, c.ty + lookY + slope * lookA * 0.7, k.z + ch * lookA, c);
    M.trs(rollM, 0, 0, 0, 0, 0, c.roll || 0, 1); M.mul(pr2, proj, rollM); M.mul(vp, pr2, view);
  }

  // ---------- 차 그리기 ----------
  var WP = [[0.68, 0.74, 1], [-0.68, 0.74, 1], [0.68, -0.64, 0], [-0.68, -0.64, 0]];
  function drawKart(k, t, dt, opt) {
    var v = k.vis || (k.vis = { pitch: 0, wsp: 0, dv: 0, land: 0, kick: 0, lean: 0, back: 0 });
    var fastK = k.boost > 0 || k.pepper > 0 || k.wings > 0;
    if (v.land > 0) v.land -= dt; if (v.kick > 0) v.kick -= dt;
    v.pitch += ((k.air ? clamp(-k.vy * 0.03, -0.35, 0.35) : -Math.atan(k.slope) - (fastK ? 0.1 : 0)) - v.pitch) * Math.min(1, dt * 10);
    v.dv += (k.drift - v.dv) * Math.min(1, dt * 9); v.wsp += k.sp * dt / 0.31;
    var yaw = k.h + v.dv * 0.42 + (k.spin > 0 || k.fall > 0 ? k.spinA : 0), hop = k.hop > 0 ? Math.sin(k.hop / 0.2 * Math.PI) * 0.28 : 0, bob = Math.sin(t * 38 + k.idx) * 0.012 * Math.min(1, k.sp / 10);
    var sq = k.spin > 0 ? 1 + Math.sin(k.spinA) * 0.06 : 1;
    var ld = v.land > 0 ? Math.sin(v.land / 0.28 * Math.PI) : 0, kk = v.kick > 0 ? Math.sin(v.kick / 0.3 * Math.PI) : 0, sy = (1 - ld * 0.2) / sq;
    M.trs(km, k.x, k.y + hop + bob, k.z, yaw, v.pitch, -k.steer * 0.1 - v.dv * 0.14, sq * (1 + ld * 0.12 - kk * 0.06), sy, sq * (1 + kk * 0.16));
    var aim = K.AI && K.AI.of(k.ch);
    if (aim) {
      drawOut(aim, km, opt);
      if (k.wings > 0) { M.trs(tm, 0, 1.0, -0.3, 0, 0, Math.sin(t * 16) * 0.25, 1.7); M.mul(wm, km, tm); G.draw(meshes.i_wings, wm); }
      if (k.slow > 0) { M.trs(wm, k.x, k.y + 3 + Math.sin(t * 5) * 0.1, k.z, t, 0, 0, 1.3); G.draw(meshes.i_cloud, wm); }
      return;
    }
    var wm0 = S.wheelMesh(k.wheel);
    drawOut(S.kartMesh(k.ch, k.body, k.cos && k.cos.paint), km, opt);
    if (k.cos && k.cos.flag) { drawOut(S.flagMesh(k.cos.flag), km, opt); }
    for (var i = 0; i < 4; i++) { M.trs(tm, WP[i][0], wm0.r, WP[i][1], WP[i][2] ? k.steer * 0.45 : 0, v.wsp, 0, 1); M.mul(wm, km, tm); drawOut(wm0, wm, opt); }
    var spk = Math.min(1, k.sp / 12), cheer = k.fin && k.place > 0 && k.place <= 3;
    v.lean += ((k.steer * 0.2 + v.dv * 0.22) - v.lean) * Math.min(1, dt * 8); v.back += ((fastK ? -0.2 : k.air ? -0.1 : 0) - v.back) * Math.min(1, dt * 8);
    CA.up = Math.abs(Math.sin(t * (cheer ? 9 : 11) + k.idx * 1.7)) * (cheer ? 0.16 : 0.035 * spk) + ld * -0.05 + (k.air ? 0.06 : 0);
    CA.yaw = k.steer * 0.35 + (k.spin > 0 ? Math.sin(t * 30) * 0.3 : 0); CA.pitch = v.back + kk * -0.15; CA.roll = -v.lean + (k.spin > 0 ? Math.sin(t * 22) * 0.2 : 0);
    CA.sy = 1 + (k.air ? 0.06 : 0) - ld * 0.1 + Math.sin(t * 11 + k.idx * 1.7) * 0.02 * spk; CA.sx = 1 / Math.sqrt(CA.sy);
    drawChar(k.ch, km, t, CA, opt, k.cos);
    if (k.wings > 0) { M.trs(tm, 0, 1.0, -0.3, 0, 0, Math.sin(t * 16) * 0.25, 1.7); M.mul(wm, km, tm); G.draw(meshes.i_wings, wm); }
    if (k.slow > 0) { M.trs(wm, k.x, k.y + 3 + Math.sin(t * 5) * 0.1, k.z, t, 0, 0, 1.3); G.draw(meshes.i_cloud, wm); }
  }
  function shadow(x, y, z, r, a, k) {
    var tx = k ? k.tx : 0, tz = k ? k.tz : 1, sl = k ? k.slope : 0;
    alphaB.quad(x, y + 0.07, z, tx * r * 1.2, sl * r * 1.2, tz * r * 1.2, tz * r, 0, -tx * r, 0, 0, 0, a);
  }

  // ---------- 한 장면 ----------
  S.draw = function (race, dt, w, h, focus) {
    var gl = G.gl, T = race.track, c = S.cam, k = focus || race.human || race.karts[0], i, t = c.t, th = cur.th, pause = dt === 0;
    gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST);
    updateCam(race, k, dt, w / h);
    setEnv(th);
    gl.clearColor(env.fogC[0], env.fogC[1], env.fogC[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    G.begin(env);
    // 하늘
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    M.trs(skyM, c.x, c.y - 20, c.z, 0, 0, 0, 1); G.draw(cur.sky, skyM, { nofog: true });
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    // 길
    G.draw(cur.main, null);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); G.draw(cur.branch, null);
    gl.polygonOffset(-2, -4); G.draw(cur.decal, null, { unlit: 0.85 + 0.15 * Math.sin(t * 9) }); gl.disable(gl.POLYGON_OFFSET_FILL);
    G.draw(cur.props, null);
    // 상자·물건·장애물
    for (i = 0; i < race.boxes.length; i++) {
      var b = race.boxes[i]; if (b.t > 0) continue;
      var by = b.y + 1.3 + Math.sin(t * 3 + i) * 0.15, gq = 1.9 + Math.sin(t * 5 + i) * 0.25, hue = (t * 0.5 + i * 0.13) % 1;
      M.trs(wm, b.x, by, b.z, t * 1.6 + i, 0.3, 0.3, 1); G.draw(meshes.i_box, wm); shadow(b.x, b.y, b.z, 0.8, 0.25);
      // 무지개빛으로 은은하게 빛나는 둘레
      addB.quad(b.x, by, b.z, c.rx * gq, c.ry * gq, c.rz * gq, c.ux * gq, c.uy * gq, c.uz * gq, 0.6 + 0.4 * Math.sin(hue * 6.28), 0.6 + 0.4 * Math.sin(hue * 6.28 + 2.1), 0.6 + 0.4 * Math.sin(hue * 6.28 + 4.2), 0.28);
      if (!pause && Math.random() < dt * 3) spawn(b.x + (Math.random() - 0.5) * 1.6, by + (Math.random() - 0.5) * 1.6, b.z + (Math.random() - 0.5) * 1.6, 0, 1.2, 0, 0.5, 0.16, -0.2, C.yellow, 1, true, 0);
    }
    for (i = 0; i < race.items.length; i++) {
      var e = race.items[i];
      if (e.type === 'ball') { M.trs(wm, e.x, e.y, e.z, e.vd, e.age * 14, 0, 1); G.draw(meshes.i_ball, wm); if (!pause && Math.random() < dt * 30) spawn(e.x, e.y, e.z, 0, 0.5, 0, 0.35, 0.35, -0.6, C.blue, 0.7, true, 0); }
      else if (e.type === 'bee') { M.trs(wm, e.x, e.y, e.z, e.vd, 0, Math.sin(e.age * 20) * 0.2, 1.1); G.draw(meshes.i_bee, wm); if (!pause && Math.random() < dt * 25) spawn(e.x, e.y, e.z, 0, 0.3, 0, 0.5, 0.14, -0.1, C.yellow, 1, true, 0); }
      else { M.trs(wm, e.x, e.gy, e.z, e.id, 0, 0, 1.1); G.draw(meshes.i_soap, wm); }
      shadow(e.x, e.gy, e.z, 0.7, 0.25);
    }
    for (i = 0; i < race.movers.length; i++) {
      var m = race.movers[i], side = m.ang + (m.dir >= 0 ? 1.5708 : -1.5708);
      if (m.k === 'flame') { M.trs(wm, m.x, m.y, m.z, 0, 0, 0, 1); G.draw(meshes.m_vent, wm); if (m.active || m.pre) { var fs = m.active ? 1 + Math.sin(t * 30) * 0.12 : 0.25; M.trs(wm, m.x, m.y, m.z, t * 3, 0, 0, fs, fs * (m.active ? 1.1 : 0.5), fs); G.draw(meshes.m_flame, wm); } continue; }
      if (ROLL[m.k]) { if (m.k === 'gearm') M.trs(wm, m.x, m.y + ROLL[m.k], m.z, m.ang, 0, m.roll * m.dir, 1); else M.trs(wm, m.x, m.y + ROLL[m.k], m.z, side, m.roll * 1.2, 0, 1); }
      else if (m.k === 'car') M.trs(wm, m.x, m.y, m.z, m.ang, 0, 0, 1);
      else if (m.k === 'starm') M.trs(wm, m.x, m.y + Math.sin(t * 4) * 0.2, m.z, t * 2, 0, 0, 1);
      else if (m.k === 'teacup') M.trs(wm, m.x, m.y, m.z, t * 2.5 + i, 0, 0, 1);
      else if (m.k === 'jelly') { var js = 1 + Math.sin(t * 4 + i) * 0.08; M.trs(wm, m.x, m.y + 0.5 + Math.sin(t * 2 + i) * 0.5, m.z, side, 0, 0, js, 2 - js, js); }
      else if (m.k === 'fishm') M.trs(wm, m.x, m.y + Math.sin(t * 3 + i) * 0.3, m.z, side + Math.sin(t * 9) * 0.15, 0, 0, 1);
      else M.trs(wm, m.x, m.y + Math.abs(Math.sin(t * 8 + i)) * 0.12, m.z, side, 0, 0, 1);
      G.draw(meshes['m_' + m.k], wm); shadow(m.x, m.y, m.z, m.r, 0.3);
    }
    for (i = 0; i < race.rings.length; i++) { var rg = race.rings[i], rs = 1 + rg.t * 16; M.trs(wm, rg.x, rg.y + 0.3, rg.z, t * 5, 0, 0, rs, 1.5, rs); G.draw(meshes.ring, wm); }
    // 차
    for (i = 0; i < race.karts.length; i++) {
      var o = race.karts[i], dx = o.x - c.x, dz = o.z - c.z, near = dx * dx + dz * dz < 3600;
      if (!pause) kartFx(o, dt, near);
      if (o.inv > 0 && o.spin <= 0 && o.fall <= 0 && o.pepper <= 0 && (t * 12 | 0) % 2) continue;
      drawKart(o, t, dt, o.pepper > 0 ? { add: [0.25 + 0.15 * Math.sin(t * 20), 0.05, 0] } : null);
      if (o.fall <= 0) shadow(o.x, o.gy, o.z, 1.15 * clamp(1 - (o.y - o.gy) * 0.08, 0.5, 1), 0.38, o);
    }
    if (!pause) { var hu = race.human; if (hu && race.phase !== 'count') { var hf2 = hu.boost > 0 || hu.wings > 0 || hu.pepper > 0, sr = hf2 ? 220 : Math.max(0, hu.sp / race.V - 0.7) * 200; if (sr > 0 && Math.random() < dt * sr) streak(hu, hf2 ? 0.7 : 0.32); if (hf2 && Math.random() < dt * 90) streak(hu, 0.5); } stepParts(dt); }
    drawParts(c); weatherFx(dt);
    // 반투명한 것들
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3, -6);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    G.flush(alphaB, vp, false); gl.disable(gl.POLYGON_OFFSET_FILL);
    G.begin(env);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    if (race.gpos && race.human) { var gk = S.ghostK || (S.ghostK = { vis: null, idx: 9, steer: 0, drift: 0, sp: 20, slope: 0, spin: 0, fall: 0, hop: 0, wings: 0, slow: 0, vy: 0, air: false }); gk.x = race.gpos.x; gk.y = race.gpos.y; gk.z = race.gpos.z; gk.h = race.gpos.h; gk.ch = race.human.ch; gk.body = race.human.body; gk.wheel = race.human.wheel; gk.cos = race.human.cos; drawKart(gk, t, dt, { alpha: 0.42, add: [0.15, 0.2, 0.3] }); }
    gl.depthMask(false);
    for (i = 0; i < race.karts.length; i++) { var s = race.karts[i]; if (s.shield > 0 && s.fall <= 0) { var bs = 2.1 + Math.sin(t * 6) * 0.08; M.trs(wm, s.x, s.y + 0.85, s.z, t, 0, 0, bs); G.draw(meshes.i_bubble, wm, { alpha: s.shield < 2 && (t * 8 | 0) % 2 ? 0.15 : 0.38 }); } }
    gl.depthMask(true); gl.disable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
    G.flush(addB, vp, true);
    G.begin(env);
  };
  // ---------- 메뉴: 받침대 위에서 도는 내 카트 ----------
  var penv = { vp: M.ident(), light: LIGHT, amb: 0.56, dif: 0.66, fogC: [1, 1, 1], fog: [900, 1000] };
  function showcase(cfg, x, y, w, h, t, withPed, fit) {
    var gl = G.gl;
    gl.viewport(x, y, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    var asp = w / h, d = fit || (asp < 1.25 ? 7.6 / Math.max(0.62, Math.min(1, asp)) : 7.6);
    M.persp(proj, 0.62, asp, 0.3, 100); M.look(view, 0, d * 0.34 + 0.6, d, 0, 0.72, 0, null); M.mul(penv.vp, proj, view);
    G.begin(penv);
    if (withPed) G.draw(meshes.ped, null);
    if (cfg.mesh) { M.trs(km, 0, cfg.y || 0, 0, t, cfg.pitch || 0, 0, cfg.s || 1); if (cfg.outline) drawOut(cfg.mesh, km); else G.draw(cfg.mesh, km); return; }
    var aim = K.AI && K.AI.of(cfg.ch);
    if (aim) { M.trs(km, 0, Math.abs(Math.sin(t * 4)) * 0.03, 0, t, 0, Math.sin(t * 2.1) * 0.03, 1); drawOut(aim, km); return; }
    M.trs(km, 0, 0, 0, t, 0, 0, 1); drawOut(S.kartMesh(cfg.ch, cfg.body, cfg.cos && cfg.cos.paint), km);
    if (cfg.cos && cfg.cos.flag) drawOut(S.flagMesh(cfg.cos.flag), km);
    var wm0 = S.wheelMesh(cfg.wheel);
    for (var i = 0; i < 4; i++) { M.trs(tm, WP[i][0], wm0.r, WP[i][1], 0, t * 2, 0, 1); M.mul(wm, km, tm); drawOut(wm0, wm); }
    CA.up = Math.abs(Math.sin(t * 4)) * 0.05; CA.yaw = Math.sin(t * 1.3) * 0.3; CA.pitch = 0; CA.roll = Math.sin(t * 2.1) * 0.08; CA.sy = 1 + Math.sin(t * 4) * 0.025; CA.sx = 1 / Math.sqrt(CA.sy);
    drawChar(cfg.ch, km, t, CA, null, cfg.cos);
  }
  S.preview = function (cfg, rect, cw, ch, dpr, t) {
    var gl = G.gl; gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!rect || rect.width < 8 || rect.height < 8) return;
    showcase(cfg, Math.round(rect.left * dpr), Math.round(ch - (rect.top + rect.height) * dpr), Math.round(rect.width * dpr), Math.round(rect.height * dpr), t, true);
  };
  // 작은 그림(캐릭터 얼굴·아이템)을 한 번 그려서 그림 주소로 돌려준다.
  S.thumb = function (cfg, size, yaw, fit) {
    var cv = G.canvas, s = Math.min(size, cv.width, cv.height);
    showcase(cfg, 0, 0, s, s, yaw, false, fit);
    var c2 = document.createElement('canvas'); c2.width = c2.height = s;
    c2.getContext('2d').drawImage(cv, 0, cv.height - s, s, s, 0, 0, s, s);
    return c2.toDataURL();
  };
  S.itemMesh = function (id) { return meshes['i_' + id]; };
})();
