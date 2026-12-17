/* O jogo: a rolagem anda com a cereja pelas casas; o dado rola a página até a casa sorteada. */
(function () {
  window.yaraInit();
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var raiz = document.documentElement, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, abre = $('.abre'), menu = $('.menu');
  raiz.classList.add('js');

  function abreMenu(a) { document.body.classList.toggle('menu-aberto', a); abre.setAttribute('aria-expanded', a); }
  abre.addEventListener('click', function () { abreMenu(!document.body.classList.contains('menu-aberto')); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { abreMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') abreMenu(false); });

  /* ---------- tabuleiro: tudo em casas inteiras ---------- */
  var casas = [], pos = [], C = 120, largo = true, main = $('main'), peao = $('.peao');
  function mede() {
    largo = innerWidth >= 1100; C = raiz.clientWidth / (largo ? 12 : innerWidth >= 700 ? 8 : 4); raiz.style.setProperty('--c', C + 'px');
    $$('.faixa .bloco, .lista, .bolo').forEach(function (b) { b.style.minHeight = ''; });
    if (!largo) $$('main .bloco, .lista, footer .bloco').forEach(function (b) { if (b.closest('.menu') || b.parentNode.classList.contains('lista')) return; b.style.minHeight = Math.ceil((b.offsetHeight - 2) / C) * C + 'px'; });
    var topo = main.getBoundingClientRect().top;
    casas = $$('.casa').filter(function (e) { return e.offsetParent !== null; });
    pos = casas.map(function (e) { var r = e.getBoundingClientRect(), gr = e.classList.contains('casona') ? .34 : 0, y = r.top - topo + r.height / 2; return { x: r.left + r.width / 2, y: y + gr * r.height, l: gr ? r.top - topo + C / 2 : y, w: r.width }; });
    /* cada casa ganha um ponto de rolagem; trechos horizontais dividem a altura entre si */
    for (var i = 0; i < pos.length;) { var j = i; while (j < pos.length && Math.abs(pos[j].l - pos[i].l) < 4) j++; var prox = j < pos.length ? pos[j].l : pos[i].l + C, vao = Math.min(prox - pos[i].l, C * 3); for (var k = i; k < j; k++) pos[k].k = pos[i].l + vao * (k - i) / (j - i); i = j; }
  }

  /* ---------- peão ---------- */
  var atual = 0, de = null, para = null, t0 = 0, dur = 200, alvoI = 0, inicio = true;
  function indice() { var ref = scrollY + innerHeight * .5 - main.offsetTop, i = 0; while (i < pos.length - 1 && pos[i + 1].k <= ref) i++; return i; }
  function poe(x, y, alt, sx) { peao.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; peao.firstChild.lastChild.style.transform = 'translateY(' + (-alt).toFixed(1) + 'px) scale(' + sx.toFixed(3) + ',' + (2 - sx).toFixed(3) + ')'; }
  function marca() { casas.forEach(function (c, i) { c.classList.toggle('passou', i <= atual); if (i <= atual + (largo ? 0 : 1)) c.classList.add('virada'); c.classList.toggle('aqui', i === atual); }); peao.classList.toggle('grande-peao', casas[atual].classList.contains('casona')); }
  function quadro(t) {
    requestAnimationFrame(quadro); if (!pos.length) return;
    alvoI = indice();
    if (para === null && alvoI !== atual) {
      var d = alvoI - atual; if (calmo) { atual = alvoI; marca(); poe(pos[atual].x, pos[atual].y, 0, 1); return; }
      if (Math.abs(d) > 9) { atual = alvoI - Math.sign(d) * 4; marca(); d = alvoI - atual; }
      de = atual; para = atual + Math.sign(d); dur = Math.max(95, 270 - Math.abs(d) * 34); t0 = t;
    }
    if (para !== null) {
      var u = Math.min(1, (t - t0) / dur), a = pos[de], b = pos[para], e = u < .5 ? 2 * u * u : 1 - Math.pow(2 - 2 * u, 2) / 2;
      poe(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, Math.sin(u * Math.PI) * C * .55, 1 - Math.sin(u * Math.PI) * .1);
      if (u >= 1) { atual = para; para = null; pousou = t; marca(); }
    } else { var q = Math.min(1, (t - pousou) / 420), am = calmo ? 0 : Math.exp(-q * 5) * Math.cos(q * 16) * .16 * (1 - q); poe(pos[atual].x, pos[atual].y, 0, 1 + am); }
  }
  var pousou = 0;

  /* ---------- dado ---------- */
  var PONTOS = { 1: [[50, 50]], 2: [[29, 29], [71, 71]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[29, 29], [71, 29], [29, 71], [71, 71]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[30, 25], [70, 25], [30, 50], [70, 50], [30, 75], [70, 75]] };
  function face(n) { $$('.dado').forEach(function (d) { d.innerHTML = '<rect x="5" y="5" width="90" height="90" rx="20"/>' + PONTOS[n].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8.5"/>'; }).join(''); }); }
  face(5);
  var rolando = false, aviso = $('#aviso');
  function rola(ate, ms, fim) {
    if (calmo) { scrollTo({ top: ate, behavior: 'instant' }); return fim(); }
    var s0 = scrollY, t1 = performance.now(), para = false, corta = function () { para = true; }; addEventListener('wheel', corta, { once: true, passive: true }); addEventListener('touchstart', corta, { once: true, passive: true });
    requestAnimationFrame(function f(t) { if (para) return fim(); var u = Math.min(1, (t - t1) / ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; scrollTo({ top: s0 + (ate - s0) * e, behavior: 'instant' }); if (u < 1) requestAnimationFrame(f); else fim(); });
  }
  $$('[data-dado]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (rolando) return; rolando = true; var n = 1 + Math.floor(Math.random() * 6), v = 0; document.body.classList.add('rolando');
      (function gira() {
        if (v++ < (calmo ? 0 : 7)) { face(1 + Math.floor(Math.random() * 6)); return setTimeout(gira, 75); }
        face(n); document.body.classList.remove('rolando');
        var i = Math.min(pos.length - 1, atual + n), base = Math.max(pos[i].k + 2 + main.offsetTop - innerHeight * .5, 0);
        rola(base, 450 + n * 190, function () { rolando = false; var f = $('.verso,p', casas[i]); aviso.textContent = window.yaraT('tirou') + ' ' + n + '. ' + (f ? f.textContent : ''); });
      })();
    });
  });

  /* ---------- peças que giram e se encaixam ---------- */
  var sorte = [1, 2, 3, 0, 2, 1, 3, 1, 2];
  $$('.arte').forEach(function (a, ia) {
    var pecas = $$('.giro', a), rot = pecas.map(function (_, i) { return calmo ? 0 : sorte[(i * 2 + ia * 3) % 9] * 90; }), volta;
    function pinta() { pecas.forEach(function (p, i) { p.style.transform = 'rotate(' + rot[i] + 'deg)'; }); } pinta();
    function encaixa() { pecas.forEach(function (p, i) { setTimeout(function () { rot[i] = Math.ceil(rot[i] / 360) * 360; p.style.transform = 'rotate(' + rot[i] + 'deg)'; }, [4, 1, 3, 5, 7, 0, 2, 6, 8].indexOf(i) * 110); }); }
    pecas.forEach(function (p, i) { p.addEventListener('click', function () { rot[i] += 90; pinta(); clearTimeout(volta); volta = setTimeout(encaixa, 2600); }); });
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); setTimeout(encaixa, 450); } }, { threshold: .6 }).observe(a);
  });

  /* ---------- adesivos soltos ---------- */
  $$('.ad').forEach(function (a) {
    var x = 0, y = 0, sx, sy;
    a.addEventListener('pointerdown', function (e) { sx = e.clientX - x; sy = e.clientY - y; a.setPointerCapture(e.pointerId); a.classList.add('solto'); e.preventDefault(); });
    a.addEventListener('pointermove', function (e) { if (!a.classList.contains('solto')) return; x = e.clientX - sx; y = e.clientY - sy; a.style.translate = x + 'px ' + y + 'px'; });
    ['pointerup', 'pointercancel'].forEach(function (n) { a.addEventListener(n, function () { a.classList.remove('solto'); }); });
  });

  /* no computador sempre há uma resposta aberta no painel */
  $$('.lista summary').forEach(function (s) { s.addEventListener('click', function (e) { if (largo && s.parentNode.open) e.preventDefault(); }); });
  $$('.lista details').forEach(function (d) { d.addEventListener('toggle', function () { if (!largo) mede(); }); });
  if (innerWidth < 1100) $$('.lista details').forEach(function (d) { d.open = false; });

  function estado() { document.body.classList.toggle('no-hero', scrollY < innerHeight * .4); document.body.classList.toggle('no-contato', $('#contato').getBoundingClientRect().top < innerHeight * .35); }
  addEventListener('scroll', estado, { passive: true }); estado();
  function tudo() { mede(); atual = Math.min(atual, pos.length - 1); if (inicio) { atual = indice(); inicio = false; } para = null; marca(); }
  addEventListener('resize', tudo); document.addEventListener('yara:lang', tudo); tudo(); if (document.fonts) document.fonts.ready.then(tudo); addEventListener('load', tudo);
  requestAnimationFrame(quadro);
})();
