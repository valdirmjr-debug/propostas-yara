/* O fio: uma única linha 3D, com uma cereja em cada ponta, que muda de forma
   conforme os elementos .palco passam pela tela. Formas em FORMAS, abaixo. */
(function () {
  window.yaraInit();
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var topo = $('.topo'), abre = $('.abre'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

  abre.addEventListener('click', function () { var a = topo.classList.toggle('aberto'); abre.setAttribute('aria-expanded', a); document.body.style.overflow = a ? 'hidden' : ''; });
  function fecha() { topo.classList.remove('aberto'); abre.setAttribute('aria-expanded', false); document.body.style.overflow = ''; }
  $$('.menu a').forEach(function (a) { a.addEventListener('click', fecha); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });

  var yAnt = scrollY, blocos = $$('main>section,footer');
  function tom() {
    var y = 40, atual = blocos[0];
    blocos.forEach(function (b) { if (b.getBoundingClientRect().top <= y) atual = b; });
    topo.classList.toggle('claro', atual.dataset.tom === 'escuro');
    topo.style.backgroundColor = scrollY > 60 && !topo.classList.contains('aberto') ? getComputedStyle(atual).backgroundColor : '';
    if (Math.abs(scrollY - yAnt) > 6) { topo.classList.toggle('some', scrollY > yAnt && scrollY > 200 && !topo.contains(document.activeElement)); yAnt = scrollY; }
    document.body.classList.toggle('no-hero', scrollY < innerHeight * .5);
    document.body.classList.toggle('no-contato', $('#contato').getBoundingClientRect().top < innerHeight * .6);
  }
  addEventListener('scroll', tom, { passive: true }); addEventListener('resize', tom); tom();

  /* ---------- formas ---------- */
  var N = innerWidth < 820 ? 520 : 760, LADOS = 12, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z || 0); };
  function curva(pts, tensao) { return new THREE.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2] || 0); }), false, 'catmullrom', tensao === undefined ? .5 : tensao); }
  function amostra(pts, tensao) {
    var c = curva(pts, tensao); c.arcLengthDivisions = Math.max(600, pts.length * 12);
    var o = new Float32Array(N * 3), v = V(0, 0, 0);
    for (var i = 0; i < N; i++) { c.getPointAt(i / (N - 1), v); o[i * 3] = v.x; o[i * 3 + 1] = v.y; o[i * 3 + 2] = v.z; }
    return o;
  }
  function faz(n, f) { var a = []; for (var i = 0; i <= n; i++) a.push(f(i / n)); return a; }
  function emaranhado(volta, aberto, pontas) {
    var miolo = faz(190, function (t) {
      var a = t * PI * 2 * volta;
      return [(.92 * sin(3 * a + .5) + .46 * sin(7 * a + 1.3)) * aberto, (.86 * sin(4 * a + 1.1) + .42 * sin(9 * a + .2)) * aberto + .15, .5 * sin(5 * a + 2) + .34 * sin(8 * a + .4)];
    });
    return [[pontas[0], pontas[1], .55], [pontas[0] + .06, pontas[1] + .5, .6], [pontas[0] + .2, pontas[1] + 1, .55]].concat(miolo, [[pontas[2] - .12, pontas[3] + .9, .5], [pontas[2] - .02, pontas[3] + .45, .6], [pontas[2], pontas[3], .6]]);
  }
  var arco = function (cx, cy, rx, ry, a0, a1, n, z) { return faz(n, function (t) { var a = (a0 + (a1 - a0) * t) * PI / 180; return [cx + rx * cos(a), cy + ry * sin(a), z || 0]; }); };
  var babado = function (x0, x1, y, n, h) { var o = []; for (var i = 0; i < n; i++) { var a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; o.push([a, y, .14], [(a * 3 + b) / 4, y - h * .8, .16], [(a + b) / 2, y - h, .16], [(a + b * 3) / 4, y - h * .8, .16]); } o.push([x1, y, .14]); return o; };

  var D = { r: .062, c: .3, cor: 'vermelho', cer: [1, 1] };
  var FORMAS = {
    no: { p: emaranhado(.985, 1, [-.95, -1.75, .25, -1.95]), cor: 'vermelho', h: 4.35, w: 3.1, gira: 1, r: .078, c: .34 },
    aperto: { p: emaranhado(.985, 1.06, [-1.1, -1.6, .5, -1.7]), cor: 'rosa', z: .74, gira: 1, r: .075 },
    frouxo: { p: emaranhado(.42, 1.15, [-1.15, -1.6, .9, -1.6]), cor: 'rosa', h: 3.6, gira: 1, r: .07 },
    mola: { p: faz(150, function (t) { var a = t * PI * 2 * 10, k = .16 + 1.05 * t * t; return [-1.7 + 3 * t + k * .62 * cos(a), k * sin(a) * .98 + .1 * sin(a * .37), .3 * sin(a * .5)]; }), cor: 'vinho', h: 3.4, w: 4.5, r: .07, c: .27 },
    espiral: { p: faz(120, function (t) { var r = 1.5 * Math.pow(1 - t, .85) + .28, a = t * PI * 2 * 4.6 + 2.2; return [r * cos(a), r * sin(a), .75 * t]; }), cor: 'vermelho', h: 3.5, r: .07 },
    laco: { p: [[-.85, -1.55], [-.72, -.9], [-.3, -.1], [0, .3, .1], [.5, .72, .1], [1.15, 1.02], [1.5, .68], [1.35, .18], [.75, .1], [0, .34, .22], [-.75, .12, .1], [-1.35, .2], [-1.5, .7], [-1.15, 1.04], [-.5, .74, -.08], [-.05, .34, -.1], [.22, -.1, -.05], [.62, -.85], [.72, -1.5]], cor: 'vermelho', h: 3.5, r: .085, c: .4 },
    rosto: { p: [[-.02, -1.62], [-.1, -1.2], [-.16, -.98], [-.42, -.95], [-.62, -.86], [-.66, -.7], [-.6, -.56], [-.7, -.48], [-.61, -.4], [-.71, -.31], [-.63, -.17], [-.9, -.06], [-.88, .04], [-.66, .3], [-.62, .48], [-.66, .72], [-.5, 1.08], [-.1, 1.36], [.42, 1.4], [.9, 1.12], [1.14, .6], [1.08, .02], [.98, -.4], [1.16, -.82], [1.42, -.86], [1.4, -.62], [1.12, -.6], [.72, -.72], [.56, -.3], [.66, .2], [.7, .62], [.42, .94], [.04, .9], [-.16, .6], [-.02, .3], [.24, .3]], cor: 'vermelho', h: 3.3, r: .06, c: .24, cer: [0, 1] },
    chave: { p: [[-1.02, -.12, .1], [-.98, .3, .1], [-.86, .72, .1], [-.95, 1.2], [-.72, 1.58], [-.34, 1.6], [-.06, 1.34], [.02, 1.22], [.1, 1.34], [.38, 1.6], [.76, 1.58], [.98, 1.2], [.84, .74], [.42, .34], [.14, .08], [.09, -.3], [.09, -.9], [.09, -1.0], [.14, -1.06], [.5, -1.06], [.55, -1.1], [.55, -1.2], [.5, -1.24], [.3, -1.24], [.26, -1.28], [.26, -1.38], [.3, -1.42], [.58, -1.42], [.63, -1.46], [.63, -1.58], [.58, -1.63], [.0, -1.65], [-.09, -1.58], [-.1, -1.3], [-.1, -.5], [-.12, 0], [-.4, .3], [-.74, .62, .12], [-.74, .3, .16], [-.58, 0, .18], [-.52, -.32, .18]], cor: 'vermelho', h: 3.7, r: .062, c: .25, inc: -.32, t: .4 },
    onda: { p: faz(40, function (t) { return [.34 * sin(t * PI * 3.2), 1.75 - 3.5 * t, .2 * cos(t * PI * 3)]; }), cor: 'vermelho', h: 4.3, r: .062, c: .3, cer: [0, 1] },
    balao: { p: [[-1.12, -1.5], [-.98, -1.12], [-.86, -.78], [-1.22, -.5], [-1.5, 0], [-1.42, .55], [-1.0, .98], [-.35, 1.2], [.4, 1.2], [1.05, .98], [1.46, .55], [1.54, 0], [1.26, -.48], [.7, -.76], [.05, -.84], [-.42, -.82], [-.6, -1.1], [-.72, -1.5]], cor: 'rosa', h: 3.5, r: .085, c: .24 },
    tranca: { p: faz(80, function (t) { var d = t < .5, u = d ? t * 2 : 2 - t * 2, a = u * PI * 3.5; return [(d ? 1 : -1) * .42 * cos(a), -1.35 + 2.75 * u, .3 * sin(a) * (d ? 1 : -1)]; }).map(function (p, i) { return i === 40 ? [0, 1.62, 0] : p; }), cor: 'rosa', h: 3.7, r: .085, c: .34 },
    solto: { p: [[-1.75, -1.1], [-1.2, -1.05], [-.6, -.75], [-.1, -.15], [.15, .5], [-.1, .95], [-.5, .75], [-.42, .2, .15], [.1, -.05, .2], [.75, .15, .1], [1.2, .7], [1.55, 1.3]], cor: 'rosa', h: 3.4, r: .07, c: .3 },
    moldura: { p: [[.35, -1.5, .1]].concat(faz(60, function (t) { var a = -PI * .44 - t * PI * 2.12, e = .62, c = cos(a), s = sin(a), sg = Math.sign; return [1.5 * sg(c) * Math.pow(Math.abs(c), e), 1.12 * sg(s) * Math.pow(Math.abs(s), e), .18 * t]; }), [[-.3, -1.55, .3]]), cor: 'rosa', h: 3.1, w: 3.2, r: .05, c: .2, livre: 1 },
    pergunta: { p: [[-.82, .52], [-.86, .95], [-.5, 1.42], [.08, 1.55], [.66, 1.3], [.86, .8], [.68, .32], [.3, 0], [.04, -.34], [0, -.8]], cor: 'vermelho', h: 3.6, r: .105, c: .34, cer: [0, 1], fim: [0, -1.42, 0] },
    bolo: { p: [[0, .95], [.35, .95], [.7, .95], [.74, .91], [.74, .6], [.74, .28], [.78, .24], [1.1, .24], [1.24, .24], [1.28, .2], [1.28, -.3], [1.28, -.8], [1.32, -.85], [1.6, -.85], [1.64, -.9], [1.55, -1.0], [.8, -1.02], [0, -1.02], [-.8, -1.02], [-1.55, -1.0], [-1.64, -.9], [-1.6, -.85], [-1.32, -.85], [-1.28, -.8], [-1.28, -.3], [-1.28, .2], [-1.24, .24], [-1.1, .24], [-.78, .24], [-.74, .28], [-.74, .6], [-.74, .72]].concat(babado(-.74, .74, .74, 5, .2), [[.78, .4, .1], [1.0, .1, .1]], babado(1.26, -1.26, .02, 8, .22)), cor: 'vinho', h: 3.4, r: .05, c: .33, cer: [1, 0], ini: [0, 1.26, .05], t: .35 }
  };
  Object.keys(FORMAS).forEach(function (k) { var f = FORMAS[k]; for (var d in D) if (f[d] === undefined) f[d] = D[d]; f.a = amostra(f.p, f.t); centra(f); });
  /* centra cada forma contando as cerejas, para caber inteira no .palco */
  function centra(f) {
    var x0 = 9, x1 = -9, y0 = 9, y1 = -9, i, c, p = function (x, y, r) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (i = 0; i < N; i++) p(f.a[i * 3], f.a[i * 3 + 1], f.r);
    [f.ini, f.fim].forEach(function (q, k) { if (f.cer[k]) { var b = k ? N - 1 : 0, d = k ? N - 9 : 8; if (q) p(q[0], q[1] + (f.c * .35), f.c * 1.35); else { var dx = f.a[d * 3] - f.a[b * 3], dy = f.a[d * 3 + 1] - f.a[b * 3 + 1], l = Math.hypot(dx, dy) || 1; p(f.a[b * 3] - dx / l * f.c * .66, f.a[b * 3 + 1] - dy / l * f.c * .66, f.c); } } });
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (i = 0; i < N; i++) { f.a[i * 3] -= mx; f.a[i * 3 + 1] -= my; }
    [f.ini, f.fim].forEach(function (q) { if (q) { q[0] -= mx; q[1] -= my; } });
    if (!f.livre) { f.h = (y1 - y0) * (f.z || 1.04); f.w = (x1 - x0) * (f.z || 1.04) * (f.gira ? .96 : 1); }
  }

  /* ---------- cena ---------- */
  var tela = $('#fio'), rend;
  try { rend = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('sem-3d'); return; }
  rend.shadowMap.enabled = true; rend.shadowMap.type = 1;
  rend.toneMapping = THREE.NoToneMapping; rend.setClearColor(0, 0);
  var cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60); cam.position.z = 12;
  var pm = new THREE.PMREMGenerator(rend); cena.environment = pm.fromScene(new THREE.RoomEnvironment(), .03).texture; cena.environmentIntensity = .55;
  var sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(-3.2, 5, 7.5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 7; sol.shadow.bias = -.0012; sol.shadow.normalBias = .02;
  cena.add(sol, sol.target, new THREE.HemisphereLight(0xffffff, 0xffb0c4, .75));
  var parede = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: 0x3a0024, opacity: .26 })); parede.position.z = -1.5; parede.receiveShadow = true; cena.add(parede);

  var CORES = { vermelho: new THREE.Color('#d40c2b'), rosa: new THREE.Color('#ff8fae'), vinho: new THREE.Color('#5f0540') };
  var matFio = new THREE.MeshPhysicalMaterial({ color: CORES.vermelho.clone(), roughness: .34, clearcoat: .7, clearcoatRoughness: .16 });
  var matCer = new THREE.MeshPhysicalMaterial({ color: '#c40624', roughness: .2, clearcoat: 1, clearcoatRoughness: .05 });
  var geo = new THREE.BufferGeometry(), VP = new Float32Array(N * (LADOS + 1) * 3), VN = new Float32Array(N * (LADOS + 1) * 3), idx = [];
  for (var i = 0; i < N - 1; i++) for (var j = 0; j < LADOS; j++) { var a = i * (LADOS + 1) + j, b = a + LADOS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  var aP = new THREE.BufferAttribute(VP, 3).setUsage(THREE.DynamicDrawUsage), aN = new THREE.BufferAttribute(VN, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aP); geo.setAttribute('normal', aN); geo.setIndex(idx);
  var fio = new THREE.Mesh(geo, matFio); fio.castShadow = fio.receiveShadow = true; fio.frustumCulled = false; cena.add(fio);

  /* cereja: perfil com a covinha do cabinho */
  var perfil = [];
  for (i = 0; i <= 40; i++) { var t = i / 40, ang = t * PI, rr = sin(ang) * (1 + .05 * cos(ang)); perfil.push(new THREE.Vector2(Math.max(rr, 0.0001), -cos(ang) * .94 - (t > .72 ? .3 * Math.pow((t - .72) / .28, 2) : 0) + (t < .12 ? .05 * Math.pow((.12 - t) / .12, 2) : 0))); }
  var gCer = new THREE.LatheGeometry(perfil, 48), cer = [0, 1].map(function () { var g = new THREE.Group(), m = new THREE.Mesh(gCer, matCer); m.castShadow = true; g.add(m); cena.add(g); g.visible = true; g.bola = m; return g; });
  /* cabinho curto: aparece quando a cereja está separada do fio */
  var cabo = new THREE.Mesh(new THREE.BufferGeometry(), matFio); cabo.castShadow = true; cena.add(cabo);
  (function () { var c = new THREE.CatmullRomCurve3([V(0, 0), V(.04, .3), V(.2, .62), V(.46, .8)]), pos = [], nor = [], id = [], n = 24, l = 10; for (var i = 0; i <= n; i++) { var p = c.getPoint(i / n), t = c.getTangent(i / n), nx = -t.y, ny = t.x; for (var j = 0; j <= l; j++) { var a = j / l * PI * 2, x = nx * cos(a), y = ny * cos(a), z = sin(a), r = .05 + (i / n > .85 ? .03 * (i / n - .85) / .15 : 0); pos.push(p.x + x * r, p.y + y * r, z * r); nor.push(x, y, z); if (i < n && j < l) { var q = i * (l + 1) + j; id.push(q, q + 1, q + l + 1, q + l + 1, q + 1, q + l + 2); } } } cabo.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); cabo.geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); cabo.geometry.setIndex(id); })();

  var palcos = $$('.palco'), W, H, vh, vw;
  function mede() { W = innerWidth; H = tela.clientHeight || innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio, W < 820 ? 1.75 : 2)); rend.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); vh = 2 * cam.position.z * Math.tan(cam.fov * PI / 360); vw = vh * cam.aspect; var s = Math.max(vw, vh) * .62; var c = sol.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = .5; c.far = 22; c.updateProjectionMatrix(); }
  addEventListener('resize', mede); mede();

  /* ---------- gesto: puxar aperta ---------- */
  var pegas = $$('.pega'), dica = $('.dica span'), puxa = { i: -1, x: 0, y: 0, alvo: 0, v: 0 }, mouse = { x: 1e4, y: 1e4 };
  function soltou() { if (puxa.i < 0) return; puxa.i = -1; puxa.alvo = 0; if (dica.dataset.t !== 'pullDone') { dica.dataset.t = 'pullDone'; dica.textContent = window.yaraT('pullDone'); } }
  pegas.forEach(function (b, k) {
    b.addEventListener('pointerdown', function (e) { puxa.i = k; puxa.x = e.clientX; puxa.y = e.clientY; puxa.dx = puxa.dy = 0; b.setPointerCapture(e.pointerId); e.preventDefault(); });
    b.addEventListener('pointermove', function (e) { if (puxa.i !== k) return; puxa.dx = (e.clientX - puxa.x) / H * vh; puxa.dy = -(e.clientY - puxa.y) / H * vh; puxa.alvo = Math.min(1, Math.hypot(puxa.dx, puxa.dy) / 1.6); });
    b.addEventListener('pointerup', soltou); b.addEventListener('pointercancel', soltou);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); puxa.i = k; puxa.dx = .5; puxa.dy = -.9; puxa.alvo = 1; setTimeout(soltou, 700); } });
  });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mouse.x = (e.clientX / W - .5) * vw; mouse.y = -(e.clientY / H - .5) * vh; } }, { passive: true });

  /* ---------- quadro a quadro ---------- */
  var P = new Float32Array(N * 3), O = new Float32Array(N * 3), OV = new Float32Array(N * 3), pux = [V(0, 0), V(0, 0)], fs = -1, ult = 0;
  var suave = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var T = V(0, 0), Nn = V(0, 0), B = V(0, 0), Tp = V(0, 0), eixo = V(0, 0), cima = V(0, 1, 0), corA = new THREE.Color();

  function cx(r) { return { x: ((r.left + r.right) / 2 / W - .5) * vw, y: -((r.top + r.bottom) / 2 / H - .5) * vh, w: r.width / W * vw, h: r.height / H * vh }; }
  function escala(f, r) { var e = Math.min(r.h / f.h, r.w / (f.w || f.h * .92)); return f.livre ? [r.w / (f.w + .5), r.h / (f.h + .5)] : [e, e]; }

  function quadro(ms) {
    requestAnimationFrame(quadro);
    if (document.hidden) return;
    var tp = calmo ? 0 : ms / 1000, dt = Math.min(.05, (ms - ult) / 1000); ult = ms;
    var rs = palcos.map(function (p) { return cx(p.getBoundingClientRect()); }), alvo = 0, k;
    for (k = 0; k < rs.length; k++) if (rs[k].y >= -.01) alvo = k;
    if (alvo < rs.length - 1) { var ya = Math.max(0, rs[alvo].y); alvo += suave(.14, .86, ya / Math.max(.001, ya - rs[alvo + 1].y)); }
    if (fs < 0 || calmo) fs = alvo; else fs += (alvo - fs) * (1 - Math.exp(-dt * 7));
    var ia = Math.min(palcos.length - 1, Math.floor(fs + 1e-4)), ib = Math.min(palcos.length - 1, ia + 1), m = Math.max(0, fs - ia);
    var A = FORMAS[palcos[ia].dataset.forma], Bf = FORMAS[palcos[ib].dataset.forma], ra = rs[ia], rb = rs[ib], ea = escala(A, ra), eb = escala(Bf, rb);
    puxa.v += (puxa.alvo - puxa.v) * (1 - Math.exp(-dt * (puxa.alvo ? 14 : 5)));
    var ap = puxa.v, raio = mix(A.r, Bf.r, m), gira = mix(A.gira || 0, Bf.gira || 0, m), inc = mix(A.inc || 0, Bf.inc || 0, m);
    var ga = gira * (sin(tp * .22) * .5 + scrollY / innerHeight * .9), cg = cos(ga), sg = sin(ga), ci = cos(inc), si = sin(inc);
    var esc = mix(Math.min(ea[0], ea[1]), Math.min(eb[0], eb[1]), m), ox = mix(ra.x, rb.x, m), oy = mix(ra.y, rb.y, m);
    for (var c = 0; c < 2; c++) { var al = puxa.i === c ? 1 : 0; pux[c].x += ((al ? puxa.dx : 0) - pux[c].x) * (1 - Math.exp(-dt * (al ? 16 : 7))); pux[c].y += ((al ? puxa.dy : 0) - pux[c].y) * (1 - Math.exp(-dt * (al ? 16 : 7))); }

    for (var i = 0; i < N; i++) {
      var u = i / (N - 1), q = i * 3, e = suave(0, 1, (m * 1.5) - u * .5), x, y, z;
      var ax = A.a[q], ay = A.a[q + 1], az = A.a[q + 2], bx = Bf.a[q], by = Bf.a[q + 1], bz = Bf.a[q + 2];
      x = mix(ax * ea[0], bx * eb[0], e); y = mix(ay * ea[1], by * eb[1], e); z = mix(az * Math.min(ea[0], ea[1]), bz * Math.min(eb[0], eb[1]), e);
      var arq = sin(e * PI) * .5; z += arq * sin(u * 9 + 1) * esc * .5; x += arq * .3 * sin(u * 14) * esc;
      var ondula = esc * (.022 + ap * .02); x += ondula * sin(tp * 1.1 + u * 23); y += ondula * cos(tp * .9 + u * 19);
      if (ap > .002) { var k1 = 1 - ap * .2 * Math.min(1, Math.min(u, 1 - u) * 14); x = x * k1 + (ap * .03 * sin(tp * 46 + u * 60)) * esc * .5; y = y * k1; z *= k1; }
      var xr = x * cg + z * sg, zr = -x * sg + z * cg; x = xr * ci - y * si; y = xr * si + y * ci; z = zr;
      var w0 = Math.exp(-u * 16), w1 = Math.exp(-(1 - u) * 16);
      x += ox + pux[0].x * w0 + pux[1].x * w1; y += oy + pux[0].y * w0 + pux[1].y * w1;
      var dx = x + O[q] - mouse.x, dy = y + O[q + 1] - mouse.y, d2 = dx * dx + dy * dy, lim = .55;
      if (!calmo) {
        if (d2 < lim * lim && puxa.i < 0) { var d = Math.sqrt(d2) + .001, f = (1 - d / lim) * 13; OV[q] += dx / d * f * dt * 5; OV[q + 1] += dy / d * f * dt * 5; }
        OV[q] += -O[q] * 60 * dt; OV[q + 1] += -O[q + 1] * 60 * dt; var am = Math.exp(-dt * 6); OV[q] *= am; OV[q + 1] *= am; O[q] += OV[q] * dt; O[q + 1] += OV[q + 1] * dt;
      }
      P[q] = x + O[q]; P[q + 1] = y + O[q + 1]; P[q + 2] = z;
    }
    /* tubo com transporte paralelo */
    var R = raio * esc; Nn.set(0, 0, 1);
    for (i = 0; i < N; i++) {
      var a = Math.max(0, i - 1) * 3, b = Math.min(N - 1, i + 1) * 3; T.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]).normalize();
      if (i === 0) { if (Math.abs(T.z) > .9) Nn.set(1, 0, 0); } Nn.addScaledVector(T, -Nn.dot(T)).normalize(); B.crossVectors(T, Nn);
      var fim = Math.min(i, N - 1 - i), ponta = i < N / 2 ? 0 : 1, com = mix(A.cer[ponta], Bf.cer[ponta], m), rp = R * mix(fim === 0 ? 0 : fim === 1 ? .8 : 1, 1 + .3 * Math.exp(-fim / 5), com);
      for (var j = 0; j <= LADOS; j++) { var an = j / LADOS * PI * 2, ca = cos(an), sa = sin(an), o = (i * (LADOS + 1) + j) * 3, nx = Nn.x * ca + B.x * sa, ny = Nn.y * ca + B.y * sa, nz = Nn.z * ca + B.z * sa; VN[o] = nx; VN[o + 1] = ny; VN[o + 2] = nz; VP[o] = P[i * 3] + nx * rp; VP[o + 1] = P[i * 3 + 1] + ny * rp; VP[o + 2] = P[i * 3 + 2] + nz * rp; }
    }
    aP.needsUpdate = aN.needsUpdate = true;

    var mc = suave(.25, .75, m), soltaCabo = 0, pc = null;
    for (c = 0; c < 2; c++) {
      var g = cer[c], i0 = c ? N - 1 : 0, i1 = c ? N - 9 : 8, rc = mix(A.c * A.cer[c] * Math.min(ea[0], ea[1]), Bf.c * Bf.cer[c] * Math.min(eb[0], eb[1]), mc);
      eixo.set(P[i1 * 3] - P[i0 * 3], P[i1 * 3 + 1] - P[i0 * 3 + 1], P[i1 * 3 + 2] - P[i0 * 3 + 2]).normalize();
      var px = P[i0 * 3] - eixo.x * rc * .66, py = P[i0 * 3 + 1] - eixo.y * rc * .66, pz = P[i0 * 3 + 2] - eixo.z * rc * .66, fa = c ? A.fim : A.ini, fb = c ? Bf.fim : Bf.ini, pf = (fa ? 1 - mc : 0) + (fb ? mc : 0);
      if (pf > 0) { var ff = fa || fb, er = fa ? ea[0] : eb[0], r0 = fa ? ra : rb; px = mix(px, r0.x + ff[0] * er, pf); py = mix(py, r0.y + ff[1] * er, pf); pz = mix(pz, ff[2] * er, pf); eixo.lerp(cima, pf).normalize(); soltaCabo = pf; pc = [px, py, pz, rc]; }
      g.position.set(px, py, pz); g.quaternion.setFromUnitVectors(cima, eixo); g.scale.setScalar(Math.max(.0001, rc)); g.visible = rc > .004;
      if (ia === 0 && m < .5) { pegas[c].style.transform = 'translate(' + ((px / vw + .5) * W) + 'px,' + ((-py / vh + .5) * H + scrollY) + 'px)'; }
    }
    cabo.visible = soltaCabo > .02; if (pc) { cabo.position.set(pc[0], pc[1] + pc[3] * .58, pc[2]); cabo.scale.setScalar(pc[3] * 1.9 * soltaCabo + .0001); cabo.rotation.z = sin(tp * 1.2) * .06; }
    corA.copy(CORES[A.cor]).lerp(CORES[Bf.cor], suave(.3, .7, m)); matFio.color.copy(corA);
    rend.render(cena, cam);
  }
  requestAnimationFrame(quadro);
  window.__fio = { estado: function () { return fs; } };
})();
