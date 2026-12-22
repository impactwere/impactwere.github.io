# Diseño de impactwere.com

Toda la web es **una sola calle**, una maqueta hecha en Blender. Cada página es un edificio de esa calle y, al cambiar de página, se va
andando hasta él. La portada (`css/calle.css`, `js/calle.js`) es el local del visitante; las demás comparten `css/barrio.css` y
`js/barrio.js`, y lo propio de cada una está en `css/paginas.css` (y `css/plantillas.css` y `css/legal.css`).

## La calle entera

| Página | Qué es en la calle | Qué hay dentro, de noche |
|---|---|---|
| Inicio | el local del visitante | la noche entera (apartado siguiente) |
| Servicios | el mercado | seis puestos, uno por servicio, y la carta de funciones |
| Plantillas | diecisiete locales en fila, con el nombre de cada plantilla y tienda | el escaparate con la web de verdad detrás del cristal, su vídeo y su panel |
| Mantenimiento | la relojería (el reloj da la hora de verdad) | el taller, con los engranajes en 3D |
| Seguridad | el banco | la cámara acorazada: un cerrojo se cierra con cada apartado |
| Calidad | la sastrería | la mesa de cortar y las medidas de cada web |
| Contratar | un local en obras | el mismo local en cuatro fases, de vacío a abierto, y el recibo |
| Nosotros y Aviso legal | la oficina de ImpactWere | el equipo y el formulario |
| Webs por sector | el local de ese oficio, entre sus vecinos | |
| Error 404 | el solar | |

**Siempre igual, para no perderse:** se llega de día (titular, una frase, un botón y un enlace sobre el cielo; los tejados nunca los
tocan), al bajar anochece y el texto sigue sobre `--fondo`. El pie es la calle de noche, con todos los edificios como menú y el de la
página encendido; el robot en 3D asoma por detrás de los tejados.

**El viaje** (`viaja()` en `js/barrio.js`). Los metros de cada edificio están en `DONDE`. La página nueva sabe de cuál se viene por el
`referrer` (no se guarda nada), dibuja la calle desde allí en un lienzo (`render/barrio/tira-0…6.webp`, 24 píxeles por metro, en trozos de 48 m para que esté lista a tiempo) y llega a la
imagen buena. Dura entre 0,7 y 1,5 s según lo lejos que esté, la furgoneta va por delante y el titular está a la vista desde el
principio. **Nunca hace esperar:** si la tira no está ya en el navegador en 0,4 s, si se llega a un apartado concreto (`#contacto`) o con
«reducir movimiento», se llega sin viaje. La página que se deja aguanta en pantalla hasta que la calle echa a andar (`.anda`): sin eso
hay un parpadeo. Para verlo sin viaje: `?sinviaje`.

**Plantillas.** La fila se pasea con el dedo, las flechas o el desplegable, y da la vuelta. El del centro es el elegido y todo lo de abajo
se adapta a él. Los rótulos llevan el nombre de cada web de ejemplo (Atalaya, Rotonda, Casa Encina…), con su letra y sus colores.

## La portada: la idea

Una noche en la calle, de las 10:00 a la mañana siguiente. El visitante escribe el nombre de su negocio y lo ve puesto en el rótulo del
local del centro. Al bajar se hace de noche, los demás cierran y el suyo sigue contestando. Cada servicio es un sitio de esa calle:

| Escena | Qué vende | Qué se puede hacer |
|---|---|---|
| 1. La calle (10:00 → 23:40) | la idea entera | escribir el nombre y encender el rótulo |
| 2. Los oficios | asistente de WhatsApp | elegir uno de los 13 locales, girar el móvil 3D, hacerle preguntas |
| 3. El escaparate | páginas web | abrir la web de ejemplo del oficio elegido |
| 4. El reparto | tienda online | (la furgoneta llega con su nombre) |
| 5. La trastienda | panel y apps | ver la agenda del oficio elegido |
| 6. El cine de verano | el vídeo de un minuto | verlo |
| 7. La ronda | mantenimiento y seguridad | llevar el farol con el ratón |
| 8. El amanecer | la petición de demo | pedirla (el nombre viaja al formulario) |

