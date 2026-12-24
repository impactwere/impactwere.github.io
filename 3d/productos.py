# Los productos de las cuatro tiendas de ejemplo, en 3D: cada uno sale recortado, con su sombra, para ponerlo sobre cualquier fondo.
#   python 3d/etiquetas.py <carpeta>                                                       (antes: sus etiquetas y productos.json)
#   blender -b --factory-startup -t 5 --python 3d/productos.py -- <carpeta> [producto…] [LADO=600] [MUESTRAS=40]
#   python 3d/productos-web.py <carpeta>                                                   (después: a tiendas/<tienda>/fotos/*.webp)
# Un producto nuevo: su línea en HACE (abajo) y, si lleva etiqueta, en T de 3d/etiquetas.py. Todo mide «más o menos 1»; la cámara lo encaja sola.
import bpy, json, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector

arg = sys.argv[sys.argv.index('--') + 1:]; DIR = arg[0]; op = dict(a.split('=') for a in arg[1:] if '=' in a); SOLO = [a for a in arg[1:] if '=' not in a]
LADO, MUESTRAS = int(op.get('LADO', 600)), int(op.get('MUESTRAS', 40)); os.makedirs(f'{DIR}/png', exist_ok=True)
PRO = {p['id']: p for p in json.load(open(f'{DIR}/productos.json', encoding='utf8'))}
sin, cos, pi = math.sin, math.cos, math.pi; esc = bpy.context.scene


# ================================================================ materiales
def lin(h):
    if not isinstance(h, str): return tuple(h) + (1,)
    h = h.lstrip('#'); return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)
def mez(a, b, t): a, b = lin(a), lin(b); return tuple(x + (y - x) * t for x, y in zip(a[:3], b[:3]))
def tono(h, k): c = lin(h); return tuple(min(1, x * k) for x in c[:3])
def nuevo():
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; return m, nt, next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
def M(col, rug=.4, metal=0, coat=0, trans=0, sub=0, sheen=0, grano=None, veta=None):
    """grano=(escala, fuerza): relieve fino. veta=(color, escala, umbral): manchas de otro color"""
    m, nt, b, _ = nuevo(); b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08; b.inputs['Transmission Weight'].default_value = trans; b.inputs['Sheen Weight'].default_value = sheen
    if sub: b.inputs['Subsurface Weight'].default_value = sub; b.inputs['Subsurface Radius'].default_value = (.12, .06, .04)
    if grano or veta: co = nt.nodes.new('ShaderNodeTexCoord')
    if grano:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = grano[0]; n.inputs['Detail'].default_value = 3; bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = grano[1]; bu.inputs['Distance'].default_value = .01
        nt.links.new(co.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs['Normal'], b.inputs['Normal'])
    if veta:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = veta[1]; n.inputs['Detail'].default_value = 5; r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        e[0].position, e[1].position = veta[2], veta[2] + .07; e[0].color, e[1].color = lin(col), lin(veta[0]); nt.links.new(co.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    return m
def img(ruta, rug=.5, coat=0, alfa=False, grano=None):
    m, nt, b, _ = nuevo(); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(ruta, check_existing=True); t.extension = 'CLIP' if alfa else 'EXTEND'; t.interpolation = 'Cubic'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .1
    if alfa: nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    return m
def cristal(tinte='#ffffff', k=1.0):
    """vidrio fino: deja pasar y refleja en los bordes; no hace grano ni sombra negra"""
    m, nt, b, s = nuevo(); nt.nodes.remove(b); t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = lin(tinte); g = nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03
    f = nt.nodes.new('ShaderNodeLayerWeight'); e = nt.nodes.new('ShaderNodeMath'); e.operation = 'POWER'; e.inputs[1].default_value = 4; x = nt.nodes.new('ShaderNodeMath'); x.operation = 'MULTIPLY_ADD'; x.inputs[1].default_value = .6 * k; x.inputs[2].default_value = .045; mx = nt.nodes.new('ShaderNodeMixShader')   # con el nodo Fresnel, la cara de dentro reflejaba en negro
    nt.links.new(f.outputs['Facing'], e.inputs[0]); nt.links.new(e.outputs[0], x.inputs[0]); nt.links.new(x.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], s.inputs[0]); return m
def liquido(col, k=.9):
    """vidrio macizo con color: su sombra es del color, no negra"""
    m, nt, b, s = nuevo(); b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.34; b.inputs['Transmission Weight'].default_value = k
    lp = nt.nodes.new('ShaderNodeLightPath'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = lin(col); mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], s.inputs[0]); return m
def tela(col, rug=.88, tipo='punto', rayas=None):
    """punto: algodón liso · felpa · canale: canalé · sarga: diagonal (chino, vaquero) · lana: punto gordo"""
    m, nt, b, _ = nuevo(); b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rug; b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .5; co = nt.nodes.new('ShaderNodeTexCoord')
    if tipo in ('canale', 'sarga', 'lana'):
        w = nt.nodes.new('ShaderNodeTexWave'); mp = nt.nodes.new('ShaderNodeMapping'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = {'canale': 26, 'sarga': 40, 'lana': 20}[tipo]; w.inputs['Distortion'].default_value = {'canale': 0, 'sarga': .6, 'lana': 1.6}[tipo]; w.inputs['Detail Scale'].default_value = 6
        mp.inputs['Rotation'].default_value[1] = .9 if tipo == 'sarga' else 0; nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], w.inputs['Vector']); alto = w.outputs['Fac']; f = {'canale': .55, 'sarga': .16, 'lana': .5}[tipo]
    else:
        w = nt.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 90 if tipo == 'punto' else 55; w.inputs['Detail'].default_value = 4; nt.links.new(co.outputs['Object'], w.inputs['Vector']); alto = w.outputs['Fac']; f = .22 if tipo == 'punto' else .4
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = f; bu.inputs['Distance'].default_value = .008; nt.links.new(alto, bu.inputs['Height']); nt.links.new(bu.outputs['Normal'], b.inputs['Normal'])
    if tipo == 'sarga' or rayas:
        s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(co.outputs['Object'], s.inputs[0]); r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        if rayas:
            k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = rayas[1]; q = nt.nodes.new('ShaderNodeMath'); q.operation = 'FRACT'; nt.links.new(s.outputs['Z'], k.inputs[0]); nt.links.new(k.outputs[0], q.inputs[0]); nt.links.new(q.outputs[0], r.inputs[0])
            r.color_ramp.interpolation = 'CONSTANT'; e[0].color = lin(col); e[1].position = .62; e[1].color = lin(rayas[0])
        else: nt.links.new(alto, r.inputs[0]); e[0].color = tono(col, .82) + (1,); e[1].color = tono(col, 1.14) + (1,)
        nt.links.new(r.outputs[0], b.inputs['Base Color'])
    return m
MET = lambda: M('#c9ccd0', .22, 1); ORO = lambda: M('#d8b25e', .22, 1); NEGRO = lambda: M('#17181a', .38, coat=.4); MAD = lambda c='#b98a57': M(c, .55, grano=(9, .3), veta=(tono(c, .72), 3.2, .5)); PAPEL = lambda c='#fbf4e2': M(c, .75, grano=(40, .12))


# ================================================================ piezas
RAIZ = None
def malla(V, F, m, uv=None, suave=True, corte=40):
    me = bpy.data.meshes.new('p'); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.materials.append(m)
    if uv is not None:
        l = me.uv_layers.new(); ix = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', ix); l.data.foreach_set('uv', np.asarray(uv, float)[ix].ravel())
    if suave: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(corte))
    o = bpy.data.objects.new('p', me); esc.collection.objects.link(o); o.parent = RAIZ; return o
def pon(o, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    for k in (o if isinstance(o, (list, tuple)) else [o]): k.matrix_basis = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Scale(s, 4) @ k.matrix_basis
    return o
def fil(P, r):
    """redondea las esquinas de una línea quebrada; r: un radio o uno por punto"""
    P = [Vector(p) for p in P]; r = r if isinstance(r, (list, tuple)) else [r] * len(P); s = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1], P[i], P[i + 1]; k = min(r[i], (a - b).length * .48, (c - b).length * .48)
        if k < 1e-4: s.append(b); continue
        u, v = b + (a - b).normalized() * k, b + (c - b).normalized() * k; s += [u * (1 - t) ** 2 + b * 2 * t * (1 - t) + v * t * t for t in (j / 6 for j in range(7))]
    return [tuple(p) for p in s + [P[-1]]]
def cerrada(P, r):
    n = len(P); r = r if isinstance(r, (list, tuple)) else [r] * n; Q = fil([P[-1]] + list(P) + [P[0]], [0] + list(r) + [0]); return Q[1:-1]
def torno(perfil, m, n=80, uv=None, onda=None, corte=40):
    """gira un perfil (radio, alto). uv=(grados que ocupa la etiqueta por delante, z0, z1). onda=(cuántas, cuánto): canalé"""
    V, U, F = [], [], []; k = len(perfil)
    for i in range(n + 1):
        a = -pi + 2 * pi * i / n; w = 1 + (onda[1] * cos(onda[0] * a) if onda else 0)
        for r, z in perfil: V.append((r * w * sin(a), -r * w * cos(a), z)); U.append((.5 + a / math.radians(uv[0]), (z - uv[1]) / (uv[2] - uv[1])) if uv else (0, 0))
    for i in range(n):
        for j in range(k - 1): F.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1))
    return malla(V, F, m, U if uv else None, corte=corte)
def pegada(r, z0, z1, grados, m, n=40):
    """una etiqueta de papel pegada a un cilindro"""
    V, U, F = [], [], []
    for i in range(n + 1):
        t = i / n; a = math.radians(grados) * (t - .5)
        for j, z in enumerate((z0, z1)): V.append((r * sin(a), -r * cos(a), z)); U.append((t, j))
    for i in range(n): F.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    return malla(V, F, m, U)
def placa(w, h, m, y=0, z=0, x=0):
    return malla([(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y, z + h), (x - w / 2, y, z + h)], [(0, 1, 2, 3)], m, [(0, 0), (1, 0), (1, 1), (0, 1)], suave=False)
def cubo(w, d, h, m, r=.02, x=0, y=0, z=0, seg=3):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts); bmesh.ops.translate(b, vec=(x, y, z + h / 2), verts=b.verts)
    if r: bmesh.ops.bevel(b, geom=list(b.edges), offset=min(r, w * .49, d * .49, h * .49), segments=seg, affect='EDGES', profile=.5)
    me = bpy.data.meshes.new('c'); b.to_mesh(me); b.free(); me.materials.append(m); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50)); o = bpy.data.objects.new('c', me); esc.collection.objects.link(o); o.parent = RAIZ; return o
