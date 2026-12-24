#!/usr/bin/env python3
"""
Gerador de páginas — Sininhos Oportunos (desenho de dezembro de 2026: os sininhos no varão).

O site publicado é HTML estático: este script corre À MÃO, no computador, depois de mexer em
`_source/pages/*.html` ou nas partes comuns aqui em baixo, e grava os HTML na raiz do projeto.

    python3 _source/build.py

Sem dependências. Nas páginas, o que está entre {{ }} é trocado pelas peças de PECAS (em baixo).
"""

import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PAGINAS_DIR = RAIZ / '_source' / 'pages'
SITE = 'https://sininhosoportunos.pt'

EMAIL = 'geral@sininhosoportunos.pt'
TELEFONE = '935 913 401'
TELEFONE_E164 = '+351935913401'
# Custo da chamada (DL 59/2021, art. 3.º): vai por baixo de CADA número que se vê.
NOTA_CHAMADA = 'Chamada para rede móvel nacional'
IBAN = 'PT50 0045 3161 4041 2847 9511 7'
RUA = 'Rua da Buciqueira 179B'
LOCALIDADE = '3700-447 Arrifana, Santa Maria da Feira'
FACEBOOK = 'https://www.facebook.com/sininhosoportunos'
INSTAGRAM = 'https://www.instagram.com/sininhosoportunos'
COMO_CHEGAR = 'https://www.google.com/maps/search/?api=1&amp;query=40.908562%2C-8.498339'
MAPA_SRC = 'https://www.google.com/maps?q=40.908562,-8.498339&amp;hl=pt-PT&amp;z=16&amp;output=embed'
MAPA_TEXTO = ('O mapa é da Google e só é carregado depois de tocares no botão. Nessa altura, a Google '
              'recebe o teu endereço IP e pode gravar cookies.')

PAGINAS = {
    'index':          {'saida': 'index.html',                'url': '/',                'nav': None},
    'loja':           {'saida': 'loja/index.html',           'url': '/loja/',           'nav': 'loja'},
    'doar-bens':      {'saida': 'doar-bens/index.html',      'url': '/doar-bens/',      'nav': 'doar'},
    'aulas-de-artes': {'saida': 'aulas-de-artes/index.html', 'url': '/aulas-de-artes/', 'nav': 'aulas'},
    'donativos':      {'saida': 'donativos/index.html',      'url': '/donativos/',      'nav': 'donativos'},
    'sobre':          {'saida': 'sobre/index.html',          'url': '/sobre/',          'nav': 'sobre'},
    'contactos':      {'saida': 'contactos/index.html',      'url': '/contactos/',      'nav': 'contactos'},
    'privacidade':    {'saida': 'legal/privacidade.html',    'url': '/legal/privacidade.html', 'nav': None},
    '404':            {'saida': '404.html',                  'url': '/404.html',        'nav': None, 'noindex': True},
}

MENU = [
    ('loja',      '/loja/',           'Loja'),
    ('doar',      '/doar-bens/',      'Doar bens'),
    ('aulas',     '/aulas-de-artes/', 'Aulas de artes'),
    ('sobre',     '/sobre/',          'Associação'),
    ('contactos', '/contactos/',      'Contactos'),
    ('donativos', '/donativos/',      'Donativos'),
]

ICONES = {
    'telefone': '<path d="M6.6 3.5h2.6l1.5 4.2-2 1.5a12 12 0 0 0 6.1 6.1l1.5-2 4.2 1.5v2.6a2 2 0 0 1-2.2 2A16.6 16.6 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z"/>',
    'email': '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/>',
    'instagram': '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.9"/><circle cx="16.9" cy="7.1" r=".6" fill="currentColor"/>',
    'facebook': '<path d="M13.5 21v-7.5h2.7l.5-3.2h-3.2V8.4c0-1 .5-1.7 1.8-1.7h1.5V3.9c-.6-.1-1.4-.2-2.2-.2-2.4 0-3.9 1.4-3.9 4v2.6H8v3.2h2.7V21"/>',
    'pino': '<path d="M12 21s7-6.1 7-11.3A7 7 0 0 0 5 9.7C5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.7" r="2.5"/>',
    'sim': '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    'nao': '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
}


def icone(nome):
    return ('<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONES[nome]}</svg>')


# O contorno do sino foi medido no logótipo da associação (o símbolo, sem a fada) e desenhado simétrico.
SINO = ('<svg class="sino__forma" viewBox="0 0 600 600" aria-hidden="true">'
        '<circle class="sino__badalo" cx="300" cy="532" r="60"/>'
        '<circle class="sino__argola" cx="300" cy="74" r="50"/>'
        '<path class="sino__corpo" d="M300 86c78 0 142 26 172 82 22 41 28 90 39 144 13 66 26 108 49 146 11 18 21 31 28 40 '
        '6 8 4 16-6 20-83 28-182 40-282 40s-199-12-282-40c-10-4-12-12-6-20 7-9 17-22 28-40 23-38 36-80 49-146 '
        '11-54 17-103 39-144 30-56 94-82 172-82Z"/></svg>')


