#!/usr/bin/env python3
"""
Gerador de páginas — Sininhos Oportunos (desenho de dezembro de 2026: o quadro de cor, com um sininho em cada bloco).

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
# A loja vende ao público: a ligação para o livro eletrónico tem de se ver no site (DL 156/2005, art. 5.º-B).
LIVRO = 'https://www.livroreclamacoes.pt/inicio'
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
    'reclamacoes':    {'saida': 'legal/reclamacoes.html',    'url': '/legal/reclamacoes.html', 'nav': None},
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


# O sininho: pende do topo do bloco por um fio. As cores (--c o sino, --b o badalo) são do assunto: `.tema-…` no site.css.
SININHO = ('<svg class="sininho" viewBox="0 0 64 124" aria-hidden="true"><path class="sininho__fio" d="M32 0v45"/>'
           '<g transform="translate(0 44)"><circle class="sininho__argola" cx="32" cy="8.5" r="5.75"/>'
           '<path d="M32 13C21 13 16.2 20.6 15 31.5 13.9 42 11.6 48.9 5.2 56.3c-1.9 2.2-.8 5.3 2.1 5.8 7.7 1.4 16 2.1 24.7 2.1'
           's17-.7 24.7-2.1c2.9-.5 4-3.6 2.1-5.8C52.4 48.9 50.1 42 49 31.5 47.8 20.6 43 13 32 13Z"/>'
           '<path class="sininho__badalo" d="M22.6 67.8c3 .2 6.2.3 9.4.3s6.4-.1 9.4-.3a9.5 9.5 0 0 1-18.8 0Z"/></g></svg>')


def fundo(fotografia):
    return f'<span class="fundo">{fotografia}</span>' if fotografia else ''


def bloco(tema, nome, info, href=None, fotografia=''):
    """Um quadrado de cor com o sininho, o nome e a informação. `tema` dá a cor e liga-o à placa da página dele."""
    etiqueta, fecho = (f'a href="{href}"', 'a') if href else ('div', 'div')
    classe = f'bloco tema-{tema}' + (' bloco--foto' if fotografia else '')
    return (f'<{etiqueta} class="{classe}">{fundo(fotografia)}{SININHO}'
            f'<strong>{nome}</strong><span class="bloco__info">{info}</span></{fecho}>')


def placa(tema, dentro, fotografia=''):
    """O bloco grande de cada página, com a cor que o assunto tem no início."""
    return f'<div class="placa tema-{tema}">{fundo(fotografia)}{SININHO}{dentro}</div>'


def horas(*pares):
    return '<dl class="placa__horas">' + ''.join(f'<div><dt>{dia}</dt><dd>{h}</dd></div>' for dia, h in pares) + '</dl>'


def copiar(valor, o_que, feito):
    return (f'<button type="button" class="copiar" data-copiar="{valor}" data-copiado="{feito}"><span data-copiar-texto>Copiar</span>'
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

def quadro():
    """Os cinco blocos do início (e do 404)."""
    return '\n          '.join([
        bloco('aulas', 'Aulas de&nbsp;artes gratuitas', 'Sábados, das 10h às 12h', '/aulas-de-artes/',
              foto('maos-a-pintar', '', '(min-width: 1368px) 612px, (min-width: 900px) 46vw, calc(100vw - 40px)', prioridade=True)),
        bloco('loja', 'Loja', 'Seg. a sex. <b>10h–18h</b><br />Sábado <b>10h–13h</b>', '/loja/'),
        bloco('doar', 'Doar bens', 'Entregas na loja<br />ou vamos buscar', '/doar-bens/'),
        bloco('donativos', 'Donativos', 'MB WAY<br />ou transferência', '/donativos/'),
        bloco('alimentos', 'Bens alimentares', 'Quartas-feiras<br />e sábados', '/sobre/#fazemos'),
    ])


PECAS = {
    'LIVRO': LIVRO,
    'QUADRO': quadro(),
    'PLACA_LOJA': placa('loja', horas(('Segunda a sexta', '10h – 18h'), ('Sábado', '10h – 13h'))),
    'PLACA_DOAR': placa('doar', f'<div><p>Não podes entregar?</p><p class="placa__forte">Nós vamos buscar</p></div>{telefone_bloco()}'),
    'PLACA_AULAS': placa('aulas', horas(('Sábados', '10h – 12h')) + '<p>A partir dos 10 anos</p>',
                         foto('maos-a-pintar', 'Mãos de crianças a pintar folhas de outono',
                              '(min-width: 1368px) 550px, (min-width: 900px) 42vw, calc(100vw - 40px)', prioridade=True)),
    'PLACA_MBWAY': placa('donativos', f'<h2>MB WAY</h2><p class="placa__forte placa__numero">{TELEFONE}</p><small>{NOTA_CHAMADA}</small>'
                         + copiar('935913401', 'o número', 'Número copiado')),
    'PLACA_IBAN': placa('iban', f'<h2>Transferência bancária (IBAN)</h2><p class="placa__iban"><span>{IBAN[:19]}</span> <span>{IBAN[20:]}</span></p>'
                        + copiar(IBAN.replace(' ', ''), 'o IBAN', 'IBAN copiado')),
    'BLOCOS_SOBRE': '\n          '.join([
        bloco('aulas', 'Aulas de&nbsp;artes', 'Gratuitas, aos sábados, das 10h às 12h', '/aulas-de-artes/',
              foto('folhas-pintadas', '', '(min-width: 1368px) 612px, (min-width: 900px) 46vw, calc(100vw - 40px)')),
        bloco('loja', 'Loja solidária', 'Bens em segunda mão, a preços simbólicos', '/loja/'),
        bloco('alimentos', 'Bens alimentares', 'Distribuição às quartas-feiras e aos sábados'),
    ]),
    'SININHO': SININHO,
    'ONDE': onde(),
    'ONDE_LOJA': onde(horario=False, chegar=False),
    'ONDE_DOAR': onde(telefone=False),
    'ONDE_AULAS': onde(horario=False, telefone=False),
    'MAPA': mapa(),
    'TELEFONE': telefone_bloco(),
    'EMAIL': EMAIL,
    'RUA': RUA,
    'LOCALIDADE': LOCALIDADE,
    'COMO_CHEGAR': COMO_CHEGAR,
    'FACEBOOK': FACEBOOK,
    'INSTAGRAM': INSTAGRAM,
    'IC_SIM': icone('sim'),
    'IC_NAO': icone('nao'),
    'FOTO_FOLHAS_G': foto('folhas-pintadas', 'Folhas pintadas e carimbadas no papel, com uma paleta de tintas', '(min-width: 900px) 400px, 72vw'),
    'FOTO_ABOBORA_G': foto('abobora', 'Abóbora de Halloween a ser pintada com um rolo', '(min-width: 900px) 400px, 72vw'),
    'FOTO_PANO_G': foto('folhas-no-pano', 'Folhas, flores e conchas em cima de um pano, ao lado das tintas', '(min-width: 900px) 400px, 72vw'),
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
    # A regra @view-transition vai aqui, antes do CSS: numa folha à parte o Chrome às vezes lê-a tarde e desiste da passagem.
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
  <meta name="format-detection" content="telephone=no">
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
  <style>@media (prefers-reduced-motion: no-preference) {{ @view-transition {{ navigation: auto; }} }}</style>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/gabarito.woff2" crossorigin />
  <link rel="stylesheet" href="/assets/css/site.css" />
  <script>document.documentElement.classList.add('js')</script>
  <script src="/assets/js/site.js" defer onerror="document.documentElement.classList.remove('js')"></script>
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
        <img src="/assets/img/logo.webp" srcset="/assets/img/logo.webp 1x, /assets/img/logo-2x.webp 2x" width="296" height="112" alt="Sininhos Oportunos" />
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
        <img src="/assets/img/logo.webp" srcset="/assets/img/logo.webp 1x, /assets/img/logo-2x.webp 2x" width="296" height="112" alt="Sininhos Oportunos" loading="lazy" />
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
      <nav class="rodape__legal" aria-label="Informação legal">
        <a href="{LIVRO}" target="_blank" rel="noopener">Livro de Reclamações</a>
        <a href="/legal/reclamacoes.html">Centros de arbitragem</a>
        <a href="/legal/privacidade.html">Política de Privacidade</a>
      </nav>
    </div>
    <div class="assinatura-rd"><a class="assinatura-rd__ligacao" href="https://r-digital.pt/" target="_blank" rel="nofollow noopener" referrerpolicy="strict-origin"><span>Desenvolvido por</span> <svg class="assinatura-rd__logotipo" viewBox="0 0 477.7 100" width="76.4" height="16" role="img" aria-label="R-Digital"><path fill="currentColor" fill-rule="evenodd" d="M22.7 0H72.5C80.5 0 88 3.5 93.1 9.7C98 15.9 99.8 23.8 98.3 31.5C97 38.2 93.4 44.1 88.3 48.5C83 52.8 76.4 55.4 69.6 55.4H14C11.1 55.4 8.7 53 8.7 50C8.7 47 11.1 44.6 14 44.6H69.6C73.9 44.6 78.1 43 81.4 40.2C84.6 37.5 87 33.7 87.8 29.5C88.7 24.9 87.7 20.1 84.7 16.4C81.7 12.7 77.2 10.7 72.5 10.7H22.7C19.8 10.7 17.4 8.3 17.4 5.4C17.4 2.4 19.8 0 22.7 0ZM19.8 14.9H72.5C76 14.9 79.3 16.3 81.5 19.1C83.7 21.8 84.4 25.3 83.7 28.7C83.1 32 81.2 34.9 78.7 37C76.2 39.2 72.9 40.5 69.6 40.5H16.9C14 40.5 11.6 38.1 11.6 35.1C11.6 32.2 14 29.8 16.9 29.8H71.2C72.3 29.8 73.2 28.8 73.2 27.7C73.2 26.5 72.3 25.6 71.2 25.6H19.8C16.9 25.6 14.5 23.2 14.5 20.2C14.5 17.3 16.9 14.9 19.8 14.9ZM11.1 59.5H28.4C31.4 59.5 33.8 61.9 33.8 64.9C33.8 67.8 31.4 70.2 28.4 70.2H11.1C8.2 70.2 5.8 67.8 5.8 64.9C5.8 61.9 8.2 59.5 11.1 59.5ZM47.1 59.5H64.4C67.4 59.5 69.8 61.9 69.8 64.9C69.8 67.8 67.4 70.2 64.4 70.2H47.1C44.2 70.2 41.8 67.8 41.8 64.9C41.8 61.9 44.2 59.5 47.1 59.5ZM8.3 74.4H25.5C28.5 74.4 30.9 76.8 30.9 79.8C30.9 82.7 28.5 85.1 25.5 85.1H8.3C5.3 85.1 2.9 82.7 2.9 79.8C2.9 76.8 5.3 74.4 8.3 74.4ZM56.3 74.4H73.5C76.5 74.4 78.9 76.8 78.9 79.8C78.9 82.7 76.5 85.1 73.5 85.1H56.3C53.3 85.1 50.9 82.7 50.9 79.8C50.9 76.8 53.3 74.4 56.3 74.4ZM5.4 89.3H22.6C25.6 89.3 28 91.7 28 94.6C28 97.6 25.6 100 22.6 100H5.4C2.4 100 0 97.6 0 94.6C0 91.7 2.4 89.3 5.4 89.3ZM65.4 89.3H82.6C85.6 89.3 88 91.7 88 94.6C88 97.6 85.6 100 82.6 100H65.4C62.4 100 60 97.6 60 94.6C60 91.7 62.4 89.3 65.4 89.3ZM105.1 59.5H122.4C125.4 59.5 127.8 61.9 127.8 64.9C127.8 67.8 125.4 70.2 122.4 70.2H105.1C102.2 70.2 99.8 67.8 99.8 64.9C99.8 61.9 102.2 59.5 105.1 59.5ZM140.3 101.8C140.4 99.4 140.7 97 140.9 94.7L142.2 82.7C143.8 68.3 145.6 53.9 147.3 39.5L148.3 31.2C152 30.8 155.7 30.4 159.4 30.2C169.6 29.5 185.4 28.8 193.7 35.8C200.4 41.5 200.7 50.8 199.8 58.9C199.4 63.1 198.6 67.6 197.5 71.7C192.1 91.5 180.5 98.4 160.9 100.7C154.1 101.5 147.2 101.7 140.3 101.8ZM166.5 46.4L162 82C167.3 81.9 172.7 80.7 175.9 76C178.8 71.8 179.8 65 179.8 60C179.8 54.8 178.8 48.1 172.9 46.6C171.2 46.2 168.3 46.2 166.5 46.4ZM219.7 99.9C213.2 100.3 207.3 100.6 200.8 99.8L201.6 97.3L204.3 87.3C206.3 80.1 208.1 72.8 209.9 65.5C210.9 61.1 212 56.6 212.9 52.2L221.5 51.8L230.5 51.6C230.5 53.4 230.1 55.6 229.9 57.5C229 63.6 227.7 69.8 226.3 75.8C225 81.8 223.6 87.8 221.9 93.7C221.3 95.7 220.6 98 219.7 99.9ZM236.3 34.5C236.3 40.6 231.8 45.2 225.7 45.2C218.9 45.2 213.1 41 213.3 33.9C213.6 22.9 229.5 19.6 234.9 28.8C235.9 30.6 236.3 32.5 236.3 34.5ZM302.6 48.7C299.5 50 296.4 52.1 294.1 54.6C295.3 58 295.1 61.6 294.4 65.1C293.1 71.1 290.3 76.2 285.4 80C279.9 84.3 272.9 85.9 266 85.9C261.9 86 257.5 85.7 253.6 84.6C252.5 85.6 251.5 86.8 252.2 88.3C253.1 90 255.3 90.4 257 90.4C257.4 90.2 266 90 267.2 90C270.9 89.9 275 89.7 278.6 90.5C288.9 92.5 291.1 99.7 288.1 109.1C287 112.8 285.1 115.8 282.2 118.5C276.6 123.4 269.3 125.4 262.1 126.1C255.7 126.8 248.1 126.5 241.8 125.1C235.3 123.6 229.1 120.3 228.6 112.9C228.1 103.7 234 97.6 241.9 94C234.2 90.2 236.9 82.1 243.2 78.6C240.2 75 239.4 69.8 240.2 65.4C241.1 60.3 243.4 56 247.2 52.5C254.7 45.7 265.7 43.6 275.5 44.1C278.7 44.3 282.1 44.8 285.2 45.9C287.9 42.6 292.6 38.8 296.6 37.2C298.5 41 300.5 45 302.6 48.7ZM270.7 108.8C271.9 102.6 263.1 103.5 259.4 103.5C254.6 103.5 248.4 102.7 247.7 109.2C247.3 113.3 252.1 114.5 255.3 114.9C260.2 115.5 269.5 114.9 270.7 108.8ZM277.6 64.4C278 62.3 277.4 60.6 275.7 59.3C273.9 57.9 271.7 57.6 269.5 57.7C267.1 57.9 263.5 58.7 261.7 60.3C260.2 61.6 259.5 63.5 259.3 65.5C258.8 70.8 264.1 72.1 268.3 71.8C273.2 71.5 276.6 69.3 277.6 64.4ZM317.3 99.9C310.8 100.3 304.9 100.6 298.3 99.8L299.2 97L302.2 86.2C304.1 79 305.9 71.7 307.6 64.5C308.6 60.4 309.6 56.3 310.4 52.2L319 51.8L328 51.6C328 53.2 327.7 55.1 327.5 56.7C326.8 62 325.7 67.4 324.6 72.6C323.2 79 321.7 85.5 319.9 91.7C319.3 94.1 318.6 96.6 317.7 98.9L317.3 99.9ZM333.9 34.5C333.9 40.6 329.3 45.2 323.2 45.2C316.5 45.2 310.6 41 310.9 33.9C311.2 22.9 327.1 19.6 332.4 28.8C333.4 30.6 333.9 32.5 333.9 34.5ZM364.8 39.9C370.1 39.6 375.4 39.3 380.7 39.3C380.4 44.1 379.3 49.4 378.4 54.1L376.2 54.1C371.3 54.3 366.4 54.6 361.5 55C359.9 61.6 358.4 68.2 357.1 74.8L356.5 78.6C356.2 80.9 355.6 85.3 358.6 86.2C362 87.1 364.6 84.2 366.6 81.9C368.6 86 371.4 90 373.6 94C370.1 98.3 364.1 101.5 358.6 102.3C348.9 103.9 339.6 101 338.4 90C338.1 87.4 338.3 85 338.7 82.5C340.4 73.7 342.7 64.9 344.8 56.2C340.8 56.6 336.2 57 332.3 57.8C332.4 52.8 333 46.8 333.9 41.9C338.5 41.3 343.1 41 347.8 40.7C348.4 35.7 349.4 30.8 349.8 25.7L367.7 24L367.3 26.2C366.4 30.8 365.5 35.3 364.8 39.9ZM439.4 83.7L442.7 95.9C441.9 97.3 440.2 98.4 438.8 99.1C436.7 100.1 434.3 100.5 432 100.5C427.4 100.6 419.8 98.5 420.2 92.6C417.7 97.1 410 99.7 405.2 100.4C396.1 101.8 379.9 100.9 378.1 89.3C377.5 85.6 378.4 80.8 380 77.4C385 67.3 398.8 64.2 409.1 64.3C411.9 64.3 417.4 65 419.6 66.8C419.8 65.8 419.8 64.6 419.5 63.7C418.9 61 416.2 58.8 413.7 58.1C411.2 57.4 407.9 57.5 405.4 58.1C402.2 58.9 398.4 61.1 396.1 63.5L383.5 54.3C390.3 46.9 402.4 43.2 412.1 43.1C421.6 43.1 431.8 45.1 434.6 55.6C436.2 61.8 435.1 68.7 434.1 74.9C433.8 77 433.3 79.3 433.1 81.3C432.9 83.9 433 86.1 436.4 85.5C437.5 85.3 438.8 84.7 439.4 83.7ZM417.9 82.8C418 81.2 418.2 79.4 418.6 77.8C417 77.2 413.4 76.7 411.6 76.6C407.7 76.3 398.6 76.6 397.3 81.3C397.1 82.1 397 83 397.2 83.8C398.2 87.3 405 87.3 407.8 86.8C410.7 86.4 415.7 84.7 417.9 82.8ZM477.7 24.4C474.1 38.4 470.6 52.3 467.3 66.3C466.3 70.3 464.1 79.3 464.9 83.1C465.3 85.2 466.4 85.8 468.5 85.6C470.2 85.4 471.7 84.4 472.8 83C473.3 84.6 473.6 86.6 474 88.3L475.8 97.8C472.8 100.2 466.3 101.8 462.4 102.1C456.6 102.6 450.2 102.1 447.8 95.8C445.5 89.8 447.9 78.9 449.2 72.7C452.5 56.4 456.3 40.4 460.4 24.3C466.3 23.9 471.7 23.9 477.7 24.4Z"/></svg></a></div>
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
    # role="main" em vez de <main>: a versão de 24 dez trocava de página por JavaScript e procurava um <main>. Quem ainda a
    # tiver aberta no telemóvel não o encontra e abre a página inteira, com o estilo novo. Mais tarde pode voltar a ser <main>.
    for slug, info in PAGINAS.items():
        meta, corpo = ler_pagina(slug)
        meta.update(info)
        html = '\n'.join([cabeca(meta, slug), f'<body class="pagina-{slug}">', cabecalho(info['nav']),
                          '  <div class="conteudo" id="conteudo" role="main">', corpo, '  </div>', rodape(), '</body>', '</html>', ''])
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
