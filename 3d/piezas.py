# Piezas de la calle con más oficio: personas, árboles, plantas, casas y suelo. Lo carga calle.py (exec) después de sus piezas base y
# sustituye a las sencillas del mismo nombre. Todo sale de formas blandas unidas (cápsulas + remallado) y de hojas sueltas repetidas.
from random import Random

VIVA = ESTADO == 'noche2'        # la hora azul: todo abierto y encendido, suelo húmedo


# ---------------------------------------------------------------- formas blandas
def _capsula(bm, a, b, ra, rb, sub=2):
    """dos bolas y lo que hay entre ellas"""
    t = bmesh.new()
    for p, r in ((a, ra), (b, rb)):
        for v in bmesh.ops.create_icosphere(t, subdivisions=sub, radius=r)['verts']:
            v.co += Vector(p)
    if a != b:
        r = bmesh.ops.convex_hull(t, input=t.verts)
        bmesh.ops.delete(t, geom=list({v for v in r['geom_interior'] + r['geom_unused'] if isinstance(v, bmesh.types.BMVert)}), context='VERTS')
    me = bpy.data.meshes.new('_')
    t.to_mesh(me)
    t.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def blando(partes, loc, m, k=1.0, giro=0, vox=.02, suave=5, aplana=None, nombre='blando'):
    """partes: [(punto a, punto b, radio a, radio b)]; se funden en una sola pieza lisa. aplana = (sx, sy, sz) para todo"""
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    for a, b, ra, rb in partes:
        _capsula(bm, a, b, ra, rb)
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
    return m


# ---------------------------------------------------------------- personas
PEINADOS = {'#8C8790': ['mono', 'corto', 'calvo'], '#D9A24A': ['melena', 'largo', 'corto'], '#7A3B1E': ['largo', 'rizado', 'mono'], '#5B3A22': ['corto', 'melena', 'tupe'],
            '#2A1B12': ['corto', 'largo', 'rizado', 'mono'], '#20160F': ['tupe', 'corto', 'barba']}


