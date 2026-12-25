/* Los modelos 3D arrancan cuando la página ya se ha pintado: three.js pesa y, si se ejecuta antes, retrasa lo primero que se ve.
   Uso: <script type="module" src="js/tarde.js" data-modulos="movil3d,objeto3d"></script> */
const cuales = (document.querySelector('script[data-modulos]')?.dataset.modulos || '').split(',').filter(Boolean);
if (document.querySelector('[data-nightwere]')) cuales.push('nightwere3d');   // el pie, que lleva esta línea, es el mismo en todas las páginas
const carga = () => {
  if (document.hidden) {
    document.addEventListener('visibilitychange', carga, { once: true });
    return;
  }
  const red = navigator.connection;
  if (red?.saveData || ['slow-2g', '2g'].includes(red?.effectiveType)) return;
  const cargarModulo = (m) => import(`./${m}.js`).catch(() => { /* sin 3D se quedan las imágenes de reserva */ });
  for (const modulo of cuales) {
    // Si el modelo está más abajo (el robot del pie, el móvil de la portada), la librería espera a que el lector se acerque.
    const objetos = document.querySelectorAll({ objeto3d: '[data-3d]', movil3d: '#escenario', nightwere3d: '[data-nightwere]' }[modulo] || 'body');
    if (!('IntersectionObserver' in window) || !objetos.length) {
      cargarModulo(modulo);
      continue;
    }
    const cerca = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      cerca.disconnect();
      cargarModulo(modulo);
    }, { rootMargin: '450px 0px' });
    objetos.forEach((objeto) => cerca.observe(objeto));
  }
};
/* primero la imagen de reserva del modelo (es lo más grande de la primera pantalla): cuando está decodificada se deja pasar
   un fotograma para que se pinte y entonces empieza el 3D. Con tope de 2,5 s por si la imagen no llega. */
const reserva = document.querySelector('img.obj-reserva');
const lista = reserva ? Promise.race([reserva.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
/* si está la intro del logotipo, el 3D espera a que termine: compilar sus materiales le quitaría fotogramas */
const sinIntro = document.documentElement.classList.contains('iw-intro') ? new Promise((r) => addEventListener('iw-intro-fin', r, { once: true })) : Promise.resolve();
Promise.all([lista, sinIntro]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(carga, 0))));
