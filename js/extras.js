/* Seguridad (lista que se marca) y mantenimiento (monitor que comprueba). */
// ---------- seguridad: la lista de antes de entregar se va marcando; mantenimiento: el monitor comprueba ----------
(() => {
  const filas = [...document.querySelectorAll('#segLista li')];
  if (!filas.length) {}
  else if (reducido) filas.forEach((li) => li.classList.add('ok'));
  else new IntersectionObserver((es, obs) => {
    if (!es[0].isIntersecting) return; obs.disconnect();
    filas.forEach((li, i) => setTimeout(() => li.classList.add('ok'), 350 + i * 420));
  }, { threshold: .45 }).observe($('segLista'));

  const lineas = [...document.querySelectorAll('#monLista li')];
  if (!lineas.length) return;
  const textos = lineas.map((li) => li.querySelector('i').textContent);
  let quedan = 3599, visible = false, giro = 0;
  const reloj = () => { const m = Math.floor(quedan / 60), s = quedan % 60; $('monProx').textContent = `próxima comprobación en ${m}:${String(s).padStart(2, '0')}`; };
  reloj();
  if (reducido) return;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: .2 }).observe($('monitor'));
  setInterval(() => { if (!visible) return; quedan = quedan > 0 ? quedan - 1 : 3599; reloj(); }, 1000);
  // cada 3 s se repasa una línea: «comprobando…» y vuelve a verde
  setInterval(() => {
    if (!visible) return;
    const n = giro++ % lineas.length, li = lineas[n];
    li.classList.add('mirando'); li.querySelector('i').textContent = 'comprobando…';
    setTimeout(() => { li.classList.remove('mirando'); li.querySelector('i').textContent = textos[n]; }, 900);
  }, 3000);
})();

