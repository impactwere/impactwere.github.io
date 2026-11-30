# Web de presentación del grupo

Una sola página (`index.html`, sin dependencias ni compilación) para presentar los asistentes de WhatsApp a negocios.

- **Abrirla:** doble clic en `index.html`. Para publicarla vale cualquier alojamiento estático (Render Static Site, Netlify, GitHub Pages).
- **Nombre y contacto:** al principio del `<script>` está `CONFIG`. El nombre «Turno» es **provisional**. Hasta que se ponga el número de WhatsApp del grupo, el formulario dice que falta configurarlo y no abre nada.
- **Conversaciones del móvil:** en `DEMOS`, una por plantilla. Son las de los bots de demostración, resumidas. Si cambia un bot, conviene actualizar su conversación.
- **Lo que esta página no dice, a propósito:** no hay precios (los está estudiando Josue), ni clientes, ni testimonios, ni cifras inventadas. El pie aclara que las conversaciones usan datos de demostración. Antes de añadir un cliente o una opinión, que sea real y con su permiso.
- **Accesibilidad y movimiento:** si el sistema pide reducir el movimiento, la página se ve quieta. El móvil solo se anima cuando está a la vista.
- **Tipografías:** Bricolage Grotesque (titulares) y Atkinson Hyperlegible (texto), desde Google Fonts. Sin conexión se ve con la letra del sistema.
- **Marca ImpactWere (`marca/`):** `logo-circular.jpg` y `logo-horizontal.jpg` son los diseños originales; `icono-32/180/512.png` son el icono de la pestaña y del móvil, recortados del logo circular (la «IW» con el robot). Para otro tamaño: `ffmpeg -i marca/logo-circular.jpg -vf "crop=880:530:200:160,pad=880:880:0:175:black,scale=N:N" marca/icono-N.png`.
