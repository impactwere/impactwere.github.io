/* La calle de los cinco fallos (nightwere.html): quien entra lleva la luz. Con el ratón, la luz lo sigue; en el teléfono la calle se desliza y la luz
   va en el centro; con el teclado, va al sitio que tiene el foco. Aquí se mueve la luz y se cuentan los hallazgos: lo demás es css/fallos.css.
   Dos capas que se mueven a la vez, una para allá y otra para acá (como en la ronda): no se repinta nada.
   Sin este guion se ve la calle encendida con los cinco marcados. Lo que dice cada uno sale del informe que hay debajo, en la misma página. */
(() => {
  const calle = $('nCalle'); if (!calle) return;
  const plano = $('nPlano'), luz = $('nLuz'), dentro = luz.firstElementChild, dice = $('nDice'), cuenta = $('nCuenta'), ver = $('nVer'), alEntrar = dice.innerHTML;
  const sitios = [...plano.querySelectorAll('.n-sitios li')], filas = [...$('nFilas').children];
  const tactil = matchMedia('(hover:none), (max-width:820px)');
  let W = 1, H = 1, R = 1, x = .5, y = .6, tx = .5, ty = .6, antes = 0, pide = 0, solo = 0;

  const mide = () => { W = plano.offsetWidth; H = plano.offsetHeight; R = luz.offsetWidth / 2; pinta(); };
  function pinta() {
    const a = x * W - R, b = y * H - R;
    luz.style.transform = `translate3d(${a}px,${b}px,0)`; dentro.style.transform = `translate3d(${-a}px,${-b}px,0)`;
  }
  function anda(t) {
    const k = reducido ? 1 : 1 - Math.exp(-Math.min(50, t - antes) / 95); antes = t;
    x += (tx - x) * k; y += (ty - y) * k; pinta();
    pide = Math.abs(tx - x) * W + Math.abs(ty - y) * H > .4 ? requestAnimationFrame(anda) : 0;
  }
  const ve = (a, b) => { tx = Math.min(1, Math.max(0, a)); ty = Math.min(.98, Math.max(.12, b)); if (!pide) { antes = performance.now(); pide = requestAnimationFrame(anda); } };
  const centro = (li) => { const b = li.firstElementChild; return [(li.offsetLeft + b.offsetWidth / 2) / W, (li.offsetTop + b.offsetHeight / 2) / H]; };
  const alMedio = () => ve((calle.scrollLeft + calle.clientWidth / 2) / W, .62);

  calle.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || solo) return;
    const r = plano.getBoundingClientRect(); ve((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  calle.addEventListener('scroll', () => { if (tactil.matches && !solo) alMedio(); }, { passive: true });

  const vistos = () => sitios.filter((s) => s.classList.contains('visto')).length;
  function acierta(li) {
    if (li.classList.contains('visto')) return;
    li.classList.add('visto'); ve(...centro(li));
    const i = sitios.indexOf(li), n = vistos(), txt = filas[i].querySelector('span');
    li.firstElementChild.setAttribute('aria-label', `Fallo ${i + 1}: ${txt.firstChild.textContent}`);
    dice.replaceChildren(txt.firstChild.cloneNode(true), `. ${txt.lastChild.textContent.split(/(?<=\.) /)[0]}`);
    dice.classList.remove('cambia'); void dice.offsetWidth; dice.classList.add('cambia');
    cuenta.textContent = `${n} de 5`;
    if (n === sitios.length) setTimeout(amanece, reducido ? 600 : 2600);
  }
  // los cinco: se hace de día y la calle está arreglada
  function amanece() {
    if (vistos() < sitios.length) return;
    solo = 0; calle.parentNode.classList.add('amanece'); ver.textContent = 'Buscar otra vez'; ver.disabled = false;
    dice.innerHTML = '<b>Los cinco, arreglados.</b> NightWere busca así cada noche, con una lista de ' + document.querySelector('[data-suma]').textContent + ' pruebas.';
  }
  function empieza() {
    calle.parentNode.classList.remove('amanece');
    for (const s of sitios) { s.classList.remove('visto'); s.firstElementChild.setAttribute('aria-label', s.dataset.nombre); }
    cuenta.textContent = '0 de 5'; ver.textContent = 'Enséñamelos'; dice.innerHTML = alEntrar;
  }
  const lleva = (li) => { if (calle.scrollWidth > calle.clientWidth + 4) calle.scrollTo({ left: centro(li)[0] * W - calle.clientWidth / 2, behavior: reducido ? 'instant' : 'smooth' }); ve(...centro(li)); };
  // la luz va sola a los que faltan, uno a uno
  async function ensena() {
    solo = 1; ver.disabled = true;
    for (const li of sitios) if (!li.classList.contains('visto')) {
      lleva(li); await new Promise((r) => setTimeout(r, reducido ? 60 : 900));
      if (!solo) return;
      acierta(li); await new Promise((r) => setTimeout(r, reducido ? 60 : 1700));
    }
  }
  for (const li of sitios) {
    li.dataset.nombre = li.firstElementChild.getAttribute('aria-label');
    li.firstElementChild.addEventListener('click', () => acierta(li));
    li.firstElementChild.addEventListener('focus', (e) => { if (e.target.matches(':focus-visible') && !solo) lleva(li); });
  }
  ver.addEventListener('click', () => (vistos() === sitios.length ? empieza() : ensena()));

  calle.parentNode.classList.add('juego'); $('nMando').hidden = false; empieza();
  new ResizeObserver(mide).observe(plano); mide();
  // en el teléfono los botones flotantes caen encima de la calle y taparían un fallo: se apartan mientras la tienen debajo (css/fallos.css)
  const muelle = $('muelle');
  if (muelle) new IntersectionObserver((es) => muelle.classList.toggle('en-calle', es.at(-1).isIntersecting), { rootMargin: '-82% 0px 0px 0px' }).observe(calle);
  // de entrada, la luz está sobre la tienda: se ve una casa y se entiende el juego
  if (tactil.matches) { calle.scrollLeft = W * .3 - calle.clientWidth / 2; alMedio(); } else { x = .14; y = .5; ve(.36, .6); }
})();
