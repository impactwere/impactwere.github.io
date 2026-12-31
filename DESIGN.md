# Diseño de impactwere.com

Toda la web es **una sola calle**, una maqueta hecha en Blender. Cada página es un edificio de esa calle y, al cambiar de página, la calle
corre hasta él. La portada (`css/calle.css`, `js/calle.js`) es el local del visitante; las demás comparten `css/barrio.css` y
`js/barrio.js`, y lo propio de cada una está en `css/paginas.css` (y `css/plantillas.css` y `css/legal.css`).

## La calle entera

| Página | Qué es en la calle | Qué hay al bajar |
|---|---|---|
| Inicio | el local del visitante | la noche entera (apartado siguiente) |
| Servicios | el mercado | diez puestos en tres grupos (que te elijan, que te compren, que tu día sea más fácil) y la carta de funciones |
| Rescate de webs | el taller, entre otras tiendas | la misma web antes y después, con una barra que se arrastra; señales de que toca y qué se guarda |
| Tu web como app | el local de quien la tiene | un móvil que se toca: la web, el diálogo de instalar, el icono y la app a pantalla completa |
| Plantillas | diecinueve locales en fila, con el nombre de cada plantilla y tienda | la web de verdad, entera y a lo ancho, con la del móvil delante; su vídeo y su panel |
| Mantenimiento | la relojería (el reloj da la hora de verdad) | un día de vigilancia: cinco servicios y sus 24 comprobaciones, con el aviso de una caída |
| Seguridad | el banco | las siete medidas, con el título quieto a un lado (la cámara de los cerrojos se quitó: era un dibujo que no explicaba nada) |
| Calidad | la sastrería | el probador: una sastra y el robot miden una web en su caballete |
| NightWere | su casa azul, con el nombre en la azotea y él en la puerta; la portada es él, sentado en otra azotea con la luna | su noche en cuatro escenas, el vídeo, la calle de los cinco fallos, el informe, sus listas y cómo se añade |
| Nosotros y Aviso legal | la oficina de ImpactWere | el equipo, cómo se contrata (el mismo local en cuatro fases), cómo se paga y, abajo del todo, pedir la demo |
| Webs por sector | el local de ese oficio, entre sus vecinos | |
| Error 404 | el solar | |

**Primero se lee, luego se mira** (el usuario lo pidió dos veces, el 22 y el 23 de diciembre de 2026). El texto y lo que se ofrece mandan en
cada pantalla; los dibujos y los modelos acompañan, pequeños y limpios. En la práctica:

- El titular es siempre lo más grande de la pantalla, y ninguna escena ocupa más que el texto al que acompaña.
- Los dibujos van a un lado o al final de su fila, en su propia ventana y a pleno color: lo que los calla es el tamaño y el fondo liso, no la penumbra.
- **Cada escena de cerca enseña una sola cosa sobre un fondo de un color** (`plato()` en `3d/barrio.py`): nada de tenderetes, suelos ni atrezo que no
  diga nada. Un puesto = un objeto que se entiende sin leer (dos mensajes, una bolsa y su caja, una web, un gráfico, un móvil, un pulso).
- **Un sitio grande se lo gana quien explica algo.** Mantenimiento tenía unos engranajes en 3D con medio taller y no contaban nada (lo dijo el usuario el
  23 de diciembre de 2026): ahora está `.p-dia`, que enseña qué se vigila, cada cuánto y qué pasa cuando algo falla. Se ve una vez y se puede repetir.
- Lo que sí es contenido se queda a su tamaño y a plena luz: el móvil que contesta, las webs de ejemplo, el vídeo, el panel y los PDF.
- Al añadir una escena, la prueba es entornar los ojos: si lo primero que se ve es el dibujo, es demasiado grande o demasiado claro.

