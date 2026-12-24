# Piezas de la calle con más oficio: personas, árboles, plantas, casas y suelo. Lo carga calle.py (exec) después de sus piezas base y
# sustituye a las sencillas del mismo nombre. Todo sale de formas blandas unidas (cápsulas + remallado) y de hojas sueltas repetidas.
from random import Random

VIVA = ESTADO == 'noche2'        # la hora azul: todo abierto y encendido, suelo húmedo


# ---------------------------------------------------------------- formas blandas
def _bulto(bm, bolas, sub=2):
    """varias bolas [(centro, radio)] y todo lo que hay entre ellas"""
    t = bmesh.new()
    for p, r in bolas:
        for v in bmesh.ops.create_icosphere(t, subdivisions=sub, radius=r)['verts']:
            v.co += Vector(p)
    if len(bolas) > 1:
        r = bmesh.ops.convex_hull(t, input=t.verts)
        bmesh.ops.delete(t, geom=list({v for v in r['geom_interior'] + r['geom_unused'] if isinstance(v, bmesh.types.BMVert)}), context='VERTS')
    me = bpy.data.meshes.new('_')
    t.to_mesh(me)
    t.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def blando(partes, loc, m, k=1.0, giro=0, vox=.02, suave=5, aplana=None, nombre='blando', sub=2):
    """partes: (punto a, punto b, radio a, radio b) o una lista de bolas [(centro, radio)]; se funden en una sola pieza lisa. aplana = (sx, sy, sz) para todo"""
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    for q in partes:
        _bulto(bm, q if isinstance(q, list) else [(q[0], q[2]), (q[1], q[3])], sub)
    s = aplana or (1, 1, 1)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2])) * k
    bm.to_mesh(me)
    bm.free()
    o = pon(me, nombre, loc, m, liso=True, rot=(0, 0, giro))
    r = o.modifiers.new('r', 'REMESH')
    r.mode = 'VOXEL'
    r.voxel_size = vox * k
    r.use_smooth_shade = True
    if suave:
        q = o.modifiers.new('s', 'SMOOTH')
        q.factor, q.iterations = .6, suave
    return o


def tela(color, rug=.82):
    return mat('tela' + color, color, rug=rug, grano=.14, esc_grano=60, varia=.05)


def piel_de(color):
    m = mat('carne' + color, color, rug=.5, grano=0)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for n in ('Subsurface Weight', 'Subsurface'):
        if n in b.inputs:
            b.inputs[n].default_value = .12
            break
    if NOCHE:           # de noche las caras no se hunden: un poco de luz propia, del mismo color
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = .16
    return m


# ---------------------------------------------------------------- telas con dibujo
def _cuentas(nt):
    """para escribir máscaras en un material como si fueran cuentas: M('<', a, b)"""
    OPS = {'+': 'ADD', '-': 'SUBTRACT', '*': 'MULTIPLY', '/': 'DIVIDE', '<': 'LESS_THAN', '>': 'GREATER_THAN', 'abs': 'ABSOLUTE', 'max': 'MAXIMUM', 'min': 'MINIMUM', 'fr': 'FRACT', 'sen': 'SINE'}

    def M(op, a, b=None):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = OPS[op]
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            elif v is not None:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    return M


def tono(color, f):
    """el mismo color, más claro (f > 1) o más oscuro"""
    c = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    c = [v * f if f <= 1 else v + (255 - v) * (f - 1) for v in c]
    return '#%02X%02X%02X' % tuple(int(max(0, min(255, v))) for v in c)


def prenda(color, corte, otro, k):
    """tela con su corte dibujado en el propio material, en metros del cuerpo: así el borde sale limpio de lejos y de cerca"""
    n = f'prenda{color}{corte}{otro}{k:.3f}'
    if n in MATS:
        return MATS[n]
    m = bpy.data.materials.new(n)
    MATS[n] = m
    m.use_nodes = True
    nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = .84
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = .18
    tc, sp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ')
    esc_ = nt.nodes.new('ShaderNodeVectorMath')
    esc_.operation = 'SCALE'
    esc_.inputs['Scale'].default_value = 1 / k
    nt.links.new(tc.outputs['Object'], esc_.inputs[0])
    nt.links.new(esc_.outputs[0], sp.inputs[0])
    M = _cuentas(nt)
    X, Y, Z = sp.outputs
    ax, delante = M('abs', X), M('<', Y, -.02)
    capas = []          # (máscara, color), de abajo arriba
    osc = tono(color, .74)
    if corte == 'abierta':          # chaqueta sin abrochar: la camiseta asoma en uve, con el canto de la solapa más oscuro
        a = M('+', .032, M('*', .34, M('max', 0, M('-', Z, .93))))
        capas += [(M('*', delante, M('<', ax, M('+', a, .017))), osc), (M('*', delante, M('<', ax, a)), otro)]
        capas.insert(0, (M('*', M('*', M('<', M('abs', M('-', Z, .775)), .005), delante), M('<', M('abs', M('-', ax, .098)), .032)), osc))          # bolsillos
    elif corte == 'camisa':
        capas += [(M('*', delante, M('<', M('abs', M('-', ax, .021)), .0035)), osc), (M('*', M('*', delante, M('<', M('abs', M('-', Z, 1.0)), .004)), M('<', M('abs', M('-', X, .075)), .034)), osc)]
    elif corte == 'rayas':
        capas.append((M('*', M('<', M('fr', M('/', Z, .068)), .42), M('<', Z, 1.075)), otro))
    elif corte == 'bicolor':
        capas += [(M('<', Z, .945), otro), (M('<', M('abs', M('-', Z, .945)), .011), '#F7F4EE')]
    elif corte == 'cuadros':
        for e, q in ((X, .085), (Z, .085)):
            capas.append((M('*', M('<', M('fr', M('+', M('/', e, q), 10)), .3), .55), otro))
    elif corte == 'sudadera':
        dentro = M('*', M('*', delante, M('<', ax, .098)), M('<', M('abs', M('-', Z, .81)), .058))
        capas += [(dentro, osc), (M('*', M('*', delante, M('<', ax, .088)), M('<', M('abs', M('-', Z, .81)), .05)), tono(color, .93))]
    elif corte == 'peto':           # peto de trabajo sobre camiseta: otro es el color de la camiseta
        capas += [(M('>', Z, .84), otro), (M('*', M('*', delante, M('<', ax, .1)), M('<', Z, 1.0)), color), (M('*', M('<', M('abs', M('-', ax, .078)), .021), M('>', Z, .84)), color),
                  (M('*', M('*', delante, M('<', ax, .055)), M('*', M('>', Z, .87), M('<', Z, .955))), osc)]
    if corte in ('jersey', 'sudadera', 'rayas', 'bicolor'):       # el elástico de abajo
        capas.append((M('<', Z, .688), osc if corte != 'bicolor' else tono(otro, .74)))
    base = nt.nodes.new('ShaderNodeRGB')
    base.outputs[0].default_value = lin(color)
    sal, alto = base.outputs[0], None
    for mas, c in capas:
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        q = [i for i in mx.inputs if i.type == 'RGBA']
        nt.links.new(mas, mx.inputs[0])
        nt.links.new(sal, q[0])
        q[1].default_value = lin(c)
        sal = next(o for o in mx.outputs if o.type == 'RGBA')
        alto = mas if alto is None else M('+', alto, mas)
    # arrugas suaves y, en el punto, el canalé
    ru = nt.nodes.new('ShaderNodeTexNoise')
    ru.inputs['Scale'].default_value = 11
    ru.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], ru.inputs['Vector'])
    h = M('*', ru.outputs[0], 1.0)
    if corte == 'jersey':
        an = nt.nodes.new('ShaderNodeMath')
        an.operation = 'ARCTAN2'
        nt.links.new(Y, an.inputs[0]); nt.links.new(X, an.inputs[1])
        h = M('+', h, M('*', .22, M('sen', M('*', an.outputs[0], 46))))
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .5
    bp.inputs['Distance'].default_value = .012 * k
    nt.links.new(h if alto is None else M('-', h, M('*', alto, .5)), bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    nt.links.new(sal, b.inputs['Base Color'])
    if NOCHE:
        nt.links.new(sal, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = .05
    return m


def cara_de(color, mofletes, r):
    """piel con las mejillas sonrosadas; mofletes = sus dos centros en la figura"""
    m = piel_de(color).copy()
    nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    tc, M = nt.nodes.new('ShaderNodeTexCoord'), _cuentas(nt)
    t = None
    for c in mofletes:
        d = nt.nodes.new('ShaderNodeVectorMath')
        d.operation = 'DISTANCE'
        d.inputs[1].default_value = c
        nt.links.new(tc.outputs['Object'], d.inputs[0])
        q = M('max', 0, M('-', 1, M('/', d.outputs['Value'], r)))
        t = q if t is None else M('+', t, q)
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    q = [i for i in mx.inputs if i.type == 'RGBA']
    q[0].default_value, q[1].default_value = lin(color), lin(mezcla(color, '#E2574A', .5))
    nt.links.new(M('*', t, .85), mx.inputs[0])
    nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), b.inputs['Base Color'])
    nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), b.inputs['Emission Color'])
    return m


