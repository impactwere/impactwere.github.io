# Pasa los productos de 3d/productos.py a las tiendas de ejemplo: tiendas/<tienda>/fotos/<producto>.webp, recortados y con su sombra.
#   python 3d/productos-web.py <carpeta> [lado]      y después  python tiendas/crear.py  (las pone él solo si encuentra el archivo)
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

DIR, LADO = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 560; RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); n = peso = 0
t = np.minimum(1, np.minimum(np.arange(LADO), np.arange(LADO)[::-1]) / (LADO * .075)); borde = np.minimum.outer(t, t); borde = borde * borde * (3 - 2 * borde)   # la sombra se apaga antes del canto: si no, se ve el corte
def limpia(im):
    """el quitarruidos de Blender no toca la transparencia: el grano del vidrio y de la sombra se alisa aquí, sin tocar los bordes"""
    q = im.getchannel('A').point(lambda v: 255 if 3 < v < 250 else 0).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(3)); n = np.array(im).astype(float); pre = n.copy(); pre[..., :3] *= n[..., 3:] / 255
    s = np.stack([np.array(Image.fromarray(pre[..., c].round().astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.6))) for c in range(4)], -1).astype(float); s[..., :3] = np.clip(s[..., :3] * 255 / np.maximum(s[..., 3:], 1), 0, 255)
    k = np.array(q.filter(ImageFilter.GaussianBlur(1)))[..., None] / 255; return Image.fromarray((n * (1 - k) + s * k).round().astype('uint8'))
for p in json.load(open(f'{DIR}/productos.json', encoding='utf8')):
    f = f'{DIR}/png/{p["id"]}.png'
    if not os.path.exists(f): print('falta', p['id']); continue
    im = limpia(Image.open(f).convert('RGBA')); im = np.array(im.resize((LADO, LADO), Image.LANCZOS)).astype(float); solido = np.clip((im[..., 3] - 200) / 55, 0, 1); im[..., 3] *= np.maximum(borde, solido)
    d = f'{RAIZ}/tiendas/{p["tienda"]}/fotos'; os.makedirs(d, exist_ok=True); s = f'{d}/{p["id"]}.webp'; Image.fromarray(im.round().astype('uint8')).save(s, quality=84, alpha_quality=80, method=6); n += 1; peso += os.path.getsize(s)
donde = json.load(open(f'{DIR}/portadas.json')) if os.path.exists(f'{DIR}/portadas.json') else {}
for t, z in donde.items():
    im = limpia(Image.open(f'{DIR}/png/portada-{t}.png').convert('RGBA')); W, H = im.size; a = np.array(im.getchannel('A')); ys = np.where((a > 200).any(1))[0]; y0, y1 = max(0, ys[0] - H // 50), min(H, ys[-1] + H // 14)
    g = np.array(im).astype(float); r = lambda n, k: np.minimum(1, np.arange(n) / (n * k)); s = lambda v: v * v * (3 - 2 * v); mx = s(np.minimum(r(W, .05), r(W, .05)[::-1])); my = np.ones(H); k = y1 - y0; my[y0:y1] = s(np.minimum(1, np.arange(k)[::-1] / (k * .09)))
    g[..., 3] *= np.maximum(np.outer(my, mx), np.clip((g[..., 3] - 200) / 55, 0, 1)); im = Image.fromarray(g.round().astype('uint8')).crop((0, y0, W, y1)); d = f'{RAIZ}/tiendas/{t}/fotos'; os.makedirs(d, exist_ok=True)
    im.save(f'{d}/portada.webp', quality=86, alpha_quality=80, method=6); m = 780; im.resize((m, round(m * im.size[1] / W)), Image.LANCZOS).save(f'{d}/portada-m.webp', quality=80, alpha_quality=75, method=6)
    json.dump({'w': W, 'h': im.size[1], 'm': m, 'donde': {q: [x, round((y * H / 100 - y0) / k * 100, 1), w, round(h * H / k, 1)] for q, (x, y, w, h) in z.items()}}, open(f'{d}/portada.json', 'w')); print('portada', t, im.size, os.path.getsize(f'{d}/portada.webp') // 1024, 'KB ·', os.path.getsize(f'{d}/portada-m.webp') // 1024, 'KB en el móvil')
print(n, 'productos ·', round(peso / 1024), 'KB ·', round(peso / 1024 / max(1, n), 1), 'KB cada uno')
