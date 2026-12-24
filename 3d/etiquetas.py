# Las etiquetas de los productos de las tiendas de ejemplo, dibujadas con las letras de cada tienda. Las usa 3d/productos.py.
#   python 3d/etiquetas.py <carpeta de trabajo> [producto…]     deja <carpeta>/et/<producto>.png y <carpeta>/productos.json
# Marcas inventadas. Nada de sellos oficiales (DOP, IGP, «bio», medallas): son productos que no existen.
import io, json, os, re, sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL, SOLO = sys.argv[1], sys.argv[2:]
os.makedirs(f'{SAL}/et', exist_ok=True)


# ---------------------------------------------------------------- letras: las mismas woff2 de la web, pasadas a ttf en memoria
_css, _ttf = {}, {}
def letra(css, familia, peso, px):
    if css not in _css: _css[css] = re.findall(r'@font-face\s*{(.*?)}', open(f'{RAIZ}/fonts/{css}', encoding='utf8').read(), re.S)
    hay = []   # (distancia al peso pedido, archivo): si la web no carga ese peso, el más cercano
    for b in _css[css]:
        f = re.search(r"font-family:\s*'?([^;']+)", b).group(1); p = [int(x) for x in re.search(r'font-weight:\s*([\d ]+)', b).group(1).split()]
        if f == familia and 'italic' not in b and 'U+0000-00FF' in b: hay.append((0 if p[0] <= peso <= p[-1] else min(abs(peso - x) for x in p), re.search(r'([0-9a-f]+\.woff2)', b).group(1)))
    if hay:
        w = min(hay)[1]
        if w not in _ttf: t = TTFont(f'{RAIZ}/fonts/{w}'); t.flavor = None; m = io.BytesIO(); t.save(m); _ttf[w] = (m.getvalue(), [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in t['fvar'].axes] if 'fvar' in t else [])
        dat, ejes = _ttf[w]; l = ImageFont.truetype(io.BytesIO(dat), px)
        if ejes: l.set_variation_by_axes([min(z, max(a, peso if e == 'wght' else 60 if e == 'opsz' else d)) for e, a, d, z in ejes])
        return l
    raise SystemExit(f'no está la letra {familia} {peso}')

BARLOW = lambda p, px: letra('barlow-condensed_barlow-7eff9d.css', 'Barlow Condensed', p, px)
FRAUN = lambda p, px: letra('fraunces_dm-sans-167fe0.css', 'Fraunces', p, px)
CORM = lambda p, px: letra('cormorant-garamond_jost-54d5e7.css', 'Cormorant Garamond', p, px)
JOST = lambda p, px: letra('cormorant-garamond_jost-54d5e7.css', 'Jost', p, px)
BRIC = lambda p, px: letra('bricolage-grotesque-730b55.css', 'Bricolage Grotesque', p, px)


# ---------------------------------------------------------------- útiles
def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mez(a, b, t): a, b = rgb(a) if isinstance(a, str) else a, rgb(b) if isinstance(b, str) else b; return tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def luz(c): c = rgb(c) if isinstance(c, str) else c; return sum(k * (x / 255) ** 2.2 for k, x in zip((.2126, .7152, .0722), c))
def sobre(c, claro='#fffaf0', oscuro='#1d1a16'): return claro if luz(c) < .3 else oscuro
def cabe(fn, peso, txt, ancho, tope):
    """el tamaño más grande al que cabe la línea más larga"""
    px = tope
    while px > 12 and max(fn(peso, px).getlength(x) for x in txt) > ancho: px -= 3
    return px
def pon(d, x, y, txt, l, c, ancla='mt', tr=0):
    """y es el alto de las mayúsculas sin tilde: así «Á» no baja la línea"""
    y -= l.getbbox('H', anchor='ls')[1]; ancla = ancla[0] + 's'
    if not tr: d.text((x, y), txt, font=l, fill=c, anchor=ancla); return
    an = sum(l.getlength(k) for k in txt) + tr * (len(txt) - 1); x0 = x - an / 2 if ancla[0] == 'm' else x
    for k in txt: d.text((x0, y), k, font=l, fill=c, anchor='ls'); x0 += l.getlength(k) + tr
