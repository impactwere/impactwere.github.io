"""Pone la cabeza, la cabecera y el pie comunes (carpeta partes/) en todas las páginas de la web.

Uso:  python construir.py
Cada página lleva unas marcas; lo que hay entre ellas se sustituye:
  <!-- comun:cabeza -->     ...  <!-- /comun:cabeza -->     (meta, iconos, letras, css/sitio.css, js/comun.js)
  <!-- comun:cabecera -->   ...  <!-- /comun:cabecera -->   (fondo, menú)
  <!-- comun:pie -->        ...  <!-- /comun:pie -->        (pie de página)
Para cambiar el menú o el pie se edita partes/*.html y se vuelve a ejecutar. Lo demás de cada página se edita en la propia página.
El enlace de la página actual queda marcado con aria-current="page" (atributo data-p = nombre de la página).
"""
import pathlib, re

AQUI = pathlib.Path(__file__).parent
PAGINAS = {'index.html': 'inicio', 'servicios.html': 'servicios', 'plantillas.html': 'plantillas', 'trabajos.html': 'trabajos',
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
        patron = re.compile(rf'<!-- comun:{marca} -->.*?<!-- /comun:{marca} -->', re.S)
        if not patron.search(html):
            print(f'{archivo}: sin la marca comun:{marca}'); continue
        html = patron.sub(lambda _: f'<!-- comun:{marca} -->\n{texto}\n<!-- /comun:{marca} -->', html)
    ruta.write_text(html, encoding='utf-8', newline='\n')
    print('ok', archivo)
