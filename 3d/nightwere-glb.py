# Sereno como personaje articulado: el robot de la casa (robot.glb) con gorra de plato, farol y llaves, sin bocadillo, antena ni propulsor.
#   blender -b --factory-startup --python 3d/nightwere-glb.py            escribe 3d/nightwere.glb
# Las piezas nuevas cuelgan de las articulaciones del robot: «Gorra» de la cabeza, «Farol» de la mano derecha y «Llaves» del cuerpo.
# No lleva animaciones: las pone js/nightwere3d.js, que también usa el vídeo (Marca/videos/nightwere).
import bmesh, bpy, math, os
from mathutils import Matrix, Vector
AQUI = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'robot.glb'))
por = {}
for o in bpy.data.objects:
    por.setdefault(o.name, o)
    o.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
bpy.context.view_layer.update()


def fuera(n):
    for o in [por[n], *por[n].children_recursive]: bpy.data.objects.remove(o)


for n in ('Bocadillo', 'Antena', 'Propulsor'): fuera(n)


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def mat(nombre, color, rug=.5, metal=0, luz=0, luzcolor=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if luz: b.inputs['Emission Color'].default_value = lin(luzcolor or color); b.inputs['Emission Strength'].default_value = luz
    return m


PANO, LATON, VISERA, HIERRO = mat('Pano', '#232B52', .85), mat('Laton', '#C9A24E', .3, .9), mat('Visera', '#14122A', .22), mat('Hierro', '#23222B', .45, .7)
LLAMA = mat('Llama', '#FFE2B0', .4, 0, 1, '#FFC46E')


def objeto(nombre, malla, m, padre, liso=True):
    o = bpy.data.objects.new(nombre, malla); bpy.context.collection.objects.link(o); malla.materials.append(m)
    for p in malla.polygons: p.use_smooth = liso
    o.parent = padre; return o


def torno(nombre, perfil, m, padre, lados=32, liso=True, corta=None, mueve=None):
    """un perfil (radio, altura) girado alrededor del eje vertical"""
    bm = bmesh.new(); aros = []
    for r, z in perfil:
        aros.append([bm.verts.new((0, 0, z))] if r == 0 else [bm.verts.new((r * math.sin(2 * math.pi * i / lados), -r * math.cos(2 * math.pi * i / lados), z)) for i in range(lados)])
    for a, b in zip(aros, aros[1:]):
        for i in range(lados):
            q = [a[i % len(a)], a[(i + 1) % len(a)], b[(i + 1) % len(b)], b[i % len(b)]]; q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    if corta: bmesh.ops.delete(bm, geom=[v for v in bm.verts if corta(v.co)], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if mueve: bm.transform(mueve)
    d = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free()
    o = objeto(nombre, d, m, padre, liso)
    if liso:
        d.set_sharp_from_angle(angle=math.radians(38))
    return o


def aro(nombre, radio, grueso, m, padre, mueve, vueltas=24, lados=8):
    bm = bmesh.new(); v = []
    for i in range(vueltas):
        a = 2 * math.pi * i / vueltas
        v.append([bm.verts.new(((radio + grueso * math.cos(b)) * math.cos(a), grueso * math.sin(b), (radio + grueso * math.cos(b)) * math.sin(a))) for b in [2 * math.pi * k / lados for k in range(lados)]])
    for i in range(vueltas):
        for k in range(lados): bm.faces.new((v[i][k], v[(i + 1) % vueltas][k], v[(i + 1) % vueltas][(k + 1) % lados], v[i][(k + 1) % lados]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.transform(mueve)
    d = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free(); return objeto(nombre, d, m, padre)


def palo(nombre, a, b, r, m, padre, lados=6):
    a, b = Vector(a), Vector(b); d = b - a
    return torno(nombre, [(0, 0), (r, 0), (r, d.length), (0, d.length)], m, padre, lados, mueve=Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())


def vacio(nombre, padre, donde):
    o = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(o); o.parent = padre; o.location = donde; return o


# en Blender el robot mira hacia -Y y sube por Z
cas = por['Casco']; q = [cas.matrix_local @ Vector(v) for v in cas.bound_box]
an, fo, alto = (max(v.x for v in q) - min(v.x for v in q)) / 2, (max(v.y for v in q) - min(v.y for v in q)) / 2, max(v.z for v in q)
cy = (max(v.y for v in q) + min(v.y for v in q)) / 2
G = vacio('Gorra', por['Cabeza'], (0, cy, alto + .3)); G.rotation_euler.x = -.07; E = Matrix.Diagonal((an * 1.02, fo * 1.16, an * 1.02, 1))
torno('GorraAro', [(0, -.16), (.74, -.16), (.75, .05), (0, .05)], PANO, G, 48, mueve=E)
torno('GorraCinta', [(.74, -.1), (.775, -.1), (.78, -.03), (.74, -.03)], LATON, G, 48, mueve=E)
torno('GorraPlato', [(0, .04), (.75, .05), (.95, .15), (.95, .19), (.85, .24), (0, .27)], PANO, G, 48, mueve=E)
torno('GorraVisera', [(.7, -.05), (1.1, -.13), (1.11, -.11), (.72, 0)], VISERA, G, 48, corta=lambda c: c.y > -.36, mueve=E)
torno('GorraChapa', [(0, 0), (.1, .0), (.1, .025), (0, .045)], LATON, G, 20, mueve=E @ Matrix.Translation((0, -.775, .055)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Diagonal((1, 1.15, 1, 1)))

# el farol cuelga del punto de la mano: el origen de «Farol» es su aro, para que se balancee desde ahí
K = 5.0; mano = por['ManoD']
F = vacio('Farol', por['HombroD'], mano.location + Vector((0, -.12, -.5)))
aro('FarolAro', .055 * K, .01 * K, LATON, F, Matrix.Translation((0, 0, -.05 * K)))
torno('FarolTejado', [(r * K, z * K) for r, z in ((0, -.1), (.018, -.1), (.03, -.13), (.12, -.2), (.12, -.215), (0, -.215))], HIERRO, F, 6, liso=False)
torno('FarolLlama', [(r * K, z * K) for r, z in ((0, -.44), (.07, -.44), (.1, -.215), (0, -.215))], LLAMA, F, 6, liso=False)
for i in range(6):
    a = math.pi / 3 * i
    palo(f'FarolVarilla{i}', (K * .074 * math.sin(a), -K * .074 * math.cos(a), -K * .44), (K * .104 * math.sin(a), -K * .104 * math.cos(a), -K * .215), .009 * K, HIERRO, F)
torno('FarolBase', [(r * K, z * K) for r, z in ((0, -.48), (.085, -.48), (.095, -.44), (0, -.44))], HIERRO, F, 6, liso=False)

# las llaves, en el costado izquierdo
L = vacio('Llaves', por['Cuerpo'], (-1.0, -1.28, -1.12))
aro('LlaveAro', .2, .035, LATON, L, Matrix.Identity(4))
for i, a in enumerate((-.42, 0, .38)):
    p = Vector((math.sin(a) * .2, -.03 * i, -math.cos(a) * .2)); d = Vector((math.sin(a) * .55, -.03 * i, -.95))
    palo(f'Llave{i}', p, d, .045, LATON, L); palo(f'LlaveDiente{i}', d + Vector((0, 0, .1)), d + Vector((.17, 0, .1)), .04, LATON, L)

# una sola malla por pieza y material: menos dibujos por fotograma
def junta(padre, prefijo):
    grupos = {}
    for o in list(padre.children):
        if o.type == 'MESH' and o.name.startswith(prefijo): grupos.setdefault(o.data.materials[0].name, []).append(o)
    for m, g in grupos.items():
        if len(g) < 2: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in g: o.select_set(True)
        bpy.context.view_layer.objects.active = g[0]; bpy.ops.object.join(); g[0].name = f'{prefijo}{m}'


for p, n in ((G, 'Gorra'), (F, 'Farol'), (L, 'Llave')): junta(p, n)
por['Robot'].name = 'Sereno'
bpy.ops.export_scene.gltf(filepath=os.path.join(AQUI, 'nightwere.glb'), export_format='GLB', export_animations=False, export_apply=False, export_yup=True)
print('BIEN', os.path.getsize(os.path.join(AQUI, 'nightwere.glb')))
