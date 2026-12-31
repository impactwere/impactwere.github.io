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
    'puesto': (4.2, 3.15, 0, .74),
    'fase': (7.6, 5.7, 0, -.78),
    'camara': (4.9, 4.9, 0, .25),
    'sastre': (6.4, 4.8, 0, -.12),
    'vitrina': (11.2, 6.9, 0, -.95),
    'muestra': (5.4, 2.7, 0, -.35),
}
CAMARAS_BARRIO = {'puesto': (18, 2.0), 'fase': (32, 5.2), 'camara': (16, 2.7), 'sastre': (15, 2.5), 'vitrina': (26, 2.6), 'muestra': (16, 1.6)}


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
    for x, nodo, a in ((-6.63, 'Flota0', .98), (-4.47, 'Flota1', .98), (4.47, 'Flota2', .92), (6.63, 'Flota3', 1.02)):
        flota(nodo, a, (bx + x, F - .15, ACERA + .98))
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


def girada(perfil, x, y, z, m, seg=64, bisel=0):
    """pieza torneada que mira al frente: perfil = [(radio, lo que sobresale hacia la calle)]"""
    return torno(perfil, (x, y, z), m, seg, rot=(math.pi / 2, 0, 0), bisel=bisel)


def tornillo(x, y, z, r, m=None, giro=0, tipo='hexagonal'):
    """de cabeza hexagonal con su arandela, o de los de llave Allen (cabeza redonda con el hueco)"""
    m = m or CROMO()
    if tipo == 'allen':
        girada([(0, r * .3), (r * .42, r * .3), (r * .5, r * .62), (r * .86, r * .62), (r, r * .48), (r, 0), (0, 0)], x, y, z, m, 20)
        return
    girada([(0, 0), (r * 1.38, 0), (r * 1.34, r * .16), (0, r * .16)], x, y, z, m, 20)
    o = prisma([(r * math.cos(giro + math.pi / 3 * i), r * math.sin(giro + math.pi / 3 * i)) for i in range(6)], r * .7, (x, y - r * .5, z), m, eje='y', bisel=r * .13)
    girada([(0, r * .9), (r * .42, r * .9), (r * .5, r * .82), (0, r * .7)], x, y, z, m, 16)
    return o


def corona(r, n, dentro, g, x, y, z, m, giro=0, bisel=.01):
    """anillo dentado: dientes con el flanco curvo, para que engranen sin pisarse, y el canto matado"""
    paso, h = 2 * math.pi / n, r * 2.1 / n
    q = [(-.3, -1.05), (-.25, -.62), (-.215, 0), (-.17, .48), (-.115, .8)]
    ang = [(i + s_ * d) * paso + giro for i in range(n) for s_, fila in ((1, q), (-1, q[::-1])) for d, _ in fila]
    rad = [r + h * k for _ in range(n) for fila in (q, q[::-1]) for _, k in fila]
    N, V, C = len(ang), [], []
    for zz in (0, g):
        V += [(b * math.cos(a), b * math.sin(a), zz) for a, b in zip(ang, rad)] + [(dentro * math.cos(a), dentro * math.sin(a), zz) for a in ang]
    for i in range(N):
        j = (i + 1) % N
        C += [(2 * N + i, 2 * N + j, 3 * N + j, 3 * N + i), (j, i, N + i, N + j), (i, j, 2 * N + j, 2 * N + i), (N + j, N + i, 3 * N + i, 3 * N + j)]
    me = bpy.data.meshes.new('corona')
    me.from_pydata(V, [], C)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return pon(me, 'corona', (x, y, z), m, bisel, rot=(math.pi / 2, 0, 0))


def radio(x, y, z, a, r0, r1, a0, a1, g, m, bisel=.012):
    """un brazo de la rueda, más ancho en el buje que en la llanta, con su nervio"""
    c, s_ = math.cos(a), math.sin(a)
    p = lambda d, e: (d * c - e * s_, d * s_ + e * c)
    medio = (r0 + r1) / 2
    prisma([p(r0, -a0), p(medio, -(a0 + a1) * .44), p(r1, -a1), p(r1 + .01, -a1 * 1.7), p(r1 + .01, a1 * 1.7), p(r1, a1), p(medio, (a0 + a1) * .44), p(r0, a0)], g, (x, y, z), m, eje='y', bisel=bisel)
    prisma([p(r0, -a0 * .3), p(r1, -a1 * .3), p(r1, a1 * .3), p(r0, a0 * .3)], g * 1.55, (x, y, z), m, eje='y', bisel=bisel * .7)


def volante(x, y, z, r, giro, saca):
    """de barco: aro, seis brazos torneados que lo cruzan y acaban en empuñadura, y el buje con su tuerca. saca: lo que sobresale de la puerta"""
    la, Y = LATON(), y - saca
    girada([(r * (.33 + .03 * math.cos(t)), r * .034 * math.sin(t)) for t in [2 * math.pi * i / 16 for i in range(17)]], x, Y, z, la, 96)
    for e in (.296, .364):       # dos filetes finos a cada lado del aro
        girada([(r * e + r * .009 * math.cos(t), r * .009 * math.sin(t)) for t in [2 * math.pi * i / 8 for i in range(9)]], x, Y, z, la, 96)
    q = [(0, .1), (.026, .1), (.026, .13), (.034, .14), (.034, .155), (.022, .17), (.019, .25), (.026, .275), (.036, .283), (.036, .377), (.026, .385), (.02, .395), (.03, .41), (.036, .44), (.033, .475), (.022, .497), (.016, .503), (.022, .515), (.02, .53), (0, .537)]
    for i in range(6):
        a = giro + i * math.pi / 3
        torno([(u * r, v * r) for u, v in q], (x, Y, z), la, 20).rotation_euler = Vector((math.cos(a), 0, math.sin(a))).to_track_quat('Z', 'Y').to_euler()
        tornillo(x + math.cos(a) * r * .33, Y - r * .032, z + math.sin(a) * r * .33, r * .011, PULIDO(), 0, 'allen')
    girada([(r * .13, -saca), (r * .13, -saca * .72), (r * .1, -saca * .6), (r * .085, -saca * .3), (r * .1, -r * .05), (r * .135, -r * .03), (r * .14, r * .02), (r * .125, r * .045), (r * .085, r * .05), (r * .08, r * .07), (0, r * .07)], x, Y, z, la, 56)
    girada([(0, r * .13), (r * .03, r * .13), (r * .055, r * .118), (r * .066, r * .09), (r * .066, r * .06), (0, r * .06)], x, Y, z, PULIDO(), 40)
    for i in range(6):
        a = giro + math.pi / 3 * (i + .5)
        tornillo(x + math.cos(a) * r * .112, Y - r * .047, z + math.sin(a) * r * .112, r * .013, PULIDO(), a)


def cerrojo(x, y, z, r, a, echado, pared):
    """la barra que cierra: sale de su guía, en la hoja, y entra en su caja, en la pared. a: hacia dónde; y: la cara de la hoja"""
    c, s_ = math.cos(a), math.sin(a)
    rot = Vector((c, 0, s_)).to_track_quat('Z', 'Y').to_euler()
    os_, ac, ne = ACERO2(), ACERO(), ACERO3()
    B = lambda pts, m, seg=36: setattr(torno([(q, d * r) for q, d in pts], (x, y, z), m, seg), 'rotation_euler', rot)
    P = lambda d, e, f=0: (x + c * d * r - s_ * e, y + f, z + s_ * d * r + c * e)
    fin = 1.3 if echado else 1.025
    B([(0, .8), (.088, .8), (.088, fin - .025), (.07, fin), (0, fin)], PULIDO())
    for d in (.86, .955):       # las dos abrazaderas de la guía
        B([(.09, d - .022), (.128, d - .022), (.134, d - .015), (.134, d + .015), (.128, d + .022), (.09, d + .022)], os_)
        for e in (-1, 1):
            caja((.044 * r, .09, .07), P(d, e * .165, .055), os_, .012).rotation_euler = (0, -a, 0)
            tornillo(*P(d, e * .172, .008), .021, ac, a, 'allen')
    # la caja de la pared: placa atornillada, cuerpo torneado y la boca donde entra la barra
    q = P(1.36, 0, pared + .12)
    o = caja((.3 * r, .1, .4), (0, 0, 0), os_, .03)
    for v in o.data.vertices:
        v.co.z -= .2
    o.location, o.rotation_euler = (q[0], q[1] - .06, q[2]), (0, -a, 0)
    for d, e in ((1.24, -.16), (1.24, .16), (1.48, -.16), (1.48, .16)):
        tornillo(*P(d, e, pared + .01), .023, ac, a)
    B([(.1, 1.215), (.15, 1.215), (.165, 1.225), (.165, 1.26), (.15, 1.27), (.142, 1.28), (.142, 1.44), (.155, 1.45), (.155, 1.475), (.14, 1.49), (0, 1.49)], ne)
    B([(.1, 1.212), (.125, 1.207), (.128, 1.22), (.1, 1.225)], LATON())
    B([(0, 1.24), (.101, 1.24), (.101, 1.214)], mat('hueco_n', '#0B0A12', rug=.9, grano=0))
    # el piloto, en su aro
    X, Y, Z = P(1.36, 0, -.13)
    girada([(.05, -.03), (.05, .02), (.056, .035), (.075, .035), (.08, .02), (.08, -.03)], X, Y, Z, LATON(), 28)
    col_ = '#4CF08A' if echado else '#5A4A33'
    esfera(.056, (X, Y - .012, Z), mat('piloto%d' % echado, col_, rug=.12, grano=0, luz=2.6 if echado else .15, luzcolor=col_), (1, .75, 1), 4)
    if echado:
        luz_punto((X, Y - .2, Z), 3.0, '#4CF08A', .05)