def mezcla(a, b, t):
    q = [[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (a, b)]
    return '#%02X%02X%02X' % tuple(int(u + (v - u) * t) for u, v in zip(*q))


def caida(perfil, L, m, k, giro, ondas=9, amp=.09, fase=0, nombre='caida'):
    """falda, vestido o abrigo: cuelga desde arriba y los pliegues se abren hacia el bajo. perfil = [(radio, z)] de arriba abajo"""
    me, n, vs, fs = bpy.data.meshes.new(nombre), 84, [], []
    for i, (rr, z) in enumerate(perfil):
        t = (i / (len(perfil) - 1)) ** 1.6
        for j in range(n):
            a = 2 * math.pi * j / n
            q = rr * (1 + amp * t * math.cos(ondas * a + fase) + amp * .4 * t * math.cos((ondas - 4) * a + 1.3))
            vs.append((q * math.cos(a) * k, q * math.sin(a) * .84 * k, z * k))
    for i in range(len(perfil) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            fs.append((a, a + n, b + n, b))
    me.from_pydata(vs, [], fs)
    o = pon(me, nombre, L, m, liso=True, rot=(0, 0, giro))
    s = o.modifiers.new('g', 'SOLIDIFY')
    s.thickness = .012 * k
    return o


# ---------------------------------------------------------------- personas
PEINADOS = {'#8C8790': ['mono', 'corto', 'calvo'], '#D9A24A': ['melena', 'largo', 'corto'], '#7A3B1E': ['largo', 'rizado', 'mono'], '#5B3A22': ['corto', 'melena', 'tupe'],
            '#2A1B12': ['corto', 'largo', 'rizado', 'mono', 'coleta'], '#20160F': ['tupe', 'corto', 'barba']}
ACENTOS = ['#F2C14B', '#B93A32', '#F3EDE1', '#2E9C98', '#E8926A']


def persona(x, y, ropa, piel='#E7B48F', pelo='#4A2F22', alto=1.68, z=.16, movil=False, falda=None, peinado=None, pose=None, giro=None, oficio=None, mira=None):
    """una figura de maqueta: ropa con su corte, pelo a mechones, cara y algo en las manos. Cada una sale siempre igual (depende de sus colores).
    pose: quieta · bolsillo · bolsillos · cadera · paso · anda · movil · saluda · habla · cafe · compra · cruzados · sentado (la cadera queda a z + 0,57)
    oficio: delantal · bata · mono (quien trabaja en un local) · dentro (ropa de calle, sin bolso ni abrigo)   mira: hacia dónde gira la cabeza, en radianes"""
    r = Random(ropa + pelo + str(falda) + str(alto))
    k = alto / 1.68
    nino = alto < 1.3
    # todo lo que sale a suertes, antes de nada: así la misma persona andando y quieta lleva lo mismo
    peinado = peinado or r.choice(PEINADOS.get(pelo, ['corto', 'melena', 'tupe']))
    mujer = peinado in ('melena', 'largo', 'mono', 'coleta') or (peinado == 'rizado' and r.random() < .6)
    mayor = pelo == '#8C8790'
    if piel == '#E7B48F':
        piel = r.choice(['#F0C3A0', '#E8B48E', '#F5CEB0'] + (['#DDA57D', '#BD8059', '#9A6747', '#DDA57D'] if pelo in ('#2A1B12', '#20160F', '#5B3A22') else []))
    corte = r.choice(['sudadera', 'rayas', 'bicolor'] if nino else ['jersey', 'abierta', 'vestido', 'rayas', 'falda', 'abrigo'] if mujer else ['abierta', 'jersey', 'camisa', 'sudadera', 'cuadros', 'abierta'])
    otro = r.choice(['#F3EDE1', '#F7F4EE', '#E8D3A8', '#CFDCE3'])
    acento = r.choice([a for a in ACENTOS if a != ropa])
    zap = r.choice([('#2A2028', '#4A3A44'), ('#6B4128', '#3B2417'), ('#F1ECE4', '#FFFFFF'), ('#8E3B32', '#F3EDE1'), ('#33435C', '#F3EDE1')])
    libre = r.choice(['quieta', 'bolsillo', 'cadera', 'bolsillos', 'cafe', 'compra', 'paso'])
    lado = r.choice((-1, 1))
    g0, mira0, extra = r.uniform(-.38, .38), r.uniform(.12, .4) * r.choice((-1, 1)), r.random()
    ancho = r.uniform(.95, 1.09) if not nino else 1
    medias = r.choice([piel, '#3A3142', '#5A4A52'])
    gafas, abajo = r.random() < (.5 if mayor else .13), falda or r.choice(['#3A3550', '#2F3E57', '#5A4A3C'])
    if oficio == 'dentro':       # está en su sitio: nada de gorro, bufanda, bolso ni bolsas (con nan no se cumple ningún sorteo)
        oficio, extra = None, math.nan
        corte, libre = 'jersey' if corte == 'abrigo' else corte, 'cadera' if libre == 'compra' else libre
    if oficio:
        corte = {'delantal': 'camisa' if not mujer else 'rayas', 'bata': 'abierta', 'mono': 'peto'}[oficio]
        libre = r.choice(['quieta', 'cruzados', 'cadera'])
    if nino and libre in ('cafe', 'compra', 'bolsillos'):
        libre = 'quieta'
    pose = pose or ('movil' if movil else libre)
    if pose == 'sentado' and corte in ('vestido', 'falda', 'abrigo'):
        corte = 'jersey'
    if movil and pose not in ('anda', 'paso'):
        pose = 'movil'
    g = g0 if giro is None else giro
    mira = mira0 if mira is None and giro is None else (mira or 0)
    cab = 1.95 if nino else 1.62                     # de muñeco: la cabeza manda y las piernas son cortas; los niños, más
    pierna = .1 if not nino else .13                 # lo que se acortan las piernas: el tronco baja eso
    suelo_z = z
    z = z + (.57 - .67 * k if pose == 'sentado' else -pierna * k)
    L = (x, y, z)
    P = lambda partes, m, **o: blando(partes, L, m, k, g, **o)
    corta = lambda q: q if q[2] < .13 else (q[0], q[1], .13 + (q[2] - .13) * (.55 - pierna) / .55)
    PP = lambda partes, m, **o: P(partes, m, **o) if pose == 'sentado' else blando([[(corta(c_), r_) for c_, r_ in q] if isinstance(q, list) else (corta(q[0]), corta(q[1]), q[2], q[3]) for q in partes], (x, y, suelo_z), m, k, g, **o)
    cg, sg = math.cos(g), math.sin(g)
    W = lambda p: (x + (p[0] * cg - p[1] * sg) * k, y + (p[0] * sg + p[1] * cg) * k, z + p[2] * k)      # de la figura a la calle
    larga = corte in ('vestido', 'abrigo') or oficio == 'bata'
    arriba = prenda('#FFFFFF' if oficio == 'bata' else ropa, 'lisa' if corte in ('vestido', 'falda') else 'abierta' if corte == 'abrigo' else corte, ropa if oficio == 'bata' and ropa != '#FFFFFF' else '#9CC3CF' if oficio == 'bata' else abajo if oficio == 'mono' else otro, k)
    bajo, carne = tela(ropa if oficio == 'mono' else abajo), piel_de(piel)
    # ---- piernas: el peso en una y la otra algo adelantada
    d0 = {'paso': .13, 'anda': .21}.get(pose, 0)     # «anda»: a media zancada, para las que caminan por Inicio
    tel = movil or pose == 'movil'
    corto = nino and extra < .5
    desnuda = corte in ('vestido', 'falda')
    for l in (-1, 1) if pose == 'sentado' else ():
        P([((l * .08, -.02, .67), (l * .1, -.27, .66), .1, .082), ((l * .1, -.27, .66), (l * .1, -.3, .24), .078, .064)], bajo)
        P([[((l * .1, -.29, .16), .05), ((l * .1, -.42, .15), .046)]], mat('zap' + zap[0], zap[0], rug=.5, grano=0), vox=.013)
    for l in (-1, 1) if pose != 'sentado' else ():
        d = d0 * l * lado
        sube = .03 if d > 0 else 0
        fx, fy = l * .086 + (l * .025 if not d0 and l == lado else 0), -d - (.045 if not d0 and l == lado else 0)
        if desnuda or corto:
            PP([((fx, fy, .09 + sube), (l * .078, fy * .4, .36), .05, .058), ((l * .078, fy * .4, .36), (l * .075, 0, .6), .058, .07)], carne if corto else tela(medias) if medias != piel else carne)
        if not desnuda:
            zb = .4 if corto else .115
            PP([((fx, fy, zb + sube), (l * .086, fy * .45, .42), .074 if not corto else .088, .082), ((l * .086, fy * .45, .42), (l * .074, 0, .67), .083, .102)], bajo)
            if not corto:       # el bajo, vuelto
                PP([((fx, fy, .105 + sube), (fx, fy, .13 + sube), .078, .078)], tela(tono(ropa if oficio == 'mono' else abajo, 1.18)), vox=.012, suave=2, aplana=(1, 1, 1))
        PP([[((fx, fy + .03, .07 + sube), .06), ((fx * 1.1, fy - .085, .06 + sube), .06), ((fx, fy + .015, .1 + sube), .05)]], mat('zap' + zap[0], zap[0], rug=.5, grano=0), vox=.013)
        PP([[((fx + a * .046, fy + b, .017 + sube), .017) for a in (-1, 1) for b in (.05, -.085)] + [((fx * 1.1, fy - .125, .017 + sube), .019)]], mat('sue' + zap[1], zap[1], rug=.6, grano=0), vox=.011, suave=1)
        PP([((fx * 1.05 - .024, fy - .034 - .024 * j, .1335 - .0085 * j + sube), (fx * 1.05 + .024, fy - .034 - .024 * j, .1335 - .0085 * j + sube), .0068, .0068) for j in range(3)], mat('cordonz' + zap[0], '#EFE8DC' if zap[0] != '#F1ECE4' else '#A89C94', rug=.8, grano=0), vox=.0042, suave=0)
    # ---- brazos: hombro, codo y muñeca según la pose
    codo, mu, mano_vista = {}, {}, {}
    for l in (-1, 1):
        d = d0 * -l * lado
        q1, m_, ve = (l * .232, -d * .5 + .012, .865), (l * .226, -d * 1.1 - .045, .7), True
        if tel and l == lado:
            q1, m_ = (l * .235, -.045, .865), (l * .115, -.235, .985)
        elif pose == 'saluda' and l == lado:
            q1, m_ = (l * .31, -.03, 1.1), (l * .35, -.06, 1.33)
        elif pose == 'cadera' and l == lado:
            q1, m_, ve = (l * .305, .035, .885), (l * .165, -.075, .775), False
        elif pose == 'bolsillos' or (pose == 'bolsillo' and l == lado):
            q1, m_, ve = (l * .262, .035, .87), (l * .165, -.045, .715), False
        elif pose == 'sentado':
            q1, m_ = (l * .235, -.02, .86), (l * .13, -.24, .8)
        elif pose == 'habla':
            q1, m_ = (l * .245, -.03, .865), (l * .2, -.215, .93 + .06 * l)
        elif pose == 'cafe' and l == lado:
            q1, m_ = (l * .24, -.04, .865), (l * .125, -.215, .955)
        elif pose == 'compra':
            q1, m_ = (l * .245, -.05, .87), (l * .095, -.235, .86 + .035 * l * lado)
        elif pose == 'cruzados':
            q1, m_, ve = (l * .245, -.045, .885), (-l * .055, -.165, .925 + .028 * l * lado), l == lado
        codo[l], mu[l], mano_vista[l] = q1, m_, ve
    # ---- tronco y mangas en una pieza
    cin, hom = (.118, .15) if mujer else (.137, .163)
    tronco = [[((l * .045, 0, .72), cin) for l in (-1, 1)] + [((l * .03, 0, .86), cin * .98) for l in (-1, 1)], [((l * .03, 0, .86), cin * .98) for l in (-1, 1)] + [((l * (hom - .055), -.004, 1.03), .1) for l in (-1, 1)],
              ((-hom + .03, 0, 1.085), (hom - .03, 0, 1.085), .068, .068)]
    if corte in ('vestido', 'falda'):
        tronco[0] = [((l * .03, 0, .8), cin * .95) for l in (-1, 1)]
    for l in (-1, 1):
        tronco += [((l * hom, 0, 1.078), codo[l], .069, .057), (codo[l], mu[l], .057, .047)]
    P(tronco, arriba, aplana=(ancho, .87, 1), vox=.0155, suave=4)
    fuera = lambda p: (p[0] * ancho, p[1] * .87, p[2])       # las muñecas, donde las deja «aplana»
    for l in (-1, 1):
        a, b = Vector(fuera(codo[l])), Vector(fuera(mu[l]))
        dd = (b - a).normalized()
        P([(tuple(b - dd * .004), tuple(b + dd * .02), .052, .051)], prenda(tono('#FFFFFF' if oficio == 'bata' else abajo if oficio == 'mono' else ropa, .78), 'lisa', otro, k), vox=.011, suave=2)
        if mano_vista[l]:
            # la palma mira al cuerpo (o a quien saluda), con sus cuatro dedos algo recogidos y el pulgar
            saluda = pose == 'saluda' and l == lado
            pm, nor = b + dd * .05, Vector((0, -1, 0) if saluda else (-l, -.25, 0))
            nor = (nor - dd * nor.dot(dd)).normalized()
            de_lado = dd.cross(nor) * (-1 if dd.cross(nor).y > 0 or (saluda and dd.cross(nor).x * l > 0) else 1)       # hacia el pulgar
            dedos = [(tuple(b + dd * .02), tuple(pm + dd * .012), .036, .04)]
            for i_, (e_, lar) in enumerate(((.03, .05), (.0105, .058), (-.0095, .054), (-.0285, .043))):
                n0 = pm + dd * .026 + de_lado * e_
                n1 = n0 + dd * lar * .62 + de_lado * e_ * (.42 if saluda else .05) + nor * (0 if saluda else .008)
                dedos += [(tuple(n0), tuple(n1), .0148, .0142), (tuple(n1), tuple(n1 + dd * lar * (.42 if saluda else .22) + nor * (.004 if saluda else .02)), .0142, .0128)]
            dedos += [(tuple(pm + de_lado * .026 - dd * .012), tuple(pm + de_lado * (.062 if saluda else .05) + dd * .024 + nor * .012), .0185, .0148)]
            P(dedos, carne, vox=.0068, suave=2)
        mu[l] = b + dd * .06
    # ---- lo que cae desde la cintura
    if corte == 'vestido':
        caida([(.118, .86), (.128, .8), (.165, .68), (.2, .55), (.228, .44)], L, prenda(ropa, 'lisa', otro, k), k, g, 8, .11)
        torno([(0, .815 * k), (.137 * k, .815 * k), (.137 * k, .85 * k), (0, .85 * k)], L, mat('cinto' + tono(ropa, .6), tono(ropa, .6), rug=.5, grano=0), 32)
    elif corte == 'falda':
        caida([(.125, .8), (.15, .74), (.18, .62), (.21, .48)], L, tela(abajo), k, g, 10, .1)
    elif larga:
        c = '#FFFFFF' if oficio == 'bata' else ropa
        caida([(.15, .8), (.178, .7), (.196, .56), (.212, .42)], L, prenda(c, 'camisa', otro, k), k, g, 5, .05)
    elif not desnuda:
        P([((-.05, 0, .67), (.05, 0, .67), .113, .113)], bajo, aplana=(ancho, .9, 1))
        if oficio != 'mono':        # el bajo de la prenda, vuelto por encima del pantalón
            el = [((.045 + cin * .99) * math.cos(a), cin * .99 * math.sin(a), .668) for a in [2 * math.pi * i / 14 for i in range(14)]]
            P([(q_, el[(i + 1) % 14], .0175, .0175) for i, q_ in enumerate(el)], prenda(tono('#FFFFFF' if oficio == 'bata' else ropa, .84), 'lisa', otro, k), aplana=(ancho, .87, 1), vox=.0105, suave=3)
    # ---- botones, cuello, capucha, delantal
    if corte in ('camisa', 'abrigo') and oficio != 'delantal':
        bo = mat('boton', '#F3EDE1' if corte == 'camisa' else '#3A2A22', rug=.4, grano=0)
        for zz in (.76, .86, .96):
            P([((0, -.153 if zz > .9 else -.146, zz), (0, -.156 if zz > .9 else -.149, zz), .0095, .0095)], bo, vox=.004, suave=0)
    cu = {'camisa': tono(ropa, 1.25), 'cuadros': tono(ropa, .8), 'abierta': tono(ropa, .8), 'abrigo': tono(ropa, .72)}.get(corte, tono(ropa, .8))
    if oficio == 'bata':
        cu = '#FFFFFF'
    if corte in ('camisa', 'cuadros', 'abierta', 'abrigo'):       # solapas del cuello
        P([[((l * .018, -.108, 1.128), .013), ((l * .085, -.062, 1.158), .013), ((l * .062, -.128, 1.075), .011)] for l in (-1, 1)] + [((-.08, -.05, 1.158), (-.05, .062, 1.165), .016, .016), ((.08, -.05, 1.158), (.05, .062, 1.165), .016, .016), ((-.05, .062, 1.165), (.05, .062, 1.165), .016, .016)],
          prenda(cu, 'lisa', otro, k), vox=.0095, suave=1)
    elif corte == 'sudadera':
        P([((-.085, .02, 1.14), (.085, .02, 1.14), .05, .05), ((-.06, .085, 1.12), (.06, .085, 1.12), .062, .062)], prenda(ropa, 'lisa', otro, k), vox=.014)
        for l in (-1, 1):
            curva([W((l * .028, -.13, 1.09)), W((l * .03, -.152, 1.04)), W((l * .032, -.155, .985))], .0055 * k, mat('cordon', '#F3EDE1', grano=0))
    else:
        P([(tuple(Vector((.078 * math.sin(a), -.072 * math.cos(a), 1.135))), tuple(Vector((.078 * math.sin(b), -.072 * math.cos(b), 1.135))), .017, .017) for a, b in [(i * .785, i * .785 + .785) for i in range(8)]], prenda(tono(ropa, .8), 'lisa', otro, k), vox=.011, suave=2)
    if oficio == 'delantal':
        de = tela(abajo if abajo not in (ropa, '#FFFFFF') else '#F3EDE1')
        P([[((l * .075, -.128, 1.0), .012) for l in (-1, 1)] + [((l * .095, -.142, .84), .012) for l in (-1, 1)], [((l * .125, -.108, .82), .014) for l in (-1, 1)] + [((0, -.148, .82), .014)] + [((l * .14, -.12, .5), .014) for l in (-1, 1)] + [((0, -.15, .5), .014)]], de, vox=.0125, suave=2)
        P([((l * .072, -.125, 1.0), (l * .06, -.03, 1.165), .009, .009) for l in (-1, 1)], de, vox=.008, suave=0)
        P([[((l * .05, -.166, .72), .006) for l in (-1, 1)] + [((l * .05, -.168, .64), .006) for l in (-1, 1)]], tela(tono(abajo if abajo not in (ropa, '#FFFFFF') else '#F3EDE1', .78)), vox=.007, suave=0)
    # ---- en las manos
    ma = mu[lado]
    if tel:
        caja((.08 * k, .013 * k, .155 * k), W((ma.x, ma.y - .022, ma.z + .005)), mat('movil', '#1B1626', rug=.2, grano=0), .012 * k, rot=(-.4, 0, g))
        if NOCHE:
            caja((.068 * k, .004 * k, .138 * k), W((ma.x, ma.y - .009, ma.z + .016)), mat('pantalla_m', '#CFE0FF', grano=0, luz=2.2, luzcolor='#CFE0FF'), 0, rot=(-.4, 0, g))
    elif pose == 'cafe':
        q = W((ma.x, ma.y - .03, ma.z - .035))
        torno([(0, 0), (.026 * k, 0), (.034 * k, .1 * k), (0, .1 * k)], q, mat('vaso', '#F7F4EE', rug=.6, grano=0), 18)
        torno([(.029 * k, .028 * k), (.0315 * k, .028 * k), (.0345 * k, .072 * k), (.031 * k, .072 * k)], q, mat('faja', '#9A6238', rug=.8, grano=0), 18)
        torno([(0, .1 * k), (.037 * k, .1 * k), (.034 * k, .118 * k), (0, .118 * k)], q, mat('tapa_v', '#3A2A2E', rug=.4, grano=0), 18)
    elif pose == 'compra':        # la bolsa de papel, con el pan asomando
        q = (0, -.255, .84)
        caja((.21 * k, .13 * k, .24 * k), W((0, q[1], q[2])), mat('papel_b', '#CFA878', rug=.9, grano=.25, esc_grano=20), .012 * k, rot=(0, 0, g))
        P([((.045, q[1], 1.0), (.085, q[1] - .01, 1.2), .026, .024)], mat('pan', '#C8843C', rug=.75, grano=.3), vox=.01, suave=1)
        copa('hoja2', W((-.045, q[1], 1.1)), .062 * k, 130, .035 * k, (1, .8, 1), 2, nucleo=False)
        P([((.0, q[1] - .02, 1.085), (.004, q[1] - .02, 1.09), .036, .036)], mat('fruta_b', '#C8402F', rug=.4, grano=0), vox=.01, suave=0)
    libre_ = [l for l in (-1, 1) if mano_vista[l] and not (l == lado and (tel or pose in ('cafe', 'saluda')))]
    if extra > .55 and libre_ and not nino and not oficio and pose not in ('compra', 'habla', 'cruzados', 'sentado'):      # una bolsa de tienda
        q = mu[libre_[0]]
        c = acento
        caja((.05 * k, .19 * k, .21 * k), W((q.x + libre_[0] * .008, q.y - .01, q.z - .31)), mat('bolsa' + c, c, rug=.7, grano=.04), .006 * k, rot=(0, 0, g))
        curva([W((q.x + libre_[0] * .008, q.y - .06, q.z - .1)), W((q.x, q.y - .01, q.z + .012)), W((q.x + libre_[0] * .008, q.y + .04, q.z - .1))], .005 * k, mat('cordon', '#F3EDE1', grano=0))
    elif extra < .3 and not nino and not oficio and not mayor:       # bandolera
        cb = mat('bolso', '#8A5532', rug=.5, grano=.1)
        curva([W((-lado * .09, .06, 1.15)), W((-lado * .085, -.115, 1.1)), W((lado * .04, -.158, .92)), W((lado * .155, -.1, .75)), W((lado * .15, .03, .74))], .011 * k, cb)
        P([[((lado * .185, a, .7), .022) for a in (-.09, .05)] + [((lado * .185, a, .6), .026) for a in (-.09, .05)]], cb, vox=.012, suave=2)
    if nino:        # mochila
        P([[((l * .06, .15, 1.02), .045) for l in (-1, 1)] + [((l * .065, .16, .8), .055) for l in (-1, 1)]], tela(acento), vox=.016)
        P([((l * .085, -.1, 1.04), (l * .1, -.02, 1.15), .013, .013) for l in (-1, 1)] + [((l * .085, -.1, 1.04), (l * .1, -.06, .84), .013, .013) for l in (-1, 1)], tela(acento), vox=.009, suave=1)
    # ---- la cabeza: un huevo ancho y liso sobre los hombros, y una cara de cuatro rasgos, separados y pequeños
    P([((0, .004, 1.1), (0, -.004, 1.24), .075, .07)], carne)
    H = Vector((0, -.012, 1.405 + (.05 if nino else 0)))
    from mathutils import Matrix
    R = Matrix.Rotation(mira, 3, 'Z') @ Matrix.Rotation(-.05 * lado, 3, 'Y') @ Matrix.Rotation(.1 if tel or pose == 'compra' else 0, 3, 'X')
    S = lambda p: tuple(H + R @ (Vector(p) * cab))
    piel_c = cara_de(piel, [tuple(Vector(S((l * .098, -.12, -.052))) * k) for l in (-1, 1)], .05 * cab * k)
    P([[(S((0, .008, .03)), .163 * cab), (S((0, .004, .0)), .163 * cab)] + [(S((l * .05, -.012, -.05)), .118 * cab) for l in (-1, 1)]], piel_c, vox=.0145, suave=8)
    for l in (-1, 1):
        P([(S((l * .163, .016, -.03)), S((l * .167, .02, .0)), .024 * cab, .027 * cab)], carne, vox=.01, suave=2)
        P([(S((l * .1765, .003, -.024)), S((l * .1785, .006, -.001)), .0105 * cab, .0125 * cab)], mat('oreja_d' + piel, mezcla(tono(piel, .8), '#B5574A', .4), rug=.55, grano=0), vox=.006, suave=1)
    P([(S((0, FRENTE(0, -.03) - .003, -.03)), S((0, FRENTE(0, -.03) - .008, -.033)), .0145 * cab, .0165 * cab)], cara_de(piel, [tuple(Vector(S((0, -.19, -.03))) * k)], .045 * cab * k), vox=.0065, suave=2)
    ojo, brillo = mat('ojo', '#2A1D24', rug=.18, grano=0), mat('brillo', '#FFFFFF', grano=0, luz=.9)
    parpado = mat('parpado', '#33202A', rug=.5, grano=0)
    c_iris = Random(pelo + ropa + 'iris').choice(['#7A4A26', '#8A5A2E', '#5E7F46', '#4A7DA8'] if pelo in ('#D9A24A', '#7A3B1E', '#8C8790') else ['#6B3F22', '#7A4A26', '#5A3A22'])
    iris = mat('iris' + c_iris, c_iris, rug=.15, grano=0, luz=.12, luzcolor=c_iris)
    ceja = mat('pelo2' + pelo, tono(pelo, .82), rug=.8, grano=0)
    en = lambda a, c_, fuera_=0: S((a, FRENTE(a, c_) - fuera_, c_))
    for l in (-1, 1):
        P([(en(l * .06, -.005, -.004), en(l * .06, .018, -.004), .018 * cab, .018 * cab)], ojo, vox=.005, suave=1)
        P([(en(l * .06, -.0035, .0032), en(l * .06, .004, .0036), .0112 * cab, .0125 * cab)], iris, vox=.004, suave=1)
        P([(en(l * .06, .0025, .0098), en(l * .06, .0075, .0098), .0068 * cab, .0068 * cab)], ojo, vox=.003, suave=0)
        P([(en(l * .06 + .0065, .0215, .011), en(l * .06 + .0067, .022, .011), .0056 * cab, .0056 * cab)], brillo, vox=.0026, suave=0)
        P([(en(l * .06 - .0065, -.006, .0125), en(l * .06 - .0066, -.0062, .0125), .0028 * cab, .0028 * cab)], brillo, vox=.0018, suave=0)
        curva([W(en(l * .06 + .0245 * math.cos(q_), .0115 + .0245 * math.sin(q_), .002)) for q_ in [math.radians(18 + 24 * i) for i in range(7)]], .0046 * cab * k * (1.15 if mujer else .8), parpado)
        P([(en(l * .042, .075), en(l * .062, .08), .0052 * cab, .006 * cab), (en(l * .062, .08), en(l * .082, .073), .006 * cab, .0046 * cab)], ceja, vox=.005, suave=1)
        if mujer:       # pestañas
            P([(en(l * .072, .022, .004), en(l * .087, .032, .004), .0046 * cab, .003 * cab)], ojo, vox=.0035, suave=0)
    boca = [en(-.034 + .068 * i / 8, -.07 - .019 * math.sin(math.pi * i / 8), .0035) for i in range(9)]
    if pose in ('saluda', 'habla') or (pose != 'cafe' and Random(ropa + pelo + 'boca').random() < .4):
        sonrisa(en, W, k, piel)
    else:
        P([(a, b, .0062 * cab, .0062 * cab) for a, b in zip(boca, boca[1:])], mat('boca', '#9A3B35', rug=.5, grano=0), vox=.0045, suave=0)
        for l in (-1, 1):       # las comisuras
            P([(en(l * .0355, -.0655, .001), en(l * .0385, -.0605, .001), .0066 * cab, .005 * cab)], mat('comisura' + piel, mezcla(tono(piel, .8), '#9A3B35', .35), rug=.5, grano=0), vox=.004, suave=0)
    con_gorro = .3 < extra < .42 and not oficio and peinado not in ('mono', 'tupe', 'rizado')
    pelos(peinado, S, P, pelo, cab, Random(pelo + ropa), con_gorro)
    # ---- gorro, gafas, bufanda
    if gafas and not nino:
        mo = mat('montura', '#2B2140', rug=.3, grano=0)
        for l in (-1, 1):
            curva([W(en(l * .061 + .04 * math.cos(t), .006 + .037 * math.sin(t), .012)) for t in [math.pi * i / 8 for i in range(16)]], .0062 * k, mo, cerrada=True)
            curva([W(en(l * .101, .012, .012)), W(S((l * .15, -.09, .015))), W(S((l * .176, .0, .012)))], .0055 * k, mo)
        curva([W(en(-.021, .012, .012)), W(en(0, .017, .014)), W(en(.021, .012, .012))], .0055 * k, mo)
    if con_gorro:      # gorro de punto
        gp = prenda(acento, 'jersey', otro, k)
        P([[(S(q), .012 * cab) for q in casco(.176, (0, .012, .035), (0, -.25, 1), .075)]], gp, vox=.014, suave=4)
        P([(S((.172 * math.sin(a), .012 - .172 * math.cos(a), .085 - .043 * math.cos(a))), S((.172 * math.sin(b), .012 - .172 * math.cos(b), .085 - .043 * math.cos(b))), .027 * cab, .027 * cab) for a, b in [(i * .628, i * .628 + .628) for i in range(10)]], prenda(tono(acento, .85), 'lisa', otro, k), vox=.012, suave=3)
        P([(S((0, .03, .235)), S((0, .03, .236)), .036 * cab, .036 * cab)], prenda(otro, 'lisa', acento, k), vox=.01, suave=1)
    elif .42 < extra < .55 and not nino and not oficio:      # bufanda
        bf = prenda(acento, 'rayas' if mujer else 'lisa', tono(acento, 1.4), k)
        P([(tuple(Vector((.108 * math.sin(a), -.1 * math.cos(a), 1.135 + .01 * math.cos(a)))), tuple(Vector((.108 * math.sin(b), -.1 * math.cos(b), 1.135 + .01 * math.cos(b)))), .042, .042) for a, b in [(i * .785, i * .785 + .785) for i in range(8)]], bf, vox=.014, suave=4)
        P([[((lado * .045, -.135, 1.12), .03), ((lado * .06, -.168, .92), .028), ((lado * .095, -.158, .92), .028)]], bf, vox=.012, suave=3)


def FRENTE(a, c):
    """dónde está la piel de la cara a esa altura: los rasgos se apoyan en ella, no flotan"""
    r = 0
    for t in [i / 12 for i in range(13)]:
        for l in (-1, 0, 1):        # del casco a los mofletes, como el casco convexo que los une
            cx, cy, cz, rr = l * .05 * t, .006 - .018 * t, .015 - .065 * t, .163 - .045 * t
            q = rr * rr - (a - cx) ** 2 - (c - cz) ** 2
            if q > 0:
                r = min(r, cy - math.sqrt(q))
    return r + .002


def casco(r, centro, n, d):
    """los puntos de una bola que quedan por encima de un plano (n · p > d): el pelo y los gorros nacen de ahí"""
    n, ps = Vector(n).normalized(), []
    for i in range(420):
        u, a = 1 - 2 * (i + .5) / 420, i * 2.39996
        q = Vector((math.cos(a) * math.sqrt(1 - u * u), math.sin(a) * math.sqrt(1 - u * u), u)) * r + Vector(centro)
        if q.dot(n) > d:
            ps.append(tuple(q))
    return ps


def pelos(tipo, S, P, color, cab, r, gorro=False):
    """el pelo, de pocas formas y grandes: un casco liso que deja la cara libre y, encima, el peinado"""
    m = mechon(color)
    c = lambda a, b, ra, rb: (S(a), S(b), ra * cab, rb * cab)
    B = lambda *q: [(S(p), rr * cab) for p, rr in q]
    cas = lambda alto=.052, cae=.62: [(S(q), .012 * cab) for q in casco(.169, (0, .012, .03), (0, cae, 1), alto)]
    lado = r.choice((-1, 1))
    liso = dict(vox=.0125, suave=7)
    if tipo == 'calvo':
        P([[*B(((l * .14, .05, .03), .036), ((l * .15, .03, -.03), .034), ((l * .09, .125, -.05), .05), ((l * .08, .13, .02), .045))] for l in (-1, 1)] + [B(((-.08, .13, -.05), .05), ((.08, .13, -.05), .05), ((-.08, .13, .02), .045), ((.08, .13, .02), .045))], m, **liso)
        P([c((l * .006, FRENTE(0, -.052) - .004, -.052), (l * .042, FRENTE(.042, -.058) - .002, -.06), .0135, .0095) for l in (-1, 1)], m, vox=.008, suave=2)
        return
    # el flequillo: ondas anchas que salen de la raya
    def onda(x0, x1, z1, g=.05, y1=None):
        return c((x0, -.075, .165), (x1, (FRENTE(min(max(x1, -.13), .13), z1) + .012) if y1 is None else y1, z1), g, g * .62)
    pat = [B(((l * .152, -.03, .07), .03), ((l * .16, -.022, .0), .02), ((l * .15, .02, .05), .034)) for l in (-1, 1)]
    if gorro:           # bajo el gorro solo asoman las patillas y la nuca
        base = [B(((-.08, .11, -.05), .06), ((.08, .11, -.05), .06), ((-.11, .07, .02), .05), ((.11, .07, .02), .05))] + pat
    else:
        base = [cas()]
    if tipo in ('corto', 'barba'):
        P(base + pat + ([] if gorro else [onda(-lado * .07, lado * .01, .105, .05), onda(-lado * .06, lado * .08, .095, .052), onda(-lado * .03, lado * .135, .07, .05, -.085), onda(-lado * .09, -lado * .1, .1, .045), onda(-lado * .1, -lado * .148, .07, .04, -.07)]), m, **liso)
        if tipo == 'barba':
            arco = [(math.sin(a) * .148, -.012 - math.cos(a) * .1, -.05 - .075 * max(0, math.cos(a)) ** .7) for a in [-1.75 + 3.5 * i / 10 for i in range(11)]]
            P([c(a, b, .034, .034) for a, b in zip(arco, arco[1:])] + [B(((-.045, -.1, -.125), .036), ((.045, -.1, -.125), .036), ((0, -.085, -.15), .04))], m, vox=.0115, suave=5)
            P([c((l * .004, FRENTE(0, -.052) - .003, -.053), (l * .044, FRENTE(.044, -.06) - .001, -.063), .0135, .009) for l in (-1, 1)], m, vox=.008, suave=2)
    elif tipo == 'tupe':
        P(base + pat + [B(((-.075, -.09, .15), .05), ((.075, -.09, .15), .05), ((lado * .06, -.105, .2), .05), ((-lado * .05, -.085, .185), .045), ((0, .02, .185), .05)), B(((lado * .06, -.105, .2), .05), ((lado * .115, -.075, .19), .036), ((lado * .1, -.02, .17), .04))], m, **liso)
    elif tipo in ('melena', 'largo'):
        baja, abre = (-.115, .165) if tipo == 'melena' else (-.25, .16)
        q = [B(((l * .13, .02, .09), .06), ((l * abre, .005, -.02), .05), ((l * (abre - .008), -.012, baja), .042), ((l * .1, .09, baja), .05), ((l * .1, .1, .05), .07)) for l in (-1, 1)]
        # por detrás, un volumen redondo que se recoge abajo: con cuatro esquinas parecía una caja
        q.append(B(((-.085, .08, .07), .078), ((.085, .08, .07), .078), ((0, .1, .075), .092), ((0, .135, -.03), .07), ((-.085, .085, baja + .01), .046), ((.085, .085, baja + .01), .046), ((0, .115, baja - .012), .05)))
        if tipo == 'melena':
            flequillo = [B(((x0 * .6, -.06, .16), .05), ((x1 * .6, -.06, .16), .05), ((x0, FRENTE(x0, .1) + .012, .098), .026), ((x1, FRENTE(x1, .1) + .012, .098), .026)) for x0, x1 in ((-.118, -.052), (-.03, .032), (.054, .118))]       # recto
        else:
            flequillo = [B(((-lado * .045, -.07, .17), .044), ((lado * .05, -.09, .15), .042), ((lado * .125, -.095, .075), .034), ((lado * .145, -.05, .06), .034)), B(((-lado * .045, -.07, .17), .044), ((-lado * .11, -.085, .105), .036), ((-lado * .145, -.05, .06), .034))]      # a un lado
        P(base + q + ([] if gorro else flequillo), m, **liso)
    elif tipo == 'coleta':
        P(base + pat + [onda(-lado * .05, lado * .06, .105, .046), onda(-lado * .03, lado * .13, .07, .044, -.09), onda(-lado * .07, -lado * .125, .075, .042, -.09)], m, **liso)
        P([c((0, .165, .1), (lado * .04, .235, .03), .05, .058), c((lado * .04, .235, .03), (lado * .07, .215, -.13), .058, .022)], m, **liso)
        P([c((0, .165, .115), (0, .172, .11), .044, .044)], mat('goma', '#B93A32', rug=.7, grano=0), vox=.012, suave=1)
    elif tipo == 'mono':
        P(base + pat + [onda(-lado * .02, lado * .125, .075, .042, -.095), onda(-lado * .04, lado * .05, .11, .042), onda(-lado * .06, -lado * .125, .078, .042, -.095)], m, **liso)
        P([c((0, .035, .235), (0, .035, .243), .066, .066)], m, vox=.012, suave=4)
        P([c((.052 * math.cos(a), .035 + .052 * math.sin(a), .192), (.052 * math.cos(a + .8), .035 + .052 * math.sin(a + .8), .192), .013, .013) for a in [i * .8 for i in range(8)]], mat('goma', '#B93A32', rug=.7, grano=0), vox=.01, suave=1)
    elif tipo == 'rizado':
        q = Random(color + str(lado))
        rizos = []
        for i, p in enumerate(casco(.166, (0, .015, .045), (0, .55, 1), .085)[::7]):
            rizos.append(c(p, tuple(Vector(p) * 1.05), q.uniform(.05, .062), .046))
        P(base + pat + rizos, m, vox=.0125, suave=3)


def mechon(color):
    """pelo con hebras: la rugosidad va estirada de arriba abajo y las puntas aclaran"""
    n = 'mechon' + color
    if n in MATS:
        return MATS[n]
    m = mat(n, color, rug=.48, grano=0)
    nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    tc, mp, ru, bp, mx = (nt.nodes.new('ShaderNode' + t) for t in ('TexCoord', 'Mapping', 'TexNoise', 'Bump', 'Mix'))
    mp.inputs['Scale'].default_value = (64, 64, 6)
    ru.inputs['Scale'].default_value = 1
    ru.inputs['Detail'].default_value = 3
    bp.inputs['Strength'].default_value = .18
    bp.inputs['Distance'].default_value = .006
    mx.data_type = 'RGBA'
    q = [i for i in mx.inputs if i.type == 'RGBA']
    q[0].default_value, q[1].default_value = lin(tono(color, .86)), lin(tono(color, 1.07))
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], ru.inputs['Vector']); nt.links.new(ru.outputs[0], bp.inputs['Height'])
    nt.links.new(ru.outputs[0], mx.inputs[0]); nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), b.inputs['Base Color']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m