def persona(x, y, ropa, piel='#E7B48F', pelo='#4A2F22', alto=1.68, z=.16, movil=False, falda=None, peinado=None, pose=None, giro=None):
    """una figura de maqueta: brazos, piernas, ropa con cuerpo, pelo y cara. Cada una sale siempre igual (depende de sus colores)"""
    r = Random(ropa + pelo + str(falda) + str(alto))
    k = alto / 1.68
    nino = alto < 1.3
    cab = 1.34 if nino else 1.17                     # cabeza algo grande, como en una maqueta; los niños, más
    abajo = falda or '#3A3550'
    peinado = peinado or r.choice(PEINADOS.get(pelo, ['corto', 'melena', 'tupe']))
    mujer = peinado in ('melena', 'largo', 'mono') or (peinado == 'rizado' and r.random() < .6)
    vestido = mujer and not nino and r.random() < .42
    pose = pose or ('movil' if movil else r.choice(['quieta', 'paso', 'cadera', 'quieta']))
    g = r.uniform(-.42, .42) if giro is None else giro
    if piel == '#E7B48F':
        piel = r.choice(['#EBBB98', '#E2AB84', '#D79C74', '#B97B55', '#F0C5A6'])
    L = (x, y, z)
    P = lambda partes, m, **o: blando(partes, L, m, k, g, **o)
    arriba, bajo, carne = tela(ropa), tela(abajo), piel_de(piel)
    lado = r.choice((-1, 1))
    # piernas y zapatos
    paso = {'paso': .13, 'anda': .21}.get(pose, 0)      # «anda»: a media zancada, para las que caminan por Inicio
    tel = movil or pose == 'movil'
    pies = []
    for l in (-1, 1):
        d = paso * l * lado
        sube = .03 if d > 0 else 0
        pies.append(((l * .088, -d, .05 + sube), l))
        if vestido:
            P([((l * .085, -d, .09 + sube), (l * .075, 0, .5), .043, .055)], carne)
        else:
            P([((l * .09, -d, .1 + sube), (l * .088, -d * .45, .36), .066, .074), ((l * .088, -d * .45, .36), (l * .078, 0, .66), .074, .098)], bajo)
    za = mat('zap%d' % (r.randrange(3)), ['#2A2028', '#6B4128', '#F1ECE4'][r.randrange(3)], rug=.45, grano=0)
    for (px, py, pz), l in pies:
        P([((px, py + .035, pz), (px * 1.12, py - .1, pz - .004), .056, .05)], za, aplana=(1, 1, .95))
    # tronco y brazos en una pieza, con hombros; si lleva vestido, la falda cae desde la cintura
    if vestido:
        torno([(0, .42 * k), (.236 * k, .42 * k), (.242 * k, .44 * k), (.205 * k, .62 * k), (.15 * k, .82 * k), (0, .82 * k)], L, arriba, 36)
    else:
        P([((-.05, 0, .69), (.05, 0, .69), .112, .112)], bajo, aplana=(1, .95, 1))
    cuerpo_ = [((0, 0, .8), (0, -.005, 1.02), .132 if mujer else .15, .142 if mujer else .155), ((-.115, 0, 1.075), (.115, 0, 1.075), .076, .076)]
    if not vestido:
        cuerpo_ += [((-.035, 0, .745), (.035, 0, .745), .125 if mujer else .135, .125 if mujer else .135)]
    codo = {}
    manos = []
    for l in (-1, 1):
        h = (l * .172, 0, 1.075)
        if tel and l == lado:
            q1, m_ = (l * .25, -.03, .87), (l * .13, -.235, 1.0)
        elif pose == 'saluda' and l == lado:
            q1, m_ = (l * .33, -.02, 1.12), (l * .37, -.05, 1.37)
        elif pose == 'cadera' and l == lado:
            q1, m_ = (l * .315, .03, .88), (l * .185, -.07, .765)
        elif pose == 'habla':
            q1, m_ = (l * .25, -.02, .86), (l * .2, -.2, .93 + .05 * l)
        else:
            d = paso * -l * lado
            q1, m_ = (l * .236, -d * .5 + .01, .87), (l * .245, -d * 1.1 - .03, .7)
        codo[l] = m_
        cuerpo_ += [(h, q1, .066, .055), (q1, m_, .055, .048)]
        dd = Vector(m_) - Vector(q1)
        dd.normalize()
        pm = Vector(m_) + dd * .045
        manos.append([(tuple(Vector(m_) + dd * .01), tuple(pm + dd * .035), .039, .043), (tuple(pm), (pm.x - l * .03, pm.y - .018, pm.z + .012), .027, .018)])
    P(cuerpo_, arriba, aplana=(1, .88, 1), vox=.017)
    for q1 in manos:
        P(q1, carne, vox=.014)
    if tel:
        q = Vector(codo[lado])
        caja((.085 * k, .014 * k, .16 * k), (x + (q.x * math.cos(g) - (q.y - .05) * math.sin(g)) * k, y + (q.x * math.sin(g) + (q.y - .05) * math.cos(g)) * k, z + (q.z + .01) * k), mat('movil', '#1B1626', rug=.2, grano=0), .012 * k, rot=(-.4, 0, g))
    # cuello y cabeza
    P([((0, 0, 1.08), (0, -.005, 1.24), .056, .052)], carne)
    H = (0, -.008, 1.43 + (.035 if nino else 0))
    S = lambda p: tuple(Vector(H) + Vector(p) * cab)
    P([(S((0, 0, .03)), S((0, .012, .03)), .168 * cab, .165 * cab), (S((0, -.035, -.075)), S((0, -.02, -.06)), .118 * cab, .12 * cab)], carne, vox=.016)
    P([(S((0, -.178, -.018)), S((0, -.186, -.03)), .018 * cab, .024 * cab)], carne, vox=.008, suave=2)
    for l in (-1, 1):
        P([(S((l * .166, .012, -.02)), S((l * .172, .016, .022)), .028 * cab, .032 * cab)], carne, vox=.01, suave=2, aplana=None)
    ojo = mat('ojo', '#241A1E', rug=.15, grano=0)
    ceja = mat('pelo2' + pelo, pelo, rug=.8, grano=0)
    for l in (-1, 1):
        P([(S((l * .062, -.147, .018)), S((l * .062, -.147, .032)), .0195 * cab, .0195 * cab)], ojo, vox=.006, suave=1)      # hundido: de perfil no asoma
        P([(S((l * .04, -.163, .094)), S((l * .066, -.158, .1)), .0075, .0085), (S((l * .066, -.158, .1)), S((l * .092, -.146, .088)), .0085, .006)], ceja, vox=.005, suave=0)
    boca = [S((-.04 + .08 * i / 6, -.157 + .012 * abs(i - 3) / 3, -.083 - .016 * math.sin(math.pi * i / 6))) for i in range(7)]
    P([(a, b, .0075, .0075) for a, b in zip(boca, boca[1:])], mat('boca', '#9C4038', rug=.5, grano=0), vox=.005, suave=0)
    if peinado != 'calvo' or True:
        pelos(peinado, S, P, pelo, cab, r)
    # un complemento, para que no vayan todos iguales
    c = r.random()
    contra = r.choice(['#F2C14B', '#B93A32', '#F3EDE1', '#2E9C98'])
    if c < .34 and not nino:
        P([((.0, -.06, 1.135), (.075, -.02, 1.14), .045, .045), ((0, -.06, 1.135), (-.075, -.02, 1.14), .045, .045), ((-.075, -.02, 1.14), (-.06, .06, 1.15), .045, .045), ((.075, -.02, 1.14), (.06, .06, 1.15), .045, .045),
           ((.06 * lado, -.1, 1.12), (.07 * lado, -.135, .93), .038, .03)], tela(contra))
    elif c < .62 and not nino and pose != 'cadera':
        bl = -lado if tel else lado
        bx_, by_ = codo[bl][0] + bl * .012, codo[bl][1]
        cu = mat('bolso', '#8A5532', rug=.5, grano=.1)
        P([((bx_, by_ - .075, .43), (bx_, by_ + .075, .43), .055, .055), ((bx_, by_ - .06, .5), (bx_, by_ + .06, .5), .045, .045)], cu)
        P([((bx_, by_ - .05, .52), (bx_, by_ - .02, .625), .012, .012), ((bx_, by_ + .05, .52), (bx_, by_ + .02, .625), .012, .012), ((bx_, by_ - .02, .625), (bx_, by_ + .02, .625), .012, .012)], cu, vox=.009, suave=0)
    else:
        P([((-.05, -.1, 1.125), (.05, -.1, 1.125), .02, .02), ((-.05, -.1, 1.125), (-.075, 0, 1.15), .02, .02), ((.05, -.1, 1.125), (.075, 0, 1.15), .02, .02)], tela(contra if c > .8 else '#F3EDE1'), vox=.012, suave=2)