def pared_blindada(y, z, R):
    """la pared de la cámara: planchas pintadas del color de la página, con su junta y sus pernos"""
    m = mat('blinda', '#3D2587', rug=.45, grano=.05, esc_grano=30, varia=.05)
    caja((14, .3, 14), (0, y + .32, z - 7), mat('junta_b', '#1B1040', rug=.9, grano=0), 0)
    for i in (-1, 1):
        for j in (-1, 1):
            o = caja((3.6, .2, 3.6), (i * 1.812, y + .1, z + j * 1.812 - 1.8), m, .02)
            o.modifiers['b'].segments = 3
            for a, b in ((.17, 1.98), (.17, 2.28), (1.98, .17), (2.28, .17), (2.28, 2.28), (1.98, 2.28), (2.28, 1.98)):
                tornillo(i * a, y, z + j * b, .034, m, .3 + a, 'hexagonal')


def engrane(x, y, z, r, n, color, giro=0, g=.16, metal=.75):
    """rueda dentada de pie: corona, seis brazos con su nervio, buje de acero atornillado y eje con su chaveta. giro no cambia el dibujo cada seis dientes"""
    m = mat('eng' + color, color, rug=.3, grano=0)       # esmaltada; el buje y los tornillos, de metal
    ac = mat('acero_c', '#C9CDD8', rug=.34, metal=.6, grano=0)
    h = r * 2.1 / n
    dentro = r - h * 1.05 - r * .13
    y0 = y + g * .5          # la espalda de la rueda; todo crece desde ahí hacia la calle
    corona(r, n, dentro, g, x, y0, z, m, giro, .009)
    girada([(dentro + r * .012, g * .9), (dentro + r * .03, g + .02), (dentro + r * .075, g + .02), (dentro + r * .095, g * .9)], x, y0, z, m, 72)        # la llanta lleva un cordón
    for i in range(6):
        radio(x, y, z, giro + math.pi / 3 * i, r * .2, dentro + r * .01, r * .092, r * .062, g * .5, m)
    girada([(0, 0), (r * .3, 0), (r * .3, g * .85), (r * .285, g * .95), (r * .21, g * .95), (r * .2, g * 1.02), (0, g * 1.02)], x, y0, z, m, 56)
    girada([(r * .07, g * .9), (r * .185, g * .9), (r * .185, g * 1.18), (r * .172, g * 1.26), (r * .07, g * 1.26)], x, y0, z, ac, 48)
    for i in range(6):
        a = giro + math.pi / 3 * (i + .5)
        tornillo(x + math.cos(a) * r * .245, y0 - g * .95, z + math.sin(a) * r * .245, r * .026, LATON(), a, 'allen')
    girada([(0, g * 1.5), (r * .02, g * 1.5), (r * .03, g * 1.62), (r * .082, g * 1.62), (r * .095, g * 1.54), (r * .095, 0), (0, 0)], x, y0, z, ac, 40)
    c, s_ = math.cos(giro), math.sin(giro)
    prisma([(c * a - s_ * b, s_ * a + c * b) for a, b in ((r * .085, -r * .022), (r * .125, -r * .022), (r * .125, r * .022), (r * .085, r * .022))], g * .5, (x, y0 - g * 1.18, z), LATON(), eje='y', bisel=.004)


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


def despertador(x, y, z, r, m):
    """de los de campanas: dos timbres, el martillo entre ellos y dos patas"""
    Z = z + r * 1.32
    esfera_reloj(x, y, Z, r, m, (10, 10))
    la = mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    for l in (-1, 1):
        o = torno([(0, r * .3), (r * .06, r * .3), (r * .22, r * .22), (r * .36, .02), (r * .37, 0), (0, 0)], (x + l * r * .72, y, Z + r * .98), la, 28)
        o.rotation_euler = (0, l * .62, 0)
        curva([(x + l * r * .6, y, Z - r * .95), (x + l * r * .82, y, z + .01)], r * .07, m)
    curva([(x, y, Z + r * 1.1), (x, y, Z + r * 1.52)], r * .035, la)
    esfera(r * .1, (x, y, Z + r * 1.52), la, sub=2)


def esfera_reloj(x, y, z, r, caja_m=None, hora=None, nombre=None):
    """reloj de pared o de torre: caja con su bisel, minutero marcado, agujas en punta y cristal"""
    la, ne = caja_m or mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), HIERRO()
    girada([(r * 1.0, -.03), (r * 1.17, -.03), (r * 1.17, .02), (r * 1.13, r * .09), (r * 1.08, r * .1), (r * 1.03, r * .06), (r * 1.0, r * .02)], x, y, z, la, 72)
    girada([(r * 1.1, r * .1), (r * 1.115, r * .125), (r * 1.09, r * .125)], x, y, z, la, 72)
    disco(x, y + .02, z, r * 1.02, lucido('#FFF1D2', .82), .05)
    aro(x, y - .012, z, r * .9, r * .006, ne, 72)
    for i in range(60 if r > .5 else 12):
        paso = i / 5 if r > .5 else i
        a, grande, hora_ = paso * math.pi / 6, abs(paso % 3) < .01, abs(paso - round(paso)) < .01
        l_ = r * (.17 if grande else .11 if hora_ else .04)
        prisma([(-r * (.028 if grande else .017 if hora_ else .007), 0), (r * (.028 if grande else .017 if hora_ else .007), 0), (r * (.02 if grande else .012 if hora_ else .007), -l_), (-r * (.02 if grande else .012 if hora_ else .007), -l_)], .02,
               (x + math.sin(a) * r * .88, y - .02, z + math.cos(a) * r * .88), ne, eje='y', bisel=0).rotation_euler = (0, a, 0)
    if hora:
        h, mi = hora
        for ang, l, g, yy in ((2 * math.pi * (h + mi / 60) / 12, .52, .06, .045), (2 * math.pi * mi / 60, .8, .042, .058)):
            prisma([(-r * g * .5, -r * .14), (r * g * .5, -r * .14), (r * g, r * l * .62), (0, r * l), (-r * g, r * l * .62)], .012, (x, y - yy, z), ne, eje='y', bisel=.003).rotation_euler = (0, ang, 0)
        disco(x, y - .066, z, r * .075, la, .03, 20, .005)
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
    mostrador(bx - 1.75, F + 2.3, 4.2, MADERA(), MADERA(), False, .5)
    for i, c in enumerate(('#B93A32', '#2F5A86', '#E9A13B', '#2B6A58')):       # despertadores sobre la mesa
        despertador(bx - 3.3 + i * .95, F + 2.2, .72, .17, mat('cjb%d' % i, c, rug=.35, grano=0))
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


def puerta_acorazada(x, y, z, r, n=0, bul=8, giro=0, pared=.35):
    """redonda, de acero torneado. Se ve cómo funciona: el volante mueve la corona de latón, la corona los piñones y cada piñón, su cerrojo"""
    ac, os_, ne, la, pu = ACERO(), ACERO2(), ACERO3(), LATON(), PULIDO()
    G = lambda pts, m, seg=128: girada([(a * r, b) for a, b in pts], x, y, z, m, seg)
    sitio = lambda a, d: (x + math.cos(a) * d * r, z + math.sin(a) * d * r)
    # el marco, metido en la pared, en tres escalones y con sus pernos
    G([(1.24, -pared), (1.24, .04), (1.225, .07), (1.17, .07), (1.165, .12), (1.15, .135), (1.075, .135), (1.06, .12), (1.055, .03), (1.03, 0), (1.03, -pared)], os_, 160)
    for i in range(28):
        a = 2 * math.pi * (i + .5) / 28
        X, Z = sitio(a, 1.112)
        tornillo(X, y - .135, Z, r * .021, ac, a)
    # la hoja: el canto con dos ranuras, y el aro ancho de acero cepillado
    G([(1.018, -.1), (1.018, .11), (1.0, .15), (.985, .15), (.982, .135), (.972, .135), (.969, .16), (.955, .175), (.835, .175), (.822, .16), (.815, .05)], ac, 160)
    for i in range(bul * 4):
        a = 2 * math.pi * (i + .5) / (bul * 4) + math.pi / 2
        X, Z = sitio(a, .895)
        tornillo(X, y - .17, Z, r * .0145, ac, 0, 'allen')
    # el foso del mecanismo: fondo oscuro, corona y piñones
    G([(.83, .05), (.5, .05)], ne, 96)
    G([(.8, .05), (.806, .075), (.815, .05)], la, 96)
    dien = 7 * bul
    rc, giro_c = .592, -giro * .5
    corona(rc * r, dien, .53 * r, .07, x, y - .055, z, la, giro_c, .004)
    np = 10
    rp = rc * np / dien
    for i in range(bul):
        a = math.pi / 2 - 2 * math.pi * i / bul
        X, Z = sitio(a, rc + rp)
        gp = -(dien / np) * giro_c + a * (1 + dien / np) + math.pi + math.pi / np       # su hueco, donde la corona tiene el diente
        corona(rp * r, np, rp * r * .3, .06, X, y - .06, Z, ac, gp, .004)
        girada([(0, .1), (rp * r * .28, .1), (rp * r * .4, .085), (rp * r * .4, 0), (0, 0)], X, y - .06, Z, la, 24)
        girada([(0, .13), (rp * r * .12, .13), (rp * r * .17, .12), (rp * r * .17, .08), (0, .08)], X, y - .06, Z, pu, 16)
    # el centro: plato de acero con cerco de latón, marcas de giro y el volante
    G([(.545, .05), (.545, .15), (.535, .168), (.505, .168), (.495, .155)], la, 128)
    G([(.5, .1), (.5, .16), (.49, .17), (.425, .176)], ac, 128)
    G([(.426, .15), (.426, .176), (.415, .18), (.41, .165), (.2, .165), (.19, .18), (0, .18)], ne, 128)       # el fondo del volante, oscuro: sobre él se recorta el latón
    for i in range(60):
        a = 2 * math.pi * i / 60
        l_ = .034 if i % 5 == 0 else .017
        X, Z = sitio(a, .478 - l_ / 2)
        caja((l_ * r, .006, r * (.0055 if i % 5 == 0 else .0032)), (X, y - .172, Z), ne, 0, rot=(0, -a, 0))
    volante(x, y, z, r, giro, .2 + r * .19)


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
    torno([(0, 0), (.33, 0), (.29, .04), (.3, .15), (.27, .2), (.02, .23), (0, .23)], (bx + 1.55, F - 1.92, 1.6), mat('gorra', '#1F2E45', rug=.6, grano=0), 24)
    fx, fy, fz = bx + 1.98, F - 2.05, .82
    torno([(0, 0), (.09, 0), (.1, .02), (.08, .24), (.1, .26), (.02, .33), (0, .33)], (fx, fy, fz), lucido('#FFD48A', 7) if LUCES else mat('farol_off', '#E9E3D4', rug=.2, grano=0), 16)
    aro(fx, fy, fz + .4, .06, .012, HIERRO(), 20)
    if LUCES:
        luz_punto((fx, fy - .15, fz + .15), 30, '#FFC274', .06)
    for l in (-1, 1):
        maceta(bx + l * 5.75, F - .9, ACERA, .28, HOJA)


