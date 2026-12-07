// 12개 코스 전부: 컴퓨터 8대가 3바퀴를 끝까지 도는지, 바퀴 수·순위·점프대·갈림길을 본다(계산만, 그림 없음).
var K = require('./node_load.js');
var bad = 0, cls = process.argv[2] === undefined ? 1 : +process.argv[2];
K.TRACKS.forEach(function (d) {
  var t0 = Date.now(), R = K.simRace({ track: d.id, cls: cls, seed: 11 }, 400), R2 = K.simRace({ track: d.id, cls: cls, seed: 5, forceBranch: true }, 400);
  var s = R.stats, ok = R.over && R.badLap === 0 && R.order.length === 8 && R.laps.every(function (l) { return l >= 3; }) && new Set(R.order).size === 8;
  var tOK = R.times.every(function (t, i) { return i === 0 || t >= R.times[i - 1]; });
  var jOK = s.jumps >= (d.jumps || []).length * 8, bOK = R2.over && R2.stats.branch >= 8;
  var respOK = s.resp <= 6 && R2.stats.resp <= 8;
  if (!(ok && tOK && jOK && bOK && respOK)) bad++;
  console.log((ok && tOK && jOK && bOK && respOK ? '[OK]  ' : '[FAIL]') + ' ' + d.id.padEnd(8) + ' first=' + (R.times[0] || 0) + 's last=' + (R.times[7] || 0) + 's jumps=' + s.jumps + ' branch=' + s.branch + '/' + R2.stats.branch +
    ' falls=' + s.falls + '/' + R2.stats.falls + ' resp=' + s.resp + '/' + R2.stats.resp + ' hits=' + s.hits + ' drifts=' + s.drifts + ' uses=' + JSON.stringify(s.uses).replace(/"/g, '') + ' ' + (Date.now() - t0) + 'ms');
});
process.exit(bad ? 1 : 0);
