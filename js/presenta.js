/* Vídeo de presentación de la portada: se carga solo cuando el visitante pulsa «Ver el vídeo» (preload="none") y suena con sus controles. */
(() => {
  const caja = document.getElementById('presentaV');
  const video = document.getElementById('presentaVideo');
  const boton = document.getElementById('presentaPlay');
  if (!caja || !video || !boton) return;
  boton.addEventListener('click', () => {
    caja.classList.add('suena');
    video.controls = true;
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
    video.focus();
  });
  video.addEventListener('ended', () => { caja.classList.remove('suena'); video.controls = false; boton.focus(); });
})();
