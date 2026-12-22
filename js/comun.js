/* ImpactWere · código común a todas las páginas: datos de las plantillas, fondo animado, luz del cursor y menú.
   Cada página añade el suyo (js/movil.js, js/plantillas.js, js/panel.js, js/solicitud.js, js/extras.js). */
// ---------- configuración del grupo: cambiar aquí ----------
const CONFIG = { telefono: '699 41 63 66', whatsapp: '34699416366' }; // teléfono que se ve en la web y número de WhatsApp con prefijo, sin espacios ni +

const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = matchMedia('(pointer: fine)').matches;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const raiz = document.documentElement;
const css = (v) => getComputedStyle(raiz).getPropertyValue(v).trim();
const ic = (f, extra = '') => `<i class="ic ${extra}" style="--i:url(/iconos/${f}.png)" aria-hidden="true"></i>`;

// ---------- las plantillas (una por sector) ----------
const PLANTILLAS = {
  gym: { nombre: 'Gimnasio', palabra: 'gimnasio', color: '--gym', icono: 'h04-01', quien: 'Para socios y para quien aún no lo es', video: 'gimnasio', web: 'https://impactwere.com/oficios-web/gimnasio/', dur: '57 s', que: 'alta, pago, reservas y el panel',
    orbita: ['h04-01', 'h04-02', 'h04-03', 'h04-05', 'h04-09', 'h04-10', 'h04-14', 'h04-15'],
    puntos: [['h02-01', 'Reservas de clases con plazas y lista de espera'], ['h03-01', 'Altas con pago por Bizum que confirma recepción'], ['h01-07', 'Clases que no se dan: avisa a los apuntados'], ['h02-15', 'Quién pregunta por la baja, apuntado para recepción']] },
  auto: { nombre: 'Autoescuela', palabra: 'autoescuela', color: '--auto', icono: 'h05-01', quien: 'Para alumnos y familias que preguntan', video: 'autoescuela', web: 'https://impactwere.com/autoescuela-web/', dur: '1 min 13 s', que: 'su web, una matrícula, una práctica y el panel',
    orbita: ['h05-01', 'h05-02', 'h05-05', 'h05-06', 'h05-08', 'h05-09', 'h05-12', 'h05-16'],
    puntos: [['h05-01', 'Prácticas reservadas con su profesor'], ['h05-16', 'Teórico, exámenes y documentación'], ['h03-06', 'Bonos, saldo y matrícula al día'], ['h02-01', 'La oficina ve la agenda de cada profesor']] },
  rest: { nombre: 'Restaurante', palabra: 'restaurante', color: '--rest', icono: 'h06-01', quien: 'Para llenar mesas sin coger el teléfono', video: 'restaurante', web: 'https://impactwere.com/oficios-web/restaurante/', dur: '1 min 11 s', que: 'el bot y el panel por dentro',
    orbita: ['h06-01', 'h06-03', 'h06-04', 'h06-05', 'h06-07', 'h06-08', 'h06-11', 'h06-16'],
    puntos: [['h06-13', 'Mesa para cuántos, qué día y a qué hora'], ['h06-12', 'Alergias anotadas para cocina'], ['h01-11', 'Lista de espera cuando un día está lleno'], ['h06-14', 'Menú del día y novedades que cambias tú']] },
  pelu: { nombre: 'Peluquería', palabra: 'peluquería', color: '--pelu', icono: 'h07-01', quien: 'Citas por servicio y por profesional', video: 'peluqueria', web: 'https://impactwere.com/oficios-web/peluqueria/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h07-01', 'h07-02', 'h07-03', 'h07-04', 'h07-06', 'h07-07', 'h07-13', 'h07-16'],
    puntos: [['h01-10', 'Huecos reales según lo que dura cada servicio'], ['h02-13', 'Con quién quiere la cita, o con cualquiera'], ['h01-03', 'Cambiar o anular sin llamar'], ['h07-14', 'La agenda del salón, por profesional']] },
  este: { nombre: 'Estética', palabra: 'centro de estética', color: '--este', icono: 'h09-01', quien: 'Citas por tratamiento y por profesional', video: 'estetica', web: 'https://impactwere.com/oficios-web/estetica/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-01', 'h09-02', 'h01-01', 'h02-01', 'h03-07', 'h03-08', 'h01-10', 'h01-15'],
    puntos: [['h01-10', 'Cada tratamiento con su duración real'], ['h02-13', 'Con quién quiere la cita, o con cualquiera'], ['h03-09', 'Bonos y ofertas que cambias tú'], ['h01-13', 'Embarazo, alergias o dudas de salud: a una persona']] },
  fisio: { nombre: 'Fisioterapia', palabra: 'clínica de fisio', color: '--fisio', icono: 'h09-03', quien: 'Sesiones, valoraciones y mutuas', video: 'fisioterapia', web: 'https://impactwere.com/oficios-web/fisioterapia/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-03', 'h09-04', 'h01-01', 'h02-01', 'h02-05', 'h01-10', 'h03-07', 'h01-14'],
    puntos: [['h02-01', 'Sesiones con el fisio que elijan, sin solapes'], ['h03-06', 'Precios, bonos y mutuas sin repetirlos'], ['h01-13', 'Dolor fuerte o caídas: siempre a una persona'], ['h02-15', 'Recordatorio la víspera, aprobado por ti']] },
  dental: { nombre: 'Clínica dental', palabra: 'clínica dental', color: '--dental', icono: 'h09-05', quien: 'Revisiones, limpiezas y urgencias', video: 'dental', web: 'https://impactwere.com/dental-web/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-05', 'h09-06', 'h01-01', 'h02-01', 'h02-05', 'h03-03', 'h01-10', 'h01-15'],
    puntos: [['h02-01', 'La agenda de cada doctor e higienista'], ['h03-03', 'Financiación y presupuestos, bien explicados'], ['h01-07', 'Dolor o un diente roto: pasa a la clínica'], ['h02-15', 'Revisiones y recordatorios sin llamar']] },
  vet: { nombre: 'Veterinaria', palabra: 'clínica veterinaria', color: '--vet', icono: 'h09-07', quien: 'Consultas, vacunas y urgencias', video: 'veterinaria', web: 'https://impactwere.com/oficios-web/veterinaria/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-07', 'h09-08', 'h01-01', 'h02-01', 'h01-07', 'h01-15', 'h01-10', 'h02-05'],
    puntos: [['h09-07', 'Consulta, vacuna o peluquería, con su veterinario'], ['h01-07', 'Urgencias: directas al teléfono de guardia'], ['h02-01', 'Cuándo toca vacuna o desparasitar'], ['h02-14', 'Perros, gatos y exóticos, cada uno a su sitio']] },
  clin: { nombre: 'Clínica', palabra: 'consulta', color: '--clin', icono: 'h09-09', quien: 'Podología, psicología, nutrición, logopedia', video: 'clinica', web: 'https://impactwere.com/oficios-web/clinica/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-09', 'h09-10', 'h01-01', 'h02-01', 'h02-06', 'h02-13', 'h01-10', 'h01-15'],
    puntos: [['h02-13', 'Cada especialista con su agenda'], ['h02-06', 'Nada de datos clínicos por el chat'], ['h01-04', 'Sesiones online cuando se pueda'], ['h01-13', 'Lo delicado, siempre a una persona']] },
  acad: { nombre: 'Academia', palabra: 'academia', color: '--acad', icono: 'h09-11', quien: 'Pruebas de nivel, grupos y precios', video: 'academia', web: 'https://impactwere.com/oficios-web/academia/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-11', 'h09-12', 'h01-01', 'h02-01', 'h02-14', 'h03-13', 'h01-10', 'h01-16'],
    puntos: [['h09-11', 'Pruebas de nivel y clases de prueba'], ['h02-14', 'Grupos, horarios y precios sin repetirlos'], ['h03-13', 'Exámenes oficiales que preparáis'], ['h02-10', 'Bajas y devoluciones, a secretaría']] },
  opt: { nombre: 'Óptica', palabra: 'óptica', color: '--opt', icono: 'h09-13', quien: 'Graduación, lentillas y audición', video: 'optica', web: 'https://impactwere.com/oficios-web/optica/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-13', 'h09-14', 'h01-01', 'h02-01', 'h03-09', 'h01-07', 'h01-10', 'h01-14'],
    puntos: [['h09-14', 'Citas de graduación con el optometrista'], ['h01-07', '«¿Están mis gafas?», directo a una persona'], ['h01-10', 'Plazos de gafas y progresivas'], ['h03-09', 'Ofertas que cambias tú']] },
  taller: { nombre: 'Taller', palabra: 'taller', color: '--taller', icono: 'h09-15', quien: 'Revisiones, ITV y averías', video: 'taller', web: 'https://impactwere.com/oficios-web/taller/', dur: '1 min 2 s', que: 'su web, una cita por el chat y el panel',
    orbita: ['h09-15', 'h09-16', 'h01-01', 'h02-01', 'h02-08', 'h03-06', 'h01-10', 'h01-07'],
    puntos: [['h09-16', 'Citas por servicio y por mecánico'], ['h01-07', '«¿Está mi coche?», directo al taller'], ['h02-08', 'Luces del salpicadero y averías, bien explicadas'], ['h03-06', 'Presupuestos y coche de sustitución']] },
  escuela: { nombre: 'Escuela infantil', palabra: 'escuela infantil', color: '--escuela', icono: 'h09-17', quien: 'Visitas, plazas y familias', video: 'escuela-infantil', web: 'https://impactwere.com/oficios-web/escuela-infantil/', dur: '1 min 2 s', que: 'su web, una visita pedida por el chat y el panel',
    orbita: ['h09-17', 'h09-18', 'h01-01', 'h02-01', 'h01-15', 'h02-14', 'h01-10', 'h03-01'],
    puntos: [['h02-01', 'Visitas a la escuela con día y hora'], ['h03-01', 'Cuotas, cheque guardería y ayudas'], ['h01-07', 'Ausencias y recogidas, directas a la escuela'], ['h02-14', 'Plazas por aula, sin repetirlo cada día']] },
};
const ORDEN = ['gym', 'auto', 'rest', 'pelu', 'este', 'fisio', 'dental', 'vet', 'clin', 'acad', 'opt', 'taller', 'escuela'];