def pila(d, x, y, lineas, fn, peso, px, c, ancla='mt', inter=.92, tr=0):
    for t in lineas: pon(d, x, y, t, fn(peso, px), c, ancla, tr); y += px * inter
    return y


# ---------------------------------------------------------------- una mano por marca. ancho y alto en px; lo que se lee, en el 56 % central
def forja(W, H, col, tit, sub, peso, marca, acento=None):
    im = Image.new('RGB', (W, H), rgb(col)); d = ImageDraw.Draw(im); c = '#ffffff' if luz(col) < .42 else '#17191c'; ac = acento or c
    u = W * (.3 if W > H else .42); x = W / 2 - u; an = 2 * u
    d.rectangle((0, H * .80, W, H), fill=mez(col, '#000000', .42)); d.polygon([(0, H * .80), (W, H * .80), (W, H * .775)], fill=mez(col, '#000000', .42))
    pon(d, x, H * .075, marca.upper(), BARLOW(800, round(H * .062)), c, 'lt', H * .008); d.rectangle((x, H * .165, x + an, H * .172), fill=c)
    px = cabe(BARLOW, 800, tit, an, round(H * (.40 if len(tit) == 1 else .27))); pila(d, x, H * .215, tit, BARLOW, 800, px, ac, 'lt', .88)
    pon(d, x, H * .845, sub, BARLOW(700, cabe(BARLOW, 700, [sub], an * .70, round(H * .085))), '#ffffff', 'lt'); pon(d, x + an, H * .845, peso, BARLOW(800, round(H * .085)), '#ffffff', 'rt')
    return im
def atlas(W, H, col, tit, sub, peso, marca, acento=None):
    im = Image.new('RGB', (W, H), '#f7f6f3'); d = ImageDraw.Draw(im); u = W * (.3 if W > H else .42); x = W / 2 - u; an = 2 * u; r = H * .30
    d.ellipse((W / 2 + u * .12 - r * .2, H * .50 - r * .2, W / 2 + u * .12 + r * 1.8, H * .50 + r * 1.8), fill=rgb(col)); d.rectangle((0, H * .93, W, H), fill=rgb(col))
    pon(d, x, H * .075, marca.upper(), BARLOW(800, round(H * .062)), '#17191c', 'lt', H * .008)
    px = cabe(BARLOW, 800, tit, an, round(H * .26)); pila(d, x, H * .2, tit, BARLOW, 800, px, '#17191c', 'lt', .88)
    pon(d, x, H * .74, sub, BARLOW(700, cabe(BARLOW, 700, [sub], an, round(H * .085))), '#17191c', 'lt'); pon(d, x, H * .84, peso, BARLOW(700, round(H * .07)), '#4b4f55', 'lt'); return im
def salud(W, H, col, tit, sub, peso, marca, acento=None):
    im = Image.new('RGB', (W, H), '#fbfaf7'); d = ImageDraw.Draw(im); u = W * .29; x = W / 2 - u; an = 2 * u
    d.rectangle((0, 0, W, H * .30), fill=rgb(col)); pon(d, x, H * .11, marca.upper(), BARLOW(800, round(H * .085)), sobre(col, '#ffffff', '#17191c'), 'lt', H * .008)
    px = cabe(BARLOW, 800, tit, an, round(H * .24)); pila(d, x, H * .37, tit, BARLOW, 800, px, '#17191c', 'lt', .88)
    pon(d, x, H * .84, sub, BARLOW(600, cabe(BARLOW, 600, [sub], an, round(H * .085))), '#4b4f55', 'lt'); return im

def olmo(W, H, col, tit, sub, peso, marca, acento=None):
    """papel crema con un bloque de color y el nombre grande"""
    im = Image.new('RGB', (W, H), '#fbf4e2'); d = ImageDraw.Draw(im); m = W * .07; an = W - 2 * m; c = sobre(col); alto = .60 if H > W * .8 else .62
    d.rectangle((0, 0, W, H * alto), fill=rgb(col)); px = cabe(BRIC, 800, tit, an, round(H * alto * (.62 if len(tit) == 1 else .43)))
    y = H * alto / 2 - px * .88 * len(tit) / 2; pila(d, m, y, tit, BRIC, 800, px, c, 'lt', .92)
    l = round(min(H * .11, W * .085)); pon(d, m, H * (alto + .07), marca, BRIC(700, cabe(BRIC, 700, [marca], an, l)), '#22201b', 'lt'); pon(d, m, H * (alto + .07) + l * 1.25, sub, BRIC(500, cabe(BRIC, 500, [sub], an, round(l * .88))), '#5b5446', 'lt'); return im
