/* Los modelos 3D arrancan cuando la página ya se ha pintado: three.js pesa y, si se ejecuta antes, retrasa lo primero que se ve.
   Uso: <script type="module" src="js/tarde.js" data-modulos="movil3d,objeto3d"></script> */
const cuales = (document.querySelector('script[data-modulos]')?.dataset.modulos || '').split(',').filter(Boolean);
const carga = () => cuales.forEach((m) => import(`./${m}.js`).catch(() => { /* sin 3D se quedan las imágenes de reserva */ }));
// requestAnimationFrame corre justo antes de pintar; el temporizador de dentro, justo después
requestAnimationFrame(() => setTimeout(carga, 0));