**Siempre igual, para no perderse.** Arriba, la portada: el titular a todo lo ancho, sobre liso, y debajo una frase, un botón y un enlace;
abajo a la derecha, pequeño y a media luz, su edificio a la hora azul (centro al 77 % del ancho). **Ocupa la pantalla entera y no asoma nada
más** (lo pidió el usuario el 23 de diciembre de 2026); abajo a la izquierda, una sola línea dice qué viene al bajar (`.b-baja`). En el teléfono y en la tableta de pie, el texto arriba y debajo la calle, **de lado a lado** y con los vecinos a media luz (un edificio suelto con los bordes borrados parecía un recorte sucio). **Nunca hay dibujo detrás de una letra**:
la imagen va en su ventana (`.b-ventana`), con los bordes fundidos a `--fondo`. Al bajar, las cosas en detalle: fichas a una por fila
(`.b-fichas`: el texto y, al final, su escena en pequeño), la entrada con su escena al lado (`.p-entrada`) y, en las páginas con tres
apartados o más, el cajón (`.b-indice`): sale de debajo de la cabecera al dejar atrás la portada, con el apartado que se lee subrayado, y se
recoge en la tarjeta del final. Cabecera y cajón son una pieza (mismo ancho y borde); no volver a los botones sueltos debajo de la portada. Al final, la tarjeta con el robot en 3D para pedir la demo y la calle entera como mapa,
apagada, con el edificio de la página marcado.

**El paso de una página a otra** (`css/barrio.css`, «paso entre páginas»; no lleva JavaScript que dibuje nada). La cabecera no se mueve, el
texto cambia en su sitio y la calle corre hacia el edificio nuevo: hacia la derecha si está más adelante en el menú y hacia la izquierda
si está antes (tipo `atras`, que pone el guion de `partes/cabeza.html`). Dura 0,4-0,5 s. **Si se había bajado, no corre nada**: lo que se
leía se apaga y la portada nueva se enciende arriba (`sin-calle`, en `pageswap` de `js/barrio.js`). Con Inicio, que es de día y a pantalla
completa, también se enciende. Con «reducir movimiento», la página cambia sin más.

**El menú.** En pantallas anchas, las ocho páginas a la vista. Por debajo de 1000 px, un botón «Menú» en la barra de arriba, que no se va
nunca, abre una hoja con filas de 46-54 px y, debajo, pedir la demo, llamar y WhatsApp. Se cierra tocando fuera, con Escape o al salir del
menú con el tabulador. Los dos botones redondos de abajo se apartan al bajar y vuelven al subir.

**Plantillas.** La fila se pasea con el dedo, las flechas o el desplegable, y da la vuelta. El del centro es el elegido y todo lo de abajo
se adapta a él. Los rótulos llevan el nombre de cada web de ejemplo (Atalaya, Rotonda, Casa Encina…), con su letra y sus colores.

En el teléfono, la web se enseña en tres pantallas de verdad que se pasan con el dedo, y no detrás de un cristal: el escaparate medía más que la
pantalla, la gente de la acera tapaba la web y la página corría a otra velocidad que el dedo. La regla, para cualquier producto que se enseñe en el
móvil: **se ve entero debajo de la cabecera, nada lo tapa y solo se mueve si lo mueve quien mira** (así lo hacen Apple con los AirPods y Family con su
app). Debajo van las flechas para pasar a otro negocio, que no se mueven del sitio aunque cambie el título.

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
| 5 bis. El mercado (`#mercado`) | los diez servicios, de lado a lado, con el mismo puesto que tienen en Servicios | ir al que interesa |
| 6. El cine de verano | el vídeo: los diez servicios en 80 segundos, cada uno con su título, tres funciones y lo que hacen en pantalla | verlo |
| 7. La ronda | mantenimiento y seguridad | llevar el farol con el ratón |
| 8. El amanecer | la petición de demo | pedirla (el nombre viaja al mensaje) |

**Gesto de firma:** el nombre del visitante. Sale en el rótulo, la furgoneta, el panel y el móvil. No se guarda ni se envía.

**Enlace preparado:** `impactwere.com/#negocio=Peluquería Marta` abre la calle con ese nombre ya puesto y lo lleva hasta el mensaje de contacto.
Sirve para enseñársela a un negocio concreto (a quien haya aceptado que le escribamos).

## Reglas (valen para toda la web)