def bola(r, m, x=0, y=0, z=0, sx=1, sy=1, sz=1, n=20): return pon(torno([(r * sin(pi * i / n), -r * cos(pi * i / n)) for i in range(n + 1)], m, 28), x, y, z) if (sx, sy, sz) == (1, 1, 1) else escala(torno([(r * sin(pi * i / n), -r * cos(pi * i / n)) for i in range(n + 1)], m, 28), sx, sy, sz, x, y, z)
def escala(o, sx, sy, sz, x=0, y=0, z=0): o.matrix_basis = Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1)) @ o.matrix_basis; return o
def tubo(P, r, m, n=10, plano=1.0, cierra=False):
    """un tubo por una línea; plano < 1 lo aplasta (cintas, cordones, asas)"""
    P = [Vector(p) if len(p) == 3 else Vector((p[0], 0, p[1])) for p in P]; V, F = [], []; k = len(P)
    for i, p in enumerate(P):
        t = (P[(i + 1) % k if cierra else min(i + 1, k - 1)] - P[(i - 1) % k if cierra else max(i - 1, 0)]).normalized(); y = Vector((0, 1, 0)); u = t.cross(y); u = u.normalized() if u.length > 1e-4 else Vector((1, 0, 0)); v = t.cross(u).normalized()
        V += [p + u * r * cos(2 * pi * j / n) + v * r * plano * sin(2 * pi * j / n) for j in range(n)]
    for i in range(k if cierra else k - 1): F += [(i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j) for j in range(n)]
    if not cierra: F += [tuple(range(n - 1, -1, -1)), tuple((k - 1) * n + j for j in range(n))]
    return malla(V, F, m, corte=60)
def espiral(ancho, vueltas, r0, grosor, m, cola=.0, n=60):
    """una tira enrollada, de canto: cinturones y cintas"""
    V, F = [], []; N = int(vueltas * n)
    for i in range(N + 1):
        a = 2 * pi * i / n; r = r0 + grosor * 1.25 * i / n
        for rr, z in ((r, 0), (r + grosor, 0), (r + grosor, ancho), (r, ancho)): V.append((rr * sin(a), -rr * cos(a), z))
    for i in range(N): F += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
    F += [(3, 2, 1, 0), tuple(N * 4 + j for j in range(4))]; return malla(V, F, m, corte=50), r0 + grosor * 1.25 * vueltas + grosor
ET = lambda i, **k: img(f'{DIR}/et/{i}.png', **k)


# ================================================================ envases
def bote(p, r=.34, h=.86, tapa=None, coat=.35, cuello=.9, ht=.15):
    c = p['color']; torno(fil([(0, 0), (r * .94, 0), (r, .05), (r, h - .06), (r * cuello, h), (0, h)], [0, .03, .03, .06, .02, 0]), ET(p['id'], rug=.36, coat=coat), 96, (180, .06, h - .07))
    t = tapa or NEGRO(); R = r * cuello * 1.03; torno(fil([(0, h + .005), (R, h + .005), (R, h + ht), (0, h + ht)], [0, .012, .03, 0]), t, 144, onda=(72, .006)); torno(fil([(R * .8, h + ht + .001), (R * .78, h + ht - .008), (0, h + ht - .008)], 0), t)
def pastillero(p, r=.29, h=.66): bote(p, r, h, M('#fbfbfa', .4, coat=.3), .3, .84, .17)
def bolsa(p, w=.74, h=1.0, g=.17):
    c = p['color']; n, k = 40, 48; V, U, F = [], [], []; rnd = random.Random(p['id']); on = [(rnd.uniform(4, 9), rnd.uniform(0, 6), rnd.uniform(-3, 3)) for _ in range(4)]
    for cara in (-1, 1):
        for i in range(n + 1):
            u = i / n; x = (u - .5) * 2
            for j in range(k + 1):
                v = j / k; e = max(0, 1 - abs(x) ** 3.2) ** .5; f = (1 - v ** 2.4) ** .8 if v < .93 else (1 - .93 ** 2.4) ** .8 * max(0, (1 - v) / .07) ; ar = sum(sin(a * x * 2 + b + d * v * 3) for a, b, d in on) * .0035 * e * (.3 + v)
                V.append((x * w / 2 * (1 - .035 * sin(pi * v) + .02 * (1 - v)), cara * (g * e * f + ar + .004), v * h + (.03 * (1 - e) * (1 - v) if v < .2 else 0))); U.append((u, v / .92) if cara < 0 else (0, .5))
    q = k + 1
    for s in (0, 1):
        o = s * (n + 1) * q
        for i in range(n): F += [((o + i * q + j), (o + (i + 1) * q + j), (o + (i + 1) * q + j + 1), (o + i * q + j + 1)) for j in range(k)]
    malla(V, F, ET(p['id'], rug=.42, coat=.15), U); cubo(w * 1.03, .040, h * .045, M(tono(c, .62), .42), .006, z=h * .965); tubo([(-w * .46, -.036, h * .915), (w * .46, -.036, h * .915)], .005, M(tono(c, .62), .4))
def tapa_metal(r, z, m, h=.09): torno(fil([(0, z), (r, z), (r, z + h), (r * .9, z + h), (r * .87, z + h - .008), (0, z + h - .008)], [0, .01, .022, .01, .01, 0]), m, 120, onda=(60, .005))
def frasco_vidrio(p, r=.33, h=.74, dentro='miel', tapa='#d8b25e', etiqueta=(.16, .55, 150)):
    c = p['color']; per = fil([(0, .0), (r, .0), (r, h - .10), (r * .86, h - .02), (r * .86, h + .03)], [0, .06, .10, .04, 0]); torno(per, cristal(k=1.1), 80); R = r * .955; rnd = random.Random(p['id'])
    lleno = lambda m, a=h - .1: torno(fil([(0, .025), (R, .025), (R, a), (R * .92, a + .035), (0, a + .035)], [0, .05, .06, .02, 0]), m, 80)
    if dentro == 'miel': lleno(liquido(c, .55))
    elif dentro == 'crema': lleno(M(c, .45, sub=.2, grano=(5, .5)))
    elif dentro == 'mermelada': lleno(M(c, .16, coat=.6, grano=(9, .8), veta=(tono(c, 1.9), 7, .56)))
    elif dentro == 'cera': torno(fil([(0, .06), (R, .06), (R, h * .74), (0, h * .74)], [0, .03, .02, 0]), M(c, .5, sub=.35)); tubo([(0, 0, h * .74), (.004, 0, h * .80), (.012, 0, h * .845)], .008, M('#2a2320', .9))
    elif dentro == 'garbanzos':
        m = [M(tono(c, k), .5, sub=.15) for k in (.9, 1.0, 1.12)]; lleno(M(tono(c, .55), .4), h - .16)
        for z in np.arange(.06, h - .1, .068):
            for i in range(19): a = 2 * pi * (i + (.5 if int(z / .068) % 2 else 0) + rnd.uniform(-.12, .12)) / 19; bola(.041, m[rnd.randrange(3)], (R - .036) * sin(a), -(R - .036) * cos(a), z + rnd.uniform(-.008, .008), n=10)
    elif dentro == 'pimientos':
        m = [M(tono(c, k), .18, coat=.7, sub=.1) for k in (.75, 1.0, 1.25)]; lleno(M(tono(c, .5), .25, coat=.5), h - .14)
        for i in range(26): a = rnd.uniform(-1.7, 1.7); z = rnd.uniform(.12, h - .18); pon(bola(.10, m[i % 3], sx=.95, sy=.35, sz=1.5, n=14), (R - .035) * sin(a), -(R - .035) * cos(a), z, ry=rnd.uniform(-.7, .7), rz=a)
    elif dentro == 'esparragos':
        for i in range(15): a = -1.75 + 3.5 * i / 14; x, y = (R - .05) * sin(a), -(R - .05) * cos(a); pon(torno(fil([(0, 0), (.05, 0), (.053, h - .30), (.044, h - .2), (.02, h - .12), (0, h - .115)], [0, .01, .1, .06, .02, 0]), M(tono(c, 1.02), .35, coat=.3, sub=.3, veta=('#d9cf9c', 9, .6)), 18), x, y, .035)
        torno([(0, .03), (R * .72, .03), (R * .72, h - .12), (0, h - .12)], M('#e6deb4', .4))
    if tapa: tapa_metal(r * .9, h - .005, M(tapa, .28, .85) if isinstance(tapa, str) else tapa)
    z0, z1, g = etiqueta; pegada(r + .003, z0, z1, g, ET(p['id'], rug=.7))
def botella(p, vidrio, tapon='#17181a', r=.17, h=1.0, etiqueta=(.13, .50, 150), hombro=.62, cua=False, lleno=None):
    per = fil([(0, 0), (r, 0), (r, h * hombro), (r * .34, h * (hombro + .15)), (r * .32, h * .90), (r * .40, h * .905), (r * .40, h * .925), (0, h * .925)], [0, .04, .16, .10, .004, .004, .004, 0])
    o = [torno(per, vidrio, 72)]; z = h * .915
    if lleno: o.append(torno(fil([(0, .02), (r * .93, .02), (r * .93, h * hombro), (r * .27, h * (hombro + .15)), (r * .26, h * .82), (0, h * .82)], [0, .035, .15, .09, .002, 0]), lleno, 72))
    if tapon == 'corcho': o.append(torno(fil([(0, z - .02), (r * .30, z - .02), (r * .34, z + .07), (0, z + .07)], [0, .004, .012, 0]), M('#c89f6c', .8, veta=('#8d6538', 22, .58)), 40))
    elif tapon == 'madera': o += [torno(fil([(0, z), (r * .42, z), (r * .42, z + .085), (0, z + .085)], [0, .008, .015, 0]), MAD('#c69a63'), 40)]
    else: o.append(torno(fil([(0, z - .13), (r * .37, z - .13), (r * .37, z + .035), (0, z + .035)], [0, .004, .015, 0]), M(tapon, .35, coat=.3), 40))
    if cua:   # botella cuadrada: se cuadran las piezas gordas, el cuello se queda redondo
        for ob in o[:2 if lleno else 1]:
            for v in ob.data.vertices:
                x, y, _z = v.co; q = max(0, min(1, (math.hypot(x, y) / r - .36) / .3)); a = math.atan2(x, -y); s = (abs(sin(a)) ** 7 + abs(cos(a)) ** 7) ** (-1 / 7); s = 1 + (min(s, 1.32) - 1) * q; v.co.x *= s * .96; v.co.y *= s * .96
    z0, z1, g = etiqueta
    if cua: placa(r * 1.72, z1 - z0, ET(p['id'], rug=.7), -r * .963 - .003, z0)
    else: pegada(r + .003, z0, z1, g, ET(p['id'], rug=.7))
def lata_redonda(p, r=.40, h=.24):
    m = MET(); lad = M(p['color'], .32, .3, coat=.4); torno(fil([(0, 0), (r, 0), (r, h), (r * .95, h), (r * .93, h - .02), (0, h - .02)], [0, .02, .015, .008, .01, 0]), lad, 96); torno([(r * 1.004, h - .02), (r * 1.018, h - .008), (r * 1.004, h + .004)], m, 96); torno([(r * 1.004, .004), (r * 1.018, .016), (r * 1.004, .03)], m, 96)
    # la de detrás, de pie, enseña la tapa
    o = [torno(fil([(0, 0), (r, 0), (r, h), (r * .95, h), (r * .93, h - .015), (0, h - .015)], [0, .02, .015, .008, .01, 0]), m, 96), torno([(r * 1.0, h - .03), (r * 1.018, h - .012), (r * 1.0, h + .004)], m, 96)]
    d = malla([(r * .9 * sin(a), -r * .9 * cos(a), h - .010) for a in (2 * pi * i / 80 for i in range(80))], [tuple(range(80))], ET(p['id'], rug=.34, coat=.4), [(.5 + .60 * sin(a), .55 - .60 * cos(a)) for a in (2 * pi * i / 80 for i in range(80))]); o.append(d)
    pon(o, .02, .52, r * 1.02, rx=pi / 2 - .16, rz=.0)
