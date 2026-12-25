"""La calle de la portada: maqueta de una calle de negocios vista de frente (cámara nivelada, verticales rectas).

  blender -b --factory-startup --python 3d/calle.py -- <salida.png> [VISTA=…] [ESTADO=…] [ANCHO=…] [MUESTRAS=…]

VISTA   portada (30 m de calle) · movil (11 m, para el teléfono) · oficio:<nombre> (un local de 7 m: gimnasio, taller…)
        trastienda · escaparate · reparto (escenas de las secciones de la portada)
        sitio:<nombre> (36 m de calle con un edificio en el centro: servicios, seguridad…) · tienda:<nombre> (un local de 7 m con la
        cámara de la calle) · puesto:<nombre>, vitrina, camara… (escenas de las demás páginas). Todo eso está en 3d/barrio.py
ESTADO  dia · tarde · noche0 (todo apagado) · noche1 (farolas, ventanas y rótulo) · amanecer
Los rectángulos donde la web pone texto o pantallas (rótulo, monitor, escaparate, furgoneta) salen en <salida>.json, en tanto
por uno de la imagen: como la cámara mira de frente, son rectángulos rectos y no hace falta deformar nada.
Lo que se mueve en la web sale aparte: la gente y el coche (FIGURA=…, con su sombra y fondo transparente) y los fotogramas de cada
oficio (MOVER=1). Los renders se pasan a WebP con 3d/calle-web.py. Cómo se usa todo, en DESIGN.md.
"""
import bpy, bmesh, math, os, random, sys, json
from functools import partial
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
SALIDA = args[0]
OP = dict(a.split('=') for a in args[1:])
ESTADO = OP.get('ESTADO', 'dia')
ANCHO = int(OP.get('ANCHO', 1300))
MUESTRAS = int(OP.get('MUESTRAS', 48))
VISTA = OP.get('VISTA', 'portada')
CLASE, _, CUAL = VISTA.partition(':')
OFICIO = CUAL if CLASE in ('oficio', 'tienda') else ''
SITIO = CUAL if CLASE == 'sitio' else ''
TIENDA = CLASE == 'tienda'              # un local suelto, pero con la cámara y el suelo de la calle: puestos en fila son la calle
CALLE = VISTA in ('portada', 'movil') or bool(SITIO) or TIENDA
PIEZA = OP.get('PIEZA', '')      # solo en reparto: «fondo» (sin furgoneta) o «furgo» (la furgoneta sola, transparente)
NOCHE = ESTADO.startswith('noche')
CERRADO = ESTADO in ('noche0', 'noche1', 'amanecer') or OP.get('CERRADO') == '1'      # persianas bajadas
GENTE = OP.get('GENTE', '1') == '1'     # 0: la calle sin nadie (la gente y el coche van sueltos, con FIGURA, y los mueve la web)
FIGURA = OP.get('FIGURA', '')           # «todas», o el nombre de una: cada figura sola con su sombra, transparente (ver FIGURAS)
MOVER = OP.get('MOVER') == '1'          # los fotogramas de lo que se mueve en un oficio, o el saludo del robot (ver mueve())
ZONAS = [[float(v) for v in z.split(',')] for z in OP['ZONA'].split(';')] if 'ZONA' in OP else [None]     # renderiza solo x0,x1,z0,z1 (metros en la fachada); con «;», varias del mismo montaje: salida.png, salida-2.png…
LUCES = ESTADO in ('noche1', 'noche2', 'tarde')
AQUI = os.path.dirname(os.path.abspath(__file__))
LETRAS = os.path.join(AQUI, 'letras')
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene
col = esc.collection


GRUPOS = {}      # piezas que luego se mueven juntas


class grupo:
    def __init__(self, nombre):
        self.nombre = nombre

    def __enter__(self):
        self.antes = set(col.objects)

    def __exit__(self, *_):
        GRUPOS.setdefault(self.nombre, []).extend(o for o in col.objects if o not in self.antes)


def eje(nombre, pivote):
    """cuelga un grupo de un eje, para moverlo, girarlo o escalarlo desde ese punto"""
    e = bpy.data.objects.new('eje_' + nombre, None)
    col.objects.link(e)
    e.location = pivote
    bpy.context.view_layer.update()
    for o in GRUPOS[nombre]:
        o.parent = e
        o.matrix_parent_inverse = e.matrix_world.inverted()
    return e


# ---------------------------------------------------------------- materiales
def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


MATS = {}


COLOR = {}       # nombre del material -> color, para las letras con luz propia


def mat(nombre, color='#ffffff', rug=.85, metal=0, grano=.25, luz=0, luzcolor=None, esc_grano=9, varia=.06):
    COLOR.setdefault(nombre, color)
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    if grano:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n1 = nt.nodes.new('ShaderNodeTexNoise')
        n1.inputs['Scale'].default_value = esc_grano
        n1.inputs['Detail'].default_value = 8
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = grano
        bp.inputs['Distance'].default_value = .03
        nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
        nt.links.new(n1.outputs[0], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
        # el color no es plano: manchas suaves, como pintado a mano
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = .9
        n2.inputs['Detail'].default_value = 4
        nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        hs = nt.nodes.new('ShaderNodeHueSaturation')
        hs.inputs['Color'].default_value = lin(color)
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['From Min'].default_value = .3
        mr.inputs['From Max'].default_value = .7
        mr.inputs['To Min'].default_value = 1 - varia
        mr.inputs['To Max'].default_value = 1 + varia
        nt.links.new(n2.outputs[0], mr.inputs['Value'])
        nt.links.new(mr.outputs[0], hs.inputs['Value'])
        nt.links.new(hs.outputs[0], b.inputs['Base Color'])
    if luz:
        b.inputs['Emission Color'].default_value = lin(luzcolor or color)
        b.inputs['Emission Strength'].default_value = luz
    MATS[nombre] = m
    return m


def cristal():
    if 'cristal' in MATS:
        return MATS['cristal']
    m = bpy.data.materials.new('cristal')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    mix = nt.nodes.new('ShaderNodeMixShader')
    t = nt.nodes.new('ShaderNodeBsdfTransparent')
    t.inputs[0].default_value = (.86, .92, .94, 1)
    g = nt.nodes.new('ShaderNodeBsdfAnisotropic') if hasattr(bpy.types, 'ShaderNodeBsdfAnisotropic') else nt.nodes.new('ShaderNodeBsdfGlossy')
    g.inputs['Roughness'].default_value = .04
    mix.inputs[0].default_value = .04 if NOCHE else .07
    nt.links.new(t.outputs[0], mix.inputs[1])
    nt.links.new(g.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], o.inputs[0])
    MATS['cristal'] = m
    return m


def ladrillo(nombre, c1, c2, junta):
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = .9
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0)
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.inputs['Color1'].default_value = lin(c1)
    br.inputs['Color2'].default_value = lin(c2)
    br.inputs['Mortar'].default_value = lin(junta)
    br.inputs['Scale'].default_value = 1
    br.inputs['Brick Width'].default_value = .42
    br.inputs['Row Height'].default_value = .14
    br.inputs['Mortar Size'].default_value = .014
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .6
    bp.inputs['Distance'].default_value = .02
    bp.invert = True
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    nt.links.new(mp.outputs[0], br.inputs['Vector'])
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(br.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    MATS[nombre] = m
    return m


# colores de pueblo: arena, ocre, teja, cal. El violeta de la marca solo está en el local del centro
CAL = lambda: mat('cal', '#F3EDE1')
ARENA = lambda: mat('arena', '#E7CFA6')
OCRE = lambda: mat('ocre', '#D99A55')
ROSA = lambda: mat('rosa', '#DDA08D')
TEJA = lambda: mat('teja', '#C25E3A', varia=.22)
PIEDRA = lambda: mat('piedra', '#D6CBB9')
PIEDRA2 = lambda: mat('piedra2', '#B9AE9E')
VERDE = lambda: mat('verde', '#2F6257', rug=.55, grano=.05)
AZUL = lambda: mat('azul', '#2F5A86', rug=.55, grano=.05)
MADERA = lambda: mat('madera', '#9A6238', rug=.6, grano=.15, esc_grano=16)
HIERRO = lambda: mat('hierro', '#2B2733', rug=.45, metal=.3, grano=0)
BLANCO = lambda: mat('blanco', '#F7F4EE', rug=.5, grano=.03)
VIOLETA = lambda: mat('violeta', '#8A08CC' if ESTADO in ('dia', 'tarde', 'amanecer') else '#8A1FF0' if CALLE else '#A52CF0', rug=.6, grano=.06, varia=.03)
VIOLETA2 = lambda: mat('violeta2', '#F5F0FF', rug=.7, grano=.06, varia=.02)
ROJO = lambda: mat('rojo', '#B93A32', rug=.6, grano=.06)
CHAPA = lambda: mat('chapa', '#A9A5AE', rug=.45, metal=.5, grano=0)
HOJA = lambda: mat('hoja', '#5E8450', rug=.95, grano=1.0, esc_grano=14, varia=.35)
HOJA2 = lambda: mat('hoja2', '#7C9A55', rug=.95, grano=1.0, esc_grano=14, varia=.35)


# ---------------------------------------------------------------- piezas
def pon(me, nombre, loc=(0, 0, 0), m=None, bisel=0, seg=2, liso=False, rot=None):
    o = bpy.data.objects.new(nombre, me)
    col.objects.link(o)
    o.location = loc
    if rot:
        o.rotation_euler = rot
    if m and not me.materials:
        me.materials.append(m)
    if bisel:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = bisel
        md.segments = seg
        md.limit_method = 'ANGLE'
        md.angle_limit = math.radians(40)
    if liso:
        for p in me.polygons:
            p.use_smooth = True
    return o


def caja(tam, loc, m, bisel=.02, nombre='caja', rot=None):
    """loc = centro en x,y y BASE en z"""
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * tam[0], v.co.y * tam[1], (v.co.z + .5) * tam[2]))
    bm.to_mesh(me)
    bm.free()
    return pon(me, nombre, loc, m, min(bisel, min(tam) * .45), rot=rot)


def torno(perfil, loc, m, seg=32, nombre='torno', bisel=0, rot=None):
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in perfil]
    es = [bm.edges.new((a, b)) for a, b in zip(vs, vs[1:])]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=seg, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = pon(me, nombre, loc, m, bisel, liso=True, rot=rot)
    return o


def prisma(perfil, largo, loc, m, eje='x', bisel=.02, nombre='prisma', liso=False):
    """perfil cerrado (a, z); se extruye a lo largo de x (perfil en y,z) o de y (perfil en x,z), centrado"""
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    if eje == 'x':
        vs = [bm.verts.new((-largo / 2, a, z)) for a, z in perfil]
        d = (largo, 0, 0)
    else:
        vs = [bm.verts.new((a, -largo / 2, z)) for a, z in perfil]
        d = (0, largo, 0)
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=d, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return pon(me, nombre, loc, m, bisel, liso=liso)


def esfera(r, loc, m, esc3=(1, 1, 1), sub=3, rizo=0, nombre='esfera'):
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * esc3[0], v.co.y * esc3[1], v.co.z * esc3[2]))
    bm.to_mesh(me)
    bm.free()
    o = pon(me, nombre, loc, m, liso=True)
    if rizo:
        t = bpy.data.textures.new('rizo', 'CLOUDS')
        t.noise_scale = r * .28
        t.noise_depth = 3
        d = o.modifiers.new('d', 'DISPLACE')
        d.texture = t
        d.strength = rizo
        d.texture_coords = 'GLOBAL'
    return o


