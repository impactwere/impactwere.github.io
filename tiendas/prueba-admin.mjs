// Prueba de la gestión de productos del panel: crear, editar, rebajar, ocultar y eliminar, y que la tienda
// (abierta en otra pestaña) y el asistente lo vean al momento.
//   CHROME=<chrome> node tiendas/prueba-admin.mjs http://localhost:8766/propuestas/aj7 [carpeta de capturas]
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const [base, salida] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0, n = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const errores = [];
const panel = await b.newPage(); panel.on('pageerror', (e) => errores.push('panel: ' + e.message)); await panel.setViewport({ width: 1440, height: 900 });
await panel.evaluateOnNewDocument(() => { for (const id of ['aj7', 'suplementos', 'moda', 'perfumeria', 'alimentacion']) sessionStorage.setItem(`acceso-panel-${id}`, JSON.stringify({ nombre: 'Prueba', rol: 'admin' })); }); await panel.goto(`${base}/panel.html#p=productos`, { waitUntil: 'networkidle2' });
await panel.evaluate(() => localStorage.clear()); await panel.reload({ waitUntil: 'networkidle2' }); await espera(400);
const tienda = await b.newPage(); tienda.on('pageerror', (e) => errores.push('tienda: ' + e.message)); await tienda.setViewport({ width: 1366, height: 860 });
await tienda.goto(`${base}/`, { waitUntil: 'networkidle2' }); await espera(300);
// abre el editor de un producto y espera a que esté abierto de verdad
const abreEditor = async (sel) => { for (let k = 0; k < 3; k++) { await panel.evaluate((s) => document.querySelector(s).click(), sel); try { await panel.waitForSelector('dialog.editor[open]', { timeout: 1500 }); await espera(250); return; } catch { console.log('  (el editor no se abrió a la primera; reintento)'); } } throw new Error('el editor no se abre: ' + sel); };
const foto = async (nom) => { if (salida) await panel.screenshot({ path: path.join(salida, `adm-${nom}.png`) }); };

ok(await panel.$('[data-p="productos"][aria-selected="true"]'), 'el panel tiene la pestaña «Productos»');
const filas = await panel.$$eval('.adm-t tbody tr', (l) => l.length); ok(filas >= 50, `lista de productos (${filas} a la vista)`);
await foto('1-lista');
// buscar
await panel.type('#qProd', 'creapure'); await espera(300);
ok(await panel.$eval('#qProd', (e) => document.activeElement === e), 'al buscar no se pierde el foco del buscador');
ok((await panel.$$eval('.adm-t tbody tr', (l) => l.length)) >= 1 && (await panel.$$eval('.adm-t tbody tr', (l) => l.every((r) => /creapure/i.test(r.innerText)))), 'el buscador filtra');
await panel.$eval('#qProd', (e) => { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); }); await espera(250);

// crear
await panel.$eval('[data-adm="nuevo"]', (e) => e.click()); await espera(450);
ok(await panel.$('dialog.editor[open]'), 'se abre el editor de producto nuevo');
await panel.$eval('#fProd button[type=submit]', (e) => e.click()); await espera(150);
ok(await panel.$eval('#edErr', (e) => !e.hidden && /nombre/.test(e.textContent)), 'sin nombre no deja guardar y lo dice');
await panel.type('#fProd [name=nombre]', 'Creatina Glaciar 500 g');
await panel.type('#fProd [name=marca]', 'AJ7');
await panel.select('#fProd [name=cat]', 'creatinas');
await panel.type('#fProd [name=precio]', '24.90');
await panel.$eval('#fProd [name=stock]', (e) => { e.value = '15'; e.dispatchEvent(new Event('input', { bubbles: true })); });
await panel.type('#fProd [name=detalle]', 'Monohidrato puro. 3 a 5 g al día. 100 tomas.');
await panel.select('#fProd [name=varNombre]', 'Sabor'); await panel.type('#fProd [name=varOps]', 'Neutra, Limón');
ok(/Creatina Glaciar/.test(await panel.$eval('#edPrev', (e) => e.innerText)) && /24,90/.test(await panel.$eval('#edPrev', (e) => e.innerText)), 'la vista previa se actualiza al escribir');
await foto('2-editor');
await panel.$eval('#fProd button[type=submit]', (e) => e.click()); await espera(500);
ok(!(await panel.$('dialog.editor[open]')), 'al guardar se cierra el editor');
const id = await panel.evaluate(() => TO.C.todos.find((p) => p.nombre === 'Creatina Glaciar 500 g')?.id);
ok(!!id, `producto creado (${id})`);
await espera(300);
ok(await tienda.evaluate((i) => !!TO.prodCfg(i) && TO.C.productos.some((p) => p.id === i), id), 'la tienda abierta en otra pestaña ya lo tiene');
await tienda.evaluate(() => { const i = document.getElementById('busca'); i.value = 'glaciar'; i.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('fBusca').requestSubmit(); }); await espera(400);
ok(/Creatina Glaciar/.test(await tienda.$eval('#grid', (e) => e.innerText)), 'sale en el catálogo de la tienda');
const bot = await tienda.evaluate(() => { TO.recibir({ texto: '¿tenéis creatina glaciar?' }, undefined, 'web'); return TO.chatDe('web').at(-1).txt; });
ok(/Glaciar/.test(bot) && /24,90/.test(bot), 'el asistente de WhatsApp lo conoce con su precio');
ok(await tienda.evaluate((i) => TO.stock(i), id) === 15, 'stock inicial guardado (15)');

