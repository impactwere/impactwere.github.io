/* Vídeo de presentación de la portada (index.html #video): 1080p en el ordenador, 720p en la tableta y el vertical en el móvil de pie (tres <source>).
   No pesa al abrir la página: al acercarse a la pantalla pide solo los datos del vídeo y, al enfocarlo o pulsarlo,
   empieza a cargarlo, para que al pulsar «Ver el vídeo» arranque sin esperas. El fondo animado se para mientras suena (js/comun.js). */
(() => {
  const caja = document.getElementById('presentaV');
  const video = document.getElementById('presentaVideo');
  const boton = document.getElementById('presentaPlay');
  if (!caja || !video || !boton) return;
  const prepara = (nivel) => { if (video.preload !== 'auto' && video.preload !== nivel) video.preload = nivel; };
  if (!navigator.connection?.saveData && 'IntersectionObserver' in window) {
    const cerca = new IntersectionObserver((es) => { if (es[0].isIntersecting) { prepara('metadata'); cerca.disconnect(); } }, { rootMargin: '80px 0px' });
    cerca.observe(caja);
  }
  for (const ev of ['pointerdown', 'focusin']) caja.addEventListener(ev, () => prepara('auto'), { passive: true });
  boton.addEventListener('click', () => {
    prepara('auto');
    caja.classList.add('suena', 'cargando');
    video.controls = true;
    const p = video.play();
    if (p && p.catch) p.catch(() => caja.classList.remove('cargando'));
    video.focus({ preventScroll: true });
  });
  video.addEventListener('playing', () => caja.classList.remove('cargando'));
  video.addEventListener('ended', () => { caja.classList.remove('suena'); video.controls = false; boton.focus({ preventScroll: true }); });
})();
