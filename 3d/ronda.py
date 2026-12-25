# NightWere, la ronda de Seguridad y Calidad. Lo ejecuta calle.py después de barrio.py: no se lanza solo.
#
#   VISTA=sitio:ronda ESTADO=noche0 | noche1 | amanecer     cinco casas iguales de ancho, con una placa lisa sobre cada puerta (el texto lo pone la web)
#   FIGURA=nightwere ESTADO=noche1                             el robot de la casa con gorra, farol y llavero: anda · mira (hacia la puerta) · frente
#   python 3d/ronda-web.py <carpeta de los renders>        los pasa a render/nightwere/ y escribe las medidas en css/nightwere.css
PASO_RONDA = 5.6            # metros de una puerta a la siguiente


def casa_ronda(bx, color, carp, n):
    w, h = PASO_RONDA, 6.3
    random.seed(40 + n)
    m = mat('ronda%d' % n, color, varia=.05)
    bajas, altas = [(x, 1.05, 1.0, 1.5) for x in (-1.92, 1.92)], [(x, 4.42, 1.05, 1.35) for x in (-1.5, 1.5)]
    muro(w, h, [(0, .1, 1.4, 2.55)] + bajas + altas, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    sillares(bx, F, w, .72, PIEDRA2(), [(0, 1.88)])
    porton(bx, F, 0, 1.4, 2.55, carp)
    for l in (-1, 1):
        farolillo(bx + l * 1.13, F, 2.2, 30)
    for x, z, a, b in bajas + altas:
        random.seed(round(100 * (bx + x + z)))      # la misma habitación de noche, encendida y al amanecer
        ventana(bx, F, x, z, a, b, BLANCO(), alfeizar=PIEDRA(), encendida=True)
    # la placa, lisa: el nombre de cada comprobación es texto de la página
    caja((3.96, .07, .8), (bx, F - .05, 3.17), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .02)
    caja((3.84, .09, .68), (bx, F - .06, 3.23), mat('placa_r', '#1B1636', rug=.55, grano=0), .012)
    marca_rect('placa%d' % n, bx - 1.92, bx + 1.92, 3.23, 3.91, F - .1)
    marca_rect('casa%d' % n, bx - w / 2, bx + w / 2, 0, 6.9, F)
    marca_rect('puerta%d' % n, bx - .7, bx + .7, .1, 2.65, F)
    cornisa(bx, F, 4.1, w, mat('recercado', '#EFE6D6', rug=.8, grano=.12), .14, .1)
    bajante(bx + w / 2 - .1, F, .2, h - .1)
    tejado(bx, F, h + .1, w + .08, 5)
    curva([(bx - w / 2, F - .5, h + .02), (bx + w / 2, F - .5, h + .02)], .06, mat('zinc', '#8E8A92', rug=.4, metal=.6, grano=0))


def ronda():
    ve, az, gr = mat('car_v', '#2F6257', rug=.5, grano=.05), mat('car_a', '#2F4A7A', rug=.5, grano=.05), mat('car_g', '#7A3B2E', rug=.5, grano=.05)
    for n, (color, carp) in enumerate((('#E9DFCB', ve), ('#D98E6F', az), ('#E4C07A', gr), ('#A9BBA6', gr), ('#D8C3D6', az))):
        casa_ronda((n - 2) * PASO_RONDA, color, carp, n)
    for l in (-1, 1):       # los vecinos, sin puerta: la calle sigue
        muro(8, 5.4, [], (l * 18.1, F + .06, 0), mat('vecino_r', '#C9B9A2', varia=.05))
        cuerpo(l * 18.1, F + .06, 8, 5.4, 6, mat('vecino_r', '#C9B9A2', varia=.05))
        tejado(l * 18.1, F + .06, 5.5, 8.05, 5)
    for i, x in enumerate((-2.5, -1.5, -.5, .5, 1.5, 2.5)):       # entre puerta y puerta, una maceta
        maceta(x * PASO_RONDA, F - .42, ACERA, .24, HOJA if i % 2 else HOJA2)


_monta_sitio = monta_sitio
def monta_sitio(nombre):
    ronda() if nombre == 'ronda' else _monta_sitio(nombre)


# ---------------------------------------------------------------- el robot, de nightwere
def farol_de_mano(p, k=1.0):
    """cuelga de la mano: aro, tejadillo, cuatro cristales con su varilla y base"""
    x, y, z = p
    h, la = HIERRO(), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    curva([(x + .055 * k * math.cos(a), y, z - .05 * k + .055 * k * math.sin(a)) for a in [math.pi * i / 8 for i in range(16)]], .009 * k, la, cerrada=True)
    torno([(0, -.1), (.018, -.1), (.03, -.13), (.12, -.2), (.12, -.215), (0, -.215)], (x, y, z), h, 6)
    torno([(0, -.44), (.07, -.44), (.1, -.215), (0, -.215)], (x, y, z), mat('llama', '#FFE2B0', grano=0, luz=11, luzcolor='#FFC46E') if LUCES else mat('farol_off', '#E9E3D4', rug=.2, grano=0), 6)
    for i in range(6):
        a = math.pi / 3 * i
        curva([(x + .074 * math.cos(a), y + .074 * math.sin(a), z - .44), (x + .104 * math.cos(a), y + .104 * math.sin(a), z - .215)], .008, h)
    torno([(0, -.48), (.085, -.48), (.095, -.44), (0, -.44)], (x, y, z), h, 6)
    if LUCES:
        luz_punto((x, y - .16, z - .32), 26, '#FFC274', .1)


def nightwere(giro, brazo, alza, lado=0):
    """el robot de la tarjeta (3d/robot.glb) mirando hacia `giro`: gorra de plato en vez de antena, el farol en la mano y las llaves al costado"""
    from mathutils import Matrix, Quaternion
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'robot.glb'))
    nuevos = [o for o in bpy.data.objects if o not in antes]
    for o in nuevos:
        if o.animation_data:
            o.animation_data_clear()
    por = {o.name.split('.')[0]: o for o in nuevos}
    h = por['Hombro' + brazo]
    h.rotation_mode = 'QUATERNION'
    h.rotation_quaternion = Quaternion((0, 1, 0), lado) @ Quaternion((1, 0, 0), -alza)
    bpy.context.view_layer.update()
    raiz = por['Robot']
    fuera = {o for n in ('Bocadillo', 'Propulsor', 'Antena') for o in [por[n], *por[n].children_recursive]}
    fuera |= {o for o in nuevos if o.name.startswith('PieAntena')}
    mallas = [o for o in raiz.children_recursive if o.type == 'MESH' and o not in fuera]
    mundo = {o: o.matrix_world.copy() for o in mallas}
    caja_de = lambda os_: [[f((mundo[o] @ Vector(v))[i] for o in os_ for v in o.bound_box) for i in range(3)] for f in (min, max)]
    cuerpo_ = [o for o in mallas if o.name.split('.')[0] in ('Casco', 'Cuerpo', 'Base')]
    lo, hi = caja_de(cuerpo_)
    e = 1.36 / (hi[2] - lo[2])
    M = Matrix.Rotation(giro, 4, 'Z') @ Matrix.Translation((0, 0, .1)) @ Matrix.Scale(e, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    clo, chi = caja_de([por['Casco']])
    mano = M @ mundo[por['Mano' + brazo]].translation
    cad = M @ Vector(((lo[0] + hi[0]) / 2 + (1 if brazo == 'I' else -1) * 1.55, lo[1] + .5, lo[2] + 1.5))
    for o in mallas:
        o.parent = None
        o.matrix_world = M @ mundo[o]
        if o.name not in col.objects:
            col.objects.link(o)
    for o in nuevos:
        if o not in mundo:
            bpy.data.objects.remove(o)
    # la gorra: aro con cinta de latón, plato y visera
    an, fo, al = (chi[0] - clo[0]) * e / 2, (chi[1] - clo[1]) * e / 2, M @ Vector(((clo[0] + chi[0]) / 2, (clo[1] + chi[1]) / 2, chi[2] + .3))
    pano, cinta_ = mat('gorra', '#232B52', rug=.8, grano=.1), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    piezas = [torno([(0, -.16), (.74, -.16), (.75, .05), (0, .05)], (0, 0, 0), pano, 48), torno([(.74, -.1), (.775, -.1), (.78, -.03), (.74, -.03)], (0, 0, 0), cinta_, 48),
              torno([(0, .04), (.75, .05), (.95, .15), (.95, .19), (.85, .24), (0, .27)], (0, 0, 0), pano, 48), esfera(.085, (0, -.79, .06), cinta_, (1, .5, 1.15))]
    vis = torno([(.7, -.05), (1.1, -.13), (1.11, -.11), (.72, 0)], (0, 0, 0), mat('visera', '#14122A', rug=.25, grano=0), 48)
    bm = bmesh.new(); bm.from_mesh(vis.data)        # la visera, solo por delante
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > -.36], context='VERTS')
    bm.to_mesh(vis.data); bm.free()
    bpy.context.view_layer.update()
    G = Matrix.Translation(al) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Rotation(-.07, 4, 'X') @ Matrix.Diagonal((an * 1.02, fo * 1.16, an * 1.02, 1))
    for o in piezas + [vis]:
        o.matrix_world = G @ o.matrix_world
    farol_de_mano(mano)
    for i, a in enumerate((-.35, 0, .3)):       # las llaves, colgadas de su aro
        q = cad + Vector((math.sin(a) * .07, 0, -.05))
        curva([tuple(q), (q.x + math.sin(a) * .16, q.y - .005 * i, q.z - .17)], .011, cinta_)
        esfera(.026, tuple(q), cinta_, sub=2)
    curva([(cad.x + .05 * math.cos(t), cad.y, cad.z + .05 * math.sin(t)) for t in [math.pi * i / 8 for i in range(16)]], .008, cinta_, cerrada=True)


if FIGURA.startswith('nightwere'):
    r_ = math.radians       # figuras() gira a todos 48° hacia donde andan: se descuenta
    FIGURAS = {
        'nightwereanda': (1, lambda: nightwere(r_(46 - 48), 'D', r_(74))),
        'nightweremira': (1, lambda: nightwere(r_(142 - 48), 'I', r_(74))),
        'nightwerefrente': (1, lambda: nightwere(r_(14 - 48), 'D', r_(28), r_(-62))),
    }
    _figuras = figuras
    def figuras():
        _figuras()
        luz_area((-1.6, F - 7.5, 4.6), 2.4, 1.6, 170, '#C9CCFF', rot=Vector((1.6, 4.5, -3.4)).to_track_quat('-Z', 'Y').to_euler())       # la luna, para que se le vea la cara
