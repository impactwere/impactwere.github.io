# la ciudad a lo lejos: cerros, dos filas de tejados con sus chimeneas y antenas, y unas pocas ventanas encendidas, muy tenues. En metros de la calle (×10); nada pasa de 7 m, para no llegar al titular
# python 3d/lejos.py
import pathlib, re
from random import Random
q=Random(23)
Y=lambda z: round((10.15-z)*10,1)
n=lambda v: f'{round(v,1):g}'
def cerros(z0,amp,paso):
    pts=[(x,Y(z0+q.uniform(-amp,amp))) for x in range(0,360,paso)]; pts.append((360,pts[0][1]))      # acaba como empieza: se repite sin junta
    d=f'M0 129V{n(pts[0][1])}'
    for (a,b),(c,e) in zip(pts,pts[1:]): d+=f'C{n((a+c)/2)} {n(b)} {n((a+c)/2)} {n(e)} {c} {n(e)}'
    return d+'V129Z'
LUCES=[]
def ventanas(x,a,y,piso,cuantas):
    """las encendidas de una casa: en su rejilla de pisos, nunca sueltas por la pared"""
    cols=int((a-1.6)/2.1)
    if cols<1: return
    m=(a-(cols-1)*2.1-.8)/2
    for f in range(3):
        for k in range(cols):
            encendida=q.random()<cuantas; Y0=y+2.2+f*piso
            if encendida and Y0<61: LUCES.append(f'M{n(x+m+k*2.1)} {n(Y0)}h.8v1.3h-.8z')      # más abajo ya las tapan las casas
def fila(z0,z1,lo,hi,hitos,luces=0):
    x=0; d=f'M0 129V{n(Y((z0+z1)/2))}'; hitos=dict(hitos)
    while x<360:
        k=next((k for k in sorted(hitos) if x>=k),None)
        if k is not None:
            t,z=hitos.pop(k); y=Y(z)
            if t=='torre': d+=f'V{n(y)}h-.6v-1h.8l2.6 -7l2.6 7h.8v1h-.6V{n(Y(z0))}'; x+=5
            else: d+=f'V{n(y)}h1c0 -5 3 -7 5 -7.4v-2.4h1.4v2.4c2 .4 5 2.4 5 7.4h1V{n(Y(z0))}'; x+=13.4
            d+=f'H{n(x)}'; continue
        a=min(q.uniform(lo,hi),360-x); y=Y(q.uniform(z0,z1)); t=q.random(); s=q.uniform(1.4,2.4)
        if luces: ventanas(x,a,y,3.4,luces)
        if t<.4: d+=f'V{n(y)}l{n(a/2)} -{n(s)}L{n(x+a)} {n(y)}'                           # a dos aguas
        elif t<.55: d+=f'V{n(y)}l{n(a*.3)} -{n(s*.6)}v-1.3h1v1L{n(x+a/2)} {n(y-s)}L{n(x+a)} {n(y)}'      # a dos aguas, con chimenea
        elif t<.66: d+=f'V{n(y)}h{n(a*.6)}v-2.6h-.7v-.3h1.8v.3h-.7v2.6H{n(x+a)}'                 # plana, con antena
        elif t<.8: d+=f'V{n(y)}h{n(a*.3)}v-1.6h1.2v1.6H{n(x+a)}'                          # plana, con chimenea
        else: d+=f'V{n(y)}l1.6 -{n(s)}h{n(a-3.2)}l1.6 {n(s)}'                              # a cuatro aguas
        x+=a
    return d+'V129Z'
c=cerros(6.35,.3,40)
f1=fila(5.35,5.85,5,10,{58:('torre',6.6),196:('torre',6.35),300:('cupula',6.3)},.12)
f2=fila(4.75,5.25,7,14,{},.3)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 129" preserveAspectRatio="none"><linearGradient id="a" x1="0" x2="0" y1="42" y2="76" gradientUnits="userSpaceOnUse"><stop stop-color="#8A8ED6"/><stop offset="1" stop-color="#8A8ED6" stop-opacity="0"/></linearGradient><g fill="url(#a)"><path opacity=".2" d="{c}"/><path opacity=".3" d="{f1}"/><path opacity=".34" d="{f2}"/></g><path fill="#FFD9A0" opacity=".5" d="{''.join(LUCES)}"/></svg>
'''
# va escrita en css/barrio.css, no como archivo aparte: así sale con el primer dibujo (suelta llegaba la última y retrasaba la portada)
en = svg.strip().replace('"', "'").replace('%', '%25').replace('#', '%23').replace('<', '%3C').replace('>', '%3E')
css = pathlib.Path(__file__).resolve().parent.parent / 'css/barrio.css'
t = css.read_bytes().decode('utf-8')
nuevo, n = re.subn(r'(/\* lejos: la escribe 3d/lejos\.py \*/\r?\n).*?(\r?\n)', lambda m: m[1] + '.c-plano::before{background-image:url("data:image/svg+xml,' + en + '")}' + m[2], t, count=1, flags=re.S)
assert n == 1, 'falta la marca «lejos» en css/barrio.css'
css.write_bytes(nuevo.encode('utf-8')); print(len(en), 'letras')
