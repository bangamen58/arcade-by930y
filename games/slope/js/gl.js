// 구슬 언덕 — 그리기 바탕(WebGL). 꼬마 카트의 것을 그대로 옮겨 왔다(외부 라이브러리 없음).
// 좌표: y 가 위. 차의 앞은 +z, 왼쪽은 +x. 방향각 h 의 앞 벡터는 (sin h, 0, cos h).
(function () {
  'use strict';
  var K = window.K = window.K || {};
  var M = K.M = {};

  M.ident = function () { var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  M.persp = function (o, fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2);
    for (var i = 0; i < 16; i++) o[i] = 0;
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
    return o;
  };
  // 눈(e)에서 c 를 본다. 위는 y. cam 에 오른쪽·위 벡터를 적어 준다(입자를 화면 쪽으로 세울 때 쓴다).
  M.look = function (o, ex, ey, ez, cx, cy, cz, cam) {
    var zx = ex - cx, zy = ey - cy, zz = ez - cz, l = 1 / (Math.hypot(zx, zy, zz) || 1);
    zx *= l; zy *= l; zz *= l;
    var xx = zz, xz = -zx; l = 1 / (Math.hypot(xx, xz) || 1); xx *= l; xz *= l;
    var yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = 0; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
    if (cam) { cam.rx = xx; cam.ry = 0; cam.rz = xz; cam.ux = yx; cam.uy = yy; cam.uz = yz; cam.fx = -zx; cam.fy = -zy; cam.fz = -zz; }
    return o;
  };
  M.mul = function (o, a, b) {
    for (var c = 0; c < 4; c++) {
      var b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return o;
  };
  // 옮기기 · 돌리기(yaw→pitch→roll) · 크기.
  M.trs = function (o, x, y, z, yaw, pitch, roll, sx, sy, sz) {
    if (sx === undefined) sx = 1; if (sy === undefined) sy = sx; if (sz === undefined) sz = sx;
    var cy = Math.cos(yaw || 0), sY = Math.sin(yaw || 0), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0);
    o[0] = (cy * cr + sY * sp * sr) * sx; o[1] = (cp * sr) * sx; o[2] = (-sY * cr + cy * sp * sr) * sx; o[3] = 0;
    o[4] = (-cy * sr + sY * sp * cr) * sy; o[5] = (cp * cr) * sy; o[6] = (sY * sr + cy * sp * cr) * sy; o[7] = 0;
    o[8] = (sY * cp) * sz; o[9] = (-sp) * sz; o[10] = (cy * cp) * sz; o[11] = 0;
    o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
    return o;
  };

  K.hex = function (h) {
    if (typeof h !== 'string') return h;
    var n = parseInt(h.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  K.shade = function (c, f) { c = K.hex(c); return [Math.min(1, c[0] * f), Math.min(1, c[1] * f), Math.min(1, c[2] * f)]; };
  K.mix = function (a, b, t) { a = K.hex(a); b = K.hex(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

  // ---------- 도형 모으기 ----------
  // 꼭짓점 하나 = 위치3 + 법선3 + 색3. 법선이 0 이면 빛을 안 받고 제 색 그대로(불빛·하늘).
  function MB() { this.a = []; this.t = null; this.unlit = false; }
  K.MB = MB;
  var tm = new Float32Array(16);
  MB.prototype.at = function (x, y, z, yaw, s, pitch, roll) {
    if (x === undefined) { this.t = null; return this; }
    this.t = M.trs(new Float32Array(16), x, y, z, yaw || 0, pitch || 0, roll || 0, s === undefined ? 1 : s);
    return this;
  };
  MB.prototype.v = function (x, y, z, nx, ny, nz, c) {
    var t = this.t, a = this.a;
    if (t) {
      var X = t[0] * x + t[4] * y + t[8] * z + t[12], Y = t[1] * x + t[5] * y + t[9] * z + t[13], Z = t[2] * x + t[6] * y + t[10] * z + t[14];
      var NX = t[0] * nx + t[4] * ny + t[8] * nz, NY = t[1] * nx + t[5] * ny + t[9] * nz, NZ = t[2] * nx + t[6] * ny + t[10] * nz;
      var l = Math.hypot(NX, NY, NZ); if (l > 1e-6) { NX /= l; NY /= l; NZ /= l; }
      x = X; y = Y; z = Z; nx = NX; ny = NY; nz = NZ;
    }
    if (this.unlit) { nx = ny = nz = 0; }
    a.push(x, y, z, nx, ny, nz, c[0], c[1], c[2]);
  };
  MB.prototype.tri = function (p, q, r, c, n) {
    c = K.hex(c);
    if (!n) {
      var ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      n = [nx / l, ny / l, nz / l];
    }
    this.v(p[0], p[1], p[2], n[0], n[1], n[2], c); this.v(q[0], q[1], q[2], n[0], n[1], n[2], c); this.v(r[0], r[1], r[2], n[0], n[1], n[2], c);
  };
  // 네모. up 이 참이면 법선이 위를 보게 뒤집는다(길·땅).
  MB.prototype.quad = function (p, q, r, s, c, up) {
    c = K.hex(c);
    var ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (up && ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    var n = Array.isArray(up) ? up : [nx, ny, nz];
    this.tri(p, q, r, c, n); this.tri(p, r, s, c, n);
  };
  MB.prototype.box = function (cx, cy, cz, sx, sy, sz, c, ct) {
    var x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    c = K.hex(c);
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], ct || c, [0, 1, 0]);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c, [0, -1, 0]);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, [0, 0, 1]);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c, [0, 0, -1]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c, [1, 0, 0]);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c, [-1, 0, 0]);
    return this;
  };
  // 둥근 덩어리(타원체). n = 둘레 조각 수.
  MB.prototype.ball = function (cx, cy, cz, rx, ry, rz, c, n) {
    c = K.hex(c); n = n || 10; if (ry === undefined) ry = rx; if (rz === undefined) rz = rx;
    var m = Math.max(4, Math.round(n * 0.6)), self = this;
    function P(i, j) {
      var a = Math.PI * j / m, b = 2 * Math.PI * i / n, sa = Math.sin(a), x = sa * Math.cos(b), y = Math.cos(a), z = sa * Math.sin(b);
      var nx = x / rx, ny = y / ry, nz = z / rz, l = Math.hypot(nx, ny, nz) || 1;
      self.v(cx + x * rx, cy + y * ry, cz + z * rz, nx / l, ny / l, nz / l, c);
    }
    for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
      if (j > 0) { P(i, j); P(i + 1, j); P(i + 1, j + 1); }
      if (j < m - 1) { P(i, j); P(i + 1, j + 1); P(i, j + 1); }
    }
    return this;
  };
  // 기둥·뿔. 밑 반지름 r0, 위 반지름 r1, 높이 h. axis: 'y'(밑이 cy), 'x'·'z'(가운데가 c).
  MB.prototype.cyl = function (cx, cy, cz, r0, r1, h, c, n, axis, ccap) {
    c = K.hex(c); n = n || 8; axis = axis || 'y'; ccap = ccap ? K.hex(ccap) : c;
    var self = this, sl = (r0 - r1) / h;
    function V(a, r, t, nr, ny, col) {
      var ca = Math.cos(a), sa = Math.sin(a), l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      if (axis === 'y') self.v(cx + ca * r, cy + t, cz + sa * r, ca * nr, ny, sa * nr, col);
      else if (axis === 'x') self.v(cx + t - h / 2, cy + ca * r, cz + sa * r, ny, ca * nr, sa * nr, col);
      else self.v(cx + ca * r, cy + sa * r, cz + t - h / 2, ca * nr, sa * nr, ny, col);
    }
    for (var i = 0; i < n; i++) {
      var a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n;
      V(a, r0, 0, 1, sl, c); V(b, r0, 0, 1, sl, c); V(b, r1, h, 1, sl, c);
      if (r1 > 0) { V(a, r0, 0, 1, sl, c); V(b, r1, h, 1, sl, c); V(a, r1, h, 1, sl, c); }
      if (r1 > 0) { V(a, r1, h, 0, 1, ccap); V(b, r1, h, 0, 1, ccap); V(0, 0, h, 0, 1, ccap); }
      if (r0 > 0) { V(a, r0, 0, 0, -1, ccap); V(b, r0, 0, 0, -1, ccap); V(0, 0, 0, 0, -1, ccap); }
    }
    return this;
  };
  MB.prototype.count = function () { return this.a.length / 9; };

  // ---------- WebGL ----------
  var G = K.G = { gl: null, ok: false };
  var VS = 'attribute vec3 aP,aN,aC;uniform mat4 uVP,uM;uniform vec3 uL,uTint,uFogC,uAdd;uniform vec4 uLit;uniform vec2 uFog;uniform float uOut;varying vec3 vC;varying float vF;' +
    'void main(){vec4 w=uM*vec4(aP+aN*uOut,1.);float nl=dot(aN,aN);vec3 n=normalize(mat3(uM)*aN+vec3(0.,1e-6,0.));float d=dot(n,uL)*.5+.5;' +
    'float l=nl<.01?uLit.z:uLit.x*.84+uLit.y*.8*d*d+max(n.y,0.)*.05;vC=aC*uTint*l+uAdd;gl_Position=uVP*w;vF=clamp((gl_Position.w-uFog.x)/(uFog.y-uFog.x),0.,1.)*uLit.w;}';
  var FS = 'precision mediump float;uniform vec3 uFogC;uniform float uA;varying vec3 vC;varying float vF;void main(){gl_FragColor=vec4(mix(vC,uFogC,vF),uA);}';
  // 캐릭터용 매끈한 그림: 빛을 점마다(픽셀마다) 계산해 각진 면이 안 보이게 하고, 부드러운 2단 그늘 + 테두리 빛 + 반짝이를 더한다.
  var SVS = 'attribute vec3 aP,aN,aC;uniform mat4 uVP,uM;uniform vec3 uE;varying vec3 vC,vN,vW;varying float vF;uniform vec2 uFog;uniform float uFw;' +
    'void main(){vec4 w=uM*vec4(aP,1.);vN=mat3(uM)*aN;vW=normalize(uE-w.xyz);vC=aC;gl_Position=uVP*w;vF=clamp((gl_Position.w-uFog.x)/(uFog.y-uFog.x),0.,1.)*uFw;}';
  var SFS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec3 uL,uFogC,uTint,uAdd;uniform vec4 uLit;uniform float uA;varying vec3 vC,vN,vW;varying float vF;' +
    'void main(){vec3 n=normalize(vN+vec3(0.,1e-5,0.));vec3 v=normalize(vW);float d=dot(n,uL)*.5+.5;float b=smoothstep(.38,.62,d);' +
    'float l=uLit.x*.82+uLit.y*(.5+.62*b);float rim=pow(1.-max(dot(n,v),0.),2.6)*.32;vec3 h=normalize(uL+v);float sp=pow(max(dot(n,h),0.),40.)*.32*b;' +
    'vec3 c=vC*uTint*l+vec3(rim*.75+sp)+uAdd;gl_FragColor=vec4(mix(c,uFogC,vF),uA);}';
  var PVS = 'attribute vec3 aP;attribute vec2 aU;attribute vec4 aC;uniform mat4 uVP;varying vec2 vU;varying vec4 vC;void main(){vU=aU;vC=aC;gl_Position=uVP*vec4(aP,1.);}';
  var PFS = 'precision mediump float;varying vec2 vU;varying vec4 vC;void main(){float d=length(vU);float a=smoothstep(1.,.55,d)*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}';

  // 그림 무늬가 입혀진 모델(밖에서 만든 3D 모델). 무늬에 빛이 이미 그려져 있어 빛은 살짝만 더한다.
  var TVS = 'attribute vec3 aP,aN;attribute vec2 aU;uniform mat4 uVP,uM;uniform vec3 uL;uniform vec4 uLit;uniform vec2 uFog;uniform float uOut;varying vec2 vU;varying float vL,vF;' +
    'void main(){vec4 w=uM*vec4(aP+aN*uOut,1.);vec3 n=normalize(mat3(uM)*aN+vec3(0.,1e-6,0.));float d=dot(n,uL)*.5+.5;' +
    'vL=uLit.x>.99&&uLit.y<.01?1.:.8+.3*d*d+max(n.y,0.)*.04;vU=aU;gl_Position=uVP*w;vF=clamp((gl_Position.w-uFog.x)/(uFog.y-uFog.x),0.,1.)*uLit.w;}';
  var TFS = 'precision mediump float;uniform sampler2D uTex;uniform vec3 uFogC,uTint,uAdd;uniform float uA,uFlat;varying vec2 vU;varying float vL,vF;' +
    'void main(){vec3 c=uFlat>.5?uTint:texture2D(uTex,vU).rgb*vL*uTint+uAdd;gl_FragColor=vec4(mix(c,uFogC,vF),uA);}';

  function prog(gl, vs, fs, attrs) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    attrs.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var inf = gl.getActiveUniform(p, i); u[inf.name] = gl.getUniformLocation(p, inf.name); }
    return { p: p, u: u };
  }

  G.init = function (canvas) {
    var o = { alpha: true, antialias: true, depth: true, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    var gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
    if (!gl) return false;
    G.gl = gl; G.canvas = canvas;
    G.main = prog(gl, VS, FS, ['aP', 'aN', 'aC']);
    G.part = prog(gl, PVS, PFS, ['aP', 'aU', 'aC']);
    G.texp = prog(gl, TVS, TFS, ['aP', 'aN', 'aU']);
    G.smp = prog(gl, SVS, SFS, ['aP', 'aN', 'aC']);
    G.pbuf = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    G.ok = true; G.cur = null;
    return true;
  };
  G.mesh = function (mb) {
    var gl = G.gl, arr = mb instanceof Float32Array ? mb : new Float32Array(mb.a), b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    return { b: b, n: arr.length / 9 };
  };
  G.free = function (m) { if (m && m.b) { G.gl.deleteBuffer(m.b); m.b = null; } };
  // 무늬 모델: v = [x,y,z, nx,ny,nz, u,v] 줄줄이, ix = 삼각형 꼭짓점 번호, img = 무늬 그림(가로세로 2의 거듭제곱)
  G.tmesh = function (v, ix, img) {
    var gl = G.gl, b = gl.createBuffer(), e = gl.createBuffer(), t = gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    var ext = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return { b: b, e: e, tex: t, n: ix.length, t: true };
  };
  function drawT(m, mat, o) {
    var gl = G.gl, p = G.texp, u = p.u, e = G.env;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uVP, false, e.vp); gl.uniform3fv(u.uL, e.light); gl.uniform3fv(u.uFogC, e.fogC); gl.uniform2fv(u.uFog, e.fog);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.e);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(u.uTex, 0);
    gl.uniformMatrix4fv(u.uM, false, mat || ID);
    gl.uniform3fv(u.uTint, o.tint || G.W3); gl.uniform3fv(u.uAdd, o.add || G.Z3);
    gl.uniform4f(u.uLit, o.flat ? 1 : e.amb, o.flat ? 0 : e.dif, 1, o.nofog ? 0 : 1);
    gl.uniform1f(u.uFlat, o.flat && o.out ? 1 : 0);
    gl.uniform1f(u.uA, o.alpha === undefined ? 1 : o.alpha); gl.uniform1f(u.uOut, o.out || 0);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(G.main.p);
  }
  var ID = M.ident();
  // 한 장면을 그리기 시작한다. env = {vp, light[3], amb, dif, fogC[3], fog[near,far]}
  G.begin = function (env) {
    var gl = G.gl, u = G.main.u;
    gl.useProgram(G.main.p); G.cur = 'main';
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.uniformMatrix4fv(u.uVP, false, env.vp);
    gl.uniform3fv(u.uL, env.light); gl.uniform3fv(u.uFogC, env.fogC); gl.uniform2fv(u.uFog, env.fog);
    G.env = env;
  };
  // o: {tint, alpha, add, nofog, flat(빛 없이)}
  G.draw = function (m, mat, o) {
    if (!m || !m.n) return;
    if (m.t) { drawT(m, mat, o || G.NO); return; }
    var gl = G.gl, u = G.main.u, e = G.env; o = o || G.NO;
    if (o.smooth) {
      var q = G.smp.u; gl.useProgram(G.smp.p);
      gl.uniformMatrix4fv(q.uVP, false, e.vp); gl.uniform3fv(q.uL, e.light); gl.uniform3fv(q.uE, e.eye || [0, 5, -10]); gl.uniform3fv(q.uFogC, e.fogC); gl.uniform2fv(q.uFog, e.fog);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);
      gl.uniformMatrix4fv(q.uM, false, mat || ID);
      gl.uniform3fv(q.uTint, o.tint || G.W3); gl.uniform3fv(q.uAdd, o.add || G.Z3);
      gl.uniform4f(q.uLit, e.amb, e.dif, 1, 1); gl.uniform1f(q.uFw, o.nofog ? 0 : 1); gl.uniform1f(q.uA, o.alpha === undefined ? 1 : o.alpha);
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
      gl.useProgram(G.main.p);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);
    gl.uniformMatrix4fv(u.uM, false, mat || ID);
    gl.uniform3fv(u.uTint, o.tint || G.W3); gl.uniform3fv(u.uAdd, o.add || G.Z3);
    gl.uniform4f(u.uLit, o.flat ? 1 : e.amb, o.flat ? 0 : e.dif, o.unlit === undefined ? 1 : o.unlit, o.nofog ? 0 : 1);
    gl.uniform1f(u.uA, o.alpha === undefined ? 1 : o.alpha); gl.uniform1f(u.uOut, o.out || 0);
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
  };
  G.NO = {}; G.W3 = [1, 1, 1]; G.Z3 = [0, 0, 0];

  // ---------- 입자(연기·불꽃·그림자) 한꺼번에 그리기 ----------
  var PMAX = 900;
  var U = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
  function Batch() { this.a = new Float32Array(PMAX * 6 * 9); this.n = 0; }
  Batch.prototype.quad = function (cx, cy, cz, ax, ay, az, bx, by, bz, r, g, b, al) {
    if (this.n >= PMAX) return;
    var a = this.a, o = this.n * 54;
    for (var i = 0; i < 6; i++) {
      var u = U[i * 2], v = U[i * 2 + 1];
      a[o++] = cx + ax * u + bx * v; a[o++] = cy + ay * u + by * v; a[o++] = cz + az * u + bz * v;
      a[o++] = u; a[o++] = v; a[o++] = r; a[o++] = g; a[o++] = b; a[o++] = al;
    }
    this.n++;
  };
  G.Batch = Batch;
  G.flush = function (batch, vp, additive) {
    if (!batch.n) return;
    var gl = G.gl;
    gl.useProgram(G.part.p); G.cur = 'part';
    gl.bindBuffer(gl.ARRAY_BUFFER, G.pbuf);
    gl.bufferData(gl.ARRAY_BUFFER, batch.a.subarray(0, batch.n * 54), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
    gl.uniformMatrix4fv(G.part.u.uVP, false, vp);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, batch.n * 6);
    gl.depthMask(true); gl.disable(gl.BLEND);
    batch.n = 0;
    gl.useProgram(G.main.p); G.cur = 'main';
  };
})();