# ---------------------------------------------------------------- hojas de verdad
VERDES = {'hoja': ['#4F7A3F', '#5E8C46', '#3F6A3A', '#7BA054'], 'hoja2': ['#6D9147', '#86A853', '#557A3C', '#A0B962'],
          'boj': ['#3E6B3C', '#4C7C43', '#5B8A4B', '#33593A'], 'buga': ['#4C7C43', '#C2407E', '#D9568F', '#A93472']}


def verde_hoja(c):
    n = 'hj' + c
    if n in MATS:
        return MATS[n]
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(c)
    b.inputs['Roughness'].default_value = .5
    t = nt.nodes.new('ShaderNodeBsdfTranslucent')
    t.inputs[0].default_value = lin(c)
    mx = nt.nodes.new('ShaderNodeMixShader')
    mx.inputs[0].default_value = .35
    s = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
    nt.links.new(b.outputs[0], mx.inputs[1])
    nt.links.new(t.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], s.inputs[0])
    MATS[n] = m
    return m


MATAS = {}


def mata(tipo, n, hoja, dentro=.62, semilla=1):
    """una bola de radio 1 hecha de n hojas dobladas por el nervio; se repite sin gastar memoria"""
    clave = (tipo, n, round(hoja, 3), semilla)
    if clave in MATAS:
        return MATAS[clave]
    q = Random(str(clave))
    me = bpy.data.meshes.new('mata')
    vs, fs, mi = [], [], []
    for _ in range(n):
        a, u = q.uniform(0, 6.283), q.uniform(-1, 1)
        d = Vector((math.cos(a) * math.sqrt(1 - u * u), math.sin(a) * math.sqrt(1 - u * u), u))
        p = d * q.uniform(dentro, 1.0)
        e = (d + Vector((q.uniform(-.8, .8), q.uniform(-.8, .8), q.uniform(-.9, .5)))).normalized()      # hacia dónde apunta la hoja
        w = e.cross(Vector((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-1, 1)))).normalized()
        nn = e.cross(w)
        s = hoja * q.uniform(.7, 1.25)
        i = len(vs)
        vs += [p, p + e * s * .5 + w * s * .3 + nn * s * .09, p + e * s, p + e * s * .5 - w * s * .3 + nn * s * .09]
        fs += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
        j = q.choice((0, 0, 1, 1, 2, 3)) if tipo != 'buga' else q.choice((0, 1, 2, 2, 3))
        mi += [j, j]
    me.from_pydata([tuple(v) for v in vs], [], fs)
    for c in VERDES[tipo]:
        me.materials.append(verde_hoja(c))
    me.polygons.foreach_set('material_index', mi)
    MATAS[clave] = me
    return me


