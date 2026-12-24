/* Sininhos Oportunos: os sininhos do varão, em 3D e de metal polido.
   Um só <canvas> por cima da página (não apanha toques) desenha, com WebGL2 e sem bibliotecas, um sino em cada lugar
   marcado com data-sino. O lugar é HTML: diz onde o sino fica e de que tamanho; o cordão sobe até ao cimo do elemento que
   o tem dentro, que é onde está o varão. O fundo é o da página: o canvas só lhe junta a sombra. Desce com a página (é um pouco mais alto do que o
   ecrã e salta quando está a acabar), para os sinos nunca fugirem das letras. Sem WebGL2 ficam as imagens. */
(function () {
  'use strict';

  /* ================================ medidas e contas ================================ */
  var D = 1500;                       // distância do olho à página, em píxeis
  var G = 9800;                       // gravidade: mil píxeis fazem um metro
  var SOL = normal([-0.52, 0.50, 0.69]);
  var SOMBRA = [-0.26, 0.40, 0.88];   // a sombra vem de uma luz mais de frente, para ficar encostada ao sino
  var PI = Math.PI;

  function normal(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function limitar(x, a, b) { return x < a ? a : x > b ? b : x; }
  function misturar(a, b, t) { return a + (b - a) * t; }
  function linear(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
  }

  // Posição, inclinação para o lado (a), para a frente (b), volta sobre si (c) e escala
  function pose(x, y, z, a, b, c, s) {
    var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    var r = [
      ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc,
      -sa * cb, ca * cb, sb,
      ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc
    ];
    return {
      r: new Float32Array(r),
      m: new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, r[3] * s, r[4] * s, r[5] * s, 0, r[6] * s, r[7] * s, r[8] * s, 0, x, y, z, 1])
    };
  }
  function ponto(p, v) {
    var m = p.m;
    return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
  }
  // Um cilindro de 1x1 esticado entre dois pontos (o cordão)
  function esticar(de, ate, raio) {
    var d = [de[0] - ate[0], de[1] - ate[1], de[2] - ate[2]], l = Math.hypot(d[0], d[1], d[2]) || 1;
    var y = [d[0] / l, d[1] / l, d[2] / l], x = normal([y[1], -y[0], 0]);
    var z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return {
      r: new Float32Array([x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]),
      m: new Float32Array([x[0] * raio, x[1] * raio, x[2] * raio, 0, d[0], d[1], d[2], 0, z[0] * raio, z[1] * raio, z[2] * raio, 0, de[0], de[1], de[2], 1])
    };
  }

  /* ================================ a forma ================================ */
  // Um perfil é uma lista de curvas de Bézier (raio, altura); girá-lo dá o sino.
  function perfil(inicio, curvas, passos) {
    var p = [inicio.slice()], a = inicio;
    curvas.forEach(function (c) {
      for (var i = 1; i <= passos; i++) {
        var t = i / passos, u = 1 - t;
        p.push([u * u * u * a[0] + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * c[4],
                u * u * u * a[1] + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5]]);
      }
      a = [c[4], c[5]];
    });
    return p;
  }
  // Pontos à mesma distância uns dos outros, mais juntos onde há um friso
  function reamostrar(p, n, frisos) {
    var s = [0], i;
    for (i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    var total = s[s.length - 1], onde = [];
    for (i = 0; i <= n; i++) onde.push(total * i / n);
    (frisos || []).forEach(function (f) { for (var k = -9; k <= 9; k++) onde.push(total * f[0] + f[1] * k / 8); });
    onde.sort(function (a, b) { return a - b; });
    var j = 0, r = [], ult = -1;
    onde.forEach(function (o) {
      if (o < 0 || o > total || (o - ult < total * .0011 && o < total)) return;
      ult = o;
      while (j < s.length - 2 && s[j + 1] < o) j++;
      var t = (o - s[j]) / ((s[j + 1] - s[j]) || 1);
      r.push([misturar(p[j][0], p[j + 1][0], t), misturar(p[j][1], p[j + 1][1], t), o / total]);
    });
    (frisos || []).forEach(function (f) {
      r.forEach(function (q) {
        var d = (q[2] * total - total * f[0]) / f[1];
        if (Math.abs(d) < 1) q[3] = (q[3] || 0) + f[2] * Math.pow(1 - d * d, .75);
      });
    });
    var fora = r.map(function (q, k) {
      var a = r[Math.max(0, k - 1)], b = r[Math.min(r.length - 1, k + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1;
      return [q[0] + (-y / l) * (q[3] || 0), q[1] + (x / l) * (q[3] || 0), q[2]];
    });
    return fora;
  }

  function malha() { return { v: [], i: [] }; }
  // Gira um perfil à volta do eixo. O ângulo da normal vai com cada ponto: é o sombreador que a refaz, para os frisos saírem limpos
  function girar(m, p, voltas, o) {
    o = o || {};
    var base = m.v.length / 10, n = p.length, dy = o.y || 0, fi = 0;
    for (var k = 0; k < n; k++) {
      var ia = Math.max(0, k - 1), ib = Math.min(n - 1, k + 1);
      while (ia > 0 && Math.hypot(p[ia][0] - p[k][0], p[ia][1] - p[k][1]) < .0028) ia--;
      while (ib < n - 1 && Math.hypot(p[ib][0] - p[k][0], p[ib][1] - p[k][1]) < .0028) ib++;
      var a = p[ia], b = p[ib], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      var nr = -ty / l, ny = tx / l;
      if (p[k][0] < 1e-4) { nr = 0; ny = ny < 0 ? -1 : 1; }
      var novo = Math.atan2(ny, nr); if (k) novo += Math.round((fi - novo) / (2 * PI)) * 2 * PI; fi = novo;
      for (var j = 0; j <= voltas; j++) {
        var g = j / voltas * 2 * PI, c = Math.cos(g), s = Math.sin(g), ne = [nr * c, ny, nr * s];
        m.v.push(p[k][0] * c, p[k][1] + dy, p[k][0] * s, ne[0], ne[1], ne[2], fi, j / voltas, o.luz ? o.luz(p[k], k / n) : 1, o.parte || 0);
      }
    }
    for (k = 0; k < n - 1; k++) for (j = 0; j < voltas; j++) {
      var q = base + k * (voltas + 1) + j;
      m.i.push(q, q + 1, q + voltas + 1, q + 1, q + voltas + 2, q + voltas + 1);
    }
    return m;
  }
  function argola(m, cy, R, r, parte, de, ate, plano) {
    var base = m.v.length / 10, A = 40, B = 14;
    de = de === undefined ? 0 : de; ate = ate === undefined ? 2 * PI : ate;
    for (var i = 0; i <= A; i++) for (var j = 0; j <= B; j++) {
      var a = misturar(de, ate, i / A), b = j / B * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      var x = (R + r * cb) * ca, y = (R + r * cb) * sa, z = r * sb, nx = cb * ca, ny = cb * sa, nz = sb;
      if (plano) m.v.push(z, y + cy, x, nz, ny, nx, i / A, j / B, 1, parte || 0);
      else m.v.push(x, y + cy, z, nx, ny, nz, i / A, j / B, 1, parte || 0);
    }
    for (i = 0; i < A; i++) for (j = 0; j < B; j++) {
      var q = base + i * (B + 1) + j;
      m.i.push(q, q + B + 1, q + 1, q + 1, q + B + 1, q + B + 2);
    }
    return m;
  }
  function bola(raio, y, n) {
    var p = [];
    for (var i = 0; i <= n; i++) { var a = i / n * PI; p.push([Math.sin(a) * raio, y + Math.cos(a) * raio, i / n]); }
    return p;
  }

  // O contorno do sino do logótipo da associação, por fora e por dentro, com a boca a valer 1 de largura
  var CONTORNO = {
    fora: [[0, 0], [[.1345, 0, .2448, -.0448, .2966, -.1414], [.3345, -.2121, .3448, -.2966, .3638, -.3897], [.3862, -.5034, .4086, -.5759, .4483, -.6414], [.4672, -.6724, .4845, -.6948, .4966, -.7103], [.5069, -.7241, .5034, -.7379, .4862, -.7448]]],
    dentro: [[.4862, -.7448], [[.472, -.752, .457, -.748, .449, -.733], [.425, -.69, .405, -.65, .385, -.60], [.36, -.52, .345, -.46, .332, -.39], [.312, -.28, .30, -.21, .268, -.155], [.22, -.075, .12, -.04, 0, -.04]]],
    frisos: [[.335, .012, .010], [.365, .009, .006], [.835, .011, .009], [.865, .008, .005]], badalo: -.74, alto: .7448
  };
  // y = 0 é o nó do cordão; `corpo` é onde começa o sino, `fundo` onde acaba, `eixo` onde prende o badalo
  var NO = -.060, ARO = NO - .080, CORPO = ARO - .020, FUNDO = CORPO - CONTORNO.alto, EIXO = CORPO - .06;
  function sineta(q) {
    var c = CONTORNO, m = malha(), f = reamostrar(perfil(c.fora[0], c.fora[1], 26), Math.round(132 * q), c.frisos);
    girar(m, f, Math.round(96 * q), { y: CORPO, parte: 1 });
    girar(m, reamostrar(perfil(c.dentro[0], c.dentro[1], 16), Math.round(44 * q)), Math.round(84 * q), { y: CORPO, parte: 2, luz: function (p) { return .10 + .62 * Math.pow(limitar(-p[1] / c.alto, 0, 1), 3); } });
    argola(m, ARO, .080, .0245, 4);
    return girar(m, [[.0001, .012, 0], [.05, .012, .3], [.062, .004, .6], [.066, -.012, 1]], 30, { y: CORPO, parte: 3 });
  }
  function badalo() {
    var b = malha(), y = CONTORNO.badalo + .06, r = .098;
    girar(b, [[.0001, 0], [.017, 0], [.015, y * .5], [.018, y + r * .8]].map(function (p, i) { return [p[0], p[1], i / 3]; }), 14, { parte: 3, luz: function (p) { return .25 + .5 * limitar(p[1] / y, 0, 1); } });
    return girar(b, bola(r, y, 22), 30, { parte: 3, luz: function (p, t) { return .55 + .45 * t; } });
  }
  function no() {                                           // o cordão dá a volta à argola e acaba num nó
    return girar(argola(malha(), NO, .031, .0052, 5, 0, 2 * PI, true), bola(.0125, -.0145, 12), 16, { parte: 5 });
  }
  function laco() { return girar(malha(), bola(1, 0, 12), 16, { parte: 5 }); }   // onde o cordão agarra o varão
  function cordao() { return girar(malha(), [[1, 0, 0], [1, -1, 1]], 12, { parte: 5 }); }

  /* ================================ os sombreadores ================================ */
  var CABECA = '#version 300 es\nprecision highp float;\n';
  var VER = CABECA + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aU;
uniform mat4 uM; uniform mat3 uR; uniform vec3 uE; uniform vec4 uT;
out vec3 vP; out vec3 vN; out vec3 vO; out vec4 vU;
void main(){
  vec4 p = uM * vec4(aP, 1.); vP = p.xyz; vN = uR * aN; vO = aP; vU = aU;
  float w = 1. - p.z / uE.z, d = uE.z - p.z, n = uE.z * .35, f = uE.z * 1.2;
  gl_Position = vec4((p.xy - uE.xy * p.z / uE.z - uT.zw * w) * 2. / uT.xy, ((f + n) * d - 2. * f * n) / (f - n) / uE.z, w);
}`;

  var PEDACO = CABECA + `
in vec3 vP; in vec3 vN; in vec3 vO; in vec4 vU; out vec4 o;
uniform vec3 uE; uniform vec3 uS; uniform vec3 uFundo; uniform vec3 uCor; uniform vec3 uCor2; uniform vec3 uMat; uniform mat3 uR; uniform mat3 uLuz; uniform float uVe; uniform float uToque;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float caixa(vec2 p, vec2 h, float s){ vec2 d = smoothstep(h + s, h - s, abs(p)); return d.x * d.y; }
vec2 plano(vec3 R, vec3 W){ vec3 X = normalize(cross(vec3(0., 1., 0.), W)), Y = cross(W, X); return vec2(dot(R, X), dot(R, Y)) / max(dot(R, W), .001); }
// O estúdio à volta: céu e chão claros, a linha escura do horizonte, panos escuros dos lados (é o que recorta o metal
// no papel branco) e quatro caixas de luz, que andam com o rato. \`r\` é a aspereza.
vec3 ambiente(vec3 R, float r){
  float s = .02 + r * .8;
  vec3 ceu = mix(vec3(.94, .97, .98), vec3(.24, .30, .33), smoothstep(.02, .74, R.y));
  vec3 chao = mix(vec3(.98, .97, .92), vec3(.17, .18, .16), smoothstep(-.06, -.95, R.y));
  vec3 c = mix(chao, ceu, smoothstep(-s, s, R.y));
  c = mix(c, vec3(.03, .045, .035), smoothstep(.09 + s, .09 - s, R.y) * smoothstep(-.11 - s, -.01, R.y) * (1. - r * .8));
  c = mix(c, uFundo * (.75 + .5 * R.y), smoothstep(.12 + r * .4, -.24 - r * .4, R.z));
  vec3 Q = R * uLuz, W = normalize(vec3(-.70, .36, .62)); vec2 p = plano(Q, W);
  if (dot(Q, W) > .05) c = mix(c, vec3(1.08, 1.06, 1.) * 27. * mix(.45, 1., smoothstep(-.7, .6, p.y)) / (1. + r * 22.), caixa(p, vec2(.33, .66), .012 + r * .75));
  W = normalize(vec3(.88, .14, .46)); p = plano(Q, W);
  if (dot(Q, W) > .05) c += vec3(1., 1.02, 1.04) * caixa(p, vec2(.075, .85), .012 + r * .8) * 12. / (1. + r * 20.);
  W = normalize(vec3(.10, .94, .34)); p = plano(Q, W);
  if (dot(Q, W) > .05) c += vec3(1.04, 1.03, 1.) * caixa(p, vec2(.62, .16), .03 + r) * 9. / (1. + r * 16.);
  W = normalize(vec3(-.42, .78, -.46)); p = plano(Q, W);
  if (dot(Q, W) > .05) c += vec3(1.04, 1.03, 1.) * caixa(p, vec2(.30, .20), .16 + r) * 5. / (1. + r * 9.);
  return c;
}
// Onde a curva é mais fina do que um píxel (os frisos), o reflexo é a média de quatro, senão as linhas ficam aos degraus
vec3 reflexo(vec3 N, vec3 V, float r, vec3 dx, vec3 dy){
  if (dot(dx, dx) + dot(dy, dy) < .0008) return ambiente(reflect(-V, N), r);
  vec3 t = vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec2 q = i == 0 ? vec2(.125, .375) : i == 1 ? vec2(-.375, .125) : i == 2 ? vec2(.375, -.125) : vec2(-.125, -.375);
    vec3 c = ambiente(reflect(-V, normalize(N + dx * q.x + dy * q.y)), r); t += c / (1. + max(c.r, max(c.g, c.b)));
  }
  t *= .25; return t / max(1. - max(t.r, max(t.g, t.b)), .02);
}
vec3 irradia(vec3 N){ return mix(vec3(.46, .47, .44), vec3(1.0, 1.02, 1.02), N.y * .5 + .5) + vec3(1.05, 1., .9) * pow(max(dot(N, normalize(vec3(-.66, .50, .62))), 0.), 1.5) * .5; }
vec3 neutro(vec3 c){
  float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o;
  float p = max(c.r, max(c.g, c.b)); if (p < .76) return c;
  float n = 1. - .0576 / (p + .24 - .76); c *= n / p;
  return mix(c, vec3(n), 1. - 1. / (.15 * (p - n) + 1.));
}
vec3 srgb(vec3 c){ return mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){
  int parte = int(vU.w + .5);
  vec3 N = vN, V = normalize(uE - vP);
  if (parte < 4) { vec2 d = vO.xz / max(length(vO.xz), 1e-5); N = uR * vec3(cos(vU.x) * d.x, sin(vU.x), cos(vU.x) * d.y); }
  N = normalize(N); if (dot(N, V) < 0. && parte == 2) N = -N;
  vec3 cor = uCor; float met = uMat.x, rug = uMat.y, ver = uMat.z, luz = vU.z;
  if (parte == 2) { cor = mix(uCor2, uCor2 * uCor2, .3); rug = .55; met = .9; ver = 0.; }       // por dentro
  if (parte == 3 || parte == 4) { cor = uCor2; met = 1.; rug = .16; ver = 0.; }                 // o badalo e a argola, de latão
  if (parte == 5) { met = 0.; rug = .6; ver = 0.; }                                             // o cordão
  vec3 onda = vec3(ruido(vO.xy * 3.2 + 3.), ruido(vO.yz * 3.2 + 7.), ruido(vO.zx * 3.2)) - .5;  // nenhum sino é liso como um desenho
  vec3 Nv = normalize(N + onda * .010); N = normalize(N + onda * .022);

  vec3 dx = dFdx(N), dy = dFdy(N); float vira = min((dot(dx, dx) + dot(dy, dy)) * .12, .10); rug = sqrt(rug * rug + vira);
  float nv = max(dot(N, V), .001);
  vec3 F0 = mix(vec3(.04), cor, met), dif = cor * (1. - met);
  vec3 F = F0 + (max(vec3(1. - rug), F0) - F0) * pow(1. - nv, 5.) * .7;
  vec3 amb = reflexo(N, V, rug, dx, dy);
  if (cor.g < cor.r) amb = (dot(amb, vec3(.3, .6, .1)) * 1.1 + .26) * vec3(1.05, 1., .90);             // o dourado só é bonito com luz quente à volta
  vec3 c = irradia(N) * dif + amb * F;
  vec3 H = normalize(uS + V); float nl = max(dot(N, uS), 0.), nh = max(dot(N, H), 0.);
  float a = max(rug * rug, .006), dd = nh * nh * (a * a - 1.) + 1., Dg = a * a / (3.1416 * dd * dd);
  vec3 sol = vec3(1., .95, .84) * 2.6;
  c += sol * nl * (dif * .55 + min(Dg * .22, 26.) * F);
  if (ver > 0.) {                                                                               // o verniz por cima da cor
    float nc = max(dot(Nv, V), .001), Fc = (.09 + .45 * pow(1. - nc, 5.)) * ver, hc = max(dot(Nv, H), 0.), dc = hc * hc * (.0004 - 1.) + 1.;
    c = c * (1. - Fc) + reflexo(Nv, V, sqrt(vira), dx, dy) * Fc + sol * step(0., dot(Nv, uS)) * min(.0004 / (3.1416 * dc * dc) * .25, 30.) * Fc;
  }
  c = c * luz + cor * uToque * .30;
  o = vec4(srgb(neutro(c)) * uVe, uVe);
}`;

  var VER_SOMBRA = CABECA + `
layout(location=0) in vec3 aP; uniform mat4 uM; uniform vec3 uS; uniform vec4 uT;
void main(){ vec3 p = (uM * vec4(aP, 1.)).xyz; gl_Position = vec4((p.xy - uS.xy * p.z / uS.z - uT.zw) * 2. / uT.xy, 0., 1.); }`;
  var PED_SOMBRA = CABECA + `uniform vec4 uTinta; out vec4 o; void main(){ o = uTinta; }`;
  var VER_TUDO = CABECA + 'layout(location=0) in vec2 aP; out vec2 vT; void main(){ vT = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }';
  var PED_BORRAO = CABECA + `
in vec2 vT; out vec4 o; uniform sampler2D uA; uniform vec2 uP;
void main(){ o = texture(uA, vT) * .227; vec2 d = uP * 1.3846, e = uP * 3.2308;
  o += (texture(uA, vT + d) + texture(uA, vT - d)) * .3162 + (texture(uA, vT + e) + texture(uA, vT - e)) * .0703; }`;
  var PED_PAPEL = CABECA + `
in vec2 vT; out vec4 o; uniform sampler2D uSomb; uniform vec4 uTinta;
void main(){ vec4 s = texture(uSomb, vT); float g = fract(sin(dot(gl_FragCoord.xy, vec2(127.1, 311.7))) * 43758.5453) - .5, a = s.a * uTinta.a;
  if (a < .002) { o = vec4(0.); return; } a = max(a + g / 200., 0.); o = vec4(mix(uTinta.rgb, s.rgb / max(s.a, .001), .30) * a, a); }`;

  // O brilho de quatro pontas, como o do logótipo, no ponto do sino onde o sol bate em cheio. Só soma luz
  var VER_BRILHO = CABECA + `
layout(location=0) in vec2 aP; uniform vec3 uE; uniform vec4 uT; uniform vec4 uI; out vec2 vQ;
void main(){
  float w = 1. - uI.z / uE.z; vQ = aP;
  gl_Position = vec4((uI.xy + aP * uI.w - uE.xy * uI.z / uE.z - uT.zw * w) * 2. / uT.xy, 0., w);
}`;
  var PED_BRILHO = CABECA + `
in vec2 vQ; out vec4 o; uniform float uF;
void main(){
  vec2 p = abs(vQ); float e = sqrt(p.x) + sqrt(p.y);
  o = vec4(vec3(1., .99, .94) * (min(pow(max(1. - e, 0.), 1.4) * 3.4, 1.6) + pow(max(1. - length(vQ), 0.), 3.) * .35) * uF, 0.);
}`;

  /* ================================ os sininhos da associação ================================ */
  var LATAO = '#ffbe55';
  var SINOS = {
    loja:       { cor: '#10a041', mat: [.92, .11, 1] },
    doar:       { cor: '#b0e552', mat: [.90, .13, 1] },
    aulas:      { cor: '#ffc24d', mat: [1, .085, 0] },
    donativos:  { cor: '#085228', mat: [.94, .10, 1] },
    quarta:     { cor: '#ffc24d', mat: [1, .085, 0] },
    sabado:     { cor: '#ffc24d', mat: [1, .085, 0] },
    associacao: { cor: '#10a041', mat: [.92, .11, 1] },
    erro:       { cor: '#b0e552', mat: [.90, .13, 1] }
  };

  /* ================================ o palco ================================ */
  var palco, tela, gl, P = {}, M = {}, A = {}, W = 0, H = 0, Hc = 0, cimo = 0, dpr = 1, olho = 0, cores = null, opcoes = {};
  var vivos = [], saem = [], docH = 0, tempo = 0, antes = 0, aAndar = false, pedido = 0, passoFixo = 0, quieto = false, limpo = false, conta = 0;
  var travao = 1, medida = 0, certo = false, gasto = 0, quadros = -20, mexeu = 0, desceY = 0, desceV = 0, sujo = true, lx = 0, ly = 0;
  var rato = { x: 0, y: 0, vx: 0, vy: 0, quando: -9, t: 0, dentro: false };

  // A luz roda à volta dos sinos: x para os lados, y para cima e para baixo (matriz 3x3 por colunas)
  function rodada(x, y) { var a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y); return [a, 0, -b, -b * d, c, -a * d, b * c, d, a * c]; }
  function vezes(m, v) { return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; }
  function programa(v, f) {
    var p = gl.createProgram(); p.partes = [];
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); p.partes.push(s);
    });
    gl.linkProgram(p);
    return p;
  }
  function conferir(p) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('sininhos: ' + p.partes.map(function (s) { return gl.getShaderInfoLog(s); }).join('\n') + gl.getProgramInfoLog(p));
    var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); p.u = {};
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); p.u[a.name] = gl.getUniformLocation(p, a.name); }
  }
  function subir(m) {
    var vao = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 40, a[2]); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao: vao, n: m.i.length };
  }
  function textura(w, h) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  }
  function largar(x) { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }
  function cheio() { gl.bindVertexArray(M.tudo); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function borrar(a, b, raios) {                             // a fica com o resultado; b é o rascunho. Os raios crescem, senão cada ponto faz uma grelha
    gl.useProgram(P.borrao); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(P.borrao.u.uA, 0);
    raios.forEach(function (raio) { [[a, b, raio / a.w, 0], [b, a, 0, raio / a.h]].forEach(function (x) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, x[1].f); gl.viewport(0, 0, a.w, a.h); gl.bindTexture(gl.TEXTURE_2D, x[0].t); gl.uniform2f(P.borrao.u.uP, x[2], x[3]); cheio();
    }); });
  }

  /* ================================ os sinos pendurados ================================ */
  function novoSino(id) {
    var q = SINOS[id];
    return {
      id: id, q: q, cor: linear(q.cor), cor2: linear(LATAO),
      ax: 0, az: 0, vax: 0, vaz: 0, wx: 0, wz: 0, vwx: 0, vwz: 0, kx: 0, kz: 0, vkx: 0, vkz: 0, c: 0, vc: 0,
      ox: 0, oy: 0, vox: 0, voy: 0, os: 0, fase: conta++ * 1.7 + 1 + Math.random(), av: 0, ve: quieto ? 1 : 0, toque: 0, visivel: false, sx: 0, sy: 0, sz: 0
    };
  }
  // Os lugares medem-se quando a página muda, e não a cada quadro
  function medirLugares() {
    var sy = window.scrollY; docH = document.documentElement.scrollHeight; sujo = false;
    vivos.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      b.px = r.left + r.width / 2; b.base = r.bottom + sy; b.t = Math.min(r.width, r.height / CONTORNO.alto); b.ha = r.width > 0;
      b.varao = b.el.parentNode.getBoundingClientRect().top + sy + cores.linha / 2;
    });
  }
  function lugar(b, y) {
    var s = b.t * (1 + b.os), alto = -FUNDO * s, X = b.px - W / 2 + b.ox, Y = H / 2 - (b.base - y) + alto + b.oy;
    b.z = limitar(s * .32, 26, 80) + s * .95 * b.av;          // em viagem passa à frente dos outros
    b.ex = X * .75;                                         // cada sino vê-se quase de frente, senão os das pontas pareciam tortos
    var k = (D - b.z) / D; b.X = X; b.Y = Y; b.s = s * k; b.H = alto * k; b.x = b.ex + (X - b.ex) * k; b.y = olho + (Y - olho) * k;
    b.ya = olho + (H / 2 - (b.varao - y) - olho) * k; b.L = Math.max(10, b.ya - b.y);
    if (b.sai) { b.L = b.sai; b.ya = b.y + b.sai; }            // o varão dele já não está na página
    b.visivel = b.ha && Y - alto < H * .5 + (Hc - H) && Y + b.L > -H * .5 - (Hc - H);
  }
  function mexer(b, h) {
    var g1 = G / (b.L + b.H * .55), sopro = Math.sin(tempo * .83 + b.fase) + .6 * Math.sin(tempo * 1.37 + b.fase * 2.1);
    var fx = -g1 * Math.sin(b.ax) - 2.4 * b.vax + sopro * g1 * .0055 - b.vox * .0012, fz = -g1 * Math.sin(b.az) - 2.6 * b.vaz + Math.cos(tempo * .7 + b.fase) * g1 * .0045;
    b.vax += fx * h; b.vaz += fz * h; b.ax = limitar(b.ax + b.vax * h, -.9, .9); b.az = limitar(b.az + b.vaz * h, -.5, .4);
    var w2 = G / (b.H * .42);                               // o sino abana na ponta do cordão
    b.vwx += (-w2 * b.wx - 7 * b.vwx - fx * .30) * h; b.vwz += (-w2 * b.wz - 7 * b.vwz - fz * .30) * h; b.wx += b.vwx * h; b.wz += b.vwz * h;
    b.vc += (-9 * b.c - 2.4 * b.vc) * h; b.c += b.vc * h;    // e roda sobre si
    b.vox += (-81 * b.ox - 18 * b.vox) * h; b.voy += (-81 * b.oy - 18 * b.voy) * h; b.ox += b.vox * h; b.oy += b.voy * h; b.os *= 1 - Math.min(1, h * 6);
    b.av += (Math.min(1, Math.abs(b.ox) / b.t) - b.av) * Math.min(1, h * 16);
    // o badalo é um pêndulo dentro do sino, e a parede segura-o
    var lc = b.H * .60, gk = G / lc, gy = 1 + limitar((-81 * b.oy - 18 * b.voy) / G, -.9, 2);
    b.vkx += (-gk * gy * Math.sin(b.kx) - 1.8 * b.vkx - fx * b.L / lc * .55) * h; b.vkz += (-gk * gy * Math.sin(b.kz) - 1.8 * b.vkz - fz * b.L / lc * .55) * h; b.kx += b.vkx * h; b.kz += b.vkz * h;
    var rx = b.kx - (b.ax + b.wx), rz = b.kz - (b.az + b.wz), d = Math.hypot(rx, rz), folga = .36;
    if (d > folga) {
      var nx = rx / d, nz = rz / d, v = (b.vkx - b.vax - b.vwx) * nx + (b.vkz - b.vaz - b.vwz) * nz;
      b.kx -= nx * (d - folga); b.kz -= nz * (d - folga);
      if (v > 0) { b.vkx -= 1.55 * v * nx; b.vkz -= 1.55 * v * nz; b.vwx += .10 * v * nx; b.vwz += .10 * v * nz; }
    }
    b.toque *= Math.exp(-h * 3);
  }
  // Ao clicar, o sininho abana um pouco e brilha
  function abanar(b, forca) {
    if (quieto) return;
    var l = Math.random() < .5 ? -1 : 1;
    b.vax += l * limitar(150 / (b.L + b.H), .3, .75) * forca; b.vwx += l * .4 * forca; b.vaz -= .12 * forca; b.vc += l * .3 * forca; b.toque = forca; mexeu = tempo;
    andar();
  }

  /* ================================ desenhar ================================ */
  function medir(y) {
    var w = document.documentElement.clientWidth, h = window.innerHeight;
    if (w !== W || Math.abs(h - H) > 130 || !H) { W = w; H = h; sujo = true; }    // a barra do Safari a esconder-se não conta
    if (sujo) medirLugares();
    var hc = Math.round(Math.min(docH, H * (W < 900 ? 1.5 : 1.3))), k = Math.min(window.devicePixelRatio || 1, W < 900 ? 2.5 : 2) * travao;
    if (hc !== Hc || !A.somb || A.w !== W || k !== dpr) {
      Hc = hc; dpr = k; A.w = W; tela.width = Math.round(W * dpr); tela.height = Math.round(Hc * dpr); tela.style.height = Hc + 'px'; cimo = -1e9;
      largar(A.somb); largar(A.somb2); A.somb = textura(Math.max(2, Math.round(W * .5)), Math.max(2, Math.round(Hc * .5))); A.somb2 = textura(A.somb.w, A.somb.h);
    }
    var folga = (Hc - H) * .25, fim = Math.max(0, docH - Hc), adianta = limitar(desceV * .06, folga * -1.2, folga * 1.2);
    if ((y - cimo < folga && cimo > 0) || (cimo + Hc - y - H < folga && cimo < fim) || cimo > fim || cimo < 0) { cimo = Math.round(limitar(y - (Hc - H) / 2 + adianta, 0, fim)); tela.style.transform = 'translate3d(0,' + cimo + 'px,0)'; }
    olho = -H * .30;
  }
  function peca(p, x, ps) { gl.uniformMatrix4fv(p.u.uM, false, ps.m); if (p.u.uR) gl.uniformMatrix3fv(p.u.uR, false, ps.r); gl.bindVertexArray(x.vao); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_INT, 0); }

  function quadro(agora) {
    pedido = 0; if (!aAndar) return;
    var calma = tempo - mexeu > 10;                          // sossegado há um bocado: metade dos quadros chega
    if (!passoFixo && !quieto && antes && agora - antes < (calma ? 27 : 11)) return andar();
    var dt = antes ? Math.max(.001, (agora - antes) / 1000) : .016; antes = agora; if (passoFixo) dt = passoFixo;
    if (!passoFixo && !quieto && !calma && dt < 1) {
      if (++quadros > 0) gasto += dt;                        // os primeiros não contam: a página ainda está a chegar
      var media = quadros > 0 ? gasto / quadros : 0;
      if (quadros > 11 && media > .16) return desistir();
      if (quadros > (media > .05 ? 24 : 74)) {
        if (medida && media > medida * .9) {                 // com menos pontos ficou na mesma
          if (media > .05) return desistir();                // aos solavancos: ficam as imagens
          travao = 1; medida = 0; certo = true;              // 30 quadros certos: é o telemóvel a poupar bateria, e então fica nítido
        } else if (!certo && media > .025 && travao > .45) { medida = media; travao *= media > .05 ? .6 : .8; }
        else if (media > .05) return desistir();
        else medida = 0;
        quadros = gasto = 0;
      }
    }
    dt = Math.min(.05, dt); if (quieto) { dt = 0; tempo = 20; } tempo += dt;
    var y = window.scrollY; medir(y);
    desceV = quieto ? 0 : desceV + (limitar((y - desceY) / dt, -3000, 3000) - desceV) * .3; desceY = y;
    saem = saem.filter(function (b) { return b.ve > 0; });
    vivos.concat(saem).forEach(function (b) { lugar(b, y); if (b.visivel || b.sai) b.ve = limitar(b.ve + dt * (b.sai ? -6 : 2.6), 0, 1); });
    var vis = vivos.concat(saem).filter(function (b) { return b.visivel; }), passos = Math.ceil(dt / .0085), h = dt / (passos || 1);
    if (!vis.length) {                                      // não há sinos à vista: a tela fica limpa e pára até se descer ou subir
      if (!limpo) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); limpo = true; }
      antes = 0; return;
    }
    limpo = false; if (Math.abs(desceV) > 60) mexeu = tempo;
    for (var i = 0; i < passos; i++) {
      vis.forEach(function (b, n) { if (Math.abs(desceV) > 40) { b.vaz += desceV * .0006 * h; b.vax += desceV * .0002 * h * (n % 2 ? 1 : -1); } mexer(b, h); });
    }
    if (rato.dentro && tempo - rato.quando < .12) vis.forEach(function (b) {
      var m = Math.sin(b.ax) * b.L, dx = (rato.x - b.x - m) / (b.s * .56), dy = (rato.y - b.y + b.H * .6) / (b.H * .5), d = dx * dx + dy * dy, f = (1 - d) * Math.min(1, dt * 12);
      if (d < 1 && Math.abs(rato.vx) > 30) { b.vax += (limitar(rato.vx * .1, -140, 140) / (b.L + b.H) - b.vax) * f; b.vwx += limitar(rato.vx, -1500, 1500) * .0002 * f; b.vc += limitar(rato.vx, -1500, 1500) * dy * .0003 * f; mexeu = tempo; }
    });
    rato.vx *= .82; rato.vy *= .82;
    var segue = rato.dentro && tempo - rato.quando < 3, kl = quieto ? 1 : 1 - Math.exp(-dt * (segue ? 4 : 1.2));
    lx += ((quieto ? 0 : segue ? rato.x / W * .62 : Math.sin(tempo * .42) * .09) - lx) * kl; ly += ((quieto ? 0 : segue ? rato.y / H * .22 : Math.sin(tempo * .31 + 1) * .06) - ly) * kl;
    var gira = rodada(lx, ly), sol = vezes(gira, SOL), sombra = vezes(gira, SOMBRA);

    vis.forEach(function (b) {
      b.a = b.ve * b.ve * (3 - 2 * b.ve);
      if (b.para) for (var j = 0; j < 3; j++) b.cor[j] += (b.para[j] - b.cor[j]) * (1 - Math.exp(-dt * 8));
      var ca = Math.cos(b.az), dx = Math.sin(b.ax) * ca, dy = -Math.cos(b.ax) * ca, dz = -Math.sin(b.az), de = [b.x, b.ya, b.z];
      var ate = [b.x + dx * b.L, b.ya + dy * b.L, b.z + dz * b.L]; b.raio = cores.linha / 2;
      b.pose = pose(ate[0], ate[1], ate[2], b.ax + b.wx, b.az + b.wz, b.c, b.s); b.fio = esticar(de, ate, b.raio); b.laco = pose(b.x, de[1], b.z, 0, 0, 0, b.raio * 2.1);
      var v = ponto(b.pose, [0, EIXO, 0]); b.lingua = pose(v[0], v[1], v[2], b.kx, b.kz, 0, b.s);
    });
    function fios(p, b) { peca(p, M.cordao, b.fio); peca(p, M.laco, b.laco); peca(p, M.no, b.pose); }
    function metal(p, b) { peca(p, M.sineta, b.pose); peca(p, M.badalo, b.lingua); }
    var quadroT = [W, Hc, 0, (y + H / 2) - (cimo + Hc / 2)];

    // 1. a sombra dos sinos no papel
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.somb.f); gl.viewport(0, 0, A.somb.w, A.somb.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    var p = P.sombra; gl.useProgram(p); gl.uniform3fv(p.u.uS, sombra); gl.uniform4fv(p.u.uT, quadroT);
    vis.forEach(function (b) { var f = (1 - .7 * b.av) * b.a; gl.uniform4f(p.u.uTinta, b.cor[0] * .8 * f, b.cor[1] * .8 * f, b.cor[2] * .8 * f, f); fios(p, b); metal(p, b); });
    var macia = limitar(Math.max.apply(null, vis.map(function (b) { return b.s; })) / 230, .6, 1.6);
    borrar(A.somb, A.somb2, [macia, macia * 2, macia * 3.8, macia * 6.5]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    p = P.papel; gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, A.somb.t); gl.uniform1i(p.u.uSomb, 0); gl.uniform4f(p.u.uTinta, cores.sombra[0], cores.sombra[1], cores.sombra[2], cores.forca); cheio();

    // 2. os sinos
    gl.enable(gl.DEPTH_TEST); p = P.sino; gl.useProgram(p);
    gl.uniform3fv(p.u.uS, sol); gl.uniformMatrix3fv(p.u.uLuz, false, gira); gl.uniform3fv(p.u.uFundo, cores.reflexo); gl.uniform4fv(p.u.uT, quadroT);
    function pintar(b) { gl.uniform3fv(p.u.uCor, cores.corda); fios(p, b); gl.uniform3fv(p.u.uCor, b.cor); metal(p, b); }
    vis.slice().sort(function (a, b) { return b.ve - a.ve; }).forEach(function (b) {
      gl.uniform3f(p.u.uE, b.ex, olho, D); gl.uniform1f(p.u.uVe, b.a); gl.uniform1f(p.u.uToque, b.toque); gl.uniform3fv(p.u.uCor2, b.cor2); gl.uniform3fv(p.u.uMat, b.q.mat);
      if (b.a === 1) return pintar(b);                       // a aparecer ou a sair: primeiro só a profundidade, senão via-se por dentro
      gl.colorMask(false, false, false, false); pintar(b); gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); pintar(b); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS);
    });

    // 3. o brilho, de vez em quando e ao clicar
    var a = M.amostra; p = P.brilho; gl.useProgram(p); gl.uniform4fv(p.u.uT, quadroT);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(M.quadrado);
    vis.forEach(function (b) {
      var r = b.pose.r, melhor = -2, onde = null, vx = b.ex - b.x, vy = olho - b.y, vz = D - b.z, vl = Math.hypot(vx, vy, vz), hx = sol[0] + vx / vl, hy = sol[1] + vy / vl, hz = sol[2] + vz / vl;
      for (var i = 0; i < a.length; i += 6) {
        var d = (r[0] * a[i + 3] + r[3] * a[i + 4] + r[6] * a[i + 5]) * hx + (r[1] * a[i + 3] + r[4] * a[i + 4] + r[7] * a[i + 5]) * hy + (r[2] * a[i + 3] + r[5] * a[i + 4] + r[8] * a[i + 5]) * hz;
        if (d > melhor) { melhor = d; onde = i; }
      }
      var q = ponto(b.pose, [a[onde], a[onde + 1], a[onde + 2]]), k = b.sz ? Math.min(1, dt * 14) : 1;
      b.sx += (q[0] - b.sx) * k; b.sy += (q[1] - b.sy) * k; b.sz += (q[2] - b.sz) * k;
      var f = quieto ? .6 : Math.pow(Math.max(0, Math.sin(tempo * .9 + b.fase * 3)), 8) + b.toque * 1.3;
      f *= b.a; if (f < .02) return;
      gl.uniform3f(p.u.uE, b.ex, olho, D); gl.uniform4f(p.u.uI, b.sx, b.sy, b.sz + 3, b.s * (.05 + .10 * Math.min(1.3, f))); gl.uniform1f(p.u.uF, Math.min(1.3, f * 1.2)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
    if (!passoFixo && !quieto) andar();
  }
  function andar() { if (!pedido && aAndar) pedido = requestAnimationFrame(quadro); }
  function desistir() { aAndar = false; if (palco) palco.remove(); if (opcoes.perdido) opcoes.perdido(); }

  /* ================================ começar ================================ */
  function lerCores() {
    var cs = getComputedStyle(document.documentElement);
    function cor(n, d) { return cs.getPropertyValue(n).trim() || d; }
    function direta(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
    cores = { corda: linear(cor('--sino-corda', '#0e3315')), reflexo: linear(cor('--sino-reflexo', '#5d7563')), sombra: direta(cor('--sino-sombra', '#143d1c')), forca: parseFloat(cor('--sino-sombra-forca', '.15')), linha: parseFloat(cor('--linha', '1.5px')) };
  }
  // Casa os lugares da página com os sinos que já há: o que continua vai para o lugar novo; os outros apagam-se e acendem-se no sítio deles
  function procurar() {
    var antigos = vivos, novos = [], entram = [], y = window.scrollY;
    lerCores();
    Array.prototype.forEach.call(document.querySelectorAll('[data-sino]'), function (el) { var id = el.getAttribute('data-sino'); if (SINOS[id]) novos.push({ el: el, id: id }); });
    // quem vai para onde: primeiro o próprio sino, depois um da mesma cor, e por fim o que lá estiver, que muda de cor
    [function (b, n) { return b.id === n.id; }, function (b, n) { return b.visivel && b.q.cor === SINOS[n.id].cor; }, function (b) { return b.visivel; }].forEach(function (serve) {
      novos.forEach(function (n) { for (var i = 0; !n.b && i < antigos.length; i++) if (serve(antigos[i], n)) n.b = antigos.splice(i, 1)[0]; });
    });
    vivos = novos.map(function (n) {
      var b = n.b || novoSino(n.id); b.antes = n.b && b.visivel ? { X: b.X, Y: b.Y, t: b.t * (1 + b.os), L: b.L } : null; b.el = n.el;
      if (b.id !== n.id) { b.id = n.id; b.q = SINOS[n.id]; b.para = linear(b.q.cor); b.vax += .22; b.vwx -= .25; if (quieto) b.cor = b.para; }
      if (!b.antes) entram.push(b); return b;
    });
    antigos.forEach(function (b) { if (b.visivel && !quieto) { b.sai = b.L; b.base = H / 2 - b.Y - FUNDO * b.t * (1 + b.os) + y + b.oy; saem.push(b); } });
    medirLugares(); mexeu = tempo; if (quieto) return andar();
    vivos.forEach(function (b) {
      if (!b.antes) return;
      b.ox = b.oy = b.vox = b.voy = 0; b.os = b.antes.t / b.t - 1; lugar(b, y); b.ox = b.antes.X - b.X; b.oy = b.antes.Y - b.Y; lugar(b, y);
      var q = b.antes.L / b.L, ax = Math.asin(Math.sin(b.ax) * q), vax = b.vax * q; b.antes = null; if (q > 1) return;      // o cordão ficou maior: o sino continua onde ia, com a mesma inclinação
      b.wx += b.ax - ax; b.vwx += b.vax - vax; b.ax = ax; b.vax = vax;
    });
    entram.forEach(function (b, i) { b.vax = (i % 2 ? -1 : 1) * .22; b.vwx = (i % 2 ? 1 : -1) * .2; });
    andar();
  }
  function arrancar(o) {
    opcoes = o = o || {}; quieto = !!o.quieto;
    tela = document.createElement('canvas'); tela.setAttribute('aria-hidden', 'true');
    gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    var placa = String(gl.getParameter(gl.RENDERER)), quem = /^WebKit/.test(placa) && gl.getExtension('WEBGL_debug_renderer_info');
    if (quem) placa = String(gl.getParameter(quem.UNMASKED_RENDERER_WEBGL));
    if (!o.ja && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(placa)) return false;   // sem placa gráfica: ficam as imagens
    var paralelo = gl.getExtension('KHR_parallel_shader_compile');
    P.sino = programa(VER, PEDACO); P.sombra = programa(VER_SOMBRA, PED_SOMBRA); P.borrao = programa(VER_TUDO, PED_BORRAO); P.papel = programa(VER_TUDO, PED_PAPEL); P.brilho = programa(VER_BRILHO, PED_BRILHO);
    var nomes = Object.keys(P);
    (function esperar() {
      if (paralelo && !o.ja && nomes.some(function (n) { return !gl.getProgramParameter(P[n], paralelo.COMPLETION_STATUS_KHR); })) return setTimeout(esperar, 16);
      try { nomes.forEach(function (n) { conferir(P[n]); }); montar(o); } catch (e) { console.error(e); desistir(); }
    })();
    return true;
  }
  function montar(o) {
    function quadrado(v) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
    M.tudo = gl.createVertexArray(); gl.bindVertexArray(M.tudo); quadrado([-1, -1, 3, -1, -1, 3]);
    M.quadrado = gl.createVertexArray(); gl.bindVertexArray(M.quadrado); quadrado([-1, -1, 1, -1, -1, 1, 1, 1]);
    gl.bindVertexArray(null);
    W = document.documentElement.clientWidth; H = window.innerHeight;
    var m = sineta(W < 700 ? .75 : 1), am = [];
    for (var i = 0; i < m.v.length; i += 70) if (m.v[i + 9] === 1) am.push(m.v[i], m.v[i + 1], m.v[i + 2], m.v[i + 3], m.v[i + 4], m.v[i + 5]);
    M.sineta = subir(m); M.amostra = am; M.badalo = subir(badalo()); M.no = subir(no()); M.laco = subir(laco()); M.cordao = subir(cordao());
    palco = document.createElement('div'); palco.className = 'palco'; palco.appendChild(tela); document.body.appendChild(palco);
    aAndar = true; procurar();
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var x = e.clientX - W / 2, y = H / 2 - e.clientY, t = performance.now(), d = Math.max(8, t - rato.t);
      if (rato.dentro) { rato.vx = misturar(rato.vx, (x - rato.x) / d * 1000, .6); rato.vy = misturar(rato.vy, (y - rato.y) / d * 1000, .6); }
      rato.x = x; rato.y = y; rato.t = t; rato.quando = tempo; rato.dentro = true;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { rato.dentro = false; });
    function mudou() { sujo = true; andar(); }
    if (window.ResizeObserver) new ResizeObserver(mudou).observe(document.body);
    if (document.fonts) document.fonts.ready.then(mudou);
    window.addEventListener('load', mudou); window.addEventListener('resize', mudou); window.addEventListener('scroll', andar, { passive: true });
    tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); desistir(); });
    if (o.pronto) o.pronto();
  }

  function dono(id, f) { vivos.forEach(function (b) { if (b.id === id) f(b); }); }
  window.Sininhos = {
    arrancar: arrancar, procurar: procurar, vivos: function () { return vivos; },
    abanar: function (id, forca) { dono(id, function (b) { abanar(b, forca || 1); }); },
    parar: function (dt) { passoFixo = dt || 1 / 60; }, passo: function (n) { for (var i = 0; i < (n || 1); i++) { cancelAnimationFrame(pedido); pedido = 0; quadro(0); } }
  };
})();
