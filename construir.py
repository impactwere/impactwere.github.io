"""Pone la cabeza, la cabecera y el pie comunes (carpeta partes/) en todas las páginas de la web.

Uso:  python construir.py
Cada página lleva unas marcas; lo que hay entre ellas se sustituye:
  <!-- comun:cabeza -->     ...  <!-- /comun:cabeza -->     (meta, iconos, letras, css/sitio.css, js/comun.js)
  <!-- comun:cabecera -->   ...  <!-- /comun:cabecera -->   (fondo, menú)
  <!-- comun:pie -->        ...  <!-- /comun:pie -->        (pie de página)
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
        if marca == 'cabeza' and id_pagina == 'inicio':   # al compartir la portada sale su calle, no el logotipo
            for viejo, nuevo in (('marca/logo-horizontal.jpg', 'marca/compartir-calle.jpg'), ('content="1672"', 'content="1200"'), ('content="941"', 'content="630"'),
                                 ('content="ImpactWere · Haz más fácil tu negocio"', 'content="Una calle de noche: todos han cerrado menos un local con el rótulo encendido, que está dando una cita"')):
                assert viejo in texto, viejo
                texto = texto.replace(viejo, nuevo)
        if marca == 'pie' and id_pagina == 'inicio':   # la portada tiene su propio cierre (el amanecer, con la petición de demo)
            texto = re.sub(r'<section class="cierre-pag".*?</section>\n', '', texto, flags=re.S)
        texto = '\n'.join(re.sub(r' data-solo="[^"]*"', '', l) for l in texto.split('\n') if 'data-solo="' not in l or f'data-solo="{id_pagina}"' in l)
        patron = re.compile(rf'<!-- comun:{marca} -->.*?<!-- /comun:{marca} -->', re.S)
        if not patron.search(html):
            print(f'{archivo}: sin la marca comun:{marca}'); continue
        perdido = [x for x in re.findall(r'(?:href|id)="[^"]+"', patron.search(html).group(0)) if x not in texto]
        if perdido:
            print(f'{archivo}: SE PIERDE de comun:{marca} ->', ', '.join(dict.fromkeys(perdido)))
        html = patron.sub(lambda _: f'<!-- comun:{marca} -->\n{texto}\n<!-- /comun:{marca} -->', html)
    html = re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")', lambda m: m.group(1) + csp(html) + m.group(2), html, count=1)
    ruta.write_text(html, encoding='utf-8', newline='\n')
    print('ok', archivo)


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
