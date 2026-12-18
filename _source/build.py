#!/usr/bin/env python3
"""
Gerador de páginas — Sininhos Oportunos.

O site publicado é HTML estático puro: o GitHub Pages serve os ficheiros tal como
estão, sem qualquer build. Este script existe apenas para que o cabeçalho, o menu
e o rodapé vivam num sítio só. Corre-o depois de mexeres em `_source/pages/*.html`
ou nas partes partilhadas aqui em baixo:

    python3 _source/build.py

Sem dependências. Só a biblioteca padrão.
"""

import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PAGINAS_DIR = RAIZ / '_source' / 'pages'
SITE = 'https://sininhosoportunos.pt'

EMAIL = 'geral@sininhosoportunos.pt'
TELEFONE = '935 913 401'
TELEFONE_E164 = '+351935913401'
# Custo da chamada (DL 59/2021, art. 3.º): vai junto de CADA número que se vê, e de cada
# botão de ligar. Nas páginas (_source/pages/*.html) está escrito ao lado do número.
NOTA_CHAMADA = 'Chamada para a rede móvel nacional'
MORADA = 'Rua da Buciqueira 179B, 3700-447 Arrifana, Santa Maria da Feira, Aveiro'
FACEBOOK = 'https://www.facebook.com/sininhosoportunos'
INSTAGRAM = 'https://www.instagram.com/sininhosoportunos'
MISSAO = ('A associação tem como fim o apoio a famílias carenciadas, focado em crianças '
          'em ambientes monoparentais e pessoas em idade de reforma, promovendo, '
          'gratuitamente, ações sociais e culturais, desenvolvendo-se o lazer, '
          'estimulando a criatividade e a qualidade de vida.')

# slug -> (caminho de saída, entrada de menu ativa)
PAGINAS = {
    'index':      {'saida': 'index.html',            'url': '/',            'nav': 'inicio'},
    'loja':       {'saida': 'loja/index.html',       'url': '/loja/',       'nav': 'loja'},
    'doar-bens':  {'saida': 'doar-bens/index.html',  'url': '/doar-bens/',  'nav': 'doar'},
    'donativos':  {'saida': 'donativos/index.html',  'url': '/donativos/',  'nav': 'donativos'},
    'sobre':      {'saida': 'sobre/index.html',      'url': '/sobre/',      'nav': 'sobre'},
    'contactos':  {'saida': 'contactos/index.html',  'url': '/contactos/',  'nav': 'contactos'},
    'privacidade': {'saida': 'legal/privacidade.html', 'url': '/legal/privacidade.html', 'nav': None},
    '404':        {'saida': '404.html',              'url': '/404.html',    'nav': None, 'noindex': True},
}

LINKS_MENU = [
    ('inicio',    '/',            'Início',         'Início'),
    ('loja',      '/loja/',       'Loja',           'Loja Solidária'),
    ('doar',      '/doar-bens/',  'Doar',           'Doar Bens'),
    ('sobre',     '/sobre/',      'Sobre',          'Sobre Nós'),
    ('contactos', '/contactos/',  'Contactos',      'Contactos'),
]


def icone(nome, extra=''):
    return f'<svg aria-hidden="true"{extra}><use href="/assets/img/icons.svg#ico-{nome}"></use></svg>'


def cabeca(meta):
    """<head> completo da página."""
    url = SITE + meta['url']
    canonical = f'\n  <link rel="canonical" href="{url}" />'
    noindex = '\n  <meta name="robots" content="noindex" />' if meta.get('noindex') else ''
    jsonld = f'\n\n  <script type="application/ld+json">\n{meta["jsonld"].rstrip()}\n  </script>' if meta.get('jsonld') else ''
    return f'''<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{meta['titulo']}</title>
  <meta name="description" content="{meta['descricao']}" />
  <meta name="theme-color" content="#2e7d32" />{canonical}{noindex}
  <link rel="icon" type="image/png" href="/assets/img/favicon.png" />
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Sininhos Oportunos" />
  <meta property="og:locale" content="pt_PT" />
  <meta property="og:url" content="{url}" />
  <meta property="og:title" content="{meta['titulo']}" />
  <meta property="og:description" content="{meta['descricao']}" />
  <meta property="og:image" content="{SITE}/assets/img/og.jpg" />
  <meta name="twitter:card" content="summary_large_image" />

  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter-var.woff2" crossorigin />
  <link rel="stylesheet" href="/assets/css/fonts.css" />
  <link rel="stylesheet" href="/assets/css/base.css" />
  <link rel="stylesheet" href="/assets/css/styles.css" />
  <script src="/assets/js/main.js" defer></script>{jsonld}
</head>'''


