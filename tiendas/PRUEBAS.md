# Pruebas de una tienda (AJ7 y plantillas)

`bash tiendas/bateria.sh` lanza todo en serie: 21 pruebas de navegador (tienda y portal) y 9 del asistente. Necesita el
servidor estático en `http://localhost:8766` (`python pruebas/servidor.py . 8766` desde la raíz del repositorio; con `python -m http.server` se atasca y las páginas no llegan a abrirse) y Chrome.
Las del servidor de AJ7 están en `Proyectos/AJ7 Fitness/Servidor/pruebas/` y arrancan su propio servidor.

## Qué cubre cada una
| Prueba | Qué comprueba |
|---|---|
| `prueba-afiliacion.mjs` | La cuenta de cliente de principio a fin: regalo según importe, puntos que suman y se canjean, anulación, estados del pedido, favoritos, avisos, y que una cuenta no ve nada de otra |
| `prueba-cuenta`, `-puntos`, `-perfil`, `-usuarios`, `-registro` | Partes sueltas de la cuenta |
| `prueba-pagos.mjs` | 24 compras: cada forma de pago (también Google Pay / Apple Pay y PayPal) con envío y con recogida (total, gastos, estado, stock, portal) |
| `prueba-portal`, `-admin`, `-acceso`, `-logs`, `-seguridad`, `-cupones`, `-legal`, `-planes`, `-estres` | El portal de gestión |
| `prueba-asistente.cjs` y demás `.cjs` | Conversaciones del asistente; cada fallo encontrado deja un `caso(...)` de regresión |
| `prueba-otras-tiendas.cjs` | Las cuatro tiendas de ejemplo: que ningún asistente diga «undefined», nombre a AJ7 ni hable de suplementos sin venderlos (`--ver` enseña las respuestas). Usa su propia memoria: puede ir a la vez que las demás |
| `simular.cjs` | Hablar con el asistente desde la consola (lo usan los clientes simulados) |

Las pruebas con servidor (portal en dos pasos, pagos de la web al portal, datos que no se pierden, portal en vivo) están en `Proyectos/AJ7 Fitness/Servidor/pruebas/`; la lista, en su `README.md`.

## Cómo simular clientes con agentes baratos
1. Un agente Haiku recibe el comando de `simular.cjs`, 8 situaciones concretas y los datos correctos para contrastar.
   Se le pide que devuelva solo los fallos, con los mensajes exactos para reproducirlos.
2. Cada fallo se reproduce a mano con `simular.cjs` antes de tocar nada: parte de lo que cuentan no es un fallo.
3. Se arregla, se añade su `caso(...)` a `prueba-asistente.cjs` y se pasa toda la batería del asistente.
4. Para diseño, el agente mira capturas (como dueño del negocio o como cliente) y devuelve problemas concretos por archivo.

## Lo aprendido (para no repetirlo)
- **En serie.** Dos tandas del asistente a la vez comparten `tiendas/.sim` y dan decenas de fallos falsos.
- **Puertos propios.** Las pruebas del servidor usan 187xx: en 8793 y 8799 había servidores de otras tareas y las pruebas
  hablaban con ellos sin avisar.
- **Ordenador cargado.** Con la CPU al 100 %, las pruebas con esperas fijas (300-500 ms) fallan en puntos distintos cada
  vez. Antes de dar un fallo por real, repetir la prueba a solas.
- **Ventanas del navegador.** Un `confirm()` o `prompt()` nuevo cuelga las pruebas. El portal usa su propio diálogo
  (`window.PIDE`), que se puede pulsar desde la prueba (`#pideDlg [type=submit]`).
- **Windows.** Al parchear con Python desde un heredoc, `\b` se convierte en un carácter de retroceso invisible: comprobar
  siempre `chr(8) not in s` antes de escribir.
- **Barras invertidas en heredocs.** En este equipo, un heredoc de Bash convierte la doble barra invertida en una sola. Dentro de una plantilla de JavaScript (`new RegExp` con comillas invertidas), la «barra b» resultante es un carácter de retroceso y la expresión deja de casar sin dar ningún error. Usar expresiones literales (entre barras) o revisar el archivo con `cat -A`.
- **Aserciones demasiado estrictas.** «Que no salga ninguna @» falla cuando el asistente da el correo de la propia tienda.
  La prueba debe buscar el dato que no puede salir, no un carácter.

- **Capturas para agentes**: si el guion de capturas hace algo distinto de lo que dice el nombre del archivo (añade otro producto, elige otra forma de pago al final), el agente lo dará como fallo grave. Que el guion haga exactamente lo que cuentan los nombres, y decirle al agente que una captura puede no enseñar lo que promete.
- **Lo que el agente no puede ver**: confirmaciones que salen al pulsar, y lo que queda fuera de la pantalla. Antes de dar por bueno un «falta confirmación», mirar el código. Lo que SÍ suele acertar: avisos de error que quedan tapados o fuera de la vista en móvil.
- **Simulador**: las líneas «(En la web se abriría: {…})» y «BOTONES: […]» son del simulador; avisar al agente o las contará como texto roto.
- **Respuestas del asistente**: una frase con «el equipo te…» la quita el filtro `SIN_EQUIPO` de `comun.js`. Escribir «te escriben», «te lo confirman».
- **`hidden` y CSS**: un `display:flex` en la clase gana a `hidden`. Las pruebas deben mirar si el elemento SE VE (`getComputedStyle(...).display`), no la propiedad.
- **Una cosa a la vez con el simulador**: las pruebas del asistente y los agentes que usan `simular.cjs` comparten `tiendas/.sim/`. Si corren a la vez salen fallos falsos (7-12: 4 en `prueba-asistente` por un agente Haiku simulando al mismo tiempo). Lo mismo con dos pruebas del portal contra el mismo servidor.
- **`SIN_EQUIPO` y los correos**: el filtro corta desde el último punto de la frase; antes un «.com» contaba como fin de frase y dejaba «info@aj7fitness.» cortado. Ya está arreglado en la raíz, pero sigue valiendo: no escribir «lo revisa el equipo», «te contestan» ni «una persona del equipo» en las respuestas.
- **Canal del simulador**: el nombre del cliente es su canal. Para probar lo que solo pasa en la web (añadir al carrito desde el chat), usar un cliente que empiece por `web-` (`web-u1`).
- **Agentes Haiku que «encuentran» cosas que no existen**: en las rondas del 7-12 se inventaron un producto vegano, unas normas de cupones «no publicadas» (son las reales) y un «producto distinto en el carrito» (lo añadía el guion). Comprobar cada hallazgo en el catálogo o el código antes de arreglar.
- **Una prueba que pasa también sin el arreglo no prueba nada**: al añadir una comprobación de seguridad, quitar el arreglo un momento y ver que falla (7-12: la de «pestaña antigua» de `prueba-olvido-web` pasaba sin la protección hasta forzar la clave vieja).
