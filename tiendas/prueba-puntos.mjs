// Programa de puntos: una compra suma puntos, en la bolsa se canjea un premio (descuento o producto), el pedido lo lleva,
// el saldo baja y «Mis puntos» lo cuenta. Sin cuenta, la bolsa solo dice cuántos puntos ganaría.
//   CHROME=<ruta> node tiendas/prueba-puntos.mjs http://localhost:8766
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const base = process.argv[2] || 'http://localhost:8766'; const e = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
const errs = []; p.on('pageerror', (x) => errs.push(x.message));
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
await p.goto(`${base}/propuestas/aj7/`, { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' });
const anade = (id) => p.evaluate((id) => { const t = document.createElement('button'); t.dataset.add = id; t.hidden = true; document.body.append(t); t.click(); t.remove(); document.querySelector('.ficha [data-add]')?.click(); }, id);
const abreCarro = () => p.evaluate(() => document.getElementById('carroBtn')?.click() || document.querySelector('[data-abre-carro]')?.click());
// sin cuenta: solo informa
await anade('p396'); await e(500);
let txt = await p.$eval('#carroCuerpo', (x) => x.innerText);
ok(/Con cuenta, este pedido te da \d+ puntos/.test(txt), 'sin cuenta, la bolsa dice cuántos puntos daría');
// cuenta nueva y primera compra (suma puntos)
const correo = `puntos${Date.now() % 100000}@correo.es`;
await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(400); await p.evaluate(() => document.querySelector('[data-cu-modo="crear"]').click()); await e(300);
await p.evaluate((c) => { const f = document.getElementById('fCuenta'); f.nombre.value = 'Pedro Puntos'; f.email.value = c; f.clave.value = 'Puntos2026'; f.legal.checked = true; f.requestSubmit(); }, correo); await e(900);
await p.evaluate(() => document.querySelector('[data-cierra-modal]')?.click()); await e(200);
const compra = async (pago = 'tarjeta') => { await p.evaluate(() => document.querySelector('[data-comprar]').click()); await e(400);
  await p.evaluate(() => { const f = document.getElementById('fDatos'); f.tel.value = '612 345 678'; f.dir.value = 'Calle Mayor 12'; f.cp.value = '19001'; f.ciudad.value = 'Guadalajara'; f.requestSubmit(); }); await e(300);
  await p.evaluate(() => document.querySelector('#fEnvio')?.requestSubmit()); await e(300);
  const res = await p.$eval('.resumen', (x) => x.innerText).catch(() => '');
  await p.evaluate((pago) => { const f = document.getElementById('fPago'); f.querySelector(`[value=${pago}]`).click(); f.legal.checked = true; f.requestSubmit(); }, pago); await e(900); if (pago === 'tarjeta') { await p.evaluate(() => document.querySelector('[data-pagar]')?.click()); await e(1700); }
  const ped = await p.evaluate(() => window.TO.E().pedidos[0]); await p.evaluate(() => document.querySelector('[data-cierra-modal]')?.click()); await e(200); return { res, ped }; };
await anade('p396'); await anade('p396'); await anade('p396'); await anade('p396'); await e(300); // 5 × 56,90 = 284,50 €
const c1 = await compra('reembolso');
{ const x = await p.evaluate((c) => window.TO.puntosDe(c), correo); const da = Math.floor(c1.ped.total - c1.ped.gastos); ok(x.saldo === 0 && x.pendientes === da, `contra reembolso, sin pagar todavía: 0 puntos para gastar y ${x.pendientes} en camino`);
  await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); await p.evaluate(() => document.querySelector('[data-cu-tab="puntos"]')?.click()); await e(400); const t = await p.evaluate(() => document.querySelector('.pts-esp')?.innerText || ''); ok(t.includes(`+${da} puntos en camino`) && /cuando pagues ese pedido/.test(t), 'y «Mis puntos» lo explica', t); await p.evaluate(() => document.querySelector('[data-cierra-modal]')?.click()); await e(200);
  await p.evaluate((id) => window.TO.estadoPedido(id, 'entregado'), c1.ped.id); await e(300); } // el repartidor lo cobra al entregarlo
const pt1 = await p.evaluate((c) => window.TO.puntosDe(c), correo);
ok(pt1.saldo === Math.floor(c1.ped.total - c1.ped.gastos), `la compra suma 1 punto por euro (${pt1.saldo} puntos por ${c1.ped.total} €)`);
// canje de un descuento en la siguiente compra
await anade('p397'); await e(400); await abreCarro(); await e(300);
txt = await p.$eval('#carroCuerpo', (x) => x.innerText);
ok(new RegExp(`Tienes ${pt1.saldo} puntos`).test(txt), 'la bolsa enseña el saldo de puntos');
ok(await p.evaluate(() => !document.querySelector('[data-canje="d5"]').disabled && document.querySelector('[data-canje="d10"]').disabled), 'se puede canjear lo que llega con los puntos (5 €) y no lo que no (10 €)');
await p.evaluate(() => document.querySelector('[data-canje="d5"]').click()); await e(400);
const pie = await p.$eval('#carroPie', (x) => x.innerText);
ok(/5 € de descuento[\s\S]*−5,00/.test(pie), 'el canje se ve en la bolsa (−5 €)');
const c2 = await compra();
ok(/Puntos: 5 € de descuento[\s\S]*−5,00/.test(c2.res), 'el resumen del pago descuenta los puntos');
ok(c2.ped.canje?.id === 'd5' && c2.ped.canje.puntos === 250 && c2.ped.canje.valor === 5, `el pedido lleva el canje (${JSON.stringify(c2.ped.canje)})`);
ok(Math.abs(c2.ped.total - (64.9 - 5)) < 0.01, `el total baja 5 € (${c2.ped.total})`);
const pt2 = await p.evaluate((c) => window.TO.puntosDe(c), correo);
ok(pt2.saldo === pt1.saldo - 250 + Math.floor(c2.ped.total - c2.ped.gastos) || pt2.saldo === pt1.saldo - 250 + Math.floor(c2.ped.total), `el saldo resta el canje y suma la compra (${pt1.saldo} → ${pt2.saldo})`);
// premio en producto
await anade('p396'); await e(300); await compra(); // otra compra para llegar a los 100 puntos del shaker
await anade('p396'); await e(300); await abreCarro(); await e(300);
await p.evaluate(() => document.querySelector('[data-canje="shaker"]')?.click()); await e(300);
const c3 = await compra();
ok(c3.ped.lineas.some((l) => l.canje && l.id === 'p236' && l.precio === 0), 'un premio en producto entra en el pedido a 0 €');
// Mis puntos
await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); await p.evaluate(() => document.querySelector('[data-cu-tab="puntos"]')?.click()); await e(400);
txt = await p.evaluate(() => document.querySelector('.pts-cu')?.innerText || '');
ok(/puntos/.test(txt) && /Canje: 5 € de descuento/.test(txt) && /Canje: Shaker AJ7/.test(txt), '«Mis puntos» enseña el saldo, los premios y los movimientos');
// no se puede canjear sin puntos
const sinPuntos = await p.evaluate(() => window.TO.crearPedido({ origen: 'web', cliente: { nombre: 'X', email: 'nadie@correo.es' }, lineas: [{ id: 'p396', cant: 1, precio: 56.9 }], envio: 'tienda', pago: 'tienda', canje: 'd10' }));
ok(sinPuntos === null, 'sin puntos, el canje no deja crear el pedido');
// el asistente cuenta los premios que haya puestos en el portal, y si el programa está apagado lo dice
{ const pregunta = (t) => p.evaluate(async (t) => { await window.TO.recibir({ texto: t }, undefined, 'web-pruebapuntoschat'); return window.TO.chatDe('web-pruebapuntoschat').filter((m) => m.dir === 'out').at(-1)?.txt || ''; }, t);
  await p.evaluate(() => { const E = window.TO.E(); E.fidelidad = { activo: true, porEuro: 2, catalogo: [{ id: 'z1', nombre: 'Toalla AJ7', puntos: 300, tipo: 'descuento', valor: 6 }] }; window.TO.cambio(); });
  const r1 = await pregunta('como van los puntos?'); ok(/Toalla AJ7\* \(300 puntos\)/.test(r1) && /2 puntos por euro/.test(r1) && !/Barrita/.test(r1), 'el asistente cuenta los premios y los puntos por euro del portal');
  await p.evaluate(() => { window.TO.E().fidelidad.activo = false; window.TO.cambio(); });
  ok(/no (tenemos|hay) un programa de puntos activo/.test(await pregunta('teneis puntos?')), 'con el programa apagado, el asistente lo dice'); }
ok(errs.length === 0, `sin errores ${errs.join(' | ').slice(0, 200)}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ console.log(`${n} comprobaciones · ${mal} mal`); process.exit(mal ? 1 : 0);
