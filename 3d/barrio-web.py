"""Pasa los renders de 3d/barrio.py a los WebP de la calle de toda la web (render/barrio/).

  python 3d/barrio-web.py <carpeta con los PNG>

  s-<sitio>-dia.png y s-<sitio>-noche.png   el tramo de cada página: 2600 px, 2000 px y -m (los 16 m del centro, para el teléfono)
  t-<tienda>-dia.png y t-<tienda>-noche.png los locales de la fila de Plantillas
  p-*.png, f-*.png, c-*.png, taller, sastre, vitrina   las escenas de cerca
Con ellos se montan además tira-0…6.webp (la calle entera, para el viaje entre páginas) y pie.webp (la de noche del pie). Las medidas se
escriben solas en css/barrio.css, entre las marcas «medidas» (no tocarlas a mano).
"""
import json
import pathlib
import re
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

DE = pathlib.Path(sys.argv[1])
WEB = pathlib.Path(__file__).parent.parent
A, CALLE = WEB / 'render' / 'barrio', WEB / 'render' / 'calle'
A.mkdir(parents=True, exist_ok=True)
ANCHO, ALTO, BASE = 36, 12.9, -2.75      # los metros que se ven en cada tramo y la altura de su borde de abajo
CENTRO = {'servicios': 32.4, 'mantenimiento': 178.7, 'seguridad': 196.9, 'calidad': 214.7, 'contratar': 230.4, 'nosotros': 246.1, 'solar': 271.1}   # SITIOS de barrio.py
TIENDAS = ['gimnasio', 'autoescuela', 'restaurante', 'peluqueria', 'estetica', 'fisioterapia', 'dental', 'veterinaria', 'clinica', 'academia', 'optica', 'taller', 'escuela', 'suplementos', 'moda', 'perfumeria', 'alimentacion']


def guarda(im, nombre, ancho, calidad=80):
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(A / f'{nombre}.webp', quality=calidad, method=6, alpha_quality=90)
    print(nombre, im.size, f'{(A / f"{nombre}.webp").stat().st_size // 1024} KB')


def abre(nombre):
    return Image.open(DE / f'{nombre}.png').convert('RGBA')


