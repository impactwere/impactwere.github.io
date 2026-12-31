# La web de ImpactWere · ImpactWere

<!-- Generado por _Montaje/claude_md.py de la carpeta de trabajo (repositorio impactwere/impactwere). No edites lo de arriba de
     «Notas propias»: cámbialo en ese script y vuelve a lanzarlo. Lo de «Notas propias» es tuyo y se conserva. -->

- **Repositorio:** https://github.com/impactwere/impactwere.github.io (público) · rama `master`
- **Su sitio en la carpeta de trabajo:** `Recursos_ImpactWere/WEB_impactwere.github.io` (la marca `WEB_` dice qué es: web publicada)
- **Qué es:** La web de ImpactWere
- **Publicado en:** https://impactwere.github.io/

Responde siempre en español.

## 1. Antes de empezar CUALQUIER tarea (obligatorio, en este orden)

1. `git status` → si hay archivos cambiados que no son de esta tarea, **para y pregunta** de quién son antes de tocar nada.
2. `git fetch` y `git status -sb` → si la primera línea dice `behind` (o `detrás`), un compañero ha subido cambios: `git pull --ff-only`.
   Si el pull no se puede hacer limpio (conflicto, o la rama se ha separado), **para y explica las dos versiones**; no lo resuelvas a ciegas.
3. Si dice `ahead` (o `adelante`), hay commits de una sesión anterior sin subir: dilo y súbelos (punto 2 de abajo) antes de empezar lo nuevo.
4. Es una web: lee `../../context/README.md` (lista de publicación, legal, seguridad, diseño sin ruido) y `../../Programas/PROGRAMA_memoria-bots/webs/REGLAS-WEB.md` antes de crear o cambiar nada. Si hay que rediseñarla o rehacerla de cero, primero el selector de estilos (`python ../../context/06_Diseño_y_contenido/selector-estilos/estilos.py --negocio "…" --sector …`) y que la persona elija.
5. **Skills que apoyan la tarea:** abre `../../Recursos_Claude/SKILLS-POR-TAREA.md` (apartado 1 y el 0) y carga con `Skill` las que encajen, solo esas. Para este repositorio, como mínimo: `diseno-web` (o el selector de estilos) para diseñar · `revision-web` (o `web-quality-audit` + `better-interface`), `accessibility` y `break-ui` para revisar · `copywriting` para textos · `seo` y `../../context/09_SEO/SEO.md` si es una web real · `owasp-cheatsheets` (filas «Web estática» y «Formularios»). Siempre: `superpowers:brainstorming` antes de algo nuevo · `superpowers:systematic-debugging` si algo falla · `/code-review` o `ponytail-review` antes de subir · `superpowers:verification-before-completion` antes de decir «hecho».

## 2. Al terminar cada cambio que funcione (obligatorio)

1. Pruebas: node pruebas/revisar.mjs, barrido.mjs y recorridos.mjs. **Si fallan, no se sube**: arregla o deshaz, y dilo.
   Y como es una web, también `node ../../context/04_Pruebas_y_simulaciones/revisar-todo.mjs .` (todo de una vez) o, por separado, `node ../../context/04_Pruebas_y_simulaciones/verificar-web.mjs .` sin ningún MAL (la lista de publicación entera), `node ../../context/04_Pruebas_y_simulaciones/csp-humo.mjs . --aviso` (la CSP no rompe nada y el aviso de demo se ve al cargar), si lleva asistente `node ../../context/04_Pruebas_y_simulaciones/sonda-asistente.mjs .`, `node ../../context/04_Pruebas_y_simulaciones/accesibilidad.mjs .` sin fallos graves y, si cambia el aspecto, `node ../../context/06_Diseño_y_contenido/ruido-visual.mjs index.html`.
2. `git add` solo de los archivos que has tocado (nunca `git add .` a ciegas), `git commit -m "qué cambia y por qué"` y **`git push`**.
3. `git status -sb` otra vez: no debe quedar `ahead` ni archivos sin guardar. Si el push se rechaza porque alguien subió antes: `git pull --rebase`, pruebas otra vez y `git push`.
4. Di qué has cambiado, qué has comprobado y qué no.

