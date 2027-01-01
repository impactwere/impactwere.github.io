# Páginas legales de una tienda online en España: aviso legal (LSSI), privacidad (RGPD y LOPDGDD), cookies,
# condiciones de compra (Ley General de Consumidores: desistimiento de 14 días, garantía de 3 años) y formulario
# de desistimiento. Los datos que solo puede dar la empresa (razón social, NIF, registro) van marcados para completar.
import re
from html import escape as e

def _falta(t): return f'<mark class="falta" title="Dato que tiene que facilitar la empresa">{e(t)}</mark>'

# Los datos de la empresa que aún no ha dado el cliente NO se enseñan en la web (antes salían recuadros amarillos «falta…»).
# Mientras falten, la web usa el nombre comercial; la lista de lo que falta está en «Proyectos/<Cliente>/Datos que faltan de la empresa».
def _ident(c, con_nif=True):
    L = c.get("legal", {}); nom = e(c["nombre"])
    return (f"{e(L['titular'])} ({nom})" if L.get("titular") else nom) + (f", NIF {e(L['nif'])}" if con_nif and L.get("nif") else "")

def _lista_datos(c, nom, dire, mail, tel):
    L = c.get("legal", {}); li = []
    if L.get("titular"): li.append(f"<li><b>Titular:</b> {e(L['titular'])}</li>")
    li.append(f"<li><b>Nombre comercial:</b> {nom}</li>")
    if L.get("nif"): li.append(f"<li><b>NIF:</b> {e(L['nif'])}</li>")
    li += [f"<li><b>Domicilio:</b> {dire}</li>", f"<li><b>Correo:</b> {mail}</li>", f"<li><b>Teléfono:</b> {tel}</li>"]
    if L.get("registro"): li.append(f"<li><b>Registro:</b> {e(L['registro'])}</li>")
    return "".join(li)

def _datos(c):
    L = c.get("legal", {})
    titular = e(L["titular"]) if L.get("titular") else _falta("Nombre o razón social del titular")
    nif = e(L["nif"]) if L.get("nif") else _falta("NIF / CIF")
    reg = e(L["registro"]) if L.get("registro") else _falta("Datos de inscripción en el Registro Mercantil (solo si es una sociedad)")
    return titular, nif, reg

# Las tiendas de ejemplo y las propuestas se publican en impactwere.com: sus textos legales son un modelo y el titular real es
# ImpactWere. Se dice arriba de cada página, para que nadie los tome por los de un negocio de verdad (LSSI art. 10).
def _aviso_demo(c):
    nom = e(c["nombre"]); ley = '<a href="https://impactwere.com/legal.html">aviso legal de ImpactWere</a>'
    if c.get("propuesta"):
        return (f'<p class="lg-demo"><b>Textos pendientes de completar.</b> La tienda de {nom} está en pruebas antes de abrir: faltan los datos fiscales del titular y '
                f'los pedidos que se hagan ahora no se sirven. Hasta la apertura, el responsable de esta web es ImpactWere ({ley}).</p>')
    return (f'<p class="lg-demo"><b>Tienda de ejemplo de ImpactWere.</b> {nom} es un negocio inventado y estos textos legales son un modelo: los datos de '
            f'la empresa, los productos y los pedidos no son reales y aquí no se compra nada. El titular de esta web es ImpactWere ({ley}).</p>')

# en una tienda de verdad el teléfono y el correo se pulsan (los de las tiendas de ejemplo son inventados: no se enlazan)
def _pulsable(c, t):
    if not c.get("propuesta"): return t
    m, tel = e(c.get("email", "")), e(c.get("telefono", ""))
    if m: t = t.replace(m, f'<a href="mailto:{m}">{m}</a>')
    if tel: t = t.replace(tel, f'<a href="tel:+34{re.sub(chr(92) + "D", "", tel)}">{tel}</a>')
    return t

