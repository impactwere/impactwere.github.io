# El acabado de la calle: materiales con vida (rincones más oscuros, brillo desigual, veta, revoco, cepillado) y las piezas que se miran de cerca.
# Lo carga calle.py (exec) después de piezas.py y tiendas.py, y sustituye a lo del mismo nombre. No mueve nada de sitio: los rectángulos donde la web pone
# texto y las tiras que se mueven encajan igual.


# ---------------------------------------------------------------- materiales
def _nodo(nt, tipo, **v):
    n = nt.nodes.new('ShaderNode' + tipo)
    for k, x in v.items():
        n.inputs[k.replace('_', ' ')].default_value = x
    return n


def _rampa(nt, valor, a0, a1, b0, b1, suave=False):
    r = nt.nodes.new('ShaderNodeMapRange')
    if suave:
        r.interpolation_type = 'SMOOTHSTEP'
    for n, x in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a0, a1, b0, b1)):
        r.inputs[n].default_value = x
    nt.links.new(valor, r.inputs['Value'])
    return r.outputs[0]


def _ruido(nt, vector, esc_, detalle=4, estira=None, rug=.55):
    if estira:
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = estira
        nt.links.new(vector, mp.inputs[0])
        vector = mp.outputs[0]
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = esc_, detalle, rug
    nt.links.new(vector, n.inputs['Vector'])
    return n.outputs[0]


def _por(nt, color, factor):
    """color × factor (un número por punto)"""
    v = nt.nodes.new('ShaderNodeVectorMath')
    v.operation = 'SCALE'
    nt.links.new(color, v.inputs[0])
    nt.links.new(factor, v.inputs['Scale'])
    return v.outputs[0]


def _rincon(nt, dist, fuerza):
    """1 a campo abierto y 1 - fuerza en los rincones y donde dos piezas se tocan: la suciedad y la sombra que asientan las cosas"""
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 4
    ao.inputs['Distance'].default_value = dist
    return _rampa(nt, ao.outputs['AO'], .15, .85, 1 - fuerza, 1)


