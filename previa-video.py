"""Monta los dos vídeos de una plantilla con las pantallas que ha grabado previa-video.mjs (lo llama él): python previa-video.py <carpeta de la grabación>

- video/<oficio>.mp4     1920×1080 · su local de la calle, la web a pantalla llena, la charla en un móvil y el panel, con la cámara en la fila de la clienta
- video/<oficio>-m.mp4   1080×1920 · lo mismo para quien lo ve en el móvil: todo pasa en el móvil, grande y con el rótulo arriba
y con ellos sus portadas (.jpg) y las miniaturas de la barra de avance (una cada 3 s, en mosaico de 10 columnas).
Los dos cuentan lo mismo que el vídeo de Inicio y con sus mismas letras: título que entra palabra a palabra, se queda quieto y se va."""
import io, json, math, os, pathlib, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

TMP = pathlib.Path(sys.argv[1]); H = json.loads((TMP / 'hoja.json').read_text(encoding='utf8')); O, FPS = H['oficio'], H['fps']
BANDA = pathlib.Path(os.environ.get('BANDA', '../../Plantillas/BASE_plantilla-citas'))
FILA = ['suplementos', 'moda', 'gimnasio', 'autoescuela', 'restaurante', 'peluqueria', 'estetica', 'fisioterapia', 'dental', 'veterinaria', 'clinica', 'academia', 'optica', 'taller', 'escuela', 'inmobiliaria', 'asesoria', 'alimentacion', 'perfumeria']
LOCAL = {'escuela-infantil': 'escuela'}.get(O, O).removeprefix('tienda-')
TITULO, NORMAL, NEGRITA = 'fonts/bfdc8b35737e.woff2', 'fonts/320109902245.woff2', 'fonts/05dadf003f27.woff2'
CREMA, TINTA, CLARO, LILA = (255, 248, 239), (26, 18, 48), (246, 243, 255), (217, 207, 240)


# ---------------------------------------------------------------- tiempos
def entre(t, a, b): return max(0., min(1., (t - a) / (b - a)))
def sale3(k): return 1 - (1 - k) ** 3
def expo(k): return 1 if k >= 1 else 1 - 2 ** (-10 * k)
def suave(k): return 4 * k ** 3 if k < .5 else 1 - (2 - 2 * k) ** 3 / 2


# ---------------------------------------------------------------- letras
def letra(f, tam):
    x = ImageFont.truetype(f, tam)
    if f == TITULO: x.set_variation_by_axes([96, 800])
    return x


def palabra(p, f, color, sep):
    """una palabra en su imagen, con el espacio entre letras del diseño"""
    e = sep * f.size; x, xs = 0., []
    for i, c in enumerate(p):
        xs.append(x); x += (f.getlength(p[i:i + 2]) - f.getlength(p[i + 1]) if i + 1 < len(p) else f.getlength(c)) + e
    im = Image.new('RGBA', (math.ceil(x - e) + 12, round(f.size * 1.36)), color + (0,)); d = ImageDraw.Draw(im)
    for c, a in zip(p, xs): d.text((a + 4, 0), c, font=f, fill=color + (255,))
    return im, x - e


def parte(t, f, sep, ancho):
    """en las menos líneas que quepan, y lo más parejas posible"""
    if '|' in t: return t.split('|')
    ps = t.split(' '); mide = lambda l: sum(palabra_ancho(p, f, sep) for p in l) + (len(l) - 1) * f.getlength(' ')
    for n in range(1, len(ps) + 1):
        mejor = None
        def corta(resto, k, hechas):
            nonlocal mejor
            if k == 1:
                l = hechas + [resto]; m = max(mide(x) for x in l)
                if m <= ancho and (mejor is None or m < mejor[0]): mejor = (m, l)
                return
            for i in range(1, len(resto) - k + 2): corta(resto[i:], k - 1, hechas + [resto[:i]])
        corta(ps, n, [])
        if mejor: return [' '.join(x) for x in mejor[1]]
    return ps


def palabra_ancho(p, f, sep): return f.getlength(p) + sep * f.size * len(p)


def pega(im, s, x, y, a=1.):
    if a <= .004: return
    m = s.getchannel('A'); im.paste(s, (round(x), round(y)), m if a >= .996 else m.point([round(v * a) for v in range(256)]))


