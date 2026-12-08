# Web de presentación del grupo

Web estática en varias páginas (sin compilación) para presentar lo que hace ImpactWere: asistentes de WhatsApp, páginas web, tiendas online, apps y paneles, y el mantenimiento mensual. Se publica en GitHub Pages con `git push`.

## Páginas
`index.html` (portada con el móvil 3D) · `servicios.html` · `plantillas.html` (visor de vídeos y panel) · `trabajos.html` · `seguridad.html` · `mantenimiento.html` · `contratar.html` (cómo se contrata y se paga, sin precios) · `nosotros.html` (quiénes somos y cómo trabajamos) · `contacto.html` · `404.html` (página no encontrada, con el robot).
Los enlaces antiguos de la web de una sola página (`/#taller`, `/#contacto`…) llevan solos a la página nueva.

## Cómo se edita
- **Cabecera, menú y pie son comunes:** se editan en `partes/` (`cabeza.html`, `cabecera.html`, `pie.html`) y luego `python construir.py` los copia en todas las páginas. No editarlos dentro de cada página: se pisan al construir. Una página nueva: añadirla a `PAGINAS` en `construir.py` y copiar el esqueleto de otra.
- **Menú:** las ocho páginas van siempre a la vista, sin desplegable. En escritorio, en la barra de arriba (con iconos desde 1600 px y solo texto por debajo; desde 1023 px el botón pasa a «Contacto»). En el móvil es una barra inferior que se desliza con el dedo: la página actual queda centrada, «Contacto» va fijo a la derecha y la primera vez se asoma sola para que se vea que sigue. Para añadir una página: enlace en `partes/cabecera.html` y en `partes/pie.html`, su nombre en `PAGINAS` de `construir.py` y `python construir.py`.
- **Móvil (hasta 720 px; el orden de las portadas, hasta 980):** en las portadas interiores va primero el antetítulo, el titular y la entradilla, luego el dibujo y luego lo demás (`.hero-p-txt` pasa a `display:contents`). La barra de arriba lleva llamada y WhatsApp y se aparta al bajar (con `top`, no con `transform`: un transform arrastraría la barra inferior, que es hija de la cabecera). Los modelos 3D y el fondo se dibujan con menos píxeles, y si el dispositivo va justo (más de ~26 ms por fotograma) bajan solos la resolución. Sin cursor, los iconos grandes de la portada giran con el scroll.
- **Estilos:** `css/sitio.css`, uno para todas.
- **Código:** `js/comun.js` (datos de las plantillas, `CONFIG` con el teléfono 699 41 63 66 y el WhatsApp, fondo, menú) y uno por página: `movil.js` + `movil3d.js` (portada), `plantillas.js` + `panel.js`, `solicitud.js` (contacto), `extras.js` (seguridad y mantenimiento).
- **Iconos:** se enlazan como `/iconos/…` (desde la raíz), así que hay que verla con un servidor (`python -m http.server`) y no con doble clic.

## Partes especiales
- **Móvil 3D (portada):** el modelo es `3d/movil.glb`, hecho en Blender con `3d/movil.py` (`blender -b --python 3d/movil.py -- "<carpeta de la web>"`; también deja `3d/previa.png`). La web lo carga con three.js desde jsDelivr y pone la conversación de WhatsApp (HTML) encima de la pantalla. Se gira arrastrando; doble clic da una vuelta. Sin WebGL o sin conexión al CDN se queda el móvil de CSS.
  La conversación de la pantalla es HTML puesto encima del modelo y no tiene profundidad: `js/movil3d.js` la apaga cuando el móvil está de espaldas (si no, se vería del revés a través de él). La trasera (vidrio mate, logo redondo, cámaras) está en `3d/movil.py`.
