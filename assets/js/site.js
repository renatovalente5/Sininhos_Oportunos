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

/* ——— assinatura-r-digital 1.2.0: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari via-se a cor da página, e a faixa parecia cortada. O Safari pinta essa zona com a cor do que estiver fixo no
   fundo do ecrã: quando a faixa lá chega, aparece dentro dela uma tira de 8 px da mesma cor, por baixo das letras, que não se nota, e a faixa segue
   até ao fim. O fundo da página não se muda, porque o Safari usa-o também na faixa da hora. Num rodapé em cartão, com margem aos lados, não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-vista enquanto a faixa está no ecrã: o que o site tiver preso ao fundo (WhatsApp, voltar ao
   topo) desvia-se dela com uma regra na folha dele. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var faixa = document.querySelector('.assinatura-rd'), tira, espera = false;
  if (!faixa || !window.IntersectionObserver) return;
  new IntersectionObserver(function (es) { document.documentElement.classList.toggle('assinatura-rd-vista', es[es.length - 1].isIntersecting); }).observe(faixa);
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return;
  // a cor da faixa tal como se vê: o véu dela por cima do que tiver atrás
  function cor() {
    var soma = [0, 0, 0], falta = 1, e, c, n, k, i;
    for (e = faixa; falta > .001; e = e && e.parentElement) {
      c = e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)';
      n = (c.match(/[\d.]+(?:e-?\d+)?/g) || []).map(Number); k = /^rgb/.test(c) ? 1 : /^color\(srgb /.test(c) ? 255 : 0;
      if (!k || n.length < 3) return '';
      if (n.length < 4) n[3] = 1;
      for (i = 0; i < 3; i++) soma[i] += n[i] * k * n[3] * falta;
      falta *= 1 - n[3];
    }
    return 'rgb(' + soma.map(Math.round).join(', ') + ')';
  }
  // o que está fixo no ecrã e a esbater-se: a barrinha das propostas, o aviso dos cookies, o botão do WhatsApp
  function aSair() {
    return (document.getAnimations ? document.getAnimations() : []).filter(function (a) {
      return a.transitionProperty && a.playState === 'running' && a.effect && a.effect.target && getComputedStyle(a.effect.target).position === 'fixed';
    });
  }
  function entrar() {
    var saem = aSair();
    if (!saem.length) { espera = false; ver(true); return; }
    Promise.all(saem.map(function (a) { return a.finished.catch(function () {}); })).then(function () { requestAnimationFrame(entrar); });
  }
  function ver(agora) {
    // a faixa cobre a tira e fecha a página. Não se pergunta se ela chega ao fundo do ecrã: no regresso do ressalto ainda não chegou, e a cor piscava
    var f = faixa.getBoundingClientRect(), t = tira.getBoundingClientRect(),
      quer = f.top <= t.top + .5 && f.bottom + scrollY >= document.documentElement.scrollHeight - 1 && f.width >= t.width - 1;
    if (quer === (tira.style.visibility === 'visible')) return;
    // para entrar, espera dois desenhos do ecrã e que saia o que se está a esbater: com a sombra dele por cima, o Safari ficava na cor da página e não relia
    if (quer && agora !== true) { if (!espera) { espera = true; requestAnimationFrame(function () { requestAnimationFrame(entrar); }); } return; }
    if (quer) tira.style.backgroundColor = cor();
    tira.style.visibility = quer ? 'visible' : '';
  }
  tira = document.createElement('i'); tira.className = 'assinatura-rd__tira'; tira.setAttribute('aria-hidden', 'true'); faixa.appendChild(tira);
  new IntersectionObserver(ver, { threshold: [0, .2, .4, .6, .8, 1] }).observe(faixa);
  addEventListener('scroll', ver, { passive: true }); addEventListener('resize', ver);
})();
/* ——— fim da assinatura-r-digital ——— */
