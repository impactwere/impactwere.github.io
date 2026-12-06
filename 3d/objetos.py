"""Objetos 3D animados de la web (Blender, sin interfaz):
   "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --python 3d/objetos.py -- <carpeta de la web> [carpeta de previas]
Sale un .glb con su animación por objeto, en 3d/:
  escudo.glb      (seguridad)      escudo con candado que se abre y se cierra y datos girando alrededor
  portatil.glb    (trabajos)       portátil que se abre; su pantalla («Pantalla») la rellena la web con una captura
  engranajes.glb  (mantenimiento)  tres engranajes que engranan de verdad, en bucle sin saltos
  servicios.glb   (servicios)      WhatsApp, tienda, web y app girando alrededor de un núcleo
  contratar.glb   (contratar)      demo, presupuesto, alta y cuota en escalera, con un punto de luz que recorre el camino
Todo mira a -Y (al frente) con Z arriba; el exportador lo pasa a Y arriba. Las animaciones van a 30 fps."""
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WEB = args[0] if args else os.getcwd()
PREVIAS = args[1] if len(args) > 1 else os.path.join(WEB, '3d')
os.makedirs(os.path.join(WEB, '3d'), exist_ok=True); os.makedirs(PREVIAS, exist_ok=True)
TAU = math.tau