let colorFondo = css('--gym') || '#A07BE0'; let plantillaActiva = 'gym';
function colorActivo(k) { plantillaActiva = k; raiz.style.setProperty('--c', `var(${PLANTILLAS[k].color})`); colorFondo = css(PLANTILLAS[k].color) || colorFondo; }
function palabraTitular(k) { const w = PLANTILLAS[k].palabra; $('rota').innerHTML = `${ic(PLANTILLAS[k].icono)}<span>${w}</span>`; }

// ---------- cinta de funciones ----------
const CINTA = [['h02-01', 'Reservas', '--gym'], ['h03-01', 'Pagos por Bizum', '--led'], ['h01-11', 'Listas de espera', '--auto'], ['h01-07', 'Recordatorios', '--rest'], ['h02-10', 'Avisos al equipo', '--pelu'], ['h05-01', 'Prácticas', '--auto'], ['h06-14', 'Menú del día', '--rest'], ['h07-01', 'Citas por profesional', '--pelu'], ['h04-05', 'Clases con plazas', '--gym'], ['h02-15', 'Bajas apuntadas', '--led'], ['h01-16', 'Lo que no sabe, lo pregunta', '--auto'], ['h01-13', 'También en inglés', '--rest']];
if ($('cinta')) $('cinta').innerHTML = [...CINTA, ...CINTA].map(([f, t, c]) => `<span style="--k:var(${c})">${ic(f)}${t}</span>`).join('');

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

