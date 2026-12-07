// 꼬마 카트 — 컴퓨터 운전. 길 앞쪽 한 점을 보고 핸들을 꺾는다. 굽은 길에선 드리프트, 가끔 실수도 한다.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var angDiff = K.angDiff, clamp = K.clamp, pt = {};

  K.newAI = function (race, cfg) {
    var sk = cfg.skill || 1, r = race.rnd;
    return { lane: (r() - 0.5) * 6, laneT: r() * 3, lat: 0, drift: 0, plan: -1, planFor: -1, itemT: 2 + r() * 3, miss: 0, missT: 6 + r() * 14, missS: 0, noDrift: 0,
      level: clamp((sk - 0.84) / 0.18, 0, 1) };
  };

  // 길을 따라가려면 핸들을 얼마나 꺾어야 하나(-1~1). lat = 길 가운데에서 비켜 달릴 거리.
  K.aiSteer = function (race, k, lat, plan) {
    var look = 7 + k.sp * 0.4;
    K.ahead(race.track, k, look, lat, plan, pt);
    return clamp(angDiff(Math.atan2(pt.x - k.x, pt.z - k.z), k.h) * 2.6, -1, 1);
  };

  K.aiStep = function (race, k, dt) {
    var T = race.track, P = T.main, n = P.n, ai = k.ai, i0 = k.seg, ds = P.ds, j, inp = k.in, r = race.rnd;
    var hw = T.hw;
    // 앞길이 얼마나 굽었나
    var kA = 0; for (j = 2; j <= 10; j++) kA += P.k[(i0 + j) % n]; kA /= 9;
    var cutN = clamp(kA * 40, -1, 1), cut = cutN * (hw - 2.4) * 0.8;
    ai.laneT -= dt; if (ai.laneT <= 0) { ai.lane = (r() - 0.5) * hw * 0.9; ai.laneT = 2 + r() * 4; }
    var aim = ai.lane * (1 - Math.abs(cutN)) + cut;
    if (T.edge === 'fall') aim *= 0.55;

    // 갈림길을 탈지 정한다
    if (k.br < 0) for (j = 0; j < T.br.length; j++) {
      var B = T.br[j], toA = B.ia * ds - k.s;
      if (toA < 45 && toA > 20 && ai.planFor !== j) {
        ai.planFor = j;
        var want = B.surf === 'dirt' ? ((k.item === 'jelly' || k.item === 'jelly3' || k.item === 'pepper') ? 0.8 : 0.04) : 0.4;
        if (race.forceBranch) want = 1;
        ai.plan = r() < want ? j : -1;
        if (ai.plan === j && B.surf === 'dirt' && k.item) ai.itemT = 0.9;
      }
      if (ai.planFor === j && toA < -60) { ai.planFor = -1; ai.plan = -1; }
    }
    var plan = ai.plan;

    // 물건·앞차 피하기, 상자 먹으러 가기
    if (k.br < 0) {
      var L = T.len, shift = 0, myLat = k.lat;
      var avoid = function (s, lat, rad) {
        var d = s - k.s; if (d < -L / 2) d += L; if (d < 4 || d > 12 + k.sp * 0.7) return;
        if (Math.abs(lat - myLat) < rad + 1.4) shift += (myLat >= lat ? 1 : -1) * (rad + 2.6);
      };
      var see = 3 + 7 * ai.level; // 실력이 낮으면 못 보고 지나치는 것도 있다
      for (j = 0; j < race.items.length; j++) { var e = race.items[j]; if (e.type === 'soap' && e.br < 0 && (e.id * 7 + k.idx * 3) % 10 < see) avoid(e.s, e.lat, 1.2); }
      for (j = 0; j < race.movers.length; j++) { var m = race.movers[j]; if (m.active && (j * 7 + k.idx * 3 + (race.time / 7 | 0)) % 10 < see + 1) avoid(m.s, m.lat, m.r); }
      for (j = 0; j < race.karts.length; j++) { var o = race.karts[j]; if (o !== k && o.br < 0 && o.sp < k.sp - 2) avoid(o.s, o.lat, 1.0); }
      if (shift) aim = clamp(myLat + clamp(shift, -4, 4), -(hw - 1.3), hw - 1.3);
      else if (!k.item && k.roul <= 0 && race.boxRows) for (j = 0; j < race.boxRows.length; j++) {
        var bd = race.boxRows[j] - k.s; if (bd < -L / 2) bd += L;
        if (bd > 6 && bd < 40) { var w = hw * 0.62, best = w; [-w, -w / 3, w / 3, w].forEach(function (b) { if (Math.abs(b - k.lat) < Math.abs(best - k.lat)) best = b; }); aim = best; }
      }
    }
    ai.lat += (aim - ai.lat) * Math.min(1, dt * 3.5);

    var steer = K.aiSteer(race, k, ai.lat, plan);
    // 가끔 실수: 잠깐 핸들이 흔들린다
    ai.missT -= dt;
    if (ai.missT <= 0) { ai.missT = (5 + r() * 9) * (1 + ai.level * 3); ai.miss = 0.5 + r() * 0.4; ai.missS = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4); ai.noDrift = 3; }
    if (ai.miss > 0) { ai.miss -= dt; steer = clamp(steer + ai.missS, -1, 1); }
    if (ai.noDrift > 0) ai.noDrift -= dt;

    // 드리프트
    var turn = 0; for (j = 1; j <= 14; j++) turn += P.k[(i0 + j) % n] * ds;
    if (!ai.drift) {
      if (Math.abs(turn) > 0.55 && Math.abs(P.k[(i0 + 3) % n]) > 0.013 && k.sp > k.st.vmax * 0.7 && k.br < 0 && plan < 0 && !k.air && ai.noDrift <= 0 && !k.off && !(k.fl & K.FL.ICE)) {
        if (r() < 0.35 + 0.65 * ai.level) ai.drift = turn > 0 ? 1 : -1; else ai.noDrift = 2.5;
      }
    } else {
      var nearT = 0; for (j = 0; j <= 5; j++) nearT += P.k[(i0 + j) % n] * ds;
      if (nearT * ai.drift < 0.07 || k.br >= 0 || k.off || (k.drift === 0 && k.sp < k.st.vmax * 0.5)) ai.drift = 0;
      // 안쪽으로 너무 파고들면 드리프트를 푼다
      if (ai.drift && k.lat * ai.drift > hw - 3.4 && steer * ai.drift < -0.5) { ai.drift = 0; ai.noDrift = 1.2; }
    }
    inp.drift = !!ai.drift;
    if (ai.drift && !k.drift) steer = ai.drift;
    inp.steer = steer;

    // 아이템 쓰기
    inp.item = false;
    if (k.item && !k.fin) {
      ai.itemT -= dt;
      if (ai.itemT <= 0) {
        var use = true, it = k.item;
        if (it === 'jelly' || it === 'jelly3') use = Math.abs(kA) < 0.012 && !k.boost;
        else if (it === 'top') { use = false; race.karts.forEach(function (o) { if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 8.5) use = true; }); if (ai.itemT < -9) use = true; }
        else if (it === 'ball' || it === 'soap') {
          use = ai.itemT < -5;
          race.karts.forEach(function (o) {
            if (o === k) return; var d = o.prog - k.prog;
            if (it === 'ball' && d > 4 && d < 34 && Math.abs(o.lat - k.lat) < 3 && Math.abs(kA) < 0.01) use = true;
            if (it === 'soap' && d < -3 && d > -18) use = true;
          });
        }
        if (use) { inp.item = true; ai.itemT = 1 + r() * 2.5; }
      }
    }
  };
})();