def _pagina(c, prof, titulo, cuerpo, actual, fecha="26 de diciembre de 2026"):
    enlaces = [("aviso-legal.html", "Aviso legal"), ("privacidad.html", "Privacidad"), ("cookies.html", "Cookies"), ("condiciones.html", "Condiciones de compra"), ("desistimiento.html", "Desistir del contrato aquí")]
    nav = "".join(f'<a href="{h}"{" aria-current=page" if h == actual else ""}>{t}</a>' for h, t in enlaces)
    logo = f'<img src="{e(c["logo"])}" alt="" width="40" height="40">' if c.get("logo") else ""
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; font-src 'self'; img-src 'self' data: blob:; frame-src https://www.google.com https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(titulo)} · {e(c["nombre"])}</title>
<meta name="description" content="{e(titulo)} de {e(c["nombre"])}, {e(c["direccion"])}.">
<meta name="robots" content="noindex{',nofollow' if c.get('noindex') else ''}">
<link rel="icon" href="{c["iconoMovil"] + "/32.png" if c.get("iconoMovil") else c["logo"] if c.get("propuesta") and c.get("logo") else prof + "marca/icono-32.png"}">
<link rel="stylesheet" href="{prof}tiendas/motor/legal.css">
</head>
<body>
<a class="lg-salta" href="#texto">Saltar al contenido</a>
<header class="lg-cab"><a class="lg-marca" href="./">{logo}<span>{e(c["nombre"])}</span></a><a class="lg-volver" href="./">Volver a la tienda</a></header>
<nav class="lg-nav" aria-label="Textos legales">{nav}</nav>
<main class="lg-cuerpo" id="texto" tabindex="-1"><h1>{e(titulo)}</h1><p class="lg-fecha">Última actualización: {fecha}</p>
{_aviso_demo(c)}
{_pulsable(c, cuerpo)}
</main>
<footer class="lg-pie"><span>{e(c["nombre"])} · {e(c["direccion"])}</span><span>{_pulsable(c, e(c.get("email", "")) + (" · " + e(c["telefono"]) if c.get("propuesta") and c.get("telefono") else ""))}</span></footer>
<script src="{prof}tiendas/motor/cookies.js" defer></script>
</body>
</html>
"""

# «esta página no existe»: con el mismo aspecto y la salida a la vista. <base> hace que valga para cualquier dirección mal escrita, tenga las carpetas que tenga
def pagina_404(c, prof, carpeta, portal=False):
    a, va = ("panel.html", "Ir al portal de gestión") if portal else ("./", "Ir a la tienda")
    logo = f'<img src="{e(c["logo"])}" alt="" width="40" height="40">' if c.get("logo") and not portal else ""
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'self'; font-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'">
<base href="/{carpeta}/">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Página no encontrada · {e(c["nombre"])}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="{c["iconoMovil"] + "/32.png" if c.get("iconoMovil") else prof + "marca/icono-32.png"}">
<link rel="stylesheet" href="{prof}tiendas/motor/legal.css">
</head>
<body>
<header class="lg-cab"><a class="lg-marca" href="{a}">{logo}<span>{e(c["nombre"])}</span></a></header>
<main class="lg-cuerpo"><h1>Esta página no existe</h1>
{_aviso_demo(c)}
<p>Puede que el enlace esté mal escrito o que la página haya cambiado de sitio.{"" if portal else " Tu carrito sigue como lo dejaste."}</p>
<p><a class="lg-btn lg-ir" href="{a}">{va}</a></p>
</main>
<footer class="lg-pie"><a href="privacidad.html">Privacidad</a>{"" if portal else '<a href="aviso-legal.html">Aviso legal</a>'}</footer>
</body>
</html>
"""