def copa(tipo, loc, r, n=1500, hoja=.13, esc3=(1, 1, 1), semilla=1, nucleo=True):
    o = bpy.data.objects.new('copa', mata(tipo, n, hoja / r, semilla=semilla))
    col.objects.link(o)
    o.location = loc
    o.scale = [r * e for e in esc3]
    q = Random(str(loc))
    o.rotation_euler = (q.uniform(-.4, .4), q.uniform(-.4, .4), q.uniform(0, 6.28))
    if nucleo:
        esfera(r * .66, loc, mat('sombra_hoja', '#22381F', rug=1, grano=0), esc3, 2)
    return o


def arbol(x, y, alto=3.6, r=1.15, m=HOJA):
    tipo = 'hoja2' if m is HOJA2 else 'hoja'
    q = Random(f'{x:.2f}{alto}')
    corteza = mat('corteza', '#6F5138', rug=.95, grano=.8, esc_grano=22, varia=.2)
    zc = .12 + alto - r * .35                      # centro de la copa
    tr = [((0, 0, 0), .115), ((q.uniform(-.03, .03), 0, alto * .3), .085), ((q.uniform(-.06, .06), 0, alto * .55), .07), ((0, 0, alto - r * .9), .06)]
    partes = [(a, b, ra, rb) for (a, ra), (b, rb) in zip(tr, tr[1:])]
    for i in range(4):
        a = i * 1.57 + q.uniform(-.4, .4)
        partes.append(((0, 0, alto - r * (1.25 - .12 * i)), (math.cos(a) * r * .55, math.sin(a) * r * .4, alto - r * .5 + q.uniform(0, .3)), .045, .022))
    blando(partes, (x, y, .12), corteza, vox=.022, suave=3)
    for i, (dx, dy, dz, k) in enumerate(((0, 0, .06, .84), (.56, -.12, -.2, .6), (-.58, .02, -.16, .62), (.2, -.4, .3, .56), (-.26, -.22, .5, .52), (.34, .1, .56, .5), (-.12, -.5, -.3, .52))):
        copa(tipo, (x + dx * r, y + dy * r, zc + dz * r), r * k, 1700 if k > .7 else 1100, .125, (1, .95, .86), 1 + i % 3)
    for (tx, ty, px, py) in ((1.0, .08, 0, -.46), (1.0, .08, 0, .46), (.08, 1.0, -.46, 0), (.08, 1.0, .46, 0)):
        caja((tx, ty, .05), (x + px, y + py, .14), PIEDRA2(), .01)
    caja((.86, .86, .02), (x, y, .15), mat('tierra', '#4B3A2E', rug=1, grano=.6, esc_grano=30), 0)
    for i in range(11):         # la rejilla de fundición del alcorque, en dos mitades alrededor del tronco
        X = -.4 + i * .08
        for l in (-1, 1):
            a = max(.0, .2 ** 2 - X * X) ** .5
            caja((.034, .43 - a, .022), (x + X, y + l * (a + .43) / 2, .168), HIERRO(), .004)
    torno([(.185, 0), (.225, 0), (.225, .026), (.185, .026), (.185, 0)], (x, y, .168), HIERRO(), 28)
    caja((.86, .03, .026), (x, y - .415, .168), HIERRO(), .004)
    caja((.86, .03, .026), (x, y + .415, .168), HIERRO(), .004)


