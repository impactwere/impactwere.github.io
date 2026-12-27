// Bolsa y stock: si el stock baja con el producto en la bolsa se ajusta y avisa; si se agota mientras paga no hay pedido; cantidades raras fuera.
//   CHROME=<ruta> node tiendas/prueba-stock-bolsa.mjs
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const p = await b.newPage(); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(400);
const btn = (ds) => p.evaluate((ds) => { const x = document.createElement('button'); Object.assign(x.dataset, ds); x.hidden = true; document.body.append(x); x.click(); x.remove(); if (ds.add) document.querySelector('.ficha [data-desde-ficha]')?.click(); }, ds);
const n0 = await p.evaluate(() => window.TO.E().pedidos.length);
await btn({ add: 'p182' }); await btn({ add: 'p182' }); await e(200);
await p.evaluate(() => window.TO.ponerStock('p182', 1)); await e(300);
await btn({ comprar: '' }); await e(400);
ok(await p.evaluate(() => JSON.parse(localStorage.getItem('carro-aj7')).find((l) => l.id === 'p182')?.cant === 1 && /solo queda(n)? 1/i.test(document.getElementById('toast').textContent + document.getElementById('carroAviso').textContent)), 'si baja el stock con el producto en la bolsa, se ajusta y avisa al tramitar');
// el stock se agota mientras paga
await btn({ comprar: '' }); await e(300);
await p.evaluate(() => { const f = document.getElementById('fDatos'); Object.assign(f.elements, {}); f.nombre.value = 'Ana Pruebas'; f.email.value = 'ana@correo.es'; f.tel.value = '600111222'; f.dir.value = 'Calle 1'; f.cp.value = '19005'; f.ciudad.value = 'Guadalajara'; f.requestSubmit(); }); await e(300);
await p.evaluate(() => document.getElementById('fEnvio').requestSubmit()); await e(300);
await p.evaluate(() => { window.TO.ponerStock('p182', 0); const f = document.getElementById('fPago'); f.querySelector('[value=tarjeta]').click(); f.legal.checked = true; f.requestSubmit(); }); await e(600);
await p.evaluate(() => document.querySelector('[data-pagar]')?.click()); await e(3000);
ok(await p.evaluate((n0) => window.TO.E().pedidos.length === n0 && window.TO.stock('p182') === 0, n0), 'si se agota mientras paga, no se crea el pedido');
ok(await p.evaluate((n0) => window.TO.crearPedido({ origen: 'web', cliente: { nombre: 'X' }, lineas: [{ id: 'p396', cant: 0, precio: 56.9 }, { id: 'p12', cant: -2, precio: 1 }], envio: 'mrw', pago: 'tarjeta' }) === null && window.TO.E().pedidos.length === n0, n0), 'cantidades 0 o negativas: no hay pedido');
// barra de envío gratis con cupón
await p.evaluate(() => { localStorage.setItem('carro-aj7', JSON.stringify([{ id: 'p396', cant: 1, var: window.TO.prodCfg('p396').variantes.opciones[0] }])); }); await p.reload({ waitUntil: 'networkidle0' }); await e(300);
ok(await p.evaluate(() => { document.getElementById('carroBtn').click(); return /envío gratis/i.test(document.querySelector('.envio-barra').textContent); }), 'barra de envío correcta sin cupón');
ok(!errs.length, 'sin errores ' + errs.join(' | ')); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
