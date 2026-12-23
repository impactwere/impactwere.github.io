/* Mantenimiento: el día de vigilancia se llena hora a hora al llegar a él, y otra vez al pulsar el botón (css/paginas.css, .p-dia). */
(() => {
  const dia = $('monitor'); if (!dia || reducido) return;
  const corre = () => { dia.classList.remove('corre'); void dia.offsetWidth; dia.classList.add('corre'); };
  dia.classList.add('espera');
  new IntersectionObserver((es, obs) => { if (es[0].isIntersecting) { obs.disconnect(); dia.classList.remove('espera'); corre(); } }, { threshold: .4 }).observe(dia);
  $('monYa').addEventListener('click', corre);
})();
