// Los vídeos de cada plantilla, apaisado (video/<oficio>.mp4) y vertical para el móvil (video/<oficio>-m.mp4): su local de la calle, su web,
// una cita con el asistente de verdad y la cita en el panel. Aquí se graban las pantallas; las monta previa-video.py.
//   node previa-video.mjs <base de las webs por oficio> <oficio…> [--seco] [--conserva]     (--seco: solo la conversación, sin grabar; para probar el guion)
// Las tiendas (tienda-moda…) cuentan una compra en vez de una cita, y viven en esta web: su base es el servidor de esta carpeta.
// La página se graba con el reloj parado: se adelanta 1/30 s, se fotografía y se repite. Así sale fluido aunque el equipo vaya cargado.
// Necesita Chrome, ffmpeg, python con numpy, scipy y Pillow y la banda de ../../Plantillas/BASE_plantilla-citas. No envía nada: todo pasa en el navegador.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { requiere, espera } from './pruebas/barrido.mjs';

const [BASE, ...resto] = process.argv.slice(2), seco = resto.includes('--seco'), conserva = resto.includes('--conserva'), pedidos = resto.filter((x) => !x.startsWith('--'));
// baja: por dónde pasa la cámara (selector o píxeles) · dice: lo que escribe la clienta, y con qué contesta si le preguntan · rotulos: web, chat y panel
const GUIONES = {
  taller: { marca: 'Motor Henares', tu: 'tu taller', baja: ['#obra 50%', '#equipo', '#visita'], frase: 'cita para la revisión el martes a primera hora' },
  peluqueria: { marca: 'Malva', tu: 'tu peluquería', baja: ['#servicios', '#equipo', '#visita'], frase: 'corte y barba con rubén el sábado' },
  estetica: { marca: 'Lirio', tu: 'tu centro de estética', baja: ['#flor 60%', '#bonos', '#equipo'], frase: 'manicura semipermanente el jueves por la tarde' },
  fisioterapia: { marca: 'Henares', tu: 'tu clínica de fisio', baja: ['#cuerpo 50%', '#equipo', '#deporte'], frase: 'me duele la espalda, cita el lunes' },
  veterinaria: { marca: 'Huellas', tu: 'tu clínica veterinaria', baja: ['#servicios', '#etapas', '#equipo'], frase: 'vacuna para mi perro el viernes' },
  clinica: { marca: 'Alcarria', tu: 'tu consulta', baja: ['#consultas', '#primera', '#visita'], frase: 'quiero cita con la psicóloga el martes' },
  academia: { marca: 'Alcázar', tu: 'tu academia', baja: ['#nivel', '#clases', '#equipo'], frase: 'quiero hacer la prueba de nivel el martes por la tarde' },
  optica: { marca: 'Mirada Clara', tu: 'tu óptica', baja: ['#revisiones', '#gafas', '#equipo'], frase: 'quiero graduarme el sábado por la mañana' },
  'escuela-infantil': { marca: 'Pequeñines', tu: 'tu escuela infantil', baja: ['#dia 55%', '#cuotas', '#aulas'], frase: 'quiero visitar la escuela el jueves por la mañana', chat: ['Pide la visita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Visita guardada', 'Cambiarla o anularla es igual de fácil'] },
  inmobiliaria: { marca: 'Portal 9', tu: 'tu inmobiliaria', baja: ['#casas', '#vender', '#equipo'], frase: 'quiero ver el ático del Olmo el sábado por la mañana', rotulo2: ['Cada casa, con su precio', 'Metros, dormitorios y cuándo se puede ver'], chat: ['Pide la visita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Visita guardada', 'Cambiarla o anularla es igual de fácil'], cierre: 'listos para enseñar casas' },
  asesoria: { marca: 'Matriz', tu: 'tu asesoría', baja: ['#calendario', '#precios', '#equipo'], frase: 'quiero darme de alta de autónomo el martes por la mañana' },
  dental: { marca: 'Sonrisa Alcarria', tu: 'tu clínica dental', baja: ['#tratamientos', '#tono', '#equipo'], frase: 'quiero cita para revisión el martes por la tarde' },
  gimnasio: { marca: 'Atalaya', tu: 'tu gimnasio', baja: ['#barra 55%', '#clases', '#sueltos'], frase: 'quiero ir a ver el gimnasio', panel: ['agenda', 'visitas'], revisa: ['Solo ofrece huecos libres', 'Mira la agenda antes de contestar'], chat: ['Pide la visita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Visita guardada', 'Cambiarla o anularla es igual de fácil'] },
  restaurante: { marca: 'Casa Encina', tu: 'tu restaurante', baja: ['#carta', '#menu-del-dia', '#reservar'], frase: 'mesa para 4 el sábado a las 21:30', chat: ['Reserva mesa en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Mesa guardada', 'Cambiarla o anularla es igual de fácil'], cierre: 'listos para llenar mesas' },
  autoescuela: { marca: 'Rotonda', tu: 'tu autoescuela', baja: ['#tarifas', '#calculadora', '#practicas'], frase: 'quiero matricularme en el carnet de coche', chat: ['La matrícula, sin papeleo', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Matrícula apuntada', 'La oficina la recibe al momento'], cierre: 'listos para matricular',
    dice: [[/fecha de nacimiento/i, '14/03/2004']], elige: '^coche|^10 pr|^\\d+ pr', panel: ['atencion'], revisa: ['Solo cuatro preguntas', 'Nombre, fecha, carnet y prácticas'], ahi: ['Aquí está Rocío', 'La ha apuntado el asistente, no la oficina'] },
};
// las tiendas de ejemplo: lo que se compra (uno de los tres productos del escaparate) y con qué opción
const TIENDA = (marca, tu, ver, opcion) => ({ tienda: ver, marca, tu, opcion, baja: ['#inicio', '#inicio 52%'], cierra: 'Tu tienda y tu panel,', cierre: 'listos para vender', rotulo2: ['Cada producto, con su stock', 'Lo que se agota deja de venderse'] });
Object.assign(GUIONES, {
  'tienda-suplementos': TIENDA('Forja Nutrición', 'tu tienda deportiva', 'isolate'),
  'tienda-moda': TIENDA('Lona & Hilo', 'tu tienda de ropa', 'cam-verde', 'M'),
  'tienda-perfumeria': TIENDA('Ámbar y Lirio', 'tu perfumería', 'rosa'),
  'tienda-alimentacion': TIENDA('La Despensa de Olmo', 'tu tienda gourmet', 'manchego'),
});
const RUTA = { ...Object.fromEntries(['suplementos', 'moda', 'perfumeria', 'alimentacion'].map((t) => [`tienda-${t}`, `/tiendas/${t}/`])), dental: '/dental-web/', autoescuela: '/autoescuela-web/' };
const NOMBRE = 'Rocío Blanco', FPS = 30;
const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((x) => fs.existsSync(x));

// ---------- el reloj de la página: solo corre cuando se le dice
function reloj(inicio) {
  const Real = Date, base = new Real(inicio).getTime(); let ahora = Number(localStorage.getItem('__t') || 0), id = 1, tim = new Map(), raf = new Map(); const marcha = new WeakMap(), desde0 = ahora;
  performance.now = () => ahora - desde0;
  self.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(base + ahora); } static now() { return base + ahora; } };
  self.setTimeout = (f, ms = 0, ...a) => { tim.set(id, { f, t: ahora + Math.max(1, Number(ms) || 0), a }); return id++; };
  self.setInterval = (f, ms = 0, ...a) => { tim.set(id, { f, t: ahora + Math.max(4, Number(ms) || 0), a, cada: Math.max(4, Number(ms) || 0) }); return id++; };
  self.clearTimeout = self.clearInterval = (n) => { tim.delete(n); };
  self.requestAnimationFrame = (f) => { raf.set(id, f); return id++; }; self.cancelAnimationFrame = (n) => { raf.delete(n); };
  self.requestIdleCallback = (f) => setTimeout(() => f({ didTimeout: false, timeRemaining: () => 12 }), 1); self.cancelIdleCallback = clearTimeout;
  self.__paso = (dt) => {
    const fin = ahora + dt;
    for (let n = 0; n < 400; n++) {
      let k = null; for (const [i, x] of tim) if (x.t <= fin && (k === null || x.t < tim.get(k).t)) k = i;
      if (k === null) break; const x = tim.get(k); ahora = Math.max(ahora, x.t); if (x.cada) x.t += x.cada; else tim.delete(k);
      try { typeof x.f === 'function' ? x.f(...x.a) : 0; } catch (e) { console.error(e); }
    }
    ahora = fin; const r = [...raf.values()]; raf = new Map(); for (const f of r) try { f(ahora - desde0); } catch (e) { console.error(e); }
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline || a.playState === 'finished') continue;
      let t = marcha.get(a); if (t === undefined) { a.pause(); t = Number(a.currentTime) || 0; } else t += dt;
      marcha.set(a, t); const total = a.effect?.getComputedTiming().endTime ?? 0; try { if (t >= total) a.finish(); else a.currentTime = t; } catch { /* ya no está */ }
    }
    localStorage.setItem('__t', ahora);
  };
}