def convierte(f):
    n = f.stem.replace('noche1', 'noche')
    hecha = A / f'{n[2:] if n.startswith("s-") else n}.webp'
    if hecha.exists() and hecha.stat().st_mtime > f.stat().st_mtime:
        return      # ya está al día
    im = Image.open(f).convert('RGBA')
    if n.startswith('s-'):
        w, medio = im.width, round(im.width * 16 / 36 / 2)
        guarda(im, f'{n[2:]}-2000', 2000, 78)
        guarda(im.crop((w // 2 - medio, 0, w // 2 + medio, im.height)), f'{n[2:]}-m', 1240, 76)
        guarda(im, n[2:], 2600, 78)
    elif n.startswith('t-'):
        guarda(im, n, 700, 78)
    else:
        im = Image.alpha_composite(Image.new('RGBA', im.size, '#180E30'), im)      # donde se ve cielo, el de la noche de la calle
        guarda(im.convert('RGB'), n, {'p': 760, 'f': 900, 'c': 1000}.get(n[0] if n[1] == '-' else '', 1920), 78)


with ThreadPoolExecutor(6) as varios:
    list(varios.map(convierte, sorted(DE.glob('*.png'))))


def trozo(im, centro, ancho, x0, x1, ppm, z0=BASE, z1=BASE + ALTO):
    """de una imagen centrada en `centro` (metros de la calle), lo que va de x0 a x1 y de z0 a z1"""
    k = im.width / ancho
    alto = im.height / k
    caja = ((x0 - centro + ancho / 2) * k, max(0, BASE + alto - z1) * k, (x1 - centro + ancho / 2) * k, min(im.height, (BASE + alto - z0) * k))
    return im.resize((round((x1 - x0) * ppm), round((z1 - z0) * ppm)), Image.LANCZOS, box=caja)


# ---------------------------------------------------------------- la tira del viaje: se corta por las medianeras, que es donde casan todas las cámaras
PPM, DESDE = 24, -42
portada = Image.open(CALLE / 'dia.webp').convert('RGBA')
trozos = [('solar', 276.9, 286.9, -42), ('nosotros', 251.3, 258.3, -32), ('solar', 258.3, 265.3, -25), (None, -18, 16.7, -18), ('servicios', 16.7, 48.2, 16.7)]
trozos += [('mantenimiento', 167.2, 190.9, 167.2), ('seguridad', 190.9, 209.9, 190.9), ('calidad', 209.9, 226.7, 209.9), ('contratar', 226.7, 240.9, 226.7), ('nosotros', 240.9, 258.3, 240.9), ('solar', 258.3, 288.9, 258.3)]
tira = Image.new('RGBA', (round((288.9 - DESDE) * PPM), round(ALTO * PPM)))
for sitio, x0, x1, donde in trozos:
    im = trozo(abre(f's-{sitio}-dia'), CENTRO[sitio], ANCHO, x0, x1, PPM) if sitio else trozo(portada, 0, ANCHO, x0, x1, PPM)
    tira.paste(im, (round((donde - DESDE) * PPM), 0))
for i, t in enumerate(TIENDAS):
    tira.paste(trozo(abre(f't-{t}-dia'), 51.7 + 7 * i, 7, 48.2 + 7 * i, 55.2 + 7 * i, PPM), (round((48.2 + 7 * i - DESDE) * PPM), 0))
for i, x in enumerate(range(0, tira.width, 48 * PPM)):      # en trozos de 48 m: de una pieza, el navegador tardaba medio segundo en prepararla
    guarda(tira.crop((x, 0, min(x + 48 * PPM, tira.width), tira.height)), f'tira-{i}', 48 * PPM, 62)

# la furgoneta de ImpactWere, sola (5,3 m de largo)
furgo = Image.open(CALLE / 'furgo.webp').convert('RGBA')
guarda(furgo.crop(furgo.getbbox()), 'furgo', 420, 78)

# ---------------------------------------------------------------- la calle del pie, de noche
PPM, Z0, Z1 = 38, -.62, 7.7
noche = Image.open(CALLE / 'noche1.webp').convert('RGBA')
piezas = [('inicio', noche, 0, ANCHO, 0, 7.4), ('servicios', 's', 0, 0, 0, 16.2), ('plantillas', abre('t-gimnasio-noche'), 0, 7, 0, 7)]
piezas += [(k, 's', 0, 0, 0, w) for k, w in (('mantenimiento', 9.6), ('seguridad', 12.0), ('calidad', 9.6), ('contratar', 7.4), ('nosotros', 10.4))]
pie, x, css = Image.new('RGBA', (round(sum(p[5] for p in piezas) * PPM), round((Z1 - Z0) * PPM))), 0, []
for nombre, im, centro, ancho, _, w in piezas:
    if im == 's':
        im, ancho = abre(f's-{nombre}-noche'), ANCHO
    pie.paste(trozo(im, centro, ancho, -w / 2, w / 2, PPM, Z0, Z1), (round(x * PPM), 0))
    css.append(f'.m-{nombre}{{--x:{x:.1f};--w:{w}}}')
    x += w
guarda(pie, 'pie', pie.width, 74)

# ---------------------------------------------------------------- las medidas
r = json.loads((DE / 's-mantenimiento-dia.json').read_text())['reloj']
css.append(f'.b-reloj{{left:{r[0]:.3%};top:{r[1]:.3%};width:{r[2] - r[0]:.3%};height:{r[3] - r[1]:.3%}}}')
f = DE / 'vitrina.json'
if f.exists():
    r = json.loads(f.read_text())['escaparate']
    css.append(f'.p-vitrina .cristal{{left:{r[0]:.3%};top:{r[1]:.3%};width:{r[2] - r[0]:.3%};height:{r[3] - r[1]:.3%}}}')
hoja = WEB / 'css' / 'barrio.css'
t = hoja.read_text(encoding='utf-8')
t, n = re.subn(r'(/\* medidas[^\n]*\n).*?(/\* fin medidas \*/)', lambda m: m[1] + '\n'.join(css) + '\n' + m[2], t, flags=re.S)
assert n == 1
hoja.write_text(t, encoding='utf-8', newline='\n')