def lata_plana(p, w=.86, d=.5, h=.17, r=.2):
    """lata ovalada o rectangular: una tumbada y otra detrás, de pie, con su tapa impresa"""
    m, k = MET(), 1.10 + r * .7   # cuanto más redonda, más se mete el rótulo hacia dentro
    def hace(tapa):
        Q = cerrada([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], r); n = len(Q); lados = M(p['color'], .32, .3, coat=.4); o = []; an = [(1, 0), (1, h * .92), (1.012, h * .94), (1.012, h), (.95, h), (.93, h - .018)]; V = [(x * f, y * f, z) for f, z in an for x, y in Q]
        o.append(malla(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(5) for j in range(n)], lados if not tapa else m)); T = [(x * .93, y * .93, h - .017) for x, y in Q]; o.append(malla(T, [tuple(range(n))], ET(p['id'], rug=.34, coat=.4) if tapa else M(tono(p['color'], 1.1), .3, .4, coat=.4), [(x / w * k + .5, y / d * k + .54) for x, y, _ in T], suave=False)); return o
    hace(False); t = [Vector((.0 + .07 * sin(a), .10 + .055 * cos(a), h + .004)) for a in (2 * pi * i / 24 for i in range(24))]; tubo([(x, y, z) for x, y, z in t], .012, m, cierra=True, plano=.6); cubo(.05, .09, .014, m, .006, 0, .02, h - .012)
    pon(hace(True), .0, d / 2 + .16, d / 2 * 1.01, rx=pi / 2 - .15)
def bidon(p, w=.60, d=.34, h=.80):
    cubo(w, d, h, M(p['color'], .35, .2, coat=.4), .035); placa(w * .86, h * .90, ET(p['id'], rug=.4, coat=.3), -d / 2 - .002, h * .05); torno(fil([(0, 0), (.055, 0), (.055, .055), (0, .055)], [0, .004, .01, 0]), M('#17181a', .4), 48, onda=(24, .02)).matrix_basis = Matrix.Translation((w * .32, 0, h)); tubo([(-w * .22, 0, h - .01), (-w * .22, 0, h + .09), (w * .10, 0, h + .09), (w * .10, 0, h - .01)] and fil([(-w * .24, 0, h - .01), (-w * .24, 0, h + .085), (w * .10, 0, h + .085), (w * .10, 0, h - .01)], .05), .016, MET())
def caja(p, w, d, h, tapa=None, giro=0, z=0, x=0, y=0, et=True, col=None):
    o = [cubo(w, d, h, M(col or p['color'], .5, coat=.15), .008)]
    if et: o.append(placa(w * .985, h * .985, ET(p['id'], rug=.5, coat=.15), -d / 2 - .0015, h * .0075))
    return pon(o, x, y, z, rz=giro)


# ================================================================ la despensa
def cuna(p, cor, dib=None, vetas=None, ojos=0, ang=52, tabla=True):
    """una cuña de queso: corteza por fuera, corte por dentro"""
    R, H, c = .95, .40, p['color']; A = math.radians(ang); n = 26; V = [(0, 0, 0), (0, 0, H)]; F = []; pasta = M(mez(c, '#fff2cc', .5), .5, sub=.18, grano=(16, .25), veta=vetas)
    for i in range(n + 1): a = -A / 2 + A * i / n; V += [(R * sin(a), R * cos(a), 0), (R * sin(a), R * cos(a), H)]
    o = [malla([V[0], V[1], V[2], V[3]], [(0, 2, 3, 1)], pasta, suave=False), malla([V[0], V[1], V[-2], V[-1]], [(0, 1, 3, 2)], pasta, suave=False)]
    q = M(cor, .62, grano=(24, .5)) if not dib else M(cor, .6, grano=(30, 1.0)); e = .028; W = []
    for i in range(n + 1): a = -A / 2 + A * i / n; W += [(sin(a) * k, cos(a) * k, z) for k, z in ((R, 0), (R + e, .012), (R + e, H - .012), (R, H))]
    o.append(malla(W, [(i * 4 + j, i * 4 + 4 + j, i * 4 + 5 + j, i * 4 + 1 + j) for i in range(n) for j in range(3)], q))
    for z, s in ((0, -1), (H, 1)): o.append(malla([(0, 0, z + s * .004)] + [(R * sin(-A / 2 + A * i / n), R * cos(-A / 2 + A * i / n), z + s * .004) for i in range(n + 1)], [(0, i + 2, i + 1) if s > 0 else (0, i + 1, i + 2) for i in range(n)], q, suave=False))
    if dib:   # la marca de la pleita, en zigzag
        for k in range(5): z = .06 + k * .07; o.append(tubo([(sin(a) * (R + e + .002), cos(a) * (R + e + .002), z + (.022 if i % 2 else -.022)) for i, a in ((i, -A / 2 + A * (i + .5) / 27) for i in range(27))], .007, M(tono(cor, .72), .7), 6))
    rnd = random.Random(p['id'])
    for lado in (-1, 1):
        for _ in range(ojos): t, z, r = rnd.uniform(.2, .85), rnd.uniform(.08, H - .08), rnd.uniform(.012, .024); a = lado * A / 2; o.append(bola(r, M(tono(c, .55), .6), R * t * sin(a), R * t * cos(a), z, n=10))
    pon(o, -.46, .06, .052, rz=-1.72)
    if not tabla: return
    q = MAD('#b27a45'); torno(fil([(0, 0), (.62, 0), (.62, .05), (0, .05)], [0, .015, .018, 0]), q, 96)   # sobre una tabla redonda
def rulo(p):
    """queso de cabra redondo con pimentón y una porción sacada"""
    R, H, n = .42, .32, 64; hueco = math.radians(58); q = M('#a8431d', .85, grano=(30, .9), veta=('#7d2c12', 14, .5)); w = M('#f6efe0', .55, sub=.25, grano=(20, .3)); c0 = -.42; V, F = [], []; per = fil([(0, 0), (R, 0), (R, H), (0, H)], [0, .05, .05, 0]); k = len(per)
    for i in range(n + 1): a = c0 + hueco / 2 + (2 * pi - hueco) * i / n; V += [(r * sin(a), -r * cos(a), z) for r, z in per]
    malla(V, [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)], q)
    for a, s in ((c0 + hueco / 2, 1), (c0 - hueco / 2, -1)): malla([(r * sin(a) * .985, -r * cos(a) * .985, z) for r, z in per], [tuple(range(k)) if s > 0 else tuple(range(k - 1, -1, -1))], w, suave=False)
    # la porción, delante
    m, W, h2 = 14, [], hueco * .9
    for i in range(m + 1): a = -h2 / 2 + h2 * i / m; W += [(r * sin(a), -r * cos(a), z) for r, z in per]
    o = [malla(W, [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(m) for j in range(k - 1)], q)] + [malla([(r * sin(a), -r * cos(a), z) for r, z in per], [tuple(range(k)) if s > 0 else tuple(range(k - 1, -1, -1))], w, suave=False) for a, s in ((-h2 / 2, 1), (h2 / 2, -1))]
    pon(o, .12, -.42, 0, rz=1.9)
def embutido(p, largo=.95, r=.17, vetas=('#e9c9b8', 11, .56), curva=.10):
    c = p['color']; n = 46; piel = M(tono(c, .55), .5, coat=.25, grano=(10, 1.0), veta=(tono(c, 1.0), 6, .5)); carne = M(c, .34, coat=.25, sub=.08, grano=(26, .4), veta=vetas); V, F, k = [], [], 36
    for i in range(n + 1): t = i / n; x = -largo / 2 + largo * t; q = r * min(1, (t / .10) ** .5 if t < .10 else 1) * (1 + .05 * sin(t * 9)); V += [(x, curva * sin(pi * t) + q * cos(2 * pi * j / k), r + q * sin(2 * pi * j / k) * .96) for j in range(k)]
    malla(V, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n) for j in range(k)] + [tuple(range(k))], piel); cap = [V[n * k + j] for j in range(k)]; malla([(x + .001, y, z) for x, y, z in cap], [tuple(range(k))], carne, suave=False)
    for t in (.16, .34, .52, .70): x = -largo / 2 + largo * t; q = r * (1 + .05 * sin(t * 9)) + .006; tubo([(x + .012 * sin(4 * a), curva * sin(pi * t) + q * cos(a), r + q * .96 * sin(a)) for a in (2 * pi * i / 30 for i in range(30))], .009, M('#efe3c8', .85), 8, cierra=True)
    rnd = random.Random(p['id'])
    for i in range(6): pon(torno(fil([(0, 0), (r * .98, 0), (r * .98, .016), (0, .016)], [0, .005, .005, 0]), carne, 48), .14 + i * .085, -.36 - .012 * i, .012 + .010 * i, ry=-.20 - .02 * i, rz=rnd.uniform(0, 6))
    et = placa(.24, .34, ET(p['id'], rug=.7), 0, 0); pon(et, -.40, -r - .06, .0, rx=-.10, rz=-.12); tubo([(-.40, -r - .07, .33), (-.36, -r * .9, .36), (-.30, -.06, r * 2)], .005, M('#c9a56b', .9), 6)
def tableta(p):
    c = '#3a1f12'; m = M(c, .30, coat=.35, sub=.03); al = M('#e2b982', .6, veta=('#b98448', 12, .55)); o = [cubo(.50, .055, .86, M(p['color'], .5), .008)]; o.append(placa(.485, .845, ET(p['id'], rug=.55), -.030, .0075)); pon(o, .14, .14, .0, rx=-.13, rz=-.16)
    t = [cubo(.52, .60, .035, m, .006)]
    for i in range(4):
        for j in range(4): t.append(cubo(.115, .135, .03, m, .012, -.195 + i * .13, -.225 + j * .15, .03))
    pon(t, -.22, -.34, 0, rz=.30); rnd = random.Random(4)
    for i, (x, y) in enumerate(((.24, -.40), (.36, -.30), (.32, -.50), (.46, -.42))): pon(bola(.045, al, sx=1.35, sy=.85, sz=.6, n=12), x, y, .028, rz=rnd.uniform(0, 3))
def turron(p):
    rnd = random.Random(7); pasta = M('#ecd9ae', .5, sub=.2, grano=(18, .5)); al = M('#f4e5c4', .5, sub=.1); piel = M('#b67d43', .6); caja(p, .98, .20, .56, y=.26, x=.03, giro=-.08)
    for q, (x, y, g) in enumerate(((-.24, -.26, .25), (.26, -.32, -.12))):
        o = [cubo(.42, .22, .13, pasta, .012)]
        for i in range(15): o.append(pon(bola(.040, al if i % 3 else piel, sx=1.3, sy=.6, sz=.8, n=10), rnd.uniform(-.18, .18), -.108 if i < 9 else rnd.uniform(-.09, .09), rnd.uniform(.03, .10) if i < 9 else .128, rz=rnd.uniform(0, 3), ry=rnd.uniform(-1, 1)))
        pon(o, x, y, 0, rz=g)