Nunca: `git push --force`, reescribir la historia de la rama principal, saltarse comprobaciones (`--no-verify`), ni subir `.env`, claves, `datos/` o copias.
Cambios grandes o arriesgados: rama (`git switch -c <nombre>`), `git push -u origin <nombre>` y *pull request* (`gh pr create`).

## 3. Reglas de este repositorio

- GitHub Pages: un push a `master` publica en https://impactwere.github.io/ .
- Repositorio público: nada de claves, precios internos ni datos de clientes que no estén ya publicados.
- No decir que trabajamos con empresas de un sector si no es verdad; lo que es demostración se dice que es demostración.
- Las pruebas de `pruebas/` nunca envían un formulario de verdad. Son las que se copian a cada web nueva.
- Datos reales de clientes: no se copian, no se pegan en herramientas externas y no se usan en pruebas ni simulaciones.
- Las claves viven en `.env` (local) y en el servicio donde se despliega; aquí solo sus nombres. Si ves una clave en algo que se va a subir, para y avisa.

## 4. Comandos

- `python construir.py` (monta las páginas desde `partes/`) · `node pruebas/revisar.mjs` · `node pruebas/barrido.mjs` · `node pruebas/recorridos.mjs`

## 5. El resto de ImpactWere

Las reglas del equipo, el mapa de carpetas y todos los repositorios están en el `CLAUDE.md` de la raíz de la carpeta de trabajo (`../../CLAUDE.md`).
Para ver de un vistazo si algún repositorio tiene cambios sin subir o sin traer: `../../COMPROBAR.cmd`.
Si este repositorio está clonado suelto (sin la carpeta de trabajo): `gh repo clone impactwere/impactwere` y sigue su `README.md`.

## Notas propias

(Apunta aquí lo que aprendas de este repositorio que no esté en el código: decisiones, cuentas, trampas.)

- **Intro de la portada** (logotipo en 3D, unos 5 s, una vez por visita): `js/intro-escena.js` es la escena (WebGL2 propio, en un worker), `js/intro.js` el
  logotipo vectorial, el vuelo a la cabecera y los planes B, y el primer guion de `index.html` decide si sale. `impactwere.com/?intro` la fuerza y
  `?sinintro` la quita. No sale en navegadores automatizados: las pruebas no la ven; para probarla, `?intro`.
- La portada se pinta **debajo** mientras la luz está quieta, antes de caer. Si se añade algo pesado a la portada, esa pausa se alarga: medir con
  `self.iwIntroRitmo` (milisegundos de cada fotograma) al terminar. Lo que no haga falta al principio, que espere al suceso `iw-intro-fin`.
- El MP4 de la intro sale de esta misma escena: `Recursos_ImpactWere/Marca/videos/intro-logotipo/`. Si cambia la escena, hay que volver a grabarlo.
- **No escribir a mano entre `<!-- comun:… -->`**: `construir.py` lo sustituye por `partes/`. Pasó con los enlaces del dossier y con la sección
  «Pruébalas tú» de Plantillas (dic. 2026). Ahora avisa con «SE PIERDE»; una línea para una sola página se pone en `partes/` con `data-solo="plantillas"`.
- **Plantillas** (22 dic. 2026): diecinueve locales en fila y el del centro manda en toda la página. Los datos de cada negocio salen de
  `PLANTILLAS` (js/comun.js); las tiendas, los avisos y la marca de cada ejemplo, de `js/plantillas.js`. Si se añade un oficio: su local en
  `3d/barrio.py`, su clave en `TIENDAS` y `NOMBRE` de `construir.py`, sus `previa/` (`previa-capturas.mjs`) y sus avisos en `AVISOS`.
  Al cambiar las fotos de una plantilla, sus créditos en `legal.html` tienen que ser los de su propia página legal (salen en las capturas).
  Inmobiliaria y asesoría (27 dic. 2026) están en `OFICIOS` y no en `ORDEN`: `ORDEN` son los trece locales de la calle de Inicio. En `3d/barrio.py` van en `SUELTAS`, no en `TIENDAS`: metidas
  ahí moverían los metros de toda la calle y las portadas de las demás páginas. Sus webs viven en `oficios-web`: publicar **antes** ese repositorio o sus enlaces dan 404.