def maceta(x, y, z, r=.16, planta=HOJA, flor=None):
    torno([(0, 0), (r * .72, 0), (r, r * 1.5), (r * 1.08, r * 1.5), (r * 1.08, r * 1.75), (r * .9, r * 1.75), (r * .85, r * 1.5), (0, r * 1.5)], (x, y, z), TEJA(), 24)
    copa('boj', (x, y, z + r * 2.5), r * 1.45, 420, max(.05, r * .42), (1, 1, .95), 1)
    if flor:
        q = Random(f'{x:.2f}{z:.2f}')
        for i in range(12):
            a, b = q.uniform(0, 6.28), q.uniform(-.2, 1.3)
            d = r * 1.5
            esfera(r * .2, (x + d * math.cos(a) * math.cos(b), y + d * math.sin(a) * math.cos(b) - .02, z + r * 2.5 + d * math.sin(b)), flor, sub=2)


def jardinera(x, y, z, w, tipo='boj', flor='#E0486B'):
    """la que cuelga bajo una ventana o en la barandilla"""
    caja((w, .2, .17), (x, y, z), mat('barro', '#B5573A', rug=.85, grano=.2), .02)
    q = Random(f'{x:.2f}{z:.2f}')
    n = max(3, int(w / .24))
    for i in range(n):
        copa(tipo, (x - w / 2 + w * (i + .5) / n, y - .03, z + .23 + q.uniform(-.02, .04)), .15, 260, .07, (1.05, .9, .85), 1 + i % 3, nucleo=False)
    if flor:
        f = mat('flor' + flor, flor, rug=.65, grano=0)
        for i in range(int(w / .07)):
            esfera(.028, (x + q.uniform(-w / 2, w / 2), y - .12 + q.uniform(-.05, .04), z + q.uniform(.16, .4)), f, sub=1)