def sino(cor, nome, dentro, href=None, classe=''):
    """Um sininho pendurado no varão. `nome` liga o da página inicial ao da página (a passagem de uma à outra)."""
    etiqueta, fecho = (f'a href="{href}"', 'a') if href else ('div', 'div')
    return (f'<{etiqueta} class="sino sino--{cor} {classe}" data-sino style="--nome: sino-{nome}">'
            f'<span class="sino__fio"></span><span class="sino__peca">{SINO}'
            f'<span class="sino__texto">{dentro}</span></span></{fecho}>')


def copiar(valor, o_que, feito):
    return (f'<button type="button" class="copiar" data-copiar="{valor}" data-copiado="{feito}">Copiar'
            f'<span class="so-leitor"> {o_que}</span></button>')


def telefone_bloco(com_icone=False):
    ic = icone('telefone') if com_icone else ''
    return (f'<span class="telefone"><a href="tel:{TELEFONE_E164}">{ic}{TELEFONE}</a>'
            f'<small>{NOTA_CHAMADA}</small></span>')


def mapa():
    # A fachada do legal-comum 1.1.8 (fachadaMapa, comCss e comJs a false); o JS dela é o assets/js/mapa.js.
    return f'''<div class="mapa" data-fachada-mapa data-src="{MAPA_SRC}" data-chave="mapa-autorizado" data-titulo="Mapa: {RUA}, Arrifana" data-classe="mapa" data-texto="{MAPA_TEXTO}" data-texto-botao="Ver o mapa" data-estado="por-carregar">
          <div class="mapa__moldura" data-fachada-moldura>
            <p class="mapa__texto">{MAPA_TEXTO}</p>
            <button type="button" class="mapa__carregar" data-fachada-carregar>Ver o mapa</button>
          </div>
          <button type="button" class="mapa__retirar" data-fachada-retirar hidden>Deixar de carregar o mapa</button>
        </div>'''


def foto(nome, alt, sizes, classe='', prioridade=False):
    carga = 'fetchpriority="high"' if prioridade else 'loading="lazy"'
    return (f'<img class="foto {classe}" src="/assets/img/{nome}-576.webp" '
            f'srcset="/assets/img/{nome}-576.webp 576w, /assets/img/{nome}-1152.webp 1152w" sizes="{sizes}" '
            f'width="1152" height="1440" alt="{alt}" {carga} decoding="async" />')


HORARIO = '''<dl class="horario">
            <div><dt>Segunda a sexta</dt><dd>10h – 18h</dd></div>
            <div><dt>Sábado</dt><dd>10h – 13h</dd></div>
          </dl>'''

def onde(horario=True, telefone=True, chegar=True):
    """«Onde estamos», sem o que a página já disse mais acima."""
    linhas = [f'<p>{RUA}<br />{LOCALIDADE}</p>']
    if chegar:
        linhas.append(f'<p><a class="ligacao" href="{COMO_CHEGAR}" target="_blank" rel="noopener">Como chegar</a></p>')
    if horario:
        linhas.append(HORARIO)
    if telefone:
        linhas.append(f'<p>{telefone_bloco()}</p>')
    corpo = '\n          '.join(linhas)
    return f'''<section class="onde contentor aparece" aria-labelledby="onde">
        {mapa()}
        <div class="onde__texto">
          <h2 id="onde">Onde estamos</h2>
          {corpo}
        </div>
      </section>'''

