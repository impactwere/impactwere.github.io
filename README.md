# Web de presentación del grupo

Web estática en varias páginas (sin compilación) para presentar lo que hace ImpactWere: asistentes de WhatsApp, páginas web, tiendas online, apps y paneles, y el mantenimiento mensual. Se publica en GitHub Pages con `git push`.

## Páginas
`index.html` (portada con el móvil 3D) · `servicios.html` · `plantillas.html` (una barra para elegir el negocio: escena, vídeo y guía) · `seguridad.html` · `mantenimiento.html` · `contratar.html` (cómo se contrata y se paga, sin precios) · `nosotros.html` (quiénes somos y el formulario de contacto) · `contacto.html` (solo redirige a `nosotros.html#contacto`) · `404.html` (página no encontrada, con el robot).
Los enlaces antiguos de la web de una sola página (`/#taller`, `/#contacto`…) llevan solos a la página nueva.

## Cómo se edita
- **Cabecera, menú y pie son comunes:** se editan en `partes/` (`cabeza.html`, `cabecera.html`, `pie.html`) y luego `python construir.py` los copia en todas las páginas. No editarlos dentro de cada página: se pisan al construir. Una página nueva: añadirla a `PAGINAS` en `construir.py` y copiar el esqueleto de otra.
- **Menú:** las ocho páginas van siempre a la vista, sin desplegable. En escritorio, en la barra de arriba (con iconos desde 1600 px y solo texto por debajo; desde 1023 px el botón pasa a «Contacto»). En el móvil es una barra inferior que se desliza con el dedo: la página actual queda centrada, «Contacto» va fijo a la derecha y la primera vez se asoma sola para que se vea que sigue. Para añadir una página: enlace en `partes/cabecera.html` y en `partes/pie.html`, su nombre en `PAGINAS` de `construir.py` y `python construir.py`.
- **Móvil (hasta 720 px):** la barra de arriba lleva llamada y WhatsApp y se aparta al bajar (con `top`, no con `transform`: un transform arrastraría la barra inferior, que es hija de la cabecera). La calle usa los 16 m del centro de cada render (`-m.webp`). Los modelos 3D se dibujan con menos píxeles y, si el dispositivo va justo (más de ~26 ms por fotograma), bajan solos la resolución.
- **Estilos:** `css/sitio.css` (lo de siempre), `css/barrio.css` (la calle, en todas), `css/paginas.css` (las interiores), y una hoja para la portada, Plantillas y el aviso legal.
- **Código:** `js/comun.js` (datos de las plantillas, `CONFIG` con el teléfono 699 41 63 66 y el WhatsApp, menú), `js/barrio.js` (la calle, el viaje y el anochecer) y uno por página: `calle.js`, `movil.js` + `movil3d.js` (portada), `plantillas.js` + `panel.js`, `solicitud.js` (contacto), `extras.js` (mantenimiento).
- **Iconos:** se enlazan como `/iconos/…` (desde la raíz), así que hay que verla con un servidor (`python -m http.server`) y no con doble clic.

## Partes especiales
- **Móvil 3D (portada):** el modelo es `3d/movil.glb`, hecho en Blender con `3d/movil.py` (`blender -b --python 3d/movil.py -- "<carpeta de la web>"`; también deja `3d/previa.png`). La web lo carga con three.js desde jsDelivr y pone la conversación de WhatsApp (HTML) encima de la pantalla. Se gira arrastrando; doble clic da una vuelta. Sin WebGL o sin conexión al CDN se queda el móvil de CSS.
  La conversación de la pantalla es HTML puesto encima del modelo y no tiene profundidad: `js/movil3d.js` la apaga cuando el móvil está de espaldas (si no, se vería del revés a través de él). La trasera (vidrio mate, logo redondo, cámaras) está en `3d/movil.py`.
