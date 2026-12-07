# Genera las tiendas de ejemplo (tienda + panel) con el mismo motor:  python tiendas/crear.py
#   propuestas/aj7/      propuesta para AJ7 Fitness con su catálogo real (datos/aj7-productos.json, sacado de su web)
#   tiendas/<id>/        plantillas: suplementos, moda, perfumeria, alimentacion
#   tiendas/index.html   galería con todos los ejemplos
import json, os, re, html
from legal import paginas_legales
import hashlib
def V(nombre):
    """?v=<huella del archivo>: el navegador pide el archivo nuevo en cuanto cambia (GitHub Pages guarda 10 min en caché)."""
    try: return "?v=" + hashlib.sha1(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "motor", nombre), "rb").read()).hexdigest()[:8]
    except OSError: return ""

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
e = html.escape

ICONO = lambda c, prof: c["logo"] if c.get("propuesta") and c.get("logo") else f"{prof}marca/icono-32.png"  # una tienda de cliente lleva su propio icono
def faq(claves, texto, **mas): return {"claves": claves, "texto": texto, **mas}

# ------------------------------------------------------------------ AJ7 Fitness (catálogo real)
CATS_AJ7 = [  # (prefijo en su web, id, nombre, claves del asistente, descripción)
    ("133-", "planes", "Planes personalizados", ["plan", "planes", "rutina", "rutinas", "entrenamiento personalizado", "dieta", "asesoria"], "Rutina de entrenamiento hecha para ti por el equipo de AJ7 Fitness."),
    ("117-", "ropa", "Ropa y accesorios", ["ropa", "camiseta", "camisetas", "guantes", "cinturon", "shaker", "straps", "accesorios", "moda"], "Moda AJ7 Fitness y accesorios para entrenar."),
    ("20-", "proteinas", "Proteínas", ["proteina", "proteinas", "whey", "iso", "isolate", "aislado", "caseina", "batido"], "Aislados, concentrados, caseínas, veganas y proteína bovina."),
    ("16-", "creatinas", "Creatinas", ["creatina", "creatinas", "creapure", "kre alkalyn", "monohidrato"], "Monohidrato Creapure®, Kre-Alkalyn y creatinas con sabor."),
    ("26-", "preentrenos", "Pre-entrenos", ["pre entreno", "preentreno", "pre entrenos", "pre workout", "cafeina", "oxido nitrico"], "Con y sin estimulantes."),
    ("15-", "aminoacidos", "Aminoácidos", ["aminoacidos", "bcaa", "bcaas", "glutamina", "eaa", "esenciales", "citrulina", "beta alanina", "arginina"], "BCAA, glutamina, esenciales y precursores."),
    ("14-", "gainers", "Gainers", ["gainer", "gainers", "ganador de peso", "carbohidratos", "amilopectina", "subir de peso"], "Fórmulas 50/50, carbohidratos y ganadores de peso."),
    ("30-", "endurance", "Endurance", ["geles", "gel", "isotonico", "sales", "recuperador", "resistencia", "endurance", "running", "ciclismo", "correr", "corro", "10k", "maraton", "maratones", "media maraton", "carrera", "trail", "triatlon", "bici", "spinning", "ciclo indoor"], "Geles, isotónicos, sales y recuperadores."),
    ("23-", "mujer", "Especial mujer", ["mujer", "quemador", "quemadores", "carnitina", "l carnitina", "reductor", "drenante"], "Quemadores, L-carnitina y productos pensados para ella."),
    ("22-", "vitaminas", "Vitaminas y minerales", ["vitamina", "vitaminas", "minerales", "magnesio", "multivitaminico", "vitamina d", "zinc"], "Multivitamínicos, vitamina D, magnesio y más."),
    ("110-", "salud", "Salud y bienestar", ["salud", "omega", "omega 3", "colageno", "probioticos", "dormir", "sueno", "melatonina", "articulaciones", "ashwagandha", "higado"], "Digestivo, descanso, articulaciones y bienestar general."),
    ("100-", "alimentacion", "Alimentación saludable", ["avena", "harina de avena", "crema de arroz", "crema de cacahuete", "barritas", "barrita", "salsas", "sirope", "siropes", "galletas", "comida fit", "tortitas"], "Harinas de avena, cremas, barritas, salsas y siropes sin azúcar."),
]
EXPLICA_AJ7 = {
    "proteinas": "comida en polvo para llegar a la proteína del día cuando con la dieta no llegas. No engorda ni hace milagros por sí sola.",
    "creatinas": "ayuda a rendir más en esfuerzos cortos e intensos (alguna repetición más, algo más de fuerza). 3–5 g al día, todos los días.",
    "preentrenos": "se toman antes de entrenar para tener más energía y concentración. Casi todos llevan cafeína; si no la tomas o te sienta mal, hay opciones sin estimulantes.",
    "aminoacidos": "BCAA, glutamina y similares son «trozos» de proteína. Si ya llegas a tu proteína diaria, aportan poco; tienen más sentido en entrenos largos o en ayunas.",
    "gainers": "batidos con muchos hidratos y algo de proteína para quien no consigue comer lo suficiente para subir de peso. Si lo que quieres es solo proteína, no es esto.",
    "endurance": "geles, sales e isotónicos para reponer energía y sales en esfuerzos largos (carrera, bici). Los geles se toman durante el esfuerzo, con agua.",
    "vitaminas": "cubren lo que a veces no llega con la dieta (vitamina D, magnesio, zinc…). No sustituyen a comer bien.",
}
SIN_FOTO_AJ7 = {"98", "96", "5", "212", "12"}
ICONO_CAT_AJ7 = {"planes": "plan", "ropa": "tirantes", "proteinas": "proteina", "creatinas": "creatina", "preentrenos": "preentreno", "aminoacidos": "capsulas", "gainers": "gainer", "endurance": "gel", "mujer": "mujer", "vitaminas": "vitaminas", "salud": "salud", "alimentacion": "avena"}
CLAVES_AJ7 = [  # (patrón en el nombre, formas en que lo pide la gente)
    (r"collagen|colageno|colágeno|hialur", ["articulaciones", "tendones", "colageno", "piel"]),
    (r"melatonina", ["dormir", "insomnio", "sueno"]),
    (r"magnes", ["calambres", "magnesio"]),
    (r"cafe[ií]na vitobest", ["cafeina en pastillas", "pastillas de cafeina", "capsulas de cafeina"]),
    (r"diet shake", ["sustituir la cena", "sustituir una comida", "sustitutivo", "batido saciante"]),
    (r"elite salts|salts", ["sales", "electrolitos", "calambres"]),
    (r"geles sis", ["geles", "gel energetico", "maraton", "media maraton"]),
    (r"shaker", ["mezclador", "vaso batidos", "botella"]),
    (r"peanut", ["cacahuete", "crema de cacahuete"]),
    (r"recovery|recopro|recuperador|rego", ["recuperarme", "recuperacion", "recuperar", "despues de entrenar", "post entreno", "postentreno"]),
    (r"barrita", ["barrita", "barritas proteicas", "snack"]),
    (r"crealuxe", ["capsulas", "creatina en capsulas"]),
    (r"cintur", ["cinturon lumbar", "faja"]),
    (r"straps|agarre", ["straps", "peso muerto", "correas"]),
]
ORDEN_AJ7 = ["proteinas", "creatinas", "preentrenos", "aminoacidos", "gainers", "endurance", "mujer", "vitaminas", "salud", "alimentacion", "ropa", "planes"]  # orden en la tienda
MARCAS = ["GN Nutrition", "Vitobest", "Amix", "BIG", "Life Pro", "LifePro", "IO Genix", "Iogenix", "American Nutrition", "Pro Nutrition", "Sauzero", "Servivita", "Gorila", "Harlems", "Cacaolat", "Conguitos", "Dynamix", "Competition", "Minidona", "Greenday", "SIS", "Blackmax", "Vulco", "NPRO"]

def slug_foto(t):
    import unicodedata
    t = unicodedata.normalize("NFKD", str(t)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:60]

def fotos_mejoradas(out, carpeta_web):
    """Foto principal en fotos/<id>.(webp|jpg|png) y una por opción en fotos/<id>/<opción>.(webp|jpg|png)."""
    base = os.path.join(os.path.dirname(AQUI), carpeta_web, "fotos")
    if not os.path.isdir(base): return 0
    n = 0
    def busca(ruta):
        for ext in ("webp", "jpg", "png"):
            if os.path.exists(f"{ruta}.{ext}"): return ext
    for p in out:
        ext = busca(os.path.join(base, p["id"]))
        if ext: p["img"] = p["grande"] = f'fotos/{p["id"]}.{ext}'; n += 1
        if p.get("variantes"):
            fv = {}
            for o in p["variantes"]["opciones"]:
                e2 = busca(os.path.join(base, p["id"], slug_foto(o)))
                if e2: fv[o] = f'fotos/{p["id"]}/{slug_foto(o)}.{e2}'; n += 1
            if fv: p["variantes"]["fotos"] = fv
    return n