// ---------- fondo: rejilla de puntos y burbujas de chat que suben y se enlazan ----------
const campo = (() => {
  // la portada tiene su propia escena (la calle, js/calle.js): ahí no hay fondo animado
  if (document.body.classList.contains('pagina-inicio')) return { destello() {}, empuja() {}, sigue() {} };
  const cv = $('fondo'); const cx = cv.getContext('2d');
  let W = 0, H = 0; const burbujas = []; let destello = 0; let corriendo = false; let mx = -999, my = -999;
  function medir() { const dpr = Math.min(devicePixelRatio || 1, 1.25); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); if (reducido) dibujar(); }
  // las piezas que flotan: una tira de ocho fotos de Blender (si no carga, se dibujan los bocadillos de línea de siempre)
  let piezas = null; { const im = new Image(); im.onload = () => { piezas = im; if (reducido || hayIntro()) dibujar(); }; im.src = '/render/piezas.webp'; }
  function nueva(yo, abajo, chat) {
    burbujas.push({ x: yo ? W * (.6 + Math.random() * .36) : W * (.01 + Math.random() * .3), y: abajo ? H + 30 : Math.random() * H, w: 46 + Math.random() * 70, h: 22 + Math.random() * 10, v: .2 + Math.random() * .3, yo, a: abajo ? 0 : 1, ox: 0, oy: 0, s: chat ? (yo ? 0 : 1) : Math.floor(Math.random() * 8), r: (Math.random() - .5) * .5, vr: (Math.random() - .5) * .003 });
    if (burbujas.length > 28) burbujas.shift();
  }
  function forma(x, y, w, h, r, cola) {
    cx.beginPath(); cx.moveTo(x + r, y); cx.lineTo(x + w - r, y); cx.quadraticCurveTo(x + w, y, x + w, y + r); cx.lineTo(x + w, y + h - r); cx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    if (cola > 0) { cx.lineTo(x + w - 6, y + h); cx.lineTo(x + w + 5, y + h + 6); cx.lineTo(x + w - 14, y + h); }
    cx.lineTo(x + r, y + h); if (cola < 0) { cx.lineTo(x + 14, y + h); cx.lineTo(x - 5, y + h + 6); cx.lineTo(x + 6, y + h); }
    cx.quadraticCurveTo(x, y + h, x, y + h - r); cx.lineTo(x, y + r); cx.quadraticCurveTo(x, y, x + r, y); cx.closePath();
  }
  let puntos = null;
  function dibujar(cuantos = 1) {   // k: cuántos fotogramas de 60 Hz han pasado (el fondo se pinta a 30)
    cx.clearRect(0, 0, W, H);
    if (!puntos) { const t = document.createElement('canvas'); t.width = 28; t.height = 56; const c = t.getContext('2d'); c.fillStyle = '#1A2742'; c.fillRect(0, 0, 1.4, 1.4); c.fillRect(14, 28, 1.4, 1.4); puntos = cx.createPattern(t, 'repeat'); }
    cx.save(); cx.translate(0, -((scrollY * .15) % 56)); cx.fillStyle = puntos; cx.globalAlpha = .6; cx.fillRect(0, 0, W, H + 56); cx.restore();
    for (const b of burbujas) {
      if (!reducido) b.y -= b.v * cuantos; b.a = Math.min(1, b.a + .02 * cuantos);
      const dx = b.x + b.w / 2 - mx, dy = b.y - my; const d = Math.hypot(dx, dy); const fuerza = d < 190 ? (1 - d / 190) * (piezas ? 54 : 24) : 0;
      const sua = Math.min(1, .1 * cuantos); b.ox += ((d ? dx / d : 0) * fuerza - b.ox) * sua; b.oy += ((d ? dy / d : 0) * fuerza - b.oy) * sua;
      const vis = Math.min(1, Math.max(0, b.y / (H * .3))) * b.a; if (vis <= 0) continue;
      const col = b.yo ? '#25D366' : colorFondo; const x = b.x + b.ox, y = b.y + b.oy;
      if (piezas) {   // pieza renderizada en Blender: gira despacio y, si el cursor la empuja, un poco más
        if (!reducido) b.r += (b.vr * (b.s < 2 ? .3 : 1) + fuerza * .0012 * Math.sign(b.vr || 1)) * cuantos;
        const t = b.w * .92, k = (b.w - 46) / 70;   // las grandes están «más cerca»: más opacas
        cx.save(); cx.translate(x + b.w / 2, y + b.h / 2); cx.rotate(b.s < 2 ? Math.sin(b.r * 3) * .22 : b.r);
        cx.globalAlpha = (.2 + k * .45) * (x < W * .5 && W > 720 ? .7 : 1) * vis;   // más tenues en la mitad del texto
        cx.drawImage(piezas, b.s * 200, 0, 200, 200, -t / 2, -t / 2, t, t); cx.restore();
        continue;
      }
      forma(x, y, b.w, b.h, 9, b.yo ? 1 : -1);
      cx.globalAlpha = .34 * vis; cx.lineWidth = 1.1; cx.strokeStyle = col; cx.stroke();
      cx.globalAlpha = .05 * vis; cx.fillStyle = col; cx.fill();
      cx.globalAlpha = .22 * vis; cx.fillRect(x + 9, y + 8, b.w * .55, 2); cx.fillRect(x + 9, y + 14, b.w * .35, 2);
    }
    cx.lineWidth = 1; cx.strokeStyle = colorFondo;
    for (let i = 0; i < burbujas.length; i++) for (let j = i + 1; j < burbujas.length; j++) {
      const p = burbujas[i], q = burbujas[j]; const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 190) { cx.globalAlpha = (1 - d / 190) * (piezas ? .07 : .11) * Math.min(p.a, q.a); cx.beginPath(); cx.moveTo(p.x + p.ox + p.w / 2, p.y + p.oy + p.h / 2); cx.lineTo(q.x + q.ox + q.w / 2, q.y + q.oy + q.h / 2); cx.stroke(); }
    }
    if (destello > 0) { cx.globalAlpha = destello * .12; const g = cx.createRadialGradient(W * .78, H * .45, 0, W * .78, H * .45, W * .5); g.addColorStop(0, '#9D4DFF'); g.addColorStop(1, 'rgba(255,90,71,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); destello = Math.max(0, destello - .02 * cuantos); }
    cx.globalAlpha = 1;
    for (let i = burbujas.length - 1; i >= 0; i--) if (burbujas[i].y < -60) burbujas.splice(i, 1);
    if (!reducido && burbujas.length < (W < 720 ? 8 : 12) && Math.random() < .012 * cuantos) nueva(Math.random() < .5, true);
  }
  // el fondo se dibuja a 30 fotogramas por segundo (se mueve despacio: no se nota y deja sitio a los modelos 3D y al scroll)
  let ultimo = 0;
  function bucle(t) {
    if (document.hidden || reducido || ritmo.nivel > 1 || raiz.classList.contains('iw-video')) { corriendo = false; return; }   // nivel 2 de ahorro (o un vídeo en marcha): el fondo se queda quieto
    const dt = t - ultimo; if (dt >= (ritmo.nivel ? 62 : 30)) { dibujar(ultimo ? Math.min(4, dt / 16.7) : 1); ultimo = t; }
    requestAnimationFrame(bucle);
  }
  function arranca() { if (!corriendo && !reducido) { corriendo = true; ultimo = 0; requestAnimationFrame(bucle); } }
  medir(); for (let i = 0; i < (innerWidth < 720 ? 7 : 12); i++) nueva(i % 2 === 0, false);
  addEventListener('resize', medir); document.addEventListener('visibilitychange', () => { if (!hayIntro()) arranca(); });
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  if (reducido) dibujar(); else { dibujar(); trasIntro(arranca); }
  return { destello() { destello = 1; }, empuja(yo) { if (!reducido) nueva(yo, true, true); }, sigue() { if (!hayIntro()) arranca(); } };
})();