- **Objetos 3D animados** (hoy solo se usa el robot de la tarjeta del final; los demás siguen hechos, sin cargarse en ninguna página): `3d/objetos.py` hace `servicios.glb`, `portatil.glb`, `escudo.glb`, `engranajes.glb` y `contratar.glb` (uno solo con `OBJETOS=contratar`) con su animación (`blender -b --python 3d/objetos.py -- "<carpeta de la web>"`; con `OBJETOS=portatil` rehace solo ese). En la página van como `<div class="obj3d" data-3d="3d/X.glb">` y los mueve `js/objeto3d.js` (opciones en su cabecera: `data-una-vez`, `data-pantalla`, `data-zoom`…).
- **Robot en imágenes:** `3d/renders.py` hace el robot (`robot.glb`, la mascota del logo) y sus fotos con fondo transparente: saludando (`robot.webp`) y su cara para el chat (`robot-cara.webp`). `PIEZAS=robot,mascota` elige qué rehacer; los PNG se pasan a WebP con ffmpeg (robot: 720; robot-cara: `scale=720:720,crop=330:330:150:85,scale=160:160`).
- **Modelos con los que se puede jugar (`js/objeto3d.js`, opciones en su cabecera):** el robot sigue al cursor con la cabeza y saluda al tocarlo (`data-mira`, `data-clic="saludo"`; también en la banda de cierre y asomado sobre el chat de contacto, donde salta con cada respuesta); en servicios las piezas del modelo se señalan y llevan a su tarjeta (`data-partes`, y `data-parte` en el HTML para el camino inverso); el portátil de trabajos va pasando los proyectos y se eligen con los botones de debajo (`data-pantallas`); el escudo toma el color de la capa y pasa a la siguiente al tocarlo. Cada modelo se carga al acercarse a la pantalla.
- **Diseño:** toda la web es una calle; cada página, un edificio. Las reglas, los renders y el viaje entre páginas están en `DESIGN.md`.
- **La llegada a cada página:** en el HTML, `<!-- calle:<sitio> --><!-- /calle -->` dentro de `<section class="b-hero">`; `construir.py` pone el render de día y de noche, el cielo y el reloj.
- **El pie:** la petición de demo, el robot en 3D y la calle de noche como menú (`partes/pie.html`). En Nosotros, el aviso legal y la 404 no se repite la petición.
- **Las escenas se encienden al llegar** (`.c-luz`, `js/barrio.js`). No hay más apariciones. Con «reducir movimiento», todo sale encendido.
- **Seguridad:** la cámara acorazada cierra un cerrojo con cada apartado que se lee (`data-sigue` en `js/barrio.js`).
- **Conversaciones del móvil:** en `DEMOS` (`js/movil.js`), una por plantilla, resumidas de los bots de demostración. Si cambia un bot, actualizar su conversación.
- **Plantillas (`plantillas.html`, `js/plantillas.js`, `css/plantillas.css`):** diecisiete locales en fila (los escribe `construir.py`, `calle:fila`). El del centro es el elegido y cambian con él el escaparate (`previa/<vídeo>.webp`, el paseo `previa/<vídeo>.mp4` y el móvil `previa/<vídeo>-m.webp`; las tiendas, `previa/tienda-<x>…`), la ficha, el vídeo (una cita en los oficios y una compra en las tiendas) y los avisos del panel de la guía. Enlaces directos: `plantillas.html#taller`, `#tienda-moda`, `#tiendas`. Vídeos en `video/<nombre>.mp4` con portada `video/<nombre>.jpg`. Las miniaturas de la barra del vídeo:
  `ffmpeg -i video/X.mp4 -vf "fps=1/3,scale=192:108,tile=10xN" -frames:v 1 -q:v 5 video/miniaturas/X.jpg` (N = filas: fotogramas / 10, redondeando hacia arriba).