- **Nosotros, contratar y contacto son una sola página** (lo pidió el CEO el 26 dic. 2026): quiénes somos, cómo se contrata, cómo se paga, preguntas, dossier y, **abajo del todo, `#contacto`**, que es adonde lleva
  «Pide una demo» desde toda la web. No hay «Contratar» en el menú y nada va detrás de `#contacto`. **Sin formulario ni borrador**. `js/contacto.js` solo pone en el mensaje el negocio o las piezas con que se llega. `contacto.html` y `contratar.html` redirigen, para no romper enlaces viejos; no añadir nada allí. Lo que se dice del equipo sale del dossier (`../Documentos/dossier.md`).
- **Al grano** (26 dic. 2026, lo pidió el CEO): un tema, una fila (`.p-fila`: nombre y dos o tres frases, menos de 45 palabras) en Seguridad, Calidad y Nosotros; el detalle, en los PDF. Cada cosa se cuenta en una sola
  página: todo lo de NightWere, solo en `nightwere.html`. En Plantillas manda la web de ejemplo, entera y a lo ancho. Lo vigila `recorridos.mjs --solo medidas`; las reglas, en `DESIGN.md` («Al grano»).
- **NightWere es un producto con página propia, entre Calidad y Nosotros** (26 dic. 2026, lo pidió el CEO): habla en primera persona y lleva sus colores (noche, luna y ámbar, `.ambar`). Mantenimiento, Seguridad y
  Calidad lo anuncian con una franja a sangre (`.f-nw`), siempre lo último de `main`; la frase, distinta en cada una. En Seguridad se quitaron la cámara acorazada e «Intenta hacer trampa»: no volver a ponerlos.
- El botón del vídeo de la portada necesita `js/presenta.js` en `index.html`: estuvo sin cargar y el vídeo no arrancaba (lo pilla recorridos).
- **Seguridad** (dic. 2026): `node pruebas/seguridad.mjs` (código) y `node pruebas/seguridad.mjs https://impactwere.com` (además la web
  publicada), junto a las otras tres pruebas. Comprueba CSP y protección contra marcos en cada página, que nada se cargue de otro servidor
  (tampoco Google Fonts: las letras van en `fonts/`), que no haya claves, que lo interno no se publique y que `security.txt` no caduque (renovar `Expires` cada año).
- **three.js va en `vendor/three/`** (0.170.0, igual que en npm), no en jsDelivr: si hace falta otro módulo de `three/addons/`, copiarlo
  de `node_modules/three/examples/jsm/` a `vendor/three/addons/` con la misma ruta.
- **`_config.yml` decide qué no se publica** (Jekyll de GitHub Pages): todo `.md`, `.py`, `.mjs`, `.cjs` o `.sh` nuevo fuera de `js/` va a
  su `exclude`, o `seguridad.mjs` falla. `.well-known/` va en `include` porque Jekyll se salta las carpetas con punto.
- **CSP estricta** (dic. 2026): `construir.py` escribe en cada página `default-src 'self'` y en `script-src` la huella sha256 de cada
  `<script>` escrito dentro de la página. Si cambias uno a mano (o añades uno), vuelve a ejecutar `python construir.py`: si no, el navegador
  lo bloquea y `seguridad.mjs` falla. Nada de `onclick=` ni `javascript:` en el HTML (se bloquean): los eventos, en `js/`. Si algún día
  hace falta cargar algo de otro servidor, se añade su dominio en `csp()` de `construir.py`.
- Lo que llega en la dirección a Nosotros se limpia en `js/contacto.js`: sin `<` `>`, sin caracteres invisibles, 80 caracteres como mucho y siempre con `textContent`.
- **Textos legales** (dic. 2026): `legal.html` (aviso legal, privacidad y cookies; noindex, fuera del sitemap) con los datos del titular
  autónomo, enlazada en el pie y junto a los contactos. Si se añade analítica, píxeles o cookies no técnicas, hace falta banner con
  consentimiento previo y actualizar el apartado de cookies; si un día vuelve a haber formulario, actualizar privacidad.