class Rotulo:
    """título y frase; caja: crema para ponerlo encima de una pantalla"""
    def __init__(s, t, x, y, ancho, tam, tam2, centro=False, medio=False, caja=False, arriba=False, color=CLARO, color2=LILA):
        f, g = letra(TITULO, tam), letra(NORMAL, tam2); s.ps, s.caja = [], None
        ls, alto = parte(t[0], f, -.035, ancho), round(tam * 1.04); sub = parte(t[1], g, 0, ancho) if len(t) > 1 and t[1] else []; alto2 = round(tam2 * 1.34)
        total = len(ls) * alto + (round(tam2 * .62) + len(sub) * alto2 if sub else 0)
        an = lambda l, q, e: sum(palabra_ancho(p, q, e) for p in l.split(' ')) + l.count(' ') * q.getlength(' ')
        if caja:
            w = max([an(l, f, -.035) for l in ls] + [an(l, g, 0) for l in sub]) + 76; h = total + 58; s.caja = tarjeta(round(w), round(h)); x, y = x - w, 48 if arriba else y - h; s.cx, s.cy = x - 40, y - 24; x, y = x + 38, y + 24
        if medio: y -= total / 2
        k = 0
        for grupo, q, e, c, al in ((ls, f, -.035, color, alto), (sub, g, 0, color2, alto2)):
            for l in grupo:
                cx = x + (ancho - an(l, q, e)) / 2 if centro else x
                for p in l.split(' '):
                    im, w = palabra(p, q, c, e); s.ps.append((im, cx - 4, y, k if q is f else None)); cx += w + q.getlength(' ') + e * q.size
                    if q is f: k += 1
                y += al
            y += round(tam2 * .62)
        s.n = k

    def pinta(s, im, t, fuera=1e9):
        """t: segundos desde que entra · fuera: cuándo se va"""
        if t < 0 or t > fuera + .2: return
        f = 1 - entre(t, fuera, fuera + .2)
        if s.caja: k = sale3(entre(t, 0, .3)); pega(im, s.caja, s.cx, s.cy + 18 * (1 - k), k * f)
        for spr, x, y, i in s.ps:
            a = entre(t, 0 if s.caja else (.07 * i if i is not None else .07 * s.n + .06), (0 if s.caja else (.07 * i if i is not None else .07 * s.n + .06)) + .28); a = sale3(a)
            pega(im, spr, x, y + (18 if s.caja else 24) * (1 - a), a * f)


def redondo(w, h, r, k=3):
    m = Image.new('L', (w * k, h * k)); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * k - 1, h * k - 1), r * k, fill=255); return m.resize((w, h), Image.LANCZOS)


def tarjeta(w, h, color=CREMA, r=26, sombra=.42):
    s = Image.new('RGBA', (w + 80, h + 80)); m = Image.new('L', s.size); m.paste(redondo(w, h, r), (40, 48)); m = m.filter(ImageFilter.GaussianBlur(18)).point([round(v * sombra) for v in range(256)])
    s.paste((6, 4, 20, 255), (0, 0), m); s.putalpha(m); s.paste(color + (255,), (40, 24), redondo(w, h, r)); return s


# ---------------------------------------------------------------- la calle
def tira():
    i = FILA.index(LOCAL); n = len(FILA); t = Image.new('RGBA', (3500, 1290))
    for k in range(-2, 3): t.paste(Image.open(f'render/barrio/t-{FILA[(i + k) % n]}.avif').convert('RGBA'), ((k + 2) * 700, 0))
    return t


def cielo(W, A):
    c = [(0, (18, 11, 50)), (.42, (52, 26, 98)), (.68, (128, 66, 134)), (.86, (221, 132, 112)), (1, (221, 132, 112))]; y = np.linspace(0, 1, A)
    g = np.stack([np.interp(y, [p for p, _ in c], [v[j] for _, v in c]) for j in range(3)], 1); return Image.fromarray(np.repeat(g[:, None], W, 1).round().astype(np.uint8))


TIRA = tira(); PX, PY = 1400 + 252, 868      # el escaparate del local, en píxeles de la tira: por ahí se entra


def calle(fondo, z, cx, cy, W, A):
    """la fila de locales: z, píxeles de pantalla por píxel de tira; (cx, cy), qué punto de la tira cae en el centro"""
    im = fondo.copy(); x0, y0, x1, y1 = cx - W / 2 / z, cy - A / 2 / z, cx + W / 2 / z, cy + A / 2 / z
    a, b, c, d = max(0, x0), max(0, y0), min(3500, x1), min(1290, y1); w, h = round((c - a) * z), round((d - b) * z)
    s = TIRA.resize((w, h), Image.BILINEAR if z > 1.2 else Image.LANCZOS, box=(a, b, c, d)); im.paste(s, (round((a - x0) * z), round((b - y0) * z)), s); return im


