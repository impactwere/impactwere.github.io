"""Móvil 3D de la portada (Blender, sin interfaz):
   "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --python 3d/movil.py -- <carpeta de la web>
Sale 3d/movil.glb (y 3d/previa.png para revisarlo). Medidas en centímetros, como un móvil de 6,1".
La pantalla es un objeto aparte («Pantalla»): la web pone encima la conversación de WhatsApp en HTML."""
import bpy, bmesh, sys, os, math
from mathutils import Vector

WEB = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.getcwd()
ANCHO, ALTO, FONDO = 7.15, 14.7, 0.82
RADIO = 1.05

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene


def material(nombre, color, metal=0.0, rugo=0.5, emite=None, coat=0.0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rugo
    if coat and 'Coat Weight' in p.inputs: p.inputs['Coat Weight'].default_value = coat
    if emite:
        p.inputs['Emission Color'].default_value = (*emite[0], 1); p.inputs['Emission Strength'].default_value = emite[1]
    return m


def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M_MARCO = material('Marco', srgb('#3A2A66'), metal=0.9, rugo=0.28)
M_TRASERA = material('Trasera', srgb('#1F1145'), metal=0.0, rugo=0.5, coat=0.25)   # vidrio mate violeta
M_ARO = material('AroLogo', srgb('#B9A8E8'), metal=1.0, rugo=0.25)
M_PANTALLA = material('Pantalla', srgb('#05060A'), metal=0.0, rugo=0.08, coat=1.0)
M_LENTE = material('Lente', srgb('#06070C'), metal=0.2, rugo=0.05, coat=1.0)
M_ANILLO = material('Anillo', srgb('#B9A8E8'), metal=1.0, rugo=0.22)
M_BOTON = material('Boton', srgb('#4A3880'), metal=0.9, rugo=0.3)
M_FLASH = material('Flash', srgb('#F4EAD0'), metal=0.0, rugo=0.4, emite=(srgb('#FFF4DA'), 0.4))


def caja_redondeada(nombre, ancho, alto, fondo, radio, bisel, segs=12, mat=None):
    """Prisma con las esquinas verticales redondeadas y un bisel en los bordes de delante y detrás."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * ancho, v.co.y * alto, v.co.z * fondo))
    verticales = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-6]
    bmesh.ops.bevel(bm, geom=verticales, offset=radio, segments=segs, affect='EDGES', profile=0.5)
    if bisel > 0:
        borde = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and abs(abs(e.verts[0].co.z) - fondo / 2) < 1e-6]
        bmesh.ops.bevel(bm, geom=borde, offset=bisel, segments=4, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nombre, me); esc.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    if mat: me.materials.append(mat)
    return ob


# cuerpo: marco metálico; la cara de atrás lleva su propio vidrio
cuerpo = caja_redondeada('Cuerpo', ANCHO, ALTO, FONDO, RADIO, 0.16, segs=14, mat=M_MARCO)
trasera = caja_redondeada('Trasera', ANCHO - 0.22, ALTO - 0.22, 0.02, RADIO - 0.11, 0, segs=14, mat=M_TRASERA)
trasera.location.z = -FONDO / 2 - 0.001
# pantalla (la tapa el HTML en la web); un poco de marco negro alrededor
cristal = caja_redondeada('Cristal', ANCHO - 0.18, ALTO - 0.18, 0.02, RADIO - 0.09, 0, segs=14, mat=M_PANTALLA)
cristal.location.z = FONDO / 2 + 0.001
pantalla = caja_redondeada('Pantalla', ANCHO - 0.62, ALTO - 0.62, 0.004, RADIO - 0.32, 0, segs=14, mat=M_PANTALLA)
pantalla.location.z = FONDO / 2 + 0.013

# módulo de cámaras detrás, arriba a la izquierda
modulo = caja_redondeada('Modulo', 3.0, 3.0, 0.12, 0.85, 0.05, segs=10, mat=M_TRASERA)
modulo.location = (-ANCHO / 2 + 0.35 + 1.5, ALTO / 2 - 0.35 - 1.5, -FONDO / 2 - 0.07)
for i, (dx, dy) in enumerate([(-0.68, 0.68), (-0.68, -0.68), (0.68, 0.0)]):
    x, y = modulo.location.x + dx, modulo.location.y + dy
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.6, depth=0.16, location=(x, y, -FONDO / 2 - 0.17))
    a = bpy.context.object; a.name = f'Anillo{i}'; a.data.materials.append(M_ANILLO)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.46, location=(x, y, -FONDO / 2 - 0.2))
    l = bpy.context.object; l.name = f'Lente{i}'; l.scale.z = 0.25; l.data.materials.append(M_LENTE)
    bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.18, depth=0.04, location=(modulo.location.x + 0.68, modulo.location.y + 0.85, -FONDO / 2 - 0.15))
bpy.context.object.name = 'Flash'; bpy.context.object.data.materials.append(M_FLASH)

# botones laterales
for nombre, x, y, largo in [('Accion', -1, 4.2, 0.7), ('VolumenMas', -1, 2.9, 1.25), ('VolumenMenos', -1, 1.4, 1.25), ('Encendido', 1, 2.6, 2.0)]:
    b = caja_redondeada(nombre, 0.12, largo, 0.32, 0.055, 0, segs=6, mat=M_BOTON)
    b.location = (x * (ANCHO / 2 + 0.03), y, 0)

# logo de ImpactWere en la trasera
logo_png = os.path.join(WEB, 'marca', 'icono-512.png')
if os.path.exists(logo_png):
    img = bpy.data.images.load(logo_png)
    m = bpy.data.materials.new('Logo'); m.use_nodes = True
    nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
    nt.links.new(tex.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.3
    # disco con el logo (girado sobre Y para que se lea del derecho desde atrás) y un aro metálico alrededor
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1.25, fill_type='NGON', calc_uvs=True, location=(0, -0.4, -FONDO / 2 - 0.014))
    lg = bpy.context.object; lg.name = 'Logo'; lg.rotation_euler = (0, math.pi, 0); lg.data.materials.append(m)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.27, minor_radius=0.035, major_segments=64, minor_segments=8, location=(0, -0.4, -FONDO / 2 - 0.02))
    aro = bpy.context.object; aro.name = 'AroLogo'; aro.data.materials.append(M_ARO); bpy.ops.object.shade_smooth()

# todo bajo un vacío «Movil», centrado en el origen
raiz = bpy.data.objects.new('Movil', None); esc.collection.objects.link(raiz)
for ob in list(esc.objects):
    if ob is not raiz: ob.parent = raiz
raiz.rotation_euler = (math.pi / 2, 0, 0)  # de pie, con la pantalla mirando a -Y (al frente)

os.makedirs(os.path.join(WEB, '3d'), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(WEB, '3d', 'movil.glb'), export_format='GLB', export_apply=True,
                          export_yup=True, export_image_format='AUTO')

# previa para revisar: tres cuartos por delante y por detrás
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d); esc.collection.objects.link(cam); esc.camera = cam
cam_d.lens = 70
luz = bpy.data.lights.new('Luz', 'AREA'); luz.energy = 2500; luz.size = 30
lo = bpy.data.objects.new('Luz', luz); esc.collection.objects.link(lo); lo.location = (20, -10, 35)
luz2 = bpy.data.lights.new('Luz2', 'AREA'); luz2.energy = 1200; luz2.size = 30; luz2.color = (0.75, 0.6, 1)
lo2 = bpy.data.objects.new('Luz2', luz2); esc.collection.objects.link(lo2); lo2.location = (-25, 10, -20)
w = bpy.data.worlds.new('Mundo'); esc.world = w; w.use_nodes = True
fondo_n = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); fondo_n.inputs[0].default_value = (0.01, 0.008, 0.02, 1)
esc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else esc.render.engine
esc.render.resolution_x, esc.render.resolution_y = 900, 700
for nombre, pos, rot in [('previa', (22, -42, 12), None), ('previa-atras', (-24, 40, 8), None)]:
    cam.location = pos
    d = Vector((0, 0, 0)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    esc.render.filepath = os.path.join(WEB, '3d', nombre + '.png'); bpy.ops.render.render(write_still=True)
print('OK', os.path.getsize(os.path.join(WEB, '3d', 'movil.glb')))