// editar: precio y rebaja rápida
await abreEditor(`[data-adm="editar"][data-id="${id}"]`);
await panel.$eval('#fProd [data-rapida="20"]', (e) => e.click()); await espera(150);
ok(await panel.$eval('#fProd [name=precio]', (e) => e.value) === '19,92' && await panel.$eval('#fProd [name=antes]', (e) => e.value) === '24,90', 'rebaja rápida del 20 % calcula precio y precio anterior');
await panel.$eval('#fProd button[type=submit]', (e) => e.click()); await espera(500);
const tp = await tienda.evaluate((i) => { const p = TO.prodCfg(i); return [p.precio, p.antes]; }, id);
ok(tp[0] === 19.92 && tp[1] === 24.9, `la tienda muestra la rebaja (${tp.join(' / ')})`);

// rebajas en bloque
await panel.$eval('[data-p="ofertas"]', (e) => e.click()); await espera(300);
await panel.select('#fRebaja [name=ambito]', 'cat:creatinas');
await panel.$eval('#fRebaja [name=pct]', (e) => { e.value = '15'; e.dispatchEvent(new Event('input', { bubbles: true })); });
ok(/productos/.test(await panel.$eval('#rebCuenta', (e) => e.textContent)), 'dice a cuántos productos afecta');
await foto('3-rebajas');
await panel.$eval('#fRebaja button.p', (e) => e.click()); await espera(500);
const cr = await tienda.evaluate(() => TO.C.productos.filter((p) => p.cat === 'creatinas').map((p) => [p.precio, p.antes]));
ok(cr.length > 2 && cr.every(([p, a]) => a && p <= Math.round(a * 85) / 100 + 0.011), `rebaja del 15 % a todas las creatinas, sin subir las que ya tenían una oferta mejor (${cr.length})`);
ok(await tienda.evaluate(() => TO.C.productos.filter((p) => p.antes && p.cat === 'creatinas').length) === cr.length, 'entran en «Ofertas» de la tienda');
await panel.$eval('[data-adm="quitar-rebajas"]', (e) => e.click()); await espera(500);
ok(await tienda.evaluate(() => TO.C.productos.filter((p) => p.cat === 'creatinas' && p.previo).length) === 0, 'quitar la rebaja devuelve cada creatina a como estaba');
await panel.$eval('[data-p="productos"]', (e) => e.click()); await espera(300);
ok(await tienda.evaluate((i) => TO.prodCfg(i).precio, id) === 19.92, 'la rebaja puesta a mano (−20 %) se mantiene: era mejor que la del 15 %');

