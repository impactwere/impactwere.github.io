# Plan del modo autónomo, 4.ª tanda (hasta las 22:37 del 6-dic-2026)

Objetivo (Carlos): seguir con lo pendiente, pulir mucho el diseño, buscar mejoras de interfaz y de funciones, hacer simulaciones, que no haya errores de ningún tipo, y guardar los casos y sus soluciones en la Memoria general para futuras webs y bots. Sin push (queda pendiente).

## Pasos
- [x] 1. Revisión automática reutilizable (`pruebas/`): enlaces, anclas, imágenes, textos alternativos, títulos, ids repetidos, pesos
- [x] 2. Simulaciones de visitantes (personas) en móvil y escritorio: recorridos completos, formulario, menús, modelos 3D, teclado
- [ ] 3. Arreglar todo lo que salga de 1 y 2
- [ ] 4. Accesibilidad: contraste, foco, lector de pantalla, movimiento reducido
- [ ] 5. Pulido de diseño página por página (escritorio, tableta, móvil)
- [ ] 6. Mejoras de funciones (lo que aporte de verdad al visitante)
- [ ] 7. Memoria general: sector «Web» con los casos y soluciones de las cuatro tandas; regenerar REGLAS y sectores
- [ ] 8. Revisión final, README, commits locales, DONE.md

## Decisiones
- Añadir a git solo mis rutas (otra sesión trabaja en `tiendas/`, `propuestas/` y el portal).
- Las pruebas viven en `pruebas/` (revisar.mjs sin navegador; barrido.mjs y recorridos.mjs con Chrome sin ventana; servidor.py). El formulario nunca sale de verdad: las pruebas contestan ellas a FormSubmit.
- No se usa axe-core (la descarga de la librería quedó bloqueada): el contraste se mide con código propio en barrido.mjs.
- El «recibido» del formulario no se veía por un choque de clases (.hecho del reproductor de vídeo): la clase pasa a ser .recibido.
- Imágenes de reserva de los modelos: capturas del propio modelo en la web (3d/reservas.mjs), no renders aparte de Blender.
- Preguntas frecuentes de Contratar: solo con afirmaciones que la web ya hacía (sin precios ni plazos nuevos).
- Los parches de JavaScript se hacen con Edit o con sed sencillo y después `node --check`; un heredoc de Python me rompió dos archivos (saltos de línea dentro de cadenas).