# ---------------------------------------------------------------- arquitectura con más oficio
def cuarto(x, z, w, h, y=.55, encendida=None):
    """tras el cristal: una habitación con su lámpara, un cuadro o una planta; apagada, penumbra"""
    global VENTANAS_ENC
    if encendida is None:
        encendida = random.random() < .62
    if (NOCHE and LUCES and encendida) or (ESTADO == 'tarde' and encendida):
        c = random.choice(['#FFB053', '#FFA445', '#FFBE6E'])
        caja((w + .3, .04, h + .3), (x, y, z - .15), degradado('pared_luz' + c, mezcla(c, '#000000', .42), c, 1.2 if ESTADO == 'tarde' else 1.5), 0)
        som = mat('silueta', '#5A3A22', rug=.9, grano=0)
        c = random.random()
        if c < .4:         # lámpara colgada
            torno([(.02, .24), (.16, 0), (.17, 0), (.04, .26), (.012, .27), (.012, .7), (0, .7)], (x + w * .12, y - .12, z + h * .56), som, 20)
        elif c < .75:      # cuadros
            for i, (a, b) in enumerate(((.24, .3), (.18, .22))):
                caja((a, .02, b), (x - w * .16 + i * .32, y - .03, z + h * .46 + i * .05), som, .004)
        else:
            copa('boj', (x + w * .2, y - .1, z + .28), .2, 200, .1, (1, .6, 1.2), nucleo=False)
    else:
        caja((w + .3, .04, h + .3), (x, y, z - .15), mat('cuarto_osc', '#37414F', grano=0) if not NOCHE else degradado('cuarto_n', '#1C1D38', '#3A3E68', .42), 0)


def farolillo(x, y, z, w=22):
    """el de pared, junto a una puerta"""
    caja((.09, .03, .2), (x, y - .015, z + .1), HIERRO(), .01)
    curva([(x, y - .02, z + .24), (x, y - .12, z + .34), (x, y - .2, z + .26)], .012, HIERRO())
    en_ = mat('farol_on', '#FFE2B0', grano=0, luz=9, luzcolor='#FFCB82') if LUCES else mat('farol_off', '#E9E3D4', rug=.2, grano=0)
    torno([(0, 0), (.05, 0), (.075, .17), (0, .17)], (x, y - .2, z), en_, 6)
    torno([(0, .17), (.1, .17), (.03, .25), (0, .27)], (x, y - .2, z), HIERRO(), 6)
    torno([(0, -.03), (.06, -.015), (.05, 0), (0, 0)], (x, y - .2, z), HIERRO(), 6)
    if LUCES:
        luz_punto((x, y - .3, z + .06), w, '#FFC274', .07)