// ocultar
await panel.evaluate((i) => document.querySelector(`[data-adm="visible"][data-id="${i}"]`).click(), id); await espera(400);
ok(/oculto: ya no sale/.test(await panel.$eval('#toast', (e) => e.textContent)), 'y el aviso dice que está oculto (en un producto creado en el panel decía lo contrario)');
ok(await tienda.evaluate((i) => !TO.C.productos.some((p) => p.id === i), id), 'ocultar lo quita de la tienda');
const bot2 = await tienda.evaluate(() => { TO.recibir({ texto: '¿tenéis creatina glaciar?' }, undefined, 'web'); return TO.chatDe('web').at(-1).txt; });
ok(!/Glaciar/.test(bot2), 'y el asistente deja de ofrecerlo');
await panel.evaluate((i) => document.querySelector(`[data-adm="visible"][data-id="${i}"]`).click(), id); await espera(300);
ok(/vuelve a verse/.test(await panel.$eval('#toast', (e) => e.textContent)), 'al mostrarlo otra vez, el aviso dice que vuelve a verse');

// pedido de la web con el producto nuevo y stock
const pedido = await tienda.evaluate((i) => TO.crearPedido({ origen: 'web', cliente: { nombre: 'Prueba', tel: '600000000' }, lineas: [{ id: i, cant: 2, precio: TO.prodCfg(i).precio }], envio: 'mrw', pago: 'tarjeta' }).id, id);
await espera(300);
ok(await panel.evaluate((i) => TO.stock(i), id) === 13, `un pedido (${pedido}) descuenta el stock del producto nuevo (15 → 13)`);

// editar un producto del catálogo de partida (foto por enlace)
const base0 = await panel.evaluate(() => TO.C.todos.find((p) => p.cat === 'proteinas' && !p.antes).id);
await panel.$eval('[data-fprod="todos"]', (e) => e.click()); await espera(200);
await panel.evaluate((i) => document.querySelector(`[data-adm="editar"][data-id="${i}"]`)?.click() || window.TO && null, base0); await espera(450);
if (!(await panel.$('dialog.editor[open]'))) { await panel.type('#qProd', await panel.evaluate((i) => TO.prodCfg(i).nombre.split(' ')[0], base0)); await espera(300); await panel.$eval(`[data-adm="editar"][data-id="${base0}"]`, (e) => e.click()); await espera(450); }
await panel.$eval('#fProd [name=precio]', (e) => { e.value = '49.90'; e.dispatchEvent(new Event('input', { bubbles: true })); });
await panel.$eval('#fProd [name=url]', (e) => { e.value = 'arte/producto-sin-foto.jpg'; e.dispatchEvent(new Event('change', { bubbles: true })); });
await panel.$eval('#fProd button[type=submit]', (e) => e.click()); await espera(500);
ok(await tienda.evaluate((i) => TO.prodCfg(i).precio, base0) === 49.9, 'cambiar el precio de un producto que ya existía');
ok(await panel.evaluate(() => TO.E().mov.slice(0, 8).some((m) => /Producto editado/.test(m.txt) && /49,90/.test(m.txt))), 'el cambio queda en «Movimientos»');

// eliminar (pide confirmación)
await panel.evaluate(() => { const q = document.getElementById('qProd'); q.value = 'glaciar'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await espera(300);
await abreEditor(`[data-adm="editar"][data-id="${id}"]`);
await panel.$eval('#fProd [data-adm="borrar"]', (e) => e.click()); await espera(150);
ok(await panel.$('dialog.editor[open]') && await panel.$eval('#fProd [data-adm="borrar"]', (e) => /Seguro/.test(e.textContent)), 'eliminar pide confirmación');
await panel.$eval('#fProd [data-adm="borrar"]', (e) => e.click()); await espera(500);
ok(await tienda.evaluate((i) => !TO.prodCfg(i), id), 'eliminado de la tienda');
ok(/Prueba/.test(await panel.evaluate((p) => TO.E().pedidos.find((x) => x.id === p)?.cliente.nombre || '', pedido)), 'el pedido antiguo con ese producto sigue en el panel');

// tras reiniciar la demo vuelve el catálogo de partida
await panel.evaluate(() => TO.reiniciar()); await espera(300);
ok(await tienda.evaluate((i) => TO.prodCfg(i).precio !== 49.9, base0), 'reiniciar la demo deshace los cambios del catálogo');
ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(`${n} comprobaciones · ${mal} mal`);
process.exit(mal ? 1 : 0);