- **Un solo gesto de la interfaz: encender la luz.** La calle, los locales de oficio, cada escena y la ronda se encienden. No hay
  apariciones en cascada, partículas, brillos ni nada flotando.
- **En la maqueta solo se mueve lo que cuenta algo**, y siempre con piezas del propio render:
  - *La calle cierra* (con el scroll): cada local baja su persiana a su hora, la gente y el coche se van a casa y el del visitante cierra
    el último. Si se sube, todo vuelve atrás. Horas y caminos: `CIERRA` y `GENTE` en `js/calle.js`. Cada persona tiene dos posturas, con los
    pies juntos y a media zancada (`FIGURAS` en `3d/calle.py`), y la clase `anda` las alterna según los metros que lleva andados.
  - *El oficio elegido trabaja*: gira el poste del barbero, el perro mueve la cola, baja el elevador… Solo el elegido, cinco segundos como
    mucho, y vuelve a su foto. Con ratón, se repite al pasar por encima.
  - *El amanecer*: sube la persiana del visitante y el robot saluda, una vez.
- **El morado es del visitante y de ImpactWere.** En la calle solo lo llevan su local, su furgoneta, y nuestra oficina; en la página, los botones.
- **NightWere tiene sus propios colores**: azul de noche, luna y el ámbar de su farol (`.ambar`). Solo él lleva ámbar, y así se sabe dónde se habla de él. **Habla en primera persona**
  («Soy NightWere…», «Yo intento abrirla»); los avisos serios (que es un ejemplo, que no bloquea ataques) van en tercera.
- **La franja de NightWere** (`.f-nw` en `css/barrio.css`): a sangre, con su fondo, lo último de Mantenimiento, Seguridad y Calidad antes de la tarjeta de la demo. Una frase suya distinta en cada una y un
  botón a su página. Allí no se cuenta nada más de él.
- **Lo que se puede explicar tocando, se toca.** Dos piezas, una por página: el día de revisiones (Mantenimiento), «Monta tu web» (Servicios: la muestra
  se construye al encender cada pieza y lo elegido llega al mensaje de contacto; lo que se enciende le hace sitio a lo demás y nunca lo tapa: el aviso del panel baja la web, el globo del asistente se enseña al final). «Intenta hacer trampa» (Seguridad) la quitó el CEO: sobraba. Todas dicen lo mismo sin JavaScript, con teclado y con «reducir movimiento». Una por página como mucho; lo que
  enseñan es un ejemplo y lo dicen. HTML en cada página, estilos en `css/paginas.css`, lo poco de JavaScript en `js/extras.js` y su prueba en `recorridos.mjs --solo piezas`.
- **Una acción principal por pantalla.** En la primera, encender el rótulo; al final, pedir la demo. «Pide una demo» está siempre en la cabecera.
- Titular, una frase y un enlace por escena. Sin antetítulos, sin tarjetas, sin rejillas de iconos.
- Los rótulos son HTML puesto encima del render: por eso la cámara mira de frente, con las verticales rectas.
- «Reducir movimiento»: la calle se queda en una pantalla, el botón la enciende sin recorrido y todo lo demás sale ya encendido.
- Sin JavaScript: la calle de día, el formulario (que lleva el nombre a Nosotros) y todas las escenas con sus enlaces.
- **Bordes redondeados: 6, 12, 16 y 20 px** (y 50 % o 99 px para círculos y píldoras). Los del móvil dibujado van aparte: son los del aparato.
- **Los PDF se enseñan** (Seguridad, Calidad, NightWere y Nosotros): qué son a un lado y tres hojas de verdad al otro (`.p-doc`), con «Leer el PDF» y «Descargarlo».

## Colores

| Papel | Valor |
|---|---|
| fondo de Inicio | `--fondo` #06040C |
| fondo de cada página | su propio azul o violeta oscuro (`body.pagina-x{--fondo;--c1;--c2;--c3}` en `css/barrio.css`); `--c1`-`--c3` son el cielo de su portada y `--fondo`, el mismo tono más hondo |
| texto / texto suave | `--tinta` #F1EDFA · `--suave` #D9D0EB |
| marca (botones, su local) | #8F45FF → #681DDD |
| enlaces de noche | `--led2` #C59BFF |
| papel de avisos y preguntas | `--papel` #FFF8EF, con tinta `--noche-tinta` #1A1230 |
| cielo de día · tarde · noche | #BFD3F8→#F8F0E6 · #A98FDB→#FFC592 · #06040C→#3A2168 |