- En Windows, cerrar Chrome (`b.close()`) a veces no responde nunca: `barrido.mjs` y `recorridos.mjs` esperan 4 s y siguen (antes la
  lista de hallazgos del barrido no llegaba a salir). No pasar dos pruebas con navegador a la vez: se quedan sin tiempo y dan fallos falsos.
- **Toda la web es «La calle»** (22 dic. 2026): cada página es un edificio y, al cambiar de página, la calle corre hasta él. Reglas, tabla de
  edificios, paso entre páginas, menú y cómo rehacer los renders, en `DESIGN.md`. Una página nueva necesita: su `<section class="b-hero">` con
  `<!-- calle:<sitio> -->` y sus metros en `DONDE` (`js/barrio.js`). `en-calle` en el `<body>` es solo de Inicio.
- **El texto manda y los dibujos acompañan** (lo pidió el CEO dos veces, 22 y 23 dic. 2026): titular a todo lo ancho, escenas pequeñas y a media luz, y
  nunca dibujo detrás de una letra. La regla entera, en `DESIGN.md` («Primero se lee, luego se mira»). Antes de añadir o agrandar un dibujo, leerla.
- **Al abrir una página interior solo se ve su portada** (100svh) y los apartados salen al bajar, en un cajón colgado de la cabecera (`.b-indice`, con
  tres apartados o más; lo mueve `js/barrio.js`). En el móvil el
  edificio mide lo que deja el texto (`--u` en `css/barrio.css`): mirar siempre 390×664 y 360×640, que es lo que queda con las barras del navegador puestas. Una página nueva lleva su `.b-baja` (qué viene debajo) después de `<!-- /calle -->`. Lo vigila
  `recorridos.mjs --solo apartados`.
- Si algo de la calle de Inicio va por detrás de las casas (el sol, la luna), tiene que apagarse antes de llegar a ellas: `.c-calle .c-plano` es algo
  transparente y se vería a través.
- El paso entre páginas (`@view-transition`) va **escrito en `partes/cabeza.html`**, no en una hoja de estilos: desde la hoja, a veces no
  llegaba a tiempo y salía un fotograma negro. Allí también está `<link rel="expect">`: sin él, a Inicio se llegaba antes de haber leído su portada.
  Para verlo parado en un punto: `document.getAnimations()` en `pagereveal`, con `pause()` y `currentTime`.
- En la calle, `--u` son los píxeles que mide un metro y depende del ancho **y del alto**: si se toca, mirar 1366×768, 1280×640, 1920×1080 y 390×844,
  que es donde los tejados o la conversación llegan a pisar el titular. Los `sizes` de las imágenes de Inicio llevan la misma cuenta (36 × 4,5svh = 162svh) y los de
  las portadas interiores, la suya (28 × `--u`; en `calle()` de `construir.py` y en `pide()` de `js/barrio.js`).
- **Nunca escribir variables CSS en `<html>` (ni en una sección entera) al bajar o al mover el ratón**: el navegador rehace el estilo de todo lo que hay
  dentro. `--leido` y `--mx` lo hacían en todas las páginas y costaban 15-20 ms por fotograma; puestas en su elemento, menos de 1 ms (dic. 2026).
- **La primera vez que algo se dibuja, la tarjeta gráfica se prepara y la página se para.** Medir siempre con el navegador recién abierto: ya
  «calentado», el parón no sale. En la portada lo evita `ensaya()` (`js/calle.js`: dibuja todo casi transparente con la página quieta) y en los
  modelos 3D, `js/entorno3d.js` y `compileAsync`. Si se añade otra capa o efecto a la calle, va también en `.ensayo` (`css/calle.css`).
  Los degradados más caros de estrenar (0,3-0,4 s cada uno con el equipo cargado): los de más de cuatro colores, contando los de los extremos
  (se parten en dos capas, como el cielo de `.c-amanecer`), y los que llevan `color-mix()` (mejor el color ya mezclado, como en `.cab`).
