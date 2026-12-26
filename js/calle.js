/* La portada (index.html): la calle que va de las 10:00 a la mañana siguiente y el nombre del visitante puesto en ella.
   El recorrido lo manda el scroll (aquí solo se escriben variables CSS; el dibujo está en css/calle.css). El nombre no se guarda
   ni se envía: vive en esta página y, si pide la demo, pasa al mensaje de Nosotros tras la almohadilla de la dirección (nosotros.html#contacto?negocio=…),
   la parte que el navegador no manda al servidor. */
(() => {
  const calle = document.getElementById('inicio'), escena = document.getElementById('calle');
  if (!calle || !escena) return;
  const q = (s, d = document) => [...d.querySelectorAll(s)];
  const entre = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const suave = (x) => x * x * (3 - 2 * x);

  // ---------- el nombre del negocio: rótulo, furgoneta, panel, móvil y enlaces ----------
  const campoN = document.getElementById('miNombre'), forma = document.getElementById('miForma');
  const rotulos = q('.c-rotulo'), textos = q('[data-minombre]');
  const enlaces = q('a[href$="nosotros.html#contacto"]');
  function ajusta() {
    for (const r of rotulos) {
      const s = r.firstElementChild, alto = r.clientHeight * .7, ancho = r.clientWidth * .9;
      s.style.fontSize = `${alto}px`; const real = s.offsetWidth; if (real > ancho) s.style.fontSize = `${Math.max(7, alto * ancho / real)}px`;
    }
  }
  const limpia = (t) => t.replace(/[<>\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 26);
  function nombra() {
    const n = limpia(campoN.value);
    window.miNegocio = n;
    for (const t of textos) t.textContent = n || 'Tu negocio';
    const cab = document.getElementById('negocio');
    if (cab && typeof DEMOS === 'object') cab.textContent = n || DEMOS[plantillaActiva].titulo;
    for (const a of enlaces) a.setAttribute('href', `nosotros.html#contacto${n ? `?negocio=${encodeURIComponent(n)}` : ''}`);
    ajusta();
  }
  campoN.addEventListener('input', nombra);
  // un enlace puede traer el nombre puesto: impactwere.com/#negocio=Peluquería Marta
  function trae() { const n = limpia(new URLSearchParams(location.hash.slice(1)).get('negocio') || ''); if (n) { campoN.value = n; nombra(); } }
  trae(); addEventListener('hashchange', trae);
  if (campoN.value) nombra();   // el navegador a veces recuerda lo escrito al volver atrás

  // ---------- el día pasa con el scroll ----------
  // cada valor va directo a su elemento, y solo si cambia: con variables puestas en la sección, el navegador rehacía el estilo de
  // la calle entera en cada fotograma (15-20 ms). El dibujo de partida, el de las 10:00, está en css/calle.css
  const puesto = new WeakMap();
  const pon = (e, k, v) => { let c = puesto.get(e); if (!c) puesto.set(e, c = {}); if (c[k] !== v) { c[k] = v; if (k[0] === '-') e.style.setProperty(k, v); else e.style[k] = v; } };
  const uno = (s) => escena.querySelector(s), [, cieloT, cieloN] = q('.c-cielo i', escena), [sol, luna] = q('.c-astro', escena);
  const plano = uno('.c-plano'), capaT = uno('.c-tarde'), capaN = uno('.c-noche0'), velo = uno('.c-velo'), deDia = uno('.c-de-dia'), son = uno('.c-son');
  const genteD = q('.c-gente .dia', escena), genteT = q('.c-gente .tarde', escena);
  const reloj = document.getElementById('reloj'), charla = q('#charla li');
  let esperas = [], hablando = false, pintado = -1, luces = null;
  function habla(si) {
    if (si === hablando) return; hablando = si; esperas.forEach(clearTimeout); esperas = [];
    charla.forEach((li, i) => { if (si) esperas.push(setTimeout(() => li.classList.add('sale'), 1500 + i * 950)); else li.classList.remove('sale'); });
  }
  function enciende(si) {
    if (si === luces) return; luces = si;
    calle.classList.toggle('encendida', si); habla(si);
  }
  // hora de cada punto del recorrido (en minutos): la mañana y la tarde pasan deprisa y la noche se para a las 23:40
  const HORAS = [[0, 600], [.3, 1200], [.44, 1335], [.54, 1420], [1, 1420]];
  function hora(p) {
    const i = HORAS.findIndex(([x]) => x >= p) || 1, [x0, y0] = HORAS[Math.max(0, i - 1)], [x1, y1] = HORAS[Math.max(1, i)];
    const m = Math.round((y0 + (y1 - y0) * entre(p, x0, x1)) / 5) * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  }
  // ---------- se hace de noche: cada local baja su persiana a su hora y la gente se va a casa ----------
  // las persianas van de izquierda a derecha, dos por local: taller, dental, peluquería, el del visitante (cierra el último), bar, gimnasio y óptica
  const persianas = q('.c-persianas i', escena), CIERRA = [.13, .145, .17, .185, .23, .245, .295, .31, .26, .275, .2, .215, .15, .165];
  // quién · desde y hasta qué punto del recorrido · metros que anda · zancada. La madre y su hijo terminan antes de cruzar
  const GENTE = [['madre', .025, .31, 19, .9], ['nino', .03, .315, 19, .62], ['leo', .05, .27, 17, .9], ['vecino', .09, .3, 11, .9], ['abuela', .06, .34, -14, .7], ['ana', .14, .35, -17, .85], ['coche', .16, .34, 36, 0]]
    .map(([n, ...r]) => { const e = escena.querySelector(`.f-${n}`), v = (k) => Number(e.style.getPropertyValue(k)); return [e, v('--x'), v('--d'), v('--z'), ...r]; });
  function cierra(p) {
    persianas.forEach((e, i) => pon(e, '--k', suave(entre(p, CIERRA[i], CIERRA[i] + .045)).toFixed(3)));
    for (const [e, x0, d0, z0, a, b, m, zancada] of GENTE) {
      const t = entre(p, a, b), acera = d0 > -5 || !zancada, cruza = acera ? 1 : entre(t, 0, .2);
      const andado = !zancada ? m * t * t * (1.6 - .6 * t) : acera ? m * t : cruza * 1.2 + m * entre(t, .16, 1);
      const d = acera ? d0 : d0 + cruza * 2.8, z = d > -3.4 && zancada ? .16 : z0, k = 44 / (44 + d);
      const salto = zancada ? Math.abs(Math.sin(Math.PI * (Math.abs(andado) + cruza * 2) / zancada)) * .05 : 0;
      // la misma cuenta que .c-gente div en css/calle.css (ahí, para la calle quieta)
      pon(e, 'transform', `translate3d(calc(${(18 + (x0 + andado) * k).toFixed(3)}*var(--u)),calc(${(k * (9.5 - z) - 12.25 - salto).toFixed(3)}*var(--u)),0) scale(${(k / (zancada ? 1.0732 : 1.121)).toFixed(4)})`);
      pon(e, 'visibility', t === 1 ? 'hidden' : '');
      if (zancada) e.classList.toggle('anda', t > 0 && salto < .03);      // al pisar, piernas abiertas; en el aire, juntas
    }
  }
  function pinta(p) {
    if (Math.abs(p - pintado) < .0004) return; pintado = p;
    const tarde = suave(entre(p, .07, .3)), noche = suave(entre(p, .34, .54));
    cierra(p);
    const T = tarde.toFixed(3), N = noche.toFixed(3), diaT = 1 - entre(p, .33, .42), nocheT = entre(p, .45, .54);   // un titular entra casi cuando sale el otro: en medio solo había cielo
    pon(cieloT, 'opacity', T); pon(capaT, 'opacity', T); pon(cieloN, 'opacity', N); pon(capaN, 'opacity', N); pon(velo, 'opacity', N);
    for (const e of genteD) pon(e, 'opacity', Math.min(1, 2 - tarde * 2).toFixed(3)); for (const e of genteT) pon(e, 'opacity', Math.min(1, tarde * 2).toFixed(3));
    pon(sol, 'opacity', 1 - entre(p, .12, .24));   // se apaga al llegar a los tejados: la calle es algo transparente y se vería a través de las casas
    pon(luna, 'opacity', entre(p, .575, .64));      // y la luna se enciende cuando ya ha salido por encima de ellos
    pon(sol, 'transform', `translateY(${(entre(p, .04, .36) * 62).toFixed(2)}vh)`); pon(luna, 'transform', `translateY(${((1 - suave(entre(p, .42, .66))) * 66).toFixed(2)}vh)`);
    pon(plano, 'transform', `scale(${(1 + suave(entre(p, .4, 1)) * .09).toFixed(4)})`);
    pon(deDia, 'opacity', diaT.toFixed(3)); pon(deDia, 'transform', `translateY(${((diaT - 1) * 18).toFixed(1)}px)`);
    pon(son, 'opacity', nocheT.toFixed(3)); pon(son, 'transform', `translateY(${((1 - nocheT) * 18).toFixed(1)}px)`);
    calle.classList.toggle('sin-forma', diaT < .5); forma.inert = diaT < .5;   // lo que no se ve tampoco coge el foco
    calle.classList.toggle('apagada', noche > .6 && p < .58);
    enciende(p > .58);
    const h = hora(p); if (reloj.textContent !== h) reloj.textContent = h; document.body.classList.toggle('en-calle', p < .985);
  }
  let largo = 1, arriba = 0, p = 0, vivo = false, antes = 0;
  function mide() {
    largo = Math.max(1, calle.offsetHeight - innerHeight); arriba = calle.offsetTop;
    const rot = plano.querySelector('.c-rotulo');
    pon(calle, '--rot', `${Math.round(plano.offsetHeight - rot.offsetTop)}px`);
    ajusta();
  }
  // el recorrido sigue al scroll con un poco de inercia: a saltos de rueda también anochece suave. Va por tiempo y no por
  // fotogramas, para que tarde lo mismo en un equipo lento que en una pantalla de 120 Hz
  function paso(t) {
    const meta = entre(scrollY - arriba, 0, largo); p += (meta - p) * (1 - Math.exp(-Math.min(100, Math.max(0, t - antes)) / 95)); antes = t;
    if (Math.abs(meta - p) < .0006) { p = meta; vivo = false; }
    pinta(p); if (vivo) requestAnimationFrame(paso);
  }
  const mueve = () => { if (!vivo) { vivo = true; antes = performance.now(); requestAnimationFrame(paso); } };

  if (reducido) {   // sin recorrido: una sola pantalla; el botón enciende la calle y ya está
    calle.classList.add('fija'); mide(); pinta(0);
    forma.addEventListener('submit', (e) => { e.preventDefault(); pinta(1); forma.inert = false; pon(deDia, 'opacity', '1'); pon(deDia, 'transform', 'none'); });
  } else {
    mide(); p = entre(scrollY - arriba, 0, largo); pinta(p);
    addEventListener('scroll', mueve, { passive: true });
    forma.addEventListener('submit', (e) => {
      e.preventDefault(); campoN.blur();
      const desde = scrollY, hasta = arriba + largo * .8, t0 = performance.now(), dura = 3200; let quieto = false;
      const para = () => { quieto = true; }; for (const t of ['wheel', 'touchstart', 'keydown']) addEventListener(t, para, { once: true, passive: true });
      requestAnimationFrame(function baja(t) {
        const k = Math.min(1, (t - t0) / dura); if (quieto) return;
        scrollTo({ top: desde + (hasta - desde) * (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), behavior: 'instant' });
        if (k < 1) requestAnimationFrame(baja);
      });
    });
  }
  addEventListener('resize', () => { mide(); if (!reducido) mueve(); });
  document.fonts?.ready.then(ajusta);

  // el ensayo: la primera vez que se dibuja algo nuevo (la persiana recortada, una foto a medio fundir) el navegador tiene que
  // preparar la tarjeta gráfica y se para (medido: tres parones de 0,7 s en el primer giro de rueda). Se dibuja todo antes, con la
  // página quieta y tan transparente que no se ve (.ensayo en css/calle.css); si ya se está bajando, no hace falta
  async function ensaya() {
    // las dos que van de fondo (persianas y gente de tarde) no son <img>: se esperan con una suelta
    const avif = primera.currentSrc.endsWith('.avif');      // si la foto ha llegado en AVIF, la gente también
    const fondos = ['persianas.webp', `gente-tarde.${avif ? 'avif' : 'webp'}`].map((n) => { const i = new Image(); i.src = `render/calle/${n}`; return i; });
    await Promise.all([...q('.c-plano img', escena), ...fondos].map((i) => i.decode().catch(() => {})));
    if (reducido || p > 0) return;
    calle.classList.add('ensayo');   // seis fotogramas y no un tiempo: con el equipo cargado, un tiempo puede pasar sin que se dibuje nada
    for (let i = 0; i < 6 && !p; i++) await new Promise(requestAnimationFrame);
    calle.classList.remove('ensayo');
  }
  // las otras horas de la calle se piden cuando la primera imagen ya está puesta y el navegador, libre; con tope, porque en un equipo
  // agobiado ese momento puede no llegar. Si se empieza a bajar antes, en el acto
  let pedida = false;
  const pide = () => { if (pedida) return; pedida = true; calle.classList.add('lista'); q('.c-plano img[data-src]', escena).forEach((i) => {
    q('source', i.parentNode).forEach((s) => { s.srcset = s.dataset.srcset; }); i.src = i.dataset.src; i.removeAttribute('data-src');
  }); ensaya(); };
  const primera = escena.querySelector('.c-dia img');
  Promise.race([primera.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]).then(() => trasIntro(() => (self.requestIdleCallback || setTimeout)(pide, { timeout: 1500 })));
  for (const t of ['scroll', 'submit']) addEventListener(t, pide, { once: true, passive: true });

  // ---------- cada escena se enciende al llegar ----------
  // una escena se enciende cuando sus dibujos han llegado (o a los 2,5 s): si no, el nombre salía solo en la pared, sin la furgoneta
  const dibujada = (e) => Promise.race([Promise.all([...e.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })), new Promise((r) => { setTimeout(r, 2500); })]);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); dibujada(e.target).then(() => { e.target.classList.add('vista'); ajusta(); }); } }), { threshold: .3 });
  q('.c-luz').forEach((e) => io.observe(e));
  // sus dibujos se piden una pantalla antes: en el teléfono se llegaba con el dedo a un escaparate a oscuras
  const pronto = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { pronto.unobserve(e.target); q('img', e.target).forEach((i) => { i.loading = 'eager'; }); } }), { rootMargin: '100% 0px' });
  q('.c-luz').forEach((e) => pronto.observe(e));

  // ---------- el escaparate y la trastienda siguen al oficio que se está viendo ----------
  const enlaceE = document.getElementById('escEnlace'), fotoE = document.getElementById('escFoto'), pieE = document.getElementById('escPie'), altaE = document.getElementById('escAlta');
  const semana = document.getElementById('semana'), DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  let puesta = fotoE.getAttribute('src');
  function escaparate(k) {
    const o = PLANTILLAS[k], ruta = `previa/${o.video}.webp`;
    enlaceE.href = pieE.href = o.web; enlaceE.setAttribute('aria-label', `Abrir la web de ejemplo: ${o.nombre.toLowerCase()}`);
    pieE.textContent = `Abre esta web de ejemplo: ${o.nombre.toLowerCase()}`;
    if (ruta === puesta) return; puesta = ruta;
    const n = new Image(), alta = `previa/${o.video}-m1.webp`; n.src = matchMedia(altaE.media).matches ? alta : ruta;   // si mientras carga se elige otro oficio, esta ya no se pone
    n.decode().then(() => { if (ruta !== puesta) return; fotoE.classList.add('fuera'); setTimeout(() => { if (ruta !== puesta) return; altaE.srcset = alta; fotoE.src = ruta; fotoE.classList.remove('fuera'); }, reducido ? 0 : 420); }).catch(() => {});
  }
  function agenda(k) {
    const [, linea] = DEMOS[k].panel, texto = linea.toLowerCase();
    const d = Math.max(0, DIAS.findIndex((x) => texto.includes(x))), h = Number((/(\d{1,2}):\d\d/.exec(linea) || [0, 10])[1]);
    let s = ORDEN.indexOf(k) * 7 + 3; const azar = () => (s = (s * 73 + 41) % 997) / 997;   // siempre la misma semana para cada oficio
    let html = DIAS.map((x, i) => `<span style="grid-column:${i + 1}">${x[0].toUpperCase()}${x.slice(1, 3)}</span>`).join('');
    DIAS.forEach((_, i) => { for (let f = 0; f < 14;) { const dura = 1 + Math.floor(azar() * 2.4), toca = i === d && f < h - 9 + 4 && f + dura > h - 9 - 1; if (azar() < .5 && !toca && f + dura <= 14) html += `<i style="grid-column:${i + 1};grid-row:${f + 2}/span ${dura}"></i>`; f += dura; } });
    const f = Math.min(10, Math.max(0, h - 9)), col = Math.min(4, d);
    semana.innerHTML = `${html}<p class="nueva" style="grid-column:${col + 1}/span 2;grid-row:${f + 2}/span 4;margin-block:0"></p>`;
    semana.lastElementChild.textContent = linea;
  }
  addEventListener('iw-oficio', (e) => { escaparate(e.detail); agenda(e.detail); });
  if (typeof DEMOS === 'object') { escaparate(plantillaActiva); agenda(plantillaActiva); }

  // ---------- el amanecer: al llegar, sube la persiana del visitante y el robot saluda ----------
  const alba = document.querySelector('.c-amanecer');
  if (!reducido) {
    alba.classList.add('cerrada');
    // se mira el rótulo y no la calle entera, que en el teléfono es mucho más ancha que la pantalla
    new IntersectionObserver((es, o) => {
      if (!es.at(-1).isIntersecting) return; o.disconnect(); alba.classList.remove('cerrada');
      setTimeout(() => { if (typeof TIRAS === 'object' && TIRAS.robot) pasaTira(alba.querySelector('.alba'), 'robot', 3).catch(() => {}); }, 1900);
    }, { threshold: .9, rootMargin: '0px 0px -14% 0px' }).observe(alba.querySelector('.c-rotulo'));
  }

  // ---------- la ronda: el farol recorre la calle con el scroll; con ratón, lo llevas tú ----------
  const ronda = document.getElementById('ronda'), farol = ronda.querySelector('.c-plano');
  let raton = false, pend = false;
  const luzEn = (x, y) => { ronda.style.setProperty('--lx', `${x.toFixed(1)}%`); ronda.style.setProperty('--ly', `${y.toFixed(1)}%`); };
  function pasa() {
    pend = false; if (raton) return;
    const r = ronda.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const f = farol.getBoundingClientRect(), k = entre(innerHeight * .75 - r.top, 0, r.height * .95);
    luzEn((innerWidth * (.06 + .88 * k) - f.left) / f.width * 100, 62 - Math.sin(k * Math.PI) * 6);
  }
  if (reducido) luzEn(50, 58);
  else {
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(pasa); } }, { passive: true }); pasa();
    if (fino) {
      ronda.addEventListener('pointermove', (e) => { const f = farol.getBoundingClientRect(); raton = true; luzEn((e.clientX - f.left) / f.width * 100, Math.max(24, (e.clientY - f.top) / f.height * 100)); }, { passive: true });
      ronda.addEventListener('pointerleave', () => { raton = false; pasa(); });
    }
  }
})();