def pelos(tipo, S, P, color, cab, r):
    m = mat('mechon' + color, color, rug=.55, grano=.35, esc_grano=26, varia=.14)
    c = lambda a, b, ra, rb: (S(a), S(b), ra * cab, rb * cab)
    lado = r.choice((-1, 1))
    casco = [c((0, .035, .075), (0, .06, .02), .168, .16), c((-.05, .0, .135), (.05, .0, .135), .105, .105)]
    if tipo == 'calvo':
        P([c((l * .13, .06, -.0), (l * .06, .135, -.01), .06, .06) for l in (-1, 1)] + [c((0, -.12, -.12), (0, -.1, -.13), .062, .07)], m)
        return
    if tipo == 'corto':
        P(casco + [c((lado * .1, -.09, .15), (-lado * .06, -.1, .165), .052, .045)] + [c((l * .15, -.02, .06), (l * .155, .02, .0), .045, .035) for l in (-1, 1)], m)
    elif tipo == 'tupe':
        P(casco + [c((-.09, -.09, .165), (.09, -.09, .175), .06, .066), c((lado * .02, -.11, .19), (lado * .08, -.09, .21), .055, .05)] + [c((l * .15, .0, .05), (l * .15, .03, .0), .04, .03) for l in (-1, 1)], m)
    elif tipo == 'barba':
        P(casco + [c((-.08, -.08, .16), (.08, -.08, .16), .055, .055)], m)
        P([c((l * .13, -.04, -.06), (l * .075, -.105, -.13), .04, .045) for l in (-1, 1)] + [c((-.075, -.105, -.13), (.075, -.105, -.13), .045, .045)], m, vox=.014)
    elif tipo == 'melena':
        P(casco + [c((l * .15, -.02, .08), (l * .165, .0, -.12), .062, .058) for l in (-1, 1)] + [c((-.12, .1, -.08), (.12, .1, -.08), .085, .085), c((lado * .09, -.105, .14), (-lado * .08, -.09, .15), .05, .06)], m)
    elif tipo == 'largo':
        P(casco + [c((l * .15, -.01, .08), (l * .16, .02, -.1), .06, .055) for l in (-1, 1)] + [c((l * .16, .02, -.1), (l * .135, -.02, -.3), .055, .035) for l in (-1, 1)]
          + [c((-.09, .1, -.05), (-.08, .11, -.3), .09, .07), c((.09, .1, -.05), (.08, .11, -.3), .09, .07), c((lado * .02, -.12, .15), (-lado * .1, -.09, .11), .048, .05)], m)
    elif tipo == 'mono':
        P(casco + [c((0, .06, .24), (0, .065, .25), .082, .08), c((-.09, -.09, .14), (.09, -.09, .14), .05, .05)] + [c((l * .15, .0, .06), (l * .15, .04, .0), .042, .034) for l in (-1, 1)], m)
    elif tipo == 'rizado':
        q = Random(color + str(lado))
        rizos = []
        for i in range(34):
            a, e = q.uniform(0, 6.283), q.uniform(-.15, 1.45)
            d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
            if d.y < -.35 and d.z < .62:
                continue
            v = d * .185 + Vector((0, .03, .045))
            rizos.append(c(tuple(v), tuple(v * 1.05), q.uniform(.045, .06), .045))
        P(casco + rizos, m, vox=.015, suave=2)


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


