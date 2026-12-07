// node 에서 게임의 계산 부분만 불러온다(그림·소리 없이).
global.window = global;
var path = require('path');
['data', 'track', 'kart', 'items', 'ai', 'race'].forEach(function (f) {
  var p = path.join(__dirname, '..', 'js', f + '.js');
  if (require('fs').existsSync(p)) require(p);
});
module.exports = global.K;
