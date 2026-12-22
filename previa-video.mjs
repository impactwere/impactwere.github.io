// El vídeo de un minuto de cada plantilla (video/<oficio>.mp4): la web, una cita con el asistente de verdad y la cita en el panel.
//   node previa-video.mjs <base de las webs por oficio> <oficio…> [--seco]      (--seco: solo la conversación, sin grabar; para probar el guion)
// La página se graba con el reloj parado: se adelanta 1/30 s, se fotografía y se repite. Así sale fluido aunque el equipo vaya cargado.
// Necesita Chrome, ffmpeg, python con numpy y scipy y la banda de ../../Plantillas/BASE_plantilla-citas. No envía nada: todo pasa en el navegador.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { requiere, espera } from './pruebas/barrido.mjs';

const [BASE, ...resto] = process.argv.slice(2), seco = resto.includes('--seco'), pedidos = resto.filter((x) => !x.startsWith('--'));
const PLANTILLA = path.resolve('../../Plantillas/BASE_plantilla-citas');
// baja: por dónde pasa la cámara (selector o píxeles) · dice: lo que escribe la clienta, y con qué contesta si le preguntan · rotulos: web, chat y panel
const GUIONES = {
  taller: { marca: 'Motor Henares', que: 'Web de ejemplo para talleres', baja: ['#obra 50%', '#equipo', '#visita'], frase: 'cita para la revisión el martes a primera hora' },
  peluqueria: { marca: 'Malva', que: 'Web de ejemplo para peluquerías', baja: ['#servicios', '#equipo', '#visita'], frase: 'corte y barba con rubén el sábado' },
  estetica: { marca: 'Lirio', que: 'Web de ejemplo para centros de estética', baja: ['#flor 60%', '#bonos', '#equipo'], frase: 'manicura semipermanente el jueves por la tarde' },
  fisioterapia: { marca: 'Henares', que: 'Web de ejemplo para fisioterapeutas', baja: ['#cuerpo 50%', '#equipo', '#deporte'], frase: 'me duele la espalda, cita el lunes' },
  veterinaria: { marca: 'Huellas', que: 'Web de ejemplo para veterinarios', baja: ['#servicios', '#etapas', '#equipo'], frase: 'vacuna para mi perro el viernes' },
  clinica: { marca: 'Alcarria', que: 'Web de ejemplo para clínicas', baja: ['#consultas', '#primera', '#visita'], frase: 'quiero cita con la psicóloga el martes' },
  academia: { marca: 'Alcázar', que: 'Web de ejemplo para academias', baja: ['#nivel', '#clases', '#equipo'], frase: 'quiero hacer la prueba de nivel el martes por la tarde' },
  optica: { marca: 'Mirada Clara', que: 'Web de ejemplo para ópticas', baja: ['#revisiones', '#gafas', '#equipo'], frase: 'quiero graduarme el sábado por la mañana' },
  'escuela-infantil': { marca: 'Pequeñines', que: 'Web de ejemplo para escuelas infantiles', baja: ['#dia 55%', '#cuotas', '#aulas'], frase: 'quiero visitar la escuela el jueves por la mañana', chat: ['Pide la visita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Visita guardada', 'Cambiarla o anularla es igual de fácil'] },
  dental: { marca: 'Sonrisa Alcarria', que: 'Web de ejemplo para clínicas dentales', baja: ['#tratamientos', '#tono', '#equipo'], frase: 'quiero cita para revisión el martes por la tarde' },
  gimnasio: { marca: 'Atalaya', que: 'Web de ejemplo para gimnasios', baja: ['#barra 55%', '#clases', '#sueltos'], frase: 'quiero ir a ver el gimnasio', panel: ['agenda', 'visitas'], revisa: ['Solo ofrece huecos libres', 'Mira la agenda antes de contestar'], chat: ['Pide la visita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Visita guardada', 'Cambiarla o anularla es igual de fácil'] },
  restaurante: { marca: 'Casa Encina', que: 'Web de ejemplo para restaurantes', baja: ['#carta', '#menu-del-dia', '#reservar'], frase: 'mesa para 4 el sábado a las 21:30', chat: ['Reserva mesa en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Mesa guardada', 'Cambiarla o anularla es igual de fácil'], cierre: 'listos para llenar mesas' },
  autoescuela: { marca: 'Rotonda', que: 'Web de ejemplo para autoescuelas', baja: ['#tarifas', '#calculadora', '#practicas'], frase: 'quiero matricularme en el carnet de coche', chat: ['La matrícula, sin papeleo', 'Contesta el mismo asistente que usarías en WhatsApp'], hecho: ['Matrícula apuntada', 'La oficina la recibe al momento'], cierre: 'listos para dar de alta alumnos',
    dice: [[/fecha de nacimiento/i, '14/03/2004']], elige: '^coche|^10 pr|^\\d+ pr', panel: ['atencion'], revisa: ['Solo cuatro preguntas', 'Nombre, fecha, carnet y prácticas'], ahi: ['Aquí está Rocío', 'La ha apuntado el asistente, no la oficina'] },
};
const RUTA = { dental: '/dental-web/', autoescuela: '/autoescuela-web/' };
const NOMBRE = 'Rocío Blanco', FPS = 30;
const LETRA = `data:font/woff2;base64,${fs.readFileSync('fonts/bfdc8b35737e.woff2').toString('base64')}`, LOGO = `data:image/png;base64,${fs.readFileSync('marca/icono-192.png').toString('base64')}`;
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

