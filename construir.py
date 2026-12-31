"""Pone la cabeza, la cabecera y el pie comunes (carpeta partes/) en todas las páginas de la web.

Uso:  python construir.py
Cada página lleva unas marcas; lo que hay entre ellas se sustituye:
  <!-- comun:cabeza -->     ...  <!-- /comun:cabeza -->     (meta, iconos, letras, css/sitio.css, js/comun.js)
  <!-- comun:cabecera -->   ...  <!-- /comun:cabecera -->   (fondo, menú)
  <!-- comun:pie -->        ...  <!-- /comun:pie -->        (la tarjeta del robot, la calle que hace de mapa y el pie)
  <!-- calle:seguridad -->  ...  <!-- /calle -->            (la calle con que empieza la página: su edificio, encendido)
  <!-- calle:tiendas pelu,rest,este,dental,vet -->  ...     (lo mismo con una fila de tiendas; la del medio es la protagonista)
Para cambiar el menú o el pie se edita partes/*.html y se vuelve a ejecutar. Lo demás de cada página se edita en la propia página.
El enlace de la página actual queda marcado con aria-current="page" (atributo data-p = nombre de la página).
Una línea de partes/*.html con data-solo="plantillas" sale solo en esa página.
Ojo: lo que se escriba a mano entre las marcas se pierde al ejecutar; si había algún enlace o sección así, lo avisa («SE PIERDE»).
"""
import pathlib, re

AQUI = pathlib.Path(__file__).parent
PAGINAS = {'index.html': 'inicio', 'servicios.html': 'servicios', 'plantillas.html': 'plantillas',
           'seguridad.html': 'seguridad', 'calidad.html': 'calidad', 'mantenimiento.html': 'mantenimiento', 'nightwere.html': 'nightwere', 'nosotros.html': 'nosotros', '404.html': '404', 'legal.html': 'legal'}


DETALLES = (
    'diseno-web-guadalajara.html',
    'tienda-online.html',
    'tiendas/index.html',       # lleva <base href="/">, como 404.html
    'asistente-whatsapp.html',
    'app-para-tu-negocio.html',
    'rescate-de-webs.html',
    'web-peluquerias.html',
    'web-clinicas.html',
    'web-gimnasios.html',
    'web-restaurantes.html',
    'web-autoescuelas.html',
    'web-estetica.html',
    'web-fisioterapia.html',
    'web-dentistas.html',
    'web-talleres.html',
    'web-academias.html',
)
PAGINAS.update({archivo: 'detalle' for archivo in DETALLES})


import base64
import hashlib
import json
from html import unescape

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
            "media-src 'self' blob:; font-src 'self'; connect-src 'self' blob: data:; frame-src 'self'; worker-src 'self'; manifest-src 'self'; "
            "object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests")