# ---------------------------------------------------------------- CALIDAD: la sastrería
def carrete(x, y, z, r, h, color):
    torno([(0, 0), (r, 0), (r * 1.02, h * .03), (r, h * .09), (r * .62, h * .14), (r * .62, h * .86), (r, h * .91), (r * 1.02, h * .97), (r, h), (r * .3, h), (r * .28, h * .97), (0, h * .97)], (x, y, z), veta(MADERA(), 'x'), 28)
    n = 13        # las vueltas del hilo
    pr = [(r * .6, h * .15)]
    for i in range(n):
        a, b = h * (.16 + .68 * i / n), h * (.16 + .68 * (i + .5) / n)
        R = r * (.8 + .1 * math.sin(math.pi * (i + .5) / n))
        pr += [(R - r * .035, a), (R, b)]
    torno(pr + [(r * .6, h * .85)], (x, y, z), mat('hilo' + color, color, rug=.6, grano=.12, esc_grano=60), 32)


def pesa(x, y, z, r, m, kilos, tinta='#17181A'):
    """un disco olímpico: reborde, cara rehundida, el peso en relieve y el buje de acero"""
    osc = mat(m.name + '_o', tono(COLOR.get(m.name, '#8A8A8A'), .74), rug=.5, grano=.05)
    girada([(0, 0), (r * .97, 0), (r, .02), (r, .12), (r * .97, .145), (r * .86, .145), (r * .82, .1), (r * .42, .1), (r * .38, .13), (r * .3, .13), (r * .3, 0)], x, y, z, m, 72)
    girada([(r * .425, .1025), (r * .815, .1025)], x, y, z, osc, 72)
    girada([(0, .13), (r * .29, .13), (r * .3, .14), (r * .29, .155), (r * .2, .16), (r * .17, .2), (0, .2)], x, y, z, CROMO(), 48)
    ti = mat('tinta_p' + tinta, tinta, rug=.5, grano=0)
    for s in (1, -1):
        letras(kilos, (x, y - .1, z + s * r * .62), r * .3, ti, 'SofiaExtra', .018, 1.04)
    letras('KG', (x + r * .62, y - .1, z), r * .16, ti, 'SofiaExtra', .014, 1.04)
    letras('KG', (x - r * .62, y - .1, z), r * .16, ti, 'SofiaExtra', .014, 1.04)


def mancuerna(x, y, z, r, m, kilos=''):
    """hexagonal, de goma, vista por la punta: el canto, la tapa y su peso"""
    h = [(r * math.cos(math.pi / 3 * i), r * math.sin(math.pi / 3 * i)) for i in range(6)]
    prisma(h, .2, (x, y, z), HIERRO(), eje='y', bisel=r * .09)
    prisma([(a * .74, b * .74) for a, b in h], .02, (x, y - .105, z), m, eje='y', bisel=.006)
    if kilos:
        letras(kilos, (x, y - .118, z), r * .62, mat('tinta_p', '#17181A' if m.name != 'hierro' else '#F2F0EA', rug=.5, grano=0), 'SofiaExtra', .008, 1.04)


def colgada(x, y, z, c, giro=1.0):
    """una camisa en su percha, medio de lado, como cuelgan en la barra"""
    antes = set(col.objects)
    te = mat('percha' + c, c, rug=.88, grano=.12, esc_grano=70)
    os_ = mat('perchao' + c, tono(c, .72), rug=.88, grano=.12, esc_grano=70)
    curva([(0, 0, .0), (.03, 0, .03), (0, 0, .06), (-.03, 0, .035)], .007, HIERRO())
    curva([(0, 0, 0), (0, 0, -.05)], .007, HIERRO())
    prisma([(-.075, -.05), (-.24, -.11), (-.35, -.5), (-.255, -.53), (-.2, -.3), (-.205, -.86), (0, -.88), (.205, -.86), (.2, -.3), (.255, -.53), (.35, -.5), (.24, -.11), (.075, -.05), (0, -.1)], .075, (0, 0, 0), te, eje='y', bisel=.022, liso=True)
    for l in (-1, 1):       # cuello y puños
        prisma([(0, -.1), (l * .075, -.05), (l * .1, -.09), (l * .035, -.18)], .02, (0, -.045, 0), os_, eje='y', bisel=.005)
        prisma([(l * .345, -.455), (l * .355, -.505), (l * .25, -.54), (l * .243, -.49)], .085, (0, 0, 0), os_, eje='y', bisel=.006)
    caja((.012, .008, .7), (0, -.04, -.85), os_, 0)
    for i in range(5):
        esfera(.0095, (0, -.047, -.24 - i * .13), mat('boton_c', '#F7F1E4', rug=.3, grano=0), sub=2)
    prisma([(.05, -.3), (.15, -.3), (.15, -.4), (.1, -.425), (.05, -.4)], .012, (0, -.041, 0), os_, eje='y', bisel=.003)
    e = bpy.data.objects.new('prenda', None)
    col.objects.link(e)
    for o in [o for o in col.objects if o not in antes and o is not e and o.parent is None]:
        o.parent = e
    e.location, e.rotation_euler = (x, y, z), (0, 0, giro)


def frasco_grande(x, y, z, c, k, nombre):
    """un perfume en grande: vidrio con hombros, el líquido dentro, collarín dorado, tapón tallado y su etiqueta"""
    vi = mat('vidrio_p' + c, tono(c, 1.35), rug=.05, grano=0)
    li = mat('perf' + c, c, rug=.06, grano=0)
    la = mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    a, h = .31 * k, .8 * k
    prisma([(-a, .03), (-a + .03, 0), (a - .03, 0), (a, .03), (a, h * .82), (a * .62, h), (-a * .62, h), (-a, h * .82)], .3 * k, (x, y, z), vi, eje='y', bisel=.035 * k)
    prisma([(-a * .86, .07), (a * .86, .07), (a * .86, h * .72), (-a * .86, h * .72)], .31 * k, (x, y, z), li, eje='y', bisel=.02 * k)
    torno([(0, 0), (.135 * k, 0), (.135 * k, .035 * k), (.1 * k, .045 * k), (.1 * k, .1 * k), (0, .1 * k)], (x, y, z + h), la, 32)
    q = [(.11 * k * math.cos(math.pi / 8 + i * math.pi / 4), .11 * k * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)]
    o = prisma(q, .22 * k, (x, y, z + h + .21 * k), NEGRO(), eje='y', bisel=.012 * k)
    o.rotation_euler = (math.pi / 2, 0, 0)
    fr = y - .158 * k
    caja((.36 * k, .012, .27 * k), (x, fr, z + h * .24), la, .004)
    caja((.34 * k, .014, .25 * k), (x, fr - .002, z + h * .24 + .01 * k), mat('marfil', '#FBF1E3', rug=.5, grano=0), .003)
    letras(nombre, (x, fr - .01, z + h * .24 + .155 * k), .085 * k, mat('vinopl', '#4A1626', rug=.5, grano=0), 'TenorSans', .003, 1.0, .3 * k)
    caja((.16 * k, .004, .008 * k), (x, fr - .01, z + h * .24 + .075 * k), la, 0)


