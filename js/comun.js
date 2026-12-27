/* ImpactWere · código común a todas las páginas: datos de las plantillas, modo ahorro y menú. La calle va aparte, en js/barrio.js.
   Cada página añade el suyo (js/movil.js, js/plantillas.js, js/panel.js, js/contacto.js, js/extras.js). */
// ---------- configuración del grupo: cambiar aquí ----------
const CONFIG = { telefono: '699 41 63 66', whatsapp: '34699416366' }; // teléfono que se ve en la web y número de WhatsApp con prefijo, sin espacios ni +

const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = matchMedia('(pointer: fine)').matches;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const delAncla = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };   // con un enlace mal copiado (#%), como si no lo llevara
const raiz = document.documentElement;
const css = (v) => getComputedStyle(raiz).getPropertyValue(v).trim();
const ic = (f, extra = '') => `<i class="ic ${extra}" style="--i:url(/iconos/${f}.png)" aria-hidden="true"></i>`;

// ---------- las plantillas (una por sector) ----------
const PLANTILLAS = {
  gym: { nombre: 'Gimnasio', palabra: 'gimnasio', color: '--gym', icono: 'h04-01', quien: 'Para socios y para quien aún no lo es', video: 'gimnasio', web: 'https://impactwere.com/oficios-web/gimnasio/', que: 'su web, una visita pedida por el chat y el panel',
    orbita: ['h04-01', 'h04-02', 'h04-03', 'h04-05', 'h04-09', 'h04-10', 'h04-14', 'h04-15'],
    puntos: [['h02-01', 'Reservas de clases con plazas y lista de espera'], ['h03-01', 'Altas con pago por Bizum que confirma recepción'], ['h01-07', 'Clases que no se dan: avisa a los apuntados'], ['h02-15', 'Quién pregunta por la baja, apuntado para recepción']] },
  auto: { nombre: 'Autoescuela', palabra: 'autoescuela', color: '--auto', icono: 'h05-01', quien: 'Para alumnos y familias que preguntan', video: 'autoescuela', web: 'https://impactwere.com/autoescuela-web/', que: 'su web, una matrícula por el chat y el panel',
    orbita: ['h05-01', 'h05-02', 'h05-05', 'h05-06', 'h05-08', 'h05-09', 'h05-12', 'h05-16'],
    puntos: [['h05-01', 'Prácticas reservadas con su profesor'], ['h05-16', 'Teórico, exámenes y documentación'], ['h03-06', 'Bonos, saldo y matrícula al día'], ['h02-01', 'La oficina ve la agenda de cada profesor']] },
  rest: { nombre: 'Restaurante', palabra: 'restaurante', color: '--rest', icono: 'h06-01', quien: 'Para llenar mesas sin coger el teléfono', video: 'restaurante', web: 'https://impactwere.com/oficios-web/restaurante/', que: 'su web, una mesa reservada por el chat y el panel',
    orbita: ['h06-01', 'h06-03', 'h06-04', 'h06-05', 'h06-07', 'h06-08', 'h06-11', 'h06-16'],
    puntos: [['h06-13', 'Mesa para cuántos, qué día y a qué hora'], ['h06-12', 'Alergias anotadas para cocina'], ['h01-11', 'Lista de espera cuando un día está lleno'], ['h06-14', 'Menú del día y novedades que cambias tú']] },
  pelu: { nombre: 'Peluquería', palabra: 'peluquería', color: '--pelu', icono: 'h07-01', quien: 'Citas por servicio y por profesional', video: 'peluqueria', web: 'https://impactwere.com/oficios-web/peluqueria/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h07-01', 'h07-02', 'h07-03', 'h07-04', 'h07-06', 'h07-07', 'h07-13', 'h07-16'],
    puntos: [['h01-10', 'Huecos reales según lo que dura cada servicio'], ['h02-13', 'Con quién quiere la cita, o con cualquiera'], ['h01-03', 'Cambiar o anular sin llamar'], ['h07-14', 'La agenda del salón, por profesional']] },
  este: { nombre: 'Estética', palabra: 'centro de estética', color: '--este', icono: 'h09-01', quien: 'Citas por tratamiento y por profesional', video: 'estetica', web: 'https://impactwere.com/oficios-web/estetica/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-01', 'h09-02', 'h01-01', 'h02-01', 'h03-07', 'h03-08', 'h01-10', 'h01-15'],
    puntos: [['h01-10', 'Cada tratamiento con su duración real'], ['h02-13', 'Con quién quiere la cita, o con cualquiera'], ['h03-09', 'Bonos y ofertas que cambias tú'], ['h01-13', 'Embarazo, alergias o dudas de salud: a una persona']] },
  fisio: { nombre: 'Fisioterapia', palabra: 'clínica de fisio', color: '--fisio', icono: 'h09-03', quien: 'Sesiones, valoraciones y mutuas', video: 'fisioterapia', web: 'https://impactwere.com/oficios-web/fisioterapia/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-03', 'h09-04', 'h01-01', 'h02-01', 'h02-05', 'h01-10', 'h03-07', 'h01-14'],
    puntos: [['h02-01', 'Sesiones con el fisio que elijan, sin solapes'], ['h03-06', 'Precios, bonos y mutuas sin repetirlos'], ['h01-13', 'Dolor fuerte o caídas: siempre a una persona'], ['h02-15', 'Recordatorio la víspera, aprobado por ti']] },
  dental: { nombre: 'Clínica dental', palabra: 'clínica dental', color: '--dental', icono: 'h09-05', quien: 'Revisiones, limpiezas y urgencias', video: 'dental', web: 'https://impactwere.com/dental-web/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-05', 'h09-06', 'h01-01', 'h02-01', 'h02-05', 'h03-03', 'h01-10', 'h01-15'],
    puntos: [['h02-01', 'La agenda de cada doctor e higienista'], ['h03-03', 'Financiación y presupuestos, bien explicados'], ['h01-07', 'Dolor o un diente roto: pasa a la clínica'], ['h02-15', 'Revisiones y recordatorios sin llamar']] },
  vet: { nombre: 'Veterinaria', palabra: 'clínica veterinaria', color: '--vet', icono: 'h09-07', quien: 'Consultas, vacunas y urgencias', video: 'veterinaria', web: 'https://impactwere.com/oficios-web/veterinaria/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-07', 'h09-08', 'h01-01', 'h02-01', 'h01-07', 'h01-15', 'h01-10', 'h02-05'],
    puntos: [['h09-07', 'Consulta, vacuna o peluquería, con su veterinario'], ['h01-07', 'Urgencias: directas al teléfono de guardia'], ['h02-01', 'Cuándo toca vacuna o desparasitar'], ['h02-14', 'Perros, gatos y exóticos, cada uno a su sitio']] },
  clin: { nombre: 'Clínica', palabra: 'consulta', color: '--clin', icono: 'h09-09', quien: 'Podología, psicología, nutrición, logopedia', video: 'clinica', web: 'https://impactwere.com/oficios-web/clinica/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-09', 'h09-10', 'h01-01', 'h02-01', 'h02-06', 'h02-13', 'h01-10', 'h01-15'],
    puntos: [['h02-13', 'Cada especialista con su agenda'], ['h02-06', 'Nada de datos clínicos por el chat'], ['h01-04', 'Sesiones online cuando se pueda'], ['h01-13', 'Lo delicado, siempre a una persona']] },
  acad: { nombre: 'Academia', palabra: 'academia', color: '--acad', icono: 'h09-11', quien: 'Pruebas de nivel, grupos y precios', video: 'academia', web: 'https://impactwere.com/oficios-web/academia/', que: 'su web, una prueba de nivel pedida por el chat y el panel',
    orbita: ['h09-11', 'h09-12', 'h01-01', 'h02-01', 'h02-14', 'h03-13', 'h01-10', 'h01-16'],
    puntos: [['h09-11', 'Pruebas de nivel y clases de prueba'], ['h02-14', 'Grupos, horarios y precios sin repetirlos'], ['h03-13', 'Exámenes oficiales que preparáis'], ['h02-10', 'Bajas y devoluciones, a secretaría']] },
  opt: { nombre: 'Óptica', palabra: 'óptica', color: '--opt', icono: 'h09-13', quien: 'Graduación, lentillas y audición', video: 'optica', web: 'https://impactwere.com/oficios-web/optica/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-13', 'h09-14', 'h01-01', 'h02-01', 'h03-09', 'h01-07', 'h01-10', 'h01-14'],
    puntos: [['h09-14', 'Citas de graduación con el optometrista'], ['h01-07', '«¿Están mis gafas?», directo a una persona'], ['h01-10', 'Plazos de gafas y progresivas'], ['h03-09', 'Ofertas que cambias tú']] },
  taller: { nombre: 'Taller', palabra: 'taller', color: '--taller', icono: 'h09-15', quien: 'Revisiones, ITV y averías', video: 'taller', web: 'https://impactwere.com/oficios-web/taller/', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-15', 'h09-16', 'h01-01', 'h02-01', 'h02-08', 'h03-06', 'h01-10', 'h01-07'],
    puntos: [['h09-16', 'Citas por servicio y por mecánico'], ['h01-07', '«¿Está mi coche?», directo al taller'], ['h02-08', 'Luces del salpicadero y averías, bien explicadas'], ['h03-06', 'Presupuestos y coche de sustitución']] },
  escuela: { nombre: 'Escuela infantil', palabra: 'escuela infantil', color: '--escuela', icono: 'h09-17', quien: 'Visitas, plazas y familias', video: 'escuela-infantil', web: 'https://impactwere.com/oficios-web/escuela-infantil/', que: 'su web, una visita pedida por el chat y el panel',
    orbita: ['h09-17', 'h09-18', 'h01-01', 'h02-01', 'h01-15', 'h02-14', 'h01-10', 'h03-01'],
    puntos: [['h02-01', 'Visitas a la escuela con día y hora'], ['h03-01', 'Cuotas, cheque guardería y ayudas'], ['h01-07', 'Ausencias y recogidas, directas a la escuela'], ['h02-14', 'Plazas por aula, sin repetirlo cada día']] },
  // estas dos salen en Plantillas y no en la calle de Inicio, que son trece locales (ORDEN)
  inmo: { nombre: 'Inmobiliaria', palabra: 'inmobiliaria', color: '--inmo', icono: 'h02-01', quien: 'Visitas a pisos y valoraciones', video: 'inmobiliaria', web: 'https://impactwere.com/oficios-web/inmobiliaria/', que: 'su web, la visita a un piso pedida por el chat y el panel',
    puntos: [['h02-01', 'Visitas a cada piso con día, hora y agente'], ['h01-10', 'Precio, metros y dormitorios, sin repetirlos'], ['h02-13', 'Quien quiere vender pide su valoración'], ['h01-07', 'Ofertas y reservas: siempre a una persona']] },
  ases: { nombre: 'Asesoría', palabra: 'asesoría', color: '--ases', icono: 'h02-10', quien: 'Autónomos, empresas y la renta', video: 'asesoria', web: 'https://impactwere.com/oficios-web/asesoria/', que: 'su web, una consulta pedida por el chat y el panel',
    puntos: [['h02-01', 'Citas por trámite y con su asesor'], ['h01-10', 'Qué papeles hay que traer a cada cita'], ['h02-15', 'Recordatorio la víspera, aprobado por ti'], ['h01-13', 'Un caso concreto o una carta de Hacienda: a una persona']] },
};
const ORDEN = ['gym', 'auto', 'rest', 'pelu', 'este', 'fisio', 'dental', 'vet', 'clin', 'acad', 'opt', 'taller', 'escuela'];
const OFICIOS = [...ORDEN, 'inmo', 'ases'];      // los de Plantillas

