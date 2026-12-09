// Simulaciones de visitantes: cada «persona» entra con un objetivo y un aparato, hace lo que haría alguien de
// verdad (tocar, escribir, volver atrás, equivocarse) y se comprueba con datos que lo consigue.
//   CHROME=<chrome.exe> node pruebas/recorridos.mjs http://127.0.0.1:8792 [--solo marta,teclado] [--json salida.json] [--fotos carpeta]
// El formulario nunca llega a nadie: barrido.mjs corta todo lo que sale y contesta él a FormSubmit.
import fs from 'node:fs';
import path from 'node:path';
import { navegador, pestana, espera, recorre, mide } from './barrido.mjs';

const a = process.argv.slice(2), opcion = (n) => { const i = a.indexOf(`--${n}`); return i < 0 ? null : a[i + 1]; };
const base = (a.find((x) => /^https?:/.test(x)) || 'http://127.0.0.1:8792').replace(/\/$/, '');
const solo = opcion('solo')?.split(','), fotos = opcion('fotos'); if (fotos) fs.mkdirSync(fotos, { recursive: true });
const PAGINAS = ['index', 'servicios', 'plantillas', 'seguridad', 'mantenimiento', 'contratar', 'nosotros', 'contacto'];
const resultados = [];
let actual = null;
const ok = (cond, texto, detalle = '') => { actual.pasos.push({ bien: !!cond, texto, detalle: cond ? '' : String(detalle).slice(0, 300) }); console.log(`  ${cond ? '✓' : '✗'} ${texto}${cond || !detalle ? '' : ` → ${String(detalle).slice(0, 200)}`}`); return !!cond; };
const abre = async (p, pag, extra = '') => { await p.goto(`${base}/${pag}${pag.includes('.') || pag === '' ? '' : '.html'}${extra}`, { waitUntil: 'load', timeout: 30000 }); await espera(1200); };
const texto = (p, sel) => p.$eval(sel, (e) => e.innerText.trim()).catch(() => '');
const seVe = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }, sel);
const toca = async (p, sel) => { const e = await p.$(sel); if (!e) return false; await e.evaluate((x) => x.scrollIntoView({ block: 'center', behavior: 'instant' })); await espera(300); const tactil = (await p.viewport()).hasTouch; try { if (tactil) await e.tap(); else await e.click(); } catch { await e.evaluate((x) => x.click()); } await espera(350); return true; };
const foto = async (p, nombre) => { if (fotos) await p.screenshot({ path: path.join(fotos, `${actual.id}-${nombre}.jpg`), type: 'jpeg', quality: 72 }); };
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