# ---- datos para los buscadores de las páginas de detalle: dónde están (Inicio, Servicios, esta) y sus preguntas frecuentes.
# Salen de lo que se lee en la página, así que nunca dicen otra cosa: se cambia la pregunta y se vuelve a ejecutar.
def datos(html):
    limpio = lambda x: re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]+>', '', x))).strip()
    url = re.search(r'<link rel="canonical" href="([^"]+)"', html)[1]
    migas = [('Inicio', 'https://impactwere.com/'), ('Servicios', 'https://impactwere.com/servicios.html'), (limpio(re.search(r'<h1[^>]*>(.*?)</h1>', html, re.S)[1]), url)]
    grafo = [{'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': n, 'item': u} for i, (n, u) in enumerate(migas, 1)]}]
    dudas = re.findall(r'<details name="dudas"[^>]*><summary>(.*?)</summary>(.*?)</details>', html, re.S)
    if dudas:
        grafo.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': limpio(q), 'acceptedAnswer': {'@type': 'Answer', 'text': limpio(a)}} for q, a in dudas]})
    guion = '<script type="application/ld+json" id="datos">' + json.dumps({'@context': 'https://schema.org', '@graph': grafo}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>\n'
    html = re.sub(r'<script type="application/ld\+json" id="datos">.*?</script>\n', '', html, flags=re.S)
    return html.replace('</head>', guion + '</head>', 1)


# ---- la calle: cada página empieza en su edificio (renders de 3d/barrio.py, pasados a WebP por 3d/barrio-web.py)
SITIOS = {
    'servicios': 'Maqueta de una calle: un mercado con sus puestos, uno por servicio, y las casas de al lado',
    'mantenimiento': 'Maqueta de una calle: una relojería con un reloj grande en la fachada',
    'seguridad': 'Maqueta de una calle: un banco de piedra con columnas y la puerta de una cámara acorazada',
    'calidad': 'Maqueta de una calle: una sastrería con maniquíes en el escaparate',
    'nosotros': 'Maqueta de una calle: la oficina de ImpactWere, con una cabina de teléfono y un buzón en la acera',
    'solar': 'Maqueta de una calle: un solar vacío con una valla entre dos casas',
}
TIENDAS = {'gym': 'gimnasio', 'auto': 'autoescuela', 'rest': 'restaurante', 'pelu': 'peluqueria', 'este': 'estetica', 'fisio': 'fisioterapia', 'dental': 'dental', 'vet': 'veterinaria',
           'clin': 'clinica', 'acad': 'academia', 'opt': 'optica', 'taller': 'taller', 'escuela': 'escuela', 'inmo': 'inmobiliaria', 'ases': 'asesoria', 'suplementos': 'suplementos', 'moda': 'moda', 'perfumeria': 'perfumeria', 'alimentacion': 'alimentacion'}
NOMBRE = {'gym': 'Gimnasio', 'auto': 'Autoescuela', 'rest': 'Restaurante', 'pelu': 'Peluquería', 'este': 'Estética', 'fisio': 'Fisioterapia', 'dental': 'Clínica dental', 'vet': 'Veterinaria', 'clin': 'Clínica',
          'acad': 'Academia', 'opt': 'Óptica', 'taller': 'Taller', 'escuela': 'Escuela infantil', 'inmo': 'Inmobiliaria', 'ases': 'Asesoría', 'suplementos': 'Tienda de suplementos', 'moda': 'Tienda de moda', 'perfumeria': 'Perfumería', 'alimentacion': 'Tienda de alimentación'}


def calle(que):
    nombre, _, cuales = que.partition(' ')
    foto = lambda k, alt='', prisa='': f'<picture><source type="image/avif" srcset="render/barrio/t-{TIENDAS[k]}.avif"><img src="render/barrio/t-{TIENDAS[k]}.webp" alt="{alt}" width="700" height="1290"{prisa}></picture>'
    if nombre == 'fila':       # los 19 locales de Plantillas; a los lados, tres más de adorno para que la calle no se acabe
        claves = list(TIENDAS)
        # los tres que se ven al llegar se piden ya, y el del centro el primero
        prisa = lambda k, ya: ' fetchpriority="high"' if ya and k == claves[0] else '' if ya else ' loading="lazy" decoding="async"'
        local = lambda k: f'<div>{foto(k, "", prisa(k, k in claves[:2]))}<button type="button" role="tab" id="pl-{k}" data-k="{k}" aria-controls="escaparate" aria-selected="false" tabindex="-1" aria-label="{NOMBRE[k]}"></button></div>'
        adorno = lambda k: f'<div aria-hidden="true">{foto(k, "", prisa(k, k == claves[-1]))}<span data-k="{k}"></span></div>'
        plano = f'<div class="c-plano pl-calle"><div class="b-fila" id="plFila" role="tablist" aria-label="Tipo de negocio">{"".join(map(adorno, claves[-3:]))}{"".join(map(local, claves))}{"".join(map(adorno, claves[:3]))}</div></div>'
    elif nombre == 'tiendas':
        alt = {'pelu': 'una peluquería', 'clin': 'una clínica', 'gym': 'un gimnasio', 'moda': 'una tienda de ropa', 'perfumeria': 'una perfumería', 'rest': 'un restaurante',
               'auto': 'una autoescuela', 'este': 'un centro de estética', 'fisio': 'una clínica de fisioterapia', 'dental': 'una clínica dental', 'taller': 'un taller mecánico', 'acad': 'una academia'}
        fila = cuales.split(',')
        medio = fila[len(fila) // 2]
        plano = f'<div class="c-plano"><div class="b-fila">{"".join("<div>" + foto(k, "Maqueta de " + alt[k] if k == medio else "") + "</div>" for k in fila)}</div></div>'
    else:                      # 28 m de calle, con el edificio a 18 m del borde izquierdo: ahí va el texto
        r = f'render/barrio/{nombre}'
        plano = f'''<div class="c-plano">
<picture><source media="{DE_PIE}" type="image/avif" srcset="{r}-m.avif 1240w, {r}-m2.avif 1800w" sizes="clamp(384px, calc((100svh - 412px - 30vw)*3.14), max(160vw, min(218vw, 106svh)))"><source media="{DE_PIE}" srcset="{r}-m.webp"><source type="image/avif" srcset="{r}-1200.avif 1200w, {r}-2000.avif 2000w, {r}.avif 2600w" sizes="max(65vw, min(73vw, 124svh))"><img src="{r}-2000.webp" alt="{SITIOS[nombre]}" width="2600" height="1198" fetchpriority="high" decoding="sync"></picture>
{RELOJ if nombre == 'mantenimiento' else ''}</div>'''.replace('\n</div>', '</div>')
    return f'<div class="b-ventana" id="bCalle">{plano}</div>'


DE_PIE = '(max-width:559px),(max-width:760px) and (min-height:521px),(max-width:1100px) and (orientation:portrait)'      # el mismo corte que en css/barrio.css


# la esfera del reloj de la relojería va sin agujas: las pone js/barrio.js con la hora de verdad (el sitio lo escribe 3d/barrio-web.py)
RELOJ = '<div class="b-reloj" aria-hidden="true"><i></i><i></i></div>'


SE_VE = {'servicios': 'Un mercado con un puesto por servicio', 'plantillas': 'Una fila de locales, uno por plantilla', 'mantenimiento': 'Una relojería con su reloj en marcha', 'seguridad': 'Un banco con la cámara acorazada a la vista',
         'calidad': 'Una sastrería', 'nosotros': 'La oficina del equipo', 'nightwere': 'NightWere, un robot con gorra y farol, delante de un edificio con su nombre encendido en la azotea', 'detalle': 'El local de este negocio entre sus vecinos'}


PADRE = {'detalle': 'servicios'}      # las páginas que no están en el mapa: se marca la suya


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
        foto = f'compartir-{"calle" if id_pagina == "inicio" else "tienda-online" if archivo == "tiendas/index.html" else archivo.removesuffix(".html")}.jpg'
        if marca == 'cabeza' and (AQUI / 'marca' / foto).exists():   # al compartir una página sale su edificio (previa-capturas.mjs --compartir), no el logotipo
            que = ('Una calle de noche: todos han cerrado menos un local con el rótulo encendido, que está dando una cita' if id_pagina == 'inicio'
                   else f'{SE_VE.get(id_pagina, SE_VE["detalle"])}, en la calle de ImpactWere')
            for viejo, nuevo in (('marca/logo-horizontal.jpg', f'marca/{foto}'), ('content="1672"', 'content="1200"'), ('content="941"', 'content="630"'), ('content="ImpactWere · Haz más fácil tu negocio"', f'content="{que}"')):
                assert viejo in texto, viejo
                texto = texto.replace(viejo, nuevo)
        if marca == 'cabeza' and id_pagina == 'inicio':   # en Inicio, la ventana es la calle entera
            texto = texto.replace('href="#bCalle"', 'href="#calle"')
        if marca == 'cabeza' and id_pagina == 'nightwere':   # y en NightWere, la azotea con la luna
            texto = texto.replace('href="#bCalle"', 'href="#nLuna"')
        if marca == 'pie' and id_pagina == 'inicio':   # la portada tiene su propio cierre (el amanecer, con la petición de demo) y es ella misma una calle
            texto = re.sub(r'<!-- pide -->.*?<script[^\n]*\n', '', texto, count=1, flags=re.S)
        if marca == 'pie' and id_pagina in ('404', 'legal', 'nosotros', 'nightwere'):   # aquí no se pide nada (Nosotros y NightWere acaban ya con lo suyo): solo el mapa
            texto = re.sub(r'<!-- pide -->.*?<!-- /pide -->\n', '', texto, flags=re.S)
        texto = re.sub(r'<!-- /?pide -->\n', '', texto)
        if marca == 'pie':
            texto = re.sub(rf'(<a [^>]*data-p="{PADRE.get(id_pagina, id_pagina)}")', r'\1 aria-current="page"' if id_pagina not in PADRE else r'\1 aria-current="location"', texto)
        texto = '\n'.join(re.sub(r' data-solo="[^"]*"', '', l) for l in texto.split('\n') if 'data-solo="' not in l or f'data-solo="{id_pagina}"' in l)
        patron = re.compile(rf'<!-- comun:{marca} -->.*?<!-- /comun:{marca} -->', re.S)
        if not patron.search(html):
            print(f'{archivo}: sin la marca comun:{marca}'); continue
        perdido = [x for x in re.findall(r'(?:href|id)="[^"]+"', patron.search(html).group(0)) if x not in texto]
        if perdido:
            print(f'{archivo}: SE PIERDE de comun:{marca} ->', ', '.join(dict.fromkeys(perdido)))
        html = patron.sub(lambda _: f'<!-- comun:{marca} -->\n{texto}\n<!-- /comun:{marca} -->', html)
    html = re.sub(r'<!-- calle:([^>]+?) -->.*?<!-- /calle -->', lambda m: f'<!-- calle:{m[1]} -->\n{calle(m[1])}\n<!-- /calle -->', html, flags=re.S)
    if id_pagina == 'detalle':
        html = datos(html)
    html = re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")', lambda m: m.group(1) + csp(html) + m.group(2), html, count=1)
    ruta.write_text(html, encoding='utf-8', newline='\n')
    print('ok', archivo)


# ---- páginas sueltas sin las partes comunes (las dos que llevan a Nosotros y las dos demos antiguas): solo la CSP con sus huellas
for archivo in ('contacto.html', 'contratar.html', 'suplementacion/index.html', 'tienda/index.html'):
    ruta = AQUI / archivo
    html = ruta.read_text(encoding='utf-8')
    ruta.write_text(re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")', lambda m: m.group(1) + csp(html) + m.group(2), html, count=1), encoding='utf-8', newline='\n')

# ---- mapa del sitio (para Google) y robots.txt: salen de la lista de páginas
DOMINIO = 'https://impactwere.com'


# El catálogo de oficios se publica desde otro repositorio bajo el mismo dominio.
# lastmod: solo la fecha en que cambió de verdad el texto de una página (Google deja de hacer caso si se pone por poner). Se cambia a mano aquí.
CAMBIO = dict.fromkeys(('', 'servicios.html', 'plantillas.html', 'tienda-online.html', 'asistente-whatsapp.html', 'nosotros.html', 'mantenimiento.html', 'diseno-web-guadalajara.html', 'web-peluquerias.html',
                        'web-clinicas.html', 'web-gimnasios.html', 'web-restaurantes.html', 'web-autoescuelas.html', 'web-estetica.html', 'web-fisioterapia.html', 'web-dentistas.html', 'web-talleres.html', 'web-academias.html'), '2026-12-28')
CAMBIO.update(dict.fromkeys(('', 'servicios.html', 'asistente-whatsapp.html', 'app-para-tu-negocio.html', 'rescate-de-webs.html', 'nosotros.html', 'mantenimiento.html', 'tienda-online.html', 'diseno-web-guadalajara.html'), '2026-12-31'))
urls = [a.removesuffix('index.html') for a in PAGINAS if a not in ('404.html', 'legal.html')]  # legal.html lleva noindex
urls.append('oficios-web/')
NL = chr(10)
lineas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
lineas += [f'  <url><loc>{DOMINIO}/{u}</loc>' + (f'<lastmod>{CAMBIO[u]}</lastmod>' if u in CAMBIO else '') + '</url>' for u in urls]
lineas += ['</urlset>', '']
(AQUI / 'sitemap.xml').write_text(NL.join(lineas), encoding='utf-8', newline=NL)
(AQUI / 'robots.txt').write_text(NL.join(['User-agent: *', 'Allow: /', '', f'Sitemap: {DOMINIO}/sitemap.xml', '']), encoding='utf-8', newline=NL)
print('ok sitemap.xml y robots.txt')