PECAS = {
    'SINOS': '\n          '.join([
        sino('verde', 'loja', '<strong>Loja</strong><span>Segunda a sexta 10h–18h<br />Sábado 10h–13h</span>', '/loja/'),
        sino('folha', 'doar', '<strong>Doar bens</strong><span>Entregas na loja<br />ou vamos buscar</span>', '/doar-bens/'),
        sino('ocre', 'aulas', '<strong>Aulas de&nbsp;artes</strong><span>Gratuitas<br />Sábados 10h–12h</span>', '/aulas-de-artes/'),
        sino('escuro', 'donativos', '<strong>Donativos</strong><span>MB WAY<br />ou transferência</span>', '/donativos/'),
    ]),
    'SINO_LOJA': sino('verde', 'loja', '<span>Segunda a sexta</span><strong>10h – 18h</strong><span>Sábado</span><strong>10h – 13h</strong>', classe='sino--grande'),
    'SINO_DOAR': sino('folha', 'doar', '<span>Não podes entregar?</span><strong>Nós vamos buscar</strong>', classe='sino--grande'),
    'SINO_AULAS': sino('ocre', 'aulas', '<span>Sábados</span><strong>10h – 12h</strong><span>A partir dos 10 anos</span>', classe='sino--grande'),
    'SINO_DONATIVOS': sino('escuro', 'donativos', f'<span>MB WAY</span><strong>{TELEFONE}</strong><small>{NOTA_CHAMADA}</small>' + copiar('935913401', 'o número', 'Número copiado'), classe='sino--grande'),
    'SINO_404': sino('folha', 'erro', '<strong>404</strong>', classe='sino--grande'),
    'ONDE': onde(),
    'ONDE_LOJA': onde(horario=False, chegar=False),
    'ONDE_DOAR': onde(telefone=False),
    'ONDE_AULAS': onde(horario=False, telefone=False),
    'MAPA': mapa(),
    'TELEFONE': telefone_bloco(),
    'IBAN': IBAN,
    'COPIAR_IBAN': copiar(IBAN.replace(' ', ''), 'o IBAN', 'IBAN copiado'),
    'EMAIL': EMAIL,
    'RUA': RUA,
    'LOCALIDADE': LOCALIDADE,
    'COMO_CHEGAR': COMO_CHEGAR,
    'FACEBOOK': FACEBOOK,
    'INSTAGRAM': INSTAGRAM,
    'IC_SIM': icone('sim'),
    'IC_NAO': icone('nao'),
    'FOTO_FOLHAS': foto('folhas-pintadas', 'Folhas pintadas e carimbadas no papel, com uma paleta de tintas', '(min-width: 900px) 460px, 62vw'),
    'FOTO_MAOS': foto('maos-a-pintar', 'Mãos de crianças a pintar folhas de outono', '(min-width: 900px) 300px, 45vw'),
    'FOTO_FOLHAS_G': foto('folhas-pintadas', 'Folhas pintadas e carimbadas no papel, com uma paleta de tintas', '(min-width: 900px) 290px, 72vw'),
    'FOTO_MAOS_G': foto('maos-a-pintar', 'Mãos de crianças a pintar folhas de outono', '(min-width: 900px) 290px, 72vw'),
    'FOTO_ABOBORA_G': foto('abobora', 'Abóbora de Halloween a ser pintada com um rolo', '(min-width: 900px) 290px, 72vw'),
    'FOTO_PANO_G': foto('folhas-no-pano', 'Folhas, flores e conchas em cima de um pano, ao lado das tintas', '(min-width: 900px) 290px, 72vw'),
}

MORADA_LD = {'@type': 'PostalAddress', 'streetAddress': RUA, 'addressLocality': 'Arrifana', 'addressRegion': 'Aveiro',
             'postalCode': '3700-447', 'addressCountry': 'PT'}
JSONLD = {
    'index': {
        '@context': 'https://schema.org', '@type': 'NGO', 'name': 'Sininhos Oportunos',
        'alternateName': 'Associação Sininhos Oportunos', 'url': SITE + '/', 'logo': SITE + '/assets/img/favicon.png',
        'image': SITE + '/assets/img/og.jpg', 'description': 'Uma associação cultural que apoia quem mais precisa.',
        'email': EMAIL, 'telephone': TELEFONE_E164, 'address': MORADA_LD, 'sameAs': [FACEBOOK, INSTAGRAM]},
    'loja': {
        '@context': 'https://schema.org', '@type': 'Store', 'name': 'Loja Solidária Sininhos Oportunos',
        'url': SITE + '/loja/', 'image': SITE + '/assets/img/og.jpg',
        'description': 'Roupa, brinquedos, mobiliário e outros bens em segunda mão a preços simbólicos.',
        'email': EMAIL, 'telephone': TELEFONE_E164, 'address': MORADA_LD,
        'parentOrganization': {'@type': 'NGO', 'name': 'Sininhos Oportunos', 'url': SITE + '/'},
        'geo': {'@type': 'GeoCoordinates', 'latitude': 40.908562, 'longitude': -8.498339},
        'openingHoursSpecification': [
            {'@type': 'OpeningHoursSpecification', 'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
             'opens': '10:00', 'closes': '18:00'},
            {'@type': 'OpeningHoursSpecification', 'dayOfWeek': 'Saturday', 'opens': '10:00', 'closes': '13:00'}]},
}