def galletas(p):
    rnd = random.Random(3); m = [M(tono('#c98d45', k), .75, grano=(22, .9), veta=('#8a5526', 9, .58)) for k in (.92, 1.06)]; caja(p, .62, .24, .80, x=.20, y=.2, giro=-.12); az = M('#fff6e2', .7)
    def g(x, y, z, rx=0, rz=0):
        o = [torno(fil([(0, 0), (.17, 0), (.175, .03), (.15, .052), (0, .056)], [0, .015, .02, .03, 0]), m[rnd.randrange(2)], 44, onda=(22, .014))]
        for _ in range(16): a, r = rnd.uniform(0, 6.3), rnd.uniform(.02, .14); o.append(bola(.006, az, r * sin(a), r * cos(a), .055, n=6))
        pon(o, x, y, z, rx=rx, rz=rz)
    for i in range(5): g(-.34 + rnd.uniform(-.012, .012), -.22 + rnd.uniform(-.012, .012), i * .057, rz=i)
    g(.0, -.46, 0); g(.36, -.40, 0)
def lote(p, cosas, cinta=None, w=1.10, d=.62, h=.36, tono_caja='#c99c63'):
    """cajón de madera con cosas dentro. cosas: [(función, x, y, escala)]"""
    m = MAD(tono_caja); g = .03
    for k in range(3): z = .015 + k * (h / 3); [cubo(w, g, h / 3 - .018, m, .008, 0, y, z) for y in (-d / 2, d / 2)]; [cubo(g, d, h / 3 - .018, m, .008, x, 0, z) for x in (-w / 2, w / 2)]
    cubo(w, d, .02, m, .004); [cubo(.05, .05, h, m, .006, x, y) for x in (-w / 2 + .05, w / 2 - .05) for y in (-d / 2 + .05, d / 2 - .05)]; placa(.62, .62 / 2.6, ET(p['id'], rug=.7), -d / 2 - .0165, h * .16)
    paja, rnd = M('#e3cd96', .9), random.Random(p['id'])
    for _ in range(170): x, y = rnd.uniform(-w / 2 + .06, w / 2 - .06), rnd.uniform(-d / 2 + .05, d / 2 - .05); a, z = rnd.uniform(0, 6.3), h * rnd.uniform(.72, .95); L = rnd.uniform(.05, .11); tubo([(x - L * cos(a), y - L * .5 * sin(a), z - .02), (x, y, z + .022), (x + L * cos(a), y + L * .5 * sin(a), z - .015)], .0045, paja, 4, plano=.5)
    global RAIZ; casa = RAIZ
    for f, q, x, y, s, gz, *zz in cosas: RAIZ = bpy.data.objects.new('g', None); esc.collection.objects.link(RAIZ); RAIZ.parent = casa; RAIZ.matrix_basis = Matrix.Translation((x, y, h * (zz[0] if zz else .46))) @ Matrix.Rotation(gz, 4, 'Z') @ Matrix.Scale(s, 4); f(PRO[q])
    RAIZ = casa
aove = lambda p: botella(p, M('#1c2a10', .06, coat=.8, trans=.25), '#17181a'); arbe = lambda p: botella(p, cristal('#f3f6e6', 1.2), 'madera', r=.16, h=.96, cua=True, lleno=liquido('#c3b53a', .8), etiqueta=(.12, .47, 0)); vinag = lambda p: botella(p, cristal('#fff4ea', 1.2), 'corcho', r=.19, h=.86, etiqueta=(.13, .47, 140), hombro=.56, lleno=liquido(tono(p['color'], 1.5), .7))
miel = lambda p: frasco_vidrio(p, .34, .70, 'miel', '#d8b25e', (.12, .54, 118)); piq = lambda p: frasco_vidrio(p, .33, .74, 'pimientos', '#e9e4d6', (.17, .53, 128)); higo = lambda p: frasco_vidrio(p, .32, .60, 'mermelada', '#f3eee0', (.12, .46, 122))


# ================================================================ perfumes
def perfume(p, forma=0, tapon='negro', r=.05):
    c = mez(p['color'], '#ffffff', .22); w, d, h = ((.54, .26, .66), (.46, .30, .60), (.56, .24, .58), (.40, .40, .56))[forma]; tp = {'negro': NEGRO, 'oro': ORO, 'madera': lambda: MAD('#8a5a34'), 'crema': lambda: M('#f3e9da', .35, coat=.4), 'plata': MET}[tapon]()
    if forma == 3: R = .27; torno(fil([(0, 0), (R, 0), (R, h), (.09, h + .02), (.09, h + .05)], [0, .04, .07, .01, 0]), cristal(k=1.4), 80); torno(fil([(0, .05), (R * .9, .05), (R * .9, h * .86), (0, h * .86)], [0, .03, .01, 0]), liquido(c, .85), 80); pegada(R + .003, .13, .13 + .30, 82, ET(p['id'], rug=.6))
    else:
        cubo(w, d, h, cristal(k=1.4), r, seg=6); cubo(w - .07, d - .07, h * .80, liquido(c, .85), r * .7, z=.055, seg=5); im = bpy.data.images.load(f'{DIR}/et/{p["id"]}.png', check_existing=True); a = im.size[0] / im.size[1]; hh = min(h * .56, (w - .12) / a); placa(hh * a, hh, ET(p['id'], rug=.6), -d / 2 - .0025, h * .40 - hh / 2 + .02)
    torno(fil([(.0, h), (.085, h), (.085, h + .045), (0, h + .045)], [0, .004, .004, 0]), MET() if tapon == 'plata' else ORO(), 48)
    if forma in (0, 2): cubo(.20, .17, .20, tp, .022, z=h + .045, seg=4)
    elif forma == 1: torno(fil([(0, h + .045), (.115, h + .045), (.115, h + .27), (0, h + .27)], [0, .006, .02, 0]), tp, 64)
    else: bola(.135, tp, z=h + .15)
def vela(p):
    c = p['color']; r, h = .33, .64; v = cristal(k=1.2); torno(fil([(0, 0), (r, 0), (r, h), (r - .018, h), (r - .018, .06)], [0, .05, .008, .008, 0]), v, 80); torno(fil([(0, .055), (r - .022, .055), (r - .022, h * .74), (r * .82, h * .725), (0, h * .725)], [0, .03, .01, .02, 0]), M(c, .5, sub=.35), 80); tubo([(0, 0, h * .72), (.004, 0, h * .80), (.014, 0, h * .85)], .009, M('#2a2320', .9)); pegada(r + .003, .13, .43, 88, ET(p['id'], rug=.7))
def mikado(p):
    c = mez(p['color'], '#ffffff', .30); h = .50; cubo(.42, .30, h, cristal(k=1.4), .05, seg=6); cubo(.36, .24, h * .66, liquido(c, .85), .035, z=.045, seg=5); torno(fil([(.07, h - .01), (.085, h), (.085, h + .09), (.05, h + .09), (.05, h + .02)], [0, .004, .008, .004, 0]), NEGRO(), 40); placa(.24, .24, ET(p['id'], rug=.6), -.1525, .10); m = M('#cfa877', .8)
    for a, b in ((-.42, .1), (-.24, -.2), (-.08, .2), (.10, -.1), (.27, .15), (.44, -.05)): tubo([(-a * .10, 0, .10), (a * .62, b * .5, 1.12)], .010, m, 8)
def bruma(p):
    c = p['color']; torno(fil([(0, 0), (.19, 0), (.19, .60), (.07, .66), (.07, .70)], [0, .03, .06, .01, 0]), M(c, .3, coat=.6), 72); pegada(.193, .12, .47, 105, ET(p['id'], rug=.6)); torno(fil([(0, .69), (.085, .69), (.085, .78), (0, .78)], [0, .005, .01, 0]), ORO(), 48); torno(fil([(0, .78), (.055, .78), (.055, .87), (0, .87)], [0, .004, .012, 0]), NEGRO(), 40); pon(torno([(0, 0), (.012, 0), (.012, .02), (0, .02)], ORO(), 16), 0, -.055, .83, rx=pi / 2)
def estuche(p, tonos, mini=False):
    """caja abierta con los frascos tumbados y su nombre en la tapa"""
    m = M('#5b1a33' if mini or 'flor' not in p['id'] else '#f0b7c4', .55); w, d, h = 1.0, .56, .13; g = .025; cubo(w, d, .02, m, .004); [cubo(w, g, h, m, .006, 0, y) for y in (-d / 2, d / 2)]; [cubo(g, d, h, m, .006, x, 0) for x in (-w / 2, w / 2)]; cubo(w - .05, d - .05, .045, M('#f4e6d8', .9, grano=(50, .3)), .004, z=.02)
    o = [cubo(w, .03, d, m, .006), placa(d * .78 * 1.5, d * .78, ET(p['id'], rug=.6), -.0165, d * .11)]; pon(o, 0, d / 2 + .02, h * .8, rx=-.16); n = len(tonos)
    for i, c in enumerate(tonos):
        x = (i - (n - 1) / 2) * (w - (.36 if mini else .20)) / (n - 1); c = mez(c, '#ffffff', .25)
        if mini: q = [cubo(.20, .10, .26, cristal(k=1.4), .02), cubo(.165, .07, .20, liquido(c, .85), .015, z=.025), torno(fil([(0, .26), (.045, .26), (.045, .38), (0, .38)], [0, .004, .012, 0]), ORO(), 32)]
        else: q = [torno(fil([(0, 0), (.044, 0), (.044, .29), (.03, .31)], [0, .02, .01, 0]), cristal(k=1.4), 32), torno(fil([(0, .015), (.037, .015), (.037, .24), (0, .24)], [0, .015, .002, 0]), liquido(c, .85), 32), torno(fil([(0, .30), (.042, .30), (.042, .41), (0, .41)], [0, .004, .008, 0]), NEGRO(), 32)]
        pon(q, x, -.20, .115 if not mini else .12, rx=-pi / 2)


# ================================================================ el gimnasio
def shaker(p):
    torno(fil([(0, 0), (.20, 0), (.25, .78), (.25, .80)], [0, .04, .01, 0]), M('#17191c', .4, coat=.3), 80); pegada(.2385, .22, .58, 120, ET(p['id'], rug=.4, coat=.3)); o = M(p['color2'], .38, coat=.35); torno(fil([(0, .79), (.268, .79), (.268, .92), (.22, .99), (0, .99)], [0, .01, .04, .03, 0]), o, 120, onda=(60, .004)); torno(fil([(0, .99), (.075, .99), (.07, 1.07), (0, 1.07)], [0, .01, .015, 0]), NEGRO(), 40).matrix_basis = Matrix.Translation((.10, -.02, 0)); tubo(fil([(-.17, 0, .98), (-.17, 0, 1.16), (.02, 0, 1.16), (.02, 0, .98)], .08), .020, NEGRO(), 12, plano=1.6)