- **Imágenes en AVIF** (23 dic. 2026): las portadas, las horas de Inicio, las tiendas, la gente y la calle del pie van en AVIF con su WebP para quien no
  lo abra; las dos las escriben `3d/calle-web.py` y `3d/barrio-web.py`. Al añadir una, `<picture>` con el `<source type="image/avif">` delante.
- **Lo que no se ve al abrir no se pide al abrir**: el atributo `poster` de un vídeo se descarga siempre, aunque esté al final. La portada del vídeo de
  Inicio es una `<img loading="lazy">` encima (`.presenta-foto`).
- **Para medir la velocidad**, servir comprimido: `pruebas/servidor.py` no comprime y GitHub Pages sí. Comparar siempre parejas seguidas (antes, ahora) y
  mirar cuándo sale la **foto** de portada, no solo el LCP: la silueta de la ciudad es más grande y el LCP se queda con ella.
- Lo que se mueve en la calle (gente, persianas, oficios) son recortes del mismo render: cómo rehacerlos, en `DESIGN.md`. Las medidas entre las marcas
  «medidas» de `css/calle.css` y `js/movil.js` las escribe `3d/calle-web.py`: no tocarlas a mano.
- El lienzo 3D del móvil es más grande que el móvil: lo que se ponga cerca y se pulse necesita `z-index` por encima (lo vigila Jorge en `recorridos`).
- El nombre que escribe el visitante solo vive en la página y pasa al mensaje de contacto tras la almohadilla (`nosotros.html#contacto?negocio=…`), que el
  navegador no manda al servidor. Si algún día se guarda o se envía, hay que decirlo en `legal.html`.
- **El dossier y los protocolos (PDF) no se tocan aquí**: se escriben en `../Documentos/*.md` y `python ../Documentos/generar.py [dossier|seguridad|calidad]` deja
  el PDF, sus tres hojas (`documentos/*-1..3.webp`, `dossier/dossier-1..3.webp`) y el número de páginas (`<span data-doc="…">`) en su sitio.
  El de NightWere se hace aparte: `python ../Documentos/nightwere.py --web <carpeta de la web>` escribe `documentos/ImpactWere-NightWere.pdf` y sus tres hojas.
- **Cada página tiene su cielo** (23 dic. 2026): `--c1`, `--c2`, `--c3` y `--fondo` por `body.pagina-…` en `css/barrio.css`. Oscuro y liso donde se lee; el color, detrás de los
  tejados. Al cambiar uno, medir el contraste de `.b-texto` y `.b-baja` con el fondo de verdad (axe no mide sobre degradados: los da por «incompletos»).
- **Un sitio grande se lo gana quien explica algo**: el pie de Mantenimiento llevaba unos engranajes enormes que no decían nada (lo dijo el CEO) y ahora lleva un día de revisiones, hora a hora.
- **La gente es de juguete** (`persona()` en `3d/piezas.py`): cabeza grande, ojos pequeños y nada de facetas. Para cambiar solo a la gente de una portada no hace falta rehacerla: se
  renderiza su franja (`ZONA=x0,x1,z0,z1`, varias con «;») y se pega encima con el borde difuminado.
- **Los botones de WhatsApp y del asistente nunca pisan el texto**: a 1366 px caben justo en el margen; por debajo de 1360 se apartan al bajar (`css/muelle.css`).
- **El vídeo de Inicio** (31 dic. 2026) es de HyperFrames, `../Marca/videos/presentacion-impactwere/` (su `LEEME.md` dice cómo cambiarlo; `herramientas/publicar.sh` deja aquí `video/presentacion*`). Diez capítulos: título fijo, tres
  funciones y cada una funcionando en pantalla. El CEO descartó la versión 3D (`../Marca/videos/presentacion-3d/`) porque se entendía peor: no volver a ella. El de NightWere sí es 3D (`../Marca/videos/nightwere/herramientas/motor.js` y `mundo.js`).
- **Lo que se puede explicar tocando, se toca** (24 dic. 2026): «Monta tu web» (Servicios) y el día de Mantenimiento. Estilos en `css/paginas.css`, código en `js/extras.js`;
  las prueba `recorridos.mjs --solo piezas,piezaspc`. Si una de ellas cuenta algo, se quita de la lista de debajo. En Calidad hubo una panadería «con ruido y sin él»: el CEO la quitó por poco seria.