def enredadera(x0, z0, x1, z1, y, tipo='buga', n=26, semilla=3):
    """trepa por la fachada desde (x0, z0) hasta (x1, z1) y se abre al llegar arriba"""
    q = Random(semilla)
    curva([(x0, y - .05, z0), (x0 + (x1 - x0) * .2, y - .06, z0 + (z1 - z0) * .5), (x1, y - .05, z1)], .03, mat('corteza', '#6F5138'))
    for i in range(n):
        t = (i / (n - 1)) ** .7
        cx, cz = x0 + (x1 - x0) * t * t, z0 + (z1 - z0) * t
        s = .16 + .32 * t
        copa(tipo, (cx + q.uniform(-1, 1) * s * 1.5, y - .1 - q.uniform(0, .1), cz + q.uniform(-1, .6) * s), q.uniform(.16, .27), 230, .085, (1.1, .7, 1), 1 + i % 3, nucleo=False)


# ---------------------------------------------------------------- arquitectura con más oficio
def cuarto(x, z, w, h, y=.55, encendida=None):
    """tras el cristal: una habitación con su lámpara, un cuadro o una planta; apagada, penumbra"""
    global VENTANAS_ENC
    if encendida is None:
        encendida = random.random() < .62
    if (NOCHE and LUCES and encendida) or (ESTADO == 'tarde' and encendida):
        tono = random.choice(['#FFB053', '#FFA445', '#FFBE6E'])
        n = 'pared_luz' + tono
        if n not in MATS:
            m = bpy.data.materials.new(n)
            m.use_nodes = True
            nt = m.node_tree
            nt.nodes.clear()
            tc, sp, rp, em, s = (nt.nodes.new('ShaderNode' + t) for t in ('TexCoord', 'SeparateXYZ', 'ValToRGB', 'Emission', 'OutputMaterial'))
            nt.links.new(tc.outputs['Generated'], sp.inputs[0])
            nt.links.new(sp.outputs['Z'], rp.inputs[0])
            a, b = rp.color_ramp.elements
            a.position, b.position = .05, .85
            a.color, b.color = [v * .34 for v in lin(tono)[:3]] + [1], lin(tono)
            nt.links.new(rp.outputs[0], em.inputs[0])
            em.inputs[1].default_value = 1.2 if ESTADO == 'tarde' else 1.7
            nt.links.new(em.outputs[0], s.inputs[0])
            MATS[n] = m
        caja((w + .3, .04, h + .3), (x, y, z - .15), MATS[n], 0)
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
        caja((w + .3, .04, h + .3), (x, y, z - .15), mat('cuarto_osc', '#37414F' if not NOCHE else '#1A1C33', grano=0), 0)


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