def muro(w, h, huecos, loc, m, grueso=.3, nombre='muro'):
    """placa de fachada (cara delantera en y=loc.y, hacia -y) con huecos (x, z, ancho, alto): x al centro, z a la base"""
    xs, zs = {-w / 2, w / 2}, {0, h}
    for x, z, a, b in huecos:
        xs |= {round(x - a / 2, 4), round(x + a / 2, 4)}
        zs |= {round(z, 4), round(z + b, 4)}
    xs, zs = sorted(xs), sorted(zs)
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    V = {(i, k): bm.verts.new((x, 0, z)) for i, x in enumerate(xs) for k, z in enumerate(zs)}
    fs = []
    for i in range(len(xs) - 1):
        for k in range(len(zs) - 1):
            cx, cz = (xs[i] + xs[i + 1]) / 2, (zs[k] + zs[k + 1]) / 2
            if any(abs(cx - x) < a / 2 and z < cz < z + b for x, z, a, b in huecos):
                continue
            fs.append(bm.faces.new((V[i, k], V[i + 1, k], V[i + 1, k + 1], V[i, k + 1])))
    r = bmesh.ops.extrude_face_region(bm, geom=fs)
    bmesh.ops.translate(bm, vec=(0, grueso, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    sueltos = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=sueltos, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return pon(me, nombre, loc, m, .018)


def letras(txt, loc, alto, m, fuente, fondo=.05, sep=1.0, max_ancho=None):
    c = bpy.data.curves.new('txt', 'FONT')
    c.body = txt
    c.font = bpy.data.fonts.load(os.path.join(LETRAS, fuente + '.ttf'), check_existing=True)
    c.size = alto * 1.38
    c.extrude = fondo / 2
    c.bevel_depth = min(.006, alto * .028)
    c.align_x = 'CENTER'
    c.align_y = 'CENTER'
    c.space_character = sep
    c.materials.append(m)
    o = bpy.data.objects.new('txt', c)
    col.objects.link(o)
    o.location = loc
    o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.view_layer.update()
    if max_ancho and o.dimensions.x > max_ancho:
        o.scale = [max_ancho / o.dimensions.x] * 3
    return o


# ---------------------------------------------------------------- arquitectura
VENTANAS_ENC = 0


def cortina(x, z, w, h, lado):
    a = w * .3
    n = 14
    p = [(x + (lado * (w / 2 - a / 2)) - a / 2 + a * i / n, .28 + .035 * math.sin(i * 1.9)) for i in range(n + 1)]
    me = bpy.data.meshes.new('cortina')
    bm = bmesh.new()
    ab = [bm.verts.new((q[0], q[1], z)) for q in p]
    ar = [bm.verts.new((q[0], q[1], z + h)) for q in p]
    for i in range(n):
        bm.faces.new((ab[i], ab[i + 1], ar[i + 1], ar[i]))
    bm.to_mesh(me)
    bm.free()
    return me


def tejado(bx, y, z, w, filas=6, vuelo=.45, pend=.42, fondo=5):
    """alero de teja árabe: fila de canales y cobijas"""
    r = .115
    largo = .5
    cos, sin = math.cos(pend), math.sin(pend)
    prof = filas * largo * .82
    prisma([(-vuelo, -.05), (-vuelo + prof * cos, -.05 + prof * sin), (-vuelo + prof * cos, -.17 + prof * sin), (-vuelo, -.17)], w, (bx, y, z), PIEDRA2(), bisel=.01)
    me = bpy.data.meshes.new('teja')
    bm = bmesh.new()
    A, B, C, D = [], [], [], []
    for i in range(9):
        t = math.pi * i / 8
        for L, R, yy in ((A, r, 0), (B, r * .84, largo), (C, r - .018, 0), (D, r * .84 - .018, largo)):
            L.append(bm.verts.new((R * math.cos(t), yy, R * math.sin(t))))
    for i in range(8):
        bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
        bm.faces.new((C[i + 1], C[i], D[i], D[i + 1]))
        bm.faces.new((A[i + 1], A[i], C[i], C[i + 1]))
    bm.to_mesh(me)
    bm.free()
    tonos = [mat(f'teja{i}', c, grano=.2, varia=.12) for i, c in enumerate(['#C4623D', '#B5522F', '#D07A50', '#A94B2D'])]
    mes = []
    for t in tonos:
        q = me.copy()
        q.materials.append(t)
        mes.append(q)
    n = int(w / (r * 2.02))
    paso = w / n
    for f in range(filas):
        for i in range(n):
            d = f * largo * .82
            o = pon(random.choice(mes), 'teja', (bx - w / 2 + paso * (i + .5), y - vuelo - .04 + d * cos, z - .02 + d * sin + random.uniform(-.006, .006)), liso=True, rot=(pend + random.uniform(-.015, .015), 0, random.uniform(-.02, .02)))
    # canecillos de madera
    k = int(w / .5)
    for i in range(k):
        caja((.09, vuelo * .85, .1), (bx - w / 2 + w * (i + .5) / k, y - vuelo * .42, z - .27), MADERA(), .012)


def cornisa(bx, y, z, w, m, alto=.28, vuelo=.18):
    p = [(0, 0), (-vuelo * .35, 0), (-vuelo * .45, alto * .3), (-vuelo * .8, alto * .5), (-vuelo, alto * .62), (-vuelo, alto), (0, alto)]
    prisma(p, w, (bx, y, z), m, bisel=.008)


def cuerpo(bx, y, w, h, prof, m):
    """laterales, fondo y tapa"""
    g = .28
    for l in (-1, 1):
        caja((g, prof - .3, h), (bx + l * (w / 2 - g / 2), y + .3 + (prof - .3) / 2, 0), m, .015)
    caja((w, g, h), (bx, y + prof, 0), m, .015)
    caja((w - .02, prof, .2), (bx, y + prof / 2 + .02, h - .188), PIEDRA2(), .015)


def luz_area(loc, sx, sy, w, color, abajo=False, rot=None):
    l = bpy.data.lights.new('area', 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y = sx, sy
    l.energy = w
    l.color = lin(color)[:3]
    o = bpy.data.objects.new('area', l)
    col.objects.link(o)
    o.location = loc
    if rot:
        o.rotation_euler = rot
    o.visible_camera = False
    o.visible_glossy = False
    return o


def luz_punto(loc, w, color, r=.08):
    l = bpy.data.lights.new('p', 'POINT')
    l.energy = w
    l.color = lin(color)[:3]
    l.shadow_soft_size = r
    o = bpy.data.objects.new('p', l)
    col.objects.link(o)
    o.location = loc
    return o


def persiana(bx, y, x, w, h, z=0.0, m=None):
    """persiana metálica bajada (de noche)"""
    m = m or CHAPA()
    X = bx + x
    RECTOS['persiana %.2f' % X] = (X - w / 2, X + w / 2, z, z + h, y)
    paso = .115
    n = int(h / paso)
    pts = []
    for i in range(n):
        pts += [(0, i * paso), (-.03, i * paso + .03), (-.03, i * paso + paso - .03), (0, i * paso + paso - .008)]
    prisma([(.03, 0)] + pts + [(.03, n * paso)], w, (X, y + .07, z), m, bisel=0)
    caja((w, .07, .08), (X, y + .05, z), m, .01)
    for l in (-1, 1):
        caja((.06, .1, h), (X + l * (w / 2 - .02), y + .06, z), HIERRO(), .006)


def farola(x, y, alto=4.1):
    """de fundición: basa con anclajes, fuste acanalado con sus anillos, brazo en cruz y farol de cristal con la bombilla dentro"""
    hi, la = HIERRO(), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0)
    caja((.46, .46, .05), (x, y, .16), hi, .012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            torno([(0, 0), (.026, 0), (.026, .02), (.013, .022), (.013, .04), (0, .042)], (x + sx * .175, y + sy * .175, .21), CHAPA(), 8)
    torno([(0, .05), (.2, .05), (.2, .1), (.17, .13), (.165, .17), (.185, .2), (.14, .26), (.125, .3), (.125, .56), (.145, .6), (.11, .64), (.085, .72), (.072, .8), (.082, .84), (.062, .88), (.052, 1.2),
           (.044, alto - .62), (.066, alto - .6), (.066, alto - .56), (.046, alto - .54), (.044, alto - .4), (.085, alto - .36), (.055, alto - .3), (.05, alto - .14), (.11, alto - .07), (.12, alto - .03), (0, alto - .03)], (x, y, .16), hi, 28)
    for i in range(10):         # las acanaladuras de la basa y del fuste
        a = i * math.pi / 5
        caja((.016, .016, .24), (x + .126 * math.cos(a), y + .126 * math.sin(a), .48), hi, .004, rot=(0, 0, a))
        caja((.009, .009, alto - 1.95), (x + .05 * math.cos(a), y + .05 * math.sin(a), 1.4), hi, .002, rot=(0, 0, a))
    for l in (-1, 1):           # el brazo del que se colgaban los carteles
        curva([(x, y, alto - .32), (x + l * .2, y, alto - .32), (x + l * .3, y, alto - .32)], .013, hi)
        esfera(.026, (x + l * .31, y, alto - .32), la, sub=3)
        curva([(x + l * .05, y, alto - .52), (x + l * .1, y, alto - .4), (x + l * .2, y, alto - .34)], .009, hi)
    z = alto + .1
    enc = mat('farol_on', '#FFE2B0', grano=0, luz=9, luzcolor='#FFCB82') if LUCES else mat('farol_off', '#E9E3D4', rug=.2, grano=0)
    me = bpy.data.meshes.new('farol')
    bm = bmesh.new()
    a = [bm.verts.new((sx * .1, sy * .1, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    b = [bm.verts.new((sx * .17, sy * .17, .42)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(a)
    bm.to_mesh(me)
    bm.free()
    pon(me, 'farol', (x, y, z + .02), enc)
    caja((.24, .24, .03), (x, y, z), hi, .008)
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        caja((.024, .024, .43), (x + sx * .14, y + sy * .14, z + .02), hi, 0, rot=(-sy * .16, sx * .16, 0))
    for k, w in ((.16, .252), (.3, .3)):       # los junquillos del cristal
        for (tx, ty, px, py) in ((w, .012, 0, -w / 2), (w, .012, 0, w / 2), (.012, w, -w / 2, 0), (.012, w, w / 2, 0)):
            caja((tx, ty, .011), (x + px, y + py, z + .02 + k), hi, 0)
    caja((.39, .39, .03), (x, y, z + .44), hi, .01)
    torno([(0, 0), (.27, 0), (.275, .02), (.25, .05), (.15, .14), (.1, .2), (.06, .215), (.06, .25), (.035, .26), (.045, .29), (0, .31)], (x, y, z + .45), hi, 4, rot=(0, 0, math.pi / 4))
    esfera(.032, (x, y, z + .8), la, sub=3)
    if LUCES:
        luz_punto((x, y - .25, z + .2), 150 if NOCHE else 60, '#FFC274', .12)


def rueda(x, y, z, R, m_goma=None, ancho=.2):
    """de coche, vista desde la acera: neumático con su dibujo y su filete claro, llanta de disco, tapacubos y tuercas. y: la cara de fuera"""
    goma, cr = mat('goma', '#24212A', rug=.85, grano=0), CROMO()
    G = lambda q, m, s=48: torno([(a * R, b) for a, b in q], (x, y, z), m, s, rot=(math.pi / 2, 0, 0))
    G([(.6, -ancho), (.95, -ancho), (1, -ancho * .82), (1, -.03), (.97, -.008), (.9, .006), (.78, .004), (.7, -.012), (.6, -.03)], goma, 56)
    G([(.83, .0055), (.86, .0075), (.89, .0065)], mat('filete', '#D9D4CC', rug=.7, grano=0), 56)
    for i in range(30):
        a = 2 * math.pi * i / 30
        caja((.022, ancho * .8, .01), (x + math.cos(a) * R * .992, y + ancho * .45, z + math.sin(a) * R * .992 - .005), goma, .003, rot=(0, -a + math.pi / 2, 0))
    G([(.71, -.03), (.71, .004), (.67, .008), (.62, -.012), (.52, -.03), (.36, -.018), (.33, -.03), (0, -.03)], mat('llanta', '#C9C6CF', rug=.28, metal=.85, grano=0))
    for i in range(10):       # las ventanitas de la llanta
        a = 2 * math.pi * i / 10
        disco(x + math.cos(a) * R * .52, y + .024, z + math.sin(a) * R * .52, R * .05, mat('hueco_n', '#0B0A12', rug=.9, grano=0), .012, 14, .002)
    G([(.34, -.03), (.33, 0), (.27, .022), (.12, .034), (0, .036)], cr)
    G([(.08, .034), (.075, .042), (0, .044)], mat('esmalte_r', '#8A1F2C', rug=.25, grano=0), 20)


def paso_rueda(x, y, R, m, m2):
    """la aleta: el hueco oscuro y su reborde, que hace de guardabarros"""
    arco = [math.pi * i / 16 for i in range(17)]
    prisma([(math.cos(a) * R * 1.13, math.sin(a) * R * 1.13) for a in arco] + [(-R * 1.13, -R * .3), (R * 1.13, -R * .3)], .02, (x, y - .004, R * 1.0), m2, eje='y', bisel=0)
    curva([(x + math.cos(a) * R * 1.17, y - .012, R + math.sin(a) * R * 1.17) for a in [-.12 + (math.pi + .24) * i / 12 for i in range(13)]], .028, m)


def linea(pts, r, m):
    """una junta o un filete: quebrada, sin redondear las esquinas"""
    o = curva(pts, r, m)
    for q in o.data.splines[0].bezier_points:
        q.handle_left_type = q.handle_right_type = 'VECTOR'
    return o


def coche(x, y, color, largo=3.5, faros=False):
    """utilitario redondeado de los setenta, de perfil: chapa con sus juntas, cromados, faros, espejo y ruedas de verdad"""
    k = largo / 3.5
    perfil = [(-1.72, .42), (-1.76, .6), (-1.74, .78), (-1.62, .92), (-1.2, 1.0), (-.95, 1.06), (-.64, 1.41), (-.3, 1.54), (.05, 1.57), (.35, 1.56), (.8, 1.45), (1.2, 1.1), (1.5, .99), (1.68, .86), (1.75, .68), (1.74, .5), (1.7, .4), (1.38, .34), (-1.4, .34)]
    pin = mat('coche' + color, color, rug=.24, grano=0)
    b = _principal(pin)
    b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = .8, .06
    o = prisma([(a * k, c_ * k) for a, c_ in perfil], 1.45 * k, (x, y, 0), pin, eje='y', bisel=.16 * k)
    o.modifiers['b'].segments, o.modifiers['b'].angle_limit = 5, math.radians(20)
    for p in o.data.polygons:
        p.use_smooth = True
    cr, ne, v = CROMO(), mat('junta_c', '#17141C', rug=.7, grano=0), mat('luna', '#26303A', rug=.05, grano=0)
    Y = y - .725 * k
    e = lambda q, f=0: [(x + a * k, Y - f, c_ * k) for a, c_ in q]
    # lunas con su goma y su cerco cromado, y un reflejo del cielo cruzado
    for q in ([(-.8, 1.08), (-.57, 1.355), (-.32, 1.45), (-.04, 1.465), (-.04, 1.08)], [(.06, 1.08), (.06, 1.465), (.34, 1.455), (.7, 1.36), (.98, 1.08)]):
        prisma([(a * k, c_ * k) for a, c_ in q], .03, (x, Y + .003, 0), v, eje='y', bisel=.012)
        linea(e(q + q[:1], .012), .013 * k, ne)
        linea(e([(a + (.018 if a < (q[0][0] + q[-2][0]) / 2 else -.018) * -1, c_ + (.016 if c_ > 1.2 else -.016)) for a, c_ in q] + [(q[0][0] - .018, q[0][1] - .016)], .014), .008 * k, cr)
        x0 = (q[0][0] + q[-1][0]) / 2
        prisma([((x0 - .02) * k, 1.1 * k), ((x0 + .06) * k, 1.1 * k), ((x0 + .2) * k, 1.4 * k), ((x0 + .12) * k, 1.4 * k)], .004, (x, Y - .014, 0), mat('reflejo', '#425264', rug=.2, grano=0), eje='y', bisel=0)
    # puertas y capós
    for q in ([(.02, 1.06), (.02, .46), (.06, .42)], [(.99, 1.06), (1.0, .82), (.86, .56), (.74, .42), (.06, .42)], [(-.84, 1.04), (-.78, .82), (-.62, .66)]):
        linea(e(q, -.002), .0055 * k, ne)
    linea(e([(-1.7, .64), (1.7, .64)], .006), .014 * k, cr)          # la moldura
    linea(e([(-.64, .372), (.67, .372)], .0), .018 * k, cr)
    for a, z in ((.12, .92), (-.68, .92)):          # tiradores
        caja((.17 * k, .035, .026), (x + a * k, Y - .024, z * k), cr, .01)
        disco(x + (a + .13) * k, Y - .008, z * k + .012, .014 * k, cr, .02, 14, .003)
    # parachoques, faros y pilotos
    for l in (-1, 1):
        o = prisma([(-.1, 0), (.1, 0), (.1, .13), (-.1, .13)], 1.5 * k, (x + l * 1.78 * k, y, .43 * k), cr, eje='y', bisel=.05)
    o = torno([(0, .05), (.07, .045), (.115, .02), (.135, -.01), (.15, -.01), (.155, -.08), (0, -.08)], (x + 1.69 * k, y - .5 * k, .77 * k), cr, 32, rot=(0, math.pi / 2 - .12, 0))
    o = torno([(0, .062), (.06, .055), (.108, .03), (.11, 0), (0, 0)], (x + 1.7 * k, y - .5 * k, .77 * k), mat('faro_c', '#FFF6DC', rug=.12, grano=0, luz=9 if (LUCES or faros) else .35, luzcolor='#FFE6B4'), 28, rot=(0, math.pi / 2 - .12, 0))
    caja((.1, .24, .15), (x - 1.72 * k, y - .56 * k, .7 * k), mat('piloto_r', '#B3141F', rug=.15, grano=0, luz=2.2 if LUCES else .15, luzcolor='#FF2A2A'), .035)
    caja((.09, .03, .05), (x + 1.42 * k, Y - .008, .75 * k), mat('inter', '#E8872A', rug=.2, grano=0, luz=.25, luzcolor='#FF9A30'), .015)
    # espejo, tapón y antena
    curva([(x + .93 * k, Y, 1.07 * k), (x + .95 * k, Y - .08, 1.12 * k)], .012, cr)
    esfera(.075 * k, (x + .955 * k, Y - .11, 1.14 * k), cr, (.62, .7, 1), 3)
    disco(x - 1.32 * k, Y + .004, .82 * k, .058 * k, pin, .016, 28, .004)
    aro(x - 1.32 * k, Y - .001, .82 * k, .062 * k, .004, ne, 28)
    curva([(x + 1.12 * k, y + .3 * k, 1.12 * k), (x + 1.02 * k, y + .3 * k, 1.75 * k)], .005, cr)
    R = .33 * k
    for px in (-1.05, 1.08):
        paso_rueda(x + px * k, Y + .012, R, pin, ne)
        rueda(x + px * k, Y - .025, R, R)
        rueda(x + px * k, y + .68 * k, R, R)
    curva([(x - 1.5 * k, y - .4 * k, .37 * k), (x - 1.83 * k, y - .4 * k, .355 * k)], .022, cr)


def mesa_terraza(x, y, sombrilla=None):
    torno([(0, 0), (.2, 0), (.2, .03), (.03, .06), (.03, .72), (.36, .73), (.36, .77), (0, .77)], (x, y, .16), HIERRO(), 28)
    for l in (-1, 1):
        cx = x + l * .62
        caja((.38, .38, .04), (cx, y, .16 + .44), MADERA(), .015)
        caja((.035, .36, .46), (cx + l * .18, y, .16 + .5), MADERA(), .015)
        for sx in (-1, 1):
            for sy in (-1, 1):
                caja((.03, .03, .45), (cx + sx * .16, y + sy * .16, .16), HIERRO(), .004)
    for px in (-.13, .12):
        torno([(0, 0), (.05, 0), (.06, .11), (.05, .11), (.045, .01), (0, .01)], (x + px, y - .05, .93), BLANCO(), 14)


# ---------------------------------------------------------------- la calle
ACERA = .16
F = 0.0          # línea de fachada
RECTOS = {}      # rectángulos donde la web pone texto o pantallas: (x0, x1, z0, z1, y)

# personas, árboles, plantas, casas, robot y suelo
for _f in ('piezas.py', 'tiendas.py', 'detalle.py'):
    exec(compile(open(os.path.join(AQUI, _f), encoding='utf-8').read(), _f, 'exec'))

if VISTA not in ('trastienda', 'cine', 'sastre') and CLASE not in ('puesto', 'camara', 'muestra') and not FIGURA:
    suelo()


def negocio_centro():
    """TU NEGOCIO: una planta, rótulo grande vacío, toldo violeta"""
    bx, w, h = 0, 7.2, 4.75
    huecos = [(-1.55, .42, 3.1, 2.15), (1.75, .1, 1.5, 2.55)] if not NOCHE else [(-1.55, .42, 3.1, 2.15), (1.75, .1, 1.5, 2.55)]
    muro(w, h, huecos, (bx, F, 0), CAL())
    cuerpo(bx, F, w, h, 6, CAL())
    caja((w + .02, .12, .42), (bx, F - .04, .0), PIEDRA2(), .015)
    cornisa(bx, F, h - .12, w + .1, PIEDRA(), .34, .3)
    caja((w - .3, .3, .35), (bx, F + .25, h + .2), CAL(), .02)
    # pilastras
    for l in (-1, 1):
        caja((.42, .12, h - .5), (bx + l * (w / 2 - .25), F - .05, .4), PIEDRA(), .02)
        caja((.54, .18, .14), (bx + l * (w / 2 - .25), F - .07, h - .32), PIEDRA(), .02)
    # rótulo vacío
    rx, rz, rw, rh = bx, 3.32, 5.7, .92
    caja((rw + .16, .1, rh + .16), (rx, F - .06, rz - .08), HIERRO(), .02)
    caja((rw, .06, rh), (rx, F - .13, rz), VIOLETA(), .012)
    RECTOS['rotulo'] = (rx - rw / 2, rx + rw / 2, rz, rz + rh, F - .16)
    for i in (-1.9, 0, 1.9):
        foco_rotulo(bx + i, F - .05, 4.42)
    toldo(bx, F - .02, 0, 3.2, 5.9, VIOLETA(), VIOLETA2(), 1.15, .42, 15)
    if CERRADO and (ESTADO != 'amanecer' or OP.get('CENTRO') == '0'):
        persiana(bx, F, -1.55, 3.1, 2.15, .42)
        persiana(bx, F, 1.75, 1.5, 2.55, .1)
    else:
        escaparate(bx, F, -1.55, 3.1, 2.15, .42, MADERA(), divisiones=2)
        puerta(bx, F, 1.75, 1.5, 2.55, MADERA())
        tu_tienda(bx, F)
    maceta(-3.35, F - .5, ACERA, .24, HOJA2)
    maceta(2.92, F - .5, ACERA, .24, HOJA2)


def peluqueria(bx=-6.45):
    w, h1, h = 5.6, 3.35, 6.6
    vs = [(-1.35, 4.2, 1.05, 1.75), (1.35, 4.2, 1.05, 1.75)]
    hu = [(-.85, .45, 2.9, 2.1), (1.75, .1, 1.15, 2.45)] + [(x, z, a, b) for x, z, a, b in vs]
    muro(w, h, hu, (bx, F, 0), ROSA())
    cuerpo(bx, F, w, h, 6, ROSA())
    caja((w + .02, .1, .45), (bx, F - .03, 0), PIEDRA(), .015)
    cornisa(bx, F, h1 + .12, w, CAL(), .16, .12)
    for x, z, a, b in vs:
        ventana(bx, F, x, z, a, b, BLANCO(), encendida=x > 0)
        balcon(bx, F, x, z, 1.75, PIEDRA())
        caja((a + .36, .1, .14), (bx + x, F - .04, z + b + .06), CAL(), .02)
        maceta(bx + x + .55, F - .4, z, .12, HOJA, mat('flor', '#E0486B', rug=.7, grano=0))
        maceta(bx + x + .22, F - .42, z, .1, HOJA2, mat('flor2', '#F4B9C6', rug=.7, grano=0))
    tejado(bx, F, h + .12, w + .1, 5)
    caja((4.7, .08, .56), (bx, F - .06, 2.78), mat('negro_rot', '#2A2233', rug=.5, grano=.03), .015)
    letras('PELUQUERÍA', (bx, F - .12, 3.05), .34, mat('oro', '#E8C98A', rug=.35, metal=.5, grano=0), 'Limelight', .05, 1.06, 4.2)
    if CERRADO:
        persiana(bx, F, -.85, 2.9, 2.1, .45)
        persiana(bx, F, 1.75, 1.15, 2.45, .1)
    else:
        escaparate(bx, F, -.85, 2.9, 2.1, .45, VERDE(), divisiones=2)
        puerta(bx, F, 1.75, 1.15, 2.45, VERDE())
        interior(bx, F, w, 2.7, 3, '#F3D9CC', '#8D8078', 90, cuadros_=0)
        for px in (-1.6, -.4):
            X = bx + px
            torno([(0, 0), (.26, 0), (.26, .04), (.06, .08), (.06, .45), (0, .45)], (X, F + 1.3, .16), mat('cromo', '#D8D6DC', rug=.2, metal=1, grano=0), 24)
            caja((.52, .5, .16), (X, F + 1.3, .58), ROJO(), .05)
            caja((.5, .14, .62), (X, F + 1.55, .72), ROJO(), .05)
            caja((.7, .04, 1.1), (X, F + 2.9, 1.0), mat('espejo', '#DDE6EA', rug=.05, metal=1, grano=0), .03)
            for l in (-1, 1):
                esfera(.035, (X + l * .4, F + 2.86, 1.75), mat('dicro', '#FFF0D2', grano=0, luz=9, luzcolor='#FFE2B4'), sub=2)
            caja((.8, .26, .05), (X, F + 2.8, .92), MADERA(), .01)
            for q, c in enumerate(('#E2628F', '#F3EDE1', '#7FA9A3')):
                bote(c, .045, .17)(X - .2 + q * .16, F + 2.78, .97)
        persona(bx + .42, F + 1.7, '#F3EDE1', pelo='#7A3B1E', falda='#2A2233', oficio='delantal')
        persona(bx - .4, F + 1.36, '#E9A13B', pelo='#20160F', falda='#3A3550', z=.17, giro=.25, peinado='tupe', pose='sentado')      # en el sillón
    # poste de barbero
    X = bx - 2.55
    torno([(0, 0), (.1, 0), (.12, .06), (.08, .1), (.08, .82), (.12, .86), (.1, .92), (0, 1.0)], (X, F - .2, 1.55), mat('cromo', '#D8D6DC', rug=.2, metal=1, grano=0), 20)
    for i in range(9):
        torno([(.086, 0), (.092, .02), (.092, .06), (.086, .08)], (X, F - .2, 1.66 + i * .082), [ROJO(), BLANCO(), AZUL()][i % 3], 20, rot=(.0, .32, 0))


def bar(bx=6.75):
    w, h1, h = 6.2, 3.4, 6.55
    vs = [(-1.9, 4.25, 1.0, 1.55), (0, 4.25, 1.0, 1.55), (1.9, 4.25, 1.0, 1.55)]
    hu = [(-1.35, .1, 2.6, 2.55), (1.5, .75, 2.2, 1.8)] + vs
    muro(w, h, hu, (bx, F, 0), ARENA())
    cuerpo(bx, F, w, h, 6, ARENA())
    # zócalo de azulejo
    caja((w + .02, .08, .7), (bx, F - .02, 0), mat('azulejo', '#2F6257', rug=.2, grano=.05), .015)
    caja((w + .04, .1, .06), (bx, F - .03, .7), CAL(), .01)
    for x, z, a, b in vs:
        ventana(bx, F, x, z, a, b, BLANCO(), alfeizar=CAL(), contra=VERDE(), encendida=x != 0)
        for q in range(3):
            maceta(bx + x - .3 + q * .3, F - .12, z, .075, HOJA2, mat('flor3', '#E9643B', rug=.7, grano=0))
    tejado(bx, F, h + .1, w + .1, 5)
    caja((5.3, .08, .62), (bx, F - .06, 2.86), VERDE(), .015)
    letras('Bar La Plaza', (bx, F - .12, 3.16), .42, mat('crema_l', '#F6E7C4', rug=.45, grano=0), 'OleoScript', .05, 1.0, 4.4)
    toldo(bx, F - .02, 0, 2.78, 5.5, ROJO(), VIOLETA2(), 1.0, .4, 13)
    if CERRADO:
        persiana(bx, F, -1.35, 2.6, 2.55, .1, VERDE())
        persiana(bx, F, 1.5, 2.2, 1.8, .75, VERDE())
    else:
        escaparate(bx, F, 1.5, 2.2, 1.8, .75, MADERA(), divisiones=2)
        puerta(bx, F, -1.98, 1.25, 2.55, MADERA())
        puerta(bx, F, -.7, 1.25, 2.55, MADERA(), cartel=False)
        interior(bx, F, w, 2.8, 3.2, '#F0CD98', '#8A5A3A', 140, '#FFDCAA', cuadros_=0, planta=0)
        mostrador(bx + 1.1, F + 1.9, 3.4, VERDE(), MADERA(), h=1.0)
        for q in range(2):
            caja((3.6, .26, .05), (bx + 1.0, F + 3.0, 1.42 + q * .46), MADERA(), .01)
            for i in range(15):
                botella(['#2F6257', '#9A3B24', '#D9A24A', '#7FA9A3'][(i * 3 + q) % 4])(bx - .6 + i * .23, F + 2.98, 1.47 + q * .46)
        caja((.62, .4, .42), (bx + 1.5, F + 1.95, 1.22), CROMO(), .04)         # la cafetera
        for l in (-.16, .16):
            curva([(bx + 1.5 + l, F + 1.72, 1.4), (bx + 1.5 + l, F + 1.62, 1.36)], .02, NEGRO())
        for x in (.2, 1.0, 2.3):
            torno([(0, 0), (.15, 0), (.15, .02), (.025, .05), (.025, .62), (.16, .64), (.16, .7), (0, .7)], (bx + x, F + 1.2, .16), ROJO(), 22)
        persona(bx + .55, F + 2.45, '#F3EDE1', pelo='#20160F', falda='#2F6257', oficio='delantal', peinado='barba')
        if GENTE:
            persona(bx + 2.35, F - 2.45, '#2F5A86', pelo='#20160F', falda='#5C5768')
            persona(bx - 1.0, F - 1.6, '#F3EDE1', pelo='#5B3A22', falda='#1F1B26')
    if not CERRADO or ESTADO == 'tarde':
        mesa_terraza(bx - 2.1, F - 2.1)
        mesa_terraza(bx + 1.6, F - 2.0)
    maceta(bx + 2.95, F - .5, ACERA, .22, HOJA)


def dental(bx=-12.55):
    w, h = 6.4, 9.3
    vs = [(x, z, 1.35, 1.6) for z in (4.05, 6.75) for x in (-2, 0, 2)]
    hu = [(-1.1, .35, 3.6, 2.3), (2.1, .1, 1.4, 2.55)] + vs
    m = mat('calclara', '#E9E4DA')
    muro(w, h, hu, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    caja((w + .02, .1, .35), (bx, F - .03, 0), PIEDRA2(), .015)
    for i, (x, z, a, b) in enumerate(vs):
        ventana(bx, F, x, z, a, b, AZUL(), alfeizar=PIEDRA(), encendida=i in (0, 2, 4))
        caja((a + .2, .06, .1), (bx + x, F - .02, z + b), PIEDRA(), .012)
    for z in (3.55, 6.3, h - .25):
        cornisa(bx, F, z, w + .04, PIEDRA(), .2, .14)
    caja((w - .3, .25, .5), (bx, F + .3, h), m, .02)
    caja((5.4, .08, .6), (bx, F - .06, 2.8), AZUL(), .02)
    letras('dental', (bx + .35, F - .12, 3.12), .44, BLANCO(), 'Comfortaa', .05, 1.1, 4)
    # muela del rótulo
    me = bpy.data.meshes.new('muela')
    q = [(-.17, .16), (-.2, .02), (-.15, -.1), (-.13, -.25), (-.07, -.26), (-.04, -.1), (0, -.07), (.04, -.1), (.07, -.26), (.13, -.25), (.15, -.1), (.2, .02), (.17, .16), (.08, .2), (0, .165), (-.08, .2)]
    o = prisma(q, .06, (bx - 1.42, F - .13, 3.12), BLANCO(), eje='y', bisel=.02)
    if CERRADO:
        persiana(bx, F, -1.1, 3.6, 2.3, .35)
        persiana(bx, F, 2.1, 1.4, 2.55, .1)
    else:
        escaparate(bx, F, -1.1, 3.6, 2.3, .35, BLANCO(), divisiones=3)
        puerta(bx, F, 2.1, 1.4, 2.55, BLANCO())
        interior(bx, F, w, 2.8, 3, '#DCE9EC', '#C9C4BC', 90, '#F3F6FF')
        mostrador(bx - .2, F + 1.9, 1.9, AZUL())
        persona(bx - .3, F + 2.5, '#7FB7BE', pelo='#2A1B12', oficio='bata')
        caja((.7, 1.2, .16), (bx - 2.2, F + 1.6, .62), AZUL(), .06)
        caja((.6, .16, .8), (bx - 2.2, F + 2.1, .75), AZUL(), .06)


def gimnasio(bx=13.35):
    w, h = 6.6, 8.9
    vs = [(x, 4.3, 1.5, 3.3) for x in (-2.05, 0, 2.05)]
    hu = [(-1.2, .3, 3.7, 2.45), (2.2, .1, 1.5, 2.6)] + vs
    m = ladrillo('ladrillo', '#B05A3C', '#9C4B31', '#CDB79E')
    muro(w, h, hu, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    caja((w + .02, .1, .32), (bx, F - .03, 0), PIEDRA2(), .015)
    for i, (x, z, a, b) in enumerate(vs):
        ventana(bx, F, x, z, a, b, HIERRO(), alfeizar=PIEDRA(), encendida=i != 1)
        for k in (.25, .5, .75):
            caja((a, .05, .035), (bx + x, F + .16, z + b * k), HIERRO(), .004)
        caja((a + .3, .08, .22), (bx + x, F - .03, z + b), PIEDRA(), .015)
    cornisa(bx, F, 3.72, w + .04, PIEDRA(), .22, .16)
    cornisa(bx, F, h - .1, w + .06, PIEDRA(), .32, .24)
    caja((5.6, .08, .68), (bx, F - .06, 2.9), HIERRO(), .015)
    letras('GIMNASIO', (bx, F - .12, 3.24), .42, mat('amar', '#F2C14B', rug=.45, grano=0), 'Anton', .05, 1.12, 4.6)
    if CERRADO:
        persiana(bx, F, -1.2, 3.7, 2.45, .3)
        persiana(bx, F, 2.2, 1.5, 2.6, .1)
    else:
        escaparate(bx, F, -1.2, 3.7, 2.45, .3, HIERRO(), divisiones=3)
        puerta(bx, F, 2.2, 1.5, 2.6, HIERRO())
        interior(bx, F, w, 2.85, 3, '#D8C9B4', '#4A4652', 90)
        for k in range(3):
            caja((2.6, .35, .06), (bx - 1.4, F + 1.9, .4 + k * .5), HIERRO(), .01)
            for q in range(5):
                X = bx - 2.4 + q * .5
                torno([(0, -.16), (.035, -.16), (.035, .16), (0, .16)], (X, F + 1.75, .56 + k * .5), CHAPA(), 10, rot=(0, math.pi / 2, 0))
                for l in (-1, 1):
                    torno([(0, -.045), (.1, -.045), (.1, .045), (0, .045)], (X + l * .13, F + 1.75, .56 + k * .5), mat('amar', '#F2C14B') if (q + k) % 3 == 0 else HIERRO(), 14, rot=(0, math.pi / 2, 0))


def taller(bx=-19.6):
    w, h = 7.4, 5.4
    m = OCRE()
    muro(w, h, [(-1.3, .02, 3.9, 2.95), (2.3, .1, 1.3, 2.5)], (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    cornisa(bx, F, h - .1, w + .06, PIEDRA(), .3, .22)
    caja((6.4, .08, .8), (bx, F - .06, 3.5), CAL(), .015)
    letras('TALLER', (bx, F - .12, 3.9), .5, ROJO(), 'SairaStencil', .05, 1.12, 5)
    if CERRADO:
        persiana(bx, F, -1.3, 3.9, 2.95, .02, AZUL())
        persiana(bx, F, 2.3, 1.3, 2.5, .1, AZUL())
    else:
        interior(bx, F, w, 3.1, 4, '#C9CDD2', '#77727C', 110)
        coche(bx - 1.2, F + 2.0, '#B93A32', 3.2)
        puerta(bx, F, 2.3, 1.3, 2.5, AZUL())
    for i in range(3):
        torno([(.14, -.09), (.3, -.09), (.33, -.05), (.33, .05), (.3, .09), (.14, .09), (.14, -.09)], (bx + 1.15, F - .55, .27 + i * .19), mat('goma', '#24212A', rug=.85, grano=0), 32)


def optica(bx=20.0):
    w, h = 6.4, 6.4
    m = CAL()
    vs = [(-1.6, 4.1, 1.05, 1.7), (1.6, 4.1, 1.05, 1.7)]
    muro(w, h, [(-1, .4, 3.4, 2.2), (2.1, .1, 1.2, 2.5)] + vs, (bx, F, 0), m)
    cuerpo(bx, F, w, h, 6, m)
    for x, z, a, b in vs:
        ventana(bx, F, x, z, a, b, MADERA(), encendida=x < 0)
        balcon(bx, F, x, z, 1.7, PIEDRA())
    tejado(bx, F, h + .1, w + .1, 5)
    caja((5.2, .08, .56), (bx, F - .06, 2.82), ROJO(), .015)
    letras('ÓPTICA', (bx, F - .12, 3.1), .36, BLANCO(), 'Federo', .05, 1.3, 4)
    if CERRADO:
        persiana(bx, F, -1, 3.4, 2.2, .4)
        persiana(bx, F, 2.1, 1.2, 2.5, .1)
    else:
        escaparate(bx, F, -1, 3.4, 2.2, .4, MADERA())
        puerta(bx, F, 2.1, 1.2, 2.5, MADERA())
        interior(bx, F, w, 2.8, 3, '#EFE3CF', '#A98A68', 90, cuadros_=1)
        surtido(bx - 1.2, F + 2.8, .95, 2.6, 3, .4, ['#B93A32', '#F3EDE1', '#2F5A86', '#C9A24E'], 5)
        mostrador(bx - .9, F + 1.5, 1.7, ROJO())


def monta_calle():
    # separadores: medianeras para que no haya rendijas entre edificios
    for x in (-3.62, 3.64, -9.3, 9.95, -15.8, 16.7):
        caja((.3, 5.4, 4.4), (x, F + 3.4, 0), PIEDRA2(), .01)

    negocio_centro()
    peluqueria()
    bar()
    dental()
    gimnasio()
    taller()
    optica()

    # mobiliario urbano
    for x in (-3.62, 3.62, -15.7, 16.6):
        farola(x, F - 2.75)
    arbol(-8.86, F - 2.5, 3.9, 1.16)
    arbol(9.85, F - 2.6, 4.1, 1.18, HOJA2)
    arbol(-22.6, F - 2.5, 3.9, 1.2, HOJA2)
    arbol(23, F - 2.5, 3.9, 1.2)
    if GENTE:
        coche(-12.6, F - 4.75, '#7FA9A3', 3.7)
    if ESTADO == 'amanecer':
        persona(.15, F - 1.5, '#8A1FF0', pelo='#2A1B12', falda='#3A3550')
        robot(-1.35, F - 1.6, k=1.0)
    if not CERRADO and GENTE:
        persona(-5.0, F - 2.2, '#D99A55', pelo='#2A1B12', movil=True)
        persona(-1.75, F - 5.7, '#B93A32', pelo='#D9A24A', falda='#3A3550', z=.012)
        persona(-1.15, F - 5.75, '#7FB7BE', pelo='#D9A24A', alto=1.12, falda='#2F5A86', z=.012)
        persona(10.9, F - 2.0, '#DDA08D', pelo='#8C8790', falda='#5C5768')
        persona(2.2, F - 1.35, '#E7CFA6', pelo='#20160F', falda='#2F6257', movil=True)
    # banco
    for k in range(3):
        caja((1.7, .11, .05), (-7.4, F - 2.55 + k * .15, .6), MADERA(), .012)
    for k in range(2):
        caja((1.7, .05, .12), (-7.4, F - 2.12, .78 + k * .17), MADERA(), .012)
    for l in (-.7, .7):
        caja((.05, .5, .46), (-7.4 + l, F - 2.38, .16), HIERRO(), .01)


# ---------------------------------------------------------------- los locales de cada oficio (7 m de fachada, de noche y encendidos)
CROMO = lambda: mat('cromo', '#D8D6DC', rug=.2, metal=1, grano=0)
NEGRO = lambda: mat('negro_rot', '#2A2233', rug=.5, grano=.03)
CREMA = lambda: mat('crema_l', '#F6E7C4', rug=.45, grano=0)
AMAR = lambda: mat('amar', '#F2C14B', rug=.45, grano=0)
ROSAF = lambda: mat('rosaf', '#E2628F', rug=.45, grano=.03)
TURQ = lambda: mat('turq', '#2E9C98', rug=.5, grano=.04)
SALVIA = lambda: mat('salvia', '#A9B9A0')
LILA = lambda: mat('lila', '#B9A3D6')
CELESTE = lambda: mat('celeste', '#A9C4DB')
def marca_rect(nombre, x0, x1, z0, z1, y):
    RECTOS[nombre] = (x0, x1, z0, z1, y)


def neon(nombre, color, luz=5):
    return mat('neon' + nombre, color, grano=0, luz=luz, luzcolor=color)


def acabado_local(w, h, m, marco, h_rot, z_rot, hueco, pta, tol, remate):
    """lo que hace de una pared con agujeros una fachada: pilastras en los bordes, el cajón del rótulo con su moldura y la placa de la puerta"""
    claro = mat(m.name + '_pil', tono(COLOR.get(m.name, '#D8CDBB'), 1.07), rug=.85, grano=.2) if not m.name.startswith('ladrillo') else PIEDRA()
    alto = h - (.12 if remate != 'tejado' else .1)
    for l in (-1, 1):
        X = l * (w / 2 - .15)
        caja((.26, .06, alto - .34), (X, F - .02, .34), claro, .012)
        caja((.31, .09, .16), (X, F - .025, .34), claro, .015)
        caja((.31, .1, .1), (X, F - .025, 3.5 if h > 4.5 else alto - .3), claro, .015)
    # el cajón del rótulo: cornisa arriba, listón abajo y los dos testeros
    a, y = w - 1.0, F
    prisma([(0, 0), (-.13, 0), (-.15, .025), (-.19, .04), (-.19, .065), (0, .085)], a + .14, (0, y, z_rot + h_rot), marco, bisel=.005)
    if not tol:
        prisma([(0, 0), (-.12, 0), (-.13, .02), (-.12, .045), (0, .045)], a + .06, (0, y, z_rot - .045), marco, bisel=.005)
    for l in (-1, 1):
        caja((.05, .125, h_rot + .02), (l * (a / 2 + .02), y - .055, z_rot - .01), marco, .01)
    # entre el escaparate y la puerta, la placa del horario y el timbre
    izq, der = hueco[0] + hueco[1] / 2, pta[0] - pta[1] / 2
    if der - izq > .38:
        X = (izq + der) / 2
        caja((.2, .016, .27), (X, F - .012, 1.42), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), .008)
        caja((.18, .02, .25), (X, F - .014, 1.43), mat('placa_h', '#F7F1E4', rug=.5, grano=0), .006)
        for i, b in enumerate((.12, .13, .1, .13, .08)):
            caja((b, .004, .012 if i else .022), (X, F - .025, 1.625 - i * .038), mat('tinta_c', '#2A2233', rug=.6, grano=0), 0)
        caja((.07, .018, .12), (X, F - .012, 1.22), HIERRO(), .008)
        disco(X, F - .024, 1.285, .016, mat('laton', '#C9A24E'), .014, 14, .003)


def local(m, h, rotulo, hueco, pta, vs=(), remate='cornisa', tol=None, marco=None, pared='#EADFCB', suelo='#A98A68', divs=2, zocalo=None,
          tipo='sencilla', luz=92, tono='#FFDDAE', marco_v=None, dentro=None, h_rot=.62, z_rot=2.88, fondo_rot=None, focos=2, w=7.0, entre=3.0):
    """fachada completa: rotulo = (texto, letra, alto, material de la letra, ancho máximo); hueco = (x, ancho, z, alto); pta = (x, ancho, alto).
    dentro: lo que cambia en la sala (ver interior(), en tiendas.py)
    entre: metros de un foco del rótulo a otro (más, si una tilde queda detrás)"""
    marco = marco or MADERA()
    x, a, z, b = hueco
    hu = [(x, z, a, b), (pta[0], .1, pta[1], pta[2])] + [(q[0], q[1], q[2], q[3]) for q in vs]
    muro(w, h, hu, (0, F, 0), m)
    cuerpo(0, F, w, h, 6, m)
    caja((w, .1, zocalo[1] if zocalo else .34), (0, F - .03, 0), zocalo[0] if zocalo else PIEDRA2(), .015)
    escaparate(0, F, x, a, b, z, marco, divisiones=divs)
    puerta(0, F, pta[0], pta[1], pta[2], marco)
    interior(0, F, w, max(z + b, pta[2]) + .15, 3.2, pared, suelo, luz, tono, **(dentro or {}))
    for i, q in enumerate(vs):
        enc = i % 2 == (len(vs) // 2) % 2
        if tipo == 'contra':
            ventana(0, F, q[0], q[1], q[2], q[3], marco_v or BLANCO(), alfeizar=CAL(), contra=marco, encendida=enc)
        else:
            ventana(0, F, q[0], q[1], q[2], q[3], marco_v or BLANCO(), alfeizar=None if tipo == 'balcon' else PIEDRA(), encendida=enc)
        if tipo == 'balcon':
            balcon(0, F, q[0], q[1], q[2] + .6, PIEDRA())
            maceta(q[0] + q[2] * .32, F - .4, q[1], .12, HOJA, mat('flor', '#E0486B', rug=.7, grano=0))
            maceta(q[0] - q[2] * .3, F - .42, q[1], .1, HOJA2)
    if remate == 'tejado':
        tejado(0, F, h + .1, w, 5)
    elif remate == 'peto':
        cornisa(0, F, h - .2, w, PIEDRA(), .24, .18)
        caja((w, .28, .5), (0, F + .2, h), m, .02)
    else:
        cornisa(0, F, h - .12, w, PIEDRA(), .32, .26)
    if len(vs):
        cornisa(0, F, 3.62, w, PIEDRA(), .16, .12)
    txt, fuente, alto, ml, ancho = rotulo
    if not ml.name.startswith('neon'):       # letras de caja con luz propia, para que se lean de noche
        v = COLOR.get(ml.name, '#F6E7C4')
        r_, g_, b_ = lin(v)[:3]
        if .2126 * r_ + .7152 * g_ + .0722 * b_ > .22:
            ml = mat('luzrot' + v, v, grano=0, luz=1.5, luzcolor=v)
        else:       # letra oscura sobre rótulo claro: se ilumina el rótulo, no la letra
            fondo_rot = mat('rotluz' + fondo_rot.name, COLOR.get(fondo_rot.name, '#FBF6EC'), rug=.5, grano=0, luz=.55 if LUCES else .12, luzcolor=COLOR.get(fondo_rot.name, '#FBF6EC'))
    caja((w - 1.0, .08, h_rot), (0, F - .06, z_rot), fondo_rot or NEGRO(), .015)
    acabado_local(w, h, m, marco, h_rot, z_rot, hueco, pta, tol, remate)
    letras(txt, (0, F - .12, z_rot + h_rot / 2), alto, ml, fuente, .05, 1.06, ancho)
    for i in range(focos):
        foco_rotulo((i - (focos - 1) / 2) * entre, F - .05, z_rot + h_rot + .06)
    if tol:
        toldo(0, F - .02, 0, z_rot - .08, w - .9, tol[0], tol[1], .95, .36, 13)


def balda(x, y, z, a, cosas, m=None):
    caja((a, .3, .04), (x, y, z), m or MADERA(), .008)
    n = len(cosas)
    for i, c in enumerate(cosas):
        c(x - a / 2 + a * (i + .5) / n, y - .03, z + .04)


def frasco(color, r=.09, h=.3):
    def f(x, y, z):
        prisma([(-r, .008), (-r + .008, 0), (r - .008, 0), (r, .008), (r, h * .5), (r * .6, h * .62), (-r * .6, h * .62), (-r, h * .5)], r * 1.2, (x, y, z), mat('fr' + color, color, rug=.07, grano=0), eje='y', bisel=.012)
        torno([(0, h * .6), (r * .42, h * .6), (r * .42, h * .64), (r * .34, h * .65), (r * .34, h * .7), (r * .55, h * .72), (r * .58, h * .75), (r * .58, h * .97), (r * .52, h), (0, h)], (x, y, z), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 20)
        caja((r * 1.1, .004, h * .22), (x, y - r * .61, z + h * .14), mat('etiq', '#F7F1E4', rug=.6, grano=0), .001)
        caja((r * .7, .004, h * .03), (x, y - r * .63, z + h * .25), mat('laton', '#C9A24E'), 0)
    return f


def libro(color, h=.3, g=.07):
    def f(x, y, z):
        caja((g, .2, h), (x, y, z), mat('lib' + color, color, rug=.6, grano=.03), .008)
        for s in (.12, .8):         # los nervios del lomo y el título
            caja((g * 1.02, .204, h * .025), (x, y, z + h * s), mat('dorado_l', '#E2C27A', rug=.4, metal=.5, grano=0), 0)
        caja((g * .55, .206, h * .3), (x, y, z + h * .38), mat('libt' + color, tono(color, 1.55), rug=.6, grano=0), 0)
    return f


def lampara(x, y, z, m, r=.17):
    torno([(0, 0), (r, 0), (r * .35, .2), (.012, .22), (.012, 2), (0, 2)], (x, y, z), m, 24)
    esfera(.05, (x, y, z + .01), mat('bombilla2', '#FFE3B0', grano=0, luz=14, luzcolor='#FFD49A'), sub=2)


def perro(x, y, color='#C98F55', k=1.0, z=.16):
    m = mat('perro' + color, color, rug=.7, grano=.1)
    o = esfera(.2 * k, (x, y, z + .33 * k), m, (1.65, .8, .85), 4)
    esfera(.12 * k, (x - .3 * k, y - .01, z + .45 * k), m, (1, .9, 1.35), 4)
    with grupo('cabeza'):
        esfera(.15 * k, (x - .36 * k, y - .03, z + .58 * k), m, (1, .95, 1), 4)
        esfera(.075 * k, (x - .47 * k, y - .08, z + .54 * k), mat('hocico', '#F3E6D2', rug=.6, grano=0), sub=3)
        esfera(.026 * k, (x - .54 * k, y - .09, z + .565 * k), NEGRO(), sub=2)
        for l in (-1, 1):
            esfera(.06 * k, (x - .33 * k + l * .09 * k, y - .06 + (l > 0) * .1, z + .66 * k), mat('oreja' + color, '#7A4E2A', rug=.7, grano=.1), (.7, .6, 1.5), 3)
            esfera(.018 * k, (x - .42 * k + l * .05 * k, y - .155 * k, z + .62 * k), mat('ojo', '#241A1E', rug=.3, grano=0), sub=2)
    for dx in (-.2, .2):
        for dy in (-.08, .08):
            torno([(0, 0), (.05 * k, 0), (.045 * k, .3 * k), (0, .3 * k)], (x + dx * k, y + dy, z), m, 14)
    with grupo('cola'):
        torno([(0, 0), (.042 * k, 0), (.052 * k, .08 * k), (.046 * k, .2 * k), (.024 * k, .27 * k), (0, .285 * k)], (x + .27 * k, y, z + .4 * k), m, 16, rot=(0, .5, 0))


def hueco_transparente():
    """material que deja un agujero en la imagen: la web pone detrás su pantalla y lo de delante la tapa"""
    m = bpy.data.materials.new('hueco')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0], o.inputs[0])
    return m


def esc_trastienda():
    y = 2.2
    pared = mat('pared_t', '#6B466E', varia=.05)
    caja((8, .1, 4), (0, y, -.4), pared, 0)
    caja((8, .06, .95), (0, y - .05, -.1), mat('friso', '#46284C', rug=.6, grano=.08), .01)
    for i in range(-10, 11):
        caja((.012, .02, .9), (i * .36, y - .085, -.1), mat('friso2', '#321A38', rug=.6, grano=0), 0)
    caja((8, .1, .06), (0, y - .07, .85), mat('friso', '#46284C'), .015)
    # mesa
    caja((3.7, 1.0, .07), (0, 1.25, .71), MADERA(), .015)
    caja((3.6, .06, .3), (0, .85, .41), MADERA(), .01)
    # monitor con la pantalla hueca
    W, H, Z = 2.08, 1.17, .99
    for (a, b, px, pz) in ((W + .09, .045, 0, -.045), (W + .09, .045, 0, H), (.045, H, -W / 2 - .0225, 0), (.045, H, W / 2 + .0225, 0)):
        caja((a, .07, b), (px, 1.4, Z + pz), mat('monitor', '#1B1530', rug=.3, grano=0), .008)
    caja((W, .01, H), (0, 1.4, Z), hueco_transparente(), 0)
    caja((.34, .05, .2), (0, 1.5, .78), mat('monitor', '#1B1530'), .01)
    torno([(0, 0), (.3, 0), (.3, .015), (.05, .03), (0, .03)], (0, 1.42, .78), mat('monitor', '#1B1530'), 40)
    marca_rect('pantalla', -W / 2, W / 2, Z, Z + H, 1.4)
    # teclado, ratón, taza, libreta
    caja((.86, .26, .025), (-.05, .98, .78), BLANCO(), .01)
    for f in range(4):
        for i in range(14):
            caja((.048, .046, .014), (-.45 + i * .0615, .9 + f * .058, .803), mat('tecla', '#E4DEF0', rug=.5, grano=0), .004)
    esfera(.06, (.6, .97, .79), BLANCO(), (.75, 1.15, .5), 3)
    torno([(0, 0), (.055, 0), (.062, .12), (.055, .12), (.05, .012), (0, .012)], (-.78, 1.0, .78), mat('viol_t', '#B032F2', rug=.4, grano=0), 28)
    caja((.3, .22, .03), (.98, 1.0, .78), mat('libreta', '#B93A32', rug=.6, grano=.03), .006, rot=(0, 0, -.2))
    caja((.012, .17, .012), (1.0, .98, .815), AMAR(), .003, rot=(0, 0, .5))
    # flexo encendido
    torno([(0, 0), (.12, 0), (.12, .02), (.02, .035), (.013, .05), (.013, .5), (0, .5)], (-1.46, 1.35, .78), HIERRO(), 28)
    caja((.02, .02, .42), (-1.46, 1.35, 1.272), HIERRO(), .004, rot=(0, .5, 0))
    torno([(.03, .13), (.06, .1), (.15, -.04), (.155, -.05), (.14, -.04), (.05, .08), (0, .1)], (-1.27, 1.33, 1.62), mat('viol_t', '#B032F2', rug=.4, grano=0), 32)
    esfera(.05, (-1.27, 1.33, 1.6), mat('bombilla', '#FFE3B0', grano=0, luz=26, luzcolor='#FFD9A0'), sub=3)
    luz_punto((-1.27, 1.31, 1.54), 26, '#FFC680', .06)
    # planta, reloj a las 23:41, corcho con notas
    maceta(1.42, 1.35, .78, .13, HOJA)
    torno([(0, -.02), (.2, -.02), (.2, .02), (0, .02)], (-1.6, y - .1, 2.12), HIERRO(), 48, rot=(math.pi / 2, 0, 0))
    torno([(0, -.01), (.18, -.01), (.18, .01), (0, .01)], (-1.6, y - .125, 2.12), CREMA(), 48, rot=(math.pi / 2, 0, 0))
    for ang, l, g in ((math.radians((11 + 41 / 60) * 30), .09, .016), (math.radians(41 * 6), .14, .011)):
        caja((g, .008, l), (-1.6, y - .145, 2.12), HIERRO(), 0, rot=(0, ang, 0))
    caja((.62, .03, .5), (1.6, y - .08, 1.86), MADERA(), .01)
    caja((.56, .02, .44), (1.6, y - .1, 1.89), mat('corcho', '#C99A63', rug=.95, grano=.6, esc_grano=60), .005)
    for i, (dx, dz, c) in enumerate(((-.16, .24, '#FFFFFF'), (.05, .22, '#F2C14B'), (.17, .06, '#FFFFFF'), (-.08, .05, '#C9A2FF'))):
        caja((.13, .006, .13), (1.6 + dx, y - .116, 1.9 + dz), mat('nota' + c, c, rug=.8, grano=0), 0, rot=(0, (i - 1.5) * .06, 0))
    # la luz que da la pantalla
    luz_area((0, 1.3, 1.6), 1.9, 1.1, 9, '#CDB6FF', rot=(math.radians(-90), 0, 0))
    luz_area((-1.5, -3.2, 3.4), 3, 2, 60, '#FFCFA8', rot=(math.radians(52), 0, math.radians(-18)))
    luz_area((3.2, .2, 2.6), 1.6, 1.6, 11, '#C77BFF', rot=(math.radians(64), 0, math.radians(58)))


def esc_escaparate(alto=''):
    W, H, Z = (2.7, 4.8, .62) if alto else (5.6, 2.94, .62)      # como las capturas de las webs de ejemplo: 9:16 (el vídeo vertical) o 960 x 504
    m = mat('fach_e', '#6E4672', varia=.05)
    muro(16, 7, [(0, Z, W, H)], (0, F, 0), m, .35)
    caja((16, .1, .4), (0, F - .04, 0), mat('zoc_e', '#4A2D52'), .015)
    for (a, b, px, pz) in ((W + .3, .15, 0, -.15), (W + .3, .15, 0, H), (.15, H, -W / 2 - .075, 0), (.15, H, W / 2 + .075, 0)):
        caja((a, .22, b), (px, F - .03, Z + pz), MADERA(), .02)
    caja((W + .5, .34, .08), (0, F - .08, Z - .2), PIEDRA(), .015)
    caja((W, .01, H), (0, F + .02, Z), hueco_transparente(), 0)
    marca_rect('escaparate', -W / 2, W / 2, Z, Z + H, F + .02)
    for x in (-.75, .75) if alto else (-1.9, 0, 1.9):
        foco_rotulo(x, F - .05, Z + H + .42)
    luz_area((0, F - .1, Z + H / 2), W * .9, H * .9, 70, '#EADFFF', rot=(math.radians(90), 0, 0))
    # miran al escaparate, de espaldas a nosotros. Son bajitos y van a la derecha: así no tapan el titular de la web de detrás
    robot(.72 if alto else 1.3, F - 1.6, k=.8, giro=math.pi - .12)
    persona(1.42 if alto else 2.05, F - 1.55, '#D99A55', pelo='#4A2F22', falda='#2F5A86', alto=1.12, giro=math.pi + .22)
    perro(-1.2 if alto else -2.75, F - 1.7, k=.95)
    for x in () if alto else (-3.75, 3.75):
        farola(x, F - 2.75)


def furgoneta():
    antes = set(col.objects)
    X, Y = 1.25, F - 5.0
    b = mat('furgo', '#FFF6EC', rug=.3, grano=0)
    _principal(b).inputs['Coat Weight'].default_value = .6
    p = [(-2.55, .5), (-2.6, .75), (-2.58, 2.3), (-2.4, 2.5), (.95, 2.5), (1.3, 2.38), (1.95, 1.5), (2.45, 1.32), (2.62, 1.05), (2.62, .55), (2.5, .42), (-2.45, .42)]
    o = prisma(p, 1.8, (X, Y, 0), b, eje='y', bisel=.14, liso=True)
    o.modifiers['b'].segments = 5; o.modifiers['b'].angle_limit = math.radians(20)
    yy, cr = Y - .905, CROMO()
    ne, gr = mat('junta_c', '#17141C', rug=.7, grano=0), mat('plast', '#3A3644', rug=.55, grano=.05)
    caja((5.12, .03, .2), (X, yy, .62), VIOLETA(), .008)
    v = mat('luna', '#26303A', rug=.05, grano=0)
    q = [(1.02, 1.5), (1.02, 2.2), (1.24, 2.2), (1.78, 1.5)]
    prisma(q, .04, (X, yy, 0), v, eje='y', bisel=.02)
    linea([(X + a, yy - .022, c_) for a, c_ in q + q[:1]], .016, ne)
    prisma([(1.12, 1.54), (1.2, 1.54), (1.42, 1.9), (1.34, 1.9)], .004, (X, yy - .024, 0), mat('reflejo', '#425264', rug=.2, grano=0), eje='y', bisel=0)
    # las juntas de la puerta, el carril de la corredera y sus bisagras: por fuera de donde va el nombre
    linea([(X + .92, yy - .003, 2.36), (X + .92, yy - .003, .5)], .0075, ne)
    linea([(X + .92, yy - .003, 2.3), (X + 1.3, yy - .003, 2.3), (X + 1.9, yy - .003, 1.5), (X + 1.94, yy - .003, 1.05), (X + 1.4, yy - .003, .86), (X + 1.36, yy - .003, .5)], .0065, ne)
    linea([(X - 2.42, yy - .003, 2.36), (X - 2.42, yy - .003, .5)], .0075, ne)
    linea([(X - 2.4, yy - .006, .92), (X + .84, yy - .006, .92)], .014, gr)
    linea([(X - 2.5, yy + .03, 2.47), (X + 1.0, yy + .03, 2.47)], .016, b)
    for a in (1.08, .77):
        caja((.2, .045, .035), (X + a, yy - .02, 1.3), cr, .012)
    for z in (.78, 1.2, 1.9):
        caja((.05, .03, .11), (X - 2.44, yy - .008, z), b, .01)
    caja((4.9, .06, .13), (X, yy + .01, .4), gr, .03)
    # morro: parachoques, faro, intermitente, piloto de atrás, espejo y limpiaparabrisas
    for l, a in ((1, 2.62), (-1, 2.6)):
        prisma([(-.1, 0), (.1, 0), (.1, .24), (-.1, .24)], 1.84, (X + l * a, Y, .4), gr, eje='y', bisel=.06)
    torno([(0, .05), (.09, .045), (.14, .02), (.16, -.01), (.175, -.01), (.18, -.1), (0, -.1)], (X + 2.55, Y - .62, .95), cr, 36, rot=(0, math.pi / 2 - .1, 0))
    torno([(0, .064), (.08, .056), (.132, .03), (.134, 0), (0, 0)], (X + 2.555, Y - .62, .95), mat('faro', '#FFF2D6', grano=0, luz=10, luzcolor='#FFE2B0'), 32, rot=(0, math.pi / 2 - .1, 0))
    caja((.13, .03, .06), (X + 2.28, yy - .004, 1.12), mat('inter', '#E8872A', rug=.2, grano=0, luz=.25, luzcolor='#FF9A30'), .015)
    caja((.06, .1, .42), (X - 2.575, Y - .82, 1.0), mat('piloto_r', '#B3141F', rug=.15, grano=0, luz=2.2 if LUCES else .15, luzcolor='#FF2A2A'), .02)
    curva([(X + 1.72, yy, 1.58), (X + 1.76, yy - .12, 1.66)], .016, gr)
    caja((.09, .06, .3), (X + 1.77, yy - .16, 1.56), gr, .025)
    marca_rect('furgoneta', X - 2.3, X + .75, 1.02, 2.22, yy)
    for px in (-1.6, 1.75):
        paso_rueda(X + px, yy + .008, .4, gr, ne)
        rueda(X + px, yy - .035, .4, .4)
        rueda(X + px, Y + .85, .4, .4)
    luz_area((X - .4, Y - 5.5, 4.6), 5, 2.4, 330, '#FFE3C2', rot=(math.radians(58), 0, 0))
    for o in set(col.objects) - antes:
        o['furgo'] = 1


def esc_reparto():
    m = mat('fach_e', '#6E4672', varia=.05)
    muro(18, 7, [(-2.9, .1, 2.6, 2.7)], (0, F, 0), m, .35)
    caja((18, .1, .4), (0, F - .04, 0), mat('zoc_e', '#4A2D52'), .015)
    interior(-2.9, F, 3.3, 2.9, 3, '#EADFCB', '#A98A68', 1, '#FFDDAE')
    luz_area((-2.9, F + 1.4, 2.7), 1.8, 1.6, 90, '#FFD9A3')
    persiana(0, F, -2.9, 2.6, .95, 1.85)
    for k in range(3):
        caja((2.3, .4, .05), (-2.9, F + 2.6, .5 + k * .55), MADERA(), .01)
        for i in range(5):
            caja((random.uniform(.26, .38), .3, random.uniform(.2, .36)), (-3.8 + i * .46, F + 2.55, .55 + k * .55), mat(['carton', 'carton2'][i % 2], ['#C99A63', '#B58550'][i % 2], rug=.85, grano=.2), .012)
    toldo(0, F - .02, -2.9, 3.1, 3.2, VIOLETA(), VIOLETA2(), .95, .36, 9)
    # reparto: carretilla con cajas y quien la lleva
    persona(-2.75, F - 1.9, '#8A1FF0', pelo='#2A1B12', falda='#2A2233')
    for i, (a, h) in enumerate(((.62, .42), (.54, .36), (.4, .3))):
        z = .24 + sum((.42, .36, .3)[:i])
        caja((a, .5, h), (-2.0 + i * .02, F - 2.0, z), mat(['carton', 'carton2'][i % 2], ['#C99A63', '#B58550'][i % 2], rug=.85, grano=.2), .015)
        caja((a + .004, .1, h + .004), (-2.0 + i * .02, F - 2.0, z), mat('cinta', '#8A1FF0', rug=.3, grano=0), .01)
    caja((.5, .5, .04), (-2.0, F - 2.0, .2), CHAPA(), .01)
    farola(-4.25, F - 2.75)
    if PIEZA != 'fondo':
        furgoneta()
    if PIEZA == 'furgo':
        for o in list(col.objects):
            if o.type != 'LIGHT' and not o.get('furgo'):
                o.hide_render = True


def esc_cine():
    """cine de verano: la pantalla (hueca, 16:9) en la plaza y el público de espaldas"""
    caja((30, 16, .1), (0, -5, -.1), PIEDRA2(), 0)
    for i in range(-14, 15):
        caja((.014, 16, .004), (i * 1.1, -5, 0), mat('junta_p', '#6F6478', rug=.9), 0)
    for j in range(12):
        caja((30, .014, .004), (0, 1.5 - j * 1.1, 0), mat('junta_p', '#6F6478'), 0)
    m = mat('fach_e', '#6E4672', varia=.05)
    vs = [(x, 1.5, 1.0, 1.7) for x in (-4.3, 4.3)]
    muro(16, 8, vs, (0, 1.2, 0), m, .35)
    for i, q in enumerate(vs):
        ventana(0, 1.2, q[0], q[1], q[2], q[3], CAL(), alfeizar=PIEDRA(), encendida=i == 0)
        maceta(q[0] + .3, 1.05, 1.5, .1, HOJA)
    W, H, Z = 5.6, 3.15, .95
    for (a, b, px, pz) in ((W + .24, .12, 0, -.12), (W + .24, .12, 0, H), (.12, H, -W / 2 - .06, 0), (.12, H, W / 2 + .06, 0)):
        caja((a, .1, b), (px, 0, Z + pz), MADERA(), .015)
    caja((W, .01, H), (0, 0, Z), hueco_transparente(), 0)
    for l in (-1, 1):
        caja((.12, .12, 4.3), (l * (W / 2 + .2), .05, 0), MADERA(), .015)
        caja((.7, .9, .12), (l * (W / 2 + .2), .05, 0), MADERA(), .02)
    marca_rect('pantalla', -W / 2, W / 2, Z, Z + H, 0)
    # guirnalda de bombillas, del poste a los lados
    for l in (-1, 1):
        for i in range(1, 9):
            t = i / 8
            x, z = l * (3.0 + t * 3.0), 4.25 - .75 * math.sin(math.pi * t * .92) + t * .5
            caja((.012, .012, .09), (x, -.1, z), HIERRO(), 0)
            esfera(.055, (x, -.1, z - .03), mat('bombilla3', '#FFE3B0', grano=0, luz=9, luzcolor='#FFC980'), sub=3)
        cable = bpy.data.curves.new('cable', 'CURVE')
        cable.dimensions = '3D'
        cable.bevel_depth = .009
        hilo = cable.splines.new('POLY')
        hilo.points.add(40)
        for j, p in enumerate(hilo.points):
            t = j / 40
            p.co = (l * (3.0 + t * 3.0), -.1, 4.335 - .75 * math.sin(math.pi * t * .92) + t * .5, 1)
        cable.materials.append(HIERRO())
        col.objects.link(bpy.data.objects.new('cable', cable))
        luz_punto((l * 4.4, -.5, 3.7), 42, '#FFC680', .3)
    # público: sillas de tijera y figuras de espaldas
    ropa = ['#B93A32', '#E8C98A', '#2E9C98', '#8A1FF0', '#D99A55', '#7FB7BE', '#E2628F']
    pelo = ['#2A1B12', '#7A3B1E', '#D9A24A', '#20160F', '#5B3A22', '#8C8790', '#7A3B1E']
    for i, x in enumerate((-3.45, -2.35, -1.25, 0.0, 1.3, 2.4, 3.5)):
        nino = i == 4
        persona(x, -3.6, ropa[i], pelo=pelo[i], alto=1.15 if nino else 1.62, z=-.12 if nino else -.38, giro=math.pi + x * .05)      # hacia la pantalla
        for z in (.52, .7):
            caja((.62, .04, .11), (x, -3.95, z), MADERA(), .02)
        for l in (-1, 1):
            caja((.05, .05, .84), (x + l * .29, -3.93, 0), MADERA(), .01)
        caja((.6, .5, .05), (x, -3.65, .42), MADERA(), .015)
    # la luz que devuelve la pantalla sobre el público
    luz_area((0, -.15, Z + H / 2), W * .9, H * .9, 130, '#D9CCFF', rot=(math.radians(-90), 0, 0))


# ---------------------------------------------------------------- figuras sueltas: las mueve la web con el paso del día
# lado: hacia dónde caminan (-1 izquierda, 1 derecha); miran un poco hacia allí. De cada una salen dos posturas: con los pies juntos y a
# media zancada (nombre2); la web las alterna mientras andan
FIGURAS = {
    'ana': (-1, lambda **o: persona(0, 0, '#D99A55', pelo='#2A1B12', movil=True, z=0, **o)),
    'leo': (1, lambda **o: persona(0, 0, '#E7CFA6', pelo='#20160F', falda='#2F6257', z=0, **o)),
    'abuela': (-1, lambda **o: persona(0, 0, '#DDA08D', pelo='#8C8790', falda='#5C5768', alto=1.56, z=0, oficio='dentro', **o)),
    'vecino': (1, lambda **o: persona(0, 0, '#2F5A86', pelo='#20160F', falda='#5C5768', z=0, **o)),
    'madre': (1, lambda **o: persona(0, 0, '#B93A32', pelo='#D9A24A', falda='#3A3550', z=0, **o)),
    'nino': (1, lambda **o: persona(0, 0, '#7FB7BE', pelo='#D9A24A', alto=1.12, falda='#2F5A86', z=0, **o)),
}
FIGURAS = {n + s: (lado, partial(hace, pose=pose, giro=0)) for n, (lado, hace) in FIGURAS.items() for s, pose in (('', 'quieta'), ('2', 'anda'))}


def figuras():
    """todas de una vez, cada una en su grupo; luego se renderizan por turnos (FIGURA=todas)"""
    with grupo('coche'):
        coche(0, F - 4.75, '#7FA9A3', 3.7)
    for n, (lado, hace) in FIGURAS.items():
        with grupo(n):
            hace()
        e = eje(n, (0, 0, 0))
        e.rotation_euler.z = math.radians(48 * lado)      # casi de perfil: van calle abajo, pero se les ve la cara
        e.location = (0, F - 3.0, ACERA)
    for n, z in (('piso_coche', 0), ('piso', ACERA)):
        with grupo(n):
            q = caja((60, 9, .02), (0, F - 4.5, z - .02), BLANCO(), 0)
            q.is_shadow_catcher = True


# ---------------------------------------------------------------- lo que se mueve en cada oficio
def mueve():
    """(zona en metros: x0, x1, z0, z1, y) · segundos que dura · estados, uno por fotograma · qué hacer con cada estado.
    El primer fotograma es siempre la imagen quieta. Los estados repetidos se renderizan una sola vez."""
    sen = lambda n: [round(math.sin(2 * math.pi * i / n), 3) for i in range(n)]
    if VISTA == 'portada':      # el robot saluda
        e = eje('saludo', (-1.35 + .3, F - 1.6, ACERA + .6))
        def f(v): e.rotation_euler.y = .3 * v
        return (-1.2, -.52, .45, 1.55, F - 1.6), 1.0, sen(8), f
    if OFICIO == 'gimnasio':
        e = eje('saco', (2.35, F + 1.6, 2.66))
        def f(v): e.rotation_euler.y = .17 * v
        return (1.72, 3.08, .12, 2.62, F), 2.2, sen(16), f
    if OFICIO == 'autoescuela':     # la primera clase: arranca, se cala y vuelve
        e = eje('coche', (-.5, F - 4.75, .3))
        av = [0, .02, .08, .17, .27, .33, .34, .34, .34, .33, .29, .22, .14, .07, .02, 0]
        ca = [0, .012, .02, .02, .01, -.045, .03, -.018, .008, 0, -.006, -.008, -.006, -.003, 0, 0]
        def f(i): e.location.x = -.5 + av[i]; e.rotation_euler.y = -ca[i]
        return (-2.5, 1.95, -.75, 2.0, F - 5.4), 2.4, list(range(16)), f
    if OFICIO == 'restaurante':     # pasa el camarero
        with grupo('camarero'):
            persona(0, 0, '#F3EDE1', pelo='#5B3A22', falda='#1F5540', z=0, oficio='delantal', pose='habla')
            torno([(0, 0), (.2, 0), (.22, .02), (0, .02)], (.26, -.12, 1.02), CROMO(), 28)
            esfera(.05, (.2, -.18, 1.0), mat('piel#E7B48F', '#E7B48F', rug=.55), sub=2)
            for dx in (-.07, .08):
                torno([(0, 0), (.035, 0), (.05, .13), (.045, .13), (.03, .01), (0, .01)], (.26 + dx, -.12, 1.04), mat('vino', '#8C2F3A', rug=.15, grano=0), 14)
        e = eje('camarero', (0, 0, 0))
        def f(i):
            x = -1.05 + 4.55 * i / 19
            e.location = (x, F + 2.35, .16 + .09 * abs(math.sin(math.pi * i / 2.5)))
            e.rotation_euler = (0, .05 * math.sin(math.pi * i / 2.5), .35)
        return (-.62, 3.02, .77, 2.63, F), 2.3, list(range(20)), f
    if OFICIO == 'peluqueria':      # el poste gira: las franjas suben
        aros = GRUPOS['aros']
        def f(i):
            for n, o in enumerate(aros):
                o.location.z = 1.46 + ((n + i / 3) % 9) * .082
        return (3.03, 3.42, 1.3, 2.42, F - .2), .9, list(range(9)), f
    if OFICIO == 'fisioterapia':    # bota la pelota
        e = eje('pelota', (.15, F + 1.2, .16))
        n = 12
        def f(v):       # altura del bote (0-1, ida y vuelta) y cuánto se aplasta: solo al caer, que el primero tiene que ser la foto
            u, a = v
            e.location.z = .16 + .95 * 4 * u * (1 - u)
            e.scale = (1 + a * .6, 1 + a * .6, 1 - a)
        return (-.42, 1.12, .12, 2.05, F + 1.2), .98, [(round(min(i / n, 1 - i / n), 4), 0) for i in range(n)] + [(0, .15)], f
    if OFICIO == 'dental':
        e = eje('muela', (-2.1, F + 1.0, 1.42))
        def f(v): e.rotation_euler = (0, .07 * v, .55 * v)
        return (-2.86, -1.36, .5, 2.2, F + 1.0), 2.0, sen(16), f
    if OFICIO == 'veterinaria':     # el perro mueve la cola
        x, k = .9, 1.25
        e = eje('cola', (x + .27 * k, F - 1.6, .16 + .4 * k)); h = eje('cabeza', (x - .3 * k, F - 1.62, .16 + .45 * k))
        def f(v): e.rotation_euler.y = .5 * v; h.rotation_euler.y = .07 * v
        return (.0, 1.62, .1, 1.45, F - 1.6), .55, sen(8), f
    if OFICIO == 'academia':        # escribe A, B y C en la pizarra
        tapa = caja((1.2, .02, .5), (0, F + 2.965, 1.55), mat('pizarra', '#20302C', rug=.8), 0)
        tapa.visible_shadow = False
        def f(i): tapa.location.x = .6 + (40, -2.3, -1.873, -1.63)[i]      # el borde izquierdo: sin tapa, antes de la A, entre A y B, entre B y C
        return (-2.34, -1.16, 1.5, 2.1, F + 3.0), 2.6, [0, 1, 2, 3, 0, 0], f
    if OFICIO == 'optica':          # las gafas guiñan
        n = next(x for x in MATS['neonguino'].node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        luz = n.inputs['Emission Strength'].default_value
        def f(v): n.inputs['Emission Strength'].default_value = luz * v
        return (-1.9, 1.5, 3.3, 5.0, F - .3), 2.4, [1, 1, 1, 1, 1, .02, 1, .02, .02, 1, 1, 1], f
    if OFICIO == 'taller':          # baja y sube el elevador
        e = eje('elevador', (0, 0, 0))
        b = [0, .04, .14, .28, .42, .52, .56, .56]
        def f(v): e.location.z = -v
        return (-3.12, .92, .05, 2.74, F), 3.2, b + b[::-1], f
    if OFICIO == 'escuela':         # los niños saltan, uno y otro
        a, b = eje('nino', (.3, F + 1.5, .16)), eje('nina', (.75, F + 1.7, .16))
        def f(i):
            sube = lambda u: max(0, 4 * u * (1 - u)) if 0 < u < 1 else 0
            a.location.z = .16 + .32 * sube(i / 6); b.location.z = .16 + .32 * sube((i - 6) / 6)
        return (.02, 1.02, .42, 1.72, F), 1.3, list(range(12)), f


# el resto de la calle: los edificios de cada página y las tiendas con los colores de su web de ejemplo
exec(compile(open(os.path.join(AQUI, 'barrio.py'), encoding='utf-8').read(), 'barrio.py', 'exec'))
exec(compile(open(os.path.join(AQUI, 'ronda.py'), encoding='utf-8').read(), 'ronda.py', 'exec'))      # la ronda de Seguridad y Calidad
exec(compile(open(os.path.join(AQUI, 'fallos.py'), encoding='utf-8').read(), 'fallos.py', 'exec'))      # los cinco fallos de nightwere.html

if FIGURA:
    figuras()
elif OFICIO:
    globals()['of_' + OFICIO]()
elif SITIO:
    monta_sitio(SITIO)
elif CALLE:
    monta_calle()
else:
    globals()['esc_' + CLASE](*[CUAL] if CUAL else [])

# ---------------------------------------------------------------- luz
w = bpy.data.worlds.new('w')
esc.world = w
w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
AMB = {'dia': ('#D3DEFA', .78), 'tarde': ('#C98FB0', .55), 'amanecer': ('#E8BFC4', .6), 'noche2': ('#4350C0', .2)}.get(ESTADO, ('#3A3B86', .16))
if VISTA == 'trastienda':
    AMB = ('#9A6BB8', .35)
bg.inputs[0].default_value = lin(AMB[0])
bg.inputs[1].default_value = AMB[1]
# lo que ven los reflejos (cromados, latón, cristal, asfalto) no es un color liso: abajo la calle, en el horizonte las luces y arriba el cielo
nt = w.node_tree
tc, sp, rp, lp, mx, b2 = (nt.nodes.new('ShaderNode' + q) for q in ('TexCoord', 'SeparateXYZ', 'ValToRGB', 'LightPath', 'MixShader', 'Background'))
nt.links.new(tc.outputs['Generated'], sp.inputs[0])
mr = nt.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = -1, 1
nt.links.new(sp.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs[0], rp.inputs[0])
REFLEJO = {'dia': ('#8A7C6C', '#FFF3DC', '#A9C4F5', 1.0), 'amanecer': ('#7A5A55', '#FFD2A0', '#B0A5D8', .8), 'tarde': ('#5A3F4A', '#FFB070', '#8A7AB8', .7)}.get(ESTADO, ('#2B2232', '#E8B482', '#4A4C8A', .42))
e = rp.color_ramp.elements
e[0].position, e[0].color = .42, lin(REFLEJO[0])
e[1].position, e[1].color = .82, lin(REFLEJO[2])
q = e.new(.53); q.color = lin(REFLEJO[1])
q = e.new(.62); q.color = lin(mezcla(REFLEJO[1], REFLEJO[2], .6))
nt.links.new(rp.outputs[0], b2.inputs[0]); b2.inputs[1].default_value = REFLEJO[3]
nt.links.new(lp.outputs['Is Glossy Ray'], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], next(o for o in nt.nodes if o.type == 'OUTPUT_WORLD').inputs[0])
SOL = {'dia': ('#FFEBCB', 5.6, 36, -52), 'tarde': ('#FF9A5C', 3.4, 13, -62), 'amanecer': ('#FFC08A', 3.6, 17, 58), 'noche2': ('#8C9BFF', .22, 48, -38)}.get(ESTADO, ('#8FA3FF', .34 if VISTA != 'trastienda' else 0, 50, 35))
s = bpy.data.lights.new('sol', 'SUN')
s.color = lin(SOL[0])[:3]
s.energy = SOL[1]
s.angle = math.radians(1.2 if not NOCHE else 4)
so = bpy.data.objects.new('sol', s)
col.objects.link(so)
elev, azi = math.radians(SOL[2]), math.radians(SOL[3])
# el sol viene de delante (-y), por la izquierda (azi < 0) y de arriba
d = Vector((math.sin(azi) * math.cos(elev), -math.cos(azi) * math.cos(elev), math.sin(elev)))
so.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()

if VIVA and SITIO:      # el edificio de la página es el protagonista: una luz cálida suave, como de escenario
    for l in (-1, 1):
        luz_area((l * 3.2, F - 7.5, 6.4), 2.0, 1.4, 230, '#FFD2A0', rot=Vector((l * -3.0, 7.5, -4.2)).to_track_quat('-Z', 'Y').to_euler())
elif VIVA and TIENDA:   # los locales van en fila: a todos les llega la misma luz, de lado a lado
    luz_area((0, F - 7.5, 6.4), 6.8, 1.4, 330, '#FFD2A0', rot=Vector((0, 7.5, -4.0)).to_track_quat('-Z', 'Y').to_euler())

# ---------------------------------------------------------------- cámara nivelada con desplazamiento
VISTAS = {  # ancho del encuadre en metros sobre la fachada, alto, centro x, base z
    'portada': (36.0, 12.9, 0, -2.75),
    'movil': (11.2, 11.6, 0, -2.75),
    'oficio': (7.0, 9.0, 0, -1.05),       # justo el ancho del local: puestos en fila forman una calle
    'trastienda': (4.2, 2.7, 0, .32),
    'escaparate': (9.6, 5.6, 0, -.95),
    'escaparate:alto': (4.05, 7.2, 0, -.62),      # para el vídeo vertical
    'reparto': (10.4, 5.2, 0, -1.5),
    'cine': (10.0, 5.6, 0, -.95),
    'sitio': (36.0, 12.9, 0, -2.75),
    'tienda': (7.0, 12.9, 0, -2.75),
    **VISTAS_BARRIO,
}
AW, AH, CX, BZ = VISTAS.get(VISTA) or VISTAS[CLASE]
D, HC = (44, 9.5) if CALLE else (30, 3.2) if OFICIO else (9, 1.75) if VISTA == 'trastienda' else CAMARAS_BARRIO.get(CLASE, (26, 2.6))
cam = bpy.data.cameras.new('cam')
co = bpy.data.objects.new('cam', cam)
col.objects.link(co)
co.location = (CX, F - D, HC)
co.rotation_euler = (math.pi / 2, 0, 0)
cam.sensor_fit = 'HORIZONTAL'
cam.sensor_width = 36
cam.lens = 36 * D / AW
cam.shift_y = (BZ + AH / 2 - HC) / AW
cam.clip_end = 200
esc.camera = co
esc.render.resolution_x = ANCHO
esc.render.resolution_y = round(ANCHO * AH / AW)
esc.render.film_transparent = True

esc.render.engine = 'CYCLES'
cy = esc.cycles
cy.samples = MUESTRAS
cy.use_adaptive_sampling = True
cy.adaptive_threshold = .03
cy.use_denoising = True
cy.max_bounces = 6
cy.diffuse_bounces = 3
cy.glossy_bounces = 3
cy.transparent_max_bounces = 8
cy.sample_clamp_indirect = 4
cy.caustics_reflective = cy.caustics_refractive = False
esc.render.use_persistent_data = False
esc.view_settings.view_transform = 'AgX'
try:
    esc.view_settings.look = 'AgX - Medium High Contrast'
except TypeError as e:
    print(e)
esc.view_settings.exposure = {'dia': .15, 'tarde': .35, 'noche0': .9, 'noche1': .55, 'noche2': .5, 'amanecer': .3}[ESTADO] + (.35 if not CALLE else 0)
esc.render.image_settings.file_format = 'PNG'
esc.render.image_settings.color_mode = 'RGBA'
esc.render.filepath = os.path.abspath(SALIDA)

# rectángulos en tanto por uno de la imagen: [izquierda, arriba, derecha, abajo]
def en_imagen(r):
    x0, x1, z0, z1, y = r
    k = D / (D + y - F)
    px = lambda x: .5 + (x - CX) * k / AW
    pz = lambda z: 1 - ((HC + (z - HC) * k) - BZ) / AH
    return [round(v, 5) for v in (px(x0), pz(z1), px(x1), pz(z0))]


json.dump({'proporcion': AW / AH, **{n: en_imagen(r) for n, r in RECTOS.items()}}, open(os.path.splitext(os.path.abspath(SALIDA))[0] + '.json', 'w'))
print('OBJETOS', len(bpy.data.objects))


def borde(x0, y0, x1, y1):
    """renderiza solo ese trozo (tanto por uno, desde arriba a la izquierda); lo de fuera queda transparente"""
    r = esc.render
    r.use_border, r.use_crop_to_border = True, False
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0


if FIGURA:
    base, W, H = os.path.splitext(os.path.abspath(SALIDA))[0], esc.render.resolution_x, esc.render.resolution_y
    fichas = {}
    for n in [x for x in ('coche', *FIGURAS) if FIGURA == 'todas' or x.startswith(FIGURA)]:
        for g, os_ in GRUPOS.items():
            for o in os_:
                o.hide_render = g not in (n, 'piso_coche' if n == 'coche' else 'piso')
        es = n == 'coche'
        y, z = (F - 4.75, 0) if es else (F - 3.0, ACERA)
        x0, y0, x1, y1 = en_imagen((-2.3 if es else -.6, 9 if ESTADO == 'tarde' else 4.6 if es else 3.4, -.9, 1.9, y))
        px = [math.floor(x0 * W), math.floor(y0 * H), min(W, math.ceil(x1 * W)), min(H, math.ceil(y1 * H))]
        borde(px[0] / W, px[1] / H, px[2] / W, px[3] / H)
        esc.render.use_crop_to_border = True
        esc.render.filepath = f'{base}-{n}.png'
        bpy.ops.render.render(write_still=True)
        # dónde pisa (en píxeles de su recorte) y cuántos píxeles mide un metro a esa distancia
        fichas[n] = {'caja': px, 'pie': [.5 * W - px[0], en_imagen((0, 1, z, z + 1, y))[3] * H - px[1]], 'metro': W / AW * D / (D + y - F)}
    json.dump(fichas, open(base + '.json', 'w'))
elif MOVER:
    zona, dura, estados, aplica = mueve()
    W, H = esc.render.resolution_x, esc.render.resolution_y
    x0, y0, x1, y1 = en_imagen(zona)
    # en píxeles justos, para que la tira encaje sobre la imagen quieta sin moverse ni medio
    px = [max(0, math.floor(x0 * W)), max(0, math.floor(y0 * H)), min(W, math.ceil(x1 * W)), min(H, math.ceil(y1 * H))]
    borde(px[0] / W, px[1] / H, px[2] / W, px[3] / H)
    esc.render.use_persistent_data = True
    unicos = list(dict.fromkeys(estados))
    base = os.path.splitext(os.path.abspath(SALIDA))[0]
    for n, v in enumerate(unicos):
        aplica(v)
        esc.render.filepath = f'{base}-{n:02d}.png'
        bpy.ops.render.render(write_still=True)
    json.dump({'caja': px, 'imagen': [W, H], 'dura': dura, 'orden': [unicos.index(v) for v in estados]}, open(base + '.json', 'w'))
else:
    esc.render.use_persistent_data = len(ZONAS) > 1
    for n, z in enumerate(ZONAS):
        if z:
            borde((z[0] - CX) / AW + .5, 1 - (z[3] - BZ) / AH, (z[1] - CX) / AW + .5, 1 - (z[2] - BZ) / AH)
        if n:
            esc.render.filepath = f'{os.path.splitext(os.path.abspath(SALIDA))[0]}-{n + 1}.png'
        bpy.ops.render.render(write_still=True)
