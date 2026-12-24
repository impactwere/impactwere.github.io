"""Pasa los renders de 3d/calle.py a los WebP que usa la portada (render/calle/).

  python 3d/calle-web.py <carpeta con los PNG>

De cada hora de la calle salen tres medidas en AVIF: <hora> (3000 px), <hora>-2000 y <hora>-m (los 16 m del centro, para el teléfono);
las dos últimas, también en WebP para los navegadores que no lo abren. Los locales de oficio llevan el nombre de su plantilla (PLANTILLAS[…].video en js/comun.js).

Lo que se mueve (si están sus PNG en la carpeta):
  fig-dia-*.png, fig-tarde-*.png   la gente y el coche (FIGURA=todas) → gente-dia.webp y gente-tarde.webp
  f-dia-sola.png, f-tarde-sola.png la franja de la calle sin nadie (GENTE=0 ZONA=…), que se pega sobre f-dia.png y f-tarde.png
  f-cerrada.png                    las persianas bajadas con la luz de la tarde (CERRADO=1) → persianas.webp
  m-<oficio>-NN.png                los fotogramas de cada oficio (MOVER=1) → m-<oficio>.webp
Las medidas de cada tira se escriben solas en css/calle.css y js/movil.js, entre las marcas «medidas» (no tocarlas a mano).
Lo que no esté en la carpeta se queda como estaba: se pueden rehacer solo unas piezas.
"""
import json
import pathlib
import re
import sys

import numpy as np
from PIL import Image, ImageFilter

DE = pathlib.Path(sys.argv[1])
WEB = pathlib.Path(__file__).parent.parent
A = WEB / 'render' / 'calle'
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


def grande(im, nombre, ancho, movil, calidad=78):
    """una hora de la calle: en AVIF, que pesa la mitad, a sus tres medidas; y en WebP, la mediana y la del teléfono, para quien no lo abra"""
    for sufijo, de, w in (('', im, ancho), ('-2000', im, 2000), ('-m', movil, 1240)):
        w = min(w, de.width)
        chica = de.resize((w, round(de.height * w / de.width)), Image.LANCZOS)
        chica.save(A / f'{nombre}{sufijo}.avif', quality=60, speed=4)
        print(nombre + sufijo, chica.size, f'{(A / f"{nombre}{sufijo}.avif").stat().st_size // 1024} KB (avif)')
        if sufijo:
            guarda(chica, nombre + sufijo, w, calidad)


def entre_marcas(archivo, nuevas):
    """cambia las líneas que empiezan igual y deja las demás"""
    f = WEB / archivo
    t = f.read_bytes().decode('utf-8')
    fin = '\r\n' if '\r\n' in t else '\n'
    dentro = re.search(r'/\* medidas[^\n]*\n(.*?)/\* fin medidas \*/', t, flags=re.S)
    clave = lambda x: re.match(r"\s*('[^']+'|[^{]+)", x)[1].strip()
    lineas = {clave(x): x for x in dentro[1].splitlines() if x.strip()}
    lineas.update((clave(x), x) for x in nuevas)
    if '};' in lineas:      # el cierre de TIRAS, siempre al final
        lineas['};'] = lineas.pop('};')
    nuevo = t[:dentro.start(1)] + ''.join(x + fin for x in lineas.values()) + t[dentro.end(1):]
    f.write_bytes(nuevo.encode('utf-8'))


def rampa(v, a, b):
    return np.clip((v - a) / (b - a), 0, 1)


def aclara(im):
    """la fachada negra de Atalaya, de noche, era más oscura que el cielo y parecía un agujero: lo más oscuro sube a un gris pizarra"""
    a = np.asarray(im.convert('RGBA'), dtype=np.float32).copy()
    a[..., :3] += (1 - rampa(a[..., :3].max(2), 0, 56))[..., None] * np.array([25, 23, 38], dtype=np.float32)
    return Image.fromarray(np.round(a.clip(0, 255)).astype(np.uint8))