def cabecalho(ativo):
    links = []
    for chave, href, curto, _ in LINKS_MENU:
        atual = ' aria-current="page"' if chave == ativo else ''
        links.append(f'        <a class="nav__link" href="{href}"{atual}>{curto}</a>')
    menu = '\n'.join(links)

    links_gaveta = []
    for chave, href, _, longo in LINKS_MENU:
        atual = ' aria-current="page"' if chave == ativo else ''
        links_gaveta.append(f'      <a class="drawer__link" href="{href}"{atual}>{longo}</a>')
    gaveta = '\n'.join(links_gaveta)

    cta_atual = ' aria-current="page"' if ativo == 'donativos' else ''

    return f'''  <a class="skip-link" href="#conteudo">Saltar para o conteúdo</a>

  <!-- ================= CABEÇALHO ================= -->
  <header class="site-header" data-header>
    <div class="container nav">
      <a class="nav__brand" href="/" aria-label="Sininhos Oportunos — página inicial">
        <img class="nav__logo" src="/assets/img/logo.webp"
             srcset="/assets/img/logo.webp 572w, /assets/img/logo@2x.webp 1144w" sizes="148px"
             alt="Sininhos Oportunos" width="572" height="216" />
      </a>

      <nav class="nav__menu" aria-label="Navegação principal">
{menu}
        <a class="btn btn--amber nav__cta" href="/donativos/"{cta_atual}>Fazer Donativo</a>
      </nav>

      <button class="nav__toggle" type="button" data-drawer-open aria-expanded="false"
              aria-controls="menu-mobile" aria-label="Abrir menu">
        {icone('menu')}
      </button>
    </div>
  </header>

  <!-- ================= MENU MOBILE ================= -->
  <div class="drawer-backdrop" data-drawer-backdrop data-drawer-close></div>
  <aside class="drawer" id="menu-mobile" data-drawer aria-label="Menu">
    <div class="drawer__head">
      <img class="drawer__logo" src="/assets/img/logo.webp" alt="Sininhos Oportunos" width="572" height="216" />
      <button class="drawer__close" type="button" data-drawer-close aria-label="Fechar menu">
        {icone('close')}
      </button>
    </div>
    <nav class="drawer__nav" aria-label="Navegação">
{gaveta}
    </nav>
    <div class="drawer__foot">
      <a class="btn btn--amber btn--block" href="/donativos/"{cta_atual}>Fazer Donativo</a>
      <div class="drawer__socials">
        <a href="{FACEBOOK}" target="_blank" rel="noopener" aria-label="Facebook">{icone('facebook')}</a>
        <a href="{INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram">{icone('instagram')}</a>
      </div>
    </div>
  </aside>'''


def rodape():
    return f'''  <!-- ================= RODAPÉ ================= -->
  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="footer-brand__logo" href="/" aria-label="Sininhos Oportunos — página inicial">
          <img src="/assets/img/logo-branco.webp"
               srcset="/assets/img/logo-branco.webp 572w, /assets/img/logo-branco@2x.webp 1144w" sizes="185px"
               alt="Sininhos Oportunos" width="572" height="216" />
        </a>
        <p>{MISSAO}</p>
      </div>

      <div>
        <h4>Navegação</h4>
        <nav class="footer-nav" aria-label="Navegação do rodapé">
          <a href="/">Início</a>
          <a href="/loja/">Loja Solidária</a>
          <a href="/doar-bens/">Doar Bens</a>
          <a href="/sobre/">Sobre Nós</a>
          <a href="/contactos/">Contactos</a>
          <a href="/donativos/">Fazer Donativo</a>
        </nav>
      </div>

      <div>
        <h4>Contactos</h4>
        <div class="footer-contact">
          {icone('mail')}
          <a href="mailto:{EMAIL}">{EMAIL}</a>
        </div>
        <div class="footer-contact">
          {icone('phone')}
          <span class="footer-contact__tel">
            <a href="tel:{TELEFONE_E164}">{TELEFONE}</a>
            <small class="nota-chamada">{NOTA_CHAMADA}</small>
          </span>
        </div>
        <div class="footer-contact">
          {icone('location')}
          <span>{MORADA}</span>
        </div>
        <div class="footer-socials">
          <h4>Segue-nos</h4>
          <div>
            <a href="{FACEBOOK}" target="_blank" rel="noopener" aria-label="Facebook">{icone('facebook')}</a>
            <a href="{INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram">{icone('instagram')}</a>
          </div>
        </div>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="container">
        <span>&copy; <span data-year>2026</span> Sininhos Oportunos. Todos os direitos reservados.</span>
        <a href="/legal/privacidade.html">Política de Privacidade</a>
      </div>
    </div>
  </footer>

  <div class="toast" role="status" aria-live="polite" data-toast></div>
</body>
</html>'''


def ler_pagina(slug):
    """Lê `_source/pages/<slug>.html`: bloco de metadados + corpo."""
    texto = (PAGINAS_DIR / f'{slug}.html').read_text(encoding='utf-8')
    bloco, corpo = texto.split('-->', 1)
    meta = {}
    for chave, valor in re.findall(r'^\s*(\w+):\s*(.*)$', bloco.replace('<!--', ''), re.M):
        meta[chave] = valor.strip()
    jsonld = re.search(r'<jsonld>(.*?)</jsonld>', corpo, re.S)
    if jsonld:
        meta['jsonld'] = jsonld.group(1)
        corpo = corpo.replace(jsonld.group(0), '')
    return meta, corpo.strip()


def main():
    escritas = []
    for slug, info in PAGINAS.items():
        meta, corpo = ler_pagina(slug)
        meta.update(info)
        html = '\n'.join([
            cabeca(meta),
            '<body>',
            cabecalho(info['nav']),
            '',
            '  <main id="conteudo">',
            corpo,
            '  </main>',
            '',
            rodape(),
            '',
        ])
        destino = RAIZ / info['saida']
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(html, encoding='utf-8')
        escritas.append(info['saida'])

    print('Páginas geradas:')
    for f in escritas:
        print(f'  {f}')


if __name__ == '__main__':
    sys.exit(main())
