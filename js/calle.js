/* La portada (index.html): la calle que va de las 10:00 a la mañana siguiente y el nombre del visitante puesto en ella.
   El recorrido lo manda el scroll (aquí solo se escriben variables CSS; el dibujo está en css/calle.css). El nombre no se guarda
   ni se envía: vive en esta página y, si pide la demo, pasa al formulario tras la almohadilla de la dirección (nosotros.html#contacto?negocio=…),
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
  const pon = (k, v) => calle.style.setProperty(k, v);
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
  const HORAS = [[0, 600], [.3, 1200], [.52, 1330], [.64, 1420], [1, 1420]];
  function hora(p) {
    const i = HORAS.findIndex(([x]) => x >= p) || 1, [x0, y0] = HORAS[Math.max(0, i - 1)], [x1, y1] = HORAS[Math.max(1, i)];
    const m = Math.round((y0 + (y1 - y0) * entre(p, x0, x1)) / 5) * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  }
  function pinta(p) {
    if (Math.abs(p - pintado) < .0004) return; pintado = p;
    const tarde = suave(entre(p, .07, .3)), noche = suave(entre(p, .34, .54));
    pon('--tarde', tarde.toFixed(3)); pon('--noche', noche.toFixed(3)); pon('--fin', suave(entre(p, .4, 1)).toFixed(3));
    pon('--baja', entre(p, .04, .36).toFixed(3)); pon('--sube', suave(entre(p, .42, .66)).toFixed(3));
    const diaT = 1 - entre(p, .3, .4), nocheT = entre(p, .52, .62);
    pon('--dia-t', diaT.toFixed(3)); pon('--noche-t', nocheT.toFixed(3));
    calle.classList.toggle('sin-forma', diaT < .5); forma.inert = diaT < .5;   // lo que no se ve tampoco coge el foco
    calle.classList.toggle('apagada', noche > .6 && p < .58);
    enciende(p > .58);
    reloj.textContent = hora(p); document.body.classList.toggle('en-calle', p < .985);
  }
  let largo = 1, arriba = 0, p = 0, vivo = false;
  function mide() {
    largo = Math.max(1, calle.offsetHeight - innerHeight); arriba = calle.offsetTop;
    const plano = escena.querySelector('.c-plano'), rot = plano.querySelector('.c-rotulo');
    pon('--rot', `${Math.round(plano.offsetHeight - rot.offsetTop)}px`);
    ajusta();
  }
  // el recorrido sigue al scroll con un poco de inercia: a saltos de rueda también anochece suave
  function paso() {
    const meta = entre(scrollY - arriba, 0, largo); p += (meta - p) * .16;
    if (Math.abs(meta - p) < .0006) { p = meta; vivo = false; }
    pinta(p); if (vivo) requestAnimationFrame(paso);
  }
  const mueve = () => { if (!vivo) { vivo = true; requestAnimationFrame(paso); } };

  if (reducido) {   // sin recorrido: una sola pantalla; el botón enciende la calle y ya está
    calle.classList.add('fija'); mide(); pinta(0);
    forma.addEventListener('submit', (e) => { e.preventDefault(); pinta(1); forma.inert = false; pon('--dia-t', 1); });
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

  // las otras horas de la calle se piden cuando la primera imagen ya está puesta
  const pide = () => q('.c-plano img[data-src]', escena).forEach((i) => {
    const s = i.previousElementSibling; if (s) s.srcset = s.dataset.srcset; i.sizes = i.dataset.sizes; i.srcset = i.dataset.srcset; i.src = i.dataset.src; i.removeAttribute('data-src');
  });
  const primera = escena.querySelector('.c-dia img');
  Promise.race([primera.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]).then(() => trasIntro(() => (self.requestIdleCallback || setTimeout)(pide)));

  // ---------- cada escena se enciende al llegar ----------
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vista'); io.unobserve(e.target); ajusta(); } }), { threshold: .3 });
  q('.c-luz').forEach((e) => io.observe(e));

  // ---------- el escaparate y la trastienda siguen al oficio que se está viendo ----------
  const enlaceE = document.getElementById('escEnlace'), fotoE = document.getElementById('escFoto'), pieE = document.getElementById('escPie');
  const semana = document.getElementById('semana'), DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  let puesta = fotoE.getAttribute('src');
  function escaparate(k) {
    const o = PLANTILLAS[k], ruta = `ejemplos/pantallas/${o.video}.jpg`;
    enlaceE.href = pieE.href = o.web; enlaceE.setAttribute('aria-label', `Abrir la web de ejemplo: ${o.nombre.toLowerCase()}`);
    pieE.textContent = `Abre esta web de ejemplo: ${o.nombre.toLowerCase()}`;
    if (ruta === puesta) return; puesta = ruta;
    const n = new Image(); n.src = ruta;   // si mientras carga se elige otro oficio, esta ya no se pone
    n.decode().then(() => { if (ruta !== puesta) return; fotoE.classList.add('fuera'); setTimeout(() => { if (ruta !== puesta) return; fotoE.src = ruta; fotoE.classList.remove('fuera'); }, reducido ? 0 : 420); }).catch(() => {});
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

  // ---------- el cine: al darle al vídeo, baja la luz de la plaza ----------
  const video = document.getElementById('presentaVideo'), publico = document.querySelector('.c-publico');
  if (video && publico) { video.addEventListener('playing', () => { publico.style.opacity = .35; }); for (const t of ['pause', 'ended']) video.addEventListener(t, () => { publico.style.opacity = ''; }); }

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