def interior(W, A):
    """el local, desenfocado y en penumbra: el fondo de la charla"""
    z = W / 1500 if W > A else W / 760; im = calle(cielo(W, A), z, PX + 98, PY - 60, W, A).filter(ImageFilter.GaussianBlur(26)); return Image.blend(im, Image.new('RGB', (W, A), (14, 8, 38)), .76)


# ---------------------------------------------------------------- el móvil
class Movil:
    def __init__(s, w, h, x, y):
        s.w, s.h, s.x, s.y = w, h, x, y; b, r = 13, round(w * .085); s.m = redondo(w, h, r); W2, H2 = w + 2 * b, h + 2 * b
        s.marco = Image.new('RGBA', (W2 + 160, H2 + 160)); m = Image.new('L', s.marco.size); m.paste(redondo(W2, H2, r + b), (80, 104)); m = m.filter(ImageFilter.GaussianBlur(34)).point([round(v * .7) for v in range(256)])
        s.marco.paste((3, 2, 14, 255), (0, 0), m); s.marco.putalpha(m); s.marco.paste((78, 66, 124, 255), (80, 80), redondo(W2, H2, r + b)); s.marco.paste((20, 15, 36, 255), (83, 83), redondo(W2 - 6, H2 - 6, r + b - 3)); s.b = b

    def pinta(s, im, pantalla, dy=0, otra=None, k=1, marco=True):
        """otra: la pantalla que llega por la derecha (k, de 0 a 1) · marco=False si el fondo ya lo trae pintado (es lo que más tarda)"""
        if marco: pega(im, s.marco, s.x - s.b - 80, s.y - s.b - 80 + dy)
        p = pantalla.resize((s.w, s.h), Image.LANCZOS)
        if otra is not None and k < 1: q = otra.resize((s.w, s.h), Image.LANCZOS); d = round(s.w * (1 - k)); p.paste(q, (d, 0))
        elif otra is not None: p = otra.resize((s.w, s.h), Image.LANCZOS)
        im.paste(p, (s.x, round(s.y + dy)), s.m)


def pantalla(pista, i):
    return Image.open(TMP / pista / f'{i:05d}.jpg').convert('RGB')


def tramo(a, b): return H['tramos'][a][0], H['tramos'][a][1], H['tramos'][b][1]


