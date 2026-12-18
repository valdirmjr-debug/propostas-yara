/* O apartamento: maquete 3D. Cada .palco da página aponta para uma vista (data-vista);
   a câmera, a hora do dia e os cômodos visíveis são interpolados pela rolagem. */
(function () {
  window.yaraInit();
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var topo = $('.topo'), abre = $('.abre'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function menu(a) { topo.classList.toggle('aberto', a); abre.setAttribute('aria-expanded', a); document.body.style.overflow = a ? 'hidden' : ''; }
  abre.addEventListener('click', function () { menu(!topo.classList.contains('aberto')); });
  $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  var yAnt = scrollY;
  function rolou() {
    if (Math.abs(scrollY - yAnt) > 6) { topo.classList.toggle('some', scrollY > yAnt && scrollY > 200 && !topo.contains(document.activeElement)); yAnt = scrollY; }
    topo.classList.toggle('cheio', scrollY > 60);
    document.body.classList.toggle('no-hero', scrollY < innerHeight * .5);
    document.body.classList.toggle('no-contato', $('#contato').getBoundingClientRect().top < innerHeight * .6);
  }
  addEventListener('scroll', rolou, { passive: true }); rolou();

  var PI = Math.PI, COR = { R: '#d40c2b', P: '#ff97b3', V: '#570338', C: '#f2ede3', M: '#d9a52e', L: '#cfa6da', A: '#a9cffb', W: '#fffaf4', G: '#3c7a58', O: '#c98a5a' };
  var NOMES = ['espelho', 'boletos', 'sessao', 'cafe', 'armario', 'porta'];
  var CENTRO = { espelho: [-5, -2.5], boletos: [0, -2.5], sessao: [5, -2.5], cafe: [-5, 2.5], armario: [0, 2.5], porta: [5, 2.5] };
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };

  var tela = $('#ape'), rend;
  try { rend = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('sem-3d'); return; }
  rend.shadowMap.enabled = true; rend.shadowMap.type = 1; rend.shadowMap.autoUpdate = false; rend.setClearColor(0, 0); rend.toneMapping = 0;
  var cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 90);
  var pm = new THREE.PMREMGenerator(rend); cena.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture;
  var sol = new THREE.DirectionalLight('#fff', 2.4), mapa = innerWidth < 820 ? 2048 : 4096;
  sol.castShadow = true; sol.shadow.mapSize.set(mapa, mapa); sol.shadow.radius = 3.5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  var sc = sol.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 70; cena.add(sol, sol.target);
  var ceu = new THREE.HemisphereLight('#fff', '#ffb3c6', .9); cena.add(ceu);

  /* ---------- oficina: junta as peças de cada cômodo por cor ---------- */
  var vis = {}, grupos = {}, caixas = {}, mats = {}, redesenha = [], i, a, le, k;
  NOMES.forEach(function (n) { vis[n] = { value: 1 }; grupos[n] = new THREE.Group(); grupos[n].position.set(CENTRO[n][0], 0, CENTRO[n][1]); cena.add(grupos[n]); });
  function some(m, sala) { /* dissolve o cômodo em pontilhado */
    m.onBeforeCompile = function (s) {
      s.uniforms.uVis = vis[sala];
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uVis;\nvoid main() {\n float gr = fract(sin(dot(floor(gl_FragCoord.xy/2.), vec2(12.9898,78.233)))*43758.5453); if (gr > uVis) discard;');
    };
    m.customProgramCacheKey = function () { return 'some'; }; return m;
  }
  function material(sala, cor, op) {
    op = op || {}; var c = sala + cor + JSON.stringify(op);
    return mats[c] || (mats[c] = some(new THREE.MeshPhysicalMaterial(Object.assign({ color: COR[cor] || cor, roughness: .78, envMapIntensity: .42 }, op)), sala));
  }
  var M4 = new THREE.Matrix4(), EU = new THREE.Object3D();
  function poe(sala, g, cor, x, y, z, rx, ry, rz, op) {
    if (g.index) g = g.toNonIndexed();
    Object.keys(g.attributes).forEach(function (n) { if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n); });
    g.clearGroups();
    EU.position.set(x, y, z); EU.rotation.set(rx || 0, ry || 0, rz || 0); EU.updateMatrix(); g.applyMatrix4(EU.matrix);
    var m = material(sala, cor, op), c = m.uuid; (caixas[c] = caixas[c] || { sala: sala, m: m, gs: [] }).gs.push(g);
  }
  function monta() {
    Object.keys(caixas).forEach(function (c) { c = caixas[c]; var me = new THREE.Mesh(THREE.mergeGeometries(c.gs), c.m); me.castShadow = me.receiveShadow = true; grupos[c.sala].add(me); });
  }
  function curva(pts) { return new THREE.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2] || 0); })); }
  function kit(s) {
    return {
      cx: function (w, h, d, cor, x, y, z, ry, r, op) { poe(s, new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(r === undefined ? .05 : r, Math.min(w, h, d) / 2.01)), cor, x, y + h / 2, z, 0, ry, 0, op); },
      ci: function (ra, rb, h, cor, x, y, z, op, n) { poe(s, new THREE.CylinderGeometry(ra, rb, h, n || 36), cor, x, y + h / 2, z, 0, 0, 0, op); },
      bo: function (r, cor, x, y, z, op) { poe(s, new THREE.SphereGeometry(r, 28, 20), cor, x, y, z, 0, 0, 0, op); },
      g: function (g, cor, x, y, z, rx, ry, rz, op) { poe(s, g, cor, x, y, z, rx, ry, rz, op); },
      tubo: function (pts, r, cor, x, y, z, ry, op) { poe(s, new THREE.TubeGeometry(curva(pts), 40, r, 10), cor, x, y, z, 0, ry || 0, 0, op); },
      piso: function (c1, c2, n) {
        var t = 5 / n; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) poe(s, new THREE.BoxGeometry(t, .1, t), (i + j) % 2 ? c1 : c2, -2.5 + t * (i + .5), -.05, -2.5 + t * (j + .5));
        poe(s, new THREE.BoxGeometry(5, .28, 5), 'P', 0, -.24, 0); poe(s, new THREE.BoxGeometry(5, .2, 5), 'V', 0, -.48, 0);
      },
      fundo: function (cor, h) { poe(s, new THREE.BoxGeometry(5, h, .16), cor, 0, h / 2, -2.42); poe(s, new THREE.BoxGeometry(5, .05, .18), 'W', 0, h + .02, -2.42); poe(s, new THREE.BoxGeometry(5, .2, .05), 'W', 0, .1, -2.32); },
      lado: function (cor, h) { poe(s, new THREE.BoxGeometry(.16, h, 5), cor, -2.42, h / 2, 0); poe(s, new THREE.BoxGeometry(.18, .05, 5), 'W', -2.42, h + .02, 0); poe(s, new THREE.BoxGeometry(.05, .2, 5), 'W', -2.32, .1, 0); }
    };
  }
  function placa(sala, w, h, desenha) { /* plano com desenho em canvas, refeito ao trocar de idioma */
    var c = document.createElement('canvas'); c.width = Math.round(w * 256); c.height = Math.round(h * 256);
    var t = new THREE.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8;
    redesenha.push(function () { var x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); desenha(x, c.width, c.height); t.needsUpdate = true; });
    var me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), some(new THREE.MeshStandardMaterial({ map: t, roughness: .85, envMapIntensity: .4 }), sala));
    me.receiveShadow = true; grupos[sala].add(me); return me;
  }
  var ALTO = 3.3, BAIXO = 1.15, BRILHO = { roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .8 };
  function folha(inclina, esc) { var f = new THREE.SphereGeometry(.32, 18, 12).scale(.5, .05, 1.3).translate(0, 0, .42); if (esc) f.scale(esc, esc, esc); f.rotateX(inclina); return f; }

  /* 1. o espelho */
  k = kit('espelho'); k.piso('L', 'C', 5); k.fundo('P', ALTO); k.lado('P', ALTO);
  k.cx(2.1, .32, 3.1, 'V', -1.15, .12, .55); k.cx(2, .34, 3, 'W', -1.15, .4, .55, 0, .14); k.cx(2.08, .2, 2.05, 'R', -1.15, .6, 1.08, 0, .1); k.cx(2.1, .13, .5, 'C', -1.15, .72, .14, 0, .06); k.cx(2.2, 1.35, .16, 'V', -1.15, .1, -1.06, 0, .08);
  k.cx(.82, .26, .5, 'W', -1.63, .74, -.62, .08, .13); k.cx(.82, .26, .5, 'L', -.68, .74, -.6, -.1, .13);
  k.cx(.62, .62, .55, 'M', .42, 0, -1.9); k.cx(.5, .04, .4, 'V', .42, .3, -1.63); k.ci(.05, .16, .42, 'R', .42, .62, -1.9); k.ci(.17, .31, .36, 'C', .42, 1.0, -1.9, { emissive: '#ffb45e', emissiveIntensity: .35 });
  k.ci(.85, .85, .05, 'A', .95, 0, .9, null, 60); k.g(new THREE.TorusGeometry(.85, .05, 8, 60), 'W', .95, .05, .9, PI / 2);
  (function () {
    var el = function (rx, ry) { var s = new THREE.Shape(); s.absellipse(0, 0, rx, ry, 0, PI * 2); return s; }, f = el(.72, 1.28); f.holes.push(el(.59, 1.15));
    k.g(new THREE.ExtrudeGeometry(f, { depth: .1, bevelSize: .03, bevelThickness: .03, curveSegments: 48 }), 'M', 1.6, 1.42, -2.14, -.07, 0, 0, { roughness: .35 });
    var v = new THREE.Mesh(new THREE.ShapeGeometry(el(.62, 1.18), 48), some(new THREE.MeshStandardMaterial({ color: '#dfeefe', roughness: .08, metalness: .5, envMapIntensity: 1.2 }), 'espelho'));
    v.position.set(1.6, 1.42, -2.06); v.rotation.x = -.07; grupos.espelho.add(v);
    k.cx(.12, .2, .5, 'M', 1.2, 0, -2.0, .2); k.cx(.12, .2, .5, 'M', 2, 0, -2.0, -.2);
    [[1.36, 2.05, .12, '#ffd76a'], [1.88, 1.8, -.14, '#ff97b3'], [1.4, 1.0, -.1, '#b7d8fe'], [1.86, .92, .16, '#f2ede3']].forEach(function (p, i) {
      var q = placa('espelho', .46, .42, function (x, w, h) { x.fillStyle = p[3]; x.fillRect(0, 0, w, h); x.fillStyle = COR.V; x.font = '400 42px Dreamies'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(window.yaraT('bil')[i], w / 2, h / 2); });
      q.position.set(p[0], p[1], -1.99 - (p[1] - 1.42) * .07); q.rotation.set(-.07, 0, p[2]);
    });
  })();
  k.cx(1.5, 1.35, .1, 'W', -2.32, 1.35, .75, PI / 2, .03); k.cx(1.3, 1.15, .1, '#d8ecff', -2.29, 1.45, .75, PI / 2, .02, { emissive: '#bfe0ff', emissiveIntensity: .5 }); k.cx(.06, 1.15, .06, 'W', -2.22, 1.45, .75); k.cx(.06, .06, 1.3, 'W', -2.22, 2.0, .75);
  k.cx(.2, .13, .46, 'R', .8, .06, .85, .5, .06); k.cx(.2, .13, .46, 'R', 1.12, .06, .95, .2, .06);

  /* 2. os boletos */
  k = kit('boletos'); k.piso('C', 'A', 5); k.fundo('A', ALTO); k.lado('A', BAIXO);
  k.cx(3, .12, 1.25, 'V', .1, 1.02, -1.5, 0, .05); [[-1.25, -2], [1.45, -2], [-1.25, -1], [1.45, -1]].forEach(function (p) { k.cx(.12, 1.02, .12, 'V', p[0], 0, p[1]); });
  k.cx(.9, .7, 1, 'M', .95, .3, -1.55); k.cx(.5, .05, .06, 'V', .95, .78, -1.02); k.cx(.5, .05, .06, 'V', .95, .45, -1.02);
  var sorte = (function (s) { return function () { return (s = (s * 16807) % 2147483647) / 2147483647; }; })(77);
  function pilha(x, z, n, y) { for (var i = 0; i < n; i++) k.cx(.52, .028, .7, ['W', 'C', 'W', 'P', 'W', 'C'][i % 6], x + (sorte() - .5) * .1, y + i * .03, z + (sorte() - .5) * .1, (sorte() - .5) * .5, .008); }
  pilha(-1, -1.55, 26, 1.14); pilha(-.4, -1.75, 15, 1.14); pilha(.25, -1.35, 7, 1.14); pilha(-1.75, .4, 20, 0); pilha(-1.2, 1.05, 9, 0);
  for (i = 0; i < 9; i++) k.cx(.5, .02, .68, i % 3 ? 'W' : 'P', -.3 + sorte() * 2.2, .01 + i * .004, .4 + sorte() * 1.7, sorte() * 3, .005);
  k.ci(.13, .1, .26, 'R', .75, 1.14, -1.15); k.ci(.13, .1, .26, 'C', 1.08, 1.14, -1.3); k.ci(.13, .1, .26, 'M', 1.35, 1.14, -1.05);
  k.ci(.2, .24, .07, 'R', 1.25, 1.14, -1.85); k.tubo([[0, 0], [.08, .45], [-.12, .8], [-.4, .86]], .035, 'R', 1.25, 1.2, -1.85); k.g(new THREE.CylinderGeometry(.1, .27, .3, 30), 'R', .8, 1.98, -1.85, 0, 0, .5);
  k.ci(.48, .48, .16, 'R', .35, .62, -.35); k.ci(.05, .05, .5, 'V', .35, .12, -.35); k.ci(.34, .4, .1, 'V', .35, 0, -.35); k.cx(.85, .8, .13, 'R', .35, .85, .1, 0, .12);
  (function () {
    var c = placa('boletos', 1.2, 1.35, function (x, w, h) {
      x.fillStyle = COR.W; x.fillRect(0, 0, w, h); x.fillStyle = COR.R; x.fillRect(0, 0, w, h * .2); x.fillStyle = COR.C;
      for (var a = 0; a < 6; a++) { x.beginPath(); x.arc(w * (.12 + a * .152), h * .1, 9, 0, 7); x.fill(); }
      x.font = '400 34px Brewlogic'; x.textAlign = 'center';
      for (var d = 0; d < 30; d++) { var px = w * (.12 + (d % 6) * .152), py = h * (.32 + Math.floor(d / 6) * .14); x.fillStyle = COR.V; x.fillText(d + 1, px, py); if (d < 17) { x.strokeStyle = COR.R; x.lineWidth = 5; x.beginPath(); x.moveTo(px - 16, py - 24); x.lineTo(px + 16, py + 4); x.stroke(); } }
    }); c.position.set(-1.35, 2.25, -2.32); c.rotation.z = .03;
    [[.15, 2.55, '#ffd76a'], [.62, 2.7, '#ff97b3'], [.55, 2.2, '#f2ede3'], [.08, 2.1, '#cfa6da']].forEach(function (p, i) {
      var q = placa('boletos', .4, .4, function (x, w, h) { x.fillStyle = p[2]; x.fillRect(0, 0, w, h); x.strokeStyle = COR.V; x.lineWidth = 5; for (var l = 0; l < 3; l++) { x.beginPath(); x.moveTo(18, 30 + l * 22); x.lineTo(w - 18 - l * 14, 30 + l * 22); x.stroke(); } });
      q.position.set(p[0], p[1], -2.32); q.rotation.z = (i % 2 ? -1 : 1) * .08;
    });
    k.g(new THREE.CylinderGeometry(.4, .4, .1, 48), 'R', 1.75, 2.55, -2.3, PI / 2); k.g(new THREE.CylinderGeometry(.33, .33, .04, 48), 'W', 1.75, 2.55, -2.24, PI / 2); k.cx(.04, .24, .03, 'V', 1.75, 2.55, -2.2); k.cx(.17, .04, .03, 'V', 1.82, 2.53, -2.2);
  })();
  k.cx(1, .8, .85, 'O', 1.85, 0, 1.6, .2, .02); k.cx(.14, .81, .86, 'C', 1.85, 0, 1.6, .2, .01); k.cx(.75, .55, .65, 'O', 1.8, .8, 1.55, -.15, .02); k.cx(.12, .56, .66, 'C', 1.8, .8, 1.55, -.15, .01);

  /* 3. a sessão */
  k = kit('sessao'); k.piso('R', 'P', 5); k.fundo('M', ALTO); k.lado('M', BAIXO);
  k.cx(3.3, .5, 1.25, 'P', .25, .16, -1.6, 0, .16); k.cx(3.3, 1.2, .42, 'P', .25, .2, -2.02, 0, .18); k.cx(.42, .85, 1.3, 'P', -1.4, .16, -1.58, 0, .18); k.cx(.42, .85, 1.3, 'P', 1.9, .16, -1.58, 0, .18);
  k.cx(1.35, .26, 1, '#ffa9c0', -.45, .58, -1.5, 0, .12); k.cx(1.35, .26, 1, '#ffa9c0', .95, .58, -1.5, 0, .12); k.cx(.72, .62, .2, 'V', -.8, .86, -1.68, .12, .1); k.cx(.6, .54, .18, 'M', 1.32, .86, -1.66, -.2, .09);
  /* gata dormindo */
  k.g(new THREE.SphereGeometry(.34, 28, 20).scale(1.2, .66, .9), 'W', .5, 1.02, -1.35); k.bo(.19, 'W', .18, 1.07, -1.1); k.g(new THREE.CylinderGeometry(.001, .07, .13, 4), 'O', .08, 1.27, -1.12, 0, .6, .2); k.g(new THREE.CylinderGeometry(.001, .07, .13, 4), 'O', .26, 1.27, -1.06, 0, .6, -.2); k.tubo([[0, 0], [.22, -.06, .2], [.06, -.08, .42], [-.2, -.06, .42]], .055, 'O', .78, 1.0, -1.3);
  k.ci(1.75, 1.75, .05, 'C', .3, 0, .75, null, 72); k.g(new THREE.TorusGeometry(1.75, .05, 8, 80), 'V', .3, .05, .75, PI / 2);
  k.ci(.98, .98, .12, 'V', .1, .56, .45, null, 60); [[-.5, .1], [.65, .1], [.1, 1.05]].forEach(function (p) { k.ci(.05, .04, .56, 'V', p[0], 0, p[1]); });
  (function () { /* notebook com a videochamada */
    var g = new THREE.Group(); g.position.set(.1, .69, .45); g.rotation.y = PI / 4; grupos.sessao.add(g);
    var b = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.36, .06, .9, 3, .03), material('sessao', 'C', { roughness: .4 })); b.position.y = .03;
    var t = new THREE.Mesh(new THREE.BoxGeometry(1.2, .01, .42), material('sessao', 'V')); t.position.set(0, .065, -.1);
    var s = new THREE.Group(); s.position.set(0, .05, -.44); s.rotation.x = -.2;
    var m = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.36, .92, .05, 3, .025), material('sessao', 'C', { roughness: .4 })); m.position.y = .46;
    var img = new Image(), tx = new THREE.Texture(img); tx.colorSpace = 'srgb'; tx.anisotropy = 8; img.onload = function () { tx.needsUpdate = true; };
    img.src = location.protocol === 'file:' ? window.YARA_FOTO_LOCAL : 'img/videochamada.webp';
    var v = new THREE.Mesh(new THREE.PlaneGeometry(1.28, .8), some(new THREE.MeshBasicMaterial({ map: tx }), 'sessao')); v.position.set(0, .47, .028);
    [b, t, m].forEach(function (o) { o.castShadow = o.receiveShadow = true; }); s.add(m, v); g.add(b, t, s);
  })();
  k.ci(.13, .11, .24, 'R', .78, .68, .75); k.g(new THREE.TorusGeometry(.08, .025, 8, 20), 'R', .92, .8, .75);
  k.ci(.5, .55, .34, 'L', 1.25, .05, 1.65, null, 48); k.ci(.46, .5, .1, '#dcbbe2', 1.25, .37, 1.65, null, 48);
  k.ci(.3, .22, .5, 'W', -1.9, 0, .2); k.ci(.27, .27, .04, 'V', -1.9, .47, .2); k.ci(.03, .04, 1.1, 'G', -1.9, .4, .2);
  for (i = 0; i < 12; i++) { a = i * 2.4; le = folha(-.5 - (i % 4) * .22); le.rotateY(a); k.g(le, i % 3 ? 'G' : '#4f9470', -1.9, .65 + (i % 4) * .27, .2); }
  k.ci(.3, .34, .07, 'V', 2.15, 0, -.4); k.ci(.035, .035, 2.2, 'V', 2.15, .05, -.4); k.ci(.2, .42, .5, 'C', 2.15, 2.15, -.4, { emissive: '#ffb45e', emissiveIntensity: .5 });
  (function () {
    var q = placa('sessao', 1.15, 1.4, function (x, w, h) {
      x.fillStyle = COR.R; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = COR.P; x.textAlign = 'center';
      var t = window.yaraT('hero2').replace('.', '').split(' '), c = t.length > 3 ? 2 : 1, l = [t.slice(0, c).join(' '), t.slice(c).join(' ')];
      x.font = '400 74px Brewlogic'; var s = Math.min(74, 74 * (w - 40) / Math.max(x.measureText(l[0]).width, x.measureText(l[1]).width)); x.font = '400 ' + s + 'px Brewlogic'; x.fillText(l[0], w / 2, h * .76); x.fillText(l[1], w / 2, h * .92);
      x.lineWidth = 8; x.beginPath(); x.moveTo(w * .36, h * .44); x.quadraticCurveTo(w * .42, h * .18, w * .58, h * .1); x.quadraticCurveTo(w * .6, h * .28, w * .64, h * .42); x.stroke();
      [[.35, .48], [.64, .46]].forEach(function (p) { x.beginPath(); x.arc(w * p[0], h * p[1], w * .13, 0, 7); x.fill(); });
    }); q.position.set(-.5, 2.35, -2.28); k.cx(1.3, 1.55, .08, 'W', -.5, 1.575, -2.33, 0, .02);
    var r = placa('sessao', .8, .8, function (x, w, h) { for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) { x.fillStyle = [COR.V, COR.C, COR.P, COR.C][(a + b * 3) % 4]; x.fillRect(a * w / 4, b * h / 4, w / 4 + 1, h / 4 + 1); } });
    r.position.set(.95, 2.45, -2.28); k.cx(.92, .92, .08, 'W', .95, 1.99, -2.33, 0, .02);
  })();

  /* 4. o café */
  k = kit('cafe'); k.piso('V', 'C', 5); k.fundo('L', BAIXO); k.lado('L', ALTO);
  k.ci(1.12, 1.12, .1, 'W', .35, 1.0, .35, null, 64); k.ci(1.14, 1.2, .3, 'R', .35, .78, .35, null, 64); k.ci(.1, .12, .8, 'V', .35, 0, .35); k.ci(.5, .55, .07, 'V', .35, 0, .35);
  /* bolo com a cereja em cima */
  k.ci(.52, .52, .04, 'A', .35, 1.1, .35); k.ci(.4, .4, .2, 'P', .35, 1.14, .35, null, 48); k.ci(.41, .41, .05, 'C', .35, 1.3, .35, null, 48); k.ci(.4, .4, .18, 'P', .35, 1.33, .35, null, 48); k.ci(.42, .42, .07, 'W', .35, 1.5, .35, null, 48);
  for (i = 0; i < 12; i++) { a = i * PI / 6; k.bo(.07, 'W', .35 + Math.cos(a) * .35, 1.58, .35 + Math.sin(a) * .35); k.g(new THREE.SphereGeometry(.07, 14, 10).scale(1, 1.2 + (i % 3) * .5, 1), 'W', .35 + Math.cos(a + .2) * .39, 1.49, .35 + Math.sin(a + .2) * .39); }
  k.bo(.16, 'R', .35, 1.7, .35, BRILHO); k.tubo([[0, 0], [.03, .16], [.14, .3]], .016, 'V', .35, 1.84, .35);
  [[-.45, .85], [1.1, -.1]].forEach(function (p, n) { k.ci(.2, .2, .025, n ? 'P' : 'M', p[0], 1.1, p[1]); k.ci(.12, .09, .2, n ? 'P' : 'M', p[0], 1.12, p[1]); k.ci(.1, .1, .01, 'V', p[0], 1.315, p[1]); });
  function cadeira(x, z, ry, cor) {
    var c = Math.cos(ry), s = Math.sin(ry), q = function (w, h, d, dx, y, dz, r) { k.cx(w, h, d, cor, x + dx * c + dz * s, y, z - dx * s + dz * c, ry, r); };
    q(.85, .13, .8, 0, .6, 0, .06); q(.85, .75, .12, 0, .82, -.38, .06); [[-.34, -.32], [.34, -.32], [-.34, .32], [.34, .32]].forEach(function (p) { q(.09, .6, .09, p[0], 0, p[1], .04); });
  }
  cadeira(-1.2, .85, PI / 2 + .2, 'M'); cadeira(.75, -1.3, -.2, 'P');
  k.cx(.95, 2.5, 1.1, 'A', -1.82, .08, -1.6, 0, .16, { roughness: .4 }); k.cx(.04, .03, 1.02, 'V', -1.34, 1.72, -1.6); k.cx(.08, .5, .07, 'W', -1.31, 1.85, -1.22, 0, .03); k.cx(.08, .8, .07, 'W', -1.31, .78, -1.22, 0, .03);
  [[-1.5, 2.15, '#fffaf4'], [-1.95, 1.4, '#ffd76a'], [-1.6, 1.0, '#ff97b3']].forEach(function (p, i) {
    var q = placa('cafe', .38, .44, function (x, w, h) { x.fillStyle = p[2]; x.fillRect(0, 0, w, h); x.fillStyle = COR.R; x.beginPath(); x.arc(w / 2, 15, 10, 0, 7); x.fill(); x.fillStyle = COR.V; x.font = '400 76px Brewlogic'; x.textAlign = 'center'; x.fillText('?', w / 2, h * .82); });
    q.position.set(-1.335, p[1], p[0]); q.rotation.set(0, PI / 2, (i - 1) * .09, 'YXZ');
  });
  k.cx(1.5, 1.35, .1, 'W', -2.32, 1.3, 1.05, PI / 2, .03); k.cx(1.3, 1.15, .1, '#ffe2c2', -2.29, 1.4, 1.05, PI / 2, .02, { emissive: '#ffca94', emissiveIntensity: .5 }); k.cx(.06, 1.15, .06, 'W', -2.22, 1.4, 1.05); k.cx(.3, .06, 1.7, 'V', -2.16, 1.2, 1.05);
  k.ci(.12, .09, .2, 'R', -2.14, 1.26, .55); k.bo(.17, 'G', -2.14, 1.56, .55); k.ci(.12, .09, .2, 'M', -2.14, 1.26, 1.5); k.bo(.15, 'G', -2.14, 1.54, 1.5);

  /* 5. o armário */
  k = kit('armario'); k.piso('P', '#ffb3c7', 5); k.fundo('R', BAIXO); k.lado('R', BAIXO);
  k.ci(1.5, 1.5, .05, 'M', .35, 0, .7, null, 60);
  k.cx(.1, 2.5, .1, 'V', -1.9, 0, -1.4); k.cx(.1, 2.5, .1, 'V', 1.7, 0, -1.4); k.cx(.1, .1, .95, 'V', -1.9, 0, -1.4); k.cx(.1, .1, .95, 'V', 1.7, 0, -1.4); k.cx(3.8, .09, .09, 'V', -.1, 2.42, -1.4); k.cx(3.6, .06, .5, 'V', -.1, .3, -1.4);
  function roupa(vestido, cor, x, ry, enf) {
    var s = new THREE.Shape(), l = vestido ? 1.55 : .98, b = vestido ? .5 : .36;
    s.moveTo(-.12, 0); s.quadraticCurveTo(0, -.1, .12, 0); s.lineTo(.36, -.1);
    if (vestido) { s.lineTo(.33, -.3); s.lineTo(.24, -.26); s.lineTo(.24, -.62); } else { s.lineTo(.6, -.62); s.lineTo(.43, -.72); s.lineTo(.34, -.42); }
    s.lineTo(b, -l); s.quadraticCurveTo(0, -l - .07, -b, -l);
    if (vestido) { s.lineTo(-.24, -.62); s.lineTo(-.24, -.26); s.lineTo(-.33, -.3); } else { s.lineTo(-.34, -.42); s.lineTo(-.43, -.72); s.lineTo(-.6, -.62); }
    s.lineTo(-.36, -.1); s.closePath();
    k.g(new THREE.ExtrudeGeometry(s, { depth: .1, bevelSize: .025, bevelThickness: .03, bevelSegments: 3 }), cor, x, 2.2, -1.4, 0, ry, 0); k.tubo([[0, 0], [0, .14], [.06, .22], [0, .27]], .016, 'M', x, 2.18, -1.36);
    (enf || []).forEach(function (e) { var c = Math.cos(ry), n = Math.sin(ry); k.g(new THREE.SphereGeometry(e[2], 16, 12).scale(1, 1.15, .35), e[3], x + e[0] * c + .13 * n, 2.2 + e[1], -1.4 - e[0] * n + .13 * c, 0, ry, 0); });
  }
  roupa(1, 'R', -1.5, .85); roupa(0, 'W', -.95, .75, [[-.2, -.35, .09, 'M'], [.2, -.35, .09, 'M'], [-.18, -.75, .09, 'M'], [.2, -.72, .09, 'M']]); roupa(0, 'L', -.35, .85, [[.02, -.35, .03, 'W'], [.02, -.55, .03, 'W'], [.02, -.75, .03, 'W']]); roupa(1, 'V', .2, .7); roupa(0, 'A', .75, .85); roupa(1, 'M', 1.28, .75);
  [[-1.5, 'R'], [-1.0, 'C'], [-.5, 'A'], [.1, 'V'], [.6, 'M'], [1.1, 'P']].forEach(function (p) { [-.1, .12].forEach(function (d) { k.cx(.17, .13, .42, p[1], p[0] + d, .36, -1.35, 0, .06); }); });
  k.ci(.55, .6, .5, 'L', -.5, .05, 1.1, null, 48); k.ci(.5, .56, .12, '#dcbbe2', -.5, .5, 1.1, null, 48); k.ci(.5, .5, .045, 'C', -.5, .63, 1.1); k.ci(.24, .28, .26, 'C', -.5, .65, 1.1); k.ci(.285, .285, .08, 'R', -.5, .67, 1.1);
  k.cx(.9, .14, .7, 'A', 1.1, .06, .6, .3, .07); k.cx(.8, .14, .6, 'R', 1.15, .2, .6, -.15, .07); k.cx(.75, .14, .6, 'W', 1.08, .34, .62, .2, .07); k.cx(.7, .13, .5, 'V', 1.12, .48, .6, -.3, .06);
  k.cx(1.05, .78, .42, 'V', 1.4, .06, 1.85, -.35, .1); k.tubo([[-.16, 0], [-.14, .14], [.14, .14], [.16, 0]], .03, 'M', 1.4, .82, 1.85, -.35); k.cx(1.07, .06, .44, 'M', 1.4, .45, 1.85, -.35, .02);

  /* 6. a porta */
  k = kit('porta'); k.piso('C', 'P', 5); k.fundo('C', BAIXO); k.lado('C', BAIXO);
  k.cx(.2, 3.5, .34, 'V', -1.02, 0, -2.4, 0, .03); k.cx(.2, 3.5, .34, 'V', 1.02, 0, -2.4, 0, .03); k.cx(2.4, .24, .4, 'V', 0, 3.42, -2.4, 0, .03);
  k.cx(1.9, .05, .95, 'R', 0, .01, -1.35, 0, .02);
  (function () {
    var q = placa('porta', 1.7, .78, function (x, w, h) { x.fillStyle = COR.R; x.fillRect(0, 0, w, h); x.strokeStyle = COR.P; x.lineWidth = 6; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = COR.C; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 72px Brewlogic'; x.fillText(window.yaraT('tapete'), w / 2, h / 2); });
    q.rotation.x = -PI / 2; q.position.set(0, .075, -1.35);
  })();
  k.ci(.4, .3, .62, 'M', 1.75, 0, -1.4); for (i = 0; i < 9; i++) { a = i * 2.4; le = folha(-1.05 + (i % 3) * .2, 1.15); le.rotateY(a); k.g(le, i % 2 ? 'G' : '#4f9470', 1.75, .6, -1.4); }
  k.cx(.95, .1, 2.3, 'V', -1.75, .62, .55, 0, .04); [[-2.1, -.45], [-1.4, -.45], [-2.1, 1.55], [-1.4, 1.55]].forEach(function (p) { k.cx(.09, .62, .09, 'V', p[0], 0, p[1]); });
  k.cx(.85, .13, .6, 'P', -1.75, .72, .05, 0, .06); k.cx(.62, .75, .28, 'R', -1.75, .72, 1.1, .4, .1); k.tubo([[-.15, 0], [-.12, .22], [.12, .22], [.15, 0]], .03, 'V', -1.75, 1.43, 1.1, .4);
  var porta = new THREE.Group(); porta.position.set(-.92, 0, -2.4); grupos.porta.add(porta);
  (function () {
    var add = function (g, c, x, y, z, rx, op) { var m = new THREE.Mesh(g, material('porta', c, op)); m.position.set(x, y, z); m.rotation.x = rx || 0; m.castShadow = m.receiveShadow = true; porta.add(m); };
    add(new THREE.RoundedBoxGeometry(1.84, 3.36, .14, 3, .03), 'R', .92, 1.72, 0);
    [[.5, 2.45, 1.15], [1.34, 2.45, 1.15], [.5, .95, 1.25], [1.34, .95, 1.25]].forEach(function (p) { add(new THREE.RoundedBoxGeometry(.66, p[2], .05, 3, .02), '#b80a25', p[0], p[1], .07); });
    add(new THREE.SphereGeometry(.1, 24, 16), 'M', 1.68, 1.68, .16, 0, { roughness: .3 }); add(new THREE.CylinderGeometry(.08, .08, .04, 24), 'M', 1.68, 1.42, .08, PI / 2, { roughness: .3 });
  })();
  var claro = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 3.4), some(new THREE.MeshBasicMaterial({ color: '#fff3d6' }), 'porta')); claro.position.set(0, 1.7, -2.5); grupos.porta.add(claro);
  monta();

  /* a chave da marca */
  var chave = new THREE.Group();
  (function () {
    var cor = function (e) { var s = new THREE.Shape(); s.moveTo(0, -.62 * e); s.bezierCurveTo(-.2 * e, -.32 * e, -.78 * e, -.05 * e, -.72 * e, .36 * e); s.bezierCurveTo(-.66 * e, .76 * e, -.14 * e, .74 * e, 0, .38 * e); s.bezierCurveTo(.14 * e, .74 * e, .66 * e, .76 * e, .72 * e, .36 * e); s.bezierCurveTo(.78 * e, -.05 * e, .2 * e, -.32 * e, 0, -.62 * e); return s; };
    var m = material('porta', '#ff5f86', { roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }), r = material('porta', '#c8082a', BRILHO), f = cor(1); f.holes.push(cor(.68));
    var add = function (g, x, y, z, mm) { var o = new THREE.Mesh(g, mm || m); o.position.set(x, y, z); o.castShadow = true; chave.add(o); };
    add(new THREE.ExtrudeGeometry(f, { depth: .12, bevelSize: .035, bevelThickness: .04, bevelSegments: 4, curveSegments: 32 }), 0, .9, -.06); add(new THREE.CylinderGeometry(.085, .085, 1.75, 24), 0, -.55, 0); add(new THREE.CylinderGeometry(.14, .14, .12, 24), 0, .16, 0); add(new THREE.CylinderGeometry(.13, .13, .08, 24), 0, -.02, 0);
    add(new THREE.RoundedBoxGeometry(.42, .13, .12, 2, .03), .24, -1.1, 0); add(new THREE.RoundedBoxGeometry(.32, .13, .12, 2, .03), .2, -1.32, 0); add(new THREE.TorusGeometry(.17, .03, 10, 30), -.72, .86, 0);
    [[[0, 0], [-.12, -.3], [-.16, -.6]], [[0, 0], [.1, -.26], [.14, -.45]]].forEach(function (c) { add(new THREE.TubeGeometry(curva(c), 20, .022, 8), -.74, .7, 0); add(new THREE.SphereGeometry(.17, 28, 20), -.74 + c[2][0], .7 + c[2][1] - .14, 0, r); });
  })(); chave.scale.setScalar(.95); grupos.porta.add(chave);

  var luzes = [['espelho', .42, 1.5, -1.5, 5], ['sessao', 2.1, 2.2, 0, 9], ['cafe', .35, 2.9, .9, 6], ['porta', 0, 1.8, -1.6, 7], ['sessao', .5, 1.4, 1.1, 2.5]].map(function (l) { var p = new THREE.PointLight('#ffb060', 0, 7, 1.6); p.position.set(l[1], l[2], l[3]); grupos[l[0]].add(p); p.forca = l[4]; return p; });

  /* ---------- vistas: l e a são a largura e a altura que precisam caber no .palco ---------- */
  function sala(n, hora, o) { return Object.assign({ alvo: V(CENTRO[n][0], .95, CENTRO[n][1]), l: 7.3, a: 6.6, az: 45, el: 34, ver: [n], hora: hora }, o); }
  var VISTAS = {
    tudo: { alvo: V(0, .3, 0), l: 18.2, a: 12.4, az: 45, el: 35, ver: NOMES, hora: 6.8 },
    alto: { alvo: V(0, .2, 0), l: 18.4, a: 14.5, az: 22, el: 52, ver: NOMES, hora: 7.6 },
    espelho: sala('espelho', 8.2, { az: 38 }),
    boletos: sala('boletos', 10.8, { az: 42 }),
    armario: sala('armario', 13.5, { alvo: V(0, 1.1, 2.1), az: 40, el: 27, a: 6 }),
    cafe: sala('cafe', 16.4, { az: 50 }),
    sessao: sala('sessao', 18),
    tela: { alvo: V(4.8, 1.2, -2.35), l: 1.75, a: 1.3, az: 45, el: 8, ver: ['sessao'], hora: 18.6 },
    geladeira: { alvo: V(-6.5, 1.35, .95), l: 2.4, a: 2.9, az: 68, el: 14, ver: ['cafe'], hora: 19.6 },
    noite: { alvo: V(0, .3, 0), l: 18.2, a: 12.4, az: 58, el: 30, ver: NOMES, hora: 21.5 },
    porta: sala('porta', 33, { alvo: V(5, 1.6, 1.4), l: 6.9, a: 6.2, az: 30, el: 22 })
  };
  /* hora, cor, força, lado (1 = esquerda da tela, 0 = direita), altura */
  var SOL = [[6.8, '#ffe0cc', 1.75, .95, .32], [10.8, '#fff6ea', 1.6, .75, .8], [13.5, '#ffffff', 1.5, .5, 1], [16.4, '#ffe6c4', 1.75, .22, .62], [18, '#ff9d6b', 1.7, .08, .34], [18.6, '#e88aa0', 1.1, .05, .3], [19.6, '#b58bd8', .9, .1, .5], [21.5, '#8f7fe0', .75, .5, .7], [24, '#8f7fe0', .7, .7, .6], [33, '#ffe9cf', 1.8, .85, .5]];
  /* o texto fica sempre sobre a cor da própria seção, mesmo quando o céu já mudou para a próxima */
  $$('section[data-ceu]').forEach(function (s) { s.style.setProperty('--ceu-secao', s.dataset.ceu); });
  var palcos = $$('.palco').map(function (p) { var s = p.closest('section'); return { el: p, v: VISTAS[p.dataset.vista], ceu: new THREE.Color(s.dataset.ceu), sec: s }; });

  var W, H; function mede() { W = innerWidth; H = tela.clientHeight || innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio, 2)); rend.setSize(W, H, false); } addEventListener('resize', mede); mede();
  var mx = 0, my = 0, sx = 0, sy = 0; addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mx = e.clientX / W - .5; my = e.clientY / H - .5; } }, { passive: true });

  /* placas dos cômodos na vista geral */
  var rotulos = $$('.rotulos a'), caixaRot = $('.rotulos'), ergue = {}, sobe = {}; NOMES.forEach(function (n) { sobe[n] = 0; });
  rotulos.forEach(function (a) { var n = a.dataset.sala; ['mouseenter', 'focus'].forEach(function (e) { a.addEventListener(e, function () { ergue[n] = 1; }); }); ['mouseleave', 'blur'].forEach(function (e) { a.addEventListener(e, function () { ergue[n] = 0; }); }); });

  var ph = $('.ponteiro-h'), pmn = $('.ponteiro-m'), hTxt = $('.hora-txt'), hAnt = '', fs = -1, ult = 0, sombra = '', coberta = false;
  var suave = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var alvo = V(0, 0, 0), dir = V(0, 0, 0), dr = V(0, 0, 0), up = V(0, 0, 0), pj = V(0, 0, 0), cA = new THREE.Color(), cB = new THREE.Color(), raiz = document.documentElement.style;

  function quadro(ms) {
    requestAnimationFrame(quadro); if (document.hidden) return;
    var dt = Math.min(.05, (ms - ult) / 1000), tp = calmo ? 0 : ms / 1000, n = palcos.length, al = 0, q; ult = ms;
    var rs = palcos.map(function (p) { var r = p.el.getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, w: r.width, h: r.height }; });
    for (q = 0; q < n; q++) if (rs[q].y <= H / 2 + 1) al = q;
    if (al < n - 1) al += suave(.2, .8, Math.max(0, H / 2 - rs[al].y) / Math.max(1, rs[al + 1].y - rs[al].y));
    if (fs < 0 || calmo) fs = al; else fs += (al - fs) * (1 - Math.exp(-dt * 6)); if (Math.abs(fs - al) < .0004) fs = al;
    var ia = Math.min(n - 1, Math.floor(fs + 1e-5)), ib = Math.min(n - 1, ia + 1), m = Math.max(0, fs - ia), A = palcos[ia].v, B = palcos[ib].v, ra = rs[ia], rb = rs[ib];
    sx += (mx - sx) * .06; sy += (my - sy) * .06;

    /* câmera */
    var za = Math.min(ra.w / A.l, ra.h / A.a), zb = Math.min(rb.w / B.l, rb.h / B.a), troca = A.ver.length === 1 && B.ver.length === 1 && A.ver[0] !== B.ver[0];
    var z = Math.exp(mix(Math.log(za), Math.log(zb), m)) * (troca ? 1 - Math.sin(m * PI) * .38 : 1);
    var az = (mix(A.az, B.az, m) + (calmo ? 0 : sx * 9)) * PI / 180, el = (mix(A.el, B.el, m) - (calmo ? 0 : sy * 5)) * PI / 180, px = mix(ra.x, rb.x, m) - W / 2, py = mix(ra.y, rb.y, m) - H / 2;
    alvo.lerpVectors(A.alvo, B.alvo, m); dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); dr.set(Math.cos(az), 0, -Math.sin(az)); up.crossVectors(dir, dr);
    cam.left = -W / 2 / z; cam.right = W / 2 / z; cam.top = H / 2 / z; cam.bottom = -H / 2 / z; cam.position.copy(alvo).addScaledVector(dir, 40).addScaledVector(dr, -px / z).addScaledVector(up, py / z);
    cam.quaternion.setFromRotationMatrix(M4.makeBasis(dr, up, dir)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    /* hora do dia */
    var h = mix(A.hora, B.hora, m), s = 0; while (s < SOL.length - 2 && SOL[s + 1][0] < h) s++;
    var S0 = SOL[s], S1 = SOL[s + 1], f = Math.min(1, Math.max(0, (h - S0[0]) / (S1[0] - S0[0]))), ang = (90 - mix(S0[3], S1[3], f) * 110) * PI / 180;
    sol.color.copy(cA.set(S0[1])).lerp(cB.set(S1[1]), f); sol.intensity = mix(S0[2], S1[2], f); sol.position.set(Math.sin(ang) * 24, 8 + mix(S0[4], S1[4], f) * 22, Math.cos(ang) * 24);
    var noite = suave(17, 18.6, h) * (1 - suave(27, 32, h)); ceu.intensity = mix(.62, .5, noite); cena.environmentIntensity = mix(.62, .5, noite); luzes.forEach(function (l) { l.intensity = l.forca * noite; });
    var tot = Math.round(h * 12) * 5, txt = (h > 25 ? window.yaraT('amanha') + ', ' : '') + (Math.floor(tot / 60) % 24) + 'h' + (tot % 60 ? ('0' + tot % 60).slice(-2) : '');
    if (txt !== hAnt) { hAnt = hTxt.textContent = txt; ph.style.transform = 'rotate(' + (h % 12) * 30 + 'deg)'; pmn.style.transform = 'rotate(' + h * 360 + 'deg)'; }

    /* cômodos */
    var cs = h.toFixed(2);
    NOMES.forEach(function (nm) {
      var a0 = A.ver.indexOf(nm) >= 0, b0 = B.ver.indexOf(nm) >= 0, v = a0 === b0 ? +a0 : a0 ? 1 - suave(.1, .62, m) : suave(.38, .9, m);
      vis[nm].value = v; sobe[nm] += ((ergue[nm] || 0) - sobe[nm]) * (1 - Math.exp(-dt * 9)); grupos[nm].visible = v > .01; grupos[nm].position.y = (v - 1) * 1.4 + sobe[nm] * .45; cs += v.toFixed(2) + sobe[nm].toFixed(2);
    });
    var ab = suave(26, 32.5, h); porta.rotation.y = -ab * 1.25; claro.visible = ab > .02;
    chave.position.set(mix(1.35, 1.55, ab), mix(2.35, 2.85, ab) + Math.sin(tp * 1.3) * .07, mix(-.9, .2, ab)); chave.rotation.y = PI / 5 + Math.sin(tp * .7) * .45; chave.rotation.z = -.25;
    if (cs !== sombra || (grupos.porta.visible && Math.floor(ms / 50) % 2)) { sombra = cs; rend.shadowMap.needsUpdate = true; }

    /* céu */
    cA.copy(palcos[ia].ceu).lerp(palcos[ib].ceu, suave(.36, .64, m)); raiz.setProperty('--ceu', '#' + cA.getHexString());
    document.body.classList.toggle('escuro', (m < .5 ? palcos[ia] : palcos[ib]).sec.dataset.tom === 'escuro');

    var geral = ia === 0 ? 1 - suave(.05, .25, m) : 0; caixaRot.style.opacity = geral; caixaRot.style.visibility = geral > .05 ? 'visible' : 'hidden';
    if (geral > .05) rotulos.forEach(function (a) {
      var nm = a.dataset.sala; pj.set(CENTRO[nm][0], (nm === 'porta' ? 3.9 : nm === 'cafe' || nm === 'armario' ? 2.9 : 3.5) + grupos[nm].position.y, CENTRO[nm][1] - (nm === 'porta' ? 2.4 : nm === 'sessao' && W < 1300 ? 1.6 : 0)).project(cam);
      var lw = a.offsetWidth / 2 + 10; a.style.transform = 'translate(' + Math.min(W - lw, Math.max(lw, (pj.x + 1) / 2 * W)).toFixed(1) + 'px,' + ((1 - pj.y) / 2 * H).toFixed(1) + 'px) translate(-50%,-100%)';
    });
    if (!coberta) rend.render(cena, cam);
    var rp = percurso.getBoundingClientRect(); coberta = rp.top <= 0 && rp.bottom >= H; relogio.classList.toggle('fora', rp.top < H * .75 && rp.bottom > H * .25);
    if (W <= 820) { var pr = palcos[m < .5 ? ia : ib].el.getBoundingClientRect(); relogio.style.transform = 'translateY(' + (ia === 0 && m < .5 ? pr.bottom - 44 : pr.top + 10).toFixed(1) + 'px)'; } else if (relogio.style.transform) relogio.style.transform = ''; /* uma seção opaca cobre a tela: não gasta bateria */
  }
  var percurso = $('.percurso'), relogio = $('.relogio');

  function pinta() { redesenha.forEach(function (r) { r(); }); } pinta();
  if (document.fonts) Promise.all([document.fonts.load('40px Brewlogic'), document.fonts.load('40px Dreamies')]).then(pinta);
  document.addEventListener('yara:lang', function () { pinta(); hAnt = ''; });
  requestAnimationFrame(quadro);
})();
