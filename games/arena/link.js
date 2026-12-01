// 동물 대전 — 두 기기를 잇는 통로.
// 1순위: WebRTC DataChannel(기기끼리 직접). 연결을 맺는 신호(offer/answer)는 Net 방 자리로 주고받는다.
// 2순위: 8초 안에 직접 연결이 안 되면 Net 저장소를 거쳐 주고받는다(경유). 직접 연결이 나중에 되면 다시 직접으로 바꾼다.
// 보내는 것은 전부 "가장 새것만 뜻이 있는" 상태라서, 경유일 때는 밀린 것을 버리고 가장 새것만 보낸다.
(function () {
  var A = (globalThis.Arena = globalThis.Arena || {});
  var STUN = [{ urls: 'stun:stun.l.google.com:19302' }];
  var WAIT = 8000;

  // room: 방 번호, role: 'h'(방장) | 'g'(손님), onData(obj), onMode(mode)
  A.Link = function (room, role, onData, onMode) {
    var L = { mode: 'wait', lastRx: 0, rtt: 0 };
    var mine = 'rooms/' + room + '/' + role;
    var RTC = window.RTCPeerConnection;
    var pc = null, dc = null, t0 = performance.now(), closed = false, relayOnly = false;
    var sigSeen = 0, sigN = 0, probeAt = 0;
    var pending = null, busy = false, lastPut = 0, putN = 0, gotN = 0;
    var gap = role === 'h' ? 125 : 100; // 경유일 때 보내는 간격(ms)

    function setMode(m) { if (L.mode !== m && !closed) { L.mode = m; if (onMode) onMode(m); } }
    function rx(obj) { L.lastRx = performance.now(); onData(obj); }
    function fail() { if (L.mode === 'direct') setMode('relay'); }

    function wire(ch) {
      dc = ch;
      ch.onopen = function () {
        setMode('direct');
        Net.del(mine + '/sig').catch(function () {}); // 연결됐으면 신호(내 주소가 든 글)는 지운다
      };
      ch.onclose = fail;
      ch.onerror = fail;
      ch.onmessage = function (e) {
        var o; try { o = JSON.parse(e.data); } catch (x) { return; }
        if (ch !== dc) return;
        if (L.mode === 'relay') setMode('direct'); // 경유로 내려가 있었는데 직접 통로가 살아 있으면 다시 직접으로
        if (o && o.p) { L.lastRx = performance.now(); return; } // 살아 있는지 두드려 보는 신호
        rx(o);
      };
    }
    function newPc() {
      if (pc) { try { pc.close(); } catch (e) {} }
      pc = new RTC({ iceServers: STUN });
      pc.onconnectionstatechange = function () {
        if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) fail();
      };
      return pc;
    }
    // 연결 후보를 다 모을 때까지(길어도 2.5초) 기다렸다가 한 번에 보낸다.
    function gathered(p) {
      return new Promise(function (res) {
        if (p.iceGatheringState === 'complete') return res();
        var done = false, fin = function () { if (!done) { done = true; res(); } };
        p.addEventListener('icegatheringstatechange', function () { if (p.iceGatheringState === 'complete') fin(); });
        setTimeout(fin, 2500);
      });
    }

    // 방장: 손님이 들어오면 부른다.
    L.connect = function () {
      t0 = performance.now();
      if (!RTC) { relayOnly = true; return; }
      try {
        var p = newPc();
        wire(p.createDataChannel('arena'));
        p.createOffer().then(function (o) { return p.setLocalDescription(o); })
          .then(function () { return gathered(p); })
          .then(function () {
            if (closed || p !== pc) return;
            return Net.put(mine + '/sig', { sdp: p.localDescription.sdp, n: (sigN = Date.now()) }); // n 은 이 제안만의 번호
          }).catch(function () { relayOnly = true; });
      } catch (e) { relayOnly = true; }
    };

    // 상대 쪽 자리(rooms/<번호>/<상대>)의 값이 바뀔 때마다 부른다.
    L.peer = function (val) {
      if (closed || !val) return;
      var s = val.sig;
      if (s && s.sdp && s.n !== sigSeen && RTC) {
        sigSeen = s.n;
        try {
          if (role === 'g') {
            var p = newPc();
            p.ondatachannel = function (e) { wire(e.channel); };
            p.setRemoteDescription({ type: 'offer', sdp: s.sdp })
              .then(function () { return p.createAnswer(); })
              .then(function (a) { return p.setLocalDescription(a); })
              .then(function () { return gathered(p); })
              .then(function () {
                if (closed || p !== pc) return;
                return Net.put(mine + '/sig', { sdp: p.localDescription.sdp, n: s.n });
              }).catch(function () { relayOnly = true; });
          } else if (pc && s.n === sigN && pc.signalingState === 'have-local-offer') {
            pc.setRemoteDescription({ type: 'answer', sdp: s.sdp }).catch(function () { relayOnly = true; });
          }
        } catch (e) { relayOnly = true; }
      }
      var d = val.d;
      if (d && d.n > gotN && typeof d.z === 'string') {
        gotN = d.n;
        if (L.mode === 'direct') return; // 직접 연결 중에는 늦게 온 경유 자료를 버린다
        var o; try { o = JSON.parse(d.z); } catch (x) { return; }
        rx(o);
      }
    };

    L.send = function (obj) {
      if (closed) return;
      if (L.mode === 'direct' && dc && dc.readyState === 'open') {
        try { dc.send(JSON.stringify(obj)); return; } catch (e) { fail(); }
      }
      pending = obj;
      flush();
    };
    // 경유로 지금 보낼 수 있는가(보낼 수 없을 때 큰 자료를 만들지 않으려고).
    L.ready = function () {
      if (L.mode === 'direct') return true;
      return L.mode === 'relay' && !busy && performance.now() - lastPut >= gap;
    };
    function flush() {
      if (L.mode !== 'relay' || !pending || busy || closed) return;
      var now = performance.now();
      if (now - lastPut < gap) return;
      var z = JSON.stringify(pending);
      pending = null; busy = true; lastPut = now;
      var fin = function () { busy = false; };
      Net.put(mine + '/d', { n: ++putN, z: z }).then(fin, fin);
    }
    L.tick = function () {
      if (closed) return;
      var now = performance.now();
      if (L.mode === 'wait' && (relayOnly || now - t0 > WAIT)) setMode('relay');
      if (L.mode === 'relay' && dc && dc.readyState === 'open' && now - probeAt > 1000) { // 직접 통로가 살아났는지 1초마다 두드려 본다
        probeAt = now;
        try { dc.send('{"p":1}'); } catch (e) {}
      }
      flush();
    };
    // 직접 연결이 조용히 멎었을 때 경유로 내린다.
    L.demote = function () { if (L.mode === 'direct') setMode('relay'); };
    L.close = function () {
      closed = true;
      try { if (dc) dc.close(); } catch (e) {}
      try { if (pc) pc.close(); } catch (e) {}
      pc = dc = null;
    };
    return L;
  };
})();