def queso(x, y, z, r, h, c, corte=False):
    """una rueda de queso con su corteza, sus ojos y, si está empezada, la cuña abierta"""
    co, pa = mat('corteza_q' + c, tono(c, .78), rug=.55, grano=.1), mat('pasta_q' + c, tono(c, 1.35), rug=.6, grano=.08)
    if not corte:
        torno([(0, 0), (r * .96, 0), (r, h * .18), (r * 1.01, h * .5), (r, h * .82), (r * .96, h), (0, h)], (x, y, z), co, 40)
        torno([(0, h + .001), (r * .3, h + .001), (r * .3, h + .004), (0, h + .004)], (x, y, z), mat('marfil', '#FBF1E3', rug=.5, grano=0), 28)
        return
    a0, a1 = -math.pi / 2 + .42, 1.5 * math.pi - .42
    n = 36
    pts = [(0, 0)] + [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    o = prisma(pts, h, (x, y, z + h / 2), co, eje='y', bisel=.006)
    o.rotation_euler = (math.pi / 2, 0, 0)
    for a in (a0, a1):      # las dos caras del corte
        X, Y = math.cos(a), math.sin(a)
        caja((r * .95, .008, h * .86), (x + X * r * .49, y + Y * r * .49, z + h * .07), pa, .002, rot=(0, 0, a))
        for s, t, q in ((.3, .35, .014), (.6, .62, .018), (.78, .3, .012)):
            esfera(q, (x + X * r * s, y + Y * r * s, z + h * t), co, sub=2)


def maniqui(x, y, z, color, k=1.0, solapa='#F3EDE1'):
    """el busto del escaparate: pie torneado, cuello de madera y la chaqueta con sus solapas, bolsillos, pespunte y botones"""
    ch, so = mat('chaq' + color, color, rug=.86, grano=.13, esc_grano=70), mat('sol' + solapa, solapa, rug=.8, grano=.05)
    os_ = mat('chaqo' + color, tono(color, .68), rug=.86, grano=.13, esc_grano=70)
    la, ma = mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), veta(MADERA(), 'z')
    torno([(0, 0), (.22 * k, 0), (.225 * k, .015), (.2 * k, .035), (.05 * k, .05), (.032 * k, .08), (.026 * k, .3 * k), (.034 * k, .32 * k), (.026 * k, .34 * k), (.025 * k, .55 * k), (0, .55 * k)], (x, y, z), HIERRO(), 32)
    torno([(0, .52 * k), (.2 * k, .52 * k), (.215 * k, .54 * k), (.232 * k, .75 * k), (.205 * k, .92 * k), (.182 * k, 1.03 * k), (.215 * k, 1.18 * k), (.25 * k, 1.31 * k), (.243 * k, 1.4 * k), (.19 * k, 1.48 * k), (.09 * k, 1.535 * k), (.078 * k, 1.56 * k)], (x, y, z), ch, 40)
    torno([(.079 * k, 1.53 * k), (.074 * k, 1.64 * k), (.082 * k, 1.65 * k), (.082 * k, 1.67 * k), (.03 * k, 1.69 * k), (.026 * k, 1.72 * k), (0, 1.735 * k)], (x, y, z), ma, 28)
    for l in (-1, 1):
        placa([(x + l * .012 * k, z + 1.05 * k), (x + l * .075 * k, z + 1.5 * k), (x + l * .125 * k, z + 1.46 * k), (x + l * .172 * k, z + 1.33 * k), (x + l * .135 * k, z + 1.3 * k), (x + l * .15 * k, z + 1.265 * k)], y - .228 * k, so, .03, .005)
        placa([(x + l * .07 * k, z + .72 * k), (x + l * .17 * k, z + .73 * k), (x + l * .168 * k, z + .76 * k), (x + l * .07 * k, z + .75 * k)], y - .214 * k, os_, .02, .004)
    curva([(x, y - .236 * k, z + .55 * k), (x, y - .243 * k, z + .75 * k), (x, y - .2 * k, z + 1.03 * k)], .0035 * k, os_)
    for i in range(3):
        disco(x + .018 * k, y - (.245 - .012 * i) * k, z + (.72 + i * .13) * k, .017 * k, la, .012, 18, .003)


def cinta(x0, x1, y, z, alto=.13):
    """cinta métrica: marcas cada 5 y 10 cm, los números de cada medio metro y los remates de latón cosidos"""
    ama, ti = mat('cintam', '#F2C230', rug=.5, grano=.05, esc_grano=60), HIERRO()
    caja((x1 - x0, .02, alto), ((x0 + x1) / 2, y, z), ama, .004)
    for s in (.045, .93):
        caja((x1 - x0, .004, alto * .025), ((x0 + x1) / 2, y - .011, z + alto * s), ti, 0)
    n = int(round((x1 - x0) / .05))
    for i in range(1, n):
        g = i % 10 == 0
        caja((.013 if g else .008, .006, alto * (.5 if g else .32 if i % 2 == 0 else .18)), (x0 + i * .05, y - .0125, z + alto * (.46 if g else .64 if i % 2 == 0 else .78)), ti, 0)
        if g:
            letras(str(i * 5), (x0 + i * .05 - (.012 if i < 20 else .02) - alto * .42, y - .0125, z + alto * .3), alto * .36, ti, 'Hanken', .003, 1.0)
    for x, l in ((x0, 1), (x1, -1)):
        caja((alto * .5, .03, alto * 1.12), (x + l * alto * .2, y, z - alto * .06), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .006)
        for k in (.25, .75):
            esfera(alto * .07, (x + l * alto * .2, y - .017, z + alto * k), mat('laton_o', '#8A6A28', rug=.4, metal=.9, grano=0), sub=2)


def tijeras(x, y, z, k, m, rot=0):
    """de sastre: hojas con su bisel afilado, ojos de esmalte y el tornillo con su ranura"""
    pivote = bpy.data.objects.new('tij', None)
    antes = set(col.objects)
    filo, esm = mat('filo_t', '#F4F1EC', rug=.12, metal=1, grano=0), mat('esmalte_t', '#1D2B45', rug=.25, grano=0)
    for l in (-1, 1):
        aro(-.72 * k, 0, l * .24 * k, .2 * k, .055 * k, esm)
        aro(-.72 * k, -.045 * k, l * .24 * k, .2 * k, .018 * k, m)
        curva([(-.52 * k, 0, l * .18 * k), (-.2 * k, 0, l * .05 * k), (.1 * k, 0, -l * .03 * k)], .05 * k, esm)
        y_ = l * .025 * k
        prisma([(.02 * k, -l * .05 * k), (.1 * k, -l * .1 * k), (1.1 * k, -l * .13 * k), (.95 * k, -l * .05 * k), (.1 * k, l * .03 * k)], .04 * k, (0, y_, 0), m, eje='y', bisel=.006)
        prisma([(.16 * k, -l * .087 * k), (1.08 * k, -l * .126 * k), (.9 * k, -l * .095 * k), (.16 * k, -l * .062 * k)], .008 * k, (0, y_ - .021 * k, 0), filo, eje='y', bisel=0)
    disco(0, -.05 * k, 0, .065 * k, m, .05 * k, 24, .006)
    disco(0, -.078 * k, 0, .042 * k, HIERRO(), .012 * k, 20, .003)
    caja((.07 * k, .006 * k, .012 * k), (0, -.086 * k, -.006 * k), filo, 0, rot=(0, .6, 0))
    nuevos = [o for o in col.objects if o not in antes and o.parent is None]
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
        bocadillo(bx - .02, F - 1.95, 2.3, .92, .54, '#2FC268', -1)
        for i in (-1, 0, 1):
            esfera(.052, (bx - .02 + i * .2, F - 2.16, 2.57), mat('blancop', '#F5F3FF', rug=.4, grano=0, luz=.5, luzcolor='#FFFFFF'), sub=4)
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


def guarida(bx):
    """la casa de NightWere: fachada azul noche, su nombre encendido en la azotea y él en la puerta, con el farol"""
    w, h = 7.2, 4.75
    random.seed(90)
    azul, borde = mat('nwpared', '#2B3270', varia=.05), mat('nwborde', '#4A549C', rug=.8, grano=.1)
    muro(w, h, [(-1.75, 1.0, 1.35, 1.7), (1.75, 1.0, 1.35, 1.7), (0, .1, 1.5, 2.6)], (bx, F, 0), azul)
    cuerpo(bx, F, w, h, 6, azul)
    caja((w + .02, .12, .42), (bx, F - .04, 0), borde, .015)
    cornisa(bx, F, h - .12, w + .1, borde, .34, .3)
    for l in (-1, 1):
        ventana(bx, F, l * 1.75, 1.0, 1.35, 1.7, BLANCO(), alfeizar=borde, encendida=True)
        farolillo(bx + l * .98, F, 2.2, 30)
    porton(bx, F, 0, 1.5, 2.6, mat('nwpuerta', '#1B1636', rug=.45, grano=.05))
    letras('NightWere', (bx, F + .12, h + .82), .98, lucido('#FFE9C4', 2.6), 'Bricolage', .1, 1.0, 6.5)
    for x in (-2.6, -.9, .9, 2.6):
        caja((.06, .06, .5), (bx + x, F + .2, h + .02), HIERRO(), .006)
    caja((6.2, .06, .06), (bx, F + .2, h + .36), HIERRO(), .006)
    antes = set(bpy.data.objects)
    nightwere(math.radians(14), 'D', math.radians(28), math.radians(-62))       # 3d/ronda.py
    bpy.context.view_layer.update()
    from mathutils import Matrix
    for o in [o for o in bpy.data.objects if o not in antes]:
        o.matrix_world = Matrix.Translation((bx + 1.75, F - 1.75, .1)) @ Matrix.Scale(1.25, 4) @ o.matrix_world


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
    flota('Flota2', .95, (bx + 2.5, F + .9, 1.02))
    flota('Flota3', .95, (bx + 3.85, F + .9, 1.02))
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
            mancuerna(-2.5 + q * .6, F + 2.3, .62 + k * .62, .17, [am, ro, mat('hueso', '#F2F0EA', rug=.5, grano=0)][(q + k) % 3], str((q + 1) * 2 + k * 10))
    # la barra cargada, de cara a la calle
    for x, z, r, m in ((-2.15, 1.2, .74, am), (-.35, 1.1, .64, ro)):
        pesa(x, F + .75, z, r, m, '20' if m is am else '15', '#17181A' if m is am else '#F2F0EA')
        girada([(0, .19), (.062, .19), (.062, .24), (.05, .25), (.05, .52), (.044, .53), (0, .53)], x, F + .75, z, CROMO(), 28)
        girada([(.05, .3), (.085, .3), (.09, .31), (.09, .37), (.085, .38), (.05, .38)], x, F + .75, z, HIERRO(), 28)      # el collarín
        curva([(x + .08, F + .41, z + .02), (x + .19, F + .41, z + .08)], .016, HIERRO())
    with grupo('saco'):
        torno([(0, 0), (.2, 0), (.22, .1), (.22, .95), (.16, 1.05), (.02, 1.1), (.02, 1.6), (0, 1.6)], (2.35, F + 1.6, 1.05), ro, 36)
        for z in (.12, .5, .92):         # las costuras y las correas del saco
            torno([(.205 if z < .2 else .222, z), (.228, z + .006), (.228, z + .05), (.205 if z < .2 else .222, z + .056)], (2.35, F + 1.6, 1.05), NEGRO(), 36)
        letras('ATALAYA', (2.35, F + 1.375, 1.76), .1, mat('hueso', '#F2F0EA', rug=.5, grano=0), 'SofiaExtra', .006, 1.02, .3)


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
            silla(x + l * .74, F + 1.62, -l * 1.2)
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
        silla(X + l * .95, Y, -l * 1.35)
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
        o = torno([(.082, -.001), (.091, .003), (.091, .08), (.082, .084)], (X, F - .2, 1.46 + i * .082), [cob[0], BLANCO(), ci][i % 3], 20, rot=(0, .32, 0))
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
        caja((1.1, .5, .06), (x, F + 1.5, .8), veta(MADERA(), 'x'), .015)
        silla(x, F + 2.0, 0)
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
        colgada(-2.6 + i * .46, F + 2.6, 1.86, c, .75)
    persona(2.42, F + 1.7, '#22402F', pelo='#7A3B1E', falda='#E7DFCF', oficio='dentro')