def expositor(p, que):
    """una caja abierta con sus barritas o sobres asomando"""
    c = p['color']; w, d, h = .94, .46, .40; m = M(c, .5, coat=.15); [cubo(w, .014, h, m, .003, 0, y) for y in (-d / 2, d / 2)]; [cubo(.014, d, h, m, .003, x, 0) for x in (-w / 2, w / 2)]; cubo(w, d, .014, m, 0); placa(w * .985, h * .985, ET(p['id'], rug=.5, coat=.15), -d / 2 - .0085, .003); o = [cubo(w, .014, .40, m, .003), placa(w * .8, .01, M('#ffffff'), -.009, .33)]; pon(o, 0, d / 2, h - .01, rx=-.20); rnd = random.Random(5)
    for i in range(9 if que == 'barrita' else 11):
        n = 9 if que == 'barrita' else 11; x = (i - (n - 1) / 2) * (w - .13) / (n - 1); q = [cubo((w - .16) / n * .92, .30, .54 if que == 'barrita' else .60, M(tono(c, (1.35, .8, 1.05)[i % 3]) if que == 'barrita' else ('#f7f6f3', tono(c, 1.0))[i % 2], .3, .15, coat=.5), .02)]; pon(q, x, .02 + rnd.uniform(-.01, .01), .02, rz=rnd.uniform(-.05, .05), ry=rnd.uniform(-.03, .03))
def sobres(p):
    caja(p, .56, .22, .72, x=.10, y=.12, giro=-.18); c = p['color']; rnd = random.Random(2)
    for i in range(4): o = [cubo(.11, .035, .50, M(('#f7f6f3', c)[i % 2], .32, .1, coat=.4), .015), cubo(.115, .008, .04, M(tono(c, .7), .4), .002, z=.485), cubo(.115, .008, .04, M(tono(c, .7), .4), .002, z=-.02)]; pon(o, -.30 + i * .13, -.24 - .02 * i, .02, rx=-pi / 2 + .04, rz=.55 + i * .10)
def rollo(p, ancho, vueltas, r0, g, m, hebilla=True, x=0, y=0, z=0, giro=0, tilt=.0):
    o, R = espiral(ancho, vueltas, r0, g, m); q = [o]; hb = MET(); a = 0
    if hebilla:
        for s in ((-.16, .16) if ancho > .3 else (0,)): zc = ancho / 2 + s * ancho; H = ancho * (.36 if ancho > .3 else 1.12); W = H * .92; P = fil([(-W / 2, -R - .018, zc - H / 2), (W / 2, -R - .018, zc - H / 2), (W / 2, -R - .018, zc + H / 2), (-W / 2, -R - .018, zc + H / 2), (-W / 2, -R - .018, zc - H / 2 + .001)], .03); q += [tubo(P, .014, hb, 10), tubo([(-W / 2, -R - .02, zc), (W / 2 + .01, -R - .026, zc)], .011, hb, 8)]
    pon(q, x, y, z, rz=giro); return R
def straps(p): m = tela(p['color'], .85, 'sarga'); q = NEGRO(); [rollo(p, .17, 4.2, .09, .024, m, False, x, y, 0, g) for x, y, g in ((-.27, .06, .3), (.27, -.06, -.6))]; [cubo(.085, .012, .172, q, .004, x, y) for x, y in ((-.27, .06 - .222), (.27, -.06 - .222))]


# ================================================================ ropa: piezas planas, algo hinchadas, vistas de frente
def pieza(Q, m, alto=.042, borde=.07, y=0, arrugas=(), surcos=(), n=190):
    """rellena un contorno (x, z) con una tela que se abomba. arrugas: (x0,z0,x1,z1,alto,ancho). surcos: costuras, igual pero hacia dentro"""
    Q = np.array(Q, float); a, b = Q, np.roll(Q, -1, 0); lo, hi = Q.min(0), Q.max(0); paso = max(hi - lo) / n; X, Z = np.meshgrid(np.arange(lo[0] - paso, hi[0] + 2 * paso, paso), np.arange(lo[1] - paso, hi[1] + 2 * paso, paso), indexing='ij'); P = np.stack([X.ravel(), Z.ravel()], 1)
    den = np.full(len(P), False); cer = np.zeros_like(P); dis = np.full(len(P), 9.)
    for (ax, az), (bx, bz) in zip(a, b):
        cr = (az > P[:, 1]) != (bz > P[:, 1]); den ^= cr & (P[:, 0] < (bx - ax) * (P[:, 1] - az) / ((bz - az) or 1e-9) + ax); e = np.array([bx - ax, bz - az]); L = (e @ e) or 1e-9; t = np.clip(((P - (ax, az)) @ e) / L, 0, 1); c = np.array([ax, az]) + t[:, None] * e; d = np.hypot(*(P - c).T); k = d < dis; dis[k] = d[k]; cer[k] = c[k]
    h = np.where(den, alto * np.sqrt(np.clip(1 - (1 - np.minimum(dis / borde, 1)) ** 2, 0, 1)), 0); suave = np.clip(dis / .03, 0, 1)
    for x0, z0, x1, z1, am, an in list(arrugas) + [(*s, -.007, .006) for s in surcos]:
        e = np.array([x1 - x0, z1 - z0]); t = np.clip(((P - (x0, z0)) @ e) / (e @ e), 0, 1); d = np.hypot(*(P - (np.array([x0, z0]) + t[:, None] * e)).T); h += am * np.exp(-(d / an) ** 2) * (np.sin(pi * np.clip(t, .02, .98)) ** .6 if am > 0 or an > .01 else 1) * suave * den
    P = np.where(den[:, None], P, cer); s0, s1 = X.shape; id = np.arange(s0 * s1).reshape(s0, s1); q = np.stack([id[:-1, :-1], id[1:, :-1], id[1:, 1:], id[:-1, 1:]], -1).reshape(-1, 4); q = q[den[q].any(1)]; us = np.unique(q); mapa = np.zeros(s0 * s1, int); mapa[us] = np.arange(len(us))
    return malla(np.stack([P[us, 0], y - h[us], P[us, 1]], 1), mapa[q], m, corte=80)
esp = lambda P: P + [(-x, z) for x, z in reversed(P) if abs(x) > 1e-6]   # la otra mitad
arco = lambda x, z0, z1, n=12: [(x * cos(t), z0 + (z1 - z0) * (1 - sin(t))) if 0 else (x * cos(pi / 2 * i / n), z1 + (z0 - z1) * (1 - sin(pi / 2 * i / n)) ) for i in range(n + 1) for t in (0,)]
def cuello(x, z0, z1, n=12): return [(x * cos(pi / 2 * i / n), z0 - (z0 - z1) * sin(pi / 2 * i / n)) for i in range(n + 1)]   # del hombro al centro
def torso(m, col, larga=False, ancho=.285, bajo=.04, cu=(.115, .93, .84), sisa=.68, extra=(), arr=(), man=None, puno=None, bajera=None, y=0):
    """camiseta, sudadera o jersey: contorno, espalda por dentro, mangas y puños"""
    cx, cz, cb = cu; ho = (.305, .885); ma = man or ([(.505, .665), (.415, .575)] if not larga else [(.500, .175), (.405, .150)]); C = cuello(cx, cz, cb)
    der = fil([C[0], ho, ma[0], ma[1], (ancho - .005, sisa), (ancho, bajo), (0, bajo - .008)], [0, .07, .018, .018, .035, .03, 0]); Q = esp([C[-1]] + C[-2:0:-1] + der)
    pieza(esp([(0, cz - .035)] + [(x, cz - .035 * (1 - (x / cx) ** 2)) for x in np.linspace(.01, cx, 8)] + [(cx + .05, cz - .03), (cx, cb - .06), (0, cb - .08)]), M(tono(col, .55), .9), .004, .03, y=.012, n=60)   # la espalda, por dentro
    ar = [(.27, sisa - .01, .16, sisa - .16, .012, .022), (-.27, sisa - .01, -.15, sisa - .18, .012, .022), (.25, sisa - .06, .20, .30, .010, .026), (-.25, sisa - .10, -.21, .24, .010, .026), (.05, .16, .22, .10, .008, .03), (-.10, .30, .10, .22, .007, .04), (.31, .82, .36, .70, .010, .02), (-.31, .82, -.37, .69, .010, .02)] + list(arr)
    su = [(.30, .878, .272, sisa + .01), (-.30, .878, -.272, sisa + .01)]
    if not puno: su += [(-ancho + .01, bajo + .035, ancho - .01, bajo + .035)] + ([(.488, .648 + .035 - .0, .398 + .0, .60)] and [])
    if larga: ar += [(.33, .74, .40, .58, .014, .022), (.36, .56, .43, .44, .012, .02), (.42, .40, .45, .28, .010, .02), (-.33, .72, -.41, .56, .014, .022), (-.37, .54, -.43, .40, .012, .02), (-.42, .38, -.46, .27, .010, .02)]
    pieza(Q, m, .042, .075, y=y, arrugas=ar, surcos=su + list(extra)); return Q
def ribete(cu, m, r=.017, plano=.7, y=-.022, baja=0):
    cx, cz, cb = cu; C = cuello(cx, cz, cb); P = [(-x, z) for x, z in C[:-1]] + list(reversed(C)); tubo([(x, y - .010 * (1 - abs(x) / cx), z - baja) for x, z in P], r, m, 10, plano); tubo([(x, .004, cz - .035 * (1 - (x / cx) ** 2) + .004) for x in np.linspace(-cx, cx, 16)], r * .8, m, 8, plano)
def punos(m, larga=True, ancho=.285, bajo=.04, man=((.500, .175), (.405, .150)), alto=.075):
    (x0, z0), (x1, z1) = man; d = Vector((.045, .22)).normalized(); L = alto; u = .034   # el puño sale de dentro de la manga
    for s in (1, -1): pieza([(s * x, z) for x, z in cerrada([(x0 - .012 - d.x * u, z0 + u), (x1 + .012 - d.x * u, z1 + u), (x1 + .017 + d.x * .1 * L, z1 - L), (x0 - .010 + d.x * .1 * L, z0 - L)], .010)], m, .030, .025, y=.004, n=50)
    pieza(cerrada([(-ancho + .004, bajo + .012), (ancho - .004, bajo + .012), (ancho - .022, bajo - alto), (-ancho + .022, bajo - alto)], .015), m, .036, .035, y=-.008, n=110)
def boton(x, z, y, m, r=.011): pon(torno(fil([(0, 0), (r, 0), (r, .006), (0, .006)], [0, .002, .002, 0]), m, 20), x, y, z, rx=pi / 2)
def etiqueta_tela(z=.875, m=None): placa(.05, .028, M('#f7f1e4', .8), .004, z - .02)
def camiseta(p, rayas=None, tipo='punto'):
    c = p['color']; m = tela(c, tipo=tipo, rayas=rayas); cu = (.115, .93, .845); torso(m, c, cu=cu); ribete(cu, tela(c, tipo='canale')); etiqueta_tela(.895)
def polo(p):
    c = p['color']; m = tela(c, tipo='punto'); cu = (.105, .93, .80); torso(m, c, cu=cu, extra=[(-.022, .80, -.022, .64), (.022, .80, .022, .64)]); k = tela(c, tipo='canale'); placa(.044, .17, tela(tono(c, 1.0)), -.0535, .635); [boton(0, z, -.055, M('#e9e2d2', .3, coat=.4)) for z in (.67, .72, .77)]
    for s in (1, -1): pieza([(s * x, z) for x, z in cerrada([(.0, .785), (.055, .755), (.135, .875), (.115, .955), (.095, .945)], .012)], k, .020, .02, y=-.040, n=50)
    tubo([(x, .0, .955 - .02 * (1 - (x / .11) ** 2)) for x in np.linspace(-.11, .11, 12)], .018, k, 8, .7)
