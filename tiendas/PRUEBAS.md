# Pruebas de una tienda (AJ7 y plantillas)

`bash tiendas/bateria.sh` lanza todo en serie: 21 pruebas de navegador (tienda y portal) y 9 del asistente. Necesita el
servidor estático en `http://localhost:8766` (`python -m http.server 8766` desde la raíz del repositorio) y Chrome.
Las del servidor de AJ7 están en `Proyectos/AJ7 Fitness/Servidor/pruebas/` y arrancan su propio servidor.

## Qué cubre cada una
| Prueba | Qué comprueba |
|---|---|
| `prueba-afiliacion.mjs` | La cuenta de cliente de principio a fin: regalo según importe, puntos que suman y se canjean, anulación, estados del pedido, favoritos, avisos, y que una cuenta no ve nada de otra |
| `prueba-cuenta`, `-puntos`, `-perfil`, `-usuarios`, `-registro` | Partes sueltas de la cuenta |
| `prueba-pagos.mjs` | 20 compras: cada forma de pago con envío y con recogida (total, gastos, estado, stock, portal) |
| `prueba-portal`, `-admin`, `-acceso`, `-logs`, `-seguridad`, `-cupones`, `-legal`, `-planes`, `-estres` | El portal de gestión |
| `prueba-asistente.cjs` y demás `.cjs` | Conversaciones del asistente; cada fallo encontrado deja un `caso(...)` de regresión |
| `simular.cjs` | Hablar con el asistente desde la consola (lo usan los clientes simulados) |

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