def loma(W, H, col, tit, sub, peso, marca, acento=None):
    """la finca: un sol y dos lomas"""
    im = Image.new('RGB', (W, H), '#fbf4e2'); d = ImageDraw.Draw(im); m = W * .08; an = W - 2 * m; h = H * .46
    d.ellipse((W * .54, h * .22, W * .54 + h * .5, h * .72), fill=rgb('#e6a92c')); d.ellipse((-W * .5, h * .62, W * .75, h * 2.1), fill=mez(col, '#000000', .12)); d.ellipse((W * .25, h * .76, W * 1.5, h * 2.3), fill=rgb(col)); d.rectangle((0, h, W, H), fill='#fbf4e2')
    px = cabe(BRIC, 800, tit, an, round(H * .17)); y = pila(d, m, h + H * .05, tit, BRIC, 800, px, '#22201b', 'lt', .95)
    pon(d, m, H * .76, marca, BRIC(700, cabe(BRIC, 700, [marca], an, round(H * .068))), '#22201b', 'lt'); pon(d, m, H * .855, sub, BRIC(500, cabe(BRIC, 500, [sub], an, round(H * .06))), '#5b5446', 'lt'); return im
def bodega(W, H, col, tit, sub, peso, marca, acento=None):
    o = mez(col, '#000000', .55); im = Image.new('RGB', (W, H), o); d = ImageDraw.Draw(im); m = W * .08; an = W - 2 * m; cr = '#f6e7c6'
    d.rectangle((m * .5, m * .5, W - m * .5, H - m * .5), outline=cr, width=max(2, round(W * .008))); px = cabe(BRIC, 800, tit, an * .92, round(H * .24)); pila(d, W / 2, H * .5 - px * .9 * len(tit) / 2, tit, BRIC, 800, px, cr, 'mt', .92)
    pon(d, W / 2, H * .13, marca, BRIC(600, cabe(BRIC, 600, [marca], an * .8, round(H * .08))), cr, 'mt'); pon(d, W / 2, H * .82, sub, BRIC(500, cabe(BRIC, 500, [sub], an * .8, round(H * .065))), cr, 'mt'); return im
def mar(W, H, col, tit, sub, peso, marca, acento=None):
    """las conservas: olas"""
    import math
    im = Image.new('RGB', (W, H), rgb(col)); d = ImageDraw.Draw(im); c = sobre(col); m = W * .09; an = W - 2 * m
    for k in range(5):
        y0 = H * (.70 + .075 * k); pts = [(x, y0 + math.sin(x / W * math.pi * 6 + k * 1.3) * H * .018) for x in range(0, W + 8, 8)]; d.line(pts, fill=mez(col, c, .75), width=max(2, round(H * .012)))
    pon(d, m, H * .09, marca, BRIC(700, cabe(BRIC, 700, [marca], an, round(H * .075))), c, 'lt'); px = cabe(BRIC, 800, tit, an, round(H * (.30 if len(tit) == 1 else .22))); pila(d, m, H * .235, tit, BRIC, 800, px, c, 'lt', .92); return im
def colmena(W, H, col, tit, sub, peso, marca, acento=None):
    import math
    im = Image.new('RGB', (W, H), '#fbf4e2'); d = ImageDraw.Draw(im); m = W * .08; an = W - 2 * m; r = W * .075
    for i in range(7):
        for j in range(3):
            if (i * 3 + j * 5) % 7 in (3, 5): continue
            cx, cy = W * .05 + i * r * 1.95 + (j % 2) * r * .97, r * .8 + j * r * 1.7; d.polygon([(cx + r * math.cos(a * math.pi / 3 + math.pi / 6), cy + r * math.sin(a * math.pi / 3 + math.pi / 6)) for a in range(6)], fill=mez(col, '#ffffff', .12 * ((i + j) % 3)))
    px = cabe(BRIC, 800, tit, an, round(H * .20)); pila(d, m, H * .47, tit, BRIC, 800, px, '#22201b', 'lt', .92); pon(d, m, H * .78, marca, BRIC(700, cabe(BRIC, 700, [marca], an, round(H * .075))), '#22201b', 'lt'); pon(d, m, H * .885, sub, BRIC(500, round(H * .06)), '#5b5446', 'lt'); return im