def ventana(bx, y, x, z, w, h, marco, tipo='sencilla', alfeizar=None, contra=None, encendida=None):
    """bx = centro del edificio; y = cara de la fachada"""
    g = .065
    X = bx + x
    for (tx, tz, px, pz) in [(w, g, 0, 0), (w, g, 0, h - g), (g, h, -w / 2 + g / 2, 0), (g, h, w / 2 - g / 2, 0), (g * .8, h, 0, 0)]:
        caja((tx, .08, tz), (X + px, y + .16, z + pz), marco, .01)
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
                caja((tx, .055, tz), (cx + px, y - .045, z + pz), contra, .008)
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
        caja((tx, .09, tz), (X + px, y + .15, pz), m, .01)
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
def robot(x, y, z=.16, k=1.0):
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
    M = Matrix.Translation((x, y, z)) @ Matrix.Scale(1.46 * k / (hi[2] - lo[2]), 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in mallas:
        o.matrix_world = M @ mundo[o]
        if o.name not in col.objects:
            col.objects.link(o)
    GRUPOS.setdefault('saludo', []).extend(o for o in mallas if o in brazo)


# ---------------------------------------------------------------- el suelo
def suelo():
    """losas de piedra una a una, bordillo, asfalto (húmedo en la hora azul), paso de peatones y alcantarilla"""
    q = Random(11)
    caja((90, 3.6, ACERA - .02), (0, F - 1.8 + .3, 0), PIEDRA2(), .0, 'acera')
    tonos = [mat('losa%d' % i, c, rug=.5 if VIVA else .85, grano=.22, varia=.1) for i, c in enumerate(['#CFC3B0', '#C4B7A3', '#D8CDBB', '#BDB09C'])]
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
            o.location = (i * .75 + (.375 if j % 2 else 0), F + .02 - .34 - j * .68, ACERA - .03 + q.uniform(-.002, .002))
            b = o.modifiers.new('b', 'BEVEL'); b.width = .01; b.segments = 2
    for i in range(-46, 47):
        caja((.97, .3, ACERA + .015), (i * .985, F - 3.42, 0), PIEDRA2(), .035)
    asf = mat('asfalto', '#4C4858', rug=.95, grano=.5, esc_grano=60, varia=.1)
    if VIVA:            # charcos: por zonas, el suelo brilla y refleja los escaparates
        nt = asf.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        tc, ma, ru, ra = (nt.nodes.new('ShaderNode' + t) for t in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB'))
        ma.inputs['Scale'].default_value = (.3, .8, 1)
        ru.inputs['Scale'].default_value = 1.1
        ru.inputs['Detail'].default_value = 5
        a, z = ra.color_ramp.elements
        a.position, z.position = .42, .62
        a.color, z.color = (.1, .1, .1, 1), (.5, .5, .5, 1)
        nt.links.new(tc.outputs['Object'], ma.inputs[0]); nt.links.new(ma.outputs[0], ru.inputs['Vector']); nt.links.new(ru.outputs[0], ra.inputs[0]); nt.links.new(ra.outputs[0], b.inputs['Roughness'])
        next(n for n in nt.nodes if n.type == 'BUMP').inputs['Strength'].default_value = .16
    caja((90, 14, .1), (0, F - 10.5, -.1), asf, 0, 'asfalto')
    pi = mat('pintura', '#E6E0D5', rug=.6, grano=.3)
    for i in range(-3, 4) if not OFICIO and SITIO not in ('solar',) else ():
        caja((.5, 3.6, .012), (i * .98, F - 6.6, 0), pi, .002)
    caja((90, .1, .012), (0, F - 3.9, 0), pi, 0)
    torno([(0, 0), (.36, 0), (.36, .012), (.31, .016), (0, .016)], (5.6, F - 5.6, 0), HIERRO(), 32)