def franja(im, f):
    """pega encima la franja renderizada aparte, con el borde de arriba difuminado"""
    if not f.exists():
        return im
    n = Image.open(f).convert('RGBA')
    x0, y0, x1, y1 = n.getbbox()
    filas = rampa(np.arange(im.height, dtype=np.float32), y0 + 2, y0 + 26) if y0 > 4 else np.ones(im.height, np.float32)
    m = Image.fromarray(np.round(np.repeat(filas[:, None], im.width, 1) * 255).astype(np.uint8))
    return Image.composite(n, im, m)


for hora in ('dia', 'tarde', 'noche0', 'noche1', 'amanecer'):
    f = DE / f'f-{hora}.png'
    if f.exists():
        im = franja(Image.open(f).convert('RGBA'), DE / f'f-{hora}-sola.png')
        if hora in ('tarde', 'noche0', 'amanecer'):
            im = violeta(im, hora)
        w = im.width
        medio = round(w * 16 / 36 / 2)
        grande(im, hora, w, im.crop((w // 2 - medio, 0, w // 2 + medio, im.height)))
for escena in ('escaparate', 'reparto', 'furgo', 'trastienda', 'cine'):
    f = DE / f'f-{escena}.png'
    if f.exists():
        im = Image.open(f).convert('RGBA')
        guarda(im, escena, im.width, 80)
for f in DE.glob('o-*.png'):
    im = Image.open(f).convert('RGBA')
    if f.stem == 'o-gimnasio':
        im = aclara(im)
    guarda(im, {'escuela': 'escuela-infantil'}.get(f.stem[2:], f.stem[2:]), im.width, 80)

# ---------------------------------------------------------------- lo que se mueve
css = []


def limpia(im, orilla=14):
    """quita el velo casi invisible del suelo y difumina la orilla del recorte, para que la sombra no acabe en una raya"""
    a = np.asarray(im, dtype=np.float32).copy()
    h, w = a.shape[:2]
    x, y = np.minimum(np.arange(w), w - 1 - np.arange(w)), np.minimum(np.arange(h), h - 1 - np.arange(h))
    a[..., 3] = np.clip((a[..., 3] - 9) * 255 / 246, 0, 255) * rampa(x, 0, orilla)[None, :] * rampa(y, 0, orilla)[:, None]
    return Image.fromarray(np.round(a).astype(np.uint8))


for hora in ('dia', 'tarde'):
    f = DE / f'fig-{hora}.json'
    if not f.exists():
        continue
    fichas, piezas, y = json.loads(f.read_text()), [], 0
    for n, d in fichas.items():
        im = limpia(Image.open(DE / f'fig-{hora}-{n}.png').convert('RGBA'))
        x0, y0, x1, y1 = im.getbbox()
        piezas.append((n, im.crop((x0, y0, x1, y1)), d['pie'][0] - x0, d['pie'][1] - y0, y))
        y += y1 - y0 + 2
    ancho = max(p[1].width for p in piezas)
    hoja = Image.new('RGBA', (ancho, y))
    for n, im, px, py, y0 in piezas:
        hoja.paste(im, (0, y0))
        quien = f'.f-{n[:-1]}.anda' if n.endswith('2') else f'.f-{n}'      # nombre2: a media zancada
        css.append(f'{quien} .{hora}{{--w:{im.width};--h:{im.height};--px:{px:.1f};--py:{py:.1f};--y:{y0}}}')
    hoja.save(A / f'gente-{hora}.webp', quality=82, method=6, alpha_quality=80)
    hoja.save(A / f'gente-{hora}.avif', quality=62, speed=4)
    css.append(f'.c-gente .{hora}{{--hoja:{ancho}}}')
    print('gente', hora, hoja.size, f"{(A / f'gente-{hora}.webp').stat().st_size // 1024} KB")

for nombre, clase, hora, web in (('cerrada', '.c-persianas', 'tarde', 'persianas'), ('amanecer-cerrado', '.alba', 'amanecer', 'persianas-alba')):
    f = DE / f'f-{nombre}.png'
    if not f.exists():
        continue
    im = violeta(Image.open(f).convert('RGBA'), hora)
    huecos = sorted((r for n, r in json.loads(f.with_suffix('.json').read_text()).items() if n.startswith('persiana')), key=lambda r: r[0])
    if clase == '.alba':
        huecos = [r for r in huecos if .4 < r[0] < .6]      # en el amanecer solo abre el del visitante
    t, l = min(r[1] for r in huecos) - .004, max(r[3] for r in huecos) + .004
    y0, y1 = round(t * im.height), round(l * im.height)
    t, l = y0 / im.height, (y1 - y0) / im.height
    guarda(im.crop((0, y0, im.width, y1)), web, im.width, 76)
    css.append(f'{clase}{{--a:{t:.5f};--l:{l:.5f}}}')
    for i, (a, b, c, d) in enumerate(huecos, 1):
        css.append(f'{clase} i:nth-child({i}){{--x:{a:.5f};--y:{(b - t) / l:.5f};--w:{c - a:.5f};--h:{(d - b) / l:.5f}}}')

tiras = {}
for f in sorted(DE.glob('m-*.json')):
    n = f.stem[2:]
    d = json.loads(f.read_text())
    if 'caja' not in d:
        continue
    x0, y0, x1, y1 = d['caja']
    fs = [np.asarray(Image.open(g).convert('RGBA').crop(d['caja']), dtype=np.float32) for g in sorted(DE.glob(f'm-{n}-[0-9][0-9].png'))]
    hoja = Image.new('RGBA', (x1 - x0, (y1 - y0) * len(fs)))
    orilla = 34 if n == 'optica' else 4     # el neón ilumina la pared entera: su recorte tiene que acabar sin que se note
    for i, a in enumerate(fs):   # solo lo que cambia respecto al primero, que es la imagen quieta
        dif = np.abs(a - fs[0]).max(axis=2)
        m = Image.fromarray(np.round(rampa(dif, 5, 13) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.6))
        if n == 'restaurante':      # detrás hay muchas cosas pequeñas y cada fotograma las dibuja un pelo distinto: solo cuenta lo que cambia en bloque
            bulto = Image.fromarray(((dif > 9) * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(6)).point(lambda v: 255 if v > 105 else 0).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(2))
            m = Image.fromarray((np.asarray(m, dtype=np.float32) * np.asarray(bulto, dtype=np.float32) / 255).astype(np.uint8))
        h, w = dif.shape
        x, y = np.minimum(np.arange(w), w - 1 - np.arange(w)), np.minimum(np.arange(h), h - 1 - np.arange(h))
        t = a.copy()
        t[..., 3] *= np.asarray(m, dtype=np.float32) / 255 * rampa(x, -1, orilla)[None, :] * rampa(y, -1, orilla)[:, None]
        hoja.paste(Image.fromarray(np.round(t).astype(np.uint8)), (0, i * (y1 - y0)))
    if n == 'gimnasio':
        hoja = aclara(hoja)
    n = {'escuela': 'escuela-infantil'}.get(n, n)
    hoja.save(A / f'm-{n}.webp', quality=80 if hoja.width * hoja.height < 400_000 else 58, method=6, alpha_quality=70)
    W, H = d['imagen']
    tiras[n] = [[round(v, 3) for v in (x0 / W * 100, y0 / H * 100, (x1 - x0) / W * 100, (y1 - y0) / H * 100)], len(fs), d['dura'], d['orden']]
    print('tira', n, hoja.size, f"{(A / f'm-{n}.webp').stat().st_size // 1024} KB")

if css:
    entre_marcas('css/calle.css', css)
if tiras:
    entre_marcas('js/movil.js', [f"  '{n}': {json.dumps(t)}," for n, t in tiras.items()])