- **Vídeos de Seguridad y Calidad** (24 dic. 2026): serios y divulgativos, con pantallas reales de las webs y la tienda de ejemplo, siete secciones y una barra arriba. Se hacen en
  `../Marca/videos/seguridad-calidad-profesional/` (guion en `herramientas/escenas.py`). La barra va grabada y la web pone siete botones encima (`#presentaCaps`; debajo, si se toca con el dedo): si
  cambia un tiempo del guion, cambian los `data-s` de la página y las duraciones de `recorridos.mjs --solo videos`.
- **Vídeos de pie para el móvil**: cada `video/<oficio>.mp4` tiene su `video/<oficio>-m.mp4` y su `-m.jpg`, y el de Inicio su `presentacion-m`. Los graba `previa-video.mjs <base> <oficio>`
  (los dos a la vez; `BANDA` es la carpeta de la que sale la música). Un oficio sin su `-m` deja el visor de Plantillas en blanco en el móvil: lo pilla `recorridos.mjs --solo lucia`.
- **El escaparate alto** (`render/calle/escaparate-alto.webp`) es solo de Inicio con el móvil de pie: detrás va `previa/<oficio>-m1.webp`, quieta y entera.
- **La web en el teléfono son tres pantallas** (25 dic. 2026; `.pantallas` en `css/barrio.css`): Plantillas y las páginas por sector. Se pasan con el dedo hacia el lado, cada una cabe entera debajo de la
  cabecera, nada las tapa y nada se mueve solo (el escaparate alto medía más que la pantalla y su web corría a otra velocidad que el dedo). Salen con
  `node previa-capturas.mjs https://impactwere.com http://127.0.0.1:<puerto> --pantallas <oficio>`: rehacerlas si cambia la portada o las primeras secciones de una plantilla. Lo vigila `recorridos.mjs --solo lucia`.
- **Las páginas por sector enseñan el producto, no un dibujo**: `asistente-whatsapp.html` lleva la cita grabada (`<video data-sola>`: empieza al verse, para al irse y respeta a quien lo para;
  `js/barrio.js`, prueba `recorridos.mjs --solo cita`) y las demás, la web de su oficio en el móvil (las tres pantallas).
- **Las portadas de las plantillas se miran a 390×664 y 360×640** (el móvil con las barras puestas): ahí es donde el dibujo pisaba el titular o el botón se quedaba fuera. Si cambia una,
  repetir `previa-capturas.mjs … --movil <oficio>` y `previa-video.mjs <base> <oficio>`: las fotos y los vídeos de Plantillas salen de ellas.
- **Los productos de las cuatro tiendas de ejemplo son renders nuestros** (24 dic. 2026): `3d/etiquetas.py` escribe las etiquetas, `3d/productos.py` (Blender) hace cada producto y el
  bodegón de portada, y `3d/productos-web.py` los deja en `tiendas/<tienda>/fotos/`. Después, `python -X utf8 tiendas/crear.py`, que los encuentra solos. Al regenerar, AJ7 cambia solo en
  fechas y huellas: `git checkout -- propuestas tiendas/__pycache__` si no se quería tocar. Lo de las tiendas de ejemplo va con `.con-escap` delante: el motor lo comparte la tienda del cliente.
- **La portada de esas tiendas es su bodegón** (`escaparate()` en `tiendas/crear.py`): la foto se pulsa por zonas (`portada.json`) y debajo van nombre y precio. Mientras se ve, los botones flotantes se esconden (tapaban un precio).
- **`tiendas/index.html` es una página más de esta web** (menú, calle y pie de `partes/`), aunque viva en una carpeta: lleva `<base href="/">`, como `404.html`. Las pruebas la incluyen por esa marca.
- **Las letras de reserva van a medida** (`iw titular` e `iw texto` en `css/sitio.css`): Arial o Roboto estirados a lo que miden Bricolage y Atkinson, para que nada salte cuando llega la letra
  buena (el salto pasó de 0,047 a 0). Si algún día cambia una letra, hay que volver a calcular `size-adjust`, `ascent-override` y `descent-override`.
