// Pedido en la tienda → portal de gestión: resumen de la compra (cupón, productos, total), stock, Logs y «Lo de hoy».
// Uso: CHROME=<ruta> node tiendas/prueba-logs.mjs http://localhost:8766
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const base = process.argv[2] || 'http://localhost:8766';
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
let bien = 0, mal = 0; const ok = (c, t) => { if (c) { bien++; console.log('✓', t); } else { mal++; console.log('✗', t); } };
const errores = [];
const t = await b.newPage(); t.on('pageerror', (x) => errores.push('tienda: ' + x.message));
await t.goto(`${base}/propuestas/aj7/`, { waitUntil: 'networkidle2' }); await t.evaluate(() => localStorage.clear()); await t.reload({ waitUntil: 'networkidle2' }); await e(500);
const antes = await t.evaluate(() => ({ a: TO.stock('p396'), b: TO.stock('p399') }));
const ped = await t.evaluate(() => { const cup = TO.E().cupones.find((c) => c.activo !== false); return { cup: cup.codigo, ...TO.crearPedido({ origen: 'web', cliente: { nombre: 'Prueba Logs', tel: '600 123 456', email: 'logs@ejemplo.com', direccion: 'C/ Prueba 1, Guadalajara' }, lineas: [{ id: 'p396', cant: 2, precio: TO.prodCfg('p396').precio, var: 'Fresa' }, { id: 'p399', cant: 1, precio: TO.prodCfg('p399').precio }], envio: 'mrw', pago: 'tarjeta', cupon: cup.codigo }) }; });
const despues = await t.evaluate(() => ({ a: TO.stock('p396'), b: TO.stock('p399') }));
ok(despues.a === antes.a - 2 && despues.b === antes.b - 1, `el stock baja con la venta (${antes.a}→${despues.a}, ${antes.b}→${despues.b})`);
ok(ped.cupon && ped.cupon.codigo === ped.cup, 'el pedido guarda el cupón usado');
const sub = await t.evaluate(() => TO.prodCfg('p396').precio * 2 + TO.prodCfg('p399').precio);
ok(Math.abs(ped.total - (sub - ped.cupon.descuento + ped.gastos)) < 0.011, `total = productos − cupón + envío (${ped.total})`);

const g = await b.newPage(); await g.setViewport({ width: 1500, height: 950 }); g.on('pageerror', (x) => errores.push('portal: ' + x.message));
await g.goto(`${base}/propuestas/aj7-gestion/`, { waitUntil: 'networkidle2' }); await e(700);
const txt = (sel) => g.$eval(sel, (x) => x.innerText).catch(() => '');
// Hoy: «Lo de hoy»
const hoy = await txt('.lg-hoy');
ok(hoy.includes(ped.id) && /Venta/.test(hoy), '«Lo de hoy» enseña el pedido nuevo y sus ventas de stock');
// Pedidos: resumen de la compra
await g.evaluate(() => document.querySelector('#pest [data-p="pedidos"]').click()); await e(400);
await g.evaluate((id) => { const i = document.getElementById('qPed'); i.value = id; i.dispatchEvent(new Event('input', { bubbles: true })); }, ped.id); await e(400);
ok((await g.$$('#cont .ped')).length === 1, 'el buscador de pedidos encuentra el pedido por su número');
await g.evaluate(() => { document.querySelector('#cont .ped details.ped-res').open = true; }); await e(150);
const res = await txt('#cont .ped .ped-res');
ok(res.includes(ped.cup), 'el resumen muestra el código de cupón');
ok(/Fresa/.test(res) && /Premium Whey/.test(res), 'el resumen detalla productos y sabor');
ok(/600 123 456/.test(res) && /C\/ Prueba 1/.test(res), 'el resumen trae teléfono y dirección del cliente');
ok(/IVA incluido/.test(res) && /Total/.test(res), 'el resumen desglosa total e IVA');
ok(/Venta/.test(res), 'el historial del pedido incluye las salidas de stock');
// cambio de estado y anulación
await g.evaluate((id) => document.querySelector(`[data-a="estado"][data-id="${id}"]:not([data-e="anulado"])`).click(), ped.id); await e(400);
ok(await g.evaluate((id) => TO.E().pedidos.find((p) => p.id === id).estado === 'preparado', ped.id), 'marcar preparado cambia el estado');
await g.evaluate((id) => document.querySelector(`[data-a="estado"][data-id="${id}"][data-e="anulado"]`).click(), ped.id); await e(300);
ok(!!(await g.$('#pideDlg[open]')), 'anular un pedido pide confirmación');
await g.evaluate(() => document.querySelector('#pideDlg [type=submit]').click()); await e(400);
const tras = await g.evaluate(() => ({ a: TO.stock('p396'), b: TO.stock('p399') }));
ok(tras.a === antes.a && tras.b === antes.b, 'anular devuelve las unidades al stock');
// Logs
await g.evaluate(() => document.querySelector('#pest [data-p="mov"]').click()); await e(400);
const logs = await txt('#cont');
ok(new RegExp(`${ped.id}: preparado`).test(logs) && new RegExp(`${ped.id}: anulado`).test(logs), 'Logs: aparecen los cambios de estado');
ok(new RegExp(`Anulado ${ped.id}`).test(logs), 'Logs: aparece la devolución de stock');
ok(/Cupón .* usado/.test(logs), 'Logs: aparece el cupón usado');
await g.evaluate(() => document.querySelector('[data-flog="stock"]').click()); await e(300);
const soloStock = await g.$$eval('#cont .lg .lg-t', (l) => [...new Set(l.map((x) => x.textContent))]);
ok(soloStock.length === 1 && soloStock[0] === 'Stock', 'Logs: el filtro de stock deja solo movimientos de stock');
await g.evaluate(() => { const i = document.getElementById('qLog'); i.value = 'glaciar inexistente'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await e(300);
ok(/No hay registros/.test(await txt('#cont')), 'Logs: el buscador filtra (y dice cuando no hay nada)');
await g.evaluate(() => { const i = document.getElementById('qLog'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-flog="todo"]').click(); }); await e(300);
await g.evaluate((id) => document.querySelector(`[data-verped="${id}"]`).click(), ped.id); await e(400);
ok(await g.evaluate(() => location.hash.includes('pedidos') && !!document.querySelector('#cont .ped details.ped-res[open]')), '«ver AJ-…» en Logs abre el pedido con su resumen');
ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
console.log(`${bien + mal} comprobaciones · ${mal} mal`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