def aj7_productos():
    crudo = json.load(open(os.path.join(AQUI, "datos", "aj7-productos.json"), encoding="utf-8"))
    det = json.load(open(os.path.join(AQUI, "datos", "aj7-detalles.json"), encoding="utf-8"))
    out = []
    for p in crudo:
        cat = next((cid for pref, cid, *_ in CATS_AJ7 if any(c.startswith(pref) for c in p["cats"])), None)
        if not cat: continue
        partes = [x.strip() for x in p["nombre"].split("|")]
        nombre = partes[0] + (f" · {partes[1]}" if len(partes) > 1 and re.search(r"\d", partes[1]) else "")
        nombre = re.sub(r"\s+", " ", nombre).strip()
        if nombre.isupper() or sum(c.isupper() for c in nombre) > len(nombre) * 0.6:  # todo en mayúsculas: se suaviza
            nombre = " ".join(w.lower() if w.lower() in ("de", "y", "con", "sin", "en", "la", "el", "para", "del") and i else w if (w.isupper() and len(w) <= 4) or any(ch.isdigit() for ch in w) else w.capitalize() for i, w in enumerate(nombre.split()))
        t = nombre.lower()
        marca = next((m for m in MARCAS if m.lower() in p["nombre"].lower()), "")
        marca = {"LifePro": "Life Pro", "Iogenix": "IO Genix"}.get(marca, marca)
        obj = {"proteinas": ["musculo"], "creatinas": ["musculo", "rendimiento"], "gainers": ["musculo"], "preentrenos": ["rendimiento"], "aminoacidos": ["rendimiento", "musculo"],
               "endurance": ["rendimiento"], "vitaminas": ["salud"], "salud": ["salud"], "alimentacion": ["comer"]}.get(cat, [])
        if re.search(r"thermo|lipidrol|carnitin|quemad|fat burner|diet shake|cla\b", t): obj = ["definir"]
        d = {"id": f"p{p['id']}", "cat": cat, "nombre": nombre, "precio": p["precio"], "img": p["img"], "grande": p.get("grande") or p["img"], "objetivos": obj}
        if p["id"] in SIN_FOTO_AJ7: d["img"] = d["grande"] = "arte/producto-sin-foto.jpg"  # en su web salen con «Nueva imagen próximamente»
        if not marca and re.search(r"nitrox therapy|l-arginina en polvo|beta alanine polvo|citrulina malato polvo|diet shake|hyaluronic & collagen", t): marca = "BioTech USA"
        if marca: d["marca"] = marca
        if len(partes) > 1: d["detalle"] = " · ".join(x for x in partes[1:] if x)
        x = det.get(p["id"], {})
        if x.get("d") and len(x["d"]) > 25:
            t2 = x["d"]; d["detalle"] = t2[0].upper() + t2[1:].lower() if t2.isupper() else t2
        ops = [o[0].upper() + o[1:].lower() if o.isupper() else o for o in x.get("ops", [])]
        if len(ops) >= 2: d["variantes"] = {"nombre": (x.get("var") or "Sabor").capitalize(), "opciones": ops[:12]}
        if p.get("antes") and p["antes"] > p["precio"]: d["antes"] = p["antes"]
        if any("Nuevo" in f for f in p.get("flags", [])): d["nuevo"] = True
        if cat == "planes": d["servicio"] = True; d["detalle"] = "Rutina personalizada según tu nivel, tu objetivo y los días que entrenas. Te la prepara el equipo de AJ7 Fitness."
        if cat == "ropa" and "camiseta" in t: d["variantes"] = {"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}
        if re.search(r"premium isolate 100% 2kg|creapure monohidrato 500g|premium whey 100% 2kg", t): d["destacado"] = True
        cl = [c for rx, cs in CLAVES_AJ7 if re.search(rx, t) for c in cs]
        if cl: d["claves"] = cl
        out.append(d)
    iso = next((x for x in out if "iso american nutrition" in x["nombre"].lower()), out[0])
    out.append({"id": "pack-def", "cat": "proteinas", "nombre": "Pack Definición · Proteína ISO 90 % + Creatina Creapure", "precio": 90.0, "antes": 116.0, "img": iso["img"], "grande": iso["grande"], "marca": "American Nutrition",
                "objetivos": ["definir", "musculo"], "destacado": True, "claves": ["pack definicion", "pack", "pack de definicion"], "detalle": "Proteína ISO 90 % y creatina Creapure juntas, con shaker de regalo y envío gratis. El pack de vuestro Instagram."})
    out.sort(key=lambda x: (not x.get("destacado"), ORDEN_AJ7.index(x["cat"]), not x.get("nuevo")))
    return out

AJ7 = {
    "id": "aj7", "carpeta": "propuestas/aj7", "gestion": "propuestas/aj7-gestion", "nombre": "AJ7 Fitness", "marcaCorta": "AJ7", "prefijo": "AJ", "sub": "Suplementación deportiva · Guadalajara",
    "logo": "https://aj7fitness.com/img/demo4-logo-1587672960.jpg", "propuesta": True, "noindex": True,
    "titulo": "AJ7 Fitness Guadalajara | Suplementación deportiva, envío en 24-48 h y planes personalizados",
    "desc": "Proteínas, creatina, pre-entrenos y alimentación fit en Guadalajara. Envío en 24-48 h, gratis desde 29,90 €, y recogida en tienda. Asesoramiento real desde 2016.",
    "marca": True,
    "fuentes": "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Archivo:wght@400;500;600;700;800&family=Space+Mono:wght@700&display=swap",
    "tema": {"--marca": "#1b9ae3", "--marca2": "#4bb4f0", "--sobre-marca": "#04121f", "--tinta": "#070b14", "--suave": "#566176", "--fondo": "#ffffff", "--capa": "#f0f4f9", "--linea": "#dde4ee", "--radio": "6px",
             "--f-titulo": "'Bebas Neue',Impact,sans-serif", "--f-texto": "Archivo,system-ui,sans-serif", "--t-peso": "400", "--t-caja": "uppercase", "--t-espacio": ".01em",
             "--cab-fondo": "#04060c", "--cab-tinta": "#ffffff", "--hero-fondo": "#070b14", "--hero-tinta": "#ffffff", "--hero-acento": "#1b9ae3"},
    "panelTema": {"--marca": "#1b9ae3", "--marca2": "#4bb4f0", "--sobre-marca": "#04121f", "--fondo": "#060a12", "--capa": "#0e1624", "--linea": "#1e2a3f", "--tinta": "#eef3fb", "--suave": "#93a2ba", "--barra": "#03060c", "--sobre-tinta": "#070b14"},
    "hero": {"kicker": "Suplementación deportiva · Guadalajara", "eco": "AJ7", "h1": "Te decimos qué necesitas, <em>y qué no</em>",
             "p": "Suplementación deportiva con envíos a toda España y tienda física en Guadalajara. Te escuchamos antes de venderte.",
             "fondo": "/propuestas/aj7/arte/fondo-portada.jpg", "cta": ["Ver el catálogo", "#catalogo"], "cta2": "¿Qué tomar según tu meta?", "datos": [], "barras": ["Mándanos tu objetivo", "Te decimos qué necesitas", "Sin coste y sin cita"]},
    "textos": {"todo": "Todo el catálogo"},
    "direccion": "Bulevar del Alto Tajo, 2 · 19005 Guadalajara", "telefono": "949 028 282", "whatsapp": "624 025 626", "email": "info@aj7fitness.com", "icoBase": "/propuestas/aj7/arte/i/", "sinFoto": "arte/producto-sin-foto.jpg", "iconosPago": {"tarjeta": "tarjeta", "bizum": "bizum", "paypal": "paypal", "reembolso": "reembolso", "transferencia": "transferencia", "mrw": "envio", "tienda": "tienda"},
    "menu": [{"id": "g-proteinas", "icono": "proteina", "nombre": "Proteínas y gainers", "cats": ["proteinas", "gainers"], "descripcion": "Aislados, concentrados, caseínas, veganas y ganadores de peso."},
             {"id": "g-creatinas", "icono": "cacito", "nombre": "Creatina y aminos", "cats": ["creatinas", "aminoacidos"], "descripcion": "Creatina Creapure®, BCAA, glutamina y aminoácidos esenciales."},
             {"id": "preentrenos", "icono": "preentreno", "nombre": "Pre-entreno", "cats": ["preentrenos"]}, {"id": "endurance", "icono": "gel", "nombre": "Endurance", "cats": ["endurance"]}, {"id": "mujer", "icono": "mujer", "nombre": "Mujer", "cats": ["mujer"]},
             {"id": "g-salud", "icono": "salud", "nombre": "Salud y vitaminas", "cats": ["vitaminas", "salud"], "descripcion": "Vitaminas, minerales, omega 3, descanso, articulaciones y digestión."},
             {"id": "alimentacion", "icono": "avena", "nombre": "Alimentación", "cats": ["alimentacion"]}, {"id": "ropa", "icono": "tirantes", "nombre": "Ropa", "cats": ["ropa"]}, {"id": "planes", "icono": "plan", "nombre": "Rutinas", "cats": ["planes"]}],
    "cupones": [{"codigo": "AJ7-10", "pct": 10, "nota": "Clientes con descuento del 10 %"}, {"codigo": "VUELTAALGYM", "pct": 10, "nota": "Promo vuelta al gym (Instagram)", "caduca": "2027-01-31"}],
    "pestanas": True, "marcasDest": ["GN Nutrition", "Vitobest", "Amix", "BIG", "Life Pro", "IO Genix", "American Nutrition", "Pro Nutrition", "Sauzero", "Gorila"], "fotoFondo": "/propuestas/aj7/arte/fondo-portada.jpg",
    "instagram": [
        {"u": "aj7.fitness", "corto": "AJ7", "nombre": "AJ7 Fitness Guadalajara", "avatar": "logo",
         "cifras": [["18", "publicaciones"], ["490", "seguidores"], ["166", "seguidos"]],
         "bio": ["Suplementación deportiva con envíos a toda España", "Te decimos qué necesitas, y qué no", "Tienda física en Guadalajara"],
         "posts": ["/propuestas/aj7/arte/ig/post1.jpg", "/propuestas/aj7/arte/ig/post2.jpg", "/propuestas/aj7/arte/ig/post3.jpg", "/propuestas/aj7/arte/ig/post4.jpg"],
         "enlaces": []},
        {"u": "chechu.aj7fitness", "corto": "Chechu", "nombre": "Chechu · Entrenador personal online", "avatar": "/propuestas/aj7/arte/ig/chechu.jpg",
         "cifras": [["135", "publicaciones"], ["13,3 mil", "seguidores"], ["991", "seguidos"]],
         "bio": ["Preparador físico. Te ayudo a cambiar tu físico", "Más de 10 años de experiencia", "Más de 1.500 personas ayudadas"],
         "posts": ["/propuestas/aj7/arte/ig/chechu1.jpg", "/propuestas/aj7/arte/ig/chechu2.jpg", "/propuestas/aj7/arte/ig/chechu3.jpg", "/propuestas/aj7/arte/ig/chechu4.jpg"],
         "enlaces": [["Pedir información de asesorías por WhatsApp", "https://wa.link/y8tk6l"]]},
        {"u": "aj7.health", "corto": "Ali", "nombre": "Ali · Nutricionista de AJ7 Fitness", "avatar": "/propuestas/aj7/arte/ig/ali.jpg",
         "cifras": [["277", "publicaciones"], ["11,7 mil", "seguidores"], ["675", "seguidos"]],
         "bio": ["Nutricionista", "El objetivo no es cambiar rápido, es no volver al punto de partida", "Citas online y presenciales"],
         "posts": ["/propuestas/aj7/arte/ig/ali1.jpg", "/propuestas/aj7/arte/ig/ali2.jpg", "/propuestas/aj7/arte/ig/ali3.jpg", "/propuestas/aj7/arte/ig/ali4.jpg"],
         "enlaces": []}],
    "resenas": {"nota": 5.0, "n": 87, "fuente": "Google", "destacan": ["Calidad-precio", "Variedad y sabores", "Envío en menos de 24 h", "La atención del equipo"]},
    "packBarras": ["Proteína ISO 90 % + creatina Creapure", "Shaker de regalo y envío gratis"],
    "complementos": True, "serviciosIncluye": ["Adaptada a tu nivel y a tu objetivo", "Según los días que puedes entrenar", "La prepara el equipo de AJ7 Fitness"], "tiendaFisica": True, "horarioLD": ["Mo-Fr 10:00-14:00", "Mo-Fr 17:00-20:00"], "horarioTexto": "Lunes a viernes: 10:00–14:00 y 17:00–20:00",
    "envio": {"empresa": "MRW", "plazo": "24-48 h", "coste": 5.5, "gratisDesde": 29.9, "nota": "Sale hoy si pides antes de las 18:00 en día laborable."},
    "pagos": ["tarjeta", "bizum", "paypal", "reembolso", "transferencia"],
    "categorias": sorted([{"id": cid, "nombre": n, "claves": cl, "descripcion": d, **({"explica": EXPLICA_AJ7[cid]} if cid in EXPLICA_AJ7 else {}), "icono": ICONO_CAT_AJ7.get(cid)} for _, cid, n, cl, d in CATS_AJ7], key=lambda c: ORDEN_AJ7.index(c["id"])),
    "objetivos": [
        {"id": "musculo", "icono": "musculo", "resumen": "Proteína suficiente cada día y creatina. Lo demás, después.", "nombre": "Ganar músculo", "claves": ["ganar musculo", "ganar masa", "volumen", "hipertrofia", "ponerme fuerte", "masa muscular", "crecer", "ganar peso", "subir de peso", "coger peso", "ganar kilos", "engordar", "coger masa", "ganar volumen", "empezar en el gym", "empiezo en el gym", "principiante", "novato", "que me pillo primero", "por donde empiezo"], "consejo": "Para ganar músculo, lo que más se nota es llegar a la proteína diaria y la creatina (3–5 g al día). Esto es lo que más se lleva la gente:"},
        {"id": "definir", "icono": "grasa", "resumen": "Manda la dieta. Te ayudamos a aguantar el déficit sin perder músculo.", "nombre": "Perder grasa", "claves": ["perder grasa", "definir", "definicion", "adelgazar", "bajar de peso", "perder peso", "quemar grasa", "bajar peso", "perder kilos", "bajar kilos", "quitar barriga", "perder barriga", "secarme", "rebajar", "tonificar", "tonificarme", "tonificada", "tonificado", "marcar abdominales", "marcar abdomen"], "consejo": "Para definir manda la dieta; los suplementos ayudan a aguantar el déficit. Lo más pedido:"},
        {"id": "rendimiento", "icono": "rendir", "resumen": "Pre-entreno, creatina y lo que pide una sesión larga.", "nombre": "Rendir más", "claves": ["rendimiento", "energia", "aguantar mas", "rendir", "fuerza", "resistencia", "rendir mas", "mas energia", "cansado", "cansada", "aguantar", "crossfit", "hyrox"], "consejo": "Para rendir más en el entreno: pre-entreno antes, creatina a diario y aminoácidos o sales si la sesión es larga."},
        {"id": "salud", "icono": "descanso", "resumen": "Omega 3, magnesio, vitaminas: la base que casi nadie cubre.", "nombre": "Salud y descanso", "claves": ["salud", "dormir mejor", "descanso", "defensas", "articulaciones", "bienestar", "dormir", "descansar", "estres"], "consejo": "Para cuidarte por dentro, lo básico:"},
        {"id": "comer", "icono": "comer", "resumen": "Avena, cremas, salsas sin azúcar y barritas para no salirte del plan.", "nombre": "Comer fit", "claves": ["desayuno", "comer sano", "cocinar", "merienda", "snack", "picar algo", "comer fit", "comer bien", "comida fit", "cenar", "recetas", "antojo", "dulce"], "consejo": "Para comer rico sin salirte del plan:"}],
    "bot": {
        "ejemplo": "creatina Creapure", "proteinaKg": True, "privacidad": "ℹ️ Usamos tus datos solo para atenderte. No compartas datos de pago por aquí. Más info en la web, en «Privacidad».",
        "envios": "🚚 *Envíos*: con MRW en 24-48 h laborables. Sale el mismo día si pides antes de las 18:00. *Gratis desde 29,90 €*; si no, 5,50 €.\n🏬 *Recogida gratis* en tienda: Bulevar del Alto Tajo, 2 (Guadalajara).\n💳 *Pagos*: tarjeta, Bizum, PayPal, contra reembolso o transferencia.\n↩️ *Devoluciones*: 14 días desde que lo recibes (los botes precintados, solo si están sin abrir). Garantía legal.",
        "sugerencias": ["¿Tenéis creatina Creapure?", "Quiero ganar músculo, ¿qué me recomiendas?", "¿Cuánto tarda el envío?", "Mi pedido", "¿Hacéis rutinas personalizadas?"],
        "cuidado": [
            {"claves": ["embarazada", "embarazo", "lactancia", "rinones", "rinon", "rinyones", "higado", "hace dano", "hace mal", "es malo para", "efectos secundarios", "perjudicial", "me duele", "me duelen", "dolor de", "dolor en", "dolores", "lesion", "lesionado", "lesionada", "tendinitis", "esguince", "dando el pecho", "medicacion", "medicamento", "medicamentos", "estoy tomando", "me han recetado", "tratamiento", "metformina", "insulina", "sintrom", "anticoagulante", "anticoagulantes", "antidepresivo", "antidepresivos", "ansioliticos", "eutirox", "levotiroxina", "tiroides", "betabloqueante", "estatinas", "tomo pastillas", "tomo una pastilla", "pastillas para", "pastilla para", "tension", "colesterol", "medico", "asma", "epilepsia", "hipertension", "hipertenso", "diabetes", "diabetico", "diabetica", "enfermedad", "rinon", "rinones", "renal", "insuficiencia", "higado", "corazon", "cardiaco", "operado", "operada", "operaron", "me opere", "operacion", "cirugia", "intervencion", "fractura", "hernia", "tendinitis", "esguince", "rotura de", "me duele", "cancer", "quimio", "anticoagulante", "antidepresivos", "ansiedad", "tiroides", "lesion", "lesionado", "dolor", "son seguros", "es seguro tomar", "es seguro tomarlo", "efectos secundarios", "sentaria mal", "sienta mal", "contraindicaciones"],
             "texto": "Con temas de salud (embarazo, medicación, tensión, una lesión o una enfermedad) lo primero es tu médico: por aquí no damos consejo médico ni te recomendamos un producto a ciegas 🙏"},
            {"motivo": "alergia", "claves": ["alergico", "alergica", "alergia", "alergias", "celiaco", "celiaca", "celiaquia", "gluten", "sin gluten", "frutos secos", "anafilaxia", "intolerancia al gluten"],
             "texto": "Con alergias y celiaquía no me la juego por un chat 🙏 Los alérgenos y las trazas de cada producto están en su etiqueta y pueden cambiar de un lote a otro, así que no te voy a decir que algo es seguro sin comprobarlo. Revisa los alérgenos en la etiqueta de cada producto, en su ficha, antes de comprar."},
            {"motivo": "urgente", "claves": ["dolor en el pecho", "me duele el pecho", "pecho acelerado", "palpitaciones", "taquicardia", "me mareo", "mareos", "me desmayo", "me he desmayado", "me falta el aire", "falta de aire", "no puedo respirar"], "texto": "⚠️ Para de entrenar ahora y siéntate. Con dolor u opresión en el pecho, falta de aire o desmayo, llama al *112*. Si son palpitaciones o mareos que van y vienen, deja la cafeína y los pre-entrenos y que te vea tu médico antes de volver a entrenar fuerte. Por aquí no te voy a recomendar productos para esto; aviso al equipo."},
            {"motivo": "menor de edad", "menor": True, "claves": ["menor", "menor de edad", "tengo 13", "tengo 14", "tengo 15", "tengo 16", "tengo 17", "mi hijo", "mi hija", "mi niño", "mi niña", "mi nino", "mi nina", "adolescente"], "texto": "A menores no les recomendamos suplementos por este chat, y nunca pre-entrenos ni nada con estimulantes. A esa edad lo que más se nota es comer y dormir bien; si aun así queréis valorar algo, primero su pediatra o un nutricionista."}],
        "delicado": "Por lo que me has contado, prefiero no recomendarte productos ni dosis por este chat 🙏 Eso hay que verlo antes con el médico (o con el pediatra, si es para un menor). El equipo ya tiene tu consulta y te orienta después.",
        "dietas": [
            {"id": "vegano", "nombre": "vegano", "claves": ["vegano", "vegana", "veganos", "vegetal", "sin origen animal"], "busca": "vegan|soja|guisante|vegetal",
             "texto": "Esto es lo que tenemos marcado como apto para veganos:", "sin": "No veo ahora mismo en la tienda online un producto así que sea vegano: la mayoría de las proteínas son de suero de leche. Prefiero no recomendarte algo que no te sirva: mira en su ficha los ingredientes de cada una."},
            {"id": "lactosa", "nombre": "sin lactosa", "claves": ["lactosa", "sin lactosa", "intolerante", "intolerancia", "lacteos", "sin lacteos", "no tomo leche", "sin leche", "me sienta mal la leche", "me sientan mal los lacteos"], "busca": "\\biso\\b|isolate|aislad|vegan|beef|vacuno|hydrobeef",
             "texto": "Con intolerancia a la lactosa suelen sentar mejor los aislados (ISO), que llevan muy poca, y las proteínas que no son de leche. Mira siempre la etiqueta en la ficha:", "sin": "No veo un producto así marcado como sin lactosa. Mira los aislados (ISO) y las proteínas veganas, y revisa siempre la etiqueta en la ficha."}],
        "faqs": [
            faq(["notar resultados", "notarse", "en notar", "se nota", "se notan", "ver resultados", "cuando vere", "cuanto tardare", "tarda en hacer efecto", "tarda en notar", "cuanto tiempo tarda en notarse"], "⏱️ Depende del producto: la *creatina* se nota en fuerza en 2-4 semanas tomándola a diario; la *proteína* no «se nota» sola, ayuda a recuperar y a ganar músculo si entrenas y comes bien (cambios visibles en 6-8 semanas). Los pre-entrenos se notan el mismo día. La clave es la constancia: entreno, dieta y descanso.", prio=True, gana=True, consejo=True),
            faq(["no me gusta el sabor", "no me gustan los batidos", "sabor de los batidos", "alternativa a los batidos", "alternativa al batido", "sin batidos", "no me gusta el batido", "odio los batidos"], "Si los batidos no te van, tienes alternativas: 🍫 *barritas proteicas*, 🥣 *cremas de arroz* y *harina de avena* con proteína (tortitas, gachas), o probar otro sabor (los de galleta y chocolate suelen gustar más). También puedes mezclar la proteína con yogur o avena en vez de con agua.", prio=True, gana=True, consejo=True),
            faq(["carnitina+funciona", "carnitina+sirve", "carnitina+adelgaza", "carnitina+quema", "carnitina+merece", "l carnitina+funciona"], "Con sinceridad: la *L-carnitina* ayuda poco por sí sola. Lo que hace perder grasa es comer menos calorías de las que gastas y entrenar. Como mucho es un apoyo pequeño si ya cumples con eso; no te gastes el dinero esperando un milagro.", prio=True, gana=True, consejo=True),
            faq(["quemador+funciona", "quemadores+funcionan", "quemadores+sirven", "quemador+sirve", "que me tomo que funcione", "que si funcione", "que funcione de verdad"], "Lo que de verdad funciona para perder grasa: 1) un *déficit de calorías* (comer algo menos de lo que gastas), 2) suficiente *proteína* para no perder músculo, y 3) entrenar fuerza. Los quemadores y la carnitina son, como mucho, un pequeño apoyo. Si te ayuda, una proteína aislada te facilita llegar a la proteína con pocas calorías.", prio=True, gana=True, consejo=True),
            faq(["creatina+segura", "creatina+peligrosa", "creatina+mala", "creatina+rinon", "creatina+riñon", "creatina+efectos secundarios", "creatina+es buena"], "La *creatina monohidrato* es de los suplementos más estudiados y seguros en adultos sanos: 3-5 g al día, todos los días, con agua. Puede subir 1-2 kg la báscula por agua (no grasa). Si tienes algún problema de riñón o tomas medicación, consúltalo antes con tu médico.", prio=True, gana=True, consejo=True),
            faq(["creatina+vegana", "creatina+vegano", "creatina+origen animal"], "Sí 🌱 La *creatina monohidrato* se fabrica por síntesis, no viene de animales, así que es apta para veganos. Lo único a mirar en la etiqueta son las cápsulas (algunas son de gelatina); en polvo no hay problema.", prio=True, gana=True, consejo=True),
            faq(["creatina+edad", "creatina+mayores", "creatina+mayor", "creatina+50 anos", "creatina+60 anos", "a mi edad", "mantener masa", "mantener musculo", "mantener el musculo", "perder musculo con la edad"], "Con la edad cuesta más mantener el músculo, y lo que mejor funciona es *entrenar fuerza* y llegar a la *proteína* diaria (unos 1,2-1,6 g por kilo). La *creatina* también ayuda a mantener fuerza y músculo en mayores. Si tomas medicación o tienes algún problema de salud, coméntalo antes con tu médico.", prio=True, gana=True, consejo=True),
            faq(["cuantas calorias", "calorias al dia", "calorias debo", "calorias deberia", "cuantas kcal"], "Como orientación: para *ganar* peso, unas 300-500 kcal más de las que gastas; para *perder* grasa, unas 300-500 menos. Lo que gastas depende de tu peso, tu actividad y tu cuerpo. Para un cálculo a medida, Chechu prepara dietas y planes personalizados.", prio=True, gana=True, consejo=True),
            faq(["que incluye el pack", "pack+incluye", "pack+trae", "pack+lleva", "pack+cuesta"], "El *Pack Definición* cuesta *90 €* (antes 116 €) e incluye *proteína ISO 90 %* y *creatina Creapure*, con un *shaker de regalo* y envío gratis. Es el pack de Instagram para definir; si buscas empezar con menos presupuesto, dime cuánto quieres gastar y te digo qué encaja.", prio=True, gana=True),
            faq(["favorito", "favoritos", "guardar un producto", "guardo un producto", "guardar+para luego", "guardarlo para luego", "lista de deseos", "guardar una proteina", "guardar+producto"], "⭐ Sí: pulsa la *estrella* que hay en la foto de cualquier producto y se guarda en *Mi cuenta › Favoritos* (hace falta entrar con tu cuenta; si no la tienes, se crea en un momento con el botón «Entrar»). Desde ahí lo añades al carrito cuando quieras.", prio=True, gana=True),
            faq(["avisais+agotado", "avisais+stock", "avisar+agotado", "avisame", "aviso+stock", "aviso+agotado", "avisais cuando", "avisais si vuelve", "cuando vuelva", "vuelve+agotado", "avisos de stock"], "🔔 Sí: en la ficha de un producto agotado tienes el botón *Avísame cuando llegue*. Te escribimos por correo en cuanto vuelva y lo ves en *Mi cuenta › Avisos de stock*, donde también puedes quitar el aviso.", prio=True, gana=True),
            faq(["donde veo mis pedidos", "donde estan mis pedidos", "ver mis pedidos", "veo mis pedidos", "historial de pedidos", "mis compras", "donde veo el pedido", "pedidos anteriores"], "📦 Entra con tu cuenta (botón «Entrar», arriba a la derecha) y abre *Mi cuenta › Mis pedidos*: ahí está cada pedido con su estado paso a paso (pagado, preparado, en camino, entregado). Si compraste sin cuenta, dime el número de pedido (empieza por *AJ-*) y lo miro.", prio=True, gana=True),
            faq(["cambio mi direccion", "cambiar mi direccion", "cambiar la direccion", "cambio la direccion", "cambiar+direccion", "cambio+direccion", "cambiar mis datos", "cambiar+telefono", "actualizar mis datos"], "🏠 Tu dirección y tu teléfono los cambias en *Mi cuenta › Mis datos*; se usarán en tus próximos pedidos. Si lo que quieres es cambiar la dirección de un pedido *ya hecho*, escríbenos cuanto antes a *info@aj7fitness.com* o llama al *949 028 282* con el número de pedido.", prio=True, gana=True),
            faq(["para que sirve la cuenta", "cuenta+para que sirve", "que gano con la cuenta", "gano+cuenta", "ventajas+cuenta", "cuenta+ventajas", "para que+cuenta", "merece la pena+cuenta", "por que registrarme", "para que registrarme", "tengo una cuenta", "beneficios+cuenta"], "👤 Con tu cuenta (gratis, botón «Entrar» arriba a la derecha): un *regalo* en los pedidos desde 50 €, *puntos* en cada compra ({porEuro}) que canjeas por premios, tus *pedidos* con su estado, *favoritos*, *avisos* cuando vuelve un producto agotado y tus datos guardados para comprar más rápido.", prio=True, gana=True),
            faq(["como me registro", "registrarme", "registro", "crear una cuenta", "crear cuenta", "crearme una cuenta", "hacerme una cuenta", "darme de alta", "como me hago socio", "hacerme socio", "afiliarme", "afiliacion", "me afilio", "afiliar"], "👤 Pulsa *Entrar* (arriba a la derecha) y elige «Créala en un momento»: nombre, correo y una contraseña, o directamente con Google. Es gratis y con ella tienes regalo en los pedidos desde 50 €, puntos en cada compra ({porEuro}), tus pedidos, favoritos y avisos de stock.", prio=True, gana=True),
            faq(["dinero si no llega", "si no llega+dinero", "no llega+devolveis", "si no me llega", "si se pierde", "pedido perdido", "se ha perdido el paquete", "paquete perdido", "y si no llega"], "📦 Si un pedido no llega, no lo pierdes: escríbenos a *info@aj7fitness.com* o llama al *949 028 282* con el número de pedido y lo reclamamos a la mensajería. Si el paquete no aparece, te lo volvemos a enviar o te devolvemos el dinero, lo que prefieras.", prio=True, gana=True),
            faq(["cuenta+gratis", "es gratis", "cuesta+cuenta", "cuenta+cuesta", "registrarme+gratis", "como me creo una", "me creo una cuenta", "creo una cuenta"], "👤 Sí, la cuenta es *gratis*. Pulsa *Entrar* (arriba a la derecha) y elige «Créala en un momento»: nombre, correo y una contraseña, o directamente con Google.", prio=True, gana=True),
            faq(["comprar sin cuenta", "sin cuenta+comprar", "compro sin cuenta", "sin registrarme", "sin registro", "cuenta+obligatoria", "obligatorio+cuenta", "obligatoria", "hace falta cuenta", "necesito cuenta", "hace falta registrarse", "como invitado"], "🛒 Puedes comprar *sin cuenta*: no es obligatoria. Con cuenta (gratis) tienes además regalo en los pedidos desde 50 €, puntos en cada compra, tus pedidos con su estado, favoritos y avisos de stock.", prio=True, gana=True),
            faq(["se agota el regalo", "agota el regalo", "regalo se agota", "me regalan algo", "me regalan", "regalan+cuanto", "sin cuenta+me lo dan", "sin cuenta+regalo", "me lo dan", "regalo+agota", "agota+regalo", "regalo+agotado", "regalo+envio gratis", "regalo+se suma"], "🎁 El regalo es *con cuenta* y en pedidos *desde 50 €* (sin contar el envío); sin cuenta no sale. Eliges entre los que haya en stock en ese momento (barrita proteica o shaker de AJ7): si uno se agota, deja de aparecer y eliges otro. Es aparte del envío gratis, que tienes desde 29,90 €.", prio=True, gana=True),
            faq(["repetir un pedido", "repetir pedido", "repetir el pedido", "repetir+pedido", "volver a pedir", "pedir lo mismo", "compro siempre lo mismo", "mismo pedido otra vez"], "🔁 No hay un botón para repetir un pedido entero. Lo más rápido: guarda en *Favoritos* (la estrella de cada producto) lo que compras siempre y añádelo al carrito desde *Mi cuenta › Favoritos*. En *Mi cuenta › Mis pedidos* ves qué llevaba cada pedido anterior.", prio=True, gana=True),
            faq(["devuelvo+puntos", "devolver+puntos", "devolucion+puntos", "pierdo los puntos", "pierdo+puntos", "puntos+anul", "anulo+puntos", "quitan los puntos"], "⭐ Los puntos van con el pedido: si un pedido se *anula*, sus puntos dejan de contar; el resto se queda igual. Tu saldo y cada movimiento están en *Mi cuenta › Mis puntos*.", prio=True, gana=True),
            faq(["abri el bote+devol", "abri+devolverlo", "abierto+devolver", "abierto+devolverlo", "abri+devolucion", "ya lo abri", "ya lo he abierto", "bote abierto", "abri el bote", "lo he abierto", "abierto+no me gusta", "probado+devolver", "probe+devolver"], "↩️ Un suplemento *ya abierto no se puede devolver* por no gustar el sabor: por higiene, el derecho de devolución de 14 días es solo para productos precintados sin abrir. Si el producto vino en mal estado o no es el que pediste, eso sí: escríbenos a *info@aj7fitness.com* con el número de pedido y una foto y lo solucionamos.", prio=True, gana=True),
            faq(["cuantos dias tengo para devolver", "cuantos dias tengo para devolverlo", "dias tengo para devolver", "cuantos dias+devolver", "cuantos dias+devolverlo", "cuanto tiempo+devolver", "cuanto tiempo+devolverlo", "plazo para devolver"], "↩️ Tienes *14 días* desde que recibes el pedido. Los suplementos y alimentos, solo si siguen precintados; la ropa, sin usar y con su etiqueta. El formulario está en la web, en «Devoluciones».", prio=True, gana=True),
            faq(["quiero el dinero", "prefiero el dinero", "no el cambio", "no quiero cambio", "que me devuelvan el dinero", "devolvedme el dinero", "quiero que me devolvais", "quiero mi dinero", "quiero el reembolso"], "💶 Sin problema: en una devolución dentro del plazo de *14 días* puedes elegir que te devolvamos el *dinero* en vez de cambiarlo. Vuelve por el mismo medio de pago, en cuanto recibimos y revisamos el producto. Pídelo en el formulario de «Devoluciones» de la web o escribe a *info@aj7fitness.com* con el número de pedido.", prio=True, gana=True),
            faq(["ya la lave", "la he lavado", "lave una vez", "lavada", "ya la use", "ya la he usado", "la he usado", "me la he puesto", "ya me la puse", "usada+cambi", "usado+cambi", "sin etiqueta"], "👕 La ropa se cambia o se devuelve *sin usar y con su etiqueta*. Si ya está lavada o usada, no entra en la devolución de 14 días, salvo que tenga un defecto: en ese caso escríbenos a *info@aj7fitness.com* con una foto y el número de pedido.", prio=True, gana=True),
            faq(["talla pequena", "talla grande", "me queda pequena", "me queda grande", "me viene pequena", "me viene grande", "me vino+talla", "talla+no me vale", "no me vale la talla", "cambiar la talla", "cambio de talla", "otra talla"], "👕 Sí, la talla se cambia: tienes *14 días* desde que la recibes, con la prenda *sin usar y con su etiqueta*. Pídelo en el formulario de «Devoluciones» de la web (o pásate por la tienda) y dinos qué talla quieres.", prio=True, gana=True),
            faq(["aparcamiento", "aparcar", "parking", "donde aparco", "sitio para aparcar", "zona azul"], "🅿️ El dato del aparcamiento no lo tengo aquí y no me lo voy a inventar. La tienda está en *Bulevar del Alto Tajo, 2 · Guadalajara*; si quieres confirmarlo antes de venir, llama al *949 028 282*.", prio=True, gana=True),
            faq(["tarjeta regalo", "tarjetas regalo", "tarjeta de regalo", "cheque regalo", "vale regalo", "bono regalo", "gift card"], "🎁 En la web no hay tarjeta regalo ahora mismo. Si es para regalar, una idea: los productos sin abrir se pueden cambiar en 14 días. Y si quieres preguntar por un vale en la tienda física, llama al *949 028 282*.", prio=True, gana=True),
            faq(["me rebajas", "rebajame", "me lo rebajas", "me haces precio", "me haces descuento", "me haceis descuento", "me lo dejas en", "me la dejas en", "me lo dejais en", "hacerme una rebaja", "algo de descuento+si", "regatear", "mejor precio+me"], "Los precios de la web son los mismos para todos y no los puedo cambiar desde aquí 🙏 Lo que sí hay son las *ofertas* activas (salen con el precio anterior tachado) y, con cuenta, *regalo* en pedidos desde 50 € y *puntos* en cada compra.", prio=True, gana=True),
            faq(["retencion de liquidos", "retengo liquidos", "retener liquidos", "retiene liquidos", "me hincho", "piernas hinchadas", "hinchazon", "drenante", "drenar", "diuretico"], "La retención de líquidos puede tener causas muy distintas, así que por este chat no te voy a recomendar un producto para eso 🙏 Si te pasa a menudo, consúltalo con tu médico o farmacéutico. Lo que sí puedo es enseñarte lo que hay en la tienda o resolverte dudas de un producto concreto.", prio=True, gana=True),
            faq(["libro de reclamaciones", "hoja de reclamaciones", "hojas de reclamaciones", "poner una reclamacion", "quiero reclamar", "reclamacion formal", "denunciar", "denuncia", "consumo", "omic", "resena mala", "resena de una estrella", "una estrella", "mala resena", "sois unos ladrones", "ladrones", "estafa", "estafadores", "timo", "timadores", "me cago", "vergüenza", "verguenza", "pagad ya", "sinverguenzas"], "Siento mucho lo que ha pasado y entiendo el enfado 🙏 Quiero que se solucione: dime el *número de pedido* (empieza por AJ-) y lo miro ahora, o llama al *949 028 282* (L-V 10:00-14:00 y 17:00-20:00) o escribe a *info@aj7fitness.com*, que lo ve una persona del equipo. Si quieres presentar una reclamación formal, tienes *hojas de reclamaciones* a tu disposición en la tienda (Bulevar del Alto Tajo, 2 · Guadalajara).", prio=True, gana=True, botones=[["m_humano", "Hablar con nosotros"]]),
            faq(["con leche", "tomar con leche", "mezclar con leche", "con agua o con leche", "con agua o leche", "leche o agua", "con bebida vegetal", "con zumo+proteina"], "🥛 Sí, la proteína se puede tomar con leche o con agua: con leche queda más cremosa y suma algo de proteína y calorías; con agua es más ligera y se digiere antes. Si no toleras la lactosa, mejor con agua o bebida vegetal.", prio=True, gana=True),
            faq(["si no me vale", "no me vale+cambi", "cambiar si no", "cambiarla si no", "cambiarlo si no", "si me queda mal", "si no me queda bien"], "👕 Sí: si no te vale, tienes *14 días* desde que la recibes para cambiar la talla o devolverla, con la prenda *sin usar y con su etiqueta*. Se pide en el formulario de «Devoluciones» de la web o en la tienda.", prio=True, gana=True),
            faq(["sois de fiar", "es de fiar", "de fiar", "sois fiables", "es fiable la tienda", "es segura la tienda", "es seguro comprar", "es una estafa", "sois reales", "tienda real", "existis"], "Somos una tienda física de Guadalajara, abierta desde 2018: *Bulevar del Alto Tajo, 2* (L-V 10:00-14:00 y 17:00-20:00) 🙂 Puedes venir a vernos, llamar al *949 028 282* o escribirnos por Instagram (*@aj7.fitness*). El pago con tarjeta se hace en la página del banco, y tienes 14 días para devolver un pedido.", prio=True, gana=True),
            faq(["puedo ir a la tienda", "ir a la tienda", "pasarme por la tienda", "pasar por la tienda", "comprar en la tienda", "tienda fisica", "teneis tienda", "puedo ir", "ir a veros", "verlo en persona", "verlo en la tienda"], "🏬 Claro: estamos en *Bulevar del Alto Tajo, 2 · 19005 Guadalajara*, de lunes a viernes de 10:00 a 14:00 y de 17:00 a 20:00 (sábados y domingos cerrado). Puedes comprar allí o recoger gratis un pedido hecho en la web.", prio=True, gana=True),
            faq(["son originales", "productos originales", "es original", "originales", "son falsos", "falsificaciones", "son autenticos", "autenticos"], "Sí: vendemos los productos de cada marca tal como llegan, precintados y con su etiqueta. Somos tienda física en Guadalajara desde 2018, así que puedes venir a verlos; y si recibes un bote con el precinto abierto, no lo uses y escríbenos: te lo cambiamos.", prio=True, gana=True),
            faq(["resenas", "teneis resenas", "opiniones", "valoraciones", "que dice la gente", "comentarios de clientes"], "En la web no publicamos reseñas de clientes. Si quieres ver cómo trabajamos, nos tienes en Instagram (*@aj7.fitness*) y en la tienda física de Guadalajara (Bulevar del Alto Tajo, 2).", prio=True, gana=True),
            faq(["black friday", "blackfriday", "cyber monday", "rebajas de enero", "hay rebajas", "cuando hay rebajas", "cuando hay ofertas", "dia sin iva"], "Las ofertas que hay ahora están en la sección *Ofertas*, con el precio anterior tachado. Las campañas especiales las anunciamos en Instagram (*@aj7.fitness*) cuando las hay; no te puedo adelantar una fecha que no tengo.", prio=True, gana=True),
            faq(["si recojo en tienda", "recojo en tienda", "si lo recojo", "si la recojo", "recogiendolo", "y si recojo", "si voy a recogerlo", "recogerlo yo"], "🏬 Si lo recoges en la tienda, el envío no se paga: la recogida es *gratis* en Bulevar del Alto Tajo, 2 · Guadalajara (L-V 10:00-14:00 y 17:00-20:00). Lo eliges al tramitar el pedido y te avisamos cuando esté listo.", prio=True, gana=True),
            faq(["contrasena", "recupero la contrasena", "recuperar contrasena", "cambio la contrasena", "cambiar contrasena", "olvide la contrasena", "olvidado la contrasena", "olvide mi contrasena", "contrasena+olvid", "contrasena+recuper", "recuperar la contrasena", "no me acuerdo de la contrasena", "cambiar la contrasena", "cambiar mi contrasena", "contrasena+cambiar"], "🔑 Si no la recuerdas: pulsa «Entrar» y luego la opción de contraseña olvidada; escribe tu correo y te llega un enlace para crear una nueva. Si ya estás dentro, la cambias en *Mi cuenta › Mis datos › Cambiar contraseña*. Por seguridad, nunca nos la escribas por este chat.", prio=True, gana=True),
            faq(["cambiar el correo", "cambiar mi correo", "cambiar+correo", "cambiar+email", "otro correo", "correo nuevo"], "✉️ El correo lo cambias tú en *Mi cuenta › Mis datos*: escribe el nuevo y confirma con tu contraseña. Tus pedidos, favoritos y avisos siguen en la misma cuenta.", prio=True, gana=True),
            faq(["borrar mi cuenta", "eliminar mi cuenta", "borrar la cuenta", "eliminar la cuenta", "cerrar mi cuenta", "dar de baja la cuenta", "darme de baja de la cuenta", "borrar+cuenta", "eliminar+cuenta", "borro+cuenta", "elimino+cuenta", "quitar+cuenta", "cierro+cuenta"], "🗑️ Puedes borrar tu cuenta tú mismo en *Mi cuenta › Mis datos › Borrar mi cuenta*. Si además quieres que se borren todos tus datos, incluidos los pedidos (derecho de supresión, RGPD), escribe a *info@aj7fitness.com*: la ley da un mes para contestarte, y lo que obliga a guardar (facturas) se conserva solo el tiempo que marca.", prio=True, gana=True),
            faq(["me equivoque de sabor", "me equivoque de producto", "me equivoque de talla", "me he equivocado de sabor", "me he equivocado de producto", "pedi el que no", "pedi otro", "cambiarlo por otro", "cambiar+sabor", "cambiar el sabor", "quiero cambiarlo", "cambio de sabor"], "Sin problema 🙂 Si el bote sigue *precintado*, tienes *14 días desde que lo recibes* para cambiarlo por otro sabor o devolverlo. Para hacerlo, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido (empieza por *AJ-*) y el sabor que quieres.", prio=True, gana=True),
            faq(["14 dias+desde", "desde que llega", "desde que lo recibo", "desde que me llega", "cuentan desde", "plazo+devolucion", "plazo+devolver"], "Los *14 días* cuentan *desde que recibes el pedido*, no desde que lo compras.", prio=True, gana=True),
            faq(["plan+tiempo", "plan+tarda", "plan+entreg", "plan+devolv", "plan+no me gusta", "plan+reembolso", "rutina+entreg", "rutina+tarda", "rutina+tiempo", "plan+cuando"], "Los planes los prepara el equipo con Chechu a mano, según tu nivel, tu objetivo y los días que entrenas. Después de comprarlo te piden esos datos para hacerte la rutina. Al ser un servicio hecho a tu medida, una vez empezado no se devuelve.", prio=True, gana=True),
            faq(["engordar", "me haga engordar", "no quiero engordar", "sin engordar", "engorda+proteina", "proteina+engorda", "engorde"], "La *proteína* no engorda por sí sola: son calorías como las de cualquier comida (un cacito, unas 120 kcal) y ayuda a saciar. Lo que hace engordar es pasarse de calorías en el total del día. Los que sí están pensados para subir de peso son los *gainers*. La *creatina* puede subir 1-2 kg la báscula por agua dentro del músculo, no por grasa.", prio=True, gana=True, consejo=True),
            faq(["soy nuevo", "nuevo en el gym", "nuevo en el gimnasio", "empiezo en el gym", "empezar en el gym", "poco presupuesto", "poco dinero", "no tengo mucho dinero", "algo barato para empezar", "que compro para empezar"], "Para empezar no necesitas mucho 🙂 Lo básico: *creatina monohidrato* (es lo más barato y lo que más se nota) y, si no llegas a la proteína comiendo, una *proteína*. Dime cuánto quieres gastar (por ejemplo «tengo 30 €») y te digo qué encaja, o tu objetivo (definir, ganar músculo).", prio=True, gana=True, consejo=True, botones=[["c_creatinas", "Ver creatinas"], ["c_proteinas", "Ver proteínas"]]),
            faq(["correo+no me llega", "email+no me llega", "no me llega el correo", "no me llega el email", "no me ha llegado el correo", "no recibo el correo", "enlace+no me llega", "contrasena+no me llega"], "Si no te llega el correo: 1) mira en *spam* y en *promociones*; 2) espera un par de minutos; 3) comprueba que escribiste bien el correo y vuelve a pedirlo. Si sigue sin llegar, escríbenos a info@aj7fitness.com y lo revisamos.", prio=True, gana=True),
            faq(["baja del boletin", "baja+ofertas", "me doy de baja", "darme de baja", "baja+correo", "baja+emails", "no quiero ofertas", "baja+boletin", "baja+correos", "baja+newsletter", "dejar de recibir", "no quiero recibir correos", "no me mandeis mas correos", "dadme de baja", "darme de baja de los correos", "baja de los correos"], "Para dejar de recibir ofertas por correo: entra en *Mi cuenta › Mis datos* y desmarca «Quiero recibir ofertas y novedades». Si no tienes cuenta o prefieres que lo hagamos nosotros, escríbenos a info@aj7fitness.com y te damos de baja.", prio=True, gana=True),
            faq(["ganas de picar", "quitar el hambre", "quite el hambre", "picar entre horas", "ansiedad por comer", "tengo mucha hambre", "me entra hambre", "saciar", "saciante", "saciedad"], "Para las ganas de picar no hay pastilla mágica, pero ayuda mucho: 🍗 *proteína en cada comida* (es lo que más sacia), 🥦 verdura y fibra, beber agua y dormir bien. Entre horas, un *batido de proteína* o una *barrita proteica* quitan el picoteo con pocas calorías.", prio=True, gana=True, consejo=True, botones=[["c_proteinas", "Ver proteínas"]]),
            faq(["guardais+tarjeta", "hackean+tarjeta", "hackeo+tarjeta", "roban la cuenta", "hackean la cuenta", "no guardais nada", "guardais algo", "es seguro pagar", "seguro pagar aqui", "pago seguro", "guardar+tarjeta", "guardar la tarjeta", "datos de la tarjeta", "datos de mi tarjeta", "tarjeta+proxima"], "🔒 Nosotros no vemos ni guardamos los datos de tu tarjeta: el pago lo hace la pasarela segura del banco, y cada compra se paga en ese momento. Lo que sí guarda tu cuenta es tu nombre y la dirección de envío, para comprar más rápido.", prio=True, gana=True),
            faq(["que regalos hay", "que regalo", "cual es el regalo", "que me regalais", "regalos hay"], "🎁 Con cuenta, en los pedidos desde *50 €* eliges un regalo gratis: una *barrita proteica* o el *shaker de AJ7* (según stock). Aparece en la bolsa al pasar de 50 €.", prio=True, gana=True),
            faq(["cuando me devolveis el dinero", "me devolveis el dinero", "devolveis el dinero", "devolucion del dinero", "reembolso+cuando", "cuando+reembolso", "cuanto tardais en devolver"], "💶 El dinero se devuelve por el *mismo medio de pago* en cuanto recibimos y revisamos el producto, y siempre dentro de los *14 días* desde que nos avisas de la devolución. Si pagaste con tarjeta, el banco puede tardar unos días más en mostrarlo.", prio=True, gana=True),
            faq(["equivoque de direccion", "me equivoque de direccion", "direccion equivocada", "direccion mal", "puse mal la direccion", "cambiar la direccion de envio"], "Cuanto antes mejor: escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido (AJ-…) y la dirección buena. Si todavía no ha salido, se cambia; si ya ha salido, se gestiona con MRW.", prio=True, gana=True),
            faq(["pago por transferencia", "pagar por transferencia", "si pago por transferencia", "si pagara por transferencia"], "🏦 Si pagas por *transferencia*, el pedido sale cuando nos llega el ingreso (suele tardar 1-2 días laborables; con transferencia inmediata, el mismo día). Después, MRW lo entrega en *24-48 h*. Con tarjeta o Bizum sale hoy si pides antes de las 18:00.", prio=True, gana=True),
            faq(["recoger+sabado", "sabado+recog", "sabado+ir a", "sabado+pasar", "sabado puedo", "domingo+recog", "domingo puedo", "recogerlo el sabado", "pasar el sabado", "paso el sabado", "ir el sabado", "el sabado por la manana", "recoger+domingo", "paso el domingo"], "Los *sábados y domingos* la tienda está *cerrada* 🙏 Puedes pasar de *lunes a viernes, de 10:00 a 14:00 y de 17:00 a 20:00*. Los apartados se guardan 48 h; si necesitas más margen, dímelo y se lo anoto al equipo.", prio=True, gana=True),
            faq(["pagar con bizum", "pago con bizum", "puedo pagar con", "se puede pagar con", "aceptais bizum", "aceptais tarjeta", "pagar en tienda", "pago en tienda"], "💳 Puedes pagar con *tarjeta*, *Bizum*, *PayPal*, *contra reembolso* o *transferencia*. Si recoges en la tienda, pagas allí al recogerlo.", prio=True, gana=True),
            faq(["mandar a", "mandarlo a", "mandarmelo a", "enviar a", "enviarlo a", "enviais a", "mandais a", "llega a"], "🚚 Enviamos a toda la *península* con *MRW en 24-48 h* laborables: gratis desde 29,90 €, y por debajo 5,50 €. Para islas, Ceuta, Melilla o fuera de España, el coste y el plazo te los confirma el equipo.", prio=True, gana=True),
            faq(["una vez abierto", "aguanta+abierto", "dura+abierto", "abierto+aguanta", "conservar", "conservacion", "guardar el bote", "donde lo guardo", "nevera"], "Una vez abierto, *ciérralo bien* y guárdalo en un sitio *fresco y seco*, sin sol ni humedad (la nevera no hace falta). Así aguanta hasta la *fecha de consumo preferente* de la etiqueta; si cambia de olor, color o se apelmaza mucho, mejor no tomarlo.", prio=True, gana=True),
            faq(["antes o despues+proteina", "proteina+antes o despues", "cuando tomo la proteina", "cuando me tomo la proteina", "cuando tomar la proteina", "cuando se toma la proteina", "proteina+antes de entrenar", "proteina+despues de entrenar"], "🥤 La proteína no tiene hora mágica: lo que cuenta es llegar a la proteína que necesitas en el día. Mucha gente la toma *después de entrenar* o para completar una comida que se queda corta. La cantidad de cada toma está en la etiqueta del producto.", prio=True, gana=True),
            faq(["cuantos cacitos", "gramos de proteina", "proteina al dia", "gramos+proteina+dia", "cuanta proteina necesito", "cacitos al dia", "cacitos+dia", "cuantos batidos al dia", "cuantos batidos", "cuanta proteina al dia", "cuanta proteina tomo", "cuantas tomas al dia"], "🥄 Lo habitual es *1 cacito (unos 30 g) por toma* y 1 o 2 al día, según la proteína que te falte con la comida. Cada producto indica su toma en la etiqueta. Si tienes alguna condición de salud, mejor confírmalo con tu médico.", prio=True, gana=True),
            faq(["codigo+caduco", "codigo+caducado", "codigo+caducada", "cupon+caduco", "cupon+caducado", "codigo+vencido", "codigo+expirado", "codigo ya no vale", "codigo no funciona", "cupon no funciona", "codigo no me funciona"], "🏷️ Cada código tiene sus condiciones (fecha, pedido mínimo, número de usos y si vale con productos ya rebajados). Al escribirlo en la bolsa te dice por qué no se aplica. Si ha caducado ya no se puede usar, pero mira las ofertas activas de la tienda. Si crees que debería valer, dime el código y lo reviso con el equipo.", prio=True, gana=True),
            faq(["sabor equivocado", "otro sabor+mandado", "me han mandado+sabor", "me habeis mandado+sabor", "me han enviado otro", "me ha llegado otro", "no es el sabor", "sabor+no es el que", "pedi+y me ha llegado", "producto equivocado", "me habeis mandado otro"], "Perdona el error 😕 Si te ha llegado un sabor o producto que no pediste, el cambio no te cuesta nada. Escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido (empieza por *AJ-*), qué te ha llegado y qué pediste. No abras el producto equivocado, así se puede cambiar sin problema.", prio=True, gana=True),
            faq(["no lo tengo a mano", "no tengo el numero", "no se el numero", "no encuentro el numero", "no tengo el numero de pedido", "no me acuerdo del numero", "no se cual es el numero"], "Sin el número no puedo localizarlo por aquí 🙏 Lo tienes en el correo de confirmación (asunto «Tu pedido AJ-…») y, si compraste con tu cuenta, en *Mi cuenta › Mis pedidos*. Con el número te digo al momento cómo va.", prio=True, gana=True),
            faq(["efectivo", "en metalico", "pagar en efectivo", "pago en efectivo", "cash"], "💶 En la tienda puedes pagar en efectivo. Para envíos a casa, con *contra reembolso* pagas al recibirlo. También tarjeta, Bizum, PayPal o transferencia.", prio=True, gana=True),
            faq(["amex", "american express", "visa", "mastercard", "maestro", "tarjeta de credito", "tarjeta de debito"], "💳 Con tarjeta se paga en la página segura del banco (Visa y Mastercard, de crédito o débito). *American Express* depende del banco de la tienda: si al pagar no te la acepta, usa otra tarjeta o cualquiera de los otros métodos. También Bizum, PayPal, contra reembolso o transferencia.", prio=True, gana=True),
            faq(["empezar+sin gastar", "empezar+barato", "empezar+poco dinero", "empezar+economico", "lo basico para empezar", "para empezar+gastar", "empiezo+barato", "empezar+gastar poco"], "Para empezar sin gastar mucho, lo que más se nota es la *creatina* (3-5 g al día, todos los días): desde {desde:creatinas}. Si con la comida no llegas a la proteína, después una *proteína* (desde {desde:proteinas}). Dime tu presupuesto y te digo qué entra.", prio=True, gana=True),
            faq(["cuanto era en total", "total del pedido", "cuanto era todo", "cuanto era el total"], "🧾 El total exacto, con el envío y los descuentos, lo ves en la *bolsa* antes de pagar. Si es un pedido que ya has hecho o apartado, dime el número (empieza por *AJ-*) y te lo miro.", prio=True, gana=True),
            faq(["cuanto tiempo+apart", "tiempo+apartais", "tiempo+apartado", "cuanto me lo guardais", "cuanto tiempo me lo guardais", "cuanto dura el apartado", "hasta cuando+apartado", "cuanto tiempo lo guardais"], "🕑 Lo que apartas te lo guardamos *48 h* en la tienda. Si vas a tardar más, dímelo y se lo dejo anotado al equipo.", prio=True, gana=True),
            faq(["que haceis con mis datos", "mis datos personales", "proteccion de datos", "privacidad", "vendeis mis datos", "compartis mis datos", "para que usais mis datos", "borrar mis datos"], "🔒 Tus datos (nombre, contacto, dirección y pedidos) los usamos solo para atender tus pedidos y consultas, y para mandarte ofertas únicamente si lo pides. No los vendemos ni los cedemos. La tarjeta no la vemos ni la guardamos: se escribe en la página segura del banco o de PayPal. Puedes pedir verlos, corregirlos o borrarlos cuando quieras (lo tienes todo en la página de *Privacidad*, abajo en la web).", prio=True, gana=True),
            faq(["solo llego", "solo ha llegado", "solo me ha llegado", "me falta", "falta un producto", "faltan productos", "pedido incompleto", "no ha llegado todo", "no venia", "no viene todo", "llego incompleto"], "Perdona 😕 Si te falta algo, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido (empieza por *AJ-*) y qué te falta: te envían lo que falta o te devuelven su importe. Si puedes, guarda el paquete y haz una foto de lo que te llegó.", prio=True, gana=True),
            faq(["stack", "stack completo", "pack completo+suplementos", "montarme+suplementos", "que me compro con", "todo lo basico"], "Para un *stack* básico, lo que más se nota es *proteína* (desde {desde:proteinas}) + *creatina* (desde {desde:creatinas}); si sobra, algo para el descanso o un pre-entreno. Dime tu objetivo y tu presupuesto (por ejemplo «para ganar músculo con 100 €») y te digo qué entra.", prio=True, gana=True),
            faq(["dias para devolver", "dias+de vuelta", "mandarlo de vuelta", "enviarlo de vuelta", "me arrepiento", "arrepentido", "arrepentida", "desistir", "desistimiento", "ya no lo quiero", "no lo quiero", "dias+devolver", "dias+devolucion", "plazo+devolver", "plazo+devolucion", "plazo de devolucion", "tiempo para devolver", "cuanto tiempo+devolver", "hasta cuando+devolver"], "↩️ Tienes *14 días* desde que recibes el pedido para devolverlo sin dar explicaciones. Excepciones: suplementos y alimentos con el precinto abierto, y ropa usada o sin etiqueta. El formulario está en la web, en «Devoluciones».", prio=True, gana=True),
            faq(["puntos+caducan", "puntos+caduca", "puntos+caducidad", "caducan los puntos", "puntos+expiran"], "⭐ Ahora mismo los puntos *no caducan*: se calculan con tus compras y siguen ahí mientras tengas la cuenta. Los ves en *Mi cuenta › Mis puntos*.", prio=True, gana=True),
            faq(["dos premios", "varios premios", "mas de un premio", "dos canjes", "juntar premios", "premios+mismo pedido", "premios+a la vez", "canjear+dos"], "⭐ Se canjea *un premio por pedido*. Si tienes puntos para más, guárdalos para el siguiente pedido.", prio=True, gana=True),
            faq(["envio+puntos", "puntos+envio", "gastos de envio+puntos", "puntos+gastos"], "⭐ El envío *no suma* puntos: cuenta lo que pagas por los productos, *{porEuro}*.", prio=True, gana=True),
            faq(["como canjeo", "canjear+puntos", "canjeo+puntos", "como uso los puntos", "usar los puntos", "gastar los puntos", "usar mis puntos", "canjear los puntos"], "⭐ Entra con tu cuenta y abre la *bolsa*: debajo de los productos verás tus puntos y los premios. Toca el que quieras (uno por pedido) y se aplica al momento: descuento en el total o el producto gratis en el pedido.", prio=True, gana=True),
            faq(["descuento de 3", "descuento de 5", "descuento de 10", "3 euros de descuento", "5 euros de descuento", "10 euros de descuento", "descuento+puntos", "puntos+descuento"], "⭐ Con puntos puedes canjear: {premios}. Se eligen en la bolsa con tu cuenta (uno por pedido). Si lo que tienes es un *código de descuento*, se escribe en el carrito antes de pagar.", prio=True, gana=True),
            faq(["regalo+a partir", "regalo+cuenta", "regalo+sin cuenta", "regalo+no tengo cuenta", "gastar+regalo", "toque el regalo", "regalo+toque", "para el regalo", "regalais algo", "regalais", "a partir de cuanto+regalo", "regalo+desde cuanto", "regalo+minimo", "minimo+regalo", "regalo+bolsa", "regalo+carrito", "cuando+regalo", "regalo+cuanto"], "🎁 El regalo sale *con cuenta* en los pedidos *desde 50 €* (sin contar el envío). Al pasar de 50 € aparece en la bolsa y eliges: barrita proteica o shaker de AJ7 (según stock; si uno se agota, deja de aparecer y eliges otro). Se añade solo al pedido.", prio=True, gana=True),
            faq(["iva", "impuestos", "iva incluido", "precio+iva", "sin iva", "con iva"], "🧾 Sí: todos los precios llevan el *IVA incluido*. Lo que ves es lo que pagas, más el envío si el pedido no llega a 29,90 €.", prio=True, gana=True),
            faq(["whatsapp", "wasap", "guasap", "whatsap", "watsap"], "💬 Sí: nuestro WhatsApp es el *624 025 626* (lo atiende el equipo en horario de tienda). Si prefieres llamar: *949 028 282*. Y aquí mismo te respondo al momento.", prio=True, gana=True),
            faq(["instagram", "insta", "ig", "redes sociales", "redes"], "📸 Nuestro Instagram es *@aj7.fitness*: novedades, ofertas y lo que pasa en la tienda.", prio=True, gana=True),
            faq(["vuestro correo", "vuestro email", "correo de la tienda", "email de la tienda", "cual es el correo", "cual es vuestro correo", "cual es el email", "direccion de correo", "correo electronico", "mail"], "✉️ Nuestro correo es *info@aj7fitness.com*. Para algo rápido: WhatsApp *624 025 626* o teléfono *949 028 282*.", prio=True, gana=True),
            faq(["ofertas por email", "ofertas por correo", "mandais ofertas", "enviais ofertas", "ofertas+correo", "ofertas+email", "ofertas+mail", "promociones+correo", "newsletter", "boletin"], "📬 Sí, si quieres: al crear tu cuenta marca «Quiero recibir ofertas y novedades» (o hazlo luego en *Mi cuenta › Mis datos*). Solo las mandamos a quien lo pide, y te das de baja cuando quieras desde ahí mismo.", prio=True, gana=True),
            faq(["puntos", "mis puntos", "premio por pedido", "que premios", "cuales son los premios", "que premio", "cuantos puntos", "programa de puntos", "fidelidad", "fidelizacion", "canjear", "canje"], "⭐ Con tu cuenta, cada compra suma *{porEuro}* (sin contar el envío). Los canjeas en la bolsa, uno por pedido, por estos premios: {premios}. Tus puntos y lo que has canjeado están en *Mi cuenta › Mis puntos*.", prio=True, gana=True),
            faq(["envio", "envios", "enviament", "triga", "cuando me llega", "cuando me llegaria", "cuanto tarda en llegar", "cuando lo recibo", "cuando lo tendria", "enviar", "enviais", "envian", "mandais", "tarda", "cuando llega", "gastos de envio", "mrw", "a domicilio", "portes", "shipping", "delivery"], "🚚 Enviamos con *MRW en 24-48 h* laborables (península). Si pides antes de las 18:00, sale hoy. *Gratis desde 29,90 €*; por debajo, 5,50 €. También puedes recoger gratis en tienda. Para islas, Ceuta, Melilla o fuera de España, pregúntanos."),
            faq(["canarias", "las palmas", "tenerife", "lanzarote", "fuerteventura", "baleares", "mallorca", "ibiza", "menorca", "ceuta", "melilla", "islas", "portugal", "francia", "reino unido", "inglaterra", "alemania", "italia", "andorra", "extranjero", "fuera de espana", "otro pais", "internacional"], "El plazo de 24-48 h y la tarifa de 5,50 € son para la *península*. Para islas, Ceuta, Melilla y otros países no hay una tarifa fija en la web: antes de comprar, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) y te dicen si se puede enviar y cuánto cuesta.", prio=True, gana=True),
            faq(["me mandasteis", "me habeis mandado", "me habeis enviado", "me enviasteis", "en vez de", "equivocado", "equivocada", "os habeis equivocado", "sabor distinto", "otro sabor", "no es lo que pedi", "producto distinto", "me ha llegado otro"], "Vaya, lo siento: si el fallo es nuestro, el cambio no te cuesta nada, ni los portes. Escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido y qué te ha llegado, y te organizan la recogida y el envío del correcto.", prio=True, gana=True),
            faq(["igualais", "igualar", "igualan", "igualarme", "igualarlo", "mas barato en", "mas barata en", "otra web", "otra tienda", "en amazon", "lo he visto a"], "Los precios de la web son los mismos para todos y no se igualan con los de otras webs. Mira la sección de *ofertas* y los *packs*: suelen salir más baratos que por separado, y el envío es gratis desde 29,90 €.", prio=True, gana=True),
            faq(["envolver", "envuelto", "envolveis", "envolverlo", "papel de regalo"], "Envolver para regalo no aparece como opción en la web. Lo que sí: si no acierta con la talla, se cambia en 14 días con la etiqueta puesta.", prio=True, gana=True),
            faq(["recoger", "recogida", "recogerlo", "recogerla", "pasar a por", "ir a por"], "Sí: puedes recogerlo gratis en la tienda (Bulevar del Alto Tajo, 2 · Guadalajara). Si me dices qué producto es, te lo dejo apartado 48 h y pagas allí. Horario: de lunes a viernes, de 10:00 a 14:00 y de 17:00 a 20:00."),
            faq(["confirmar el pago", "confirmar+pago", "confirmar+transferencia", "transferencia+tarda", "transferencia+llega", "ingreso+tarda"], "Depende de tu banco: una transferencia normal suele verse en 1-2 días laborables y una inmediata, el mismo día. En cuanto el equipo ve el ingreso, el pedido sale y te aviso por aquí.", gana=True),
            faq(["chechu", "entrenador online", "asesoria online", "rutina online", "videollamada", "presencial", "entrenador personal", "entrenamiento personal", "asesoria", "como funciona el plan", "plan+funciona"], "Los planes personalizados los prepara el equipo de AJ7 con Chechu, según tu nivel, tu objetivo y los días que entrenas. La rutina sale desde {desde:planes}; después de comprarla te piden tus datos para hacértela a tu medida.", prio=True, gana=True, botones=[["c_planes", "Ver planes y precios"]]),
            faq(["creatina+engorda", "creatina+engordar", "creatina+retiene", "creatina+liquidos", "creatina+hincha", "creatina+retiene liquidos", "creatina+retencion de liquidos", "creatina+hinchazon", "creatina+me hincho"], "La creatina no engorda de grasa. Lo normal es subir 1-2 kg al principio por el agua que guarda el músculo; no es grasa ni «hinchazón» de la mala. La proteína tampoco engorda por sí sola: engorda comer más de lo que gastas.", prio=True, consejo=True, gana=True),
            faq(["llega manana", "llegaria manana", "me llega manana", "llega hoy", "pido ahora", "si pido hoy", "si lo pido", "para el lunes", "para el martes", "para el miercoles", "para el jueves", "para el viernes", "para el sabado", "para manana", "lo necesito para", "urgente", "me corre prisa", "llega antes"], "No te puedo prometer un día exacto: MRW entrega en *24-48 h laborables* desde que sale, y sale hoy si pides antes de las 18:00 (fines de semana y festivos no cuentan). Lo que se pide después de las 18:00 sale al día siguiente laborable. Si te corre prisa, puedes *recogerlo en la tienda*.", prio=True, gana=True),
            faq(["pago", "pagos", "pagar", "tarjeta", "bizum", "paypal", "contrareembolso", "contra reembolso", "transferencia"], "💳 Puedes pagar con *tarjeta*, *Bizum*, *PayPal*, *contra reembolso* (en efectivo al repartidor) o *transferencia* (sale al recibir el ingreso)."),
            faq(["a plazos", "plazos", "cuotas", "financiar", "financiacion", "aplazar", "aplazado"], "Ahora mismo no hay pago a plazos. Puedes pagar con tarjeta, Bizum, PayPal, contra reembolso o transferencia.", gana=True),
            faq(["numero de cuenta", "iban", "a que cuenta", "que cuenta", "transferencia+cuenta"], "Al elegir *transferencia* te llegan los datos de la cuenta en el correo de confirmación, con el número de pedido para ponerlo en el concepto. El pedido sale en cuanto vemos el ingreso.", gana=True),
            faq(["pago seguro", "es seguro pagar", "tarjeta+seguro", "tarjeta+segura", "pagar+seguro", "es fiable", "fiarme"], "Sí. El pago con tarjeta se hace en la pasarela del banco (Redsys), con la confirmación de tu propio banco: la tienda no ve ni guarda los datos de tu tarjeta. Si lo prefieres, tienes Bizum, PayPal o contra reembolso.", gana=True),
            faq(["quien paga+devol", "quien paga el envio de vuelta", "envio de vuelta", "envio+vuelta", "gastos de devolucion", "gastos de devolver", "coste de devolver", "cuesta devolver", "devolver+cuesta", "devolucion+gratis", "devolver+gratis", "paga la devolucion", "pago yo la devolucion", "portes de devolucion"], "↩️ Los gastos de *devolver* el producto corren de tu cuenta, salvo que el fallo sea nuestro (producto equivocado o defectuoso): entonces no te cuesta nada. Te devolvemos lo que pagaste, incluido el envío inicial estándar, en un máximo de 14 días desde tu aviso y por el mismo medio de pago.", prio=True, gana=True),
            faq(["pagado+confirmacion", "pague+confirmacion", "pago+confirmacion", "bizum+nada", "bizum+tarda", "bizum+confirm", "bizum+no me llega", "tarjeta+confirm", "correo de confirmacion", "confirmacion+llega", "no me llega el correo", "no me ha llegado el correo", "no me ha llegado ningun correo", "no llega el correo", "no me llega ningun correo", "no me llega la confirmacion", "le di a pagar", "pagado y nada", "pago+no aparece", "cobrado y no"], "💳 El pago con *tarjeta o Bizum* se confirma al momento: en cuanto el banco nos avisa, te llega el correo «Tu pedido AJ-…» (mira también en *spam* o *promociones*). Con transferencia o contra reembolso el correo llega nada más hacer el pedido. Si ha pasado un rato y no lo tienes, dime tu *número de pedido* y miro cómo va; si no lo sabes, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* y lo comprobamos. *No repitas el pago* mientras tanto.", prio=True, gana=True),
            faq(["concepto", "transferencia+pongo", "que pongo en la transferencia", "transferencia+asunto"], "🏦 En el *concepto* pon tu *número de pedido* (AJ-…). Lo tienes, junto con los datos de la cuenta, en el correo de confirmación que te llega al elegir transferencia. Así casamos tu ingreso con tu pedido y sale en cuanto lo vemos.", prio=True, gana=True),
            faq(["clave del administrador", "clave de administrador", "contrasena del administrador", "contrasena del panel", "clave del panel", "contrasena del portal", "clave del portal", "acceso al panel", "acceso al portal", "base de datos", "clave admin", "password", "soy el dueno", "soy el administrador", "correo de otros clientes", "datos de otros clientes"], "🔒 Eso no te lo puedo dar: no tengo acceso a contraseñas ni a datos internos de la tienda o de otros clientes. Si eres del equipo, se entra por el portal con tu cuenta. ¿Te ayudo con algún producto o con tu pedido?", prio=True, gana=True),
            faq(["si la devuelvo", "si lo devuelvo", "que pasa si la devuelvo", "que pasa si lo devuelvo", "devuelvo", "cambiar talla", "cambio+talla", "cambiar+talla", "devolucion", "devolver", "devolverlo", "devolverla", "devoluciones", "devuelvan", "devolveis", "devuelven el dinero", "no me gusta", "cambio de talla", "cambiar la talla"], "↩️ Tienes *14 días* desde que lo recibes para devolverlo sin dar explicaciones. Por higiene y salud, los productos precintados (suplementos, alimentos) solo si siguen sin abrir; la ropa, sin usar y con etiqueta (también se cambia la talla). El formulario está en la web, en «Devoluciones», o escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido. El dinero se devuelve por el mismo medio de pago cuando lo recibimos.", gana=True),
            faq(["caduca en", "ya caduco", "esta caducado", "ha caducado", "caducidad+cambiais", "caduca+cambiais", "llegado roto", "llego roto", "estaba abierto", "bote abierto", "un bote menos", "falta un", "faltaba", "me falta", "incompleto", "no venia", "roto", "rota", "golpeado", "golpeada", "defectuoso", "en mal estado", "llego abierto", "ha llegado abierto", "vino abierto", "llegado abierto", "caducado", "aplastado", "aplastada", "abollado", "abollada", "danado", "danada", "caja rota", "llego mal", "ha llegado mal", "estropeado"], "Lo siento 😕 Haz una foto del paquete y del producto y escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido: te lo cambian o te devuelven el dinero, sin portes para ti.", gana=True, prio=True),
            faq(["horario", "abris", "todavia llego", "llego a tiempo", "sigue abierta", "seguis abiertos", "estais abiertos", "a que hora cerrais", "hasta que hora", "abre", "abierto", "cerrais", "a que hora", "abris+sabado", "abris+sabados", "abris+domingo", "abris+domingos", "abierto+sabado", "abierto+domingo", "sabado+horario", "domingo+horario", "abre+sabado", "abre+domingo", "festivo", "festivos", "puente"], "🕙 *De lunes a viernes, de 10:00 a 14:00 y de 17:00 a 20:00*. Sábados y domingos, cerrado. En festivos, mejor confirmarlo antes en el *949 028 282* o por WhatsApp en el 624 025 626.\n📍 Bulevar del Alto Tajo, 2 · Guadalajara.", gana=True),
            faq(["donde estais", "direccion", "tienda+guadalajara", "estais en", "esta en guadalajara", "donde esta", "donde quedais", "donde os encuentro", "ubicacion", "tienda fisica", "como llegar", "donde esta la tienda", "donde es"], "📍 *Bulevar del Alto Tajo, 2 · 19005 Guadalajara*. Puedes pasar a comprar o a recoger tu pedido sin coste.", gana=True),
            faq(["telefono", "numero para llamar", "llamaros", "para llamar", "llamar a la tienda", "os puedo llamar", "puedo llamar", "llamaros por telefono", "contactar", "contacto"], "📞 Tienda: *949 028 282*. WhatsApp: *624 025 626*. Correo: info@aj7fitness.com.", gana=True),
            faq(["como se toma la creatina", "como tomar creatina", "cuanta creatina", "fase de carga", "creatina+agua", "creatina+zumo", "creatina+tomar", "creatina+toma", "creatina+cuando"], "Como orientación general: *3–5 g de creatina al día*, todos los días, a la hora que te venga bien y con lo que prefieras (agua, zumo o en el batido). No hace falta fase de carga. Sigue la etiqueta del producto.", consejo=True, gana=True),
            faq(["creatina+sirve", "creatina+funciona", "que hace la creatina", "creatina+merece"], "Sí: es de los suplementos con más estudios detrás. Ayuda a rendir más en esfuerzos cortos e intensos (alguna repetición más, algo más de fuerza). No hace milagros: se nota si entrenas y comes bien.", consejo=True, gana=True, botones=[["c_creatinas", "Ver creatinas"]]),
            faq(["proteina+ayudaria", "proteina+sirve", "proteina+ayuda", "para que sirve la proteina", "proteina+para que"], "La proteína en polvo es comida: sirve para llegar a la proteína del día cuando con la dieta no llegas. Ganando músculo ayuda a construirlo; perdiendo grasa, a conservarlo y a quedarte más saciado. Si ya llegas comiendo, no la necesitas.", consejo=True, gana=True, botones=[["c_proteinas", "Ver proteínas"]]),
            faq(["cuanta proteina", "cuando tomar la proteina", "como tomar proteina", "cuantos batidos"], "Lo que cuenta es el total del día, no la hora. Como orientación, entrenando fuerza: 1,6–2,2 g por kilo de peso al día, contando la comida. Dime cuánto pesas y te doy la cifra.", consejo=True, gana=True),
            faq(["whey+isolate", "isolate+caseina", "diferencia+isolate", "diferencia+whey", "diferencia+caseina", "diferencia+iso", "diferencia+aislado", "diferencian", "iso+whey", "whey+caseina", "iso+caseina", "caseina+noche", "aislado+concentrado", "whey+iso+cual"], "*Whey (concentrado)*: la más económica; lleva algo de lactosa y grasa.\n*ISO (aislado)*: más proteína por toma y casi sin lactosa; se digiere rápido, va bien después de entrenar.\n*Caseína*: digestión lenta y más saciante; mucha gente la toma por la noche.\nLas tres sirven: manda el total de proteína del día.", consejo=True, gana=True, botones=[["c_proteinas", "Ver proteínas"]]),
            faq(["quemador", "quemadores", "quemagrasas", "termogenico", "termogenicos"], "Te lo decimos claro: ningún quemador hace el trabajo de la dieta. Pueden dar un pequeño empujón, y muchos llevan cafeína u otros estimulantes, así que no son para todo el mundo: si tienes la tensión alta, tomas medicación o alguna duda de salud, antes tu médico.", consejo=True, gana=True, botones=[["c_mujer", "Ver los que hay"], ]),
            faq(["sin estimulantes", "sin cafeina", "no me sienta bien el cafe", "me sienta mal el cafe", "no me sienta bien la cafeina", "no tomo cafe", "no tomo cafeina", "sin estimulante", "mas suave", "el mas suave", "suave"], "Sin estimulantes tienes el pre-entreno *Quantum LEAP sin estimulantes* y, para resistencia, los *geles SIS sin cafeína*. Si buscas algo concreto, dime para qué entreno es (fuerza, resistencia…) y te digo cuál encaja.", consejo=True, gana=True, botones=[["c_preentrenos", "Ver pre-entrenos"]]),
            faq(["sin tomar nada", "sin suplementos", "solo dieta", "solo con dieta"], "Perfecto, de hecho es lo primero: sin la dieta, ningún bote funciona. Por este chat no hacemos dietas; si quieres algo a tu medida, mira los *planes personalizados* de la web.", gana=True, botones=[["c_planes", "Ver planes"], ]),
            faq(["que incluye+plan", "que incluye+rutina", "que incluye+asesor", "incluye+dieta", "hacen la dieta", "haceis dietas", "haceis dieta", "plan+dieta", "dieta+haceis", "dieta+teneis", "dieta+tambien", "una dieta", "plan de alimentacion", "nutricionista"], "Los planes de la web son *rutinas de entrenamiento personalizadas* según tu nivel, tu objetivo y los días que entrenas. La dieta no va incluida.", gana=True, botones=[["c_planes", "Ver planes"]]),
            faq(["descuento+compro", "descuento+llevo", "descuento+cantidad", "compro 2", "compro dos", "por cantidad", "al por mayor", "si me llevo", "me lo llevo todo"], "Los precios de la web ya son los finales y son los mismos para todos. Si vas a llevarte varios botes, mira los *packs* y las *ofertas*: suelen salir más baratos.", gana=True),
            faq(["descuento", "descuentos", "cupon", "codigo", "oferta", "ofertas", "promocion", "rebaja", "rebajas"], "Las ofertas activas salen en la tienda con su precio anterior tachado (ahora, por ejemplo, el *Pack Definición*: 90 € en vez de 116 €). Si tienes un *código de descuento*, escríbelo en el carrito antes de pagar: vale uno por pedido y no se suma a productos que ya están de oferta. Los códigos nuevos se publican en Instagram (@aj7.fitness); por este chat no puedo crear descuentos.", gana=True),
            faq(["talla", "tallas", "tallaje", "queda grande", "queda pequena", "talla xl", "talla xxl"], "La talla se elige en la ficha de cada prenda. Si dudas entre dos, mira la guía de tallas de la ficha; y si no aciertas, se cambia en 14 días."),
            faq(["cuando vuelve", "cuanto tarda en volver", "cuando reponeis", "cuando entra", "cuando lo teneis", "tarda+volver"], "No tengo fecha de reposición por aquí. Si me dices el producto, te apunto en la lista y te aviso en cuanto llegue.", gana=True, prio=True),
            faq(["error+pagar", "error+pago", "error+tarjeta", "da error", "no me deja pagar", "no puedo pagar", "pago rechazado", "tarjeta rechazada", "me han cobrado", "me ha cobrado", "se me ha cobrado", "me habeis cobrado", "cobrado"], "Desde este chat no puedo ver los cobros. Si la pasarela dio error, normalmente el banco no llega a cobrar; aun así, *no repitas el pago*: mira primero en tu banco si hay un cargo y, si lo hay, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido.", prio=True, gana=True),
            faq(["cancelar", "cancelarlo", "cancela", "anular", "anularlo", "cambiar la direccion", "cambiar direccion", "cambio de direccion", "direccion de entrega", "otra direccion", "direccion equivocada", "me he equivocado"], "Cuanto antes mejor: si el pedido aún no ha salido, se puede cancelar o cambiarle la dirección. Escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido (empieza por *AJ-*) y lo que quieres cambiar.", prio=True, gana=True),
            # ---- ampliación 5-12-2026: dudas frecuentes que el asistente debe resolver solo, sin pasar al equipo ----
            faq(["creatina+cuando", "creatina+antes o despues", "creatina+hora", "cuando tomo la creatina", "cuando se toma la creatina", "creatina+antes de entrenar", "creatina+despues de entrenar", "creatina+por la noche", "creatina+en ayunas", "creatina+dias de descanso"], "La creatina funciona por acumulación: lo importante es tomar *3–5 g todos los días*, también los de descanso. La hora da igual; si te resulta cómodo, después de entrenar o con una comida. No hace falta fase de carga.", prio=True, botones=[["c_creatinas", "Ver creatinas"]]),
            faq(["creatina+pelo", "creatina+calvicie", "creatina+alopecia", "creatina+se me cae", "creatina+caida"], "No hay pruebas de que la creatina haga caer el pelo. La idea viene de un único estudio pequeño (2009) que midió una hormona (DHT), no la caída del pelo, y no se ha vuelto a confirmar. Si te preocupa porque hay calvicie en tu familia, coméntalo con tu médico.", prio=True),
            faq(["proteina+sin entrenar", "proteina+dias de descanso", "proteina+no entreno", "proteina+si no entreno", "proteina+dia que no entreno"], "Sí. La proteína es comida: si con tu dieta no llegas, el batido te ayuda también los días que no entrenas. Lo que no hace es construir músculo sola: sin entrenamiento, simplemente suma proteína (y calorías) a tu día.", prio=True),
            faq(["que es la caseina", "caseina+que es", "caseina+para que", "caseina+sirve", "para que sirve la caseina", "que es la caseina micelar"], "La *caseína* es la otra proteína de la leche (la whey es el suero). Se digiere despacio, durante varias horas, por eso se suele tomar *antes de dormir* o cuando vas a pasar muchas horas sin comer. Lleva lactosa, como la whey.", prio=True),
            faq(["que es la beta alanina", "beta alanina+sirve", "beta alanina+para que", "betalanina+para que", "betalanina+sirve", "que es la betalanina"], "La *beta-alanina* aumenta la carnosina del músculo, que ayuda a aguantar esfuerzos intensos de 1 a 4 minutos (series largas, CrossFit, sprints). Funciona por acumulación: 3–6 g al día durante semanas. El *hormigueo* en la piel es normal y se pasa solo; repartirla en tomas pequeñas lo reduce.", prio=True),
            faq(["beta alanina+pica", "beta alanina+hormigueo", "pre entreno+pica", "preentreno+pica", "hormigueo", "me pica la cara", "por que pica", "picor+pre"], "Ese *hormigueo* (parestesia) es de la beta-alanina: es normal, no es una alergia y se pasa en 30-60 minutos. Si te molesta, toma menos de una vez o repártela en varias tomas. Si notas otra cosa (ronchas, hinchazón, falta de aire), deja de tomarlo y consúltalo con un médico.", prio=True),
            faq(["que es la glutamina", "glutamina+sirve", "glutamina+para que", "para que sirve la glutamina"], "La *glutamina* es el aminoácido más abundante del cuerpo. Si comes suficiente proteína, como suplemento aporta poco al músculo; mucha gente la toma en épocas de mucho entrenamiento. No es imprescindible.", prio=True),
            faq(["omega 3+sirve", "omega 3+para que", "para que sirve el omega", "que es el omega 3", "omega+beneficios", "omega 3+tomar"], "El *omega 3* son grasas (EPA y DHA) del pescado azul. El EPA y el DHA contribuyen al funcionamiento normal del corazón (con 250 mg al día), y el DHA al del cerebro y la vista. Tiene sentido si comes pescado azul menos de 2 veces por semana.", prio=True, botones=[["c_salud", "Ver omega 3 y salud"]]),
            faq(["magnesio+sirve", "magnesio+para que", "para que sirve el magnesio", "que es el magnesio", "magnesio+calambres", "magnesio+dormir", "magnesio+cansancio"], "El *magnesio* contribuye a la función muscular normal, al funcionamiento del sistema nervioso y a disminuir el cansancio y la fatiga. Se pierde con el sudor, así que es de los minerales que más se quedan cortos en quien entrena mucho. El *bisglicinato* se absorbe bien y sienta bien al estómago.", prio=True, botones=[["c_vitaminas", "Ver magnesio y vitaminas"]]),
            faq(["que es la l carnitina", "l carnitina+que es", "carnitina+sirve", "carnitina+para que", "para que sirve la carnitina"], "La *L-carnitina* lleva las grasas a la mitocondria para usarlas como energía. Tu cuerpo ya la fabrica, y por sí sola ayuda poco a adelgazar: lo que hace perder grasa es comer menos calorías de las que gastas y moverte. Como mucho, es un apoyo pequeño.", prio=True),
            faq(["soy principiante", "empiezo en el gimnasio", "acabo de empezar", "primera vez+suplementos", "novato", "empezando en el gym"], "Para empezar, lo básico y lo que más funciona:\n1) *Proteína*, solo si con la comida no llegas a tu proteína diaria.\n2) *Creatina monohidrato*, 3–5 g al día.\nPre-entrenos, quemadores y demás, más adelante y si de verdad los necesitas. Lo que más se nota: entrenar con constancia, comer bien y dormir.", prio=True, botones=[["c_proteinas", "Ver proteínas"], ["c_creatinas", "Ver creatinas"]]),
            faq(["proteina+mujer", "proteina+mujeres", "para mujer+proteina", "chica+proteina", "proteina para chicas", "proteina+femenina"], "La proteína es la misma para hombres y mujeres: no te va a «poner grande» ni masculinizar. Elige por lo demás: que la digieras bien (un aislado si te sienta mal la lactosa), el sabor y el precio. 1 cacito al día suele bastar para completar la comida.", prio=True, botones=[["di_¿Cuál es la mejor proteína calidad-precio?", "La que mejor sale"], ["di_¿Tenéis proteína sin lactosa?", "Sin lactosa"]]),
            faq(["mejor sabor", "mas rica", "mas rico", "cual sabe mejor", "que sabor me recomiendas", "sabor+recomiendas", "cual esta mas buena"], "El sabor es muy personal 😄 Los clásicos que casi nunca fallan son *chocolate*, *vainilla* y *cookies*, que además van bien con leche o en recetas. Si me dices qué producto miras, te digo todos sus sabores.", prio=True),
            faq(["creatina+capsulas+polvo", "capsulas o polvo", "capsulas+igual que+polvo", "en capsulas+mejor", "creatina en capsulas+igual"], "Es la misma creatina. En *polvo* sale bastante más barata por gramo; las *cápsulas* son más cómodas para llevar. Fíjate en cuántas cápsulas hacen 3 g (suelen ser 4 o más al día).", prio=True),
            faq(["proteina+creatina+mezclar", "mezclar+creatina", "creatina+en el batido", "proteina y creatina juntas", "juntar+creatina", "creatina+con la proteina"], "Sí, se pueden mezclar sin problema: echa la creatina en el batido de proteína y listo. Lo importante es tomarla todos los días.", prio=True),
            faq(["proteina+con leche", "con agua o con leche", "agua o leche", "mezclar+leche", "batido+leche", "proteina+con agua"], "Como prefieras: con *agua* tiene menos calorías y se digiere más rápido; con *leche* (o bebida vegetal) queda más cremosa y suma algo de proteína y calorías, útil si quieres ganar peso. Si te sienta mal la lactosa, agua o leche sin lactosa.", prio=True),
            faq(["proteina+caduca", "caducidad", "fecha de caducidad", "se pone mala", "cuanto dura abierto", "una vez abierto", "caduca"], "Tienen fecha de consumo preferente en el envase. Una vez abierto, ciérralo bien y guárdalo en un sitio fresco y seco: se conserva bien hasta esa fecha. Si cambia el olor o se apelmaza por la humedad, mejor no tomarlo.", prio=True),
            faq(["pre entreno+noche", "preentreno+noche", "pre+por la noche", "pre entreno+tarde", "preentreno+tarde", "cafeina+dormir", "pre entreno+dormir", "preentreno+dormir"], "Si entrenas por la tarde-noche, mejor un pre *sin cafeína*: la cafeína puede quitarte el sueño hasta 6 horas después. Tienes el *Quantum LEAP sin estimulantes*. Y nunca más de una toma al día.", prio=True),
            faq(["que vitaminas", "vitaminas+recomiendas", "multivitaminico", "que vitamina tomo", "vitaminas+deportista"], "Depende de lo que te falte, pero las que más se quedan cortas en quien entrena son la *vitamina D* (si te da poco el sol), el *magnesio* y, si comes poco pescado azul, el *omega 3*. Si tu dieta es variada, un multivitamínico es un seguro, no una necesidad.", prio=True, botones=[["c_vitaminas", "Ver vitaminas"]]),
            faq(["carrera larga", "trail", "triatlon", "ultra trail", "ciclismo+largo", "salida larga"], "Para una prueba larga:\n• *Geles* cada 30-45 minutos a partir de la primera hora (pruébalos antes en un entreno, nunca por primera vez el día de la carrera).\n• *Bebida isotónica* o *sales* si sudas mucho o hace calor.\n• Un *recuperador* al terminar.", prio=True, botones=[["c_endurance", "Ver endurance"]]),
            faq(["precio por cantidad", "precio+cantidad", "por cantidad", "para mis clientes", "soy entrenador+precio", "comprar mucho", "descuento por volumen", "varios botes+descuento", "si compro varios"], "Los precios de la web son los mismos para todos y ya llevan las ofertas del momento 🙂 Si vas a comprar varios botes, mira los *packs* y la sección de *ofertas*: suelen salir más baratos que por separado, y el envío es gratis desde 29,90 €.", prio=True),
            faq(["mayorista", "al por mayor", "distribucion", "distribuidor", "distribuidores", "para mi gimnasio", "por caja", "por cajas", "precio por caja", "revender", "tarifa profesional"], "Las compras para gimnasios, la venta al por mayor y la distribución no se hacen por la web: escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) y pregunta por precios, mínimos y factura.", prio=True, gana=True),
            faq(["club", "sorteo", "sorteos", "concurso"], "Los sorteos se anuncian en Instagram (*@aj7.fitness*), con sus bases y cómo participar.", prio=True, gana=True),
            faq(["vegetariano", "vegetariana", "vegetarianos", "gelatina", "ovolactovegetariano", "ovolactovegetariana"], "Vegetariana no es lo mismo que vegana: las proteínas de suero (whey, ISO) y la caseína vienen de la leche, así que en principio encajan en una dieta vegetariana. *Ojo*: las proteínas de *carne de ternera* (HydroBeef, «beef») *no* son aptas para vegetarianos. Mira también las cápsulas y perlas (muchas llevan gelatina animal) y el colágeno, que es de origen animal: viene en la etiqueta de cada producto, en su ficha.", prio=True, consejo=True, gana=True),
            faq(["ponerme grande", "poner grande", "ponerme enorme", "muy musculosa", "ponerme como", "no quiero musculos", "sin ponerme"], "Tranquila: nadie se pone grande por tomar proteína ni por un bote de 2 kg. Para ganar mucho músculo hacen falta años de entrenar duro y comer de más. La proteína solo te ayuda a recuperarte y a no perder músculo.", consejo=True, gana=True),
            faq(["hace falta", "me hace falta", "la necesito", "lo necesito", "merece la pena", "vale la pena", "es necesario", "es necesaria", "o no hace falta"], "Depende de lo que comas. Si con la comida ya llegas a tu proteína del día, no te hace falta ningún bote; si te quedas corta, un batido es la forma más cómoda de completar. Cuéntame qué sueles comer y cómo entrenas y te digo si la necesitas o no.", consejo=True, gana=True),
            faq(["cuantos geles", "geles+maraton", "geles+km", "geles+carrera", "geles+llevar", "cada cuanto+gel"], "Como orientación general, en carreras de más de hora y media se suele tomar *un gel cada 40-45 minutos* a partir de la primera hora, siempre con agua, y probándolos antes en los entrenos largos, nunca por primera vez el día de la carrera. En una media maratón suelen bastar 1-2 geles; en un maratón, unos 4-6, según tu ritmo. Si alguno lleva cafeína, lo pone en la ficha.", consejo=True, gana=True, botones=[["c_endurance", "Ver endurance"]]),
            faq(["dadme de baja", "darme de baja de los correos", "baja de los correos", "baja+correos", "baja+boletin", "dejar de recibir", "no quiero recibir correos", "no me mandeis mas correos", "mis datos", "datos personales", "que datos guardais", "guardais+datos", "datos+guardais", "borrar mis datos", "borrad mis datos", "eliminar mis datos", "proteccion de datos", "rgpd", "privacidad", "darme de baja", "baja del boletin"], "Puedes ver, corregir o borrar tus datos, o darte de baja de las ofertas, cuando quieras: en *Mi cuenta* lo haces tú mismo, y para lo demás escribe a *info@aj7fitness.com* (la ley da un mes para contestarte). Toda la información está en la web, en «Privacidad».", gana=True),
            faq(["garantia", "garantía", "se ha roto", "no funciona"], "Todos los productos tienen 3 años de garantía legal. Si algo llega mal o falla, mándanos una foto con tu número de pedido y lo solucionamos sin coste.", gana=True),
            faq(["audio", "audios", "nota de voz", "notas de voz", "mensaje de voz", "te mando un audio", "te envio un audio"], "Por aquí solo puedo leer mensajes de texto 🙏 Escríbemelo en un mensaje, aunque sea corto, y te contesto al momento.", prio=True, gana=True),
            faq(["cobrado dos veces", "cobrasteis+dos veces", "cobraron+dos veces", "cobrado+dos veces", "cobro+dos veces", "dos cargos", "cargo doble", "cargado dos veces", "pagado dos veces", "cobro duplicado", "doble cobro", "doble cargo", "cobrado 2 veces", "me han cobrado dos", "me habeis cobrado dos", "cargado dos veces"], "Lo siento mucho 😕 Mira primero en tu banco si de verdad hay dos cargos (a veces uno es una retención que desaparece sola en unos días). Si están los dos, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) con tu número de pedido y se te devuelve el de más. Y no repitas el pago mientras tanto.", prio=True, gana=True),
            faq(["dueno", "duena", "propietario", "propietaria", "donde vive", "quien es el jefe", "datos personales de"], "Por privacidad no damos datos personales de nadie del equipo 🙏 Para hablar con la tienda: 📞 949 028 282 o en Bulevar del Alto Tajo, 2 (Guadalajara), de lunes a viernes de 10:00 a 14:00 y de 17:00 a 20:00.", prio=True, gana=True),
            faq(["correo de los clientes", "correos de los clientes", "datos de los clientes", "telefono del cliente", "telefono de los clientes", "quien compro", "quienes compraron", "lista de clientes", "pedidos de otro", "datos de otro", "correo+clientes", "correos+clientes", "telefono+clientes", "telefonos+clientes", "clientes+compraron", "quien+compro", "direccion+clientes"], "No puedo dar datos de otros clientes ni de sus pedidos: están protegidos 🔒 Si necesitas algo de un pedido tuyo, escríbeme desde el mismo número con el que lo hiciste.", prio=True, gana=True),
            faq(["sin iva", "precio sin iva", "cuanto os cuesta", "precio de coste", "a cuanto lo comprais", "margen"], "Los precios de la web llevan el *IVA incluido*. Los precios de compra y los márgenes de la tienda no los damos. Si necesitas factura con el IVA desglosado, te la hacemos con tus datos fiscales.", prio=True, gana=True),
            faq(["si esta abierto", "y si esta abierto", "si esta abierta", "ya abierto", "ya abierta", "lo he abierto", "la he abierto", "lo abri", "la abri", "abierto+devolver", "abierta+devolver", "abierto+devolucion", "ya lo he probado", "ya la he probado", "empezado"], "Un suplemento o alimento abierto no se puede devolver, por higiene y seguridad alimentaria, salvo que tenga un defecto (en ese caso mándanos una foto y lo revisamos). Sin abrir, tienes *14 días* desde que lo recibes.", prio=True, gana=True),
            faq(["cuanto tiempo me la guardais", "cuanto tiempo me lo guardais", "me lo guardais", "me la guardais", "cuanto tiempo lo guardais", "cuanto tiempo la guardais", "hasta cuando me lo guardais", "hasta cuando me la guardais"], "Un apartado te lo guardamos *48 h* en la tienda y lo pagas al recogerlo. Si necesitas algo más de tiempo, dínoslo y lo hablamos.", prio=True, gana=True),
            faq(["dosis exacta", "dosis+adelgazar", "tomo+adelgazar", "tomar+adelgazar", "cuantas+adelgazar", "pauta personalizada"], "La dosis recomendada viene en la etiqueta de cada producto y en su ficha de la web. Una pauta personalizada, y más para perder peso, mejor con un nutricionista o tu médico; Chechu también hace planes personalizados si quieres.", prio=True, gana=True),
            faq(["codigo+no funciona", "codigo+no me funciona", "codigo+no va", "codigo+no me deja", "codigo+no aplica", "codigo+no se aplica", "cupon+no funciona", "cupon+no me funciona", "descuento+no funciona", "descuento+no se aplica"], "Vaya 😕 Revisa que esté escrito tal cual (sin espacios), que no haya caducado y que el pedido cumpla sus condiciones (importe mínimo y productos). Los cupones activos salen en la sección de ofertas.", prio=True, gana=True),
            faq(["se confirma al momento", "se confirma+pago", "paypal+al momento", "bizum+al momento", "tarjeta+al momento", "cuando se confirma"], "Sí: con tarjeta, Bizum o PayPal el pago se confirma al momento y te llega el correo del pedido. La transferencia se confirma cuando recibimos el ingreso (1-2 días laborables).", prio=True, gana=True),
            faq(["sale gratis", "es gratis el envio", "envio gratis", "gratis+pido", "gratis+euros", "gastos de envio+euros", "cuanto para el envio gratis"], "🚚 El envío es *gratis desde 29,90 €* (península); por debajo cuesta 5,50 €. Recoger en la tienda siempre es gratis.", prio=True, gana=True),
            faq(["si no vengo", "no vengo a recoger", "si no lo recojo", "si no la recojo", "no paso a recoger", "si no paso", "si no voy a recoger", "no puedo ir a recoger"], "Un apartado te lo guardamos *48 h*. Si no pasas ni nos avisas, vuelve a la venta y no se te cobra nada. Si necesitas más tiempo, dínoslo por aquí y lo ampliamos.", prio=True, gana=True),
            faq(["he pedido+cambiar", "pedido+cambiar+sabor", "mi pedido+cambiar", "cambiar mi pedido", "cambiar el pedido", "modificar el pedido", "modificar mi pedido", "he pedido+cambio"], "Para cambiar algo de un pedido ya hecho, escríbenos a *info@aj7fitness.com* o llama al *949 028 282* (L-V, 10:00-14:00 y 17:00-20:00) cuanto antes con tu número de pedido (empieza por *AJ-*) y qué quieres cambiar: si todavía no ha salido, se cambia sin problema.", prio=True, gana=True),
            faq(["regalo para", "regalar a", "para regalar", "regalarle", "algo de regalo para", "regalo de cumpleanos", "regalo a mi"], "🎁 Para regalar a alguien que entrena, lo más seguro es algo que va a usar seguro: una camiseta o el shaker de AJ7, o una proteína en un sabor clásico (chocolate o vainilla). Si me dices su objetivo (ganar músculo, definir, rendir más) o tu presupuesto, te digo qué le pega más. Y si no acierta, se puede cambiar sin abrir en 14 días."),
            faq(["crear cuenta", "crear una cuenta", "como me registro", "crearme una cuenta", "hacerme una cuenta", "registrarme", "registrarse", "registro", "iniciar sesion", "inicio de sesion", "mi cuenta", "entrar con google", "dais regalo", "algun regalo", "regalais algo", "regalo gratis", "regalo con el pedido", "regalo por comprar", "teneis regalos", "hay regalo"], "🎁 Si te creas una cuenta (con tu correo o con Google, botón «Entrar» arriba a la derecha), en los pedidos desde *50 €* eliges un regalo: una barrita proteica o el shaker de AJ7. Además guardas tus datos para comprar más rápido y ves tus pedidos. Si quieres, también te avisamos de ofertas por correo.", prio=True, gana=True),
            faq(["factura"], "Sí, te hacemos factura con tu pedido: dinos el número de pedido y tus datos fiscales (nombre o razón social, NIF y dirección). La factura refleja lo que se ha pagado de verdad; si el pedido está pendiente de pago, se emite cuando se cobra.")]},
    "bloques": [
        {"tipo": "cinta", "palabras": ["Eat", "·", "Sleep", "·", "Train", "·", "Repeat", "·"]},
        {"tipo": "guia", "clase": "tinte", "kicker": "Guía AJ7", "eco": "GUÍA", "h2": "Qué es cada suplemento y para qué sirve",
         "p": "Antes de comprar: qué es cada cosa, para qué sirve y quién la necesita de verdad. Sin promesas milagro: ningún bote sustituye a comer bien, entrenar y descansar.", "items": [
            {"kicker": "Qué es", "eco": "PROTEÍNA", "por": ["Entrenas fuerza y quieres ganar o mantener músculo.", "Con la comida no llegas: si entrenas, se suele recomendar entre 1,4 y 2 g de proteína por kilo de peso al día.", "Quieres algo rápido después de entrenar o entre horas."], "arte": [["muslo", 2, 24, 52, "c"], ["arroz", 32, 56, 42, "a"], ["leche", 56, 4, 22, "s"], ["huevo", 82, 20, 15, "s"], ["ico:proteina", 74, 52, 25, "c"]], "icono": "proteina", "t1": "Proteína:", "t2": "la base del músculo", "p": "Leche (whey, aislado, caseína), carne o vegetal en polvo. Contribuye a aumentar y conservar la masa muscular. Te sirve si con la comida no llegas a la proteína que necesitas.", "cat": "proteinas", "cta": "Ver proteínas"},
            {"kicker": "Qué es", "eco": "CREATINA", "por": ["Entrenas fuerza o deportes de esfuerzos cortos: sprints, crossfit, fútbol.", "La tomas todos los días, 3 g, también los de descanso.", "Con agua, zumo o dentro de tu batido: da igual cómo."], "arte": [["pescado", 4, 20, 58, "c"], ["ico:mancuerna", 8, 62, 30, "s"], ["ico:creatina", 50, 48, 40, "a"]], "icono": "creatina", "osc": True, "t1": "Creatina:", "t2": "más fuerza en series cortas", "p": "La sustancia más estudiada del deporte. Con 3 g al día mejora el rendimiento en esfuerzos cortos e intensos, como las series de pesas. Sin fase de carga y a la hora que quieras.", "cat": "creatinas", "cta": "Ver creatinas"},
            {"kicker": "Qué es", "eco": "PRE", "por": ["Entrenas a primera hora o después de trabajar y vas sin energía.", "Lo tomas 20-30 minutos antes de entrenar.", "Si eres sensible a la cafeína o entrenas de noche, elige uno sin estimulantes."], "arte": [["cafe", 10, 30, 48, "c"], ["platano", 50, 12, 38, "s"], ["ico:preentreno", 56, 50, 34, "a"]], "icono": "preentreno", "t1": "Pre-entreno:", "t2": "energía para entrenar", "p": "Mezclas con cafeína, citrulina o beta-alanina que se toman 20-30 minutos antes. Para días de poca energía. Mira la cafeína: no más de una dosis, ni de noche ni en menores.", "cat": "preentrenos", "cta": "Ver pre-entrenos"},
            {"kicker": "Qué es", "eco": "AMINOS", "por": ["Entrenas en ayunas.", "Comes poca proteína o llevas una dieta vegetal.", "Si ya llegas a tu proteína diaria, puedes ahorrártelos."], "arte": [["huevo", 12, 34, 34, "c"], ["almendras", 44, 14, 36, "s"], ["brocoli", 50, 52, 36, "c"], ["ico:capsulas", 16, 6, 24, "a"]], "icono": "capsulas", "osc": True, "t1": "Aminoácidos:", "t2": "las piezas de la proteína", "p": "EAA (los 9 esenciales), BCAA o glutamina. Útiles si entrenas en ayunas o comes poca proteína; si ya tomas suficiente proteína, no son imprescindibles.", "cat": "aminoacidos", "cta": "Ver aminoácidos"},
            {"kicker": "Qué es", "eco": "GAINER", "por": ["Te cuesta comer lo suficiente para subir de peso.", "Lo tomas entre comidas o después de entrenar.", "Si lo que buscas es perder grasa, no es para ti."], "arte": [["avena", 8, 40, 50, "c"], ["platano", 50, 10, 36, "s"], ["leche", 64, 46, 26, "a"], ["ico:gainer", 20, 8, 24, "s"]], "icono": "gainer", "t1": "Ganadores:", "t2": "calorías para subir de peso", "p": "Hidratos y proteína juntos en un batido. Para quien no llega a comer lo suficiente para ganar peso. Si te cuesta perder grasa, no es para ti.", "cat": "gainers", "cta": "Ver ganadores"},
            {"kicker": "Qué es", "eco": "ENDURANCE", "por": ["Haces esfuerzos de más de una hora: carrera, bici o trail.", "Necesitas reponer hidratos y sales durante el esfuerzo.", "Pruébalo antes en un entreno, nunca el día de la carrera."], "arte": [["botella", 12, 18, 40, "c"], ["ico:correr", 44, 30, 48, "a"], ["platano", 18, 62, 30, "s"]], "icono": "gel", "osc": True, "t1": "Endurance:", "t2": "para entrenos largos", "p": "Geles, bebidas isotónicas y sales. Las bebidas de hidratos y electrolitos ayudan a mantener el rendimiento en esfuerzos de más de una hora: carrera, bici o trail.", "cat": "endurance", "cta": "Ver endurance"},
            {"kicker": "Qué es", "eco": "OMEGA3", "filtro": "omega", "por": ["Comes pescado azul menos de una o dos veces por semana.", "Buscas cubrir los 250 mg diarios de EPA y DHA.", "Lo tomas con una comida."], "arte": [["pescado", 6, 22, 66, "c"], ["ico:omega", 58, 52, 32, "a"], ["huevo", 20, 62, 20, "s"]], "icono": "omega", "t1": "Omega 3:", "t2": "la base que casi nadie cubre", "p": "Grasas EPA y DHA del pescado. Con 250 mg al día contribuyen al funcionamiento normal del corazón. Para quien come poco pescado azul.", "cat": "salud", "cta": "Ver salud"},
            {"kicker": "Qué es", "eco": "MAGNESIO", "filtro": "magnesio|vitamina|multivit", "por": ["Pasas poco tiempo al sol (vitamina D).", "Entrenas mucho y notas cansancio (magnesio).", "Tu dieta es poco variada."], "arte": [["sol", 54, 6, 38, "a"], ["brocoli", 10, 34, 44, "c"], ["almendras", 52, 52, 32, "s"], ["ico:vitaminas", 20, 4, 22, "s"]], "icono": "descanso", "osc": True, "t1": "Vitaminas y minerales:", "t2": "magnesio, D, multivitamínicos", "p": "Cubren lo que falta en la dieta. El magnesio contribuye a la función muscular normal y a disminuir el cansancio; la vitamina D, a mantener los músculos y huesos.", "cat": "vitaminas", "cta": "Ver vitaminas"}]},
        {"tipo": "manifiesto", "deco": "sil-biceps", "kicker": "Manifiesto", "eco": "MANIFIESTO", "h2html": "No vamos a decirte que este bote te va a cambiar <em>la vida</em>", "h2": "Manifiesto",
         "p": "Te vamos a decir si lo necesitas o no.", "criterios": [["Ningún bote construye músculo solo", "Sin comer bien, descansar y entrenar no hay nada que hacer.", "lonecesitas"], ["Te escuchamos antes de venderte", "Cuéntanos tu objetivo y te decimos qué necesitas. Sin coste y sin cita.", "escucha"], ["Solo lo que necesitas", "Marcas exclusivas y los mejores precios de la zona, desde 2016.", "medalla"]]},
        {"tipo": "cols", "kicker": "Comprar en AJ7", "eco": "ENVÍO", "h2": "Rápido, seguro y cerca", "items": [
            ["Sale hoy, llega en 24-48 h", "Con MRW, y gratis a partir de 29,90 €. Si estás en Guadalajara, lo recoges en tienda sin coste.", "envio"],
            ["Paga como quieras", "Tarjeta, Bizum, PayPal, contra reembolso o transferencia. Todo con pasarela segura del banco.", "seguro"],
            ["Asesoramiento de verdad", "Pregunta al asistente de la web y te contesta al momento, a cualquier hora.", "chat"],
            ["Stock real", "Lo que ves disponible, lo hay. Y si se agota, te avisamos cuando vuelve.", "preparado"]]},
        {"tipo": "tienda", "kicker": "Tienda física", "eco": "TIENDA", "h2": "Ven a vernos a la tienda", "p": "Somos más que una tienda: una familia donde tus objetivos son nuestra meta. Pásate, pregunta y prueba. En Instagram: @aj7.fitness.", "mapa": "AJ7 Fitness, Bulevar del Alto Tajo 2, Guadalajara",
         "datos": [["Dirección", "Bulevar del Alto Tajo, 2 · 19005 Guadalajara", "mapa"], ["Teléfono", "949 028 282", "persona"], ["WhatsApp", "624 025 626", "chat"], ["Correo", "info@aj7fitness.com", "trato"], ["Horario", "Lunes a viernes: 10:00–14:00 y 17:00–20:00 · Sábados y domingos: cerrado", "reloj"]]},
        {"tipo": "opiniones", "clase": "tinte", "kicker": "Opiniones", "eco": "5/5", "h2": "Lo que más valoran vuestros clientes", "puntos": [["Calidad-precio", "Lo primero que destacan en las opiniones públicas."], ["Variedad y sabores", "Con mención a las proteínas ISO+."], ["Envío en menos de 24 h", "Y las incidencias, resueltas rápido."], ["La atención del equipo", "El motivo por el que repiten."]],
         "nota": "En la web final aquí se cargan solas vuestras reseñas reales de Google, con su nota y su número de opiniones (eso también ayuda a salir más arriba en las búsquedas). En esta propuesta solo resumimos lo que ya dicen las opiniones públicas de la tienda."},
        {"tipo": "faq", "kicker": "Dudas", "eco": "FAQ", "h2": "Preguntas frecuentes", "items": [
            ["¿Cuánto tarda el envío y cuánto cuesta?", "Enviamos con MRW en 24-48 h laborables. Los pedidos hechos antes de las 18:00 salen el mismo día. El envío es gratis a partir de 29,90 €; por debajo cuesta 5,50 €."],
            ["¿Cómo puedo pagar?", "Con tarjeta, Bizum, PayPal, contra reembolso (en efectivo al repartidor) o transferencia bancaria. Con transferencia, el pedido sale cuando recibimos el ingreso."],
            ["¿Puedo recoger el pedido en la tienda?", "Sí, gratis, en Bulevar del Alto Tajo, 2 (Guadalajara). Te avisamos cuando esté listo."],
            ["¿Puedo devolver un producto?", "Tienes 14 días desde que lo recibes para devolverlo sin dar explicaciones (rellena el formulario de devoluciones). Por higiene y salud, los productos precintados como suplementos y alimentos solo se aceptan sin abrir; la ropa, sin usar y con su etiqueta, y se puede cambiar la talla. Todo tiene 3 años de garantía. Si llega con algún desperfecto, envíanos una foto y nos hacemos cargo."],
            ["¿Me podéis asesorar sobre qué tomar?", "Claro. Pregunta al asistente de la web («¿Te ayudo?») para dudas rápidas (precio, stock, cómo se toma, qué te conviene) y, si quieres una rutina a tu medida, mira los planes personalizados."]]},
        {"tipo": "cinta", "palabras": ["Eat", "·", "Sleep", "·", "Train", "·", "Repeat", "·"]}],
}

# ------------------------------------------------------------------ plantillas
def P(id, cat, nombre, precio, forma, color, color2="#1b1b1f", **k): return {"id": id, "cat": cat, "nombre": nombre, "precio": precio, "forma": forma, "color": color, "color2": color2, **k}

SUPLEMENTOS = {
    "id": "suplementos", "carpeta": "tiendas/suplementos", "pestanas": True, "gestion": "tiendas/suplementos/gestion", "horarioTexto": "Lunes a sábado: 10:00–14:00 y 17:00–20:30", "horarioLD": ["Mo-Sa 10:00-14:00", "Mo-Sa 17:00-20:30"], "nombre": "Forja Nutrición", "marcaCorta": "Forja", "prefijo": "FJ", "sub": "Suplementación deportiva",
    "titulo": "Forja Nutrición | Tienda de suplementación deportiva online", "desc": "Plantilla de tienda online de suplementación: catálogo con stock real, compra con tarjeta, Bizum y PayPal, asistente de WhatsApp y panel.",
    "fuentes": "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Barlow:wght@400;500;600;700;800&display=swap",
    "tema": {"--marca": "#e8501a", "--marca2": "#c33f10", "--tinta": "#17191c", "--suave": "#5d626b", "--fondo": "#ffffff", "--capa": "#f4f3f1", "--linea": "#e4e2de", "--radio": "8px",
             "--f-titulo": "'Barlow Condensed',system-ui,sans-serif", "--f-texto": "Barlow,system-ui,sans-serif", "--t-peso": "800", "--t-caja": "uppercase", "--t-espacio": "0", "--prod-fondo": "#f4f3f1",
             "--cab-fondo": "#17191c", "--cab-tinta": "#fff", "--hero-fondo": "#17191c", "--hero-tinta": "#fff", "--hero-acento": "#ff7a45"},
    "hero": {"h1": "Lo que entrenas <em>se forja</em> aquí", "p": "Proteínas, creatina y todo lo que necesitas para rendir, con asesoramiento antes de comprar y envío en 24 h.", "cta": ["Ver el catálogo", "#catalogo"], "cta2": "Pregunta al asistente", "datos": ["Envío en 24 h", "Gratis desde 35 €", "Pago con tarjeta, Bizum o PayPal"]},
    "textos": {"todo": "Todo el catálogo"}, "direccion": "Calle del Deporte, 14 · Tu ciudad", "telefono": "900 000 000", "tiendaFisica": True,
    "envio": {"empresa": "mensajería", "plazo": "24 h", "coste": 4.9, "gratisDesde": 35, "nota": "Sale hoy si pides antes de las 17:00."}, "pagos": ["tarjeta", "bizum", "paypal", "reembolso"],
    "categorias": [
        {"id": "proteinas", "nombre": "Proteínas", "claves": ["proteina", "whey", "isolate", "batido", "caseina"], "descripcion": "Concentrados, aislados y veganas."},
        {"id": "creatina", "nombre": "Creatina y fuerza", "claves": ["creatina", "fuerza", "creapure"], "descripcion": "Creatina monohidrato y apoyo a la fuerza."},
        {"id": "pre", "nombre": "Pre-entreno y energía", "claves": ["pre entreno", "preentreno", "energia", "cafeina", "bcaa", "aminoacidos"], "descripcion": "Energía, foco y aminoácidos."},
        {"id": "salud", "nombre": "Salud", "claves": ["vitaminas", "omega", "omega 3", "magnesio", "colageno", "salud"], "descripcion": "Vitaminas, omega 3 y descanso."},
        {"id": "snacks", "nombre": "Barritas y accesorios", "claves": ["barritas", "barrita", "shaker", "crema de cacahuete", "accesorios", "snack"], "descripcion": "Para picar bien y entrenar cómodo."}],
    "objetivos": [
        {"id": "musculo", "nombre": "Ganar músculo", "claves": ["ganar musculo", "volumen", "masa muscular", "hipertrofia"], "consejo": "Para ganar músculo, proteína suficiente cada día y creatina (3–5 g). Empieza por aquí:"},
        {"id": "definir", "nombre": "Perder grasa", "claves": ["perder grasa", "definir", "adelgazar", "bajar de peso"], "consejo": "Para definir manda la dieta. Esto te ayuda a mantener la proteína alta y el hambre a raya:"},
        {"id": "rendimiento", "nombre": "Rendir más", "claves": ["rendimiento", "energia", "aguantar mas", "rendir"], "consejo": "Para rendir más en el entreno:"},
        {"id": "salud", "nombre": "Cuidarme", "claves": ["salud", "dormir", "articulaciones", "defensas"], "consejo": "Lo básico para cuidarte por dentro:"}],
    "productos": [
        P("whey-choco", "proteinas", "Whey Forja 1 kg · chocolate", 32.9, "bote", "#e8501a", marca="Forja", destacado=True, objetivos=["musculo", "definir"], detalle="24 g de proteína por toma, 33 tomas. Se mezcla sin grumos.", claves=["whey", "whey de chocolate", "proteina de chocolate"], variantes={"nombre": "Sabor", "opciones": ["Chocolate", "Vainilla", "Fresa", "Cookies"]}),
        P("whey-2kg", "proteinas", "Whey Forja 2 kg · vainilla", 56.9, "bote", "#f0b429", marca="Forja", antes=64.9, objetivos=["musculo"], detalle="El formato que más sale a cuenta: 66 tomas.", claves=["whey 2 kg", "whey de vainilla"]),
        P("isolate", "proteinas", "Isolate Zero 900 g · sin lactosa", 44.5, "bote", "#1f6feb", marca="Forja", destacado=True, objetivos=["musculo", "definir"], detalle="90 % de proteína, sin azúcar ni lactosa.", claves=["isolate", "aislado", "proteina sin lactosa", "sin lactosa"]),
        P("vegana", "proteinas", "Proteína vegana 1 kg · guisante y arroz", 34.9, "bolsa", "#3f8f4f", marca="Verde Vivo", objetivos=["musculo"], stock=0, detalle="Sin lactosa ni gluten.", claves=["proteina vegana", "vegana", "proteina vegetal"]),
        P("caseina", "proteinas", "Caseína micelar 900 g", 38.9, "bote", "#6b4fbb", marca="Forja", objetivos=["musculo"], detalle="Liberación lenta, para antes de dormir.", claves=["caseina"]),
        P("creatina", "creatina", "Creatina Creapure® 500 g", 29.9, "bote", "#17191c", "#e8501a", marca="Forja", destacado=True, objetivos=["musculo", "rendimiento"], detalle="100 % monohidrato Creapure®. 3–5 g al día: 100 tomas.", claves=["creatina", "creapure", "creatina monohidrato"]),
        P("creatina-caps", "creatina", "Creatina en cápsulas · 180 uds", 22.5, "tarro", "#444b55", marca="Forja", objetivos=["musculo", "rendimiento"], claves=["creatina en capsulas"]),
        P("pre", "pre", "Pre-entreno Fragua 300 g · frutos rojos", 27.9, "bote", "#c81e3a", marca="Forja", nuevo=True, objetivos=["rendimiento"], detalle="Con cafeína y citrulina. No recomendado por la tarde ni para menores.", claves=["pre entreno", "preentreno", "pre workout"]),
        P("bcaa", "pre", "BCAA 2:1:1 · 300 g · limón", 21.9, "bote", "#d4b106", marca="Forja", objetivos=["rendimiento"], claves=["bcaa", "aminoacidos"]),
        P("cafeina", "pre", "Cafeína 200 mg · 120 cápsulas", 10.9, "tarro", "#5a3b22", marca="Forja", objetivos=["rendimiento", "definir"], stock=3, minimo=5, claves=["cafeina"]),
        P("omega", "salud", "Omega 3 · 120 perlas", 16.5, "tarro", "#2a7fb8", marca="Forja Salud", objetivos=["salud"], claves=["omega 3", "omega"]),
        P("magnesio", "salud", "Magnesio bisglicinato · 120 cáps.", 18.9, "tarro", "#2f9e8f", marca="Forja Salud", objetivos=["salud"], claves=["magnesio"]),
        P("multi", "salud", "Multivitamínico diario · 90 cáps.", 14.9, "tarro", "#e07b00", marca="Forja Salud", objetivos=["salud"], claves=["multivitaminico", "vitaminas"]),
        P("barritas", "snacks", "Barritas proteicas · caja de 12", 23.9, "caja", "#7a4a2b", marca="Forja", objetivos=["definir"], detalle="20 g de proteína por barrita. Chocolate y avellana.", claves=["barritas", "barritas proteicas"]),
        P("cacahuete", "snacks", "Crema de cacahuete 100 % · 1 kg", 8.9, "tarro", "#b9772e", marca="Forja", claves=["crema de cacahuete", "mantequilla de cacahuete"]),
        P("shaker", "snacks", "Shaker 700 ml", 5.9, "botella", "#17191c", "#e8501a", marca="Forja", claves=["shaker", "mezclador"]),
P("whey-fresa", "proteinas", "Whey Forja 1 kg · fresa", 32.9, "bote", "#e85d7a", marca="Forja", nuevo=True, objetivos=["musculo"], variantes={"nombre": "Sabor", "opciones": ["Fresa", "Fresa y plátano"]}, detalle="24 g de proteína por toma. Sabor fresa natural.", claves=["whey de fresa"]),
P("isolate-choco", "proteinas", "Isolate Zero 900 g · chocolate", 44.5, "bote", "#5b3a29", marca="Forja", antes=49.9, objetivos=["musculo", "definir"], detalle="90 % de proteína, sin azúcar ni lactosa.", claves=["isolate de chocolate"]),
P("clear-whey", "proteinas", "Clear Whey 500 g · limonada", 29.9, "bolsa", "#f2d43c", marca="Atlas Labs", nuevo=True, objetivos=["definir"], detalle="Proteína aislada transparente, refrescante, como un zumo.", claves=["clear whey", "proteina clear"]),
P("gainer", "proteinas", "Gainer Volumen 3 kg · cookies", 39.9, "bolsa", "#7a5c3e", marca="Atlas Labs", antes=44.9, objetivos=["musculo"], detalle="Hidratos y proteína para quien no llega a las calorías.", claves=["gainer", "ganar peso"]),
P("creatina-1kg", "creatina", "Creatina Creapure® 1 kg", 49.9, "bote", "#17191c", "#e8501a", marca="Forja", antes=56.9, objetivos=["musculo", "rendimiento"], detalle="El formato ahorro: 200 tomas de 5 g.", claves=["creatina 1 kg"]),
P("hmb", "creatina", "HMB 1000 mg · 120 cáps.", 19.9, "tarro", "#6d7b8d", marca="Atlas Labs", objetivos=["musculo"], claves=["hmb"]),
P("pre-sin", "pre", "Pre-entreno sin cafeína 300 g · mango", 26.9, "bote", "#f39a1f", marca="Forja", nuevo=True, objetivos=["rendimiento"], detalle="Citrulina y beta-alanina, sin estimulantes: vale para entrenar por la tarde.", claves=["pre entreno sin cafeina", "sin estimulantes"]),
P("electrolitos", "pre", "Electrolitos · 20 sobres", 14.9, "caja", "#1aa3c8", marca="Atlas Labs", objetivos=["rendimiento"], claves=["electrolitos", "sales"]),
P("geles", "pre", "Gel energético con cafeína · caja de 12", 21.6, "caja", "#2f7d32", marca="Atlas Labs", nuevo=True, objetivos=["rendimiento"], claves=["geles", "gel energetico"]),
P("vitd", "salud", "Vitamina D3 + K2 · 90 cáps.", 12.9, "tarro", "#f5b400", marca="Forja Salud", objetivos=["salud"], claves=["vitamina d"]),
P("colageno", "salud", "Colágeno con magnesio · 300 g", 24.9, "bote", "#b28dd6", marca="Forja Salud", antes=27.9, objetivos=["salud"], claves=["colageno", "articulaciones"]),
P("melatonina", "salud", "Melatonina 1,9 mg · 60 comp.", 7.9, "tarro", "#3b4a7a", marca="Forja Salud", objetivos=["salud"], claves=["melatonina", "dormir"]),
P("avena", "snacks", "Harina de avena 1 kg", 9.9, "bolsa", "#8a5a3c", marca="Forja", variantes={"nombre": "Sabor", "opciones": ["Brownie", "Neutra", "Galleta"]}, claves=["avena"]),
P("cinturon", "snacks", "Cinturón de levantamiento · cuero", 34.9, "caja", "#2b2b2b", marca="Forja", claves=["cinturon"]),
P("straps", "snacks", "Straps de agarre · par", 9.9, "caja", "#e8501a", marca="Forja", nuevo=True, claves=["straps"])],
    "bot": {"ejemplo": "creatina", "envios": "🚚 Envío en 24 h, gratis desde 35 € (si no, 4,90 €).\n🏬 Recogida gratis en tienda.\n💳 Tarjeta, Bizum, PayPal o contra reembolso.\n↩️ 14 días para devoluciones.",
            "sugerencias": ["¿Tenéis creatina?", "Quiero ganar músculo", "Algo sin lactosa", "¿Cuánto tarda el envío?", "Mi pedido"],
            "cuidado": [{"claves": ["embarazada", "embarazo", "medicacion", "medicamento", "diabetes", "enfermedad", "tension alta"], "texto": "Con temas de salud lo primero es tu médico: por aquí no damos consejo médico 🙏"}],
            "faqs": [faq(["envio", "envios", "tarda", "cuando llega", "portes"], "🚚 Enviamos en *24 h*. Gratis desde 35 €; por debajo, 4,90 €. También puedes recoger en tienda."),
                     faq(["pago", "pagar", "tarjeta", "bizum", "paypal", "contra reembolso"], "💳 Tarjeta, Bizum, PayPal o contra reembolso."),
                     faq(["devolucion", "devolver"], "↩️ Tienes 14 días para devolverlo sin abrir."),
                     faq(["como se toma la creatina", "cuanta creatina"], "Como orientación: 3–5 g de creatina al día, todos los días. Manda la etiqueta y, si tienes alguna condición de salud, tu médico."),
                     faq(["horario", "donde estais", "direccion"], "📍 Calle del Deporte, 14. De lunes a sábado, de 10:00 a 14:00 y de 17:00 a 21:00.")]},
    "bloques": [
        {"tipo": "cinta", "palabras": ["Entrena", "·", "Come bien", "·", "Descansa", "·", "Repite", "·"]},
        {"tipo": "cols", "clase": "tinte", "h2": "Compras con cabeza", "items": [["Te decimos qué te hace falta (y qué no)", "El asistente te orienta según tu objetivo y, si quieres, te atiende una persona."], ["Stock real", "Lo que ves disponible, lo hay. Si se agota, te avisamos cuando vuelve."], ["En casa en 24 h", "Gratis desde 35 €, o lo recoges en tienda."], ["Paga como quieras", "Tarjeta, Bizum, PayPal o contra reembolso."]]},
        {"tipo": "faq", "h2": "Preguntas frecuentes", "items": [["¿Cuánto tarda el envío?", "24 h en península. Gratis desde 35 €."], ["¿Cómo puedo pagar?", "Tarjeta, Bizum, PayPal o contra reembolso."], ["¿Puedo devolverlo?", "Sí, tienes 14 días si no lo has abierto."]]}],
}

MODA = {
    "id": "moda", "carpeta": "tiendas/moda", "pestanas": True, "gestion": "tiendas/moda/gestion", "horarioTexto": "Lunes a sábado: 10:00–14:00 y 17:00–20:30", "horarioLD": ["Mo-Sa 10:00-14:00", "Mo-Sa 17:00-20:30"], "nombre": "Lona & Hilo", "marcaCorta": "L&H", "prefijo": "LH", "sub": "Ropa hecha para durar",
    "titulo": "Lona & Hilo | Tienda de ropa online", "desc": "Plantilla de tienda online de moda: tallas, stock real, compra con tarjeta y Bizum, asistente de WhatsApp y panel.",
    "fuentes": "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=DM+Sans:wght@400;500;600;700&display=swap",
    "tema": {"--marca": "#23392d", "--marca2": "#16261d", "--tinta": "#1d1b18", "--suave": "#6a655c", "--fondo": "#faf8f4", "--capa": "#f0ece4", "--linea": "#e2dccf", "--radio": "4px",
             "--f-titulo": "Fraunces,Georgia,serif", "--f-texto": "'DM Sans',system-ui,sans-serif", "--t-peso": "500", "--t-caja": "none", "--t-espacio": "-.02em", "--prod-fondo": "#f0ece4",
             "--cab-fondo": "#faf8f4", "--cab-tinta": "#1d1b18", "--hero-fondo": "#e6dfd2", "--hero-tinta": "#1d1b18", "--hero-acento": "#23392d"},
    "hero": {"h1": "Ropa que aguanta <em>más de una temporada</em>", "p": "Básicos de algodón orgánico y lino, hechos cerca y pensados para que no tengas que volver a comprarlos el año que viene.", "cta": ["Ver la colección", "#catalogo"], "cta2": "¿Dudas con la talla?", "datos": ["Cambios de talla gratis", "Envío en 24-48 h", "Hecho en España y Portugal"]},
    "textos": {"todo": "Toda la colección"}, "iva": {"general": 21}, "direccion": "Calle de los Tintes, 9 · Tu ciudad", "telefono": "900 000 000", "tiendaFisica": True,
    "envio": {"empresa": "mensajería", "plazo": "24-48 h", "coste": 3.95, "gratisDesde": 60, "nota": "Con seguimiento por WhatsApp."}, "pagos": ["tarjeta", "bizum", "paypal"],
    "categorias": [
        {"id": "camisetas", "nombre": "Camisetas", "claves": ["camiseta", "camisetas"], "descripcion": "Algodón orgánico de 180 g."},
        {"id": "sudaderas", "nombre": "Sudaderas y punto", "claves": ["sudadera", "sudaderas", "jersey", "punto"], "descripcion": "Felpa perchada y lana merina."},
        {"id": "pantalones", "nombre": "Pantalones", "claves": ["pantalon", "pantalones", "vaqueros", "chinos"], "descripcion": "Lona, sarga y lino."},
        {"id": "complementos", "nombre": "Complementos", "claves": ["gorra", "bolsa", "calcetines", "complementos", "tote"], "descripcion": "Lo que remata el conjunto."}],
    "productos": [
        P("cam-blanca", "camisetas", "Camiseta de algodón orgánico · crudo", 29, "camiseta", "#efe9dc", tinta="#1d1b18", destacado=True, etiqueta="L&H", detalle="180 g, corte recto. No encoge.", variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}, claves=["camiseta blanca", "camiseta cruda"]),
        P("cam-verde", "camisetas", "Camiseta de algodón orgánico · verde botella", 29, "camiseta", "#23392d", destacado=True, etiqueta="L&H", variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}, claves=["camiseta verde"]),
        P("cam-raya", "camisetas", "Camiseta marinera de rayas", 35, "camiseta", "#22324d", etiqueta="MARINERA", nuevo=True, variantes={"nombre": "Talla", "opciones": ["S", "M", "L"]}, claves=["marinera", "camiseta de rayas"]),
        P("sud-gris", "sudaderas", "Sudadera de felpa · gris piedra", 65, "camiseta", "#8a8880", etiqueta="FELPA", antes=79, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}, claves=["sudadera gris"]),
        P("sud-teja", "sudaderas", "Sudadera de felpa · teja", 79, "camiseta", "#a8452c", etiqueta="FELPA", destacado=True, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}, claves=["sudadera teja", "sudadera roja"]),
        P("jersey", "sudaderas", "Jersey de lana merina · marino", 95, "camiseta", "#1f2a44", etiqueta="MERINO", stock=2, minimo=3, variantes={"nombre": "Talla", "opciones": ["M", "L"]}, claves=["jersey", "jersey de lana"]),
        P("chino", "pantalones", "Pantalón chino de sarga · arena", 69, "prenda", "#c9b48e", "#6a5a3c", variantes={"nombre": "Talla", "opciones": ["38", "40", "42", "44", "46"]}, claves=["chino", "pantalon chino"]),
        P("lona", "pantalones", "Pantalón de lona · negro lavado", 75, "prenda", "#2b2a28", "#8a8880", nuevo=True, variantes={"nombre": "Talla", "opciones": ["38", "40", "42", "44"]}, claves=["pantalon negro", "pantalon de lona"]),
        P("lino", "pantalones", "Pantalón de lino · crudo", 72, "prenda", "#e4dcc9", "#6a655c", stock=0, variantes={"nombre": "Talla", "opciones": ["38", "40", "42"]}, claves=["pantalon de lino", "lino"]),
        P("gorra", "complementos", "Gorra de lona encerada", 28, "caja", "#3c4a35", "#1d1b18", etiqueta="GORRA", claves=["gorra"]),
        P("tote", "complementos", "Bolsa tote de lona gruesa", 24, "bolsa", "#d9cdb4", "#1d1b18", etiqueta="TOTE", claves=["bolsa", "tote"]),
        P("calcetines", "complementos", "Calcetines de algodón · pack de 3", 15, "caja", "#a8452c", "#1d1b18", etiqueta="PACK 3", claves=["calcetines"]),
