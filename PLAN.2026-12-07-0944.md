# Quinta tanda autónoma (7 de diciembre de 2026, 00:46 → 07:46)

**Objetivo (del usuario):** la web va algo lenta: optimizarla. Mostrar mejor los servicios: tipos de web que hacemos (informativa
con carta para restaurantes, de reservas, de compras…), inicios de sesión y todos los módulos que se pueden pedir. Mejorar la
legibilidad, dar más personalidad a las pantallas, incluir más información útil y pulir al máximo. Los modelos 3D gustan: no tocarlos.

## Pasos
- [x] 1. Medir la velocidad (peso por página, peticiones, tiempo hasta pintar, fotogramas al desplazar, coste del fondo y del 3D).
- [x] 2. Optimizar lo que más pese (fondo animado, escenas 3D, imágenes, fuentes, vídeo, CSS/JS) y volver a medir.
- [x] 3. Servicios: sección «Qué web te hacemos» con los tipos (informativa/carta, reservas, tienda, zona de clientes con inicio de sesión…) con maquetas vivas en HTML.
- [x] 4. Catálogo de módulos que se pueden añadir (solo lo que de verdad hacemos: mirar bots, tiendas y propuestas).
- [ ] 5. Legibilidad: tamaños, contraste, anchos de línea, jerarquía.
- [ ] 6. Personalidad: detalles propios por página, sin recargar ni frenar.
- [ ] 7. Pruebas completas (revisar, barrido, recorridos, foco), casos a `Memoria general/webs/`, README.
- [ ] 8. DONE.md.

## Decisiones
- No se sube nada (`git push` queda pendiente): esta vez el objetivo no lo pide.
- No se prometen cosas que no hacemos (ni WAF, ni doble factor, ni entrar con Google, ni PayPal); sin precios, clientes con nombre ni testimonios.
- Cada orden de terminal empieza con `cd` a esta carpeta (el aviso de parada mira `.claude/AUTONOMO` aquí).
