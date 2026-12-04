# Información nutricional de AJ7

- `datos.py`: los datos de cada producto. Cada número se ha copiado de la fuente indicada: la ficha de aj7fitness.com, la foto de la etiqueta o la web de la marca. Lo que no está en ninguna fuente va como `None`; nunca se inventa.
- Para regenerar `../aj7-nutricion.json` y comprobar que las kcal cuadran con los macros:
  `python exporta.py ../aj7-nutricion.json`
  y después `python ../../crear.py`. En la app: `node scripts/sincroniza-tienda.mjs`.
- Funciones de `datos.py`:
  - `M(...)` para productos con macros;
  - `S(...)` para cápsulas y viales, con lo que lleva cada toma;
  - `X(...)` para los que no tienen datos.

  Para completar uno de `X`, se cambia por `M` o `S` con los datos de la etiqueta.
