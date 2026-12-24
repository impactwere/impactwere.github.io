"""Las pantallas que se ven dentro de los renders (el móvil, el panel, la vigilancia): son HTML nuestro fotografiado, con datos inventados
de los negocios de ejemplo. Las letras van grandes porque en la página la pantalla mide unos 500 px.

  python 3d/pantallas.py        → 3d/pantallas/*.png   (las usa pantalla() en 3d/detalle.py)
"""
import os, subprocess, tempfile, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
CHROME = os.environ.get('CHROME') or next(p for p in (r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome') if os.path.exists(p))
url = lambda *p: 'file:///' + os.path.join(RAIZ, *p).replace('\\', '/')

BASE = f"""<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:B;src:url('{url('3d', 'letras', 'Bricolage.ttf')}');font-weight:200 800}}
@font-face{{font-family:H;src:url('{url('3d', 'letras', 'Hanken.ttf')}');font-weight:100 900}}
*{{margin:0;box-sizing:border-box}}body{{font:600 46px/1.25 H,Arial;overflow:hidden}}b,h1,h2{{font-family:B;font-weight:800;letter-spacing:-.02em}}
.f{{display:flex;align-items:center}}.g{{display:grid}}</style>"""

CHAT = """<body style="width:780px;height:1640px;background:#ECE5DA;display:flex;flex-direction:column">
<div class=f style="background:#0F6B3C;color:#fff;padding:92px 40px 34px;gap:26px"><div style="width:104px;height:104px;border-radius:50%;background:#3A0D26;color:#FBE3EF;display:grid;place-items:center;font:800 56px B">M</div>
<div><b style="font-size:54px;display:block;line-height:1.05">Malva</b><span style="font-size:36px;opacity:.85">Peluquería · en línea</span></div></div>
<div style="flex:1;padding:44px 34px;display:flex;flex-direction:column;gap:30px">
<p class=m>Hola, soy el asistente de Malva. ¿En qué te ayudo?</p><p class="m y">¿Tenéis hora mañana para cortar?</p><p class=m>Sí. Me quedan estas:</p>
<div class=g style="gap:20px;width:86%"><p class=h>Mañana · 10:00</p><p class=h>Mañana · 17:30</p></div></div>
<div class=f style="padding:26px 34px 60px;gap:22px"><div style="flex:1;height:96px;border-radius:48px;background:#fff;color:#8B8578;padding:22px 40px;font-size:40px">Escribe aquí</div><div style="width:96px;height:96px;border-radius:50%;background:#1E9A4E"></div></div>
<style>.m{background:#fff;border-radius:12px 38px 38px 38px;padding:28px 36px;width:82%;box-shadow:0 3px 0 #0001}.y{align-self:flex-end;background:#CFF5C8;border-radius:38px 12px 38px 38px}.h{background:#fff;color:#0F6B3C;text-align:center;border-radius:28px;padding:26px;font-weight:800;border:4px solid #0F6B3C}</style>"""

APP = f"""<body style="width:780px;height:1640px;background:#FBF3F7;color:#2B0A1C;padding:100px 44px 0;position:relative">
<span style="font-size:40px;color:#8E5A74">Hola, Marta</span><h1 style="font-size:92px;line-height:1;margin:6px 0 40px">Tu próxima cita</h1>
<div style="background:#3A0D26;color:#FBE3EF;border-radius:48px;padding:44px"><div class=f style="justify-content:space-between"><div><b style="font-size:64px;display:block;line-height:1.05">Jueves 17:30</b><span style="font-size:42px;opacity:.85">Corte y color</span></div>
<div style="width:120px;height:120px;border-radius:50%;background:#E3B0CB;color:#3A0D26;display:grid;place-items:center;font:800 50px B">J</div></div>
<div class=f style="gap:20px;margin-top:36px"><div style="flex:1;background:#E3B0CB;color:#3A0D26;border-radius:32px;padding:26px;text-align:center;font-weight:800;font-size:42px">Cambiar</div><div style="flex:1;border:4px solid #E3B0CB;border-radius:32px;padding:22px;text-align:center;font-size:42px">Avisarme</div></div></div>
<h2 style="font-size:58px;margin:52px 0 26px">Reservar otra</h2>
<div class=g style="grid-template-columns:1fr 1fr;gap:26px">{''.join(f'<div style="background:{c};border-radius:40px;padding:34px;height:250px;display:flex;flex-direction:column;justify-content:space-between"><div style="width:74px;height:74px;border-radius:50%;background:{d}"></div><b style="font-size:48px;line-height:1.05">{t}<br><span style="font:600 38px H;opacity:.8">{p}</span></b></div>' for c, d, t, p in (('#F3CFE0', '#A83D0C', 'Color', '60 min'), ('#F7DDB8', '#3A0D26', 'Corte', '30 min'), ('#D9CDEB', '#6D35D8', 'Peinado', '40 min'), ('#CFE3D8', '#1F5540', 'Barba', '20 min')))}</div>
<div class=f style="position:absolute;left:0;right:0;bottom:0;height:170px;background:#fff;justify-content:space-around;padding-bottom:34px;border-top:3px solid #EAD9E2">{''.join(f'<div style="width:{110 if i == 0 else 64}px;height:64px;border-radius:32px;background:{"#3A0D26" if i == 0 else "#D9C3CE"}"></div>' for i in range(4))}</div>"""

BARRAS = ''.join(f'<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px;height:100%"><div style="width:100%;height:{h}%;border-radius:18px 18px 0 0;background:{"#7C4DFF" if d != "V" else "#25D366"}"></div><span style="font-size:36px;color:#A99FC8">{d}</span></div>' for d, h in zip('LMXJVS', (46, 58, 38, 66, 90, 74)))
PANEL = f"""<body style="width:1640px;height:1060px;background:#150E27;color:#F5F1FF;display:flex">
<div style="width:150px;background:#1F1538;padding:50px 0;display:flex;flex-direction:column;align-items:center;gap:52px">{''.join(f'<div style="width:74px;height:74px;border-radius:24px;background:{"#7C4DFF" if i == 1 else "#3A2C63"}"></div>' for i in range(5))}</div>
<div style="flex:1;padding:50px 56px;display:flex;flex-direction:column;gap:38px"><h1 style="font-size:78px;line-height:1">Hoy en Malva</h1>
<div class=g style="grid-template-columns:repeat(3,1fr);gap:30px">{''.join(f'<div style="background:#241A42;border-radius:34px;padding:30px 36px"><span style="font-size:40px;color:#B9AEDB">{t}</span><b style="font-size:104px;line-height:1;display:block;color:{c}">{n}</b></div>' for t, n, c in (('Citas', 14, '#fff'), ('Mensajes', 63, '#4CF08A'), ('Avisos', 2, '#FFB454')))}</div>
<div style="flex:1;display:flex;gap:30px"><div style="flex:1.35;background:#241A42;border-radius:34px;padding:34px 40px;display:flex;flex-direction:column"><span style="font-size:42px;font-weight:700">Citas de la semana</span><div style="flex:1;display:flex;gap:26px;padding-top:26px;min-height:0">{BARRAS}</div></div>
<div style="flex:1;background:#241A42;border-radius:34px;padding:34px 38px;display:flex;flex-direction:column;gap:22px"><span style="font-size:42px;font-weight:700">Siguientes</span>{''.join(f'<div class=f style="background:#30235A;border-radius:24px;padding:20px 26px;gap:24px;font-size:42px"><b style="color:#C9B2FF">{h}</b>{q}</div>' for h, q in (('10:00', 'Corte'), ('11:30', 'Color'), ('12:15', 'Barba')))}</div></div></div>"""

import math
_p = [(i, 150 - 42 * math.sin(i * .55) - 30 * math.sin(i * 1.7 + 1)) for i in range(25)]
LINEA = ' '.join(f'{"M" if i == 0 else "L"}{x * 58:.0f} {y:.0f}' for i, (x, y) in enumerate(_p))
VIGILA = f"""<body style="width:1640px;height:1060px;background:#0C1F20;color:#EFFFFA;padding:54px 62px;display:flex;flex-direction:column;gap:36px">
<div class=f style="justify-content:space-between"><h1 style="font-size:80px;line-height:1">Tu web, vigilada</h1><div class=f style="background:#143B34;border-radius:60px;padding:20px 40px;gap:22px;font-size:48px;font-weight:800;color:#4CF08A"><i style="width:36px;height:36px;border-radius:50%;background:#4CF08A"></i>En línea</div></div>
<div style="background:#122C2D;border-radius:36px;padding:36px 44px;flex:1;display:flex;flex-direction:column"><span style="font-size:44px;color:#A8CFC8">Lo que tarda en abrir</span><svg viewBox="0 0 1392 250" style="width:100%;flex:1" preserveAspectRatio=none><path d="{LINEA} L1392 250 L0 250Z" fill="#1E5B4E"/><path d="{LINEA}" fill=none stroke="#4CF08A" stroke-width=9 stroke-linejoin=round /></svg></div>
<div style="background:#122C2D;border-radius:36px;padding:34px 44px"><span style="font-size:44px;color:#A8CFC8">Últimos 30 días</span><div class=f style="gap:12px;margin-top:24px">{''.join(f'<i style="flex:1;height:104px;border-radius:12px;background:{"#F2C14B" if i == 11 else "#2FBF86"}"></i>' for i in range(30))}</div></div>
<div class=g style="grid-template-columns:1fr 1fr;gap:30px">{''.join(f'<div class=f style="background:#122C2D;border-radius:32px;padding:28px 38px;gap:26px;font-size:46px"><i style="width:44px;height:44px;border-radius:50%;background:#4CF08A"></i>{t}</div>' for t in ('Copia de hoy, hecha', 'Certificado, al día'))}</div>"""

PANTALLAS = {'chat': (CHAT, 780, 1640), 'app': (APP, 780, 1640), 'panel': (PANEL, 1640, 1060), 'vigila': (VIGILA, 1640, 1060)}


def fotografia(nombre):
    html, w, h = PANTALLAS[nombre]
    d = tempfile.mkdtemp()
    f = os.path.join(d, nombre + '.html')
    open(f, 'w', encoding='utf-8').write(BASE + html)
    sale = os.path.join(AQUI, 'pantallas', nombre + '.png')
    subprocess.run([CHROME, '--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', f'--user-data-dir={d}/p', f'--window-size={w},{h}', f'--screenshot={sale}', 'file:///' + f.replace('\\', '/')], check=True, capture_output=True, timeout=50)
    shutil.rmtree(d, ignore_errors=True)
    print(nombre, os.path.getsize(sale) // 1024, 'KB')


if __name__ == '__main__':
    for n in PANTALLAS:
        fotografia(n)