// ---------- mientras suena un vídeo, el fondo animado se para: todo el trabajo del navegador es para el vídeo ----------
(() => {
  const algunoSuena = () => [...document.querySelectorAll('video')].some((x) => !x.paused && !x.ended);
  document.addEventListener('play', (e) => { if (e.target.tagName === 'VIDEO') raiz.classList.add('iw-video'); }, true);
  for (const t of ['pause', 'ended', 'emptied']) document.addEventListener(t, (e) => {
    if (e.target.tagName !== 'VIDEO' || algunoSuena()) return;
    raiz.classList.remove('iw-video'); campo.sigue();
  }, true);
})();

// ---------- bajar suave a los apartados, pero solo dentro de la página: al llegar desde otra («Hablemos») se cae directo en el sitio ----------
addEventListener('load', () => setTimeout(() => raiz.classList.add('suave'), 400));

// ---------- luz del cursor, tarjetas iluminadas y palabras gigantes ----------
// en su elemento y nunca en <html>: una variable puesta en la raíz rehace el estilo de la página entera en cada movimiento
let pendL = false; let ex = 0, ey = 0; const veloLuz = document.querySelector('.velo');
if (veloLuz) addEventListener('pointermove', (e) => { ex = e.clientX; ey = e.clientY; if (!pendL) { pendL = true; requestAnimationFrame(() => { veloLuz.style.setProperty('--mx', ex + 'px'); veloLuz.style.setProperty('--my', ey + 'px'); pendL = false; }); } }, { passive: true });
document.addEventListener('pointermove', (e) => { const t = e.target.closest?.('.luz'); if (!t) return; const r = t.getBoundingClientRect(); t.style.setProperty('--x', `${e.clientX - r.left}px`); t.style.setProperty('--y', `${e.clientY - r.top}px`); }, { passive: true });
const palabras = [...document.querySelectorAll('.palabra')];
function alScroll() {
  if (!reducido) for (const p of palabras) { const r = p.parentElement.getBoundingClientRect(); p.style.setProperty('--p', ((innerHeight - r.top) / (innerHeight + r.height)).toFixed(3)); }
}
addEventListener('scroll', () => requestAnimationFrame(alScroll), { passive: true }); alScroll();

