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
FIGURA = OP.get('FIGURA', '')           # «todas»: cada figura sola con su sombra, transparente (ver FIGURAS)
MOVER = OP.get('MOVER') == '1'          # los fotogramas de lo que se mueve en un oficio, o el saludo del robot (ver mueve())
ZONA = [float(v) for v in OP['ZONA'].split(',')] if 'ZONA' in OP else None     # renderiza solo x0,x1,z0,z1 (metros en la fachada)
LUCES = ESTADO in ('noche1', 'tarde')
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
    c.bevel_depth = .006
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


def cuarto(x, z, w, h, y=.55, encendida=None):
    """lo que se ve tras una ventana: de día penumbra, de noche luz cálida en algunas"""
    global VENTANAS_ENC
    if encendida is None:
        encendida = random.random() < .62
    if NOCHE and LUCES and encendida:
        tono = random.choice(['#FFC271', '#FFB45C', '#FFD08F'])
        m = mat('cuarto_luz' + tono, tono, grano=0, luz=random.choice([2.2, 2.9]), luzcolor=tono)
    elif ESTADO == 'tarde' and encendida:
        m = mat('cuarto_tarde', '#FFC271', grano=0, luz=1.4, luzcolor='#FFB968')
    else:
        m = mat('cuarto_osc', '#37414F' if not NOCHE else '#151525', grano=0)
    caja((w + .3, .04, h + .3), (x, y, z - .15), m, 0)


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


def ventana(bx, y, x, z, w, h, marco, tipo='sencilla', alfeizar=None, contra=None, encendida=None):
    """bx = centro del edificio; y = cara de la fachada"""
    g = .06
    X = bx + x
    dy = y
    for (tx, tz, px, pz) in [(w, g, 0, 0), (w, g, 0, h - g), (g, h, -w / 2 + g / 2, 0), (g, h, w / 2 - g / 2, 0), (g * .8, h, 0, 0)]:
        caja((tx, .08, tz), (X + px, dy + .16, z + pz), marco, .008)
    if h > 1.3:
        caja((w, .05, g * .7), (X, dy + .16, z + h * .68), marco, .006)
    caja((w, .015, h), (X, dy + .17, z), cristal(), 0)
    prev = len(col.objects)
    cuarto(X, z, w, h, y=dy + .6, encendida=encendida)
    for l in (-1, 1):
        me = cortina(0, 0, w, h, l)
        pon(me, 'cortina', (X, dy, z), mat('visillo', '#F2EBDD', rug=.95, grano=0), liso=True)
    if alfeizar:
        caja((w + .22, .2, .07), (X, dy - .05, z - .07), alfeizar, .015)
    if contra:
        for l in (-1, 1):
            cx = X + l * (w / 2 + w * .24)
            caja((w * .44, .05, h), (cx, dy - .035, z), contra, .01)
            for i in range(int(h / .13)):
                caja((w * .36, .03, .05), (cx, dy - .065, z + .08 + i * .13), contra, .006, rot=(.5, 0, 0)) if .08 + i * .13 < h - .1 else None


def balcon(bx, y, x, z, w, m_losa, prof=.62):
    X = bx + x
    caja((w, prof, .12), (X, y - prof / 2, z - .12), m_losa, .025)
    caja((w - .16, prof - .1, .07), (X, y - prof / 2 + .04, z - .19), m_losa, .02)
    r = .013
    alto = .92
    for zz, gg in ((.08, .03), (alto, .045)):
        caja((w - .06, gg, gg), (X, y - prof + .05, z + zz), HIERRO(), .006)
        for l in (-1, 1):
            caja((gg, prof - .06, gg), (X + l * (w / 2 - .05), y - prof / 2, z + zz), HIERRO(), .006)
    n = int((w - .06) / .115)
    me = None
    for i in range(n + 1):
        px = X - (w - .1) / 2 + (w - .1) * i / n
        if me is None:
            o = torno([(0, 0), (r, 0), (r, .36), (.026, .42), (r, .48), (r, alto), (0, alto)], (px, y - prof + .05, z), HIERRO(), 8)
            me = o.data
        else:
            pon(me, 'barrote', (px, y - prof + .05, z), liso=True)


def maceta(x, y, z, r=.16, planta=HOJA, flor=None):
    torno([(0, 0), (r * .72, 0), (r, r * 1.5), (r * 1.08, r * 1.5), (r * 1.08, r * 1.75), (r * .9, r * 1.75), (r * .85, r * 1.5), (0, r * 1.5)], (x, y, z), TEJA(), 20)
    esfera(r * 1.45, (x, y, z + r * 2.5), planta(), (1, 1, .95), 4, r * .9)
    if flor:
        for i in range(9):
            a, b = random.random() * 6.28, random.random() * 1.2
            q = r * 1.75
            esfera(r * .2, (x + q * math.cos(a) * math.cos(b), y + q * math.sin(a) * math.cos(b) * .8 - .02, z + r * 2.5 + q * math.sin(b)), flor, sub=2)


def toldo(bx, y, x, z, w, m1, m2, vuelo=1.25, cae=.55, n=None):
    n = n or max(5, int(w / .42) | 1)
    a = w / n
    for i in range(n):
        m = m1 if i % 2 == 0 else m2
        cx = bx + x - w / 2 + a * (i + .5)
        prisma([(0, 0), (-vuelo, -cae), (-vuelo, -cae - .025), (0, -.03)], a, (cx, y, z), m, bisel=0)
        # faldón de ondas
        pts = [(-a / 2, 0), (-a / 2, -.16)] + [(a / 2 * math.cos(t), -.16 - .11 * math.sin(t)) for t in [math.pi - math.pi * k / 10 for k in range(1, 10)]] + [(a / 2, -.16), (a / 2, 0)]
        prisma(pts, .022, (cx, y - vuelo, z - cae), m, eje='y', bisel=0)
    caja((w, .05, .05), (bx + x, y - vuelo + .02, z - cae - .03), HIERRO(), .01)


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
    caja((w - .02, prof, .2), (bx, y + prof / 2 + .02, h - .2), PIEDRA2(), .015)


def escaparate(bx, y, x, w, h, z=.42, marco=None, pared='#E8DFD0', suelo='#B89B78', divisiones=2, prof=2.6):
    X = bx + x
    g = .07
    for (tx, tz, px, pz) in [(w, g, 0, 0), (w, g, 0, h - g), (g, h, -w / 2 + g / 2, 0), (g, h, w / 2 - g / 2, 0)] + [(g * .7, h, -w / 2 + w * i / divisiones, 0) for i in range(1, divisiones)]:
        caja((tx, .1, tz), (X + px, y + .14, z + pz), marco, .01)
    caja((w, .015, h), (X, y + .15, z), cristal(), 0)


def interior(bx, y, w, h, prof, pared, suelo, luz=60, color='#FFE2B8'):
    caja((w - .5, .05, h), (bx, y + prof, 0), mat('int' + pared, pared, grano=.05), 0)
    for l in (-1, 1):
        caja((.05, prof, h), (bx + l * (w / 2 - .3), y + prof / 2 + .2, 0), mat('int' + pared, pared, grano=.05), 0)
    caja((w - .5, prof, .06), (bx, y + prof / 2 + .25, .1), mat('su' + suelo, suelo, rug=.5, grano=.04), 0)
    caja((w - .5, prof, .06), (bx, y + prof / 2 + .25, h - .06), mat('techo', '#EFE9DF', grano=0), 0)
    if not CERRADO or OFICIO or bx == 0:
        luz_area((bx, y + prof * .5, h - .12), w * .6, prof * .6, luz * (.8 if ESTADO == 'dia' else 1.6), color, abajo=True)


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