def pagina_sin_conexion(c):
    """La enseña la app del móvil (sw.js) cuando no hay internet. Se guarda sola: todo va dentro, sin letras, fotos ni estilos aparte."""
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'self'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="{c["tema"].get("--cab-fondo", "#04060c")}">
<title>Sin conexión · {e(c["nombre"])}</title>
<meta name="robots" content="noindex">
<style>body{{margin:0;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;background:#04060c;color:#eef4fb;font:16px/1.5 system-ui,sans-serif}}main{{margin:auto;padding:24px;max-width:22rem}}h1{{margin:0 0 8px;font-size:28px;line-height:1.15}}p{{margin:0 0 20px;color:#c3cedd}}button{{min-height:48px;padding:0 24px;border:0;border-radius:6px;background:#1b9ae3;color:#04121f;font:inherit;font-weight:700}}footer{{padding:16px 24px 28px;font-size:14px;text-align:center}}a{{color:#c3cedd;display:inline-block;padding:12px}}</style>
</head>
<body>
<main><h1>No hay conexión</h1><p>{e(c["nombre"])} necesita internet para enseñarte los precios y las existencias de ahora. Tu carrito sigue como lo dejaste.</p><button type="button" id="otra">Volver a intentarlo</button></main>
<footer><a href="privacidad.html">Privacidad</a></footer>
<script>document.getElementById("otra").addEventListener("click",function(){{location.reload()}});addEventListener("online",function(){{location.reload()}})</script>
</body>
</html>
"""

def _pagos_txt(c):
    P = {"tarjeta": "tarjeta", "bizum": "Bizum", "movil": "Google Pay, Apple Pay", "paypal": "PayPal", "reembolso": "contra reembolso", "transferencia": "transferencia"}
    l = [P[x] for x in c.get("pagos", []) if x in P]
    if "tarjeta" in l and "Bizum" in l: l = [x for x in l if x not in ("tarjeta", "Bizum")]; l.insert(0, "tarjeta o Bizum (en la pasarela segura de nuestro banco)")
    return ", ".join(l[:-1]) + (" o " + l[-1] if len(l) > 1 else (l[0] if l else ""))

def paginas_legales(c, prof):
    titular, nif, reg = _datos(c)
    L = c.get("legal", {})  # cortafuegos / servidoresUE: solo se cuentan si de verdad se publica así
    nom = e(c["nombre"]); dire = e(c["direccion"]); mail = e(c.get("email", "")); tel = e(c.get("telefono", ""))
    env = c["envio"]; gr = f'{env["gratisDesde"]:.2f}'.replace(".", ",").replace(",00", ""); co = f'{env["coste"]:.2f}'.replace(".", ",")
    complementos = c.get("complementos", False)
    F = c.get("fidelidad") or {}
    if F.get("activo"):  # programa de puntos: sus reglas, tal como funciona la tienda
        pe = F.get("porEuro", 1); pe_t = "1 punto" if pe == 1 else f"{pe} puntos".replace(".", ",")
        prem = "".join(f'<li>{e(x["nombre"])}: {x["puntos"]} puntos</li>' for x in F.get("catalogo", []))
        puntos = f"""<h2>Programa de puntos</h2>
<p>Si compras con tu cuenta, cada pedido suma <b>{pe_t} por euro</b> pagado en productos (los gastos de envío no suman). Tus puntos y sus movimientos están en «Mi cuenta › Mis puntos».</p>
<p>Los puntos se canjean en el carrito por un premio, <b>uno por pedido</b>: descuentos en el total o productos de regalo (mientras haya stock). Los premios vigentes y los puntos que cuesta cada uno los ves siempre en el carrito y en «Mi cuenta › Mis puntos».</p>
<p>Si un pedido se anula (por ejemplo, porque lo devuelves), sus puntos se descuentan; y si en ese pedido usaste puntos, vuelven a tu saldo. Los puntos no se pueden cambiar por dinero ni pasar a otra persona. Podemos cambiar los premios o terminar el programa avisándolo en esta página con antelación; los puntos que tengas los podrás canjear hasta la fecha que indiquemos.</p>"""
    else:
        puntos = ""
    serv = any(x.get("servicio") for x in c.get("productos", []))  # rutinas y dietas: son un servicio, con sus propias reglas de desistimiento
    planes = """<h2>Planes personalizados</h2>
<p>Las rutinas y los planes son un servicio: después del pago te escribimos para conocer tu nivel, tu objetivo y tus días, y lo preparamos contigo. También tienes 14 días para desistir, contados desde la compra. Solo empezamos antes de que pasen si nos lo pides al comprar; en ese caso, si desistes con el plan a medias pagas la parte ya hecha, y cuando te lo entregamos completo ya no puedes desistir (arts. 103.a y 108.3 de la misma ley). Un plan de entrenamiento o de alimentación no sustituye el consejo de un médico.</p>
""" if serv else ""
    gp = "movil" in c.get("pagos", [])
    pp = "paypal" in c.get("pagos", [])  # PayPal solo si la tienda lo ofrece de verdad
    srv = c.get("servidor")  # tienda con servidor propio (cuentas, portal, correos): se nombran sus proveedores
    p = {}
    p["aviso-legal.html"] = _pagina(c, prof, "Aviso legal", f"""
<h2>Quién está detrás de esta web</h2>
<p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), estos son los datos del titular de esta tienda online:</p>
<ul class="lg-datos">{_lista_datos(c, nom, dire, mail, tel)}</ul>
<h2>Uso de la web</h2>
<p>Al navegar por esta web aceptas usarla de forma lícita y no realizar acciones que puedan dañarla, sobrecargarla o impedir su uso normal (por ejemplo, ataques, envío masivo de peticiones automáticas o intentos de acceso no autorizados). {'Para proteger la tienda, el tráfico pasa por un cortafuegos que bloquea los accesos automatizados y maliciosos.' if L.get('cortafuegos') else 'Para proteger la tienda, el servidor limita y bloquea los accesos automatizados y abusivos.'}</p>
<h2>Propiedad intelectual</h2>
<p>Los textos, diseños, logotipos e imágenes de esta web pertenecen a {nom} o a sus legítimos propietarios (por ejemplo, las fotos de producto de cada marca). No se pueden copiar ni usar con fines comerciales sin permiso.</p>
<h2>Responsabilidad</h2>
<p>Ponemos todo el cuidado en que la información (precios, stock, descripciones) sea correcta y esté al día. Si detectas un error, escríbenos y lo corregimos. {"La información sobre suplementos es orientativa y no sustituye el consejo de un profesional sanitario." if complementos else ""}</p>
<h2>Ley aplicable</h2>
<p>Esta web se rige por la ley española. Para cualquier conflicto con consumidores serán competentes los juzgados del domicilio del consumidor.</p>""", "aviso-legal.html")

    p["privacidad.html"] = _pagina(c, prof, "Política de privacidad", f"""
<p class="lg-resumen"><b>En resumen:</b> usamos tus datos solo para atender tus pedidos y tus consultas, y para enviarte ofertas si nos lo pides. No los vendemos ni los cedemos para publicidad. Los datos de tu tarjeta nunca llegan a nosotros: los recibe directamente tu banco{' o PayPal' if pp else ''}. Puedes pedirnos en cualquier momento ver, corregir o borrar tus datos.</p>
<h2>Responsable del tratamiento</h2>
<p>{_ident(c)}, {dire}. Contacto para todo lo relacionado con tus datos: <b>{mail}</b>.</p>
<h2>Qué datos tratamos, para qué y por qué podemos hacerlo</h2>
<div class="lg-tabla t-datos"><table><thead><tr><th>Para qué</th><th>Qué datos</th><th>Base legal</th><th>Cuánto tiempo</th></tr></thead><tbody>
<tr><td>Gestionar tu pedido, el envío, la recogida, las devoluciones y la factura</td><td>Nombre, correo, teléfono, dirección y productos comprados</td><td>Ejecución del contrato de compra (art. 6.1.b RGPD) y obligaciones legales fiscales y mercantiles (art. 6.1.c)</td><td>Mientras dure la relación y después 6 años por obligación mercantil (art. 30 del Código de Comercio)</td></tr>
<tr><td>Atenderte por WhatsApp, por el chat de la web, por teléfono o por correo</td><td>Nombre, teléfono y lo que nos escribas</td><td>Tu solicitud (art. 6.1.b) y nuestro interés legítimo en atenderte (art. 6.1.f)</td><td>Hasta resolver tu consulta y como máximo 1 año (los mensajes más antiguos se borran solos)</td></tr>
{('<tr><td>Tu cuenta de cliente (si te la creas): entrar, ver tus pedidos, guardar tus datos de envío y darte el regalo de los pedidos grandes</td><td>Nombre, correo, contraseña (guardada protegida, nunca en claro) (o el identificador de tu cuenta de Google, si entras con Google), datos de envío y pedidos</td><td>Tu solicitud al crear la cuenta (art. 6.1.b RGPD)</td><td>Hasta que borres la cuenta (lo puedes hacer tú mismo desde «Mi cuenta»); los pedidos se guardan lo que exige la ley</td></tr>' if c.get("cuentas") else '')}{'<tr><td>Preparar tu plan personalizado, si contratas uno</td><td>Nombre, teléfono o correo, tu nivel, tu objetivo y tus días de entrenamiento. No te pedimos datos de salud; si nos cuentas una lesión o algo parecido para adaptarlo, solo lo usamos con tu consentimiento explícito</td><td>Ejecución del contrato (art. 6.1.b) y, para lo que nos cuentes de tu salud, tu consentimiento explícito, que puedes retirar cuando quieras (art. 9.2.a)</td><td>Mientras preparamos y ajustamos el plan: los apuntes se borran 30 días después de entregarlo</td></tr>' if serv else ''}<tr><td>Atender tu desistimiento o tu devolución y mandarte el acuse de recibo</td><td>Nombre, correo, número de pedido y, si quieres, los productos</td><td>Obligación legal (art. 6.1.c RGPD y arts. 102 a 108 de la Ley de Consumidores)</td><td>6 años, con el pedido</td></tr>
<tr><td>Avisarte cuando vuelva un producto agotado</td><td>Teléfono o correo y el producto</td><td>Tu consentimiento (art. 6.1.a)</td><td>Hasta que te avisemos o lo canceles</td></tr>
<tr><td>Enviarte ofertas y novedades por correo (boletín, o la casilla de ofertas de tu cuenta, que viene desmarcada)</td><td>Correo y nombre</td><td>Tu consentimiento, que puedes retirar cuando quieras (art. 6.1.a RGPD y art. 21 LSSI)</td><td>Hasta que te des de baja</td></tr>
{('<tr><td>Pagos que se empiezan y no se terminan, para poder comprobar un cobro que llegue tarde</td><td>Nombre, contacto, productos e importe</td><td>Medidas previas al contrato que pides (art. 6.1.b)</td><td>7 días</td></tr><tr><td>Copias de seguridad, para no perder pedidos ni cuentas si algo falla</td><td>Los mismos datos de arriba</td><td>Interés legítimo en no perder los datos y obligación de protegerlos (art. 6.1.f y art. 32 RGPD)</td><td>30 días; las que se guardan fuera del servidor van cifradas</td></tr><tr><td>Guardar una copia de los correos que te enviamos (pedido, cambios de estado, contraseña), para poder comprobar que se mandaron</td><td>Correo, nombre y contenido del correo</td><td>Interés legítimo en poder demostrar lo que te comunicamos (art. 6.1.f)</td><td>Los últimos 300 correos; los más antiguos se borran solos</td></tr>' if srv else '')}<tr><td>Proteger la tienda frente a fraudes, bots y ataques</td><td>Dirección IP, datos técnicos de la conexión, intentos de acceso y altas y cambios de cuenta</td><td>Interés legítimo en la seguridad de la web y de los clientes (art. 6.1.f y considerando 49 RGPD)</td><td>Hasta 90 días, salvo que haga falta para una investigación</td></tr>
</tbody></table></div>
<p>No tomamos decisiones automatizadas que te afecten de forma significativa. El asistente {'de la web' if c.get('contactoWhatsapp') else 'de WhatsApp'} solo responde preguntas sobre la tienda: no da consejo médico y, si le cuentas algo de salud, pasa la conversación a una persona del equipo. Te pedimos que no nos envíes datos de salud que no sean necesarios.</p>
{('<h2>Entrar con Google</h2><p>Si eliges «Continuar con Google», Google nos confirma tu nombre y tu correo para crear o abrir tu cuenta. No recibimos tu contraseña de Google ni ningún otro dato de tu cuenta, y no publicamos nada en tu nombre. Google trata esos datos según su propia política de privacidad.</p>' if c.get("cuentas") else '')}<h2>Pagos: no vemos tu tarjeta</h2>
<p>Los pagos con tarjeta{', Google Pay, Apple Pay' if gp else ''} y Bizum se hacen en la página segura de nuestro banco (pasarela Redsys){' y los de PayPal, en PayPal, adonde te lleva esa misma página' if pp else ''}. Los datos de tu tarjeta los recibe directamente la entidad de pago, que está certificada según la norma de seguridad PCI DSS; nuestra tienda no los ve ni los guarda. Solo recibimos la confirmación de que el pago se ha hecho o el motivo por el que no.{' Si pagas con Google Pay o Apple Pay, Google o Apple usan la tarjeta que ya tienes guardada con ellos, según su propia política de privacidad.' if gp else ''} Si no terminas el pago, no hay pedido: guardamos ese intento (nombre, contacto y productos) 7 días, por si el banco nos avisa tarde o nos preguntas, y después se borra solo.</p>
<h2>Quién más trata tus datos (encargados del tratamiento)</h2>
<p>Solo los proveedores necesarios para que la tienda funcione, con contrato que les obliga a proteger tus datos y a usarlos únicamente para lo que les encargamos:</p>
<ul><li><b>Desarrollo, alojamiento y mantenimiento de la web y del asistente:</b> {"un proveedor de servicios informáticos, con contrato de encargado del tratamiento" if c.get("propuesta") else "ImpactWere"}. {'Servidores en la Unión Europea.' if L.get('servidoresUE') else ''}</li>
{'<li><b>Protección frente a ataques y red de distribución:</b> proveedor de cortafuegos y CDN, adherido al Marco de Privacidad de Datos UE-EE. UU.</li>' if L.get('cortafuegos') else ''}
<li><b>Pagos:</b> nuestro banco a través de Redsys{', y PayPal (Europe) S.à r.l. et Cie, S.C.A.' if pp else ''}.</li>
{('<li><b>Alojamiento del servidor de la tienda:</b> Render Services, Inc. (EE. UU.), con los servidores en Fráncfort (Unión Europea); los posibles accesos desde EE. UU. están cubiertos por las cláusulas contractuales tipo de la Comisión Europea.</li><li><b>Correo saliente</b> (confirmaciones de pedido, avisos y cambio de contraseña): Google (Gmail / Google Workspace), adherido al Marco de Privacidad de Datos UE-EE. UU.</li><li><b>Comprobación anti-bots:</b> Cloudflare Turnstile (Cloudflare, Inc.), solo cuando alguien hace demasiados intentos; recibe datos técnicos de la conexión. Adherido al Marco de Privacidad de Datos UE-EE. UU.</li>' if srv else '')}
<li><b>Envíos:</b> MRW, que recibe tu nombre, dirección y teléfono para entregarte el pedido.</li>
<li><b>Mensajería:</b> WhatsApp Business (Meta Platforms Ireland Ltd.), si nos escribes por WhatsApp. Puede implicar transferencias a EE. UU. amparadas en el Marco de Privacidad de Datos UE-EE. UU.</li></ul>
<p>No cedemos tus datos a nadie más, salvo obligación legal (por ejemplo, a Hacienda o a un juzgado).</p>
<h2>Cómo protegemos tus datos</h2>
<ul><li>La web va cifrada (HTTPS).</li><li>Solo el personal autorizado de la tienda accede a los datos de clientes, con su propia contraseña, y queda registro de lo que se hace (lo que llega desde la web se marca como tal y no se puede hacer pasar por el equipo).</li><li>Las contraseñas de las cuentas no se guardan nunca en claro: se guardan protegidas con un cifrado de un solo sentido, y si cambias la tuya se cierran las demás sesiones y te avisamos por correo.</li><li>Los datos de tu tarjeta no pasan por esta web: se escriben en la página segura del banco.</li><li>Copias de seguridad diarias; las que se guardan fuera del servidor, cifradas.</li><li>Freno a los abusos y comprobación anti-bots a quien hace demasiados intentos.{' Además, la web está detrás de un cortafuegos con protección anti-bots.' if L.get('cortafuegos') else ''}</li><li>Pedimos solo los datos imprescindibles.</li>{'<li>Antes de mandarte publicidad o avisos de stock, te pedimos que confirmes tu correo con un enlace.</li>' if srv else ''}</ul>
<p>Si alguna vez hubiera una brecha de seguridad que afecte a tus datos, lo comunicaríamos a la Agencia Española de Protección de Datos en un máximo de 72 horas y, si supone un riesgo alto para ti, también a ti.</p>
<h2>Lo que se guarda en tu navegador</h2>
<p>Esta web guarda en tu navegador lo que necesita para funcionar: tu bolsa, tu conversación con el asistente y, si entras en tu cuenta, tu sesión. Qué es cada cosa y cuánto dura está en la <a href="cookies.html">política de cookies</a>, y puedes borrarlo desde los ajustes de tu navegador.</p>
<h2>Tus derechos</h2>
<p>Puedes pedirnos <b>acceder</b> a tus datos, <b>corregirlos</b>, <b>borrarlos</b>, <b>oponerte</b> a que los usemos, <b>limitar</b> su uso o <b>llevártelos</b> en un archivo (portabilidad), y retirar tu consentimiento cuando quieras, sin que eso afecte a lo hecho antes. Escribe a <b>{mail}</b> indicando qué derecho quieres ejercer; te contestamos en un máximo de un mes. Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" rel="noopener">www.aepd.es</a>).</p>
<h2>Menores</h2>
<p>Para comprar en la tienda tienes que ser mayor de edad. Los menores de 14 años no pueden darnos sus datos sin el consentimiento de sus padres o tutores (art. 7 LOPDGDD).</p>""", "privacidad.html")

    p["cookies.html"] = _pagina(c, prof, "Política de cookies", f"""
<p class="lg-resumen"><b>En resumen:</b> solo usamos las cookies imprescindibles para que la tienda funcione (tu carrito, tu sesión y tu elección sobre cookies). No usamos cookies de publicidad. El mapa de Google solo se carga si lo aceptas.</p>
<h2>Qué son</h2>
<p>Las cookies y tecnologías parecidas (como el almacenamiento local del navegador) son pequeños archivos que la web guarda en tu dispositivo para recordar cosas, como lo que llevas en el carrito.</p>
<h2>Cuáles usamos</h2>
<div class="lg-tabla t-cookies"><table><thead><tr><th>Nombre</th><th>Para qué</th><th>Tipo</th><th>Duración</th></tr></thead><tbody>
<tr><td>carro-{e(c["id"])}, canje-{e(c["id"])}</td><td>Recordar lo que llevas en el carrito y el premio de puntos elegido</td><td>Técnica, propia (no necesita consentimiento)</td><td>Hasta que la borres</td></tr>
<tr><td>tienda-{e(c["id"])}-v4 (y sus variantes -ficha, -canales, -sync)</td><td>Guardar en tu navegador la conversación con el asistente, tus pedidos de este dispositivo y, si entras en tu cuenta, tu sesión</td><td>Técnica, propia (necesaria para el servicio que pides)</td><td>Hasta que la borres o cierres sesión</td></tr>
{('<tr><td>cuenta-…, regalo-…</td><td>Mantener abierta tu sesión de cliente y recordar el regalo elegido</td><td>Técnica, propia (necesaria para el servicio que pides)</td><td>Hasta que cierres sesión</td></tr>' if c.get("cuentas") else '')}<tr><td>sesión del panel</td><td>Mantener la sesión del personal de la tienda</td><td>Técnica, propia</td><td>Hasta cerrar sesión</td></tr>
<tr><td>cupon-{e(c["id"])}</td><td>Recordar el código de descuento que has escrito</td><td>Técnica, propia</td><td>Hasta que compres o lo quites</td></tr>
<tr><td>compra-{e(c["id"])}</td><td>Al ir al banco a pagar, guardar los datos de esa compra (nombre, correo, teléfono y dirección) para no pedírtelos otra vez si vuelves sin haber pagado</td><td>Técnica, propia</td><td>Hasta que termines la compra, cierres sesión o cierres la pestaña</td></tr>
<tr><td>pago-{e(c["id"])}</td><td>Saber qué compra estabas pagando en el banco, para no cobrártela dos veces. No lleva tus datos</td><td>Técnica, propia</td><td>Hasta que se sepa si el pago ha salido, y como mucho 24 horas</td></tr>
<tr><td>cu-int-{e(c["id"])}, cupon-intentos</td><td>Frenar los intentos seguidos</td><td>Técnica, propia</td><td>Hasta cerrar la pestaña</td></tr>
<tr><td>cookies-{e(c["id"])}</td><td>Recordar si has aceptado o rechazado las cookies</td><td>Técnica, propia</td><td>12 meses</td></tr>
{f'<tr><td>movil-{e(c["id"])}</td><td>Recordar si has instalado la app de la tienda en tu móvil o has dicho «Ahora no»</td><td>Técnica, propia</td><td>90 días si dices que no; si la instalas, hasta que lo borres</td></tr><tr><td>app-{e(c["id"])}</td><td>Solo en el móvil: guardar la página que avisa de que no hay conexión. No guarda datos tuyos</td><td>Técnica, propia (memoria caché del navegador)</td><td>Hasta que borres los datos del sitio o quites la app</td></tr>' if c.get("iconoMovil") else ""}{'<tr><td>Cookies de seguridad del cortafuegos</td><td>Distinguir personas de bots y frenar ataques</td><td>Técnica, de terceros (necesaria para la seguridad)</td><td>Hasta 30 minutos o el fin de la sesión</td></tr>' if L.get('cortafuegos') else ''}
{('<tr><td>Script de Google (accounts.google.com)</td><td>Solo si pulsas «Continuar con Google»: abre el inicio de sesión de Google</td><td>De terceros (Google), necesaria para lo que pides</td><td>Según la política de Google</td></tr>' if c.get("cuentas") else '')}{('<tr><td>Cloudflare Turnstile (challenges.cloudflare.com)</td><td>Solo si se hacen demasiados intentos: comprobar que eres una persona</td><td>De terceros (Cloudflare), técnica de seguridad</td><td>Lo que dura la comprobación</td></tr>' if srv else '')}
{'<tr><td>aj7_acceso, aj7_pedido</td><td>Solo mientras la tienda es privada: recordar que has entrado con el enlace que te enviamos o con el de tu pedido</td><td>Técnica, propia</td><td>90 días</td></tr>' if c["id"] == "aj7" else ''}<tr><td>Google Maps</td><td>Mostrar el mapa de la tienda física</td><td>De terceros (Google). <b>Solo si aceptas</b></td><td>Según la política de Google</td></tr>
</tbody></table></div>
<h2>Cómo cambiar tu elección</h2>
<p>Puedes aceptar o rechazar las cookies opcionales en el aviso que aparece al entrar, y cambiar de opinión cuando quieras aquí: <button class="lg-btn" data-cookies-config>Configurar cookies</button>. También puedes borrarlas desde los ajustes de tu navegador.</p>""", "cookies.html", "26 de diciembre de 2026" if c["id"] == "aj7" else "23 de diciembre de 2026")

    salud = """<h2>Sobre los complementos alimenticios</h2>
<p>Los complementos alimenticios no deben utilizarse como sustituto de una dieta equilibrada y un estilo de vida saludable. No superes la dosis diaria recomendada en la etiqueta y mantén los productos fuera del alcance de los niños. Si estás embarazada, en periodo de lactancia, tomas medicación o tienes alguna enfermedad, consulta antes con tu médico.</p>""" if complementos else ""
    p["condiciones.html"] = _pagina(c, prof, "Condiciones de compra", f"""
<p class="lg-resumen"><b>En resumen:</b> precios con IVA incluido; envío con {e(env["empresa"])} en {e(env["plazo"])}, gratis desde {gr} € (si no, {co} €) o recogida gratis en tienda; <b>14 días para desistir</b> de la compra; <b>3 años de garantía</b> legal.</p>
<h2>Quién vende</h2>
<p>{_ident(c)}, {dire}, {mail}, {tel}. Estas condiciones se aplican a las compras en esta web. Al confirmar el pedido declaras ser mayor de edad y aceptarlas.</p>
<h2>Cómo se hace un pedido</h2>
<p>Añades los productos al carrito, rellenas tus datos, eliges envío y forma de pago y confirmas con el botón de pago. Antes de pagar ves el resumen con el precio total, los gastos de envío y los descuentos. Te enviamos la confirmación del pedido por correo, con estas condiciones. Puedes corregir cualquier dato antes de pagar con el botón «Volver».</p>
<h2>Precios, cupones y pagos</h2>
{('<h2>Regalo con cuenta</h2><p>Con una cuenta de cliente, en los pedidos de ' + str(c["cuentas"]["regaloDesde"]) + ' € o más (después de descuentos) eliges un regalo de la lista que aparece en el carrito, mientras haya existencias. El regalo no tiene valor en dinero ni se puede cambiar por otro producto; si devuelves el pedido, se devuelve también el regalo.</p>' if c.get("cuentas") else '')}
<p>Todos los precios incluyen el IVA. Los gastos de envío se indican antes de pagar. Los códigos de descuento valen uno por pedido y no se suman a productos que ya estén de oferta, salvo que el código diga lo contrario. Puedes pagar con {_pagos_txt(c)}. {"Contra reembolso se paga en efectivo al repartidor, así que no está disponible en pedidos de 1.000 € o más: la ley no permite pagar esos importes en efectivo a un comercio (art. 7 de la Ley 7/2012). " if "reembolso" in c.get("pagos", []) else ""}Nunca vemos ni guardamos los datos de tu tarjeta.</p>
<h2 id="envio">Envío y entrega</h2>
<p>Enviamos{" a " + e(env["zona"]) if env.get("zona") else ""} con {e(env["empresa"])} en {e(env["plazo"])} desde que sale el pedido (los pedidos hechos antes de las 18:00 salen el mismo día laborable). Los pedidos por transferencia salen cuando recibimos el ingreso. Si eliges recogida en tienda, te avisamos cuando esté listo. El plazo máximo legal de entrega es de 30 días; si no pudiéramos cumplirlo, te avisaríamos y podrías cancelar el pedido con reembolso completo.</p>
<h2>Derecho de desistimiento: 14 días</h2>
<p>Puedes desistir de la compra sin dar explicaciones en un plazo de <b>14 días naturales</b> desde que recibes el producto (arts. 102 y siguientes de la Ley General para la Defensa de los Consumidores y Usuarios). Para hacerlo tienes siempre a mano la función <b>«<a href="desistimiento.html">Desistir del contrato aquí</a>»</b>, al pie de la tienda{' y en «Mi cuenta › Mis pedidos»' if c.get("cuentas") else ''}: escribes tu nombre, el número de pedido y tu correo, pulsas «Confirmar desistimiento» y te llega un acuse de recibo con el contenido, la fecha y la hora (art. 106 bis de la misma ley). También puedes avisarnos por correo a {mail} o por WhatsApp. Después, devuélvenos el producto en un máximo de 14 días desde tu aviso. Te devolvemos todo lo pagado, incluido el envío inicial estándar, en un máximo de 14 días desde tu aviso, por el mismo medio de pago; podemos esperar a recibir el producto antes de reembolsar. Los gastos de devolver el producto corren de tu cuenta, salvo que sea un error nuestro.{' Si pagaste en efectivo (contra reembolso o en la tienda), te lo devolvemos por transferencia a la cuenta que nos indiques, sin ningún coste para ti.' if ('reembolso' in c.get('pagos', []) or c.get('servidor')) else ''}</p>
<p><b>Si cancelas antes de que salga el pedido</b>, no hace falta devolver nada: te reembolsamos todo lo pagado en cuanto lo anulamos, y como máximo en 14 días.</p>
<p><b>Producto usado:</b> puedes abrir y probar el producto como lo harías en una tienda. Si lo devuelves con más uso del necesario para comprobarlo, o estropeado, podemos descontar del reembolso lo que haya perdido de valor (art. 108 de la misma ley).</p>
<p><b>Excepción:</b> por razones de protección de la salud y de higiene, no se puede desistir de los productos precintados que se hayan desprecintado después de la entrega (art. 103.e de la misma ley), por ejemplo alimentos, suplementos, cosmética, perfumes o ropa interior abiertos. La ropa se puede devolver o cambiar de talla si está sin usar y con su etiqueta. {e(c.get('cambio_talla') or 'Para cambiar de talla, devuélvenos la prenda (el envío de vuelta corre de tu cuenta) y te mandamos la nueva talla sin cobrarte otra vez el envío; en la tienda física el cambio es gratis.')}</p>
{planes}<h2>Garantía y productos defectuosos</h2>
<p>Todos los productos tienen la garantía legal de conformidad: <b>3 años</b> desde la entrega (arts. 114 y siguientes de la Ley General para la Defensa de los Consumidores y Usuarios); en los productos con fecha de consumo preferente, se aplica hasta esa fecha. Si un producto llega dañado, no es lo que pediste o tiene un defecto, escríbenos con una foto y lo cambiamos o te devolvemos el dinero, sin coste para ti.</p>
{salud}
{puntos}
<h2>Reclamaciones</h2>
<p>Si algo no ha ido bien, escríbenos a {mail}: contestamos en un máximo de 30 días. Tenemos hojas de reclamaciones a tu disposición en la tienda física, y también puedes acudir a la oficina de consumo de tu municipio o comunidad autónoma.</p>
<h2>Ley aplicable</h2>
<p>Estas condiciones se rigen por la ley española. Nada de lo que dicen limita los derechos que te da la ley como consumidor.</p>""", "condiciones.html")

    p["desistimiento.html"] = _pagina(c, prof, "Desistir del contrato y devoluciones", f"""
<p class="lg-resumen">Tienes <b>14 días</b> desde que recibes el pedido para desistir sin dar explicaciones. Escribe tu nombre, el número de pedido y tu correo y pulsa «Confirmar desistimiento»: al momento te mandamos un acuse de recibo con lo que nos has comunicado, la fecha y la hora; después comprobamos el pedido y te decimos cómo devolverlo. También puedes escribirnos a {mail}. Los productos precintados que se hayan abierto no se pueden devolver por motivos de salud e higiene, salvo que estén defectuosos.</p>
<form class="lg-form" id="fDesist" novalidate>
  <p class="lg-a">A la atención de {_ident(c, False)}, {dire}, {mail}:</p>
  <p>Por la presente comunico que desisto del contrato de compra de este pedido:</p>
  <div class="lg-dos"><label>Nombre y apellidos<input name="nombre" required autocomplete="name" maxlength="120"></label><label>Número de pedido<input name="pedido" required maxlength="30" placeholder="{e(c["prefijo"])}-1234"></label></div>
  <p class="lg-pista">El número está en el correo de confirmación que te enviamos al comprar{' y, si compraste con tu cuenta, en «Mi cuenta › Mis pedidos»' if c.get("cuentas") else ''}. ¿No lo encuentras? Escríbenos a {mail} y lo buscamos nosotros.</p>
  <label>Correo para el acuse de recibo (mejor el mismo de la compra)<input name="correo" type="email" required autocomplete="email" maxlength="160"></label>
  <label>Si solo devuelves una parte, dinos qué productos (opcional)<textarea name="productos" rows="2" maxlength="1000"></textarea></label>
  <input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
  <p class="lg-nota">Usamos estos datos solo para gestionar tu devolución (más información en la <a href="privacidad.html">política de privacidad</a>).</p>
  <p class="lg-err" id="desErr" role="alert" hidden></p>
  <button class="lg-btn">Confirmar desistimiento</button>
  <p class="lg-ok" id="desOk" role="status" hidden></p>
</form>""", "desistimiento.html")
    return p