- **Objetos 3D animados** (servicios, trabajos, seguridad, mantenimiento, contratar): `3d/objetos.py` hace `servicios.glb`, `portatil.glb`, `escudo.glb`, `engranajes.glb` y `contratar.glb` (uno solo con `OBJETOS=contratar`) con su animación (`blender -b --python 3d/objetos.py -- "<carpeta de la web>"`; con `OBJETOS=portatil` rehace solo ese). En la página van como `<div class="obj3d" data-3d="3d/X.glb">` y los mueve `js/objeto3d.js` (opciones en su cabecera: `data-una-vez`, `data-pantalla`, `data-zoom`…).
- **Renders de Blender (`render/`):** `3d/renders.py` hace el robot (`robot.glb`, la mascota del logo) y el bocadillo con el avión (`mensaje.glb`), y además saca **fotos** con fondo transparente: los iconos 3D (`ico-*.webp`: los de los servicios y una segunda tanda con vídeo, tarjeta, candado, documento, copias y calendario; este último está hecho pero aún sin usar), el robot saludando (`robot.webp`), su cara para el chat (`robot-cara.webp`), el robot de frente que asoma sobre el monitor (`robot-asoma.webp`) y el fondo de las portadas (`fondo.webp`). Se lanza igual que `objetos.py`; con `PIEZAS=robot,mensaje,iconos,iconos2,mascota,fondo,capas` se elige qué rehacer. Blender deja PNG en `render/`; se pasan a WebP y se borran los PNG:
  `ffmpeg -i render/ico-X.png -vf scale=288:288:flags=lanczos -c:v libwebp -quality 86 render/ico-X.webp` (robot: 720; robot-asoma: 300; robot-cara: `scale=720:720,crop=330:330:150:85,scale=160:160`).
- **Telón de fondo (toda la web):** tres fotos transparentes de Blender (`render/capa-lejos.webp`, `capa-media.webp`, `capa-cerca.webp`) que `js/comun.js` mueve a distinta velocidad con el ratón y el scroll (`.telon` en `css/sitio.css`); cada página lo voltea o lo tiñe para que no sea igual. Se rehacen con `PIEZAS=capas` en `3d/renders.py` y después se desenfocan según la distancia:
  `ffmpeg -i capa-lejos.png -vf "scale=1280:720,format=rgba,premultiply=inplace=1,gblur=sigma=7,unpremultiply=inplace=1" -c:v libwebp -quality 72 render/capa-lejos.webp` (media: `scale=1600:900`, `sigma=1.1`, calidad 80; cerca: `scale=960:540`, `sigma=13`, calidad 70).
  Por delante flotan piezas sueltas (`render/piezas.webp`, tira de 8 fotos de 200 px) que `js/comun.js` dibuja en el lienzo `#fondo`: suben, giran y esquivan el cursor. Se rehacen con `SUELTAS=1 PIEZAS=capas` y `ffmpeg -i render/pieza-%d.png -vf "tile=8x1" -frames:v 1 -c:v libwebp -quality 84 render/piezas.webp`.
  Las secciones que no son portada llevan además un suelo en perspectiva y una luz del color de la sección (`--k`).
