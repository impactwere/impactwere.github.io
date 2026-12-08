# Plan del modo autónomo, 3.ª tanda (hasta las 15:12 del 6-dic-2026)

Objetivo (Carlos): quitar el «Más» del menú y que todas las opciones estén visibles; la parte trasera del móvil 3D se ve fea al girarlo; la web no se ve bien en móvil, optimizarla; pulirlo todo mucho más. Sin push (queda pendiente).

## Pasos
- [x] 1. Menú de escritorio: todas las páginas visibles, sin «Más»
- [x] 2. Menú en móvil: todas las páginas a la vista, sin hoja «Más»
- [x] 3. Móvil 3D: parte trasera bien hecha (o giro limitado) y comprobada girándolo
- [x] 4. Revisión en móvil (390 y 360) página por página: portada, servicios, plantillas, trabajos, seguridad, mantenimiento, contratar, nosotros, contacto, 404
- [x] 5. Móvil: rendimiento (modelos 3D, telón, piezas) y gestos táctiles
- [x] 6. Pulido general en escritorio y tableta
- [ ] 7. Revisión final, README, commits locales, DONE.md

## Decisiones
- Añadir a git solo mis rutas (puede haber otra sesión en el repo).
- Menú: en escritorio van las 8 páginas en la barra (con iconos desde 1600 px, solo texto por debajo); en móvil la barra inferior se desliza con todas, «Contacto» fijo a la derecha y la página actual centrada.
- Móvil 3D: la conversación es HTML sin profundidad, así que de espaldas se apaga; trasera nueva en Blender (3d/movil.py).
- Móvil: en las portadas interiores va primero el titular y luego el dibujo (antes al revés y el titular quedaba fuera de pantalla).
- Cabecera móvil: accesos rápidos de llamada y WhatsApp; se aparta al bajar (con `top`, no con transform).
- En el móvil no caben nueve entradas con texto en una fila: en vez de volver a esconderlas, la barra se desliza y enseña media entrada cortada para que se note.
- Portada en móvil: fuera las cuatro tarjetas pequeñas de arriba (repiten la sección siguiente) para que el móvil 3D entre en la primera pantalla.
- Contratar: modelo 3D propio (3d/contratar.glb) enlazado con las cuatro tarjetas, como el de servicios.
- No he tocado las transiciones entre páginas (ya existían); una prueba mía de duplicarlas se retiró.
- Rendimiento en móvil: no se pudo medir con procesador limitado (chrome-devtools no tiene Chrome instalado); se ha reducido la carga y se ha puesto calidad adaptable.