# ---------------------------------------------------------------- montaje
def monta(vertical):
    W, A = (1080, 1920) if vertical else (1920, 1080); sonidos = []; nf = 0; portada = [None]
    salida = f'video/{O}{"-m" if vertical else ""}.mp4'; sordo = TMP / f'mudo{int(vertical)}.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{A}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '27' if vertical else '25', '-pix_fmt', 'yuv420p', '-threads', '4', str(sordo)], stdin=subprocess.PIPE)

    def suelta(im):
        nonlocal nf
        if im.size != (W, A): im = im.resize((W, A), Image.LANCZOS)
        ff.stdin.write(im.tobytes()); nf += 1

    def pasa(a, b, frame):
        """un tramo grabado: frame(imagen de la pantalla, i, segundos) da el fotograma; anota sus sonidos"""
        pista, i0, i1 = tramo(a, b); sonidos.extend({'k': s['k'], 't': round((nf + s['f'] - i0) * 1000 / FPS)} for s in H['sonidos'] if s['pista'] == pista and i0 <= s['f'] < i1)
        for i in range(i0, i1): suelta(frame(pantalla(pista, i), i - i0, (i - i0) / FPS))

    def rotulos(a, b, **k):
        """los del tramo, con su momento de entrar y de irse"""
        pista, i0, i1 = tramo(a, b); r = [x for x in H['rotulos'] if x['pista'] == pista and i0 <= x['f'] < i1]
        return [(Rotulo(x['t'], arriba=x.get('arriba', False), **k), (x['f'] - i0) / FPS, x.get('d') or ((r[j + 1]['f'] if j + 1 < len(r) else i1 + 99) - x['f']) / FPS - .2) for j, x in enumerate(r)]

    def pon(im, rs, t):
        for r, a, d in rs: r.pinta(im, t - a, d)
        return im

    # ---- 1 · su local, en la calle; la cámara entra por el escaparate
    fondo = cielo(W, A); z0 = 1.28 if vertical else .62; suelo = 1290 + (-70 if vertical else -46); cx0, cy0 = 1750, suelo - A / 2 / z0
    r = Rotulo([f'Así sería|{H["tu"]}', f'{H["marca"]} es un negocio de ejemplo'], (60 if vertical else 160), (150 if vertical else 84), W - (120 if vertical else 320), 104 if vertical else 124, 44 if vertical else 40, centro=True)
    T1, ENTRA = 2.55, 1.95; oscuro = interior(W, A); sonidos.append({'k': 'escena', 't': 120})
    movil = Movil(846, 1504, 117, 372) if vertical else Movil(576, 1024, 1190, 34)
    puesto = oscuro.copy(); pega(puesto, movil.marco, movil.x - movil.b - 80, movil.y - movil.b - 80)      # el fondo con el móvil ya en su sitio
    primera = None if vertical else tramo('web', 'wfin')
    for i in range(round(T1 * FPS)):
        t = i / FPS; k = entre(t, ENTRA, T1 + .1) ** 2.2; z = z0 * (1 + .035 * t) * (1 + 3.2 * k); f = min(1, k * 2.4) if k else 0; f = suave(f)
        cyz = suelo - A / 2 / (z0 * (1 + .035 * t)); im = calle(fondo, z, cx0 + (PX - cx0) * f, cyz + (PY - cyz) * f, W, A); r.pinta(im, t - .1, ENTRA - .15)
        if vertical and k: im = Image.blend(im, oscuro, suave(entre(t, ENTRA + .1, T1)))
        if i == round(1.5 * FPS): portada[0] = im.copy()
        if not vertical:
            q = suave(entre(t, ENTRA + .12, T1)); 
            if q > 0:      # la web sale del escaparate y llena la pantalla
                w0, h0 = 330 * z, 186 * z; w, h = round(min(W, w0 + (W - w0) * q)), round(min(A, h0 + (A - h0) * q)); p = pantalla(primera[0], primera[1]).resize((w, h), Image.BILINEAR); im.paste(p, (round((W - w) / 2), round((A - h) / 2)), redondo(w, h, max(1, round(26 * (1 - q))), 1).point([round(v * entre(q, 0, .15)) for v in range(256)]))
        suelta(im)
    # ---- 2 · la web
    ops = dict(x=60, y=112, ancho=960, tam=84, tam2=40, centro=True) if vertical else None
    if vertical:
        rs = rotulos('mweb', 'chat', **ops)
        pasa('mweb', 'chat', lambda p, i, t: pon((im := (oscuro if t < .7 else puesto).copy(), movil.pinta(im, p, 1500 * (1 - expo(entre(t, 0, .7))), marco=t < .7))[0], rs, t))
    else:
        rs = rotulos('web', 'wfin', x=W - 48, y=A - 48, ancho=900, tam=54, tam2=31, caja=True, color=TINTA, color2=(74, 63, 99)); ultima = [None]
        def f(p, i, t): im = p if p.size == (W, A) else p.resize((W, A), Image.LANCZOS); pon(im, rs, t); ultima[0] = im; return im
        pasa('web', 'wfin', f); sonidos.append({'k': 'escena', 't': round(nf * 1000 / FPS)})
    # ---- 3 · la charla con el asistente
    rs = rotulos('chat', 'mpanel', **(ops or dict(x=130, y=A // 2 - 10, ancho=940, tam=116, tam2=42, medio=True)))
    ult = [None]
    def f(p, i, t):
        quieto = vertical or t > .75; im = puesto.copy() if quieto else oscuro.copy() if t > .4 else Image.blend(ultima[0], oscuro, suave(entre(t, 0, .4))); movil.pinta(im, p, 0 if quieto else 1100 * (1 - expo(entre(t, .05, .75))), marco=not quieto); ult[0] = p; return pon(im, rs, t)
    pasa('chat', 'mpanel', f)
    # ---- 4 · el panel, con la cita dentro
    antes = ult[0]
    if vertical:
        rs = rotulos('mpanel', 'mfin', **ops); pasa('mpanel', 'mfin', lambda p, i, t: pon((im := puesto.copy(), movil.pinta(im, antes, 0, p, suave(entre(t, 0, .4)), marco=False))[0], rs, t))
    else:
        rs = rotulos('panel', 'pfin', x=W - 48, y=A - 48, ancho=900, tam=54, tam2=31, caja=True, color=TINTA, color2=(74, 63, 99)); base = oscuro.copy(); movil.pinta(base, antes)
        def f(p, i, t):
            p = p if p.size == (W, A) else p.resize((W, A), Image.LANCZOS); k = expo(entre(t, 0, .55))
            if k < 1: im = base.copy(); im.paste(p, (round(W * (1 - k)), 0)); p = im
            ult[0] = p; return pon(p, rs, t)
        sonidos.append({'k': 'escena', 't': round(nf * 1000 / FPS)}); pasa('panel', 'pfin', f)
    # ---- 5 · el cierre, otra vez en la calle
    if vertical: fin0 = oscuro.copy(); movil.pinta(fin0, pantalla('m', H['tramos']['mfin'][1] - 1)); pon(fin0, rs, (tramo('mpanel', 'mfin')[2] - tramo('mpanel', 'mfin')[1]) / FPS)
    else: fin0 = ult[0]
    z = .86 if vertical else .62; baja = 330 if vertical else 330; som = np.linspace(1, 0, A)[:, None] ; noche = Image.fromarray((np.clip((1.25 - np.linspace(0, 1.55, A)), 0, 1) * 235).astype(np.uint8)[:, None].repeat(W, 1))
    r = Rotulo([f'{H.get("cierra", "Tu web y tu asistente,")}{"" if vertical else "|"}{" " if vertical else ""}{H["cierre"]}'], (70 if vertical else 160), (200 if vertical else 84), W - (140 if vertical else 320), 112 if vertical else 116, 40, centro=True)
    bw, bh = (760, 124) if vertical else (700, 112); boton = tarjeta(bw, bh, (122, 40, 236), 34, .5); rb = Rotulo(['Pide tu demo gratis'], W / 2 - bw / 2, 0, bw, 62 if vertical else 56, 30, centro=True); by = 640 if vertical else 372
    for j, q in enumerate(rb.ps): rb.ps[j] = (q[0], q[1], by + (bh - (62 if vertical else 56) * 1.3) / 2 - 4, 0)
    ru = Rotulo(['', 'impactwere.com'], 0, by + bh - (50 if vertical else 42), W, 40, 48 if vertical else 44, centro=True, color2=CLARO); sonidos.append({'k': 'escena', 't': round(nf * 1000 / FPS) + 60})
    for i in range(round(3.6 * FPS)):
        t = i / FPS; im = calle(fondo, z * (1 + .012 * t), 1750, suelo - (A / 2 + baja) / z + baja * 0, W, A); im.paste((12, 7, 34), (0, 0), noche); r.pinta(im, t - .15)
        k = sale3(entre(t, .85, 1.2)); pega(im, boton, W / 2 - bw / 2 - 40, by - 24 + 16 * (1 - k), k); rb.pinta(im, t - .95); ru.pinta(im, t - 1.05)
        if t < .35: im = Image.blend(fin0, im, suave(t / .35))
        suelta(im)
    ff.stdin.close(); ff.wait(); seg = nf / FPS
    # ---- el sonido, la portada y las miniaturas
    sonidos.sort(key=lambda s: s['t']); (TMP / 'sonidos.json').write_text(json.dumps({'duracion': round(seg * 1000), 'sonidos': sonidos})); wav = TMP / 'banda.wav'
    subprocess.run([sys.executable, str(BANDA / 'scripts/video/audio4.py'), str(TMP / 'sonidos.json'), str(BANDA / 'video/sfx'), str(wav)], check=True, stdout=subprocess.DEVNULL)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(sordo), '-i', str(wav), '-c:v', 'copy', '-af', 'loudnorm=I=-20:TP=-2:LRA=9', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-t', f'{seg:.3f}', '-movflags', '+faststart', salida], check=True)
    portada[0].resize((540, 960) if vertical else (960, 540), Image.LANCZOS).save(salida.replace('.mp4', '.jpg'), quality=84, optimize=True, progressive=True)
    if not vertical: subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', salida, '-vf', f'fps=1/3,scale=192:108,tile=10x{math.ceil(seg / 30)}', '-frames:v', '1', '-q:v', '5', f'video/miniaturas/{O}.jpg'], check=True)
    print(f'  {salida} · {seg:.1f} s · {os.path.getsize(salida) >> 10} KB')


for v in (False, True):
    if len(sys.argv) < 3 or sys.argv[2] == ('vertical' if v else 'apaisado'): monta(v)
