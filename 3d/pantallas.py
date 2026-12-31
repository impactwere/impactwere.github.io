"""Las pantallas que se ven dentro de los renders (el móvil, el panel, la vigilancia): son HTML nuestro fotografiado, con datos inventados
de los negocios de ejemplo. Las letras van grandes porque en la página la pantalla mide unos 500 px.

  python 3d/pantallas.py        → 3d/pantallas/*.png   (las usa pantalla() en 3d/detalle.py)
"""
import os, subprocess, sys, tempfile, shutil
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

DM = """<body style="width:780px;height:1640px;background:#fff;color:#1B1220;display:flex;flex-direction:column">
<div class=f style="padding:96px 40px 30px;gap:26px;border-bottom:3px solid #EFE6EC"><div style="width:112px;height:112px;border-radius:50%;padding:8px;background:linear-gradient(45deg,#F9B233,#E4405F 55%,#8A3AB9)"><div style="width:100%;height:100%;border-radius:50%;background:#3A0D26;color:#FBE3EF;display:grid;place-items:center;font:800 52px B;border:6px solid #fff">M</div></div>
<div><b style="font-size:52px;display:block;line-height:1.05">malva.peluqueria</b><span style="font-size:36px;color:#7C6B78">Asistente automático</span></div></div>
<div style="flex:1;padding:44px 34px;display:flex;flex-direction:column;gap:30px">
<div style="align-self:flex-end;width:62%;border-radius:40px;overflow:hidden;background:#F1E7EE"><div style="height:330px;background:linear-gradient(160deg,#F6C9A4,#C8568E 60%,#3A0D26)"></div><span style="display:block;padding:20px 30px;font-size:36px;color:#5E4C59">Tu foto de ayer</span></div>
<p class="m y">¿Cuánto cuesta este color?</p><p class=m>Desde 45 €, con lavado y peinado.</p><p class=m>¿Te busco hueco esta semana?</p></div>
<div class=f style="padding:26px 34px 60px"><div style="flex:1;height:96px;border-radius:48px;border:3px solid #E3D8DF;color:#8B7C87;padding:20px 40px;font-size:40px">Mensaje</div></div>
<style>.m{background:#F1E7EE;border-radius:12px 40px 40px 40px;padding:28px 36px;width:82%}.y{align-self:flex-end;color:#fff;background:linear-gradient(90deg,#8A3AB9,#E4405F);border-radius:40px 12px 40px 40px}</style>"""

_ICONOS = [('#3E7BE0', ''), ('#F2B632', ''), ('#38A66B', ''), ('#8F6BE8', ''), ('#E8772E', ''), ('#C8568E', ''), ('#5A6C8F', ''), ('#2FA7B5', '')]
INICIO = f"""<body style="width:780px;height:1640px;background:linear-gradient(170deg,#4A1A4F,#A83A72 58%,#F2A27C);color:#fff;padding:150px 52px 0;position:relative">
<b style="font-size:176px;line-height:1;display:block;text-align:center">17:30</b><span style="display:block;text-align:center;font-size:46px;opacity:.9;margin-bottom:96px">jueves, 14 de enero</span>
<div class=g style="grid-template-columns:repeat(3,1fr);gap:54px 44px;justify-items:center">{''.join(f'<div style="width:176px;height:176px;border-radius:46px;background:{c};opacity:.55"></div>' for c, _ in _ICONOS[:4])}
<div style="text-align:center"><div style="width:190px;height:190px;border-radius:50px;background:#3A0D26;color:#FBE3EF;display:grid;place-items:center;font:800 112px B;box-shadow:0 0 0 12px #fff">M</div><b style="font-size:46px;display:block;margin-top:26px">Malva</b></div>
{''.join(f'<div style="width:176px;height:176px;border-radius:46px;background:{c};opacity:.55"></div>' for c, _ in _ICONOS[4:])}</div>
<div class=f style="position:absolute;left:40px;right:40px;bottom:44px;height:200px;border-radius:60px;background:#ffffff3d;justify-content:space-around">{''.join(f'<div style="width:130px;height:130px;border-radius:36px;background:#ffffff{o}"></div>' for o in ('aa', '88', 'aa', '88'))}</div>"""

