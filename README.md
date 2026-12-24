# Sininhos Oportunos — Website

Site institucional da **Associação Sininhos Oportunos** — associação cultural e solidária com loja
de bens em segunda mão, em Arrifana (Santa Maria da Feira, Aveiro).

- **Stack:** site estático (HTML/CSS/JS), sem framework e sem dependências. Alojado num **Worker da Cloudflare** só de
  ficheiros (`sininhos-oportunos-site`) desde 14 dez 2026 (já não no GitHub Pages).
- **Domínio:** [sininhosoportunos.pt](https://sininhosoportunos.pt/)
- **Sem cookies nem analytics.** O único pedido a terceiros é o mapa da Google, e só depois de se tocar em «Ver o mapa».

Substitui a versão anterior em Angular + Docker + Nginx, que corria numa VPS
(repositório antigo: `renatovalente5/SininhosOportunos`).

## Desenvolvimento local

```bash
python3 _source/dev-server.py
```

Abre <http://localhost:8120>.

## Estrutura

```
index.html            Início: os quatro sininhos no varão, que são a navegação
loja/                 Loja solidária
doar-bens/            Doar bens
aulas-de-artes/       Aulas de artes gratuitas
donativos/            Donativos (MB WAY no sininho, IBAN)
sobre/                A associação
contactos/            Contactos e mapa
legal/                Política de Privacidade
404.html              Página de erro
assets/css/site.css   o estilo todo
assets/js/sininhos.js os sininhos: desenho em 3D, balanço, luz (WebGL2, sem bibliotecas)
assets/js/site.js     cabeçalho, menu, copiar, secções que aparecem, mudar de página sem recarregar
assets/js/mapa.js     a fachada do mapa da Google (legal-comum 1.1.8): só carrega ao tocar
_source/              gerador, páginas e fotografias (não faz parte do site)
```

As fotografias são das aulas de artes e vêm da página de Facebook da associação. Não mostram caras.

## Editar o site

O HTML publicado está pronto a servir — dá para editar diretamente qualquer `index.html`.

Como o cabeçalho, o menu e o rodapé são iguais em todas as páginas, existe um gerador para não
haver de os alterar sete vezes:

- **Conteúdo de cada página:** `_source/pages/<nome>.html` (metadados no comentário do topo + corpo).
- **Cabeçalho, menu, rodapé, contactos:** topo do `_source/build.py`.

Depois de mexer em qualquer um deles:

```bash
python3 _source/build.py
```

O script reescreve os HTML na raiz. Não tem dependências e **não corre na publicação** — o que é
publicado é o resultado, já commitado.

## Imagens

Os originais estão em `_source/imagens-originais/`. As versões publicadas em `assets/img/` estão em
WebP e redimensionadas (o logótipo original tinha 3747×1392 px e 2,6 MB).

## Os sininhos

Cada `[data-sino]` da página é o lugar de um sino, com as cores em `SINOS`, no `assets/js/sininhos.js`. São desenhados
numa só tela por cima da página e pendurados na linha da secção onde estão (a grossura da linha e dos cordões é a
`--linha`, no `site.css`). Não fazem som, balançam muito pouco e param quando saem do ecrã.

Sem JavaScript, sem placa gráfica ou num aparelho lento, ficam as imagens `assets/img/sino-*.webp`. Essas imagens e a
de partilha (`assets/img/og.jpg`, a partir de `_source/partilha.html`) são fotografias dos próprios sinos. Depois de
mexer no desenho, voltam a tirar-se com (precisa do Playwright; `PLAYWRIGHT` é uma pasta que o tenha instalado):

```bash
PLAYWRIGHT=../carimbo node _source/fotografar.mjs
```

Com «reduzir movimento» ligado no aparelho, os sinos ficam parados e as páginas mudam sem animação.

## Publicação

Qualquer push para `main` publica o site no Worker `sininhos-oportunos-site` (rota `sininhosoportunos.pt/*`), pelo
`.github/workflows/publicar.yml`: sem o `_source/`, o CNAME e o README.
