// Simulaciones de visitantes: cada «persona» entra con un objetivo y un aparato, hace lo que haría alguien de
// verdad (tocar, escribir, volver atrás, equivocarse) y se comprueba con datos que lo consigue.
//   CHROME=<chrome.exe> node pruebas/recorridos.mjs http://127.0.0.1:8792 [--solo marta,teclado] [--json salida.json] [--fotos carpeta]
// Se prueba la vista previa local. No se pulsa enviar en aplicaciones externas.
import fs from 'node:fs';
import path from 'node:path';
import { navegador, pestana, espera, recorre, mide } from './barrido.mjs';

const a = process.argv.slice(2), opcion = (n) => { const i = a.indexOf(`--${n}`); return i < 0 ? null : a[i + 1]; };
const base = (a.find((x) => /^https?:/.test(x)) || 'http://127.0.0.1:8792').replace(/\/$/, '');
const solo = opcion('solo')?.split(','), fotos = opcion('fotos'); if (fotos) fs.mkdirSync(fotos, { recursive: true });
const PAGINAS = ['index', 'servicios', 'plantillas', 'seguridad', 'calidad', 'mantenimiento', 'nightwere', 'contratar', 'nosotros'];
const resultados = [];
let actual = null;
const ok = (cond, texto, detalle = '') => { actual.pasos.push({ bien: !!cond, texto, detalle: cond ? '' : String(detalle).slice(0, 300) }); console.log(`  ${cond ? '✓' : '✗'} ${texto}${cond || !detalle ? '' : ` → ${String(detalle).slice(0, 200)}`}`); return !!cond; };
const abre = async (p, pag, extra = '') => { await p.goto(`${base}/${pag}${pag.includes('.') || pag === '' ? '' : '.html'}${extra}`, { waitUntil: 'load', timeout: 60000 }); await espera(1200); };
const texto = (p, sel) => p.$eval(sel, (e) => e.innerText.trim()).catch(() => '');
const seVe = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }, sel);
const toca = async (p, sel) => { const e = await p.$(sel); if (!e) return false; await e.evaluate((x) => x.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })); await espera(300); const tactil = (await p.viewport()).hasTouch; try { if (tactil) await e.tap(); else await e.click(); } catch { await e.evaluate((x) => x.click()); } await espera(350); return true; };
// espera a que algo pase (hasta `ms`) y dice si ha pasado: con el equipo cargado, mirar a los 400 ms da fallos que no son de la web
const llega = (p, f, ms = 5000, ...con) => p.waitForFunction(f, { timeout: ms, polling: 100 }, ...con).then(() => true, () => false);
const foto = async (p, nombre) => { if (fotos) await p.screenshot({ path: path.join(fotos, `${actual.id}-${nombre}.jpg`), type: 'jpeg', quality: 72 }); };
// el menú del teléfono abierto: cuántas opciones hay y cuáles son pequeñas para el dedo, se salen o tienen algo encima
const mideMenu = (p) => p.evaluate(() => { const l = [...document.querySelectorAll('#menu a')].map((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { e: e.textContent.trim(), bien: r.height >= 44 && r.width >= 80 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && e.contains(t) && e.scrollWidth <= e.clientWidth + 1 }; }); return { n: l.length, malas: l.filter((x) => !x.bien).map((x) => x.e) }; });
// la portada de la página, entera: el titular se lee, la calle está puesta y no queda ninguna transición a medias
const portada = (p) => llega(p, () => { const c = document.querySelector('.b-ventana, .c-calle'), h = document.querySelector('h1').getBoundingClientRect(), fotos = [...document.querySelectorAll('.b-ventana img, .c-calle img')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.left < innerWidth && r.right > 0 && r.top < innerHeight && r.bottom > 0; }); return c && getComputedStyle(c).opacity === '1' && h.top > 0 && h.bottom < innerHeight && fotos.length && fotos.every((e) => e.complete && e.naturalWidth > 0) && !document.getAnimations().some((x) => x.effect?.pseudoElement?.startsWith('::view-transition')); });
const sinErrores = (p, cuando) => ok(!p.errores.length, `sin errores ${cuando}`, p.errores.join(' | '));

async function rellena(p, { nombre = 'Marta Ruiz', negocio = 'Peluquería', servicio = 0, donde = 'Peluquería Marta, Azuqueca', contacto = '600 11 22 33', mensaje = '' } = {}, conTeclado = false) {
  const sig = async () => { if (conTeclado) await p.keyboard.press('Enter'); else await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(750); };
  await p.focus('#fNombre'); await p.type('#fNombre', nombre); await sig();
  await p.type('#fNegocio', negocio); await sig();
  if (servicio !== null) await p.evaluate((n) => { const c = document.querySelectorAll('.paso[data-p="servicios"] input[type=checkbox]')[n]; c?.click(); }, servicio);
  await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(750);
  if (donde) await p.type('#fDonde', donde); await sig();
  await p.type('#fContacto', contacto);
  await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(750);
  if (mensaje) await p.type('#fMensaje', mensaje);
}

// las piezas que se tocan (Servicios, Seguridad y Calidad), en un tamaño de pantalla
async function tocaPiezas(b, ancho, alto) {
  const p = await pestana(b, { ancho, alto }), donde = `a ${ancho} px`;
  await abre(p, 'servicios'); await toca(p, '#monta label:has([data-b=tienda])');
  ok(await llega(p, () => { const t = document.querySelector('.tel-b[data-b=tienda]').getBoundingClientRect(), m = document.querySelector('.p-tel').getBoundingClientRect(), c = document.querySelector('.cab,header').getBoundingClientRect(); return t.height > 80 && m.top >= c.top && m.bottom <= innerHeight + 1 && t.top < m.bottom - 60; }), `${donde}, enciende la tienda y la ve aparecer en la muestra, sin moverse de sitio`);
  ok(/lo básico, reservas y tienda$/.test(await texto(p, '#montaTxt')), 'el resumen dice lo que lleva', await texto(p, '#montaTxt'));
  await toca(p, '#monta label:has([data-b=reservas])'); await espera(600);
  ok(await p.$eval('.tel-b[data-b=reservas]', (e) => e.getBoundingClientRect().height < 2) && /lo básico y tienda$/.test(await texto(p, '#montaTxt')), 'al apagar las reservas, desaparecen de la muestra y del resumen');
  // con todo encendido: el aviso del panel tapaba el nombre del negocio y el globo del asistente, el pie
  for (const x of ['asistente', 'panel']) await toca(p, `#monta label:has([data-b=${x}])`);
  ok(await llega(p, () => { const c = (s) => document.querySelector(s).getBoundingClientRect(), a = c('.tel-aviso'), m = c('.tel-pan'), l = c('.tel-pie'), g = c('.tel-chat span'), t = document.querySelector('.tel-pie'), fin = l.bottom - parseFloat(getComputedStyle(t).paddingBottom); return a.height > 30 && a.bottom <= m.top + 1 && a.left >= m.left - 1 && a.right <= m.right + 1 && fin <= g.top + 1; }) && /Pedido nuevo/.test(await texto(p, '#montaAviso')), `${donde}, con el panel y el asistente, ni el aviso ni el globo tapan la web, y el aviso habla de lo que ha elegido`, await texto(p, '#montaAviso'));
  for (const x of ['asistente', 'panel']) await toca(p, `#monta label:has([data-b=${x}])`);
  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '#montaVa')]); await espera(1200);
  ok(await p.evaluate(() => [...document.querySelectorAll('[name=servicios]:checked')].map((x) => x.value).sort().join() === 'Página web,Tienda online' && document.querySelector('#fMensaje').value === 'Quiero una web con tienda online.' && !/monta/.test(location.href)), 'y el formulario ya sabe lo que ha elegido', await p.evaluate(() => `${location.href} ${document.querySelector('#fMensaje').value}`));
  await abre(p, 'nosotros', '#contacto?monta=<b>x</b>,constructor,tienda');
  ok(await p.$eval('#fMensaje', (e) => e.value === 'Quiero una web con tienda online.'), 'si alguien cambia el enlace a mano, solo entran las piezas que existen', await p.$eval('#fMensaje', (e) => e.value));
  await abre(p, 'seguridad');
  for (const [n, dice] of [[1, /89,00/], [2, /de 1 en adelante/], [3, /aviso firmado/], [4, /solo sus pedidos/], [5, /no ejecuta nada/]]) {
    await toca(p, `label[for=truco${n}]`); await espera(900);
    const r = await p.evaluate(() => [...document.querySelectorAll('.p-papel')].filter((e) => getComputedStyle(e).visibility === 'visible' && e.offsetHeight).map((e) => e.innerText));
    ok(r.length === 1 && dice.test(r[0]) && /No cuela/.test(r[0]), `${donde}, truco ${n}: sale solo su papel, con lo que hace el servidor`, r.join(' | '));
  }
  ok(await p.evaluate((w) => document.documentElement.scrollWidth <= w, ancho), 'nada se sale a lo ancho');
  sinErrores(p, 'tocándolo todo'); await p.close();
}

