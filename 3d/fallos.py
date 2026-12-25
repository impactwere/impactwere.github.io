# La calle de los cinco fallos, la escena de nightwere.html. Lo ejecuta calle.py después de ronda.py: no se lanza solo.
#
#   VISTA=sitio:fallos ESTADO=noche0                la calle a oscuras, con los cinco fallos
#   VISTA=sitio:fallos ESTADO=noche0 LINTERNA=1     lo mismo, con la luz de un farol en toda la fachada: la web la enseña por el círculo de luz
#   VISTA=sitio:fallos ESTADO=amanecer              por la mañana, con los cinco arreglados
#   python 3d/fallos-web.py <carpeta>            los pasa a render/nightwere/ y escribe dónde está cada fallo en css/fallos.css
#
# llave: bajo el felpudo · cajas: papeles en la acera · precio: la pizarra dice uno y la etiqueta otro · candado: la persiana, sin cerrar · puerta: da a una pared
LINTERNA = OP.get('LINTERNA') == '1'
ARREGLADO = ESTADO == 'amanecer'
VISTAS_BARRIO['sitio:fallos'] = (19.2, 8.5, 0, -.95)
PASO_F = 4.8


def llave(x, y, z, k, giro):
    """caída junto al felpudo, medio de lado: tumbada del todo no se le ve el ojo y parece una cuchara"""
    la = mat('laton_v', '#C98A12', rug=.3, metal=.6, grano=0, luz=.3 if LINTERNA else 0, luzcolor='#FFB52E')
    c_, s_ = math.cos(1.05), math.sin(1.05)
    g = lambda a, b: (x + k * (a * math.cos(giro) + b * c_ * math.sin(giro)), y + k * (a * math.sin(giro) - b * c_ * math.cos(giro)), z + k * (b + .19) * s_)
    curva([g(.19 * math.cos(t), .17 * math.sin(t)) for t in [2 * math.pi * i / 20 for i in range(20)]], .038 * k, la, cerrada=True)
    curva([g(.19, 0), g(.78, 0)], .036 * k, la)
    for a, b in ((.6, -.15), (.74, -.17)):
        curva([g(a, 0), g(a, b)], .034 * k, la)


def candado(x, y, z, k, abierto):
    la, ac = mat('laton_c', '#D9A83E', rug=.28, metal=1, grano=0), mat('acero_c', '#C9CDD6', rug=.25, metal=1, grano=0)
    caja((.3 * k, .12 * k, .25 * k), (x, y, z), la, .025 * k)
    disco(x, y - .065 * k, z + .13 * k, .032 * k, mat('ojo_c', '#1D1A22', grano=0), .02 * k, 18, .003)
    arco_ = [(.1 * math.cos(t), .26 + .11 * math.sin(t) + .06) for t in [math.pi * i / 12 for i in range(13)]]
    if abierto:         # el arco, levantado y girado hacia fuera: solo le queda una pata dentro
        curva([(x - k * .1, y, z + k * .2), *[(x + k * (-a * 1.1 - .21), y, z + k * (b + .1)) for a, b in arco_], (x - k * .32, y, z + k * .3)], .028 * k, ac)
    else:
        curva([(x + k * .1, y, z + k * .22), *[(x + k * a, y, z + k * b) for a, b in arco_], (x - k * .1, y, z + k * .22)], .026 * k, ac)


def archivador(x, y, z, w, h, color, rz=0, abierta=False):
    """caja de archivo: cartón con su asa, la etiqueta y, si está abierta, los papeles fuera"""
    ca, et = mat('arch' + color, color, rug=.85, grano=.15), mat('etq', '#F7F1E4', rug=.7, grano=0)
    c, s = math.cos(rz), math.sin(rz)
    en_ = lambda a, b, q: (x + a * c - b * s, y + a * s + b * c, z + q)
    caja((w, .42, h), (x, y, z), ca, .012, rot=(0, 0, rz))
    caja((w * .5, .01, h * .3), en_(0, -.213, h * .18), et, .004, rot=(0, 0, rz))
    caja((w * .3, .012, .05), en_(0, -.212, h * .72), mat('asa', '#3A2A1C', grano=0), .01, rot=(0, 0, rz))
    if abierta:
        for i in range(5):
            caja((w * .8, .012, h * .8), en_(0, -.14 + i * .07, h * .42 + .03 * (i % 3)), et, .002, rot=(.05 * (i - 2), 0, rz + .02 * (i - 2)))
    else:
        caja((w + .03, .45, .07), (x, y, z + h - .02), tono_mat(ca, color), .012, rot=(0, 0, rz))


def tono_mat(_, color):
    return mat('tapa' + color, tono(color, .86), rug=.85, grano=.15)


def tapia(bx, x, w, h):
    """el hueco de la puerta, cegado con ladrillo"""
    caja((w, .12, h), (bx + x, F + .2, .1), ladrillo('tapia', '#A8583C', '#8E452E', '#BFAE96'), 0)


