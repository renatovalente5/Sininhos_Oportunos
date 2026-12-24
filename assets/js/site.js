/* Sininhos Oportunos: o cabeçalho que encolhe, o menu do telemóvel, copiar e as secções que aparecem.
   Tudo é um extra: sem JavaScript, o site é HTML normal. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  function um(s) { return document.querySelector(s); }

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
  document.addEventListener('focusin', function (e) {
    if (raiz.classList.contains('menu-aberto') && !topo.contains(e.target)) abrir(false);
  });
  window.matchMedia('(min-width: 62.5em)').addEventListener('change', function () { abrir(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) abrir(false); });

  /* ---- copiar o número e o IBAN: o próprio botão passa a «Copiado»; o aviso em baixo só se vê se não der ---- */
  var aviso = um('[data-aviso]'), relogio;
  function falhou() {
    aviso.textContent = 'Não deu para copiar. Seleciona o texto à mão.'; aviso.classList.add('visto');
    clearTimeout(relogio); relogio = setTimeout(function () { aviso.classList.remove('visto'); }, 4000);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copiar]'); if (!b) return;
    if (!navigator.clipboard) return falhou();
    navigator.clipboard.writeText(b.getAttribute('data-copiar')).then(function () {
      var t = b.querySelector('[data-copiar-texto]');
      aviso.classList.remove('visto'); aviso.textContent = b.getAttribute('data-copiado');          // só para quem ouve o ecrã
      t.textContent = 'Copiado'; clearTimeout(b.volta); b.volta = setTimeout(function () { t.textContent = 'Copiar'; }, 2400);
    }, falhou);
  });

  /* ---- as secções aparecem ao descer ---- */
  var secoes = document.querySelectorAll('.aparece'), parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var olho = 'IntersectionObserver' in window && !parado && new IntersectionObserver(function (lista) {
    lista.forEach(function (i) { if (i.isIntersecting) { i.target.classList.add('visto'); olho.unobserve(i.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  Array.prototype.forEach.call(secoes, function (s) { if (olho) olho.observe(s); else s.classList.add('visto'); });
})();
