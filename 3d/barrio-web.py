"""Pasa los renders de 3d/barrio.py a los WebP de la calle de toda la web (render/barrio/).

  python 3d/barrio-web.py <carpeta con los PNG>

  s-<sitio>.png    la calle de cada página, a la hora azul: los 28 m de su portada (2600, 2000 y 1200 px) y -m y -m2, los 32 m del centro, para el teléfono (1240 y 1800 px).
                   En AVIF, y además en WebP la de 2000 y la del teléfono, para los navegadores que no lo abren
  t-<tienda>.png   los locales de la fila de Plantillas
  p-*.png, f-*.png, c-*.png, sastre, vitrina   las escenas de cerca
Con ellos se monta además pie.webp (la calle del pie). Las medidas se escriben solas en css/barrio.css, entre las marcas «medidas»
(no tocarlas a mano).
"""
import json
import pathlib
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DE = pathlib.Path(sys.argv[1])
WEB = pathlib.Path(__file__).parent.parent
A, CALLE = WEB / 'render' / 'barrio', WEB / 'render' / 'calle'
A.mkdir(parents=True, exist_ok=True)
ANCHO, ALTO, BASE = 36, 12.9, -2.75      # los metros que abarca el encuadre de la calle y la altura de su borde de abajo
PORTADA, MOVIL = (-18, 10), (-16, 16)  # lo que se ve en las portadas interiores, en metros desde el edificio (css/barrio.css)


def guarda(im, nombre, ancho, calidad=80):
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(A / f'{nombre}.webp', quality=calidad, method=6, alpha_quality=90)
    print(nombre, im.size, f'{(A / f"{nombre}.webp").stat().st_size // 1024} KB')


def ligera(im, nombre, ancho):
    """la misma, en AVIF"""
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(A / f'{nombre}.avif', quality=57, speed=4)


def grande(im, nombre, ancho, movil, calidad=80):
    """la foto de una portada: en AVIF, que pesa la mitad, a sus cinco medidas; y en WebP, la de 2000 y la del teléfono, para quien no lo abra"""
    for sufijo, de, w in (('', im, ancho), ('-2000', im, 2000), ('-1200', im, 1200), ('-m', movil, 1240), ('-m2', movil, 1800)):
        w = min(w, de.width)
        chica = de.resize((w, round(de.height * w / de.width)), Image.LANCZOS)
        chica.save(A / f'{nombre}{sufijo}.avif', quality=60, speed=4)
        print(nombre + sufijo, chica.size, f'{(A / f"{nombre}{sufijo}.avif").stat().st_size // 1024} KB (avif)')
        if sufijo in ('-2000', '-m'):
            guarda(chica, nombre + sufijo, w, calidad)


def abre(nombre):
    return Image.open(DE / f'{nombre}.png').convert('RGBA')


def brilla(im, fuerza=.42):
    """el resplandor de rótulos, faroles y escaparates; fuera de las casas, el halo se queda en el cielo de la página"""
    t = np.asarray(im).astype(np.float32) / 255
    a = t[..., 3:]
    luz = t[..., :3] * a
    vivo = luz * np.clip((luz.max(2, keepdims=True) - .74) / .26, 0, 1)
    capa = Image.fromarray((vivo * 255).astype(np.uint8))
    halo = sum(np.asarray(capa.filter(ImageFilter.GaussianBlur(im.width / d))).astype(np.float32) / 255 for d in (420, 105)) * fuerza
    suma = 1 - (1 - luz) * (1 - np.clip(halo, 0, 1))
    alfa = np.maximum(a, np.clip(halo.max(2, keepdims=True), 0, 1))
    return Image.fromarray((np.concatenate([suma / np.maximum(alfa, 1e-4), alfa], 2).clip(0, 1) * 255).astype(np.uint8))


def bordes(im):
    """la luz del borde izquierdo y del derecho, fila a fila"""
    t = np.asarray(im.convert('RGB')).astype(np.float32)
    n = round(im.width * .03)
    liso = lambda c: np.stack([np.convolve(np.pad(c[:, k], 12, mode='edge'), np.ones(25) / 25, 'valid') for k in range(3)], 1)
    return liso(t[:, :n].mean(1)), liso(t[:, -n:].mean(1))


