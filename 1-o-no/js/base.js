/* Comportamento comum: idioma, WhatsApp, formulário (Netlify Forms) e dados estruturados. */
(function () {
  var WHATS = '5511972437354';
  var INSTA = 'https://www.instagram.com/yararodriguespsi/';
  var T = window.YARA_TEXTOS, X = window.YARA_EXTRA || {};
  Object.keys(X).forEach(function (l) { Object.assign(T[l], X[l]); });

  var store = { get: function () { try { return localStorage.getItem('yara-lang'); } catch (e) { return null; } },
                set: function (v) { try { localStorage.setItem('yara-lang', v); } catch (e) {} } };
  var lang = 'pt';
  window.yaraT = function (k) { return T[lang][k]; };
  window.yaraLang = function () { return lang; };

  function setLang(l, push) {
    lang = T[l] ? l : 'pt';
    var t = T[lang];
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.querySelectorAll('[data-t]').forEach(function (e) { if (t[e.dataset.t] !== undefined) e.textContent = t[e.dataset.t]; });
    document.querySelectorAll('[data-h]').forEach(function (e) { if (t[e.dataset.h] !== undefined) e.innerHTML = t[e.dataset.h]; });
    document.querySelectorAll('[data-aria]').forEach(function (e) { if (t[e.dataset.aria]) e.setAttribute('aria-label', t[e.dataset.aria]); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    document.querySelectorAll('[data-wa]').forEach(function (a) {
      a.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(t.whatsappMessage); a.target = '_blank'; a.rel = 'noopener noreferrer';
    });
    document.title = t.pageTitle;
    document.querySelector('meta[name="description"]').content = t.pageDescription;
    store.set(lang);
    if (push && location.protocol !== 'file:') history.replaceState(null, '', location.pathname + '?lang=' + lang + location.hash);
    document.dispatchEvent(new CustomEvent('yara:lang', { detail: lang }));
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang, true); }); });
  document.querySelectorAll('[data-insta]').forEach(function (a) { a.href = INSTA; a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  document.querySelectorAll('[data-ano]').forEach(function (e) { e.textContent = new Date().getFullYear(); });

  var form = document.querySelector('form[name="contato"]');
  if (form) {
    var status = form.querySelector('[role="status"]'), btn = form.querySelector('[type="submit"]');
    form.querySelectorAll('[required]').forEach(function (f) {
      f.addEventListener('blur', function () { if (f.value || f.type === 'checkbox') f.toggleAttribute('aria-invalid', !f.checkValidity()); });
      f.addEventListener('input', function () { if (f.checkValidity()) f.removeAttribute('aria-invalid'); });
    });
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var t = T[lang];
      if (location.protocol === 'file:') { status.textContent = t.formFile; return; }
      status.className = 'status'; status.textContent = t.contactSending; btn.disabled = true; form.setAttribute('aria-busy', 'true');
      try {
        var r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() });
        if (!r.ok) throw new Error('envio');
        form.reset(); status.textContent = t.contactThanks; status.className = 'status ok';
        document.dispatchEvent(new CustomEvent('yara:enviado'));
      } catch (e) { status.textContent = t.contactError; status.className = 'status erro'; }
      finally { btn.disabled = false; form.removeAttribute('aria-busy'); }
    });
  }

  var strip = function (h) { var d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim(); };
  var ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'Person', '@id': '#yara', name: 'Yara Rodrigues', jobTitle: 'Psicóloga Clínica', identifier: 'CRP 06/222615', telephone: '+55 11 97243-7354', sameAs: [INSTA] },
    { '@type': 'ProfessionalService', name: 'Yara Rodrigues Psicologia', founder: { '@id': '#yara' }, telephone: '+55 11 97243-7354', openingHours: 'Mo-Fr 09:00-19:00', areaServed: 'BR', availableLanguage: ['Portuguese', 'Spanish', 'English'] },
    { '@type': 'FAQPage', mainEntity: [1,2,3,4,5,6,7,8].map(function (n) { return { '@type': 'Question', name: T.pt['q' + n], acceptedAnswer: { '@type': 'Answer', text: strip(T.pt['a' + n]) } }; }) }
  ] });
  document.head.appendChild(ld);

  window.yaraInit = function () { setLang(new URLSearchParams(location.search).get('lang') || store.get() || 'pt', false); };
})();
