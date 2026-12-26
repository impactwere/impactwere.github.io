/* La calle de toda la web: el paso de un edificio a otro, el reloj de la relojería, las escenas que siguen a lo que se lee y el mapa del pie.
   El dibujo y las animaciones están en css/barrio.css y los renders, en 3d/barrio.py. No se guarda nada. */
(() => {
  const q = (s, d = document) => [...d.querySelectorAll(s)];

  // ---------- vídeos sin sonido que se enseñan solos ----------
  // empiezan al verse y paran al irse; si alguien los para, se quedan parados. Con menos movimiento o ahorro de datos, solo con su botón
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) for (const v of q('video[data-sola]')) {
    let mio = false;
    v.addEventListener('pause', () => { if (!mio && !v.ended) ojo.disconnect(); });
    const ojo = new IntersectionObserver(([e]) => { mio = !e.isIntersecting; if (mio) v.pause(); else if (!v.ended) v.play().catch(() => {}); }, { threshold: .55 });
    ojo.observe(v);
  }

  // ---------- de una página a otra ----------
  // la calle solo corre de lado si se está viendo: quien se va habiendo bajado pasa directo a la portada nueva
  const portada = document.querySelector('.b-hero, #inicio');
  addEventListener('pageswap', (e) => {
    if (!e.viewTransition || !portada) return;
    if (portada.getBoundingClientRect().bottom < innerHeight * .55 || (portada.id === 'inicio' && scrollY > innerHeight * .3)) raiz.classList.add('sin-calle');
  });
  addEventListener('pageshow', () => raiz.classList.remove('sin-calle'));   // al volver atrás, la página sigue como estaba
  // la foto de cada edificio se pide al acercarse a su enlace, para que esté puesta al llegar
  const FOTO = { servicios: 'servicios', plantillas: 't-gimnasio', mantenimiento: 'mantenimiento', seguridad: 'seguridad', calidad: 'calidad', contratar: 'contratar', nosotros: 'nosotros' };
  const dePie = matchMedia('(max-width:760px),(max-width:1100px) and (orientation:portrait)'), pedidas = new Set();
  const pide = (a) => {
    const f = FOTO[a?.dataset?.p]; if (!f || pedidas.has(f)) return; pedidas.add(f);
    const r = `/render/barrio/${f}`, i = new Image(), s = document.createElement('source'); i.fetchPriority = 'low';
    const una = f[1] === '-' ? '' : dePie.matches ? '-m' : '-2000';      // la misma que elegirá la página: en AVIF si el navegador lo abre
    s.type = 'image/avif'; s.srcset = !una ? `${r}.avif` : dePie.matches ? `${r}-m.avif 1240w, ${r}-m2.avif 1800w` : `${r}-1200.avif 1200w, ${r}-2000.avif 2000w, ${r}.avif 2600w`;
    if (una) s.sizes = dePie.matches ? 'clamp(384px, calc((100svh - 412px - 30vw)*3.14), max(160vw, min(218vw, 106svh)))' : 'max(65vw, min(73vw, 124svh))';
    document.createElement('picture').append(s, i); i.src = `${r}${una}.webp`;
  };
  if (!navigator.connection?.saveData) {
    for (const s of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(s, (e) => pide(e.target.closest?.('a[data-p]')), { passive: true });
    $('bMenu')?.addEventListener('click', () => q('#menu a[data-p]').forEach(pide));   // en el teléfono, al abrir el menú
  }

  // ---------- el reloj de la relojería da la hora de verdad ----------
  const reloj = document.querySelector('.b-reloj');
  if (reloj) {
    const [h, m] = reloj.children;
    const hora = () => { const d = new Date(), min = d.getMinutes() + d.getSeconds() / 60; h.style.rotate = `${(d.getHours() % 12 + min / 60) * 30}deg`; m.style.rotate = `${min * 6}deg`; };
    hora(); setInterval(hora, 10000);
  }

  // una vez por fotograma como mucho, al bajar y al cambiar el tamaño
  const alBajar = (f) => { let pend = false; const v = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; f(); }); } }; addEventListener('scroll', v, { passive: true }); addEventListener('resize', v); f(); };

  // ---------- los apartados de la página: salen de la cabecera al dejar atrás la portada y dicen por dónde vas ----------
  const cajon = document.querySelector('.b-indice');
  if (cajon && portada) {
    const caja = cajon.firstElementChild, va = q('a', caja), sitios = va.map((a) => document.querySelector(a.hash)), final = document.querySelector('.cierre-pag, footer');
    let fuera = false, cual = -1;
    alBajar(() => {
      const f = portada.getBoundingClientRect().bottom < innerHeight * .4 && !(final?.getBoundingClientRect().top < innerHeight * .55);
      let n = -1; sitios.forEach((s, i) => { va[i].hidden = s.hidden; if (!s.hidden && s.getBoundingClientRect().top < innerHeight * .4) n = i; });
      if (f !== fuera) { fuera = f; cajon.classList.toggle('sale', f); document.body.classList.toggle('con-cajon', f); }
      if (n === cual) return;
      va[cual]?.removeAttribute('aria-current'); cual = n; if (n < 0) return;
      va[n].setAttribute('aria-current', 'location');
      caja.scrollTo({ left: va[n].offsetLeft - (caja.clientWidth - va[n].offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    });
  }

  // ---------- las escenas que siguen a lo que se lee: los cerrojos de Seguridad y el local de Contratar ----------
  for (const fig of q('[data-sigue]')) {
    const pasos = q(fig.dataset.sigue); if (!pasos.length) continue;
    const fotos = q('img', fig), pon1 = (n) => fotos.forEach((f, i) => f.classList.toggle('puesta', i === Math.min(n, fotos.length - 1)));
    const mas = fotos.length > pasos.length ? 1 : 0;   // con una foto de más, la primera es «antes de empezar»
    const [cuenta, dice] = q('figcaption > *', fig);
    alBajar(() => { let n = -1; pasos.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .62) n = i; }); pon1(Math.max(0, n + mas));
      // donde la cámara no acompaña (en el móvil se queda arriba), «1 de 7» no diría nada: se deja su rótulo
      if (cuenta && n >= 0 && getComputedStyle(fig).position === 'sticky') { cuenta.textContent = `${n + 1} de ${pasos.length}`; dice.textContent = pasos[n].querySelector('h2,h3').textContent; }
    });
  }

  // ---------- el mapa del pie: en el teléfono se desliza y empieza por el edificio en el que estás ----------
  const mapa = document.querySelector('.b-mapa'), aqui = mapa?.querySelector('[aria-current]');
  if (aqui) { const pon2 = () => { mapa.scrollLeft = aqui.offsetLeft - (mapa.clientWidth - aqui.offsetWidth) / 2; }; pon2(); addEventListener('resize', pon2); }
})();