def bajante(x, y, z0, z1):
    zn = mat('zinc', '#8E8A92', rug=.4, metal=.6, grano=0)
    curva([(x, y - .07, z0), (x, y - .07, z1)], .045, zn)
    for z in (z0 + .5, (z0 + z1) / 2, z1 - .5):
        caja((.13, .1, .04), (x, y - .06, z), zn, .008)


def sillares(bx, y, w, h, m, vanos=(), a=.62):
    """zócalo de piedra, bloque a bloque; vanos = [(x, ancho)] donde hay puerta"""
    q = Random(round(bx * 10) + 5)
    ms = [mat('sillar%d' % i, c, varia=.12) for i, c in enumerate(['#CDBFA9', '#C2B49D', '#D6CAB6'])] if m is None else [m]
    f = max(1, round(h / .32))
    for j in range(f):
        x = -w / 2 + (0 if j % 2 else -a / 2)
        while x < w / 2 - .02:
            x0, x1 = max(x, -w / 2), min(x + a, w / 2)
            trozos = [(x0, x1)]
            for vx, va in vanos:
                trozos = [t for s0, s1 in trozos for t in ((s0, min(s1, vx - va / 2)), (max(s0, vx + va / 2), s1)) if t[1] - t[0] > .04]
            for s0, s1 in trozos:
                caja((s1 - s0 - .012, .1 + q.uniform(0, .015), h / f - .012), (bx + (s0 + s1) / 2, y - .03, h / f * j), q.choice(ms), .014)
            x += a


CRUCE = .008      # donde se cruzan dos listones igual de gruesos sus caras coinciden y Cycles las pinta de negro: los de través van un pelo más gruesos


def ventana(bx, y, x, z, w, h, marco, tipo='sencilla', alfeizar=None, contra=None, encendida=None):
    """bx = centro del edificio; y = cara de la fachada"""
    g = .065
    X = bx + x
    for (tx, tz, px, pz) in [(w, g, 0, 0), (w, g, 0, h - g), (g, h, -w / 2 + g / 2, 0), (g, h, w / 2 - g / 2, 0), (g * .8, h, 0, 0)]:
        caja((tx, .08 + CRUCE * (tx > tz), tz), (X + px, y + .16, z + pz), marco, .01)
    for l in (-1, 1):       # las hojas, con su cuarterón
        cx = X + l * w / 4
        for zz in ((h * .36, h * .68) if h > 1.3 else (h * .5,)):
            caja((w / 2 - g, .045, g * .6), (cx, y + .165, z + zz), marco, .006)
    caja((w, .015, h), (X, y + .175, z), cristal(), 0)
    cuarto(X, z, w, h, y=y + .6, encendida=encendida)
    for l in (-1, 1):
        pon(cortina(0, 0, w, h, l), 'cortina', (X, y, z), mat('visillo', '#F2EBDD', rug=.95, grano=0), liso=True)
    if tipo != 'lisa':      # recercado
        rc = mat('recercado', '#EFE6D6', rug=.8, grano=.12)
        for l in (-1, 1):
            caja((.1, .07, h + .1), (X + l * (w / 2 + .05), y - .02, z), rc, .012)
        caja((w + .3, .09, .13), (X, y - .025, z + h), rc, .014)
    if alfeizar:
        caja((w + .3, .22, .075), (X, y - .06, z - .075), alfeizar, .018)
    if contra:
        for l in (-1, 1):
            cx = X + l * (w / 2 + w * .26)
            for (tx, tz, px, pz) in ((w * .46, .07, 0, 0), (w * .46, .07, 0, h - .07), (.06, h, -w * .2, 0), (.06, h, w * .2, 0), (w * .46, .06, 0, h * .5)):
                caja((tx, .055 + CRUCE * (tx > tz), tz), (cx + px, y - .045, z + pz), contra, .008)
            n = int((h - .2) / .085)
            for i in range(n):
                caja((w * .36, .035, .06), (cx, y - .035, z + .08 + (h - .22) * i / n), contra, .005, rot=(.55, 0, 0))


def balcon(bx, y, x, z, w, m_losa, prof=.62):
    X = bx + x
    caja((w, prof, .1), (X, y - prof / 2, z - .1), m_losa, .025)
    caja((w - .14, prof - .08, .06), (X, y - prof / 2 + .03, z - .16), m_losa, .02)
    for l in (-1, 1):       # ménsulas
        prisma([(0, 0), (0, -.34), (-.1, -.3), (-prof * .8, -.04), (-prof * .8, 0)], .09, (X + l * (w / 2 - .24), y, z - .16), m_losa, bisel=.014)
    r, alto = .011, .92
    fh = y - prof + .05
    for zz, gg in ((.08, .025), (alto - .16, .02), (alto, .04)):
        caja((w - .06, gg, gg), (X, fh, z + zz), HIERRO(), .006)
        for l in (-1, 1):
            caja((gg, prof - .06, gg), (X + l * (w / 2 - .05), y - prof / 2, z + zz), HIERRO(), .006)
    n = int((w - .06) / .13)
    me = None
    for i in range(n + 1):
        px = X - (w - .1) / 2 + (w - .1) * i / n
        if me is None:
            o = torno([(0, 0), (r, 0), (r, .3), (.026, .38), (r, .46), (r, alto), (0, alto)], (px, fh, z), HIERRO(), 8)
            me = o.data
        else:
            pon(me, 'barrote', (px, fh, z), liso=True)
        if i < n:           # aros entre barrote y barrote
            aro_ = torno([(.043, -.007), (.055, -.007), (.055, .007), (.043, .007), (.043, -.007)], (px + (w - .1) / n / 2, fh, z + alto - .08), HIERRO(), 14, rot=(math.pi / 2, 0, 0))
    for l in (-1, 1):
        esfera(.035, (X + l * (w / 2 - .05), fh, z + alto + .05), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), sub=2)


def chimenea(x, y, z, m):
    caja((.62, .5, 1.05), (x, y, z), m, .02)
    caja((.76, .64, .1), (x, y, z + 1.05), PIEDRA(), .02)
    for l in (-1, 1):
        caja((.08, .4, .16), (x + l * .22, y, z + 1.15), m, .01)
    caja((.7, .58, .07), (x, y, z + 1.31), TEJA(), .02)


def antena(x, y, z):
    h = mat('tubo_a', '#A9A5AE', rug=.4, metal=.7, grano=0)
    curva([(x, y, z), (x, y, z + 1.5)], .016, h)
    curva([(x - .5, y, z + 1.4), (x + .5, y, z + 1.4)], .011, h)
    for i in range(6):
        a = .3 - .025 * i
        curva([(x - .45 + i * .18, y, z + 1.4 - a), (x - .45 + i * .18, y, z + 1.4 + a)], .008, h)


def porton(bx, y, x, w, h, m, luz=True):
    """puerta de casa: jambas de piedra, montante de cristal, cuarterones, aldaba y escalón"""
    X = bx + x
    pi = mat('jamba', '#D9CDB8', rug=.85, grano=.2)
    for l in (-1, 1):
        for i in range(6):
            a = .24 if i % 2 else .17
            caja((a, .13, (h + .1) / 6 - .012), (X + l * (w / 2 + a / 2 - .01), y - .035, (h + .1) / 6 * i), pi, .014)
    prisma([(-w / 2 - .26, 0), (w / 2 + .26, 0), (w / 2 + .3, .3), (-w / 2 - .3, .3)], .15, (X, y - .04, h + .1), pi, eje='y', bisel=.014)
    prisma([(-.11, -.05), (.11, -.05), (.15, .36), (-.15, .36)], .2, (X, y - .05, h + .1), pi, eje='y', bisel=.016)
    hm = h - .5
    for (tx, tz, px, pz) in [(w, .09, 0, hm), (w, .09, 0, h), (.09, h, -w / 2 + .045, .1), (.09, h, w / 2 - .045, .1), (.05, .42, 0, hm + .06)]:
        caja((tx, .09 + CRUCE * (tx > tz), tz), (X + px, y + .15, pz), m, .01)
    enc = mat('montante', '#FFD39A', grano=0, luz=2.6, luzcolor='#FFC476') if LUCES and luz else mat('cuarto_osc', '#37414F')
    caja((w - .16, .02, .42), (X, y + .2, hm + .08), enc, 0)
    for l in (-1, 1):
        cx = X + l * (w / 4 - .02)
        caja((w / 2 - .07, .07, hm - .1), (cx, y + .17, .1), m, .012)
        for zz, hh in ((.24, .62), (.98, .78), (1.86, max(.2, hm - 2.0))):
            if zz + hh < hm:
                caja((w / 2 - .26, .03, hh), (cx, y + .125, zz), m, .025)
                caja((w / 2 - .36, .03, hh - .1), (cx, y + .105, zz + .05), m, .02)
    lat = mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    esfera(.035, (X + .1, y + .07, 1.05), lat, sub=3)
    torno([(.05, -.012), (.068, -.012), (.068, .012), (.05, .012), (.05, -.012)], (X - .14, y + .07, 1.5), lat, 20, rot=(math.pi / 2, 0, 0))
    caja((w + .5, .5, .09), (X, y - .2, ACERA), PIEDRA(), .02)