// ---------- menú: la píldora marca la página actual y se desliza a la que pulsas; en el móvil la barra se desliza ----------
(() => {
  const menu = $('menu'); if (!menu) return;
  const pild = $('pildora');
  const visible = (a) => a && getComputedStyle(a).display !== 'none';
  const pon = (a, sinTransicion) => {
    if (!visible(a)) { pild.style.opacity = 0; return; }
    if (sinTransicion) pild.style.transition = 'none';
    pild.style.opacity = 1; pild.style.left = a.offsetLeft + 'px'; pild.style.width = a.offsetWidth + 'px';
    if (sinTransicion) requestAnimationFrame(() => { pild.style.transition = ''; });
  };
  const actual = () => menu.querySelector('a[aria-current]');
  // en el móvil la barra se desliza: la página actual queda centrada y a la vista
  const centra = (a, suave) => { if (!a || menu.scrollWidth <= menu.clientWidth + 2) return; const x = a.offsetLeft - (menu.clientWidth - a.offsetWidth) / 2; menu.scrollTo({ left: Math.max(0, x), behavior: suave ? 'smooth' : 'auto' }); };
  const coloca = () => { pon(actual(), true); centra(actual()); };
  coloca();
  addEventListener('resize', coloca);
  document.fonts?.ready.then(coloca);
  menu.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (a && !e.metaKey && !e.ctrlKey) { pon(a); centra(a, true); } });
  document.querySelector('.acciones-cab .boton')?.classList.toggle('marcado', !!document.querySelector('.acciones-cab a[aria-current="page"]'));
  // sombra en el borde hacia donde quedan más páginas
  const bordes = () => { menu.classList.toggle('hay-izq', menu.scrollLeft > 6); menu.classList.toggle('hay-der', menu.scrollLeft < menu.scrollWidth - menu.clientWidth - 6); };
  // la primera vez en el móvil la barra se asoma un poco para que se vea que sigue
  try { if (!reducido && menu.scrollWidth > menu.clientWidth + 2 && menu.scrollLeft < 4 && !sessionStorage.getItem('iw-menu')) { sessionStorage.setItem('iw-menu', '1'); setTimeout(() => { menu.scrollTo({ left: 70, behavior: 'smooth' }); setTimeout(() => menu.scrollTo({ left: 0, behavior: 'smooth' }), 650); }, 1400); } } catch {}
  menu.addEventListener('scroll', bordes, { passive: true }); addEventListener('resize', bordes); bordes();
})();

