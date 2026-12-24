"""Más piezas de Blender para la web (sin interfaz):
   "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --python 3d/renders.py -- <carpeta de la web> [carpeta de previas]
Modelos animados (.glb, en 3d/):
  robot.glb    la mascota del logo: flota, saluda, parpadea y le sale un bocadillo
  mensaje.glb  (contacto) bocadillo de WhatsApp con un avión de papel y un sobre dando vueltas
Imágenes renderizadas (en render/, PNG con transparencia; luego se pasan a WebP con ffmpeg, ver README):
  ico-whatsapp, ico-tienda, ico-web, ico-app, ico-panel, ico-mantenimiento, ico-seguridad   iconos 3D de los servicios
  fondo.png    fondo abstracto para las portadas
Elegir qué hacer: variable de entorno PIEZAS=robot,mensaje,iconos,iconos2,mascota,fondo,capas (por defecto, todo menos mascota y capas)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import objetos as O
from objetos import material, caja, esfera, cilindro, arco, objeto, vacio, clave, exporta, nueva_escena, WEB, PREVIAS, TAU

RENDER = os.path.join(WEB, 'render'); os.makedirs(RENDER, exist_ok=True)


# ---------------------------------------------------------------- foto: luces de estudio y cámara
def quita(tipos=('LIGHT', 'CAMERA')):
    for o in list(bpy.context.scene.objects):
        if o.type in tipos: bpy.data.objects.remove(o, do_unlink=True)


def estudio(fondo=None, fuerza=1.0):
    """Tres soles (no dependen de la distancia) y un mundo suave. fondo=None: película transparente."""
    e = bpy.context.scene
    for n_, en, rot, col in [('Clave', 3.2, (50, 0, 35), (1, .97, .94)), ('Relleno', 1.3, (65, 0, -60), (.72, .62, 1)), ('Contra', 2.6, (-50, 0, 160), (.55, 1, .8))]:
        l = bpy.data.lights.new(n_, 'SUN'); l.energy = en * fuerza; l.color = col; l.angle = math.radians(18)
        o = bpy.data.objects.new(n_, l); e.collection.objects.link(o); o.rotation_euler = tuple(math.radians(a) for a in rot)
    w = bpy.data.worlds.new('Mundo'); e.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (*(fondo or (0.35, 0.3, 0.5)), 1); bg.inputs[1].default_value = 1.0 if fondo else 0.9
    e.render.film_transparent = fondo is None
    motores = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    e.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in motores else motores[0]
    try: e.eevee.taa_render_samples = 64
    except Exception: pass
    try: e.view_settings.view_transform = 'Standard'   # colores de la marca tal cual, sin lavar
    except Exception: pass


def camara(pos, objetivo=(0, 0, 0), orto=None, lente=70):
    e = bpy.context.scene
    cd = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cd); e.collection.objects.link(cam); e.camera = cam
    if orto: cd.type = 'ORTHO'; cd.ortho_scale = orto
    else: cd.lens = lente
    cd.clip_end = 2000
    cam.location = pos; cam.rotation_euler = (Vector(objetivo) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    return cam


def dispara(ruta, ancho, alto, cuadro=None):
    e = bpy.context.scene; e.render.resolution_x, e.render.resolution_y = ancho, alto; e.render.resolution_percentage = 100
    e.render.image_settings.file_format = 'PNG'; e.render.image_settings.color_mode = 'RGBA'
    if cuadro is not None: e.frame_set(cuadro)
    e.render.filepath = ruta; bpy.ops.render.render(write_still=True); print('RENDER', ruta)


# ---------------------------------------------------------------- robot (la mascota del logo)
def detalles_robot(cuerpo, cabeza, antena, brazos, ojos, blanco, violeta, osc, punto):
    """lo que hace que parezca fabricado: marcos, juntas entre piezas, tornillos, rejilla, fuelle, muñequeras y dedos"""
    bisel = material('Bisel', '#CFC4F2', metal=0.35, rugo=0.3, coat=0.5)
    # cabeza: marco del visor, junta entre las dos mitades del casco, auriculares con su tapa y pie de la antena
    caja('MarcoCara', 4.06, 2.36, 0.14, 0.92, 0.05, bisel, padre=cabeza, pos=(0, -1.5, -0.05), segs=8)
    caja('JuntaCasco', 4.725, 3.325, 0.05, 1.312, 0, osc, padre=cabeza, pos=(0, 0.3, 0), segs=8)
    for x in (-1, 1):
        cilindro('Aro', 0.7, 0.12, osc, eje='X', padre=cabeza, pos=(x * 2.42, 0, 0), segs=20)
        cilindro('Tapa', 0.4, 0.1, bisel, eje='X', padre=cabeza, pos=(x * 2.73, 0, 0), segs=16)
        cilindro('Centro', 0.17, 0.1, osc, eje='X', padre=cabeza, pos=(x * 2.79, 0, 0), segs=12)
    cilindro('PieAntena', 0.34, 0.14, violeta, eje='Z', padre=antena, pos=(0, 0, 0.05), segs=16)
    cilindro('PieAntena2', 0.2, 0.16, osc, eje='Z', padre=antena, pos=(0, 0, 0.18), segs=12)
    for o in ojos:      # el brillo parpadea con el ojo
        caja('Brillo', 0.15, 0.24, 0.04, 0.07, 0, punto, padre=o, pos=(-0.12, -0.065, 0.2), segs=5)
    # cuerpo: marco de la pantalla, junta, cuatro tornillos, rejilla del altavoz y dos botones
    caja('MarcoPecho', 2.1, 1.2, 0.1, 0.44, 0.03, bisel, padre=cuerpo, pos=(0, -1.225, 0.25), segs=6)
    caja('JuntaCuerpo', 3.525, 3.025, 0.05, 1.162, 0, osc, padre=cuerpo, pos=(0, 0.25, 0), segs=8)
    for x in (-1, 1):
        for z in (0.86, -0.92):
            cilindro('Tornillo', 0.085, 0.06, osc, eje='Y', padre=cuerpo, pos=(x * 1.22, -1.245, z), segs=8)
    for k in range(4):
        caja('Rejilla', 0.62, 0.055, 0.04, 0.027, 0, osc, padre=cuerpo, pos=(-0.42, -1.245, -0.62 - k * 0.13), segs=3)
    for x, m in ((0.38, violeta), (0.7, bisel)):
        cilindro('Boton', 0.11, 0.09, m, eje='Y', padre=cuerpo, pos=(x, -1.26, -0.8), segs=14)
    for k in range(3):      # el fuelle del cuello y el aro de la base
        cilindro('Fuelle', 0.86 - k * 0.03, 0.07, bisel if k == 1 else osc, eje='Z', padre=cuerpo, pos=(0, 0, 1.5 + k * 0.12), segs=20)
    cilindro('AroBase', 1.12, 0.12, violeta, eje='Z', padre=cuerpo, pos=(0, 0, -1.52), segs=24)
    # brazos: aro del hombro, junta del codo, muñequera y manos con tres dedos y pulgar
    for lado, h in brazos.items():
        s = -1 if lado == 'I' else 1
        cilindro('AroHombro', 0.54, 0.1, osc, eje='X', padre=h, pos=(-s * 0.18, 0, 0), segs=16)
        caja('Codo', 0.87, 0.055, 0.87, 0.02, 0, osc, padre=h, pos=(0, 0, -1.02), segs=3)
        caja('Muneca', 0.94, 0.3, 0.94, 0.14, 0.05, violeta, padre=h, pos=(0, 0, -1.86), segs=5)
        for k in (-1, 0, 1):
            d = esfera('Dedo', 0.185, blanco, padre=h, pos=(k * 0.29, -0.02, -2.68 - (0.07 if k == 0 else 0)), segs=10); d.scale = (0.92, 1.0, 1.75)
        d = esfera('Pulgar', 0.18, blanco, padre=h, pos=(-s * 0.54, -0.1, -2.3), segs=10); d.scale = (1.35, 1.0, 1.0); d.rotation_euler = (0, s * 0.7, 0)


def robot(exportar=True):
    e = nueva_escena(120)
    M_BLANCO = material('Carcasa', '#EEEAFB', metal=0.1, rugo=0.28, coat=0.8)
    M_VIOLETA = material('Violeta', '#7C4DFF', metal=0.7, rugo=0.25)
    M_VISOR = material('Visor', '#0A0618', metal=0.2, rugo=0.12, coat=1.0)
    M_OJO = material('Ojo', '#C4B5FD', rugo=0.3, emite=('#A78BFA', 4))
    M_VERDE = material('Luz', '#25D366', rugo=0.3, emite=('#25D366', 3.5))
    M_OSC = material('Junta', '#2A2140', metal=0.5, rugo=0.4)
    M_WA = material('Bocadillo', '#25D366', metal=0.1, rugo=0.3, coat=0.6)
    M_PUNTO = material('Punto', '#FFFFFF', rugo=0.4, emite=('#FFFFFF', 0.6))
    raiz = vacio('Robot'); flota = vacio('Flota', raiz)
    cuerpo = caja('Cuerpo', 3.5, 3.0, 2.5, 1.15, 0.25, M_BLANCO, padre=flota, segs=14)
    caja('Pecho', 1.9, 1.0, 0.12, 0.35, 0.03, M_VISOR, padre=cuerpo, pos=(0, -1.23, 0.25))
    latido = caja('Latido', 1.1, 0.22, 0.1, 0.1, 0, M_VERDE, padre=cuerpo, pos=(0, -1.3, 0.25))
    cilindro('Cuello', 0.75, 0.5, M_OSC, eje='Z', padre=cuerpo, pos=(0, 0, 1.6))
    cilindro('Base', 1.0, 0.3, M_OSC, eje='Z', padre=cuerpo, pos=(0, 0, -1.6))
    llama = esfera('Propulsor', 0.75, M_OJO, padre=cuerpo, pos=(0, 0, -2.0)); llama.scale = (1, 1, 0.45)
    cabeza = vacio('Cabeza', flota, (0, 0, 3.45))
    caja('Casco', 4.7, 3.3, 3.1, 1.3, 0.3, M_BLANCO, padre=cabeza, segs=14)
    caja('Cara', 3.8, 2.1, 0.2, 0.8, 0.05, M_VISOR, padre=cabeza, pos=(0, -1.5, -0.05))
    ojos = []
    for x in (-0.85, 0.85):
        ojos.append(caja('OjoI' if x < 0 else 'OjoD', 0.6, 0.95, 0.12, 0.28, 0.02, M_OJO, padre=cabeza, pos=(x, -1.63, 0.0)))
    for x in (-2.5, 2.5): cilindro('OrejaI' if x < 0 else 'OrejaD', 0.62, 0.45, M_VIOLETA, eje='X', padre=cabeza, pos=(x, 0, 0))
    antena = vacio('Antena', cabeza, (0, 0, 1.65))
    cilindro('Varilla', 0.09, 1.0, M_OSC, eje='Z', padre=antena, pos=(0, 0, 0.5))
    bola = esfera('Bola', 0.34, M_VERDE, padre=antena, pos=(0, 0, 1.15))
    brazos = {}
    for lado, x in (('I', -2.1), ('D', 2.1)):
        h = vacio('Hombro' + lado, cuerpo, (x, 0, 0.75)); brazos[lado] = h
        esfera('Art' + lado, 0.5, M_VIOLETA, padre=h, segs=20)
        caja('Brazo' + lado, 0.85, 2.0, 0.85, 0.4, 0.1, M_BLANCO, padre=h, pos=(0, 0, -1.05))
        esfera('Mano' + lado, 0.52, M_VIOLETA, padre=h, pos=(0, 0, -2.2), segs=20)
    detalles_robot(cuerpo, cabeza, antena, brazos, ojos, M_BLANCO, M_VIOLETA, M_OSC, M_PUNTO)
    # bocadillo que le sale al saludar
    boc = vacio('Bocadillo', flota, (4.1, -0.4, 5.6))
    b = caja('Globo', 2.6, 1.8, 0.7, 0.8, 0.2, M_WA, padre=boc)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.4, radius2=0.0, depth=0.8)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(150), 3, 'Y'))
    objeto('Cola', bm, M_WA, padre=b, pos=(-0.85, 0, -1.0))
    puntos = [esfera(f'P{k}', 0.17, M_PUNTO, padre=b, pos=(x, -0.38, 0), segs=14) for k, x in enumerate((-0.6, 0, 0.6))]

    # --- animación (4 s en bucle): flota, ladea la cabeza, saluda, parpadea, bocadillo
    for f, z in [(0, 0), (30, 0.35), (60, 0), (90, 0.35), (120, 0)]: clave(flota, f, loc=(0, 0, z))
    for f, a in [(0, 0), (25, 0.13), (70, -0.1), (100, 0.06), (120, 0)]: clave(cabeza, f, rot=(0, a, a * 0.6))
    for f, a in [(0, 0.12), (14, -2.35), (24, -2.75), (34, -2.3), (44, -2.75), (54, -2.3), (64, -2.75), (78, 0.12), (120, 0.12)]:
        clave(brazos['D'], f, rot=(0, a, 0))
    for f, a in [(0, -0.12), (40, -0.3), (80, -0.05), (120, -0.12)]: clave(brazos['I'], f, rot=(0, a, 0))
    for f, s in [(0, 1), (46, 1), (49, 0.08), (52, 1), (98, 1), (101, 0.08), (104, 1), (120, 1)]:
        for o in ojos: clave(o, f, esc=(1, 1, s))
    for f, s in [(0, 0), (12, 0), (20, 1.12), (24, 1), (76, 1), (84, 0), (120, 0)]: clave(boc, f, esc=(max(s, 0.001),) * 3)
    for k, p_ in enumerate(puntos):
        for f, z in [(0, 0), (24 + k * 6, 0), (30 + k * 6, 0.28), (36 + k * 6, 0), (48 + k * 6, 0), (54 + k * 6, 0.28), (60 + k * 6, 0), (120, 0)]:
            clave(p_, f, loc=(p_.location.x, -0.38, z))
    for f, s in [(0, 1), (15, 1.5), (30, 1), (45, 1.5), (60, 1), (75, 1.5), (90, 1), (105, 1.5), (120, 1)]: clave(bola, f, esc=(s,) * 3)
    for f, s in [(0, 1), (20, 1.35), (40, 1), (60, 1.35), (80, 1), (100, 1.35), (120, 1)]: clave(llama, f, esc=(s, s, 0.45 * s))
    for f, s in [(0, 1), (10, 0.25), (20, 1), (60, 1), (70, 0.25), (80, 1), (120, 1)]: clave(latido, f, esc=(s, 1, 1))
    for f, a in [(0, 0), (30, 0.2), (60, -0.2), (90, 0.12), (120, 0)]: clave(antena, f, rot=(0, a, 0))
    if exportar: exporta('robot')
    return raiz


# ---------------------------------------------------------------- mensaje (contacto)
def mensaje():
    e = nueva_escena(180, 'LINEAR')
    M_WA = material('WhatsApp', '#25D366', metal=0.15, rugo=0.28, coat=0.7)
    M_PUNTO = material('Punto', '#FFFFFF', rugo=0.4, emite=('#FFFFFF', 0.5))
    M_PAPEL = material('Papel', '#F5F3FF', rugo=0.55); M_PAPEL.use_backface_culling = False
    M_SOBRE = material('Sobre', '#7C4DFF', metal=0.2, rugo=0.35, coat=0.5)
    M_SOLAPA = material('Solapa', '#C4B5FD', metal=0.1, rugo=0.4)
    M_ESTELA = material('Estela', '#C4B5FD', emite=('#9D4DFF', 2.5))
    raiz = vacio('Mensaje')
    globo = vacio('GloboRaiz', raiz)
    b = caja('Globo', 5.2, 3.9, 1.5, 1.6, 0.4, M_WA, padre=globo, segs=16)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.85, radius2=0.0, depth=1.7)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(150), 3, 'Y'))
    objeto('Cola', bm, M_WA, padre=b, pos=(-1.7, 0, -2.15))
    puntos = [esfera(f'P{k}', 0.36, M_PUNTO, padre=b, pos=(x, -0.8, 0), segs=20) for k, x in enumerate((-1.25, 0, 1.25))]
    plano = vacio('Plano', raiz); plano.rotation_euler = (math.radians(18), math.radians(-8), 0)
    giro = vacio('Giro', plano)
    R = 6.4
    # avión de papel (morro hacia +X en su sitio; se coloca tangente a la órbita)
    porta = vacio('PortaAvion', giro, (R, 0, 0)); porta.rotation_euler = (0, 0, math.pi / 2)
    balanceo = vacio('Balanceo', porta); balanceo.rotation_euler = (math.radians(-28), 0, 0)
    bm = bmesh.new()
    n_ = bm.verts.new((1.9, 0, 0)); c = bm.verts.new((-1.4, 0, 0.12)); q = bm.verts.new((-1.4, 0, -0.75))
    ti = bm.verts.new((-1.4, 1.5, 0.3)); td = bm.verts.new((-1.4, -1.5, 0.3)); pi_ = bm.verts.new((-1.4, 0.32, 0.12)); pd = bm.verts.new((-1.4, -0.32, 0.12))
    for cara in [(n_, pi_, ti), (n_, td, pd), (n_, q, pi_), (n_, pd, q)]: bm.faces.new(cara)
    objeto('Avion', bm, M_PAPEL, suave=False, padre=balanceo)
    for k in range(5):   # estela
        a = -(0.16 + k * 0.13); s = 0.2 - k * 0.03
        esfera(f'Estela{k}', s, M_ESTELA, padre=giro, pos=(math.cos(a) * R, math.sin(a) * R, 0), segs=10)
    # sobre, al otro lado
    porta2 = vacio('PortaSobre', giro, (-R, 0, 0))
    sobre = vacio('Sobre', porta2)
    caja('Cuerpo', 2.6, 1.8, 0.28, 0.25, 0.06, M_SOBRE, padre=sobre)
    for sx in (-1, 1):
        l = caja('Solapa' + ('I' if sx < 0 else 'D'), 1.55, 0.12, 0.06, 0.04, 0, M_SOLAPA, padre=sobre, pos=(sx * 0.62, -0.16, 0.35))
        l.rotation_euler = (0, sx * math.radians(32), 0)
    for f in range(0, 181, 15):
        ang = TAU * f / 180
        giro.rotation_euler = (0, 0, ang); giro.keyframe_insert('rotation_euler', frame=f)
        sobre.rotation_euler = (0, 0, -ang); sobre.keyframe_insert('rotation_euler', frame=f)   # el sobre siempre de cara
        clave(globo, f, loc=(0, 0, 0.3 * math.sin(TAU * 2 * f / 180)))
        clave(balanceo, f, loc=(0, 0, 0.45 * math.sin(TAU * 3 * f / 180)))
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'BEZIER'
    for k, p_ in enumerate(puntos):
        for rep in range(3):
            b0 = rep * 60 + k * 8
            for f, s in [(b0, 1), (b0 + 7, 1.45), (b0 + 14, 1)]: clave(p_, min(f, 180), esc=(s,) * 3)
        clave(p_, 0, esc=(1, 1, 1)); clave(p_, 180, esc=(1, 1, 1))
    exporta('mensaje')


# ---------------------------------------------------------------- iconos 3D de los servicios (imágenes)
def iconos():
    def base():
        nueva_escena(1); return vacio('Icono')

    def foto(nombre, orto=6.2, pos=(4.2, -14, 3.6), objetivo=(0, 0, 0)):
        quita(); estudio(); camara(pos, objetivo, orto=orto)
        if GIROS:   # la pieza girando de lado a lado, fotograma a fotograma (luego se unen en una tira con ffmpeg)
            if nombre in GIROS:
                raiz = next(o for o in bpy.context.scene.objects if o.name.startswith('Icono'))
                for k in range(N_GIRO):
                    raiz.rotation_euler = (0, 0, math.radians(-52 + 104 * k / (N_GIRO - 1)))
                    dispara(os.path.join(RENDER, f'giro-{nombre}-{k:02d}.png'), 240, 240)
            return
        dispara(os.path.join(RENDER, f'ico-{nombre}.png'), 512, 512)

    GIROS = [x for x in os.environ.get('GIROS', '').split(',') if x]; N_GIRO = 13
    BL = lambda: material('Blanco', '#F5F3FF', rugo=0.35, emite=('#FFFFFF', 0.15))
    OS = lambda: material('Oscuro', '#150E28', rugo=0.7)

    # whatsapp
    r = base(); m = material('WA', '#25D366', metal=0.1, rugo=0.25, coat=0.8)
    b = caja('Globo', 4.6, 3.6, 1.5, 1.5, 0.4, m, padre=r, pos=(0, 0, 0.3), segs=16)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.8, radius2=0.0, depth=1.6)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(150), 3, 'Y'))
    objeto('Cola', bm, m, padre=b, pos=(-1.45, 0, -2.0))
    for x in (-1.15, 0, 1.15): esfera('P', 0.34, BL(), padre=b, pos=(x, -0.8, 0), segs=20)
    foto('whatsapp')

    # tienda
    r = base(); m = material('Bolsa', '#FB923C', metal=0.1, rugo=0.3, coat=0.7)
    b = caja('Bolsa', 3.9, 4.0, 1.8, 0.5, 0.2, m, padre=r, pos=(0, 0, -0.5))
    arco('Asa', 1.05, 0.17, OS(), padre=b, pos=(0, -0.35, 2.0)); arco('Asa2', 1.05, 0.17, OS(), padre=b, pos=(0, 0.35, 2.0))
    caja('Etiqueta', 1.7, 0.9, 0.08, 0.22, 0, BL(), padre=b, pos=(0, -0.93, 0.5))
    caja('Raya', 3.9, 0.35, 1.82, 0.1, 0, material('Raya', '#EA6A14', rugo=0.3), padre=b, pos=(0, 0, -1.3))
    foto('tienda')

    # web
    r = base(); m = material('Web', '#60A5FA', metal=0.1, rugo=0.28, coat=0.7)
    b = caja('Ventana', 5.2, 3.8, 0.55, 0.5, 0.14, m, padre=r)
    caja('Contenido', 4.7, 2.7, 0.08, 0.25, 0, OS(), padre=b, pos=(0, -0.28, -0.32))
    for k, x in enumerate((-2.05, -1.6, -1.15)): esfera('B', 0.14, BL(), padre=b, pos=(x, -0.3, 1.45), segs=14)
    caja('Titular', 2.3, 0.4, 0.07, 0.14, 0, m, padre=b, pos=(-0.85, -0.34, 0.25))
    caja('Linea', 3.2, 0.2, 0.07, 0.08, 0, BL(), padre=b, pos=(-0.4, -0.34, -0.45))
    caja('Linea2', 2.4, 0.2, 0.07, 0.08, 0, BL(), padre=b, pos=(-0.8, -0.34, -0.85))
    caja('Boton', 1.4, 0.48, 0.09, 0.2, 0, material('Naranja', '#FB923C', rugo=0.3), padre=b, pos=(-1.3, -0.35, -1.4))
    foto('web')

    # app
    r = base(); m = material('App', '#F472B6', metal=0.25, rugo=0.28, coat=0.7)
    b = caja('Movil', 2.7, 5.0, 0.5, 0.6, 0.14, m, padre=r); b.rotation_euler = (0, math.radians(-8), 0)
    caja('Pantalla', 2.3, 4.4, 0.06, 0.45, 0, OS(), padre=b, pos=(0, -0.27, 0))
    for k in range(3): caja(f'T{k}', 1.8, 0.8, 0.06, 0.2, 0, BL() if k == 0 else m, padre=b, pos=(0, -0.31, 1.25 - k * 1.05))
    esfera('Aviso', 0.42, material('Aviso', '#25D366', rugo=0.3, emite=('#25D366', 1.5)), padre=b, pos=(1.25, -0.2, 2.4), segs=20)
    foto('app')

    # panel
    r = base(); m = material('Panel', '#A78BFA', metal=0.2, rugo=0.28, coat=0.7)
    b = caja('Tablero', 5.2, 3.9, 0.5, 0.5, 0.14, m, padre=r)
    caja('Fondo', 4.7, 3.4, 0.07, 0.3, 0, OS(), padre=b, pos=(0, -0.26, 0))
    caja('Lateral', 1.0, 3.0, 0.07, 0.2, 0, material('Lat', '#3B2A7A', rugo=0.4), padre=b, pos=(-1.7, -0.3, 0))
    for k, (h, col) in enumerate([(0.9, '#25D366'), (1.7, '#A78BFA'), (1.2, '#60A5FA'), (2.2, '#FB923C')]):
        caja(f'Barra{k}', 0.5, h, 0.3, 0.14, 0.03, material(f'B{k}', col, rugo=0.3, emite=(col, 0.4)), padre=b, pos=(-0.55 + k * 0.72, -0.42, -1.2 + h / 2))
    foto('panel')

    # mantenimiento y seguridad: los modelos que ya hay, con cámara de icono
    if GIROS: return
    O.engranajes(); foto('mantenimiento', orto=14.5, pos=(4, -30, 4), objetivo=(0.4, 0, 0.3))
    O.escudo()
    for o in bpy.context.scene.objects:
        if o.name.startswith('Dato'): o.hide_render = True
    foto('seguridad', orto=12.5, pos=(4.5, -30, 3), objetivo=(0, 0, -0.3))

    if not GIROS: mascota()


def iconos2():
    """Segunda tanda de iconos: vídeo, tarjeta, candado, documento, copias y calendario."""
    def base():
        nueva_escena(1); return vacio('Icono')

    def foto(nombre, orto=6.2, pos=(4.2, -14, 3.6), objetivo=(0, 0, 0)):
        quita(); estudio(); camara(pos, objetivo, orto=orto); dispara(os.path.join(RENDER, f'ico-{nombre}.png'), 512, 512)

    BL = lambda: material('Blanco', '#F5F3FF', rugo=0.35, emite=('#FFFFFF', 0.15))
    OS = lambda: material('Oscuro', '#150E28', rugo=0.7)

    # vídeo: una pantalla con el botón de reproducir
    r = base(); m = material('Video', '#8B5CF6', metal=0.15, rugo=0.28, coat=0.7)
    b = caja('Marco', 5.2, 3.7, 0.55, 0.55, 0.14, m, padre=r)
    caja('Pantalla', 4.7, 3.2, 0.07, 0.35, 0, OS(), padre=b, pos=(0, -0.27, 0))
    cilindro('Disco', 0.95, 0.16, BL(), padre=b, pos=(0, -0.36, 0.2), segs=40)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=3, radius1=0.5, radius2=0.5, depth=0.14)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, 'Y'))
    objeto('Play', bm, m, suave=False, padre=b, pos=(0.1, -0.5, 0.2))
    caja('Barra', 4.0, 0.16, 0.06, 0.07, 0, material('Gris', '#4B3F78', rugo=0.5), padre=b, pos=(0, -0.32, -1.2))
    caja('Avance', 1.7, 0.16, 0.08, 0.07, 0, material('Verde', '#25D366', rugo=0.3, emite=('#25D366', 1.0)), padre=b, pos=(-1.15, -0.33, -1.2))
    foto('video')

    # tarjeta bancaria
    r = base(); m = material('Tarjeta', '#FB923C', metal=0.2, rugo=0.28, coat=0.7)
    b = caja('Tarjeta', 5.2, 3.3, 0.22, 0.45, 0.06, m, padre=r); b.rotation_euler = (math.radians(-8), math.radians(-10), 0)
    caja('Banda', 5.2, 0.6, 0.24, 0.02, 0, OS(), padre=b, pos=(0, 0, 0.75))
    caja('Chip', 0.95, 0.7, 0.08, 0.16, 0, material('Chip', '#FDE68A', metal=0.9, rugo=0.25), padre=b, pos=(-1.55, -0.13, -0.25))
    for k in range(4): caja(f'N{k}', 0.8, 0.2, 0.06, 0.08, 0, BL(), padre=b, pos=(-1.6 + k * 1.05, -0.13, -1.05))
    foto('tarjeta')

    # candado
    r = base(); m = material('Candado', '#22C55E', metal=0.5, rugo=0.28, coat=0.6)
    b = caja('Cuerpo', 3.6, 3.0, 1.3, 0.6, 0.2, m, padre=r, pos=(0, 0, -0.9))
    arco('Arco', 1.15, 0.3, material('Acero', '#E7E3F5', metal=1.0, rugo=0.18), padre=r, pos=(0, 0, 0.55))
    for x in (-1.15, 1.15): cilindro('Pata', 0.3, 0.6, material('Acero2', '#E7E3F5', metal=1.0, rugo=0.18), eje='Z', padre=r, pos=(x, 0, 0.4), segs=14)
    cilindro('Ojo', 0.36, 0.1, OS(), padre=b, pos=(0, -0.68, 0.2), segs=24)
    caja('Ranura', 0.24, 0.8, 0.1, 0.1, 0, OS(), padre=b, pos=(0, -0.68, -0.3))
    foto('candado', objetivo=(0, 0, 0.1), orto=6.6)

    # documento con visto bueno (RGPD)
    r = base(); m = material('Azul', '#60A5FA', metal=0.1, rugo=0.3, coat=0.6)
    b = caja('Hoja', 3.6, 4.8, 0.3, 0.4, 0.08, BL(), padre=r); b.rotation_euler = (0, math.radians(-6), 0)
    caja('Cabecera', 2.6, 0.42, 0.06, 0.12, 0, m, padre=b, pos=(-0.2, -0.17, 1.6))
    for k, an in enumerate((2.8, 2.8, 2.0, 2.4)): caja(f'L{k}', an, 0.2, 0.05, 0.08, 0, material('Texto', '#A79BC9', rugo=0.5), padre=b, pos=(-0.4 + (an - 2.8) / 2 + 0.3, -0.17, 0.85 - k * 0.55))
    cilindro('Sello', 0.95, 0.3, material('Sello', '#22C55E', metal=0.3, rugo=0.3, coat=0.6), padre=b, pos=(1.1, -0.3, -1.55), segs=40)
    t1 = caja('V1', 0.5, 0.17, 0.08, 0.06, 0, BL(), padre=b, pos=(0.86, -0.48, -1.62)); t1.rotation_euler = (0, math.radians(45), 0)
    t2 = caja('V2', 0.9, 0.17, 0.08, 0.06, 0, BL(), padre=b, pos=(1.26, -0.48, -1.5)); t2.rotation_euler = (0, math.radians(-50), 0)
    foto('documento')

    # copias: tres discos apilados
    r = base()
    for k, col in enumerate(('#14B8A6', '#2DD4BF', '#5EEAD4')):
        d = cilindro(f'Disco{k}', 2.1, 1.0, material(f'D{k}', col, metal=0.35, rugo=0.28, coat=0.6), eje='Z', padre=r, pos=(0, 0, -1.4 + k * 1.3), segs=48)
        esfera(f'Luz{k}', 0.16, material(f'Luz{k}', '#F5F3FF', emite=('#FFFFFF', 2.0)), padre=d, pos=(-1.2, -1.75, 0), segs=12)
        caja(f'Ranura{k}', 1.2, 0.14, 0.1, 0.06, 0, OS(), padre=d, pos=(0.5, -2.05, 0))
    foto('copias', pos=(4.2, -14, 5.2), orto=6.6)

    # calendario
    r = base(); m = material('Rojo', '#A78BFA', metal=0.15, rugo=0.28, coat=0.7)
    b = caja('Hoja', 4.6, 4.4, 0.5, 0.55, 0.12, BL(), padre=r, pos=(0, 0, -0.2))
    caja('Cabeza', 4.6, 1.25, 0.56, 0.3, 0.1, m, padre=b, pos=(0, 0, 1.6))
    for x in (-1.2, 1.2): cilindro('Anilla', 0.16, 1.0, OS(), eje='Z', padre=b, pos=(x, -0.2, 2.2), segs=14)
    for f in range(3):
        for c in range(4):
            hoy = (f, c) == (1, 2)
            caja(f'D{f}{c}', 0.62, 0.62, 0.1 if hoy else 0.06, 0.16, 0, material('Hoy', '#25D366', rugo=0.3, emite=('#25D366', 0.8)) if hoy else material('Dia', '#CFC6EA', rugo=0.5), padre=b, pos=(-1.35 + c * 0.9, -0.28, 0.45 - f * 0.9))
    foto('calendario')


def mascota():
    """El robot en foto: saludando (banda de cierre) y de frente, quieto (para asomarse sobre las tarjetas)."""
    robot(exportar=False); quita(); estudio(); camara((6, -30, 5), (0.9, 0, 2.2), orto=12.5)
    dispara(os.path.join(RENDER, 'robot.png'), 900, 900, cuadro=44)
    quita(('CAMERA',)); camara((0, -30, 4.5), (0, 0, 3.2), orto=7.6)
    dispara(os.path.join(RENDER, 'robot-asoma.png'), 600, 600, cuadro=0)


# ---------------------------------------------------------------- fondo abstracto de las portadas
def fondo():
    e = nueva_escena(1); random.seed(7)
    mats = [material('V1', '#7C4DFF', metal=0.85, rugo=0.22), material('V2', '#3B1D8F', metal=0.6, rugo=0.3, coat=0.6),
            material('V3', '#1A1033', metal=0.2, rugo=0.18, coat=1.0), material('Luz', '#C4B5FD', emite=('#9D4DFF', 6)),
            material('Verde', '#25D366', emite=('#25D366', 5))]
    raiz = vacio('Fondo')
    def toro(nombre, R, r, mat, pos, rot):
        bm = bmesh.new(); n, m = 72, 20
        filas = [[bm.verts.new((math.cos(TAU * i / n) * (R + math.cos(TAU * j / m) * r), math.sin(TAU * i / n) * (R + math.cos(TAU * j / m) * r), math.sin(TAU * j / m) * r)) for j in range(m)] for i in range(n)]
        for i in range(n):
            for j in range(m): bm.faces.new((filas[i][j], filas[i][(j + 1) % m], filas[(i + 1) % n][(j + 1) % m], filas[(i + 1) % n][j]))
        o = objeto(nombre, bm, mat, padre=raiz, pos=pos); o.rotation_euler = rot; return o
    toro('Aro1', 9, 0.9, mats[0], (11, 14, 2), (1.1, 0.3, 0.4))
    toro('Aro2', 5, 0.55, mats[1], (-15, 8, -5), (0.5, 0.9, 0))
    toro('Aro3', 13, 0.25, mats[3], (9, 18, 1), (1.25, 0.2, 0.5))
    toro('Aro4', 3.2, 0.2, mats[4], (-11, 4, 6), (0.9, -0.5, 0.3))
    for k in range(16):
        r_ = random.uniform(0.5, 2.6); p = (random.uniform(-26, 26), random.uniform(2, 40), random.uniform(-12, 12))
        esfera(f'E{k}', r_, random.choice(mats[:3]), padre=raiz, pos=p, segs=40)
    for k in range(10):
        s = random.uniform(0.8, 2.2); p = (random.uniform(-24, 24), random.uniform(0, 30), random.uniform(-11, 11))
        c = caja(f'C{k}', s * 1.6, s, s * 0.5, s * 0.3, s * 0.08, random.choice(mats[:3]), padre=raiz, pos=p)
        c.rotation_euler = (random.uniform(-0.6, 0.6), random.uniform(-0.6, 0.6), random.uniform(-0.6, 0.6))
    quita(); estudio(fondo=(0.004, 0.003, 0.012), fuerza=0.9)
    cam = camara((0, -34, 0), (0, 10, 0), lente=42)
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 50; cam.data.dof.aperture_fstop = 0.9
    dispara(os.path.join(RENDER, 'fondo.png'), 1920, 1080)


# ---------------------------------------------------------------- telón de fondo en tres capas (lejos, media, cerca)
def capas():
    """Tres fotos transparentes con piezas flotando a distinta distancia. La web las mueve a distinta velocidad
    (ratón y scroll) y da sensación de fondo con profundidad. El desenfoque se da después con ffmpeg (ver README)."""
    random.seed(11)
    COL = {'violeta': '#7C4DFF', 'lila': '#A78BFA', 'verde': '#25D366', 'azul': '#60A5FA', 'naranja': '#FB923C', 'rosa': '#F472B6', 'noche': '#2A1766'}

    def mat(c, brillo=0.0):
        return material('M' + c + str(brillo), COL[c], metal=0.25, rugo=0.24, coat=0.8, emite=(COL[c], brillo) if brillo else None)

    def toro(nombre, R, r, m, pos, rot, padre):
        bm = bmesh.new(); n, k = 64, 18
        f = [[bm.verts.new((math.cos(TAU * i / n) * (R + math.cos(TAU * j / k) * r), math.sin(TAU * i / n) * (R + math.cos(TAU * j / k) * r), math.sin(TAU * j / k) * r)) for j in range(k)] for i in range(n)]
        for i in range(n):
            for j in range(k): bm.faces.new((f[i][j], f[i][(j + 1) % k], f[(i + 1) % n][(j + 1) % k], f[(i + 1) % n][j]))
        o = objeto(nombre, bm, m, padre=padre, pos=pos); o.rotation_euler = rot; return o

    def bocadillo(nombre, t, m, pos, rot, padre):
        b = caja(nombre, 2.3 * t, 1.7 * t, 0.7 * t, 0.7 * t, 0.18 * t, m, padre=padre, pos=pos, segs=12)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.38 * t, radius2=0.0, depth=0.8 * t)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(150), 3, 'Y'))
        objeto(nombre + 'Cola', bm, m, padre=b, pos=(-0.7 * t, 0, -0.95 * t))
        for x in (-0.55, 0, 0.55): esfera(nombre + 'P', 0.15 * t, material('BlancoCapa', '#F5F3FF', rugo=0.4, emite=('#FFFFFF', 0.3)), padre=b, pos=(x * t, -0.38 * t, 0), segs=12)
        b.rotation_euler = rot; return b

    def pieza(k, forma, t, m, pos, padre):
        rot = tuple(random.uniform(-0.7, 0.7) for _ in range(3))
        if forma == 'esfera': return esfera(f'E{k}', t * 0.7, m, padre=padre, pos=pos, segs=36)
        if forma == 'toro': return toro(f'T{k}', t * 0.8, t * 0.27, m, pos, (rot[0] + 1.2, rot[1], rot[2]), padre)
        if forma == 'bocadillo': return bocadillo(f'B{k}', t * 0.75, m, pos, (rot[0] * 0.4, rot[1] * 0.5, rot[2] * 0.5), padre)
        if forma == 'moneda':
            o = cilindro(f'M{k}', t * 0.75, t * 0.24, m, padre=padre, pos=pos, segs=40); o.rotation_euler = rot; return o
        o = caja(f'C{k}', t * 1.3, t * 1.3, t * 0.55, t * 0.36, t * 0.1, m, padre=padre, pos=pos); o.rotation_euler = rot; return o

    def foto(nombre, ancho, alto):
        quita(); estudio(fuerza=1.0); camara((0, -34, 0), (0, 10, 0), lente=42)
        dispara(os.path.join(RENDER, f'capa-{nombre}.png'), ancho, alto)

    def reparte(n, dist, margen_centro):
        """Posiciones (x, z) dentro del cuadro a esa distancia, sin amontonarse y dejando más libre el centro."""
        ancho = dist * 36 / 42 * 0.5; alto = ancho * 9 / 16; pts = []
        for _ in range(4000):
            if len(pts) == n: break
            x, z = random.uniform(-ancho, ancho) * 0.98, random.uniform(-alto, alto) * 0.96
            if abs(x) < ancho * margen_centro and abs(z) < alto * margen_centro * 1.1: continue
            if all(math.hypot(x - a, z - b) > ancho * 0.24 for a, b in pts): pts.append((x, z))
        return pts

    # SUELTAS=1: en vez de las capas, las piezas de una en una (render/pieza-N.png) para la tira render/piezas.webp,
    # que js/comun.js dibuja flotando en el lienzo del fondo (suben, giran y esquivan el cursor)
    if os.environ.get('SUELTAS'):
        for k, (f, c) in enumerate([('bocadillo', 'verde'), ('bocadillo', 'lila'), ('toro', 'violeta'), ('esfera', 'violeta'), ('caja', 'azul'), ('moneda', 'naranja'), ('toro', 'verde'), ('esfera', 'rosa')]):
            nueva_escena(1); raiz = vacio('Suelta')
            o = pieza(k, f, 1.0, mat(c), (0, 0, 0), raiz)
            if f == 'bocadillo': o.rotation_euler = (0, 0, 0.25)
            quita(); estudio(); camara((3, -14, 2.4), (0, 0, -0.1 if f == 'bocadillo' else 0), orto=3.3)
            dispara(os.path.join(RENDER, f'pieza-{k}.png'), 200, 200)
        return

    # lejos: aros grandes y esferas oscuras
    nueva_escena(1); raiz = vacio('Lejos'); d = 96
    toro('A1', 13, 0.8, mat('violeta', 0.3), (20, d - 34, 4), (1.15, 0.3, 0.4), raiz)
    toro('A2', 8, 0.5, mat('noche'), (-27, d - 34, -8), (0.6, 0.9, 0), raiz)
    toro('A3', 19, 0.22, mat('lila', 2.5), (15, d - 30, 2), (1.3, 0.2, 0.5), raiz)
    toro('A4', 5, 0.2, mat('verde', 2.5), (-21, d - 34, 10), (0.9, -0.5, 0.3), raiz)
    for k, (x, z) in enumerate(reparte(9, d, 0.0)): esfera(f'L{k}', random.uniform(1.2, 3.6), mat(random.choice(['noche', 'violeta', 'noche'])), padre=raiz, pos=(x, d - 34 + random.uniform(-6, 6), z), segs=40)
    foto('lejos', 1600, 900)

    # media: piezas de la marca, nítidas casi del todo
    nueva_escena(1); raiz = vacio('Media'); d = 52
    formas = ['bocadillo', 'esfera', 'toro', 'caja', 'moneda', 'bocadillo', 'esfera', 'toro', 'caja', 'esfera', 'bocadillo', 'toro', 'moneda', 'esfera']
    colores = ['verde', 'violeta', 'lila', 'azul', 'naranja', 'lila', 'rosa', 'verde', 'violeta', 'azul', 'violeta', 'naranja', 'rosa', 'lila']
    for k, (x, z) in enumerate(reparte(len(formas), d, 0.42)):
        pieza(k, formas[k], random.uniform(0.75, 1.35), mat(colores[k]), (x, d - 34 + random.uniform(-4, 4), z), raiz)
    foto('media', 1920, 1080)

    # cerca: pocas piezas grandes en los bordes (se desenfocan mucho)
    nueva_escena(1); raiz = vacio('Cerca'); d = 20
    for k, (x, z, f, c, t) in enumerate([(-7.6, 3.6, 'esfera', 'violeta', 2.0), (7.9, -3.9, 'toro', 'verde', 1.9), (-7.2, -4.3, 'bocadillo', 'lila', 2.0), (7.4, 4.2, 'caja', 'azul', 1.6)]):
        pieza(k, f, t, mat(c), (x, d - 34, z), raiz)
    foto('cerca', 1280, 720)


if __name__ == '__main__':
    for pieza in os.environ.get('PIEZAS', 'robot,mensaje,iconos,iconos2,fondo').split(','): globals()[pieza]()