- **Los botones flotantes no vuelven sobre lo que se toca** (las tres pantallas, el panel, los contactos): la lista está en `js/comun.js` (clase `estorba`). En «Monta tu web», desde que se mueve un interruptor: antes tienen que estar, que es donde más se pregunta.
- **El panel de ejemplo, con el dedo, está quieto**: no hay cursor que lo haga solo y el aviso nuevo entra en el sitio del resuelto, con su mismo alto (`js/panel.js`, `alDedo`).
- **Imágenes pequeñas**: `render/barrio/p-*`, `f-*` y `c-*` tienen su `-400.webp` para el teléfono, donde se ven a unos 120 px (`srcset`; las escribe `3d/barrio-web.py`).
- **El corte «de pie» de las portadas** es `(max-width:559px),(max-width:760px) and (min-height:521px),(max-width:1100px) and (orientation:portrait)` y está escrito en cinco sitios (`css/barrio.css`, `css/fallos.css`,
  `css/plantillas.css`, `js/barrio.js` y `DE_PIE` de `construir.py`): cambiarlo en los cinco. Sin el `min-height`, en un iPhone pequeño tumbado (667×331) el texto caía encima de las casas (27 dic. 2026).
- **`node ../../context/04_Pruebas_y_simulaciones/movil.mjs . <páginas> --capturas <carpeta>`** mide cada página en nueve tamaños y deja su foto. Mirar también las fotos: lo de arriba no lo mide, se vio en ellas.
- **El móvil tumbado también cuenta** (844×340, 932×430, 667×331): en Inicio los tejados se funden con el cielo (`mask` en `.c-plano`) para que el titular no caiga encima de las casas; en las
  tiendas de ejemplo la cabecera se aparta al bajar y el aviso de cookies va en una fila. Lo vigila `recorridos.mjs --solo apretado`.
- **Lo que está en `#escenario` cambia de sitio al pasar a 3D**: `js/movil3d.js` saca `.pantalla` de `.movil`, así que dentro no valen las variables de `.movil` (`--tel`). El nombre del negocio se
  quedaba pegado al borde de arriba solo en el ordenador; por eso `.en3d .wa-cab` lleva su medida (dic. 2026). Lo vigila `recorridos.mjs --solo jorge`.
- **Para mirar una pantalla suelta en el ordenador**, bajar con `behavior: 'instant'`: la página se desplaza con suavidad y la captura sale a medio camino.
- **El motor de las tiendas lo comparten las cuatro de ejemplo y la de AJ7** (24 dic. 2026): un texto que solo vale para una (su Instagram, los suplementos, las cuentas de cliente) va condicionado o en su ficha de
  `tiendas/crear.py`. Cada ficha necesita `email` y `bot.ayuda`; los correos inventados acaban en `.example`, que no puede ser de nadie. Lo vigila `node tiendas/prueba-otras-tiendas.cjs`. Las pruebas de las tiendas, con
  `python pruebas/servidor.py . 8766` (con `python -m http.server` se atascan) y las del asistente, con `node -r ./tiendas/rapido.cjs tiendas/prueba-….cjs`.
- **Arte 3D con acabado** (24 dic. 2026): materiales, telas, metales y pantallas viven en `3d/detalle.py`; qué hace cada cosa, en `DESIGN.md` («El resto de la calle»). Un engranaje, un volante o un
  móvil se hace con piezas de verdad (dientes, tornillos, juntas, botones), no con un cilindro liso: el CEO lo pidió expresamente. Rehacer todas las imágenes son unas cinco horas de
  procesador (un solo Blender a la vez): conviene probar antes la pieza suelta. Las tiras `m-*` solo encajan si se rehacen con la misma versión del código que su foto quieta (`o-*`).