- **Modelos con los que se puede jugar (`js/objeto3d.js`, opciones en su cabecera):** el robot sigue al cursor con la cabeza y saluda al tocarlo (`data-mira`, `data-clic="saludo"`; también en la banda de cierre y asomado sobre el chat de contacto, donde salta con cada respuesta); en servicios las piezas del modelo se señalan y llevan a su tarjeta (`data-partes`, y `data-parte` en el HTML para el camino inverso); el portátil de trabajos va pasando los proyectos y se eligen con los botones de debajo (`data-pantallas`); los engranajes corren con el scroll y al tocarlos lanzan la comprobación del monitor (`data-ritmo-scroll`); el escudo toma el color de la capa y pasa a la siguiente al tocarlo. Cada modelo se carga al acercarse a la pantalla.
- **Tarjetas que se inclinan e iconos que giran:** `js/comun.js` inclina las tarjetas hacia el cursor (`.inclina`); los cuatro iconos grandes de la portada son tiras de 13 fotos (`render/giro-*.webp`) que giran con el ratón. Para rehacerlas: `GIROS=whatsapp,web,tienda,app PIEZAS=iconos` en `3d/renders.py` y luego `ffmpeg -i render/giro-X-%02d.png -vf "tile=13x1" -frames:v 1 -c:v libwebp -quality 82 render/giro-X.webp`.
- **Portada de cada página (`hero-p`):** texto a la izquierda y objeto 3D a la derecha; `--k` es el color de la página y `--giro` tiñe el fondo renderizado. En pantallas de 1600 px o más todo crece (bloque «pantallas grandes» al final de `css/sitio.css`).
- **Banda de cierre:** «¿Lo vemos con tu negocio?» con el robot y los botones de solicitar, llamar y WhatsApp; está en `partes/pie.html`, sale en todas las páginas menos en contacto.
- **Aparición al hacer scroll:** `js/comun.js` pone `.rev` a las tarjetas y la quita cuando entran en pantalla. Para que un bloque nuevo aparezca así, añadir su selector a `SEL`. Con «reducir movimiento» no se aplica.
- **Seguridad:** las seis capas del escudo se encienden solas y al tocarlas se explican; los puntos rojos que rebotan son decorativos (no son ataques reales ni cifras).
- **Conversaciones del móvil:** en `DEMOS` (`js/movil.js`), una por plantilla, resumidas de los bots de demostración. Si cambia un bot, actualizar su conversación.
- **Visor de plantillas:** luz ambiente, reflejo, haz de proyector, salto de imagen al cambiar, velocidad, hojear el vídeo sin empezar y tira que se anima al pasar por encima. Vídeos en `video/<nombre>.mp4` con portada `video/<nombre>.jpg`. La vista previa de la barra sale de `video/miniaturas/<nombre>.jpg` (un fotograma cada 3 s, 192×108, 10 por fila). Para rehacerla con un vídeo nuevo:
  `ffmpeg -i video/X.mp4 -vf "fps=1/3,scale=192:108,tile=10xN" -frames:v 1 -q:v 5 video/miniaturas/X.jpg` (N = filas: fotogramas / 10, redondeando hacia arriba).
- **Solicitud (contacto):** conversación paso a paso; el tipo de negocio se escribe libre (con sugerencias). Llega a impactwere@gmail.com por FormSubmit; si falla, ofrece enviarlo por WhatsApp, por correo o copiarlo. Arriba están los botones de llamar y de WhatsApp directos.

## Pruebas (pasarlas antes de publicar)
No hay que instalar nada: usan el Chrome de agent-browser (`CHROME=C:/Users/lanza/.agent-browser/browsers/chrome-…/chrome.exe`) y el puppeteer de hyperframes.
1. `python pruebas/servidor.py . 8793` — servidor local que se porta como GitHub Pages (sirve `404.html`).
2. `node pruebas/revisar.mjs .` — revisión estática: enlaces y anclas, ids repetidos, imágenes, títulos, campos sin etiqueta, frases que no deben salir (WAF, doble factor, PayPal…), JSON-LD, sintaxis de los scripts, sitemap.
3. `node pruebas/barrido.mjs http://127.0.0.1:8793` — todas las páginas a 360, 390, 768, 1366 y 1920: desbordes, imágenes rotas, letra pequeña, contraste y botones pequeños para el dedo (`--fotos carpeta --enteras` guarda capturas).
4. `node pruebas/recorridos.mjs http://127.0.0.1:8793` — once visitantes simulados (móvil, portátil, un hostelero que usa las maquetas de Servicios, solo teclado, quien se equivoca, sin JavaScript, sin 3D, movimiento reducido, pantallas difíciles, enlaces viejos, quien toca todo). `--solo marta,jorge` pasa algunos; `--json archivo` guarda la tanda.
5. `node pruebas/foco.mjs http://127.0.0.1:8793` — recorre cada página con Tab: foco visible, nada tapado ni invisible y todo con nombre.
6. `node pruebas/velocidad.mjs http://127.0.0.1:8793 [--freno 4] [--movil]` — velocidad con el procesador frenado: peso, peticiones, cuándo pinta, bloqueos y fotogramas parada y desplazando. Por debajo de 30 fotogramas en una página, mirar qué se anima.
Las pruebas cortan todo lo que sale a internet y contestan ellas a FormSubmit: **no envían nada de verdad**. No enviar el formulario desde otro navegador automatizado.
Lo que se aprende se apunta en `Programas/PROGRAMA_memoria-bots/webs/` (ver su `LEEME.md`) para la siguiente web.