**Gesto de firma:** el nombre del visitante. Sale en el rótulo, la furgoneta, el panel y el móvil. No se guarda ni se envía.

**Enlace preparado:** `impactwere.com/#negocio=Peluquería Marta` abre la calle con ese nombre ya puesto y lo lleva hasta el formulario.
Sirve para enseñársela a un negocio concreto (a quien haya aceptado que le escribamos).

## Reglas (valen para toda la web)

- **Un solo gesto de la interfaz: encender la luz.** La calle, los locales de oficio, cada escena y la ronda se encienden. No hay
  apariciones en cascada, partículas, brillos ni nada flotando.
- **En la maqueta solo se mueve lo que cuenta algo**, y siempre con piezas del propio render:
  - *La calle cierra* (con el scroll): cada local baja su persiana a su hora, la gente y el coche se van a casa y el del visitante cierra
    el último. Si se sube, todo vuelve atrás. Horas y caminos: `CIERRA` y `GENTE` en `js/calle.js`.
  - *El oficio elegido trabaja*: gira el poste del barbero, el perro mueve la cola, baja el elevador… Solo el elegido, cinco segundos como
    mucho, y vuelve a su foto. Con ratón, se repite al pasar por encima.
  - *El amanecer*: sube la persiana del visitante y el robot saluda, una vez.
- **El morado es del visitante y de ImpactWere.** En la calle solo lo llevan su local, su furgoneta, el local en obras de Contratar y nuestra oficina; en la página, los botones.
- **Una acción principal por pantalla.** En la primera, encender el rótulo; al final, pedir la demo. «Pide una demo» está siempre en la cabecera.
- Titular, una frase y un enlace por escena. Sin antetítulos, sin tarjetas, sin rejillas de iconos.
- Los rótulos son HTML puesto encima del render: por eso la cámara mira de frente, con las verticales rectas.
- «Reducir movimiento»: la calle se queda en una pantalla, el botón la enciende sin recorrido y todo lo demás sale ya encendido.
- Sin JavaScript: la calle de día, el formulario (que lleva el nombre a Nosotros) y todas las escenas con sus enlaces.

## Colores

| Papel | Valor |
|---|---|
| fondo | `--fondo` #06040C |
| texto / texto suave | `--tinta` #F1EDFA · `--suave` #A99CC4 |
| marca (botones, su local) | #8F45FF → #681DDD |
| enlaces de noche | `--led2` #C59BFF |
| papel de avisos y preguntas | `--papel` #FFF8EF, con tinta `--noche-tinta` #1A1230 |
| cielo de día · tarde · noche | #BFD3F8→#F8F0E6 · #A98FDB→#FFC592 · #06040C→#3A2168 |

Los colores de pueblo (cal, teja, ocre, verde carruaje) son del render y no se usan en la interfaz.

## Letras

Bricolage Grotesque 800 para titulares y para el nombre del rótulo; Atkinson Hyperlegible para lo demás. En la portada:
84 (titular) · 60 (títulos) · 34 (reloj) · 21 · 19 · 16-17 · 14,5. Las letras de los rótulos de los vecinos (Limelight, Oleo Script,
Comfortaa, Anton, Saira Stencil One, Federo, Bungee y las de cada plantilla; todas con licencia OFL, en `3d/letras/LICENCIAS.txt`) están dentro del render y no se descargan.

## Los renders

`3d/calle.py` monta la escena entera con código (Blender 5.2, Cycles) y `3d/calle-web.py` la pasa a WebP en `render/calle/`.
Cada imagen trae un `.json` con el rectángulo donde va el texto o la pantalla, en tanto por uno: si se mueve algo en la escena, hay que
copiar esos números a los `style="--x…"` de `index.html`.

