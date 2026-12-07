var K = require('./node_load.js');
var bad = 0;
K.TRACKS.forEach(function (d) {
  var T = K.buildTrack(d), c = K.checkTrack(T);
  var need = 2 * (d.hw + d.mg) + 12, ok = c.minR > d.hw + d.mg + 4 && c.minSep > need && c.brSep > need - 6 && c.brMinR > 9 && c.maxSlope < 0.22;
  if (!ok) bad++;
  console.log((ok ? '[OK]  ' : '[FAIL]') + ' ' + d.id.padEnd(8) + ' len=' + c.len.toFixed(0) + ' n=' + c.n + ' minR=' + c.minR.toFixed(1) + ' sep=' + c.minSep.toFixed(0) + ' brSep=' + c.brSep.toFixed(0) + ' brR=' + c.brMinR.toFixed(0) + ' slope=' + c.maxSlope.toFixed(2) + ' short=' + c.short.join(','));
});
process.exit(bad ? 1 : 0);