// ---------- los rótulos, el cursor y el cierre, en su propia capa para no mezclarse con los estilos de la web
function capa(letra, logo) {
  const caja = document.createElement('div'); caja.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none'; document.body.append(caja);
  const r = caja.attachShadow({ mode: 'open' });
  new FontFace('Brico', `url(${letra})`, { weight: '200 800' }).load().then((f) => document.fonts.add(f));
  r.innerHTML = `<style>
    .rot{position:absolute;left:44px;bottom:44px;max-width:560px;padding:20px 26px 22px;border-radius:14px;background:#FFF8EF;color:#1A1230;box-shadow:0 18px 50px #0000004d;opacity:0;transform:translateY(14px);transition:opacity .28s,transform .28s cubic-bezier(.2,.8,.3,1)}
    .rot.on{opacity:1;transform:none}.rot.der{left:auto;right:44px}
    .rot b{display:block;font:800 36px/1.06 Brico,sans-serif;letter-spacing:-.02em}.rot span{display:block;margin-top:8px;font:400 20px/1.35 system-ui,sans-serif;color:#4a3f63}
    .rot.gran{left:76px;bottom:auto;top:50%;max-width:660px;padding:0;background:none;box-shadow:none;color:#F1EDFA;translate:0 -50%}.rot.gran b{font-size:66px;line-height:1}.rot.gran span{margin-top:18px;font-size:25px;color:#D9CFF0}
    .cur{position:absolute;left:0;top:0;width:32px;height:32px;transform:translate(900px,900px);transition:transform .55s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 4px #0009)}
    .cur i{position:absolute;left:-10px;top:-10px;width:40px;height:40px;border-radius:50%;border:3px solid #8F45FF;opacity:0}.cur.clic i{animation:c .42s ease-out both}@keyframes c{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}
    .fin{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:26px;background:#06040C;color:#F1EDFA;text-align:center;opacity:0;transition:opacity .45s}.fin.on{opacity:1}
    .fin img{width:104px;border-radius:24px}.fin h1{margin:0;font:800 84px/1.02 Brico,sans-serif;letter-spacing:-.03em}.fin p{margin:0;font:400 27px/1.4 system-ui,sans-serif;color:#C59BFF}
    .corte{position:absolute;inset:0;background:#06040C;opacity:0;transition:opacity .26s}.corte.on{opacity:1}
  </style><div class="rot"></div><div class="corte"></div><div class="fin"></div><div class="cur"><i></i><svg viewBox="0 0 24 24" width="32" height="32"><path d="M4 2l15 9-6.5 1.6L9.6 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg></div>`;
  const $ = (s) => r.querySelector(s);
  self.__v = {
    rotulo(t, lado) { const c = $('.rot'); c.classList.toggle('on', !!t); if (t) { c.classList.toggle('der', lado === 'der'); c.classList.toggle('gran', lado === 'gran'); c.innerHTML = '<b></b><span></span>'; c.children[0].textContent = t[0]; c.children[1].textContent = t[1] || ''; } },
    cursor(x, y) { $('.cur').style.transform = `translate(${x}px,${y}px)`; }, clic() { const c = $('.cur'); c.classList.remove('clic'); void c.offsetWidth; c.classList.add('clic'); },
    corte(on, ya) { const c = $('.corte'); c.style.transition = ya ? 'none' : ''; c.classList.toggle('on', on); void c.offsetWidth; c.style.transition = ''; },
    velo(on) { let d = document.getElementById('__velo'); if (!d) { d = document.createElement('div'); d.id = '__velo'; d.style.cssText = 'position:fixed;inset:0;z-index:89;background:#06040CEB;opacity:0;transition:opacity .4s;pointer-events:none'; document.body.append(d); void d.offsetWidth; } d.style.opacity = on ? 1 : 0; },
    portada(a, b) { const c = $('.fin'); if (!a) { c.classList.remove('on'); $('.cur').style.display = ''; return; } c.style.transition = 'none'; c.innerHTML = `<h1></h1><p></p>`; c.children[0].textContent = a; c.children[1].textContent = b; c.classList.add('on'); $('.cur').style.display = 'none'; void c.offsetWidth; c.style.transition = ''; },
    fin(a, b) { const c = $('.fin'); c.innerHTML = `<img src="${logo}" alt=""><h1></h1><p>impactwere.com</p>`; c.querySelector('h1').innerHTML = `${a}<br>${b}`; c.classList.add('on'); $('.cur').style.display = 'none'; },
  };
}

