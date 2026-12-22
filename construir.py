"""Pone la cabeza, la cabecera y el pie comunes (carpeta partes/) en todas las páginas de la web.

Uso:  python construir.py
Cada página lleva unas marcas; lo que hay entre ellas se sustituye:
  <!-- comun:cabeza -->     ...  <!-- /comun:cabeza -->     (meta, iconos, letras, css/sitio.css, js/comun.js)
  <!-- comun:cabecera -->   ...  <!-- /comun:cabecera -->   (fondo, menú)
  <!-- comun:pie -->        ...  <!-- /comun:pie -->        (la calle del pie, que es el mapa de la web, y el pie)
  <!-- calle:seguridad -->  ...  <!-- /calle -->            (el tramo de calle con que empieza la página: cielo, edificio de día y de noche)
  <!-- calle:tiendas pelu,rest,este,dental,vet -->  ...     (lo mismo con una fila de tiendas; la del medio es la protagonista)
Para cambiar el menú o el pie se edita partes/*.html y se vuelve a ejecutar. Lo demás de cada página se edita en la propia página.
El enlace de la página actual queda marcado con aria-current="page" (atributo data-p = nombre de la página).
Una línea de partes/*.html con data-solo="plantillas" sale solo en esa página.
Ojo: lo que se escriba a mano entre las marcas se pierde al ejecutar; si había algún enlace o sección así, lo avisa («SE PIERDE»).
"""
import pathlib, re

AQUI = pathlib.Path(__file__).parent
PAGINAS = {'index.html': 'inicio', 'servicios.html': 'servicios', 'plantillas.html': 'plantillas',
           'seguridad.html': 'seguridad', 'calidad.html': 'calidad', 'mantenimiento.html': 'mantenimiento', 'contratar.html': 'contratar', 'nosotros.html': 'nosotros', '404.html': '404', 'legal.html': 'legal'}


DETALLES = (
    'diseno-web-guadalajara.html',
    'tienda-online.html',
    'asistente-whatsapp.html',
    'web-peluquerias.html',
    'web-clinicas.html',
    'web-gimnasios.html',
)
PAGINAS.update({archivo: 'detalle' for archivo in DETALLES})


import base64
import hashlib

