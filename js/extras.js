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
  // «Comprobar ahora» (o tocar los engranajes de arriba): se repasan todas seguidas y los engranajes corren
  let repasando = false;
  function repasa() {
    if (repasando) return; repasando = true; $('monitor').classList.add('repasando');
    const eng = document.querySelector('[data-ritmo-scroll]'); if (eng && eng.obj3d) { eng.obj3d.ritmo(7); eng.obj3d.impulso(); }
    lineas.forEach((li, n) => {
      setTimeout(() => { li.classList.add('mirando'); li.querySelector('i').textContent = 'comprobando…'; }, n * 380);
      setTimeout(() => { li.classList.remove('mirando'); li.querySelector('i').textContent = textos[n]; }, n * 380 + 700);
    });
    setTimeout(() => { repasando = false; quedan = 3599; reloj(); $('monitor').classList.remove('repasando'); if (eng && eng.obj3d) eng.obj3d.ritmo(1); }, lineas.length * 380 + 800);
  }
  $('monYa')?.addEventListener('click', repasa);
  document.addEventListener('obj3d:clic', (e) => {
    if (!e.target.matches('[data-ritmo-scroll]')) return;
    $('monitor').scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(repasa, 700);
  });
  // cada 3 s se repasa una línea: «comprobando…» y vuelve a verde
  setInterval(() => {
    if (!visible || repasando) return;
    const n = giro++ % lineas.length, li = lineas[n];
    li.classList.add('mirando'); li.querySelector('i').textContent = 'comprobando…';
    setTimeout(() => { li.classList.remove('mirando'); li.querySelector('i').textContent = textos[n]; }, 900);
  }, 3000);
})();


// ---------- seguridad: las capas del escudo (se encienden solas una tras otra; al tocar una, se explica) ----------
(() => {
  const capas = [...document.querySelectorAll('.capa')]; if (!capas.length) return;
  const tarjetas = [...document.querySelectorAll('.capa-c')], info = $('capaInfo'), boveda = $('boveda');
  let actual = -1, quieta = false, visible = false;
  function enciende(n, porMano) {
    actual = n;
    for (const el of [...capas, ...tarjetas]) el.classList.toggle('activa', Number(el.dataset.capa) === n);
    const t = tarjetas[n]; if (!t) return;
    boveda.style.setProperty('--k', getComputedStyle(t).getPropertyValue('--k'));
    const esc = boveda.querySelector('.obj3d'); if (esc && esc.obj3d) { esc.obj3d.luz(getComputedStyle(t).getPropertyValue('--k').trim()); if (porMano) esc.obj3d.impulso(); }
    info.innerHTML = `<b>${t.querySelector('h3').textContent}</b><span>${t.querySelector('p').textContent}</span>`;
    info.classList.remove('entra'); void info.offsetWidth; info.classList.add('entra');
  }
  for (const el of [...capas, ...tarjetas]) {
    const n = Number(el.dataset.capa);
    el.addEventListener('pointerenter', () => { quieta = true; enciende(n); });
    el.addEventListener('focus', () => { quieta = true; enciende(n); });
    el.addEventListener('click', () => { quieta = true; enciende(n, true); });
    el.addEventListener('pointerleave', () => { quieta = false; });
  }
  enciende(0);
  // tocar el escudo pasa a la capa siguiente
  let pausa = 0;
  boveda.addEventListener('obj3d:clic', () => { quieta = true; clearTimeout(pausa); pausa = setTimeout(() => { quieta = false; }, 6000); enciende((actual + 1) % capas.length); });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: .3 }).observe(boveda);
  if (!reducido) setInterval(() => { if (visible && !quieta) enciende((actual + 1) % capas.length); }, 3200);
})();
