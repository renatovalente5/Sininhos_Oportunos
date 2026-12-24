/* Sininhos Oportunos: o cabeçalho que encolhe, o menu, as páginas que mudam sem parar os sininhos, copiar.
   Tudo é um extra: sem JavaScript, o site é HTML normal. */
(function () {
  'use strict';
  var raiz = document.documentElement, parado = window.matchMedia('(prefers-reduced-motion: reduce)'), sinos = false;
  function um(s, d) { return (d || document).querySelector(s); }
  function todos(s, f, d) { Array.prototype.forEach.call((d || document).querySelectorAll(s), f); }

  /* ---- o logótipo encolhe com a página: o --p (0 a 1) só mexe no tamanho dele, a posição é toda do CSS ---- */
  var topo = um('[data-topo]'), curso = 1, ultimo = -1;
  function medir() {
    var cs = getComputedStyle(topo);
    curso = Math.max(1, parseFloat(cs.getPropertyValue('--max')) - parseFloat(cs.getPropertyValue('--min'))); ultimo = -1; descer();
  }
  function descer() {
    var p = Math.round(Math.min(1, Math.max(0, window.scrollY / curso)) * 1000) / 1000;
    if (p !== ultimo) { ultimo = p; topo.style.setProperty('--p', p); }
  }
  medir();
  window.addEventListener('scroll', descer, { passive: true });
  window.addEventListener('resize', medir);

  /* ---- o menu do telemóvel ---- */
  var botao = um('[data-menu-botao]'), menu = um('[data-menu]');
  function abrir(sim) {
    raiz.classList.toggle('menu-aberto', sim);
    botao.setAttribute('aria-expanded', String(sim));
    botao.textContent = sim ? 'Fechar' : 'Menu';
  }
  botao.addEventListener('click', function () { abrir(!raiz.classList.contains('menu-aberto')); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && raiz.classList.contains('menu-aberto')) { abrir(false); botao.focus(); }
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
  document.addEventListener('focusin', function (e) {
    if (raiz.classList.contains('menu-aberto') && !topo.contains(e.target)) abrir(false);
  });
  window.matchMedia('(min-width: 1000px)').addEventListener('change', function () { abrir(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) abrir(false); });

  /* ---- avisos e copiar ---- */
  var aviso = um('[data-aviso]'), relogio;
  function avisar(texto) {
    aviso.textContent = texto; aviso.classList.add('visto');
    clearTimeout(relogio); relogio = setTimeout(function () { aviso.classList.remove('visto'); }, 2400);
  }
  function copiar(b) {
    function falhou() { avisar('Não deu para copiar. Seleciona o texto à mão.'); }
    if (!navigator.clipboard) return falhou();
    navigator.clipboard.writeText(b.getAttribute('data-copiar')).then(function () {
      avisar(b.getAttribute('data-copiado')); if (sinos) window.Sininhos.abanar('donativos');
    }, falhou);
  }

  /* ---- o que cada página tem de seu (corre ao abrir e sempre que se muda de página) ---- */
  var olho = 'IntersectionObserver' in window && !parado.matches && new IntersectionObserver(function (lista) {
    lista.forEach(function (i) { if (i.isIntersecting) { i.target.classList.add('visto'); olho.unobserve(i.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  function preparar() {
    todos('.aparece', function (s) { if (olho) olho.observe(s); else s.classList.add('visto'); });
    if (raiz.classList.contains('sem-sinos')) imagens();
  }

  /* ---- mudar de página sem parar os sininhos: o que foi tocado vai para o lugar dele na página nova ---- */
  var guardadas = {}, vez = 0, guarda;                               // `guarda`: o relógio que grava onde a página ficou
  function nossa(a) { return a && a.origin === location.origin && !a.target && !a.hasAttribute('download') && /(\/|\.html)$/.test(a.pathname); }
  function buscar(caminho) {
    if (!guardadas[caminho]) {
      guardadas[caminho] = fetch(caminho).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
      guardadas[caminho].catch(function () { delete guardadas[caminho]; });
    }
    return guardadas[caminho];
  }
  function trocar(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), novo = doc.querySelector('main');
    todos('noscript', function (n) { n.textContent = n.innerHTML; }, novo);      // continua a ser só texto, como na página que se abre de raiz
    document.title = doc.title; document.body.className = doc.body.className;
    ['link[rel="canonical"]', 'meta[name="description"]'].forEach(function (s) {
      var velho = um(s), n = doc.querySelector(s); if (velho && n) velho.replaceWith(document.importNode(n, true));
    });
    um('main').replaceWith(document.importNode(novo, true));
    todos('a', function (a) {
      var igual = um('a[href="' + a.getAttribute('href') + '"]', doc.querySelector('[data-menu]')), aqui = igual && igual.hasAttribute('aria-current');
      if (aqui) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }, menu);
  }
  function ir(url, nova, altura) {
    var esta = ++vez; clearTimeout(guarda);
    raiz.classList.remove('chegou'); raiz.classList.add('a-mudar');
    Promise.all([buscar(url.pathname), new Promise(function (r) { setTimeout(r, 170); })]).then(function (r) {
      if (esta !== vez) return;
      if (nova) { history.replaceState({ y: window.scrollY }, ''); history.pushState({ y: 0 }, '', url.href); }
      trocar(r[0]); window.scrollTo(0, altura || 0); descer(); preparar();
      raiz.classList.remove('a-mudar'); raiz.classList.add('chegou');
      if (um('[data-fachada-mapa]')) { var m = document.createElement('script'); m.src = '/assets/js/mapa.js'; document.head.appendChild(m); m.onload = function () { m.remove(); }; }
      if (sinos) window.Sininhos.procurar();
      var h1 = um('main h1'); if (h1 && nova) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }).catch(function () { location.href = url.href; });
  }
  if (window.fetch && window.Promise && window.history.pushState) {
    history.scrollRestoration = 'manual';
    if (history.state && history.state.y) window.scrollTo(0, history.state.y);
    window.addEventListener('scroll', function () { clearTimeout(guarda); guarda = setTimeout(function () { history.replaceState({ y: window.scrollY }, ''); }, 160); }, { passive: true });
    document.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (nossa(a)) buscar(a.pathname).catch(function () {}); });
    window.addEventListener('popstate', function (e) { ir(new URL(location.href), false, e.state && e.state.y); });
  }
  // Com o teclado, o sininho que tem o foco abana ao de leve
  document.addEventListener('focusin', function (e) {
    var s = sinos && e.target.closest && e.target.closest('a.sino');
    if (s && s.matches(':focus-visible')) window.Sininhos.abanar(um('[data-sino]', s).getAttribute('data-sino'), .4);
  });
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-copiar]'); if (c) return copiar(c);
    var a = e.target.closest('a[href]'), sino = !e.target.closest('button') && e.target.closest('.sino');
    if (sino && sinos) window.Sininhos.abanar(um('[data-sino]', sino).getAttribute('data-sino'));
    if (!nossa(a) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !window.fetch) return;
    if (a.pathname === location.pathname) { e.preventDefault(); window.scrollTo({ top: 0, behavior: parado.matches ? 'auto' : 'smooth' }); return; }
    e.preventDefault(); ir(new URL(a.href), true);
  });

  /* ---- os sininhos: em 3D quando dá; quando não dá, as imagens deles ---- */
  function imagens() { todos('[data-sino] > noscript', function (n) { n.outerHTML = n.textContent; }); }
  function semSinos() { sinos = false; raiz.classList.remove('com-sinos'); raiz.classList.add('sem-sinos'); imagens(); }
  preparar();
  try {
    if (!window.Sininhos || !window.Sininhos.arrancar({ quieto: parado.matches, perdido: semSinos, pronto: function () { sinos = true; raiz.classList.add('com-sinos'); } })) semSinos();
  } catch (e) { semSinos(); }
})();
