"""Pasa a la web los renders de la ronda de NightWere (3d/ronda.py) y apunta sus medidas en css/nightwere.css.

  python 3d/ronda-web.py <carpeta>     con apagada.png (noche0), noche.png (noche1), manana.png (amanecer), a 3000 de ancho,
                                        nightwere-nightwereanda.png y nightwere-nightweremira.png con su nightwere.json (FIGURA=nightwere ESTADO=noche1)
                                        y sol-nightwerefrente.png (FIGURA=nightwerefrente ESTADO=amanecer): al acabar la ronda ya es de día
"""
import json, pathlib, re, sys
import numpy as np
from PIL import Image

ORIGEN, RAIZ = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent
SALE = RAIZ / 'render' / 'nightwere'
SALE.mkdir(parents=True, exist_ok=True)
ANCHO_M, ALTO_M, BASE = 36, 12.9, -2.75     # el encuadre de VISTA=sitio
Z0, Z1 = -1.6, 7.4                          # lo que se queda: de la calzada a los tejados

for n in ('apagada', 'noche', 'manana'):
    im = Image.open(ORIGEN / f'{n}.png').convert('RGBA')
    k = im.width / ANCHO_M
    y0, y1 = round((BASE + ALTO_M - Z1) * k), round((BASE + ALTO_M - Z0) * k)
    im = im.crop((0, y0, im.width, y1))
    im.save(SALE / f'{n}.avif', quality=58, speed=4)
    im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS).save(SALE / f'{n}-2000.avif', quality=56, speed=4)
    im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS).save(SALE / f'{n}.webp', quality=78, method=6)
alto = im.height

fichas = json.load(open(ORIGEN / 'nightwere.json'))
for n in ('anda', 'mira', 'frente'):
    im = Image.open(ORIGEN / f"{'sol' if n == 'frente' else 'nightwere'}-nightwere{n}.png").convert('RGBA')
    a = np.asarray(im).copy()       # la sombra llega al borde del recorte: se funde para que no acabe en una raya
    r = np.minimum(1, np.arange(im.width) / (im.width * .02))
    a[..., 3] = (a[..., 3] * np.minimum(r, np.minimum(1, np.arange(im.width)[::-1] / (im.width * .2)))).astype('uint8')
    im = Image.fromarray(a)
    im.save(SALE / f'{n}.webp', quality=86, alpha_quality=90, method=6)
f = fichas['nightwereanda']
W = round(f['metro'] * 41 / 44 * ANCHO_M)       # píxeles de los 36 m en ese render (NightWere pisa 3 m por delante de las casas)
k = W / ANCHO_M
suelo = (BASE + ALTO_M - Z0) * k - (f['caja'][3])      # del borde de abajo del plano al del recorte
placa = json.load(open(ORIGEN / 'noche.json'))['placa2']
arriba = (placa[1] * ALTO_M - (BASE + ALTO_M - Z1)) / (Z1 - Z0)
medidas = (f"--placa-y:{arriba * 100:.2f}%;--robot-h:{im.height / k:.3f};--robot-y:calc({suelo / k:.3f}*var(--u));--robot-x:{-f['pie'][0] / im.width * 100:.2f}%")
css = RAIZ / 'css' / 'nightwere.css'
s = css.read_text(encoding='utf-8')
s = re.sub(r'/\* medidas \*/.*?/\* fin \*/', f'/* medidas */.s-calle{{{medidas}}}/* fin */', s, flags=re.S)
css.write_text(s, encoding='utf-8', newline='\n')
print(medidas, 'alto', alto)
for p in sorted(SALE.glob('*')):
    print(p.name, round(p.stat().st_size / 1024), 'KB')