def of_perfumeria():    # Ámbar y Lirio
    gr = C('vino_p', '#4A1626')
    local(gr, 6.6, ('Ámbar y Lirio', 'TenorSans', .39, PLANO('vinopl', '#4A1626'), 5), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), [(x, 4.2, 1.1, 1.6) for x in (-2.1, 0, 2.1)], marco_v=mat('laton2', '#B98F52', rug=.4, metal=.6, grano=0), marco=mat('laton2', '#B98F52', rug=.4, metal=.6, grano=0), fondo_rot=mat('marfil', '#FBF1E3', rug=.5, grano=.03), pared='#7E3046', suelo='#3A1420', remate='peto', tono='#FFDDB0', entre=4.6, luz=150, dentro=dict(cuadros_=0, rincon='estante', tonos=['#F0C68A', '#E98BA9', '#EBDD6E', '#F3EDE1']))
    for x, c, k in ((-2.3, '#F0C68A', 1.0), (-1.3, '#EBDD6E', 1.25), (-.3, '#8E6BC4', 1.0)):
        frasco_grande(x, F + .85, .52, c, k, {'#F0C68A': 'Ámbar', '#EBDD6E': 'Lirio'}.get(c, 'Violeta'))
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
            queso(x, F + .9, .42 + i * .165, .32 - i * .05, .16, ['#E9B84A', '#EBD49A'][i % 2], i == 2 or (i == 0 and x > -1))
    for i, (x, c) in enumerate(((-2.9, '#CF4327'), (-2.1, '#7C9A55'))):
        cajon(x, F - .62, ACERA, .72, c)
    persona(.62, F + 1.9, '#26603A', pelo='#8C8790', falda='#FFF3D6', oficio='delantal')


def pisito(x, y, z, k, am, ne):
    """la maqueta de Portal 9: un piso sin techo, con sus muebles"""
    bl, su = mat('pared_mq', '#E9E3D8', rug=.8, grano=.05), mat('suelo_mq', '#D9A671', rug=.6, grano=.1)
    caja((2.5 * k, 1.7 * k, .06), (x, y, z), ne, .01)
    caja((2.36 * k, 1.56 * k, .03), (x, y, z + .06), su, 0)
    h = .52 * k
    for a, b, cx, cy in ((2.4, .07, 0, .78), (.07, 1.6, -1.17, 0), (.07, 1.6, 1.17, 0), (.07, .8, -.25, .38), (.9, .07, .72, .05), (.55, .07, -.9, .05)):
        caja((a * k, b * k, h), (x + cx * k, y + cy * k, z + .06), bl, .004)
        caja((a * k + .012, b * k + .012, .02), (x + cx * k, y + cy * k, z + .06 + h), ne, .003)
    caja((.62 * k, .5 * k, .16 * k), (x + .72 * k, y + .46 * k, z + .09), am, .015)          # la cama
    caja((.62 * k, .12 * k, .2 * k), (x + .72 * k, y + .66 * k, z + .09), BLANCO(), .015)
    caja((.7 * k, .26 * k, .2 * k), (x - .72 * k, y + .55 * k, z + .09), ne, .015)            # el sofá
    caja((.5 * k, .34 * k, .16 * k), (x + .1 * k, y - .38 * k, z + .09), MADERA(), .01)       # la mesa
    for l in (-1, 1):
        caja((.14 * k, .14 * k, .12 * k), (x + (.1 + l * .42) * k, y - .38 * k, z + .09), am, .01)
        esfera(.13 * k, (x + l * .98 * k, y - .56 * k, z + .09 + .16 * k), mat('hoja_mq', '#4F8F4A', rug=.8, grano=.2), sub=3)


def of_inmobiliaria():   # Portal 9: el amarillo y el negro de un cartel de «Se vende»
    am, ne = PLANO('amarillo_p9', '#FFD400'), PLANO('negro_p9', '#171611')
    local(C('fachada_p9', '#FFD21A', varia=.03), 6.6, ('Portal 9', 'Anybody', .46, mat('amar_l', '#FFD400', rug=.45, grano=0), 5), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), [(-1.9, 4.15, 1.15, 1.7), (1.9, 4.15, 1.15, 1.7)],
          tipo='balcon', marco=ne, marco_v=ne, fondo_rot=ne, pared='#F4EFE4', suelo='#B98B5E', remate='peto', zocalo=(ne, .34), focos=0)
    # el cartel, colgado entre los dos balcones
    caja((1.75, .07, 1.5), (0, F - .16, 4.4), ne, .02)
    letras('SE', (0, F - .21, 5.5), .36, lucido('#FFD400', 1.5), 'Anybody', .02, 1)
    letras('VENDE', (0, F - .21, 4.98), .36, lucido('#FFD400', 1.5), 'Anybody', .02, 1, 1.5)
    caja((1.2, .02, .05), (0, F - .2, 4.62), lucido('#FFD400', 1.5), 0)
    # las fichas de cada casa, colgadas en el escaparate
    for i in range(5):
        for k in range(2):
            x, z = -2.6 + i * .8, 1.68 + k * .5
            if k == 0 and i in (1, 2, 3):
                continue
            caja((.62, .03, .42), (x, F + .55, z), lucido('#FFFFFF', 1.1), .006)
            caja((.54, .02, .22), (x, F + .53, z + .16), mat('casa%d' % ((i + k * 2) % 4), ['#D9A671', '#7FA8C9', '#8FB07A', '#C9736A'][(i + k * 2) % 4], rug=.6, grano=0), 0)
            caja((.34, .02, .05), (x - .08, F + .53, z + .06), ne, 0)
    caja((3.3, 1.0, .5), (-1.05, F + 1.15, .4), ne, .03)
    pisito(-1.05, F + 1.05, .9, 1.12, am, ne)
    persona(2.42, F + 1.7, '#171611', pelo='#7A3B1E', falda='#FFD400', oficio='dentro')
    # las llaves, en la acera: un llavero con forma de casa
    maceta(-3.05, F - .5, ACERA, .22, HOJA2)


def of_asesoria():       # Matriz: papel autocopiativo y un tique que no se acaba
    az, ro = PLANO('azul_mz', '#1F35B5'), C('rosa_mz', '#F4B9C7', varia=.03)
    local(ro, 6.3, ('Matriz', 'Schibsted', .56, mat('rosa_l', '#FBD3DC', rug=.45, grano=0), 4.6), (-1.0, 3.9, .4, 2.3), (2.4, 1.35, 2.5), marco=az, fondo_rot=az, pared='#FFF1F4', suelo='#C7A98C', remate='peto', zocalo=(az, .34), focos=0)
    pa, am, ne = lucido('#FFFDF6', .95), lucido('#FFF1A8', .95), PLANO('tinta_mz', '#1B1B1F')
    def tique(x, z, a, h, giro, m, y=F - .1):
        """un tique: papel con el borde de sierra, tres renglones, el total y el código de barras"""
        o = []
        n = 9
        pts = [(-a / 2, 0)] + [(-a / 2 + a * (i + .5) / n, -.05 if i % 2 == 0 else .0) for i in range(n)] + [(a / 2, 0), (a / 2, h)] + [(a / 2 - a * (i + .5) / n, h + (.05 if i % 2 == 0 else 0)) for i in range(n)] + [(-a / 2, h)]
        c, s = math.cos(giro), math.sin(giro)
        g = lambda u, w: (x + u * c - (w - h / 2) * s, z + u * s + (w - h / 2) * c)
        prisma([(g(u, w)[0] - x, g(u, w)[1] - z) for u, w in pts], .03, (x, y, z), m, eje='y', bisel=.004)
        def tira(u, w, b, e):
            q = g(u, w); k = caja((b, .012, e), (q[0], y - .024, q[1] - e / 2), ne, 0); k.rotation_euler.y = -giro
        for j, b in enumerate((.62, .8, .5)):
            tira(-a * (.8 - b) / 2, h * (.86 - j * .11), a * b, h * .035)
        q = 0
        for j in range(17):
            b = (.012, .024, .016, .034)[(j * 7) % 4] * a / .8
            tira(-a * .36 + q + b / 2, h * .13, b, h * .17); q += b + .018 * a / .8
        return g
    for x, z, a, h, giro, m, t in ((-1.95, 5.0, 1.0, 1.55, .16, pa, '21,30 €'), (-.1, 4.95, 1.05, 1.7, -.07, am, '58,70 €'), (1.8, 5.02, 1.0, 1.5, .1, pa, '96,80 €')):
        g = tique(x, z, a, h, giro, m)
        q = g(0, h * .42)
        o = letras(t, (q[0], F - .13, q[1]), .24, ne, 'Schibsted', .008, 1, a * .84)
        o.rotation_euler.y = -giro
    # dentro: archivadores por colores, la mesa y la caja de zapatos llena de papeles
    for k in range(3):
        balda(-1.3, F + 2.9, 1.0 + k * .58, 3.0, [libro(c, .42, .15) for c in ('#1F35B5', '#F4B9C7', '#1F35B5', '#FFF1A8', '#1F35B5', '#FFFFFF', '#F4B9C7', '#1F35B5', '#FFF1A8', '#1F35B5')[k:k + 8]], BLANCO())
    caja((2.5, .75, .08), (-1.4, F + 1.4, .86), veta(MADERA(), 'x'), .02)
    for l in (-1, 1):
        caja((.08, .6, .72), (-1.4 + l * 1.1, F + 1.4, .16), az, .01)
    caja((.62, .4, .24), (-2.15, F + 1.3, .94), mat('zapatos', '#C98A5A', rug=.8, grano=.15), .015)
    for i in range(6):
        k = caja((.13, .01, .24), (-2.36 + i * .085, F + 1.24 + (i % 3) * .06, 1.08), pa if i % 2 else am, 0)
        k.rotation_euler.y = (i - 2.5) * .12
    persona(-1.15, F + 1.95, '#1F35B5', pelo='#8C8790', falda='#1B1B1F', oficio='dentro')
    caja((.42, .06, .3), (-.75, F + 1.3, .96), ne, .012)
    maceta(.62, F + .75, .16, .2, HOJA)
    maceta(-3.05, F - .5, ACERA, .22, HOJA)


