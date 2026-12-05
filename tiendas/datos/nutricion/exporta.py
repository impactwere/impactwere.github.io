import json, sys
exec(open('datos.py', encoding='utf-8').read())
K = ['kj', 'kcal', 'grasas', 'saturadas', 'hidratos', 'azucares', 'fibra', 'proteinas', 'sal']
def dic(t): return None if t is None else {k: v for k, v in zip(K, t)}
out = {}; avisos = []
for i, d in D.items():
    e = {'tipo': d['tipo'], 'nota': d.get('nota') or None}
    if d['tipo'] != 'sin_dato':
        e.update(racion=d.get('txt'), como=d.get('tomar'), raciones=d.get('nrac'), fuente=d.get('fuente'), url=d.get('url'),
                 activos=[{'n': a, 'c': c, 'vrn': v} for a, c, v in d.get('activos', [])])
        p100, prac = dic(d.get('p100')), dic(d.get('prac'))
        if d['tipo'] == 'macros':
            e.update(g=d.get('rac'), ud=d.get('ud', 'g'), cacito=d.get('cacito'), sabor=d.get('sabor'), base=d.get('base', '100 g'))
            if p100 and not prac and d.get('rac'):
                prac = {k: (round(v * d['rac'] / 100, 2) if isinstance(v, (int, float)) else v) for k, v in p100.items()}; e['calculado'] = True
        e.update(p100=p100, prac=prac)
        for nom, t in (('100', p100), ('ración', prac)):
            if t and isinstance(t['kcal'], (int, float)) and all(isinstance(t[k], (int, float)) for k in ('grasas', 'hidratos', 'proteinas')):
                est = 4 * t['proteinas'] + 4 * t['hidratos'] + 9 * t['grasas']
                if t['kcal'] > 5 and abs(est - t['kcal']) / t['kcal'] > 0.15: avisos.append(f'{i} {nom}: kcal {t["kcal"]} vs macros {est:.0f}')
            if t and isinstance(t['kj'], (int, float)) and isinstance(t['kcal'], (int, float)) and t['kcal'] and abs(t['kj'] / 4.184 - t['kcal']) / t['kcal'] > 0.05 and t['kcal'] > 1: avisos.append(f'{i} {nom}: kJ {t["kj"]} no cuadra con kcal {t["kcal"]}')
        if p100 and d.get('prac') and d.get('rac'):
            for k in K:
                a, b = p100[k], dic(d['prac'])[k]
                if isinstance(a, (int, float)) and isinstance(b, (int, float)) and a and b and abs(a * d['rac'] / 100 - b) > max(0.15 * b, 0.11): avisos.append(f'{i} ración {k}: {b} vs {a * d["rac"] / 100:.2f}')
    out[i] = {k: v for k, v in e.items() if v not in (None, [], '')}
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(out), 'productos'); print('\n'.join(avisos))
