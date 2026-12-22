/* La calle de toda la web: el viaje de un edificio a otro al cambiar de página, el anochecer al bajar y las escenas que se encienden.
   El dibujo está en css/barrio.css y los renders, en 3d/barrio.py. No se guarda nada: de dónde se viene lo dice el propio navegador. */
(() => {
  const q = (s, d = document) => [...d.querySelectorAll(s)];
  const entre = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const suave = (x) => x * x * (3 - 2 * x);
  const heroe = document.querySelector('.b-hero'), plano = document.querySelector('.b-hero .c-plano, #calle .c-plano');

  // ---------- el viaje: metros de cada página en la calle (los edificios, en CALLE_ENTERA de 3d/barrio.py) ----------
  const TIENDA = (i) => 51.7 + 7 * i;   // el centro de cada local de la fila, en el orden de js/comun.js
  const DONDE = { index: 0, servicios: 32.4, plantillas: TIENDA(0), mantenimiento: 178.7, seguridad: 196.9, calidad: 214.7, contratar: 230.4, nosotros: 246.1,
    'asistente-whatsapp': 32.4, 'web-gimnasios': TIENDA(0), 'diseno-web-guadalajara': TIENDA(2), 'web-peluquerias': TIENDA(3), 'web-clinicas': TIENDA(8), 'tienda-online': TIENDA(14) };
  // la calle entera, a 24 píxeles por metro y en siete trozos de 48 m: de una pieza tardaba medio segundo en prepararse y el viaje se perdía
  const TIRA = { desde: -42, ppm: 24, mide: 48, fotos: [0, 1, 2, 3, 4, 5, 6].map((i) => `/render/barrio/tira-${i}.webp`) };
  const FURGO = '/render/barrio/furgo.webp';
  const pagina = (ruta) => ruta.replace(/^\//, '').replace(/\.html$/, '') || 'index';
  const lista = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  const llega = () => { raiz.classList.remove('viajando', 'anda'); if (plano) { plano.style.transform = ''; plano.style.opacity = ''; } dispatchEvent(new Event('iw-llega')); };

  async function viaja() {
    let origen; try { origen = DONDE[pagina(new URL(document.referrer).pathname)]; } catch { return; }
    const destino = plano ? Number(heroe?.dataset.x ?? DONDE[pagina(location.pathname)]) : NaN, lejos = Math.abs(destino - origen);
    if (!(lejos > 3) || scrollY > 40 || innerWidth < 1) return;
    const dir = Math.sign(destino - origen);
    const u = plano.offsetHeight / 12.9, dura = Math.min(1500, 720 + lejos * 3.4), zoom = Math.min(.52, lejos / 260);
    // los trozos por los que pasa la cámara, empezando por el del edificio de salida; con los que se ven allí ya se puede arrancar
    const trozos = [], aqui = innerWidth / u / 2 + 3, cabe = aqui / (1 - zoom), trozo = (x) => Math.min(TIRA.fotos.length - 1, Math.max(0, Math.floor((x - TIRA.desde) / TIRA.mide)));
    const pide = (i) => { trozos[i] ??= { listo: 0 }; return trozos[i].pide ??= lista(TIRA.fotos[i]).then((f) => { trozos[i].foto = f; }).finally(() => { trozos[i].listo = 1; }); };
    const salida = []; for (let i = trozo(origen - aqui); i <= trozo(origen + aqui); i++) salida.push(pide(i));
    const furgo = await Promise.race([Promise.all([lista(FURGO), ...salida]).then(([f]) => f, () => null), espera(420)]);
    if (!furgo) return;   // si no estaban ya en el navegador, se llega sin viaje: nunca se hace esperar
    for (let i = trozo(origen); i !== trozo(destino + dir * cabe) + dir; i += dir) pide(i).catch(() => {});
    const cv = document.createElement('canvas'), cx = cv.getContext('2d');
    cv.className = 'viaje'; cv.setAttribute('aria-hidden', 'true'); plano.before(cv);
    const W = cv.width = innerWidth, H = cv.height = Math.ceil(12.9 * u); cv.style.height = `${H}px`;
    const foto = plano.querySelector('img[fetchpriority]') || plano.querySelector('img');
    plano.style.transformOrigin = '50% 100%';
    await new Promise((fin) => {
      let t0 = 0, antes = 0;
      requestAnimationFrame(function paso(t) {
        t0 ||= t; if (trozos.some((x) => !x.listo && x.falta)) t0 += t - antes; antes = t;   // si un trozo no ha llegado, la cámara lo espera
        const k = entre(t - t0, 0, dura), e = k * k * k * (k * (k * 6 - 15) + 10), px = u * (1 - zoom * Math.sin(Math.PI * k) ** 1.4);
        const cam = origen + (destino - origen) * e, ve = W / px;
        cx.clearRect(0, 0, W, H);
        for (let i = trozo(cam - ve / 2); i <= trozo(cam + ve / 2); i++) {
          const x = Math.round(W / 2 + (TIRA.desde + i * TIRA.mide - cam) * px), f = trozos[i]?.foto;   // bordes en píxeles enteros: no se ve la junta
          if (f) cx.drawImage(f, x, H - 12.9 * px, Math.round(W / 2 + (TIRA.desde + i * TIRA.mide + f.width / TIRA.ppm - cam) * px) - x, 12.9 * px);
          else { pide(i).catch(() => {}); trozos[i].falta = 1; }
        }
        // la furgoneta va siempre un poco más deprisa que la cámara: entra por detrás y sale por delante
        const fx = dir * (ve + 6) * (suave(k) - .5);
        const an = 5.4 * px, al = an * furgo.height / furgo.width;
        cx.save(); cx.translate(W / 2 + fx * px, H - 1.5 * px); cx.scale(dir, 1); cx.drawImage(furgo, -an / 2, -al, an, al); cx.restore();
        if (k > .5) { plano.style.transform = `translate3d(${((destino - cam) * px).toFixed(1)}px,0,0) scale(${(px / u).toFixed(4)})`; plano.style.opacity = foto.complete ? suave(entre(k, .55, .82)).toFixed(3) : 0; }
        raiz.classList.add('anda');   // ya hay calle: la página de antes puede irse
        if (k < 1) requestAnimationFrame(paso); else fin();
      });
    });
    await Promise.race([foto.decode().catch(() => {}), espera(4000)]);
    llega(); plano.style.transformOrigin = '';
    if (cv.animate) await cv.animate({ opacity: [1, 0] }, 140).finished.catch(() => {}); cv.remove();
  }
  if (raiz.classList.contains('viajando')) viaja().catch(() => {}).finally(() => { if (raiz.classList.contains('viajando')) llega(); });
  // para el siguiente viaje, la tira se pide cuando ya no hay nada que hacer (y nunca si se ha pedido ahorrar datos)
  if (!reducido && !navigator.connection?.saveData) trasIntro(() => addEventListener('load', () => setTimeout(() => (self.requestIdleCallback || setTimeout)(() => { for (const s of [...TIRA.fotos, FURGO]) new Image().src = s; }, { timeout: 4000 }), 1200)));

  // ---------- al bajar, anochece ----------
  const puesto = new WeakMap();
  const pon = (e, k, v) => { let c = puesto.get(e); if (!c) puesto.set(e, c = {}); if (c[k] !== v) { c[k] = v; e.style[k] = v; } };
  if (heroe) {
    const [, cieloT, cieloN] = q('.c-cielo i', heroe), [sol, luna] = q('.c-astro', heroe), velo = heroe.querySelector('.c-velo'); let noches = q('.c-noche', heroe), pend = false;
    const pinta = () => {
      pend = false; const alto = heroe.offsetHeight, p = entre(scrollY, 0, alto), tarde = suave(entre(p, .05, .26)), noche = suave(entre(p, .2, .5));
      pon(cieloT, 'opacity', tarde.toFixed(3)); pon(cieloN, 'opacity', noche.toFixed(3)); pon(luna, 'opacity', noche.toFixed(3)); pon(velo, 'opacity', noche.toFixed(3));
      for (const n of noches) pon(n, 'opacity', Math.max(.004, noche).toFixed(3));   // nunca cero: así está dibujada antes de hacer falta y no hay parón
      pon(sol, 'transform', `translateY(${(entre(p, .02, .3) * 62).toFixed(1)}vh)`); pon(luna, 'transform', `translateY(${((1 - suave(entre(p, .24, .6))) * 50 + p * 60).toFixed(1)}vh)`);
      heroe.classList.toggle('de-noche', noche > .34);
      document.body.classList.toggle('en-calle', scrollY < alto - 90);
    };
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(pinta); } }, { passive: true }); addEventListener('resize', pinta); pinta();
    // la noche se pide cuando el día ya está puesto; si se empieza a bajar antes, en el acto
    let pedida = false;
    const pide = () => { if (pedida) return; pedida = true; q('img[data-src]', heroe).forEach((i) => { const s = i.previousElementSibling; if (s?.matches('source')) s.srcset = s.dataset.srcset; if (i.dataset.srcset) { i.sizes = i.dataset.sizes; i.srcset = i.dataset.srcset; } i.src = i.dataset.src; i.removeAttribute('data-src'); }); };   // las de Plantillas llevan loading=lazy: solo se piden las cercanas
    const primera = heroe.querySelector('.c-plano img[fetchpriority]') || heroe.querySelector('.c-plano img');
    Promise.race([primera ? primera.decode().catch(() => {}) : 0, espera(2500)]).then(() => (self.requestIdleCallback || setTimeout)(pide, { timeout: 1500 }));
    addEventListener('scroll', pide, { once: true, passive: true });
  }

  // ---------- el reloj de la relojería da la hora de verdad ----------
  const reloj = document.querySelector('.b-reloj');
  if (reloj) {
    const [h, m] = reloj.children;
    const hora = () => { const d = new Date(), min = d.getMinutes() + d.getSeconds() / 60; h.style.rotate = `${(d.getHours() % 12 + min / 60) * 30}deg`; m.style.rotate = `${min * 6}deg`; };
    hora(); setInterval(hora, 10000);
  }

  // ---------- las escenas que siguen a lo que se lee: los cerrojos de Seguridad y el local de Contratar ----------
  for (const fig of q('[data-sigue]')) {
    const pasos = q(fig.dataset.sigue); if (!pasos.length) continue;
    const fotos = q('img', fig), pon1 = (n) => fotos.forEach((f, i) => f.classList.toggle('puesta', i === Math.min(n, fotos.length - 1)));
    const mas = fotos.length > pasos.length ? 1 : 0;   // con una foto de más, la primera es «antes de empezar»
    const mira = () => { let n = -1; pasos.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .62) n = i; }); pon1(Math.max(0, n + mas)); };
    let pend = false; addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; mira(); }); } }, { passive: true }); mira();
  }

  // ---------- cada escena se enciende al llegar (en la portada lo hace js/calle.js) ----------
  if (!document.getElementById('calle')) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vista'); io.unobserve(e.target); } }), { threshold: .2 });
    q('.c-luz').forEach((e) => io.observe(e));
  }

  // ---------- el mapa del pie: en el teléfono se desliza y empieza por el edificio en el que estás ----------
  const mapa = document.querySelector('.b-mapa'), aqui = mapa?.querySelector('[aria-current]');
  if (aqui) { const pon2 = () => { mapa.scrollLeft = aqui.offsetLeft - (mapa.clientWidth - aqui.offsetWidth) / 2; }; pon2(); addEventListener('resize', pon2); }
})();