## Velocidad (no estropearla)
- **Lo que se mueve solo** se anima con `transform` y `opacity` (CSS o Web Animations); nada de cambiar `left`, `width`, sombras o colores en cada fotograma.
- **Los modelos 3D** los carga `js/tarde.js` después del primer pintado (`data-modulos="movil3d,objeto3d"`); sin 3D se queda la imagen de reserva.
- **Modo ahorro:** `ritmo` (en `js/comun.js`) mide los fotogramas y, si el equipo no puede, pone `ahorro` o `ahorro-2` en `<html>`: sin desenfoques, sin capas decorativas y con el 3D a menos resolución. Lo que se añada de adorno debe apagarse con `.ahorro`.
- **Fuera de pantalla** las secciones llevan `.no-se-ve` y sus animaciones se paran.
- **Comentarios en JavaScript:** en su propia línea. Un `//` a mitad de línea se come el código de detrás (el revisor lo detecta).

## Servicios: tipos de web y módulos
`servicios.html#webs` enseña cinco tipos de web con una maqueta que funciona (carta, citas, tienda, zona de clientes, tarifas) y `#modulos` el catálogo de piezas. Estilos en `css/webs.css` y código en `js/webs.js` (solo los carga esa página). Enlace directo a un tipo: `servicios.html#web-tienda` (`carta`, `citas`, `tienda`, `cuenta`, `tarifas`). Los datos de las maquetas son inventados; solo se anuncia lo que de verdad hacemos.
En los titulares, `<span class="trazo">` subraya a rotulador con el color de la sección (`--k`).

## Lo que hace `construir.py` además de estampar las partes
Escribe `sitemap.xml` (con la fecha del último cambio de cada página) y `robots.txt`.
- **Sin JavaScript** el formulario de contacto se envía igual (va directo a FormSubmit y vuelve a `contacto.html#enviado`), y cada modelo 3D tiene dentro su imagen de reserva (`render/modelo-*.webp`), que también se ve si three.js no carga. Se rehacen con `node 3d/reservas.mjs http://127.0.0.1:8793`.
- **Dudas frecuentes** en `contratar.html#dudas`: las respuestas salen solo de lo que la web ya dice; si se cambia una, cambiar también su copia en el JSON-LD de esa página.
- **Clases del formulario:** la confirmación es `.recibido` (no reutilizar nombres cortos como `.hecho`, que ya usa el reproductor de vídeo).

## Contenido
- **Lo que esta web no dice, a propósito:** no hay precios, ni clientes con nombre, ni testimonios, ni cifras inventadas. El pie aclara que las conversaciones usan datos de demostración. Antes de añadir un cliente o una opinión, que sea real y con su permiso.
- *Trabajos*: los clientes van **sin nombre** (gimnasio de Cabanillas, tienda de suplementación de Guadalajara) hasta que den permiso por escrito. Las capturas de `trabajos/` son de las tiendas de ejemplo (captura de 1440×900 recortada a 1440×756).
- *Seguridad* y *mantenimiento* salen de `Información_general/Seguridad/Seguridad y protección de datos.pdf` y de la cláusula 4 del contrato modelo. No poner lo que aún no está hecho (cortafuegos WAF, verificación en dos pasos, «entrar con Google»), ni precios: la cuota se fija en cada propuesta.
- **Accesibilidad y movimiento:** con «reducir movimiento» la web se ve quieta (el móvil 3D no se balancea). Las animaciones solo corren cuando están a la vista.
- **Tipografías:** Bricolage Grotesque (titulares) y Atkinson Hyperlegible (texto), desde Google Fonts.
- **Marca (`marca/`):** `logo-circular.jpg` y `logo-horizontal.jpg` son los originales; `icono-32/180/512.png` están recortados del logo circular: `ffmpeg -i marca/logo-circular.jpg -vf "crop=880:530:200:160,pad=880:880:0:175:black,scale=N:N" marca/icono-N.png`.
