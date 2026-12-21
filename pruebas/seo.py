"""Ejecutar tras construir.py. Con --plantillas comprueba también los otros tres repositorios."""
import argparse
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

RAIZ = Path(__file__).resolve().parents[1]
DOMINIO = 'https://impactwere.com/'
PLANTILLAS = RAIZ.parents[1] / 'Plantillas'


class Cabecera(HTMLParser):
    def __init__(self, archivo):
        super().__init__()
        self.meta = {}
        self.canonicos = []
        self.esquemas = []
        self.h1 = 0
        self.titulo = ''
        self.campo = None
        self.feed(archivo.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            clave = a.get('name') or a.get('property') or ''
            self.meta[clave.lower()] = a.get('content', '')
        elif tag == 'link' and a.get('rel') == 'canonical':
            self.canonicos.append(a.get('href'))
        elif tag == 'h1':
            self.h1 += 1
        elif tag == 'title':
            self.campo = tag
        elif tag == 'script' and a.get('type') == 'application/ld+json':
            self.campo = tag

    def handle_endtag(self, tag):
        if tag == self.campo:
            self.campo = None

    def handle_data(self, data):
        if self.campo == 'title':
            self.titulo += data.strip()
        elif self.campo == 'script':
            self.esquemas.append(json.loads(data))

    def excluida(self):
        return 'noindex' in re.split(r'[\s,]+', self.meta.get('robots', '').lower())


def principal():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--plantillas', action='store_true')
    completas = args.parse_args().plantillas
    mapa = ElementTree.parse(RAIZ / 'sitemap.xml')
    urls = [e.text for e in mapa.findall('.//{*}loc')]
    publicas = {DOMINIO + p.name.removesuffix('index.html'): p for p in RAIZ.glob('*.html')
                if p.name not in {'404.html', 'contacto.html'} and not Cabecera(p).excluida()}  # noindex (legal.html) no va al sitemap
    publicas[DOMINIO + 'tiendas/'] = RAIZ / 'tiendas/index.html'
    publicas[DOMINIO + 'oficios-web/'] = PLANTILLAS / 'WEB_oficios-web/index.html'
    if set(urls) != set(publicas) or len(urls) != len(publicas):
        raise ValueError(f'Sitemap duplicado o incompleto: {set(urls) ^ set(publicas)}')
    titulos, descripciones = set(), set()
    for url, p in publicas.items():
        if not completas and not p.is_relative_to(RAIZ):
            continue
        cab = Cabecera(p)
        if cab.excluida() or cab.h1 != 1 or cab.canonicos != [url] or cab.meta.get('og:url') != url:
            raise ValueError(f'Revisar robots, h1, canonical y og:url de {p}')
        desc = cab.meta.get('description')
        if not desc or not cab.titulo or desc in descripciones or cab.titulo in titulos:
            raise ValueError(f'Título o descripción ausente o duplicado en {p}')
        titulos.add(cab.titulo)
        descripciones.add(desc)
    demos = [RAIZ / nombre for nombre in ('tienda', 'suplementacion', 'tiendas', 'propuestas')]
    if completas:
        demos.extend(PLANTILLAS / nombre for nombre in (
            'WEB_oficios-web', 'Clínica_dental/WEB_dental-web', 'Autoescuela/WEB_autoescuela-web'))
    total = 0
    for directorio in demos:
        if not directorio.is_dir():
            raise FileNotFoundError(directorio)
        for p in directorio.rglob('*.html'):
            if p in publicas.values() or any(x.startswith('.') or x == 'node_modules'
                                             for x in p.relative_to(directorio).parts):
                continue
            cab = Cabecera(p)
            if not cab.excluida() or cab.esquemas:
                raise ValueError(f'Demo sin noindex o con datos estructurados: {p}')
            total += 1
    print(f'OK · {len(urls)} URL en el sitemap, {len(titulos)} públicas comprobadas y {total} demos o auxiliares excluidas.')


if __name__ == '__main__':
    principal()
