"""Pasa a la web la calle de los cinco fallos (3d/fallos.py) y apunta en css/fallos.css dónde está cada uno.

  python 3d/fallos-web.py <carpeta>     con apagada.png (ESTADO=noche0), linterna.png y su .json (ESTADO=noche0 LINTERNA=1) y amanecer.png, a 2880 de ancho
"""
import json, pathlib, re, sys
from PIL import Image, ImageEnhance

ORIGEN, RAIZ = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent
SALE = RAIZ / 'render' / 'nightwere'
ANCHO_M, ALTO_M = 19.2, 8.5
MINIMO = 62 / 60 / ANCHO_M      # el dedo: con la calle a 60 px por metro, ningún sitio baja de 62 px

for de, a in (('apagada', 'apagada'), ('linterna', 'linterna'), ('amanecer', 'manana')):
    im = Image.open(ORIGEN / f'{de}.png').convert('RGBA').resize((2880, 1275), Image.LANCZOS)
    if a == 'apagada':      # sin la luz solo se adivinan los bultos: si los fallos se ven a oscuras, no hay nada que buscar
        alfa = im.getchannel('A'); im = ImageEnhance.Brightness(im.convert('RGB')).enhance(.46).convert('RGBA'); im.putalpha(alfa)
    peq = im.resize((1600, 708), Image.LANCZOS)
    im.save(SALE / f'fallos-{a}.avif', quality=56, speed=4)
    peq.save(SALE / f'fallos-{a}-1600.avif', quality=54, speed=4)
    peq.save(SALE / f'fallos-{a}.webp', quality=76, method=6)

r = json.load(open(ORIGEN / 'linterna.json'))
aire = .012
css = ''
for n in ('llave', 'cajas', 'precio', 'candado', 'puerta'):
    x0, y0, x1, y1 = r[n]
    x0, x1, y0, y1 = x0 - aire * .6, x1 + aire * .6, y0 - aire, y1 + aire
    if x1 - x0 < MINIMO: m = (x0 + x1) / 2; x0, x1 = m - MINIMO / 2, m + MINIMO / 2
    k = MINIMO * ANCHO_M / ALTO_M
    if y1 - y0 < k: m = (y0 + y1) / 2; y0, y1 = m - k / 2, m + k / 2
    css += f'.f-{n}{{left:{x0 * 100:.2f}%;top:{y0 * 100:.2f}%;width:{(x1 - x0) * 100:.2f}%;height:{(y1 - y0) * 100:.2f}%}}'
f = RAIZ / 'css' / 'fallos.css'
s = f.read_text(encoding='utf-8')
s = re.sub(r'/\* sitios \*/.*?/\* fin \*/', f'/* sitios */{css}/* fin */', s, flags=re.S)
f.write_text(s, encoding='utf-8', newline='\n')
print(css)
for p in sorted(SALE.glob('fallos-*')):
    print(p.name, round(p.stat().st_size / 1024), 'KB')