- **Vídeos de las plantillas:** unos 40 segundos, en 1080p. Se graban con `node previa-video.mjs <base de las webs por oficio> <oficio…>` (la web, una cita con el asistente de verdad y la cita en el panel); Las tiendas (`tienda-moda`…) cuentan una compra y se graban con el servidor de esta misma carpeta como base. `--seco` ensaya la conversación sin grabar. El reloj de la página va parado y se fotografía fotograma a fotograma, así que sale fluido aunque el equipo vaya cargado (unos minutos por vídeo). Saca también la portada (`video/X.jpg`) y las miniaturas.
- **Vídeos de Seguridad y de Calidad** (`#video` en cada página, `js/presenta.js`, `.b-video` en `css/paginas.css`): 50 segundos, con música y sin voz. `video/seguridad.mp4` (1080p), `-720.mp4` (tableta) y `-m.mp4` (móvil de pie), con sus portadas `.webp`; igual los de `calidad`. Se hacen en `Marca/videos/seguridad-y-calidad/` de la carpeta de trabajo y se traen con su `herramientas/para-web.sh`.
- **Capturas de las webs de ejemplo:** `node previa-capturas.mjs <base de las webs por oficio> <base de esta web> [--video | --movil | --pantallas] [oficio…]` saca `previa/<nombre>.webp`, `-m.webp` y el paseo `.mp4`; con `--pantallas`, las tres del teléfono (`-m1`, `-m2` y `-m3.webp`). Hay que repetirlo cuando cambie una plantilla.
- **Solicitud de contacto.** Seis pasos para preparar un mensaje local. Antes del primer campo se muestra el aviso de privacidad. Solo se conserva en esta pestaña si se marca la opción de guardar. Para enviarlo, la persona elige su correo o WhatsApp y confirma allí. Abrir WhatsApp le pasa el texto del enlace a esa plataforma. También puede copiarlo o borrarlo.

## Pruebas (pasarlas antes de publicar)
No hay que instalar nada: usan el Chrome de agent-browser (`CHROME=C:/Users/lanza/.agent-browser/browsers/chrome-…/chrome.exe`) y el puppeteer de hyperframes.
1. `python pruebas/servidor.py . 8793` — servidor local que se porta como GitHub Pages (sirve `404.html`).
2. `node pruebas/revisar.mjs .` — revisión estática: enlaces y anclas, ids repetidos, imágenes, títulos, campos sin etiqueta, frases que no deben salir (WAF, doble factor, PayPal…), JSON-LD, sintaxis de los scripts, sitemap.
3. `node pruebas/barrido.mjs http://127.0.0.1:8793` — todas las páginas a 360, 390, 768, 1366 y 1920: desbordes, imágenes rotas, letra pequeña, contraste y botones pequeños para el dedo (`--fotos carpeta --enteras` guarda capturas).
4. `node pruebas/recorridos.mjs http://127.0.0.1:8793` — visitantes simulados (móvil, portátil, quien prefiere ver los vídeos, un hostelero que mira los servicios, abre los ejemplos y pregunta al asistente, solo teclado, quien se equivoca, sin JavaScript, sin 3D, movimiento reducido, pantallas difíciles, enlaces viejos, quien toca todo). `--solo marta,jorge` pasa algunos; `--json archivo` guarda la tanda.
5. `node pruebas/foco.mjs http://127.0.0.1:8793` — recorre cada página con Tab: foco visible, nada tapado ni invisible y todo con nombre.
6. `node pruebas/velocidad.mjs http://127.0.0.1:8793 [--freno 4] [--movil]` — velocidad con el procesador frenado: peso, peticiones, cuándo pinta, bloqueos y fotogramas parada y desplazando. Por debajo de 30 fotogramas en una página, mirar qué se anima.
Las pruebas usan datos ficticios y comprueban que el mensaje se prepara sin enviarse. No se pulsa enviar en aplicaciones externas.
Lo que se aprende se apunta en `Programas/PROGRAMA_memoria-bots/webs/` (ver su `LEEME.md`) para la siguiente web.