def camisa(p):
    c = p['color']; m = tela(c, tipo='sarga'); cu = (.10, .93, .83); torso(m, c, True, cu=cu, ancho=.29, bajo=.0, extra=[(-.026, .84, -.026, .0), (.026, .84, .026, .0), (.075, .60, .185, .60), (.075, .60, .075, .47), (.185, .60, .185, .47), (.075, .47, .13, .445), (.185, .47, .13, .445)]); [boton(0, z, -.050, M('#a88d62', .35, coat=.4), .013) for z in (.10, .22, .34, .46, .58, .70, .80)]
    for s in (1, -1): pieza([(s * x, z) for x, z in cerrada([(.004, .855), (.075, .765), (.145, .865), (.115, .965), (.085, .955)], [.004, .01, .01, .015, .015])], m, .018, .018, y=-.044, n=60); pieza([(s * x, z) for x, z in cerrada([(.503, .185), (.400, .160), (.402, .085), (.498, .105)], .012)], m, .030, .03, y=-.004, n=40)
    tubo([(x, .0, .962 - .015 * (1 - (x / .11) ** 2)) for x in np.linspace(-.11, .11, 12)], .020, m, 8, .7)
def sudadera(p, capucha=False, tipo='felpa', canal=None, cuello_alto=False, chaqueta=False):
    c = p['color']; m = tela(c, tipo=tipo); k = tela(tono(c, .93), tipo='canale'); cu = (.12, .925, .85) if not chaqueta else (.105, .93, .56); ex = [(0, .56, 0, .05)] if chaqueta else []; torso(m, c, True, cu=cu, bajo=.07, puno=True, extra=ex); punos(k, bajo=.07)
    if cuello_alto: pieza(fil([(-.128, .945), (-.112, 1.035), (.112, 1.035), (.128, .945), (.09, .862), (0, .835), (-.09, .862), (-.128, .945)], .02)[:-1], k, .046, .045, y=-.012, n=90); tubo([(x, -.058 + .02 * (x / .118) ** 2, .945 - .012 * (1 - (x / .118) ** 2)) for x in np.linspace(-.118, .118, 14)], .005, M(tono(c, .62), .9), 6)
    elif capucha:
        pieza(esp([(0, 1.13)] + [(.20 * sin(t), .92 + .21 * cos(t)) for t in np.linspace(.12, 1.75, 14)] + [(.10, .83), (0, .80)]), m, .05, .07, y=.03, n=120, arrugas=[(-.12, 1.02, .02, 1.08, .008, .03)]); pieza(esp([(0, 1.075)] + [(.125 * sin(t), .93 + .145 * cos(t)) for t in np.linspace(.12, 2.6, 16)] + [(0, .80)]), M(tono(c, .45), .95), .004, .03, y=-.026, n=80)
        tubo([(.138 * sin(t), -.040 - .012 * abs(cos(t / 2)), .925 + .150 * cos(t)) for t in np.linspace(-2.75, 2.75, 40)], .022, m, 10, .8); pieza(cerrada([(-.165, .12), (.165, .12), (.165, .22), (.115, .345), (-.115, .345), (-.165, .22)], .02), m, .024, .02, y=-.044, n=90); q = M('#efe8da', .85)
        for s in (1, -1): tubo([(s * .045, -.066, .80), (s * .055, -.078, .70), (s * .05, -.076, .60)], .007, q, 8); boton(s * .045, .802, -.062, MET(), .010); tubo([(s * .05, -.077, .605), (s * .05, -.077, .575)], .009, MET(), 8)
    elif chaqueta:
        for s in (1, -1): tubo([(s * x, -.048 + .035 * (z - .56) / .37, z) for x, z in reversed(cuello(.105, .93, .56))], .017, k, 8, .6)
        tubo([(0, -.056, .57), (0, -.056, .0)], .020, k, 8, .4); tubo([(x, .0, .932 - .03 * (1 - (x / .105) ** 2)) for x in np.linspace(-.105, .105, 12)], .017, k, 8, .7); [boton(.0, z, -.064, M('#7a5a36', .4, coat=.3), .015) for z in (.05, .17, .29, .41, .53)]
    else: ribete(cu, k, .022); etiqueta_tela(.893)
def pantalon(p, tipo='sarga', corto=False, cinta=True, hilo=None, jogger=False):
    c = p['color']; m = tela(c, tipo='felpa' if jogger else tipo); z0 = .47 if corto else (.045 if jogger else .0); xe, xi = (.255, .035) if corto else ((.195, .085) if jogger else (.205, .055)); Q = esp([(0, .985)] + fil([(.02, .985), (.185, .99), (.245, .78), (xe, z0), (xi, z0 - .004), (.012, .655), (0, .66)], [0, .01, .10, .012, .012, .03, 0])); s = []
    for k in (1, -1): s += [(k * .10, .935, k * .195, .80)] + ([(k * (xe - .012), z0 + .035, k * (xi + .006), z0 + .032)] if not jogger else [])
    if not jogger: s += [(0, .93, 0, .70), (.03, .93, .034, .79), (.034, .79, 0, .74)]
    ar = [(.02, .67, .15, .74, .008, .020), (-.02, .67, -.15, .73, .008, .020), (.05, .62, .20, .66, .006, .018), (-.05, .61, -.21, .66, .006, .018), *[(k * .148, .84, k * (.125 if jogger or not corto else .145), z0 + .01, .010, .010) for k in (1, -1)]] + ([] if corto else [(.08, .36, .20, .40, .005, .018), (-.07, .34, -.20, .39, .005, .018)])
    pieza(Q, m, .036, .05, arrugas=ar, surcos=s, n=230); w = tela(tono(c, .92), tipo='canale') if jogger else m; pieza(cerrada([(-.186, .935), (.186, .935), (.180, 1.0), (-.180, 1.0)], .010), w, .034, .022, y=-.010, n=120); pieza(cerrada([(-.17, .975), (.17, .975), (.168, 1.012), (-.168, 1.012)], .008), M(tono(c, .45), .9), .004, .02, y=.006, n=60)
    if jogger:
        for k in (1, -1): pieza([(k * x, z) for x, z in cerrada([(.198, .055), (.082, .052), (.092, -.025), (.186, -.022)], .012)], w, .034, .03, y=-.004, n=50); tubo([(k * .02, -.050, .955), (k * .035, -.054, .88), (k * .03, -.050, .80)], .007, M('#efe8da', .85), 8)
    else:
        boton(0, .967, -.045, M('#b98a4a', .3, .8) if hilo else M('#6a5a3c', .4, coat=.3), .014); [cubo(.018, .014, .085, m, .004, x, -.044, .925) for x in (-.125, .125)]
    if hilo:
        q = M(hilo, .8)
        for a, b, e, f, *_ in s[:1] + s[2:3] if 0 else s: tubo([(a + (e - a) * t + .007, -.0375, b + (f - b) * t) for t in np.linspace(.04, .96, 14)], .0024, q, 5)
def calcetines(p):
    for i, (c, x, g) in enumerate((('#efe8da', -.27, .10), ('#23392d', .0, .02), (p['color'], .27, -.06))):
        Q = cerrada([(-.085, .30), (-.085, .95), (.085, .95), (.09, .36), (.25, .17), (.24, .06), (.12, .03), (-.02, .12)], [.05, .008, .008, .10, .06, .05, .06, .10]); antes = set(esc.collection.objects); pieza(Q, tela(c, tipo='punto'), .045, .06, n=120, arrugas=[(-.06, .33, .07, .40, .012, .02), (-.05, .26, .09, .32, .010, .02)]); pieza(cerrada([(-.089, .80), (.089, .80), (.089, .955), (-.089, .955)], .010), tela(tono(c, .93), tipo='canale'), .046, .05, y=-.004, n=60); pieza(cerrada([(.13, .02), (.26, .08), (.255, .185), (.17, .20), (.10, .10)], .03), tela(tono(c, .72)), .046, .05, y=-.002, n=50); pon([o for o in esc.collection.objects if o not in antes], x - .04, -.03 * i, 0, ry=g)
def bufanda(p):
    c = p['color']; m = tela(c, tipo='lana'); r = random.Random(1)
    def tira(x, z0, z1, y, g, w=.15):
        antes = set(esc.collection.objects); pieza(cerrada([(-w, z0), (w, z0), (w, z1), (-w, z1)], .02), m, .05, .06, y=y, n=150, arrugas=[(-.07, z0 + .1, -.04, z1 - .1, .008, .025), (.05, z0 + .05, .08, z1 - .2, .008, .025)]); [tubo([(-w + .015 + i * (2 * w - .03) / 13, y - .02, z0 + .01), (-w + .015 + i * (2 * w - .03) / 13 + r.uniform(-.008, .008), y - .012, z0 - .09)], .007, M(tono(c, .95), .9), 6) for i in range(14)]; pon([o for o in esc.collection.objects if o not in antes], x, 0, 0, ry=g)
    tira(.12, .10, .86, 0, -.10); tira(-.13, .20, .88, -.03, .09); pieza(cerrada([(-.32, .74), (.33, .74), (.30, 1.0), (-.29, 1.0)], .10), m, .085, .11, y=-.05, n=150, arrugas=[(-.24, .82, .24, .80, .014, .022), (-.22, .92, .22, .93, .014, .022)])
def tote(p):
    c = p['color']; m = tela(c, tipo='sarga'); pieza(cerrada([(-.36, .02), (.36, .02), (.34, .72), (-.34, .72)], [.05, .05, .008, .008]), m, .055, .10, arrugas=[(-.30, .08, -.12, .20, .012, .03), (.30, .08, .14, .22, .012, .03), (-.2, .60, -.1, .3, .007, .04), (.22, .58, .12, .3, .007, .04)], surcos=[(-.33, .665, .33, .665)]); placa(.40, .364, ET('tote', alfa=True, rug=.85), -.074, .19)
    for s, y in ((-1, .02), (1, -.045)): tubo(fil([(-.17, y, .62), (-.17, y, .98), (.17, y, .98), (.17, y, .62)], .17), .026, m, 10, .28)
    [cubo(.056, .012, .07, m, .004, x, -.058, .60) for x in (-.17, .17)]
def gorra(p):
    c = p['color']; m = tela(c, tipo='sarga'); R = .36; per = [(R * cos(t) ** .72, .05 + .29 * sin(t) ** .92) for t in np.linspace(0, pi / 2, 26)]; torno([(R * .99, .0)] + per, m, 96); q = M(tono(c, .55), .9)
    for i in range(6): a = i * pi / 3 + pi / 6; tubo([(r * 1.003 * sin(a), -r * 1.003 * cos(a), z + .002) for r, z in per[:-1]], .0035, q, 6); b = a + pi / 6; r, z = per[14]; pon(torno([(.010, 0), (.018, .003), (.018, -.004)], q, 16), r * sin(b), -r * cos(b), z + .004, rx=.75, rz=b)
    bola(.022, m, z=.345, sz=.6, sx=1.0001); V, N, K, A = [], 40, 12, 1.12
    for i in range(N + 1):
        s = 2 * i / N - 1; a = A * s
        for j in range(K + 1): t = j / K; L = .37 * (1 - abs(s) ** 2.6) ** .5 * t; x, y = R * .985 * sin(a), -R * .985 * cos(a) - L; V.append((x, y, .030 - .16 * (x / R) ** 2 * (.25 + .75 * t) - .06 * t * t))
    k = K + 1; o = malla(V, [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(N) for j in range(K)], m); g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = .020; g.offset = 0
    [tubo([(V[i * k + j][0], V[i * k + j][1], V[i * k + j][2] + .0108) for i in range(3, N - 2)], .0022, q, 5) for j in (4, 6, 8, 10)]
