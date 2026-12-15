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
import datetime, pathlib, re, subprocess

AQUI = pathlib.Path(__file__).parent
PAGINAS = {'index.html': 'inicio', 'servicios.html': 'servicios', 'plantillas.html': 'plantillas',
           'seguridad.html': 'seguridad', 'mantenimiento.html': 'mantenimiento', 'contratar.html': 'contratar', 'nosotros.html': 'nosotros', 'contacto.html': 'contacto', '404.html': '404'}


def parte(nombre):
    return (AQUI / 'partes' / f'{nombre}.html').read_text(encoding='utf-8').strip('\n')


for archivo, id_pagina in PAGINAS.items():
    ruta = AQUI / archivo
    if not ruta.exists():
        print('falta', archivo); continue
    html = ruta.read_text(encoding='utf-8')
    for marca in ('cabeza', 'cabecera', 'pie'):
        texto = parte(marca)
        if marca == 'cabecera':
            texto = re.sub(rf'(<a [^>]*data-p="{id_pagina}")', r'\1 aria-current="page"', texto)
        texto = '\n'.join(re.sub(r' data-solo="[^"]*"', '', l) for l in texto.split('\n') if 'data-solo="' not in l or f'data-solo="{id_pagina}"' in l)
        patron = re.compile(rf'<!-- comun:{marca} -->.*?<!-- /comun:{marca} -->', re.S)
        if not patron.search(html):
            print(f'{archivo}: sin la marca comun:{marca}'); continue
        perdido = [x for x in re.findall(r'(?:href|id)="[^"]+"', patron.search(html).group(0)) if x not in texto]
        if perdido:
            print(f'{archivo}: SE PIERDE de comun:{marca} ->', ', '.join(dict.fromkeys(perdido)))
        html = patron.sub(lambda _: f'<!-- comun:{marca} -->\n{texto}\n<!-- /comun:{marca} -->', html)
    ruta.write_text(html, encoding='utf-8', newline='\n')
    print('ok', archivo)


# ---- mapa del sitio (para Google) y robots.txt: salen de la lista de páginas
DOMINIO = 'https://impactwere.com'


def fecha(archivo):
    """Fecha del último cambio guardado en git; si no hay, la del archivo."""
    try:
        f = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', archivo], cwd=AQUI, capture_output=True, text=True).stdout.strip()
        if f: return f
    except OSError:
        pass
    return datetime.date.fromtimestamp((AQUI / archivo).stat().st_mtime).isoformat()


urls = [(('' if a == 'index.html' else a), fecha(a)) for a in PAGINAS if a != '404.html' and (AQUI / a).exists()]
NL = chr(10)
lineas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
lineas += [f'  <url><loc>{DOMINIO}/{u}</loc><lastmod>{f}</lastmod></url>' for u, f in urls]
lineas += ['</urlset>', '']
(AQUI / 'sitemap.xml').write_text(NL.join(lineas), encoding='utf-8', newline=NL)
(AQUI / 'robots.txt').write_text(NL.join(['User-agent: *', 'Allow: /', '', f'Sitemap: {DOMINIO}/sitemap.xml', '']), encoding='utf-8', newline=NL)
print('ok sitemap.xml y robots.txt')
