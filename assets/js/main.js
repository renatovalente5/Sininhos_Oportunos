/* =============================================================
   SININHOS OPORTUNOS — main.js
   Sem dependências. Menu mobile, revelar ao scroll, copiar dados,
   formulário de contacto (mailto) e ano do rodapé.
   ============================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     Menu mobile (gaveta)
     --------------------------------------------------------- */
  var drawer = document.querySelector('[data-drawer]');
  var backdrop = document.querySelector('[data-drawer-backdrop]');
  var openBtn = document.querySelector('[data-drawer-open]');
  var closeEls = document.querySelectorAll('[data-drawer-close]');
  var lastFocused = null;

  function openDrawer() {
    if (!drawer) return;
    lastFocused = document.activeElement;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    drawer.removeAttribute('inert');
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    var first = drawer.querySelector('a, button');
    if (first) first.focus();
  }

  function closeDrawer() {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.setAttribute('inert', '');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  if (drawer) {
    drawer.setAttribute('inert', '');
    openBtn.addEventListener('click', openDrawer);
    Array.prototype.forEach.call(closeEls, function (el) {
      el.addEventListener('click', closeDrawer);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDrawer();
    });
    // Fecha a gaveta se o ecrã passar a desktop
    var mq = window.matchMedia('(min-width: 901px)');
    mq.addEventListener('change', function (e) {
      if (e.matches) closeDrawer();
    });
  }

  /* ---------------------------------------------------------
     Sombra do cabeçalho ao dar scroll
     --------------------------------------------------------- */
  var header = document.querySelector('[data-header]');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------------------------------------------------
     Revelar ao scroll (substitui a biblioteca AOS)
     --------------------------------------------------------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!revealEls.length) {
    /* nada a fazer */
  } else if (reduced || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(revealEls, function (el) {
      el.classList.add('is-visible');
    });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = parseInt(el.getAttribute('data-reveal-delay') || '0', 10);
        setTimeout(function () { el.classList.add('is-visible'); }, delay);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------
     Aviso temporário (toast)
     --------------------------------------------------------- */
  var toast = document.querySelector('[data-toast]');
  var toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3000);
  }

  /* ---------------------------------------------------------
     Copiar IBAN / número MB WAY
     --------------------------------------------------------- */
  // Alternativa para quando a clipboard API não existe ou recusa
  function copyTextLegacy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('execCommand recusou'));
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      // A API pode rejeitar (permissões, Safari, falta de gesto): tenta a alternativa antes de desistir.
      return navigator.clipboard.writeText(text).catch(function () {
        return copyTextLegacy(text);
      });
    }
    return copyTextLegacy(text);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-copy');
      var label = btn.getAttribute('data-copy-label') || 'Copiado!';
      copyText(value).then(
        function () { showToast(label); },
        function () { showToast('Não foi possível copiar. Copia manualmente: ' + value); }
      );
    });
  });

  /* ---------------------------------------------------------
     Formulário de contacto → abre o cliente de email
     --------------------------------------------------------- */
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    var success = document.querySelector('[data-contact-success]');
    var resetBtn = document.querySelector('[data-contact-reset]');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      var destino = form.getAttribute('data-email');
      var assunto = data.get('assunto');
      var corpo =
        'Nome: ' + data.get('nome') + '\n' +
        'Email: ' + data.get('email') + '\n\n' +
        'Mensagem:\n' + data.get('mensagem');

      window.location.href =
        'mailto:' + destino +
        '?subject=' + encodeURIComponent(assunto) +
        '&body=' + encodeURIComponent(corpo);

      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.setAttribute('tabindex', '-1');
        success.focus();
      }
      form.reset();
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (success) success.hidden = true;
        form.hidden = false;
        var first = form.querySelector('input');
        if (first) first.focus();
      });
    }
  }

  /* ---------------------------------------------------------
     Ano no rodapé
     --------------------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