Los colores de pueblo (cal, teja, ocre, verde carruaje) son del render y no se usan en la interfaz.

## Letras

Bricolage Grotesque 800 para titulares y para el nombre del rótulo; Atkinson Hyperlegible para lo demás. Tamaños
máximos: 98-100 (titular de cada página) · 70-74 (títulos) · 50 (apartados) · 42 (fichas) · 30-32 · 22 (entradillas) · 18,5 (listas) ·
17,5 (cuerpo) · 14,5-16 (notas). Las letras de los rótulos de los vecinos (Limelight, Oleo Script,
Comfortaa, Anton, Saira Stencil One, Federo, Bungee y las de cada plantilla; todas con licencia OFL, en `3d/letras/LICENCIAS.txt`) están dentro del render y no se descargan.

## Los renders

`3d/calle.py` monta la escena entera con código (Blender 5.2, Cycles) y `3d/calle-web.py` la pasa a AVIF y WebP en `render/calle/`.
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

`3d/piezas.py` tiene lo que se repite en toda la calle: las casas (balcones, contraventanas, tejas, canalones), los árboles, las personas y
el robot. `3d/tiendas.py`, lo de los locales: toldo, escaparate, puerta, el interior y sus muebles (`surtido`, `mostrador`, `cuadro`, `globo`).
`3d/barrio.py` tiene los edificios de cada página, los diecinueve locales y las escenas de cerca. `3d/detalle.py`, el acabado: materiales
con grano, manchas y rincones oscuros, telas, piel, metales, y los objetos con pantalla (móvil, monitor, bolsa, paquete). `calle.py` carga los cuatro.

- **El acabado sale solo** (24 dic. 2026): cualquier `mat()` lleva grano, brillo desigual y sombra en los rincones; `veta()` pone la madera en su sentido,
  `revoca()` envejece las fachadas y `cepillado()` hace el acero. Quien necesite un color plano, `grano=0`. Ojo: el brillo va por nodos, así que cambiar
  `Roughness.default_value` después no hace nada.
- **Las pantallas de los renders enseñan nuestras webs de verdad**: `pantalla()` usa las capturas de `previa/` y las cuatro de `3d/pantallas/` (el chat, la app,
  el panel y la vigilancia), que son HTML con datos inventados y se rehacen con `python 3d/pantallas.py`. La letra va grande: la escena mide unos 500 px en la página.
- **Para mirar una pieza de cerca** antes de hacer la calle entera: `VISTA=muestra:gente` o `VISTA=muestra:coche`.
- **El reflejo de los metales y del asfalto** no es el color del cielo de la escena, sino un degradado aparte (`REFLEJO` en `calle.py`): suelo, luces del horizonte y cielo.

- **La gente** son muñecos de juguete: cabeza grande, cara de cuatro rasgos y el pelo en una o dos formas grandes, sin mechones. Sale de `persona()`: ropa (`prenda()`: abierta, camisa, rayas, cuadros, jersey, sudadera…), trece posturas (`pose=`), oficio
  (`oficio='delantal' | 'bata' | 'mono'`) y complementos a suertes. La misma persona sale igual andando que quieta.
- **Los locales están habitados**: quien trabaja lleva la ropa de su oficio, hay género en las estanterías y, por la puerta, un rincón distinto
  en cada uno (`rincon=` planta, estante, perchero o espejo). Nada de eso puede tapar el rótulo ni la pieza que dice de qué es la tienda.
- **La ciudad a lo lejos** (6 KB, escrita dentro de `css/barrio.css`, detrás de `.c-plano`): cerros, dos filas de tejados y unas pocas ventanas encendidas, muy tenues. Vale de día y de noche.
  En Inicio nada pasa de 7 m, para no meterse detrás del titular. La dibuja `python 3d/lejos.py`.
  No va como archivo aparte: suelta llegaba la última y retrasaba la portada en el móvil.