def casa(bx, w, h, m, cols=2, pta=0, remate='tejado', tipo='balcon', carp=None, contra=None, zoc=None):
    carp = carp or MADERA()
    q = Random(round(w * 100) + round(h * 100) + cols)
    xs = [-w / 2 + w * (i + .5) / cols for i in range(cols)]
    filas = [4.0] + ([6.35] if h > 7.8 else [])
    vs = [(x, z, 1.05, (1.7 if h < 7.8 else 1.45) if z < 5 else 1.25) for z in filas for x in xs]
    bajos = [x for i, x in enumerate(xs) if i != pta]
    muro(w, h, [(xs[pta], .1, 1.3, 2.6)] + [(x, 1.0, 1.15, 1.5) for x in bajos] + vs, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    sillares(bx, F, w, .72, zoc, [(xs[pta], 1.78)])
    for l in (-1, 1):       # esquinas de sillar
        for j in range(int((h - .9) / .36)):
            a = .42 if j % 2 else .28
            caja((a, .05, .345), (bx + l * (w / 2 - a / 2), F - .012, .74 + j * .36), mat('esquina', '#E3D8C5', rug=.85, grano=.18), .012)
    porton(bx, F, xs[pta], 1.3, 2.6, carp)
    farolillo(bx + xs[pta] + (1.12 if xs[pta] < 0 else -1.12), F, 2.25)
    for x in bajos:
        ventana(bx, F, x, 1.0, 1.15, 1.5, BLANCO(), alfeizar=PIEDRA())
        for i in range(8):
            curva([(bx + x - .54 + i * .154, F - .13, .96), (bx + x - .54 + i * .154, F - .13, 2.54)], .011, HIERRO())
        for z in (1.12, 1.78, 2.42):
            caja((1.2, .026, .026), (bx + x, F - .13, z), HIERRO(), .004)
    for i, (x, z, a, b) in enumerate(vs):
        bal = tipo == 'balcon' and z < 5
        ventana(bx, F, x, z, a, b, BLANCO(), alfeizar=None if bal else PIEDRA(), contra=contra)
        if bal:
            balcon(bx, F, x, z, 1.75, PIEDRA())
            jardinera(bx + x + (.3 if i % 2 else -.3), F - .72, z + .5, .95, flor=q.choice(['#E0486B', '#F2C14B', '#F7F4EE', '#E8772E']))
        elif q.random() < .6:
            jardinera(bx + x, F - .16, z - .0, a - .12, flor=q.choice(['#E0486B', '#F2C14B', '#D9568F']))
    cornisa(bx, F, 3.46, w, mat('recercado', '#EFE6D6', rug=.8, grano=.12), .18, .13)
    bajante(bx + (w / 2 - .16) * (1 if pta == 0 else -1), F, .2, h - .1)
    if remate == 'tejado':
        tejado(bx, F, h + .1, w + .08, 5)
        curva([(bx - w / 2, F - .5, h + .02), (bx + w / 2, F - .5, h + .02)], .06, mat('zinc', '#8E8A92', rug=.4, metal=.6, grano=0))
        chimenea(bx + w * .27 * (1 if pta else -1), F + 1.9, h + .5, m)
    else:
        cornisa(bx, F, h - .12, w + .04, PIEDRA(), .34, .3)
        n = int(w / .3)
        for i in range(n):  # dentículos
            caja((.13, .1, .11), (bx - w / 2 + w * (i + .5) / n, F - .06, h - .24), PIEDRA(), .01)
        caja((w - .3, .28, .5), (bx, F + .25, h), m, .02)
        caja((w - .2, .36, .09), (bx, F + .25, h + .5), PIEDRA(), .02)
        antena(bx + w * .22, F + 1.2, h + .3)


# ---------------------------------------------------------------- el robot de la web, el mismo modelo que en la tarjeta
def robot(x, y, z=.16, k=1.0, giro=0):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'robot.glb'))
    nuevos = [o for o in bpy.data.objects if o not in antes]
    for o in nuevos:
        if o.animation_data:
            o.animation_data_clear()
    bpy.context.view_layer.update()
    raiz = next(o for o in nuevos if o.name.split('.')[0] == 'Robot')
    por = {o.name.split('.')[0]: o for o in nuevos}
    fuera = [o for n in ('Bocadillo', 'Propulsor') for o in [por[n], *por[n].children_recursive]]
    # el brazo derecho saluda; el otro, caído
    por['HombroD'].rotation_mode = 'QUATERNION'
    from mathutils import Matrix, Quaternion
    por['HombroD'].rotation_quaternion = Quaternion((0, 1, 0), -2.45) @ Quaternion((1, 0, 0), .25)
    bpy.context.view_layer.update()
    mallas = [o for o in [raiz, *raiz.children_recursive] if o.type == 'MESH' and o not in fuera]
    mundo = {o: o.matrix_world.copy() for o in mallas}
    brazo = {o for o in por['HombroD'].children_recursive}
    for o in mallas:
        o.parent = None
        o.matrix_world = mundo[o]
    for o in nuevos:
        if o not in mundo:
            bpy.data.objects.remove(o)
    pts = [mundo[o] @ Vector(v) for o in mallas if o not in brazo for v in o.bound_box]
    lo, hi = [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Scale(1.46 * k / (hi[2] - lo[2]), 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in mallas:
        o.matrix_world = M @ mundo[o]
        if o.name not in col.objects:
            col.objects.link(o)
    GRUPOS.setdefault('saludo', []).extend(o for o in mallas if o in brazo)


# ---------------------------------------------------------------- el suelo
def suelo():
    """losas de piedra una a una, bordillo, rigola, asfalto (húmedo en la hora azul), paso de peatones, sumidero y tapa de registro"""
    q = Random(11)
    caja((90, 3.6, ACERA - .02), (0, F - 1.8 + .3, 0), mat('llaga', '#7D7265', rug=.95, grano=.3), .0, 'acera')
    tonos = [mat('losa%d' % i, c, rug=.46 if VIVA else .85, grano=.3, varia=.12, esc_grano=14) for i, c in enumerate(['#CFC3B0', '#C4B7A3', '#D8CDBB', '#BDB09C', '#C9BCAD', '#B8AC9B'])]
    base = {}
    for j in range(5):
        for i in range(-60, 61):
            m = q.choice(tonos)
            if m.name not in base:
                o = caja((.735, .665, .03), (0, 0, 0), m, .012, 'losa')
                base[m.name] = o.data
                bpy.data.objects.remove(o)
            o = bpy.data.objects.new('losa', base[m.name])
            col.objects.link(o)
            o.location = (i * .75 + (.375 if j % 2 else 0), F + .02 - .34 - j * .68, ACERA - .03 + q.uniform(-.003, .003))
            o.rotation_euler = (q.uniform(-.004, .004), q.uniform(-.004, .004), 0)
            b = o.modifiers.new('b', 'BEVEL'); b.width = .01; b.segments = 2
    bord = [mat('bord%d' % i, c, rug=.8, grano=.35, varia=.1, esc_grano=20) for i, c in enumerate(('#B9AE9E', '#AFA494', '#C2B7A6'))]
    for i in range(-46, 47):
        caja((.97, .3, ACERA + .015), (i * .985, F - 3.42, 0), q.choice(bord), .035)
    # la rigola: una hilera de adoquín por donde corre el agua, y su sumidero
    rig = [mat('rig%d' % i, c, rug=.5 if VIVA else .8, grano=.3, esc_grano=24) for i, c in enumerate(('#6E6872', '#625C68', '#79727C'))]
    for i in range(-150, 151):
        caja((.285, .24, .03), (i * .3, F - 3.7, -.01), q.choice(rig), .012)
    asf = mat('asfalto', '#4C4858', rug=.95, grano=.5, esc_grano=60, varia=.1)
    if VIVA and not asf.get('mojado'):       # húmedo: los escaparates se reflejan en vertical; el agua, repartida a manchas muy suaves, sin charcos
        asf['mojado'] = 1
        nt, b = asf.node_tree, _principal(asf)
        P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
        nt.links.new(_rampa(nt, _ruido(nt, P, .22, 4, (1, 2.2, 1)), .36, .66, .27, .46, True), b.inputs['Roughness'])
        next(n for n in nt.nodes if n.type == 'BUMP').inputs['Strength'].default_value = .07
    caja((90, 14, .1), (0, F - 10.5, -.1), asf, 0, 'asfalto')
    pi = mat('pintura', '#E6E0D5', rug=.6, grano=.3)
    if not pi.get('gastada'):         # la pintura, comida por las ruedas: asoma el asfalto en motas
        pi['gastada'] = 1
        nt, b = pi.node_tree, _principal(pi)
        P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        e = [i for i in mx.inputs if i.type == 'RGBA']
        nt.links.new(b.inputs['Base Color'].links[0].from_socket, e[0])
        e[1].default_value = lin('#5B5666')
        nt.links.new(_rampa(nt, _ruido(nt, P, 7, 9, rug=.72), .56, .66, 0, .85), mx.inputs[0])
        nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), b.inputs['Base Color'])
    for i in range(-3, 4) if not OFICIO and SITIO not in ('solar',) else ():
        caja((.5, 3.6, .012), (i * .98, F - 6.6, 0), pi, .002)
    caja((90, .1, .012), (0, F - 3.9, 0), pi, 0)
    hi, os_ = mat('fundicion', '#4A4650', rug=.5, metal=.6, grano=.12, esc_grano=40), mat('hueco_n', '#0B0A12', rug=.9, grano=0)
    X, Y = 5.6, F - 5.6         # la tapa de registro, con su dibujo
    torno([(0, 0), (.4, 0), (.4, .01), (.375, .014), (.37, .004), (.36, .004), (.355, .014), (0, .014)], (X, Y, 0), hi, 48)
    for r_ in (.29, .2, .11):
        torno([(r_ - .012, .012), (r_ - .008, .02), (r_ + .008, .02), (r_ + .012, .012)], (X, Y, 0), hi, 40)
    for i in range(16):
        a = 2 * math.pi * i / 16
        caja((.05, .022, .02), (X + math.cos(a) * .245, Y + math.sin(a) * .245, 0), hi, .004, rot=(0, 0, a))
    for x in (-7.4, 7.9):       # sumideros, pegados al bordillo
        caja((.72, .3, .018), (x, F - 3.72, 0), hi, .006)
        for i in range(9):
            caja((.035, .22, .004), (x - .28 + i * .07, F - 3.72, .017), os_, 0)
