# Prompt para ChatGPT: iconos silueta para los fondos de la web

Color elegido: **silueta negra pura sobre fondo blanco puro**. No es el color final: la herramienta
`iconos.mjs` los convierte en siluetas transparentes y la web los tiñe sola con el color de cada
plantilla (morado gimnasio, azul autoescuela, verde restaurante, rosa peluquería, rojo de la marca).
Así un mismo icono sirve para todo.

## Cómo usarlo

1. Pega en ChatGPT el **prompt base** y, en el mismo mensaje, la **lista de la hoja 1**.
2. Descarga la imagen y guárdala como `Web grupo/iconos/hojas/hoja-01.png`.
3. Repite con las hojas 2 a 8 (en el mismo chat: «Ahora la hoja 2 con estos iconos: …»).
4. Avísame y ejecuto `node iconos.mjs`: corta cada hoja en 16 iconos y la web los empieza a usar.

Si algún icono sale mal, pide solo esa hoja otra vez: «Repite la hoja 3, el icono 7 tiene texto».

---

## Prompt base (copiar tal cual)

```
Crea una hoja de iconos en formato cuadrado de 1024 x 1024 píxeles.

Composición:
- Una cuadrícula exacta de 4 columnas x 4 filas: 16 celdas iguales de 256 x 256 píxeles.
- Un icono por celda, centrado, ocupando como mucho el 60 % de la celda (deja margen amplio alrededor).
- Sin líneas de cuadrícula, sin marcos, sin números, sin texto, sin letras ni etiquetas en ningún sitio.

Estilo (idéntico en los 16 iconos):
- Siluetas planas rellenas de un solo color: negro puro #000000.
- Fondo blanco puro #FFFFFF en toda la imagen.
- Nada de degradados, sombras, contornos de otro color, texturas, brillos ni efecto 3D.
- Formas simples y reconocibles a tamaño pequeño, con esquinas ligeramente redondeadas.
- Mismo grosor visual y mismo peso en todos, como una familia de iconos de una app moderna.
- Huecos interiores (por ejemplo, el agujero de un candado) en blanco puro.

Orden: de izquierda a derecha y de arriba abajo, en el orden exacto de la lista.
```

---

## Hoja 1 · WhatsApp y conversación
1. Bocadillo de chat con tres puntos dentro
2. Dos bocadillos de chat superpuestos
3. Doble marca de leído (dos «checks»)
4. Teléfono móvil visto de frente
5. Avión de papel (enviar)
6. Micrófono (nota de voz)
7. Campana de notificación con un punto
8. Sobre de correo
9. Etiqueta con un círculo (etiquetar)
10. Reloj de pared redondo
11. Reloj de arena
12. Robot pequeño y simpático (cabeza con antena)
13. Mano saludando
14. Pulgar hacia arriba
15. Corazón
16. Signo de interrogación dentro de un círculo

## Hoja 2 · Panel y gestión
1. Calendario con un día marcado
2. Lista de tareas con casillas marcadas
3. Gráfico de barras ascendente
4. Monitor de ordenador
5. Escudo con una marca de verificación
6. Candado cerrado
7. Llave antigua
8. Engranaje
9. Lupa
10. Bandeja de entrada
11. Carpeta
12. Portapapeles
13. Silueta de persona (busto)
14. Grupo de tres personas
15. Bandera
16. Rayo

## Hoja 3 · Dinero y pagos
1. Moneda con el símbolo del euro
2. Billete
3. Tarjeta bancaria
4. Hucha de cerdito
5. Monedero
6. Recibo o ticket con borde dentado
7. Etiqueta de precio
8. Regalo con lazo
9. Porcentaje dentro de una etiqueta
10. Cesta de la compra
11. Bolsa de la compra
12. Diana con flecha en el centro
13. Trofeo
14. Medalla
15. Estrella
16. Cohete

## Hoja 4 · Gimnasio
1. Mancuerna
2. Pesa rusa (kettlebell)
3. Zapatilla de deporte
4. Botella de agua deportiva
5. Cronómetro
6. Bicicleta estática
7. Esterilla de yoga enrollada
8. Persona levantando una barra
9. Persona en postura de yoga
10. Corazón con línea de pulso
11. Toalla doblada
12. Cuerda de saltar
13. Guantes de boxeo
14. Llama de fuego
15. Bíceps flexionado
16. Silbato

## Hoja 5 · Autoescuela
1. Volante
2. Coche visto de lado
3. Coche visto de frente
4. Señal de stop (octógono, sin letras)
5. Semáforo
6. Cono de tráfico
7. Señal triangular de peligro
8. Carné de conducir (tarjeta con silueta de persona, sin texto)
9. Llave de coche con mando
10. Cinturón de seguridad abrochado
11. Indicador de gasolina
12. Carretera en perspectiva
13. Señal redonda de límite (círculo vacío con borde grueso)
14. Moto
15. Casco
16. Libro abierto (teórico)

## Hoja 6 · Restaurante
1. Tenedor y cuchillo cruzados
2. Plato con cubiertos a los lados
3. Gorro de chef
4. Copa de vino
5. Taza de café humeante
6. Campana de servir (cloche)
7. Porción de pizza
8. Hamburguesa
9. Cuenco de sopa humeante
10. Pescado
11. Hoja (vegetariano)
12. Espiga de trigo (gluten)
13. Mesa con dos sillas
14. Carta de menú abierta
15. Vela
16. Botella de vino

## Hoja 7 · Peluquería
1. Tijeras abiertas
2. Peine
3. Secador de pelo
4. Cepillo redondo
5. Navaja de afeitar
6. Espejo de mano
7. Perfil de cabeza con melena
8. Perfil de cabeza con barba
9. Bote de spray
10. Gota
11. Brocha de afeitar
12. Pinza de pelo
13. Esmalte de uñas
14. Silla de peluquería
15. Poste de barbería
16. Destellos (tres estrellitas)

## Hoja 8 · Formas de fondo (decorativas)
1. Círculo
2. Anillo (círculo hueco)
3. Rombo
4. Triángulo redondeado
5. Cruz de suma
6. Estrella de cuatro puntas
7. Onda (línea ondulada gruesa)
8. Espiral
9. Media luna
10. Hexágono
11. Flecha curva
12. Rayo pequeño
13. Nube
14. Gota de agua
15. Burbuja de chat vacía
16. Chispa (estallido de ocho puntas)