def casa_suelo(im, meta):
    """cada local ilumina su acera y se ha hecho por separado: se llevan los bordes del suelo a la misma luz, para que no se note la junta"""
    t = np.asarray(im).astype(np.float32)
    alto, ancho = t.shape[:2]
    entra = np.clip((np.arange(alto) / alto - .765) / .035, 0, 1)[:, None, None]      # de la acera para abajo
    x = np.linspace(0, 1, ancho)[None, :, None]
    cerca = lambda d: (lambda u: u * u * (3 - 2 * u))(np.clip(1 - d / .34, 0, 1))
    izq, der = bordes(im)
    gana = 1 + entra * (cerca(x) * ((meta / np.maximum(izq, 1)).clip(.5, 1.8)[:, None] - 1) + cerca(1 - x) * ((meta / np.maximum(der, 1)).clip(.5, 1.8)[:, None] - 1))
    t[..., :3] = (t[..., :3] * gana).clip(0, 255)
    return Image.fromarray(t.astype(np.uint8))


TIENDAS = sorted(DE.glob('t-*.png'))
# si solo se rehacen unos pocos, la luz de la acera es la de los que ya están en la web (sin volver a medir los que se rehacen)
_medidos = TIENDAS if len(TIENDAS) > 9 else [f for f in sorted(A.glob('t-*.webp')) if f.stem not in {x.stem for x in TIENDAS}]
def _a_medida(f):
    im = Image.open(f)
    return im if len(TIENDAS) > 9 else im.resize(Image.open(TIENDAS[0]).size, Image.LANCZOS)
SUELO = np.mean([b for f in _medidos for b in bordes(_a_medida(f))], 0) if TIENDAS else None


def convierte(f):
    n = f.stem
    hecha = A / (f'{n[2:]}.avif' if n.startswith('s-') else f'{n}.webp')
    if hecha.exists() and hecha.stat().st_mtime > f.stat().st_mtime:
        return      # ya está al día
    im = brilla(Image.open(f).convert('RGBA'))
    if n.startswith('s-'):
        k = im.width / ANCHO
        corta = lambda x: im.crop((round((x[0] + ANCHO / 2) * k), 0, round((x[1] + ANCHO / 2) * k), im.height))
        grande(corta(PORTADA), n[2:], 2600, corta(MOVIL))
    elif n.startswith('t-'):
        im = casa_suelo(im, SUELO)
        guarda(im, n, 700, 80)
        ligera(im, n, 700)
    else:
        im = Image.alpha_composite(Image.new('RGBA', im.size, '#100926'), im)      # donde se ve cielo, el de la noche de los apartados
        guarda(im.convert('RGB'), n, {'p': 960, 'f': 1120, 'c': 800}.get(n[0] if n[1] == '-' else '', 1920), 80)
        if n[:2] in ('p-', 'f-', 'c-'):
            guarda(im.convert('RGB'), n + '-400', 400, 78)      # la del teléfono, donde se ve a unos 120 px (srcset)


with ThreadPoolExecutor(6) as varios:
    list(varios.map(convierte, sorted(DE.glob('*.png'))))


def trozo(im, centro, ancho, x0, x1, ppm, z0=BASE, z1=BASE + ALTO):
    """de una imagen centrada en `centro` (metros de la calle), lo que va de x0 a x1 y de z0 a z1"""
    k = im.width / ancho
    alto = im.height / k
    caja = ((x0 - centro + ancho / 2) * k, max(0, BASE + alto - z1) * k, (x1 - centro + ancho / 2) * k, min(im.height, (BASE + alto - z0) * k))
    return im.resize((round((x1 - x0) * ppm), round((z1 - z0) * ppm)), Image.LANCZOS, box=caja)


# la foto de la web de muestra («Monta tu web», en Servicios): el escaparate del último dibujo de Contratar
if (DE / 'f-3.png').exists():
    im = abre('f-3'); k = im.width / 1120
    guarda(Image.alpha_composite(Image.new('RGBA', im.size, '#100926'), im).convert('RGB').crop(tuple(round(v * k) for v in (124, 354, 560, 602))), 'tu-negocio', 596)