- **Safari se prueba con WebKit, no con Chrome** (25 dic. 2026): `npm i playwright` y `npx playwright install webkit` en una carpeta temporal. En local no vale `http://127.0.0.1` (la CSP pasa todo a https y WebKit
  no carga nada): abrir `https://impactwere.com/` y servir los archivos de la rama con `route.fulfill`. Nada de `(?<=` ni `(?<!` en el JavaScript: antes de iOS 16.4 apagan el archivo entero (lo vigila `revisar.mjs`).
- **El vídeo de NightWere y su avance** (26 dic. 2026, lo pidió el CEO): el vídeo sale en Inicio (`#nightwere`, entre la ronda y el amanecer) y en `nightwere.html`, después de las cuatro escenas. Antes de
  pulsarlo se enseñan solos sus primeros 8 segundos, sin sonido (`.presenta-avance`, con botón de parar: dura más de cinco segundos). Todo sale de `../Marca/videos/nightwere/` con `para-web.sh`, también
  `marca/compartir-nightwere.jpg` y los cortos para redes. Lo vigila `recorridos.mjs --solo avance`.
  El Safari de prueba (WebKit) pide los vídeos a la web publicada aunque se le dé la rama con `route.fulfill`: uno que aún no esté subido da 404 y parece un fallo. Para probarlo, un servidor local que quite `upgrade-insecure-requests` de la página (con `blob:` no arranca ninguno).
- **Iconos de silueta** (28 dic. 2026): `iconos.svg` (28 usados de 33), clase `.sil` (`.ic` ya era de otra cosa). Los dibujó ChatGPT; láminas y SVG sueltos, en `../Marca/iconos/`. Van en listas de solo texto y en botones; en Inicio, ninguno.
- **SEO de las páginas de detalle** (28 dic. 2026): `construir.py` escribe en cada una su `<script id="datos">` (migas y preguntas frecuentes) a partir de lo que se lee en la página: no tocarlo a mano. Una página de sector nueva va en
  `DETALLES`, en los `ul.locales.ocho` (Servicios, Guadalajara, WhatsApp, Tienda online), en Inicio y en Plantillas, y su frase de portada tiene que caber a 390×664 (unos 80 caracteres). Todo lo que diga del asistente se contrasta con el
  README de su bot: el panel del restaurante, por ejemplo, no apunta reservas del teléfono. El `.txt` de 32 letras de la raíz es la clave pública de IndexNow (avisa a Bing y otros de los cambios): no borrarlo. La imagen para compartir de una página suelta: `node previa-capturas.mjs https://impactwere.com <local> --compartir <página>`. Al cambiar de verdad el texto de una página, su fecha en `CAMBIO` (`construir.py`).

### Servicios, salida del cliente y vídeo (31 dic. 2026)

- **Diez servicios**: web, rescate de webs, web como app, tienda, WhatsApp, Instagram, bonos y tarjetas regalo, panel, automatizaciones y mantenimiento.
  Uno nuevo toca siete sitios: `servicios.html` (puesto e índice), `#mercado` de `index.html`, «Monta tu web» (`servicios.html` y `js/contacto.js`,
  `?monta=`), `js/asistente.js` (regla y enlace), `3d/barrio.py` (`PUESTOS`: el dibujo), `pruebas/recorridos.mjs` (persona «nuevos») y el vídeo.
- **Qué se lleva el cliente si se va**: se cuenta entero en `nosotros.html#si-te-vas` y las demás páginas enlazan ahí. La fuente es la guía 12 del equipo
  (`Información_general/Guías/12-SERVICIOS-Y-SALIDA.md`): si cambia allí, cambia aquí, en `js/asistente.js`, en el JSON-LD y en el dossier.
- **Los dibujos de los puestos**: `3d/calle.py` con `VISTA=puesto:<nombre>` (órdenes en `DESIGN.md`, «El resto de la calle»); las pantallas que llevan dentro, `python 3d/pantallas.py <nombre>`.
- **Instagram**: el asistente es el mismo que el de WhatsApp, pero la conexión pide la revisión de Meta y aún no está montado para ningún cliente: no decir que ya lo usa nadie.
- **Las pruebas de navegador, con `python pruebas/servidor.py . <puerto>`**: con `python -m http.server` fallan los saltos de los vídeos por capítulos (no sirve trozos).