let colorFondo = css('--gym') || '#A07BE0'; let plantillaActiva = 'gym';
function colorActivo(k) { plantillaActiva = k; raiz.style.setProperty('--c', `var(${PLANTILLAS[k].color})`); colorFondo = css(PLANTILLAS[k].color) || colorFondo; }

// la intro del logotipo tapa la portada unos segundos (js/intro.js): lo que no hace falta debajo espera a que acabe
const hayIntro = () => raiz.classList.contains('iw-intro');
const trasIntro = (f) => { if (hayIntro()) addEventListener('iw-intro-fin', f, { once: true }); else f(); };

// ---------- modo ahorro: si el aparato no llega a mover la página con soltura, se quitan adornos ----------
// Mide los fotogramas; con dos tandas seguidas por encima de ~24 ms sube un nivel: 1 = sin desenfoques ni telón animado, fondo
// más lento y modelos 3D a 30 fps con menos píxeles; 2 = además el fondo se queda quieto. Se recuerda durante la visita.
const ritmo = (() => {
  let nivel = 0; const oyentes = [];
  const pon = (n) => { n = Math.min(2, n); if (n <= nivel) return; nivel = n; raiz.classList.add('ahorro'); if (n > 1) raiz.classList.add('ahorro-2'); oyentes.forEach((f) => { try { f(n); } catch { /* un oyente roto no para a los demás */ } }); try { sessionStorage.setItem('iw-ahorro', n); } catch { /* sin almacenamiento */ } };
  try { const g = Number(sessionStorage.getItem('iw-ahorro')); if (g) pon(g); } catch { /* sin almacenamiento */ }
  if (!reducido) {
    let n = 0, suma = 0, antes = 0, malas = 0;
    const mide = (t) => {
      if (document.hidden) antes = 0;
      else { if (antes) { const d = t - antes; if (d < 250) { suma += d; n++; } } antes = t; if (n >= 90) { malas = suma / n > 24 ? malas + 1 : 0; if (malas >= 2) { pon(nivel + 1); malas = 0; } n = 0; suma = 0; } }
      if (nivel < 2) requestAnimationFrame(mide);
    };
    trasIntro(() => setTimeout(() => requestAnimationFrame(mide), 3000));   // ni el arranque de la página ni la intro cuentan
  }
  return { get nivel() { return nivel; }, alCambiar(f) { oyentes.push(f); } };
})();
window.ritmo = ritmo;

