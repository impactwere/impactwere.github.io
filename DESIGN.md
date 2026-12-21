# Diseño de impactwere.com

Dos partes que tienen que parecer la misma casa:

- **La portada** (`index.html`, `css/calle.css`, `js/calle.js`): «La calle», una maqueta de una calle de negocios hecha en Blender.
- **El resto de páginas** (`css/sitio.css`): noche violeta, como siempre. No ha cambiado (dic. 2026); se decidirá más adelante.

Lo que las une: la calle anochece hasta el mismo negro violeta (`--fondo`), y las letras, la cabecera, los botones y el morado de marca
son los mismos en las dos.

## La idea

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

## Reglas de la portada

- **Un solo gesto de movimiento: encender la luz.** La calle, los locales de oficio, cada escena y la ronda se encienden. No hay
  apariciones en cascada, partículas, brillos ni nada flotando.
- **El morado es del visitante.** En la calle solo lo llevan su local, su toldo y su furgoneta; en la página, los botones.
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
Comfortaa, Anton, Saira Stencil One, Federo, Bungee; todas con licencia OFL) están dentro del render y no se descargan.

## Los renders

`3d/calle.py` monta la escena entera con código (Blender 5.2, Cycles) y `3d/calle-web.py` la pasa a WebP en `render/calle/`.
Cada imagen trae un `.json` con el rectángulo donde va el texto o la pantalla, en tanto por uno: si se mueve algo en la escena, hay que
copiar esos números a los `style="--x…"` de `index.html`.

```
blender -b --factory-startup --python 3d/calle.py -- salida/f-dia.png VISTA=portada ESTADO=dia ANCHO=3000 MUESTRAS=32
blender … -- salida/o-taller.png VISTA=oficio:taller ESTADO=noche1 ANCHO=660 MUESTRAS=32
blender … -- salida/f-furgo.png VISTA=reparto PIEZA=furgo ESTADO=noche1 ANCHO=1700 MUESTRAS=32
python 3d/calle-web.py salida
```

El violeta del local del centro se corrige al pasar a WebP (`violeta()` en `calle-web.py`): la luz del sol bajo lo llevaba al magenta y la
de la luna, al azul marino. Es solo el rótulo y el toldo; el resto de la imagen no se toca.

Para añadir un oficio: su función `of_<nombre>()` en `3d/calle.py`, su render y su entrada en `PLANTILLAS` y `DEMOS`.

## Referencias

La vista de frente y las verticales rectas vienen del cine de Wes Anderson y de las maquetas de escaparate; las figuras, de los muñecos
de madera torneada. Cómo se decidió: tres direcciones enseñadas en el navegador (la calle, el bodegón y la carta tipográfica);
se eligió la calle el 21 de diciembre de 2026.
