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
index.html            Início: o quadro de cinco blocos, que é a navegação
loja/                 Loja solidária
doar-bens/            Doar bens
aulas-de-artes/       Aulas de artes gratuitas
donativos/            Donativos (MB WAY e IBAN, cada um na sua placa)
sobre/                A associação
contactos/            Contactos e mapa
legal/                Política de Privacidade
404.html              Página de erro
assets/css/site.css   o estilo todo
assets/js/site.js     cabeçalho, menu, copiar e secções que aparecem ao descer
assets/js/mapa.js     a fachada do mapa da Google (legal-comum 1.1.8): só carrega ao tocar
_source/              gerador, páginas e fotografias (não faz parte do site)
```

As fotografias são das aulas de artes e vêm da página de Facebook da associação. Não mostram caras.

## Editar o site

O HTML publicado está pronto a servir — dá para editar diretamente qualquer `index.html`.

Como o cabeçalho, o menu e o rodapé são iguais em todas as páginas, existe um gerador para não
haver de os alterar nove vezes:

- **Conteúdo de cada página:** `_source/pages/<nome>.html` (metadados no comentário do topo + corpo).
- **Cabeçalho, menu, rodapé, contactos, blocos e placas:** `_source/build.py`.

Depois de mexer em qualquer um deles:

```bash
python3 _source/build.py
```

O script reescreve os HTML na raiz. Não tem dependências e **não corre na publicação** — o que é
publicado é o resultado, já commitado.

## Imagens

Os originais estão em `_source/imagens-originais/`. As versões publicadas em `assets/img/` estão em
WebP e redimensionadas (o logótipo original tinha 3747×1392 px e 2,6 MB).

## Os blocos e os sininhos

Cada assunto tem uma cor (`.tema-loja`, `.tema-doar`…, no `site.css`): é a do bloco dele no início e a da placa na
página dele. O sininho é um desenho pequeno (`SININHO`, no `build.py`) pendurado do topo de cada bloco; balança uma vez,
ao de leve, quando a página abre e quando o rato passa. Não faz som.

De uma página para a outra, o bloco em que se toca cresce até ser a placa (View Transitions, só CSS; onde o browser não
as tem, a página abre normalmente). Para isso, cada `.tema-…` só pode aparecer uma vez por página. Com «reduzir
movimento» ligado no aparelho, nada disto se mexe.

A imagem de partilha (`assets/img/og.jpg`) sai de `_source/partilha.html`. Depois de mexer no desenho, volta a tirar-se
com (precisa do Playwright; `PLAYWRIGHT` é uma pasta que o tenha instalado):

```bash
PLAYWRIGHT=../carimbo node _source/fotografar.mjs
```

## Publicação

Qualquer push para `main` publica o site no Worker `sininhos-oportunos-site` (rota `sininhosoportunos.pt/*`), pelo
`.github/workflows/publicar.yml`: sem o `_source/`, o CNAME e o README.
