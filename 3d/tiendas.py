# Lo que hace tienda a una tienda: toldos, escaparates, puertas, interiores amueblados y género. Lo carga calle.py (exec) después de piezas.py.
# Desde la calle solo se ve del interior lo que queda entre 0 y 2 m de alto (la cámara está a 9,5 m): ahí va todo lo que importa.


def con_juntas(nombre, color, paso, ejes='X', junta=.05, oscuro=.72, rug=.6):
    """tablas o baldosas: el color con sus juntas dibujadas. ejes: por dónde se reparten (X, Y, Z)"""
    n = f'{nombre}{color}{paso}{ejes}'
    if n in MATS:
        return MATS[n]
    m = mat(n, color, rug=rug, grano=0)
    nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    tc, sp, M = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), _cuentas(nt)
    nt.links.new(tc.outputs['Object'], sp.inputs[0])
    t = None
    for e in ejes:
        q = M('<', M('fr', M('+', M('/', sp.outputs[e], paso), 50)), junta)
        t = q if t is None else M('max', t, q)
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    q = [i for i in mx.inputs if i.type == 'RGBA']
    q[0].default_value, q[1].default_value = lin(color), lin(tono(color, oscuro))
    nt.links.new(t, mx.inputs[0])
    nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .6, .01
    bp.invert = True
    nt.links.new(t, bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m


# ---------------------------------------------------------------- fachada
def toldo(bx, y, x, z, w, m1, m2, vuelo=1.25, cae=.55, n=None):
    """lona tensada sobre brazos: comba un poco, se ondula entre brazo y brazo y remata en faldón con ribete"""
    n = n or max(5, int(w / .42) | 1)
    X, a, sub, pas = bx + x, w / n, 4, 9
    me, vs, fs, mi = bpy.data.meshes.new('lona'), [], [], []
    brazos = max(2, round(w / 1.5))
    def alza(u):         # entre brazos, la lona baja un dedo
        return -.022 * (1 - abs(math.cos(math.pi * u * brazos))) ** 1.0
    for i in range(n * sub + 1):
        u = i / (n * sub)
        for j in range(pas + 1):
            t = j / pas
            vs.append((-w / 2 + w * u, -vuelo * t, -cae * t - .055 * math.sin(math.pi * t) + alza(u) * t))
    for i in range(n * sub):
        for j in range(pas):
            q = i * (pas + 1) + j
            fs.append((q, q + pas + 1, q + pas + 2, q + 1))
            mi.append((i // sub) % 2)
    me.from_pydata(vs, [], fs)
    me.materials.append(m1); me.materials.append(m2)
    me.polygons.foreach_set('material_index', mi)
    o = pon(me, 'lona', (X, y, z), None, liso=True)
    s = o.modifiers.new('g', 'SOLIDIFY')
    s.thickness, s.offset = .014, -1
    # faldón: cada raya cae en su onda, con un vuelo distinto
    for i in range(n):
        m = m1 if i % 2 == 0 else m2
        cx = -w / 2 + a * (i + .5)
        z0 = alza((i + .5) / n)
        onda = [(a / 2 * math.cos(t), -.15 - .1 * math.sin(t)) for t in [math.pi - math.pi * k / 10 for k in range(11)]]
        q = prisma([(-a / 2, .012)] + onda + [(a / 2, .012)], .016, (X + cx, y - vuelo - .004, z - cae + z0), m, eje='y', bisel=0)
        q.rotation_euler.x = .07 + .05 * math.sin(i * 2.4)
        curva([(X + cx + p, y - vuelo - .016 - .012 * math.sin(i * 2.4), z - cae + z0 + r) for p, r in onda], .009, m2 if i % 2 == 0 else m1)
    for l in (-1, 1):       # los costados y los brazos que lo sujetan
        prisma([(0, 0), (-vuelo, -cae), (-vuelo, -cae - .13), (0, -.16)], .014, (X + l * (w / 2 - .007), y, z), m1, bisel=0)
        curva([(X + l * (w / 2 - .1), y, z - cae - .3), (X + l * (w / 2 - .1), y - vuelo + .06, z - cae - .02)], .016, HIERRO())
    curva([(X - w / 2 + .02, y - vuelo + .05, z - cae - .015), (X + w / 2 - .02, y - vuelo + .05, z - cae - .015)], .018, HIERRO())
    caja((w + .06, .09, .08), (X, y - .02, z - .01), m1, .02)


def foco_rotulo(x, y, z):
    """brazo de cisne con pantalla; alumbra el rótulo y poco más, para no quemar el toldo"""
    curva([(x, y, z), (x, y - .28, z + .22), (x, y - .5, z + .02)], .017, HIERRO())
    torno([(.02, .1), (.05, .08), (.13, -.02), (.135, -.03), (.12, -.02), (.04, .06), (0, .07)], (x, y - .5, z), HIERRO(), 20)
    if LUCES:
        esfera(.045, (x, y - .5, z + .01), mat('bombilla', '#FFE3B0', grano=0, luz=30, luzcolor='#FFD9A0'), sub=2)
        l = bpy.data.lights.new('foco', 'SPOT')
        l.energy, l.spot_size, l.spot_blend, l.shadow_soft_size = 24, 1.5, 1, .06
        l.color = lin('#FFDDB0')[:3]
        q = bpy.data.objects.new('foco', l)
        col.objects.link(q)
        q.location = (x, y - .5, z - .03)
        q.rotation_euler = (math.radians(52), 0, 0)


def escaparate(bx, y, x, w, h, z=.42, marco=None, divisiones=2, tarima=True):
    X, g = bx + x, .07
    for (tx, tz, px, pz) in [(w, g, 0, 0), (w, g, 0, h - g), (g, h, -w / 2 + g / 2, 0), (g, h, w / 2 - g / 2, 0)] + [(g * .7, h, -w / 2 + w * i / divisiones, 0) for i in range(1, divisiones)]:
        caja((tx, .1 + CRUCE * (tx > tz), tz), (X + px, y + .14, z + pz), marco, .01)
    caja((w, .015, h), (X, y + .15, z), cristal(), 0)
    caja((w + .1, .2, .05), (X, y - .05, z - .05), PIEDRA(), .012)        # la repisa de fuera
    if tarima:
        caja((w - .1, .72, .06), (X, y + .56, z - .04), MADERA(), .012)
    n = max(2, round(w / 1.3))
    for i in range(n):      # focos del escaparate, sobre lo expuesto
        px = X - w / 2 + w * (i + .5) / n
        torno([(0, 0), (.045, 0), (.05, .1), (0, .1)], (px, y + .42, z + h - .2), HIERRO(), 14)
        if LUCES or not NOCHE:
            esfera(.034, (px, y + .42, z + h - .2), mat('dicro', '#FFF0D2', grano=0, luz=9, luzcolor='#FFE2B4'), (1, 1, .5), 2)
    if LUCES:
        luz_area((X, y + .4, z + h - .24), w * .8, .12, 16 * w / 3.6, '#FFE2B4', abajo=True)


def puerta(bx, y, x, w, h, m, vidrio=True, cartel=True):
    X, g = bx + x, .1       # el hueco del muro empieza a 10 cm y mide h: el marco lo llena hasta arriba
    for (tx, tz, px, pz) in [(w, g * 1.6, 0, .1), (w, g, 0, h), (g, h, -w / 2 + g / 2, .1), (g, h, w / 2 - g / 2, .1)]:
        caja((tx, .07 + CRUCE * (tx > tz), tz), (X + px, y + .16, pz), m, .01)
    if vidrio:
        caja((w, .015, h), (X, y + .16, .1), cristal(), 0)
        caja((w, .06, .34), (X, y + .16, .1), m, .01)
        caja((w - .3, .02, .16), (X, y + .125, .19), m, .012)
        if cartel and not CERRADO:       # colgado de su cordón, por dentro del cristal
            curva([(X - .19, y + .12, 1.2), (X, y + .12, 1.36), (X + .19, y + .12, 1.2)], .006, HIERRO())
            caja((.58, .02, .22), (X, y + .12, .99), mat('cartel_a', '#F7EFDD', rug=.6, grano=0, luz=.42 if LUCES else 0, luzcolor='#F7EFDD'), .02)
            letras('ABIERTO', (X, y + .104, 1.1), .1, mat('tinta_c', '#2A2233', rug=.6, grano=0), 'Bricolage', .002, 1.04, .48)
    else:
        caja((w, .06, h), (X, y + .17, .1), m, .01)
        for zz in (.35, 1.25):
            caja((w * .62, .03, .72), (X, y + .13, zz), m, .02)
    lat = mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    curva([(X + w / 2 - .17, y + .11, .98), (X + w / 2 - .17, y + .05, 1.02), (X + w / 2 - .17, y + .05, 1.36), (X + w / 2 - .17, y + .11, 1.4)], .016, lat)
    caja((w * .86, .46, .016), (X, y - .36, ACERA), con_juntas('felpudo', '#5E4634', .05, 'X', .3, .8, .95), .006)


# ---------------------------------------------------------------- interiores
def interior(bx, y, w, h, prof, pared, suelo, luz=60, color='#FFE2B8', cuadros_=2, lamparas=2, planta=1, losa=False, rincon=None, tonos=None):
    """la sala: friso de tablas, suelo con juntas, cuadros, lámparas y un rincón que se ve por la puerta.
    planta: a qué lado va ese rincón (0, sin él)   rincon: planta · estante · perchero · espejo (si no se dice, a suertes)"""
    m, yf = mat('int' + pared, pared, grano=.05), y + prof
    caja((w - .5, .05, h), (bx, yf, 0), m, 0)
    for l in (-1, 1):
        caja((.05, prof, h), (bx + l * (w / 2 - .3), y + prof / 2 + .2, 0), m, 0)
    fr = tono(pared, .8)
    caja((w - .56, .03, .92), (bx, yf - .035, .16), con_juntas('friso', fr, .17), 0)
    caja((w - .56, .07, .05), (bx, yf - .05, 1.08), mat('rod' + fr, tono(pared, .9), rug=.6, grano=0), .01)
    caja((w - .56, .05, .12), (bx, yf - .045, .16), mat('rod' + fr, tono(pared, .9), rug=.6, grano=0), .01)
    caja((w - .5, prof, .06), (bx, y + prof / 2 + .25, .1), con_juntas('su', suelo, .62 if losa else .19, 'XY' if losa else 'X', .025 if losa else .05, .8, .42), 0)
    caja((w - .5, prof, .06), (bx, y + prof / 2 + .25, h - .06), mat('techo', '#EFE9DF', grano=0), 0)
    q = Random(pared + suelo)
    for i in range(cuadros_):
        cx = bx + (i - (cuadros_ - 1) / 2) * w * .3 + q.uniform(-.15, .15)
        cuadro(cx, yf - .05, 1.36 + q.uniform(0, .1), q.choice((.42, .52)), q.choice((.5, .58)), q)
    if not CERRADO or OFICIO or bx == 0:
        luz_area((bx, y + prof * .5, h - .12), w * .6, prof * .6, luz * (.8 if ESTADO == 'dia' else 1.6), color, abajo=True)
        for i in range(lamparas):
            globo(bx + (i - (lamparas - 1) / 2) * w * .34, y + prof * .5, min(2.12, h - .5))
    X = bx + planta * (w / 2 - 1.05)
    rincon = '' if not planta else q.choice(['planta', 'estante', 'perchero', 'espejo']) if rincon is None else rincon
    if rincon == 'planta':
        planta_alta(X + planta * .3, yf - .42, .16, 1.35)
        cuadro(X - planta * .25, yf - .05, 1.3, .5, .62, q)
    elif rincon == 'estante':
        surtido(X, yf - .2, .5, 1.15, 4, .4, tonos or [tono(pared, .86), '#F3EDE1', '#C9A67A', tono(suelo, 1.3)], len(suelo + pared) + ord(suelo[1]))
    elif rincon == 'perchero':
        torno([(0, 0), (.2, 0), (.2, .03), (.025, .06), (.02, 1.75), (0, 1.75)], (X, yf - .45, .16), MADERA(), 20)
        for i, c in enumerate(('#7FA9A3', '#C8873A', '#8E6BC4')):
            a = -.9 + i * .9
            curva([(X, yf - .45, 1.68), (X + .17 * math.sin(a), yf - .45 - .1 * math.cos(a), 1.76)], .014, MADERA())
            caida([(.03, .78), (.09, .7), (.12, .4), (.14, 0)], (X + .18 * math.sin(a), yf - .47 - .1 * math.cos(a), .94), tela(c), 1, 0, 6, .14)
    elif rincon == 'espejo':
        torno([(0, -.02), (.42, -.02), (.42, .02), (0, .02)], (X, yf - .1, 1.32), MADERA(), 48, rot=(math.pi / 2, 0, 0)).scale = (1, 1, 1)
        torno([(0, -.02), (.37, -.02), (.37, .02), (0, .02)], (X, yf - .13, 1.32), mat('espejo', '#DDE6EA', rug=.05, metal=1, grano=0), 48, rot=(math.pi / 2, 0, 0))
        caja((.95, .3, .06), (X, yf - .2, .72), MADERA(), .012)
        maceta(X - .28, yf - .22, .78, .08)


def cuadro(x, y, z, a, b, q):
    """una lámina enmarcada: formas sencillas, sin letras"""
    caja((a, .03, b), (x, y, z), q.choice([MADERA(), NEGRO(), BLANCO()]), .006)
    caja((a - .07, .01, b - .07), (x, y - .018, z + .035), mat('paspartu', '#F7F1E4', rug=.8, grano=0), 0)
    c = q.sample(['#E8926A', '#2E9C98', '#F2C14B', '#7C5CC4', '#C8566E', '#5E8450', '#2F5A86'], 3)
    k = lambda i: mat('lam' + c[i], c[i], rug=.8, grano=0)
    disco(x + q.uniform(-.05, .05), y - .026, z + b * .62, a * .2, k(0), .006, 24, .001)
    caja((a * .62, .006, b * .2), (x, y - .026, z + .07), k(1), 0)
    caja((a * .34, .006, b * .32), (x + q.choice((-1, 1)) * a * .12, y - .03, z + .07), k(2), 0)


def globo(x, y, z, r=.13):
    curva([(x, y, z + r), (x, y, z + 1.4)], .008, HIERRO())
    torno([(0, 0), (.04, 0), (.03, .07), (0, .07)], (x, y, z + r * .9), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 14)
    esfera(r, (x, y, z), mat('globo', '#FFF1D6', grano=0, luz=3.2 if LUCES else .8, luzcolor='#FFE0AE'), sub=3)


def planta_alta(x, y, z, h=1.3):
    """hojas grandes en un tiesto de barro: de lejos se lee como planta y no como mancha"""
    torno([(0, 0), (.13, 0), (.17, .26), (.18, .26), (.18, .3), (.15, .3), (0, .27)], (x, y, z), mat('tiesto', '#E9DFCF', rug=.6, grano=.1), 24)
    q = Random(f'{x:.2f}{h}')
    for i in range(11):
        a, r, alto = q.uniform(0, 6.28), q.uniform(.08, .32), q.uniform(.45, 1) * (h - .3)
        px, py = x + r * math.cos(a), y + r * math.sin(a) * .7
        curva([(x, y, z + .26), (x + (px - x) * .4, y + (py - y) * .4, z + .26 + alto * .6), (px, py, z + .26 + alto * .9)], .008, mat('tallo', '#3F7A4B', rug=.6, grano=.05))
        o = esfera(.15, (px, py, z + .26 + alto), verde_hoja(q.choice(['#4F7A3F', '#5E8C46', '#3F6A3A'])), (.55, .12, 1), 3)
        o.rotation_euler = (q.uniform(-.5, .5), q.uniform(-.7, .7) + (px - x) * 1.6, q.uniform(0, 3))


def mostrador(x, y, a, m, tapa=None, caja_=True, h=.95):
    """con su frente de cuarterones, la tapa y la caja registradora"""
    caja((a, .6, h), (x, y, .16), m, .02)
    n = max(2, round(a / .6))
    for i in range(n):
        caja((a / n - .12, .03, h - .3), (x - a / 2 + a * (i + .5) / n, y - .3, .31), m, .02)
    caja((a + .14, .72, .06), (x, y, .16 + h), tapa or BLANCO(), .015)
    if caja_:
        X = x + a * .3
        caja((.3, .22, .1), (X, y - .02, .22 + h), NEGRO(), .02)
        caja((.28, .03, .2), (X, y + .02, .31 + h), NEGRO(), .012, rot=(-.25, 0, 0))
        torno([(0, 0), (.055, 0), (.075, .13), (0, .13)], (x - a * .36, y, .22 + h), mat('tiesto', '#E9DFCF', rug=.6, grano=.1), 18)
        copa('boj', (x - a * .36, y, .44 + h), .12, 170, .055, (1, .9, 1), 1, nucleo=False)


def surtido(x, y, z, a, filas=3, alto=.45, colores=None, semilla=1, m=None):
    """estantería llena: botes, cajas, libros y alguna planta, sin repetir la misma fila"""
    q = Random(semilla)
    cs = colores or ['#E7CFA6', '#DDA08D', '#F3EDE1', '#7FA9A3', '#C8873A']
    for i in range(filas):
        zz, px = z + i * alto, x - a / 2 + .06
        caja((a, .3, .04), (x, y, zz), m or MADERA(), .008)
        while px < x + a / 2 - .14:
            t, c = q.random(), q.choice(cs)
            if t < .3:
                r = q.uniform(.055, .08)
                bote(c, r, q.uniform(.17, alto - .15), q.choice(['#2A2233', '#C9A24E', '#F3EDE1']))(px + r, y - .03, zz + .04)
                px += 2 * r + .035
            elif t < .62:
                b, h = q.uniform(.12, .24), q.uniform(.13, alto - .16)
                caja((b, .17, h), (px + b / 2, y - .02, zz + .04), mat('cp' + c, c, rug=.6, grano=0), .01)
                caja((b * .62, .004, h * .34), (px + b / 2, y - .107, zz + .04 + h * .36), mat('etiq', '#F7F1E4', rug=.7, grano=0), 0)
                px += b + .03
            elif t < .88:
                for _ in range(q.randrange(3, 6)):
                    if px < x + a / 2 - .06:
                        libro(q.choice(cs), q.uniform(.2, alto - .14), .042)(px + .021, y - .02, zz + .04)
                        px += .046
                px += .04
            else:
                torno([(0, 0), (.045, 0), (.06, .1), (0, .1)], (px + .07, y - .02, zz + .04), mat('tiesto', '#E9DFCF', rug=.6, grano=.1), 16)
                copa('hoja2', (px + .07, y - .02, zz + .2), .085, 110, .05, (1, .9, .9), 2, nucleo=False)
                px += .18
    for l in (-1, 1):
        caja((.04, .3, filas * alto + .02), (x + l * (a / 2 + .02), y, z), m or MADERA(), .006)


# ---------------------------------------------------------------- género
def bote(color, r=.1, h=.26, tapa='#2A2233'):
    def f(x, y, z):
        torno([(0, 0), (r * .95, 0), (r, r * .1), (r, h * .74), (r * .86, h * .82), (0, h * .82)], (x, y, z), mat('bote' + color, color, rug=.3, grano=0), 22)
        torno([(r * 1.012, h * .2), (r * 1.012, h * .58)], (x, y, z), mat('etiq', '#F7F1E4', rug=.7, grano=0), 22)
        torno([(0, h * .81), (r * .9, h * .81), (r * .9, h * .98), (r * .84, h), (0, h)], (x, y, z), mat('tapa' + tapa, tapa, rug=.4, grano=0), 22)
    return f


def doblada(color):
    """un montón de prendas dobladas"""
    def f(x, y, z):
        for i, t in enumerate((1, .84, 1.25)):
            c = tono(color, t)
            caja((.3, .24, .06), (x, y, z + i * .062), mat('dob' + c, c, rug=.9, grano=.1, esc_grano=40), .024)
    return f


def botella(color):
    def f(x, y, z):
        torno([(0, 0), (.042, 0), (.042, .17), (.017, .24), (.017, .31), (0, .31)], (x, y, z), mat('bt' + color, color, rug=.1, grano=0), 14)
        torno([(.0432, .05), (.0432, .13)], (x, y, z), mat('etiq', '#F7F1E4', rug=.7, grano=0), 14)
    return f


FRUTA = {'#C25E3A': (.066, (1, 1, .92)), '#E9A13B': (.062, (1.25, .95, .95)), '#B93A32': (.064, (1, 1, .88)), '#CF4327': (.064, (1, 1, .88)), '#5E8450': (.06, (.9, .9, 1.35)), '#7C9A55': (.095, (1, 1, .85))}


def cajon(x, y, z, a, color, precio=True):
    """caja de tablillas inclinada hacia la calle, colmada, con su precio pinchado"""
    ma = con_juntas('tablilla', '#B07B4A', .095, 'Z', .12, .55, .8)
    for (tx, ty, px, py) in ((a, .025, 0, -.2), (a, .025, 0, .2), (.025, .4, -a / 2, 0), (.025, .4, a / 2, 0)):
        caja((tx, ty, .2 if py < 0 else .27), (x + px, y + py, z), ma, .005)
    caja((a - .03, .38, .1), (x, y, z + .02), mat('fondo_caj', '#5B3E2A', rug=1, grano=0), 0)
    r, e = FRUTA.get(color, (.065, (1, 1, 1)))
    q = Random(f'{x:.2f}{color}')
    n = max(2, int((a - .06) / (2 * r * e[0])))
    for j in range(3 if r < .09 else 2):
        for i in range(n):
            p = (x - a / 2 + .03 + (a - .06) * (i + .5) / n + q.uniform(-.01, .01), y - .12 + j * (.24 / (2 if r < .09 else 1)), z + .17 + j * .035 + q.uniform(0, .02))
            if color == '#7C9A55':       # lechugas
                copa('hoja2', p, r, 120, .07, (1, 1, .85), 1 + (i + j) % 3)
            else:
                c = tono(color, q.choice((.9, 1, 1.12)))
                esfera(r, p, mat('fruta' + c, c, rug=.38, grano=.03), e, 3)
                if color in ('#B93A32', '#CF4327', '#5E8450'):
                    esfera(.017, (p[0], p[1] - .01, p[2] + r * e[2] * .95), verde_hoja('#4F7A3F'), (1.6, 1.6, .7), 1)
    if precio:
        X = x + a * .24
        curva([(X, y - .16, z + .2), (X, y - .18, z + .42)], .006, MADERA())
        caja((.17, .01, .12), (X, y - .19, z + .37), mat('precio', '#F7F1E4', rug=.7, grano=0), .004, rot=(-.15, 0, 0))
        for i, b in enumerate((.09, .12)):
            caja((b, .004, .016), (X, y - .2, z + .4 + i * .04), mat('tinta_c', '#2A2233', rug=.6, grano=0), 0, rot=(-.15, 0, 0))


def pizarra_acera(x, y, titulo, fuente='Bricolage', lineas=4):
    caja((.72, .05, 1.0), (x, y, .18), MADERA(), .02, rot=(-.16, 0, 0))
    caja((.6, .03, .84), (x, y - .05, .26), mat('pizarra', '#20302C', rug=.8), .01, rot=(-.16, 0, 0))
    letras(titulo, (x, y - .1, .97), .14, BLANCO(), fuente, .01, 1, .5)
    for i in range(lineas):
        caja((.42 - (i % 2) * .12, .01, .02), (x, y - .115 + i * -.012, .8 - i * .1), mat('tiza%d' % (i % 2), ['#F3EDE1', '#F2C14B'][i % 2], grano=0), 0)
    curva([(x - .3, y + .2, .17), (x - .3, y + .06, 1.1)], .02, MADERA())
    curva([(x + .3, y + .2, .17), (x + .3, y + .06, 1.1)], .02, MADERA())


def bici(x, y, color='#2E9C98', z=.16, giro=0):
    """de paseo, con cesta: apoyada en la acera, de perfil"""
    antes = set(col.objects)
    m, ne, R = mat('bici' + color, color, rug=.3, grano=0), mat('goma', '#24212A', rug=.85, grano=0), .33
    for px in (-.52, .52):
        aro(px, 0, R, R, .021, ne, 40)
        aro(px, 0, R, R - .03, .008, CROMO(), 40)
        for i in range(9):
            a = i * math.pi / 9
            curva([(px - (R - .03) * math.cos(a), 0, R - (R - .03) * math.sin(a)), (px + (R - .03) * math.cos(a), 0, R + (R - .03) * math.sin(a))], .0035, CROMO())
    pe, si, ma = (-.06, 0, .3), (-.2, 0, .78), (.36, 0, .8)
    for pts, r in (([(-.52, 0, R), pe], .015), ([(-.52, 0, R), si], .013), ([pe, si], .018), ([si, (-.24, 0, .92)], .013), ([pe, (.1, 0, .42), (.38, 0, .72)], .02), ([(.52, 0, R), (.46, 0, .55), (.36, 0, .92)], .018)):
        curva(pts, r, m)
    curva([(.24, -.2, .98), (.33, -.16, 1.02), (.36, 0, .93), (.33, .16, 1.02), (.24, .2, .98)], .012, CROMO())
    P_ = mat('sillin', '#8A5532', rug=.5, grano=.1)
    esfera(.11, (-.27, 0, .95), P_, (1.25, .7, .38), 3)
    disco(pe[0], -.03, pe[2], .085, CROMO(), .012, 24, .003)
    curva([(pe[0] + .09, -.07, pe[2] - .1), (pe[0], -.05, pe[2]), (pe[0] - .09, .07, pe[2] + .1)], .01, CROMO())
    for l in (-1, 1):
        aro_ = [(-.52 + .36 * math.cos(t), 0, R + .36 * math.sin(t)) for t in (.3, .9, 1.57, 2.3, 2.9)] if l < 0 else [(.52 + .36 * math.cos(t), 0, R + .36 * math.sin(t)) for t in (.9, 1.57, 2.3)]
        curva(aro_, .018, m)
    ce = con_juntas('mimbre', '#B98A5C', .035, 'XZ', .25, .7, .85)
    prisma([(-.12, 0), (.12, 0), (.16, .2), (-.16, .2)], .24, (.6, 0, .74), ce, eje='y', bisel=.02)
    copa('hoja2', (.6, 0, .98), .13, 170, .06, (1, .9, .7), 2, nucleo=False)
    for i in range(7):
        esfera(.028, (.6 + .11 * math.cos(i * .9), -.09 + .05 * math.sin(i * 2.1), 1.0 + .05 * math.sin(i * 1.7)), mat('flor' + '#F2C14B', '#F2C14B', rug=.65, grano=0), sub=1)
    cg, sg = math.cos(giro), math.sin(giro)
    for o in col.objects:
        if o not in antes and o.parent is None:
            p = o.location.copy()
            o.location = (x + p.x * cg - p.y * sg, y + p.x * sg + p.y * cg, z + p.z)
            if giro:
                o.rotation_euler.z += giro


def tu_tienda(bx, y):
    """el local del visitante por dentro, abierto: mostrador, quien atiende, estantes llenos y el escaparate puesto"""
    vi = mat('viol_t', '#8A4FD8', rug=.6, grano=.03)
    interior(bx, y, 7.2, 3.1, 3.4, '#EFE6FA', '#B48D66', 100, lamparas=0, cuadros_=1)
    mostrador(bx - 1.3, y + 1.75, 2.1, MADERA())
    persona(bx - 1.15, y + 2.4, '#8A1FF0', alto=1.72, pelo='#5B3A22', oficio='delantal', falda='#F3EDE1', giro=.1)
    surtido(bx - 1.7, y + 3.1, .95, 3.0, 3, .44, ['#E7CFA6', '#8A4FD8', '#DDA08D', '#F3EDE1', '#B99BE8'], 7)
    for px in (-2.4, -.7):
        lampara(bx + px, y + 1.2, 1.98, vi, .17)
    for i, (x, h, c) in enumerate(((-2.75, .34, '#8A4FD8'), (-2.42, .22, '#F2C14B'), (-.72, .26, '#DDA08D'), (-.4, .4, '#F3EDE1'))):       # en el escaparate, regalos y una planta
        caja((.28, .26, h), (bx + x, y + .56, .44), mat('reg' + c, c, rug=.55, grano=0), .012)
        caja((.045, .265, h + .004), (bx + x, y + .56, .44), mat('lazo%d' % (i % 2), ['#F7F4EE', '#8A4FD8'][i % 2], rug=.4, grano=0), .004)
    maceta(bx - 1.55, y + .56, .43, .12)


# ---------------------------------------------------------------- fachadas de noche
def degradado(nombre, abajo, arriba, fuerza=1.0):
    """plano con luz propia que cambia de abajo arriba: una habitación encendida, o el cielo en un cristal a oscuras"""
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    tc, sp, rp, em, s = (nt.nodes.new('ShaderNode' + t) for t in ('TexCoord', 'SeparateXYZ', 'ValToRGB', 'Emission', 'OutputMaterial'))
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], rp.inputs[0]); nt.links.new(rp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], s.inputs[0])
    a, b = rp.color_ramp.elements
    a.position, b.position = .05, .85
    a.color, b.color = lin(abajo), lin(arriba)
    em.inputs[1].default_value = fuerza
    MATS[nombre] = m
    return m