// ---------- móvil: la cabecera se aparta al bajar y vuelve al subir (deja más pantalla para leer) ----------
(() => {
  const cab = $('cab'); if (!cab) return;
  let antes = scrollY, pend = false;
  addEventListener('scroll', () => {
    if (pend) return; pend = true;
    requestAnimationFrame(() => {
      pend = false; const y = scrollY, d = y - antes;
      if (Math.abs(d) < 6) return;
      cab.classList.toggle('aparte', d > 0 && y > 140 && (innerWidth <= 720 || innerHeight <= 520)); antes = y;
    });
  }, { passive: true });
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
  const h = decodeURIComponent(location.hash.slice(1)); if (!h || h === 'inicio' || h === 'principal') return;
  const PAGINA = { servicios: 'servicios.html', plantillas: 'plantillas.html', panel: 'plantillas.html#guia', trabajos: 'plantillas.html', trato: 'plantillas.html#guia', seguridad: 'seguridad.html', mantenimiento: 'mantenimiento.html', nosotros: 'nosotros.html', contacto: 'nosotros.html#contacto' };
  const plantilla = ORDEN.find((k) => k === h || PLANTILLAS[k].video === h);
  const destino = PAGINA[h] || (plantilla ? `plantillas.html#${h}` : null);
  if (destino) location.replace(destino);
})();