// ---------- mientras suena un vídeo, lo demás se para: todo el trabajo del navegador es para el vídeo ----------
(() => {
  const algunoSuena = () => [...document.querySelectorAll('video')].some((x) => !x.paused && !x.ended);
  document.addEventListener('play', (e) => { if (e.target.tagName === 'VIDEO') raiz.classList.add('iw-video'); }, true);
  for (const t of ['pause', 'ended', 'emptied']) document.addEventListener(t, (e) => {
    if (e.target.tagName !== 'VIDEO' || algunoSuena()) return;
    raiz.classList.remove('iw-video');
  }, true);
})();

// ---------- bajar suave a los apartados, pero solo dentro de la página: al llegar desde otra («Hablemos») se cae directo en el sitio ----------
addEventListener('load', () => setTimeout(() => raiz.classList.add('suave'), 400));

// ---------- menú: la píldora marca la página y va a la que pulsas; en teléfono y tableta, el botón «Menú» abre la hoja ----------
(() => {
  const cab = $('cab'), menu = $('menu'), pild = $('pildora'), boton = $('bMenu'); if (!menu) return;
  const pon = (a, seco) => {
    if (!a || !pild.offsetParent) return;
    if (seco) pild.style.transition = 'none';
    pild.style.opacity = 1; pild.style.left = `${a.offsetLeft}px`; pild.style.width = `${a.offsetWidth}px`;
    if (seco) requestAnimationFrame(() => { pild.style.transition = ''; });
  };
  const coloca = () => pon(menu.querySelector('a[aria-current]'), true);
  coloca(); addEventListener('resize', coloca); document.fonts?.ready.then(coloca);

  const abierto = () => boton.getAttribute('aria-expanded') === 'true';
  const abre = (si) => { boton.setAttribute('aria-expanded', si); raiz.classList.toggle('menu-abierto', si); };
  boton.addEventListener('click', (e) => { abre(!abierto()); if (!e.detail && abierto()) menu.querySelector('a').focus(); });   // con teclado, al primer enlace
  menu.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey) return; if (a.dataset.p) pon(a); if (abierto()) abre(false); });
  document.addEventListener('pointerdown', (e) => { if (abierto() && (e.target === cab || !cab.contains(e.target))) { e.preventDefault(); abre(false); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto()) { abre(false); boton.focus(); } });
  menu.addEventListener('focusout', (e) => { if (abierto() && e.relatedTarget && !cab.contains(e.relatedTarget)) abre(false); });
  matchMedia('(min-width:1000px)').addEventListener('change', () => { abre(false); coloca(); });
  addEventListener('pageshow', () => abre(false));   // al volver atrás, cerrado

  // al bajar se apartan los botones flotantes (y la cabecera, con el teléfono tumbado); vuelven al subir: css/muelle.css y css/cabecera.css
  const muelle = $('muelle');
  let antes = scrollY, pend = false;
  addEventListener('scroll', () => {
    if (pend) return; pend = true;
    requestAnimationFrame(() => { pend = false; const y = scrollY, d = y - antes; if (Math.abs(d) < 6) return; const baja = d > 0 && y > 140; cab.classList.toggle('aparte', baja); muelle?.classList.toggle('aparte', baja); antes = y; });
  }, { passive: true });
  // y no vuelven mientras lo que tienen debajo sea algo que se toca (las pantallas y sus flechas, el panel, el formulario): lo taparían.
  // «Monta tu web» ocupa varias pantallas y quien la lee puede querer preguntar: ahí se apartan desde que mueve un interruptor
  if (muelle) {
    const debajo = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => debajo[e.isIntersecting ? 'add' : 'delete'](e.target)); muelle.classList.toggle('estorba', debajo.size > 0); }, { rootMargin: '-82% 0px 0px 0px' });
    document.querySelectorAll('.pl-ficha,.p-ejemplo .pantallas,.ventana,.p-escribe,.p-trucos,.n-calle').forEach((e) => io.observe(e));
    document.querySelector('.p-monta')?.addEventListener('change', (e) => io.observe(e.currentTarget), { once: true });
  }
})();

