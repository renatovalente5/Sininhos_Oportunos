# Sininhos Oportunos — Website

Site institucional da **Associação Sininhos Oportunos** — associação cultural e solidária com loja
de bens em segunda mão, em Arrifana (Santa Maria da Feira, Aveiro).

- **Stack:** site estático (HTML/CSS/JS), sem framework e sem dependências. Alojado num **Worker da Cloudflare** só de
  ficheiros (`sininhos-oportunos-site`) desde 14 dez 2026 (já não no GitHub Pages).
- **Domínio:** [sininhosoportunos.pt](https://sininhosoportunos.pt/)
- **Sem cookies, sem analytics, sem pedidos a terceiros** (as tipografias e os ícones estão no próprio site).

Substitui a versão anterior em Angular + Docker + Nginx, que corria numa VPS
(repositório antigo: `renatovalente5/SininhosOportunos`).

## Desenvolvimento local

```bash
python3 _source/dev-server.py
```

Abre <http://localhost:8120>.

## Estrutura

```
index.html            Início
loja/                 Loja Solidária
doar-bens/            Doar Bens
donativos/            Fazer Donativo (MB WAY + IBAN)
sobre/                Sobre Nós
contactos/            Contactos (formulário → mailto)
legal/                Política de Privacidade
404.html              Página de erro
assets/               css, js, imagens, ícones, fontes
_source/              ferramentas e originais (não faz parte do site)
CNAME                 domínio personalizado do GitHub Pages
.nojekyll             desliga o processamento Jekyll
```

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

## Publicação

Qualquer push para `main` publica o site no Worker `sininhos-oportunos-site` (rota `sininhosoportunos.pt/*`), pelo
`.github/workflows/publicar.yml`: sem o `_source/`, o CNAME e o README.
