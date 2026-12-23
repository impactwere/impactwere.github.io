# El resto de la calle. Lo ejecuta calle.py (usa sus materiales, piezas y cámara): no se lanza solo.
#
#   sitio:<nombre>    36 m de calle con el edificio de una página en el centro (SITIOS)
#   tienda:<nombre>   un local de 7 m con la cámara de la calle, pintado como su web de ejemplo (of_…)
#   puesto:<nombre>   un puesto del mercado, de noche y de cerca
#   fase:<0-3>        el mismo local, de vacío a abierto (Contratar)
#   camara:<0-7>      la cámara acorazada con tantos cerrojos echados (Seguridad)
#   taller · sastre · vitrina
#
# La calle entera va en CALLE_ENTERA, en metros desde el local del visitante. Los trozos se cosen en 3d/barrio-web.py por las medianeras:
# en la línea de fachada todas las cámaras coinciden, así que no hay que deformar nada. Reglas y órdenes: DESIGN.md.

VISTAS_BARRIO = {
    'puesto': (4.6, 4.5, 0, -.42),
    'fase': (8.4, 7.2, 0, -1.25),
    'camara': (5.4, 5.4, 0, 0),
    'taller': (9.6, 5.6, 0, 0),
    'sastre': (9.6, 5.6, 0, 0),
    'vitrina': (11.2, 6.9, 0, -.95),
}
CAMARAS_BARRIO = {'puesto': (18, 2.0), 'fase': (32, 5.2), 'camara': (16, 2.7), 'taller': (15, 2.5), 'sastre': (15, 2.5), 'vitrina': (26, 2.6)}


# ---------------------------------------------------------------- utilidades
def en(dx, f):
    """monta algo que está pensado en x = 0 y lo lleva a dx"""
    antes = set(col.objects)
    f()
    for o in col.objects:
        if o not in antes and o.parent is None:
            o.location.x += dx


