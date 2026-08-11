#!/usr/bin/env python3
"""
Gera a versão a branco do logótipo, para o rodapé escuro.

Não redesenha nada: parte do logótipo original e faz um *knockout* pela
luminância. O que era escuro (o corpo do sininho, o lettering) fica branco
opaco; o que era claro (a fada, os brilhos, o risco de baixo) fica transparente
e deixa passar o fundo escuro do rodapé.

Encher o canal alfa de branco não serve — a fada é branca *dentro* do sininho
verde, por isso desapareceria e ficaria um sininho maciço.

    python3 _source/logo-branco.py

Precisa de Pillow, numpy e do cwebp. Só é preciso correr se o logótipo original
mudar.
"""

import os
import pathlib
import subprocess
import tempfile

import numpy as np
from PIL import Image

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ORIGINAL = RAIZ / '_source' / 'imagens-originais' / 'logo_v4.png'
DESTINO = RAIZ / 'assets' / 'img'

# Limiares do knockout. Abaixo de LO fica branco opaco, acima de HI fica
# transparente, pelo meio interpola. Afinados a olho: mais baixo escurece e
# suja o sininho, mais alto achata a fada até a fazer desaparecer.
LO, HI = 0.50, 0.88

TAMANHOS = ((216, 'logo-branco.webp'), (432, 'logo-branco@2x.webp'))


def knockout(imagem):
    a = np.asarray(imagem).astype(np.float32)
    rgb, alfa = a[..., :3], a[..., 3] / 255.0
    lum = (0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]) / 255.0

    t = np.clip((lum - LO) / (HI - LO), 0, 1)
    out = np.zeros_like(a)
    out[..., :3] = 255
    out[..., 3] = (1.0 - t) * alfa * 255
    return Image.fromarray(out.astype(np.uint8))


def guardar_webp(imagem, caminho):
    """Guarda sem perdas — com transparência é mais pequeno e sem franjas."""
    tmp = tempfile.mktemp(suffix='.png')
    imagem.save(tmp)
    subprocess.run(
        ['cwebp', '-quiet', '-mt', '-lossless', '-z', '9', '-alpha_q', '100',
         tmp, '-o', str(caminho)],
        check=True,
    )
    os.remove(tmp)


def main():
    original = Image.open(ORIGINAL).convert('RGBA')
    original = original.crop(original.getbbox())
    branco = knockout(original)

    for altura, nome in TAMANHOS:
        largura = round(branco.width * altura / branco.height)
        caminho = DESTINO / nome
        guardar_webp(branco.resize((largura, altura), Image.LANCZOS), caminho)
        print(f'{nome:22} {largura}x{altura}  {caminho.stat().st_size / 1024:.1f} KB')


if __name__ == '__main__':
    main()
