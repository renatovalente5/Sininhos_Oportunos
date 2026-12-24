/* Sininhos Oportunos: o cabeçalho que encolhe, o menu, os sininhos que tocam, as secções que aparecem, copiar. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var parado = window.matchMedia('(prefers-reduced-motion: reduce)');

  // O logótipo encolhe com a página: o --p (0 a 1) só mexe no tamanho dele, a posição é toda do CSS.
  var topo = document.querySelector('[data-topo]');
  var curso = 1, ultimo = -1;
  function medir() {
    var cs = getComputedStyle(topo);
    curso = Math.max(1, parseFloat(cs.getPropertyValue('--max')) - parseFloat(cs.getPropertyValue('--min')));
    ultimo = -1; descer();
  }
  function descer() {
    var p = Math.round(Math.min(1, Math.max(0, window.scrollY / curso)) * 1000) / 1000;
    if (p !== ultimo) { ultimo = p; topo.style.setProperty('--p', p); }
  }
  medir();
  window.addEventListener('scroll', descer, { passive: true });
  window.addEventListener('resize', medir);

  // O menu do telemóvel
  var botao = document.querySelector('[data-menu-botao]');
  var menu = document.querySelector('[data-menu]');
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

  // Os sininhos balançam ao abrir a página e quando o rato ou o teclado lhes chega. O que tem um botão lá
  // dentro só balança ao abrir, para o botão não fugir; e nenhum recomeça logo a seguir a parar.
  Array.prototype.forEach.call(document.querySelectorAll('[data-sino]'), function (s) {
    var fim = 0;
    function balancar(como) {
      if (parado.matches || s.classList.contains('chega') || s.classList.contains('toca')) return;
      s.classList.add(como);
    }
    function tocar() { if (Date.now() - fim > 600 && !s.querySelector('button')) balancar('toca'); }
    s.addEventListener('pointerenter', tocar);
    s.addEventListener('focus', tocar);
    s.addEventListener('animationend', function (e) {
      if (e.target === s) { s.classList.remove('chega', 'toca'); fim = Date.now(); }
    });
    balancar('chega');
  });

  // As secções aparecem ao descer
  var secoes = document.querySelectorAll('.aparece');
  if (!('IntersectionObserver' in window) || parado.matches) {
    Array.prototype.forEach.call(secoes, function (s) { s.classList.add('visto'); });
  } else {
    var olho = new IntersectionObserver(function (lista) {
      lista.forEach(function (i) { if (i.isIntersecting) { i.target.classList.add('visto'); olho.unobserve(i.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    Array.prototype.forEach.call(secoes, function (s) { olho.observe(s); });
  }

  // Copiar o número do MB WAY e o IBAN
  var aviso = document.querySelector('[data-aviso]'), relogio;
  function avisar(texto) {
    aviso.textContent = texto; aviso.classList.add('visto');
    clearTimeout(relogio); relogio = setTimeout(function () { aviso.classList.remove('visto'); }, 2400);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-copiar]'), function (b) {
    b.addEventListener('click', function () {
      var valor = b.getAttribute('data-copiar');
      var falhou = function () { avisar('Não deu para copiar. Seleciona o texto à mão.'); };
      if (!navigator.clipboard) return falhou();
      navigator.clipboard.writeText(valor).then(function () { avisar(b.getAttribute('data-copiado')); }, falhou);
    });
  });
})();