// ---------- móvil: sin cursor, los iconos grandes de la portada giran con el scroll ----------
(() => {
  if (reducido || (fino && innerWidth > 720)) return;
  const grandes = [...document.querySelectorAll('.gran')].filter((g) => g.querySelector('.giro')); if (!grandes.length) return;
  let pend = false;
  const gira = () => {
    pend = false;
    grandes.forEach((g) => {
      const r = g.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const k = Math.min(1, Math.max(0, (r.top + r.height * .3) / innerHeight));
      g.style.setProperty('--f', Math.round((1 - k) * 12)); g.classList.add('dentro');
    });
  };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(gira); } }, { passive: true }); gira();
})();

// ---------- tarjetas que se inclinan hacia el cursor ----------
(() => {
  if (reducido || !fino || innerWidth <= 720) return;
  const SEL = '.gran, .srv, .capa-c, .caso, .tienda-m, .etapas li, .oferta, .cifra, .dir, .paso-c';
  document.querySelectorAll(SEL).forEach((el) => {
    el.classList.add('inclina');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      const fuerza = Math.min(9, 2200 / Math.max(r.width, 1));   // las tarjetas anchas se inclinan menos
      el.style.setProperty('--f', Math.round((x + .5) * 12));   // fotograma de los iconos que giran
      el.style.setProperty('--ry', (x * fuerza).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * fuerza).toFixed(2) + 'deg'); el.classList.add('dentro');
    });
    el.addEventListener('pointerleave', () => el.classList.remove('dentro'));
  });
})();

// ---------- telón de fondo: tres capas renderizadas que se mueven a distinta velocidad con el ratón y el scroll ----------
(() => {
  if (document.body.classList.contains('pagina-inicio')) return;
  const t = document.createElement('div'); t.className = 'telon'; t.setAttribute('aria-hidden', 'true');
  t.innerHTML = '<i class="t-lejos"><b></b></i><i class="t-media"><b></b></i><i class="t-cerca"><b></b></i>';
  document.body.prepend(t);
  if (reducido) return;
  let px = 0, py = 0, ox = 0, oy = 0, s = 0, os = 0, vivo = false;
  const mide = () => { const max = document.documentElement.scrollHeight - innerHeight; os = max > 0 ? Math.min(1, scrollY / max) : 0; arranca(); };
  function paso() {
    px += (ox - px) * 0.06; py += (oy - py) * 0.06; s += (os - s) * 0.12;
    t.style.setProperty('--px', px.toFixed(4)); t.style.setProperty('--py', py.toFixed(4)); t.style.setProperty('--s', s.toFixed(4));
    if (Math.abs(ox - px) + Math.abs(oy - py) + Math.abs(os - s) > 0.0015 && !document.hidden) requestAnimationFrame(paso); else vivo = false;
  }
  function arranca() { if (!vivo) { vivo = true; requestAnimationFrame(paso); } }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ox = e.clientX / innerWidth * 2 - 1; oy = e.clientY / innerHeight * 2 - 1; arranca(); }, { passive: true });
  addEventListener('scroll', mide, { passive: true }); addEventListener('resize', mide); mide();
})();

// ---------- aparición al hacer scroll: las tarjetas entran una tras otra al verse ----------
(() => {
  if (reducido || !('IntersectionObserver' in window)) return;
  const SEL = '.gran, .mini, .srv, .capa-c, .caso, .tienda-m, .paso-f, .cifra, .incluye li, .monitor, .etapas li, .cierre-caja, .cabeza, .cabeza-c, .ventana, .puntos li';
  const els = [...document.querySelectorAll(SEL)].filter((el) => !el.closest('.hero-p, .portada'));
  if (!els.length) return;
  const obs = new IntersectionObserver((es) => {
    es.filter((e) => e.isIntersecting).forEach((e, n) => {
      obs.unobserve(e.target);
      const hermanos = [...e.target.parentElement.children].filter((x) => x.classList.contains('rev'));
      const retraso = Math.min(hermanos.indexOf(e.target), 6) * 70;
      setTimeout(() => { e.target.classList.add('visto'); setTimeout(() => e.target.classList.remove('rev', 'visto'), 700); }, retraso);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  els.forEach((el) => { el.classList.add('rev'); obs.observe(el); });
})();

// ---------- lo que no está a la vista no se anima ----------
// Una animación en marcha obliga al navegador a trabajar en cada fotograma aunque quede fuera de la pantalla.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('no-se-ve', !e.isIntersecting)), { rootMargin: '60px' });
  document.querySelectorAll('main > section, .cierre-pag, .gran-ico.giro, #cinta, .monitor, .ventana, .boveda').forEach((e) => io.observe(e));
})();
