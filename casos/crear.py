"""La lista de casos que repasa NightWere, para Seguridad y Calidad: sale del catálogo del equipo (context/02_Seguridad/ataques/casos).
   python casos/crear.py [carpeta de context]      escribe casos/seguridad.json, casos/calidad.json y, en las dos páginas, los números y el primer apartado; y las cuentas en NightWere y Mantenimiento.
   Después, python construir.py. Se vuelve a lanzar cuando cambie el catálogo."""
import glob, html, json, os, pathlib, re, sys
W = pathlib.Path(__file__).resolve().parent.parent
CTX = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else W.parents[1] / 'context'
# las familias del catálogo, en los siete apartados de la página de Seguridad
GRUPOS = [('pagos', 'Pagos', ['TI']), ('panel', 'Panel y servidor', ['H']), ('datos', 'Datos de clientes', ['FO', 'GU', 'BD']), ('web', 'La web', ['IN', 'VE', 'DN', 'CO']),
          ('asistente', 'El asistente', ['IA', 'S']), ('claves', 'Claves y código', ['FU', 'TE', 'GH']), ('entrega', 'Personas y cuentas', ['PE'])]
# y las de calidad, en los apartados de la suya: los grupos de la familia Q, con las familias enteras que hablan de lo mismo
CALIDAD = [('Pantallas', []), ('Accesibilidad', ['AC']), ('Velocidad', ['RE']), ('Buscadores', ['SE']), ('Formularios y tienda', ['FO', 'TI', 'IA', 'BD']), ('Textos y datos', ['CF']),
           ('Enlaces y archivos', ['GH']), ('Legal', []), ('Aguante', [])]
FRE = {'frecuente': 0, 'habitual': 1, 'raro': 2}
# en la web no se habla de herramientas ni de carpetas nuestras
OTRO = {'BD-12': 'Se hace a mano, en un proyecto de pruebas con datos inventados.', 'FU-02': 'Se recorren todos los cambios guardados del código, uno a uno.', 'PE-03': 'Acordar una palabra que solo sepa el equipo y usarla una vez.'}
fam = {}
for f in sorted(glob.glob(str(CTX / '02_Seguridad/ataques/casos/*.json'))):
    d = json.load(open(f, encoding='utf-8')); fam[d['familia']] = d
def fila(c, d): return [c['nombre'], c['ataque'], OTRO.get(c['id'], c['simula']), FRE[c['frecuencia']], int((c.get('modo') or d.get('modo')) == 'mano')]
def calidad(c, d): return (c.get('tipo') or d.get('tipo')) == 'calidad'
def saca(cual):
    if cual == 'seguridad': g = [{'id': i, 'n': n, 'c': [fila(c, fam[k]) for k in ks for c in fam[k]['casos'] if not calidad(c, fam[k])]} for i, n, ks in GRUPOS]
    else:
        q = fam['Q']; assert {c['grupo'] for c in q['casos']} <= {n for n, _ in CALIDAD}, 'hay un grupo de calidad nuevo'
        g = [{'id': re.sub(r'\W+', '-', n.lower()), 'n': n, 'c': [fila(c, q) for c in q['casos'] if c['grupo'] == n] + [fila(c, fam[k]) for k in ks for c in fam[k]['casos'] if calidad(c, fam[k])]} for n, ks in CALIDAD]
    r = {'total': sum(len(x['c']) for x in g), 'mano': sum(c[4] for x in g for c in x['c']), 'grupos': g}
    mal = [c[0] for x in g for c in x['c'] if re.search(r'gitleaks|context/|\.mjs|Hecsport|AJ7', ' '.join(map(str, c)))]; assert not mal, mal
    return r
V = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.6 4.7L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
e = html.escape
N = {}
for cual in ('seguridad', 'calidad'):
    r = saca(cual); N[cual] = r['total']; N['mano'] = N.get('mano', 0) + r['mano']; (W / f'casos/{cual}.json').write_text(json.dumps(r, ensure_ascii=False, separators=(',', ':')), 'utf-8'); print(cual, r['total'], 'casos,', r['mano'], 'a mano,', os.path.getsize(W / f'casos/{cual}.json') // 1024, 'KB')
    f = W / f'{cual}.html'; t = f.read_text('utf-8'); g = r['grupos'][0]
    tabs = ''.join(f'<button type="button" data-g="{x["id"]}" aria-pressed="{"true" if i == 0 else "false"}">{e(x["n"])} <span>{len(x["c"])}</span></button>' for i, x in enumerate(r['grupos']))
    ol = ''.join(f'<li class="hecho"><button type="button"{" aria-current=true" if i == 0 else ""}><i>{V}</i><span>{e(c[0])}</span></button></li>' for i, c in enumerate(g['c'])).replace('aria-current=true', 'aria-current="true"')
    c = g['c'][0]; ficha = f'<h4>{e(c[0])}</h4><p><b>{"Qué intenta" if cual == "seguridad" else "Qué pasaría"}</b>{e(c[1])}</p><p><b>Qué hace NightWere</b>{e(c[2])}</p>'
    pon = {'tabs': tabs, 'casos': ol, 'ficha': ficha, 'total': str(r['total']), 'mano': str(r['mano'])}
    for k, x in pon.items(): t, n = re.subn(rf'(<!-- casos:{k} -->).*?(<!-- /casos:{k} -->)', lambda m: m.group(1) + x + m.group(2), t, flags=re.S); assert n or k == 'mano', (cual, k)
    # cuántos casos hay detrás de cada apartado de la página
    for x in r['grupos']: t = re.sub(rf'(<b data-casos="{x["id"]}">)\d*(</b>)', rf'\g<1>{len(x["c"])}\2', t)
    f.write_text(t, 'utf-8', newline='\n')
# las cuentas que salen en NightWere y en Mantenimiento
N['suma'] = N['seguridad'] + N['calidad']; assert N['suma'] == sum(len(d['casos']) for d in fam.values()), 'hay una familia que no sale en ningún apartado'
for p in ('nightwere', 'mantenimiento'):
    f = W / f'{p}.html'; t = f.read_text('utf-8')
    for k, v in N.items(): t = re.sub(rf'(<span data-{k}>)\d*(</span>)', rf'\g<1>{v}\2', t)
    t = re.sub(r'una lista de \d+ pruebas', f'una lista de {N["suma"]} pruebas', t)
    f.write_text(t, 'utf-8', newline='\n')
print('en total', N['suma'], 'casos,', N['mano'], 'a mano')