def puerta(bx, y, x, w, h, m, vidrio=True):
    X = bx + x
    g = .1
    for (tx, tz, px, pz) in [(w, g * 1.6, 0, .1), (w, g, 0, h - g), (g, h - .1, -w / 2 + g / 2, .1), (g, h - .1, w / 2 - g / 2, .1)]:
        caja((tx, .07, tz), (X + px, y + .16, pz), m, .01)
    if vidrio:
        caja((w, .015, h - .1), (X, y + .16, .1), cristal(), 0)
        caja((w, .06, .34), (X, y + .16, .1), m, .01)
    else:
        caja((w, .06, h - .1), (X, y + .17, .1), m, .01)
        for zz in (.35, 1.25):
            caja((w * .62, .03, .72), (X, y + .13, zz), m, .02)
    torno([(0, 0), (.018, 0), (.018, .42), (0, .42)], (X + w / 2 - .17, y + .08, 1.0), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 10)


def foco_rotulo(x, y, z):
    """brazo de cisne con pantalla"""
    c = bpy.data.curves.new('brazo', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = .017
    s = c.splines.new('BEZIER')
    s.bezier_points.add(2)
    for p, co in zip(s.bezier_points, [(0, 0, 0), (0, -.28, .22), (0, -.5, .02)]):
        p.co = co
        p.handle_left_type = p.handle_right_type = 'AUTO'
    c.materials.append(HIERRO())
    o = bpy.data.objects.new('brazo', c)
    col.objects.link(o)
    o.location = (x, y, z)
    torno([(.02, .1), (.05, .08), (.13, -.02), (.135, -.03), (.12, -.02), (.04, .06), (0, .07)], (x, y - .5, z), HIERRO(), 20)
    if LUCES:
        esfera(.045, (x, y - .5, z + .01), mat('bombilla', '#FFE3B0', grano=0, luz=30, luzcolor='#FFD9A0'), sub=2)
        l = bpy.data.lights.new('foco', 'SPOT')
        l.energy = 55
        l.spot_size = 2.1
        l.spot_blend = .9
        l.color = lin('#FFDDB0')[:3]
        l.shadow_soft_size = .06
        q = bpy.data.objects.new('foco', l)
        col.objects.link(q)
        q.location = (x, y - .5, z - .03)
        q.rotation_euler = (math.radians(24), 0, 0)


def farola(x, y, alto=4.1):
    torno([(0, 0), (.2, 0), (.2, .12), (.13, .2), (.13, .55), (.075, .7), (.055, 1.0), (.045, alto - .5), (.08, alto - .46), (.05, alto - .4), (.05, alto - .12), (.1, alto - .06), (0, alto - .06)], (x, y, .16), HIERRO(), 20)
    # farol de cuatro caras, más ancho por arriba
    z = alto + .1
    me = bpy.data.meshes.new('farol')
    bm = bmesh.new()
    a = [bm.verts.new((sx * .1, sy * .1, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    b = [bm.verts.new((sx * .17, sy * .17, .42)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(a)
    bm.to_mesh(me)
    bm.free()
    enc = mat('farol_on', '#FFE2B0', grano=0, luz=9, luzcolor='#FFCB82') if LUCES else mat('farol_off', '#E9E3D4', rug=.2, grano=0)
    pon(me, 'farol', (x, y, z + .02), enc)
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        caja((.022, .022, .43), (x + sx * .14, y + sy * .14, z + .02), HIERRO(), 0, rot=(-sy * .16, sx * .16, 0))
    torno([(0, 0), (.26, 0), (.25, .05), (.1, .2), (.035, .24), (.045, .29), (0, .34)], (x, y, z + .45), HIERRO(), 4, rot=(0, 0, math.pi / 4))
    if LUCES:
        luz_punto((x, y - .25, z + .2), 150 if NOCHE else 60, '#FFC274', .12)


def arbol(x, y, alto=3.6, r=1.15, m=HOJA):
    torno([(0, 0), (.13, 0), (.09, .25), (.07, alto - r), (.05, alto - r * .4), (0, alto - r * .4)], (x, y, .12), MADERA(), 12)
    for dx, dy, dz, k in ((0, 0, 0, 1), (.55, -.1, -.25, .68), (-.55, .05, -.2, .7), (.15, -.35, .42, .66), (-.2, .2, .5, .6)):
        esfera(r * k, (x + dx * r, y + dy * r, .12 + alto - r * .35 + dz * r), m(), (1, .95, .86), 5, r * .32)
    # alcorque
    for (tx, ty, px, py) in ((1.0, .08, 0, -.46), (1.0, .08, 0, .46), (.08, 1.0, -.46, 0), (.08, 1.0, .46, 0)):
        caja((tx, ty, .05), (x + px, y + py, .14), PIEDRA2(), .01)


def persona(x, y, ropa, piel='#E7B48F', pelo='#4A2F22', alto=1.68, z=.16, movil=False, falda=None):
    """figurita de madera torneada"""
    k = alto / 1.68
    m = mat('ropa' + ropa, ropa, rug=.7, grano=.08)
    b = falda or '#3A3550'
    torno([(0, 0), (.2 * k, 0), (.215 * k, .04), (.2 * k, .5 * k), (.19 * k, .56 * k), (0, .56 * k)], (x, y, z), mat('ropa' + b, b, rug=.7, grano=.08), 28)
    torno([(0, .55 * k), (.21 * k, .55 * k), (.225 * k, .62 * k), (.215 * k, .95 * k), (.17 * k, 1.16 * k), (.07 * k, 1.24 * k), (0, 1.24 * k)], (x, y, z), m, 28)
    esfera(.185 * k, (x, y, z + 1.42 * k), mat('piel' + piel, piel, rug=.55, grano=.04), sub=4)
    for l in (-1, 1):
        esfera(.021 * k, (x + l * .062 * k, y - .176 * k, z + 1.415 * k), mat('ojo', '#241A1E', rug=.3, grano=0), sub=2)
    # pelo: casquete por detrás y por arriba
    esfera(.2 * k, (x, y + .035 * k, z + 1.455 * k), mat('pelo' + pelo, pelo, rug=.8, grano=.3), (1, .95, .96), 4)
    if movil:
        caja((.1, .02, .17), (x + .14 * k, y - .26 * k, z + .95 * k), mat('movil', '#1B1626', rug=.3, grano=0), .01, rot=(-.35, 0, 0))
        esfera(.055 * k, (x + .15 * k, y - .22 * k, z + .97 * k), mat('piel' + piel, piel, rug=.55), sub=2)


def coche(x, y, color, largo=3.5, faros=False):
    """utilitario redondeado de los setenta, de perfil"""
    k = largo / 3.5
    perfil = [(-1.72, .42), (-1.75, .72), (-1.62, .92), (-1.2, 1.0), (-.92, 1.06), (-.62, 1.42), (-.3, 1.55), (.35, 1.56), (.8, 1.45), (1.2, 1.1), (1.5, .98), (1.7, .82), (1.74, .55), (1.7, .4), (1.38, .34), (-1.4, .34)]
    o = prisma([(a * k, b * k) for a, b in perfil], 1.45 * k, (x, y, 0), mat('coche' + color, color, rug=.28, grano=0), eje='y', bisel=.16 * k)
    o.modifiers['b'].segments = 5
    o.modifiers['b'].angle_limit = math.radians(20)
    for p in o.data.polygons:
        p.use_smooth = True
    v = mat('luna', '#26303A', rug=.08, grano=0)
    for q in ([(-.78, 1.07), (-.55, 1.36), (-.3, 1.45), (-.02, 1.46), (-.02, 1.07)], [(.08, 1.07), (.08, 1.46), (.36, 1.45), (.7, 1.36), (.98, 1.07)]):
        prisma([(a * k, b * k) for a, b in q], .04, (x, y - .725 * k, 0), v, eje='y', bisel=.015)
    for px in (-1.05, 1.08):
        torno([(0, -.1), (.3 * k, -.1), (.33 * k, -.06), (.33 * k, .06), (.3 * k, .1), (0, .1)], (x + px * k, y - .66 * k, .32 * k), mat('goma', '#24212A', rug=.85, grano=0), 32, rot=(math.pi / 2, 0, 0))
        torno([(0, -.03), (.17 * k, -.03), (.18 * k, .0), (.15 * k, .02), (.05, .035), (0, .035)], (x + px * k, y - .76 * k, .32 * k), mat('cromo', '#D8D6DC', rug=.2, metal=1, grano=0), 32, rot=(math.pi / 2, 0, 0))
    caja((3.36 * k, .03, .035), (x, y - .735 * k, .62 * k), mat('cromo', '#D8D6DC', rug=.2, metal=1, grano=0), .008)
    caja((.16, .03, .03), (x + .02, y - .745 * k, .9 * k), mat('cromo', '#D8D6DC'), .008)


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

def suelo():
    """acera con losas, bordillo, asfalto y paso de peatones"""
    caja((90, 3.6, ACERA), (0, F - 1.8 + .3, 0), PIEDRA(), .03, 'acera')
    for i in range(-60, 61):           # losas
        caja((.012, 3.1, .006), (i * .75, F - 1.65, ACERA - .001), PIEDRA2(), 0)
    for j in range(1, 5):
        caja((90, .012, .006), (0, F - .1 - j * .68, ACERA - .001), PIEDRA2(), 0)
    for i in range(-46, 47):           # bordillo
        caja((.97, .3, ACERA + .015), (i * .985, F - 3.42, 0), PIEDRA2(), .03)
    caja((90, 14, .1), (0, F - 10.5, -.1), mat('asfalto', '#5C5768', rug=.95, grano=.5, esc_grano=60, varia=.08), 0, 'asfalto')
    for i in range(-3, 4) if not OFICIO and SITIO not in ('solar',) else ():             # paso de peatones, frente al local
        caja((.5, 3.6, .012), (i * .98, F - 6.6, 0), mat('pintura', '#EDE8DF', rug=.8, grano=.3), .002)
    caja((90, .1, .012), (0, F - 3.9, 0), mat('pintura', '#EDE8DF'), 0)


if VISTA not in ('trastienda', 'cine', 'camara', 'taller', 'sastre') and not FIGURA:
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
        escaparate(bx, F, -1.55, 3.1, 2.15, .42, VERDE() if False else MADERA(), divisiones=2)
        puerta(bx, F, 1.75, 1.5, 2.55, MADERA())
        interior(bx, F, w, 3.1, 3.4, '#EADFF9', '#B48D66', 90)
        # mostrador con el móvil, lámparas y estantería
        caja((2.3, .6, .95), (-1.5, F + 1.7, .16), MADERA(), .03)
        caja((2.45, .7, .06), (-1.5, F + 1.7, 1.11), BLANCO(), .015)
        persona(-1.1, F + 2.35, '#8A1FF0', alto=1.72)
        for i in range(3):
            caja((2.6, .3, .04), (-1.6, F + 3.15, 1.35 + i * .45), MADERA(), .008)
            for q in range(7):
                hh = random.uniform(.16, .3)
                caja((random.uniform(.12, .26), .16, hh), (-2.7 + q * .37, F + 3.12, 1.39 + i * .45), mat(f'bote{(q + i) % 4}', ['#E7CFA6', '#8A1FF0', '#DDA08D', '#F3EDE1'][(q + i) % 4], rug=.5, grano=0), .015)
        for px in (-2.3, -.8):
            torno([(0, 0), (.16, 0), (.05, .2), (.012, .22), (.012, .75), (0, .75)], (px, F + 1.2, 2.25), VIOLETA(), 20)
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
        interior(bx, F, w, 2.7, 3, '#F3E3D3', '#8D8078', 70)
        for px in (-1.6, -.4):
            X = bx + px
            torno([(0, 0), (.26, 0), (.26, .04), (.06, .08), (.06, .45), (0, .45)], (X, F + 1.3, .16), mat('cromo', '#D8D6DC', rug=.2, metal=1, grano=0), 24)
            caja((.52, .5, .16), (X, F + 1.3, .58), ROJO(), .05)
            caja((.5, .14, .62), (X, F + 1.55, .72), ROJO(), .05)
            caja((.7, .04, 1.1), (X, F + 2.9, 1.0), mat('espejo', '#DDE6EA', rug=.05, metal=1, grano=0), .03)
        persona(bx + .25, F + 1.6, '#F3EDE1', pelo='#7A3B1E', falda='#2A2233')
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
        puerta(bx, F, -.7, 1.25, 2.55, MADERA())
        interior(bx, F, w, 2.8, 3.2, '#E9B977', '#8A5A3A', 90, '#FFD39A')
        caja((3.6, .6, 1.05), (bx + .8, F + 2.0, .16), MADERA(), .03)
        for q in range(12):
            torno([(0, 0), (.045, 0), (.045, .17), (.018, .23), (.018, .3), (0, .3)], (bx - .6 + q * .24, F + 3.0, 1.75), mat(f'bot{q % 3}', ['#2F6257', '#9A3B24', '#D9A24A'][q % 3], rug=.15, grano=0), 10)
        caja((3.4, .3, .05), (bx + .7, F + 3.0, 1.7), MADERA(), .01)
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
        caja((1.9, .6, 1.05), (bx - .3, F + 1.9, .16), BLANCO(), .05)
        persona(bx - .3, F + 2.5, '#7FB7BE', pelo='#2A1B12')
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
        interior(bx, F, w, 2.8, 3, '#EFE3CF', '#A98A68', 80)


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


def local(m, h, rotulo, hueco, pta, vs=(), remate='cornisa', tol=None, marco=None, pared='#EADFCB', suelo='#A98A68', divs=2, zocalo=None,
          tipo='sencilla', luz=92, tono='#FFDDAE', marco_v=None, h_rot=.62, z_rot=2.88, fondo_rot=None, focos=2, w=7.0):
    """fachada completa: rotulo = (texto, letra, alto, material de la letra, ancho máximo); hueco = (x, ancho, z, alto); pta = (x, ancho, alto)"""
    marco = marco or MADERA()
    x, a, z, b = hueco
    hu = [(x, z, a, b), (pta[0], .1, pta[1], pta[2])] + [(q[0], q[1], q[2], q[3]) for q in vs]
    muro(w, h, hu, (0, F, 0), m)
    cuerpo(0, F, w, h, 6, m)
    caja((w, .1, zocalo[1] if zocalo else .34), (0, F - .03, 0), zocalo[0] if zocalo else PIEDRA2(), .015)
    escaparate(0, F, x, a, b, z, marco, divisiones=divs)
    puerta(0, F, pta[0], pta[1], pta[2], marco)
    interior(0, F, w, max(z + b, pta[2]) + .15, 3.2, pared, suelo, luz, tono)
    for i, q in enumerate(vs):
        enc = i % 2 == (len(vs) // 2) % 2
        if tipo == 'contra':
            ventana(0, F, q[0], q[1], q[2], q[3], marco_v or BLANCO(), alfeizar=CAL(), contra=marco, encendida=enc)
        else:
            ventana(0, F, q[0], q[1], q[2], q[3], marco_v or BLANCO(), alfeizar=None if tipo == 'balcon' else PIEDRA(), encendida=enc)
            caja((q[2] + .3, .08, .13), (q[0], F - .03, q[1] + q[3] + .03), PIEDRA(), .015)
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
    letras(txt, (0, F - .12, z_rot + h_rot / 2), alto, ml, fuente, .05, 1.06, ancho)
    for i in range(focos):
        foco_rotulo((i - (focos - 1) / 2) * 3.0, F - .05, z_rot + h_rot + .06)
    if tol:
        toldo(0, F - .02, 0, z_rot - .08, w - .9, tol[0], tol[1], .95, .36, 13)


def balda(x, y, z, a, cosas, m=None):
    caja((a, .3, .04), (x, y, z), m or MADERA(), .008)
    n = len(cosas)
    for i, c in enumerate(cosas):
        c(x - a / 2 + a * (i + .5) / n, y - .03, z + .04)


def bote(color, r=.1, h=.26, tapa='#2A2233'):
    def f(x, y, z):
        torno([(0, 0), (r, 0), (r, h * .8), (r * .9, h * .84), (0, h * .84)], (x, y, z), mat('bote' + color, color, rug=.35, grano=0), 20)
        torno([(0, h * .82), (r * .94, h * .82), (r * .94, h), (0, h)], (x, y, z), mat('tapa' + tapa, tapa, rug=.4, grano=0), 20)
    return f


def frasco(color, r=.09, h=.3):
    def f(x, y, z):
        caja((r * 2, r * 1.2, h * .62), (x, y, z), mat('fr' + color, color, rug=.08, grano=0), .02)
        torno([(0, h * .6), (r * .34, h * .6), (r * .34, h * .7), (r * .55, h * .72), (r * .55, h), (0, h)], (x, y, z), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 14)
    return f


def libro(color, h=.3, g=.07):
    def f(x, y, z):
        caja((g, .2, h), (x, y, z), mat('lib' + color, color, rug=.6, grano=.03), .008)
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


def of_gimnasio():
    m = ladrillo('ladrillo', '#B05A3C', '#9C4B31', '#CDB79E')
    local(m, 7.6, ('GIMNASIO', 'Anton', .42, AMAR(), 5), (-1.1, 3.9, .32, 2.4), (2.4, 1.4, 2.55), [(x, 4.25, 1.45, 2.4) for x in (-2.2, 0, 2.2)],
          marco=HIERRO(), marco_v=HIERRO(), pared='#D8C9B4', suelo='#4A4652', divs=3, remate='peto')
    for k in range(3):
        caja((3.0, .35, .06), (-1.3, F + 2.0, .4 + k * .52), HIERRO(), .01)
        for q in range(6):
            X = -2.55 + q * .5
            torno([(0, -.16), (.035, -.16), (.035, .16), (0, .16)], (X, F + 1.85, .57 + k * .52), CHAPA(), 10, rot=(0, math.pi / 2, 0))
            for l in (-1, 1):
                torno([(0, -.045), (.11, -.045), (.11, .045), (0, .045)], (X + l * .13, F + 1.85, .57 + k * .52), AMAR() if (q + k) % 3 == 0 else HIERRO(), 18, rot=(0, math.pi / 2, 0))
    with grupo('saco'):
        torno([(0, 0), (.2, 0), (.22, .1), (.22, .95), (.16, 1.05), (.02, 1.1), (.02, 1.6), (0, 1.6)], (2.35, F + 1.6, 1.05), ROJO(), 28)


def of_autoescuela():
    local(CAL(), 6.5, ('AUTOESCUELA', 'Bungee', .4, BLANCO(), 5.4), (-1.1, 3.9, .38, 2.3), (2.4, 1.35, 2.5), [(-1.9, 4.25, 1.2, 1.6), (0, 4.25, 1.2, 1.6), (1.9, 4.25, 1.2, 1.6)],
          marco=AZUL(), fondo_rot=AZUL(), pared='#DCE6EE', suelo='#8D8078', remate='tejado', tipo='contra')
    y = F + 1.7
    def poste(x, z):
        torno([(0, 0), (.03, 0), (.03, z), (0, z)], (x, y + .03, .16), CHAPA(), 12)
    poste(-2.5, 1.3); poste(-1.2, 1.5); poste(.1, 1.3)
    prisma([(-.46, 0), (.46, 0), (0, .8)], .05, (-2.5, y, 1.25), ROJO(), eje='y', bisel=.03)
    prisma([(-.3, .09), (.3, .09), (0, .6)], .02, (-2.5, y - .035, 1.25), BLANCO(), eje='y', bisel=.01)
    prisma([(.44 * math.cos(math.pi / 8 + i * math.pi / 4), .44 * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)], .05, (-1.2, y, 1.95), ROJO(), eje='y', bisel=.02)
    letras('STOP', (-1.2, y - .05, 1.95), .22, BLANCO(), 'Anton', .02, 1.0)
    torno([(0, -.03), (.4, -.03), (.4, .03), (0, .03)], (.1, y, 1.7), AZUL(), 36, rot=(math.pi / 2, 0, 0))
    prisma([(-.05, -.24), (.05, -.24), (.05, .05), (.17, .05), (0, .27), (-.17, .05), (-.05, .05)], .02, (.1, y - .045, 1.7), BLANCO(), eje='y', bisel=.005)
    with grupo('coche'):
        coche(-.5, F - 4.75, '#F3EDE1', 3.5)
        caja((.62, .2, .3), (-.42, F - 4.75, 1.58), AZUL(), .04)
        letras('L', (-.42, F - 4.87, 1.73), .22, BLANCO(), 'Anton', .02)


def of_restaurante():
    local(ARENA(), 6.5, ('Restaurante', 'OleoScript', .44, CREMA(), 4.6), (1.2, 3.7, .75, 1.9), (-2.1, 1.5, 2.55), [(x, 4.25, 1.05, 1.6) for x in (-2.1, 0, 2.1)],
          marco=VERDE(), fondo_rot=VERDE(), pared='#E9B977', suelo='#8A5A3A', remate='tejado', tipo='contra', zocalo=(mat('azulejo', '#2F6257', rug=.2, grano=.05), .7), tol=(ROJO(), VIOLETA2()), tono='#FFC98A')
    for x in (-.1, 1.2, 2.5):
        lampara(x, F + 1.4, 1.95, ROJO(), .2)
    for x in (.3, 2.1):
        torno([(0, 0), (.04, 0), (.04, .72), (.5, .73), (.5, .78), (0, .78)], (x, F + 1.5, .16), BLANCO(), 36)
        for l in (-1, 1):
            caja((.34, .34, .9), (x + l * .62, F + 1.6, .16), MADERA(), .04)
        torno([(0, 0), (.05, 0), (.06, .2), (.02, .28), (.02, .36), (0, .36)], (x, F + 1.5, .94), mat('bot1', '#7A2E22', rug=.15, grano=0), 14)
    mesa_terraza(1.4, F - 1.9)
    # pizarra del menú
    caja((.72, .05, 1.0), (-.72, F - 1.3, .22), MADERA(), .02, rot=(-.16, 0, 0))
    caja((.6, .03, .84), (-.72, F - 1.36, .3), mat('pizarra', '#20302C', rug=.8), .01, rot=(-.16, 0, 0))
    letras('MENÚ', (-.72, F - 1.42, 1.0), .15, BLANCO(), 'Limelight', .01)
    for i in range(4):
        caja((.4 - (i % 2) * .12, .01, .022), (-.72, F - 1.42, .5 + i * .1), BLANCO(), 0)
    maceta(3.0, F - .55, ACERA, .22, HOJA)


def of_peluqueria():
    local(ROSA(), 6.5, ('PELUQUERÍA', 'Limelight', .36, mat('oro', '#E8C98A', rug=.35, metal=.5, grano=0), 4.8), (-.8, 3.6, .45, 2.2), (2.35, 1.3, 2.5), [(-1.7, 4.2, 1.1, 1.75), (1.7, 4.2, 1.1, 1.75)],
          marco=VERDE(), pared='#F3E3D3', suelo='#8D8078', remate='tejado', tipo='balcon')
    for px in (-1.8, -.4):
        torno([(0, 0), (.27, 0), (.27, .04), (.06, .08), (.06, .45), (0, .45)], (px, F + 1.4, .16), CROMO(), 28)
        caja((.56, .54, .17), (px, F + 1.4, .58), ROJO(), .06)
        caja((.54, .15, .68), (px, F + 1.68, .72), ROJO(), .06)
        torno([(0, -.02), (.44, -.02), (.44, .02), (0, .02)], (px, F + 3.0, 1.75), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 48, rot=(math.pi / 2, 0, 0))
        torno([(0, -.02), (.4, -.02), (.4, .02), (0, .02)], (px, F + 2.96, 1.75), mat('espejo', '#DDE6EA', rug=.05, metal=1, grano=0), 48, rot=(math.pi / 2, 0, 0))
    persona(.45, F + 1.7, '#F3EDE1', pelo='#7A3B1E', falda='#2A2233')
    X = 3.22
    GRUPOS['aros'] = []
    torno([(0, 0), (.1, 0), (.12, .06), (.08, .1), (.08, .82), (.12, .86), (.1, .92), (0, 1.0)], (X, F - .2, 1.35), CROMO(), 20)
    for i in range(9):
        o = torno([(.086, 0), (.092, .02), (.092, .06), (.086, .08)], (X, F - .2, 1.46 + i * .082), [ROJO(), BLANCO(), AZUL()][i % 3], 20, rot=(0, .32, 0))
        GRUPOS['aros'].append(o)


def of_estetica():
    local(mat('nude', '#E8D3C6'), 5.0, ('estética', 'Comfortaa', .42, neon('ro', '#FF7FB0', 6), 4), (-1.0, 3.8, .4, 2.3), (2.4, 1.35, 2.5), marco=mat('laton2', '#B98F52', rug=.4, metal=.6, grano=0),
          fondo_rot=mat('ciruela', '#4A2340', rug=.5, grano=.03), pared='#F4DDE0', suelo='#CDB9AC', remate='peto', focos=0, tono='#FFD9D9')
    for x, c, k in ((-2.3, '#C2305E', 1.0), (-1.55, '#E98BA9', 1.25), (-.75, '#8E2A6B', .95)):
        torno([(0, 0), (.26 * k, 0), (.3 * k, .06), (.3 * k, .5 * k), (.22 * k, .6 * k), (.12 * k, .62 * k), (0, .62 * k)], (x, F + .9, .5), mat('laca' + c, c, rug=.12, grano=0), 36)
        with grupo('tapon' if k == 1.25 else 'tapones'):
            torno([(0, .6 * k), (.12 * k, .6 * k), (.09 * k, 1.35 * k), (0, 1.36 * k)], (x, F + .9, .5), NEGRO(), 24)
    caja((3.4, .9, .1), (-1.1, F + .9, .4), BLANCO(), .02)
    torno([(0, 0), (.16, 0), (.2, .3), (.15, .34), (0, .34)], (.35, F + .9, .5), BLANCO(), 24)
    for i in range(6):
        a = i * 1.05
        esfera(.11, (.35 + .16 * math.cos(a), F + .85 + .05 * math.sin(a), 1.35 + .16 * math.sin(a)), mat('orq', '#F4C6DA', rug=.6, grano=0), (1, .4, 1), 3)
    torno([(0, 0), (.015, 0), (.015, .55), (0, .55)], (.35, F + .9, .82), HOJA(), 8)
    persona(-.1, F + 2.3, '#FBF3F0', pelo='#2A1B12', falda='#E98BA9')


def of_fisioterapia():
    local(SALVIA(), 5.6, ('Fisioterapia', 'Federo', .42, CREMA(), 4.8), (-.9, 4.0, .35, 2.35), (2.45, 1.3, 2.5), marco=MADERA(), fondo_rot=mat('pino', '#28493F', rug=.5, grano=.03), pared='#E6EADF', suelo='#C2A27E', divs=3, tol=None)
    caja((1.9, .7, .14), (-1.6, F + 1.7, .82), TURQ(), .06)
    caja((.4, .5, .1), (-2.35, F + 1.7, .96), BLANCO(), .05)
    for dx in (-.8, .8):
        for dy in (-.2, .2):
            caja((.06, .06, .68), (-1.6 + dx, F + 1.7 + dy, .16), MADERA(), .01)
    with grupo('pelota'):
        esfera(.42, (.15, F + 1.2, .58), mat('pelota', '#E07B3A', rug=.35, grano=0), sub=5)
    esfera(.27, (.75, F + 1.0, .43), mat('pelota2', '#3C8CC0', rug=.35, grano=0), sub=5)
    persona(-.55, F + 2.1, '#FFFFFF', pelo='#5B3A22', falda='#2E9C98')
    balda(-1.4, F + 3.1, 1.9, 2.4, [libro('#E07B3A'), bote('#F3EDE1'), libro('#2E9C98'), bote('#A9B9A0'), bote('#F3EDE1')])
    maceta(-3.05, F - .5, ACERA, .22, HOJA)


def of_dental():
    m = mat('calclara', '#E9E4DA')
    local(m, 7.4, ('dental', 'Comfortaa', .46, neon('bl', '#EAF6FF', 3.2), 4), (-1.0, 3.9, .35, 2.35), (2.4, 1.35, 2.5), [(x, 4.2, 1.35, 2.0) for x in (-2.1, 0, 2.1)],
          marco=BLANCO(), marco_v=AZUL(), fondo_rot=AZUL(), pared='#DCE9EC', suelo='#C9C4BC', divs=3, remate='peto', tono='#F1F4FF', focos=0)
    q = [(-.5, .52), (-.6, .1), (-.47, -.3), (-.4, -.82), (-.24, -.86), (-.13, -.36), (0, -.24), (.13, -.36), (.24, -.86), (.4, -.82), (.47, -.3), (.6, .1), (.5, .52), (.24, .62), (0, .5), (-.24, .62)]
    o = prisma(q, .5, (-2.1, F + 1.0, 1.42), mat('muela', '#F2EEE6', rug=.3, grano=0), eje='y', bisel=.14, liso=True)
    sb = o.modifiers.new('s', 'SUBSURF'); sb.levels = sb.render_levels = 2
    GRUPOS['muela'] = [o]
    caja((1.1, .8, .16), (-2.1, F + 1.0, .36), AZUL(), .03)
    caja((1.9, .6, 1.05), (-.1, F + 1.9, .16), BLANCO(), .05)
    persona(-.1, F + 2.5, '#7FB7BE', pelo='#2A1B12')


def of_veterinaria():
    local(CELESTE(), 6.3, ('Veterinaria', 'OleoScript', .44, BLANCO(), 4.6), (-1.0, 3.8, .4, 2.3), (2.4, 1.35, 2.5), [(-1.7, 4.2, 1.1, 1.55), (1.7, 4.2, 1.1, 1.55)],
          marco=BLANCO(), fondo_rot=AZUL(), pared='#F0E6D2', suelo='#B79F86', remate='tejado', tipo='balcon')
    caja((2.0, .7, .9), (-1.2, F + 1.9, .16), MADERA(), .04)
    persona(-1.2, F + 2.5, '#2E9C98', pelo='#8C5A2B')
    # gato en el escaparate, sobre su cojín
    torno([(0, 0), (.42, 0), (.46, .08), (.38, .15), (0, .13)], (-2.35, F + .8, .42), ROSAF(), 32)
    g = mat('gato', '#6A6570', rug=.75, grano=.12)
    esfera(.22, (-2.35, F + .8, .78), g, (.95, .85, 1.15), 4)
    esfera(.16, (-2.35, F + .7, 1.1), g, (1.05, .95, .92), 4)
    for l in (-1, 1):
        prisma([(-.06, 0), (.06, 0), (0, .13)], .04, (-2.35 + l * .1, F + .7, 1.2), g, eje='y', bisel=.01)
        esfera(.022, (-2.35 + l * .06, F + .555, 1.12), mat('ojog', '#C9E26A', rug=.2, grano=0, luz=1), sub=2)
    balda(0.2, F + 3.1, 1.75, 1.5, [bote('#E07B3A', .12, .3), bote('#2E9C98', .12, .34), bote('#F2C14B', .12, .3)])
    perro(.9, F - 1.6, '#C98F55', 1.25)
    persona(1.75, F - 1.7, '#B93A32', pelo='#D9A24A', falda='#3A3550')


def of_clinica():
    m = mat('gris_clin', '#D9DCDD')
    local(m, 7.2, ('CLÍNICA', 'Federo', .42, BLANCO(), 4), (-1.0, 3.9, .35, 2.35), (2.4, 1.35, 2.5), [(x, 4.2, 1.25, 1.85) for x in (-2.1, 0, 2.1)],
          marco=TURQ(), marco_v=TURQ(), fondo_rot=TURQ(), pared='#E6F0EE', suelo='#BFB7AA', remate='peto', divs=2, tono='#F6F3EA')
    for x in (-2.4, -1.7, -1.0):
        caja((.56, .5, .08), (x, F + 1.7, .58), TURQ(), .04)
        caja((.56, .08, .6), (x, F + 1.95, .66), TURQ(), .04)
        caja((.05, .4, .42), (x, F + 1.7, .16), CROMO(), .01)
    persona(-1.7, F + 1.55, '#D99A55', pelo='#8C8790', falda='#5C5768', z=.3)
    maceta(.35, F + 1.5, .16, .28, HOJA)
    q = [(0, -.3), (.34, .06), (.36, .24), (.24, .36), (.09, .34), (0, .22), (-.09, .34), (-.24, .36), (-.36, .24), (-.34, .06)]
    with grupo('corazon'):
        prisma(q, .07, (-1.35, F + 3.05, 1.85), ROJO(), eje='y', bisel=.03)


def of_academia():
    local(mat('mostaza', '#D9AE5F'), 6.5, ('ACADEMIA', 'SairaStencil', .42, CREMA(), 5), (-.9, 3.9, .4, 2.3), (2.45, 1.3, 2.5), [(x, 4.25, 1.15, 1.6) for x in (-2.1, 0, 2.1)],
          marco=mat('granate', '#6E2A34', rug=.5, grano=.04), fondo_rot=mat('granate', '#6E2A34'), pared='#EFE3CC', suelo='#8A5A3A', remate='tejado', tipo='contra')
    caja((2.3, .06, 1.15), (-1.3, F + 3.1, 1.2), MADERA(), .02)
    caja((2.12, .04, .98), (-1.3, F + 3.05, 1.285), mat('pizarra', '#20302C', rug=.8), .01)
    letras('ABC', (-1.75, F + 3.0, 1.8), .3, BLANCO(), 'Limelight', .01)
    for x in (-2.2, -.6):
        caja((1.1, .5, .06), (x, F + 1.5, .8), MADERA(), .015)
        for l in (-.45, .45):
            caja((.05, .4, .64), (x + l, F + 1.5, .16), HIERRO(), .005)
    for i, c in enumerate(('#B93A32', '#2F5A86', '#2F6257', '#F2C14B')):
        caja((.42 - i * .03, .3, .08), (-2.35 + (i % 2) * .03, F + 1.45, .86 + i * .08), mat('lib' + c, c, rug=.6, grano=.03), .01)
    esfera(.2, (-.55, F + 1.45, 1.2), mat('globo', '#3C8CC0', rug=.3, grano=0), sub=4)
    torno([(0, 0), (.13, 0), (.03, .05), (.02, .14), (0, .14)], (-.55, F + 1.45, .86), mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 20)
    persona(.45, F + 2.2, '#2F5A86', pelo='#20160F')


def of_optica():
    local(CAL(), 6.5, ('ÓPTICA', 'Federo', .4, BLANCO(), 4), (-.9, 3.9, .4, 2.3), (2.45, 1.3, 2.5), [(-1.8, 4.75, 1.05, 1.35), (1.8, 4.75, 1.05, 1.35)], marco=MADERA(), fondo_rot=ROJO(), pared='#EFE3CF', suelo='#A98A68', remate='tejado', focos=0, tipo='sencilla')
    # las gafas grandes, encima del rótulo
    for l in (-1, 1):
        R = .4
        torno([(R - .045, -.05), (R + .045, -.05), (R + .06, 0), (R + .045, .05), (R - .045, .05), (R - .045, -.05)], (l * .52, F - .3, 4.2), neon('gaf' if l > 0 else 'guino', '#FFD98A', 4), 48, rot=(math.pi / 2, 0, 0))
    caja((.2, .07, .07), (0, F - .3, 4.24), neon('gaf', '#FFD98A', 4), .02)
    for l in (-1, 1):
        caja((.3, .06, .06), (l * 1.08, F - .3, 4.32), neon('gaf', '#FFD98A', 4), .02)
    def gafa(c):
        def f(x, y, z):
            for l in (-1, 1):
                torno([(.055, -.01), (.075, -.01), (.075, .01), (.055, .01), (.055, -.01)], (x + l * .085, y, z + .09), mat('g' + c, c, rug=.3, grano=0), 20, rot=(math.pi / 2, 0, 0))
        return f
    cs = ['#2A2233', '#B93A32', '#9A6238', '#2F5A86', '#2A2233', '#2F6257', '#C9A24E']
    for k in range(4):
        balda(-.9, F + 1.3, .62 + k * .5, 3.4, [gafa(cs[(i + k * 2) % 7]) for i in range(7)], BLANCO())
    persona(2.42, F + 1.6, '#F3EDE1', pelo='#5B3A22', falda='#2A2233')


def of_taller():
    m = OCRE()
    muro(7, 5.4, [(-1.1, .02, 4.1, 2.75), (2.45, .1, 1.25, 2.45)], (0, F, 0), m)
    cuerpo(0, F, 7, 5.4, 6, m)
    cornisa(0, F, 5.3, 7, PIEDRA(), .3, .22)
    caja((6.2, .08, .82), (0, F - .06, 3.35), CAL(), .015)
    letras('TALLER', (0, F - .12, 3.76), .52, ROJO(), 'SairaStencil', .05, 1.12, 5)
    for x in (-1.6, 1.6):
        foco_rotulo(x, F - .05, 4.25)
    interior(0, F, 7, 2.95, 4, '#C9CDD2', '#77727C', 170, '#FFE7C4')
    puerta(0, F, 2.45, 1.25, 2.45, AZUL())
    coche(-1.1, F + 2.2, '#B93A32', 3.2)
    for q in list(col.objects)[-12:]:
        q.location.z += .75
    GRUPOS['elevador'] = list(col.objects)[-12:]
    for x in (-3.0, .85):
        caja((.2, .3, 2.5), (x, F + 2.3, .16), AMAR(), .03)
    with grupo('elevador'):
        caja((3.7, .2, .1), (-1.1, F + 2.2, .74), AMAR(), .02)
    persona(-1.2, F + 1.0, '#2F5A86', pelo='#2A1B12', falda='#2F5A86')
    for i in range(3):
        torno([(.14, -.09), (.3, -.09), (.33, -.05), (.33, .05), (.3, .09), (.14, .09), (.14, -.09)], (1.45, F - .55, .27 + i * .19), mat('goma', '#24212A', rug=.85, grano=0), 32)
    caja((.8, .4, .7), (-3.0, F - .5, .16), ROJO(), .03)
    for i in range(3):
        caja((.7, .02, .02), (-3.0, F - .71, .32 + i * .2), CROMO(), .005)


def of_escuela():
    local(mat('amarillo_e', '#EFC96A'), 5.0, ('escuela infantil', 'Comfortaa', .34, BLANCO(), 5.2), (-.9, 3.9, .4, 2.3), (2.45, 1.3, 2.5), marco=TURQ(), fondo_rot=ROSAF(), pared='#F6E8CF', suelo='#C2A27E', remate='peto')
    for i, (t, c) in enumerate((('A', '#B93A32'), ('B', '#2F5A86'), ('C', '#2E9C98'))):
        x, z = (-2.35, .45) if i == 0 else (-1.55, .45) if i == 1 else (-1.95, 1.12)
        caja((.66, .66, .66), (x, F + 1.0, z), mat('cubo' + c, c, rug=.5, grano=.03), .06)
        letras(t, (x, F + .65, z + .33), .4, BLANCO(), 'Comfortaa', .02)
    cs = ['#B93A32', '#2F5A86', '#E07B3A', '#2E9C98', '#8A1FF0', '#E2628F']
    for i in range(13):      # banderines
        x = -3.1 + i * .515
        z = 4.55 - .28 * math.sin(math.pi * i / 12)
        prisma([(-.16, 0), (.16, 0), (0, -.36)], .02, (x, F - .1, z), mat('band%d' % (i % 6), cs[i % 6], rug=.7, grano=.03), eje='y', bisel=0)
    persona(-.35, F + 1.9, '#E2628F', pelo='#7A3B1E', falda='#2F6257')
    with grupo('nino'):
        persona(.3, F + 1.5, '#F2C14B', pelo='#2A1B12', alto=1.0, falda='#2F5A86')
    with grupo('nina'):
        persona(.75, F + 1.7, '#3C8CC0', pelo='#D9A24A', alto=.95, falda='#B93A32')
    torno([(0, 0), (.3, 0), (.3, .06), (.1, .12), (.1, .9), (0, .9)], (-3.0, F - .7, .16), TURQ(), 20)
    esfera(.3, (-3.0, F - .7, 1.2), AMAR(), sub=4)


# ---------------------------------------------------------------- escenas de las secciones
def hueco_transparente():
    """material que deja un agujero en la imagen: la web pone detrás su pantalla y lo de delante la tapa"""
    m = bpy.data.materials.new('hueco')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0], o.inputs[0])
    return m


def robot(x, y, z=.16, k=1.0):
    """la mascota del logotipo, en madera torneada como las demás figuras"""
    b = mat('rob', '#F4F1FA', rug=.35, grano=0)
    torno([(0, 0), (.17 * k, 0), (.24 * k, .08 * k), (.27 * k, .34 * k), (.24 * k, .6 * k), (.12 * k, .68 * k), (0, .68 * k)], (x, y, z), b, 36)
    caja((.62 * k, .5 * k, .46 * k), (x, y, z + .74 * k), b, .15 * k)
    caja((.48 * k, .06, .3 * k), (x, y - .235 * k, z + .82 * k), mat('visor', '#160F28', rug=.12, grano=0), .02)
    for l in (-1, 1):
        caja((.05 * k, .02, .11 * k), (x + l * .1 * k, y - .275 * k, z + .915 * k), neon('ojos', '#C9A2FF', 9), .008)
        torno([(0, -.05), (.09 * k, -.05), (.09 * k, .05), (0, .05)], (x + l * .33 * k, y, z + .97 * k), VIOLETA(), 24, rot=(0, math.pi / 2, 0))
    torno([(0, 0), (.014, 0), (.014, .16 * k), (0, .16 * k)], (x, y, z + 1.19 * k), HIERRO(), 8)
    esfera(.055 * k, (x, y, z + 1.38 * k), neon('ant', '#C9A2FF', 7), sub=3)
    for n, pts in (('saludo', [(.22, 0, .5), (.4, -.03, .66), (.47, -.05, .95)]), ('otro', [(-.22, 0, .5), (-.36, -.03, .36), (-.34, -.05, .16)])):
        with grupo(n):
            c = bpy.data.curves.new('brazo', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .045 * k; c.use_fill_caps = True
            s = c.splines.new('BEZIER'); s.bezier_points.add(2)
            for p, q in zip(s.bezier_points, pts):
                p.co = [v * k for v in q]; p.handle_left_type = p.handle_right_type = 'AUTO'
            c.materials.append(b)
            o = bpy.data.objects.new('brazo', c); col.objects.link(o); o.location = (x, y, z)
    with grupo('saludo'):
        esfera(.075 * k, (x + .47 * k, y - .05 * k, z + 1.0 * k), VIOLETA(), sub=3)
    esfera(.075 * k, (x - .34 * k, y - .05 * k, z + .13 * k), VIOLETA(), sub=3)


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


def esc_escaparate():
    W, H, Z = 5.6, 2.94, .62      # 960 x 504, como las capturas de las webs de ejemplo
    m = mat('fach_e', '#6E4672', varia=.05)
    muro(16, 7, [(0, Z, W, H)], (0, F, 0), m, .35)
    caja((16, .1, .4), (0, F - .04, 0), mat('zoc_e', '#4A2D52'), .015)
    for (a, b, px, pz) in ((W + .3, .15, 0, -.15), (W + .3, .15, 0, H), (.15, H, -W / 2 - .075, 0), (.15, H, W / 2 + .075, 0)):
        caja((a, .22, b), (px, F - .03, Z + pz), MADERA(), .02)
    caja((W + .5, .34, .08), (0, F - .08, Z - .2), PIEDRA(), .015)
    caja((W, .01, H), (0, F + .02, Z), hueco_transparente(), 0)
    marca_rect('escaparate', -W / 2, W / 2, Z, Z + H, F + .02)
    for x in (-1.9, 0, 1.9):
        foco_rotulo(x, F - .05, 3.98)
    luz_area((0, F - .1, Z + H / 2), W * .9, H * .9, 70, '#EADFFF', rot=(math.radians(90), 0, 0))
    persona(-1.05, F - 1.7, '#D99A55', pelo='#2A1B12', falda='#3A3550')
    persona(-.35, F - 1.55, '#B93A32', pelo='#D9A24A', falda='#2F5A86', alto=1.6)
    persona(2.05, F - 1.75, '#7FB7BE', pelo='#7A3B1E', falda='#5C5768', alto=1.74)
    for o in col.objects:      # miran hacia el escaparate, de espaldas a nosotros
        if o.name.startswith('esfera') and o.location.y < -1.3 and o.location.z > 1.4:
            me = o.data.materials[0].name if o.data.materials else ''
            if me.startswith('ojo'):
                o.hide_render = True
            if me.startswith('pelo'):
                o.location.y -= .08
                o.scale = (1.04, 1.04, 1.02)
    for x in (-3.75, 3.75):
        farola(x, F - 2.75)


def furgoneta():
    antes = set(col.objects)
    X, Y, k = 1.25, F - 5.0, 1.0
    b = mat('furgo', '#FFF6EC', rug=.35, grano=0)
    p = [(-2.55, .5), (-2.6, .75), (-2.58, 2.3), (-2.4, 2.5), (.95, 2.5), (1.3, 2.38), (1.95, 1.5), (2.45, 1.32), (2.62, 1.05), (2.62, .55), (2.5, .42), (-2.45, .42)]
    o = prisma(p, 1.8, (X, Y, 0), b, eje='y', bisel=.14, liso=True)
    o.modifiers['b'].segments = 5; o.modifiers['b'].angle_limit = math.radians(20)
    yy = Y - .905
    caja((5.12, .03, .2), (X, yy, .62), VIOLETA(), .008)
    v = mat('luna', '#26303A', rug=.08, grano=0)
    prisma([(1.02, 1.5), (1.02, 2.2), (1.24, 2.2), (1.78, 1.5)], .04, (X, yy, 0), v, eje='y', bisel=.02)
    caja((.012, .02, 1.75), (X + .92, yy, .66), mat('junta', '#B9B2C9', grano=0), 0)
    caja((.18, .04, .04), (X + 1.08, yy, 1.3), CROMO(), .01)
    marca_rect('furgoneta', X - 2.3, X + .75, 1.02, 2.22, yy)
    for px in (-1.6, 1.75):
        torno([(0, -.12), (.36, -.12), (.4, -.07), (.4, .07), (.36, .12), (0, .12)], (X + px, Y - .8, .4), mat('goma', '#24212A', rug=.85, grano=0), 40, rot=(math.pi / 2, 0, 0))
        torno([(0, -.03), (.21, -.03), (.22, 0), (.17, .03), (.06, .045), (0, .045)], (X + px, Y - .93, .4), CROMO(), 40, rot=(math.pi / 2, 0, 0))
    esfera(.1, (X + 2.55, Y - .55, .95), mat('faro', '#FFF2D6', grano=0, luz=10, luzcolor='#FFE2B0'), sub=3)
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
        antes = set(col.objects)
        nino = i == 4
        persona(x, -3.6, ropa[i], pelo=pelo[i], alto=1.15 if nino else 1.62, z=-.12 if nino else -.38)
        for o in set(col.objects) - antes:
            n = o.data.materials[0].name if getattr(o.data, 'materials', None) else ''
            if n.startswith('ojo'):
                o.hide_render = True
            if n.startswith('pelo'):
                o.location.y -= .08
                o.scale = [v * 1.04 for v in o.scale]
        for z in (.52, .7):
            caja((.62, .04, .11), (x, -3.95, z), MADERA(), .02)
        for l in (-1, 1):
            caja((.05, .05, .84), (x + l * .29, -3.93, 0), MADERA(), .01)
        caja((.6, .5, .05), (x, -3.65, .42), MADERA(), .015)
    # la luz que devuelve la pantalla sobre el público
    luz_area((0, -.15, Z + H / 2), W * .9, H * .9, 130, '#D9CCFF', rot=(math.radians(-90), 0, 0))


# ---------------------------------------------------------------- figuras sueltas: las mueve la web con el paso del día
# lado: hacia dónde caminan (-1 izquierda, 1 derecha); miran un poco hacia allí
FIGURAS = {
    'ana': (-1, lambda: persona(0, 0, '#D99A55', pelo='#2A1B12', movil=True, z=0)),
    'leo': (1, lambda: persona(0, 0, '#E7CFA6', pelo='#20160F', falda='#2F6257', z=0)),
    'abuela': (-1, lambda: persona(0, 0, '#DDA08D', pelo='#8C8790', falda='#5C5768', alto=1.56, z=0)),
    'vecino': (1, lambda: persona(0, 0, '#2F5A86', pelo='#20160F', falda='#5C5768', z=0)),
    'madre': (1, lambda: persona(0, 0, '#B93A32', pelo='#D9A24A', falda='#3A3550', z=0)),
    'nino': (1, lambda: persona(0, 0, '#7FB7BE', pelo='#D9A24A', alto=1.12, falda='#2F5A86', z=0)),
}


def figuras():
    """todas de una vez, cada una en su grupo; luego se renderizan por turnos (FIGURA=todas)"""
    with grupo('coche'):
        coche(0, F - 4.75, '#7FA9A3', 3.7)
    for n, (lado, hace) in FIGURAS.items():
        with grupo(n):
            hace()
        e = eje(n, (0, 0, 0))
        e.rotation_euler.z = math.radians(32 * lado)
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
            persona(0, 0, '#F3EDE1', pelo='#5B3A22', falda='#1F1B26', z=0)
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
    if OFICIO == 'estetica':        # se abre el esmalte
        with grupo('tapon'):
            torno([(0, 0), (.035, 0), (.04, .1), (.018, .14), (.018, .5), (0, .5)], (-1.55, F + .9, .82), mat('laca#E98BA9', '#E98BA9', rug=.12, grano=0), 14)
        e = eje('tapon', (0, 0, 0))
        def f(v): e.location.z = .36 * v
        return (-2.02, -1.08, 1.0, 2.6, F + .9), 2.4, [0, .06, .22, .48, .74, .92, 1, 1, 1, .92, .74, .48, .22, .06], f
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
    if OFICIO == 'clinica':         # late
        e = eje('corazon', (-1.35, F + 3.05, 1.85))
        def f(v): e.scale = (1 + .2 * v,) * 3
        return (-1.86, -.84, 1.38, 2.36, F + 3.05), 1.0, [0, .55, 1, .5, .1, .4, .62, .3, .1, 0, 0, 0], f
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
AMB = {'dia': ('#D3DEFA', .78), 'tarde': ('#C98FB0', .55), 'amanecer': ('#E8BFC4', .6)}.get(ESTADO, ('#3A3B86', .16))
if VISTA == 'trastienda':
    AMB = ('#9A6BB8', .35)
bg.inputs[0].default_value = lin(AMB[0])
bg.inputs[1].default_value = AMB[1]
SOL = {'dia': ('#FFEBCB', 5.6, 36, -52), 'tarde': ('#FF9A5C', 3.4, 13, -62), 'amanecer': ('#FFC08A', 3.6, 17, 58)}.get(ESTADO, ('#8FA3FF', .34 if VISTA != 'trastienda' else 0, 50, 35))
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

# ---------------------------------------------------------------- cámara nivelada con desplazamiento
VISTAS = {  # ancho del encuadre en metros sobre la fachada, alto, centro x, base z
    'portada': (36.0, 12.9, 0, -2.75),
    'movil': (11.2, 11.6, 0, -2.75),
    'oficio': (7.0, 9.0, 0, -1.05),       # justo el ancho del local: puestos en fila forman una calle
    'trastienda': (4.2, 2.7, 0, .32),
    'escaparate': (9.6, 5.6, 0, -.95),
    'reparto': (10.4, 5.2, 0, -1.5),
    'cine': (10.0, 5.6, 0, -.95),
    'sitio': (36.0, 12.9, 0, -2.75),
    'tienda': (7.0, 12.9, 0, -2.75),
    **VISTAS_BARRIO,
}
AW, AH, CX, BZ = VISTAS[CLASE]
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
esc.view_settings.exposure = {'dia': .15, 'tarde': .35, 'noche0': .9, 'noche1': .55, 'amanecer': .3}[ESTADO] + (.35 if not CALLE else 0)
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
    for n in ('coche', *FIGURAS):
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
    if ZONA:
        a = [(ZONA[0] - CX) / AW + .5, 1 - (ZONA[3] - BZ) / AH, (ZONA[1] - CX) / AW + .5, 1 - (ZONA[2] - BZ) / AH]
        borde(*a)
    bpy.ops.render.render(write_still=True)
