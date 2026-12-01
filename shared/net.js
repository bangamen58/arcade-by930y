// 여러 기기가 같이 쓰는 저장소(가족 등수판, 둘이 하는 방)에 붙는 작은 도구. 외부 라이브러리 없이 fetch 와 EventSource 만 쓴다.
// 저장소는 두 곳 중 하나:
//   - 인터넷 주소(https)로 열었을 때: shared/net-config.js 에 적힌 온라인 저장소 주소. 비어 있으면 Net.ok 가 false 이고 아무것도 보내지 않는다.
//   - 집 와이파이·PC 미리보기로 열었을 때: 그 PC 의 tools/serve.py 가 가진 /db
// 두 곳이 같은 방식(주소 끝에 .json, GET·PUT·PATCH·DELETE, 지켜보기는 put/patch 이벤트)으로 움직여서 코드가 하나다.
// 모든 자료는 f/<가족 열쇠>/ 아래에만 둔다. 가족 열쇠는 가족 암호에서 나온다(gate.js).
//
// 쓰는 법:
//   Net.ok                          저장소를 쓸 수 있는가
//   Net.get('scores/runner')        → Promise(값)
//   Net.put('rooms/AB12/host', {..})  통째로 바꿔 쓰기        → Promise
//   Net.patch('rooms/AB12', {a:1})    일부만 바꿔 쓰기        → Promise
//   Net.del('rooms/AB12')
//   var w = Net.listen('rooms/AB12', function (value, change) {...});   바뀔 때마다 전체 값을 준다.  w.close() 로 끊는다.
//   Net.me()                        → {id, name, emoji}   이 기기의 사람. name 이 비어 있으면 아직 이름을 안 정한 것.
//   Net.setMe(name, emoji)
//   Net.score(game, value, lower)   내 최고 기록을 등수판에 올린다(이름이 있을 때만). lower=true 면 작을수록 좋은 기록.
(function () {
  var cfg = window.MINI_ARCADE_NET || {};
  var online = (cfg.url || '').replace(/\/+$/, '');
  // 집 와이파이·PC 미리보기(http)에서는 그 PC 서버를 쓴다. 주소 뒤에 ?net=online 을 붙이면 미리보기에서도 온라인 저장소를 쓴다(시험용).
  var local = location.protocol === 'http:' && !/[?&]net=online/.test(location.search);
  var base = local ? location.origin + '/db' : online;
  var fam = window.MINI_ARCADE_FAM || 'open';
  var Net = (window.Net = { ok: !!base, online: !local && !!online });

  function url(path) { return base + '/f/' + fam + '/' + String(path).replace(/^\/+|\/+$/g, '') + '.json'; }
  function req(method, path, body) {
    if (!Net.ok) return Promise.reject(new Error('net off'));
    var o = { method: method, cache: 'no-store' };
    if (body !== undefined) o.body = JSON.stringify(body);
    if (method === 'DELETE') o.keepalive = true; // 화면을 닫으면서 보낸 지우기도 끝까지 가게
    return fetch(url(path), o).then(function (r) {
      if (!r.ok) throw new Error('net ' + r.status);
      return r.json();
    });
  }
  Net.get = function (path) { return req('GET', path); };
  Net.put = function (path, value) { return req('PUT', path, value); };
  Net.patch = function (path, value) { return req('PATCH', path, value); };
  Net.del = function (path) { return req('DELETE', path); };

  // 지켜보는 값의 사본에 바뀐 부분을 끼워 넣는다.
  function apply(root, path, data, merge) {
    var keys = path.split('/').filter(Boolean);
    if (!keys.length) {
      if (!merge) return data;
      root = (root && typeof root === 'object') ? root : {};
      for (var k in data) setDeep(root, k.split('/').filter(Boolean), data[k]);
      return root;
    }
    root = (root && typeof root === 'object') ? root : {};
    if (merge) { for (var m in data) setDeep(root, keys.concat(m.split('/').filter(Boolean)), data[m]); }
    else setDeep(root, keys, data);
    return root;
  }
  function setDeep(obj, keys, val) {
    for (var i = 0; i < keys.length - 1; i++) {
      if (!obj[keys[i]] || typeof obj[keys[i]] !== 'object') { if (val === null) return; obj[keys[i]] = {}; }
      obj = obj[keys[i]];
    }
    if (val === null) delete obj[keys[keys.length - 1]]; else obj[keys[keys.length - 1]] = val;
  }
  Net.listen = function (path, cb) {
    if (!Net.ok || !window.EventSource) return { close: function () {} };
    var value = null, es = new EventSource(url(path));
    function on(merge) {
      return function (e) {
        var d; try { d = JSON.parse(e.data); } catch (x) { return; }
        if (!d) return;
        value = apply(value, d.path || '/', d.data, merge);
        cb(value, { type: merge ? 'patch' : 'put', path: d.path, data: d.data });
      };
    }
    es.addEventListener('put', on(false));
    es.addEventListener('patch', on(true));
    es.addEventListener('cancel', function () { es.close(); });
    es.addEventListener('auth_revoked', function () { es.close(); });
    return { close: function () { es.close(); } };
  };

  // 이 기기의 사람.
  var ME = 'mini-arcade:me';
  Net.me = function () {
    var m = null;
    try { m = JSON.parse(localStorage.getItem(ME)); } catch (e) {}
    if (!m || !m.id) {
      m = { id: 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), name: '', emoji: '🐰' };
      try { localStorage.setItem(ME, JSON.stringify(m)); } catch (e) {}
    }
    return m;
  };
  Net.setMe = function (name, emoji) {
    var m = Net.me();
    m.name = String(name || '').replace(/[<>&"']/g, '').trim().slice(0, 8);
    m.emoji = emoji || m.emoji;
    try { localStorage.setItem(ME, JSON.stringify(m)); } catch (e) {}
    try { localStorage.removeItem('mini-arcade:sent'); } catch (e) {}
    return m;
  };

  // 내 최고 기록 올리기. 같은 값은 다시 보내지 않는다.
  Net.score = function (game, value, lower) {
    if (!Net.ok || typeof value !== 'number' || !isFinite(value)) return;
    var m = Net.me();
    if (!m.name) return;
    var sent = {};
    try { sent = JSON.parse(localStorage.getItem('mini-arcade:sent')) || {}; } catch (e) {}
    var old = sent[game];
    if (typeof old === 'number' && (lower ? value >= old : value <= old)) return;
    sent[game] = value;
    try { localStorage.setItem('mini-arcade:sent', JSON.stringify(sent)); } catch (e) {}
    Net.put('scores/' + game + '/' + m.id, { n: m.name, e: m.emoji, s: value, t: Date.now() }).catch(function () {
      // 못 보냈으면 다음에 다시 보내게 기록을 지운다.
      try { var s = JSON.parse(localStorage.getItem('mini-arcade:sent')) || {}; delete s[game]; localStorage.setItem('mini-arcade:sent', JSON.stringify(s)); } catch (e) {}
    });
  };
})();
