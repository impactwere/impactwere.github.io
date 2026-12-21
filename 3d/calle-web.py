"""Pasa los renders de 3d/calle.py a los WebP que usa la portada (render/calle/).

  python 3d/calle-web.py <carpeta con los PNG>

De cada hora de la calle salen tres medidas: <hora>.webp (3000 px), <hora>-2000.webp y <hora>-m.webp (los 16 m del centro, para el
teléfono). Los locales de oficio llevan el nombre de su plantilla (PLANTILLAS[…].video en js/comun.js).
"""
import pathlib
import sys

import numpy as np
from PIL import Image

DE = pathlib.Path(sys.argv[1])
A = pathlib.Path(__file__).parent.parent / 'render' / 'calle'
A.mkdir(parents=True, exist_ok=True)


def violeta(im, hora):
    """La luz cálida lleva el violeta de la marca hacia el magenta y la de la luna, hacia el azul: vuelve a su tono, solo en el local del centro."""
    w, h = im.size
    caja = (round(w * .41), round(h * .4), round(w * .59), round(h * .64))
    t, s, v = (np.asarray(c, dtype=np.float32) for c in im.crop(caja).convert('RGB').convert('HSV').split())
    grados = t * 360 / 255
    if hora == 'noche0':
        # con luna todo es azulado: el violeta se distingue por lo saturado, y las persianas (igual de saturadas), por lo oscuras
        peso = np.clip((grados - 214) / 6, 0, 1) * np.clip((262 - grados) / 8, 0, 1) * np.clip((s - 188) / 30, 0, 1) * np.clip((v - 38) / 22, 0, 1)
        meta = 265 + (grados - 227) * .25
    else:
        peso = np.clip((grados - 276) / 8, 0, 1) * np.clip((335 - grados) / 10, 0, 1) * np.clip((s - 45) / 40, 0, 1)
        meta = 273 + (grados - 300) * .25
    grados += (meta - grados) * peso
    nuevo = Image.merge('HSV', [Image.fromarray(np.round(c).astype(np.uint8)) for c in (grados * 255 / 360, s, v)]).convert('RGB')
    limpio = im.convert('RGB')
    limpio.paste(nuevo, caja[:2])
    limpio.putalpha(im.getchannel('A'))
    return limpio


def guarda(im, nombre, ancho, calidad=80):
    if im.width != ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(A / f'{nombre}.webp', quality=calidad, method=6, alpha_quality=90)
    print(nombre, im.size, f'{(A / f"{nombre}.webp").stat().st_size // 1024} KB')


for hora in ('dia', 'tarde', 'noche0', 'noche1', 'amanecer'):
    f = DE / f'f-{hora}.png'
    if f.exists():
        im = Image.open(f).convert('RGBA')
        if hora in ('tarde', 'noche0', 'amanecer'):
            im = violeta(im, hora)
        w = im.width
        guarda(im, hora, w, 78)
        guarda(im, f'{hora}-2000', min(2000, w), 78)
        medio = round(w * 16 / 36 / 2)
        guarda(im.crop((w // 2 - medio, 0, w // 2 + medio, im.height)), f'{hora}-m', min(1240, 2 * medio), 76)
for escena in ('escaparate', 'reparto', 'furgo', 'trastienda', 'cine'):
    f = DE / f'f-{escena}.png'
    if f.exists():
        im = Image.open(f).convert('RGBA')
        guarda(im, escena, im.width, 80)
for f in DE.glob('o-*.png'):
    im = Image.open(f).convert('RGBA')
    guarda(im, {'escuela': 'escuela-infantil'}.get(f.stem[2:], f.stem[2:]), im.width, 80)