// ---------- el cursor (en el ordenador) o la huella del dedo (en el móvil), en su propia capa para no mezclarse con los estilos de la web
function capa(movil) {
  const caja = document.createElement('div'); caja.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none'; document.body.append(caja);
  const r = caja.attachShadow({ mode: 'open' });
  r.innerHTML = `<style>
    .cur{position:absolute;left:0;top:0;width:34px;height:34px;transform:translate(900px,900px);transition:transform .5s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 4px #0009)}
    .cur i{position:absolute;left:-10px;top:-10px;width:42px;height:42px;border-radius:50%;border:3px solid #8F45FF;opacity:0}.cur.clic i{animation:c .42s ease-out both}@keyframes c{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}
    .movil{transition:none;filter:none}.movil svg{display:none}.movil i{left:-26px;top:-26px;width:52px;height:52px;border:0;background:#8F45FF99}
  </style><div class="cur${movil ? ' movil' : ''}"><i></i><svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 2l15 9-6.5 1.6L9.6 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg></div>`;
  const c = r.querySelector('.cur');
  self.__v = { cursor(x, y) { c.style.transform = `translate(${x}px,${y}px)`; }, clic() { c.classList.remove('clic'); void c.offsetWidth; c.classList.add('clic'); } };
}

async function graba(O) {
  const G = GUIONES[O]; if (!G) throw new Error(`No hay guion de ${O}`);
  const U = `${BASE}${RUTA[O] || `/oficios-web/${O}/`}`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), `video-${O}-`)), t0 = Date.now();
  const nav = await requiere('puppeteer-core').launch({ executablePath: chrome, headless: 'new', userDataDir: path.join(tmp, 'perfil'), args: ['--no-sandbox', '--hide-scrollbars', '--use-angle=d3d11', '--ignore-gpu-blocklist'], protocolTimeout: 180000 });
  const fallos = [], hoja = { oficio: O, marca: G.marca, tu: G.tu, cierra: G.cierra || 'Tu web y tu asistente,', cierre: G.cierre || 'listos para dar citas', fps: FPS, tramos: {}, rotulos: [], sonidos: [] };
  // cada pista es una pantalla que se graba: w (la web en el ordenador), m (el móvil, de principio a fin) y p (el panel en el ordenador)
  let p, pista, n, movil;
  const abrePista = async (k, vista) => {
    pista = k; n = 0; movil = !!vista.isMobile; fs.mkdirSync(path.join(tmp, k), { recursive: true });
    p = await nav.newPage(); await p.setViewport(vista); await p.setBypassCSP(true); p.on('pageerror', (e) => fallos.push(e.message)); await p.evaluateOnNewDocument(reloj, '2026-11-25T10:20:00');
    if (G.tienda) await p.evaluateOnNewDocument((t) => { sessionStorage.setItem(`acceso-panel-${t}`, JSON.stringify({ nombre: 'Equipo', rol: 'admin' })); localStorage.setItem(`cookies-${t}`, JSON.stringify({ mapas: false, ts: Date.now(), aviso: 1 })); }, O.slice(7));   // la puerta del panel y el aviso de cookies no cuentan nada
    await p.bringToFront();
  };
  const suena = (k) => hoja.sonidos.push({ pista, f: n, k }), rotulo = (t, d) => hoja.rotulos.push({ pista, f: n, t, d }), tramo = (k) => { hoja.tramos[k] = [pista, n]; }, v = (f, ...a) => p.evaluate((g, b) => { self.__v[g](...b); }, f, a);
  // un fotograma: corre el reloj 1/30 s y se guarda la pantalla (camara: el trozo que se ve, para acercarse sin perder nitidez)
  let camara = null;
  const paso = async (y) => {
    await p.evaluate((dt, y) => { if (y !== null) scrollTo(0, y); self.__paso(dt); }, 1000 / FPS, y ?? null);
    if (!seco) fs.writeFileSync(path.join(tmp, pista, `${String(n).padStart(5, '0')}.jpg`), await p.screenshot({ type: 'jpeg', quality: 92, optimizeForSpeed: true, ...(camara ? { clip: camara, captureBeyondViewport: false } : {}) }));
    n++;
  };
  const corre = async (ms) => { for (let i = Math.round(ms * FPS / 1000); i > 0; i--) await paso(); };
  const sin = async (ms) => { for (let i = 0; i < ms / 50; i++) await p.evaluate(() => self.__paso(50)); };   // adelanta sin grabar
  const abre = async (url) => { await p.goto(url, { waitUntil: 'networkidle0', timeout: 60000 }); await p.evaluate(() => document.fonts.ready.then(() => 0)); await p.evaluate(capa, movil); await p.evaluate(() => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); }); await espera(300); };
  const suave = (k) => (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
  const baja = async (destino, ms) => {
    const [a, b] = await p.evaluate((d) => { if (typeof d === 'number') return [scrollY, d]; const [s, k] = d.split(' '), e = document.querySelector(s); if (!e) return [scrollY, null]; const q = e.getBoundingClientRect(); return [scrollY, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(q.top + scrollY + (k ? parseFloat(k) / 100 * q.height : -20)))]; }, destino);
    if (b === null) throw new Error(`${O}: no encuentro ${destino}`);
    const N = Math.round((ms ?? Math.min(1900, 800 + Math.abs(b - a) * .4)) * FPS / 1000);
    for (let i = 1; i <= N; i++) await paso(a + (b - a) * suave(i / N));
  };
  const donde = (sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const clic = async (sel, luego = 240) => {
    await p.evaluate((s) => { [...document.querySelectorAll(s)].find((x) => x.getClientRects().length)?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, sel);
    let q = await donde(sel); if (!q) throw new Error(`${O}: no encuentro ${sel}`);
    await v('cursor', q.x, q.y); await corre(movil ? 200 : 540);
    for (let i = 0; i < 4; i++) { const z = await donde(sel); if (!z || Math.abs(z.x - q.x) + Math.abs(z.y - q.y) < 4) break; q = z; await v('cursor', q.x, q.y); await corre(movil ? 100 : 300); }   // se ha movido mientras iba el cursor
    await v('clic'); suena('envio'); await corre(70);
    // si justo ahí hay otra cosa encima (algo que aún se está moviendo), se pulsa el propio botón: que no toque lo de al lado
    const suyo = await p.evaluate(([s, x, y]) => { const e = [...document.querySelectorAll(s)].find((k) => k.getClientRects().length), t = document.elementFromPoint(x, y); if (e && t && (e === t || e.contains(t))) return true; e?.focus({ preventScroll: true }); e?.click(); return false; }, [sel, q.x, q.y]);
    if (suyo) await p.mouse.click(q.x, q.y); await corre(luego);
  };
  // ---------- el chat: es el asistente de verdad; aquí solo se le contesta
  const leido = () => p.evaluate(() => { const l = [...document.querySelectorAll('#chatMsgs .cm.el')], u = l.at(-1); return { n: l.length, t: u?.innerText || '', b: [...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled])')].map((x) => x.textContent.trim()), lista: !!document.querySelector('#chatMsgs [data-lista]:not([disabled])') }; });
  const contesta = async (antes) => { let r; for (let i = 0; i < 90; i++) { await corre(100); r = await leido(); if (r.n > antes.n || (r.t && r.t !== antes.t)) break; } for (let i = 0; i < 6; i++) { await corre(170); const m = await leido(); if (m.n === r.n) break; r = m; } suena('recibe'); let u = await leido(); if (!u.b.length) { await corre(330); u = await leido(); } return u; };
  const escribe = async (t, leer) => {
    const antes = await leido(); await p.focus('#chatTexto');
    for (const c of t) { await p.keyboard.type(c); suena('tecla'); await corre(34); }
    await corre(160); await p.keyboard.press('Enter'); suena('envio'); const r = await contesta(antes); if (seco) console.log(`  yo> ${t}\n  el> ${r.t.replace(/\n+/g, ' / ').slice(0, 260)}\n      [${r.b.join(' | ')}]`); await corre(leer); return r;
  };
  const pulsa = async (re, leer) => {
    const hay = await p.evaluate((x) => { const h = document.querySelector('#chat .hoja'), e = [...(h ? h.querySelectorAll('button') : document.querySelectorAll('#chat button:not([disabled])'))].find((y) => y.getClientRects().length && new RegExp(x, 'i').test(y.textContent.trim())); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); document.querySelectorAll('[data-vc]').forEach((y) => y.removeAttribute('data-vc')); e.setAttribute('data-vc', ''); return e.textContent.trim(); }, re);
    if (!hay) return null; const antes = await leido(); await corre(120); await clic('[data-vc]', 60); const r = await contesta(antes); if (seco) console.log(`  yo> [${hay}]\n  el> ${r.t.replace(/\n+/g, ' / ').slice(0, 260)}\n      [${r.b.join(' | ')}]`); await corre(leer); return r;
  };
  const web = async () => {      // lo que recorre la cámara: igual en el ordenador y en el móvil
    await corre(movil ? 1100 : 1500);
    for (const [i, d] of G.baja.slice(0, 2).entries()) { await baja(d); if (i === 0) rotulo(G.rotulo2 || ['Todo lo que preguntan, a la vista', 'Servicios, precios y horario'], movil ? null : 2.6); await corre(i === 0 ? 1300 : 1100); }
  };

  // ---------- la compra: del escaparate al pago de prueba, tocando lo mismo que tocaría una clienta
  const pon = (campo, t) => p.evaluate(([c, x]) => { const e = document.querySelector(`#fDatos [name="${c}"]`); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, [campo, t]);
  const compra = async () => {
    tramo('chat'); rotulo(['Elegir y pagar, sin rodeos', 'Con tarjeta o con Bizum']);
    await clic(`.escap-p [data-ver="${G.tienda}"]`, 900); if (G.opcion) await clic(`.ficha .vars label:has(input[value="${G.opcion}"])`, 420);
    await clic('.ficha [data-add]', 1100); await clic('[data-comprar]', 700);
    await clic('#fDatos [name=nombre]', 80); for (const c of NOMBRE) { await p.keyboard.type(c); suena('tecla'); await corre(34); } await corre(120);
    for (const [c, t] of [['email', 'rocio@ejemplo.es'], ['tel', '600 000 000'], ['dir', 'Calle Mayor 14'], ['cp', '19001'], ['ciudad', 'Guadalajara']]) { await pon(c, t); await corre(70); }   // como los rellena el móvil, de golpe
    await corre(350); await clic('#fDatos .btn', 700); await clic('#fEnvio .btn', 800); await clic('#fPago label:has([name=legal]) input', 260); await clic('#fPago .btn', 500);
    rotulo(['Se paga en la página del banco', 'Aquí es de prueba: no se cobra nada']); await corre(1500); await clic('[data-pagar]', 200);
    for (let i = 0; i < 60 && !(await p.$('.gracias .num')); i++) await corre(100);
    const num = await p.$eval('.gracias .num', (e) => e.textContent).catch(() => null); if (!num) throw new Error(`${O}: el pedido no se ha confirmado`);
    if (seco) console.log('  pedido', num); suena('recibe'); rotulo(['Pedido confirmado', 'Con su número y su fecha de entrega']); await corre(2300);
  };

  // ==================== el móvil: la web, la cita con el asistente y el panel
  await abrePista('m', { width: 360, height: 640, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });
  await p.goto(U, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await abre(U); await sin(1500); tramo('mweb'); rotulo([G.tienda ? 'Su tienda, hecha para el móvil' : 'Su web, hecha para el móvil', 'Se lee sin ampliar y se usa con un dedo']); await web(); await baja(0, 900);
  let r = { t: '' }; if (G.tienda) await compra(); else {
  await p.evaluate(() => { const e = [...document.querySelectorAll('main [data-chat], header [data-chat], [data-chat]')].find((x) => { const r = x.getBoundingClientRect(); return r.width && r.top > 40 && r.bottom < innerHeight; }) || document.querySelector('.chat-flotante, .chat-flota, .wa-flota'); e?.setAttribute('data-vabre', ''); if (e?.dataset.texto) e.dataset.texto = ''; });   // sin la frase preparada del botón: la escribe la clienta
  await clic('[data-vabre]', 100); tramo('chat'); for (let i = 0; i < 60 && !(await p.evaluate(() => !!window.BOT && !document.getElementById('chat').hidden)); i++) { await espera(150); if (i % 3 === 0) await corre(34); }
  if (!(await p.evaluate(() => !!window.BOT && !document.getElementById('chat').hidden))) throw new Error(`${O}: el chat no se ha abierto`);
  await corre(250); rotulo(G.chat || ['Pide cita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp']);
  r = await escribe(G.frase, 700); let dicho = 1; const HECHO = /¡Hecho!|✅[^\n]*(confirmad|matr[ií]cula|apuntad|hecho|visita)/i;
  for (let k = 0; k < 14 && !HECHO.test(r.t); k++) {
    const t = r.t;
    if (dicho === 1 && k > 0) { rotulo(G.revisa || ['Solo ofrece huecos libres', 'Mira la agenda antes de contestar']); dicho = 2; }
    let otra = null; for (const [re, x] of G.dice || []) if (re.test(t)) { otra = x; break; }
    if (otra) { r = await escribe(otra, 500); continue; }
    if (/revisa|confirm|correcto|todo bien/i.test(t) && r.b.some((x) => /confirm|^s[ií]/i.test(x))) { await corre(500); r = await pulsa('^(sí|si|confirm)', 500); continue; }
    if (/nombre/i.test(t) && !r.lista) { r = await escribe(NOMBRE, 500); continue; }
    if (r.lista) { await p.evaluate(() => { document.querySelectorAll('[data-vl]').forEach((x) => x.removeAttribute('data-vl')); [...document.querySelectorAll('#chatMsgs [data-lista]:not([disabled])')].at(-1).setAttribute('data-vl', ''); }); await clic('[data-vl]', 420); r = (G.elige && await pulsa(G.elige, 450)) || await pulsa('^\\d{1,2}:\\d{2}', 450) || await pulsa('igual|cualquiera|sin preferencia', 450) || await pulsa('.', 450); continue; }
    if (r.b.length) { r = (G.elige && await pulsa(G.elige, 450)) || await pulsa('^\\d{1,2}:\\d{2}', 450) || await pulsa('^por la tarde', 450) || await pulsa('igual|cualquiera|sin preferencia', 450) || await pulsa(`^${r.b[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 450); continue; }
    r = await escribe(/mañana o por la tarde/i.test(t) ? 'por la tarde' : /qué día|cuándo/i.test(t) ? 'el viernes' : 'sí', 500);
  }
  if (!HECHO.test(r.t)) throw new Error(`${O}: la cita no se cerró. Última respuesta: ${r.t.slice(0, 200)}`);
  rotulo(G.hecho || ['Cita guardada', 'Cambiarla o anularla es igual de fácil']); await corre(2300);
  }

  // ==================== el panel, dos veces: en el móvil y en el ordenador
  const acerca = async (caja, entera) => {      // entera: que quepa todo lo señalado, no solo su principio
    if (caja && !movil) {      // en el ordenador, la cámara se acerca a su fila
      const { width: W, height: H } = p.viewport(), ancho = Math.min(W, Math.max(820, entera ? caja[2] + 90 : Math.min(caja[2] * .8, 900))), alto = ancho * H / W, x = Math.max(0, Math.min(W - ancho, caja[0] - 40)), y = Math.max(0, Math.min(H - alto, caja[1] + caja[3] / 2 - alto * .42)), N = Math.round(.8 * FPS);
      hoja.rotulos.at(-1).arriba = (caja[1] + caja[3] - y) / alto > .72;   // que el rótulo no tape su fila
      for (let i = 1; i <= N; i++) { const k2 = suave(i / N), w = W + (ancho - W) * k2; camara = { x: x * k2, y: y * k2, width: w, height: w * H / W, scale: W / w }; await paso(); }
    }
  };
  const suDia = (r.t.match(/\d{1,2}\/\d{1,2}/) || [])[0]; let esta = false;
  const panel = async (k) => {
    await abre(`${U}panel/`); await sin(600);
    if (await p.$('form button[type=submit]')) { await p.evaluate(() => document.querySelector('form button[type=submit]').click()); await espera(500); await sin(1200); }   // la puerta de entrada no se graba: no cuenta nada
    await p.evaluate(() => [...document.querySelectorAll('#pestanas button')].find((x) => x.getClientRects().length)?.click()); await sin(500);   // siempre desde la primera pestaña: el panel recuerda la última
    await p.evaluate(() => { if (!document.body.classList.contains('solo-panel')) document.getElementById('vistaPanel')?.click(); }); await sin(400);   // sin el simulador de chat al lado: aquí se enseña el panel
    tramo(k); await corre(250); rotulo(['Todo llega a tu panel', 'Desde el ordenador o desde el móvil']); await corre(1500);
    for (const id of G.panel || ['agenda', 'sala', 'clientes']) {
      const hay = await p.evaluate((x) => { const e = [...document.querySelectorAll(`#pestanas [data-g="${x}"], #pestanas [data-p="${x}"]`)].find((y) => y.getClientRects().length); e?.setAttribute('data-vp', x); return !!e; }, id);
      if (hay) await clic(`[data-vp="${id}"]`, /clientes|alumnos/.test(id) ? 500 : 900);
    }
    // la reserva puede ser de otro día: si el panel va por días, se pulsa el suyo
    if (suDia && !(await p.$('#buscar')) && await p.evaluate(([d, x]) => { const c = document.querySelector('#cont'); if (c.textContent.includes(x)) return false; const e = [...c.querySelectorAll('button')].find((y) => y.getClientRects().length && y.textContent.includes(d)); e?.setAttribute('data-vd', ''); return !!e; }, [suDia, NOMBRE])) await clic('[data-vd]', 600);
    if (await p.$('#buscar')) { await clic('#buscar', 120); for (let i = 1; i <= 5; i++) { await p.evaluate((t) => { const e = document.querySelector('#buscar'); e.focus({ preventScroll: true }); e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); }, NOMBRE.slice(0, i)); suena('tecla'); await corre(66); } await corre(250); }
    const caja = await p.evaluate((x) => {
      const f = [...document.querySelectorAll('#cont tbody tr:not(.dia), #cont .hueco-p, #cont .caja, #cont .lin, #cont li')].find((y) => y.getClientRects().length && y.textContent.includes(x)) || (() => { let e = [...document.querySelectorAll('#cont *')].filter((y) => y.getClientRects().length && y.textContent.includes(x)).at(-1); while (e && e.offsetHeight < 44 && e.parentElement?.id !== 'cont') e = e.parentElement; return e; })();
      if (!f) return null; f.scrollIntoView({ block: 'center' });
      f.animate([{ boxShadow: 'inset 0 0 0 3px #8F45FF', backgroundColor: '#8F45FF33' }, { boxShadow: 'inset 0 0 0 3px #8F45FF', backgroundColor: '#8F45FF1f' }], { duration: 900, iterations: 4, direction: 'alternate', easing: 'ease-in-out' });
      const q = f.getBoundingClientRect(); return [q.left, q.top, q.width, q.height];
    }, NOMBRE);
    if (seco) console.log('  en el panel:', caja, await p.evaluate(() => [...document.querySelectorAll('#pestanas button, #pestanas a')].filter((x) => x.getClientRects().length).map((x) => `${x.dataset.g || x.dataset.p}:${x.textContent.trim()}`).join(' · ')));
    if (caja) { esta = true; suena('dato'); rotulo(G.ahi || ['Aquí está Rocío', 'La ha apuntado el asistente, no tú']); }
    await acerca(caja); await corre(2300); camara = null;
  };
  // lo mismo en las tiendas: su pedido y el producto, con una unidad menos
  const senala = (sel, hasta) => p.evaluate(([s, x, h]) => {      // hasta: lo que tiene que verse a la derecha (el número de stock)
    const f = [...document.querySelectorAll(s)].find((y) => y.getClientRects().length && (h || y.textContent.includes(x))); if (!f) return null;
    f.style.scrollMarginTop = '96px'; f.scrollIntoView({ block: f.offsetHeight > innerHeight * .55 ? 'start' : 'center', behavior: 'instant' });
    f.animate([{ boxShadow: 'inset 0 0 0 3px #8F45FF', backgroundColor: '#8F45FF33' }, { boxShadow: 'inset 0 0 0 3px #8F45FF', backgroundColor: '#8F45FF1f' }], { duration: 900, iterations: 4, direction: 'alternate', easing: 'ease-in-out' });
    const q = f.getBoundingClientRect(), d = h && f.querySelector(h); return [q.left, q.top, d ? d.getBoundingClientRect().right - q.left : q.width, q.height];
  }, [sel, NOMBRE, hasta]);
  const panelTienda = async (k) => {
    await abre(`${U}gestion/`); await sin(900); await p.evaluate(() => document.querySelector('[data-p="hoy"]')?.click()); await sin(400);
    tramo(k); await corre(250); rotulo(['Todo llega a tu panel', 'Desde el ordenador o desde el móvil']); await corre(1500);
    await clic('[data-p="pedidos"]', 700); let caja = await senala('#cont .ped'); if (caja) { esta = true; suena('dato'); rotulo(['Aquí está Rocío', 'Pagado y por preparar']); } await acerca(caja); await corre(1900); camara = null;
    await p.evaluate(() => scrollTo(0, 0)); await clic('[data-p="productos"]', 600); caja = await senala(`#cont tr:has([data-uds="${G.tienda}"])`, '.uds-c'); if (seco) console.log('  en el panel:', esta, caja); if (caja) { suena('dato'); rotulo(['El stock ya ha bajado', 'Sin apuntar nada a mano']); } await acerca(caja, 1); await corre(2200); camara = null;
  };
  await (G.tienda ? panelTienda : panel)('mpanel'); hoja.tramos.mfin = ['m', n]; await p.close();
  const ORDENADOR = { width: 1440, height: 810, deviceScaleFactor: 4 / 3 };
  await abrePista('p', ORDENADOR); await (G.tienda ? panelTienda : panel)('panel'); hoja.tramos.pfin = ['p', n]; await p.close();
  await abrePista('w', ORDENADOR); await abre(U); await sin(1500); tramo('web'); await web(); hoja.tramos.wfin = ['w', n];
  await Promise.race([nav.close(), espera(4000)]);
  console.log(`${O}: grabado en ${Math.round((Date.now() - t0) / 1000)} s · panel ${esta ? 'con la cita' : 'SIN la cita'}${fallos.length ? ` · errores: ${[...new Set(fallos)].join(' | ')}` : ''}`);
  if (seco) { console.log('  segundos:', JSON.stringify(hoja.tramos)); return; }
  fs.writeFileSync(path.join(tmp, 'hoja.json'), JSON.stringify(hoja));
  console.log(execFileSync('python', ['previa-video.py', tmp], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf8' } }).trimEnd());
  if (conserva) console.log(`  pantallas en ${tmp}`); else try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 6, retryDelay: 500 }); } catch { /* Chrome aún lo suelta: Windows lo limpia */ }
}
for (const O of pedidos) await graba(O).catch((e) => console.log(`FALLO ${e.message}`));
process.exit(0);