TIENDAS = ['gimnasio', 'autoescuela', 'restaurante', 'peluqueria', 'estetica', 'fisioterapia', 'dental', 'veterinaria', 'clinica', 'academia', 'optica', 'taller', 'escuela',
           'suplementos', 'moda', 'perfumeria', 'alimentacion']
# los que solo salen en la fila de Plantillas (dic. 2026): aquí no, que moverían los metros de toda la calle y las portadas de las demás páginas
SUELTAS = ['inmobiliaria', 'asesoria']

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
for ancho, pieza in ((6.4, CASAS['c2']), (9.4, relojeria), (7.2, CASAS['c3']), (11.8, banco), (6.8, CASAS['c4']), (9.4, sastreria), (7.0, CASAS['c5']), (7.2, guarida), (6.6, CASAS['c6']), (10.2, oficina),
                     (6.8, CASAS['c7']), (7.0, CASAS['c8']), (11.0, solar), (6.6, CASAS['c6']), (6.8, CASAS['c7'])):
    CALLE_ENTERA.append((_x + ancho / 2, ancho, pieza))
    _x += ancho + .2
_c = {f.__name__: x for x, _, f in CALLE_ENTERA}
SITIOS = {'servicios': _c['mercado'], 'mantenimiento': _c['relojeria'], 'seguridad': _c['banco'], 'calidad': _c['sastreria'], 'nightwere': _c['guarida'], 'nosotros': _c['oficina'], 'solar': _c['solar']}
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
        arbol(l * (medio + (4.0 if nombre == 'nightwere' else 5.6)), F - 2.55, 3.9, 1.15, HOJA if l < 0 else HOJA2)
    if nombre == 'mantenimiento':
        farola(-5.75, F - 2.75)
    if nombre in ('servicios', 'seguridad', 'calidad'):
        banco_calle(-(medio + 3.2))
    if GENTE and nombre != 'nightwere':
        random.seed(nombre)
        ropa = random.sample(['#D99A55', '#B93A32', '#7FB7BE', '#2F5A86', '#E2628F', '#2E9C98'], 3)
        if nombre != 'mantenimiento':
            persona(-(medio + 1.9), F - 2.1, ropa[0], pelo='#2A1B12', falda='#3A3550', movil=True)
        persona(medio + 2.6, F - 1.9, ropa[1], pelo='#8C8790', falda='#5C5768')


# ---------------------------------------------------------------- escenas de cerca
def plato(color, y=1.5, z=1.0, listones=.0):
    """un fondo de estudio de un solo color: suelo y pared unidos por una curva. Con listones, la pared es un panel de media caña del mismo
    color: da fondo y sombra a la pieza sin poner nada detrás que distraiga"""
    if listones:
        n, paso, P = int(14 / listones), listones, []
        for i in range(-n // 2, n // 2):
            P += [((i + k / 8) * paso, y - paso * .15 * math.sin(math.pi * k / 8) ** .7) for k in range(8)]
        me = bpy.data.meshes.new('panel')
        me.from_pydata([(a, b, c) for a, b in P for c in (z, 12)], [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(P) - 1)])
        pon(me, 'panel', (0, 0, 0), mat('panel' + color, color, rug=.68, grano=.04, varia=.02), liso=True)
        me = bpy.data.meshes.new('suelo_p')
        me.from_pydata([(-14, -9, z), (14, -9, z), (14, y, z), (-14, y, z)], [], [(0, 1, 2, 3)])
        pon(me, 'suelo_p', (0, 0, 0), mat('suelop' + color, tono(color, .9), rug=.5, grano=.03, varia=.01))
        if z < .1:
            caja((28, .07, .2), (0, y - paso * .2 - .03, z), mat('rodap' + color, tono(color, .8), rug=.4, grano=.03), .018)
        return
    q = [(-9, z)] + [(y - 1.1 + 1.1 * math.sin(a), z + 1.1 - 1.1 * math.cos(a)) for a in [math.pi / 2 * i / 14 for i in range(15)]] + [(y, 12)]
    me = bpy.data.meshes.new('plato')
    me.from_pydata([(l * 14, b, c) for b, c in q for l in (-1, 1)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(q) - 1)])
    return pon(me, 'plato', (0, 0, 0), mat('plato' + color, color, rug=.75, grano=0, varia=0), liso=True)


def visto(x, y, z, r, color='#22B15A'):
    """la marca de «hecho»: un sello verde con su canto, su aro y el visto blanco"""
    disco(x, y, z, r, mat('vistoc' + color, tono(color, .72), rug=.3, grano=0), r * .3, 48, r * .08)
    disco(x, y - r * .13, z, r * .86, mat('visto' + color, color, rug=.28, grano=0, luz=.42, luzcolor=color), r * .1, 48, r * .04)
    aro(x, y - r * .17, z, r * .92, r * .045, mat('vistoa' + color, tono(color, 1.35), rug=.25, grano=0), 48)
    curva([(x - r * .42, y - r * .22, z + r * .02), (x - r * .1, y - r * .22, z - r * .29), (x + r * .45, y - r * .22, z + r * .32)], r * .1, mat('blancov', '#FFFFFF', rug=.35, grano=0, luz=.6, luzcolor='#FFFFFF'))


def bocadillo(x, y, z, w, h, color, pico=1):
    """un mensaje: una caja blanda y su pico, en una sola pieza"""
    r = min(.42, h * .4)
    esq = [((a * (w / 2 - r), 0, h / 2 + b * (h / 2 - r)), r) for a in (-1, 1) for b in (-1, 1)]
    return blando([esq, [((pico * (w / 2 - r * 1.5), 0, r), r * .8), ((pico * (w / 2 - r * .7), 0, r), r * .8), ((pico * (w / 2 + r * .1), 0, -r * .85), r * .16)]], (x, y, z), mat('boc' + color, color, rug=.32, grano=0), vox=.018, suave=6, sub=5)


def frase(txt, x, y, z, alto, color='#17301F', fuente='Hanken'):
    """texto de un mensaje, en una o dos líneas, apoyado en la cara del bocadillo"""
    for i, l in enumerate(txt.split('\n')):
        letras(l, (x, y, z - i * alto * 1.5), alto, mat('txt' + color, color, rug=.5, grano=0, luz=.05, luzcolor=color), fuente, .003, 1.0)


def puesto_whatsapp():
    """el asistente contestando: el móvil con la conversación y los dos últimos mensajes, que saltan de la pantalla"""
    movil((-.98, .15, 1.0), 2.0, '3d/pantallas/chat.png', '#1B3B2B', .2)
    bocadillo(.62, -.2, 1.98, 2.0, .78, '#2FC268', 1)
    frase('¿Hora mañana\npara cortar?', .62, -.51, 2.5, .15, '#06301A')
    bocadillo(.5, -.42, 1.1, 1.9, .66, '#F7F4FF', -1)
    frase('Sí, a las 17:30', .32, -.68, 1.45, .15, '#1F2B24')
    for l in (0, .1):          # leído
        curva([(1.05 + l, -.682, 1.45), (1.095 + l, -.682, 1.4), (1.19 + l, -.682, 1.51)], .014, mat('leido', '#2F8FE8', rug=.4, grano=0, luz=.4, luzcolor='#2F8FE8'))


def puesto_tienda():
    bolsa((-.5, .1, 1.0), 1.72, '#E8772E', .22)
    paquete((.88, .05, 1.0), .98, .66, .66, -.1)
    paquete((.8, .02, 1.66), .62, .5, .42, .14, False)


def puesto_web():
    """la misma web en el ordenador y en el móvil"""
    monitor((-.18, .3, 1.0), 2.5, 'previa/peluqueria.webp', '#C9D6EA', .06, prop=.545)
    movil((1.12, -.35, 1.0), 1.22, 'previa/peluqueria-m.webp', '#24344F', -.2)