def modelo(glb, nodo, alto, loc, rz=0):
    """una pieza de los modelos 3D de la web (3d/<glb>.glb), de pie en loc y con esa altura"""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, glb + '.glb'))
    nuevos = [o for o in bpy.data.objects if o not in antes]
    bpy.context.view_layer.update()
    raiz = next(o for o in nuevos if o.name.split('.')[0] == nodo)
    mallas = [o for o in [raiz, *raiz.children_recursive] if o.type == 'MESH']
    mundo = {o: o.matrix_world.copy() for o in mallas}
    for o in mallas:
        o.animation_data_clear()
        o.parent = None
        o.matrix_world = mundo[o]
    for o in nuevos:
        if o not in mundo:
            bpy.data.objects.remove(o)
    pts = [mundo[o] @ Vector(v) for o in mallas for v in o.bound_box]
    lo, hi = [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
    from mathutils import Matrix
    M = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(alto / (hi[2] - lo[2]), 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in mallas:
        o.matrix_world = M @ mundo[o]
        if o.name not in col.objects:
            col.objects.link(o)
    return mallas


def curva(puntos, r, m, cerrada=False, fin=1.0, nombre='curva'):
    c = bpy.data.curves.new(nombre, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = 5
    c.use_fill_caps = True
    s = c.splines.new('BEZIER')
    s.bezier_points.add(len(puntos) - 1)
    for p, q in zip(s.bezier_points, puntos):
        p.co = q
        p.handle_left_type = p.handle_right_type = 'AUTO'
    s.use_cyclic_u = cerrada
    c.bevel_factor_end = fin
    c.materials.append(m)
    o = bpy.data.objects.new(nombre, c)
    col.objects.link(o)
    return o


def placa(pts, y, m, grueso=.04, bisel=.01):
    """polígono de pie (x, z) mirando al frente"""
    return prisma(pts, grueso, (0, y, 0), m, eje='y', bisel=bisel)


def disco(x, y, z, r, m, g=.1, seg=48, bisel=.02):
    """disco de pie, mirando al frente"""
    return torno([(0, -g / 2), (r - bisel, -g / 2), (r, -g / 2 + bisel), (r, g / 2), (0, g / 2)], (x, y, z), m, seg, rot=(math.pi / 2, 0, 0))


def aro(x, y, z, r, g, m, seg=64):
    return torno([(r + g * math.cos(t), g * math.sin(t)) for t in [2 * math.pi * i / 10 for i in range(11)]], (x, y, z), m, seg, rot=(math.pi / 2, 0, 0))


def lucido(color, luz=1.5):
    """color con luz propia, para letras y rótulos que se leen de noche"""
    return mat('luzrot' + color + str(luz), color, grano=0, luz=luz if not ESTADO == 'dia' else .25, luzcolor=color)


def rotulo_sitio(bx, z, w, h, txt, fondo='#2A2233', tinta='#FFF3DC', alto=None, focos=3, y=None, fuente='Bricolage'):
    """el rótulo de los edificios de la web: todos con la misma letra, para que se lean como un índice"""
    y = F - .06 if y is None else y
    caja((w + .14, .08, h + .14), (bx, y + .02, z - .07), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .02)
    caja((w, .08, h), (bx, y - .02, z), mat('rot' + fondo, fondo, rug=.5, grano=.03), .015)
    letras(txt, (bx, y - .09, z + h / 2), alto or h * .62, lucido(tinta, 1.7), fuente, .05, 1.02, w * .92)
    for i in range(focos):
        foco_rotulo(bx + (i - (focos - 1) / 2) * w / max(1, focos - .4), y + .02, z + h + .1)
    RECTOS['rotulo'] = (bx - w / 2, bx + w / 2, z, z + h, y - .06)


def cuadros(nombre, c1, c2, esc_=6):
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = .85
    tc = nt.nodes.new('ShaderNodeTexCoord')
    ch = nt.nodes.new('ShaderNodeTexChecker')
    ch.inputs['Color1'].default_value, ch.inputs['Color2'].default_value = lin(c1), lin(c2)
    ch.inputs['Scale'].default_value = esc_
    nt.links.new(tc.outputs['Object'], ch.inputs['Vector'])
    nt.links.new(ch.outputs['Color'], b.inputs['Base Color'])
    MATS[nombre] = m
    return m


def letrero(txt, x, y, z, w, h, fondo, tinta, fuente='Bricolage', alto=None):
    caja((w, .05, h), (x, y, z), mat('let' + fondo, fondo, rug=.6, grano=.03), .015)
    letras(txt, (x, y - .05, z + h / 2), alto or h * .55, mat('tin' + tinta, tinta, rug=.5, grano=0), fuente, .02, 1.0, w * .86)


# ---------------------------------------------------------------- casas de relleno
# ---------------------------------------------------------------- SERVICIOS: el mercado
CESTAS = ['#C25E3A', '#7C9A55', '#E9A13B', '#B93A32', '#5E8450']


def mercado(bx):
    w = 16.0
    ld = ladrillo('ladrillo_m', '#C98A62', '#B97750', '#E3CFB4')
    # alas: dos puestos a cada lado, bajo toldo
    for l, (c1, c2) in ((-1, ('#2F8F5B', '#E8772E')), (1, ('#2F6FB5', '#C8568E'))):
        X = bx + l * 5.55
        muro(4.9, 4.7, [(0, .02, 4.3, 3.0)], (X, F, 0), ld)
        cuerpo(X, F, 4.9, 4.7, 5, ld)
        cornisa(X, F, 4.55, 5.0, CAL(), .3, .24)
        caja((4.9, .08, .16), (X, F - .04, 3.62), CAL(), .015)
        interior(X, F, 4.9, 3.1, 3.4, '#EAD9BC', '#A98A68', 110, '#FFDFB0', cuadros_=0, lamparas=0, planta=0)
        for k, c in ((-1, c1), (1, c2)):
            m = mat('told' + c, c, rug=.7, grano=.06)
            toldo(X, F - .02, k * 1.08, 3.32, 2.1, m, VIOLETA2(), 1.05, .4, 7)
            caja((1.86, .75, .92), (X + k * 1.08, F - .12, ACERA), MADERA(), .025)
            caja((1.94, .83, .06), (X + k * 1.08, F - .12, ACERA + .92), CAL(), .015)
            for q in range(2):
                for alto, dy in ((.02, 0), (.3, .16)):       # dos alturas, en grada
                    caja((.7, .36, alto + .02), (X + k * 1.08 - .42 + q * .84, F - .74 + dy, ACERA - .02), MADERA(), .004)
                    cajon(X + k * 1.08 - .42 + q * .84, F - .74 + dy, ACERA + alto, .74, CESTAS[(q + (k > 0) * 2 + (l > 0) + (alto > .1)) % 5], alto > .1)
            lampara(X + k * 1.08, F + .5, 2.0, m, .19)
        surtido(X, F + 3.1, .95, 4.2, 3, .42, ['#E2CDA8', '#D8BE94', '#EADCC2', '#CDB48C'], 11 + l, mat('estante_c', '#C9A67A', rug=.7, grano=.1))      # del color de la pared: lo que manda es la pieza del mostrador
        persona(X - .05, F + 1.05, '#F3EDE1' if l < 0 else '#7FA9A3', pelo='#2A1B12' if l < 0 else '#5B3A22', falda=c1, oficio='delantal', giro=-l * .2)
    for x, glb, nodo, a in ((-6.63, 'mensaje', 'GloboRaiz', .92), (-4.47, 'servicios', 'Flota1', .98), (4.47, 'servicios', 'Flota2', .84), (6.63, 'servicios', 'Flota3', 1.02)):
        modelo(glb, nodo, a, (bx + x, F - .15, ACERA + .98))
    # nave central de hierro y cristal
    for l in (-1, 1):
        caja((.62, .8, 4.3), (bx + l * 2.78, F + .1, 0), ld, .02)
        caja((.8, .95, .2), (bx + l * 2.78, F + .1, 4.25), CAL(), .025)
        caja((.74, .9, .5), (bx + l * 2.78, F + .1, 0), PIEDRA(), .02)
    vm = mat('verde_m', '#2B6A58', rug=.45, grano=.03)
    elip = lambda rx, rz, n=28: [(bx + rx * math.cos(math.pi * i / n), 4.35 + rz * math.sin(math.pi * i / n)) for i in range(n + 1)]
    vid = mat('vidriera', '#BFD6DB', rug=.12, grano=0) if ESTADO == 'dia' else mat('vidriera', '#FFCF8C', grano=0, luz=1.5, luzcolor='#FFC374')
    placa(elip(3.0, 2.25), F + .22, vid, .02, 0)
    for rx, rz, g in ((3.12, 2.38, .1), (1.75, 1.32, .05), (.7, .52, .05)):
        curva([(x, F + .05, z) for x, z in elip(rx, rz, 14)], g, vm)
    for i in range(1, 8):
        a = math.pi * i / 8
        curva([(bx + .68 * math.cos(a), F + .08, 4.35 + .5 * math.sin(a)), (bx + 3.05 * math.cos(a), F + .08, 4.35 + 2.3 * math.sin(a))], .035, vm)
    caja((6.3, .3, .16), (bx, F + .05, 4.28), vm, .02)
    o = prisma([(x - bx, z) for x, z in elip(3.2, 2.45)], 6, (bx, F + 3.5, 0), mat('zinc', '#8FA3A6', rug=.5, metal=.4, grano=.05), eje='y', bisel=0)
    torno([(0, 0), (.09, 0), (.05, .12), (.02, .2), (.02, .62), (.07, .68), (0, .78)], (bx, F + .05, 6.78), vm, 16)
    rotulo_sitio(bx, 3.3, 4.75, .82, 'SERVICIOS', focos=0)
    interior(bx, F + .3, 5.6, 3.2, 5, '#EBD6B2', '#B59B7C', 150, '#FFE0B0', cuadros_=0, lamparas=0, planta=0, losa=True)
    surtido(bx, F + 5.0, .95, 4.6, 3, .42, ['#D9A86C', '#A9B58A', '#F3EDE1', '#D08A74', '#E7CFA6'], 21)
    for x in (-1.3, 1.3):
        lampara(bx + x, F + 1.6, 2.35, vm, .26)
        caja((1.5, .7, .95), (bx + x, F + 3.2, .16), MADERA(), .02)
        for q in range(2):
            cajon(bx + x - .36 + q * .72, F + 3.05, 1.11, .7, CESTAS[(q * 2 + (x > 0)) % 5])
    if GENTE:
        persona(bx - 1.35, F - 1.9, '#D99A55', pelo='#7A3B1E', falda='#2F5A86')
        persona(bx + 2.2, F - 1.5, '#7FB7BE', pelo='#2A1B12', falda='#3A3550')
        persona(bx + 2.75, F - 1.62, '#F2C14B', pelo='#7A3B1E', alto=1.08, falda='#B93A32')
    persona(bx + .1, F + 3.3, '#2B6A58', pelo='#20160F', falda='#F3EDE1', oficio='delantal')
    bici(bx + 9.5, F - .75, '#C8566E')


# ---------------------------------------------------------------- MANTENIMIENTO: la relojería
PASO_MAQ = 0      # de 0 a 1: un diente entero (al llegar a 1, la imagen es la misma que en 0)


def engrane(x, y, z, r, n, color, giro=0, g=.16, metal=.75):
    """rueda dentada de pie; se repite cada diente porque el centro es liso"""
    m = mat('eng' + color, color, rug=.32, metal=metal, grano=0)
    paso = 2 * math.pi / n
    h = r * 2.1 / n
    pts = []
    for i in range(n):
        for da, rr in ((-.5, r - h), (-.27, r - h), (-.15, r + h * .8), (.15, r + h * .8), (.27, r - h)):
            t = (i + da) * paso + giro
            pts.append((rr * math.cos(t), rr * math.sin(t)))
    prisma(pts, g, (x, y, z), m, eje='y', bisel=.012)
    disco(x, y - g * .52, z, r * .74, mat('engd', '#241B3A', rug=.4, metal=.5, grano=0), .04)
    aro(x, y - g * .6, z, r * .56, r * .035, m)
    disco(x, y - g * .62, z, r * .26, mat('buje', '#E7E3F5', rug=.2, metal=1, grano=0), .1)
    disco(x, y - g * .9, z, r * .1, mat('engd', '#241B3A'), .06)


def tren(x, y, z, k=1.0, paso=0):
    """tres ruedas engranadas, con los colores del modelo de la web"""
    r1, n1 = .86 * k, 16
    r2, n2 = r1 * 10 / 16, 10
    r3, n3 = r1 * 12 / 16, 12
    ph2, ph3 = math.radians(-24), math.radians(140)
    t = 2 * math.pi / n1 * paso
    engrane(x, y, z, r1, n1, '#7C4DFF', t)
    for r, n, ph, c in ((r2, n2, ph2, '#25B85C'), (r3, n3, ph3, '#CFC8DE')):
        # el hueco de esta rueda, justo donde la grande tiene el diente
        giro = -(n1 / n) * t + ph * (1 + n1 / n) + math.pi + math.pi / n
        engrane(x + (r1 + r) * math.cos(ph), y, z + (r1 + r) * math.sin(ph), r, n, c, giro)


def esfera_reloj(x, y, z, r, caja_m=None, hora=None, nombre=None):
    aro(x, y, z, r * 1.06, r * .1, caja_m or mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0))
    disco(x, y + .02, z, r * 1.02, lucido('#FFF1D2', .82), .05)
    for i in range(12):
        a = i * math.pi / 6
        largo = r * (.16 if i % 3 == 0 else .09)
        caja((r * (.055 if i % 3 == 0 else .03), .02, largo), (x + math.sin(a) * r * .8, y - .03, z + math.cos(a) * r * .8 - largo / 2 * 1), HIERRO(), 0, rot=(0, a, 0)) if i % 6 == 0 else \
            curva([(x + math.sin(a) * r * .74, y - .03, z + math.cos(a) * r * .74), (x + math.sin(a) * (r * .74 + largo), y - .03, z + math.cos(a) * (r * .74 + largo))], r * .022, HIERRO())
    if hora:
        h, mi = hora
        for ang, l, g in ((2 * math.pi * (h + mi / 60) / 12, .5, .05), (2 * math.pi * mi / 60, .76, .034)):
            curva([(x, y - .05, z), (x + math.sin(ang) * r * l, y - .05, z + math.cos(ang) * r * l)], r * g, HIERRO())
        disco(x, y - .06, z, r * .08, HIERRO(), .03, 20, .005)
    if nombre:
        RECTOS[nombre] = (x - r, x + r, z - r, z + r, y - .05)


def relojeria(bx):
    w, h = 9.4, 5.0
    m = mat('agua', '#8DB3A8')
    muro(w, h, [(-1.75, .4, 4.6, 2.35), (2.75, .1, 1.45, 2.6)], (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    caja((w + .02, .1, .36), (bx, F - .03, 0), PIEDRA2(), .015)
    cornisa(bx, F, h - .14, w + .08, CAL(), .32, .26)
    for l in (-1, 1):
        caja((.4, .12, h - .6), (bx + l * (w / 2 - .22), F - .05, .36), CAL(), .02)
    esc_c = mat('verdeosc', '#23463F', rug=.5, grano=.03)
    escaparate(bx, F, -1.75, 4.6, 2.35, .4, esc_c, divisiones=2)
    puerta(bx, F, 2.75, 1.45, 2.6, esc_c)
    interior(bx, F, w, 3.0, 3.2, '#F0E2C6', '#8A6446', 120, '#FFDFAE', cuadros_=0)
    surtido(bx + 2.9, F + 3.0, .95, 1.7, 3, .42, ['#C8873A', '#23463F', '#F3EDE1', '#B93A32'], 4)
    caja((4.2, .8, .5), (bx - 1.75, F + 2.3, .16), MADERA(), .02)
    for i, c in enumerate(('#B93A32', '#2F5A86', '#E9A13B', '#2B6A58')):       # despertadores sobre la mesa
        esfera_reloj(bx - 3.3 + i * .95, F + 2.2, .9, .16, mat('cjb%d' % i, c, rug=.4, grano=0), (10, 0))
    rotulo_sitio(bx, 3.02, 7.3, .78, 'MANTENIMIENTO', focos=0)
    # las ruedas del escaparate, y relojes de pared detrás
    tren(bx - 2.0, F + .75, 1.5, .86)
    for i, (x, z, r, hh) in enumerate(((.05, 2.2, .24, (10, 0)), (.05, 1.45, .17, (10, 0)))):
        esfera_reloj(bx + x, F + .8, z, r, mat('cja%d' % i, ['#B93A32', '#2F5A86'][i], rug=.4, grano=0), hh)
    for x in (1.3, 1.75):
        esfera_reloj(bx + x, F + 3.1, 2.1, .2, MADERA(), (10, 0))
    persona(bx + 2.75, F + 1.7, '#F3EDE1', pelo='#8C8790', falda='#23463F', oficio='delantal', giro=-.15)
    # el reloj de la torre: las agujas las pone la web, con la hora de verdad
    caja((2.9, .8, .9), (bx, F + .35, h + .1), CAL(), .03)
    placa([(bx + 1.45 * math.cos(t), h + 1.0 + 1.45 * math.sin(t)) for t in [math.pi * i / 24 for i in range(25)]], F + .35, CAL(), .8, .03)
    esfera_reloj(bx, F - .1, h + .98, 1.02, None, None, 'reloj')
    # quien arregla la farola
    X = bx - 6.05
    for l in (-1, 1):
        curva([(X - .95 + l * .2, F - 2.55, ACERA), (X - .28 + l * .2, F - 2.55, 3.55)], .03, MADERA())
    for i in range(10):
        t = (i + .6) / 10.4
        curva([(X - .95 + .67 * t - .2, F - 2.57, ACERA + 3.39 * t), (X - .95 + .67 * t + .2, F - 2.57, ACERA + 3.39 * t)], .022, MADERA())
    persona(X - .52, F - 2.7, '#E8772E', pelo='#2A1B12', falda='#2F5A86', z=2.0, oficio='mono', pose='saluda', peinado='coleta', giro=.35)
    caja((.62, .34, .32), (X + .75, F - 2.5, ACERA), ROJO(), .03)
    caja((.3, .05, .05), (X + .75, F - 2.5, ACERA + .38), HIERRO(), .01)
    maceta(bx + 4.2, F - .5, ACERA, .24, HOJA2)


# ---------------------------------------------------------------- SEGURIDAD: el banco
def escudo_dorado(x, y, z, k):
    c = lambda e: [(x + e * a * k, z + e * b * k) for a, b in ((-.5, .5), (-.25, .52), (0, .62), (.25, .52), (.5, .5), (.5, .05), (.4, -.28), (.2, -.5), (0, -.64), (-.2, -.5), (-.4, -.28), (-.5, .05))]
    placa(c(1), y, mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .12, .02)
    placa(c(.82), y - .07, mat('esc_v', '#1F7A4C', rug=.4, grano=.03), .06, .015)
    for a, b in (((-.21, -.01), (-.05, -.18)), ((-.05, -.18), (.24, .19))):       # la marca de «correcto»
        curva([(x + a[0] * k, y - .13, z + a[1] * k), (x + b[0] * k, y - .13, z + b[1] * k)], .048 * k, lucido('#FFF6E0', 1.4))


def puerta_acorazada(x, y, z, r, n=0, bul=8, giro=0):
    ac, os_ = mat('acero', '#B9BEC9', rug=.28, metal=1, grano=.03), mat('acero_o', '#5B6070', rug=.4, metal=.9, grano=.05)
    aro(x, y + .1, z, r * 1.12, r * .12, os_)
    disco(x, y, z, r * 1.02, ac, .3, 72, .05)
    disco(x, y - .16, z, r * .8, os_, .08, 72, .02)
    disco(x, y - .2, z, r * .7, ac, .08, 72, .02)
    for i in range(bul):
        a = 2 * math.pi * i / bul + .2
        disco(x + math.cos(a) * r * .9, y - .17, z + math.sin(a) * r * .9, r * .055, os_, .08, 20, .01)
    # el volante
    aro(x, y - .5, z, r * .34, r * .035, mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0))
    for i in range(3):
        a = giro + i * math.pi / 3
        curva([(x - math.cos(a) * r * .46, y - .5, z - math.sin(a) * r * .46), (x + math.cos(a) * r * .46, y - .5, z + math.sin(a) * r * .46)], r * .03, mat('laton', '#C9A24E'))
    torno([(0, 0), (r * .09, 0), (r * .07, .38), (0, .38)], (x, y - .56, z), ac, 24, rot=(-math.pi / 2, 0, 0))


def banco(bx):
    w = 11.8
    pi = mat('piedra_b', '#E6DDCB', varia=.05)
    # el muro va retirado, detrás de las columnas
    Y = F + 1.15
    muro(w - .5, 4.3, [(0, .1, 3.7, 3.35), (-3.55, 1.1, 1.3, 2.1), (3.55, 1.1, 1.3, 2.1)], (bx, Y, 0), pi)
    cuerpo(bx, Y, w - .5, 5.2, 5, pi)
    for x in (-3.55, 3.55):
        caja((1.1, .04, 2.0), (bx + x, Y + .3, 1.15), mat('cuarto_luzb', '#FFC271', grano=0, luz=2.2 if LUCES else .05, luzcolor='#FFC271') if LUCES else mat('cuarto_osc', '#37414F', grano=0), 0)
        for i in range(6):
            caja((.035, .035, 2.1), (bx + x - .5 + i * .2, Y - .02, 1.1), HIERRO(), 0)
        caja((1.6, .12, .14), (bx + x, Y - .04, 3.25), pi, .02)
        caja((1.5, .16, .1), (bx + x, Y - .05, 1.0), pi, .02)
    for i in range(3):
        caja((w - .1 - i * .5, 1.7 - i * .42, .15), (bx, F + .15 + i * .2, ACERA - .02 + i * .15), PIEDRA(), .02)
    for x in (-4.95, -2.3, 2.3, 4.95):
        z0, h = .58, 3.45
        torno([(0, 0), (.5, 0), (.5, .1), (.42, .14), (.45, .22), (.38, .3), (.36, .4), (.33, h - .5), (.31, h - .42), (.36, h - .36), (.33, h - .3), (.46, h - .12), (0, h - .12)], (bx + x, F + .18, z0), pi, 28)
        caja((1.0, 1.0, .14), (bx + x, F + .18, z0 + h - .12), pi, .02)
        for i in range(14):      # estrías
            a = math.pi + math.pi * (i + .5) / 14
            caja((.018, .018, h - 1.0), (bx + x + .352 * math.cos(a), F + .18 + .352 * math.sin(a), z0 + .42), PIEDRA2(), 0)
        if LUCES:
            luz_punto((bx + x, F - .45, .75), 14, '#FFC98A', .1)
    caja((w, 1.5, .95), (bx, F + .55, 4.05), pi, .02)
    cornisa(bx, F - .2, 4.88, w + .2, pi, .22, .22)
    letras('SEGURIDAD', (bx, F - .24, 4.5), .56, mat('grab', '#2B2140', rug=.5, grano=0), 'Bricolage', .06, 1.14, 8)
    RECTOS['rotulo'] = (bx - 4, bx + 4, 4.1, 4.9, F - .24)
    placa([(bx - w / 2 - .1, 5.1), (bx + w / 2 + .1, 5.1), (bx, 7.05)], F + .5, pi, 1.4, .02)
    placa([(bx - w / 2 + 1.0, 5.22), (bx + w / 2 - 1.0, 5.22), (bx, 6.75)], F - .19, mat('piedra_s', '#D3C6AE'), .04, .01)
    for l in (-1, 1):
        curva([(bx + l * (w / 2 + .2), F - .3, 5.12), (bx, F - .3, 7.12)], .1, pi)
    escudo_dorado(bx, F - .26, 5.82, 1.05)
    # la cámara, a la vista desde la calle
    interior(bx, Y, 6.5, 3.5, 3.6, '#D9CDB6', '#8D8078', 130, '#FFE8C6')
    puerta_acorazada(bx, Y + 1.7, 1.86, 1.42)
    # el sereno
    persona(bx + 1.55, F - 1.9, '#2F4A6B', pelo='#20160F', falda='#1F2E45', peinado='corto', pose='quieta', giro=.1, mira=-.25)
    torno([(0, 0), (.24, 0), (.2, .05), (.2, .12), (.02, .16), (0, .16)], (bx + 1.55, F - 1.9, 1.75), mat('gorra', '#1F2E45', rug=.6, grano=0), 24)
    fx, fy, fz = bx + 1.98, F - 2.05, .82
    torno([(0, 0), (.09, 0), (.1, .02), (.08, .24), (.1, .26), (.02, .33), (0, .33)], (fx, fy, fz), lucido('#FFD48A', 7) if LUCES else mat('farol_off', '#E9E3D4', rug=.2, grano=0), 16)
    aro(fx, fy, fz + .4, .06, .012, HIERRO(), 20)
    if LUCES:
        luz_punto((fx, fy - .15, fz + .15), 30, '#FFC274', .06)
    for l in (-1, 1):
        maceta(bx + l * 5.75, F - .9, ACERA, .28, HOJA)


# ---------------------------------------------------------------- CALIDAD: la sastrería
def carrete(x, y, z, r, h, color):
    torno([(0, 0), (r, 0), (r, h * .1), (r * .62, h * .14), (r * .62, h * .86), (r, h * .9), (r, h), (0, h)], (x, y, z), MADERA(), 24)
    torno([(r * .6, h * .15), (r * .86, h * .2), (r * .9, h * .5), (r * .86, h * .8), (r * .6, h * .85)], (x, y, z), mat('hilo' + color, color, rug=.8, grano=.3, esc_grano=30), 28)


def maniqui(x, y, z, color, k=1.0, solapa='#F3EDE1'):
    torno([(0, 0), (.22 * k, 0), (.2 * k, .03), (.03 * k, .06), (.025 * k, .55 * k), (0, .55 * k)], (x, y, z), HIERRO(), 20)
    torno([(0, .52 * k), (.2 * k, .54 * k), (.23 * k, .75 * k), (.18 * k, 1.02 * k), (.25 * k, 1.3 * k), (.22 * k, 1.45 * k), (.08 * k, 1.54 * k), (.07 * k, 1.64 * k), (0, 1.66 * k)], (x, y, z), mat('chaq' + color, color, rug=.85, grano=.15, esc_grano=40), 28)
    for l in (-1, 1):
        placa([(x + l * .02 * k, z + 1.05 * k), (x + l * .1 * k, z + 1.42 * k), (x + l * .16 * k, z + 1.28 * k)], y - .235 * k, mat('sol' + solapa, solapa, rug=.8, grano=.03), .03, .005)
    for i in range(3):
        esfera(.016 * k, (x, y - .235 * k, z + (.72 + i * .14) * k), mat('laton', '#C9A24E'), sub=2)


def cinta(x0, x1, y, z, alto=.13):
    """cinta métrica: la medida de verdad, con marcas cada 10 cm y más largas cada medio metro"""
    caja((x1 - x0, .02, alto), ((x0 + x1) / 2, y, z), mat('cintam', '#F2C230', rug=.5, grano=.02), .004)
    n = int(round((x1 - x0) / .1))
    for i in range(n + 1):
        caja((.012, .01, alto * (.62 if i % 5 == 0 else .34)), (x0 + i * .1, y - .013, z + alto * (.38 if i % 5 == 0 else .66)), HIERRO(), 0)


def tijeras(x, y, z, k, m, rot=0):
    pivote = bpy.data.objects.new('tij', None)
    antes = set(col.objects)
    for l in (-1, 1):
        aro(-.72 * k, 0, l * .24 * k, .2 * k, .05 * k, m)
        curva([(-.52 * k, 0, l * .18 * k), (-.2 * k, 0, l * .05 * k), (.1 * k, 0, -l * .03 * k)], .045 * k, m)
        prisma([(.02 * k, -l * .05 * k), (.1 * k, -l * .1 * k), (1.1 * k, -l * .13 * k), (.95 * k, -l * .05 * k), (.1 * k, l * .03 * k)], .04 * k, (0, l * .025 * k, 0), m, eje='y', bisel=.006)
    disco(0, -.05 * k, 0, .05 * k, HIERRO(), .05 * k, 20, .005)
    nuevos = [o for o in col.objects if o not in antes]
    col.objects.link(pivote)
    for o in nuevos:
        o.parent = pivote
    pivote.location = (x, y, z)
    pivote.rotation_euler = (0, rot, 0)
    return pivote


def sastreria(bx):
    w, h = 9.4, 5.6
    m = mat('crema_s', '#F0DFC0')
    muro(w, h, [(-1.75, .5, 4.6, 2.3), (2.75, .1, 1.5, 2.6)], (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    tinta = mat('tinta_s', '#24405E', rug=.45, grano=.04)
    # frente de madera pintada
    for (a, b, x, z) in ((w - .5, .5, 0, 0), (.42, 3.0, -4.28, .5), (.42, 3.0, .78, .5), (.42, 3.0, 4.28, .5)):
        caja((a, .14, b), (bx + x, F - .06, z), tinta, .02)
    for x in (-3.3, -1.75, -.2):
        caja((1.3, .03, .28), (bx + x, F - .14, .12), mat('tinta_s2', '#315579', rug=.45, grano=.04), .02)
    escaparate(bx, F, -1.75, 4.6, 2.3, .5, tinta, divisiones=3)
    puerta(bx, F, 2.75, 1.5, 2.6, tinta)
    interior(bx, F, w, 3.0, 3.2, '#F3E0C2', '#A47C56', 120, '#FFE2B4', cuadros_=0)
    rotulo_sitio(bx, 3.05, 7.6, .8, 'CALIDAD', fondo='#24405E', tinta='#FFE3A6', focos=0)
    cinta(bx - 4.5, bx + 4.5, F - .22, 2.82)
    tijeras(bx - .15, F - .16, 4.62, 1.15, mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0))
    cornisa(bx, F, h - .12, w + .08, CAL(), .3, .24)
    caja((w - .3, .28, .4), (bx, F + .25, h), m, .02)
    for x, c, s in ((-3.35, '#7A2E3A', '#F3EDE1'), (-2.3, '#2F6257', '#E8C98A'), (-1.2, '#C8873A', '#F3EDE1')):
        maniqui(bx + x, F + .85, .5, c, .98, s)
    for i, c in enumerate(('#B93A32', '#F2C14B', '#2F5A86')):
        carrete(bx - .35 + (i - .5) * .36, F + .6, .5, .15, .34 + .06 * (i % 2), c)
    for i, c in enumerate(('#7A2E3A', '#2F6257', '#D99A55', '#2F5A86', '#B9A3D6', '#C25E3A')):
        torno([(0, 0), (.13, 0), (.13, 1.7), (0, 1.7)], (bx - 3.6 + i * .34, F + 3.0, 1.0), mat('rollo' + c, c, rug=.85, grano=.1), 18)
    persona(bx + 2.8, F + 1.7, '#24405E', pelo='#8C8790', falda='#F3EDE1', oficio='delantal', giro=-.2)
    balda(bx - .2, F + 2.95, 1.0, 1.5, [doblada(c) for c in ('#7A2E3A', '#2F6257', '#D99A55')])
    balda(bx - .2, F + 2.95, 1.5, 1.5, [doblada(c) for c in ('#2F5A86', '#E7CFA6', '#C25E3A')])
    # la rampa y su barandilla: se entra sin escalón
    prisma([(-1.1, 0), (.95, .14), (.95, 0)], 1.1, (bx + 1.05, F - .6, ACERA), PIEDRA2(), eje='y', bisel=.006)
    caja((1.9, 1.1, .14), (bx + 2.95, F - .6, ACERA), PIEDRA2(), .01)
    curva([(bx + .0, F - 1.12, ACERA + .82), (bx + 1.95, F - 1.12, ACERA + .98), (bx + 2.6, F - 1.12, ACERA + .98)], .026, HIERRO())
    for x, z in ((.05, 0), (1.0, .07), (2.0, .14), (2.58, .14)):
        curva([(bx + x, F - 1.12, ACERA + z), (bx + x, F - 1.12, ACERA + .84 + z)], .02, HIERRO())
    if GENTE:
        persona(bx - 2.6, F - 1.8, '#DDA08D', pelo='#D9A24A', falda='#3A3550')
        persona(bx - 1.95, F - 1.65, '#2F6257', pelo='#2A1B12', falda='#5C5768')


# ---------------------------------------------------------------- CONTRATAR: el mismo local, de vacío a abierto
def maqueta(x, y, z, k=.3):
    """el local del visitante, en pequeño: lo que se ve en la demo"""
    a = 7.2 * k
    caja((a + .3, 2.2 * k + .2, .05), (x, y + .8 * k, z), MADERA(), .01)
    c = CAL()
    caja((a, 1.6 * k, 4.6 * k), (x, y + 1.1 * k, z + .05), c, .01)
    caja((a + .06, 1.7 * k, .3 * k), (x, y + 1.1 * k, z + .05 + 4.5 * k), PIEDRA(), .01)
    caja((5.7 * k, .05, .95 * k), (x, y + .26 * k, z + .05 + 3.25 * k), mat('viol_mq', '#8A1FF0', rug=.5, grano=0, luz=.7 if NOCHE else .15, luzcolor='#8A1FF0'), .005)
    letras('Tu negocio', (x, y + .26 * k - .04, z + .05 + 3.7 * k), .5 * k, lucido('#FFFFFF', 1.8), 'Bricolage', .01, 1, 5 * k)
    toldo(x, y + .3 * k, 0, z + .05 + 3.15 * k, 5.9 * k, mat('viol_mq', '#8A1FF0'), VIOLETA2(), 1.0 * k, .4 * k, 13)
    for px, aa, zz, hh in ((-1.55, 3.1, .42, 2.0), (1.75, 1.5, .1, 2.4)):
        caja((aa * k, .02, hh * k), (x + px * k, y + .29 * k, z + .05 + zz * k), lucido('#FFD59A', 2.2), 0)
    for l in (-1, 1):
        maceta(x + l * 3.0 * k, y - .1 * k, z + .05, .22 * k, HOJA2)


def andamio(bx, x0, x1, z, y=None):
    y = F - .75 if y is None else y
    mt = mat('tubo', '#C9CBD2', rug=.35, metal=.8, grano=0)
    for x in (x0, x1):
        for yy in (y - .4, y + .4):
            curva([(bx + x, yy, ACERA), (bx + x, yy, z + 1.15)], .028, mt)
        curva([(bx + x, y - .4, z + 1.05), (bx + x, y + .4, z + 1.05)], .022, mt)
    for zz in (z + .55, z + 1.05):
        curva([(bx + x0, y - .4, zz), (bx + x1, y - .4, zz)], .02, mt)
    for a, b in ((x0, x1), (x1, x0)):
        curva([(bx + a, y - .4, ACERA + .15), (bx + b, y - .4, z - .1)], .02, mt)
    caja((x1 - x0 + .2, .85, .06), (bx + (x0 + x1) / 2, y, z), MADERA(), .008)


def local_fase(bx, fase, txt=None):
    """0 vacío · 1 con la demo delante · 2 en obras · 3 abierto. Es el mismo local que el de la portada"""
    w, h = 7.2, 4.75
    gris = mat('sinpintar', '#C9C2B6', varia=.1)
    pared = gris if fase < 2 else CAL()
    muro(w, h, [(-1.55, .42, 3.1, 2.15), (1.75, .1, 1.5, 2.55)], (bx, F, 0), pared)
    cuerpo(bx, F, w, h, 6, pared)
    caja((w + .02, .12, .42), (bx, F - .04, 0), PIEDRA2(), .015)
    cornisa(bx, F, h - .12, w + .1, PIEDRA(), .34, .3)
    caja((w - .3, .3, .35), (bx, F + .25, h + .2), pared, .02)
    for l in (-1, 1):
        caja((.42, .12, h - .5), (bx + l * (w / 2 - .25), F - .05, .4), PIEDRA(), .02)
        caja((.54, .18, .14), (bx + l * (w / 2 - .25), F - .07, h - .32), PIEDRA(), .02)
    rz, rw, rh = 3.32, 5.7, .92
    if fase != 1:
        caja((rw + .16, .1, rh + .16), (bx, F - .06, rz - .08), HIERRO(), .02)
        caja((rw, .06, rh), (bx, F - .13, rz), {0: mat('sinrot', '#A79F93', rug=.8), 2: mat('imprim', '#6F5A9C', rug=.8, grano=.06), 3: VIOLETA()}[fase], .012)
    if fase == 3:       # abierto: el nombre, encendido
        letras('Tu negocio', (bx, F - .17, rz + rh / 2), .62, lucido('#FFFFFF', 1.8), 'Bricolage', .03, 1, 4.6)
    RECTOS['rotulo'] = (bx - rw / 2, bx + rw / 2, rz, rz + rh, F - .16)
    ca = MADERA() if fase >= 2 else mat('madera_v', '#8E7C6B', rug=.8, grano=.2, esc_grano=16)
    escaparate(bx, F, -1.55, 3.1, 2.15, .42, ca, divisiones=2)
    puerta(bx, F, 1.75, 1.5, 2.55, ca)
    if fase == 0:
        pap = mat('estraza', '#C9AE84', rug=.95, grano=.2)
        for i in range(3):
            caja((1.05, .01, 2.1), (bx - 2.58 + i * 1.03, F + .22 + .004 * (i % 2), .45), pap, 0, rot=(0, (i - 1) * .012, 0))
        caja((1.3, .01, 2.3), (bx + 1.75, F + .22, .2), pap, 0)
        letrero('LIBRE', bx - 1.55, F + .1, 1.25, 1.3, .56, '#F7F4EE', '#B93A32')
    else:
        if fase == 3:
            tu_tienda(bx, F)
        else:
            interior(bx, F, w, 3.1, 3.4, '#D9D0C2', '#B48D66', 90 if fase > 1 else 30, cuadros_=0, lamparas=0, planta=0)
    if fase == 1:       # la demo: dibujada a tiza sobre la fachada, y en la mesa, la maqueta
        ti = lucido('#FFFFFF', .85)
        def trazo(pts):
            for (xa, za), (xb, zb) in zip(pts, pts[1:]):
                n = max(1, int(math.hypot(xb - xa, zb - za) / .2))
                for i in range(n):
                    if i % 2 == 0:
                        t0, t1 = i / n, (i + 1) / n
                        curva([(bx + xa + (xb - xa) * t0, F - .03, za + (zb - za) * t0), (bx + xa + (xb - xa) * t1, F - .03, za + (zb - za) * t1)], .02, ti)
        trazo([(-2.85, 3.32), (2.85, 3.32), (2.85, 4.24), (-2.85, 4.24), (-2.85, 3.32)])
        trazo([(-2.95, 3.1), (2.95, 3.1), (3.15, 2.62), (-3.15, 2.62), (-2.95, 3.1)])
        letras('Tu negocio', (bx, F - .05, 3.78), .5, ti, 'Bricolage', .01, 1, 4.6)
        caja((2.7, .95, .07), (bx - .35, F - 2.1, .82), MADERA(), .015)
        for sx in (-1.2, 1.2):
            for sy in (-.36, .36):
                caja((.07, .07, .68), (bx - .35 + sx, F - 2.1 + sy, ACERA), MADERA(), .008)
        maqueta(bx - .35, F - 2.3, .89, .3)
        persona(bx + 1.75, F - 2.05, '#D99A55', pelo='#2A1B12', falda='#3A3550')
        robot(bx - 2.65, F - 2.0, k=1.12)
        if NOCHE:
            luz_area((bx - .35, F - 3.4, 3.4), 1.6, 1.0, 45, '#FFE0B8', rot=(math.radians(35), 0, 0))
    if fase == 0:       # nos cuenta su negocio
        persona(bx - .1, F - 1.9, '#D99A55', pelo='#2A1B12', falda='#3A3550')
        robot(bx + 1.15, F - 1.85, k=1.12)
        modelo('mensaje', 'GloboRaiz', .8, (bx - .1, F - 1.95, 2.02))
    if fase == 2:
        andamio(bx, -3.0, .3, 1.5)
        surtido(bx - 1.2, F + 3.0, .16, 2.8, 4, .45, ['#C9B79C', '#B9A78C', '#D8CDBB'], 9)
        robot(bx - .55, F - .85, z=1.56, k=1.0)
        # las letras o la lona, según quién mire: en la página, el rótulo con su nombre
        for x, c in ((-2.5, '#8A1FF0'), (-2.15, '#F3EDE1')):
            torno([(0, 0), (.13, 0), (.14, .26), (.12, .26), (.12, .22), (0, .22)], (bx + x, F - .8, 1.56), mat('cubo' + c, '#C9CBD2', rug=.4, metal=.6, grano=0), 20)
            disco_ = torno([(0, 0), (.12, 0), (0, .001)], (bx + x, F - .8, 1.79), mat('pint' + c, c, rug=.3, grano=0), 20)
        persona(bx + 1.35, F - 2.0, '#D99A55', pelo='#2A1B12', falda='#3A3550')
        persona(bx + 2.5, F - 1.95, '#2E9C98', pelo='#20160F', falda='#2A2233', pose='saluda', giro=-.3)
        modelo('contratar', 'Flota1', .86, (bx + 1.92, F - 2.25, .72))
        for i in range(4):
            caja((.9 - i * .06, .4, .07), (bx + 3.35, F - .7, ACERA + i * .075), MADERA(), .006)
    if fase == 3:
        toldo(bx, F - .02, 0, 3.2, 5.9, VIOLETA(), VIOLETA2(), 1.15, .42, 15)
        for i in (-1.9, 0, 1.9):
            foco_rotulo(bx + i, F - .05, 4.42)
        cs = ['#B93A32', '#F2C14B', '#2E9C98', '#8A1FF0', '#E07B3A']
        for i in range(15):
            x, z = -3.5 + i * .5, 5.35 - .42 * math.sin(math.pi * i / 14)
            prisma([(-.15, 0), (.15, 0), (0, -.34)], .02, (bx + x, F - .5, z), mat('band%d' % (i % 5), cs[i % 5], rug=.7, grano=.03), eje='y', bisel=0)
        curva([(bx - 3.6, F - .5, 5.38), (bx, F - .5, 4.94), (bx + 3.6, F - .5, 5.38)], .012, HIERRO())
        robot(bx + .85, F - 1.75, k=1.12)
        persona(bx - .42, F - 2.0, '#D99A55', pelo='#2A1B12', falda='#3A3550')      # entre el escaparate y la puerta: no tapa a quien atiende
        persona(bx + 2.35, F - 1.9, '#B93A32', pelo='#D9A24A', falda='#2F5A86')
        persona(bx + 2.95, F - 2.05, '#7FB7BE', pelo='#D9A24A', alto=1.1, falda='#3A3550')
        maceta(bx - 3.35, F - .5, ACERA, .24, HOJA2)


def obra(bx):
    local_fase(bx, 2)
    letras('CONTRATAR', (bx, F - .2, 3.78), .6, lucido('#FFFFFF', 1.8), 'Bricolage', .06, 1.04, 5.1)
    if LUCES:
        for i in (-1.9, 0, 1.9):
            foco_rotulo(bx + i, F - .05, 4.42)
    for l in (-1, 1):     # valla de obra
        X = bx + l * 5.3
        for x in (-.8, .8):
            caja((.06, .4, .95), (X + x, F - 2.6, ACERA), HIERRO(), .008)
        for i in range(8):
            caja((.24, .05, .26), (X - .84 + i * .24, F - 2.62, ACERA + .66), mat('vall%d' % (i % 2), ['#E8772E', '#F7F4EE'][i % 2], rug=.6, grano=0), 0)


# ---------------------------------------------------------------- NOSOTROS: la oficina
def oficina(bx):
    w, h = 10.2, 6.3
    m = mat('cal_o', '#F6F1EA')
    vs = [(x, 4.15, 2.6, 1.55) for x in (-3.2, 0, 3.2)]
    muro(w, h, [(-3.0, .4, 3.3, 2.4), (.15, .1, 1.7, 2.7), (3.1, .4, 3.1, 2.4)] + vs, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    caja((w + .02, .1, .36), (bx, F - .03, 0), mat('grafito', '#3A3448', rug=.5, grano=.03), .015)
    osc = mat('marco_o', '#241B3A', rug=.4, grano=.02)
    escaparate(bx, F, -3.0, 3.3, 2.4, .4, osc, divisiones=2)
    escaparate(bx, F, 3.1, 3.1, 2.4, .4, osc, divisiones=2)
    puerta(bx, F, .15, 1.7, 2.7, VIOLETA(), cartel=False)      # delante va el robot
    interior(bx, F, w, 3.05, 3.6, '#ECE2FA', '#B08A63', 140, '#FFE9CC', planta=0)
    # planta de arriba: el equipo trabajando
    caja((w - .5, .05, 1.9), (bx, F + 2.6, 3.95), mat('int_o', '#EFE7FA', grano=.03), 0)
    caja((w - .5, 2.8, .06), (bx, F + 1.4, 3.95), mat('suelo_o', '#B08A63', rug=.5, grano=.04), 0)
    luz_area((bx, F + 1.2, 5.75), w * .7, 1.6, 70 if ESTADO == 'dia' else 150, '#FFE4C0')
    for i, (x, z, a, b) in enumerate(vs):
        for (tx, tz, px, pz) in ((a, .06, 0, 0), (a, .06, 0, b - .06), (.06, b, -a / 2 + .03, 0), (.06, b, a / 2 - .03, 0), (.05, b, 0, 0)):
            caja((tx, .08 + CRUCE * (tx > tz), tz), (bx + x + px, F + .16, z + pz), osc, .008)
        caja((a, .015, b), (bx + x, F + .17, z), cristal(), 0)
        caja((a + .3, .2, .08), (bx + x, F - .05, z - .08), PIEDRA(), .015)
        persona(bx + x - .45, F + 1.5, ['#E8772E', '#2E9C98', '#7C4DFF'][i], pelo=['#2A1B12', '#7A3B1E', '#20160F'][i], z=3.72, pose=['habla', 'quieta', 'cafe'][i], giro=.3, oficio='dentro')
        planta_alta(bx + x + 1.05, F + 2.2, 3.98, 1.1)
        cuadro(bx + x + .3, F + 2.55, 4.95, .5, .5, Random(i + 3))
        caja((.62, .05, .42), (bx + x + .45, F + 1.0, 4.62), osc, .01)
        caja((.56, .01, .36), (bx + x + .45, F + .97, 4.65), lucido('#B99BFF', 2.2), 0)
        caja((1.9, .5, .05), (bx + x, F + 1.05, 4.52), MADERA(), .01)
    cornisa(bx, F, h - .12, w + .08, PIEDRA(), .3, .24)
    caja((w - .3, .28, .4), (bx, F + .25, h), m, .02)
    # el rótulo, como el logotipo
    z, rh = 3.0, .84
    caja((6.3 + .14, .1, rh + .14), (bx, F - .05, z - .07), mat('viol_o', '#7C3AED', rug=.4, grano=0, luz=1.2 if LUCES else .1, luzcolor='#8A3FF5'), .02)
    caja((6.3, .08, rh), (bx, F - .1, z), mat('rot_o', '#140D26', rug=.4, grano=0), .015)
    a = letras('Impact', (0, F - .17, z + rh / 2), .58, lucido('#FFFFFF', 1.9), 'Bricolage', .05, 1.0)
    b = letras('Were', (0, F - .17, z + rh / 2), .58, lucido('#A45CFF', 2.4), 'Bricolage', .05, 1.0)
    bpy.context.view_layer.update()
    la, lb = a.dimensions.x, b.dimensions.x
    a.location.x = bx - (la + lb + .05) / 2 + la / 2
    b.location.x = bx + (la + lb + .05) / 2 - lb / 2
    RECTOS['rotulo'] = (bx - 3.15, bx + 3.15, z, z + rh, F - .17)
    # dentro, abajo: mesa de trabajo con una maqueta y estantería
    maqueta(bx - 3.0, F + .75, .95, .27)
    caja((2.6, .9, .06), (bx - 3.0, F + .95, .9), MADERA(), .01)
    modelo('servicios', 'Flota2', .95, (bx + 2.6, F + .9, 1.02))
    modelo('servicios', 'Flota3', .95, (bx + 3.85, F + .9, 1.02))
    caja((2.7, .8, .6), (bx + 3.1, F + .95, .42), BLANCO(), .03)
    robot(bx - .35, F - 1.75, k=1.3)
    persona(bx + 1.0, F - 1.45, '#7C4DFF', pelo='#2A1B12', falda='#241B3A')
    # cabina y buzón: llamar y escribir
    X = bx - 6.6
    vc = mat('cabina', '#2B6A58', rug=.4, grano=.02)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caja((.08, .08, 2.45), (X + sx * .5, F - 1.7 + sy * .5, ACERA), vc, .01)
    caja((1.14, 1.14, .1), (X, F - 1.7, ACERA), vc, .015)
    caja((1.18, 1.18, .34), (X, F - 1.7, ACERA + 2.4), vc, .03)
    letras('TELÉFONO', (X, F - 2.32, ACERA + 2.57), .17, lucido('#FFF3DC', 1.8), 'Bricolage', .02, 1.02, 1.0)
    for z in (.9, 1.65):
        caja((1.0, .03, .04), (X, F - 2.2, ACERA + z), vc, 0)
    caja((.95, .01, 2.3), (X, F - 2.19, ACERA + .1), cristal(), 0)
    caja((.42, .14, .62), (X, F - 1.3, ACERA + 1.05), HIERRO(), .03)
    curva([(X - .13, F - 1.42, ACERA + 1.55), (X - .2, F - 1.46, ACERA + 1.4), (X - .13, F - 1.42, ACERA + 1.22)], .035, ROJO())
    if LUCES:
        luz_punto((X, F - 1.7, ACERA + 2.25), 26, '#FFE3B0', .15)
    X = bx + 6.3
    am = mat('buzon', '#F2C230', rug=.35, grano=.02)
    torno([(0, 0), (.34, 0), (.34, .1), (.3, .14), (.3, 1.05), (.36, 1.08), (.36, 1.16), (.3, 1.24), (.16, 1.34), (0, 1.38)], (X, F - 1.8, ACERA), am, 36)
    caja((.36, .06, .05), (X, F - 2.08, ACERA + .86), HIERRO(), .01)
    letras('CORREO', (X, F - 2.13, ACERA + .62), .12, HIERRO(), 'Bricolage', .01, 1, .42)


# ---------------------------------------------------------------- 404: el solar
def solar(bx):
    w = 11.0
    caja((w + 1, 12, .1), (bx, F + 5.5, .06), mat('tierra', '#A88D66', rug=.95, grano=.8, varia=.2), 0)
    random.seed(404)
    for i in range(int(w / .3)):      # valla de tablas
        x = bx - w / 2 + .15 + i * .3
        caja((.27, .05, 1.95 + random.uniform(-.1, .1)), (x, F + .02, ACERA - .02), mat('tabla%d' % random.randint(0, 3), random.choice(['#B98A5C', '#A97B4F', '#C49A6C', '#9C7049']), rug=.85, grano=.25, esc_grano=14), .01, rot=(0, random.uniform(-.015, .015), 0))
    for z in (.55, 1.6):
        caja((w, .05, .1), (bx, F + .07, z), MADERA(), .01)
    letras('404', (bx, F - .04, 1.13), 1.02, mat('pint404', '#FFF6E6', rug=.8, grano=.1), 'Bricolage', .012, 1.06)
    for x, r in ((-4.6, .55), (-3.7, .4), (4.3, .6), (3.3, .42)):
        esfera(r, (bx + x, F + 1.0, 1.9 + r * .2), HOJA() if r > .5 else HOJA2(), (1, 1, 1.1), 4, r * .4)
    arbol(bx + 2.4, F + 2.6, 4.6, 1.3, HOJA2)
    # quien se ha quedado mirando, y un gato en la valla
    robot(bx - 1.9, F - 1.7, k=1.2)
    g = mat('gato', '#6A6570', rug=.75, grano=.12)
    X, Z = bx + 1.75, 2.12
    esfera(.17, (X, F, Z + .15), g, (1.35, .8, 1), 4)
    esfera(.13, (X - .2, F - .06, Z + .34), g, (1.05, .95, .92), 4)
    for l in (-1, 1):
        prisma([(-.05, 0), (.05, 0), (0, .11)], .03, (X - .2 + l * .075, F - .06, Z + .43), g, eje='y', bisel=.008)
        esfera(.018, (X - .2 + l * .05, F - .175, Z + .36), mat('ojog', '#C9E26A', rug=.2, grano=0, luz=1), sub=2)
    curva([(X + .2, F, Z + .12), (X + .42, F - .1, Z - .05), (X + .4, F - .12, Z - .4)], .035, g)


# ---------------------------------------------------------------- las tiendas, con los colores y la letra de su web de ejemplo
C = lambda n, c, rug=.8, grano=.2, **k: mat(n, c, rug=rug, grano=grano, **k)
PLANO = lambda n, c: mat(n, c, rug=.5, grano=.03)


def of_gimnasio():      # Atalaya: la barra y los discos
    am, ro = PLANO('dam', '#F2B705'), PLANO('dro', '#D8232A')
    local(C('goma_f', '#26292C'), 6.6, ('ATALAYA', 'SofiaExtra', .62, mat('hueso', '#F2F0EA', rug=.5, grano=0), 5), (-1.1, 3.9, .32, 2.4), (2.4, 1.4, 2.55), [(x, 4.25, 1.45, 1.5) for x in (-2.2, 0, 2.2)],
          marco=HIERRO(), marco_v=am, pared='#D8D2C6', suelo='#33363A', divs=3, remate='peto', fondo_rot=PLANO('goma', '#0E0F10'), zocalo=(am, .3))
    for k in range(3):
        caja((3.0, .35, .06), (-1.3, F + 2.4, .4 + k * .62), HIERRO(), .01)
        for q in range(5):
            disco(-2.5 + q * .6, F + 2.3, .66 + k * .62, .19, [am, ro, HIERRO()][(q + k) % 3], .08, 28)
    # la barra cargada, de cara a la calle
    for x, z, r, m in ((-2.15, 1.2, .74, am), (-.35, 1.1, .64, ro)):
        disco(x, F + .75, z, r, m, .16, 56, .03)
        aro(x, F + .67, z, r * .8, .025, HIERRO())
        disco(x, F + .66, z, r * .26, CROMO(), .1, 32)
        torno([(0, 0), (.055, 0), (.055, .4), (0, .4)], (x, F + .62, z), CROMO(), 20, rot=(math.pi / 2, 0, 0))
    with grupo('saco'):
        torno([(0, 0), (.2, 0), (.22, .1), (.22, .95), (.16, 1.05), (.02, 1.1), (.02, 1.6), (0, 1.6)], (2.35, F + 1.6, 1.05), ro, 28)


def of_autoescuela():   # Rotonda: azul de señal y asfalto
    az, am = PLANO('azs', '#0A4DA2'), PLANO('amb', '#FFC21A')
    local(C('azul_f', '#4E86CC'), 6.3, ('Rotonda', 'Overpass', .5, mat('blanco_h', '#FFFFFF', rug=.45, grano=0), 5), (-1.1, 3.9, .38, 2.3), (2.4, 1.35, 2.5), [(-1.9, 4.2, 1.2, 1.5), (0, 4.2, 1.2, 1.5), (1.9, 4.2, 1.2, 1.5)],
          marco=BLANCO(), fondo_rot=az, pared='#E8EEF5', suelo='#23272C', remate='peto', zocalo=(PLANO('asf', '#23272C'), .34))
    y = F + 1.3
    def poste(x, z):
        torno([(0, 0), (.03, 0), (.03, z), (0, z)], (x, y + .05, .16), CHAPA(), 12)
    poste(-2.35, 1.2); poste(-1.0, 1.4); poste(.25, 1.2)
    # glorieta, la grande; triángulo y stop, a los lados
    disco(-1.0, y, 1.75, .66, BLANCO(), .05, 56)
    disco(-1.0, y - .03, 1.75, .6, az, .05, 56)
    for i in range(3):
        a0 = i * 2 * math.pi / 3 + .3
        curva([(-1.0 + .33 * math.cos(a0 + t), y - .07, 1.75 + .33 * math.sin(a0 + t)) for t in (0, .5, 1.0, 1.35)], .048, BLANCO())
        a = a0 + 1.72
        px, pz = -1.0 + .33 * math.cos(a), 1.75 + .33 * math.sin(a)
        prisma([(-.13, -.1), (.13, -.1), (0, .14)], .04, (px, y - .07, pz), BLANCO(), eje='y', bisel=0).rotation_euler.y = -(a + math.pi / 2 - math.pi / 2)
    prisma([(-.42, 0), (.42, 0), (0, .74)], .05, (-2.35, y, 1.2), ROJO(), eje='y', bisel=.03)
    prisma([(-.27, .08), (.27, .08), (0, .55)], .02, (-2.35, y - .035, 1.2), BLANCO(), eje='y', bisel=.01)
    prisma([(.4 * math.cos(math.pi / 8 + i * math.pi / 4), .4 * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)], .05, (.25, y, 1.65), ROJO(), eje='y', bisel=.02)
    letras('STOP', (.25, y - .05, 1.65), .2, BLANCO(), 'Overpass', .02, 1.0)
    with grupo('coche'):
        coche(-.5, F - 4.75, '#FFC21A', 3.5)
        caja((.62, .2, .3), (-.42, F - 4.75, 1.58), az, .04)
        letras('L', (-.42, F - 4.87, 1.73), .22, BLANCO(), 'Overpass', .02)


def of_restaurante():   # Casa Encina: el mantel de cuadros
    ve, cr = PLANO('encina', '#1F5540'), C('mantel', '#FAF5E8')
    local(C('verde_f', '#3C7A5F'), 6.3, ('Casa Encina', 'Caprasimo', .5, mat('crema_e', '#FFF3D6', rug=.45, grano=0), 5), (1.2, 3.7, .75, 1.9), (-2.1, 1.5, 2.55), [(x, 4.25, 1.05, 1.5) for x in (-2.1, 0, 2.1)],
          marco=cr, marco_v=cr, fondo_rot=ve, pared='#F2E3C2', suelo='#8A5A3A', remate='tejado', zocalo=(ve, .7), tol=(ve, VIOLETA2()), tono='#FFC98A', luz=120, dentro=dict(cuadros_=0, lamparas=0, rincon=''))
    q = cuadros('cuadros_e', '#1F5540', '#FAF5E8', 5.5)
    for x in (-.1, 1.2, 2.5):
        lampara(x, F + 1.4, 1.95, ve, .2)
    for x in (.3, 2.1):
        torno([(0, 0), (.04, 0), (.04, .72), (.5, .73), (.5, .78), (0, .78)], (x, F + 1.5, .16), BLANCO(), 36)
        caja((1.0, 1.0, .34), (x, F + 1.5, .62), q, .02)
        for l in (-1, 1):
            caja((.34, .34, .9), (x + l * .72, F + 1.7, .16), MADERA(), .04)
        torno([(0, 0), (.05, 0), (.06, .2), (.02, .28), (.02, .36), (0, .36)], (x, F + 1.4, .97), mat('bot1', '#7A2E22', rug=.15, grano=0), 14)
    # la mesa de fuera, puesta
    X, Y = 1.4, F - 1.95
    torno([(0, 0), (.26, 0), (.26, .03), (.04, .06), (.04, .7), (0, .7)], (X, Y, .16), HIERRO(), 24)
    caja((1.25, 1.05, .36), (X, Y, .56), q, .03)
    torno([(0, 0), (.2, .01), (.3, .035), (.3, .045), (0, .025)], (X, Y - .1, .92), BLANCO(), 40)
    for i in range(5):
        esfera(.055, (X + .12 * math.cos(i * 1.26), Y - .1 + .1 * math.sin(i * 1.26), .97), mat('croq', '#B8722E', rug=.8, grano=.2), (1.35, .9, .9), 3)
    torno([(0, 0), (.06, 0), (.012, .02), (.012, .12), (.07, .2), (.06, .3), (.055, .3), (0, .16)], (X + .42, Y - .15, .92), mat('copa', '#7A1F33', rug=.1, grano=0), 20)
    for l in (-1, 1):
        caja((.4, .4, .05), (X + l * .95, Y, .16 + .45), MADERA(), .015)
        caja((.04, .38, .5), (X + l * 1.13, Y, .16 + .5), MADERA(), .015)
        for sx in (-1, 1):
            for sy in (-1, 1):
                caja((.035, .035, .46), (X + l * .95 + sx * .16, Y + sy * .16, .16), MADERA(), .004)
    pizarra_acera(-.72, F - 1.3, 'MENÚ', 'Caprasimo')
    mostrador(1.6, F + 2.55, 2.6, ve, MADERA(), h=1.0)
    for q in range(2):
        balda(1.2, F + 3.12, 1.4 + q * .42, 3.4, [botella(['#1F5540', '#9A3B24', '#D9A24A'][(i + q) % 3]) for i in range(13)])
    persona(-2.12, F + 1.5, '#F3EDE1', pelo='#7A3B1E', falda='#1F5540', oficio='delantal', giro=.2)
    maceta(3.0, F - .55, ACERA, .22, HOJA)


def of_peluqueria():    # Malva: una melena
    ci = PLANO('ciruela', '#3A0D26')
    local(C('malva', '#E3B0CB'), 6.3, ('MALVA', 'SixCaps', .8, mat('rosado', '#FBE3EF', rug=.45, grano=0), 5), (-.8, 3.6, .45, 2.2), (2.35, 1.3, 2.5), [(-1.7, 4.2, 1.1, 1.6), (1.7, 4.2, 1.1, 1.6)],
          marco=ci, fondo_rot=ci, pared='#F9E6EF', suelo='#8D7080', remate='tejado', tipo='balcon', h_rot=.74, dentro=dict(cuadros_=0, rincon=''))
    # la melena de cobre, colgada en el escaparate
    r = random.Random(3)
    cob = [mat('pelo%d' % i, c, rug=.35, grano=0) for i, c in enumerate(('#A83D0C', '#C2551A', '#8C2F08', '#D26A2A'))]
    caja((1.75, .12, .1), (-1.65, F + .7, 2.5), ci, .02)
    for i in range(130):
        x = -2.5 + 1.7 * i / 129
        largo = 1.35 + .35 * math.sin(i * .11) + r.uniform(-.12, .12)
        y = F + .7 + r.uniform(-.07, .05)
        d = r.uniform(-.03, .03)
        curva([(x, y, 2.5), (x + d, y - .05, 2.5 - largo * .5), (x + d * 1.5 + .04 * math.sin(i * .4), y - .02, 2.5 - largo)], .011, cob[i % 4])
    for px in (-.15,):
        torno([(0, 0), (.27, 0), (.27, .04), (.06, .08), (.06, .45), (0, .45)], (px, F + 1.4, .16), CROMO(), 28)
        caja((.56, .54, .17), (px, F + 1.4, .58), ci, .06)
        caja((.54, .15, .68), (px, F + 1.68, .72), ci, .06)
        torno([(0, -.02), (.44, -.02), (.44, .02), (0, .02)], (px, F + 3.0, 1.75), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 48, rot=(math.pi / 2, 0, 0))
        torno([(0, -.02), (.4, -.02), (.4, .02), (0, .02)], (px, F + 2.96, 1.75), mat('espejo', '#DDE6EA', rug=.05, metal=1, grano=0), 48, rot=(math.pi / 2, 0, 0))
    persona(.62, F + 1.75, '#F3EDE1', pelo='#A83D0C', falda='#3A0D26', oficio='delantal', peinado='melena')
    persona(-.15, F + 1.42, '#E9A13B', pelo='#2A1B12', falda='#3A3550', z=.17, giro=.2, pose='sentado')      # en el sillón
    balda(-.95, F + 3.05, 1.2, 1.0, [bote(c, .05, .2) for c in ('#A83D0C', '#F3EDE1', '#C2551A', '#E3B0CB')], ci)
    surtido(2.35, F + 3.0, .95, 1.2, 3, .42, ['#A83D0C', '#F3EDE1', '#E3B0CB', '#3A0D26'], 6, ci)
    X = 3.22
    GRUPOS['aros'] = []
    torno([(0, 0), (.1, 0), (.12, .06), (.08, .1), (.08, .82), (.12, .86), (.1, .92), (0, 1.0)], (X, F - .2, 1.35), CROMO(), 20)
    for i in range(9):
        o = torno([(.086, 0), (.092, .02), (.092, .06), (.086, .08)], (X, F - .2, 1.46 + i * .082), [cob[0], BLANCO(), ci][i % 3], 20, rot=(0, .32, 0))
        GRUPOS['aros'].append(o)


def lirio(x, y, z, k=1.0):
    """un lirio abierto; cada pétalo cuelga de su eje para poder abrirse"""
    ve = mat('tallo', '#3F7A4B', rug=.6, grano=.05)
    curva([(x + .25 * k, y, z - 1.35 * k), (x + .1 * k, y, z - .7 * k), (x, y, z)], .032 * k, ve)
    for a, l in ((.9, .7), (-1.0, .62), (2.4, .5)):
        h = esfera(.5 * k * l, (x + .2 * k + .3 * k * math.sin(a), y - .05, z - .85 * k + .12 * math.cos(a)), ve, (.24, .1, 1), 3)
        h.rotation_euler = (0, a, 0)
    pet = [mat('petalo', '#FDF3EE', rug=.45, grano=.03), mat('petalo2', '#F6D3D2', rug=.45, grano=.03)]
    ejes = []
    for i in range(6):
        a = i * math.pi / 3 + .26
        me = bpy.data.meshes.new('petalo')
        bm = bmesh.new()
        n, mm = 12, 5
        rej = []
        for u in range(n + 1):
            t = u / n
            an = .2 * math.sin(math.pi * min(1, t * .97 + .03)) ** .75 * (1.05 - .25 * t)
            fila = []
            for v in range(mm):
                s = v / (mm - 1) * 2 - 1
                fila.append(bm.verts.new((s * an, -.1 * t * t - .05 * (1 - s * s) * math.sin(math.pi * t) + .28 * max(0, t - .72) ** 2 * -4, t * 1.02)))
            rej.append(fila)
        for u in range(n):
            for v in range(mm - 1):
                bm.faces.new((rej[u][v], rej[u][v + 1], rej[u + 1][v + 1], rej[u + 1][v]))
        for vv in bm.verts:
            vv.co *= k
        bm.to_mesh(me)
        bm.free()
        o = pon(me, 'petalo', (x, y, z), pet[i % 2], liso=True)
        sd = o.modifiers.new('s', 'SOLIDIFY')
        sd.thickness = .012 * k
        o.rotation_mode = 'XYZ'
        ejes.append((o, a))
    def abre(v):
        from mathutils import Matrix
        for i, (o, a) in enumerate(ejes):
            inc = (.16 + .62 * v) * (1 if i % 2 else .9)
            o.rotation_euler = (Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(inc, 4, 'X')).to_euler()
    abre(1)
    for i in range(6):
        a = i * math.pi / 3
        dx, dy = .13 * math.cos(a), .13 * math.sin(a)
        curva([(x, y, z + .1 * k), (x + dx * k * .5, y + dy * k * .5, z + .42 * k), (x + dx * k, y + dy * k, z + .62 * k)], .009 * k, ve)
        esfera(.034 * k, (x + dx * k, y + dy * k, z + .64 * k), mat('polen', '#D9550F', rug=.8, grano=.1), (1.7, .7, .8), 2)
    return abre


def of_estetica():      # Lirio: un lirio que se abre
    ho = PLANO('hoja_l', '#1F3D30')
    local(C('celadon', '#AECBA8'), 6.3, ('Lirio', 'TenorSans', .56, PLANO('hojal', '#1F3D30'), 4), (-1.0, 3.8, .4, 2.3), (2.4, 1.35, 2.5), [(x, 4.2, 1.1, 1.6) for x in (-1.8, 1.8)], tipo='balcon', marco=ho,
          fondo_rot=mat('petalof', '#FDFAF5', rug=.5, grano=.03), pared='#E6EEE2', suelo='#CDB9AC', remate='peto', focos=2, tono='#FFF1DC')
    caja((3.4, .9, .1), (-1.1, F + .9, .4), BLANCO(), .02)
    torno([(0, 0), (.2, 0), (.27, .16), (.24, .4), (.14, .5), (.16, .56), (.12, .56), (.1, .5), (0, .3)], (-1.62, F + .9, .5), mat('jarron', '#B83C0C', rug=.25, grano=0), 36)
    ABRE['lirio'] = lirio(-1.75, F + .85, 1.62, .92)
    for i, (x, c, hh) in enumerate(((-.55, '#F3E4D8', .3), (-.2, '#B83C0C', .22), (.12, '#CBD9C7', .34), (.42, '#1F3D30', .26))):
        torno([(0, 0), (.11, 0), (.11, hh * .8), (.07, hh), (.07, hh + .1), (0, hh + .1)], (x, F + .8, .5), mat('fras' + c, c, rug=.2, grano=0), 24)
    persona(.45, F + 2.3, '#FDFAF5', pelo='#2A1B12', falda='#1F3D30', oficio='bata')
    balda(.0, F + 3.1, 1.75, 1.6, [bote('#FDFAF5'), frasco('#F3C9B4'), bote('#CBD9C7'), frasco('#FDFAF5')])
    maceta(-3.05, F - .5, ACERA, .22, HOJA)


ABRE = {}


def of_fisioterapia():  # Henares: el vendaje
    ne, fu = PLANO('negra_f', '#0C2230'), PLANO('fucsia', '#D62A63')
    local(C('azul_h', '#2AA5DF'), 6.3, ('Henares', 'Bricolage', .5, mat('blanco_h', '#FFFFFF', rug=.45, grano=0), 4.8), (-.9, 4.0, .35, 2.35), (2.45, 1.3, 2.5), [(x, 4.2, 1.15, 1.45) for x in (-2.1, 0, 2.1)], marco=ne, fondo_rot=ne, remate='peto', pared='#DDEDF5', suelo='#C2A27E', divs=3, zocalo=(ne, .34))
    # la escultura, con las vendas puestas
    es = mat('escayola', '#EFECE7', rug=.8, grano=.12)
    X, Y, Z = -2.0, F + 1.0, .5
    caja((.8, .7, .16), (X, Y, .35), ne, .02)
    torno([(0, 0), (.2, 0), (.24, .12), (.17, .42), (.25, .72), (.27, .86), (.2, .98), (.075, 1.04), (.07, 1.16), (0, 1.16)], (X, Y, Z), es, 32).scale = (1.12, .72, 1.05)
    esfera(.145, (X, Y, Z + 1.4), es, (.92, 1, 1.2), 4)
    for l in (-1, 1):
        curva([(X + l * .24, Y, Z + .94), (X + l * .37, Y - .02, Z + .6), (X + l * .4, Y - .06, Z + .22)], .066, es)
        esfera(.095, (X + l * .25, Y, Z + .93), es, sub=3)
    for pts in ([(-.2, .98), (-.02, .7), (.17, .44)], [(.2, .98), (.05, .72), (-.14, .42)]):
        c = curva([(X + a, Y - .2 + .02 * abs(a), Z + b) for a, b in pts], .045, fu)
        c.scale = (1, 1, 1)
        c.data.bevel_depth = .034
    curva([(X + .3, Y - .06, Z + .82), (X + .36, Y - .09, Z + .6), (X + .39, Y - .13, Z + .36)], .05, fu)
    caja((1.5, .7, .14), (-.45, F + 2.3, .82), PLANO('camilla', '#1476B2'), .06)
    for dx in (-.6, .6):
        caja((.06, .5, .68), (-.45 + dx, F + 2.3, .16), CROMO(), .01)
    with grupo('pelota'):
        esfera(.42, (.15, F + 1.2, .58), fu, sub=5)
    esfera(.27, (.75, F + 1.0, .43), PLANO('pel_a', '#0C2230'), sub=5)
    for i, c in enumerate(('#D62A63', '#2AA5DF', '#0C2230', '#F2C14B')):       # rollos de venda
        torno([(.05, 0), (.12, 0), (.12, .1), (.05, .1), (.05, 0)], (-1.1 + i * .27, F + .7, .37), PLANO('venda' + c, c), 28)
    persona(-.7, F + 2.9, '#FFFFFF', pelo='#5B3A22', falda='#1476B2', oficio='bata')
    maceta(-3.05, F - .5, ACERA, .22, HOJA)


def of_dental():        # Sonrisa Alcarria: la arcada de cerámica
    co = C('coral', '#F26D5B', varia=.03)
    vi = PLANO('vino_d', '#3B0B12')
    local(co, 5.3, ('Sonrisa Alcarria', 'RedHat', .42, PLANO('vinol', '#3B0B12'), 5.2), (-1.0, 3.9, .35, 2.35), (2.4, 1.35, 2.5), marco=BLANCO(), fondo_rot=BLANCO(), pared='#FBE3DE', suelo='#D9C6BE', divs=3, remate='peto', tono='#FFF4EE', focos=0, zocalo=(vi, .3))
    ce = mat('ceramica', '#FFFDF8', rug=.18, grano=0)
    for i in range(10):      # la sonrisa, encima del rótulo
        t = (i - 4.5) / 4.5
        x, z = t * 2.35, 4.02 + .42 * t * t
        a = .5 - .1 * abs(t)
        o = caja((a * .92, .3, .62 - .16 * abs(t)), (x, F - .2, z - .3 + .35), ce, .12, rot=(0, -t * .34, 0))
        o.modifiers['b'].segments = 5
    q = [(-.5, .52), (-.6, .1), (-.47, -.3), (-.4, -.82), (-.24, -.86), (-.13, -.36), (0, -.24), (.13, -.36), (.24, -.86), (.4, -.82), (.47, -.3), (.6, .1), (.5, .52), (.24, .62), (0, .5), (-.24, .62)]
    o = prisma(q, .5, (-2.1, F + 1.0, 1.42), ce, eje='y', bisel=.14, liso=True)
    sb = o.modifiers.new('s', 'SUBSURF'); sb.levels = sb.render_levels = 2
    GRUPOS['muela'] = [o]
    caja((1.1, .8, .16), (-2.1, F + 1.0, .36), vi, .03)
    caja((1.9, .6, 1.05), (-.1, F + 1.9, .16), BLANCO(), .05)
    caja((1.9, .02, .16), (-.1, F + 1.59, .9), co, .01)
    persona(-.1, F + 2.5, '#FFFFFF', pelo='#2A1B12', falda='#3B0B12', oficio='bata')


def of_veterinaria():   # Huellas: el césped y la pelota
    am = PLANO('pelota_v', '#DCF046')
    bo = PLANO('bosque', '#0F3A1D')
    local(C('cesped', '#3F8F50'), 6.3, ('Huellas', 'Gabarito', .54, PLANO('bosql', '#0F3A1D'), 4.6), (-1.0, 3.8, .4, 2.3), (2.4, 1.35, 2.5), [(-1.7, 4.2, 1.1, 1.5), (1.7, 4.2, 1.1, 1.5)],
          marco=BLANCO(), fondo_rot=am, pared='#EEF3DE', suelo='#B79F86', remate='peto', zocalo=(bo, .34))
    caja((2.0, .7, .9), (-1.2, F + 1.9, .16), MADERA(), .04)
    persona(-1.2, F + 2.5, '#2F7A3F', pelo='#8C5A2B', falda='#FFFFFF', oficio='bata')
    torno([(0, 0), (.42, 0), (.46, .08), (.38, .15), (0, .13)], (-2.35, F + .8, .42), am, 32)
    g = mat('gaton', '#33323A', rug=.75, grano=.12)
    esfera(.22, (-2.35, F + .8, .78), g, (.95, .85, 1.15), 4)
    esfera(.12, (-2.35, F + .63, .76), BLANCO(), (.8, .5, 1.1), 3)
    esfera(.16, (-2.35, F + .7, 1.1), g, (1.05, .95, .92), 4)
    for l in (-1, 1):
        prisma([(-.06, 0), (.06, 0), (0, .13)], .04, (-2.35 + l * .1, F + .7, 1.2), g, eje='y', bisel=.01)
        esfera(.022, (-2.35 + l * .06, F + .555, 1.12), mat('ojog', '#C9E26A', rug=.2, grano=0, luz=1), sub=2)
    # el conejo
    cj = mat('conejo', '#E8CDB0', rug=.75, grano=.12)
    X, Y = .35, F + .85
    esfera(.17, (X, Y, .6), cj, (1, .9, 1.1), 4)
    esfera(.125, (X, Y - .06, .86), cj, sub=4)
    for l in (-1, 1):
        o = esfera(.055, (X + l * .055, Y - .04, 1.08), cj, (.75, .5, 2.6), 3); o.rotation_euler.y = l * .16
        esfera(.016, (X + l * .05, Y - .175, .88), NEGRO(), sub=2)
    caja((1.0, .6, .1), (.3, F + .85, .4), BLANCO(), .02)
    balda(-.4, F + 3.1, 1.75, 1.5, [bote('#E07B3A', .12, .3), bote('#2F7A3F', .12, .34), bote('#DCF046', .12, .3)])
    perro(.9, F - 1.6, '#F0DDC0', 1.25)
    esfera(.13, (.05, F - 1.75, .29), am, sub=4)
    aro(.05, F - 1.75, .29, .128, .006, BLANCO(), 40)
    persona(1.75, F - 1.7, '#DCF046', pelo='#D9A24A', falda='#0F3A1D')


PIE = [(-1.0, -.02), (-.55, .0), (.35, .02), (.72, .12), (.7, .36), (.38, .5), (.02, .78), (-.1, 1.2), (-.12, 1.72)]
PIE2 = [(-.62, 1.72), (-.6, 1.1), (-.72, .62), (-.86, .25), (-.7, .02), (-.3, -.02)]


def of_clinica():       # Alcarria: una sola línea
    ne = PLANO('negro_c', '#1B1B1B')
    ro = neon('berm', '#FF3B1C', 6 if ESTADO != 'dia' else 1.2)
    local(C('papel_c', '#F2F0EB', varia=.03), 6.3, ('Alcarria', 'Hanken', .52, PLANO('negrol', '#141414'), 4), (-1.0, 3.9, .35, 2.35), (2.4, 1.35, 2.5), [(x, 4.2, 1.25, 1.5) for x in (-2.1, 0, 2.1)],
          marco=ne, marco_v=ne, fondo_rot=BLANCO(), pared='#FFFFFF', suelo='#CFC8BC', remate='peto', divs=2, tono='#FFF8EE', zocalo=(PLANO('bermellon', '#E8391D'), .3))
    # el pie, dibujado con un tubo de luz de un solo trazo
    k, X, Z = 1.0, -1.6, .72
    pts = [(X + a * k, F + .7, Z + b * k) for a, b in PIE2] + [(X + a * k, F + .7, Z + b * k) for a, b in PIE[2:]]
    GRUPOS['trazo'] = [curva(pts, .04, ro)]
    for x in (.35, .95):
        caja((.5, .5, .08), (x, F + 1.9, .58), ne, .04)
        caja((.5, .08, .6), (x, F + 2.15, .66), ne, .04)
        caja((.05, .4, .42), (x, F + 1.9, .16), CROMO(), .01)
    persona(.35, F + 1.98, '#E8391D', pelo='#8C8790', falda='#5C5768', z=.09, pose='sentado', giro=.12)
    caja((1.5, .55, 1.0), (-1.5, F + 2.4, .16), BLANCO(), .04)
    persona(-1.5, F + 2.9, '#FFFFFF', pelo='#5B3A22', falda='#1B1B1B', oficio='bata')
    maceta(-3.05, F - .5, ACERA, .22, HOJA)


def of_academia():      # Alcázar: las comillas de cada idioma
    ro, am = C('rojo_a', '#C8102E', varia=.04), PLANO('ambar_a', '#FFC61A')
    ti = PLANO('tinta_a', '#17130F')
    local(ro, 6.3, ('Alcázar', 'Archivo', .5, mat('blanco_h', '#FFFFFF', rug=.45, grano=0), 5), (-.9, 3.9, .4, 2.3), (2.45, 1.3, 2.5), marco=BLANCO(), fondo_rot=ti, pared='#FFF7E0', suelo='#8A5A3A', remate='peto', zocalo=(ti, .34), focos=0)
    # las comillas que abren y las que cierran
    cm = lucido('#FFC61A', 1.5)
    for l in (-1, 1):
        for d in (0, .62):
            x, z = l * (1.75 - .31) + (d - .31) * 1.0, 5.05
            esfera(.24, (x, F - .1, z if l < 0 else z + .32), cm, (1, .42, 1), 4)
            pts = [(x - .19, z + .02), (x - .17, z + .35), (x + .1, z + .6)] if l < 0 else [(x + .19, z + .3), (x + .17, z - .03), (x - .1, z - .28)]
            curva([(a, F - .1, b) for a, b in pts], .075, cm)
    caja((2.3, .06, 1.15), (-1.3, F + 3.1, 1.2), MADERA(), .02)
    caja((2.12, .04, .98), (-1.3, F + 3.05, 1.285), mat('pizarra', '#20302C', rug=.8), .01)
    letras('ABC', (-1.75, F + 3.0, 1.8), .3, BLANCO(), 'Limelight', .01)
    for x in (-2.2, -.6):
        caja((1.1, .5, .06), (x, F + 1.5, .8), MADERA(), .015)
        for l in (-.45, .45):
            caja((.05, .4, .64), (x + l, F + 1.5, .16), HIERRO(), .005)
    for i, c in enumerate(('#C8102E', '#1F3FAE', '#0E6B4F', '#FFC61A')):
        caja((.42 - i * .03, .3, .08), (-2.35 + (i % 2) * .03, F + 1.45, .86 + i * .08), mat('lib' + c, c, rug=.6, grano=.03), .01)
    esfera(.2, (-.55, F + 1.45, 1.2), PLANO('globo_a', '#1F3FAE'), sub=4)
    torno([(0, 0), (.13, 0), (.03, .05), (.02, .14), (0, .14)], (-.55, F + 1.45, .86), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 20)
    persona(.45, F + 2.2, '#1F3FAE', pelo='#20160F', oficio='dentro')


def of_optica():        # Mirada Clara: el optotipo y el test de rojo y verde
    ro, ve = '#E0252B', '#1F9D55'
    local(C('gabinete', '#F1F3F0', varia=.03), 5.6, ('Mirada Clara', 'Lexend', .42, PLANO('negrol', '#141414'), 4.8), (-.9, 3.9, .4, 2.3), (2.45, 1.3, 2.5), marco=PLANO('negro_c', '#1B1B1B'), fondo_rot=BLANCO(), pared='#FFFFFF', suelo='#B9B3A8', remate='peto', focos=0, zocalo=(PLANO('verde_o', ve), .34))
    for l, c, nombre in ((-1, ro, 'guino'), (1, ve, 'gaf')):
        R = .42
        torno([(R - .045, -.05), (R + .045, -.05), (R + .06, 0), (R + .045, .05), (R - .045, .05), (R - .045, -.05)], (l * .54, F - .3, 4.25), neon(nombre, c, 4 if ESTADO != 'dia' else 1), 48, rot=(math.pi / 2, 0, 0))
    ne = PLANO('negro_c', '#1B1B1B')
    caja((.2, .07, .07), (0, F - .3, 4.29), ne, .02)
    for l in (-1, 1):
        caja((.3, .06, .06), (l * 1.12, F - .3, 4.37), ne, .02)
    # el optotipo: letras que van a menos
    caja((1.7, .08, 2.0), (-1.95, F + .9, .55), ne, .03)
    caja((1.58, .04, 1.88), (-1.95, F + .85, .61), lucido('#FFFFFF', 1.5), .01)
    for t, z, a in (('Ó', 2.05, .56), ('P T', 1.5, .34), ('I C A', 1.12, .22), ('V E O', .86, .14)):
        letras(t, (-1.95, F + .81, z), a, ne, 'Lexend', .01, 1.1)
    def gafa(c):
        def f(x, y, z):
            for l in (-1, 1):
                torno([(.055, -.01), (.075, -.01), (.075, .01), (.055, .01), (.055, -.01)], (x + l * .085, y, z + .09), mat('g' + c, c, rug=.3, grano=0), 20, rot=(math.pi / 2, 0, 0))
        return f
    cs = ['#141414', ro, '#9A6238', ve, '#2F5A86']
    for k in range(4):
        balda(-.1, F + 1.3, .62 + k * .5, 1.7, [gafa(cs[(i + k * 2) % 5]) for i in range(4)], BLANCO())
    persona(2.42, F + 1.6, '#FFFFFF', pelo='#5B3A22', falda='#0F6B39', oficio='bata')
    maceta(-3.05, F - .5, ACERA, .22, HOJA2)


def of_taller():        # Motor Henares: hormigón y naranja de seguridad
    na, go = PLANO('naranja', '#FF5A00'), PLANO('goma_t', '#16181A')
    m = C('hormigon', '#CFCFC8', varia=.12)
    muro(7, 5.2, [(-1.1, .02, 4.1, 2.75), (2.45, .1, 1.25, 2.45)], (0, F, 0), m)
    cuerpo(0, F, 7, 5.2, 6, m)
    cornisa(0, F, 5.1, 7, go, .22, .16)
    caja((6.4, .08, .86), (0, F - .06, 3.3), na if ESTADO == 'dia' else lucido('#FF5A00', .9), .015)   # de noche se enciende el fondo: la letra es negra
    letras('MOTOR HENARES', (0, F - .12, 3.73), .56, mat('goma_l', '#16181A', rug=.6, grano=0), 'BigShoulders', .05, 1.04, 5.7)
    for i in range(9):       # franja de aviso
        prisma([(0, 0), (.36, 0), (.6, .24), (.24, .24)], .02, (-3.4 + i * .76, F - .04, 2.88), go, eje='y', bisel=0)
    for x in (-1.6, 1.6):
        foco_rotulo(x, F - .05, 4.25)
    interior(0, F, 7, 2.95, 4, '#D9DAD6', '#77777A', 170, '#FFE7C4')
    puerta(0, F, 2.45, 1.25, 2.45, go)
    antes = set(col.objects)
    coche(-1.1, F + 2.2, '#E9E6DE', 3.2)
    GRUPOS['elevador'] = [o for o in col.objects if o not in antes]
    for q in GRUPOS['elevador']:
        q.location.z += .75
    for x in (-3.0, .85):
        caja((.2, .3, 2.5), (x, F + 2.3, .16), na, .03)
    with grupo('elevador'):
        caja((3.7, .2, .1), (-1.1, F + 2.2, .74), na, .02)
    persona(-1.2, F + 1.0, '#FF5A00', pelo='#2A1B12', falda='#2F3A45', oficio='mono', peinado='corto')
    for i in range(3):
        torno([(.14, -.09), (.3, -.09), (.33, -.05), (.33, .05), (.3, .09), (.14, .09), (.14, -.09)], (1.45, F - .55, .27 + i * .19), mat('goma', '#24212A', rug=.85, grano=0), 32)
    # el motor, sacado a la acera en su caballete
    X, Y = -2.85, F - .75
    caja((1.0, .55, .08), (X, Y, .3), go, .01)
    for l in (-1, 1):
        caja((.08, .5, .2), (X + l * .42, Y, .14), go, .01)
    caja((.9, .42, .34), (X, Y, .38), PLANO('gris_mot', '#6D7076'), .03)
    for i in range(4):
        torno([(0, 0), (.09, 0), (.09, .3), (0, .3)], (X - .33 + i * .22, Y - .06, .7), CROMO(), 20)
        caja((.13, .16, .1), (X - .33 + i * .22, Y - .06, .98), na, .02)
        curva([(X - .33 + i * .22, Y - .06, 1.08), (X - .33 + i * .22, Y + .02, 1.24), (X - .33 + i * .22, Y + .16, 1.2)], .02, na)
    caja((.96, .3, .12), (X, Y + .08, 1.12), go, .03)
    disco(X + .58, Y, .56, .2, CROMO(), .08, 32)


def of_escuela():       # Pequeñines: bloques de madera
    cs = {'az': '#1E77C9', 've': '#1F9A4C', 'ro': '#DB3B22', 'am': '#FFB400', 'na': '#F0A04B'}
    P = {k: mat('blo' + k, c, rug=.55, grano=.08, esc_grano=12) for k, c in cs.items()}
    ti = PLANO('madera_e', '#2B1D14')
    local(C('melocoton', '#FFC6A6'), 5.0, ('Pequeñines', 'Shantell', .48, PLANO('maderal', '#2B1D14'), 5.2), (-.9, 3.9, .4, 2.3), (2.45, 1.3, 2.5), marco=P['ro'], fondo_rot=P['am'], pared='#FFF3E0', suelo='#C2A27E', remate='peto', focos=0)
    # el castillo
    Y = F + .85
    def bl(x, z, a, h, c, g=.42):
        return caja((a, g, h), (x, Y, .42 + z), P[c], .03)
    bl(-2.55, 0, .34, .5, 'ro'); bl(-.95, 0, .34, .5, 'ro'); bl(-2.12, 0, .34, .5, 'az'); bl(-1.38, 0, .34, .5, 'az')
    bl(-1.75, .5, 2.0, .2, 'na')
    bl(-2.45, .7, .36, .42, 'ro'); bl(-1.05, .7, .36, .42, 've')
    bl(-1.75, .7, .8, .52, 'az')
    letras('a', (-2.45, Y - .23, 1.33), .22, BLANCO(), 'Shantell', .01); letras('c', (-1.05, Y - .23, 1.33), .22, BLANCO(), 'Shantell', .01)
    disco(-1.75, Y - .2, 1.36, .15, mat('blom', '#F2DEC0', rug=.55, grano=.05), .06, 32)
    prisma([(-.46, 0), (.46, 0), (0, .42)], .4, (-1.75, Y, 1.64), P['ve'], eje='y', bisel=.02)
    for x, c in ((-2.45, 'az'), (-1.05, 'am')):
        prisma([(-.24, 0), (.24, 0), (0, .27)], .4, (x, Y, 1.54), P[c], eje='y', bisel=.02)
    disco(-1.75, Y - .21, 1.8, .1, P['am'], .05, 28)
    for i in range(13):      # banderines
        x = -3.1 + i * .515
        z = 4.55 - .28 * math.sin(math.pi * i / 12)
        prisma([(-.16, 0), (.16, 0), (0, -.36)], .02, (x, F - .1, z), list(P.values())[i % 5], eje='y', bisel=0)
    persona(-.35, F + 1.9, '#DB3B22', pelo='#7A3B1E', falda='#1E77C9')
    with grupo('nino'):
        persona(.3, F + 1.5, '#FFB400', pelo='#2A1B12', alto=1.0, falda='#1E77C9')
    with grupo('nina'):
        persona(.75, F + 1.7, '#1F9A4C', pelo='#D9A24A', alto=.95, falda='#DB3B22')
    torno([(0, 0), (.3, 0), (.3, .06), (.1, .12), (.1, .9), (0, .9)], (-3.0, F - .7, .16), P['az'], 20)
    esfera(.3, (-3.0, F - .7, 1.2), P['am'], sub=4)


# las cuatro tiendas online
def of_suplementos():   # Forja Nutrición
    na = PLANO('forja', '#F0561D')
    local(C('forja_f', '#2A2D2E'), 6.1, ('FORJA NUTRICIÓN', 'SofiaExtra', .42, mat('blanco_h', '#FFFFFF', rug=.45, grano=0), 5.2), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), [(-1.75, 4.15, 2.5, 1.25), (1.75, 4.15, 2.5, 1.25)], marco=HIERRO(), marco_v=HIERRO(), fondo_rot=na, pared='#4A4F52', suelo='#55504C', divs=3, remate='peto', zocalo=(na, .3), entre=4.6, luz=130, dentro=dict(cuadros_=0, rincon='estante', tonos=['#E8A412', '#F2F0EA', '#F0561D', '#8A6238']))
    for k in range(3):
        balda(-1.0, F + 1.1, .5 + k * .72, 3.6, [bote(c, .19, .5, '#141616') for c in ('#E8A412', '#5C2A1C', '#F2F0EA', '#F0561D', '#8A6238', '#E8A412', '#3A3E40')[k:k + 6]], HIERRO())
    persona(2.42, F + 1.7, '#F0561D', pelo='#2A1B12', falda='#141616', oficio='dentro')


def of_moda():          # Lona & Hilo
    ve = PLANO('lona', '#22402F')
    local(C('lino', '#E7DFCF'), 6.9, ('Lona & Hilo', 'TenorSans', .48, mat('lino_l', '#FBF7EE', rug=.45, grano=0), 5), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), [(x, 4.2, 1.1, 1.75) for x in (-1.9, 1.9)], tipo='balcon', marco=ve, fondo_rot=ve, pared='#F3E6CE', suelo='#B99B76', remate='peto', zocalo=(ve, .34), tol=(ve, C('lino2', '#F4EEDF')), dentro=dict(cuadros_=0, rincon=''))
    for x, c in ((-2.3, '#D6A114'), (-1.15, '#22402F'), (0, '#8E8B84')):
        maniqui(x, F + .9, .42, c, 1.0, '#FBF7EE')
    curva([(-2.8, F + 2.6, 1.9), (.8, F + 2.6, 1.9)], .02, HIERRO())
    for i, c in enumerate(('#B93A32', '#D6A114', '#22402F', '#E7DFCF', '#2F5A86', '#8E8B84', '#D99A55', '#22402F')):
        caja((.1, .42, .85), (-2.6 + i * .44, F + 2.6, 1.02), mat('percha' + c, c, rug=.9, grano=.1), .02)
    persona(2.42, F + 1.7, '#22402F', pelo='#7A3B1E', falda='#E7DFCF', oficio='dentro')


def of_perfumeria():    # Ámbar y Lirio
    gr = C('vino_p', '#4A1626')
    local(gr, 6.6, ('Ámbar y Lirio', 'TenorSans', .39, PLANO('vinopl', '#4A1626'), 5), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), [(x, 4.2, 1.1, 1.6) for x in (-2.1, 0, 2.1)], marco_v=mat('laton2', '#B98F52', rug=.4, metal=.6, grano=0), marco=mat('laton2', '#B98F52', rug=.4, metal=.6, grano=0), fondo_rot=mat('marfil', '#FBF1E3', rug=.5, grano=.03), pared='#7E3046', suelo='#3A1420', remate='peto', tono='#FFDDB0', entre=4.6, luz=150, dentro=dict(cuadros_=0, rincon='estante', tonos=['#F0C68A', '#E98BA9', '#EBDD6E', '#F3EDE1']))
    for x, c, k in ((-2.3, '#F0C68A', 1.0), (-1.3, '#EBDD6E', 1.25), (-.3, '#8E6BC4', 1.0)):
        caja((.62 * k, .3 * k, .8 * k), (x, F + .85, .52), mat('perf' + c, c, rug=.06, grano=0), .08)
        torno([(0, 0), (.13 * k, 0), (.13 * k, .1 * k), (.09 * k, .12 * k), (.09 * k, .3 * k), (0, .3 * k)], (x, F + .85, .52 + .8 * k), NEGRO(), 24)
        caja((.3 * k, .02, .22 * k), (x, F + .85 - .16 * k, .75), mat('marfil', '#FBF1E3'), .005)
    caja((3.5, .8, .12), (-1.1, F + .85, .4), BLANCO(), .02)
    for k in range(2):
        balda(-.9, F + 3.0, 1.5 + k * .55, 2.8, [frasco(c) for c in ('#F0C68A', '#E98BA9', '#EBDD6E', '#B9A3D6', '#F3EDE1', '#C97B4A')])
    persona(.75, F + 2.2, '#FBF1E3', pelo='#2A1B12', falda='#4A1626', oficio='dentro')


def of_alimentacion():  # La Despensa de Olmo
    ve, ro = PLANO('olmo', '#26603A'), PLANO('rojo_o', '#CF4327')
    local(C('trigo', '#F3D98B'), 6.4, ('La Despensa de Olmo', 'Hanken', .38, mat('crema_e', '#FFF3D6', rug=.45, grano=0), 5.4), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), [(x, 4.2, 1.0, 1.45) for x in (-1.9, 1.9)], tipo='contra', marco=ve, fondo_rot=ve, pared='#F6E3AE', suelo='#A97B4F', remate='tejado', zocalo=(ve, .34), tol=(ro, VIOLETA2()), dentro=dict(cuadros_=0, rincon='estante', tonos=['#E8A412', '#CF4327', '#F2E0A8', '#5E8450']))
    pizarra_acera(.95, F - 1.25, 'HOY', 'Hanken')
    for k in range(3):
        balda(-1.0, F + 2.9, .8 + k * .6, 3.6, [bote(c, .13, .36, '#CF4327') for c in ('#E8A412', '#8A5A2B', '#CF4327', '#F2E0A8', '#5E8450', '#E8A412', '#7A2E22')])
    for x in (-2.4, -1.55, -.7):
        for i in range(3):
            torno([(0, 0), (.3 - i * .05, 0), (.32 - i * .05, .06), (.3 - i * .05, .16), (0, .16)], (x, F + .9, .42 + i * .165), mat('queso%d' % (i % 2), ['#E9B84A', '#F4E3B0'][i % 2], rug=.6, grano=.08), 30)
    for i, (x, c) in enumerate(((-2.9, '#CF4327'), (-2.1, '#7C9A55'))):
        cajon(x, F - .62, ACERA, .72, c)
    persona(.62, F + 1.9, '#26603A', pelo='#8C8790', falda='#FFF3D6', oficio='delantal')


TIENDAS = ['gimnasio', 'autoescuela', 'restaurante', 'peluqueria', 'estetica', 'fisioterapia', 'dental', 'veterinaria', 'clinica', 'academia', 'optica', 'taller', 'escuela',
           'suplementos', 'moda', 'perfumeria', 'alimentacion']

# lo que se mueve en los dos oficios que faltan en calle.py: el lirio se abre y el pie se dibuja
_mueve = mueve


def mueve():
    if OFICIO == 'estetica':
        return (-2.82, -.82, .95, 2.68, F + .85), 2.6, [1, 1, .72, .34, .06, 0, .02, .1, .25, .45, .66, .84, .96, 1], ABRE['lirio']
    if OFICIO == 'clinica':
        c = GRUPOS['trazo'][0].data
        def f(v): c.bevel_factor_end = v
        return (-2.66, -.76, .55, 2.6, F + .7), 2.4, [1, 0, .1, .22, .34, .46, .58, .7, .82, .92, 1, 1], f
    return _mueve()


# ---------------------------------------------------------------- la calle entera, en metros desde el local del visitante
CASAS = {
    'c1': lambda x: casa(x, 6.4, 6.9, mat('ocre2', '#E2B878'), 2, 0, 'tejado', 'balcon', carp=mat('verdep', '#3C6B5C', rug=.5, grano=.05)),
    'c2': lambda x: casa(x, 6.4, 8.1, mat('rosa2', '#E3B7A2'), 2, 1, 'peto', 'sencilla', carp=AZUL()),
    'c3': lambda x: casa(x, 7.2, 6.4, CAL(), 2, 0, 'tejado', 'balcon'),
    'c4': lambda x: casa(x, 6.8, 8.1, mat('siena', '#CF8A5E'), 2, 1, 'peto', 'sencilla', carp=VERDE(), contra=VERDE()),
    'c5': lambda x: casa(x, 7.0, 6.6, mat('azulc', '#B7CBD6'), 2, 0, 'tejado', 'balcon', carp=AZUL()),
    'c6': lambda x: casa(x, 6.6, 8.1, ladrillo('ladrillo', '#B05A3C', '#9C4B31', '#CDB79E'), 2, 1, 'peto', 'sencilla', carp=HIERRO()),
    'c7': lambda x: casa(x, 6.8, 6.5, mat('arena2', '#EAD5AE'), 2, 0, 'tejado', 'balcon', carp=VERDE()),
    'c8': lambda x: casa(x, 7.0, 8.1, mat('ocre3', '#D9A25E'), 2, 1, 'peto', 'sencilla', contra=mat('granate', '#6E2A34', rug=.5, grano=.04)),
}
X_TIENDAS = 48.2      # donde empieza la fila de tiendas
CALLE_ENTERA = [(13.35, 6.6, gimnasio), (20.0, 6.4, optica), (32.4, 16.0, mercado), (44.8, 6.4, CASAS['c1'])]
CALLE_ENTERA += [(X_TIENDAS + 3.5 + 7 * i, 7.0, (lambda n: lambda x: en(x, globals()['of_' + n]))(n)) for i, n in enumerate(TIENDAS)]
_x = X_TIENDAS + 7 * len(TIENDAS) + .2
for ancho, pieza in ((6.4, CASAS['c2']), (9.4, relojeria), (7.2, CASAS['c3']), (11.8, banco), (6.8, CASAS['c4']), (9.4, sastreria), (7.0, CASAS['c5']), (7.2, obra), (6.6, CASAS['c6']), (10.2, oficina),
                     (6.8, CASAS['c7']), (7.0, CASAS['c8']), (11.0, solar), (6.6, CASAS['c6']), (6.8, CASAS['c7'])):
    CALLE_ENTERA.append((_x + ancho / 2, ancho, pieza))
    _x += ancho + .2
_c = {f.__name__: x for x, _, f in CALLE_ENTERA}
SITIOS = {'servicios': _c['mercado'], 'mantenimiento': _c['relojeria'], 'seguridad': _c['banco'], 'calidad': _c['sastreria'], 'contratar': _c['obra'], 'nosotros': _c['oficina'], 'solar': _c['solar']}
# lo que se cruza delante: farolas, árboles y bancos, también en metros de la calle
X_FAROLAS = [16.6, 24.1, 40.7, 160.6 + 7.0]
if CLASE == 'sitio' or CLASE == 'mapa':
    print('SITIOS', json.dumps({'sitios': SITIOS, 'tiendas': X_TIENDAS, 'edificios': [(round(x, 2), w) for x, w, _ in CALLE_ENTERA]}))


def banco_calle(x):
    for k in range(3):
        caja((1.7, .11, .05), (x, F - 2.55 + k * .15, .6), MADERA(), .012)
    for k in range(2):
        caja((1.7, .05, .12), (x, F - 2.12, .78 + k * .17), MADERA(), .012)
    for l in (-.7, .7):
        caja((.05, .5, .46), (x + l, F - 2.38, .16), HIERRO(), .01)


def monta_sitio(nombre):
    cx = SITIOS[nombre]
    for x, ancho, pieza in CALLE_ENTERA:
        if abs(x - cx) < 20.5 + ancho / 2:
            random.seed(round(x * 10))
            pieza(x - cx)
            if x - ancho / 2 - cx > -20:       # medianera
                caja((.3, 5.0, 4.4), (x - ancho / 2 - .1 - cx, F + 3.4, 0), PIEDRA2(), .01)
    medio = next(a for x, a, _ in CALLE_ENTERA if x == cx) / 2
    # a los lados del edificio, siempre igual: farola, árbol y, donde cabe, un banco
    for l in (-1, 1):
        if nombre not in ('mantenimiento',) or l > 0:
            farola(l * (medio + .35), F - 2.75)
        arbol(l * (medio + (4.0 if nombre == 'contratar' else 5.6)), F - 2.55, 3.9, 1.15, HOJA if l < 0 else HOJA2)
    if nombre == 'mantenimiento':
        farola(-5.75, F - 2.75)
    if nombre in ('servicios', 'seguridad', 'calidad'):
        banco_calle(-(medio + 3.2))
    if GENTE and nombre != 'contratar':
        random.seed(nombre)
        ropa = random.sample(['#D99A55', '#B93A32', '#7FB7BE', '#2F5A86', '#E2628F', '#2E9C98'], 3)
        if nombre != 'mantenimiento':
            persona(-(medio + 1.9), F - 2.1, ropa[0], pelo='#2A1B12', falda='#3A3550', movil=True)
        persona(medio + 2.6, F - 1.9, ropa[1], pelo='#8C8790', falda='#5C5768')


# ---------------------------------------------------------------- escenas de cerca
PUESTOS = {      # color del toldo, luz y pieza
    'whatsapp': ('#1E9A4E', '#BFFFD6', lambda: modelo('mensaje', 'GloboRaiz', 1.18, (0, -.1, 1.06))),
    'tienda': ('#E8772E', '#FFD9B0', lambda: modelo('servicios', 'Flota1', 1.3, (0, -.1, 1.06), .22)),
    'web': ('#2F6FB5', '#CFE4FF', lambda: modelo('servicios', 'Flota2', 1.16, (0, -.1, 1.06), -.16)),
    'panel': ('#6D35D8', '#E0CCFF', lambda: panel_puesto()),
    'app': ('#C8568E', '#FFD3E8', lambda: modelo('servicios', 'Flota3', 1.34, (0, -.1, 1.06), .2)),
    'mantenimiento': ('#2B7A6B', '#D5FFF4', lambda: tren(.0, -.1, 1.72, .56)),
}


def panel_puesto():
    b = mat('pan_b', '#7C4DFF', rug=.3, grano=0)
    o = caja((1.75, .22, 1.2), (0, -.05, 1.06), b, .1); o.modifiers['b'].segments = 6
    caja((1.55, .04, .98), (0, -.17, 1.17), mat('pan_o', '#150E27', rug=.3, grano=0), .04)
    for i, (h, c) in enumerate(((.3, '#25D366'), (.5, '#60A5FA'), (.4, '#C4B5FD'), (.68, '#FB923C'))):
        caja((.2, .06, h), (-.48 + i * .32, -.2, 1.24), mat('barra' + c, c, rug=.3, grano=0, luz=.7, luzcolor=c), .03)
    caja((.5, .05, .06), (-.44, -.2, 2.0), mat('blancop', '#F5F3FF', rug=.4, grano=0, luz=.5, luzcolor='#FFFFFF'), .02)


def esc_puesto(k):
    color, frio, pieza = PUESTOS[k]
    lon = mat('lon' + k, color, rug=.7, grano=.06)
    caja((8, .1, 6), (0, 2.1, -.2), mat('fondo_p', '#4A3350', varia=.05), 0)
    for i in range(-9, 10):
        caja((.014, .03, 6), (i * .44, 2.04, 0), mat('junta_f', '#33223A', rug=.8, grano=0), 0)
    for l in (-1, 1):
        caja((.12, .12, 3.5), (l * 2.24, -.2, 0), HIERRO(), .01)
        caja((.12, .12, 3.5), (l * 2.24, 1.6, 0), HIERRO(), .01)
    toldo(0, 1.0, 0, 3.72, 4.6, lon, VIOLETA2(), 1.75, .5, 11)
    # mostrador
    caja((4.36, .95, .86), (0, .05, ACERA), MADERA(), .02)
    for i in range(12):
        caja((.012, .02, .8), (-2.0 + i * .364, -.43, .19), mat('junta_m', '#6B4226', rug=.8, grano=0), 0)
    caja((4.5, 1.08, .06), (0, .05, 1.0), mat('tapa_p', '#E9D9BE', rug=.5, grano=.05), .015)
    caja((1.7, .75, .05), (0, .0, 1.03), lon, .02)
    pieza()
    for l in (-1, 1):
        for i in range(2):
            lib = [('#C25E3A', '#F2C14B'), ('#7C9A55', '#E9A13B')][(l > 0) ^ (i > 0)]
            cajon(l * (1.28 + i * .62), -.05 + i * .06, 1.06 + i * 0, .54, lib[i])
    for l in (-1.45, 1.45):
        lampara(l, .1, 2.62, HIERRO(), .2)
        luz_punto((l, -.15, 2.5), 24, '#FFC680', .1)
    luz_area((0, -2.6, 3.0), 2.4, 1.2, 60, '#FFEBD0', rot=(math.radians(52), 0, 0))
    luz_area((-2.6, -1.2, 2.2), .8, 1.4, 18, frio, rot=(math.radians(80), 0, math.radians(-62)))


def esc_fase(n):
    local_fase(0, int(n))
    if n != '3':
        luz_area((0, F - 7, 6.5), 7, 3, 210, '#FFE0BE', rot=(math.radians(55), 0, 0))
    else:
        luz_area((0, F - 7, 6.5), 7, 3, 90, '#FFE0BE', rot=(math.radians(55), 0, 0))
    for l in (-1, 1):       # los vecinos, a oscuras
        muro(4, 6.2, [], (l * 5.72, F + .1, 0), mat('vecino_f', '#4A3350', varia=.05))


def esc_camara(n):
    """la puerta de la cámara: siete cerrojos, uno por apartado de la página; el volante gira al echarlos"""
    n = int(n)
    pa = mat('pared_c', '#4B3D66', varia=.06)
    caja((9, .2, 8), (0, 1.2, -1), pa, 0)
    for ix in range(-4, 5):
        for iz in range(-1, 6):
            caja((1.02, .04, 1.02), (ix * 1.08, 1.08, iz * 1.08), mat('plancha%d' % ((ix + iz) % 2), ['#54466F', '#4E4068'][(ix + iz) % 2], rug=.45, metal=.35, grano=.05), .03)
            for sx in (-.42, .42):
                for sz in (.1, .92):
                    esfera(.025, (ix * 1.08 + sx, 1.05, iz * 1.08 + sz), mat('remache', '#8E82A8', rug=.4, metal=.6, grano=0), sub=2)
    z, r = 2.7, 1.5
    puerta_acorazada(0, .7, z, r, giro=.4 + n * math.radians(33))
    os_, ac = mat('acero_o', '#5B6070', rug=.4, metal=.9, grano=.05), mat('acero', '#B9BEC9', rug=.28, metal=1, grano=.03)
    for i in range(7):
        a = math.pi / 2 - i * 2 * math.pi / 7
        c, s_ = math.cos(a), math.sin(a)
        echado = i < n
        # el cerrojo: una barra que sale de la puerta hacia su alojamiento
        for d0, d1, g, m in ((r * .84, r * (1.3 if echado else 1.02), .1, ac), (r * 1.2, r * 1.46, .15, os_)):
            curva([(c * d0, .42, z + s_ * d0), (c * d1, .42, z + s_ * d1)], g, m)
        col_ = '#4CF08A' if echado else '#5A4A33'
        esfera(.075, (c * r * 1.36, .22, z + s_ * r * 1.36), mat('piloto%d' % echado, col_, rug=.3, grano=0, luz=2.4 if echado else .2, luzcolor=col_), sub=3)
        if echado:
            luz_punto((c * r * 1.36, .05, z + s_ * r * 1.36), 3.2, '#4CF08A', .05)
    luz_area((-3.0, -4.6, 6.2), 4.5, 3.0, 400, '#FFE8CC', rot=(math.radians(52), 0, math.radians(-30))).visible_glossy = True
    luz_area((4.0, -4.0, 2.4), 2.4, 3.6, 150, '#C9B2FF', rot=(math.radians(82), 0, math.radians(46))).visible_glossy = True
    luz_area((0, -7.0, 2.7), 6, .7, 120, '#FFFFFF', rot=(math.radians(90), 0, 0)).visible_glossy = True


def esc_taller():
    """la trastienda de la relojería: el tren de ruedas en marcha. MAQ=0-1 es el paso de un diente"""
    pared = mat('pared_t', '#3B3052', varia=.05)
    caja((14, .1, 8), (0, 1.5, -1), pared, 0)
    for i in range(-14, 15):
        caja((.014, .02, 8), (i * .5, 1.44, -1), mat('friso2', '#2C2340', rug=.6, grano=0), 0)
    if OP.get('TREN', '1') == '1':     # en la web las ruedas son el modelo de verdad (3d/engranajes.glb), encima de esta pared
        tren(.1, .6, 2.78, 1.5, float(OP.get('MAQ', 0)))
    caja((12, 1.2, .1), (0, .3, .78), MADERA(), .015)
    caja((12, .08, .34), (0, -.25, .44), mat('madera_o', '#7A4A2A', rug=.6, grano=.15, esc_grano=16), .01)
    # herramientas colgadas y relojes parados a la hora de la próxima revisión
    caja((2.3, .04, 1.5), (3.35, 1.42, 1.75), mat('panel_h', '#8A6446', rug=.8, grano=.1), .01)
    ac = mat('acero', '#B9BEC9', rug=.28, metal=1, grano=.03)
    for i in range(5):
        x, l = 2.55 + i * .4, .95 - i * .1
        curva([(x, 1.34, 3.05 - l), (x, 1.34, 3.05)], .035, ac)
        aro(x, 1.34, 3.05 - l - .08, .085, .028, ac)
    esfera_reloj(-3.6, 1.3, 4.35, .55, MADERA(), (10, 0))
    esfera_reloj(-2.35, 1.3, 2.2, .3, mat('cja0', '#B93A32', rug=.4, grano=0), (10, 0))
    # la mesa
    caja((.62, .34, .32), (-2.1, .2, .88), ROJO(), .03)
    for i in range(3):
        engrane(2.35 + i * .02, .1 + i * .001, 1.2, .3, 12, '#CFC8DE') if i == 0 else None
    engrane(3.05, .15, 1.12, .22, 10, '#25B85C')
    for i, c in enumerate(('#F2C14B', '#2F5A86', '#B93A32')):
        torno([(0, 0), (.035, 0), (.03, .3), (.012, .32), (.012, .62), (0, .62)], (3.75 + i * .16, .3, .88), PLANO('dest' + c, c), 14)
    torno([(0, 0), (.13, 0), (.13, .02), (.02, .035), (.016, .05), (.016, .8), (0, .8)], (4.35, .35, .88), HIERRO(), 24)
    torno([(.03, .13), (.06, .1), (.17, -.05), (.155, -.05), (.05, .08), (0, .1)], (4.2, .3, 1.75), PLANO('viol_t2', '#7C4DFF'), 32)
    esfera(.055, (4.2, .28, 1.71), mat('bombilla', '#FFE3B0', grano=0, luz=26, luzcolor='#FFD9A0'), sub=3)
    luz_punto((4.2, .1, 1.6), 30, '#FFC680', .06)
    robot(-3.5, -.25, z=.45, k=1.4)
    luz_area((-2.5, -5.0, 5.4), 5, 3, 420, '#FFE6C8', rot=(math.radians(56), 0, math.radians(-20))).visible_glossy = True
    luz_area((4.5, -3.5, 3.6), 2.4, 2.4, 130, '#D9BEFF', rot=(math.radians(66), 0, math.radians(48))).visible_glossy = True


def esc_sastre():
    """el probador: se mide una web antes de entregarla"""
    pared = mat('pared_s', '#4C4A6E', varia=.05)
    caja((14, .1, 8), (0, 1.8, -1), pared, 0)
    caja((14, .06, 1.05), (0, 1.74, -.1), mat('friso_s', '#37365A', rug=.6, grano=.06), .01)
    caja((14, .1, .06), (0, 1.72, .95), mat('friso_s', '#37365A'), .015)
    caja((14, 6, .1), (0, -1, -.1), mat('tarima', '#7A5236', rug=.6, grano=.15, esc_grano=10), 0)
    # la web, en su caballete
    for l in (-1, 1):
        curva([(l * 1.0, .7, .0), (l * .35, .95, 4.6)], .06, MADERA())
    curva([(0, 1.6, 0), (0, 1.0, 4.4)], .05, MADERA())
    caja((3.5, .3, .1), (0, .55, .98), MADERA(), .015)
    modelo('servicios', 'Flota2', 2.5, (0, .6, 1.08))
    cinta(-1.85, 1.85, .1, 3.72, .2)
    for x in (-1.85, 1.85):
        caja((.05, .04, .34), (x, .1, 3.65), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .008)
    curva([(2.05, .15, 3.5), (2.12, .12, 2.3), (2.0, .1, 1.1)], .001, HIERRO())
    robot(-2.75, -.1, z=0, k=1.75)
    persona(2.75, .1, '#24405E', pelo='#8C8790', falda='#F3EDE1', alto=2.35, z=0)
    curva([(2.52, -.28, 1.72), (2.75, -.34, 1.2), (2.98, -.28, 1.72)], .035, mat('cintam', '#F2C230', rug=.5, grano=.02))
    maniqui(-4.15, .8, 0, '#7A2E3A', 1.55)
    for i, c in enumerate(('#7A2E3A', '#2F6257', '#D99A55', '#2F5A86', '#C25E3A')):
        torno([(0, 0), (.15, 0), (.15, 2.3), (0, 2.3)], (3.7 + i * .33, 1.35, 0), mat('rollo' + c, c, rug=.85, grano=.1), 18)
    tijeras(-3.6, 1.62, 4.5, 1.0, mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .5)
    lampara(0, -.4, 4.75, mat('tinta_s', '#24405E', rug=.45, grano=.04), .34)
    luz_punto((0, -.6, 4.55), 90, '#FFD9A0', .2)
    luz_area((-2.8, -4.6, 5.6), 4, 2, 230, '#FFE6C8', rot=(math.radians(52), 0, math.radians(-24)))
    luz_area((4.4, -2.5, 3.4), 1.6, 2, 45, '#A9B9FF', rot=(math.radians(66), 0, math.radians(52)))


def esc_vitrina():
    """el escaparate grande de Plantillas: el hueco (16:8,4, como las capturas) lo llena la web de ejemplo"""
    W, H, Z = 8.8, 4.62, .7
    m = mat('fach_e', '#6E4672', varia=.05)
    muro(20, 9, [(0, Z, W, H)], (0, F, 0), m, .35)
    caja((20, .1, .42), (0, F - .04, 0), mat('zoc_e', '#4A2D52'), .015)
    for (a, b, px, pz) in ((W + .3, .15, 0, -.15), (W + .3, .15, 0, H), (.15, H, -W / 2 - .075, 0), (.15, H, W / 2 + .075, 0)):
        caja((a, .22, b), (px, F - .03, Z + pz), MADERA(), .02)
    caja((W + .5, .34, .08), (0, F - .08, Z - .2), PIEDRA(), .015)
    caja((W, .01, H), (0, F + .02, Z), hueco_transparente(), 0)
    marca_rect('escaparate', -W / 2, W / 2, Z, Z + H, F + .02)
    luz_area((0, F - .12, Z + H / 2), W * .9, H * .9, 150, '#EADFFF', rot=(math.radians(-90), 0, 0))
    luz_area((0, F - 6.5, 7.0), 9, 2.5, 420, '#FFE2BC', rot=(math.radians(52), 0, 0))
    for x in (-3.2, 0, 3.2):
        foco_rotulo(x, F - .05, 5.62)
    for l in (-1, 1):
        maceta(l * 4.95, F - .7, ACERA, .3, HOJA if l < 0 else HOJA2)
