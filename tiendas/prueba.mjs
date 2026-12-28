// Prueba de las tiendas en un navegador de verdad: catálogo, compra completa con pasarela de prueba, asistente y panel.
//   CHROME=<ruta a chrome> node tiendas/prueba.mjs http://localhost:8766 <carpeta de capturas> [tienda…]
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const [base, salida, ...solo] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0; const ok = (c, n) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${n}`); };
const TIENDAS = [
  ['propuestas/aj7', { busca: 'creapure', pregunta: '¿Tenéis creatina Creapure?', re: /Creapure/i, objetivo: 'Quiero ganar músculo, ¿qué me recomiendas?', faq: '¿Cuánto tarda el envío?', faqRe: /MRW/ }],
  ['tiendas/suplementos', { busca: 'creatina', pregunta: '¿Tenéis creatina?', re: /Creatina/, objetivo: 'quiero ganar musculo', faq: 'cuanto tarda el envio', faqRe: /24 h/ }],
  ['tiendas/moda', { busca: 'sudadera', pregunta: '¿Tenéis la sudadera teja en M?', re: /Sudadera/, faq: '¿Cómo tallan las camisetas?', faqRe: /Tallamos/ }],
  ['tiendas/perfumeria', { busca: 'rosa', pregunta: '¿tenéis algo de rosa?', re: /Rosa/, objetivo: 'Busco un regalo para mi madre', faq: '¿Tenéis muestras?', faqRe: /muestras/ }],
  ['tiendas/alimentacion', { busca: 'queso', pregunta: '¿Tenéis queso manchego?', re: /manchego/i, objetivo: 'algo para un picoteo', faq: '¿Cómo enviáis los quesos?', faqRe: /isotérmica/ }],
];
for (const [ruta, c] of TIENDAS.filter(([r]) => !solo.length || solo.some((s) => r.endsWith(s)))) {
  const id = ruta.split('/').pop(); console.log(`\n== ${ruta}`);
  const p = await b.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|maps|google/i.test(m.text())) errores.push(m.text()); });
  await p.setViewport({ width: 1440, height: 900 });
  await p.goto(`${base}/${ruta}/`, { waitUntil: 'networkidle2', timeout: 60000 });
  await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle2', timeout: 60000 }); await espera(600);
  const n = await p.$$eval('#grid .prod', (l) => l.length);
  ok(n >= 12, `catálogo con ${n} productos a la vista`);
  if (await p.$('[data-mas]')) { await p.evaluate(() => document.querySelector('[data-mas]').click()); await espera(300); const n2 = await p.$$eval('#grid .prod', (l) => l.length); ok(n2 > n, `«Ver más productos» carga más (${n2})`); }
  ok(await p.$eval('.escap', (e) => e.querySelectorAll('.escap-p [data-ver]').length === 3 && e.querySelector('img').naturalWidth > 0).catch(() => false) || await p.evaluate(() => document.querySelectorAll('#inicio .tile').length >= 4 || document.querySelectorAll('#heroVisual [data-car]').length >= 3), 'portada con categorías, carrusel o escaparate');
  await p.screenshot({ path: path.join(salida, `${id}-1-portada.png`) });
  await p.evaluate(() => document.getElementById('catalogo').scrollIntoView()); await espera(900);
  await p.screenshot({ path: path.join(salida, `${id}-2-catalogo.png`) });
  // buscador
  await p.type('#busca', c.busca); await p.keyboard.press('Enter'); await espera(400);
  const nb = await p.$$eval('#grid .prod', (l) => l.length);
  ok(nb >= 1 && nb <= n, `buscar «${c.busca}» filtra (${nb})`);
  // ficha y carrito: el primer producto con stock
  await p.evaluate(() => document.querySelector('#grid .prod:not(.agotado) [data-ver]').click()); await espera(400);
  ok(await p.$('.ficha'), 'se abre la ficha de producto');
  await p.screenshot({ path: path.join(salida, `${id}-3-ficha.png`) });
  if (await p.evaluate(() => /talla/i.test(document.querySelector('.ficha .f-vars legend')?.textContent || ''))) { // la talla no viene elegida: sin ella no entra, y lo dice
    await p.evaluate(() => document.querySelector('.ficha [data-add]').click()); await espera(300); ok(await p.evaluate(() => !!document.querySelector('.ficha .f-vars.falta')) && await p.$eval('#nCarro', (e) => e.textContent) !== '1', 'sin elegir la talla no entra en el carrito, y se marca');
    await p.evaluate(() => document.querySelector('.ficha .f-vars input, .ficha .f-vars [data-var]').click()); await espera(200); }
  await p.evaluate(() => document.querySelector('.ficha [data-add]').click()); await espera(500);
  ok(await p.$eval('#nCarro', (e) => e.textContent) === '1', 'el producto entra en el carrito');
  await p.screenshot({ path: path.join(salida, `${id}-4-carrito.png`) });
  const antes = await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^tienda-.*-v4$/.test(x)); const E = JSON.parse(localStorage.getItem(k)); const c = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((x) => x.startsWith('carro-'))))[0]; return { id: c.id, stock: E.productos[c.id].stock, pedidos: E.pedidos.length }; });
  // compra
  await p.evaluate(() => document.querySelector('[data-comprar]').click()); await espera(300);
  await p.evaluate(() => document.querySelector('#fDatos .btn').click()); await espera(200);
  ok(await p.$eval('#eDatos', (e) => !e.hidden && /Falta/.test(e.textContent)), 'sin datos no deja seguir y dice qué falta');
  await p.evaluate(() => (() => { const x = document.createElement('button'); x.dataset.ejemplo = ''; x.hidden = true; document.body.append(x); x.click(); x.remove(); })()); await espera(200);
  await p.evaluate(() => document.querySelector('#fDatos .btn').click()); await espera(300);
  ok(await p.$('#fEnvio'), 'paso de envío');
  await p.evaluate(() => document.querySelector('#fEnvio .btn').click()); await espera(300);
  await p.screenshot({ path: path.join(salida, `${id}-5-pago.png`) });
  await p.evaluate(() => { document.querySelector('#fPago [name=legal]').checked = true; document.querySelector('#fPago .btn').click(); }); await espera(400);
  ok(await p.$('.tpv'), 'se abre la pasarela (modo prueba)');
  await p.screenshot({ path: path.join(salida, `${id}-6-tpv.png`) });
  await p.evaluate(() => document.querySelector('[data-pagar]').click()); await espera(1900);
  const num = await p.$eval('.gracias .num', (e) => e.textContent).catch(() => '');
  ok(/^[A-Z]{2}-\d+$/.test(num), `pedido confirmado (${num})`);
  await p.screenshot({ path: path.join(salida, `${id}-7-confirmado.png`) });
  const despues = await p.evaluate((pid) => { const k = Object.keys(localStorage).find((x) => /^tienda-.*-v4$/.test(x)); const E = JSON.parse(localStorage.getItem(k)); return { stock: E.productos[pid].stock, pedidos: E.pedidos.length, chat: (E.chats.web || []).length }; }, antes.id);
  ok(despues.pedidos === antes.pedidos + 1 && despues.stock === antes.stock - 1, `stock descontado (${antes.stock} → ${despues.stock}) y pedido guardado`);
  ok(despues.chat >= 1, 'el asistente confirma el pedido por el chat');
  await p.evaluate(() => document.querySelector('[data-cierra-modal]').click()); await espera(200);
  // asistente
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await espera(300); /* sin el desplazamiento suave: a medio camino, en el sitio del botón hay otra cosa */ await p.click(await p.$('.en-portada') ? '.hero [data-abre-chat]' : '#chatBtn'); await espera(300);
  const decir = async (t) => { await p.type('#chatTexto', t); await p.keyboard.press('Enter'); await espera(300); return p.$eval('#chatCuerpo', (e) => [...e.querySelectorAll('.m.out')].at(-1).innerText); };
  ok(c.re.test(await decir(c.pregunta)), 'el asistente contesta por un producto con precio y stock');
  if (c.objetivo) ok(/•/.test(await decir(c.objetivo)), 'recomienda según el objetivo');
  ok(c.faqRe.test(await decir(c.faq)), 'contesta una duda frecuente');
  ok(new RegExp(num).test(await decir('¿cómo va mi pedido?')), 'da el estado del pedido recién hecho');
  { const r = await decir('¿vendéis tornillos para barcos?'); ok(/No he entendido|no lo sé|no lo veo|no tenemos|no trabajamos|equipo/i.test(r) && !(id !== 'aj7' && id !== 'suplementos' && /prote[ií]na/i.test(r)), 'lo que no sabe, lo dice, y no sugiere cosas de otra tienda'); }
  await p.screenshot({ path: path.join(salida, `${id}-8-asistente.png`) });
  // móvil
  await p.click('#chatCierra'); await p.setViewport({ width: 390, height: 844 }); await p.evaluate(() => scrollTo(0, 0)); await espera(500);
  await p.screenshot({ path: path.join(salida, `${id}-9-movil.png`) });
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(ancho <= 392, `en el móvil no hay desplazamiento horizontal (${ancho}px)`);
  // panel
  await p.setViewport({ width: 1440, height: 900 });
  await p.evaluateOnNewDocument(() => { for (const id of ['aj7', 'suplementos', 'moda', 'perfumeria', 'alimentacion']) sessionStorage.setItem(`acceso-panel-${id}`, JSON.stringify({ nombre: 'Prueba', rol: 'admin' })); }); await p.goto(`${base}/${ruta}/panel.html`, { waitUntil: 'networkidle2' }); await espera(500);
  ok((await p.$eval('#cont', (e) => e.innerText)).includes(num), 'el pedido aparece en «Hoy» del panel');
  await p.screenshot({ path: path.join(salida, `${id}-p1-hoy.png`) });
  await p.evaluate((n2) => document.querySelector(`[data-a="estado"][data-id="${n2}"]`).click(), num); await espera(300);
  await p.evaluate((s) => document.querySelector(s).click(), '[data-p="pedidos"]'); await espera(300);
  ok((await p.$eval('#cont', (e) => e.innerText)).includes('Preparado'), 'se marca como preparado');
  await p.screenshot({ path: path.join(salida, `${id}-p2-pedidos.png`) });
  await p.evaluate((s) => document.querySelector(s).click(), '[data-p="productos"]'); await espera(300);
  await p.screenshot({ path: path.join(salida, `${id}-p3-stock.png`) });
  p.on('dialog', (d) => d.accept('12'));
  await p.evaluate(() => document.querySelector('[data-fprod="bajo"]').click()); await espera(300);
  const hayBajo = await p.$('[data-a="llega"]');
  if (hayBajo) { await p.evaluate(() => document.querySelector('[data-a="llega"]').click()); await espera(300); await p.evaluate(() => { const d = document.getElementById('pideDlg'); if (d) { const n = d.querySelector('input'); if (n) n.value = '12'; d.querySelector('form').requestSubmit(); } }); await espera(500); ok(/en stock|Avisados/.test(await p.$eval('#toast', (e) => e.textContent)), '«Ha llegado» suma stock (y avisa a quien esperaba)'); }
  await p.evaluate((s) => document.querySelector(s).click(), '[data-p="cifras"]'); await espera(900);
  ok(await p.$('.graf .bar'), 'estadísticas con gráfica');
  await p.screenshot({ path: path.join(salida, `${id}-p4-estadisticas.png`) });
  ok(!errores.length, `sin errores en la página ${[...new Set(errores)].join(' | ').slice(0, 300)}`);
  await p.close();
}
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(mal ? `\n${mal} fallos` : '\nTodo bien');
process.exit(mal ? 1 : 0);