- **Dos piezas nunca comparten cara.** Donde se cruzan dos listones del mismo grueso, Blender deja cuadraditos negros: el horizontal va
  `CRUCE` (8 mm) más grueso. Pasa en ventanas, contraventanas, portales, escaparates y puertas.

**Las fotos grandes van en AVIF**, que pesa un tercio menos, a tres medidas (`foto`, `foto-2000` y `foto-m`), y en WebP las dos últimas para los
navegadores que no lo abren. Las tiendas, la gente que pasa y la calle del pie van en los dos formatos; las escenas y las tiras que se mueven, solo
en WebP (en AVIF no ganaban nada).
`3d/barrio-web.py` lo pasa a `render/barrio/`, monta la calle del pie y escribe las medidas en `css/barrio.css`; lo que ya está al día se lo salta.
En la calle del pie, cada edificio se recorta por su propio tejado (`CIELO`): si no, al encenderse uno se encendían también las chimeneas y las torres de sus vecinos.
De noche, una fachada negra tiene que ser algo más clara que el cielo (`aclara()` en `3d/calle-web.py`, para Atalaya): más oscura, parece un agujero.

```
blender … -- salida/s-seguridad.png VISTA=sitio:seguridad ESTADO=noche2 ANCHO=2600 MUESTRAS=16         noche2 es la hora azul de las portadas
blender … -- salida/t-taller.png VISTA=tienda:taller ESTADO=noche2 ANCHO=700 MUESTRAS=16
blender … -- salida/p-web.png VISTA=puesto:web ESTADO=noche1 ANCHO=900      fase:0…3 (f-0) · camara:0…7 (c-0) · sastre · vitrina
blender … -- salida/franja.png VISTA=sitio:servicios ESTADO=noche2 ANCHO=2600 ZONA=-18,18,-1.3,2.6      solo la franja de la gente
python 3d/barrio-web.py salida
```

Si cambia el ancho de un edificio, cambian `SITIOS` en `barrio.py`, `CENTRO` en `barrio-web.py` y `DONDE` en `js/barrio.js`.

Para añadir un oficio a la portada: su función `of_<nombre>()` en `3d/calle.py`, su movimiento en `mueve()`, sus dos renders y su entrada en `PLANTILLAS` y `DEMOS`.

### Al grano (26 dic. 2026)

Seguridad tenía 11 pantallas y 1.457 palabras, y Calidad, 10 y 1.216. Lo pidió el CEO: menos ruido, menos información inútil y mejores diseños.

- **Una fila por tema** (`.p-fila` en `css/paginas.css`): el nombre y, al lado, dos o tres frases con lo que significa para quien contrata. Menos de 45 palabras, sin
  desplegables ni rejillas. La usan Seguridad, Calidad y Nosotros. El detalle completo está en los PDF, que se enseñan al final.
- **Cada cosa se cuenta una vez.** Todo lo de NightWere (la calle, el informe y las dos listas de casos) está solo en `nightwere.html`; Mantenimiento, Seguridad y Calidad llevan su franja. La ronda de cinco puertas que había en las dos se quitó (sus renders siguen en `render/nightwere/` y su código, en el historial: 280fe11;
  `3d/ronda-web.py` escribía sus medidas en `css/nightwere.css`, así que hay que recuperar las dos cosas a la vez).
- **La web de ejemplo es la protagonista de Plantillas**: a 1440×900 cabe entera debajo de su nombre, sin marco de madera ni focos. Las flechas para cambiar de negocio
  van justo encima, en el ordenador y en el móvil.
- No decir que NightWere bloquea ataques, que vigila las 24 horas ni cuánto cuesta. El repaso es de ejemplo y se dice.
- **Un vídeo se anuncia enseñándolo**: el de NightWere empieza solo, sin sonido, y son sus primeros 8 segundos (`.presenta-avance`); encima, un botón que dice cuánto dura y otro para pararlo. Con «reducir
  movimiento» o ahorro de datos se queda la foto. Uno por página como mucho.

### NightWere, su página: los cinco fallos