async function graba(O) {
  const G = GUIONES[O]; if (!G) throw new Error(`No hay guion de ${O}`);
  const U = `${BASE}${RUTA[O] || `/oficios-web/${O}/`}`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), `video-${O}-`));
  const nav = await requiere('puppeteer-core').launch({ executablePath: chrome, headless: 'new', userDataDir: path.join(tmp, 'perfil'), args: ['--no-sandbox', '--hide-scrollbars', '--use-angle=d3d11', '--ignore-gpu-blocklist'], protocolTimeout: 180000 });
  const p = await nav.newPage(); await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 4 / 3 }); await p.setBypassCSP(true);
  const fallos = []; p.on('pageerror', (e) => fallos.push(e.message));
  await p.evaluateOnNewDocument(reloj, '2026-11-25T10:20:00');
  let n = 0; const sonidos = [], suena = (k, dt = 0) => sonidos.push({ k, t: Math.round(n * 1000 / FPS) + dt }), v = (f, ...a) => p.evaluate((g, b) => { self.__v[g](...b); }, f, a);
  // un fotograma: corre el reloj 1/30 s y se guarda la pantalla
  const paso = async (y) => {
    await p.evaluate((dt, y) => { if (y !== null) scrollTo(0, y); self.__paso(dt); }, 1000 / FPS, y ?? null);
    if (!seco) fs.writeFileSync(path.join(tmp, `${String(n).padStart(5, '0')}.jpg`), await p.screenshot({ type: 'jpeg', quality: 92, optimizeForSpeed: true }));
    n++;
  };
  const corre = async (ms) => { for (let i = Math.round(ms * FPS / 1000); i > 0; i--) await paso(); };
  const sin = async (ms) => { for (let i = 0; i < ms / 50; i++) await p.evaluate(() => self.__paso(50)); };   // adelanta sin grabar
  const abre = async (url) => { await p.goto(url, { waitUntil: 'networkidle0', timeout: 60000 }); await p.evaluate(() => document.fonts.ready.then(() => 0)); await p.evaluate(capa, LETRA, LOGO); await p.evaluate(() => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); }); await espera(300); };
  const baja = async (destino, ms) => {
    const [a, b] = await p.evaluate((d) => { if (typeof d === 'number') return [scrollY, d]; const [s, k] = d.split(' '), e = document.querySelector(s); if (!e) return [scrollY, null]; const q = e.getBoundingClientRect(); return [scrollY, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(q.top + scrollY + (k ? parseFloat(k) / 100 * q.height : -40)))]; }, destino);
    if (b === null) throw new Error(`${O}: no encuentro ${destino}`);
    const N = Math.round((ms ?? Math.min(3400, 1200 + Math.abs(b - a) * .55)) * FPS / 1000);
    for (let i = 1; i <= N; i++) { const k = i / N, e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; await paso(a + (b - a) * e); }
  };
  const donde = (sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const clic = async (sel, luego = 300) => {
    let q = await donde(sel); if (!q) throw new Error(`${O}: no encuentro ${sel}`);
    await v('cursor', q.x, q.y); await corre(620);
    for (let i = 0; i < 4; i++) { const z = await donde(sel); if (!z || Math.abs(z.x - q.x) + Math.abs(z.y - q.y) < 4) break; q = z; await v('cursor', q.x, q.y); await corre(330); }   // el chat se ha movido mientras iba el cursor
    await v('clic'); suena('envio'); await p.mouse.click(q.x, q.y); await corre(luego);
  };
  // ---------- el chat: es el asistente de verdad; aquí solo se le contesta
  const leido = () => p.evaluate(() => { const l = [...document.querySelectorAll('#chatMsgs .cm.el')], u = l.at(-1); return { n: l.length, t: u?.innerText || '', b: [...document.querySelectorAll('#chatMsgs .cm-acc button:not([disabled])')].map((x) => x.textContent.trim()), lista: !!document.querySelector('#chatMsgs [data-lista]:not([disabled])') }; });
  const contesta = async (antes) => { let r; for (let i = 0; i < 60; i++) { await corre(130); r = await leido(); if (r.n > antes) break; } for (let i = 0; i < 6; i++) { await corre(200); const m = await leido(); if (m.n === r.n) break; r = m; } suena('recibe'); let u = await leido(); if (!u.b.length) { await corre(450); u = await leido(); } return u; };
  const escribe = async (t, leer) => {
    const { n: antes } = await leido(); await p.focus('#chatTexto');
    for (const c of t) { await p.keyboard.type(c); suena('tecla'); await corre(40); }
    await corre(240); await p.keyboard.press('Enter'); suena('envio'); const r = await contesta(antes); if (seco) console.log(`  yo> ${t}\n  el> ${r.t.replace(/\n+/g, ' / ').slice(0, 260)}\n      [${r.b.join(' | ')}]`); await corre(leer); return r;
  };
  const pulsa = async (re, leer) => {
    const hay = await p.evaluate((x) => { const hoja = document.querySelector('#chat .hoja'), e = [...(hoja ? hoja.querySelectorAll('button') : document.querySelectorAll('#chat button:not([disabled])'))].find((y) => y.getClientRects().length && new RegExp(x, 'i').test(y.textContent.trim())); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); document.querySelectorAll('[data-vc]').forEach((y) => y.removeAttribute('data-vc')); e.setAttribute('data-vc', ''); return e.textContent.trim(); }, re);
    if (!hay) return null; const { n: antes } = await leido(); await corre(120); await clic('[data-vc]', 60); const r = await contesta(antes); if (seco) console.log(`  yo> [${hay}]\n  el> ${r.t.replace(/\n+/g, ' / ').slice(0, 260)}\n      [${r.b.join(' | ')}]`); await corre(leer); return r;
  };

  // ==================== 1 · la web
  await p.goto(U, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await abre(U); await v('portada', G.marca, G.que); await sin(900); suena('escena', 150);
  await corre(1500); await v('portada', null); await corre(2600);
  for (const [i, d] of G.baja.entries()) { await baja(d); if (i === 0) await v('rotulo', ['Todo lo que preguntan, a la vista', 'Servicios, precios y horario salen de la misma ficha que usa el asistente'], 'der'); await corre(i === 0 ? 2300 : 1300); if (i === 0) await v('rotulo', null); }
  await baja(0, 1300); await corre(200);

  // ==================== 2 · la cita con el asistente
  await p.evaluate(() => { const e = [...document.querySelectorAll('main [data-chat], header [data-chat], [data-chat]')].find((x) => { const r = x.getBoundingClientRect(); return r.width && r.top > 60 && r.bottom < innerHeight; }) || document.querySelector('.chat-flotante, .chat-flota, .wa-flota'); e?.setAttribute('data-vabre', ''); if (e?.dataset.texto) e.dataset.texto = ''; });   // sin la frase preparada del botón: la escribe la clienta
  await clic('[data-vabre]', 300); for (let i = 0; i < 40 && !(await p.evaluate(() => !!window.BOT && !document.getElementById('chat').hidden)); i++) { await espera(150); await corre(34); }
  if (process.env.FOTO) { await p.screenshot({ path: process.env.FOTO }); console.log(await p.evaluate(() => `chat oculto ${document.getElementById('chat').hidden} · BOT ${typeof window.BOT} · y ${scrollY}`)); }
  await p.evaluate(() => { const c = document.getElementById('chat'); c.style.zoom = '1.32'; c.style.zIndex = '90'; c.style.height = '580px'; c.style.right = '24px'; c.style.bottom = '16px'; });
  await v('velo', true); await v('rotulo', G.chat || ['Pide cita en una frase', 'Contesta el mismo asistente que usarías en WhatsApp'], 'gran'); await corre(700);
  let r = await escribe(G.frase, 1200), dicho = 1; const HECHO = /¡Hecho!|✅[^\n]*(confirmad|matr[ií]cula|apuntad|hecho|visita)/i;
  for (let k = 0; k < 14 && !HECHO.test(r.t); k++) {
    const t = r.t;
    if (dicho === 1 && k > 0) { await v('rotulo', G.revisa || ['Solo ofrece huecos libres', 'Mira la agenda antes de contestar'], 'gran'); dicho = 2; }
    let otra = null; for (const [re, x] of G.dice || []) if (re.test(t)) { otra = x; break; }
    if (otra) { r = await escribe(otra, 900); continue; }
    if (/revisa|confirm|correcto|todo bien/i.test(t) && r.b.some((x) => /confirm|^s[ií]/i.test(x))) { r = await pulsa('^(sí|si|confirm)', 1000); continue; }
    if (/nombre/i.test(t) && !r.lista) { r = await escribe(NOMBRE, 1000); continue; }
    if (r.lista) { await p.evaluate(() => { document.querySelectorAll('[data-vl]').forEach((x) => x.removeAttribute('data-vl')); [...document.querySelectorAll('#chatMsgs [data-lista]:not([disabled])')].at(-1).setAttribute('data-vl', ''); }); await clic('[data-vl]', 500); r = (G.elige && await pulsa(G.elige, 900)) || await pulsa('^\\d{1,2}:\\d{2}', 900) || await pulsa('igual|cualquiera|sin preferencia', 900) || await pulsa('.', 900); continue; }
    if (r.b.length) { r = (G.elige && await pulsa(G.elige, 900)) || await pulsa('^\\d{1,2}:\\d{2}', 900) || await pulsa('^por la tarde', 900) || await pulsa('igual|cualquiera|sin preferencia', 900) || await pulsa(`^${r.b[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 900); continue; }
    r = await escribe(/mañana o por la tarde/i.test(t) ? 'por la tarde' : /qué día|cuándo/i.test(t) ? 'el viernes' : 'sí', 900);
  }
  if (!HECHO.test(r.t)) throw new Error(`${O}: la cita no se cerró. Última respuesta: ${r.t.slice(0, 200)}`);
  await v('rotulo', G.hecho || ['Cita guardada', 'Cambiarla o anularla es igual de fácil'], 'gran'); await corre(2600);

  // ==================== 3 · el panel
  await v('rotulo', null); await v('corte', true); await corre(330);
  await p.evaluate((ks) => { for (const k of ks) localStorage.setItem(`${k}:soloPanel`, '1'); localStorage.setItem('soloPanel', '1'); }, [O, O.replace('-infantil', '')]);
  await abre(`${U}panel/`); await v('corte', true, true); await sin(700); await v('corte', false); await corre(500);
  await v('rotulo', ['Todo llega a tu panel', 'Desde el ordenador o el móvil, para todo el equipo'], 'der');
  if (await p.$('form button[type=submit]')) await clic('form button[type=submit]', 700);
  await corre(2300);
  for (const id of G.panel || ['agenda', 'sala', 'clientes']) {
    const hay = await p.evaluate((k) => { const e = [...document.querySelectorAll(`#pestanas [data-g="${k}"], #pestanas [data-p="${k}"]`)].find((x) => x.getClientRects().length); e?.setAttribute('data-vp', k); return !!e; }, id);
    if (hay) { await clic(`[data-vp="${id}"]`, 900); if (!/clientes|alumnos/.test(id)) await corre(700); }
  }
  // la reserva puede ser de otro día: si el panel va por días, se pulsa el suyo
  const suDia = (r.t.match(/\d{1,2}\/\d{1,2}/) || [])[0];
  if (suDia && !(await p.$('#buscar')) && await p.evaluate(([d, x]) => { const c = document.querySelector('#cont'); if (c.textContent.includes(x)) return false; const e = [...c.querySelectorAll('button')].find((y) => y.getClientRects().length && y.textContent.includes(d)); e?.setAttribute('data-vd', ''); return !!e; }, [suDia, NOMBRE])) await clic('[data-vd]', 900);
  const enPanel = async () => p.evaluate((x) => { const f = [...document.querySelectorAll('#cont tbody tr:not(.dia), #cont .hueco-p, #cont .caja, #cont .lin, #cont li')].find((y) => y.textContent.includes(x)) || (() => { let e = [...document.querySelectorAll('#cont *')].filter((y) => y.getClientRects().length && y.textContent.includes(x)).at(-1); while (e && e.offsetHeight < 44 && e.parentElement?.id !== 'cont') e = e.parentElement; return e; })(); if (!f) return false; f.scrollIntoView({ block: 'center' }); f.animate([{ boxShadow: 'inset 0 0 0 3px #8F45FF', backgroundColor: '#8F45FF33' }, { boxShadow: 'inset 0 0 0 3px #8F45FF00', backgroundColor: '#8F45FF00' }], { duration: 1500, iterations: 2, easing: 'ease-out' }); return true; }, NOMBRE);
  if (await p.$('#buscar')) { await clic('#buscar', 200); for (let i = 1; i <= NOMBRE.length; i++) { await p.evaluate((t) => { const e = document.querySelector('#buscar'); e.focus(); e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); }, NOMBRE.slice(0, i)); suena('tecla'); await corre(66); } await corre(400); }
  const esta = await enPanel(); if (seco) console.log('  en el panel:', esta, await p.evaluate(() => [...document.querySelectorAll('#pestanas button, #pestanas a')].filter((x) => x.getClientRects().length).map((x) => `${x.dataset.g || x.dataset.p}:${x.textContent.trim()}`).join(' · ')));
  if (esta) { suena('dato'); await v('rotulo', G.ahi || ['Aquí está Rocío', 'La ha apuntado el asistente, no tú'], 'der'); }
  await corre(3000);

  // ==================== 4 · el cierre
  await v('rotulo', null); await v('fin', 'Tu web y tu asistente,', G.cierre || 'listos para dar citas'); suena('escena', 100); await corre(4000);
  await Promise.race([nav.close(), espera(4000)]);
  const seg = n / FPS; console.log(`${O}: ${seg.toFixed(1)} s · panel ${esta ? 'con la cita' : 'SIN la cita'}${fallos.length ? ` · errores: ${[...new Set(fallos)].join(' | ')}` : ''}`);
  if (!seco) {
    sonidos.sort((a, b) => a.t - b.t); fs.writeFileSync(path.join(tmp, 'sonidos.json'), JSON.stringify({ duracion: Math.round(seg * 1000), sonidos }));
    execFileSync('python', [path.join(PLANTILLA, 'scripts/video/audio4.py'), path.join(tmp, 'sonidos.json'), path.join(PLANTILLA, 'video/sfx'), path.join(tmp, 'banda.wav')], { stdio: 'ignore' });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, '%05d.jpg'), '-i', path.join(tmp, 'banda.wav'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p',
      '-af', 'loudnorm=I=-21:TP=-3:LRA=9', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-shortest', '-movflags', '+faststart', `video/${O}.mp4`]);
    // la portada (la web, sin letreros) y las miniaturas de la barra de avance: una cada 3 s, en mosaico de 10 columnas
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '3.4', '-i', `video/${O}.mp4`, '-frames:v', '1', '-vf', 'scale=960:540', '-q:v', '4', `video/${O}.jpg`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `video/${O}.mp4`, '-vf', `fps=1/3,scale=192:108,tile=10x${Math.ceil(seg / 30)}`, '-frames:v', '1', '-q:v', '5', `video/miniaturas/${O}.jpg`]);
    console.log(`  dur: '${seg >= 60 ? '1 min ' : ''}${Math.round(seg % 60)} s'`);
    console.log(`  video/${O}.mp4 ${fs.statSync(`video/${O}.mp4`).size >> 10} KB`);
  }
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 6, retryDelay: 500 }); } catch { /* Chrome aún lo suelta: Windows lo limpia */ }
}
for (const O of pedidos) await graba(O).catch((e) => console.log(`FALLO ${e.message}`));
process.exit(0);