def casa(W, H, col, tit, sub, peso, marca, acento=None, fondo='#fbf6ec', tinta='#2b1a1f', raya=None):
    im = Image.new('RGB', (W, H), rgb(fondo)); d = ImageDraw.Draw(im); raya = raya or mez(tinta, fondo, .45); g = W * .055
    d.rectangle((g, g, W - g, H - g), outline=raya, width=max(2, round(W * .006))); an = W - g * 4; px = cabe(CORM, 700, tit, an, round(H * .25)); al = px * .84 * len(tit)
    pon(d, W / 2, H * .15, marca.upper(), JOST(500, cabe(JOST, 500, [marca.upper()], an * .72, round(H * .068))), tinta, 'mt', W * .009); pila(d, W / 2, H * .53 - al / 2, tit, CORM, 700, px, tinta, 'mt', .84)
    pon(d, W / 2, H * .80, sub, JOST(400, cabe(JOST, 400, [sub], an * .8, round(H * .065))), tinta, 'mt'); return im
def azahar(*a, **k): return casa(*a, fondo='#fdf8ea', tinta='#3b3a1c', **k)
def norte(W, H, col, tit, sub, peso, marca, acento=None):
    im = Image.new('RGB', (W, H), '#f5f4f0'); d = ImageDraw.Draw(im); m = W * .09; an = W - 2 * m; t = '#1f2321'; d.rectangle((0, 0, W, H * .035), fill=t)
    px = cabe(JOST, 500, tit, an, round(H * .18)); pila(d, m, H * .13, tit, JOST, 500, px, t, 'lt', 1.0); pon(d, m, H * .76, marca, JOST(500, cabe(JOST, 500, [marca], an, round(H * .085))), t, 'lt'); pon(d, m, H * .87, sub, JOST(400, cabe(JOST, 400, [sub], an, round(H * .06))), '#5c625f', 'lt'); return im
def lirio(*a, **k): return casa(*a, fondo='#1f1b20', tinta='#f0dfcf', **k)
def ambar(*a, **k): return casa(*a, fondo='#5b1a33', tinta='#f3cfa4', **k)