def fachada(bx, n, color, bajos, zoc=None):
    w, h = PASO_F, 5.1
    random.seed(70 + n)
    m = mat('fallos%d' % n, color, varia=.05)
    altas = [(x, 3.72, .95, 1.1) for x in (-1.2, 1.2)]
    muro(w, h, bajos + altas, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    vanos = [(x, a + .34) for x, z, a, b in bajos if z < .5]
    sillares(bx, F, w, .62, PIEDRA2(), vanos)
    for x, z, a, b in altas:
        ventana(bx, F, x, z, a, b, BLANCO(), alfeizar=PIEDRA(), encendida=False if NOCHE else None)
    cornisa(bx, F, 3.45, w, mat('recercado', '#EFE6D6', rug=.8, grano=.12), .13, .1)
    bajante(bx + w / 2 - .1, F, .2, h - .1)
    tejado(bx, F, h + .1, w + .08, 5)


def fallos():
    ve, az, gr, os_ = mat('car_v', '#2F6257', rug=.5, grano=.05), mat('car_a', '#2F4A7A', rug=.5, grano=.05), mat('car_g', '#7A3B2E', rug=.5, grano=.05), mat('car_o', '#4A3A2C', rug=.5, grano=.05)
    y0 = F - .42
    # 1 · la casa del felpudo
    b = -1.5 * PASO_F
    fachada(b, 0, '#E4C07A', [(-.85, .1, 1.35, 2.45), (1.2, 1.05, 1.0, 1.45)])
    porton(b, F, -.85, 1.35, 2.45, ve, luz=False)
    caja((1.3, .02, 2.3), (b - .85, F + .3, .1), mat('tras', '#14101F', grano=0), 0)      # por la rendija de las hojas no se ve el cielo
    ventana(b, F, 1.2, 1.05, 1.0, 1.45, BLANCO(), alfeizar=PIEDRA(), encendida=False if NOCHE else None)
    fx = b - .85
    caja((1.35, .72, .035), (fx, F - .78, ACERA), con_juntas('felpudo', '#7A5A3E', .05, 'X', .3, .8, .95), .01)
    caja((1.2, .57, .038), (fx, F - .78, ACERA), con_juntas('felpudo2', '#94704E', .05, 'X', .3, .8, .95), .01)
    if not ARREGLADO:
        llave(fx + .92, F - 1.0, ACERA + .02, 1.05, math.pi + .16)
    maceta(b + .45, F - .45, ACERA, .22, HOJA2)
    RECTOS['llave'] = (fx + .1, fx + 1.3, .0, .5, F - 1.0)
    # 2 · las cajas de archivo, en la acera entre las dos primeras
    cx = -PASO_F - .02
    if not ARREGLADO:
        archivador(cx - .3, F - .95, ACERA, .62, .46, '#A9784A', .08)
        archivador(cx + .42, F - 1.05, ACERA, .62, .46, '#8F9BB3', -.16, True)
        archivador(cx - .22, F - .93, ACERA + .5, .6, .44, '#B98A5A', -.1)
        for i, (dx, dy, r) in enumerate(((.95, -1.5, .5), (.2, -1.68, -.3), (-.55, -1.6, .9))):
            caja((.24, .33, .004), (cx + dx, F + dy, ACERA + .004), mat('etq', '#F7F1E4', rug=.7, grano=0), 0, rot=(0, 0, r))
    else:
        maceta(cx, F - .5, ACERA, .26, HOJA)
    RECTOS['cajas'] = (cx - .75, cx + .95, .1, 1.2, F - 1)
    # 3 · la tienda: la etiqueta del escaparate y la pizarra no dicen lo mismo
    b = -.5 * PASO_F
    fachada(b, 1, '#D98E6F', [(-.55, .42, 2.75, 2.2), (1.65, .1, 1.05, 2.5)])
    escaparate(b, F, -.55, 2.75, 2.2, .42, az, divisiones=1)
    puerta(b, F, 1.65, 1.05, 2.5, az, cartel=False)
    interior(b, F, PASO_F, 3.1, 3.0, '#F1E3CB', '#A98A68', 60, lamparas=0, cuadros_=1)
    letrero('TIENDA', b - .55, F - .05, 2.86, 2.75, .5, '#1B1636', '#FFF3DC')
    maniqui(b - 1.15, F + .55, .44, '#2E9C98', 1.02)
    bolsa((b - .52, F + .6, .44), .66, '#B93A32', .2)
    etq = mat('etqp', '#FFF6E2', rug=.7, grano=0, luz=.12 if LINTERNA else 0, luzcolor='#FFF6E2')
    caja((.74, .03, .5), (b + .16, F + .34, .5), etq, .012, rot=(-.12, 0, 0))
    letras('45 €', (b + .16, F + .29, .76), .29, mat('tinta_p', '#1B1636', rug=.5, grano=0), 'Bricolage', .006)
    px = b + 1.1
    caja((.86, .05, 1.02), (px, F - 1.15, .18), MADERA(), .02, rot=(-.16, 0, 0))
    caja((.74, .03, .88), (px, F - 1.2, .26), mat('pizarra', '#20302C', rug=.8), .01, rot=(-.16, 0, 0))
    letras('HOY', (px, F - 1.27, .95), .15, BLANCO(), 'Bricolage', .01)
    letras('45 €' if ARREGLADO else '39 €', (px, F - 1.29, .6), .27, mat('tiza_a', '#F2C14B', grano=0, luz=.15 if LINTERNA else 0, luzcolor='#F2C14B'), 'Bricolage', .01)
    RECTOS['precio'] = (b - .3, px + .45, .15, 1.2, F - .8)
    # 4 · la persiana: bajada, pero con el candado sin cerrar
    b = .5 * PASO_F
    fachada(b, 2, '#A9BBA6', [(-.35, .1, 3.1, 2.55)])
    if ARREGLADO:
        persiana(b, F, -.35, 3.1, .5, 2.15)
        escaparate(b, F, -.35, 3.1, 2.0, .42, gr, divisiones=2)
        interior(b, F, PASO_F, 3.1, 3.0, '#E6EDE2', '#A98A68', 90, lamparas=0, cuadros_=2)
        surtido(b - .5, F + 1.6, .5, 2.3, 4, .45, ['#E7CFA6', '#DDA08D', '#F3EDE1', '#7FA9A3'], 5)
    else:
        persiana(b, F, -.35, 3.1, 2.55, .1)
    letrero('TALLER', b - .35, F - .05, 2.86, 3.1, .5, '#7A3B2E', '#FFF3DC')
    if not ARREGLADO:
        caja((.36, .05, .12), (b + .1, F - .02, .42), HIERRO(), .01)
        candado(b + .1, F - .14, .13, 1.45, True)
        RECTOS['candado'] = (b - .3, b + .5, .0, .85, F - .12)
    else:
        RECTOS['candado'] = (b - .3, b + .5, .0, .85, F - .12)
    # 5 · la puerta bonita que da a una pared
    b = 1.5 * PASO_F
    fachada(b, 3, '#D8C3D6', [(-1.2, 1.05, 1.0, 1.45), (.75, .1, 1.35, 2.45)])
    ventana(b, F, -1.2, 1.05, 1.0, 1.45, BLANCO(), alfeizar=PIEDRA(), encendida=False if NOCHE else None)
    if ARREGLADO:
        porton(b, F, .75, 1.35, 2.45, az, luz=False)
        caja((1.3, .02, 2.3), (b + .75, F + .3, .1), mat('tras', '#14101F', grano=0), 0)
    else:
        porton(b, F, .75, 1.35, 2.45, az, luz=False)
        for o in list(col.objects):         # las hojas fuera: detrás solo hay ladrillo
            if abs(o.location.x - (b + .75)) < .64 and -.02 < o.location.y - F < .24 and .05 < o.location.z < 2.7 and not o.name.startswith('prisma'):
                bpy.data.objects.remove(o)
        tapia(b, .75, 1.32, 2.42)
    letrero('CITAS', b + .75, F - .1, 2.98, 1.5, .42, '#1B1636', '#FFF3DC')
    caja((1.1, .6, .02), (b + .75, F - .62, ACERA), con_juntas('felpudo', '#7A5A3E', .05, 'X', .3, .8, .95), .008)
    RECTOS['puerta'] = (b + .05, b + 1.45, .1, 2.6, F)
    maceta(b + 1.95, F - .45, ACERA, .24, HOJA)
    for l in (-1, 1):       # los vecinos: la calle sigue
        muro(6, 5.1, [], (l * (2 * PASO_F + 3), F + .06, 0), mat('vecino_r', '#C9B9A2', varia=.05))
        cuerpo(l * (2 * PASO_F + 3), F + .06, 6, 5.1, 6, mat('vecino_r', '#C9B9A2', varia=.05))
        tejado(l * (2 * PASO_F + 3), F + .06, 5.2, 6.05, 5)
    if ARREGLADO:           # por la mañana, las dos tiendas abiertas
        for x in (-.5, .5):
            luz_area((x * PASO_F - .4, F + 1.3, 2.85), 2.6, 1.6, 120, '#FFE2B8', abajo=True)
    if LINTERNA:            # la luz de un farol que lo recorre todo: cálida, de cerca y algo de lado
        for i in range(4):
            luz_area(((i - 1.5) * PASO_F - .8, F - 4.6, 3.1), 1.3, 1.0, 210, '#FFC27A', rot=Vector((.8, 4.6, -1.7)).to_track_quat('-Z', 'Y').to_euler())


_monta_ronda = monta_sitio
def monta_sitio(nombre):
    fallos() if nombre == 'fallos' else _monta_ronda(nombre)