La página abre con él en la azotea (`render/nightwere/azotea`, un fotograma del vídeo sin letras; en el teléfono va en espejo, para que los botones redondos no le tapen) y sigue con cuatro
escenas de su noche (`puerta`, `precios`, `asistente` y `ventana`). Las saca `node herramientas/fotos.mjs` en `Marca/videos/nightwere`. Después del vídeo viene una calle a oscuras (`3d/fallos.py`, VISTA=sitio:fallos) y un farol: la luz va con el ratón, con el dedo o con el
tabulador, y dentro del círculo se ven cinco fallos que son cinco fallos de una web. Es «encender la luz» en manos de quien visita.

| En la calle | En la web |
|---|---|
| la llave del felpudo | una clave a la vista |
| las cajas en la acera | una copia de seguridad que se puede descargar |
| la pizarra dice 39 € y la etiqueta 45 € | un precio distinto según dónde se mire |
| el candado abierto | el certificado, caducado |
| la puerta que da a una pared | un enlace que no lleva a ningún sitio |

- Tres dibujos de la misma vista: a oscuras, con la luz del farol y al amanecer, con los cinco arreglados. El círculo es una máscara sobre el segundo.
  Se rehacen con `blender -b --factory-startup --python 3d/calle.py -- <png> VISTA=sitio:fallos …` y `python 3d/fallos-web.py <carpeta>`, que
  además escribe dónde está cada fallo en `css/fallos.css`.
- Lo que se encuentra se lee arriba, junto al título, nunca encima del dibujo. «Enséñamelos» es para quien no quiera buscar.
- Sin guion, la calle sale encendida con los cinco marcados. En el teléfono se desliza y la luz se queda en el centro.
- En el teléfono, los botones de WhatsApp y del asistente se apartan mientras tienen la calle debajo: taparían un fallo que hay que tocar (`estorba`, en `js/comun.js`).
- Debajo, el informe con esos mismos cinco, la lista y cómo se añade al mantenimiento. Lo que entra en la cuota está en `mantenimiento.html#compara`: si cambia una cosa, se cambia ahí,
  en las preguntas de `nosotros.html`, en `js/asistente.js` y en el PDF.

### NightWere, el personaje: la lista de casos

Debajo del informe, NightWere repasa **la lista de verdad** (`casos/seguridad.json` y `casos/calidad.json`, que escribe `python casos/crear.py`
desde `context/02_Seguridad/ataques/casos`; después, `python construir.py`). Los números no se escriben a mano en ningún sitio.

- Es un solo robot en 3D (`3d/nightwere.glb`, `js/nightwere3d.js`) al lado de una hoja de papel. Mira la fila que toca, la repasa y asiente. No habla,
  no da saltos y no tiene bocadillos: lo que dice lo dice la hoja. Sin WebGL se queda `render/nightwere/vivo.webp`, con la misma postura.
- `js/nightwere-lista.js` avanza solo un caso cada 2,6 s, únicamente a la vista, y se para con «Parar» o al pulsar un caso. Con movimiento reducido la
  lista sale repasada y no se mueve nada. Sin guion se ve el primer apartado, ya repasado.
- Son dos listas, Seguridad y Calidad, con un botón cada una (`#sDos`). En la página va escrito solo el primer apartado de Seguridad; lo demás llega al acercarse.
- Es un ejemplo y lo dice. No se pone que bloquee ataques, que vigile las 24 horas ni que una web sea invulnerable.
- El vídeo (`video/nightwere*.mp4`) sale de `Marca/videos/nightwere` del repositorio común.

## Referencias

La vista de frente y las verticales rectas vienen del cine de Wes Anderson y de las maquetas de escaparate; las figuras, de los muñecos
de madera torneada. Cómo se decidió: tres direcciones enseñadas en el navegador (la calle, el bodegón y la carta tipográfica);
se eligió la calle el 21 de diciembre de 2026, y al día siguiente se llevó a toda la web. Las portadas interiores
pasaron ese mismo día de la calle de día, con el titular sobre el cielo, a la hora azul con el texto sobre liso: de día, el dibujo competía con las letras.