```
blender -b --factory-startup --python 3d/calle.py -- salida/f-dia.png VISTA=portada ESTADO=dia ANCHO=3000 MUESTRAS=32
blender … -- salida/o-taller.png VISTA=oficio:taller ESTADO=noche1 ANCHO=660 MUESTRAS=32
blender … -- salida/f-furgo.png VISTA=reparto PIEZA=furgo ESTADO=noche1 ANCHO=1700 MUESTRAS=32
blender … -- salida/fig-dia.png FIGURA=todas ESTADO=dia ANCHO=4200 MUESTRAS=32                      (y fig-tarde, ESTADO=tarde)
blender … -- salida/f-dia-sola.png VISTA=portada ESTADO=dia ANCHO=3000 GENTE=0 ZONA=-18,18,-2.75,3.2    (y f-tarde-sola)
blender … -- salida/f-cerrada.png VISTA=portada ESTADO=tarde ANCHO=3000 GENTE=0 CERRADO=1 ZONA=-18,18,-.1,3.1
blender … -- salida/f-amanecer-cerrado.png VISTA=portada ESTADO=amanecer ANCHO=3000 CENTRO=0 ZONA=-3.7,3.7,-.4,3.1
blender … -- salida/m-taller.png VISTA=oficio:taller ESTADO=noche1 ANCHO=660 MUESTRAS=20 MOVER=1     (m-robot: VISTA=portada ESTADO=amanecer)
python 3d/calle-web.py salida
```

Lo que se mueve son tiras de fotogramas (`mueve()` en `calle.py`): de cada fotograma solo se guarda lo que cambia respecto a la foto quieta,
así que encima de ella no se nota la costura. `calle-web.py` escribe solo las medidas en `css/calle.css` y `js/movil.js`, entre las marcas
«medidas»: no se tocan a mano. La gente y el coche van en metros (`--x` a lo largo, `--d` hacia la acera de enfrente) con la misma
perspectiva que la cámara del render.

El violeta del local del centro se corrige al pasar a WebP (`violeta()` en `calle-web.py`): la luz del sol bajo lo llevaba al magenta y la
de la luna, al azul marino. Es solo el rótulo y el toldo; el resto de la imagen no se toca.

### El resto de la calle

`3d/barrio.py` (lo carga `calle.py`) tiene los demás edificios, los diecisiete locales y las escenas de cerca, y `3d/barrio-web.py` los
pasa a `render/barrio/`, monta la tira del viaje y la calle del pie y escribe las medidas en `css/barrio.css`.

```
blender … -- salida/s-seguridad-dia.png VISTA=sitio:seguridad ESTADO=dia ANCHO=2600 MUESTRAS=16        (y -noche, ESTADO=noche1 ANCHO=2000)
blender … -- salida/t-taller-dia.png VISTA=tienda:taller ESTADO=dia ANCHO=700 MUESTRAS=14               (y -noche)
blender … -- salida/p-web.png VISTA=puesto:web ESTADO=noche1 ANCHO=760      fase:0…3 (f-0) · camara:0…7 (c-0) · taller TREN=0 · sastre · vitrina
python 3d/barrio-web.py salida
```

Los edificios se tocan por las medianeras, que es donde se corta la tira: si cambia el ancho de uno, cambian `SITIOS` en `barrio.py`,
`CENTRO` y los trozos en `barrio-web.py` y `DONDE` en `js/barrio.js`.

Para añadir un oficio a la portada: su función `of_<nombre>()` en `3d/calle.py`, su movimiento en `mueve()`, sus dos renders y su entrada en `PLANTILLAS` y `DEMOS`.

## Referencias

La vista de frente y las verticales rectas vienen del cine de Wes Anderson y de las maquetas de escaparate; las figuras, de los muñecos
de madera torneada. Cómo se decidió: tres direcciones enseñadas en el navegador (la calle, el bodegón y la carta tipográfica);
se eligió la calle el 21 de diciembre de 2026, y al día siguiente se llevó a toda la web.