# la web que pide rescate: de las de antes, con su contador y su cartel de obras
VIEJA = """<body style="width:1640px;height:910px;background:#B9BEC4;color:#222;font:400 36px 'Times New Roman',serif">
<div style="background:#0000A8;color:#FFFF66;padding:20px 40px;font:700 74px 'Times New Roman',serif;text-align:center">*** BIENVENIDO A NUESTRA WEB ***</div>
<div style="display:flex;height:640px"><div style="width:330px;background:#8D939B;padding:26px;display:flex;flex-direction:column;gap:18px">""" + ''.join(f'<div style="background:#D4D0C8;border:6px outset #fff;padding:12px;text-align:center;color:#0000C0;text-decoration:underline">{x}</div>' for x in ('Inicio', 'Empresa', 'Fotos (3)', 'Tarifas 2011', 'E-mail')) + """</div>
<div style="flex:1;padding:36px 44px"><p style="color:#B00000;font-weight:700;font-size:56px">¡¡¡ Página en construcción !!!</p><p style="margin-top:20px;font-size:38px">Última actualización: marzo de 2011</p>
<div style="margin-top:26px;display:flex;gap:26px"><div style="width:430px;height:270px;border:5px solid #777;background:#fff;color:#888;font-size:34px;padding:16px">&#9746; foto_local_2.bmp</div><div style="flex:1;font-size:36px;line-height:1.3">Para pedir cita, envíe un fax o descargue el <u style="color:#0000C0">formulario.doc</u></div></div></div></div>
<div style="background:#0000A8;color:#fff;padding:18px 40px;display:flex;justify-content:space-between;font-size:36px"><span>Optimizada para 800 x 600</span><span style="background:#000;color:#3f3;padding:0 18px;font-family:monospace">visitas 000417</span></div>"""

# rescate-de-webs.html: el taller de ejemplo (Motor Henares, inventado) con la web que tendría en 2011. Se compara con previa/taller.webp y previa/taller-m1.webp
ANTES_CSS = """<style>body{background:#fff;font:400 17px/1.35 'Times New Roman',serif;color:#111}.w{width:1000px;background:#E4E4DC;border-inline:3px solid #7A7A7A}.t{background:linear-gradient(#1B2F8C,#0A1550);color:#FFE600;text-align:center;padding:16px;font:700 46px 'Times New Roman',serif;font-style:italic}
.q{background:#CC0000;color:#fff;padding:5px 12px;font:700 17px Arial}.m{width:190px;padding:12px;background:#C9CBD6;display:flex;flex-direction:column;gap:8px}.m a{display:block;background:#DAD7CC;border:3px outset #fff;padding:6px;text-align:center;color:#0000C0;text-decoration:underline;font:700 15px Arial}
.f{width:260px;height:170px;background:#fff;border:2px inset #888;color:#777;font:15px Arial;padding:8px}.v{background:#000;color:#3F3;font:700 18px monospace;padding:2px 10px}</style>"""
ANTES_WEB = ANTES_CSS + """<div class=w><div class=t>~ TALLERES MOTOR HENARES ~</div><div class=q>&gt;&gt; BIENVENIDOS A NUESTRA PAGINA WEB &lt;&lt; &nbsp; Nuevo horario de verano 2011 !!!</div>
<div style="display:flex"><div class=m><a>INICIO</a><a>EMPRESA</a><a>SERVICIOS</a><a>GALERIA</a><a>LIBRO DE VISITAS</a><a>ENLACES</a><a>CONTACTO</a><div style="margin-top:14px;text-align:center;font:14px Arial">Visitas:<br><span class=v>000417</span></div></div>
<div style="flex:1;padding:20px 26px;min-height:560px"><p style="color:#B00000;font-size:30px;font-weight:700;text-align:center">Pagina en construccion</p>
<p style="margin-top:14px">Somos una empresa con mas de 20 a&ntilde;os de experiencia en el sector de la automocion que ofrece a sus clientes una amplia gama de servicios con la maxima calidad, profesionalidad y seriedad.</p>
<div style="display:flex;gap:18px;margin:18px 0"><div class=f>&#9746; IMG_0032.bmp</div><div class=f>&#9746; taller_nuevo(2).jpg</div></div>
<p><b>Para pedir cita</b> imprima el <u style="color:#0000C0">formulario.doc</u>, rellenelo y envielo por fax.</p><p style="margin-top:12px"><b>Precios:</b> consultar en el taller.</p>
<p style="margin-top:26px;text-align:center;font-size:14px;color:#555">Pagina optimizada para Internet Explorer 6 y 800 x 600</p></div></div></div>"""
ANTES_ANCHA = '<body style="width:1440px;height:756px;display:flex;justify-content:center;background:#8FA3C4">' + ANTES_WEB
# en el móvil, una web de antes sale entera y diminuta: hay que ampliarla con los dedos
ANTES_MOVIL = '<body style="width:780px;height:1386px;background:#8FA3C4"><div style="zoom:.78">' + ANTES_WEB + '</div>'

PANTALLAS = {'chat': (CHAT, 780, 1640), 'app': (APP, 780, 1640), 'panel': (PANEL, 1640, 1060), 'vigila': (VIGILA, 1640, 1060),
             'dm': (DM, 780, 1640), 'inicio': (INICIO, 780, 1640), 'vieja': (VIEJA, 1640, 910),
             'antes': (ANTES_ANCHA, 1440, 756), 'antes-m': (ANTES_MOVIL, 780, 1386)}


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
    for n in sys.argv[1:] or PANTALLAS:      # solo las que se digan, o todas
        fotografia(n)
