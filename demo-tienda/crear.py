# Genera las páginas de las demos de tienda (una por tipo) con el mismo esqueleto: python demo-tienda/crear.py  (y después python construir.py, que pone la huella de la CSP)
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)

ESQ = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{nombre} · demo de WhatsApp con stock</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{nombre} · asistente de WhatsApp con control de stock">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://impactwere.com/marca/logo-horizontal.jpg">
<meta property="og:url" content="https://impactwere.com/{carpeta}/">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../marca/icono-32.png">
<link rel="stylesheet" href="../demo-tienda/estilo.css">
</head>
<body>
<header class="barra">
  <div class="logo" id="logo" aria-hidden="true"></div>
  <div><h1 id="nombre"></h1><div class="sub" id="sub"></div></div>
  <span class="chip">Demo con datos de ejemplo · ImpactWere</span>
  <a class="legal" href="/legal.html">Aviso legal y privacidad</a>
  <span class="hueco"></span>
  <button data-a="reiniciar">Reiniciar demo</button>
</header>
<main class="area">
  <section class="col tel" aria-label="WhatsApp del cliente">
    <div class="tel-cab"><div class="logo" id="logo2" aria-hidden="true"></div><div><b id="chatNombre"></b><small>Asistente · contesta al momento</small></div></div>
    <div class="clientes" id="clientes" aria-label="Quién escribe"></div>
    <div class="chat" id="chat" aria-live="polite"></div>
    <form id="form"><input id="texto" placeholder="Escribe un mensaje" autocomplete="off" aria-label="Mensaje"><button aria-label="Enviar">➤</button></form>
  </section>
  <section class="col" aria-label="Panel de la tienda">
    <div class="pest" id="pest" role="group" aria-label="Apartados del panel"></div>
    <div class="cont" id="cont"></div>
  </section>
