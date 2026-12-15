/* Los modelos 3D arrancan cuando la página ya se ha pintado: three.js pesa y, si se ejecuta antes, retrasa lo primero que se ve.
   Uso: <script type="module" src="js/tarde.js" data-modulos="movil3d,objeto3d"></script> */
const cuales = (document.querySelector('script[data-modulos]')?.dataset.modulos || '').split(',').filter(Boolean);
const carga = () => cuales.forEach((m) => import(`./${m}.js`).catch(() => { /* sin 3D se quedan las imágenes de reserva */ }));
/* primero la imagen de reserva del modelo (es lo más grande de la primera pantalla): cuando está decodificada se deja pasar
   un fotograma para que se pinte y entonces empieza el 3D. Con tope de 2,5 s por si la imagen no llega. */
const reserva = document.querySelector('img.obj-reserva');
const lista = reserva ? Promise.race([reserva.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
/* si está la intro del logotipo, el 3D espera a que termine: compilar sus materiales le quitaría fotogramas */
const sinIntro = document.documentElement.classList.contains('iw-intro') ? new Promise((r) => addEventListener('iw-intro-fin', r, { once: true })) : Promise.resolve();
Promise.all([lista, sinIntro]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(carga, 0))));