# id: (mano, líneas del nombre, segunda línea, peso, ancho/alto)
T = {
 # --- Forja Nutrición
 'whey-choco': (forja, ['WHEY'], 'Chocolate', '1 kg', 1.75), 'whey-2kg': (forja, ['WHEY'], 'Vainilla', '2 kg', 1.6), 'whey-fresa': (forja, ['WHEY'], 'Fresa', '1 kg', 1.75), 'isolate': (forja, ['ISOLATE', 'ZERO'], 'Sin lactosa', '900 g', 1.75),
 'isolate-choco': (forja, ['ISOLATE', 'ZERO'], 'Chocolate', '900 g', 1.75), 'caseina': (forja, ['CASEÍNA', 'MICELAR'], 'Vainilla', '900 g', 1.75), 'creatina': (forja, ['CREATINA'], 'Sin sabor', '500 g', 1.9), 'creatina-1kg': (forja, ['CREATINA'], 'Sin sabor', '1 kg', 1.75),
 'pre': (forja, ['PRE', 'FRAGUA'], 'Frutos rojos', '300 g', 1.9), 'pre-sin': (forja, ['PRE SIN', 'CAFEÍNA'], 'Mango', '300 g', 1.9), 'bcaa': (forja, ['BCAA', '2:1:1'], 'Limón', '300 g', 1.9), 'colageno': (forja, ['COLÁGENO', '+ MAGNESIO'], 'Sin sabor', '300 g', 1.9),
 'creatina-caps': (salud, ['CREATINA'], '180 cápsulas', '', 1.7), 'cafeina': (salud, ['CAFEÍNA', '200 MG'], '120 cápsulas', '', 1.7), 'omega': (salud, ['OMEGA 3'], '120 perlas', '', 1.7), 'magnesio': (salud, ['MAGNESIO'], '120 cápsulas', '', 1.7),
 'multi': (salud, ['MULTI', 'VITAMÍNICO'], '90 cápsulas', '', 1.7), 'vitd': (salud, ['VITAMINA', 'D3 + K2'], '90 cápsulas', '', 1.7), 'melatonina': (salud, ['MELATONINA'], '60 comprimidos', '', 1.7), 'hmb': (atlas, ['HMB', '1000'], '120 cápsulas', '', 1.7),
 'cacahuete': (forja, ['CACAHUETE'], '100 % crema', '1 kg', 1.75), 'vegana': (forja, ['PROTEÍNA', 'VEGANA'], 'Guisante y arroz', '1 kg', .72), 'clear-whey': (atlas, ['CLEAR', 'WHEY'], 'Limonada', '500 g', .72), 'gainer': (atlas, ['GAINER', 'VOLUMEN'], 'Cookies', '3 kg', .72),
 'avena': (forja, ['AVENA'], 'Brownie', '1 kg', .72), 'barritas': (forja, ['BARRITAS'], 'Caja de 12', '', 1.9), 'electrolitos': (atlas, ['ELECTRO', 'LITOS'], '20 sobres', '', .78), 'geles': (atlas, ['GEL', 'ENERGÉTICO'], 'Caja de 12', '', 1.9), 'shaker': (forja, ['FORJA'], '', '', 1.7),
 # --- La Despensa de Olmo
 'aove': (loma, ['Picual'], 'Aceite de oliva · 500 ml', '', .78), 'aove-arbe': (loma, ['Arbequina'], 'Aceite de oliva · 500 ml', '', .78), 'aove-hoji': (loma, ['Hojiblanca'], 'Aceite de oliva · 1 l', '', .78), 'aove-lata': (loma, ['Picual'], 'Aceite de oliva · 2,5 l', '', .74),
 'vinagre': (bodega, ['Vinagre', 'de Jerez'], 'Reserva · 250 ml', '', .86), 'modena': (bodega, ['Módena'], 'Vinagre · 250 ml', '', .86), 'bonito': (mar, ['Bonito', 'del norte'], '', '', 1), 'ventresca': (mar, ['Ventresca'], '', '', 1.5), 'anchoas': (mar, ['Anchoas'], '', '', 1.5), 'mejillones': (mar, ['Mejillones'], '', '', 1.5),
 'piquillo': (olmo, ['Piquillo'], 'Asado a leña · 290 g', '', 1.25), 'esparragos': (olmo, ['Espárragos'], 'Extra gruesos · 6-8 frutos', '', 1.25), 'garbanzos': (olmo, ['Garbanzos'], 'Pedrosillanos · 660 g', '', 1.25), 'mermelada': (olmo, ['Higo'], 'Mermelada · 280 g', '', 1.35),
 'miel': (colmena, ['Romero'], 'Miel cruda · 500 g', '', 1.15), 'miel-azahar': (colmena, ['Azahar'], 'Miel · 500 g', '', 1.15), 'chocolate': (bodega, ['Chocolate', '72 %'], 'Almendra marcona', '', .56), 'turron': (olmo, ['Turrón'], 'De almendra · 200 g', '', 1.9), 'galletas': (olmo, ['Galletas'], 'Aceite y anís · 250 g', '', .8),
 'lomo': (olmo, ['Lomo'], 'De bellota', '', .7), 'chorizo': (olmo, ['Chorizo'], 'De bellota', '', .7), 'lote-picoteo': (olmo, ['Picoteo'], '6 productos', '', 2.6), 'lote-despensa': (olmo, ['Despensa'], '9 productos', '', 2.6), 'lote-regalo': (olmo, ['Regalo'], '12 productos', '', 2.6), 'lote-desayuno': (olmo, ['Desayuno'], '5 productos', '', 2.6),
 # --- Ámbar y Lirio
 'neroli': (azahar, ['Neroli', 'de Sevilla'], 'Eau de parfum', '', 1.05), 'higuera': (azahar, ['Higuera', 'al sol'], 'Eau de parfum', '', 1.05), 'limon-sal': (azahar, ['Limón y', 'sal marina'], 'Eau de toilette', '', 1.05), 'mandarina': (azahar, ['Mandarina', 'verde'], 'Colonia', '', 1.05),
 'te-verde': (norte, ['Té verde', 'y yuzu'], 'Eau de toilette', '', .8), 'sandalo': (norte, ['Sándalo y', 'cardamomo'], 'Eau de parfum', '', .8), 'bergamota': (norte, ['Bergamota', 'y vetiver'], 'Eau de parfum', '', .8), 'vetiver': (norte, ['Vetiver', 'ahumado'], 'Eau de parfum', '', .8), 'cedro': (norte, ['Cedro y', 'pimienta'], 'Eau de parfum', '', .8),
 'rosa': (lirio, ['Rosa de', 'Damasco'], 'Eau de parfum', '', 1), 'iris': (lirio, ['Iris', 'empolvado'], 'Eau de parfum', '', 1), 'jazmin': (lirio, ['Jazmín', 'de noche'], 'Extracto', '', 1), 'peonia': (lirio, ['Peonía', 'y lichi'], 'Eau de parfum', '', 1), 'tuberosa': (lirio, ['Tuberosa', 'blanca'], 'Extracto', '', 1),
 'ambar': (ambar, ['Ámbar', 'negro'], 'Eau de parfum', '', 1.05), 'oud': (ambar, ['Oud', 'real'], 'Extracto', '', 1.05), 'violeta': (ambar, ['Violeta', 'y cuero'], 'Eau de parfum', '', 1.05), 'vainilla': (ambar, ['Vainilla'], 'Eau de parfum', '', 1.05), 'vela': (ambar, ['Higuera'], 'Vela · 220 g', '', 1.15), 'vela-ambar': (ambar, ['Ámbar'], 'Vela · 220 g', '', 1.15),
 'mikado': (ambar, ['Ámbar'], 'Difusor · 200 ml', '', 1), 'bruma': (ambar, ['Higuera'], 'Bruma · 100 ml', '', 1), 'muestras': (ambar, ['Seis', 'muestras'], '2 ml', '', 1.5), 'muestras-flor': (ambar, ['Seis', 'florales'], '2 ml', '', 1.5), 'estuche': (ambar, ['Tres', 'miniaturas'], '10 ml', '', 1.5),
 'tote': (None, ['Lona', '& Hilo'], '', '', 1.1),
}