def gorro(p):
    c = p['color']; m = tela(c, tipo='lana'); torno([(.30, .10)] + [(.30 * cos(t) ** .7 + .012, .20 + .42 * sin(t)) for t in np.linspace(0, pi / 2 - .02, 24)] + [(0, .622)], m, 192, onda=(44, .016), corte=80); torno(fil([(.29, .02), (.335, .02), (.345, .24), (.30, .25)], [0, .03, .04, 0]), tela(c, tipo='lana'), 192, onda=(44, .022), corte=80); placa(.075, .05, M('#7a5a36', .6), -.352, .11)
def mochila(p):
    c = p['color']; m = tela(c, .8, 'sarga'); q = M('#8a5a34', .5, grano=(30, .4)); cubo(.62, .32, .84, m, .11, seg=8); cubo(.50, .12, .36, m, .05, y=-.18, z=.08, seg=6); cubo(.64, .37, .26, m, .09, y=-.012, z=.64, seg=8); w = MET()
    for x in (-.15, .15): cubo(.045, .012, .42, q, .004, x, -.206, .40); cubo(.045, .02, .24, q, .004, x, -.246, .27); P = [(x - .034, -.262, .40), (x + .034, -.262, .40), (x + .034, -.262, .455), (x - .034, -.262, .455)]; tubo(P, .008, w, 8, cierra=True)
    tubo(fil([(-.08, .05, .88), (-.08, .05, .99), (.08, .05, .99), (.08, .05, .88)], .06), .016, q, 10, .6); placa(.11, .07, q, -.2425, .13)
    for s in (1, -1): tubo(fil([(s * .24, .15, .82), (s * .37, .22, .66), (s * .38, .22, .32), (s * .28, .16, .08)], .16), .032, m, 10, .35)


# ================================================================ qué es cada cosa. (función, tamaño en el cuadro, de frente a la pared, giro)
b = lambda k=.88, **o: (lambda p: bote(p, **o), k); s_ = lambda k=.74: (pastillero, k); g_ = lambda f, k=.90: (f, k, True); naranja = lambda: M('#e8501a', .38, coat=.35)
HACE = {
 'whey-choco': b(), 'whey-2kg': b(.94, r=.40, h=.92), 'whey-fresa': b(), 'isolate': b(), 'isolate-choco': b(), 'caseina': b(), 'creatina': (lambda p: bote(p, .31, .62, naranja()), .74), 'creatina-1kg': (lambda p: bote(p, .35, .74, naranja()), .84), 'pre': b(.74, r=.31, h=.60), 'pre-sin': b(.74, r=.31, h=.60), 'bcaa': b(.74, r=.31, h=.60), 'colageno': b(.74, r=.31, h=.60),
 'creatina-caps': s_(), 'cafeina': s_(.70), 'omega': s_(), 'magnesio': s_(), 'multi': s_(), 'vitd': s_(.70), 'melatonina': s_(.68), 'hmb': s_(), 'cacahuete': b(.80, r=.36, h=.70, tapa=None), 'vegana': (bolsa, .90), 'clear-whey': (bolsa, .82), 'gainer': (lambda p: bolsa(p, .82, 1.08, .20), .95), 'avena': (bolsa, .88),
 'barritas': (lambda p: expositor(p, 'barrita'), .88), 'geles': (lambda p: expositor(p, 'gel'), .88), 'electrolitos': (sobres, .86), 'shaker': (shaker, .90), 'cinturon': (lambda p: rollo(p, .34, 2.6, .24, .03, M('#26221f', .48, grano=(26, .5), coat=.15)), .82, False, .30, .20), 'straps': (straps, .84, False, 0, .22),
 'aove': (aove, .92), 'aove-arbe': (arbe, .92), 'aove-hoji': (lambda p: botella(p, M('#26340f', .06, coat=.8, trans=.25), '#c9a24a', r=.185, h=1.04, cua=True, etiqueta=(.14, .55, 0)), .95), 'aove-lata': (bidon, .86, False, .30), 'vinagre': (vinag, .82), 'modena': (vinag, .82),
 'manchego': (lambda p: cuna(p, '#6e4a22', True, ojos=5), .88, False, 0, .16), 'oveja': (lambda p: cuna(p, '#c79a4e', ojos=2), .88, False, 0, .16), 'azul': (lambda p: cuna({**p, 'color': '#f1ecdc'}, '#d8d2bf', vetas=('#5f7f8f', 7, .56), ang=46), .82, False, 0, .16), 'cabra': (rulo, .84, False, 0, .16),
 'lomo': (lambda p: embutido(p), .92, False, .16, .14), 'chorizo': (lambda p: embutido(p, .92, .155, ('#f0d5c0', 17, .60), .14), .92, False, .16, .14), 'bonito': (lata_redonda, .86, False, 0, .10), 'ventresca': (lambda p: lata_plana(p, r=.24), .88, False, .10, .10), 'anchoas': (lambda p: lata_plana(p, r=.08), .88, False, .10, .10), 'mejillones': (lambda p: lata_plana(p, .84, .54, .19, .26), .88, False, -.10, .10),
 'piquillo': (piq, .80), 'esparragos': (lambda p: frasco_vidrio(p, .30, .92, 'esparragos', '#e9e4d6', (.20, .56, 128)), .90), 'garbanzos': (lambda p: frasco_vidrio(p, .35, .80, 'garbanzos', '#e9e4d6', (.18, .55, 122)), .86), 'miel': (miel, .78), 'miel-azahar': (miel, .78), 'mermelada': (higo, .74), 'chocolate': (tableta, .88, False, 0, .22), 'turron': (turron, .88, False, 0, .12), 'galletas': (galletas, .88, False, 0, .12),
 'lote-picoteo': (lambda p: lote(p, [(aove, 'aove', -.36, .06, .82, 0), (piq, 'piquillo', -.02, .08, .62, 0), (lambda q: cuna(q, '#6e4a22', True, ojos=4, tabla=False), 'manchego', .33, .0, .56, .1, .62)]), .94), 'lote-despensa': (lambda p: lote(p, [(aove, 'aove', -.38, .08, .86, 0), (vinag, 'vinagre', -.14, .10, .84, 0), (miel, 'miel', .12, .06, .52, 0), (higo, 'mermelada', .37, .08, .58, 0), (piq, 'piquillo', .26, -.12, .40, 0)]), .96),
 'lote-regalo': (lambda p: lote(p, [(aove, 'aove', -.40, .10, .90, 0), (arbe, 'aove-arbe', -.19, .10, .88, 0), (miel, 'miel-azahar', .06, .06, .54, 0), (lambda q: frasco_vidrio(q, .30, .92, 'esparragos', '#e9e4d6', (.20, .56, 128)), 'esparragos', .33, .10, .66, 0)], tono_caja='#8d5f37'), .96), 'lote-desayuno': (lambda p: lote(p, [(miel, 'miel', -.33, .04, .62, 0), (higo, 'mermelada', .0, .04, .66, 0), (arbe, 'aove-arbe', .32, .10, .80, 0)]), .94),
 'neroli': (lambda p: perfume(p, 0, 'madera'), .84), 'higuera': (lambda p: perfume(p, 0, 'madera'), .84), 'limon-sal': (lambda p: perfume(p, 0, 'crema'), .92), 'mandarina': (lambda p: perfume(p, 2, 'madera'), .94), 'te-verde': (lambda p: perfume(p, 3, 'plata'), .90), 'sandalo': (lambda p: perfume(p, 1, 'madera'), .84), 'bergamota': (lambda p: perfume(p, 1, 'negro'), .84), 'vetiver': (lambda p: perfume(p, 1, 'negro'), .84), 'cedro': (lambda p: perfume(p, 1, 'madera'), .92),
 'rosa': (lambda p: perfume(p, 2, 'negro'), .80), 'iris': (lambda p: perfume(p, 2, 'negro'), .80), 'jazmin': (lambda p: perfume(p, 2, 'oro'), .70), 'peonia': (lambda p: perfume(p, 2, 'negro'), .80), 'tuberosa': (lambda p: perfume(p, 2, 'oro'), .70), 'ambar': (lambda p: perfume(p, 0, 'oro'), .84), 'oud': (lambda p: perfume(p, 0, 'oro'), .72), 'violeta': (lambda p: perfume(p, 0, 'oro'), .84), 'vainilla': (lambda p: perfume(p, 0, 'oro'), .84),
 'vela': (vela, .74), 'vela-ambar': (vela, .74), 'mikado': (mikado, .94), 'bruma': (bruma, .84), 'muestras': (lambda p: estuche(p, ['#f1d9a3', '#cfe0b8', '#e7a3ae', '#c9bfe0', '#b06a3a', '#6b1e3a']), .92, False, .10, .42), 'muestras-flor': (lambda p: estuche(p, ['#e7a3ae', '#c9bfe0', '#f4ead2', '#f2a7b8', '#f4efe1', '#a98bd0']), .92, False, .10, .42), 'estuche': (lambda p: estuche(p, ['#e8c98f', '#b06a3a', '#7d2a48'], True), .92, False, .10, .42),
 **{k: g_(camiseta) for k in ('cam-blanca', 'cam-verde', 'cam-negra', 'cam-mostaza')}, 'cam-raya': g_(lambda p: camiseta({**p, 'color': '#f1ece0'}, rayas=('#22324d', 17))), 'polo': g_(polo), 'camisa-lino': g_(camisa), 'sud-gris': g_(sudadera), 'sud-teja': g_(sudadera), 'sud-capucha': g_(lambda p: sudadera(p, True), .94), 'jersey': g_(lambda p: sudadera(p, tipo='lana')), 'jersey-gris': g_(lambda p: sudadera(p, tipo='lana', cuello_alto=True), .92), 'cardigan': g_(lambda p: sudadera(p, tipo='lana', chaqueta=True)),
 'chino': g_(pantalon, .92), 'lona': g_(pantalon, .92), 'lino': g_(pantalon, .92), 'bermuda': g_(lambda p: pantalon(p, corto=True), .78), 'jogger': g_(lambda p: pantalon(p, jogger=True), .92), 'vaquero': g_(lambda p: pantalon(p, hilo='#c98b3c'), .92), 'calcetines': g_(calcetines, .88), 'bufanda': g_(bufanda, .88), 'tote': g_(tote, .90),
 'gorra': (gorra, .86, False, .72, .22), 'gorro': (gorro, .76), 'mochila': (mochila, .90, False, .34), 'cinturon-piel': (lambda p: rollo(p, .17, 3.4, .20, .024, M(p['color'], .42, grano=(26, .4), coat=.25)), .78, False, .35, .28),
}


