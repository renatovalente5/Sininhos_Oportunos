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

/* ——— assinatura-r-digital 1.3.1: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari via-se a cor da página, e a faixa parecia cortada. O Safari pinta essa zona com a cor do que estiver fixo no
   fundo do ecrã, mas não a lê enquanto a página ressalta no fim: por isso a cor entra mal o rodapé lá chega, numa tira de 12 px, e já está certa quando
   a faixa aparece. Por baixo da faixa vai mais um bocado da mesma cor, que só se vê no ressalto. Noutros programas do iPhone, sem essa zona, a tira só
   entra quando a faixa a tapa. O fundo da página não se muda, porque o Safari usa-o também na faixa da hora. Num rodapé em cartão não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-rodape enquanto o rodapé está no ecrã, e assinatura-rd-vista enquanto está a faixa: com a
   primeira sai a barra de compra, com a segunda desviam-se os botões. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var html = document.documentElement, faixa = document.querySelector('.assinatura-rd'), rodape, cedo, tira, cauda, fechada = false, posta = false, pressa = 0, toques, dedo, onde = 0, quando = 0, impulso = 0, largou = 0, calma;
  if (!faixa || !window.IntersectionObserver) return;
  rodape = faixa.closest('footer') || faixa;
  function diz(quem, classe) { new IntersectionObserver(function (es) { html.classList.toggle(classe, es[es.length - 1].isIntersecting); }).observe(quem); }
  diz(rodape, 'assinatura-rd-rodape'); diz(faixa, 'assinatura-rd-vista');
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return;
  cedo = /iPhone.+Version\/(2[6-9]|[3-9]\d)\./.test(navigator.userAgent); // o Safari com a barra por cima da página: desde o iOS 26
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
  // entra na página e sai dela (display), e não só da vista: o Safari só torna a ler quando uma peça fixa entra ou sai
  function por(c) { tira.style.backgroundColor = c; tira.style.display = c ? 'block' : 'none'; }
  function ver() {
    // a faixa tem de fechar a página, de lado a lado. No Safari a tira entra já com 48 px de rodapé: com menos, via-se por baixo dos cantos redondos
    var f = faixa.getBoundingClientRect(), chao = rodape.getBoundingClientRect().top, c,
      fecha = f.bottom + scrollY >= html.scrollHeight - 1 && f.width >= html.clientWidth - 1,
      quer = fecha && (posta && pressa > 0 || (cedo ? chao - pressa * 120 : f.top) <= innerHeight - (cedo ? 48 : 12) + .5); // depois de entrar, fica enquanto a página descer: há notícias mal medidas, e a cor piscava
    if (fecha === fechada && quer === posta) return;
    c = fecha ? cor() : '';
    cauda.style.color = c; cauda.style.display = c ? 'block' : 'none'; // a cauda está sempre posta: a meio de um impulso, o Safari já não a mostrava a tempo
    if (quer !== posta) {
      html.classList.toggle('assinatura-rd-rodape', quer || chao < innerHeight); // já, e não quando o observador avisar: a barra de compra tem de largar o sítio antes de o Safari ler
      por(quer ? c : '');
    }
    fechada = fecha; posta = quer;
  }
  function peca(nome) { var e = document.createElement('i'); e.className = 'assinatura-rd__' + nome; e.setAttribute('aria-hidden', 'true'); return faixa.appendChild(e); }
  tira = peca('tira'); cauda = peca('cauda'); por(''); cauda.style.display = 'none';
  new IntersectionObserver(ver, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(rodape);
  addEventListener('resize', ver);
  // Enquanto encolhe a barra dele, o Safari só diz por onde vai a página de 100 em 100 ms. Num rodapé curto, com um impulso forte, a primeira notícia já
  // vinha do ressalto, tarde demais para ele ler. Por isso conta-se com a pressa do dedo, em px por ms: se o rodapé lá chega antes da notícia seguinte,
  // a cor entra já. Se afinal a página parar antes, sai. Logo depois de levantar o dedo vale a pressa dele: as primeiras notícias ainda vêm atrasadas
  function corre(v) { pressa = Math.max(0, Math.min(v, 12)); ver(); clearTimeout(calma); calma = setTimeout(function () { pressa = 0; if (!toques) dedo = false; ver(); }, 200); }
  addEventListener('scroll', function () {
    var t = performance.now(), v = (scrollY - onde) / Math.max(16, Math.min(t - quando, 100));
    onde = scrollY; quando = t;
    if (dedo && v) corre(t - largou < 200 ? Math.max(v, impulso) : v); else ver();
  }, { passive: true });
  if (cedo) ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (nome, i) {
    addEventListener(nome, function (e) {
      var a;
      if (i < 1) { toques = []; dedo = true; impulso = 0; }
      if (i < 2) { toques = (toques || []).concat([[e.timeStamp, e.touches[0].screenY]]).slice(-4); return; }
      a = toques; toques = null; largou = performance.now();
      if (i < 3 && a && a[1]) impulso = (a[0][1] - a[a.length - 1][1]) / Math.max(16, e.timeStamp - a[0][0]);
      dedo = impulso > .3; // um toque num link não é impulso: o salto que se segue é da própria página
      if (dedo) corre(impulso);
    }, { passive: true });
  });
  // acabou de sair o que estava fixo por cima (a barra de compra, o aviso dos cookies): a tira torna a entrar, para o Safari a ler
  addEventListener('transitionend', function (e) {
    if (posta && e.target.nodeType === 1 && getComputedStyle(e.target).position === 'fixed') { por(''); tira.getBoundingClientRect(); por(cor()); }
  });
})();
/* ——— fim da assinatura-r-digital ——— */