## Velocidad (no estropearla)
- **Lo que se mueve solo** se anima con `transform` y `opacity` (CSS o Web Animations); nada de cambiar `left`, `width`, sombras o colores en cada fotograma.
- **Los modelos 3D** los carga `js/tarde.js` después del primer pintado (`data-modulos="movil3d,objeto3d"`); sin 3D se queda la imagen de reserva.
- **Modo ahorro:** `ritmo` (en `js/comun.js`) mide los fotogramas y, si el equipo no puede, pone `ahorro` o `ahorro-2` en `<html>`: sin desenfoques, sin capas decorativas y con el 3D a menos resolución. Lo que se añada de adorno debe apagarse con `.ahorro`.
- **Fuera de pantalla** las secciones llevan `.no-se-ve` y sus animaciones se paran.
- **Comentarios en JavaScript:** en su propia línea. Un `//` a mitad de línea se come el código de detrás (el revisor lo detecta).

## Servicios: tipos de web y módulos
`servicios.html#modulos` es el catálogo de piezas (estilos en `css/webs.css`). Las webs y tiendas de ejemplo están en Plantillas. No hay página de trabajos: `index.html#trabajos` lleva a `plantillas.html`.

**Muelle de contacto (todas las páginas, abajo a la derecha, en fila):** nunca pisa el texto: en portátiles cabe en el margen y, por debajo de 1360 px, se aparta al bajar y vuelve al subir. WhatsApp (abre un diálogo con el mensaje y de ahí va al número de la empresa) y el asistente de la web. Marcado en `partes/pie.html`, estilos en `css/muelle.css` y código en `js/asistente.js`. El asistente es de reglas (sin servidor ni IA externa) y solo dice lo que ya pone la web: si preguntan el precio, que es negociable y que hay demo gratuita sin compromiso; lo que no sabe lo pasa a WhatsApp con la pregunta escrita. Para añadir una respuesta, una línea nueva en `SABE`.
En los titulares, `<span class="trazo">` subraya a rotulador con el color de la sección (`--k`).

## Lo que hace `construir.py` además de estampar las partes
Escribe `sitemap.xml` (con la fecha del último cambio de cada página) y `robots.txt`.
- **Sin JavaScript** queda disponible el contacto por correo. El formulario permanece oculto para evitar que una solicitud se envíe al destino incorrecto. Se conservan las imágenes de reserva para los modelos 3D.
- **Dudas frecuentes** en `contratar.html#dudas`: las respuestas salen solo de lo que la web ya dice; si se cambia una, cambiar también su copia en el JSON-LD de esa página.
- **Clases del formulario:** la confirmación es `.recibido` (no reutilizar nombres cortos como `.hecho`, que ya usa el reproductor de vídeo).

## Contenido
- **Lo que esta web no dice, a propósito:** no hay precios, ni clientes con nombre, ni testimonios, ni cifras inventadas. El pie aclara que las conversaciones usan datos de demostración. Antes de añadir un cliente o una opinión, que sea real y con su permiso.
- *Ejemplos* (`plantillas.html`): no se nombran clientes ni se dice dónde hemos trabajado. Solo se enseñan las tiendas y webs de ejemplo, con datos inventados. Las capturas de `ejemplos/` son de 960×504 (las que se ven en la pantalla del portátil 3D).
- *Seguridad* y *mantenimiento* salen de `Información_general/Seguridad/Seguridad y protección de datos.pdf` y de la cláusula 4 del contrato modelo. No poner lo que aún no está hecho (cortafuegos WAF, verificación en dos pasos, «entrar con Google»), ni precios: la cuota se fija en cada propuesta.
- **Accesibilidad y movimiento:** con «reducir movimiento» la web se ve quieta (el móvil 3D no se balancea). Las animaciones solo corren cuando están a la vista.
- **Tipografías:** Bricolage Grotesque (titulares) y Atkinson Hyperlegible (texto), desde Google Fonts.
- **Marca (`marca/`):** `logo-circular.jpg` y `logo-horizontal.jpg` son los originales; `icono-32/180/512.png` están recortados del logo circular: `ffmpeg -i marca/logo-circular.jpg -vf "crop=880:530:200:160,pad=880:880:0:175:black,scale=N:N" marca/icono-N.png`.