// ---------- anclas con <base> (404.html): «#algo» tiene que quedarse en esta página, no irse a la portada ----------
if (document.querySelector('base')) addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a) return;
  const destino = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); if (!destino) return;
  e.preventDefault(); destino.scrollIntoView(); if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1'); destino.focus({ preventScroll: true });
});

// ---------- transiciones entre páginas: una transición cancelada no es un error ----------
// (la de llegada, pagereveal, se atiende en la cabeza de la página: ocurre antes de que cargue este archivo)
for (const tipo of ['pageswap']) addEventListener(tipo, (e) => { const t = e.viewTransition; if (t) { t.ready?.catch(() => {}); t.finished?.catch(() => {}); t.updateCallbackDone?.catch(() => {}); } });

// ---------- enlaces antiguos (cuando todo estaba en una sola página) ----------
(() => {
  if (!document.body.classList.contains('pagina-inicio') || location.hash.startsWith('#negocio=')) return;   // ese lo lee js/calle.js
  const h = delAncla(); if (!h || h === 'inicio' || h === 'principal') return;
  const PAGINA = { servicios: 'servicios.html', plantillas: 'plantillas.html', panel: 'plantillas.html#guia', trabajos: 'plantillas.html', trato: 'plantillas.html#guia', seguridad: 'seguridad.html', mantenimiento: 'mantenimiento.html', nosotros: 'nosotros.html', contacto: 'nosotros.html#contacto' };
  const plantilla = OFICIOS.find((k) => k === h || PLANTILLAS[k].video === h);
  const destino = PAGINA[h] || (plantilla ? `plantillas.html#${h}` : null);
  if (destino) location.replace(destino);
})();

// ---------- lo que no está a la vista no se anima ----------
// Una animación en marcha obliga al navegador a trabajar en cada fotograma aunque quede fuera de la pantalla.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('no-se-ve', !e.isIntersecting)), { rootMargin: '60px' });
  document.querySelectorAll('main > section, .b-pie, .ventana').forEach((e) => io.observe(e));
})();