# ---------------------------------------------------------------- la calle del pie, de noche
if not (DE / 's-mantenimiento.png').exists():
    sys.exit('sin las portadas no se rehace la calle del pie: se queda como estaba')
PPM, Z0, Z1 = 38, -.62, 7.7
noche = Image.open(CALLE / 'noche1.avif').convert('RGBA')
piezas = [('inicio', noche, 0, ANCHO, 0, 7.4), ('servicios', 's', 0, 0, 0, 16.2), ('plantillas', abre('t-gimnasio'), 0, 7, 0, 7)]
piezas += [(k, 's', 0, 0, 0, w) for k, w in (('mantenimiento', 9.6), ('seguridad', 12.0), ('calidad', 9.6), ('nightwere', 7.4), ('nosotros', 10.4))]
pie, x, css = Image.new('RGBA', (round(sum(p[5] for p in piezas) * PPM), round((Z1 - Z0) * PPM))), 0, []
for nombre, im, centro, ancho, _, w in piezas:
    if im == 's':
        im, ancho = abre(f's-{nombre}'), ANCHO
    pie.paste(trozo(im, centro, ancho, -w / 2, w / 2, PPM, Z0, Z1), (round(x * PPM), 0))
    css.append(f'.m-{nombre}{{--x:{x:.1f};--w:{w}}}')
    x += w
# encendido, un edificio enseñaba lo que asoma de sus vecinos (chimeneas, un poste, media torre): por encima de su propio tejado, cielo.
# Por edificio, en metros: (de, a, altura del tejado al empezar, al acabar), con el 0 en su borde izquierdo y la altura desde la acera
CIELO = {'inicio': [(0, .26, 4.9, 4.9), (.26, 7.1, 5.33, 5.33), (7.1, 7.4, 4.9, 4.9)], 'servicios': [(0, .06, 4.86, 4.86), (15.92, 16.2, 4.86, 4.86)],
         'mantenimiento': [(0, .5, 5.16, 5.16), (9.02, 9.6, 5.16, 5.16)], 'seguridad': [(0, .76, 5.05, 5.36), (11.28, 12, 5.36, 5.05)],
         'calidad': [(0, .26, 5.79, 5.79), (.26, .56, 6.03, 6.03), (9.04, 9.32, 6.03, 6.03), (9.32, 9.6, 5.79, 5.79)],
         'nightwere': [(0, .42, 4.6, 4.6), (6.98, 7.4, 4.6, 4.6)],
         'nosotros': [(0, .29, 6.48, 6.48), (.29, .62, 6.71, 6.71), (9.8, 10.1, 6.71, 6.71), (10.1, 10.4, 6.48, 6.48)]}
hueco, x = ImageDraw.Draw(tapa := Image.new('L', pie.size, 255)), 0
for nombre, *_, w in piezas:
    for a, b, za, zb in CIELO.get(nombre, []):
        a, b = round((x + a) * PPM), round((x + b) * PPM) - 1
        hueco.polygon([(a, 0), (b, 0), (b, (Z1 - zb) * PPM), (a, (Z1 - za) * PPM)], fill=0)
    x += w
pie.putalpha(ImageChops.multiply(pie.getchannel('A'), tapa))
guarda(pie, 'pie', pie.width, 74)
ligera(pie, 'pie', pie.width)

# ---------------------------------------------------------------- las medidas
r = json.loads((DE / 's-mantenimiento.json').read_text())['reloj']
k = ANCHO / (PORTADA[1] - PORTADA[0])
css.append(f'.b-reloj{{left:{r[0] * k:.3%};top:{r[1]:.3%};width:{(r[2] - r[0]) * k:.3%};height:{r[3] - r[1]:.3%}}}')
hoja = WEB / 'css' / 'barrio.css'
t = hoja.read_text(encoding='utf-8')
dentro = re.search(r'/\* medidas[^\n]*\n(.*?)/\* fin medidas \*/', t, flags=re.S)
lineas = {x.split('{')[0]: x for x in dentro[1].splitlines() + css}      # lo que no se ha rehecho se queda como estaba
t = t[:dentro.start(1)] + ''.join(x + '\n' for x in lineas.values()) + t[dentro.end(1):]
hoja.write_text(t, encoding='utf-8', newline='\n')
