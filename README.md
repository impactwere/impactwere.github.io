# Web de presentación del grupo

Web estática en varias páginas (sin compilación) para presentar lo que hace ImpactWere: asistentes de WhatsApp, páginas web, tiendas online, apps y paneles, y el mantenimiento mensual. Se publica en GitHub Pages con `git push`.

## Páginas
`index.html` (portada con el móvil 3D) · `servicios.html` · `plantillas.html` (visor de vídeos y panel) · `trabajos.html` · `seguridad.html` · `mantenimiento.html` · `nosotros.html` (quiénes somos y cómo trabajamos) · `contacto.html` · `404.html` (página no encontrada, con el robot).
Los enlaces antiguos de la web de una sola página (`/#taller`, `/#contacto`…) llevan solos a la página nueva.

## Cómo se edita
- **Cabecera, menú y pie son comunes:** se editan en `partes/` (`cabeza.html`, `cabecera.html`, `pie.html`) y luego `python construir.py` los copia en todas las páginas. No editarlos dentro de cada página: se pisan al construir. Una página nueva: añadirla a `PAGINAS` en `construir.py` y copiar el esqueleto de otra.
- **Estilos:** `css/sitio.css`, uno para todas.
- **Código:** `js/comun.js` (datos de las plantillas, `CONFIG` con el teléfono 659 36 72 17 y el WhatsApp, fondo, menú) y uno por página: `movil.js` + `movil3d.js` (portada), `plantillas.js` + `panel.js`, `solicitud.js` (contacto), `extras.js` (seguridad y mantenimiento).
- **Iconos:** se enlazan como `/iconos/…` (desde la raíz), así que hay que verla con un servidor (`python -m http.server`) y no con doble clic.

## Partes especiales
- **Móvil 3D (portada):** el modelo es `3d/movil.glb`, hecho en Blender con `3d/movil.py` (`blender -b --python 3d/movil.py -- "<carpeta de la web>"`; también deja `3d/previa.png`). La web lo carga con three.js desde jsDelivr y pone la conversación de WhatsApp (HTML) encima de la pantalla. Se gira arrastrando; doble clic da una vuelta. Sin WebGL o sin conexión al CDN se queda el móvil de CSS.
- **Objetos 3D animados** (servicios, trabajos, seguridad, mantenimiento): `3d/objetos.py` hace `servicios.glb`, `portatil.glb`, `escudo.glb` y `engranajes.glb` con su animación (`blender -b --python 3d/objetos.py -- "<carpeta de la web>"`; con `OBJETOS=portatil` rehace solo ese). En la página van como `<div class="obj3d" data-3d="3d/X.glb">` y los mueve `js/objeto3d.js` (opciones en su cabecera: `data-una-vez`, `data-pantalla`, `data-zoom`…).
- **Renders de Blender (`render/`):** `3d/renders.py` hace el robot (`robot.glb`, la mascota del logo) y el bocadillo con el avión (`mensaje.glb`), y además saca **fotos** con fondo transparente: los iconos 3D (`ico-*.webp`: los de los servicios y una segunda tanda con vídeo, tarjeta, candado, documento, copias y calendario; este último está hecho pero aún sin usar), el robot saludando (`robot.webp`), su cara para el chat (`robot-cara.webp`), el robot de frente que asoma sobre el monitor (`robot-asoma.webp`) y el fondo de las portadas (`fondo.webp`). Se lanza igual que `objetos.py`; con `PIEZAS=robot,mensaje,iconos,iconos2,mascota,fondo` se elige qué rehacer. Blender deja PNG en `render/`; se pasan a WebP y se borran los PNG:
  `ffmpeg -i render/ico-X.png -vf scale=288:288:flags=lanczos -c:v libwebp -quality 86 render/ico-X.webp` (robot: 720; robot-asoma: 300; robot-cara: `scale=720:720,crop=330:330:150:85,scale=160:160`).
- **Portada de cada página (`hero-p`):** texto a la izquierda y objeto 3D a la derecha; `--k` es el color de la página y `--giro` tiñe el fondo renderizado. En pantallas de 1600 px o más todo crece (bloque «pantallas grandes» al final de `css/sitio.css`).
- **Banda de cierre:** «¿Lo vemos con tu negocio?» con el robot y los botones de solicitar, llamar y WhatsApp; está en `partes/pie.html`, sale en todas las páginas menos en contacto.
- **Aparición al hacer scroll:** `js/comun.js` pone `.rev` a las tarjetas y la quita cuando entran en pantalla. Para que un bloque nuevo aparezca así, añadir su selector a `SEL`. Con «reducir movimiento» no se aplica.
- **Seguridad:** las seis capas del escudo se encienden solas y al tocarlas se explican; los puntos rojos que rebotan son decorativos (no son ataques reales ni cifras).
- **Conversaciones del móvil:** en `DEMOS` (`js/movil.js`), una por plantilla, resumidas de los bots de demostración. Si cambia un bot, actualizar su conversación.
- **Visor de plantillas:** luz ambiente, reflejo, haz de proyector, salto de imagen al cambiar, velocidad, hojear el vídeo sin empezar y tira que se anima al pasar por encima. Vídeos en `video/<nombre>.mp4` con portada `video/<nombre>.jpg`. La vista previa de la barra sale de `video/miniaturas/<nombre>.jpg` (un fotograma cada 3 s, 192×108, 10 por fila). Para rehacerla con un vídeo nuevo:
  `ffmpeg -i video/X.mp4 -vf "fps=1/3,scale=192:108,tile=10xN" -frames:v 1 -q:v 5 video/miniaturas/X.jpg` (N = filas: fotogramas / 10, redondeando hacia arriba).
- **Solicitud (contacto):** conversación paso a paso; el tipo de negocio se escribe libre (con sugerencias). Llega a impactwere@gmail.com por FormSubmit; si falla, ofrece enviarlo por WhatsApp, por correo o copiarlo. Arriba están los botones de llamar y de WhatsApp directos.

## Contenido
- **Lo que esta web no dice, a propósito:** no hay precios, ni clientes con nombre, ni testimonios, ni cifras inventadas. El pie aclara que las conversaciones usan datos de demostración. Antes de añadir un cliente o una opinión, que sea real y con su permiso.
- *Trabajos*: los clientes van **sin nombre** (gimnasio de Cabanillas, tienda de suplementación de Guadalajara) hasta que den permiso por escrito. Las capturas de `trabajos/` son de las tiendas de ejemplo (captura de 1440×900 recortada a 1440×756).
- *Seguridad* y *mantenimiento* salen de `General/Seguridad/Seguridad y protección de datos.pdf` y de la cláusula 4 del contrato modelo. No poner lo que aún no está hecho (cortafuegos WAF, verificación en dos pasos, «entrar con Google»), ni precios: la cuota se fija en cada propuesta.
- **Accesibilidad y movimiento:** con «reducir movimiento» la web se ve quieta (el móvil 3D no se balancea). Las animaciones solo corren cuando están a la vista.
- **Tipografías:** Bricolage Grotesque (titulares) y Atkinson Hyperlegible (texto), desde Google Fonts.
- **Marca (`marca/`):** `logo-circular.jpg` y `logo-horizontal.jpg` son los originales; `icono-32/180/512.png` están recortados del logo circular: `ffmpeg -i marca/logo-circular.jpg -vf "crop=880:530:200:160,pad=880:880:0:175:black,scale=N:N" marca/icono-N.png`.
