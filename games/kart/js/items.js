// 꼬마 카트 — 아이템. 상자를 지나면 하나를 얻고, 쓰면 길 위에 물건이 생기거나 내 차가 달라진다.
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var angDiff = K.angDiff;

  // 순위가 뒤일수록 좋은 것이 잘 나온다.
  K.pickItem = function (race, k) {
    var n = race.karts.length, rr = n > 1 ? (k.rank - 1) / (n - 1) : 0.5;
    var row = rr <= 0.01 ? 0 : rr < 0.3 ? 1 : rr < 0.6 ? 2 : rr < 0.9 ? 3 : 4, w = K.ITEM_ODDS[row], tot = 0, i;
    for (i = 0; i < w.length; i++) tot += w[i];
    var x = race.rnd() * tot;
    for (i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return K.ITEM_IDS[i]; }
    return 'jelly';
  };
  K.giveItem = function (k, id) { k.item = id; k.itemN = id === 'jelly3' ? 3 : 1; k.roul = 0; };

  function ent(race, k, type, fwd) {
    var e = { type: type, id: race.eid++, owner: k, x: k.x + Math.sin(k.h) * fwd, z: k.z + Math.cos(k.h) * fwd, y: k.y, seg: k.seg, br: k.br, bseg: k.bseg, vd: k.h, sp: 0, life: 8, age: 0, s: k.s, lat: k.lat, dead: false };
    K.locate(race.track, e); e.y = Math.max(k.y, e.gy);
    race.items.push(e); return e;
  }
  K.useItem = function (race, k) {
    var id = k.item, e, i, o;
    if (!id || k.spin > 0 || k.fall > 0) return false;
    race.stats.uses[id] = (race.stats.uses[id] || 0) + 1;
    if (--k.itemN <= 0) k.item = null;
    if (id === 'jelly' || id === 'jelly3') K.boost(k, 1.35, 3);
    else if (id === 'ball') { e = ent(race, k, 'ball', 2.4); e.sp = Math.max(race.V * 1.7, k.sp + 14); e.life = 6; e.bounce = 5; }
    else if (id === 'soap') { e = ent(race, k, 'soap', -2.6); e.life = 45; }
    else if (id === 'bubble') k.shield = 12;
    else if (id === 'bee') {
      e = ent(race, k, 'bee', 2.4); e.sp = race.V * 1.55; e.life = 10; e.target = null;
      for (i = 0; i < race.karts.length; i++) { o = race.karts[i]; if (o.rank === k.rank - 1 && !o.fin) e.target = o; }
    }
    else if (id === 'cloud') {
      for (i = 0; i < race.karts.length; i++) {
        o = race.karts[i]; if (o === k || o.fin) continue;
        if (o.shield > 0) { o.shield = 0; K.emit('pop', o); } else if (o.pepper <= 0 && o.wings <= 0) { o.slow = 3.6; K.emit('slowed', o); }
      }
    }
    else if (id === 'wings') { k.wings = 4.2; k.drift = 0; k.dc = 0; k.dstage = 0; k.spin = 0; }
    else if (id === 'top') {
      race.rings.push({ x: k.x, y: k.y, z: k.z, t: 0, owner: k });
      for (i = 0; i < race.karts.length; i++) { o = race.karts[i]; if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 10 && Math.abs(o.y - k.y) < 4) K.hitKart(race, o, 'top'); }
    }
    else if (id === 'pepper') k.pepper = 6;
    K.emit('use', k, id);
    return true;
  };

  K.stepItems = function (race, dt) {
    var T = race.track, i, j, e, o, ks = race.karts;
    // 상자
    for (i = 0; i < race.boxes.length; i++) {
      var b = race.boxes[i];
      if (b.t > 0) { b.t -= dt; continue; }
      for (j = 0; j < ks.length; j++) {
        o = ks[j];
        if (o.fall > 0 || o.fin) continue;
        var dx = o.x - b.x, dz = o.z - b.z;
        if (dx * dx + dz * dz < 4.4 && Math.abs(o.y - b.y) < 3) {
          b.t = 3; K.emit('box', o, b);
          if (!o.item && o.roul <= 0) { o.roul = 1.5; }
          break;
        }
      }
    }
    for (j = 0; j < ks.length; j++) {
      o = ks[j];
      if (o.roul > 0) { o.roul -= dt; if (o.roul <= 0) { K.giveItem(o, K.pickItem(race, o)); if (o.ai) o.ai.itemT = 1 + race.rnd() * 3; K.emit('got', o, o.item); } }
      if (o.in.item && !o.itemHeld) K.useItem(race, o);
      o.itemHeld = o.in.item;
    }
    for (i = 0; i < race.rings.length; i++) { race.rings[i].t += dt; if (race.rings[i].t > 0.6) race.rings.splice(i--, 1); }

    // 길 위 물건
    race.warn = 0;
    var hu = race.human;
    for (i = 0; i < race.items.length; i++) {
      e = race.items[i]; e.age += dt; e.life -= dt;
      if (e.type === 'ball' || e.type === 'bee') {
        var homing = false;
        if (e.type === 'bee' && e.target) {
          if (e.target.fin) e.target = null;
          else { var tdx = e.target.x - e.x, tdz = e.target.z - e.z, td = Math.hypot(tdx, tdz); if (td < 30) { homing = true; e.vd += angDiff(Math.atan2(tdx, tdz), e.vd) * Math.min(1, 7 * dt); } }
        }
        e.x += Math.sin(e.vd) * e.sp * dt; e.z += Math.cos(e.vd) * e.sp * dt;
        K.locate(T, e);
        var tang = Math.atan2(e.tx, e.tz), lim = e.hwc + (e.type === 'bee' ? -1 : e.mgc - 0.6);
        if (!homing) e.vd += angDiff(tang - (e.type === 'bee' ? e.lat * 0.06 : 0), e.vd) * Math.min(1, (e.type === 'bee' ? 6 : 2.2) * dt);
        if (Math.abs(e.lat) > lim && !homing) {
          if (e.type === 'ball' && T.edge === 'fall' && !(e.fl & K.FL.RAIL)) e.dead = true;
          else {
            var sg = e.lat > 0 ? 1 : -1, over = Math.abs(e.lat) - lim;
            e.x -= e.nx * sg * over; e.z -= e.nz * sg * over;
            if (e.type === 'ball') { e.vd = 2 * tang - e.vd; if (--e.bounce < 0) e.dead = true; K.emit('bounce', e); }
          }
        }
        e.y = e.gy + (e.type === 'bee' ? 1.5 + Math.sin(e.age * 9) * 0.2 : 0.7 + Math.abs(Math.sin(e.age * 8)) * 0.5);
      }
      for (j = 0; j < ks.length && !e.dead; j++) {
        o = ks[j];
        if (o.fall > 0 || o.wings > 0) continue;
        if (o === e.owner && (e.type === 'bee' || e.age < 1.2)) continue;
        if (e.type === 'bee' && e.target && o !== e.target) continue; // 꿀벌은 쫓는 차만 쏜다
        var ex = o.x - e.x, ez = o.z - e.z, rad = e.type === 'soap' ? 1.5 : 1.75;
        if (ex * ex + ez * ez < rad * rad && Math.abs(o.y - e.y) < 2.6) { e.dead = true; K.hitKart(race, o, e.type); K.emit('itemHit', e, o); }
      }
      // 맞기 직전 알림(사람만)
      if (hu && !e.dead && e.owner !== hu && e.type !== 'soap') {
        var hd = Math.hypot(hu.x - e.x, hu.z - e.z);
        if ((e.type === 'bee' && e.target === hu && hd < 45) || (e.type === 'ball' && hd < 28 && (hu.x - e.x) * Math.sin(e.vd) + (hu.z - e.z) * Math.cos(e.vd) > 0)) race.warn = e.type === 'bee' ? 2 : 1;
      }
      if (e.life <= 0) e.dead = true;
      if (e.dead) { K.emit('itemGone', e); race.items.splice(i--, 1); }
    }
  };
})();