def puesto_panel():
    monitor((0, .2, 1.0), 2.28, '3d/pantallas/panel.png', '#B9A6F2', -.05, prop=.655)


def puesto_app():
    """tu web, instalada en el móvil: su icono entre los demás y la ventana que lo pregunta"""
    movil((-.7, .1, 1.0), 2.2, '3d/pantallas/inicio.png', '#C8568E', .2)
    _placa_redonda(1.86, .98, .1, .16, (.68, -.42, 1.42), mat('aviso_f', '#FFF7FB', rug=.35, grano=0), .03)
    _placa_redonda(.36, .36, .05, .1, (.03, -.49, 1.92), mat('aviso_i', '#3A0D26', rug=.3, grano=0), .012)
    letras('M', (.03, -.525, 2.1), .2, mat('aviso_m', '#FBE3EF', rug=.4, grano=0, luz=.3, luzcolor='#FBE3EF'), 'Bricolage', .012)
    letras('¿Instalar Malva?', (.92, -.4715, 2.1), .13, mat('txt#2B0A1C', '#2B0A1C', rug=.5, grano=0), 'Bricolage', .002, 1.02, 1.16)
    _placa_redonda(1.56, .3, .05, .15, (.68, -.49, 1.52), mat('boton_i', '#C2347E', rug=.3, grano=0), .012)
    letras('Instalar', (.68, -.52, 1.67), .14, mat('txt#FFFFFF', '#FFFFFF', rug=.4, grano=0, luz=.3, luzcolor='#FFFFFF'), 'Bricolage', .004, 1.02)


def puesto_instagram():
    """el mismo asistente en los mensajes de Instagram: preguntan por una foto y contesta"""
    movil((-.98, .15, 1.0), 2.0, '3d/pantallas/dm.png', '#3A1540', .2)
    bocadillo(.62, -.2, 1.98, 2.0, .78, '#C13584', 1)
    frase('¿Cuánto cuesta\neste color?', .62, -.51, 2.5, .15, '#FFFFFF')
    bocadillo(.5, -.42, 1.1, 1.9, .66, '#FFF6F0', -1)
    frase('Desde 45 €', .3, -.68, 1.45, .16, '#33131F')
    _corazon(1.12, -.7, 1.47, .15, '#F0354F')