def cabeca(meta, slug):
    url = SITE + meta['url']
    noindex = '\n  <meta name="robots" content="noindex" />' if meta.get('noindex') else ''
    ld = ''
    if slug in JSONLD:
        ld = '\n  <script type="application/ld+json">' + json.dumps(JSONLD[slug], ensure_ascii=False) + '</script>'
    return f'''<!doctype html>
<html lang="pt-PT">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{meta['titulo']}</title>
  <meta name="description" content="{meta['descricao']}" />
  <meta name="theme-color" content="#ffffff" />
  <meta name="color-scheme" content="light dark" />
  <link rel="canonical" href="{url}" />{noindex}
  <link rel="icon" type="image/png" href="/assets/img/favicon.png" />
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Sininhos Oportunos" />
  <meta property="og:locale" content="pt_PT" />
  <meta property="og:url" content="{url}" />
  <meta property="og:title" content="{meta['titulo']}" />
  <meta property="og:description" content="{meta['descricao']}" />
  <meta property="og:image" content="{SITE}/assets/img/og.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/gabarito.woff2" crossorigin />
  <link rel="stylesheet" href="/assets/css/site.css" />
  <script>document.documentElement.classList.add('js')</script>
  <script src="/assets/js/site.js" defer></script>
  <script src="/assets/js/mapa.js" defer></script>{ld}
</head>'''


def cabecalho(ativo):
    itens = '\n'.join(
        f'          <a href="{href}"{" class=menu__donativos" if chave == "donativos" else ""}'
        f'{" aria-current=page" if chave == ativo else ""}>{nome}</a>'
        for chave, href, nome in MENU).replace('class=menu__donativos', 'class="menu__donativos"').replace('aria-current=page', 'aria-current="page"')
    return f'''  <a class="saltar" href="#conteudo">Saltar para o conteúdo</a>
  <header class="topo" data-topo>
    <div class="topo__barra contentor">
      <a class="topo__marca" href="/" aria-label="Sininhos Oportunos, página inicial">
        <img src="/assets/img/logo.webp" srcset="/assets/img/logo.webp 1x, /assets/img/logo@2x.webp 2x" width="296" height="112" alt="Sininhos Oportunos" />
      </a>
      <button class="topo__botao" type="button" aria-expanded="false" aria-controls="menu" data-menu-botao>Menu</button>
      <nav class="menu" id="menu" aria-label="Principal" data-menu>
{itens}
      </nav>
    </div>
  </header>'''


def rodape():
    return f'''  <footer class="rodape">
    <div class="contentor rodape__grelha">
      <a class="rodape__marca" href="/" aria-label="Sininhos Oportunos, página inicial">
        <img src="/assets/img/logo.webp" srcset="/assets/img/logo.webp 1x, /assets/img/logo@2x.webp 2x" width="296" height="112" alt="Sininhos Oportunos" loading="lazy" />
      </a>
      <nav class="rodape__menu" aria-label="Rodapé">
        {' '.join(f'<a href="{href}">{nome}</a>' for _, href, nome in MENU)}
      </nav>
      <div class="rodape__contactos">
        {telefone_bloco(com_icone=True)}
        <a href="mailto:{EMAIL}">{icone('email')}{EMAIL}</a>
        <a href="{INSTAGRAM}" target="_blank" rel="noopener">{icone('instagram')}Instagram</a>
        <a href="{FACEBOOK}" target="_blank" rel="noopener">{icone('facebook')}Facebook</a>
      </div>
    </div>
    <div class="contentor rodape__fim">
      <span>&copy; 2026 Sininhos Oportunos</span>
      <a href="/legal/privacidade.html">Política de Privacidade</a>
    </div>
  </footer>
  <p class="aviso" role="status" aria-live="polite" data-aviso></p>'''


def ler_pagina(slug):
    """Lê `_source/pages/<slug>.html`: o título e a descrição no comentário do topo, depois o corpo."""
    texto = (PAGINAS_DIR / f'{slug}.html').read_text(encoding='utf-8')
    bloco, corpo = texto.split('-->', 1)
    meta = dict(re.findall(r'^\s*(\w+):\s*(.*?)\s*$', bloco.replace('<!--', ''), re.M))

    def peca(m):
        if m.group(1) not in PECAS:
            raise SystemExit(f'{slug}.html pede {{{{{m.group(1)}}}}}, que não existe em PECAS')
        return PECAS[m.group(1)]
    return meta, re.sub(r'\{\{(\w+)\}\}', peca, corpo.strip())


def main():
    for slug, info in PAGINAS.items():
        meta, corpo = ler_pagina(slug)
        meta.update(info)
        html = '\n'.join([cabeca(meta, slug), f'<body class="pagina-{slug}">', cabecalho(info['nav']),
                          '  <main id="conteudo">', corpo, '  </main>', rodape(), '</body>', '</html>', ''])
        destino = RAIZ / info['saida']
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(html, encoding='utf-8')
        print(info['saida'])

    urls = [i['url'] for i in PAGINAS.values() if not i.get('noindex')]
    (RAIZ / 'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'  <url><loc>{SITE}{u}</loc></url>\n' for u in urls) + '</urlset>\n', encoding='utf-8')
    print('sitemap.xml')


if __name__ == '__main__':
    sys.exit(main())