lista = []
for t in ('suplementos', 'moda', 'perfumeria', 'alimentacion'):
    h = open(f'{RAIZ}/tiendas/{t}/index.html', encoding='utf8').read(); c = json.loads(re.search(r'<script[^>]*>\s*(?:window\.)?(?:const )?(?:CFG|C|TIENDA)\s*=\s*({.*?});?\s*</script>', h, re.S).group(1))
    for p in c['productos']: lista.append({k: p.get(k) for k in ('id', 'cat', 'nombre', 'forma', 'color', 'color2', 'marca')} | {'tienda': t})
json.dump(lista, open(f'{SAL}/productos.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
for p in lista:
    if p['id'] not in T or (SOLO and p['id'] not in SOLO): continue
    mano, tit, sub, peso, prop = T[p['id']]; H = 760; W = round(H * prop)
    if W > 1500: W, H = 1500, round(1500 / prop)
    if mano is None:
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); pila(d, W / 2, H * .12, tit, FRAUN, 600, cabe(FRAUN, 600, tit, W * .9, round(H * .36)), '#23392d', 'mt', 1.0)
    else: im = mano(W, H, p['color'], tit, sub, peso, p['marca'] or 'Forja', '#ff7a33' if p['id'].startswith('creatina') and mano is forja else None)
    im.save(f'{SAL}/et/{p["id"]}.png')
faltan = [p['id'] for p in lista if p['id'] not in T and p['tienda'] != 'moda']; print(len(lista), 'productos ·', len(T), 'etiquetas ·', 'sin etiqueta:', ' '.join(faltan) or 'ninguno')