def _corazon(x, y, z, r, color):
    """un corazón de pie, blando"""
    m = mat('coraz' + color, color, rug=.28, grano=0, luz=.3, luzcolor=color)
    pts = [(r * 16 * math.sin(t) ** 3 / 16, r * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in [2 * math.pi * i / 40 for i in range(40)]]
    return prisma(pts, r * .5, (x, y, z), m, eje='y', bisel=r * .16)


def _lazo(x, y, z, k, m):
    """el lazo de un regalo: dos lazadas, dos cabos y el nudo"""
    for l in (-1, 1):
        curva([(x, y, z), (x + l * .2 * k, y - .05, z + .17 * k), (x + l * .38 * k, y - .03, z + .1 * k), (x + l * .3 * k, y - .02, z - .06 * k), (x, y, z)], .042 * k, m)
        curva([(x, y, z), (x + l * .12 * k, y - .03, z - .16 * k), (x + l * .25 * k, y - .01, z - .3 * k)], .036 * k, m)
    esfera(.075 * k, (x, y - .04, z), m, (1, .8, 1), 3)


def puesto_bonos():
    """la tarjeta regalo con su lazo, el bono con las sesiones que ya se han gastado y la moneda de la cuota"""
    blanco = mat('txt#FFFFFF', '#FFFFFF', rug=.4, grano=0, luz=.25, luzcolor='#FFFFFF')
    with _pieza((-.62, .25, 1.0), .16):
        o = _placa_redonda(1.72, 1.12, .05, .1, (0, 0, .42), mat('regalo', '#C2304A', rug=.3, grano=0), .014)
        caja((.17, .02, 1.12), (.42, -.032, .42), mat('cinta_r', '#FFD36B', rug=.35, grano=0), .004)
        caja((1.72, .02, .15), (0, -.03, .6), mat('cinta_r', '#FFD36B', rug=.35, grano=0), .004)
        _lazo(.42, -.08, .7, 1.05, mat('cinta_r', '#FFD36B', rug=.35, grano=0))
        letras('Tarjeta', (-.27, -.028, 1.3), .19, blanco, 'Bricolage', .004, 1.0)
        letras('regalo', (-.3, -.028, 1.05), .19, blanco, 'Bricolage', .004, 1.0)
        prisma([(-.3, 0), (.3, 0), (.16, .46), (-.16, .46)], .1, (0, .1, 0), MADERA(), eje='y', bisel=.012)
    with _pieza((.82, -.3, 1.0), -.14):
        _placa_redonda(1.62, 1.0, .05, .09, (0, 0, 0), mat('bono', '#FFF7E6', rug=.4, grano=0), .014)
        letras('Bono 10 sesiones', (0, -.028, .82), .13, mat('txt#3B2407', '#3B2407', rug=.5, grano=0), 'Bricolage', .003, 1.02)
        for i in range(10):
            x, z = -.58 + (i % 5) * .29, .5 - (i // 5) * .28
            if i < 4:
                disco(x, -.05, z, .105, mat('gastada', '#1F9D57', rug=.3, grano=0), .04, 32, .01)
                curva([(x - .045, -.078, z), (x - .01, -.078, z - .035), (x + .05, -.078, z + .04)], .012, blanco)
            else:
                aro(x, -.03, z, .098, .012, mat('hueco_b', '#C9A24E', rug=.4, grano=0), 32)
    # la cuota de cada mes: una moneda con su flecha que da la vuelta
    with _pieza((1.22, .1, 2.5), -.1):
        disco(0, 0, 0, .36, mat('moneda', '#E9B23A', rug=.25, metal=.6, grano=0), .09, 64, .02)
        aro(0, -.045, 0, .3, .016, mat('moneda_a', '#FFE09A', rug=.25, metal=.5, grano=0), 48)
        os_ = mat('txt#5A3A05', '#5A3A05', rug=.5, grano=0)
        curva([(.17 * math.cos(a), -.065, .17 * math.sin(a)) for a in [math.radians(60 + 28 * i) for i in range(11)]], .024, os_)
        placa([(.17 + .075, .02), (.17 - .075, .02), (.17, .15)], -.065, os_, .04, .006)


def puesto_rescate():
    """la web vieja en su monitor, con un flotador"""
    monitor((-.3, .25, 1.0), 2.45, '3d/pantallas/vieja.png', '#C9C2B2', .08, prop=.57)
    ro, bl = mat('flota_r', '#F0483E', rug=.34, grano=0), mat('flota_b', '#FFF8F0', rug=.36, grano=0)
    with _pieza((.98, -.42, 1.62), -.24):
        R, g = .46, .155
        for i in range(8):          # ocho tramos, blancos y rojos
            a0, a1 = math.pi / 4 * i + math.pi / 8, math.pi / 4 * (i + 1) + math.pi / 8
            curva([(R * math.cos(a0 + (a1 - a0) * j / 6), 0, R * math.sin(a0 + (a1 - a0) * j / 6)) for j in range(7)], g, ro if i % 2 else bl)
        cu = mat('cuerda', '#E8C98A', rug=.8, grano=.2, esc_grano=60)
        for i in range(4):          # la cuerda, cogida en los tramos rojos
            a = math.pi / 2 * i + math.pi / 4
            curva([((R + g + d) * math.cos(a + b), -.02, (R + g + d) * math.sin(a + b)) for b, d in ((-.79, -.01), (-.4, .07), (0, .085), (.4, .07), (.79, -.01))], .02, cu)


def puesto_automatiza():
    """una máquina: entra una carta por un lado y sale la hoja ya hecha por el otro"""
    cuerpo, canto = mat('maq', '#5468A8', rug=.36, grano=.03), mat('maq_c', '#2A3358', rug=.4, grano=0)
    _placa_redonda(1.75, 1.2, .8, .12, (0, .35, 1.08), cuerpo, .03)
    caja((1.95, .95, .1), (0, .35, 1.0), canto, .02)
    caja((1.2, .8, .09), (0, .35, 2.27), canto, .02)
    with _pieza((.02, -.08, 1.64), 0, .52):
        tren(0, 0, 0, .8)
    disco(.66, -.07, 2.1, .06, mat('luz_v', '#5BF08F', rug=.2, grano=0, luz=1.2, luzcolor='#5BF08F'), .05, 24, .01)
    # la carta que entra
    for l in (-1, 1):
        caja((.1, .7, .62), (l * .9, .35, 1.42), canto, .02)
    caja((.95, .6, .07), (-1.38, .2, 1.36), canto, .015)
    for x in (-1.72, -1.4, -1.08):
        torno([(0, -.3), (.05, -.3), (.05, .3), (0, .3)], (x, .2, 1.36), mat('acero_c', '#C9CDD8', rug=.34, metal=.6, grano=0), 20, rot=(math.pi / 2, 0, 0))
    caja((.12, .4, .36), (-1.4, .2, 1.0), canto, .015)
    with _pieza((-1.42, .0, 1.43), .1):
        _placa_redonda(.86, .56, .05, .04, (0, 0, 0), mat('sobre', '#FFF3DC', rug=.5, grano=.04), .01)
        curva([(-.4, -.035, .52), (0, -.045, .2), (.4, -.035, .52)], .016, mat('sobre_l', '#D9A24A', rug=.5, grano=0))
        disco(0, -.05, .25, .075, mat('lacre', '#D9343F', rug=.3, grano=0), .04, 28, .012)
    # y la hoja hecha, con su visto
    with _pieza((1.42, -.05, 1.12), -.12):
        _placa_redonda(.8, 1.06, .035, .04, (0, 0, 0), mat('hoja', '#FFFFFF', rug=.5, grano=0), .008)
        ti = mat('renglon', '#9AA6C9', rug=.6, grano=0)
        for i in range(4):
            caja((.52 if i % 2 else .6, .012, .05), (-.02 if i % 2 == 0 else -.06, -.022, .84 - i * .15), ti, .004)
        visto(.24, -.08, .2, .17)


def puesto_mantenimiento():
    """la web, con su pulso y su visto: está vigilada"""
    monitor((-.12, .2, 1.0), 2.28, '3d/pantallas/vigila.png', '#9FD3C9', .05, prop=.655)
    visto(1.12, -.35, 1.4, .3)


# escenas de cerca
PUESTOS = {      # color del puesto (el mismo que lleva en el mercado de la portada) y su pieza
    'whatsapp': ('#0F6B3C', '#1E9A4E', puesto_whatsapp),
    'tienda': ('#C9601F', '#E8772E', puesto_tienda),
    'web': ('#1F58A8', '#2F6FB5', puesto_web),
    'panel': ('#4A24A8', '#6D35D8', puesto_panel),
    'app': ('#A83A72', '#C8568E', puesto_app),
    'mantenimiento': ('#14645A', '#2B7A6B', puesto_mantenimiento),
    'instagram': ('#B23A2E', '#E0604A', puesto_instagram),
    'bonos': ('#A56A08', '#E0A126', puesto_bonos),
    'rescate': ('#0B7488', '#22A3B8', puesto_rescate),
    'automatiza': ('#39425F', '#6D7CA6', puesto_automatiza),
}


def esc_puesto(k):
    """un puesto del mercado visto de cerca: el toldo de su color, el mostrador de madera y la pieza, sola, sobre un fondo liso"""
    fondo, lona, pieza = PUESTOS[k]
    plato(fondo, 1.9, .2, .26)
    # el mostrador: tablero grueso con su canto y el frente de tablas
    caja((6, 1.5, .09), (0, .05, .91), veta(MADERA(), 'x'), .02)
    caja((6, .06, .6), (0, -.62, .3), con_juntas('frente_p', '#7A4A2A', .24), 0)
    toldo(0, 1.2, 0, 4.3, 5.4, mat('lon' + k, lona, rug=.7, grano=.12, esc_grano=50), VIOLETA2(), 1.6, .5, 11)
    pieza()
    luz_area((-2.6, -4.0, 4.8), 2.4, 1.6, 170, '#FFEBD2', rot=Vector((2.6, 4.2, -3.2)).to_track_quat('-Z', 'Y').to_euler()).visible_glossy = True
    luz_area((3.6, -2.2, 2.6), 1.0, 2.0, 62, '#DDD0FF', rot=Vector((-3.6, 2.4, -.8)).to_track_quat('-Z', 'Y').to_euler()).visible_glossy = True
    luz_area((0, .5, 3.5), 3.8, .4, 54, '#FFFFFF', abajo=True)
    luz_area((0, 1.5, .6), 3.6, .3, 26, lona, rot=(math.radians(125), 0, 0))        # sube por el fondo y separa la pieza


def esc_fase(n):
    local_fase(0, int(n))
    if n != '3':
        luz_area((0, F - 7, 6.5), 7, 3, 330, '#FFE0BE', rot=(math.radians(55), 0, 0))
    else:
        luz_area((0, F - 7, 6.5), 7, 3, 170, '#FFE0BE', rot=(math.radians(55), 0, 0))
    for l in (-1, 1):       # los vecinos, a oscuras
        muro(4, 6.2, [], (l * 5.72, F + .1, 0), mat('vecino_f', '#4A3350', varia=.05))


def esc_camara(n):
    """la puerta de la cámara: siete cerrojos, uno por apartado de la página; el volante gira al echarlos"""
    n = int(n)
    z, r, y, pared = 2.7, 1.5, .7, .42
    pared_blindada(y + pared, z, r)
    puerta_acorazada(0, y, z, r, bul=7, giro=.4 + n * math.radians(33), pared=pared)
    for i in range(7):
        cerrojo(0, y - .27, z, r, math.pi / 2 - i * 2 * math.pi / 7, i < n, pared + .27 - .1)
    luz_area((-3.4, -4.6, 6.4), 3.4, 1.8, 330, '#FFE8CC', rot=(math.radians(52), 0, math.radians(-34))).visible_glossy = True
    luz_area((4.2, -3.6, 2.2), 1.2, 3.6, 170, '#C9B2FF', rot=(math.radians(82), 0, math.radians(49))).visible_glossy = True
    luz_area((-.6, -7.0, 3.4), 5, .5, 90, '#FFFFFF', rot=(math.radians(86), 0, 0)).visible_glossy = True
    luz_area((-2.9, .1, 5.6), 3.2, .4, 60, '#FFD9B0', rot=(math.radians(20), 0, math.radians(40)))        # rasante: saca el relieve


def esc_sastre():
    """la prueba: una web en su caballete, con la cinta métrica, quien la mide y los seis vistos buenos, uno por apartado de la página"""
    plato('#33409E', 2.0, 0, .3)
    la = mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    ro = veta(mat('roble_c', '#A8713F', rug=.42, grano=.1, varia=.08), 'z')
    # el caballete: dos patas delante, la de atrás, travesaños, la repisa con su canto y los tornillos de mariposa
    for l in (-1, 1):
        prisma([(l * 1.17, 0), (l * 1.05, 0), (l * .5, 4.25), (l * .6, 4.25)], .1, (-.2, .78, 0), ro, eje='y', bisel=.014)
        disco(l * 1.12 - .2, .78, .03, .07, HIERRO(), .13, 20, .01)
        esfera(.05, (l * .86 - .2, .7, 1.0), la, sub=3)
    prisma([(-.06, 0), (.06, 0), (.05, 4.0), (-.05, 4.0)], .09, (-.2, 1.5, 0), ro, eje='y', bisel=.012).rotation_euler = (.16, 0, 0)
    for z, a in ((.62, 2.0), (3.95, 1.1)):
        caja((a, .07, .12), (-.2, .75, z), veta(mat('roble_c', '#A8713F', rug=.42, grano=.1, varia=.08), 'x'), .014)
    caja((3.6, .36, .1), (-.2, .55, .92), veta(mat('roble_c', '#A8713F', rug=.42, grano=.1, varia=.08), 'x'), .02)
    caja((3.6, .04, .16), (-.2, .36, .94), veta(mat('roble_c', '#A8713F', rug=.42, grano=.1, varia=.08), 'x'), .012)
    monitor((-.2, .62, 1.04), 3.15, 'previa/restaurante.webp', '#D9D2C4', pie=False, prop=.555)
    cinta(-1.95, 1.55, .7, 3.08, .24)
    for i in range(6):
        visto(-1.6 + i * .56, .3, .5, .2)
    persona(2.25, -.35, '#B93A32', pelo='#8C8790', falda='#F3EDE1', alto=2.5, z=0, oficio='delantal', pose='saluda', giro=-.3, mira=-.3, peinado='mono')
    for pts in ([(1.98, -.72, 1.6), (2.02, -.78, 1.2), (2.05, -.74, .82)], [(2.4, -.8, 1.6), (2.42, -.84, 1.2), (2.42, -.8, .95)]):
        curva(pts, .045, mat('cintam', '#F2C230', rug=.5, grano=.05, esc_grano=60))
    robot(-2.45, -.5, z=0, k=1.3)
    luz_area((-3.0, -5.0, 5.8), 4, 2.4, 520, '#FFF0DC', rot=Vector((3.0, 5.4, -4.0)).to_track_quat('-Z', 'Y').to_euler()).visible_glossy = True
    luz_area((4.6, -3.0, 3.6), 2, 2.4, 130, '#DCD2FF', rot=Vector((-4.0, 3.6, -1.6)).to_track_quat('-Z', 'Y').to_euler()).visible_glossy = True
    luz_area((-4.6, .6, 3.2), .5, 3.0, 70, '#FFD9A8', rot=Vector((5, .9, -1.4)).to_track_quat('-Z', 'Y').to_euler())      # recorta la escena y saca la media caña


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
def esc_muestra(que):
    """para mirar las piezas de cerca mientras se hacen (no sale en la web): muestra:gente · muestra:coche · muestra:furgo · muestra:cosas"""
    plato('#5B4FA8', 2.0, 0)
    if que == 'gente':
        for i, (c, p, o) in enumerate((('#D99A55', '#2A1B12', dict(pose='saluda')), ('#B93A32', '#8C8790', dict(pose='cafe')), ('#2E9C98', '#D9A24A', dict(pose='habla', peinado='largo')), ('#2F5A86', '#20160F', dict(pose='quieta')), ('#7FB7BE', '#7A3B1E', dict(alto=1.12, pose='quieta')))):
            persona(-2.1 + i * 1.02, 0, c, pelo=p, z=0, falda='#3A3550', giro=.0, **o)
    elif que == 'coche':
        coche(0, 0, '#C2453A', 4.2)
    luz_area((-3.4, -5.0, 5.2), 3.4, 2.0, 420, '#FFF0DC', rot=Vector((3.4, 5.4, -4.0)).to_track_quat('-Z', 'Y').to_euler()).visible_glossy = True
    luz_area((4.6, -3.0, 3.0), 1.6, 2.4, 130, '#DCD2FF', rot=Vector((-4.6, 3.4, -1.8)).to_track_quat('-Z', 'Y').to_euler()).visible_glossy = True
    luz_area((0, 1.6, 4.2), 5, .5, 110, '#BFD0FF', rot=Vector((0, -1.8, -3.2)).to_track_quat('-Z', 'Y').to_euler())