const PERSONAS = {
  // ---------------------------------------------------------------------------------------------
  marta: ['Marta, peluquera, entra desde el móvil y quiere pedir la demo', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'index');
    for (let i = 0; i < 6 && !(await seVe(p, 'h1')); i++) await espera(500);   // la primera página paga el arranque del navegador
    ok(await seVe(p, 'h1'), 'el titular se ve en la primera pantalla');
    ok(await p.evaluate(() => { const r = document.querySelector('.c-calle .c-rotulo').getBoundingClientRect(); return r.top > document.querySelector('.barra').getBoundingClientRect().bottom && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth && r.width > innerWidth * .4; }), 'el rótulo de la calle se ve entero en la primera pantalla');
    await p.type('#miNombre', 'Peluquería Marta'); await espera(300);
    ok(await p.evaluate(() => { const r = document.querySelector('.c-calle .c-rotulo'), s = r.firstElementChild; return s.textContent === 'Peluquería Marta' && s.offsetWidth <= r.clientWidth && s.offsetHeight <= r.clientHeight; }), 'al escribir su negocio, sale en el rótulo y cabe entero');
    await toca(p, '#miForma button'); await espera(6800);
    ok(await p.evaluate(() => document.querySelector('.c-calle').classList.contains('encendida') && +getComputedStyle(document.querySelector('.c-son')).opacity > .95 && document.querySelector('#reloj').textContent === '23:40'), 'al encender el rótulo se hace de noche y el reloj llega a las 23:40', await texto(p, '#reloj'));
    ok(await p.$$eval('#charla li.sale', (x) => x.length) >= 3, 'y la conversación sale del rótulo');
    await foto(p, '0-calle');
    await p.$eval('#miNombre', (e) => { e.value = ''; e.dispatchEvent(new Event('input')); });
    await p.$eval('#escena', (e) => e.scrollIntoView({ behavior: 'instant', block: 'start' })); await espera(700);
    await toca(p, '#selector [data-k="pelu"]'); await espera(900);
    ok(/peluquer/i.test(await texto(p, '#negocio')), 'al tocar «Peluquería» la conversación pasa a ser la de una peluquería', await texto(p, '#negocio'));
    const antes = await p.$$eval('#chat .burbuja', (x) => x.length);
    await toca(p, '#prueba button'); await espera(2600);
    ok(await p.$$eval('#chat .burbuja', (x) => x.length) > antes || (await p.$$eval('#chat .burbuja', (x) => x.length)) >= 2, 'al tocar una pregunta el asistente contesta');
    await foto(p, '1-portada');
    await p.evaluate(() => scrollTo({ top: 900, behavior: 'instant' })); await espera(700); await p.evaluate(() => scrollTo({ top: 1500, behavior: 'instant' })); await espera(700);
    ok(await p.evaluate(() => document.querySelector('.barra').getBoundingClientRect().top >= 0) && await seVe(p, '#bMenu'), 'al bajar, el botón del menú sigue a mano');
    ok(await llega(p, () => document.querySelector('#muelle').classList.contains('aparte')), 'y los botones de abajo se apartan para dejar leer');
    await p.evaluate(() => scrollTo({ top: 1300, behavior: 'instant' })); await espera(700); await p.evaluate(() => scrollTo({ top: 1100, behavior: 'instant' })); 
    ok(await llega(p, () => !document.querySelector('#muelle').classList.contains('aparte')), 'al subir un poco, los botones de abajo vuelven');
    await toca(p, '#bMenu'); await espera(300);
    const menu = await mideMenu(p);
    ok(menu.n === 11 && !menu.malas.length, 'el menú se abre con las ocho páginas y los tres contactos a la vista, grandes para el dedo y sin nada encima', JSON.stringify(menu));
    ok(await seVe(p, '#menu a[aria-current="page"]'), 'y marca dónde está');
    await foto(p, '1-menu');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '.menu-pie .demo')]); await espera(1200);
    ok(/nosotros\.html#contacto/.test(p.url()), '«Pide una demo gratis» del menú lleva al formulario de Nosotros', p.url());
    ok(await seVe(p, '#contacto h2') && !(await seVe(p, '#menu')), 'al llegar se ve el titular del formulario, con el menú cerrado');
    await p.$eval('#formSol', (e) => e.scrollIntoView({ block: 'center' })); await espera(400);
    ok(await p.evaluate(() => { const aviso = document.querySelector('#avisoContacto'); return aviso.getBoundingClientRect().height > 0 && aviso.getBoundingClientRect().top < document.querySelector('#fNombre').getBoundingClientRect().top && !!aviso.querySelector('a[href*="legal"]'); }), 'privacidad y enlace accesibles antes del primer campo');
    await rellena(p, { mensaje: 'Somos tres y cogemos las citas por teléfono.' });
    await foto(p, '2-formulario');
    await toca(p, '#fEnviar'); await espera(1500);
    const fin = await texto(p, '#mensaje');
    ok(/Marta Ruiz/.test(fin) && /600 11 22 33/.test(fin) && /Falta enviarlo/.test(await texto(p, '#listoT')), 'prepara el borrador con los datos y aclara que falta enviarlo', fin.slice(-160));
    const caja = await p.evaluate(() => { const e = document.querySelector('#listoT'); if (!e) return null; const r = e.getBoundingClientRect(); return { ancho: r.width, arriba: r.top, abajo: r.bottom, alto: innerHeight, barra: document.querySelector('.barra').getBoundingClientRect().bottom }; });
    ok(caja && caja.ancho > 120 && caja.arriba >= caja.barra - 2 && caja.abajo <= caja.alto + 2, 'el aviso de envío pendiente se ve en pantalla sin buscarlo (no queda fuera ni tapado por la barra)', JSON.stringify(caja));
    ok(!p.fuera.some(u => /formsubmit|Marta|600.11.22/.test(u)) && await p.evaluate(() => !sessionStorage.getItem('iw-solicitud')), 'no transmite la solicitud ni guarda sin permiso');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nada se desborda a lo ancho');
    await foto(p, '3-borrador'); sinErrores(p, 'en todo el recorrido'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  jorge: ['Jorge, gerente de un gimnasio, mira desde el portátil qué se ofrece, las plantillas y cómo se contrata', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    await abre(p, 'index');
    ok(await p.$$eval('#menu a', (x) => x.filter((e) => e.getBoundingClientRect().width > 0).length) >= 8, 'las ocho páginas están a la vista en el menú');
    ok(await p.evaluate(() => { const r = document.querySelector('.acciones-cab .boton').getBoundingClientRect(); return r.right <= innerWidth && r.width > 60; }), 'el botón de solicitar se ve entero en la cabecera');
    // la calle de los oficios: las flechas pasan al siguiente local y todo lo demás cambia con él
    await p.$eval('#escena', (e) => e.scrollIntoView({ behavior: 'instant', block: 'center' })); await espera(1200);
    // al pasar a 3D la pantalla sale de su marco: el nombre del negocio se quedaba pegado al borde de arriba
    await llega(p, () => document.querySelector('#escenario').classList.contains('en3d'));
    ok(await p.$eval('.wa-cab', (e) => parseFloat(getComputedStyle(e).paddingTop) >= 30), 'en el móvil del asistente, el nombre del negocio tiene su aire por arriba, también en 3D', await p.$eval('.wa-cab', (e) => getComputedStyle(e).paddingTop));
    await toca(p, '#ofLuego'); await espera(1500);
    ok(await p.$eval('#selector [data-k="auto"]', (e) => { const r = e.getBoundingClientRect(); return e.getAttribute('aria-selected') === 'true' && r.left >= 0 && r.right <= innerWidth; }), 'la flecha pasa a la autoescuela y su local queda a la vista');
    ok(await p.evaluate(() => /autoescuela/.test(document.querySelector('#escEnlace').href) && /previa\/autoescuela\.webp/.test(document.querySelector('#escFoto').src) && !!document.querySelector('#semana .nueva').textContent), 'el escaparate enseña la web de ese oficio y la trastienda, su agenda');
    // el móvil 3D y las preguntas rápidas no se tapan entre sí: el ratón llega a los botones y al local elegido
    // si la persona mueve la fila, la demo (que cambia sola de oficio) no se la quita de las manos
    await p.hover('#selector [data-k="auto"]'); await p.mouse.wheel({ deltaX: 900 }); await espera(700);
    const donde = () => p.$eval('#selector', (e) => Math.round(e.scrollLeft)); const mia = await donde();
    await p.evaluate(() => { reproducir('gym'); }); await espera(1200);
    ok(Math.abs(await donde() - mia) < 4, 'la demo no mueve la fila mientras la persona la está mirando', `${mia} → ${await donde()}`);
    await toca(p, '#ofAntes'); await espera(1200);
    ok(Math.abs(await donde() - mia) > 40, 'y al elegir un oficio, la fila vuelve a seguirle');
    const tapados = await p.evaluate(() => [...document.querySelectorAll('#selector button[aria-selected="true"], #prueba button, .c-flechas button')].filter((e) => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const c = e.getBoundingClientRect(); if (!c.width) return false; const t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !(t === e || e.contains(t)); }).map((e) => (e.getAttribute('aria-label') || e.innerText).trim()));
    ok(!tapados.length, 'nada tapa los botones de oficio ni las preguntas rápidas (el ratón llega a todos)', tapados.join(', '));
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '#menu a[data-p="servicios"]')]); await espera(2500);
    ok(/servicios\.html/.test(p.url()) && await seVe(p, 'h1'), 'Servicios abre y se ve el titular');
    ok(await p.$eval('#menu a[aria-current="page"]', (e) => e.dataset.p === 'servicios').catch(() => false), 'el menú marca Servicios');
    ok(await portada(p), 'la calle ha llegado hasta el mercado de Servicios y el titular se lee encima');
    await toca(p, '#srv-tienda a'); await espera(1200);
    ok(/tienda-online|#/.test(p.url()), 'cada puesto del mercado lleva a su servicio', p.url());
    await foto(p, '1-servicios');
    await abre(p, 'plantillas'); await espera(1500);
    ok(await seVe(p, 'h1'), 'Plantillas tiene su titular');
    ok(await p.$$eval('#plFila [role=tab]', (x) => x.length) === 17 && await p.$$eval('#plSel option', (x) => x.length) === 17, 'la calle tiene diecisiete locales (trece oficios y cuatro tiendas) y el desplegable, los mismos');
    const centrado = (k) => p.evaluate((x) => { const r = document.querySelector(`#pl-${x}`).getBoundingClientRect(); const v = document.querySelector('#plFila').closest('.c-plano').getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - (v.left + v.width / 2)) < 6; }, k);
    ok(await centrado('gym') && await p.$eval('#pl-gym', (e) => e.getAttribute('aria-selected') === 'true'), 'empieza delante del gimnasio');
    await toca(p, '#plSig'); await espera(1600);
    ok(await centrado('auto') && await p.$eval('#plSel', (e) => e.value === 'auto'), 'la flecha lleva al local de al lado y el desplegable lo sigue');
    await toca(p, '#plAnt'); await espera(1500); await toca(p, '#plAnt'); await espera(1800);
    ok(await centrado('alimentacion') && await p.$eval('#plSel', (e) => e.value === 'alimentacion'), 'hacia atrás desde el primero, la calle da la vuelta y sale la última tienda');
    await p.select('#plSel', 'taller'); await espera(2200);
    ok(await centrado('taller') && await p.$eval('#pl-taller', (e) => e.getAttribute('aria-selected') === 'true'), 'al elegir «Taller» en el desplegable la calle va hasta él');
    await toca(p, '#plEntra'); await espera(1500);
    ok(await p.evaluate(() => { const r = document.querySelector('#escaparate').getBoundingClientRect(); return Math.abs(r.top) < 120; }), '«Entrar» baja a su escaparate');
    ok(await llega(p, () => { const w = document.querySelector('#plWeb'), m = document.querySelector('#plMovil'); return /previa\/taller\.webp/.test(w.src) && w.naturalWidth > 0 && /previa\/taller-m\.webp/.test(m.src) && m.naturalWidth > 0; }), 'el escaparate y el móvil enseñan la web del taller');
    ok(await p.evaluate(() => { const w = document.querySelector('#plWeb').getBoundingClientRect(), e = document.querySelector('.p-vitrina').getBoundingClientRect(); return w.width > e.width * .6 && w.height > e.height * .4; }), 'y la web llena el cristal del escaparate');
    ok(/oficios-web\/taller\/$/.test(await p.$eval('#plInfo a.boton.p', (a) => a.href)) && /oficios-web\/taller\/panel\/$/.test(await p.$eval('#plInfo .b-acc .c-ir', (a) => a.href)) && /taller\/$/.test(await p.$eval('#plCristal', (a) => a.href)), 'la ficha y el cristal llevan a su web, y la ficha también a su panel');
    ok(/video\/taller\.mp4$/.test(await p.$eval('#plVideo', (e) => e.getAttribute('src'))) && /taller/.test(await texto(p, '#plVideoT')), 'el vídeo de abajo pasa a ser el del taller');
    ok(await p.evaluate(() => document.getElementById('plVidNombre').textContent === 'un taller'), 'y el titular lo dice');
    await toca(p, '#plPlay'); await espera(3500);
    const cajaV = await p.evaluate(() => { const v = document.querySelector('#plPanel').getBoundingClientRect(); return { forma: v.width / v.height, dentro: v.left >= 0 && v.right <= innerWidth }; });
    ok(cajaV.dentro && Math.abs(cajaV.forma - 16 / 9) < 0.03, 'el vídeo se ve entero y mantiene su forma', JSON.stringify(cajaV));
    const v = await p.$eval('#plVideo', (e) => ({ src: e.currentSrc || e.src, estado: e.readyState, t: e.currentTime, error: e.error?.code || 0 })).catch(() => null);
    ok(v && v.src && !v.error && v.estado >= 2, 'el vídeo de la plantilla carga', JSON.stringify(v));
    ok(await llega(p, () => document.querySelector('#plVideo').currentTime > .2, 10000), 'y se reproduce al darle a reproducir', JSON.stringify(v));   // con el equipo cargado tarda más de 3,5 s
    await p.$eval('#guia', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(500);
    ok(/tu taller/.test(await texto(p, '#guiaT')) && await p.$$eval('#pLista button', (x) => x.length) > 0, 'la guía habla del taller y su panel tiene avisos que se pueden pulsar');
    await p.evaluate(() => { location.hash = '#tienda-moda'; }); await espera(1800);
    ok(await p.$eval('#plVideo', (e) => e.paused && /video\/tienda-moda(-m)?\.mp4$/.test(e.src)) && /tienda de moda/.test(await texto(p, '#plVideoT')) && /Lona & Hilo/.test(await texto(p, '#plInfo h2')), 'al pasar a una tienda, el vídeo se para y se cambia por el de su compra, y la ficha es la suya', await p.$eval('#plVideo', (e) => e.src));
    ok(await p.evaluate(() => { const t = document.querySelector('#guia').innerText; return /Pedidos por preparar/.test(t) && !/huecos|clase|Agenda/.test(t) && /camiseta|sudadera|talla/i.test(document.querySelector('#pLista').innerText); }), 'y su panel habla de pedidos y tallas, no de citas');
    await foto(p, '2-plantillas');
    await abre(p, 'contratar');
    ok(!/\d\s?€/.test(await texto(p, 'main')), 'en Contratar no aparece ningún precio');
    await toca(p, 'a[href="#pasos"]'); await espera(1300);
    ok(await p.evaluate(() => { const r = document.querySelector('#pasos').getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.top > -200; }), '«Los cuatro pasos» baja a los pasos');
    await p.evaluate(() => scrollTo(0, 0)); await espera(500);
    await foto(p, '3-contratar');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '.b-hero a.boton.p')]); await espera(900);
    ok(/nosotros\.html/.test(p.url()), '«Pide tu demo gratuita» lleva al formulario', p.url());
    await p.goBack({ waitUntil: 'load' }); await espera(1500);
    ok(/contratar\.html/.test(p.url()) && await seVe(p, 'h1') && await portada(p), 'al volver atrás la página sigue entera, con su calle');
    sinErrores(p, 'en todo el recorrido'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  teclado: ['Lucía no usa ratón: recorre la web y pide el servicio solo con el teclado', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    await abre(p, 'index');
    await p.keyboard.press('Tab'); await llega(p, () => document.activeElement.matches('.saltar') && document.activeElement.getBoundingClientRect().top >= 0, 3000);
    const primero = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return { t: e.textContent.trim(), visible: r.top >= 0 && r.height > 0 }; });
    ok(/saltar/i.test(primero.t) && primero.visible, 'lo primero que coge el foco es «Saltar al contenido», y se ve', JSON.stringify(primero));
    await p.keyboard.press('Enter'); await espera(400);
    ok(await p.evaluate(() => !!document.activeElement.closest('main') || location.hash === '#principal'), 'y al pulsarlo salta al contenido');
    // el foco se tiene que ver en todo lo que se puede pulsar
    const sinFoco = [];
    for (const pag of ['index', 'contratar', 'nosotros']) {
      await abre(p, pag);
      for (let n = 0; n < 34; n++) {
        await p.keyboard.press('Tab'); await espera(40);
        const r = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const marca = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; const q = e.getBoundingClientRect(); return { marca, nombre: (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().slice(0, 30), fuera: q.width === 0 || q.bottom < 0 || q.top > innerHeight || q.right < 0 || q.left > innerWidth, oculto: !!e.closest('[aria-hidden="true"]') }; });
        if (r && !r.marca) sinFoco.push(`${pag}: ${r.nombre}`);
        if (r && r.oculto) sinFoco.push(`${pag}: el foco entra en algo oculto (${r.nombre})`);
      }
    }
    ok(!sinFoco.length, 'el foco se ve en todos los enlaces, botones y campos', [...new Set(sinFoco)].slice(0, 6).join(' | '));
    await abre(p, 'nosotros', '#contacto');
    await rellena(p, { nombre: 'Lucía Sanz', negocio: 'Academia', contacto: 'lucia@ejemplo.es' }, true);
    await p.keyboard.down('Control'); await p.keyboard.press('Enter'); await p.keyboard.up('Control'); await espera(300);
    await p.focus('#fEnviar'); await p.keyboard.press('Enter');
    await espera(1500);
    ok(/Lucía Sanz/.test(await texto(p, '#mensaje')) && await p.evaluate(() => document.activeElement.id === 'resultado'), 'prepara el mensaje y enfoca la vista previa solo con teclado');
    sinErrores(p, 'con teclado'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  despistado: ['Andrés se equivoca al rellenar: deja huecos, escribe mal el contacto, corrige y prepara el mensaje dos veces', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'nosotros', '#contacto');
    await p.$eval('#formSol', (e) => e.scrollIntoView({ block: 'center' })); await espera(300);
    await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(400);
    ok(await p.evaluate(() => { const e = document.querySelector('.paso.activo .error'); return e && !e.hidden && e.getBoundingClientRect().height > 0; }), 'si no pone el nombre, se lo dicen al lado del campo');
    ok(await p.$eval('.paso.activo', (e) => e.dataset.p === 'nombre'), 'y no le dejan seguir sin nombre');
    await p.type('#fNombre', '<img src=x onerror=alert(1)> Andrés'); await toca(p, '.paso.activo .sig'); await espera(750);
    ok(await p.evaluate(() => !document.querySelector('#hiloC img')), 'un nombre con código no se ejecuta ni rompe la conversación');
    await p.type('#fNegocio', 'Bar 🍺 El Rincón'); await toca(p, '.paso.activo .sig'); await espera(750);
    await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(750);
    await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(750);
    await p.type('#fContacto', 'andres'); await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(500);
    ok(await p.evaluate(() => { const e = document.querySelector('.paso[data-p="contacto"] .error'); return e && !e.hidden; }), 'un contacto que no es teléfono ni correo se avisa');
    await p.$eval('#fContacto', (e) => { e.value = ''; }); await p.type('#fContacto', '61122'); await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(400);
    ok(await p.$eval('.paso.activo', (e) => e.dataset.p === 'contacto'), 'un teléfono con pocas cifras tampoco pasa');
    await p.$eval('#fContacto', (e) => { e.value = ''; }); await p.type('#fContacto', '+34 611 22 33 44'); await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(750);
    // corrige el nombre tocando su respuesta
    await toca(p, '#hiloC [data-vuelve="0"]'); await espera(500);
    ok(await p.$eval('.paso.activo', (e) => e.dataset.p === 'nombre'), 'tocando una respuesta anterior vuelve a esa pregunta');
    await p.$eval('#fNombre', (e) => { e.value = ''; }); await p.type('#fNombre', 'Andrés');
    for (let n = 0; n < 5; n++) { await toca(p, '.paso.activo .sig, .paso.activo .sig-l'); await espera(650); }
    ok(await p.$eval('#fNegocio', (e) => e.value === 'Bar 🍺 El Rincón') && await p.$eval('#fContacto', (e) => /611/.test(e.value)), 'al corregir no pierde lo que ya había escrito');
    ok(await p.evaluate(() => !sessionStorage.getItem('iw-solicitud')), 'sin marcar guardar, el borrador no persiste');
    await toca(p, '#guardarBorrador');
    ok(await p.evaluate(() => JSON.parse(sessionStorage.getItem('iw-solicitud') || '{}').solicitado === true), 'guarda solo si se le pide');
    await p.reload({ waitUntil: 'load' }); await espera(1200);
    ok(await p.$eval('#fNombre', (e) => e.value === 'Andrés') && await p.$eval('#fNegocio', (e) => e.value === 'Bar 🍺 El Rincón') && await p.$eval('.paso.activo', (e) => e.dataset.p === 'mensaje'),
      'si recarga la página sin querer, no pierde lo contestado y sigue donde estaba', await p.evaluate(() => `paso «${document.querySelector('.paso.activo')?.dataset.p}», nombre «${document.querySelector('#fNombre').value}»`));
    await p.$eval('#fEnviar', (e) => { e.click(); e.click(); }); await espera(1600);
    ok(!p.fuera.some(u => /formsubmit|Andr/.test(u)), 'preparar un mensaje dos veces no lo transmite');
    ok(/Andrés/.test(await texto(p, '#mensaje')), 'mantiene una vista previa');
    await toca(p, '#borrarBorrador');
    ok(await p.evaluate(() => !sessionStorage.getItem('iw-solicitud') && !document.querySelector('#fNombre').value && !document.querySelector('#mensaje').textContent && document.querySelector('#resultado').hidden && !document.querySelector('#abrirWa').hasAttribute('href')), 'borrar elimina también el enlace, el nombre y la vista previa');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nada se desborda con textos raros');
    sinErrores(p, 'equivocándose'); await p.close();

    // Solo se verifican los destinos preparados. No abrir las aplicaciones externas.
    const q = await pestana(b, { ancho: 390, alto: 844 });
    await abre(q, 'nosotros', '#contacto'); await rellena(q, { nombre: 'Andrés', negocio: 'Bar' }); await toca(q, '#fEnviar'); await espera(1500);
    ok(await q.$eval('#resultado', (e) => !e.hidden), 'el visitante puede elegir WhatsApp, correo o copiar');
    ok(await q.$eval('#abrirWa', (e) => /wa\.me\/34699416366\?text=Hola/.test(e.href)), 'el botón de WhatsApp lleva el mensaje ya escrito');
    ok(await q.$eval('#abrirCorreo', (e) => /^mailto:impactwere@gmail\.com\?subject=/.test(e.href)), 'y el del correo también');
    ok(/Andrés/.test(await texto(q, '#mensaje')), 'el mensaje se ve para poder copiarlo');
    ok(await q.$eval('#fEnviar', (e) => !e.disabled), 'se puede volver a preparar el mensaje');
    await q.close();
  }],

  // ---------------------------------------------------------------------------------------------
  hostelero: ['Paco, dueño de un bar, mira desde el móvil qué incluye cada servicio, abre los ejemplos y pregunta al asistente', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'servicios');
    await p.$eval('#servicios', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(400);
    const puestos = await p.$$eval('#servicios .p-mercado>li', (l) => l.map((e) => ({ n: e.querySelectorAll('li').length, foto: !!e.querySelector('img')?.getAttribute('src'), va: !!e.querySelector('a[href]') })));
    ok(puestos.length === 6 && puestos.every((t) => t.n >= 3 && t.foto && t.va), 'el mercado tiene seis puestos, cada uno con lo que incluye y su enlace', JSON.stringify(puestos));
    ok(!(await p.$('#webs')) && !(await p.$('#probada')), 'en Servicios ya no están los ejemplos (ahora en Plantillas) ni el bloque de pruebas');
    ok(!(await p.$('a[href*="trabajos.html"]')), 'ya no queda ningún enlace a la página de trabajos');
    await p.$eval('#modulos', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(400);
    ok((await p.$$eval('#modulos .p-piezas>li', (l) => l.length)) === 7 && /Cuéntanos tu idea/.test(await texto(p, '#modulos')), 've las funciones que se pueden añadir y cómo pedir otra cosa');
    // el asistente de la web (abajo a la derecha): contesta, no inventa y deja el WhatsApp preparado; nunca se abre WhatsApp de verdad
    await p.evaluate(() => scrollBy({ top: -80, behavior: 'instant' }));   // al bajar se apartan para dejar leer; al subir un poco, vuelven
    await llega(p, () => getComputedStyle(document.querySelector('#muelle')).opacity === '1');
    ok(await seVe(p, '#muAs') && await seVe(p, '#muWa'), 've el asistente y el WhatsApp abajo a la derecha');
    await toca(p, '#muAs'); await llega(p, () => { const m = document.querySelector('#muPanel'); return m && !m.hidden && +getComputedStyle(m).opacity > .9 && /asistente/i.test(document.querySelector('#muMsgs')?.innerText || ''); });
    ok(await seVe(p, '#muPanel') && /asistente/i.test(await texto(p, '#muMsgs')), 'al tocarlo se abre el asistente y saluda');
    const pregunta = async (q) => { await p.$eval('#muTxt', (e, v) => { e.value = v; }, q); await p.$eval('#muForm', (f) => f.requestSubmit()); await espera(1500); return p.$eval('#muMsgs', (m) => { const b = [...m.querySelectorAll('.mu-m.bot')].pop(); const a = b.nextElementSibling; return { t: b.innerText, enlaces: a && a.classList.contains('mu-acc') ? [...a.children].map((x) => x.href) : [] }; }); };
    let r = await pregunta('¿Cuánto cuesta una web para mi bar?');
    ok(/negociable/.test(r.t) && /demo gratuita y sin compromiso/.test(r.t) && !/\d+ ?€/.test(r.t), 'si pregunta el precio: es negociable, demo gratuita sin compromiso y ninguna cifra inventada', r.t);
    ok(r.enlaces.some((h) => /nosotros\.html#contacto/.test(h)), 'y le deja el enlace para pedir la demo');
    r = await pregunta('¿me hacéis la declaración de la renta?');
    ok(/persona del equipo/.test(r.t) && r.enlaces.some((h) => /wa\.me\/34699416366\?text=.*renta/.test(h)), 'lo que no sabe no se lo inventa: lo pasa a una persona con la pregunta ya escrita', r.t);
    r = await pregunta('<img src=x onerror=alert(1)>');
    ok(!(await p.$('#muMsgs img')), 'lo que escribe el visitante nunca se pinta como HTML');
    await toca(p, '#muX'); await espera(300);
    ok(!(await seVe(p, '#muPanel')), 'se cierra con su botón');
    await toca(p, '#muWa'); await espera(400);
    ok(await seVe(p, '#muIr') && /wa\.me\/34699416366/.test(await p.$eval('#muIr', (e) => e.href)), 'el botón de WhatsApp abre un diálogo que lleva al número de la empresa');
    await p.$eval('#muTxt', (e) => { e.value = 'Hola, quiero una demo para mi bar'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    ok(/demo%20para%20mi%20bar/.test(await p.$eval('#muIr', (e) => e.href)), 'y el mensaje que escribe viaja en el enlace');
    sinErrores(p, 'al usar el asistente'); foto(p, 'asistente');
    await p.close();
    const q = await pestana(b, { ancho: 1366, alto: 768, tactil: false });
    await abre(q, 'plantillas', '#tiendas'); await espera(1800);
    ok(await q.$eval('#pl-suplementos', (e) => e.getAttribute('aria-selected') === 'true') && await q.$eval('#plMovil', (i) => /tienda-suplementos-m\.webp/.test(i.src)), 'con plantillas.html#tiendas llega a la primera tienda, ya dentro');
    const tiendas = [];
    for (let i = 0; i < 4; i++) { tiendas.push(...await q.$$eval('#plInfo .b-acc a', (l) => l.map((a) => a.getAttribute('href')))); await q.evaluate(() => [...document.querySelectorAll('#plInfo .b-nota a')].at(-1).click()); await espera(1500); }
    ok(new Set(tiendas).size === 8 && tiendas.every((x) => x.startsWith('tiendas/')), 'pasando de local en local, cada una de las cuatro tiendas tiene su enlace a la tienda y a su panel', JSON.stringify(tiendas));
    for (const u of tiendas) { const r = await q.evaluate((x) => fetch(x).then((y) => y.ok).catch(() => false), u); ok(r, `el ejemplo ${u} abre`); }
    const muelle = await q.evaluate(() => { const r = [...document.querySelectorAll('#muelle .mu-b')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect()); return r.length >= 2 && r.every((x) => Math.abs(x.top + x.height / 2 - (r[0].top + r[0].height / 2)) < 3); });
    ok(muelle, 'los botones de WhatsApp y del asistente van en fila, no en columna');
    ok(await q.$eval('footer a[href^="tel:"]', (e) => /699 41 63 66/.test(e.textContent)), 'el teléfono está en el pie');
    await q.click('#muAs'); await espera(400); await q.keyboard.press('Escape'); await espera(300);
    ok(!(await seVe(q, '#muPanel')), 'el asistente se cierra con Escape');
    sinErrores(q, 'al mirar las tiendas'); foto(q, 'tiendas');
    await q.close();
  }],
  sinjs: ['Un navegador sin JavaScript (o que lo bloquea): todo lo importante se tiene que poder leer y usar', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844, sinJs: true });
    for (const pag of PAGINAS) {
      await abre(p, pag); await recorre(p, 60);
      // las entradas de la primera pantalla duran 1,25 s: se miran acabadas (desde aquí, que sin JavaScript no hay relojes en la página)
      for (let i = 0; i < 40 && await p.evaluate(() => document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime < 1e5)); i++) await espera(250);
      const r = await p.evaluate(() => {
        const visible = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || +s.opacity < 0.5) return false; } return true; };
        const ocultos = [...document.querySelectorAll('main h1, main h2, main h3, main p, main li')].filter((e) => e.getClientRects().length && e.innerText?.trim().length > 12 && !e.closest('[hidden],noscript,template,[aria-hidden="true"]') && !visible(e));
        return { h1: !!document.querySelector('h1') && visible(document.querySelector('h1')), menu: document.querySelectorAll('#menu a[href]').length, ocultos: ocultos.slice(0, 3).map((e) => e.innerText.trim().slice(0, 40)), n: ocultos.length, ancho: document.documentElement.scrollWidth };
      });
      ok(r.h1 && r.menu >= 8 && !r.n && r.ancho <= 391, `${pag}: se lee entera sin JavaScript`, `titular ${r.h1}, menú ${r.menu}, ${r.n} textos ocultos (${r.ocultos.join(' / ')}), ancho ${r.ancho}`);
    }
    await abre(p, 'nosotros', '#contacto');
    const f = await p.evaluate(() => { const f = document.querySelector('#formSol'); const campos = [...f.querySelectorAll('input:not([type=hidden]):not(.miel),textarea')].filter((e) => e.getBoundingClientRect().height > 0 && e.tabIndex >= 0).length; return { accion: f.getAttribute('action') || '', metodo: f.method, campos, enviar: !!f.querySelector('[type=submit]') && f.querySelector('[type=submit]').getBoundingClientRect().height > 0 }; });
    ok(!f.accion && !f.campos && !f.enviar && await p.evaluate(() => Array.from(document.querySelectorAll('noscript a[href^="mailto:"]')).some(e => e.getBoundingClientRect().height > 0)), 'sin JavaScript no hay envío accidental y queda disponible el correo', JSON.stringify(f));
    ok(await p.evaluate(() => [...document.querySelectorAll('a[href^="tel:"], a[href^="https://wa.me"]')].some((e) => e.getBoundingClientRect().height > 0)), 'y siempre hay un teléfono o WhatsApp que pulsar');
    await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  videos: ['Rosa, de una clínica, prefiere ver un vídeo a leer: Seguridad y Calidad, en el portátil, en la tableta y en el móvil de pie', async (b) => {
    for (const [ancho, alto, cual] of [[1366, 768, ''], [768, 1024, '-720'], [390, 844, '-m']]) for (const pag of ['seguridad', 'calidad']) {
      const p = await pestana(b, { ancho, alto }), pedidos = [];
      p.on('request', (r) => { if (/\.mp4/.test(r.url())) pedidos.push(r.url()); });
      await abre(p, pag); const antes = pedidos.length;
      await p.$eval('#video', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await llega(p, () => document.querySelector('.presenta-foto').naturalWidth > 0);
      const foto = await p.$eval('.presenta-foto', (e) => ({ src: e.currentSrc.split('/').pop(), w: e.naturalWidth }));
      ok(!antes && foto.w > 0 && foto.src === pag + (cual === '-m' ? '-m' : '') + '.webp', `${pag}, ${ancho} px: sale su portada y el vídeo no se descarga al abrir la página`, JSON.stringify({ antes, foto }));
      await toca(p, '#presentaPlay');
      const anda = await llega(p, () => document.querySelector('#presentaVideo').currentTime > .5, 15000), v = await p.$eval('#presentaVideo', (e) => ({ src: e.currentSrc.split('/').pop(), dura: e.duration, controles: e.controls, w: e.videoWidth, h: e.videoHeight, caja: e.clientWidth / e.clientHeight }));
      ok(anda && v.src === `${pag}${cual}.mp4` && v.controles && Math.abs(v.dura - (pag === 'seguridad' ? 100.8 : 102)) < .3, `${pag}, ${ancho} px: al pulsar suena el vídeo que toca, con sus controles`, JSON.stringify(v));
      ok(Math.abs(v.caja - v.w / v.h) < .02 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${pag}, ${ancho} px: se ve entero, sin recortes`, JSON.stringify(v));
      // la barra de secciones: siete, se pulsan, llevan a su sitio y marcan por dónde va; con ratón caen justo encima de la grabada
      const caps = await p.$$eval('#presentaCaps button', (l) => l.map((e) => { const r = e.getBoundingClientRect(), v = document.querySelector('#presentaV').getBoundingClientRect(); return { n: e.textContent, s: +e.dataset.s, alto: r.height, x: (r.left - v.left) / v.width, dentro: r.top >= v.top - 1 && r.bottom < v.top + v.height * .12, debajo: r.top >= v.bottom }; }));
      ok(caps.length === 7 && (ancho > 900 ? caps.every((x, i) => x.dentro && Math.abs(x.x - (.05 + i * .13036)) < .004) : caps.every((x) => x.debajo && x.alto >= 44)), `${pag}, ${ancho} px: las siete secciones están en su sitio`, JSON.stringify(caps));
      await toca(p, '#presentaCaps button:nth-child(5)');
      const salto = await llega(p, (s) => { const v = document.querySelector('#presentaVideo'); return !v.paused && v.currentTime > s && v.currentTime < s + 8 && document.querySelector('#presentaCaps [aria-current]')?.dataset.s === String(s); }, 15000, caps[4].s);
      ok(salto, `${pag}, ${ancho} px: al pulsar «${caps[4].n}» el vídeo va a esa sección y la marca`, await p.evaluate(() => `${document.querySelector('#presentaVideo').currentTime} ${document.querySelector('#presentaCaps [aria-current]')?.textContent}`));
      sinErrores(p, `en ${pag} con el vídeo`); await p.close();
    }
  }],

  // ---------------------------------------------------------------------------------------------
  sin3d: ['Un aparato sin 3D (three.js no llega o no hay WebGL): la web se ve con sus imágenes de reserva', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768, corta: /\/vendor\/three\// });
    for (const pag of ['index', 'servicios', 'seguridad', 'contratar', 'nosotros']) {
      await abre(p, pag); await recorre(p, 200); await espera(600);
      const r = await p.evaluate(() => {
        const cajas = [...document.querySelectorAll('.obj3d')].filter((e) => e.getBoundingClientRect().height > 40);
        const vacias = cajas.filter((e) => { const i = e.querySelector('img'); return !e.classList.contains('en3d') && !(i && i.complete && i.naturalWidth > 0 && getComputedStyle(i).display !== 'none' && +getComputedStyle(i).opacity > 0.2); });
        return { cajas: cajas.length, vacias: vacias.map((e) => e.dataset['3d'] + ' ' + e.className).join(', '), h1: !!document.querySelector('h1'), menu: !!document.querySelector('#menu a[aria-current], body.pagina-contacto') };
      });
      ok(r.h1 && !r.vacias, `${pag}: sin 3D no queda ningún hueco vacío`, r.vacias);
    }
    await abre(p, 'index'); await p.$eval('#escenario', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await espera(1500);   // la demo arranca al verse
    await toca(p, '#selector [data-k="rest"]'); await espera(900);
    ok(/restaurante|Encina/i.test(await texto(p, '#negocio')), 'el móvil de la portada sigue funcionando (plano) sin 3D', await texto(p, '#negocio'));
    ok(!p.errores.filter((e) => !/three|import|module/i.test(e)).length, 'y no salta ningún otro error', p.errores.join(' | '));
    await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  quieto: ['Alguien con «reducir movimiento» activado: nada se mueve solo y no falta contenido', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768, movimientoReducido: true });
    for (const pag of ['index', 'servicios', 'plantillas', 'contratar']) {
      await abre(p, pag); await recorre(p, 120); await espera(600);
      const r = await p.evaluate(() => {
        const corriendo = document.getAnimations().filter((x) => x.playState === 'running' && (x.effect?.getComputedTiming().iterations === Infinity || x.effect?.getComputedTiming().duration > 1500)).map((x) => (x.effect?.target?.className || x.effect?.target?.tagName || '?').toString().slice(0, 30));
        const ocultos = [...document.querySelectorAll('main h1, main h2, main h3, main p')].filter((e) => e.innerText?.trim().length > 12 && !e.closest('[hidden],[aria-hidden="true"],.paso:not(.activo)') && (() => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none') return false; if (+s.opacity < 0.5) return true; } return false; })());
        return { corriendo: [...new Set(corriendo)].slice(0, 5), ocultos: ocultos.slice(0, 3).map((e) => e.innerText.trim().slice(0, 40)) };
      });
      ok(!r.corriendo.length, `${pag}: no hay animaciones en bucle`, r.corriendo.join(', '));
      ok(!r.ocultos.length, `${pag}: no queda texto sin aparecer`, r.ocultos.join(' / '));
    }
    sinErrores(p, 'con movimiento reducido'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  apretado: ['Pantallas difíciles: un móvil pequeño, el móvil tumbado y el navegador con la letra al 200 %', async (b) => {
    for (const [nombre, ancho, alto] of [['móvil pequeño de 320', 320, 568], ['móvil tumbado', 844, 390], ['letra al 200 % en un portátil', 683, 384]]) {
      const p = await pestana(b, { ancho, alto, tactil: ancho !== 683 });
      const malas = [];
      for (const pag of PAGINAS) {
        await abre(p, pag); await recorre(p, 90);
        const h = await mide(p, false);
        const graves = h.filter((x) => /desborda|se sale|imagen rota|texto cortado/.test(x));
        const titular = await p.evaluate(() => { const r = document.querySelector('h1').getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth + 1 && r.left >= -1; });
        if (graves.length || !titular || p.errores.length) malas.push(`${pag}: ${[...graves, ...(titular ? [] : ['el titular no cabe']), ...p.errores].join('; ')}`);
        p.errores.length = 0;
      }
      ok(!malas.length, `${nombre}: todas las páginas caben y se leen`, malas.join(' ‖ '));
      await p.close();
    }
    // el titular de Inicio, con el móvil tumbado, va sobre cielo: las casas de detrás se funden antes de llegar a él
    const p = await pestana(b, { ancho: 844, alto: 340, tactil: true }), pisa = [];
    for (const [w, h] of [[844, 340], [932, 430], [667, 331]]) {
      await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true }); await abre(p, 'index');
      const r = await p.evaluate(() => { const c = document.querySelector('.c-calle .c-plano'), k = c.getBoundingClientRect(), m = getComputedStyle(c).maskImage.match(/([\d.]+)%/), t = document.querySelector('.c-calle h1').getBoundingClientRect(), f = document.querySelector('.c-forma').getBoundingClientRect(); return { titular: Math.round(t.bottom), casas: Math.round(k.top + k.height * (m ? m[1] / 100 : 0)), cabe: f.bottom < innerHeight }; });
      if (r.titular > r.casas + 14 || !r.cabe) pisa.push(`${w}×${h} ${JSON.stringify(r)}`);   // 14: los primeros píxeles del fundido aún son casi cielo
    }
    ok(!pisa.length, 'móvil tumbado: ninguna casa queda detrás del titular de Inicio', pisa.join(' · ')); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  enlaces: ['Alguien llega con un enlace viejo, escribe mal una dirección o gira el móvil a mitad', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    for (const [viejo, nuevo] of [['#plantillas', /plantillas\.html/], ['#trabajos', /plantillas\.html/], ['#seguridad', /seguridad\.html/], ['#trato', /plantillas\.html#guia/], ['#contacto', /nosotros\.html#contacto/]]) {
      await abre(p, 'index', viejo); await espera(500);
      ok(nuevo.test(p.url()), `el enlace antiguo index.html${viejo} lleva a su página nueva`, p.url());
    }
    const r = await p.goto(`${base}/una/carpeta/que-no-existe.html`, { waitUntil: 'load' }).catch(() => null); await espera(900);
    p.errores.splice(0, p.errores.length, ...p.errores.filter((x) => !/^404 \/una\/carpeta\/que-no-existe\.html/.test(x)));   // ese 404 es el que se busca
    if (r && r.status() === 404 && /Aquí no hay nada/.test(await texto(p, 'h1'))) {
      ok(await p.evaluate(() => getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)' && document.styleSheets.length > 0 && [...document.styleSheets].some((s) => { try { return s.cssRules.length > 50; } catch { return false; } })), 'la página de error carga sus estilos aunque la dirección esté dentro de una carpeta');
      ok(await p.$eval('#menu a[data-p="servicios"]', (e) => new URL(e.href).pathname === '/servicios.html'), 'y sus enlaces llevan a las páginas buenas');
    } else {
      // el servidor de pruebas no sirve 404.html: se comprueba la página suelta
      await abre(p, '404');
      ok(await p.$eval('base', (e) => e.getAttribute('href') === '/').catch(() => false), 'la página de error lleva <base href="/">, así funciona desde cualquier carpeta');
      ok(await seVe(p, 'h1') && await p.$$eval('main a[href]', (x) => x.length) >= 2, 'y ofrece por dónde seguir');
    }
    await abre(p, 'servicios'); await p.evaluate(() => scrollTo(0, 700)); await espera(400);
    await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true }); await espera(900);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'al girar el móvil la página se recoloca sin desbordarse');
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await espera(900);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1) && await seVe(p, '#bMenu'), 'y al volver a ponerlo de pie, también');
    sinErrores(p, 'con enlaces viejos y giros'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  invitado: ['Alguien abre el enlace que le hemos mandado con el nombre de su negocio ya puesto', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    await abre(p, 'index', `#negocio=${encodeURIComponent('Óptica Núñez & Hijos')}`);
    ok(await p.$$eval('[data-minombre]', (x) => x.length > 3 && x.every((e) => e.textContent === 'Óptica Núñez & Hijos')), 'su nombre sale en el rótulo, la furgoneta, el panel y el amanecer');
    ok(await p.$$eval('.c-rotulo', (x) => x.every((r) => { const a = r.getBoundingClientRect(), t = r.firstElementChild.getBoundingClientRect(); return t.left >= a.left - 1 && t.right <= a.right + 1; })), 'y cabe entero en todos los rótulos');
    ok(await p.$eval('.c-amanecer .boton', (e) => { const u = new URL(e.href); return !u.search && u.hash === `#contacto?negocio=${encodeURIComponent('Óptica Núñez & Hijos')}`; }), 'el botón de la demo se lleva el nombre al formulario, sin mandarlo al servidor');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '.c-amanecer .boton')]); await espera(1500);
    ok(await p.evaluate(() => [...document.querySelectorAll('#contacto input')].some((e) => e.value === 'Óptica Núñez & Hijos')), 'y el formulario ya lo trae escrito');
    ok(await p.waitForFunction(() => location.hash === '#contacto' && document.getElementById('contacto').getBoundingClientRect().top < innerHeight / 2, { timeout: 6000 }).catch(() => null), 'y se llega al formulario, con la dirección limpia', await p.evaluate(() => location.href));
    await abre(p, 'index', '#negocio=Bar 100%');
    ok(await texto(p, '.c-calle .c-rotulo') === 'Bar 100%', 'un enlace escrito a mano, con un % suelto, también vale', await texto(p, '.c-calle .c-rotulo'));
    await p.goto('about:blank'); await abre(p, 'index', `#negocio=${encodeURIComponent('<img src=x onerror=alert(1)>Bar con un nombre larguísimo de verdad')}`);
    ok(await p.evaluate(() => { const r = document.querySelector('.c-calle .c-rotulo'), t = r.textContent; return t.length <= 26 && !/[<>]/.test(t) && !r.querySelector('img'); }), 'un enlace con código dentro solo deja texto, y corto', await texto(p, '.c-calle .c-rotulo'));
    sinErrores(p, 'con el enlace preparado'); await p.close();
  }],
  vecina: ['Una vecina baja la calle despacio: cierran todos, la gente se va a casa y por la mañana el local abre', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    await abre(p, 'index'); await espera(1200);
    // va a un punto del recorrido (0-1) y espera a que la inercia pare: quince fotogramas seguidos con la calle igual. Se cuentan
    // fotogramas y no milisegundos porque, si el equipo deja de pintar un rato, «no ha cambiado» puede ser «aún no ha empezado»
    const va = async (k) => {
      await p.evaluate(async (x) => {
        const c = document.querySelector('.c-calle'), cuadro = () => new Promise(requestAnimationFrame), como = () => [...c.querySelectorAll('[style]')].map((e) => e.getAttribute('style')).join();
        scrollTo({ top: c.offsetTop + (c.offsetHeight - innerHeight) * x, behavior: 'instant' });
        const tope = performance.now() + 15000; let antes = '', iguales = 0;
        while (iguales < 15 && performance.now() < tope) { await cuadro(); const ahora = como(); iguales = ahora === antes ? iguales + 1 : 0; antes = ahora; }
      }, k);
    };
    // subida es menos de un 1 %: en el ensayo del principio (js/calle.js) asoman una décima de píxel, que no se ve
    const mira = () => p.evaluate(() => {
      const k = (e) => +getComputedStyle(e).getPropertyValue('--k') || 0, vis = (e) => { const r = e.querySelector('i').getBoundingClientRect(); return getComputedStyle(e).visibility !== 'hidden' && r.right > 0 && r.left < innerWidth; };
      const per = [...document.querySelectorAll('.c-calle .c-persianas i')], gente = [...document.querySelectorAll('.c-gente > div')];
      return { bajadas: per.filter((e) => k(e) === 1).length, subidas: per.filter((e) => k(e) < .01).length, total: per.length, gente: gente.filter(vis).length, foto: getComputedStyle(document.querySelector('.c-gente .f-leo .dia')).backgroundImage };
    });
    let r = await mira(); ok(r.total === 14 && r.subidas === 14 && r.gente >= 5, 'a las diez está todo abierto y hay gente en la calle', JSON.stringify(r));
    await va(.215); r = await mira(); ok(r.bajadas > 0 && r.subidas > 0, 'a media tarde unos han cerrado y otros no', JSON.stringify(r));
    // cada persona alterna las dos posturas al andar: su recorte no es siempre el mismo
    const posturas = new Set(); for (const k of [.1, .104, .108, .112, .116, .12, .124, .128]) { await va(k); posturas.add(await p.evaluate(() => getComputedStyle(document.querySelector('.c-gente .f-leo .dia')).getPropertyValue('--y').trim())); }
    ok(posturas.size === 2, 'la gente anda dando pasos, no resbala', [...posturas].join(' · '));
    await va(.37); r = await mira(); ok(r.bajadas === 14 && r.gente === 0, 'al anochecer han cerrado todos y no queda nadie', JSON.stringify(r));
    await va(0); r = await mira(); ok(r.subidas === 14 && r.gente >= 5, 'si vuelve arriba, vuelve a ser de día con todos en su sitio', JSON.stringify(r));
    // los oficios: se mueve solo el elegido, y para
    await p.evaluate(() => document.querySelector('#escena').scrollIntoView({ block: 'center', behavior: 'instant' })); await espera(600);
    for (const k of ['pelu', 'vet', 'taller']) {
      await p.evaluate((x) => document.querySelector(`#selector [data-k="${x}"]`).click(), k);
      await p.waitForFunction((x) => document.getAnimations().some((a) => a.playState === 'running' && a.effect?.target?.closest?.(`[data-k="${x}"] .vivo`)), { timeout: 8000, polling: 100 }, k).catch(() => {});   // lo que tarde en llegar la tira
      const v = await p.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.vivo') && a.playState === 'running').map((a) => ({ k: a.effect.target.closest('[data-k]')?.dataset.k, s: a.effect.getComputedTiming().activeDuration })));
      ok(v.length === 1 && v[0].k === k && v[0].s <= 5000, `al elegir ${k} se mueve su local, solo él y cinco segundos como mucho`, JSON.stringify(v));
    }
    sinErrores(p, 'la calle'); await p.close();
    for (const [ancho, alto, donde] of [[1366, 768, 'el portátil'], [390, 844, 'el teléfono']]) {
      const m = await pestana(b, { ancho, alto }); await abre(m, 'index'); await espera(500);
      const abierta = () => [...document.querySelectorAll('.alba i')].every((e) => getComputedStyle(e).clipPath.includes('100%'));
      ok(!(await m.evaluate(abierta)), `en ${donde}, el amanecer espera con la persiana bajada`);
      await m.evaluate(() => document.querySelector('.c-amanecer .c-plano').scrollIntoView({ block: 'end', behavior: 'instant' }));
      ok(await llega(m, abierta, 10000), `en ${donde}, al llegar sube la persiana de su local`);
      sinErrores(m, `el amanecer en ${donde}`); await m.close();
    }
  }],
  // ---------------------------------------------------------------------------------------------
  paseante: ['Un paseante cambia de página una y otra vez: la calle le lleva de un edificio a otro sin hacerle esperar', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    // apunta cómo ha llegado cada página: con paso o sin él, hacia dónde y qué se movía
    const apunta = () => addEventListener('pagereveal', (e) => { const t = e.viewTransition; window.paso = t ? 'sí' : 'no'; t?.ready.then(() => { window.paso = [...t.types].join() || 'adelante'; window.mueve = document.getAnimations().filter((x) => x.effect?.pseudoElement?.startsWith('::view-transition')).map((x) => x.effect.pseudoElement + x.animationName).join(' '); }, () => { window.paso = 'cortado'; }); });
    await p.evaluateOnNewDocument(apunta);
    await abre(p, 'servicios');
    for (const [va, h1, hacia] of [['mantenimiento', /Mantenimiento/, 'adelante'], ['nosotros', /equipo/, 'adelante'], ['plantillas', /demo de tu sector/, 'atras'], ['inicio', /Tu negocio/, 'atras']]) {
      await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click(`#menu a[data-p="${va}"]`)]);
      ok(await portada(p) && h1.test(await texto(p, 'h1')), `${va}: el paso termina y la portada queda en su sitio`);
      ok(await p.evaluate((h) => window.paso === h, hacia), `${va}: la calle corre hacia ${hacia === 'atras' ? 'atrás' : 'delante'}`, await p.evaluate(() => window.paso));
      await espera(500);
    }
    // quien ha bajado y elige otra página: nada corre por encima de lo que leía, la portada nueva se enciende arriba
    await abre(p, 'contratar'); await p.evaluate(() => scrollTo({ top: 1600, behavior: 'instant' })); await espera(500);
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#menu a[data-p="servicios"]')]);
    ok(await portada(p) && await p.evaluate(() => scrollY === 0 && /enciende/.test(window.mueve) && !/calle\)(sale|entra)/.test(window.mueve)), 'desde mitad de una página, la siguiente se enciende arriba del todo, sin que la calle cruce la pantalla', await p.evaluate(() => `${scrollY} · ${window.mueve}`));
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click('.cab .boton')]); await espera(900);
    ok(await p.evaluate(() => { const t = document.querySelector('#contacto').getBoundingClientRect().top; return t > -40 && t < innerHeight / 2; }), 'quien va directo al formulario llega a él');
    sinErrores(p, 'paseando'); await p.close();
    const r = await pestana(b, { ancho: 1366, alto: 768, movimientoReducido: true }); await r.evaluateOnNewDocument(apunta); await abre(r, 'servicios');
    await Promise.all([r.waitForNavigation({ waitUntil: 'load' }), r.click('#menu a[data-p="calidad"]')]);
    ok(await portada(r) && await r.evaluate(() => window.paso === 'no'), 'con «reducir movimiento» se cambia de página sin animación', await r.evaluate(() => window.paso));
    await r.close();
  }],
  // ---------------------------------------------------------------------------------------------
  pulgar: ['Nuria abre el menú con el pulgar en cuatro teléfonos y una tableta', async (b) => {
    for (const [ancho, alto] of [[360, 640], [390, 844], [430, 932], [844, 390], [768, 1024]]) {
      const p = await pestana(b, { ancho, alto }), donde = `${ancho}×${alto}`;
      await abre(p, 'servicios');
      const h = await p.evaluate(() => { const r = document.querySelector('h1').getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top > document.querySelector('.barra').getBoundingClientRect().bottom && r.bottom < innerHeight && !!t.closest('h1'); });
      ok(h, `en ${donde}, el titular se lee entero al entrar, sin nada encima`);
      ok(await p.$eval('#bMenu', (e) => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 44 && e.getAttribute('aria-expanded') === 'false'; }), `en ${donde}, el botón «Menú» es grande para el dedo`);
      await toca(p, '#bMenu'); await espera(300);
      const m = await mideMenu(p);
      ok(m.n === 11 && !m.malas.length && await p.$eval('#bMenu', (e) => e.getAttribute('aria-expanded') === 'true'), `en ${donde}, el menú abierto cabe entero y todo se puede tocar`, JSON.stringify(m));
      await p.touchscreen.tap(ancho / 2, alto - 6); await espera(400);
      ok(!(await seVe(p, '#menu')) && /servicios/.test(p.url()), `en ${donde}, tocar fuera lo cierra sin cambiar de página`);
      sinErrores(p, `con el menú en ${donde}`); await p.close();
    }
  }],
  // ---------------------------------------------------------------------------------------------
  nightwere: ['Carmen baja hasta NightWere en Seguridad y en Calidad: ve la ronda entera, la repite y lee el informe', async (b) => {
    const estado = (p) => p.evaluate(() => { const c = document.getElementById('sCalle'), n = (s) => c.querySelectorAll(s).length; return { quieta: !c.matches('.espera,.ronda'), hechas: n('.s-puerta.hecha'), mal: n('.s-puerta.mal'), dice: document.getElementById('sDice').innerText.trim(), dia: +getComputedStyle(c.querySelector('.s-dia')).opacity }; });
    for (const [pag, ancho, alto] of [['seguridad', 390, 664], ['calidad', 1366, 768]]) {
      const p = await pestana(b, { ancho, alto });
      await abre(p, pag, '#nightwere');
      const l = await p.evaluate(() => { const t = (s) => [...document.querySelectorAll(s)].map((e) => e.textContent.trim()); return { placas: t('.s-placa span'), filas: t('.s-parte li b'), estados: t('.s-parte em') }; });
      ok(l.placas.length === 5 && l.placas.join() === l.filas.join(), `${pag}: las cinco puertas son las cinco líneas del informe`, JSON.stringify(l));
      ok(l.estados.filter((x) => x === 'Falla').length === 1 && l.estados.includes('Resuelto'), 'el informe dice qué falla y que está resuelto', l.estados.join());
      await p.evaluate(() => document.getElementById('sCalle').scrollIntoView({ block: 'center', behavior: 'instant' }));
      ok(await llega(p, () => document.querySelector('#sCalle .s-puerta.mal'), 20000), 'NightWere sale solo y una puerta se queda en ámbar', JSON.stringify(await estado(p)));
      ok(await p.evaluate(() => { const c = document.querySelector('.s-puerta.mal .s-placa').getBoundingClientRect(), r = document.querySelector('.s-robot .mira').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth && r.left >= 0 && r.left < innerWidth; }), 'se ven a la vez la placa que falla y NightWere');
      await foto(p, `${pag}-falla`);
      ok(await llega(p, () => !document.getElementById('sCalle').matches('.espera,.ronda'), 30000), 'la ronda acaba', JSON.stringify(await estado(p)));
      let e = await estado(p); ok(e.hechas === 5 && !e.mal && e.dia === 1 && /en orden/.test(e.dice), 'de día, con las cinco puertas bien', JSON.stringify(e));
      await foto(p, `${pag}-final`);
      ok(await p.evaluate(() => [...document.querySelectorAll('.s-placa')].every((x) => x.scrollWidth <= x.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth), 'ninguna placa cortada y nada se sale');
      await toca(p, '#sYa'); await espera(1500); await toca(p, '#sYa');      // con prisa: dos veces, a medias
      ok(await llega(p, () => document.getElementById('sCalle').matches('.ronda') && !document.querySelector('.s-puerta.mal'), 4000), 'el botón la empieza otra vez');
      ok(await llega(p, () => !document.getElementById('sCalle').matches('.espera,.ronda'), 40000), 'y vuelve a acabar', JSON.stringify(await estado(p)));
      e = await estado(p); ok(e.hechas === 5 && !e.mal, 'con todo en su sitio', JSON.stringify(e));
      sinErrores(p, `en ${pag}`); await p.close();
    }
    for (const [caso, op] of [['sin JavaScript', { sinJs: true }], ['con movimiento reducido', { movimientoReducido: true }]]) {
      const p = await pestana(b, { ancho: 390, alto: 664, ...op });
      await p.goto(`${base}/seguridad.html#nightwere`, { waitUntil: 'load', timeout: 60000 }); await espera(800);
      const v = await p.$eval('#nightwere', (s) => { const o = (q) => getComputedStyle(s.querySelector(q)).opacity; return { dia: o('.s-dia'), nightwere: o('.s-robot .frente'), boton: getComputedStyle(s.querySelector('#sYa')).display, filas: s.querySelectorAll('.s-parte li').length }; });
      ok(v.dia === '1' && v.nightwere === '1' && v.boton === 'none' && v.filas === 5, `${caso} se ve la mañana, con el informe entero`, JSON.stringify(v));
      await p.close();
    }
  }],
  lista: ['Pablo sigue la lista de NightWere: la para, cambia de apartado y pulsa un caso', async (b) => {
    const dice = (p) => p.$eval('#sCuenta', (e) => e.textContent), marcados = (p) => p.$$eval('#sCasos .hecho', (l) => l.length);
    for (const [pag, ancho, alto, total] of [['seguridad', 1366, 768, 342], ['calidad', 390, 664, 138]]) {
      const p = await pestana(b, { ancho, alto }); await abre(p, pag);
      ok(await p.$$eval('.s-tabs button', (l) => l.reduce((n, x) => n + +x.textContent.match(/\d+$/)[0], 0)) === total, `${pag}: los apartados suman ${total} casos`);
      const v = await p.evaluate(() => { const l = [...document.querySelectorAll('a[data-grupo]')], x = l.find((e) => e.dataset.grupo === 'web') || l.at(-1); x.scrollIntoView({ block: 'center', behavior: 'instant' }); return x.dataset.grupo; });
      await toca(p, `a[data-grupo="${v}"]`);
      ok(await llega(p, (g) => document.querySelector('.s-tabs [aria-pressed="true"]').dataset.g === g && document.querySelectorAll('#sCasos .hecho').length > 1, 40000, v), 'desde un apartado, «Verlos» abre sus casos y NightWere los va repasando', await dice(p));
      await toca(p, '#sPara'); await espera(1500); const n = await marcados(p); await espera(3500);
      ok(await marcados(p) === n && await p.$eval('#sPara', (e) => e.textContent) === 'Seguir', 'con «Parar» se queda donde está', await dice(p));
      const nombre = await p.evaluate(() => { const x = [...document.querySelectorAll('#sCasos li')].at(-1); x.scrollIntoView({ block: 'nearest' }); x.firstChild.click(); return x.textContent; }); await espera(900);
      ok(await p.$eval('#sFicha', (e) => e.textContent).then((t) => t.startsWith(nombre)) && await marcados(p) === n + 1, 'pulsar un caso enseña su ficha y lo marca', nombre);
      ok(await p.evaluate(() => { const f = document.getElementById('sFicha').getBoundingClientRect(); return f.left >= 0 && f.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), 'nada se sale de la pantalla');
      await foto(p, `${pag}-lista`); sinErrores(p, `en ${pag}`); await p.close();
    }
    for (const [caso, op] of [['sin JavaScript', { sinJs: true }], ['con movimiento reducido', { movimientoReducido: true }]]) {
      const p = await pestana(b, { ancho: 390, alto: 664, ...op }); await p.goto(`${base}/seguridad.html#nightwere-lista`, { waitUntil: 'load', timeout: 60000 }); await espera(2500);
      const v = await p.$eval('#nightwere-lista', (s) => ({ filas: s.querySelectorAll('.s-casos li.hecho').length, ficha: s.querySelector('#sFicha h4').textContent, para: getComputedStyle(s.querySelector('#sPara')).display }));
      ok(v.filas === 11 && v.ficha && v.para === 'none', `${caso} se lee el primer apartado, ya repasado`, JSON.stringify(v)); await p.close();
    }
  }],
  fallos: ['Irene busca los cinco fallos de la calle, con el ratón, con el dedo y con el teclado, y ve el vídeo', async (b) => {
    const estado = (p) => p.evaluate(() => ({ cuenta: document.getElementById('nCuenta').textContent, dice: document.getElementById('nDice').textContent.trim(), vistos: document.querySelectorAll('.n-sitios .visto').length, dia: +getComputedStyle(document.querySelector('.n-dia')).opacity }));
    const luz = (p) => p.$eval('#nLuz', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const sitio = (p, k) => p.$eval(`.f-${k} button`, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; });
    // en el ordenador: la luz va detrás del ratón y cada fallo se pulsa donde está
    let p = await pestana(b, { ancho: 1366, alto: 768 }); await abre(p, 'nightwere');
    ok(await p.evaluate(() => { const r = document.getElementById('nCalle').getBoundingClientRect(); return r.bottom <= innerHeight + 2 && r.top > document.querySelector('h1').getBoundingClientRect().bottom; }), 'el título, la explicación y la calle caben en la primera pantalla');
    for (const k of ['llave', 'cajas', 'precio', 'candado', 'puerta']) {
      const [x, y] = await sitio(p, k); await p.mouse.move(x, y, { steps: 6 }); await espera(900);
      const [a, c] = await luz(p); ok(Math.hypot(a - x, c - y) < 60, `la luz llega a ${k}`, `${Math.round(a - x)}, ${Math.round(c - y)}`);
      if (k === 'llave') await foto(p, 'fallos-llave');
      await p.mouse.click(x, y); await espera(250);
    }
    let e = await estado(p); ok(e.vistos === 5 && e.cuenta === '5 de 5' && /enlace/i.test(e.dice), 'encuentra los cinco y lee qué es cada uno', JSON.stringify(e));
    ok(await llega(p, () => +getComputedStyle(document.querySelector('.n-dia')).opacity === 1, 8000), 'con los cinco, se hace de día y la calle está arreglada'); await foto(p, 'fallos-dia');
    ok(/Los cinco, arreglados/.test((await estado(p)).dice), 'y lo dice'); await p.click('#nVer'); await espera(1700);
    e = await estado(p); ok(!e.vistos && e.cuenta === '0 de 5' && e.dia === 0, '«Buscar otra vez» la deja a oscuras', JSON.stringify(e));
    ok(await p.$eval('#nightwereV video', (x) => x.paused && x.preload !== 'auto'), 'el vídeo no se descarga entero hasta que se pide');
    const dura = await p.$eval('#nightwereV .presenta-play', (x) => +x.textContent.match(/(\d+) s/)[1]); await p.$eval('#nightwereV', (x) => x.scrollIntoView({ block: 'center', behavior: 'instant' })); await toca(p, '#nightwereV .presenta-play');
    ok(await llega(p, (d) => { const x = document.querySelector('#nightwereV video'); return x.currentTime > .3 && Math.floor(x.duration) === d; }, 30000, dura), 'el vídeo se ve y dura lo que dice el botón');
    sinErrores(p, 'en el ordenador'); await p.close();
    // en el móvil: la calle se desliza, la luz va en el centro y se toca; al que se rinde se los enseña
    p = await pestana(b, { ancho: 390, alto: 664 }); await abre(p, 'nightwere');
    // tal como se abre, sin bajar: los botones flotantes no pueden caer encima de un fallo; y más abajo, vuelven
    const tapados = await p.evaluate(async () => { const c = document.getElementById('nCalle'), mal = []; for (const x of document.querySelectorAll('.n-sitios button')) { c.scrollLeft += x.getBoundingClientRect().left - innerWidth * .82; await new Promise((s) => setTimeout(s, 350)); const r = x.getBoundingClientRect(), y = Math.min(r.top + r.height / 2, innerHeight - 4), d = document.elementFromPoint(r.left + r.width / 2, y); if (d?.closest('.muelle')) mal.push(x.getAttribute('aria-label')); } return mal; });
    ok(!tapados.length, 'los botones flotantes no tapan ningún fallo', tapados.join(' · '));
    await p.evaluate(() => scrollTo({ top: document.getElementById('nCalle').getBoundingClientRect().bottom + 900, behavior: 'instant' })); await espera(300); await p.evaluate(() => scrollBy({ top: -60, behavior: 'instant' }));
    ok(await llega(p, () => getComputedStyle(document.getElementById('muelle')).visibility === 'visible', 4000), 'y pasada la calle vuelven'); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.evaluate(() => { const c = document.getElementById('nCalle'); c.scrollLeft = 0; }); await espera(900);
    const [x0] = await luz(p); ok(Math.abs(x0 - 195) < 12, 'la luz va en el centro de la pantalla', String(Math.round(x0)));
    let t = await sitio(p, 'cajas'); ok(t[2] >= 44 && t[3] >= 44, 'cada sitio es grande para el dedo', JSON.stringify(t.map(Math.round)));
    await p.$eval('#nCalle', (c) => c.scrollIntoView({ block: 'center', behavior: 'instant' })); await toca(p, '.f-cajas button'); await espera(400);
    e = await estado(p); ok(e.vistos === 1 && /copia de seguridad/i.test(e.dice), 'toca las cajas y lee qué son', JSON.stringify(e)); await foto(p, 'fallos-movil');
    await toca(p, '#nVer'); ok(await llega(p, () => +getComputedStyle(document.querySelector('.n-dia')).opacity === 1, 25000), '«Enséñamelos» encuentra los demás y amanece', JSON.stringify(await estado(p)));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nada se sale'); sinErrores(p, 'en el móvil'); await p.close();
    // con el teclado
    p = await pestana(b, { ancho: 1366, alto: 768 }); await abre(p, 'nightwere'); await p.focus('#nVer');
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await espera(150); }
    e = await estado(p); ok(e.vistos === 5, 'con el tabulador y Intro también se encuentran', JSON.stringify(e)); await p.close();
    for (const [caso, op] of [['sin JavaScript', { sinJs: true }], ['con movimiento reducido', { movimientoReducido: true }]]) {
      p = await pestana(b, { ancho: 390, alto: 664, ...op }); await p.goto(`${base}/nightwere.html`, { waitUntil: 'load', timeout: 60000 }); await espera(800);
      const v = await p.evaluate(() => ({ marcas: [...document.querySelectorAll('.n-sitios button')].filter((x) => getComputedStyle(x).opacity === '1').length, luz: getComputedStyle(document.getElementById('nLuz')).maskImage, mando: getComputedStyle(document.getElementById('nMando')).display }));
      ok(op.sinJs ? v.marcas === 5 && v.luz === 'none' && v.mando === 'none' : v.marcas === 0 && v.mando !== 'none', op.sinJs ? `${caso}, la calle está encendida y los cinco, marcados` : `${caso}, se juega igual`, JSON.stringify(v)); await p.close();
    }
  }],
  piezas: ['Nuria toca en el móvil lo que se puede tocar: monta su web e intenta hacer trampa', (b) => tocaPiezas(b, 390, 664)],
  piezaspc: ['Y Tomás hace lo mismo en el ordenador', (b) => tocaPiezas(b, 1366, 768)],
  // ---------------------------------------------------------------------------------------------
  cita: ['Sara llega de Google a la página del asistente y mira, en el móvil, cómo da una cita', async (b) => {
    const V = 'video[data-sola]', va = (p, y) => p.evaluate((s, sitio) => sitio ? document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }) : scrollTo({ top: 0, behavior: 'instant' }), V, y);
    const p = await pestana(b, { ancho: 390, alto: 664 }); await abre(p, 'asistente-whatsapp');
    ok(await p.$eval(V, (v) => v.paused && v.readyState === 0), 'al abrir, el vídeo no se descarga');
    await va(p, 1); ok(await p.waitForFunction((s) => document.querySelector(s).currentTime > .2, { timeout: 15000 }, V).then(() => true, () => false), 'al llegar a él empieza solo');
    ok(await p.$eval(V, (v) => v.muted && v.controls && v.getBoundingClientRect().height < innerHeight), 'sin sonido, con sus botones y entero en la pantalla');
    await va(p, 0); await espera(700); ok(await p.$eval(V, (v) => v.paused), 'si se va, el vídeo le espera');
    await va(p, 1); await espera(900); ok(await p.$eval(V, (v) => !v.paused), 'al volver, sigue');
    await p.$eval(V, (v) => v.pause()); await espera(300); await va(p, 0); await espera(500); await va(p, 1); await espera(900);
    ok(await p.$eval(V, (v) => v.paused), 'si lo para, se queda parado');
    sinErrores(p, 'con el vídeo de la cita'); await p.close();
    const q = await pestana(b, { ancho: 390, alto: 664, movimientoReducido: true }); await abre(q, 'asistente-whatsapp'); await va(q, 1); await espera(1500);
    ok(await q.$eval(V, (v) => v.paused), 'con «reducir movimiento» no empieza solo'); await q.close();
  }],
  // ---------------------------------------------------------------------------------------------
  apartados: ['Rosa abre cada página, ve solo su portada y al bajar encuentra los apartados colgados de la cabecera', async (b) => {
    const cajon = (p) => p.evaluate(() => { const c = document.querySelector('.b-indice'); return c && getComputedStyle(c).visibility === 'visible' && c.classList.contains('sale'); });
    for (const [ancho, alto] of [[390, 844], [1366, 768]]) {
      const p = await pestana(b, { ancho, alto }), asoma = [];
      for (const pag of ['servicios', 'plantillas', 'mantenimiento', 'seguridad', 'calidad', 'contratar', 'nosotros', 'legal', 'web-peluquerias', 'web-clinicas', 'web-gimnasios', 'diseno-web-guadalajara', 'tienda-online', 'tiendas/index', 'asistente-whatsapp']) {
        await p.goto(`${base}/${pag}.html`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await espera(350);
        for (const [w, h] of ancho === 390 ? [[390, 844], [390, 780], [412, 732], [390, 664], [360, 640]] : [[ancho, alto]]) {   // 664: un iPhone con las barras de Safari puestas
        await p.setViewport({ width: w, height: h, isMobile: ancho === 390, hasTouch: ancho === 390 }); await espera(150);
        const r = await p.evaluate(() => { const h = document.querySelector('.b-hero'), c = document.querySelector('.b-indice'), v = document.querySelector('.b-baja a')?.getBoundingClientRect(); return { alto: h.getBoundingClientRect().bottom >= innerHeight - 1, cajon: !!c && getComputedStyle(c).visibility === 'visible', baja: !!v && v.bottom <= innerHeight && !!document.querySelector(document.querySelector('.b-baja a').hash) }; });
        if (!r.alto || r.cajon || !r.baja) asoma.push(`${pag} ${w}×${h} ${JSON.stringify(r)}`); }
      }
      await p.setViewport({ width: ancho, height: alto, isMobile: ancho === 390, hasTouch: ancho === 390 });
      ok(!asoma.length, `a ${ancho} px, al abrir cada página solo está su portada, con la señal de lo que viene al bajar`, asoma.join(' · '));
      for (const [pag, sitio] of [['servicios', 'srv-panel'], ['seguridad', 'claves'], ['calidad', 'diseno'], ['contratar', 'dudas'], ['plantillas', 'guia'], ['legal', 'cookies']]) {
        await abre(p, pag); await p.evaluate(() => document.querySelector('.b-baja a').click());
        const sale = await llega(p, () => document.querySelector('.b-indice').classList.contains('sale')); await espera(700);
        await p.evaluate((s) => document.querySelector(`.b-indice a[href="#${s}"]`).click(), sitio);
        const bien = await p.waitForFunction((s) => { const a = document.querySelector('.b-indice [aria-current]'), c = document.querySelector('.b-indice').getBoundingClientRect(), t = document.querySelector(`#${s}`), h = (t.matches('h2,h3') ? t : t.querySelector('h2,h3')).getBoundingClientRect(), r = a?.getBoundingClientRect(); return a?.hash === `#${s}` && h.top >= c.bottom - 2 && h.top < innerHeight * .6 && r.left >= c.left - 1 && r.right <= c.right + 1; }, { timeout: 6000, polling: 100 }, sitio).then(() => true, () => false);
        ok(sale && bien, `${pag} a ${ancho} px: el cajón sale al bajar, marca «${sitio}» y no tapa su título`, await p.evaluate((s) => { const h = document.querySelector(`#${s} h2, #${s} h3`)?.getBoundingClientRect(); return `marcado ${document.querySelector('.b-indice [aria-current]')?.hash} · título a ${Math.round(h?.top)} · cajón hasta ${Math.round(document.querySelector('.b-indice').getBoundingClientRect().bottom)}`; }, sitio));
      }
      await p.evaluate(() => document.querySelector('footer').scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(500);
      ok(!(await cajon(p)) || await p.evaluate(() => document.querySelector('footer').getBoundingClientRect().top > document.querySelector('.b-indice').getBoundingClientRect().bottom), 'en Legal, el cajón se recoge antes de quedar encima del pie');
      await abre(p, 'servicios'); await p.evaluate(() => document.querySelector('.cierre-pag').scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(500);
      ok(!(await cajon(p)), 'y en Servicios, al llegar a la tarjeta del final, también');
      sinErrores(p, 'mirando los apartados'); await p.close();
    }
  }],
  // ---------------------------------------------------------------------------------------------
  menu: ['Nuria va de página en página en el teléfono, eligiendo siempre con la anterior a medio leer', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 }); await abre(p, 'servicios');
    for (const va of ['plantillas', 'mantenimiento', 'seguridad', 'calidad', 'contratar', 'nosotros', 'inicio', 'servicios']) {
      await p.evaluate(() => scrollTo({ top: 1000, behavior: 'instant' })); await espera(350);   // se elige siempre con la página a medias
      await p.tap('#bMenu'); await espera(300);
      await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.tap(`#menu a[data-p="${va}"]`)]);
      ok(await portada(p) && await p.evaluate((x) => scrollY === 0 && !document.documentElement.classList.contains('menu-abierto') && document.querySelector('#menu a[aria-current="page"]').dataset.p === x && document.documentElement.scrollWidth <= innerWidth + 1, va), `del menú a ${va}: llega arriba, con el menú cerrado y la portada entera`, p.url());
    }
    await p.goBack({ waitUntil: 'domcontentloaded' });
    ok(await llega(p, () => /^\/(index\.html)?$/.test(location.pathname) && !document.documentElement.classList.contains('menu-abierto') && getComputedStyle(document.documentElement).overflow !== 'hidden'), 'al volver atrás, el menú está cerrado y la página se puede mover');
    sinErrores(p, 'recorriendo la web desde el menú'); await p.close();
  }],
  // ---------------------------------------------------------------------------------------------
  curioso: ['Un visitante curioso toca todo lo que parece pulsable en cada página', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    for (const pag of PAGINAS) {
      await abre(p, pag); await recorre(p, 80);
      const n = await p.evaluate(async () => {
        const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
        const cosas = [...document.querySelectorAll('main button:not([type=submit]):not([disabled]), main [role=tab], main [role=button], main summary')].filter((e) => e.getBoundingClientRect().width > 0);
        for (const e of cosas) { e.scrollIntoView({ block: 'center' }); e.dispatchEvent(new MouseEvent('pointerenter', { bubbles: true })); e.click(); await pausa(60); }
        for (const e of document.querySelectorAll('main [data-parte], main .obj3d')) { e.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true })); e.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true })); }
        dispatchEvent(new Event('resize')); await pausa(300);
        return cosas.length;
      });
      await p.keyboard.press('Escape'); await espera(200);
      ok(!p.errores.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${pag}: ${n} cosas pulsadas sin romper nada`, p.errores.join(' | '));
      p.errores.length = 0;
    }
    await p.close();
  }],
  // ---------------------------------------------------------------------------------------------
  lucia: ['Lucía, dueña de una clínica de fisio, mira en el móvil cómo quedaría su web y pide la suya', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'plantillas', '#fisioterapia'); await espera(900);
    ok(await p.$eval('#pl-fisio', (e) => e.getAttribute('aria-selected') === 'true'), 'con el enlace plantillas.html#fisioterapia llega ya elegida la fisio');
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await espera(400);
    // la calle se desplaza con suavidad: se mira cuando ha parado, no a los 900 ms justos
    await p.waitForFunction(() => { const b = document.querySelector('#pl-fisio').getBoundingClientRect().left, igual = b === window.antesFisio; window.antesFisio = b; return igual; }, { timeout: 6000, polling: 250 }).catch(() => {});
    ok(await p.evaluate(() => { const r = document.querySelector('#pl-fisio').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), 'y la calle está parada delante de ella');
    // sus tres pantallas: enteras debajo de la cabecera, quietas y sin nada delante (24 dic. 2026: el escaparate alto no cabía y la web se movía sola)
    await p.setViewport({ width: 390, height: 664, deviceScaleFactor: 2, isMobile: true, hasTouch: true });   // con las barras del navegador puestas
    await p.evaluate(() => document.querySelector('.pantallas').scrollIntoView({ block: 'center', behavior: 'instant' }));
    ok(await llega(p, () => { const i = [...document.querySelectorAll('.pantallas img')]; return i.length === 3 && i.every((x, n) => x.src.endsWith(`previa/fisioterapia-m${n + 1}.webp`)) && i[0].complete && i[0].naturalWidth > 0; }), 've tres pantallas de la web de una clínica de fisio (la portada carga)');
    ok(await p.evaluate(() => { const r = document.querySelector('.pantallas a').getBoundingClientRect(), otro = document.querySelector('.pl-otro').getBoundingClientRect(), cab = Math.max(...[...document.querySelectorAll('header, .b-indice')].map((e) => { const x = e.getBoundingClientRect(); return x.top < 130 ? x.bottom : 0; }));
      return r.height > 400 && otro.bottom - r.top <= innerHeight - cab && getComputedStyle(document.querySelector('#plVitrina')).display === 'none'; }), 'cada una cabe entera debajo de la cabecera, con las flechas de cambiar de negocio debajo');
    ok(await p.evaluate(async () => { const e = document.querySelector('.pantallas a'), i = e.querySelector('img'), d = () => i.getBoundingClientRect().top - e.getBoundingClientRect().top; const a = d(); scrollBy({ top: 120, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 300)); const b = d(); scrollBy({ top: -120, behavior: 'instant' }); return a === 0 && b === 0; }), 'al bajar, la web no se mueve por su cuenta');
    ok(await p.evaluate(async () => { const c = document.querySelector('.pantallas'); c.scrollTo({ left: c.children[1].offsetLeft, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 400)); const r = c.children[1].getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), 'pasa a la segunda con el dedo y queda entera');
    const flecha = () => p.$eval('[data-paso="1"]', (e) => Math.round(e.getBoundingClientRect().top));
    await p.evaluate(() => { const r = document.querySelector('.pl-otro').getBoundingClientRect(); scrollBy({ top: r.bottom - innerHeight + 16, behavior: 'instant' }); }); await espera(300);
    const f0 = await flecha(); await (await p.$('[data-paso="1"]')).tap(); await espera(400); const f1 = await flecha();
    ok(!/fisioterapia/.test(await p.$eval('.pantallas img', (i) => i.src)) && Math.abs(f1 - f0) <= 2, 'la flecha lleva al negocio siguiente sin moverse de debajo del dedo', `${f0} → ${f1}`);
    await (await p.$('[data-paso="-1"]')).tap(); await espera(400);
    ok(await p.$eval('.pantallas img', (i) => /fisioterapia-m1/.test(i.src)), 'y la otra vuelve a la fisio');
    // el panel de ejemplo: tres avisos enteros que no se mueven al ir a tocarlos
    await p.evaluate(() => document.querySelector('#ventana').scrollIntoView({ block: 'center', behavior: 'instant' })); await espera(2600);
    const filas = () => p.$$eval('#pLista .tarea', (x) => x.map((e) => Math.round(e.getBoundingClientRect().top)).join());
    const antes = await filas();
    ok(antes.split(',').length === 3 && await p.evaluate(() => { const v = document.querySelector('#ventana').getBoundingClientRect(); return [...document.querySelectorAll('#pLista .tarea')].every((e) => e.getBoundingClientRect().bottom <= v.bottom); }) && !await p.$('#pLista .hecha'), 'en el panel ve los tres avisos enteros y ninguno se resuelve solo');
    await (await p.$$('#pLista button'))[1].tap(); await espera(2600);
    ok(await filas() === antes && await p.$$eval('#pLista .tarea', (x) => x.length) === 3, 'resuelve el segundo y los otros dos no se mueven de sitio');
    await p.evaluate(() => document.querySelector('#plInfo').scrollIntoView({ behavior: 'instant' })); await espera(300);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= screen.width), 'la escena cabe a lo ancho');
    await foto(p, 'escena');
    ok(/negocio=Fisioterapia/.test(await p.$eval('#plInfo .b-nota a', (a) => a.href)), '«La quiero para mi negocio» lleva el oficio al formulario');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '#plInfo .b-nota a')]); await espera(1500);
    ok(/nosotros\.html/.test(p.url()) && await p.$eval('#fNegocio', (e) => /fisio/i.test(e.value)).catch(() => false), 'y en el formulario aparece ya su negocio', p.url());
    ok(!p.errores.length, 'sin errores de JavaScript', p.errores.join(' | '));
    await p.close();
  }],
};

const b = await navegador();
for (const [id, [titulo, hace]] of Object.entries(PERSONAS)) {
  if (solo && !solo.includes(id)) continue;
  actual = { id, titulo, pasos: [] }; resultados.push(actual);
  console.log(`\n${titulo}`);
  try { await hace(b); } catch (e) { ok(false, 'el recorrido se ha interrumpido', e.message); for (const x of await b.pages()) if (x.url() !== 'about:blank') await x.close().catch(() => {}); }
}
await Promise.race([b.close(), espera(4000)]);   // en Windows, cerrar Chrome a veces no responde nunca
const mal = resultados.flatMap((r) => r.pasos.filter((x) => !x.bien).map((x) => `${r.id}: ${x.texto}`));
console.log(`\n${resultados.length} personas · ${resultados.reduce((n, r) => n + r.pasos.length, 0)} comprobaciones · ${mal.length} fallos`);
if (opcion('json')) fs.writeFileSync(opcion('json'), JSON.stringify({ fecha: new Date().toISOString(), base, resultados }, null, 1));
process.exit(mal.length ? 1 : 0);