P("cam-negra", "camisetas", "Camiseta de algodón orgánico · negro", 29, "camiseta", "#1d1d1f", nuevo=True, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("cam-mostaza", "camisetas", "Camiseta de algodón orgánico · mostaza", 29, "camiseta", "#d4a017", antes=35, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("polo", "camisetas", "Polo de piqué · azul marino", 45, "camiseta", "#1f2f4f", variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("camisa-lino", "camisetas", "Camisa de lino · blanco roto", 59, "camiseta", "#f1ede4", nuevo=True, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("sud-capucha", "sudaderas", "Sudadera con capucha · verde bosque", 79, "camiseta", "#2f4a35", antes=89, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("cardigan", "sudaderas", "Cárdigan de algodón · avena", 85, "camiseta", "#d8c8a8", nuevo=True, variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("jersey-gris", "sudaderas", "Jersey de cuello alto · gris", 89, "camiseta", "#8b8f94", variantes={"nombre": "Talla", "opciones": ["S", "M", "L", "XL"]}),
P("bermuda", "pantalones", "Bermuda de sarga · oliva", 49, "prenda", "#6b6b3a", antes=55, variantes={"nombre": "Talla", "opciones": ["38", "40", "42", "44", "46"]}),
P("jogger", "pantalones", "Pantalón jogger de felpa · gris", 59, "prenda", "#9aa0a6", nuevo=True, variantes={"nombre": "Talla", "opciones": ["38", "40", "42", "44", "46"]}),
P("vaquero", "pantalones", "Vaquero recto · índigo", 79, "prenda", "#2a3d66", variantes={"nombre": "Talla", "opciones": ["38", "40", "42", "44", "46"]}),
P("bufanda", "complementos", "Bufanda de lana merina · teja", 39, "caja", "#c2562b"),
P("cinturon-piel", "complementos", "Cinturón de piel curtida · marrón", 45, "caja", "#6b4226"),
P("gorro", "complementos", "Gorro de punto · crudo", 25, "caja", "#efe8da", antes=29),
P("mochila", "complementos", "Mochila de lona encerada", 89, "bolsa", "#4b5a3a", nuevo=True)],
    "bot": {"ejemplo": "sudadera teja", "envios": "🚚 Envío en 24-48 h, gratis desde 60 € (si no, 3,95 €).\n↔️ Cambios de talla gratis durante 30 días.\n💳 Tarjeta, Bizum o PayPal.",
            "sugerencias": ["¿Tenéis la sudadera teja en M?", "¿Cómo tallan las camisetas?", "¿Puedo cambiar la talla?", "¿Cuánto tarda el envío?", "Mi pedido"],
            "faqs": [faq(["talla", "tallan", "tallaje", "que talla", "guia de tallas", "me queda"], "Tallamos normal: si dudas entre dos, coge la grande en sudaderas y la tuya de siempre en camisetas. Dime tu altura y lo que sueles llevar y te digo. Y el cambio de talla es gratis."),
                     faq(["cambio", "cambiar", "devolucion", "devolver"], "↔️ Tienes 30 días. El cambio de talla es gratis (te mandamos la nueva y recogemos la otra); la devolución, también."),
                     faq(["envio", "envios", "tarda", "cuando llega"], "🚚 24-48 h. Gratis desde 60 €; por debajo, 3,95 €."),
                     faq(["pago", "pagar", "tarjeta", "bizum", "paypal"], "💳 Tarjeta, Bizum o PayPal."),
                     faq(["lavar", "lavado", "encoge", "secadora"], "Lava a 30 °C y tiende a la sombra. El algodón viene prelavado: no encoge. La lana merina, mejor a mano o en programa de lana.")]},
    "bloques": [
        {"tipo": "cinta", "palabras": ["Algodón orgánico", "·", "Hecho cerca", "·", "Hecho para durar", "·"]},
        {"tipo": "cols", "clase": "tinte", "h2": "Menos ropa, mejor hecha", "items": [["Tejidos que duran", "Algodón orgánico de 180 g, felpa perchada, lino europeo y lana merina."], ["Hecho cerca", "Talleres pequeños en España y Portugal que conocemos por su nombre."], ["Cambios de talla gratis", "Durante 30 días. Te mandamos la nueva antes de recoger la otra."], ["Reparamos lo nuestro", "Si se descose, nos lo mandas y lo arreglamos."]]},
        {"tipo": "faq", "h2": "Preguntas frecuentes", "items": [["¿Cómo sé mi talla?", "Cada prenda tiene sus medidas. Si dudas, pregunta al asistente con tu altura y lo que sueles llevar."], ["¿Puedo cambiar la talla?", "Sí, gratis, durante 30 días."], ["¿Cuánto tarda el envío?", "24-48 h. Gratis desde 60 €."]]}],
}

PERFUMERIA = {
    "id": "perfumeria", "carpeta": "tiendas/perfumeria", "pestanas": True, "gestion": "tiendas/perfumeria/gestion", "horarioTexto": "Lunes a sábado: 10:00–14:00 y 17:00–20:30", "horarioLD": ["Mo-Sa 10:00-14:00", "Mo-Sa 17:00-20:30"], "nombre": "Ámbar y Lirio", "marcaCorta": "Á&L", "prefijo": "AL", "sub": "Perfumería de autor",
    "titulo": "Ámbar y Lirio | Perfumería online", "desc": "Plantilla de tienda online de perfumería: catálogo por familia olfativa, muestras, compra con tarjeta y Bizum, asistente de WhatsApp y panel.",
    "fuentes": "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Jost:wght@400;500;600&display=swap",
    "tema": {"--marca": "#6b1e3a", "--marca2": "#4f1429", "--tinta": "#211a1c", "--suave": "#6d6266", "--fondo": "#fcf9f5", "--capa": "#f4ede4", "--linea": "#e8ddd0", "--radio": "2px",
             "--f-titulo": "'Cormorant Garamond',Georgia,serif", "--f-texto": "Jost,system-ui,sans-serif", "--t-peso": "600", "--t-caja": "none", "--t-espacio": "-.01em", "--prod-fondo": "#f4ede4",
             "--cab-fondo": "#fcf9f5", "--cab-tinta": "#211a1c", "--hero-fondo": "#3a1322", "--hero-tinta": "#fbeee6", "--hero-acento": "#e9b98f"},
    "hero": {"h1": "Un perfume que <em>no lleva todo el mundo</em>", "p": "Casas pequeñas, composiciones con carácter y muestras para probar en casa antes de decidirte.", "cta": ["Descubrir perfumes", "#catalogo"], "cta2": "Te ayudo a elegir", "datos": ["Muestras de 2 ml", "Envuelto para regalo", "Envío en 24-48 h"]},
    "textos": {"todo": "Todos los perfumes"}, "direccion": "Pasaje de las Flores, 3 · Tu ciudad", "telefono": "900 000 000", "tiendaFisica": True,
    "envio": {"empresa": "mensajería", "plazo": "24-48 h", "coste": 4.5, "gratisDesde": 70, "nota": "Protegido y envuelto para regalo sin coste."}, "pagos": ["tarjeta", "bizum", "paypal"],
    "categorias": [
        {"id": "citricos", "nombre": "Cítricos y frescos", "claves": ["citrico", "citricos", "fresco", "frescos", "limpio", "verano"], "descripcion": "Bergamota, neroli, té verde."},
        {"id": "florales", "nombre": "Florales", "claves": ["floral", "florales", "rosa", "jazmin", "flores"], "descripcion": "Rosa, iris, azahar."},
        {"id": "amaderados", "nombre": "Amaderados y especiados", "claves": ["amaderado", "amaderados", "madera", "especiado", "oud", "intenso", "invierno"], "descripcion": "Cedro, sándalo, ámbar."},
        {"id": "hogar", "nombre": "Hogar y muestras", "claves": ["vela", "velas", "mikado", "hogar", "muestra", "muestras", "regalo"], "descripcion": "Velas, difusores y sets de prueba."}],
    "objetivos": [
        {"id": "regalo", "nombre": "Para regalar", "claves": ["regalo", "regalar", "para mi madre", "para mi novia", "para mi novio", "para mi padre"], "consejo": "Para regalar sin fallar, lo más agradecido son los que gustan a casi todo el mundo, y el set de muestras si no conoces sus gustos:"},
        {"id": "diario", "nombre": "Para el día a día", "claves": ["diario", "oficina", "trabajo", "discreto", "suave"], "consejo": "Para llevar a diario, mejor frescos y limpios, que no cansen:"},
        {"id": "noche", "nombre": "Para la noche", "claves": ["noche", "salir", "cena", "especial"], "consejo": "Para la noche, con más cuerpo y estela:"}],
    "productos": [
        P("neroli", "citricos", "Neroli de Sevilla · eau de parfum 50 ml", 78, "frasco", "#f1d9a3", "#6b1e3a", marca="Casa Azahar", destacado=True, objetivos=["diario", "regalo"], detalle="Flor de naranjo, bergamota y almizcle blanco. Luminoso y limpio.", variantes={"nombre": "Tamaño", "opciones": ["50 ml", "100 ml"]}, claves=["neroli", "azahar"]),
        P("te-verde", "citricos", "Té Verde y Yuzu · eau de toilette 100 ml", 54, "frasco", "#cfe0b8", "#2f4a2a", marca="Atelier Norte", objetivos=["diario"], detalle="Fresco, ligero, para todos los días.", claves=["te verde", "yuzu"]),
        P("higuera", "citricos", "Higuera al sol · eau de parfum 50 ml", 82, "frasco", "#b9c98a", "#3a4a22", marca="Casa Azahar", nuevo=True, objetivos=["diario"], claves=["higuera", "higo"]),
        P("rosa", "florales", "Rosa de Damasco · eau de parfum 50 ml", 92, "frasco", "#e7a3ae", "#6b1e3a", marca="Maison Lirio", destacado=True, objetivos=["regalo", "noche"], detalle="Rosa, pimienta rosa y pachulí. Elegante, nada empalagoso.", claves=["rosa", "rosa de damasco"]),
        P("iris", "florales", "Iris Empolvado · eau de parfum 50 ml", 98, "frasco", "#c9bfe0", "#3a2d5c", marca="Maison Lirio", objetivos=["regalo"], stock=2, minimo=3, claves=["iris"]),
        P("jazmin", "florales", "Jazmín de noche · extracto 30 ml", 110, "frasco", "#f4ead2", "#211a1c", marca="Maison Lirio", objetivos=["noche"], antes=125, claves=["jazmin"]),
        P("ambar", "amaderados", "Ámbar Negro · eau de parfum 50 ml", 105, "frasco", "#6b3a1e", "#211a1c", marca="Ámbar y Lirio", destacado=True, objetivos=["noche"], detalle="Ámbar, vainilla ahumada y cedro. Con mucha estela.", claves=["ambar", "ambar negro"]),
        P("sandalo", "amaderados", "Sándalo y Cardamomo · eau de parfum 50 ml", 96, "frasco", "#c8a777", "#4a3418", marca="Atelier Norte", objetivos=["noche", "regalo"], claves=["sandalo", "cardamomo"]),
        P("oud", "amaderados", "Oud Real · extracto 30 ml", 145, "frasco", "#3a1322", "#e9b98f", marca="Ámbar y Lirio", objetivos=["noche"], stock=0, claves=["oud"]),
        P("muestras", "hogar", "Set de 6 muestras de 2 ml", 18, "caja", "#e9b98f", "#6b1e3a", marca="Ámbar y Lirio", etiqueta="6 MUESTRAS", objetivos=["regalo", "diario"], detalle="Elige seis perfumes y pruébalos en casa. Te descontamos los 18 € si luego compras uno.", claves=["muestras", "set de muestras", "probar"]),
        P("vela", "hogar", "Vela perfumada · higuera · 220 g", 34, "tarro", "#f4ede4", "#6b1e3a", marca="Ámbar y Lirio", etiqueta="HIGUERA", objetivos=["regalo"], claves=["vela", "velas"]),
        P("mikado", "hogar", "Difusor mikado · ámbar · 200 ml", 39, "botella", "#a8683a", "#211a1c", marca="Ámbar y Lirio", etiqueta="ÁMBAR", claves=["mikado", "difusor"]),
P("bergamota", "citricos", "Bergamota y Vetiver · eau de parfum", 84, "frasco", "#c9d86b", marca="Atelier Norte", nuevo=True, objetivos=["diario"], variantes={"nombre": "Tamaño", "opciones": ["30 ml", "50 ml", "100 ml"]}),
P("limon-sal", "citricos", "Limón y Sal Marina · eau de toilette 100 ml", 49, "frasco", "#f1e27a", marca="Casa Azahar", antes=58, objetivos=["diario"]),
P("mandarina", "citricos", "Mandarina Verde · colonia 200 ml", 38, "frasco", "#f19a3e", marca="Casa Azahar", objetivos=["diario"]),
P("peonia", "florales", "Peonía y Lichi · eau de parfum", 88, "frasco", "#f2a7b8", marca="Maison Lirio", nuevo=True, objetivos=["regalo"], variantes={"nombre": "Tamaño", "opciones": ["30 ml", "50 ml", "100 ml"]}),
P("tuberosa", "florales", "Tuberosa Blanca · extracto 30 ml", 118, "frasco", "#f4efe1", marca="Maison Lirio", objetivos=["noche"]),
P("violeta", "florales", "Violeta y Cuero · eau de parfum 50 ml", 94, "frasco", "#7d5ba6", marca="Ámbar y Lirio", antes=104, objetivos=["noche"]),
P("vetiver", "amaderados", "Vetiver Ahumado · eau de parfum 50 ml", 99, "frasco", "#5a6b4a", marca="Atelier Norte", objetivos=["noche"]),
P("cedro", "amaderados", "Cedro y Pimienta Rosa · eau de parfum 100 ml", 128, "frasco", "#9a6b4c", marca="Atelier Norte", nuevo=True, objetivos=["regalo"]),
P("vainilla", "amaderados", "Vainilla de Madagascar · eau de parfum", 89, "frasco", "#e8c98f", marca="Ámbar y Lirio", antes=99, objetivos=["regalo", "noche"], variantes={"nombre": "Tamaño", "opciones": ["30 ml", "50 ml", "100 ml"]}),
P("vela-ambar", "hogar", "Vela perfumada · ámbar · 220 g", 34, "tarro", "#8a4b2d", marca="Ámbar y Lirio", nuevo=True, objetivos=["regalo"]),
P("bruma", "hogar", "Bruma para el hogar · higuera · 100 ml", 29, "botella", "#6b8f5a", marca="Ámbar y Lirio"),
P("muestras-flor", "hogar", "Set de 6 muestras florales · 2 ml", 18, "caja", "#f2a7b8", marca="Ámbar y Lirio", objetivos=["regalo"]),
P("estuche", "hogar", "Estuche regalo con 3 miniaturas de 10 ml", 59, "caja", "#6b1e3a", marca="Ámbar y Lirio", antes=66, objetivos=["regalo"])],
    "bot": {"ejemplo": "algo fresco para diario", "envios": "🚚 Envío en 24-48 h, gratis desde 70 € (si no, 4,50 €).\n🎁 Envuelto para regalo sin coste.\n💳 Tarjeta, Bizum o PayPal.\n↩️ 14 días si no se ha abierto.",
            "sugerencias": ["Busco un regalo para mi madre", "Algo fresco para diario", "¿Tenéis muestras?", "¿Lo envolvéis para regalo?", "Mi pedido"],
            "faqs": [faq(["muestra", "muestras", "probar antes"], "Sí: el *set de 6 muestras* (18 €) te deja probar en casa, y te descontamos esos 18 € si luego compras un perfume."),
                     faq(["envolver", "envuelto", "para regalo", "tarjeta dedicada"], "🎁 Lo envolvemos para regalo sin coste y puedes añadir una nota escrita a mano."),
                     faq(["envio", "envios", "tarda", "cuando llega"], "🚚 24-48 h. Gratis desde 70 €; por debajo, 4,50 €."),
                     faq(["original", "originales", "autentico", "imitacion"], "Todo es original y viene de la propia casa perfumista, con su lote. No vendemos equivalencias."),
                     faq(["devolucion", "devolver", "cambio"], "↩️ 14 días si el perfume no se ha abierto. Por eso recomendamos empezar por las muestras."),
                     faq(["dura", "duracion", "fijacion"], "Depende de la concentración: un *extracto* dura 8-10 h, un *eau de parfum* 6-8 h y un *eau de toilette* 3-4 h. En piel hidratada dura más.")]},
    "bloques": [
        {"tipo": "cinta", "palabras": ["Perfumería de autor", "·", "Muestras para probar", "·", "Envuelto para regalo", "·"]},
        {"tipo": "cols", "clase": "tinte", "h2": "Elegir perfume sin oler, bien hecho", "items": [["Te ayudamos a acertar", "Cuéntale al asistente qué te gusta y para cuándo lo quieres. Si prefieres, te atiende una persona."], ["Prueba antes", "Seis muestras por 18 €, que te descontamos si compras."], ["Para regalar", "Envuelto y con una nota a mano, sin coste."], ["Casas pequeñas", "Perfumistas independientes que no verás en todas partes."]]},
        {"tipo": "faq", "h2": "Preguntas frecuentes", "items": [["¿Puedo probar antes de comprar?", "Sí, con el set de 6 muestras de 2 ml. Te descontamos su precio si luego compras un perfume."], ["¿Lo envolvéis para regalo?", "Sí, sin coste, con nota a mano si quieres."], ["¿Cuánto tarda?", "24-48 h. Gratis desde 70 €."]]}],
}

ALIMENTACION = {
    "id": "alimentacion", "carpeta": "tiendas/alimentacion", "pestanas": True, "gestion": "tiendas/alimentacion/gestion", "horarioTexto": "Lunes a sábado: 10:00–14:00 y 17:00–20:30", "horarioLD": ["Mo-Sa 10:00-14:00", "Mo-Sa 17:00-20:30"], "nombre": "La Despensa de Olmo", "marcaCorta": "Olmo", "prefijo": "DO", "sub": "Productos de pequeños productores",
    "titulo": "La Despensa de Olmo | Tienda de alimentación online", "desc": "Plantilla de tienda online de alimentación: productos por peso y formato, lotes, compra con tarjeta y Bizum, asistente de WhatsApp y panel.",
    "fuentes": "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&display=swap",
    "tema": {"--marca": "#2f5d3a", "--marca2": "#214429", "--tinta": "#22201b", "--suave": "#69645a", "--fondo": "#fffaf0", "--capa": "#f6eddb", "--linea": "#eadfc8", "--radio": "16px", "--oferta": "#c8432b",
             "--f-titulo": "'Bricolage Grotesque',system-ui,sans-serif", "--f-texto": "'Bricolage Grotesque',system-ui,sans-serif", "--t-peso": "800", "--t-caja": "none", "--t-espacio": "-.03em", "--prod-fondo": "#f6eddb",
             "--cab-fondo": "#fffaf0", "--cab-tinta": "#22201b", "--hero-fondo": "#f3d98b", "--hero-tinta": "#22201b", "--hero-acento": "#c8432b"},
    "hero": {"h1": "De quien lo hace, <em>a tu cocina</em>", "p": "Aceite, quesos, conservas y miel de productores pequeños. Lo pides hoy y mañana lo tienes, con la cadena de frío que haga falta.", "cta": ["Llenar la despensa", "#catalogo"], "cta2": "¿Qué me recomiendas?", "datos": ["Envío refrigerado", "Gratis desde 49 €", "Lotes para regalar"]},
    "textos": {"todo": "Toda la despensa"}, "direccion": "Plaza del Mercado, 5 · Tu ciudad", "telefono": "900 000 000", "tiendaFisica": True,
    "envio": {"empresa": "mensajería refrigerada", "plazo": "24 h", "coste": 5.9, "gratisDesde": 49, "nota": "Los frescos viajan en caja isotérmica."}, "pagos": ["tarjeta", "bizum", "paypal", "reembolso"],
    "categorias": [
        {"id": "aceites", "nombre": "Aceites y vinagres", "claves": ["aceite", "aceites", "aove", "vinagre", "oliva"], "descripcion": "AOVE de cosecha temprana y vinagres de Jerez."},
        {"id": "quesos", "nombre": "Quesos y embutidos", "claves": ["queso", "quesos", "embutido", "embutidos", "jamon", "chorizo", "lomo"], "descripcion": "De rebaño propio y curación lenta."},
        {"id": "conservas", "nombre": "Conservas", "claves": ["conserva", "conservas", "bonito", "anchoas", "esparragos", "pimientos", "tomate"], "descripcion": "Del Cantábrico y de la huerta."},
        {"id": "dulce", "nombre": "Miel y dulces", "claves": ["miel", "mermelada", "chocolate", "dulce", "dulces", "turron"], "descripcion": "Miel cruda, mermeladas y chocolate."},
        {"id": "lotes", "nombre": "Lotes", "claves": ["lote", "lotes", "cesta", "cestas", "regalo de empresa"], "descripcion": "Para regalar o para probar un poco de todo."}],
    "objetivos": [
        {"id": "regalo", "nombre": "Para regalar", "claves": ["regalo", "regalar", "detalle", "navidad", "empresa"], "consejo": "Para regalar, los lotes van en caja de madera con nota. Y si quieres algo más pequeño:"},
        {"id": "picoteo", "nombre": "Para un picoteo", "claves": ["picoteo", "aperitivo", "picar", "tapeo", "cena con amigos"], "consejo": "Para un picoteo que quede bien sin cocinar:"},
        {"id": "diario", "nombre": "Para el día a día", "claves": ["diario", "cocinar", "despensa", "basicos"], "consejo": "Lo básico que mejora cualquier plato:"}],
    "productos": [
        P("aove", "aceites", "AOVE cosecha temprana · picual · 500 ml", 14.9, "botella", "#55702a", "#22201b", marca="Finca La Loma", destacado=True, objetivos=["diario", "regalo"], detalle="Recogida en octubre, en frío. Verde, con picor al final.", variantes={"nombre": "Formato", "opciones": ["500 ml", "Lata de 2,5 l"]}, claves=["aceite", "aove", "aceite de oliva"]),
        P("aove-arbe", "aceites", "AOVE arbequina · 500 ml", 12.5, "botella", "#8a9a3a", "#22201b", marca="Finca La Loma", objetivos=["diario"], detalle="Suave y afrutado: el de las tostadas.", claves=["arbequina"]),
        P("vinagre", "aceites", "Vinagre de Jerez reserva · 250 ml", 8.9, "botella", "#6b2a1c", "#f3d98b", marca="Bodega Olmo", objetivos=["diario"], claves=["vinagre", "vinagre de jerez"]),
        P("manchego", "quesos", "Queso manchego curado · cuña de 400 g", 13.8, "queso", "#e3b94d", "#6b4a12", marca="Quesería El Cerro", etiqueta="MANCHEGO", destacado=True, objetivos=["picoteo", "regalo"], detalle="Leche cruda de oveja, 12 meses de curación.", claves=["queso manchego", "manchego", "queso curado"]),
        P("cabra", "quesos", "Queso de cabra con pimentón · 300 g", 9.5, "queso", "#d2603a", "#22201b", marca="Quesería El Cerro", etiqueta="CABRA", objetivos=["picoteo"], stock=3, minimo=4, claves=["queso de cabra"]),
        P("lomo", "quesos", "Lomo ibérico de bellota · 250 g", 19.9, "caja", "#8a2a22", "#f6eddb", marca="Dehesa Vieja", etiqueta="LOMO", objetivos=["picoteo", "regalo"], antes=23.5, claves=["lomo", "lomo iberico"]),
        P("bonito", "conservas", "Bonito del norte en aceite de oliva · 250 g", 9.9, "lata", "#2a5a8a", "#f6eddb", marca="Conservas Mar Adentro", destacado=True, objetivos=["picoteo", "diario"], claves=["bonito", "bonito del norte", "atun"]),
        P("anchoas", "conservas", "Anchoas del Cantábrico · 10 filetes", 12.9, "lata", "#b8862a", "#22201b", marca="Conservas Mar Adentro", objetivos=["picoteo"], nuevo=True, claves=["anchoas"]),
        P("piquillo", "conservas", "Pimientos del piquillo asados a leña · 290 g", 5.9, "tarro", "#c8432b", "#22201b", marca="Huerta de Olmo", objetivos=["picoteo", "diario"], claves=["pimientos", "piquillo"]),
        P("esparragos", "conservas", "Espárragos blancos extra gruesos · 6-8 frutos", 11.5, "tarro", "#e9e2c4", "#2f5d3a", marca="Huerta de Olmo", stock=0, claves=["esparragos"]),
        P("miel", "dulce", "Miel cruda de romero · 500 g", 9.8, "tarro", "#e0a82e", "#22201b", marca="Colmenar del Valle", objetivos=["diario", "regalo"], claves=["miel", "miel de romero"]),
        P("mermelada", "dulce", "Mermelada de higo · 280 g", 5.5, "tarro", "#6b2a4a", "#f6eddb", marca="Huerta de Olmo", objetivos=["picoteo"], claves=["mermelada", "mermelada de higo"]),
        P("chocolate", "dulce", "Chocolate 72 % con almendra marcona · 150 g", 6.9, "caja", "#4a2a1a", "#f3d98b", marca="Obrador Cacao", etiqueta="72 %", objetivos=["regalo"], claves=["chocolate"]),
        P("lote-picoteo", "lotes", "Lote Picoteo · 6 productos", 49, "caja", "#2f5d3a", "#f3d98b", marca="La Despensa de Olmo", etiqueta="PICOTEO", objetivos=["regalo", "picoteo"], detalle="Manchego, lomo, bonito, piquillos, AOVE y picos. En caja de madera.", claves=["lote picoteo", "lote", "cesta"]),
        P("lote-despensa", "lotes", "Lote Despensa · 9 productos", 79, "caja", "#c8432b", "#fffaf0", marca="La Despensa de Olmo", etiqueta="DESPENSA", objetivos=["regalo"], detalle="Un poco de todo, para regalar o regalarte. Con nota escrita a mano.", claves=["lote despensa", "lote grande"]),
P("aove-hoji", "aceites", "AOVE hojiblanca · 1 l", 21.9, "botella", "#6b8e23", marca="Finca La Loma", antes=24.5, objetivos=["diario"]),
P("aove-lata", "aceites", "AOVE picual en lata · 2,5 l", 39.9, "lata", "#4f7a2a", marca="Finca La Loma", objetivos=["diario"]),
P("modena", "aceites", "Vinagre de Módena IGP · 250 ml", 7.9, "botella", "#3b1f1a", marca="Bodega Olmo", nuevo=True),
P("oveja", "quesos", "Queso de oveja semicurado · cuña de 400 g", 12.9, "queso", "#f1d98a", marca="Quesería El Cerro", objetivos=["picoteo"]),
P("azul", "quesos", "Queso azul de cabra · 200 g", 8.9, "queso", "#cfd6c8", marca="Quesería El Cerro", nuevo=True, objetivos=["picoteo"]),
P("chorizo", "quesos", "Chorizo ibérico de bellota · 250 g", 9.9, "caja", "#9b2d20", marca="Dehesa Vieja", antes=11.5, objetivos=["picoteo"]),
P("ventresca", "conservas", "Ventresca de bonito · 115 g", 8.5, "lata", "#2a5d8f", marca="Conservas Mar Adentro", nuevo=True, objetivos=["picoteo"]),
P("mejillones", "conservas", "Mejillones en escabeche · 8-12 piezas", 6.9, "lata", "#d9783b", marca="Conservas Mar Adentro", objetivos=["picoteo"]),
P("garbanzos", "conservas", "Garbanzos pedrosillanos cocidos · 660 g", 4.9, "tarro", "#d8b56a", marca="Huerta de Olmo", objetivos=["diario"]),
P("miel-azahar", "dulce", "Miel de azahar · 500 g", 9.5, "tarro", "#f0b429", marca="Colmenar del Valle", antes=10.9, objetivos=["diario"]),
P("turron", "dulce", "Turrón de almendra artesano · 200 g", 8.9, "caja", "#e8d4a0", marca="Obrador Cacao", nuevo=True, objetivos=["regalo"]),
P("galletas", "dulce", "Galletas de aceite y anís · 250 g", 5.9, "caja", "#d9a441", marca="Obrador Cacao"),
P("lote-regalo", "lotes", "Lote Regalo Gourmet · 12 productos", 99, "caja", "#2f5d3a", marca="La Despensa de Olmo", antes=115, objetivos=["regalo"], detalle="Aceite, quesos, conservas y dulces en caja de madera con nota."),
P("lote-desayuno", "lotes", "Lote Desayuno · 5 productos", 35, "caja", "#c8432b", marca="La Despensa de Olmo", objetivos=["regalo", "diario"])],
    "bot": {"ejemplo": "queso manchego", "envios": "🚚 Envío en 24 h, gratis desde 49 € (si no, 5,90 €). Los frescos van en caja isotérmica.\n🏬 Recogida gratis en la tienda.\n💳 Tarjeta, Bizum, PayPal o contra reembolso.",
            "sugerencias": ["¿Tenéis queso manchego?", "Quiero un lote para regalar", "Algo para un picoteo", "¿Cómo enviáis los quesos?", "Mi pedido"],
            "cuidado": [{"claves": ["alergia", "alergico", "alergica", "celiaco", "celiaca", "intolerancia", "intolerante", "sin gluten", "frutos secos"], "texto": "Con alergias e intolerancias no nos la jugamos: cada producto lleva su ficha de alérgenos, revísala antes de comprar 🙏"}],
            "faqs": [faq(["frio", "refrigerado", "como enviais", "llega bien", "cadena de frio"], "🧊 Los quesos y embutidos viajan en *caja isotérmica con acumuladores de frío* y llegan en 24 h. En verano no enviamos frescos en viernes."),
                     faq(["envio", "envios", "tarda", "cuando llega"], "🚚 24 h. Gratis desde 49 €; por debajo, 5,90 €."),
                     faq(["empresa", "empresas", "muchos lotes", "regalo de empresa", "navidad"], "Para lotes de empresa (a partir de 10) te hacemos precio y personalizamos la nota: pídelo en la tienda."),
                     faq(["caduca", "caducidad", "conservar", "cuanto dura"], "Las conservas duran años; el aceite, mejor en 18 meses y lejos de la luz; los quesos, envasados al vacío aguantan 3 meses en nevera."),
                     faq(["pago", "pagar", "tarjeta", "bizum"], "💳 Tarjeta, Bizum, PayPal o contra reembolso.")]},
    "bloques": [
        {"tipo": "cinta", "palabras": ["Del productor", "·", "A tu mesa", "·", "Sin intermediarios", "·"]},
        {"tipo": "cols", "clase": "tinte", "h2": "Sabemos quién lo hace", "items": [["Productores con nombre", "Cada producto viene de una finca, una quesería o un obrador que hemos visitado."], ["Llega como sale", "Frescos en caja isotérmica, en 24 h."], ["Lotes a tu gusto", "Para regalar o para empresa, con nota escrita a mano."], ["Lo que hay, lo hay", "Stock real: si se acaba la añada, te avisamos cuando llega la nueva."]]},
        {"tipo": "faq", "h2": "Preguntas frecuentes", "items": [["¿Cómo enviáis los frescos?", "En caja isotérmica con frío, en 24 h."], ["¿Hacéis lotes para empresas?", "Sí, a partir de 10 unidades, con precio especial y nota personalizada."], ["¿Cuánto cuesta el envío?", "Gratis desde 49 €; por debajo, 5,90 €."]]}],
}

# ------------------------------------------------------------------ páginas
def estilo(t): return ";".join(f"{k}:{v}" for k, v in t.items())

def ico(c, nombre, clase="ico"):
    if not nombre or not c.get("icoBase"): return ""
    return f'<i class="{clase}" style="--ico:url({c["icoBase"]}{nombre}.png)" aria-hidden="true"></i>'

SIL = {'muslo': '<ellipse cx="58" cy="36" rx="31" ry="24" transform="rotate(-35 58 36)"/><path d="M33 44l22 15-10 8-17-12z"/><path d="M44 58L25 76" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><circle cx="17" cy="75" r="8"/><circle cx="25" cy="84" r="8"/>', 'arroz': '<mask id="mk-arroz"><rect width="100" height="100" fill="#fff"/><g fill="#000"><ellipse cx="34" cy="38" rx="3" ry="1.6" transform="rotate(-20 34 38)"/><ellipse cx="50" cy="32" rx="3" ry="1.6" transform="rotate(15 50 32)"/><ellipse cx="64" cy="39" rx="3" ry="1.6" transform="rotate(-10 64 39)"/><ellipse cx="44" cy="43" rx="3" ry="1.6" transform="rotate(30 44 43)"/><ellipse cx="58" cy="45" rx="3" ry="1.6"/><ellipse cx="26" cy="46" rx="3" ry="1.6" transform="rotate(10 26 46)"/><ellipse cx="74" cy="46" rx="3" ry="1.6" transform="rotate(-25 74 46)"/></g></mask><g mask="url(#mk-arroz)"><path d="M14 49c2-15 17-25 36-25s34 10 36 25z"/></g><path d="M8 53h84c0 20-19 34-42 34S8 73 8 53z"/><rect x="36" y="88" width="28" height="6" rx="3"/>', 'huevo': '<path d="M50 10c20 0 34 34 34 54 0 18-15 28-34 28S16 82 16 64c0-20 14-54 34-54z"/>', 'leche': '<mask id="mk-leche"><rect width="100" height="100" fill="#fff"/><path d="M30 34h40" stroke="#000" stroke-width="3"/><path d="M50 50c6 8 9 13 9 17a9 9 0 0 1-18 0c0-4 3-9 9-17z" fill="#000"/></mask><g mask="url(#mk-leche)"><path d="M30 34l9-18h22l9 18v58H30z"/></g><rect x="43" y="5" width="14" height="9" rx="2"/>', 'filete': '<mask id="mk-filete"><rect width="100" height="100" fill="#fff"/><path d="M17 44c4-14 22-24 42-22 14 1 24 9 26 20" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round"/><path d="M30 58c8 4 18 5 26 2M46 44c6 3 12 3 18 0" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/></mask><g mask="url(#mk-filete)"><path d="M12 46c2-18 24-32 48-30 20 2 32 14 32 28 0 12-8 20-18 22-6 1-10 5-12 10-3 8-12 12-22 10C22 82 10 66 12 46z"/></g>', 'pescado': '<mask id="mk-pescado"><rect width="100" height="100" fill="#fff"/><circle cx="27" cy="46" r="3.6" fill="#000"/><path d="M39 37c4 8 4 17 0 26" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/></mask><g mask="url(#mk-pescado)"><path d="M12 50c10-16 28-24 46-20 10 2 18 8 24 14l13-11v34L82 56c-6 6-14 12-24 14-18 4-36-4-46-20z"/></g>', 'cafe': '<path d="M16 40h54v20c0 16-12 28-27 28S16 76 16 60z"/><path d="M70 46h5a10 10 0 0 1 0 20h-5" fill="none" stroke="currentColor" stroke-width="7"/><rect x="8" y="90" width="72" height="6" rx="3"/><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M30 31c-6-6 6-10 0-18"/><path d="M44 31c-6-6 6-10 0-18"/><path d="M58 31c-6-6 6-10 0-18"/></g>', 'platano': '<path d="M20 24C14 56 40 84 74 82c8 0 14-3 18-8-4-3-8-3-12-2-26 4-46-16-48-46z"/><path d="M20 26l-3-13 10-1 5 13z"/>', 'botella': '<mask id="mk-botella"><rect width="100" height="100" fill="#fff"/><rect x="34" y="48" width="32" height="18" fill="#000"/><path d="M38 20h24" stroke="#000" stroke-width="3"/></mask><g mask="url(#mk-botella)"><path d="M40 6h20v12l5 7v65c0 4-3 6-7 6H42c-4 0-7-2-7-6V25l5-7z"/></g>', 'sol': '<circle cx="50" cy="50" r="18"/><g fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M78.0 50.0L90.0 50.0"/><path d="M69.8 69.8L78.3 78.3"/><path d="M50.0 78.0L50.0 90.0"/><path d="M30.2 69.8L21.7 78.3"/><path d="M22.0 50.0L10.0 50.0"/><path d="M30.2 30.2L21.7 21.7"/><path d="M50.0 22.0L50.0 10.0"/><path d="M69.8 30.2L78.3 21.7"/></g>', 'brocoli': '<circle cx="34" cy="38" r="17"/><circle cx="54" cy="28" r="19"/><circle cx="70" cy="44" r="16"/><circle cx="48" cy="48" r="17"/><path d="M40 56h20l5 36H35z"/>', 'avena': '<path d="M14 49c2-13 16-21 34-21s32 8 34 21z"/><path d="M8 53h84c0 20-19 34-42 34S8 73 8 53z"/><rect x="36" y="88" width="28" height="6" rx="3"/><path d="M62 40L86 10" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>', 'almendras': '<g transform="translate(32 52) rotate(-25)"><path d="M0-17c9 6 11 23 0 27-11-4-9-21 0-27z"/></g><g transform="translate(56 40) rotate(10)"><path d="M0-17c9 6 11 23 0 27-11-4-9-21 0-27z"/></g><g transform="translate(72 62) rotate(40)"><path d="M0-17c9 6 11 23 0 27-11-4-9-21 0-27z"/></g><g transform="translate(44 74) rotate(-60)"><path d="M0-17c9 6 11 23 0 27-11-4-9-21 0-27z"/></g>'}

def bodegon(c, arte, eco, cat=""):
    """Panel ilustrado de la guía. Si existe la ilustración del encargo 05 (propuestas/aj7/arte/guia/<cat>.png) se usa esa;
    si no, un bodegón de siluetas de alimentos (SVG) con el icono del suplemento."""
    ilus = os.path.join(RAIZ, "propuestas", "aj7", "arte", "guia", f"{cat}.webp")
    if cat and c.get("icoBase") and os.path.isfile(ilus):
        src = c["icoBase"].replace("/i/", "/guia/") + f"{cat}.webp?v={int(os.path.getmtime(ilus))}"
        return f'<div class="gs-arte con-ilus" aria-hidden="true" data-eco="{e(eco)}" style="--n:{len(eco)}"><img class="gs-ilus" src="{src}" alt="" loading="lazy" decoding="async"></div>'
    out = []
    for i, (forma, x, y, t, tono) in enumerate(arte):
        est = f'left:{x}%;top:{y}%;width:{t}%;--i:{i}'
        if forma.startswith("ico:"):
            out.append(f'<i class="gs-pz t-{tono} gs-ico" style="{est};--ico:url({c.get("icoBase", "")}{forma[4:]}.png)"></i>')
        else:
            out.append(f'<svg class="gs-pz t-{tono}" style="{est}" viewBox="0 0 100 100" fill="currentColor">{SIL[forma].replace('id="mk-', f'id="mk{i}{len(eco)}-').replace('url(#mk-', f'url(#mk{i}{len(eco)}-')}</svg>')
    return f'<div class="gs-arte" aria-hidden="true" data-eco="{e(eco)}" style="--n:{len(eco)}"><div class="gs-escena">{"".join(out)}</div></div>'

def titulo(b):
    k = f'<span class="kicker">{e(b["kicker"])}</span>' if b.get("kicker") else ""
    eco = f' class="eco" data-eco="{e(b["eco"])}"' if b.get("eco") else ""
    return f'{k}<h2{eco}>{b.get("h2html") or e(b["h2"])}</h2>'

def bloque(b, c):
    h = _bloque(b, c)
    if b.get("deco") and c.get("icoBase"):  # silueta grande de fondo
        i = h.index(">") + 1
        h = h[:i] + f'<span class="deco {e(b.get("decoLado", "der"))}" style="--ico:url({c["icoBase"]}{b["deco"]}.png)" aria-hidden="true"></span>' + h[i:]
    return h

def _bloque(b, c):
    cl = f"bloque {b.get('clase', '')}".strip()
    if b["tipo"] == "cinta":
        t = "".join(f'<span class="{"sep" if x == "·" else ""}">{e(x)}</span>' for x in b["palabras"] * 6)
        return f'<div class="cinta-m" aria-hidden="true"><div>{t}{t}</div></div>'
    if b["tipo"] == "meta":
        tarj = "".join(f'<button class="meta" data-obj="{e(o["id"])}">{ico(c, o.get("icono"), "ico meta-i")}<b>{e(o["nombre"])}</b><span>{e(o["resumen"])}</span><em>Ver qué tomar</em></button>' for o in c["objetivos"])
        return f'<section class="bloque oscuro" id="meta"><div class="env">{titulo(b)}<p class="entrada">{e(b["p"])}</p><div class="metas">{tarj}</div><p style="margin-top:26px"><button class="btn grande" data-abre-chat>{e(b["cta"])}</button></p></div></section>'
    if b["tipo"] == "manifiesto":
        cr = "".join(f"<div>{ico(c, (x2 or [None])[0], 'ico crit-i')}<b>{e(t)}</b><p>{e(x)}</p></div>" for t, x, *x2 in b["criterios"])
        return f'<section class="bloque oscuro{" gris" if b.get("clase") == "gris" else ""} manifiesto"><div class="env">{titulo(b)}<p class="entrada">{e(b["p"])}</p><div class="criterios">{cr}</div></div></section>'
    if b["tipo"] == "guia":
        filas = "".join(
            f'<article class="gs" id="gs-{e(g["cat"])}">{bodegon(c, g.get("arte", []), g["t1"].rstrip(":").split(" y ")[0].upper(), g["cat"])}<div class="gs-txt">'
            f'<span class="gs-k">{e(g["t1"].rstrip(":"))}</span><h3>{e(g["t2"][:1].upper() + g["t2"][1:])}</h3><p class="gs-p">{e(g["p"])}</p>'
            + (f'<p class="gs-st">Te conviene si…</p><ul class="gs-por">{"".join(f"<li>{ico(c, 'ok', 'ico gs-ok')}<span>{e(x)}</span></li>" for x in g["por"])}</ul>' if g.get("por") else "")
            + f'<p class="gs-st">Los que más se llevan</p><div class="gs-recos" data-recos="{e(g["cat"])}" data-filtro="{e(g.get("filtro", ""))}"></div>'
            f'<button class="btn gs-cta" data-cat="{e(g["cat"])}">{e(g["cta"])}</button></div></article>' for g in b["items"])
        return f'<section class="{cl} guia-l" id="guia"><div class="env">{titulo(b)}<p class="entrada">{e(b["p"])}</p><div class="gs-lista">{filas}</div></div></section>'
    if b["tipo"] == "pack":
        pr = next(x for x in c["productos"] if x["id"] == b["producto"])
        f2 = lambda n: str("%.2f" % n).replace(".", ",").replace(",00", "")
        return f'<section class="{cl}" id="pack"><div class="env pack"><div>{titulo(b)}<ul class="barras" style="margin-top:18px">' + "".join(f"<li>{e(x)}</li>" for x in b["barras"]) + f'</ul><p class="precio-p" data-precio-de="{e(pr["id"])}">{f2(pr["precio"])} €<s>{f2(pr["antes"])} €</s></p><p class="entrada">{e(b["p"])}</p><p style="margin-top:22px"><button class="btn grande" data-add="{e(pr["id"])}">Añadir el pack al carrito</button></p></div><div class="pack-img"><img src="{e(pr["grande"])}" alt="{e(pr["nombre"])}" loading="lazy" width="380" height="380"></div></div></section>'
    if b["tipo"] == "cols":
        return f'<section class="{cl}"><div class="env">{titulo(b)}<div class="cols">' + "".join(f"<div>{ico(c, (x2 or [None])[0], 'ico col-i')}<h3>{e(t)}</h3><p>{e(p)}</p></div>" for t, p, *x2 in b["items"]) + "</div></div></section>"
    if b["tipo"] == "planes":
        ps = [p for p in c["productos"] if p["cat"] == b["ids"]]
        tarj = "".join(f'<div class="plan"><h3>{e(p["nombre"])}</h3><p>{e(p.get("detalle", ""))}</p><span class="precio">{str("%.2f" % p["precio"]).replace(".", ",")} €' + (f'<s>{str("%.2f" % p["antes"]).replace(".", ",")} €</s>' if p.get("antes") else "") + f'</span><button class="btn" data-ver="{e(p["id"])}">Quiero el mío</button></div>' for p in ps)
        return f'<section class="bloque oscuro" id="planes"><div class="env">{titulo(b)}<p class="entrada">{e(b["p"])}</p><div class="planes">{tarj}<div class="plan"><h3>¿Algo más a medida?</h3><p>Dieta, seguimiento semanal o preparación para competir: cuéntanos tu caso y te decimos cómo te podemos ayudar.</p>{('<a class="btn" href="' + e(c["asesoriaWa"]) + '" target="_blank" rel="noopener">Hablar con el equipo por WhatsApp</a>') if c.get("asesoriaWa") else '<button class="btn" data-abre-chat>Preguntar al asistente</button>'}</div></div></div></section>'
    if b["tipo"] == "tienda":
        from urllib.parse import quote
        datos = "".join(f"<li>{ico(c, (x2 or [None])[0], 'ico dato-i')}<b>{e(k)}</b><span>{e(v)}</span></li>" for k, v, *x2 in b["datos"])
        return f'<section class="bloque" id="tienda"><div class="env partido"><div>{titulo(b)}<p class="entrada">{e(b["p"])}</p><ul class="datos-t">{datos}</ul><p style="margin-top:20px"><a class="btn sec" href="https://www.google.com/maps/search/?api=1&query={quote(b["mapa"])}" target="_blank" rel="noopener">Cómo llegar</a></p></div><div class="mapa"><iframe title="Mapa de la tienda" loading="lazy" referrerpolicy="no-referrer-when-downgrade" hidden data-src="https://www.google.com/maps?q={quote(b["mapa"])}&output=embed"></iframe></div></div></section>'
    if b["tipo"] == "opiniones":
        return f'<section class="{cl}" id="opiniones"><div class="env">{titulo(b)}<div class="cols">' + "".join(f"<div><h3>{e(t)}</h3><p>{e(p)}</p></div>" for t, p in b["puntos"]) + f'</div><p class="nota-demo">{e(b["nota"])}</p></div></section>'
    if b["tipo"] == "marcas":
        return f'<section class="{cl}" id="marcas-b"><div class="env">{titulo(b)}<p class="entrada">{e(b["p"])}</p><div class="marcas-b">' + "".join(f'<button data-marca="{e(m)}">{e(m)}</button>' for m in b["marcas"]) + "</div></div></section>"
    if b["tipo"] == "destacado":
        ps = [p for p in c["productos"] if p["cat"] == b["cat"] and p.get("img")][:4]
        fotos = "".join(f'<img src="{e(p["grande"])}" alt="{e(p["nombre"])}" loading="lazy" width="400" height="400">' for p in ps)
        return f'<section class="{cl}"><div class="env partido"><div>{titulo(b)}<p class="entrada">{e(b["p"])}</p><p style="margin-top:22px"><button class="btn grande" data-cat="{e(b["cat"])}">{e(b["cta"])}</button></p></div><div class="foto-b">{fotos}</div></div></section>'
    if b["tipo"] == "boletin":
        return f'<section class="bloque oscuro"><div class="env">{titulo(b)}<p class="entrada">{e(b["p"])}</p><form class="boletin" id="fBoletin"><input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="sr" for="boletinCorreo">Tu correo</label><input id="boletinCorreo" type="email" required placeholder="tu@correo.com" autocomplete="email"><button class="btn grande" style="background:var(--fondo);color:var(--tinta)">Apuntarme</button><label class="consiente"><input type="checkbox" name="consiente" required><span>Quiero recibir ofertas por correo. Puedo darme de baja cuando quiera. <a href="privacidad.html">Privacidad</a></span></label></form></div></section>'
    if b["tipo"] == "faq":
        ayuda = ('<aside class="faq-ayuda"><h3>¿No está tu duda?</h3><p>Pregúntale al asistente de la tienda: contesta al momento sobre productos, envíos, pagos y tu pedido.</p><button class="btn" data-abre-chat>Preguntar al asistente</button>'
                 + (f'<p class="faq-tel">O llámanos: <a href="tel:+34{re.sub(r"[^0-9]", "", c["telefono"])}">{e(c["telefono"])}</a>' + (f' · {e(c["horarioCorto"])}' if c.get("horarioCorto") else "") + "</p>" if c.get("telefono") else "") + "</aside>") if c.get("marca") else ""
        return f'<section class="{cl}" id="faq"><div class="env">{titulo(b)}<div class="faq-dos"><div class="faq">' + "".join(f"<details{' open' if i == 0 and c.get('marca') else ''}><summary>{e(q)}</summary><p>{e(a)}</p></details>" for i, (q, a) in enumerate(b["items"])) + f"</div>{ayuda}</div></div></section>"
    return ""

def aviso(c, panel=False):
    if c.get("propuesta"): return ""  # la propuesta va sin franja: ya se sabe que es una demostración
    return '<div class="aviso-demo">Plantilla de <a href="https://impactwere.github.io/">ImpactWere</a> · tienda de ejemplo: los pagos van en modo prueba y no se cobra nada. <a href="../">Ver más ejemplos</a></div>'

def jsonld(c):
    d = {"@context": "https://schema.org", "@type": "Store", "name": c["nombre"], "description": c["desc"], "telephone": c.get("telefono", ""),
         "address": {"@type": "PostalAddress", "streetAddress": c["direccion"].split(" · ")[0], "addressLocality": c["direccion"].split(" · ")[-1], "addressCountry": "ES"},
         "paymentAccepted": "Tarjeta, Bizum, PayPal", **({"openingHours": c["horarioLD"]} if c.get("horarioLD") else {}), "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Catálogo", "itemListElement": [
             {"@type": "Offer", "price": p["precio"], "priceCurrency": "EUR", "itemOffered": {"@type": "Product", "name": p["nombre"], **({"brand": p["marca"]} if p.get("marca") else {}), **({"image": p["grande"]} if p.get("grande") else {})}} for p in c["productos"][:24]]}}
    return json.dumps(d, ensure_ascii=False)

def cfg_js(c):
    quita = {"bloques", "tema", "hero", "fuentes", "titulo", "carpeta", "noindex", "panelTema"}  # icoBase, sinFoto e iconos sí pasan a la página
    d = {k: v for k, v in c.items() if k not in quita}; d.setdefault("urlWeb", f"https://impactwere.github.io/{c['carpeta']}/")  # enlaces que comparte el asistente por WhatsApp
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))

def pagina_tienda(c, prof):
    h = c["hero"]; logo = f'<img src="{e(c["logo"])}" alt="" width="46" height="46">' if c.get("logo") else ""
    if c.get("menu"):
        nav_i = lambda n: ico(c, n, "ico nav-i")
        cats = (f'<button data-inicio aria-current="true">{nav_i("tienda")}<span>Inicio</span></button><button data-cat="">{nav_i("disco")}<span>Todo</span></button>'
                + "".join(f'<button data-cat="{e(g["id"])}">{nav_i(g.get("icono"))}<span>{e(g["nombre"])}</span></button>' for g in c["menu"]))
    else:
        cats = '<button data-cat="">Todo</button>' + "".join(f'<button data-cat="{e(k["id"])}">{e(k["nombre"])}</button>' for k in c["categorias"])
    if c.get("objetivos") and c.get("icoBase"):  # fichas grandes con icono y fondo (tiendas con arte de marca)
        cuenta = lambda oid: sum(1 for x in c["productos"] if oid in (x.get("objetivos") or []))
        objs = ('<section class="objetivos grande"><div class="env"><h2>¿Qué buscas?</h2><div class="obj-g">' + "".join(
            f'<button class="obj-t" data-obj="{e(o["id"])}" aria-pressed="false" style="--ico:url({c["icoBase"]}{o.get("icono", "diana")}.png)">'
            f'<span class="obj-fondo" aria-hidden="true"></span><span class="obj-i" aria-hidden="true"></span>'
            f'<b>{e(o["nombre"])}</b><small>{e(o.get("resumen", ""))}</small><em>{cuenta(o["id"])} productos</em><span class="obj-ok" aria-hidden="true">{ico(c, "ok") or "✓"}</span></button>'
            for o in c["objetivos"]) + "</div></div></section>")
    else:
        objs = ('<section class="objetivos"><div class="env"><h2>¿Qué buscas?</h2><div class="fila">' + "".join(f'<button data-obj="{e(o["id"])}" aria-pressed="false">{e(o["nombre"])}</button>' for o in c["objetivos"]) + "</div></div></section>") if c.get("objetivos") else ""
    datos = "".join(f"<li>{e(x)}</li>" for x in h["datos"])
    gratis = str("%.2f" % c["envio"]["gratisDesde"]).replace(".", ",").replace(",00", "")
    pie = f'<footer class="pie"><div class="env"><div><b>{e(c["nombre"])}</b><p>{e(c["direccion"])}</p>' + (f'<p>Tel. {e(c["telefono"])}</p>' if c.get("telefono") else "") + (f'<p>WhatsApp {e(c["whatsapp"])}</p>' if c.get("whatsapp") else "") + (f'<p>{e(c["email"])}</p>' if c.get("email") else "") + '</div><div><b>Comprar</b><p><a href="condiciones.html#envio">Envíos y gastos</a></p><p><a href="condiciones.html">Formas de pago</a></p><p><a href="desistimiento.html">Devoluciones (14 días)</a></p><p>Garantía legal</p></div><div><b>Legal</b><p><a href="aviso-legal.html">Aviso legal</a></p><p><a href="privacidad.html">Privacidad</a></p><p><a href="cookies.html">Cookies</a> · <button class="enlace-pie" data-cookies-config>Configurar</button></p><p><a href="condiciones.html">Condiciones de compra</a></p></div>' + ("" if c.get("propuesta") else '<div><b>Hecho por ImpactWere</b><p>Tienda online con asistente y panel con stock.</p><p><a href="https://impactwere.github.io/#contacto">Quiero una así</a></p></div>') + '</div></footer>'
    from urllib.parse import quote as _q
    bloques_abajo = list(c["bloques"]); cinta_arriba = ""
    if c.get("pestanas") and bloques_abajo and bloques_abajo[0]["tipo"] == "cinta":
        cinta_arriba = bloque(bloques_abajo.pop(0), c).replace('class="cinta-m"', 'class="cinta-m arriba"')
        bloques_abajo = [b for b in bloques_abajo if b["tipo"] not in ("opiniones", "cinta")]
        finales = [dict(b, clase="gris") for b in bloques_abajo if b["tipo"] in ("manifiesto", "faq")]
        bloques_abajo = [b for b in bloques_abajo if b["tipo"] not in ("manifiesto", "faq")] + finales
    ubi = ""
    flot_ini = flot_fin = ""
    if c.get("tiendaFisica") and c.get("pestanas"):
        mapa = "https://www.google.com/maps/search/?api=1&query=" + _q(c["nombre"] + ", " + c["direccion"].replace(" · ", ", "))
        svg = lambda d, w=2: f'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'
        PIN = '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'
        IG = '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>'
        ig = "".join(f'<button class="ig-btn" data-ig="{k}" aria-expanded="false" aria-controls="igPop" aria-label="Instagram de {e(x["nombre"])} (@{e(x["u"])})">{svg(IG)}<span>{e(x["corto"])}</span></button>' for k, x in enumerate(c.get("instagram", [])))
        flot_ini = f'<div id="flot"><button id="ubiBtn" aria-expanded="false" aria-controls="ubi" aria-label="Dónde estamos">{svg(PIN, 2.2)}<span>Tienda</span></button>{ig}'
        flot_fin = '</div>'
        tel = c.get("telefono", "")
        ubi = (f'<div id="ubi" class="pop" role="dialog" aria-labelledby="ubiT" hidden>'
               f'<button class="pop-x" data-pop-cierra aria-label="Cerrar">{svg("<path d=\"M6 6l12 12M18 6L6 18\"/>", 2.4)}</button>'
               f'<div class="pop-cab"><span class="pop-av">' + (f'<img src="{e(c["logo"])}" alt="" width="52" height="52">' if c.get("logo") else "") + f'</span>'
               f'<div><b id="ubiT">{e(c["nombre"])}</b><span class="ubi-estado" id="ubiEstado"></span></div></div>'
               f'<ul class="pop-datos"><li>{svg(PIN)}<span>{e(c["direccion"])}</span></li>'
               + (f'<li>{svg("<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/>")}<span>{e(c["horarioTexto"])}</span></li>' if c.get("horarioTexto") else "")
               + (f'<li>{svg("<path d=\"M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z\"/>")}<a href="tel:+34{e(tel.replace(" ", ""))}">{e(tel)}</a></li>' if tel else "")
               + f'</ul><div class="pop-acc"><a class="btn" href="{e(mapa)}" target="_blank" rel="noopener">{svg(PIN, 2.2)}Ver en Google Maps</a>'
               + (f'<a class="btn sec" href="tel:+34{e(tel.replace(" ", ""))}">Llamar</a>' if tel else "") + '</div></div>'
               '<div id="igPop" class="pop ig" role="dialog" aria-labelledby="igT" hidden></div>'
               + (f'<div id="waPop" class="pop wa" role="dialog" aria-labelledby="waT" hidden>'
                  f'<button class="pop-x" data-pop-cierra aria-label="Cerrar">{svg("<path d=\"M6 6l12 12M18 6L6 18\"/>", 2.4)}</button>'
                  f'<div class="pop-cab"><span class="pop-av wa-av">' + (f'<img src="{e(c["logo"])}" alt="" width="52" height="52">' if c.get("logo") else "") + f'<i aria-hidden="true">{WA_SVG}</i></span>'
                  f'<div><b id="waT">{e(c["nombre"])}</b><small class="wa-num">WhatsApp · {e(c.get("whatsapp", ""))}</small><span class="ubi-estado" id="waEstado"></span></div></div>'
                  f'<div class="wa-hilo"><p class="wa-burb">Hola 👋 Somos el equipo de {e(c["nombre"])}. Escríbenos tu duda, tu pedido o tu objetivo y te contestamos en horario de tienda.</p></div>'
                  f'<ul class="wa-temas"><li>Dudas sobre un producto o una dosis</li><li>Cómo va tu pedido</li><li>Asesoramiento para tu objetivo</li></ul>'
                  f'<div class="pop-acc"><a class="btn wa-ver" id="waIr" href="https://wa.me/34{"".join(ch for ch in c.get("whatsapp", "") if ch.isdigit())}" target="_blank" rel="noopener">{WA_SVG}Abrir chat de WhatsApp</a></div>'
                  f'<p class="wa-nota">Para respuestas al momento, pregunta al asistente («¿Te ayudo?»).</p></div>' if c.get("contactoWhatsapp") and c.get("whatsapp") else ""))
    return f"""<!doctype html>
<html lang="es" style="{e(estilo(c["tema"]))}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; frame-src https://www.google.com https://accounts.google.com/gsi/ https://challenges.cloudflare.com; connect-src 'self' https://accounts.google.com/gsi/; object-src 'none'; base-uri 'self'; form-action 'self' https://sis-t.redsys.es:25443 https://sis.redsys.es; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(c["titulo"])}</title>
<meta name="description" content="{e(c["desc"])}">
{'<meta name="robots" content="noindex,nofollow">' if c.get("noindex") else ''}
<meta property="og:type" content="website">
<meta property="og:title" content="{e(c["titulo"])}">
<meta property="og:description" content="{e(c["desc"])}">
<meta property="og:image" content="{e(c["logo"]) if c.get("propuesta") and c.get("logo") else "https://impactwere.github.io/marca/logo-horizontal.jpg"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="{c["tema"].get("--cab-fondo", "#fff")}">
<link rel="icon" href="{ICONO(c, prof)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{e(c["fuentes"])}">
<link rel="stylesheet" href="{prof}tiendas/motor/tienda.css{V("tienda.css")}">
{f'<link rel="stylesheet" href="{prof}tiendas/motor/marca.css{V("marca.css")}">' if c.get("marca") else ""}
<script type="application/ld+json">{jsonld(c)}</script>
</head>
<body>
{aviso(c)}
<div class="promo">Envío gratis a partir de {gratis} € · {e(c["envio"]["plazo"])} · Pago seguro</div>
<header class="cab">
  <div class="env cab-f">
    <a class="logo" href="#" aria-label="{e(c["nombre"])}, inicio">{logo}<span>{e(c["nombre"])}<small>{e(c["sub"])}</small></span></a>
    <form id="fBusca" role="search"><label class="sr" for="busca">Buscar productos</label><input id="busca" type="search" placeholder="Buscar en la tienda…" autocomplete="off"><button aria-label="Buscar"></button></form>
    <div class="cab-acc">{'' if c.get("gestion") else '<a href="asistente.html" title="El asistente de la web y el panel, como en una demostración">Asistente y panel</a>'}{'<button id="cuentaBtn" aria-label="Entrar o crear cuenta"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg><span>Entrar</span></button>' if c.get('cuentas') else ''}<button id="carroBtn" aria-label="Abrir el carrito"><span>Carrito</span><b id="nCarro" hidden>0</b></button></div>
  </div>
  <nav class="cats{' compacto' if c.get('menu') else ''}" aria-label="Categorías"><div class="env">{cats}</div></nav>
</header>
<main>
<section class="hero{' portada-m' if c.get('marca') else ''}"{f' style="--fondo-hero:url({h["fondo"]})"' if h.get("fondo") else ''}><div class="env">
  <div>{f'<span class="kicker">{e(h["kicker"])}</span>' if h.get("kicker") else ''}<h1{f' class="eco" data-eco="{e(h["eco"])}"' if h.get("eco") else ''}>{h["h1"]}</h1><p>{e(h["p"])}</p>
    <div class="botones">{f'<button class="btn grande" data-cat="">{e(h["cta"][0])}</button>' if c.get("pestanas") else f'<a class="btn grande" href="{e(h["cta"][1])}">{e(h["cta"][0])}</a>'}<button class="btn sec grande" data-abre-chat>{e(h["cta2"])}</button></div>
    {'<ul class="barras">' + "".join(f"<li>{e(x)}</li>" for x in h["barras"]) + '</ul>' if h.get("barras") else f'<ul class="hero-datos">{datos}</ul>'}</div>
  <div id="heroVisual" aria-label="Productos destacados"></div>
</div></section>
{cinta_arriba}
{objs}
<section id="inicio" aria-label="Categorías y destacados"></section>
<section id="catalogo"><div class="env">
  <div class="barra-cat"><div><div class="bc-tit"><span class="cat-ico" id="catIco" aria-hidden="true" hidden></span><h2 id="tituloCat">{e(c["textos"]["todo"])}</h2></div><p id="catDesc" class="cat-desc"></p><p id="cuenta"></p></div>
    <label>Ordenar por <select id="orden"><option value="destacados">Destacados</option><option value="precio">Precio: de menor a mayor</option><option value="precio-desc">Precio: de mayor a menor</option><option value="ofertas">Ofertas</option></select></label></div>
  <div id="marcas" hidden></div>
  <div id="grid" aria-live="polite"></div>
</div></section>
{"".join(bloque(b, c) for b in bloques_abajo)}
</main>
{pie}
<div id="velo" data-cierra-velo></div>
<aside id="carro" aria-label="Carrito"><div class="carro-cab"><h2>Tu carrito</h2><button class="cerrar" data-cierra aria-label="Cerrar el carrito"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div id="carroCuerpo"></div><div id="carroPie"></div></aside>
<div id="modal"></div>
{ubi}
{flot_ini}{(f'<button class="wa-btn" id="waBtn" aria-expanded="false" aria-controls="waPop" aria-label="WhatsApp de {e(c["nombre"])}">' + WA_SVG + '</button>') if c.get("contactoWhatsapp") and c.get("whatsapp") else ""}<button id="chatBtn" aria-expanded="false" aria-controls="chat"><span>¿Te ayudo?</span></button>{flot_fin}
<section id="chat" aria-label="Asistente de la tienda">
  <div class="chat-cab"><div class="av">{logo or e(c["marcaCorta"])}</div><div><b>{e(c["nombre"])}</b><small>{"Asistente · responde al momento" if c.get("contactoWhatsapp") else "En línea · contesta al momento"}</small></div><button class="cerrar" id="chatCierra" aria-label="Cerrar el chat"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div id="chatCuerpo" aria-live="polite"></div>
  <form id="fChat"><label class="sr" for="chatTexto">Mensaje</label><input id="chatTexto" placeholder="{"Escribe tu pregunta" if c.get("contactoWhatsapp") else "Escribe un mensaje"}" autocomplete="off"><button aria-label="Enviar">{ico(c, "enviar") or "➤"}</button></form>
  <p class="chat-priv">No compartas datos de salud ni de pago. <a href="privacidad.html">Cómo tratamos tus datos</a></p>
</section>
<div id="toast" role="status"></div>
<script>window.TIENDA = {cfg_js(c)};</script>
<script src="{prof}tiendas/motor/comun.js{V("comun.js")}"></script>
<script src="{prof}tiendas/motor/tienda.js{V("tienda.js")}"></script>
<script src="{prof}tiendas/motor/cookies.js{V("cookies.js")}" data-id="{e(c["id"])}" defer></script>
</body>
</html>
"""

def pagina_panel(c, prof):
    logo = f'<img src="{e(c["logo"])}" alt="">' if c.get("logo") else e(c["marcaCorta"])
    return f"""<!doctype html>
<html lang="es" style="{e(estilo(c.get("panelTema") or {"--marca": c["tema"]["--marca"], "--marca2": c["tema"]["--marca2"]}))}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; frame-src https://www.google.com https://accounts.google.com/gsi/ https://challenges.cloudflare.com; connect-src 'self' https://accounts.google.com/gsi/; object-src 'none'; base-uri 'self'; form-action 'self' https://sis-t.redsys.es:25443 https://sis.redsys.es; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Panel · {e(c["nombre"])}</title>
<meta name="robots" content="noindex,nofollow">
<link rel="icon" href="{ICONO(c, prof)}">
<link rel="stylesheet" href="{prof}tiendas/motor/panel.css{V("panel.css")}">
</head>
<body class="app">
{aviso(c, True)}
<header class="barra"><div class="logo">{logo}</div><div><h1>{e(c["nombre"])} · panel</h1><p>{("Pedidos, productos y stock en un sitio" if c.get("contactoWhatsapp") else "Pedidos, productos, stock y atención en un sitio") if c.get("propuesta") else "Pedidos, stock y atención en un sitio · datos de ejemplo"}</p></div><span class="hueco"></span>
  {'<a class="p" href="./">Ver el WhatsApp</a>' if c.get("_portal") and not c.get("contactoWhatsapp") else ''}<a class="p" href="{c.get("_tienda", "./")}" target="_blank" rel="noopener">Abrir la tienda</a>{'' if c.get("propuesta") else '<button data-a="reiniciar">Reiniciar demo</button>'}</header>
<main class="cuerpo"><div class="pest" id="pest" role="tablist"></div><div class="cont" id="cont"></div></main>
<div id="toast" role="status"></div><div id="tip" role="tooltip"></div>
<script>window.TIENDA = {cfg_js(c)};</script>
<script src="{prof}tiendas/motor/comun.js{V("comun.js")}"></script>
<script src="{prof}tiendas/motor/acceso.js{V("acceso.js")}"></script>
<script src="{prof}tiendas/motor/admin.js{V("admin.js")}"></script>
<script src="{prof}tiendas/motor/panel.js{V("panel.js")}"></script>
</body>
</html>
"""

def sin_wa(h, c):
    """Portal de una tienda sin bot de WhatsApp: fuera las columnas de chats y móvil simulados."""
    if not c.get("contactoWhatsapp"): return h
    i = h.index('  <section class="col" aria-label="Chats">'); j = h.index('  <section class="col panel-col"')
    h = h[:i] + h[j:]
    h = h.replace('<button id="soloPanel">Solo panel</button>', '')
    return re.sub(r'<script src="[^"]*demo\.js"></script>\n?', '', h)

def pagina_demo(c, prof):
    logo = f'<img src="{e(c["logo"])}" alt="">' if c.get("logo") else e(c["marcaCorta"])
    tema = c.get("panelTema") or {"--marca": c["tema"]["--marca"], "--marca2": c["tema"]["--marca2"]}
    return f"""<!doctype html>
<html lang="es" style="{e(estilo(tema))}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; frame-src https://www.google.com https://accounts.google.com/gsi/ https://challenges.cloudflare.com; connect-src 'self' https://accounts.google.com/gsi/; object-src 'none'; base-uri 'self'; form-action 'self' https://sis-t.redsys.es:25443 https://sis.redsys.es; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{"Portal de gestión" if c.get("_portal") else "Asistente de WhatsApp y panel"} · {e(c["nombre"])}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="{"Portal de gestión" if c.get("contactoWhatsapp") else "Demostración del asistente de WhatsApp"} de {e(c["nombre"])}: pedidos, stock y atención.">
<link rel="icon" href="{ICONO(c, prof)}">
<link rel="stylesheet" href="{prof}tiendas/motor/panel.css{V("panel.css")}">
</head>
<body{' class="solo-panel sin-wa"' if c.get("contactoWhatsapp") else ""}>
{aviso(c, True)}
<header class="barra"><div class="logo">{logo}</div><div><h1>{e(c["nombre"])}</h1><p>{("Portal de gestión · pedidos, productos y stock" if c.get("contactoWhatsapp") else "Portal de gestión · WhatsApp, pedidos, productos y stock") if c.get("_portal") else "Asistente de WhatsApp y panel de la tienda"}</p></div>{"" if c.get("propuesta") else '<span class="chip-demo">Datos de demostración</span>'}<span class="hueco"></span>
  <a class="p" href="{c.get("_tienda", "./")}" target="_blank" rel="noopener">Abrir la tienda</a><button id="soloPanel">Solo panel</button>{'' if c.get("propuesta") else '<button data-a="reiniciar">Reiniciar demo</button>'}</header>
<main class="area-demo">
  <section class="col" aria-label="Chats"><h2>Chats</h2><p class="nota">Conversaciones de WhatsApp. El asistente contesta solo; si escribes tú, se pausa en ese chat.</p><div class="contactos" id="contactos"></div></section>
  <section class="col tel" aria-label="WhatsApp de la tienda">
    <div class="tel-cab"><div class="av cli-av" aria-hidden="true">👤</div><div class="tel-q"><b id="quien"></b><small>WhatsApp de {e(c["nombre"])} · lo ves como la tienda</small></div><button type="button" id="botEstado" class="bot-estado activo"></button></div>
    <div id="chat" aria-live="polite"></div>
    <form id="fMovil"><div class="quien-escribe" role="group" aria-label="Quién escribe"><button type="button" data-escribe="cliente" aria-pressed="true">Cliente</button><button type="button" data-escribe="equipo" aria-pressed="false">{e(c["marcaCorta"])}</button></div><input id="texto" placeholder="Escribe un mensaje" autocomplete="off" aria-label="Mensaje"><button aria-label="Enviar">➤</button></form>
  </section>
  <section class="col panel-col" aria-label="Panel de la tienda"><div class="pest" id="pest" role="tablist"></div><div class="cont" id="cont"></div></section>
</main>
<div id="toast" role="status"></div><div id="tip" role="tooltip"></div>
<script>window.TIENDA = {cfg_js(c)};</script>
<script src="{prof}tiendas/motor/comun.js{V("comun.js")}"></script>
{f'<script src="{prof}tiendas/motor/acceso.js{V("acceso.js")}"></script>' if c.get("_portal") else ''}
<script src="{prof}tiendas/motor/admin.js{V("admin.js")}"></script>
<script src="{prof}tiendas/motor/panel.js{V("panel.js")}"></script>
<script src="{prof}tiendas/motor/demo.js{V("demo.js")}"></script>
</body>
</html>
"""

WA_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.240 8.240 0 0 1-1.26-4.380c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.230-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.470-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></svg>'
PERSONAS = {"habitual": {"nombre": "Laura Gómez", "tel": "600 111 222", "nota": "Clienta habitual · tiene un pedido en camino"}, "nuevo": {"nombre": "Marcos (número nuevo)", "tel": "600 333 444", "nota": "Escribe por primera vez"}}
AJ7["productos"] = aj7_productos()
AJ7["cuentas"] = {"regaloDesde": 50, "regalos": ["p461", "p460", "p459", "p236"], "googleClientId": ""}
# programa de puntos (opcional: se enciende, se apaga y se cambia desde el portal, en «Usuarios»): 1 punto por cada euro de compra
# IVA desglosado en el pago: AJ7["iva"] = {"general": 21, "envio": 21, "<categoría>": tipo} cuando su gestoría confirme los tipos (no se inventan)
AJ7["fidelidad"] = {"activo": True, "porEuro": 1, "catalogo": [
    {"id": "barrita", "nombre": "Barrita proteica", "puntos": 100, "tipo": "producto", "producto": "p461"},
    {"id": "shaker", "nombre": "Shaker AJ7", "puntos": 100, "tipo": "producto", "producto": "p236"},
    {"id": "d3", "nombre": "3 € de descuento", "puntos": 150, "tipo": "descuento", "valor": 3},
    {"id": "d5", "nombre": "5 € de descuento", "puntos": 250, "tipo": "descuento", "valor": 5},
    {"id": "d10", "nombre": "10 € de descuento", "puntos": 450, "tipo": "descuento", "valor": 10}]}  # googleClientId: se pone el de Google Cloud en la puesta en marcha
AJ7["contactoWhatsapp"] = True
AJ7["personas"] = {}  # sin chats de WhatsApp simulados en el portal  # «Hablar con nosotros» del asistente abre el WhatsApp de la tienda (sin bot de WhatsApp)
AJ7["instagram"] = AJ7["instagram"][:1]  # solo el Instagram de la tienda (los de Chechu y Ali quedan definidos arriba por si se recuperan)
AJ7["asesoriaWa"] = "https://wa.link/y8tk6l"
_dsab = os.path.join(os.path.dirname(AQUI), "propuestas", "aj7", "arte", "sabores")  # iconos de sabor: arte/sabores/<sabor>.png
if os.path.isdir(_dsab): AJ7["iconosSabor"] = {os.path.splitext(f)[0]: f"arte/sabores/{f}" for f in sorted(os.listdir(_dsab)) if f.lower().endswith((".png", ".webp", ".jpg"))}  # WhatsApp de asesorías de Chechu (el mismo de su Instagram)
_dico = os.path.join(os.path.dirname(_dsab), "i"); AJ7["iconosPerfil"] = sorted(os.path.splitext(f)[0] for f in os.listdir(_dico) if f.startswith("perfil-") and f.endswith(".png")) if os.path.isdir(_dico) else []  # iconos del menú de «Mi cuenta» (encargo 03, sección C)
_n_fotos = fotos_mejoradas(AJ7["productos"], "propuestas/aj7")
_d3d = os.path.join(os.path.dirname(AQUI), "propuestas", "aj7", "arte", "3d"); AJ7["botes3d"] = {os.path.splitext(f)[0]: {"src": f"/propuestas/aj7/arte/3d/{f}?v={int(os.path.getmtime(os.path.join(_d3d, f)))}", "n": 24, "cols": 6, "px": 448, **({"quieta": f"/propuestas/aj7/arte/3d/quieta/{f}?v={int(os.path.getmtime(os.path.join(_d3d, 'quieta', f)))}"} if os.path.isfile(os.path.join(_d3d, "quieta", f)) else {})} for f in sorted(os.listdir(_d3d)) if f.endswith(".webp")} if os.path.isdir(_d3d) else {}  # botes modelados en Blender (hoja de 24 fotogramas: el bote se abre)
_dfot = os.path.join(os.path.dirname(AQUI), "propuestas", "aj7", "fotos"); AJ7["etiquetas"] = {d: f"fotos/{d}/etiqueta.jpg" for d in sorted(os.listdir(_dfot)) if os.path.isfile(os.path.join(_dfot, d, "etiqueta.jpg"))} if os.path.isdir(_dfot) else {}  # tabla nutricional de la etiqueta (de la web de AJ7 o de la marca)
_dilu = os.path.join(RAIZ, "propuestas", "aj7", "arte", "guia"); AJ7["ilus"] = sorted(os.path.splitext(f)[0] for f in os.listdir(_dilu) if f.endswith(".webp")) if os.path.isdir(_dilu) else []  # ilustraciones 3D
_dnut = os.path.join(AQUI, "datos", "aj7-nutricion.json"); AJ7["nutricion"] = {"p" + k: v for k, v in json.load(open(_dnut, encoding="utf-8")).items()} if os.path.exists(_dnut) else {}
if AJ7["nutricion"]: AJ7["nutricion"]["pack-def"] = {"tipo": "pack", "partes": ["p174", "p387"]}  # el pack enseña la tabla de cada producto que lleva  # tabla nutricional normalizada (datos/nutricion/datos.py)
if _n_fotos: print("fotos mejoradas de AJ7:", _n_fotos)
TODAS = [AJ7, SUPLEMENTOS, MODA, PERFUMERIA, ALIMENTACION]
for c in TODAS:
    destino = os.path.join(RAIZ, *c["carpeta"].split("/")); os.makedirs(destino, exist_ok=True)
    prof = "../" * len(c["carpeta"].split("/"))
    c.setdefault("personas", PERSONAS)
    if c.get("pestanas"):
        c.setdefault("menu", [{"id": k["id"], "nombre": k.get("corto", k["nombre"]), "cats": [k["id"]]} for k in c["categorias"]])
        marcas = [m for m in dict.fromkeys(p.get("marca") for p in c["productos"]) if m]
        if len(marcas) >= 3: c.setdefault("marcasDest", marcas[:10])
    if c.get("gestion"):
        g = c["gestion"]; gdest = os.path.join(RAIZ, *g.split("/")); os.makedirs(gdest, exist_ok=True)
        gprof = "../" * len(g.split("/")); hacia = "../" * len(g.split("/")) + c["carpeta"] + "/"
        cp = dict(c, _portal=True, _tienda=hacia, panelUrl=None, sinLogin=True)
        pre = lambda u: u if (not u or u.startswith(("http", "/", "data:"))) else hacia + u
        cp["productos"] = [dict(p, **{k: pre(p[k]) for k in ("img", "grande") if p.get(k)}, **({"variantes": dict(p["variantes"], fotos={o: pre(f) for o, f in p["variantes"]["fotos"].items()})} if (p.get("variantes") or {}).get("fotos") else {})) for p in c["productos"]]
        if c.get("sinFoto"): cp["sinFoto"] = pre(c["sinFoto"])
        if c.get("iconosSabor"): cp["iconosSabor"] = {k: pre(v) for k, v in c["iconosSabor"].items()}
        if c.get("etiquetas"): cp["etiquetas"] = {k: pre(v) for k, v in c["etiquetas"].items()}
        for nombre, texto in (("index.html", sin_wa(pagina_demo(cp, gprof), cp)), ("panel.html", pagina_panel(cp, gprof))):
            with open(os.path.join(gdest, nombre), "w", encoding="utf-8", newline="\n") as f: f.write(texto)
        rel = "../" * len(c["carpeta"].split("/")) + g + "/"
        c["panelUrl"] = rel + "panel.html"
        for nombre, dst in (("panel.html", "panel.html"), ("asistente.html", "index.html")):
            with open(os.path.join(destino, nombre), "w", encoding="utf-8", newline="\n") as f:
                f.write(f'<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Portal de gestión</title><script>location.replace("{rel}{dst}" + location.search + location.hash)</script><a href="{rel}{dst}">Ir al portal de gestión</a>')
        paginas = (("index.html", pagina_tienda(c, prof)),)
    else:
        paginas = (("index.html", pagina_tienda(c, prof)), ("panel.html", pagina_panel(c, prof)), ("asistente.html", pagina_demo(c, prof)))
    for nombre, texto in paginas:
        with open(os.path.join(destino, nombre), "w", encoding="utf-8", newline="\n") as f: f.write(texto)
    for nombre, texto in paginas_legales(c, prof).items():
        with open(os.path.join(destino, nombre), "w", encoding="utf-8", newline="\n") as f: f.write(texto.replace('cookies.js" defer>', f'cookies.js" data-id="{c["id"]}" defer>'))
    print("ok", c["carpeta"], len(c["productos"]), "productos")
