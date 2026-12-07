// 갈림길을 어디에 두면 지름길이 되는지 찾아보는 도구(만들 때만 씀).
var K = require('./node_load.js');
K.TRACKS.forEach(function (d) {
  var res = [];
  for (var a = 0.04; a < 0.86; a += 0.01) [0.1, 0.12, 0.14].forEach(function (sp) { [-1, 1].forEach(function (sg) {
    var dd = Object.assign({}, d, { branches: [{ a: a, b: a + sp, off: sg * 27, hw: 4.5, surf: 'road' }], jumps: [], pads: [], boxes: [] });
    var T = K.buildTrack(dd), c = K.checkTrack(T);
    if (c.brMinR > 15 && c.brSep > 44) res.push([c.short[0], a.toFixed(2), sp, sg, c.brMinR.toFixed(0)]);
  }); });
  res.sort(function (x, y) { return x[0] - y[0]; });
  var seen = [], out = [];
  res.forEach(function (r) { if (out.length < 5 && !seen.some(function (s) { return Math.abs(s - r[1]) < 0.08; })) { seen.push(+r[1]); out.push(r.join('/')); } });
  console.log(d.id.padEnd(8), 'jumps', (d.jumps || []).join(','), 'tun', JSON.stringify(d.tunnels || []), '\n   ', out.join('  '));
});
