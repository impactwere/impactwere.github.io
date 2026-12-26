/* Vídeo de presentación de la portada (index.html #video): 1080p en el ordenador, 720p en la tableta y el vertical en el móvil de pie (tres <source>).
   No pesa al abrir la página: al acercarse a la pantalla pide solo los datos del vídeo y, al enfocarlo o pulsarlo,
   empieza a cargarlo, para que al pulsar «Ver el vídeo» arranque sin esperas. El fondo animado se para mientras suena (js/comun.js).
   En Seguridad y Calidad, además, las secciones del vídeo se pulsan (#presentaCaps; data-s es el segundo en que empieza cada una). */
for (const caja of document.querySelectorAll('.presenta-v')) (() => {   // en Seguridad y Calidad hay dos: el del protocolo y el de NightWere
  const video = caja.querySelector('video');
  const boton = caja.querySelector('.presenta-play');
  if (!video || !boton) return;
  const prepara = (nivel) => { if (video.preload !== 'auto' && video.preload !== nivel) video.preload = nivel; };
  if (!navigator.connection?.saveData && 'IntersectionObserver' in window) {
    const cerca = new IntersectionObserver((es) => { if (es[0].isIntersecting) { prepara('metadata'); cerca.disconnect(); } }, { rootMargin: '80px 0px' });
    cerca.observe(caja);
  }
  for (const ev of ['pointerdown', 'focusin']) caja.addEventListener(ev, () => prepara('auto'), { passive: true });
  const arranca = () => {
    prepara('auto');
    for (const otro of document.querySelectorAll('.presenta-v.suena video')) if (otro !== video) otro.pause();
    caja.classList.add('suena', 'cargando');
    video.controls = true;
    const p = video.play();
    if (p && p.catch) p.catch(() => caja.classList.remove('cargando'));
  };
  boton.addEventListener('click', () => { arranca(); video.focus({ preventScroll: true }); });
  video.addEventListener('playing', () => caja.classList.remove('cargando'));
  video.addEventListener('ended', () => { caja.classList.remove('suena'); video.controls = false; boton.focus({ preventScroll: true }); });

  // el avance de NightWere se enseña solo y sin sonido (video[data-sola], js/barrio.js); aquí, cuándo se ve y cómo se para
  const avance = caja.querySelector('.presenta-avance'), para = caja.querySelector('.presenta-para');
  if (avance && para) {
    avance.addEventListener('playing', () => { caja.classList.add('avanza'); para.hidden = false; });
    avance.addEventListener('pause', () => { para.hidden = true; });
    para.addEventListener('click', () => { avance.pause(); boton.focus({ preventScroll: true }); });
    video.addEventListener('play', () => { avance.pause(); caja.classList.remove('avanza'); });
  }

  const caps = caja.id === 'presentaV' ? [...document.querySelectorAll('#presentaCaps button')] : [], desde = (b) => Number(b.dataset.s);
  if (!caps.length) return;
  for (const b of caps) b.addEventListener('click', () => {
    const salta = () => { video.currentTime = desde(b); };
    if (video.readyState) salta(); else video.addEventListener('loadedmetadata', salta, { once: true });
    if (video.paused) arranca();
  });
  const marca = () => {
    const t = video.currentTime + .05, va = caps.findLastIndex((b) => t >= desde(b));
    caps.forEach((b, i) => { b.classList.toggle('vista', i <= va); if (i === va) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  };
  for (const ev of ['timeupdate', 'seeking']) video.addEventListener(ev, marca);
})();