# ================================================================ los bodegones de portada: los tres productos estrella de cada tienda, juntos
def grupo(f, q, x, y, z=0, s=1, gz=0):
    """pone un producto en una escena; devuelve su grupo"""
    global RAIZ; casa = RAIZ; g = RAIZ = bpy.data.objects.new('g', None); esc.collection.objects.link(g); g.parent = casa; g.matrix_basis = Matrix.Translation((x, y, z)) @ Matrix.Rotation(gz, 4, 'Z') @ Matrix.Scale(s, 4); g['q'] = q; f(PRO[q]); RAIZ = casa; return g
def peana(x, y, r, h, c): pon(torno(fil([(0, 0), (r, 0), (r, h), (0, h)], [0, .02, .025, 0]), M(c, .7), 96), x, y, 0)
def b_alimentacion():
    peana(.04, .16, .66, .30, '#f7e8b8'); peana(1.02, -.10, .46, .14, '#c8432b')
    grupo(arbe, 'aove-arbe', -.50, .52, 0, 1.22, .18); grupo(piq, 'piquillo', 1.12, .58, 0, .98, -.1)
    d = [grupo(aove, 'aove', -.92, .10, 0, 1.42, .12), grupo(lambda q: cuna(q, '#6e4a22', True, ojos=5), 'manchego', .06, .14, .30, .98, .12), grupo(lata_redonda, 'bonito', 1.02, -.16, .14, .92, -.10)]
    grupo(miel, 'miel', -.42, -.50, 0, .60, .1); return d
def b_perfumeria():
    peana(-.86, .05, .40, .16, '#5a2236'); peana(.0, .10, .46, .44, '#4a1a2c'); peana(.86, .0, .42, .26, '#6b2a40'); grupo(mikado, 'mikado', .46, .62, 0, 1.25)
    d = [grupo(lambda p: perfume(p, 0, 'madera'), 'neroli', -.86, .05, .16, .98, .20), grupo(lambda p: perfume(p, 2, 'negro'), 'rosa', 0, .10, .44, 1.05, -.06), grupo(lambda p: perfume(p, 0, 'oro'), 'ambar', .86, .0, .26, .98, -.22)]
    grupo(vela, 'vela', -.36, -.52, 0, .52, .1); return d
def percha(m):
    tubo(fil([(-.27, 0, .885), (-.10, 0, .955), (0, 0, .985), (.10, 0, .955), (.27, 0, .885)], .05), .017, m, 10, .6); tubo([(0, 0, .985), (0, 0, 1.06)] + [(.035 * sin(a) - .0, 0, 1.095 - .035 * cos(a)) for a in np.linspace(.3, 4.4, 14)], .006, MET(), 8)
def b_moda():
    m = MAD('#b98a57'); z = 1.60; [tubo([(x, .0, .0), (x, .0, z + .05)], .024, m, 14) for x in (-1.42, 1.42)]; tubo([(-1.52, 0, z), (1.52, 0, z)], .020, m, 14); [tubo([(x, -.34, .02), (x, .34, .02)], .022, m, 14) for x in (-1.42, 1.42)]; tubo([(-1.42, .0, .16), (1.42, .0, .16)], .016, m, 12); d = []
    for f, q, x, y, g in ((camiseta, 'cam-blanca', -.86, .02, .30), (camiseta, 'cam-verde', .0, -.10, .16), (sudadera, 'sud-teja', .90, .0, -.26)):
        def con(p, f=f): percha(MAD('#c99c63')); f(p)
        d.append(grupo(con, q, x, y, z - 1.125, 1.0, g))
    grupo(mochila, 'mochila', .92, -.42, 0, .56, -.35); peana(-.86, -.40, .34, .16, '#23392d'); grupo(gorra, 'gorra', -.86, -.40, .16, .66, .6); return d
def b_suplementos():
    peana(.0, .12, .52, .34, '#e8501a'); peana(.98, .02, .46, .14, '#2b2f36'); peana(-.96, .02, .48, .06, '#2b2f36'); grupo(shaker, 'shaker', .52, .62, 0, 1.18)
    d = [grupo(bote, 'whey-choco', -.96, .02, .06, 1.10, .16), grupo(bote, 'isolate', 0, .12, .34, 1.12, 0), grupo(lambda p: bote(p, .31, .62, naranja()), 'creatina', .98, .02, .14, 1.10, -.16)]
    return d
ESCENAS = {'alimentacion': b_alimentacion, 'perfumeria': b_perfumeria, 'moda': b_moda, 'suplementos': b_suplementos}


# ================================================================ estudio
def luz_(x, y, z, w, h, e, col=(1, 1, 1), a=(0, 0, .45)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = w, h, e, col; o = bpy.data.objects.new('l', l); esc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(a) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); return o
def estudio(pared):
    global RAIZ
    for d in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for x in list(d): d.remove(x)
    w = bpy.data.worlds.new('w') if not bpy.data.worlds else bpy.data.worlds[0]; esc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); co = nt.nodes.new('ShaderNodeTexCoord'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); f = nt.nodes.new('ShaderNodeBackground'); so = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(co.outputs['Generated'], s.inputs[0]); nt.links.new(s.outputs['Z'], r.inputs[0]); nt.links.new(r.outputs[0], f.inputs[0]); nt.links.new(f.outputs[0], so.inputs[0]); e = r.color_ramp.elements; e[0].color = (.62, .58, .53, 1); e[1].color = (1, .985, .96, 1); e[0].position, e[1].position = .30, .72; f.inputs[1].default_value = .62
    luz_(-2.6, -2.6, 3.0, 1.9, 1.9, 125, (1, .97, .92)); luz_(2.9, -2.2, 1.5, 1.2, 2.4, 34, (.93, .96, 1)); luz_(-2.4, -.4, 1.0, .35, 2.2, 22); luz_(1.6, 2.2, 2.4, 1.6, 1.0, 60)
    c = bpy.data.cameras.new('c'); c.lens = 105; cam = bpy.data.objects.new('c', c); esc.collection.objects.link(cam); esc.camera = cam; cam.location = (0, -5.2, .5 if pared else 1.15); cam.rotation_euler = (Vector((0, 0, .5 if pared else .42)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    RAIZ = bpy.data.objects.new('raiz', None); esc.collection.objects.link(RAIZ)
    me = bpy.data.meshes.new('s'); L = 6; me.from_pydata([(-L, .035, -L), (L, .035, -L), (L, .035, L), (-L, .035, L)] if pared else [(-L, -L, 0), (L, -L, 0), (L, L, 0), (-L, L, 0)], [], [(0, 1, 2, 3)]); su = bpy.data.objects.new('suelo', me); esc.collection.objects.link(su); su.is_shadow_catcher = True; me.materials.append(M('#d8d2c8', .9)); return cam
def caja_vista(cam, solo=None):
    """el rectángulo que ocupa el producto en el cuadro, de 0 a 1"""
    bpy.context.view_layer.update(); inv = cam.matrix_world.inverted(); f = cam.data.lens / cam.data.sensor_width; lo, hi = np.array([9., 9.]), np.array([-9., -9.])
    for o in esc.collection.objects:
        if o.type != 'MESH' or o.name.startswith('suelo') or (solo and o not in solo): continue
        n = len(o.data.vertices); v = np.empty(n * 3); o.data.vertices.foreach_get('co', v); v = np.c_[v.reshape(-1, 3), np.ones(n)] @ np.array(inv @ o.matrix_world).T; q = v[:, :2] / -v[:, 2:3] * f; lo, hi = np.minimum(lo, q.min(0)), np.maximum(hi, q.max(0))
    return lo, hi

esc.render.engine = 'CYCLES'; esc.cycles.samples = MUESTRAS; esc.cycles.use_denoising = True; esc.cycles.use_adaptive_sampling = True; esc.cycles.adaptive_threshold = .03; esc.cycles.max_bounces = 10; esc.cycles.transparent_max_bounces = 14; esc.cycles.sample_clamp_indirect = 4; esc.cycles.caustics_refractive = esc.cycles.caustics_reflective = False
esc.render.film_transparent = True; esc.render.resolution_x = esc.render.resolution_y = LADO; esc.render.resolution_percentage = 100; esc.render.image_settings.file_format = 'PNG'; esc.render.image_settings.color_mode = 'RGBA'
try: esc.view_settings.view_transform = 'Khronos PBR Neutral'
except TypeError: esc.view_settings.view_transform = 'Standard'
import time
for i in [i for i in SOLO if i in ESCENAS]:   # python: … productos.py -- <carpeta> alimentacion perfumeria moda suplementos → png/portada-<tienda>.png y portadas.json (dónde cae cada producto, en %)
    t = time.time(); cam = estudio(False); cam.data.lens = 90; esc.render.resolution_x, esc.render.resolution_y = LADO * 5 // 4, LADO; estrellas = ESCENAS[i](); cam.location = (0, -7.4, 1.75); cam.rotation_euler = (Vector((0, 0, .62)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    for l in [o for o in esc.collection.objects if o.type == 'LIGHT']: l.data.energy *= 1.9; l.location *= 1.25
    for _ in range(3): lo, hi = caja_vista(cam); RAIZ.scale = tuple(x * min(.95 / (hi - lo)[0], .8 * .95 / (hi - lo)[1]) for x in RAIZ.scale)
    lo, hi = caja_vista(cam); cam.data.shift_x, cam.data.shift_y = c = (lo + hi) / 2; donde = {}
    for g in estrellas: a, b_ = caja_vista(cam, set(g.children_recursive)); donde[g['q']] = [round(float(v) * 100, 1) for v in ((a - c)[0] + .5, .5 - (b_ - c)[1] / .8, (b_ - a)[0], (b_ - a)[1] / .8)]
    f = f'{DIR}/portadas.json'; todo = json.load(open(f)) if os.path.exists(f) else {}; todo[i] = donde; json.dump(todo, open(f, 'w'), indent=1); esc.render.filepath = f'{DIR}/png/portada-{i}.png'; bpy.ops.render.render(write_still=True); print(f'HECHO portada-{i} {time.time() - t:.1f} s', donde, flush=True); esc.render.resolution_x = esc.render.resolution_y = LADO
for i in [i for i in SOLO if i not in ESCENAS] or ([] if SOLO else list(PRO)):
    if i not in HACE: print('SIN HACER', i); continue
    f, k, *r = HACE[i]; pared, giro, tumba = (r + [False, 0, 0][len(r):])[:3]; t = time.time(); cam = estudio(pared)
    if giro: RAIZ.rotation_euler[2] = giro
    try: f(PRO[i])
    except Exception as e: import traceback; traceback.print_exc(); print('FALLA', i, e); continue
    if tumba: cam.location = (0, -5.2 * cos(tumba + .12), .35 + 5.2 * sin(tumba + .12)); cam.rotation_euler = (Vector((0, 0, .3)) - cam.location).to_track_quat('-Z', 'Y').to_euler()   # más desde arriba
    for _ in range(3): lo, hi = caja_vista(cam); RAIZ.scale = tuple(x * k / max(hi - lo) for x in RAIZ.scale)
    lo, hi = caja_vista(cam); cam.data.shift_x, cam.data.shift_y = (lo + hi) / 2; esc.render.filepath = f'{DIR}/png/{i}.png'; bpy.ops.render.render(write_still=True); print(f'HECHO {i} {time.time() - t:.1f} s', flush=True)