const PERSONAS = {
  // ---------------------------------------------------------------------------------------------
  marta: ['Marta, peluquera, entra desde el móvil y quiere pedir la demo', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'index');
    for (let i = 0; i < 6 && !(await seVe(p, 'h1')); i++) await espera(500);   // la primera página paga el arranque del navegador
    ok(await seVe(p, 'h1'), 'el titular se ve en la primera pantalla');
    ok(await p.evaluate(() => { const r = document.querySelector('#movil')?.getBoundingClientRect(); return r && r.top < innerHeight - 80; }), 'el móvil de muestra asoma en la primera pantalla');
    ok(await seVe(p, '#menu a[aria-current="page"]'), 'la barra de abajo marca dónde está');
    await toca(p, '#selector [data-k="pelu"]'); await espera(900);
    ok(/peluquer/i.test(await texto(p, '#negocio')), 'al tocar «Peluquería» la conversación pasa a ser la de una peluquería', await texto(p, '#negocio'));
    const antes = await p.$$eval('#chat .burbuja', (x) => x.length);
    await toca(p, '#prueba button'); await espera(2600);
    ok(await p.$$eval('#chat .burbuja', (x) => x.length) > antes || (await p.$$eval('#chat .burbuja', (x) => x.length)) >= 2, 'al tocar una pregunta el asistente contesta');
    await foto(p, '1-portada');
    await p.evaluate(() => scrollTo(0, 900)); await espera(700); await p.evaluate(() => scrollTo(0, 1500)); await espera(700);
    ok(await p.evaluate(() => document.querySelector('#cab').getBoundingClientRect().bottom < 30 || document.querySelector('.barra').getBoundingClientRect().bottom < 10), 'al bajar, la barra de arriba se aparta');
    ok(await seVe(p, '#menu'), 'la barra de abajo sigue a mano al bajar');
    await p.evaluate(() => scrollTo(0, 1300)); await espera(700); await p.evaluate(() => scrollTo(0, 1100)); await espera(700);
    ok(await p.evaluate(() => document.querySelector('.barra').getBoundingClientRect().top >= 0), 'al subir un poco, la barra de arriba vuelve');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '#menu a.demo-m')]); await espera(1200);
    ok(/contacto\.html/.test(p.url()), '«Contacto» de la barra lleva al formulario', p.url());
    ok(await seVe(p, 'h1'), 'en Contacto el titular se ve al llegar');
    await p.$eval('#formSol', (e) => e.scrollIntoView({ block: 'center' })); await espera(400);
    await rellena(p, { mensaje: 'Somos tres y cogemos las citas por teléfono.' });
    await foto(p, '2-formulario');
    await toca(p, '#fEnviar'); await espera(1500);
    const fin = await texto(p, '#hiloC');
    ok(/Recibido, Marta/.test(fin), 'tras enviar le dicen que está recibido y cuándo contestan', fin.slice(-160));
    const caja = await p.evaluate(() => { const e = document.querySelector('#hiloC .recibido'); if (!e) return null; const r = e.getBoundingClientRect(), barra = document.querySelector('#menu').getBoundingClientRect(); return { ancho: r.width, arriba: r.top, abajo: r.bottom, alto: innerHeight, barra: barra.top }; });
    ok(caja && caja.ancho > 120 && caja.arriba >= 0 && caja.abajo <= Math.min(caja.alto, caja.barra) + 2, 'y ese «recibido» se ve en pantalla sin buscarlo (no queda fuera ni tapado por la barra)', JSON.stringify(caja));
    ok(p.fuera.filter((u) => /formsubmit/.test(u)).length === 1 && /Marta Ruiz/.test(p.fuera.join(' ')) && /600 11 22 33/.test(p.fuera.join(' ')), 'la solicitud sale una sola vez, con su nombre y su teléfono', p.fuera.join(' '));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nada se desborda a lo ancho');
    await foto(p, '3-enviado'); sinErrores(p, 'en todo el recorrido'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  jorge: ['Jorge, gerente de un gimnasio, mira desde el portátil qué se ofrece, las plantillas y cómo se contrata', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    await abre(p, 'index');
    ok(await p.$$eval('#menu a', (x) => x.filter((e) => e.getBoundingClientRect().width > 0).length) >= 7, 'las siete páginas están a la vista en el menú');
    ok(await p.evaluate(() => { const r = document.querySelector('.acciones-cab .boton').getBoundingClientRect(); return r.right <= innerWidth && r.width > 60; }), 'el botón de solicitar se ve entero en la cabecera');
    // los botones de oficio y las preguntas rápidas quedaban debajo del lienzo 3D: el ratón no llegaba a ellos
    const tapados = await p.evaluate(() => [...document.querySelectorAll('#selector button, #prueba button')].filter((e) => { const c = e.getBoundingClientRect(); if (!c.width) return false; const t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !(t === e || e.contains(t)); }).map((e) => (e.getAttribute('aria-label') || e.innerText).trim()));
    ok(!tapados.length, 'nada tapa los botones de oficio ni las preguntas rápidas (el ratón llega a todos)', tapados.join(', '));
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '#menu a[data-p="servicios"]')]); await espera(2500);
    ok(/servicios\.html/.test(p.url()) && await seVe(p, 'h1'), 'Servicios abre y se ve el titular');
    ok(await p.$eval('#menu a[aria-current="page"]', (e) => e.dataset.p === 'servicios').catch(() => false), 'el menú marca Servicios');
    ok(await p.$$eval('.obj3d.en3d', (x) => x.length) >= 1, 'el modelo 3D carga');
    // pasa el ratón por el modelo hasta dar con una pieza
    const caja = await p.$eval('.hero-p .obj3d', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }).catch(() => null);
    let chip = '';
    if (caja) for (let fx = 0.2; fx <= 0.8 && !chip; fx += 0.1) for (let fy = 0.25; fy <= 0.75 && !chip; fy += 0.125) { await p.mouse.move(caja[0] + caja[2] * fx, caja[1] + caja[3] * fy); await espera(140); chip = await p.evaluate(() => document.querySelector('.obj-chip.visible')?.textContent || ''); }
    ok(chip, 'al pasar el ratón por una pieza del modelo sale su nombre', 'ninguna pieza respondió');
    await p.mouse.down(); await espera(70); await p.mouse.up(); await espera(1700);
    ok(await p.evaluate(() => scrollY > 200 || location.hash.length > 1), 'al pulsar la pieza baja a su apartado');
    await foto(p, '1-servicios');
    await abre(p, 'plantillas'); await espera(1500);
    ok(await seVe(p, 'h1'), 'Plantillas tiene su titular');
    const tabs = await p.$$('#plTabs [data-k], #plTabs button');
    ok(tabs.length >= 13, 'salen las trece plantillas para elegir', `${tabs.length}`);
    await toca(p, '#plTabs [data-k="gym"], #plTabs button'); await espera(1200);
    await toca(p, '#plPlay'); await espera(3500);
    // el vídeo cabe en su hueco: no se monta sobre la tira de miniaturas ni sobre la ficha, y es 16:9
    const cajaV = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const v = r('#plPanel'), t = r('#plTabs'), f = r('#plFicha'); return { sobreTira: Math.round(v.bottom - t.top), sobreFicha: Math.round(v.right - f.left), forma: v.width / v.height }; });
    ok(cajaV.sobreTira <= 0 && cajaV.sobreFicha <= 0 && Math.abs(cajaV.forma - 16 / 9) < 0.03, 'el vídeo se ve entero: no pisa las miniaturas ni la ficha y mantiene su forma', JSON.stringify(cajaV));
    const v = await p.$eval('#plVideo', (e) => ({ src: e.currentSrc || e.src, estado: e.readyState, t: e.currentTime, error: e.error?.code || 0 })).catch(() => null);
    ok(v && v.src && !v.error && v.estado >= 2, 'el vídeo de la plantilla carga', JSON.stringify(v));
    ok(v && v.t > 0.2, 'y se reproduce al darle a reproducir', JSON.stringify(v));
    await foto(p, '2-plantillas');
    await abre(p, 'contratar');
    ok(!/\d\s?€/.test(await texto(p, 'main')), 'en Contratar no aparece ningún precio');
    await toca(p, 'a[href="#pasos"]'); await espera(1300);
    ok(await p.evaluate(() => { const r = document.querySelector('#pasos').getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.top > -200; }), '«Ver los pasos» baja a los pasos');
    await p.evaluate(() => scrollTo(0, 0)); await espera(500);
    await p.hover('#paso-alta').catch(() => {}); await espera(500);
    await foto(p, '3-contratar');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), toca(p, '.hero-p a.boton.p')]); await espera(900);
    ok(/contacto\.html/.test(p.url()), '«Pide tu demo gratuita» lleva al formulario', p.url());
    await p.goBack({ waitUntil: 'load' }); await espera(1500);
    ok(/contratar\.html/.test(p.url()) && await seVe(p, 'h1') && await p.$$eval('.obj3d.en3d', (x) => x.length) >= 1, 'al volver atrás la página sigue entera, con su modelo');
    sinErrores(p, 'en todo el recorrido'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  teclado: ['Lucía no usa ratón: recorre la web y pide el servicio solo con el teclado', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768 });
    await abre(p, 'index');
    await p.keyboard.press('Tab'); await espera(300);
    const primero = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return { t: e.textContent.trim(), visible: r.top >= 0 && r.height > 0 }; });
    ok(/saltar/i.test(primero.t) && primero.visible, 'lo primero que coge el foco es «Saltar al contenido», y se ve', JSON.stringify(primero));
    await p.keyboard.press('Enter'); await espera(400);
    ok(await p.evaluate(() => !!document.activeElement.closest('main') || location.hash === '#principal'), 'y al pulsarlo salta al contenido');
    // el foco se tiene que ver en todo lo que se puede pulsar
    const sinFoco = [];
    for (const pag of ['index', 'contratar', 'contacto']) {
      await abre(p, pag);
      for (let n = 0; n < 34; n++) {
        await p.keyboard.press('Tab'); await espera(40);
        const r = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const marca = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; const q = e.getBoundingClientRect(); return { marca, nombre: (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().slice(0, 30), fuera: q.width === 0 || q.bottom < 0 || q.top > innerHeight || q.right < 0 || q.left > innerWidth, oculto: !!e.closest('[aria-hidden="true"]') }; });
        if (r && !r.marca) sinFoco.push(`${pag}: ${r.nombre}`);
        if (r && r.oculto) sinFoco.push(`${pag}: el foco entra en algo oculto (${r.nombre})`);
      }
    }
    ok(!sinFoco.length, 'el foco se ve en todos los enlaces, botones y campos', [...new Set(sinFoco)].slice(0, 6).join(' | '));
    await abre(p, 'contacto');
    await rellena(p, { nombre: 'Lucía Sanz', negocio: 'Academia', contacto: 'lucia@ejemplo.es' }, true);
    await p.keyboard.down('Control'); await p.keyboard.press('Enter'); await p.keyboard.up('Control'); await espera(300);
    if (!/Recibido/.test(await texto(p, '#hiloC'))) { await p.focus('#fEnviar'); await p.keyboard.press('Enter'); }
    await espera(1500);
    ok(/Recibido, Lucía/.test(await texto(p, '#hiloC')), 'rellena y envía el formulario sin tocar el ratón', (await texto(p, '#hiloC')).slice(-120));
    sinErrores(p, 'con teclado'); await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  despistado: ['Andrés se equivoca al rellenar: deja huecos, escribe mal el contacto, corrige y pulsa enviar dos veces', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'contacto');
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
    // recarga sin querer a punto de enviar: lo contestado sigue ahí y vuelve al mismo paso
    await p.reload({ waitUntil: 'load' }); await espera(1200);
    ok(await p.$eval('#fNombre', (e) => e.value === 'Andrés') && await p.$eval('#fNegocio', (e) => e.value === 'Bar 🍺 El Rincón') && await p.$eval('.paso.activo', (e) => e.dataset.p === 'mensaje'),
      'si recarga la página sin querer, no pierde lo contestado y sigue donde estaba', await p.evaluate(() => `paso «${document.querySelector('.paso.activo')?.dataset.p}», nombre «${document.querySelector('#fNombre').value}»`));
    await p.$eval('#fEnviar', (e) => { e.click(); e.click(); }); await espera(1600);
    ok(p.fuera.filter((u) => /formsubmit/.test(u)).length === 1, 'pulsar «Enviar» dos veces seguidas manda una sola solicitud', `${p.fuera.filter((u) => /formsubmit/.test(u)).length} envíos`);
    ok(/Recibido, Andrés/.test(await texto(p, '#hiloC')), 'y acaba con el recibido');
    ok(await p.evaluate(() => !sessionStorage.getItem('iw-solicitud')), 'una vez enviada, lo guardado se borra (no reaparece en la siguiente visita)');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nada se desborda con textos raros');
    sinErrores(p, 'equivocándose'); await p.close();

    // el servicio de formularios caído: tiene que quedar una salida
    const q = await pestana(b, { ancho: 390, alto: 844, corta: /formsubmit\.co/ });
    await abre(q, 'contacto'); await rellena(q, { nombre: 'Andrés', negocio: 'Bar' }); await toca(q, '#fEnviar'); await espera(1500);
    ok(await q.$eval('#resultado', (e) => !e.hidden), 'si el envío falla, sale el plan B (WhatsApp, correo o copiar)', await q.evaluate(() => `paso «${document.querySelector('.paso.activo')?.dataset.p}», nota «${document.querySelector('#formNota')?.textContent}», ${location.href}`));
    ok(await q.$eval('#abrirWa', (e) => /wa\.me\/34699416366\?text=Hola/.test(e.href)), 'el botón de WhatsApp lleva el mensaje ya escrito');
    ok(await q.$eval('#abrirCorreo', (e) => /^mailto:impactwere@gmail\.com\?subject=/.test(e.href)), 'y el del correo también');
    ok(/Andrés/.test(await texto(q, '#mensaje')), 'el mensaje se ve para poder copiarlo');
    ok(await q.$eval('#fEnviar', (e) => !e.disabled), 'el botón de enviar queda libre para reintentar');
    await q.close();
  }],

  // ---------------------------------------------------------------------------------------------
  hostelero: ['Paco, dueño de un bar, mira desde el móvil qué incluye cada servicio, abre los ejemplos y pregunta al asistente', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'servicios');
    await p.$eval('#servicios', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(400);
    const tarjetas = await p.$$eval('#servicios .srv', (l) => l.map((e) => ({ n: e.querySelectorAll('li').length, lista: getComputedStyle(e.querySelector('ul')).display !== 'none' })));
    ok(tarjetas.length === 6 && tarjetas.every((t) => t.n >= 4 && t.lista), 'cada uno de los seis servicios enseña su lista de lo que incluye', JSON.stringify(tarjetas));
    await p.$eval('#webs', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await espera(500);
    const fichas = await p.$$eval('#webs .tienda-m', (l) => l.map((e) => ({ href: e.getAttribute('href'), img: e.querySelector('img').getAttribute('src'), r: e.getBoundingClientRect() })).map((f) => ({ href: f.href, img: f.img, fuera: f.r.left < -1 || f.r.right > innerWidth + 1 })));
    ok(fichas.length === 6 && fichas.every((f) => f.href && !f.fuera), 've los seis ejemplos abiertos y ninguno se sale de la pantalla', JSON.stringify(fichas));
    for (const f of fichas) { const r = await p.evaluate((u) => fetch(u).then((x) => x.ok).catch(() => false), f.img); ok(r, `la captura ${f.img} existe`); }
    for (const f of fichas.filter((x) => !/^https:/.test(x.href))) { const r = await p.evaluate((u) => fetch(u).then((x) => x.ok).catch(() => false), f.href); ok(r, `el ejemplo ${f.href} abre`); }
    ok(!(await p.$('a[href*="trabajos.html"]')), 'ya no queda ningún enlace a la página de trabajos');
    await p.$eval('#modulos .mod-cta', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await espera(400);
    ok((await p.$$eval('#modulos .mod', (l) => l.length)) === 8 && await seVe(p, '#modulos .mod-cta'), 've el catálogo de módulos y cómo pedir otra cosa');
    // el asistente de la web (abajo a la derecha): contesta, no inventa y deja el WhatsApp preparado; nunca se abre WhatsApp de verdad
    ok(await seVe(p, '#muAs') && await seVe(p, '#muWa'), 've el asistente y el WhatsApp abajo a la derecha');
    await toca(p, '#muAs'); await espera(400);
    ok(await seVe(p, '#muPanel') && /asistente/i.test(await texto(p, '#muMsgs')), 'al tocarlo se abre el asistente y saluda');
    const pregunta = async (q) => { await p.$eval('#muTxt', (e, v) => { e.value = v; }, q); await p.$eval('#muForm', (f) => f.requestSubmit()); await espera(1500); return p.$eval('#muMsgs', (m) => { const b = [...m.querySelectorAll('.mu-m.bot')].pop(); const a = b.nextElementSibling; return { t: b.innerText, enlaces: a && a.classList.contains('mu-acc') ? [...a.children].map((x) => x.href) : [] }; }); };
    let r = await pregunta('¿Cuánto cuesta una web para mi bar?');
    ok(/negociable/.test(r.t) && /demo gratuita y sin compromiso/.test(r.t) && !/\d+ ?€/.test(r.t), 'si pregunta el precio: es negociable, demo gratuita sin compromiso y ninguna cifra inventada', r.t);
    ok(r.enlaces.some((h) => /contacto\.html/.test(h)), 'y le deja el enlace para pedir la demo');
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
    await abre(q, 'servicios', '#webs'); await espera(600);
    ok(await seVe(q, '#ejPortatil') && await seVe(q, '#webs .tienda-m'), 'en el ordenador ve el portátil y los ejemplos');
    await q.hover('#webs .tienda-m:nth-child(3)'); await espera(300);
    ok(await q.$eval('#webs .tienda-m:nth-child(3)', (e) => e.classList.contains('viendo')), 'al pasar por un ejemplo se marca (y se enseña en el portátil)');
    ok(await seVe(q, '.mu-tel') && /699 41 63 66/.test(await q.$eval('.mu-tel', (e) => e.textContent)), 'abajo a la derecha tiene también el teléfono');
    await q.click('#muAs'); await espera(400); await q.keyboard.press('Escape'); await espera(300);
    ok(!(await seVe(q, '#muPanel')), 'el asistente se cierra con Escape');
    sinErrores(q, 'al mirar los ejemplos'); foto(q, 'webs');
    await q.close();
  }],
  sinjs: ['Un navegador sin JavaScript (o que lo bloquea): todo lo importante se tiene que poder leer y usar', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844, sinJs: true });
    for (const pag of PAGINAS) {
      await abre(p, pag); await recorre(p, 60);
      const r = await p.evaluate(() => {
        const visible = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || +s.opacity < 0.5) return false; } return true; };
        const ocultos = [...document.querySelectorAll('main h1, main h2, main h3, main p, main li')].filter((e) => e.getClientRects().length && e.innerText?.trim().length > 12 && !e.closest('[hidden],noscript,template,[aria-hidden="true"]') && !visible(e));
        return { h1: !!document.querySelector('h1') && visible(document.querySelector('h1')), menu: document.querySelectorAll('#menu a[href]').length, ocultos: ocultos.slice(0, 3).map((e) => e.innerText.trim().slice(0, 40)), n: ocultos.length, ancho: document.documentElement.scrollWidth };
      });
      ok(r.h1 && r.menu >= 8 && !r.n && r.ancho <= 391, `${pag}: se lee entera sin JavaScript`, `titular ${r.h1}, menú ${r.menu}, ${r.n} textos ocultos (${r.ocultos.join(' / ')}), ancho ${r.ancho}`);
    }
    await abre(p, 'contacto');
    const f = await p.evaluate(() => { const f = document.querySelector('#formSol'); const campos = [...f.querySelectorAll('input:not([type=hidden]):not(.miel),textarea')].filter((e) => e.getBoundingClientRect().height > 0 && e.tabIndex >= 0).length; return { accion: f.getAttribute('action') || '', metodo: f.method, campos, enviar: !!f.querySelector('[type=submit]') && f.querySelector('[type=submit]').getBoundingClientRect().height > 0 }; });
    ok(/^https:\/\/formsubmit\.co\//.test(f.accion) && f.metodo === 'post' && f.campos >= 5 && f.enviar, 'el formulario funciona como formulario normal (todos los campos a la vista y con destino)', JSON.stringify(f));
    ok(await p.evaluate(() => [...document.querySelectorAll('a[href^="tel:"], a[href^="https://wa.me"]')].some((e) => e.getBoundingClientRect().height > 0)), 'y siempre hay un teléfono o WhatsApp que pulsar');
    await p.close();
  }],

  // ---------------------------------------------------------------------------------------------
  sin3d: ['Un aparato sin 3D (three.js no llega o no hay WebGL): la web se ve con sus imágenes de reserva', async (b) => {
    const p = await pestana(b, { ancho: 1366, alto: 768, corta: /cdn\.jsdelivr\.net/ });
    for (const pag of ['index', 'servicios', 'seguridad', 'contratar', 'contacto']) {
      await abre(p, pag); await recorre(p, 200); await espera(600);
      const r = await p.evaluate(() => {
        const cajas = [...document.querySelectorAll('.obj3d')].filter((e) => e.getBoundingClientRect().height > 40);
        const vacias = cajas.filter((e) => { const i = e.querySelector('img'); return !e.classList.contains('en3d') && !(i && i.complete && i.naturalWidth > 0 && getComputedStyle(i).display !== 'none' && +getComputedStyle(i).opacity > 0.2); });
        return { cajas: cajas.length, vacias: vacias.map((e) => e.dataset['3d'] + ' ' + e.className).join(', '), h1: !!document.querySelector('h1'), menu: !!document.querySelector('#menu a[aria-current], body.pagina-contacto') };
      });
      ok(r.h1 && !r.vacias, `${pag}: sin 3D no queda ningún hueco vacío`, r.vacias);
    }
    await abre(p, 'index'); await toca(p, '#selector [data-k="rest"]'); await espera(900);
    ok(/restaurante|Encina/i.test(await texto(p, '#negocio')), 'el móvil de la portada sigue funcionando (plano) sin 3D', await texto(p, '#negocio'));
    ok(!p.errores.filter((e) => !/three|import|module|jsdelivr/i.test(e)).length, 'y no salta ningún otro error', p.errores.join(' | '));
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
  }],

  // ---------------------------------------------------------------------------------------------
  enlaces: ['Alguien llega con un enlace viejo, escribe mal una dirección o gira el móvil a mitad', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    for (const [viejo, nuevo] of [['#plantillas', /plantillas\.html/], ['#trabajos', /servicios\.html#webs/], ['#seguridad', /seguridad\.html/], ['#trato', /nosotros\.html#trato/]]) {
      await abre(p, 'index', viejo); await espera(500);
      ok(nuevo.test(p.url()), `el enlace antiguo index.html${viejo} lleva a su página nueva`, p.url());
    }
    const r = await p.goto(`${base}/una/carpeta/que-no-existe.html`, { waitUntil: 'load' }).catch(() => null); await espera(900);
    p.errores.splice(0, p.errores.length, ...p.errores.filter((x) => !/^404 \/una\/carpeta\/que-no-existe\.html/.test(x)));   // ese 404 es el que se busca
    if (r && r.status() === 404 && /No encontramos/.test(await texto(p, 'h1'))) {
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
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1) && await seVe(p, '#menu'), 'y al volver a ponerlo de pie, también');
    sinErrores(p, 'con enlaces viejos y giros'); await p.close();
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
  lucia: ['Lucía, dueña de una clínica de fisio, mira en el móvil cómo quedaría su web con el asistente', async (b) => {
    const p = await pestana(b, { ancho: 390, alto: 844 });
    await abre(p, 'plantillas');
    await toca(p, '.pv-of[data-k="fisio"]'); await espera(900);
    ok(await p.$eval('#pl-fisio', (e) => e.getAttribute('aria-selected') === 'true'), 'al tocar «Fisioterapia» en la maqueta, arriba también se elige su vídeo');
    // la web de ejemplo es una captura de la web publicada del oficio (previa/<oficio>-m.webp en el móvil)
    ok(await p.$eval('#pvSitio img.pv-captura', (i) => /previa\/fisioterapia-m\.webp/.test(i.src) && i.complete && i.naturalWidth > 0).catch(() => false), 'la web de ejemplo pasa a ser la de una clínica de fisio (su captura carga)');
    ok(/oficios-web\/fisioterapia\//.test(await p.$eval('#pvReal', (a) => (a.hidden ? '' : a.href))), 'y el enlace abre la web de ejemplo de fisioterapia');
    await p.$eval('.pv-escena', (e) => e.scrollIntoView({ block: 'end', behavior: 'instant' }));
    let n = 0; for (let i = 0; i < 40 && n < 4; i++) { await espera(500); n = await p.$$eval('#pvChat .pv-msg:not(.pv-pensando)', (x) => x.length); }
    ok(n >= 4, 'en el móvil de la maqueta el asistente reserva la cita de principio a fin', n);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= screen.width), 'la maqueta cabe a lo ancho');
    await foto(p, 'maqueta-web');
    await toca(p, '#pvPausa'); await espera(300);
    ok(await p.$eval('#pvPausa', (x) => x.getAttribute('aria-pressed') === 'true'), 'la animación se puede pausar');
    ok(/negocio=Fisioterapia/.test(await p.$eval('#pvQuiero', (a) => a.href)), '«La quiero para mi negocio» lleva el oficio al formulario');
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
await b.close();
const mal = resultados.flatMap((r) => r.pasos.filter((x) => !x.bien).map((x) => `${r.id}: ${x.texto}`));
console.log(`\n${resultados.length} personas · ${resultados.reduce((n, r) => n + r.pasos.length, 0)} comprobaciones · ${mal.length} fallos`);
if (opcion('json')) fs.writeFileSync(opcion('json'), JSON.stringify({ fecha: new Date().toISOString(), base, resultados }, null, 1));
process.exit(mal.length ? 1 : 0);