# Política de seguridad (CSP) estricta: solo se ejecuta lo de esta web. Los guiones escritos dentro de la página van con su
# huella (sha256), que se calcula aquí cada vez: si alguien cambia uno a mano, hay que volver a ejecutar construir.py.
GUION = re.compile(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>', re.S)


def csp(html):
    huellas = []
    for attrs, cuerpo in GUION.findall(html):
        tipo = (re.search(r'type="([^"]+)"', attrs) or [None, ''])[1]
        if tipo in ('application/ld+json', 'application/json'):
            continue  # son datos: no se ejecutan
        huellas.append("'sha256-" + base64.b64encode(hashlib.sha256(cuerpo.encode('utf-8')).digest()).decode() + "'")
    guiones = ' '.join(["'self'", *dict.fromkeys(huellas)])
    return ("default-src 'self'; script-src " + guiones + "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
            "media-src 'self' blob:; font-src 'self'; connect-src 'self' blob: data:; frame-src 'self'; worker-src 'self' blob:; manifest-src 'self'; "
            "object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests")


# ---- la calle: cada página empieza en su edificio (renders de 3d/barrio.py, pasados a WebP por 3d/barrio-web.py)
SITIOS = {
    'servicios': 'Maqueta de una calle: un mercado con seis puestos, uno por servicio, y las casas de al lado',
    'mantenimiento': 'Maqueta de una calle: una relojería con un reloj grande en la fachada',
    'seguridad': 'Maqueta de una calle: un banco de piedra con columnas y la puerta de una cámara acorazada',
    'calidad': 'Maqueta de una calle: una sastrería con maniquíes en el escaparate',
    'contratar': 'Maqueta de una calle: un local en obras, con el andamio puesto y el rótulo a medio pintar',
    'nosotros': 'Maqueta de una calle: la oficina de ImpactWere, con una cabina de teléfono y un buzón en la acera',
    'solar': 'Maqueta de una calle: un solar vacío con una valla entre dos casas',
}
TIENDAS = {'gym': 'gimnasio', 'auto': 'autoescuela', 'rest': 'restaurante', 'pelu': 'peluqueria', 'este': 'estetica', 'fisio': 'fisioterapia', 'dental': 'dental', 'vet': 'veterinaria',
           'clin': 'clinica', 'acad': 'academia', 'opt': 'optica', 'taller': 'taller', 'escuela': 'escuela', 'suplementos': 'suplementos', 'moda': 'moda', 'perfumeria': 'perfumeria', 'alimentacion': 'alimentacion'}
NOMBRE = {'gym': 'Gimnasio', 'auto': 'Autoescuela', 'rest': 'Restaurante', 'pelu': 'Peluquería', 'este': 'Estética', 'fisio': 'Fisioterapia', 'dental': 'Clínica dental', 'vet': 'Veterinaria', 'clin': 'Clínica',
          'acad': 'Academia', 'opt': 'Óptica', 'taller': 'Taller', 'escuela': 'Escuela infantil', 'suplementos': 'Tienda de suplementos', 'moda': 'Tienda de moda', 'perfumeria': 'Perfumería', 'alimentacion': 'Tienda de alimentación'}
PRISA = (' loading="lazy"', '', ' fetchpriority="high"')
CIELO = '<div class="c-cielo" aria-hidden="true"><i></i><i></i><i></i></div>\n<span class="c-astro" aria-hidden="true"></span><span class="c-astro luna" aria-hidden="true"></span>'
VELO = '<span class="c-velo" aria-hidden="true"></span>'


def calle(que):
    nombre, _, cuales = que.partition(' ')
    if nombre == 'fila':       # los 17 locales de Plantillas; a los lados, tres más de adorno para que la calle no se acabe
        claves = list(TIENDAS)
        # los cinco que se ven al llegar se piden ya, y el del centro el primero: es el que espera el viaje (js/barrio.js)
        foto = lambda k, ya=False: (f'<img src="render/barrio/t-{TIENDAS[k]}-dia.webp" alt="" width="700" height="1290"{PRISA[0 if not ya else 2 if k == claves[0] else 1]} decoding="async">'
                          f'<img class="c-noche" data-src="render/barrio/t-{TIENDAS[k]}-noche.webp" alt="" width="700" height="1290" loading="lazy" decoding="async">')
        local = lambda k: f'<div>{foto(k, k in claves[:3])}<button type="button" role="tab" id="pl-{k}" data-k="{k}" aria-controls="escaparate" aria-selected="false" tabindex="-1" aria-label="{NOMBRE[k]}"></button></div>'
        adorno = lambda k: f'<div aria-hidden="true">{foto(k, k in claves[-2:])}<span data-k="{k}"></span></div>'
        plano = f'<div class="c-plano pl-calle"><div class="b-fila" id="plFila" role="tablist" aria-label="Tipo de negocio">{"".join(map(adorno, claves[-3:]))}{"".join(map(local, claves))}{"".join(map(adorno, claves[:3]))}</div></div>'
    elif nombre == 'tiendas':
        alt = {'pelu': 'una peluquería', 'clin': 'una clínica', 'gym': 'un gimnasio', 'moda': 'una tienda de ropa', 'rest': 'un restaurante'}
        fila = cuales.split(',')
        foto = lambda k: (f'<div><img src="render/barrio/t-{TIENDAS[k]}-dia.webp" alt="{"Maqueta de " + alt[k] if k == fila[len(fila) // 2] else ""}" width="700" height="1290">'
                          f'<img class="c-noche" data-src="render/barrio/t-{TIENDAS[k]}-noche.webp" alt="" width="700" height="1290"></div>')
        plano = f'<div class="c-plano"><div class="b-fila">{"".join(map(foto, fila))}</div></div>'
    else:
        r, tam = f'render/barrio/{nombre}', 'max(100vw, min(138.5vw, 186svh))'
        plano = f'''<div class="c-plano">
<picture class="c-dia"><source media="(max-width:600px) and (orientation:portrait)" srcset="{r}-dia-m.webp"><img src="{r}-dia-2000.webp" srcset="{r}-dia-2000.webp 2000w, {r}-dia.webp 2600w" sizes="{tam}" alt="{SITIOS[nombre]}" width="2600" height="932" fetchpriority="high"></picture>
<picture class="c-noche"><source media="(max-width:600px) and (orientation:portrait)" data-srcset="{r}-noche-m.webp"><img data-src="{r}-noche-2000.webp" data-srcset="{r}-noche-2000.webp 2000w, {r}-noche.webp 2600w" data-sizes="{tam}" alt="" width="2600" height="932"></picture>
{RELOJ if nombre == 'mantenimiento' else ''}</div>'''.replace('\n</div>', '</div>')
    return f'{CIELO}\n{plano}\n{VELO}'


# la esfera del reloj de la relojería va sin agujas: las pone js/barrio.js con la hora de verdad (el sitio lo escribe 3d/barrio-web.py)
RELOJ = '<div class="b-reloj" aria-hidden="true"><i></i><i></i></div>'


SE_VE = {'servicios': 'Un mercado con un puesto por servicio', 'plantillas': 'Una fila de locales, uno por plantilla', 'mantenimiento': 'Una relojería con su reloj en marcha', 'seguridad': 'Un banco con la cámara acorazada a la vista',
         'calidad': 'Una sastrería', 'contratar': 'Un local en obras con el cartel de la reforma', 'nosotros': 'La oficina del equipo', 'detalle': 'El local de este negocio entre sus vecinos'}


def parte(nombre):
    return (AQUI / 'partes' / f'{nombre}.html').read_text(encoding='utf-8').strip('\n')


for archivo, id_pagina in PAGINAS.items():
    ruta = AQUI / archivo
    if not ruta.exists():
        raise FileNotFoundError(ruta)
    html = ruta.read_text(encoding='utf-8')
    for marca in ('cabeza', 'cabecera', 'pie'):
        texto = parte(marca)
        if marca == 'cabecera' and id_pagina == 'detalle':
            texto = texto.replace('data-p="servicios"', 'data-p="servicios" aria-current="location"')
        elif marca == 'cabecera':
            texto = re.sub(rf'(<a [^>]*data-p="{id_pagina}")', r'\1 aria-current="page"', texto)
        foto = f'compartir-{"calle" if id_pagina == "inicio" else archivo.removesuffix(".html")}.jpg'
        if marca == 'cabeza' and (AQUI / 'marca' / foto).exists():   # al compartir una página sale su edificio (previa-capturas.mjs --compartir), no el logotipo
            que = ('Una calle de noche: todos han cerrado menos un local con el rótulo encendido, que está dando una cita' if id_pagina == 'inicio'
                   else f'{SE_VE.get(id_pagina, SE_VE["detalle"])}, en la calle de ImpactWere')
            for viejo, nuevo in (('marca/logo-horizontal.jpg', f'marca/{foto}'), ('content="1672"', 'content="1200"'), ('content="941"', 'content="630"'), ('content="ImpactWere · Haz más fácil tu negocio"', f'content="{que}"')):
                assert viejo in texto, viejo
                texto = texto.replace(viejo, nuevo)
        if marca == 'pie' and id_pagina == 'inicio':   # la portada tiene su propio cierre (el amanecer, con la petición de demo) y es ella misma una calle
            texto = re.sub(r'<section class="b-pie".*?</section>\n<script[^\n]*\n', '', texto, flags=re.S)
        if marca == 'pie' and id_pagina in ('404', 'legal', 'nosotros'):   # aquí no se pide nada (en Nosotros ya está el contacto): solo el mapa
            texto = re.sub(r'<!-- pide -->.*?<!-- /pide -->\n', '<h2 id="cierreT">Sigue por la calle</h2>\n', texto, flags=re.S)
        texto = re.sub(r'<!-- /?pide -->\n', '', texto)
        if marca == 'pie':
            texto = re.sub(rf'(<a [^>]*data-p="{"servicios" if id_pagina == "detalle" else id_pagina}")', r'\1 aria-current="page"' if id_pagina != 'detalle' else r'\1 aria-current="location"', texto)
        texto = '\n'.join(re.sub(r' data-solo="[^"]*"', '', l) for l in texto.split('\n') if 'data-solo="' not in l or f'data-solo="{id_pagina}"' in l)
        patron = re.compile(rf'<!-- comun:{marca} -->.*?<!-- /comun:{marca} -->', re.S)
        if not patron.search(html):
            print(f'{archivo}: sin la marca comun:{marca}'); continue
        perdido = [x for x in re.findall(r'(?:href|id)="[^"]+"', patron.search(html).group(0)) if x not in texto]
        if perdido:
            print(f'{archivo}: SE PIERDE de comun:{marca} ->', ', '.join(dict.fromkeys(perdido)))
        html = patron.sub(lambda _: f'<!-- comun:{marca} -->\n{texto}\n<!-- /comun:{marca} -->', html)
    html = re.sub(r'<!-- calle:([^>]+?) -->.*?<!-- /calle -->', lambda m: f'<!-- calle:{m[1]} -->\n{calle(m[1])}\n<!-- /calle -->', html, flags=re.S)
    html = re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")', lambda m: m.group(1) + csp(html) + m.group(2), html, count=1)
    ruta.write_text(html, encoding='utf-8', newline='\n')
    print('ok', archivo)


# ---- páginas sueltas sin las partes comunes (la que lleva a Nosotros y las dos demos antiguas): solo la CSP con sus huellas
for archivo in ('contacto.html', 'suplementacion/index.html', 'tienda/index.html'):
    ruta = AQUI / archivo
    html = ruta.read_text(encoding='utf-8')
    ruta.write_text(re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")', lambda m: m.group(1) + csp(html) + m.group(2), html, count=1), encoding='utf-8', newline='\n')

# ---- mapa del sitio (para Google) y robots.txt: salen de la lista de páginas
DOMINIO = 'https://impactwere.com'


# El catálogo de oficios se publica desde otro repositorio bajo el mismo dominio.
# No estimamos lastmod con la fecha de compilación o el commit anterior.
urls = [a.removesuffix('index.html') for a in PAGINAS if a not in ('404.html', 'legal.html')]  # legal.html lleva noindex
urls.extend(['tiendas/', 'oficios-web/'])
NL = chr(10)
lineas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
lineas += [f'  <url><loc>{DOMINIO}/{u}</loc></url>' for u in urls]
lineas += ['</urlset>', '']
(AQUI / 'sitemap.xml').write_text(NL.join(lineas), encoding='utf-8', newline=NL)
(AQUI / 'robots.txt').write_text(NL.join(['User-agent: *', 'Allow: /', '', f'Sitemap: {DOMINIO}/sitemap.xml', '']), encoding='utf-8', newline=NL)
print('ok sitemap.xml y robots.txt')
