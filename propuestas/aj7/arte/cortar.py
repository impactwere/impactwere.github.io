# Recorta las hojas de iconos que hizo ChatGPT (negro sobre blanco) en iconos sueltos con transparencia,
# para que la web los tiña con el color de la marca (CSS mask), y optimiza las dos imágenes de ambiente.
#   python propuestas/aj7/arte/cortar.py
import os
from PIL import Image, ImageOps

AQUI = os.path.dirname(os.path.abspath(__file__))
SAL = os.path.join(AQUI, "i")
os.makedirs(SAL, exist_ok=True)

HOJAS = {
    "hoja-1-categorias.png": (4, 128, "proteina creatina preentreno capsulas gainer gel mujer vitaminas salud avena tirantes cinturon plan shaker barrita crema"),
    "hoja-2-objetivos.png": (4, 128, "musculo grasa rendir descanso comer mancuerna barra kettlebell disco banco sentadilla pesomuerto culturista correr diana constancia"),
    "hoja-3-compra.png": (4, 128, "envio preparado tienda tarjeta bizum paypal reembolso transferencia seguro devolucion chat persona mapa reloj avisame oferta"),
    "hoja-4-criterio.png": (4, 128, "lonecesitas balanza etiqueta cacito agua omega vegetal sinlactosa singluten escucha trato medalla laurel estrella trofeo consejo"),
    "hoja-5-siluetas.png": (2, 720, "sil-biceps sil-arrancada sil-sentadilla sil-agarre"),
}

def cortar(hoja, n, lado, nombres):
    im = Image.open(os.path.join(AQUI, hoja)).convert("L")
    W, H = im.size; cw, ch = W // n, H // n
    for i, nombre in enumerate(nombres.split()):
        x, y = (i % n) * cw, (i // n) * ch
        celda = im.crop((x, y, x + cw, y + ch))
        tinta = ImageOps.invert(celda)                      # negro -> opaco
        caja = tinta.point(lambda v: 255 if v > 60 else 0).getbbox()
        if not caja: raise SystemExit(f"{hoja}: casilla {i + 1} vacía")
        tinta = tinta.crop(caja)
        m = max(tinta.size); pad = round(m * 0.04)
        cuadro = Image.new("L", (m + 2 * pad, m + 2 * pad), 0)
        cuadro.paste(tinta, ((m - tinta.size[0]) // 2 + pad, (m - tinta.size[1]) // 2 + pad))
        cuadro = cuadro.resize((lado, lado), Image.LANCZOS)
        rgba = Image.new("RGBA", cuadro.size, (0, 0, 0, 0)); rgba.putalpha(cuadro)
        rgba.save(os.path.join(SAL, f"{nombre}.png"), optimize=True)
    print(hoja, "->", len(nombres.split()), "iconos")

for hoja, (n, lado, nombres) in HOJAS.items():
    cortar(hoja, n, lado, nombres)

fondo = Image.open(os.path.join(AQUI, "fondo-portada.png")).convert("RGB")
fondo.thumbnail((1920, 1080)); fondo.save(os.path.join(AQUI, "fondo-portada.jpg"), quality=78, optimize=True, progressive=True)
bote = Image.open(os.path.join(AQUI, "producto-sin-foto.png")).convert("RGB")
bote.thumbnail((600, 600)); bote.save(os.path.join(AQUI, "producto-sin-foto.jpg"), quality=84, optimize=True)
print("fotos optimizadas")