</main>
<div id="toast" role="status"></div>
<script>window.TIENDA = {config};</script>
<script src="../demo-tienda/app.js"></script>
</body>
</html>
"""

def faq(claves, texto, humano=False): return {"claves": claves, "texto": texto, **({"humano": True} if humano else {})}

TIENDAS = {
 "tienda": {
  "id": "tienda", "nombre": "Tienda La Alameda", "sub": "Hogar, regalo y papelería · asistente de WhatsApp y panel con stock", "icono": "LA",
  "color": "#2f6f8f", "color2": "#1d4d66", "apartadoHoras": 48, "direccion": "Calle Mayor 12, Guadalajara",
  "desc": "Demo de ImpactWere: el asistente de WhatsApp de una tienda dice si hay stock, aparta productos para recoger y avisa cuando llega lo agotado. El panel controla el stock.",
  "info": "🕒 *Horario*: de lunes a viernes de 10:00 a 14:00 y de 17:00 a 20:30; sábados de 10:00 a 14:00.\n📍 Calle Mayor 12, Guadalajara.",
  "categorias": [
   {"id": "hogar", "nombre": "Hogar", "claves": ["hogar", "casa", "decoracion", "cocina"]},
   {"id": "regalo", "nombre": "Regalos", "claves": ["regalo", "regalos", "regalar", "detalle"]},
   {"id": "papeleria", "nombre": "Papelería", "claves": ["papeleria", "material escolar", "cuadernos", "libretas"]}],
  "productos": [
   {"id": "vela", "cat": "hogar", "nombre": "Vela aromática de lavanda", "claves": ["vela", "velas", "vela de lavanda"], "precio": 12.9, "coste": 6, "stock": 14, "minimo": 4, "reponer": 12},
   {"id": "manta", "cat": "hogar", "nombre": "Manta de punto gris", "claves": ["manta", "mantas"], "precio": 34.9, "coste": 17, "stock": 3, "minimo": 3, "reponer": 6},
   {"id": "taza", "cat": "regalo", "nombre": "Taza de cerámica pintada a mano", "claves": ["taza", "tazas"], "precio": 9.5, "coste": 4, "stock": 22, "minimo": 6, "reponer": 24},
   {"id": "tarjeta", "cat": "regalo", "nombre": "Tarjeta regalo", "claves": ["tarjeta regalo", "cheque regalo"], "precio": 25, "coste": 25, "stock": 99, "minimo": 5, "detalle": "Del importe que quieras, en tienda."},
   {"id": "agenda", "cat": "papeleria", "nombre": "Agenda 2027 semana vista", "claves": ["agenda", "agendas", "agenda 2027"], "precio": 15.9, "coste": 7.5, "stock": 0, "minimo": 5, "reponer": 20, "llega": "el jueves"},
   {"id": "estuche", "cat": "papeleria", "nombre": "Estuche escolar de tela", "claves": ["estuche", "estuches"], "precio": 8.9, "coste": 3.8, "stock": 9, "minimo": 5, "reponer": 15},
   {"id": "puzzle", "cat": "regalo", "nombre": "Puzle de 1000 piezas", "claves": ["puzle", "puzzle", "rompecabezas"], "precio": 19.9, "coste": 9, "stock": 2, "minimo": 3, "reponer": 8}],
  "faqs": [
   faq(["envio", "envios", "a domicilio", "mandais", "enviais"], "De momento no hacemos envíos: te lo apartamos y pasas a recogerlo cuando te venga bien 🙂"),
   faq(["envolver", "papel de regalo", "envuelto"], "Sí, lo envolvemos para regalo sin coste 🎁"),
   faq(["devolver", "devolucion", "cambiar", "cambio"], "Tienes 15 días para cambios o devoluciones con el tique, en tienda."),
   faq(["pagar", "tarjeta", "bizum", "efectivo"], "Se paga al recogerlo: efectivo, tarjeta o Bizum.")],
  "sugerencias": ["Hola", "¿Tenéis velas?", "Apártame 2 tazas", "¿Os quedan agendas 2027?", "¿Hacéis envíos?", "Mis pedidos"],
  "pedidosDemo": [{"tel": "600333444", "nombre": "Marcos", "producto": "manta", "cant": 1}],
  "esperaDemo": [{"tel": "600555666", "nombre": "Nerea", "producto": "agenda"}],
  "ventasDemo": [{"producto": "taza", "cant": 2, "hace": 2}, {"producto": "vela", "cant": 1, "hace": 1}]
 },
 "suplementacion": {
  "id": "suplementacion", "nombre": "NutriFuerza Suplementos", "sub": "Tienda de suplementación deportiva · asistente de WhatsApp y panel con stock", "icono": "NF",
  "color": "#cc451c", "color2": "#8f2d10", "apartadoHoras": 48, "direccion": "Avenida del Ejército 8, Guadalajara",
  "desc": "Demo de ImpactWere para tiendas de suplementación: el asistente de WhatsApp dice precio y stock de proteínas, creatina y más, aparta para recoger y avisa cuando llega lo agotado. Panel con control de stock.",
  "info": "🕒 *Horario*: de lunes a sábado de 10:00 a 14:00 y de 17:00 a 21:00.\n📍 Avenida del Ejército 8, Guadalajara (al lado del gimnasio).",
  "categorias": [
   {"id": "proteina", "nombre": "Proteínas", "claves": ["proteina", "proteinas", "whey", "batido", "batidos"]},
   {"id": "rendimiento", "nombre": "Rendimiento", "claves": ["creatina", "pre entreno", "preentreno", "pre-entreno", "rendimiento", "energia", "aminoacidos", "bcaa"]},
   {"id": "salud", "nombre": "Salud y vitaminas", "claves": ["vitaminas", "vitamina", "omega", "salud", "articulaciones"]},
   {"id": "snacks", "nombre": "Barritas y accesorios", "claves": ["barritas", "barrita", "snacks", "shaker", "accesorios"]}],
  "etiquetas": [
   {"id": "vegana", "nombre": "Productos veganos", "claves": ["vegana", "vegano", "veganas", "vegetal", "sin origen animal"]},
   {"id": "sinlactosa", "nombre": "Sin lactosa", "claves": ["sin lactosa", "lactosa", "intolerante a la lactosa"]},
   {"id": "singluten", "nombre": "Sin gluten", "claves": ["sin gluten", "celiaco", "celiaca", "gluten"]}],
  "productos": [
   {"id": "whey_choco", "cat": "proteina", "nombre": "Whey Protein 1 kg · chocolate", "claves": ["whey", "proteina de chocolate", "whey de chocolate", "whey chocolate", "proteina chocolate"], "precio": 32.9, "coste": 19, "stock": 18, "minimo": 6, "reponer": 24, "tags": ["singluten"], "detalle": "24 g de proteína por toma, 33 tomas."},
   {"id": "whey_vainilla", "cat": "proteina", "nombre": "Whey Protein 1 kg · vainilla", "claves": ["proteina de vainilla", "whey de vainilla", "whey vainilla", "vainilla"], "precio": 32.9, "coste": 19, "stock": 4, "minimo": 6, "reponer": 24, "tags": ["singluten"]},
   {"id": "isolate", "cat": "proteina", "nombre": "Whey Isolate 900 g · sin lactosa", "claves": ["isolate", "aislado", "proteina sin lactosa", "whey isolate"], "precio": 41.5, "coste": 25, "stock": 7, "minimo": 4, "reponer": 12, "tags": ["sinlactosa", "singluten"], "detalle": "90 % de proteína, apta para intolerantes a la lactosa."},
   {"id": "vegana", "cat": "proteina", "nombre": "Proteína vegana de guisante y arroz 1 kg", "claves": ["proteina vegana", "proteina vegetal", "proteina de guisante"], "precio": 34.9, "coste": 20, "stock": 0, "minimo": 3, "reponer": 10, "llega": "el viernes", "tags": ["vegana", "sinlactosa", "singluten"]},
   {"id": "creatina", "cat": "rendimiento", "nombre": "Creatina monohidrato 300 g", "claves": ["creatina", "creatina monohidrato", "creapure"], "precio": 21.9, "coste": 11, "stock": 25, "minimo": 8, "reponer": 30, "tags": ["vegana", "sinlactosa", "singluten"], "detalle": "3–5 g al día. 60–100 tomas."},
   {"id": "pre", "cat": "rendimiento", "nombre": "Pre-entreno 300 g · frutos rojos", "claves": ["pre entreno", "preentreno", "pre-entreno", "pre workout"], "precio": 27.5, "coste": 15, "stock": 6, "minimo": 4, "reponer": 12, "detalle": "Lleva cafeína: no recomendado por la tarde ni para menores."},
   {"id": "bcaa", "cat": "rendimiento", "nombre": "BCAA 2:1:1 · 250 g", "claves": ["bcaa", "aminoacidos", "aminoacidos ramificados"], "precio": 18.9, "coste": 9, "stock": 11, "minimo": 4, "reponer": 12, "tags": ["vegana"]},
   {"id": "omega", "cat": "salud", "nombre": "Omega 3 · 120 perlas", "claves": ["omega 3", "omega", "aceite de pescado"], "precio": 16.5, "coste": 8, "stock": 9, "minimo": 4, "reponer": 12},
   {"id": "multi", "cat": "salud", "nombre": "Multivitamínico deportivo · 90 cápsulas", "claves": ["multivitaminico", "multivitaminas", "vitaminas"], "precio": 14.9, "coste": 7, "stock": 13, "minimo": 5, "reponer": 15, "tags": ["vegana"]},
   {"id": "barritas", "cat": "snacks", "nombre": "Barritas proteicas · caja de 12", "claves": ["barritas", "barrita", "barritas de proteina", "barritas proteicas"], "precio": 24.9, "coste": 14, "stock": 3, "minimo": 4, "reponer": 10, "detalle": "20 g de proteína por barrita. Chocolate y avellana."},
   {"id": "shaker", "cat": "snacks", "nombre": "Shaker 700 ml", "claves": ["shaker", "mezclador", "vaso"], "precio": 6.9, "coste": 2.5, "stock": 30, "minimo": 8, "reponer": 30}],
  "faqs": [
   faq(["embarazada", "embarazo", "lactancia", "medicacion", "medicamento", "tension", "diabetes", "enfermedad", "operado", "rinon", "higado", "corazon"], "Con cualquier tema de salud (embarazo, medicación, una enfermedad…) lo primero es tu médico: nosotros no damos consejo médico 🙏 Te paso con la tienda por si quieres que te orientemos sobre el producto.", True),
   faq(["menor", "menores", "tengo 15", "tengo 16", "tengo 17", "mi hijo"], "A menores no les recomendamos pre-entrenos ni productos con cafeína. Para proteína o creatina, mejor consultarlo antes con su médico o nutricionista."),
   faq(["como se toma", "como tomo", "cuando tomo", "dosis", "cuanto tomo"], "Como orientación general: proteína, 1 toma tras entrenar o para completar el día; creatina, 3–5 g diarios todos los días, a cualquier hora. Lo que pone la etiqueta y tu nutricionista mandan."),
   faq(["es segura", "es mala", "efectos secundarios", "hace dano"], "La creatina monohidrato es de los suplementos más estudiados y en personas sanas, a 3–5 g al día, se considera segura. Si tomas medicación o tienes algún problema de salud, consúltalo antes con tu médico."),
   faq(["envio", "envios", "a domicilio", "mandais", "enviais"], "De momento no enviamos: te lo apartamos 48 h y pasas a recogerlo. Si eres socio del gimnasio de al lado, te lo pueden dejar en recepción."),
   faq(["descuento", "socios", "oferta", "promocion"], "Los socios del gimnasio tienen un 10 % de descuento enseñando el carné. Y la segunda unidad de creatina sale a mitad de precio."),
   faq(["pagar", "tarjeta", "bizum", "efectivo"], "Se paga al recogerlo: efectivo, tarjeta o Bizum.")],
  "sugerencias": ["Hola", "¿Cuánto cuesta la whey de chocolate?", "Apártame 2 creatinas", "¿Tenéis proteína vegana?", "Algo sin lactosa", "¿La creatina es segura?", "Mis pedidos"],
  "pedidosDemo": [{"tel": "600333444", "nombre": "Marcos", "producto": "isolate", "cant": 1}, {"tel": "600555666", "nombre": "Nerea", "producto": "barritas", "cant": 1}],
  "esperaDemo": [{"tel": "600555666", "nombre": "Nerea", "producto": "vegana"}],
  "ventasDemo": [{"producto": "creatina", "cant": 2, "hace": 3}, {"producto": "whey_choco", "cant": 1, "hace": 1}, {"producto": "shaker", "cant": 1, "hace": 1}]
 }
}

for carpeta, cfg in TIENDAS.items():
    os.makedirs(os.path.join(RAIZ, carpeta), exist_ok=True)
    html = ESQ.replace('{config}', json.dumps(cfg, ensure_ascii=False)).replace('{nombre}', cfg['nombre']).replace('{desc}', cfg['desc']).replace('{carpeta}', carpeta)
    with open(os.path.join(RAIZ, carpeta, 'index.html'), 'w', encoding='utf-8', newline='\n') as f: f.write(html)
    print('ok', carpeta)