def _principal(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


RINCON = {'camara': (.16, .5), 'puesto': (.14, .3), 'sastre': (.14, .32)}.get(CLASE, (.2, .42))


def mat(nombre, color='#ffffff', rug=.85, metal=0, grano=.25, luz=0, luzcolor=None, esc_grano=9, varia=.06):
    """el material de casi todo. Según cómo sea (mate, pintado, metal) lleva grano, brillo desigual y los rincones más oscuros"""
    COLOR.setdefault(nombre, color)
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt, b = m.node_tree, _principal(m)
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    MATS[nombre] = m
    if luz:
        b.inputs['Emission Color'].default_value = lin(luzcolor or color)
        b.inputs['Emission Strength'].default_value = luz
        if luz > .6:            # lo que alumbra no necesita más
            return m
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    base = nt.nodes.new('ShaderNodeRGB')
    base.outputs[0].default_value = lin(color)
    sal = base.outputs[0]
    if grano:       # el color no es plano: manchas suaves, como pintado a mano, y una segunda más menuda
        a = _rampa(nt, _ruido(nt, P, .9, 4), .3, .7, 1 - varia, 1 + varia)
        c = _rampa(nt, _ruido(nt, P, 5.5, 5), .32, .68, 1 - varia * .55, 1 + varia * .55)
        sal = _por(nt, _por(nt, sal, a), c)
    sal = _por(nt, sal, _rincon(nt, RINCON[0], RINCON[1] * (.6 if metal > .5 else 1)))
    nt.links.new(sal, b.inputs['Base Color'])
    # el brillo cambia de un sitio a otro: es lo que quita el aire de plástico
    q = .1 if metal > .5 or rug < .4 else .07
    nt.links.new(_rampa(nt, _ruido(nt, P, 3.2 if metal < .5 else 6, 6, rug=.62), .3, .7, max(.04, rug - q), min(1, rug + q)), b.inputs['Roughness'])
    if grano:
        n1 = nt.nodes.new('ShaderNodeTexNoise')
        n1.inputs['Scale'].default_value = esc_grano
        n1.inputs['Detail'].default_value = 9
        n1.inputs['Roughness'].default_value = .6
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = min(1, grano * 1.25)
        bp.inputs['Distance'].default_value = .03
        nt.links.new(P, n1.inputs['Vector'])
        nt.links.new(n1.outputs[0], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    elif metal < .5 and rug < .45:      # esmalte: una capa de barniz encima
        b.inputs['Coat Weight'].default_value = .35
        b.inputs['Coat Roughness'].default_value = .12
    return m


def revoca(m):
    """una fachada pintada: marcas de llana, chorretones de lluvia, zócalo manchado y alguna grieta fina. Una vez por color"""
    if m is None or m.get('revoco') or m.name.startswith('ladrillo') or m.name in ('vecino_f', 'fach_e'):
        return m
    m['revoco'] = 1
    nt, b = m.node_tree, _principal(m)
    if not b.inputs['Base Color'].links:
        return m
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(P, sp.inputs[0])
    M = _cuentas(nt)
    color = b.inputs['Base Color'].links[0].from_socket
    # más sucia abajo (salpica la lluvia), con el borde irregular
    bajo = _rampa(nt, M('+', sp.outputs['Z'], M('*', _ruido(nt, P, 2.4, 5), 1.1)), .55, 1.75, .74, 1, True)
    # chorretones: ruido muy estirado de arriba abajo, solo donde pasa de un punto
    chorro = _rampa(nt, _ruido(nt, P, 1, 5, (5.5, 5.5, .28), .6), .54, .74, 1, .84, True)
    # aguas grandes: una fachada nunca tiene un solo tono
    aguas = _rampa(nt, _ruido(nt, P, .42, 5), .3, .7, .92, 1.06)
    nt.links.new(_por(nt, _por(nt, _por(nt, color, bajo), chorro), aguas), b.inputs['Base Color'])
    # la llana deja aguas anchas en el relieve, encima del grano fino
    fino = next(n for n in nt.nodes if n.type == 'BUMP')
    llana = nt.nodes.new('ShaderNodeBump')
    llana.inputs['Strength'].default_value, llana.inputs['Distance'].default_value = .55, .05
    nt.links.new(_ruido(nt, P, 2.6, 6, (1, 1, 1.9), .5), llana.inputs['Height'])
    nt.links.new(fino.outputs[0], llana.inputs['Normal'])
    nt.links.new(llana.outputs[0], b.inputs['Normal'])
    return m


def ladrillo(nombre, c1, c2, junta):
    """aparejo de soga: cada ladrillo con su tono y su grano, la llaga hundida y con polvo"""
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt, b = m.node_tree, _principal(m)
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0)
    nt.links.new(P, mp.inputs[0])
    def aparejo(a, c, d):
        br = _nodo(nt, 'TexBrick', Scale=1, Brick_Width=.42, Row_Height=.14, Mortar_Size=.014, Mortar_Smooth=.25, Bias=0)
        br.inputs['Color1'].default_value, br.inputs['Color2'].default_value, br.inputs['Mortar'].default_value = lin(a), lin(c), lin(d)
        nt.links.new(mp.outputs[0], br.inputs['Vector'])
        return br
    br = aparejo(c1, c2, junta)
    # unos cuantos, más tostados: otro sorteo del mismo aparejo
    tueste = _rampa(nt, _ruido(nt, P, 1.7, 2), .4, .68, 1.1, .7)
    mota = _rampa(nt, _ruido(nt, P, 26, 6), .3, .7, .86, 1.12)
    aguas = _rampa(nt, _ruido(nt, P, .4, 4), .3, .7, .88, 1.06)
    nt.links.new(_por(nt, _por(nt, _por(nt, _por(nt, br.outputs['Color'], tueste), mota), aguas), _rincon(nt, .2, .42)), b.inputs['Base Color'])
    M = _cuentas(nt)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .85, .02
    nt.links.new(M('-', M('*', _ruido(nt, P, 34, 5), .22), br.outputs['Fac']), bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    nt.links.new(_rampa(nt, _ruido(nt, P, 9, 5), .3, .7, .74, .95), b.inputs['Roughness'])
    MATS[nombre] = m
    return m


def veta(m, eje_):
    """la misma madera con la veta a lo largo de la pieza"""
    n = f'{m.name}~{eje_}'
    if n in MATS:
        return MATS[n]
    q = m.copy()
    q.name = n
    MATS[n] = q
    COLOR.setdefault(n, COLOR.get(m.name, '#9A6238'))
    nt, b = q.node_tree, _principal(q)
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    largo, traves = .9, 17
    e = [traves] * 3
    e['xyz'.index(eje_)] = largo
    fibra = _ruido(nt, P, 1, 5, tuple(e), .6)
    poro = _ruido(nt, P, 1, 3, tuple(v * 4.2 for v in e), .5)
    color = b.inputs['Base Color'].links[0].from_socket
    nt.links.new(_por(nt, _por(nt, color, _rampa(nt, fibra, .32, .7, .66, 1.16)), _rampa(nt, poro, .42, .62, .88, 1.05)), b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .35, .008
    nt.links.new(fibra, bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return q


_caja0 = caja


def caja(tam, loc, m, bisel=.02, nombre='caja', rot=None):
    if m is not None and m.name in ('madera', 'madera_v'):
        m = veta(m, 'xyz'[max(range(3), key=lambda i: tam[i])])
    return _caja0(tam, loc, m, bisel, nombre, rot)


_muro0, _cuerpo0 = muro, cuerpo


def muro(w, h, huecos, loc, m, grueso=.3, nombre='muro'):
    return _muro0(w, h, huecos, loc, revoca(m), grueso, nombre)


def cuerpo(bx, y, w, h, prof, m):
    return _cuerpo0(bx, y, w, h, prof, revoca(m))


def cepillado(nombre, color, rug=.3, giro=False, fuerza=.12, aniso=.6):
    """metal trabajado: rayitas finas a lo largo o, con giro, en círculos alrededor del centro de la pieza (el eje Z de un torno)"""
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    MATS[nombre] = m
    COLOR[nombre] = color
    nt, b = m.node_tree, _principal(m)
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    b.inputs['Metallic'].default_value = 1
    M = _cuentas(nt)
    if giro:
        sp = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(P, sp.inputs[0])
        radio = nt.nodes.new('ShaderNodeMath')
        radio.operation = 'SQRT'
        nt.links.new(M('+', M('*', sp.outputs[0], sp.outputs[0]), M('*', sp.outputs[1], sp.outputs[1])), radio.inputs[0])
        v = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(radio.outputs[0], v.inputs[0])
        nt.links.new(M('*', sp.outputs[2], .5), v.inputs[1])
        raya = _ruido(nt, v.outputs[0], 95, 4, rug=.7)
        t = nt.nodes.new('ShaderNodeTangent')
        t.direction_type, t.axis = 'RADIAL', 'Z'
        nt.links.new(t.outputs[0], b.inputs['Tangent'])
        b.inputs['Anisotropic'].default_value = aniso
    else:
        raya = _ruido(nt, P, 1, 4, (6, 6, 120), .7)
    base = nt.nodes.new('ShaderNodeRGB')
    base.outputs[0].default_value = lin(color)
    nt.links.new(_por(nt, _por(nt, base.outputs[0], _rampa(nt, raya, .3, .7, .84, 1.1)), _rincon(nt, .1, .45)), b.inputs['Base Color'])
    nt.links.new(M('+', _rampa(nt, raya, .3, .7, max(.05, rug - .09), rug + .09), _rampa(nt, _ruido(nt, P, 4, 6), .35, .7, 0, .1)), b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = fuerza, .004
    nt.links.new(raya, bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m


ACERO = lambda: cepillado('acero_g', '#A9AEBB', .3, True)
ACERO2 = lambda: cepillado('acero_o', '#6A6F80', .36, True)
ACERO3 = lambda: cepillado('acero_n', '#343846', .42, True)
LATON = lambda: cepillado('laton_g', '#D2A44C', .24, True)
PULIDO = lambda: mat('pulido', '#DDE0E8', rug=.1, metal=1, grano=0)


# ---------------------------------------------------------------- telas, piel y pelo
def _teje(m, k=1.0, luz=.05, rincon=.5):
    """a una tela ya hecha: la trama, los pliegues largos y la sombra de los rincones (debajo del brazo, entre las piernas, en el cuello)"""
    nt, b = m.node_tree, _principal(m)
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    c = b.inputs['Base Color']
    if c.links:
        color = c.links[0].from_socket
    else:
        r = nt.nodes.new('ShaderNodeRGB')
        r.outputs[0].default_value = c.default_value
        color = r.outputs[0]
    pliegue = _ruido(nt, P, 5.5 / k, 3, (1.5, 1.5, .7), .5)
    sal = _por(nt, _por(nt, color, _rampa(nt, pliegue, .3, .7, .84, 1.1)), _rincon(nt, .11 * k, rincon))
    nt.links.new(sal, c)
    if NOCHE:
        nt.links.new(sal, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = luz
    b.inputs['Sheen Weight'].default_value = .3
    b.inputs['Sheen Roughness'].default_value = .4
    # trama: dos ondas muy finas cruzadas, encima de los pliegues
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(P, sp.inputs[0])
    M = _cuentas(nt)
    f = 260 / k
    trama = M('*', M('sen', M('*', M('+', sp.outputs[0], sp.outputs[1]), f)), M('sen', M('*', sp.outputs[2], f)))
    b1, b2 = nt.nodes.new('ShaderNodeBump'), nt.nodes.new('ShaderNodeBump')
    b1.inputs['Strength'].default_value, b1.inputs['Distance'].default_value = .6, .03 * k
    b2.inputs['Strength'].default_value, b2.inputs['Distance'].default_value = .12, .002 * k
    nt.links.new(pliegue, b1.inputs['Height']); nt.links.new(trama, b2.inputs['Height'])
    if b.inputs['Normal'].links:
        nt.links.new(b.inputs['Normal'].links[0].from_socket, b1.inputs['Normal'])
    nt.links.new(b1.outputs[0], b2.inputs['Normal']); nt.links.new(b2.outputs[0], b.inputs['Normal'])
    m['tejida'] = 1
    return m


_prenda0 = prenda


def tela(color, rug=.82):
    n = 'tela' + color
    if n in MATS:
        return MATS[n]
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    MATS[n] = m
    b = _principal(m)
    b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value = lin(color), rug
    return _teje(m)


def prenda(color, corte, otro, k):
    m = _prenda0(color, corte, otro, k)
    return m if m.get('tejida') else _teje(m, k)


def piel_de(color):
    """piel de muñeco bien acabada: deja pasar algo de luz, sonroja en los rincones y brilla un poco"""
    n = 'carne' + color
    if n in MATS:
        return MATS[n]
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    MATS[n] = m
    nt, b = m.node_tree, _principal(m)
    b.inputs['Roughness'].default_value = .46
    b.inputs['Subsurface Weight'].default_value = .22
    b.inputs['Subsurface Radius'].default_value = (1, .36, .2)
    b.inputs['Subsurface Scale'].default_value = .03
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 4
    ao.inputs['Distance'].default_value = .07
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    q = [i for i in mx.inputs if i.type == 'RGBA']
    q[0].default_value, q[1].default_value = lin(mezcla(tono(color, .74), '#A8483A', .22)), lin(color)
    nt.links.new(_rampa(nt, ao.outputs['AO'], .25, .9, 0, 1), mx.inputs[0])
    sal = next(o for o in mx.outputs if o.type == 'RGBA')
    nt.links.new(sal, b.inputs['Base Color'])
    if NOCHE:           # de noche las caras no se hunden: un poco de luz propia, del mismo color
        nt.links.new(sal, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = .12
    return m


def mechon(color):
    """pelo con mechones y hebras: relieve en dos tamaños, raíces oscuras y un reflejo que corre a lo largo"""
    n = 'mechon' + color
    if n in MATS:
        return MATS[n]
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    MATS[n] = m
    nt, b = m.node_tree, _principal(m)
    P = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    grueso, fino = _ruido(nt, P, 1, 2, (26, 26, 4.5), .5), _ruido(nt, P, 1, 4, (110, 110, 9), .6)
    base = nt.nodes.new('ShaderNodeRGB')
    base.outputs[0].default_value = lin(color)
    sal = _por(nt, _por(nt, base.outputs[0], _rampa(nt, grueso, .3, .7, .62, 1.3)), _rampa(nt, fino, .3, .7, .8, 1.18))
    nt.links.new(_por(nt, sal, _rincon(nt, .06, .45)), b.inputs['Base Color'])
    nt.links.new(_rampa(nt, fino, .3, .7, .36, .6), b.inputs['Roughness'])
    b.inputs['Anisotropic'].default_value = .5
    b1, b2 = nt.nodes.new('ShaderNodeBump'), nt.nodes.new('ShaderNodeBump')
    b1.inputs['Strength'].default_value, b1.inputs['Distance'].default_value = .75, .016
    b2.inputs['Strength'].default_value, b2.inputs['Distance'].default_value = .4, .004
    nt.links.new(grueso, b1.inputs['Height']); nt.links.new(fino, b2.inputs['Height'])
    nt.links.new(b1.outputs[0], b2.inputs['Normal']); nt.links.new(b2.outputs[0], b.inputs['Normal'])
    return m


def sonrisa(en, W, k, piel):
    """boca abierta: los dientes arriba, la lengua abajo y el labio alrededor. en(a, c, fuera) es un punto de la cara"""
    n, vs, fs, mi = 12, [], [], []
    for i in range(n + 1):
        u = i / n
        a, s_ = -.036 + .072 * u, math.sin(math.pi * u)
        for v in (0, .34, .72, 1):
            vs.append(W(en(a * (1 - .12 * v), -.066 - .005 * s_ - v * .036 * s_ ** .7, .0045)))
    for i in range(n):
        for j in range(3):
            fs.append((i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4))
            mi.append(j)
    me = bpy.data.meshes.new('boca')
    me.from_pydata(vs, [], fs)
    for c_, q in (('#FBF6EE', 'dientes'), ('#6E1F28', 'dentro_b'), ('#C9545A', 'lengua')):
        me.materials.append(mat(q, c_, rug=.35, grano=0))
    me.polygons.foreach_set('material_index', mi)
    pon(me, 'boca', (0, 0, 0), None, liso=True)
    borde_ = [vs[i * 4] for i in range(n + 1)] + [vs[i * 4 + 3] for i in range(n - 1, 0, -1)]
    curva(borde_, .0036 * k, mat('labio' + piel, mezcla(piel, '#9A3B35', .62), rug=.4, grano=0), cerrada=True)


# ---------------------------------------------------------------- lo que vendemos: móvil, monitor, bolsa y cajas
RAIZ_WEB = os.path.dirname(AQUI)


def pantalla(archivo, loc, w, h, desde=0, luz=.86, r=.0, rot=None):
    """una imagen encendida, de pie y mirando a la calle. Si es más alta que el hueco se ve desde arriba (desde: por dónde empieza, 0-1). loc = centro y base"""
    im = bpy.data.images.load(os.path.join(RAIZ_WEB, archivo), check_existing=True)
    n = f'pant{archivo}{desde}{luz}'
    if n not in MATS:
        m = bpy.data.materials.new(n)
        m.use_nodes = True
        nt, b = m.node_tree, _principal(m)
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image, t.interpolation = im, 'Cubic'
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        b.inputs['Roughness'].default_value = .16
        nt.links.new(t.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = luz
        MATS[n] = m
    W, H = im.size
    alto = min(1, (h / w) * W / H)
    if r:       # esquinas redondeadas
        esq = [(sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (a0 + i / 8) for i in range(9)]]
    else:
        esq = [(w / 2, h / 2), (-w / 2, h / 2), (-w / 2, -h / 2), (w / 2, -h / 2)]
    me = bpy.data.meshes.new('pantalla')
    me.from_pydata([(a, 0, c_ + h / 2) for a, c_ in esq], [], [tuple(range(len(esq)))])
    uv = me.uv_layers.new()
    for l, (a, c_) in zip(me.loops, [esq[l.vertex_index] for l in me.loops]):
        uv.data[l.index].uv = (a / w + .5, 1 - desde - alto * (.5 - c_ / h))
    return pon(me, 'pantalla', loc, MATS[n], rot=rot)


def _placa_redonda(w, h, g, r, loc, m, bisel, rot=None, seg=4):
    """losa de cantos redondos de pie: carcasas de móvil y de monitor. loc = centro y base"""
    esq = [(sx * (w / 2 - r) + r * math.cos(a), h / 2 + sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (a0 + i / 8) for i in range(9)]]
    o = prisma(esq, g, loc, m, eje='y', bisel=bisel, liso=False)
    if bisel:
        o.modifiers['b'].segments = seg
    if rot:
        o.rotation_euler = rot
    return o


class _pieza:
    """lo que se monta dentro se gira y se coloca de una vez"""
    def __init__(self, loc, rz=0, k=1.0):
        self.loc, self.rz, self.k = Vector(loc), rz, k

    def __enter__(self):
        self.antes = set(col.objects)

    def __exit__(self, *_):
        e = bpy.data.objects.new('pieza', None)
        nuevos = [o for o in col.objects if o not in self.antes and o.parent is None]
        col.objects.link(e)
        for o in nuevos:
            o.parent = e
        e.location, e.rotation_euler, e.scale = self.loc, (0, 0, self.rz), [self.k] * 3


def movil(loc, alto, archivo, color='#2A2140', rz=0, desde=0):
    """un teléfono de verdad: marco de metal, cristal, cámara, botones y la pantalla encendida"""
    with _pieza(loc, rz, alto):
        w, g = .492, .05
        marco = mat('marco_m' + color, color, rug=.26, metal=.75, grano=0)
        _placa_redonda(w, 1, g, .078, (0, 0, 0), marco, .012)
        _placa_redonda(w - .014, .986, .008, .072, (0, -g / 2 - .001, .007), mat('cristal_m', '#08060D', rug=.06, grano=0), .003)
        pantalla(archivo, (0, -g / 2 - .0066, .026), w - .05, .948, desde, r=.056)
        _placa_redonda(.12, .032, .003, .0158, (0, -g / 2 - .008, .925), mat('isla', '#050408', rug=.1, grano=0), 0)
        disco(.036, -g / 2 - .0102, .941, .008, mat('lente', '#1C2A4A', rug=.05, grano=0), .003, 20, .001)
        for z, h_, l in ((.7, .07, 1), (.76, .055, -1), (.68, .055, -1)):
            caja((.008, .022, h_), (l * w / 2, 0, z), marco, .003)


def monitor(loc, ancho, archivo, color='#D5D3DE', rz=0, pie=True, prop=.62, desde=0):
    """pantalla de mesa con su bisel, su cámara y su pie. loc = centro y base (del pie, si lo hay)"""
    with _pieza(loc, rz, ancho):
        z0 = .15 if pie else 0
        cu = mat('caja_mo' + color, color, rug=.3, metal=.55, grano=0)
        _placa_redonda(1, prop, .045, .03, (0, 0, z0), cu, .012)
        _placa_redonda(.982, prop - .018, .006, .024, (0, -.0235, z0 + .009), mat('cristal_m', '#08060D', rug=.06, grano=0), .002)
        pantalla(archivo, (0, -.0272, z0 + .028), .948, prop - .056, desde, r=.012)
        disco(0, -.0275, z0 + prop - .0185, .0042, mat('lente', '#1C2A4A', rug=.05, grano=0), .003, 16, .001)
        if pie:
            prisma([(-.085, 0), (.085, 0), (.07, .2), (-.07, .2)], .022, (0, .05, .0), cu, eje='y', bisel=.008)
            _caja0((.34, .2, .014), (0, .02, 0), cu, .006)


def bolsa(loc, alto, color, rz=0):
    """de papel grueso: fuelles, el borde vuelto, ojales, cordón trenzado y la etiqueta"""
    with _pieza(loc, rz, alto):
        w, d, h = .74, .3, .78
        pa = mat('papel' + color, color, rug=.72, grano=.2, esc_grano=30, varia=.05)
        me, V, C = bpy.data.meshes.new('bolsa'), [], []
        N = 14
        for i in range(N + 1):      # el frente comba un poco y los lados se meten: es papel, no una caja
            t = i / N
            f, a = .018 * math.sin(math.pi * t), w / 2 * (1 - .02 * t)
            fu = .055 * t ** 1.4
            V += [(-a, -d / 2 - f * .3, h * t), (-a * .33, -d / 2 - f, h * t), (a * .33, -d / 2 - f, h * t), (a, -d / 2 - f * .3, h * t), (a - fu, 0, h * t), (a, d / 2, h * t), (-a, d / 2, h * t), (-a + fu, 0, h * t)]
        for i in range(N):
            for j in range(8):
                p, q = i * 8 + j, i * 8 + (j + 1) % 8
                C.append((p, q, q + 8, p + 8))
        C.append(tuple(range(7, -1, -1)))
        me.from_pydata(V, [], C)
        o = pon(me, 'bolsa', (0, 0, 0), pa, .006, 2)
        s = o.modifiers.new('g', 'SOLIDIFY')
        s.thickness = .008
        borde_ = mat('papel' + tono(color, .86), tono(color, .86), rug=.72, grano=.2, esc_grano=30)
        _caja0((w * .985, .006, .085), (0, -d / 2 - .012, h - .085), borde_, .002)       # el doblez de arriba
        seda = mat('seda', '#F7F0E6', rug=.6, grano=.1)
        for i in range(7):          # el papel de seda que asoma
            x = -.27 + i * .09
            prisma([(-.075, 0), (.075, 0), (.045 * (-1) ** i, .1 + .035 * ((i * 5) % 3)), (-.03, .06)], .008, (x, -.03 + .05 * ((i * 3) % 3 - 1), h - .02), seda, eje='y', bisel=0).rotation_euler = (.2 * (-1) ** i, 0, 0)
        co = mat('cordon_b', '#2A2233', rug=.7, grano=0)
        for y in (-d / 2 - .02, d / 2):
            pts = [(-.15, y, h - .045), (-.15, y, h + .06), (-.09, y, h + .17), (0, y, h + .205), (.09, y, h + .17), (.15, y, h + .06), (.15, y, h - .045)]
            curva(pts, .0125, co)
        for l in (-1, 1):
            girada_ = aro(l * .15, -d / 2 - .018, h - .045, .021, .006, mat('laton', '#C9A24E', rug=.3, metal=.9, grano=0), 24)
            esfera(.018, (l * .15, -d / 2 - .03, h - .062), co, sub=2)
        _placa_redonda(.36, .22, .006, .03, (0, -d / 2 - .02, .26), mat('etiq_b', '#FFF8EC', rug=.5, grano=0), .002)
        for z, b in ((.4, .2), (.355, .26), (.32, .14)):
            _caja0((b, .004, .014 if z < .4 else .026), (0, -d / 2 - .0245, z), mat('tinta_c', '#2A2233', rug=.6, grano=0), 0)


def paquete(loc, w, d, h, rz=0, frente=True):
    """caja de cartón: ondas en el canto, tapas que se juntan, precinto y su etiqueta de envío"""
    with _pieza(loc, rz):
        ca = mat('carton', '#CF9F63', rug=.88, grano=.22, esc_grano=26, varia=.08)
        _caja0((w, d, h), (0, 0, 0), ca, .012)
        os_ = mat('carton_o', '#8F6636', rug=.9, grano=.1)
        _caja0((w + .001, .004, .006), (0, -d / 2, h - .012), os_, 0)
        for l in (-1, 1):
            _caja0((.004, .004, h * .96), (l * (w / 2 - .012), -d / 2 - .0005, .01), os_, 0)
        ci = mat('precinto', '#8A1FF0', rug=.22, grano=0)
        _caja0((.11, d + .008, .004), (0, 0, h - .001), ci, 0)
        _caja0((.11, .005, h * .32), (0, -d / 2 - .001, h * .68), ci, 0)
        if frente:
            _caja0((w * .4, .004, h * .4), (-w * .22, -d / 2 - .002, h * .12), mat('etiq_b', '#FFF8EC', rug=.5, grano=0), .002)
            q = Random(f'{w}{h}')
            ti, x = mat('tinta_c', '#2A2233', rug=.6, grano=0), -w * .38
            while x < -w * .07:         # el código de barras
                a = q.choice((.005, .008, .013))
                _caja0((a, .004, h * .16), (x, -d / 2 - .0045, h * .16), ti, 0)
                x += a + q.choice((.006, .01, .014))
            for i, b in enumerate((.28, .2)):
                _caja0((w * b, .004, .012), (-w * .22 - w * (.28 - b) / 2, -d / 2 - .0045, h * (.45 - i * .065)), ti, 0)
            for dx in (0, .1):         # «este lado hacia arriba»
                x = w * .24 + dx
                prisma([(-.035, .05), (0, .1), (.035, .05), (.012, .05), (.012, 0), (-.012, 0), (-.012, .05)], .004, (x, -d / 2 - .003, h * .14), os_, eje='y', bisel=0)


def flota(cual, alto, loc, rz=0):
    """las piezas de Servicios en pequeño, para los escaparates y los puestos de la calle"""
    x, y, z = loc
    if cual == 'Flota0':
        with _pieza(loc, rz, alto):
            bocadillo(0, 0, .26, 1.1, .74, '#2FC268', -1)
            for i in range(3):
                esfera(.066, (-.24 + i * .24, -.27, .63), mat('blancop', '#F5F3FF', rug=.4, grano=0, luz=.5, luzcolor='#FFFFFF'), sub=3)
    elif cual == 'Flota1':
        bolsa(loc, alto, '#E8772E', rz)
    elif cual == 'Flota2':
        monitor(loc, alto / .77, 'previa/peluqueria.webp', rz=rz)
    else:
        movil(loc, alto, '3d/pantallas/app.png', '#C8568E', rz)