# ---------------------------------------------------------------- utilidades
def nueva_escena(fin, interpolacion='BEZIER'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    e = bpy.context.scene; e.render.fps = 30; e.frame_start = 0; e.frame_end = fin
    bpy.context.preferences.edit.keyframe_new_interpolation_type = interpolacion
    return e


def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def material(nombre, color, metal=0.0, rugo=0.5, emite=None, coat=0.0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*srgb(color), 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rugo
    if coat and 'Coat Weight' in p.inputs: p.inputs['Coat Weight'].default_value = coat
    if emite:
        p.inputs['Emission Color'].default_value = (*srgb(emite[0]), 1); p.inputs['Emission Strength'].default_value = emite[1]
    return m


def objeto(nombre, bm, mat=None, suave=True, padre=None, pos=(0, 0, 0)):
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = suave
    if mat: me.materials.append(mat)
    ob.parent = padre; ob.location = pos
    return ob


def vacio(nombre, padre=None, pos=(0, 0, 0)):
    ob = bpy.data.objects.new(nombre, None); bpy.context.scene.collection.objects.link(ob)
    ob.parent = padre; ob.location = pos
    return ob


def caja(nombre, ancho, alto, fondo, radio, bisel=0.0, mat=None, de_pie=True, padre=None, pos=(0, 0, 0), segs=10):
    """Caja con las esquinas redondeadas. de_pie: el perfil redondeado mira al frente (-Y) y el grosor va en Y."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * ancho, v.co.y * alto, v.co.z * fondo))
    radio = min(radio, ancho / 2 - 1e-3, alto / 2 - 1e-3)
    verticales = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-6]
    bmesh.ops.bevel(bm, geom=verticales, offset=radio, segments=segs, affect='EDGES', profile=0.5)
    if bisel > 0:
        borde = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and abs(abs(e.verts[0].co.z) - fondo / 2) < 1e-6]
        bmesh.ops.bevel(bm, geom=borde, offset=min(bisel, fondo / 2 - 1e-3), segments=3, affect='EDGES', profile=0.5)
    if de_pie: bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    return objeto(nombre, bm, mat, padre=padre, pos=pos)


def esfera(nombre, r, mat=None, padre=None, pos=(0, 0, 0), segs=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=r)
    return objeto(nombre, bm, mat, padre=padre, pos=pos)


def cilindro(nombre, r, largo, mat=None, eje='Y', padre=None, pos=(0, 0, 0), segs=32):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=largo)
    tapas = [f for f in bm.faces if len(f.verts) > 4]   # las tapas, con su borde vivo (si no, el sombreado suave las abomba)
    bmesh.ops.split_edges(bm, edges=list({e for f in tapas for e in f.edges}))
    if eje == 'Y': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    if eje == 'X': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    return objeto(nombre, bm, mat, padre=padre, pos=pos)


def arco(nombre, radio, grueso, mat=None, padre=None, pos=(0, 0, 0)):
    """Medio toro de pie (la mitad de arriba), en el plano XZ."""
    bm = bmesh.new(); n, m = 40, 14
    filas = []
    for i in range(n + 1):
        a = math.pi * i / n; c = Vector((math.cos(a) * radio, 0, math.sin(a) * radio)); dir_ = Vector((math.cos(a), 0, math.sin(a)))
        filas.append([bm.verts.new(c + dir_ * math.cos(TAU * j / m) * grueso + Vector((0, 1, 0)) * math.sin(TAU * j / m) * grueso) for j in range(m)])
    for i in range(n):
        for j in range(m): bm.faces.new((filas[i][j], filas[i][(j + 1) % m], filas[i + 1][(j + 1) % m], filas[i + 1][j]))
    return objeto(nombre, bm, mat, padre=padre, pos=pos)


def clave(ob, f, loc=None, rot=None, esc=None):
    if loc is not None: ob.location = loc; ob.keyframe_insert('location', frame=f)
    if rot is not None: ob.rotation_euler = rot; ob.keyframe_insert('rotation_euler', frame=f)
    if esc is not None: ob.scale = esc; ob.keyframe_insert('scale', frame=f)


def exporta(nombre):
    ruta = os.path.join(WEB, '3d', nombre + '.glb')
    opciones = dict(filepath=ruta, export_format='GLB', export_apply=True, export_yup=True, export_animations=True,
                    export_force_sampling=True, export_frame_range=True)
    try: bpy.ops.export_scene.gltf(**opciones, export_animation_mode='SCENE')
    except TypeError: bpy.ops.export_scene.gltf(**opciones)
    print('OK', nombre, os.path.getsize(ruta))


def previa(nombre, cam_pos, objetivo=(0, 0, 0), lente=60, cuadro=None):
    e = bpy.context.scene
    cd = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cd); e.collection.objects.link(cam); e.camera = cam; cd.lens = lente
    cam.location = cam_pos; d = Vector(objetivo) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    for n_, en, pos, col in [('L1', 3000, (20, -25, 30), (1, 1, 1)), ('L2', 1500, (-25, 10, 5), (.7, .55, 1)), ('L3', 900, (15, 20, -10), (.5, 1, .7))]:
        l = bpy.data.lights.new(n_, 'AREA'); l.energy = en; l.size = 25; l.color = col
        o = bpy.data.objects.new(n_, l); e.collection.objects.link(o); o.location = pos
        o.rotation_euler = (Vector(objetivo) - o.location).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('Mundo'); e.world = w; w.use_nodes = True
    next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.012, 0.009, 0.025, 1)
    motores = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    e.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in motores else motores[0]
    e.render.resolution_x, e.render.resolution_y = 640, 520
    e.frame_set(cuadro if cuadro is not None else e.frame_end // 2)
    e.render.filepath = os.path.join(PREVIAS, 'previa-' + nombre + '.png'); bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- 1. escudo con candado
def escudo():
    e = nueva_escena(150)
    M_ESC = material('Escudo', '#6B3FD6', metal=0.85, rugo=0.25)
    M_PANEL = material('Panel', '#1B1036', metal=0.1, rugo=0.35, coat=0.8, emite=('#3A1C8C', 0.25))
    M_CUERPO = material('Candado', '#22C55E', metal=0.75, rugo=0.28)
    M_ARCO = material('Arco', '#E7E3F5', metal=1.0, rugo=0.15)
    M_OJO = material('Cerradura', '#06140B', metal=0.2, rugo=0.4)
    M_DATO = material('Dato', '#25D366', rugo=0.3, emite=('#25D366', 2.5))
    M_DATO2 = material('Dato2', '#A78BFA', rugo=0.3, emite=('#9D4DFF', 2.5))
    raiz = vacio('Escudo')

    def contorno(esc_=1.0):
        pts = []
        def bez(p0, p1, p2, n):
            for i in range(n):
                t = i / n; yield tuple((1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k] for k in (0, 1))
        pts += list(bez((-3.9, 4.7), (0, 3.9), (3.9, 4.7), 16))          # borde de arriba, algo hundido en medio
        pts += [(3.9, 4.7 - i * 0.35) for i in range(10)]                # lado derecho
        pts += list(bez((3.9, 1.2), (3.9, -3.1), (0, -5.5), 20))        # curva hasta la punta
        pts += list(bez((0, -5.5), (-3.9, -3.1), (-3.9, 1.2), 20))
        pts += [(-3.9, 1.2 + i * 0.35) for i in range(10)]
        return [(x * esc_, y * esc_) for x, y in pts]

    def pieza(nombre, pts, grueso, bisel, mat, y):
        cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        cu.extrude = grueso; cu.bevel_depth = bisel; cu.bevel_resolution = 4
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
        for p_, (x, z) in zip(sp.points, pts): p_.co = (x, z, 0, 1)
        ob = bpy.data.objects.new(nombre, cu); e.collection.objects.link(ob)
        ob.rotation_euler = (math.pi / 2, 0, 0); ob.location = (0, y, 0)
        bpy.context.view_layer.objects.active = ob
        for o in e.objects: o.select_set(o is ob)
        bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        ob.data.materials.clear(); ob.data.materials.append(mat); ob.parent = raiz
        for p_ in ob.data.polygons: p_.use_smooth = True
        return ob

    pieza('Marco', contorno(), 0.45, 0.32, M_ESC, 0)
    pieza('Panel', contorno(0.8), 0.12, 0.06, M_PANEL, -0.62)

    candado = vacio('Candado', raiz, (0, -1.3, -0.6))
    cuerpo = caja('CuerpoCandado', 3.2, 2.6, 1.0, 0.55, 0.14, M_CUERPO, padre=candado)
    cilindro('Ojo', 0.32, 0.2, M_OJO, padre=cuerpo, pos=(0, -0.5, 0.25))
    caja('Ranura', 0.26, 0.75, 0.2, 0.1, 0, M_OJO, padre=cuerpo, pos=(0, -0.5, -0.2))
    asa = vacio('Asa', candado, (0, 0, 1.3))
    arco('ArcoAsa', 1.0, 0.24, M_ARCO, padre=asa, pos=(0, 0, 0.55))
    for x in (-1.0, 1.0): cilindro('Pata', 0.24, 1.1, M_ARCO, eje='Z', padre=asa, pos=(x, 0, 0))

    # el candado se abre y se cierra con un pequeño rebote
    for f, z in [(0, 1.3), (40, 1.3), (54, 2.35), (74, 2.35), (84, 1.18), (88, 1.34), (92, 1.3), (150, 1.3)]:
        clave(asa, f, loc=(0, 0, z))
    for f, s in [(0, (1, 1, 1)), (83, (1, 1, 1)), (86, (1.07, 1, .93)), (92, (1, 1, 1)), (150, (1, 1, 1))]:
        clave(cuerpo, f, esc=s)

    # datos que giran alrededor (bucle sin saltos)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
    orbita = vacio('Orbita', raiz, (0, 0, -0.3)); orbita.rotation_euler = (0.35, 0, 0)
    giro = vacio('Giro', orbita)
    for i in range(8):
        a = TAU * i / 8; r = 6.2
        caja(f'Dato{i}', 0.55, 0.55, 0.55, 0.14, 0.05, M_DATO if i % 2 else M_DATO2, padre=giro, pos=(math.cos(a) * r, math.sin(a) * r, 0))
    clave(giro, 0, rot=(0, 0, 0)); clave(giro, 150, rot=(0, 0, TAU / 4))   # 8 datos: un cuarto de vuelta ya repite
    exporta('escudo'); previa('escudo', (9, -24, 8), (0, 0, 0), cuadro=60)


# ---------------------------------------------------------------- 2. portátil que se abre
def portatil():
    e = nueva_escena(48)
    M_ALU = material('Aluminio', '#8E86A8', metal=0.9, rugo=0.3)
    M_OSCURO = material('Teclado', '#161222', metal=0.1, rugo=0.6)
    M_TECLA = material('Tecla', '#272138', metal=0.1, rugo=0.5)
    M_PISTA = material('Panel tactil', '#7A7392', metal=0.7, rugo=0.35)
    M_PANT = material('PantallaPortatil', '#0B0716', rugo=0.2, emite=('#140B2E', 0.4))
    M_LUZ = material('Logo', '#C4B5FD', emite=('#9D4DFF', 3))
    raiz = vacio('Portatil')
    caja('Base', 12, 8, 0.5, 0.6, 0.12, M_ALU, de_pie=False, padre=raiz, pos=(0, 0, 0.25))
    caja('ZonaTeclado', 10.6, 3.9, 0.06, 0.3, 0, M_OSCURO, de_pie=False, padre=raiz, pos=(0, 1.55, 0.5))
    for f in range(4):
        for c in range(13):
            caja(f'T{f}{c}', 0.66, 0.66, 0.08, 0.12, 0.02, M_TECLA, de_pie=False, padre=raiz, pos=(-4.75 + c * 0.79, 0.25 + f * 0.86, 0.54))
    caja('PanelTactil', 3.8, 2.3, 0.04, 0.3, 0, M_PISTA, de_pie=False, padre=raiz, pos=(0, -2.3, 0.51))
    bisagra = vacio('Bisagra', raiz, (0, 3.85, 0.55))
    tapa = caja('Tapa', 12, 8, 0.32, 0.6, 0.1, M_ALU, de_pie=False, padre=bisagra, pos=(0, -3.9, 0.2))
    # la pantalla mira hacia abajo cuando está cerrado (hacia el usuario cuando se abre)
    bm = bmesh.new(); bm.loops.layers.uv.new('UVMap')  # sin esta capa no se crean las UV y la textura no se ve
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, calc_uvs=True)
    for v in bm.verts: v.co = Vector((v.co.x * 11.0, v.co.y * 6.9, 0))
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    pant = objeto('Pantalla', bm, M_PANT, suave=False, padre=tapa, pos=(0, 0.15, -0.17))
    pant.rotation_euler = (0, 0, math.pi)   # que la imagen no salga del revés al abrir
    cilindro('Logo', 0.55, 0.02, M_LUZ, eje='Z', padre=tapa, pos=(0, 0, 0.17))
    for f, a in [(0, -2), (6, -2), (40, -106), (44, -100), (48, -101)]:
        clave(bisagra, f, rot=(math.radians(a), 0, 0))
    exporta('portatil'); previa('portatil', (8, -24, 12), (0, 1, 3), cuadro=48)


# ---------------------------------------------------------------- 3. engranajes
def engranajes():
    e = nueva_escena(120, 'LINEAR')
    M = [material('Violeta', '#7C4DFF', metal=0.9, rugo=0.25), material('Verde', '#25D366', metal=0.85, rugo=0.28),
         material('Plata', '#D6D1E6', metal=1.0, rugo=0.2)]
    M_EJE = material('Eje', '#140E24', metal=0.4, rugo=0.4)
    M_REALCE = material('Realce', '#2A1F4A', metal=0.7, rugo=0.35)
    M_BUJE = material('Buje', '#E7E3F5', metal=1.0, rugo=0.18)
    raiz = vacio('Engranajes')
    MOD = 0.42

    def rueda(nombre, dientes, mat, pos):
        rp = MOD * dientes / 2; ra, rr = rp + MOD, rp - 1.2 * MOD
        bm = bmesh.new(); vs = []
        paso = TAU / dientes
        for i in range(dientes):
            c = i * paso
            for da, r in [(-0.5, rr), (-0.28, rr), (-0.16, ra), (0.16, ra), (0.28, rr)]:
                a = c + da * paso; vs.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
        cara = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[cara])
        bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0.9, 0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, -0.45, 0))
        ob = objeto(nombre, bm, mat, suave=False, padre=raiz, pos=pos)
        cilindro(nombre + 'Realce', rr * 0.86, 1.02, M_REALCE, padre=ob, segs=48)      # disco interior, un poco más claro
        cilindro(nombre + 'Buje', rp * 0.3, 1.35, M_BUJE, padre=ob, segs=32)
        cilindro(nombre + 'Eje', rp * 0.13, 1.5, M_EJE, padre=ob, segs=20)
        n_ag = 5 if dientes >= 12 else 4
        for k in range(n_ag):   # agujeros de aligerado
            a = TAU * k / n_ag + paso / 2
            cilindro(nombre + f'Agujero{k}', rp * 0.15, 1.06, M_EJE, padre=ob, pos=(math.cos(a) * rp * 0.58, 0, math.sin(a) * rp * 0.58), segs=20)
        return ob, rp

    N1, N2, N3 = 16, 10, 12
    g1, r1 = rueda('Grande', N1, M[0], (0, 0, 0))
    phi2, phi3 = math.radians(-20), math.radians(128)
    g2, r2 = rueda('Pequena', N2, M[1], (math.cos(phi2) * (r1 + MOD * N2 / 2), 0, math.sin(phi2) * (r1 + MOD * N2 / 2)))
    g3, r3 = rueda('Mediana', N3, M[2], (math.cos(phi3) * (r1 + MOD * N3 / 2), 0.0, math.sin(phi3) * (r1 + MOD * N3 / 2)))
    vuelta = TAU * 4 / N1   # cuatro dientes por bucle: así repite sin salto
    for g, n, phi in [(g1, N1, None), (g2, N2, phi2), (g3, N3, phi3)]:
        for f, t in [(0, 0.0), (120, vuelta)]:
            th = t if phi is None else -(N1 / n) * t + phi * (1 + N1 / n) + math.pi / n
            clave(g, f, rot=(0, -th, 0))
    exporta('engranajes'); previa('engranajes', (4, -26, 4), (0.8, 0, 0.6), cuadro=30)


# ---------------------------------------------------------------- 4. servicios en órbita
def servicios():
    e = nueva_escena(300, 'LINEAR')
    M_NUCLEO = material('Nucleo', '#7C4DFF', metal=0.3, rugo=0.15, coat=1.0, emite=('#5B21B6', 0.6))
    M_ANILLO = material('Anillo', '#C4B5FD', emite=('#9D4DFF', 1.5))
    M_WA = material('WhatsApp', '#25D366', metal=0.2, rugo=0.3, coat=0.6)
    M_BOLSA = material('Bolsa', '#FB923C', metal=0.2, rugo=0.35, coat=0.5)
    M_WEB = material('Web', '#60A5FA', metal=0.2, rugo=0.3, coat=0.5)
    M_APP = material('App', '#F472B6', metal=0.3, rugo=0.3, coat=0.6)
    M_BLANCO = material('Blanco', '#F5F3FF', rugo=0.4, emite=('#FFFFFF', 0.3))
    M_OSC = material('Oscuro', '#120C22', rugo=0.3)
    raiz = vacio('Servicios')
    esfera('Nucleo', 1.7, M_NUCLEO, padre=raiz, segs=48)
    plano = vacio('Plano', raiz); plano.rotation_euler = (math.radians(14), 0, 0)
    bm = bmesh.new(); n, m = 96, 8  # anillo fino
    filas = [[bm.verts.new((math.cos(TAU * i / n) * (5.4 + math.cos(TAU * j / m) * 0.035), math.sin(TAU * i / n) * (5.4 + math.cos(TAU * j / m) * 0.035), math.sin(TAU * j / m) * 0.035)) for j in range(m)] for i in range(n)]
    for i in range(n):
        for j in range(m): bm.faces.new((filas[i][j], filas[i][(j + 1) % m], filas[(i + 1) % n][(j + 1) % m], filas[(i + 1) % n][j]))
    objeto('Anillo', bm, M_ANILLO, padre=plano)
    giro = vacio('Giro', plano)

    def chat(p):
        b = caja('Burbuja', 2.6, 1.9, 0.7, 0.75, 0.2, M_WA, padre=p)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.42, radius2=0.0, depth=0.8)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(150), 3, 'Y'))
        objeto('Cola', bm, M_WA, padre=b, pos=(-0.85, 0, -1.05))
        for k in (-0.6, 0, 0.6): esfera('Punto', 0.17, M_BLANCO, padre=b, pos=(k, -0.38, 0), segs=16)

    def bolsa(p):
        b = caja('Bolsa', 2.2, 2.3, 1.0, 0.25, 0.1, M_BOLSA, padre=p, pos=(0, 0, -0.2))
        arco('Asa', 0.6, 0.11, M_OSC, padre=b, pos=(0, 0, 1.15))
        caja('Etiqueta', 0.9, 0.5, 0.05, 0.12, 0, M_BLANCO, padre=b, pos=(0, -0.52, 0.2))

    def web(p):
        b = caja('Ventana', 3.0, 2.1, 0.3, 0.28, 0.08, M_WEB, padre=p)
        caja('Contenido', 2.7, 1.45, 0.05, 0.14, 0, M_OSC, padre=b, pos=(0, -0.16, -0.22))
        for k, x in enumerate((-1.2, -0.95, -0.7)): esfera(f'Boton{k}', 0.08, M_BLANCO, padre=b, pos=(x, -0.17, 0.82), segs=12)
        caja('Titular', 1.3, 0.22, 0.04, 0.08, 0, M_WEB, padre=b, pos=(-0.5, -0.2, 0.1))
        caja('Linea', 1.8, 0.12, 0.04, 0.05, 0, M_BLANCO, padre=b, pos=(-0.25, -0.2, -0.3))
        caja('Boton', 0.8, 0.28, 0.04, 0.12, 0, M_BOLSA, padre=b, pos=(-0.75, -0.2, -0.62))

    def app(p):
        b = caja('Movil', 1.3, 2.5, 0.28, 0.3, 0.08, M_APP, padre=p)
        caja('Pantallita', 1.1, 2.15, 0.04, 0.22, 0, M_OSC, padre=b, pos=(0, -0.15, 0))
        for k in range(3): caja(f'Tarjeta{k}', 0.85, 0.36, 0.03, 0.1, 0, M_BLANCO if k == 0 else M_APP, padre=b, pos=(0, -0.18, 0.6 - k * 0.5))

    piezas = [chat, bolsa, web, app]
    for i, hace in enumerate(piezas):
        a = TAU * i / len(piezas)
        brazo = vacio(f'Brazo{i}', giro, (math.cos(a) * 5.4, math.sin(a) * 5.4, 0))
        flota = vacio(f'Flota{i}', brazo)
        hace(flota)
        for f in range(0, 301, 15):
            clave(flota, f, loc=(0, 0, 0.35 * math.sin(TAU * 2 * f / 300 + i * 1.7)))
        for f in range(0, 301, 15):  # siempre de cara: gira al revés que la órbita
            brazo.rotation_euler = (0, 0, -(TAU * f / 300)); brazo.keyframe_insert('rotation_euler', frame=f)
    clave(giro, 0, rot=(0, 0, 0)); clave(giro, 300, rot=(0, 0, TAU))
    exporta('servicios'); previa('servicios', (0, -26, 7), (0, 0, 0), cuadro=20)


# ---------------------------------------------------------------- 5. contratar: cuatro pasos en escalera
def contratar():
    """Demo, presupuesto, alta y cuota: cuatro piezas sobre peanas que suben, unidas por un camino de luz que recorre un punto."""
    e = nueva_escena(300, 'LINEAR')
    M_LILA = material('Lila', '#8B5CF6', metal=0.25, rugo=0.3, coat=0.7)
    M_AZUL = material('Azul', '#60A5FA', metal=0.2, rugo=0.3, coat=0.5)
    M_NAR = material('Naranja', '#FB923C', metal=0.25, rugo=0.32, coat=0.6)
    M_VERDE = material('Verde', '#25D366', metal=0.2, rugo=0.3, coat=0.6)
    M_BLANCO = material('Blanco', '#F5F3FF', rugo=0.42)
    M_GRIS = material('Gris', '#B9B4D6', rugo=0.5)
    M_OSC = material('Oscuro', '#140D26', rugo=0.3, coat=0.4)
    M_PEANA = material('Peana', '#241640', metal=0.4, rugo=0.35, coat=0.5)
    M_LUZ = material('Luz', '#C4B5FD', emite=('#9D4DFF', 2.2))
    raiz = vacio('Contratar')
    sitios = [(-4.8, 0, -1.5), (-1.6, 0, -0.5), (1.6, 0, 0.5), (4.8, 0, 1.5)]

    def demo(p):
        b = caja('Demo', 2.5, 1.8, 0.32, 0.32, 0.08, M_LILA, padre=p)
        caja('DemoPantalla', 2.15, 1.45, 0.05, 0.2, 0, M_OSC, padre=b, pos=(0, -0.17, 0))
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=3, radius1=0.42, radius2=0.42, depth=0.1)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
        pl = objeto('Play', bm, M_BLANCO, suave=False, padre=b, pos=(0.06, -0.24, 0)); pl.rotation_euler = (0, math.pi / 2, 0)

    def presupuesto(p):
        b = caja('Presupuesto', 1.8, 2.3, 0.2, 0.22, 0.05, M_BLANCO, padre=p)
        caja('Cabecera', 1.3, 0.24, 0.04, 0.08, 0, M_AZUL, padre=b, pos=(-0.05, -0.12, 0.72))
        for k in range(3): caja(f'Renglon{k}', 1.3 - k * 0.22, 0.12, 0.04, 0.05, 0, M_GRIS, padre=b, pos=(-0.05 - k * 0.11, -0.12, 0.3 - k * 0.32))
        v = cilindro('Visto', 0.42, 0.1, M_VERDE, padre=b, pos=(0.62, -0.16, -0.78))
        for dx, dz, la, an in [(-0.13, -0.03, 0.22, 0.8), (0.06, 0.03, 0.42, -0.8)]:
            t = caja('Trazo', la, 0.09, 0.04, 0.04, 0, M_BLANCO, padre=v, pos=(dx, -0.07, dz)); t.rotation_euler = (0, an, 0)

    def alta(p):
        b = caja('Alta', 2.6, 1.65, 0.16, 0.26, 0.05, M_NAR, padre=p)
        caja('Banda', 2.6, 0.3, 0.03, 0.02, 0, M_OSC, padre=b, pos=(0, -0.085, 0.36))
        caja('Chip', 0.5, 0.38, 0.05, 0.08, 0, M_BLANCO, padre=b, pos=(-0.8, -0.1, -0.2))
        for k in range(3): caja(f'Cifra{k}', 0.42, 0.1, 0.03, 0.04, 0, M_BLANCO, padre=b, pos=(-0.1 + k * 0.52, -0.09, -0.5))

    def cuota(p):
        b = caja('Cuota', 2.2, 2.1, 0.3, 0.3, 0.08, M_BLANCO, padre=p)
        caja('Mes', 2.2, 0.55, 0.32, 0.26, 0.06, M_VERDE, padre=b, pos=(0, 0, 0.78))
        for x in (-0.6, 0.6): cilindro(f'Anilla{x}', 0.09, 0.5, M_OSC, eje='Z', padre=b, pos=(x, -0.02, 1.05), segs=16)
        for fila in range(2):
            for col in range(3):
                hoy = fila == 1 and col == 1
                caja(f'Dia{fila}{col}', 0.42, 0.36, 0.04, 0.09, 0, M_VERDE if hoy else M_GRIS, padre=b, pos=(-0.58 + col * 0.58, -0.16, 0.12 - fila * 0.52))

    for i, hace in enumerate([demo, presupuesto, alta, cuota]):
        x, y, z = sitios[i]
        cilindro(f'Peana{i}', 1.5, 0.22, M_PEANA, eje='Z', padre=raiz, pos=(x, y, z - 1.75), segs=48)
        cilindro(f'Aro{i}', 1.58, 0.06, M_LUZ, eje='Z', padre=raiz, pos=(x, y, z - 1.84), segs=48)
        flota = vacio(f'Flota{i}', raiz, (x, y, z))
        hace(flota)
        for f in range(0, 301, 15):
            clave(flota, f, loc=(x, y, z + 0.22 * math.sin(TAU * 2 * f / 300 + i * 1.4)), rot=(0, 0, 0.16 * math.sin(TAU * f / 300 + i * 1.1)))
    # camino de puntos de luz entre las peanas y un punto que lo recorre
    for i in range(3):
        (x0, _, z0), (x1, _, z1) = sitios[i], sitios[i + 1]
        for k in range(1, 5):
            t = k / 5; esfera(f'Camino{i}{k}', 0.07, M_LUZ, padre=raiz, pos=(x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t - 1.66 + math.sin(t * math.pi) * 0.35), segs=10)
    punto = esfera('Viajero', 0.2, M_LUZ, padre=raiz, segs=16)
    for f in range(0, 301, 5):
        u = (f / 300) * 3; i = min(2, int(u)); t = u - i
        (x0, _, z0), (x1, _, z1) = sitios[i], sitios[i + 1]
        clave(punto, f, loc=(x0 + (x1 - x0) * t, -0.2, z0 + (z1 - z0) * t - 1.5 + math.sin(t * math.pi) * 0.55))
    exporta('contratar'); previa('contratar', (0, -27, 5), (0, 0, 0), cuadro=20)


if __name__ == '__main__':   # 3d/renders.py importa este archivo para usar sus utilidades
    QUE = os.environ.get('OBJETOS', 'escudo,portatil,engranajes,servicios,contratar').split(',')
    for nombre in QUE: globals()[nombre]()
