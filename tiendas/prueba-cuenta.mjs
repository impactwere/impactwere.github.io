// Cuenta de cliente (correo) y regalo en pedidos desde 50 €: alta, validaciones, carrito, compra, stock y portal.
// Uso: CHROME=<ruta> node tiendas/prueba-cuenta.mjs http://localhost:8766
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto(`${process.argv[2] || 'http://localhost:8766'}/propuestas/aj7/`, { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(500);
let bien = 0, mal = 0; const ok = (c, t) => { if (c) { bien++; console.log('✓', t); } else { mal++; console.log('✗', t); } };
await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); 
await p.evaluate(() => document.querySelector('[data-cu-modo="crear"]').click()); await e(300);
await p.evaluate(() => { const f = document.getElementById('fCuenta'); f.nombre.value = 'Lucía Martín'; f.email.value = 'Lucia@Correo.es'; f.clave.value = 'corta'; f.legal.checked = true; f.requestSubmit(); }); await e(400);
const err1 = await p.$eval('#eCuenta', (x) => x.textContent);
await p.evaluate(() => { const f = document.getElementById('fCuenta'); f.clave.value = 'Gimnasio2026'; f.marketing.checked = true; f.requestSubmit(); }); await e(600);
const btn = await p.$eval('#cuentaBtn', (x) => x.textContent.trim());
// carrito por debajo y por encima de 50
await p.evaluate(() => { const t = document.createElement('button'); t.dataset.add = 'p399'; t.hidden = true; document.body.append(t); t.click(); t.remove(); document.querySelector('.ficha [data-add]')?.click(); }); await e(500);
const bajo = await p.$eval('#carroCuerpo', (x) => x.querySelector('.regalo-b')?.innerText || '');
await p.evaluate(() => { const t = document.createElement('button'); t.dataset.add = 'p396'; t.hidden = true; document.body.append(t); t.click(); t.remove(); document.querySelector('.ficha [data-add]')?.click(); }); await e(500);

await p.evaluate(() => document.querySelector('[data-regalo="p236"]')?.click()); await e(300);
const stockAntes = await p.evaluate(() => window.TO.stock('p236'));
await p.evaluate(() => document.querySelector('[data-comprar]').click()); await e(400);
const prefill = await p.evaluate(() => document.querySelector('#fDatos [name=email]').value);
await p.evaluate(() => { const f = document.getElementById('fDatos'); f.tel.value = '612 345 678'; f.dir.value = 'Calle Mayor 12'; f.cp.value = '19001'; f.ciudad.value = 'Guadalajara'; f.requestSubmit(); }); await e(300);
await p.evaluate(() => document.querySelector('#fEnvio').requestSubmit()); await e(300);
const resumen = await p.$eval('.resumen', (x) => x.innerText);
await p.evaluate(() => { const f = document.getElementById('fPago'); f.querySelector('[value=reembolso]').click(); f.legal.checked = true; f.requestSubmit(); }); await e(800);
const ped = await p.evaluate(() => { const x = window.TO.E().pedidos[0]; return { id: x.id, email: x.cliente.email, lineas: x.lineas, total: x.total }; });
const stockDesp = await p.evaluate(() => window.TO.stock('p236'));
await p.evaluate(() => document.querySelector('[data-cierra-modal]')?.click()); await e(200);
await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); 
const cli = await p.evaluate(() => window.TO.E().clientes);
// salir y volver a entrar con contraseña mala y buena
await p.evaluate(() => document.querySelector('[data-cu-tab="datos"]').click()); await e(300);
await p.evaluate(() => document.querySelector('[data-cu-sale]').click()); await e(300);
await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(300);
await p.evaluate(() => { const f = document.getElementById('fCuenta'); f.email.value = 'lucia@correo.es'; f.clave.value = 'Mala123456'; f.requestSubmit(); }); await e(400);
const malTxt = await p.$eval('#eCuenta', (x) => x.textContent);
await p.evaluate(() => { const f = document.getElementById('fCuenta'); f.clave.value = 'Gimnasio2026'; f.requestSubmit(); }); await e(500);
const vuelve = await p.$eval('#cuentaBtn', (x) => x.textContent.trim());
const csv = await (async () => { const g = await b.newPage(); await g.goto(`${process.argv[2] || 'http://localhost:8766'}/propuestas/aj7-gestion/panel.html#p=usuarios`, { waitUntil: 'networkidle0' }); await e(500); const t = await g.$eval('#cont', (x) => x.innerText); await g.evaluate(() => document.querySelector('#pest [data-p="pedidos"]').click()); await e(300); await g.evaluate(() => document.querySelectorAll('#cont details.ped-res').forEach((d) => { d.open = true; })); const pd = await g.$eval('#cont', (x) => x.innerText); await g.close(); return { t, pd }; })();
ok(/10 caracteres/.test(err1), 'crear cuenta: rechaza una contraseña débil');
ok(btn === 'Lucía', 'crear cuenta: entra y la cabecera saluda por el nombre');
ok(/Te faltan 15,10/.test(bajo), 'carrito por debajo de 50 €: dice cuánto falta para el regalo');
ok(prefill === 'lucia@correo.es', 'la compra se rellena con los datos de la cuenta (correo en minúsculas)');
ok(/Regalo: Shaker/.test(resumen) && /Gratis/.test(resumen), 'el resumen del pago incluye el regalo gratis');
ok(ped.lineas.some((l) => l.regalo && l.id === 'p236' && l.precio === 0) && Math.abs(ped.total - 91.8) < 0.01, 'el pedido lleva el regalo a 0 € y no cambia el total');
ok(stockDesp === stockAntes - 1, 'el regalo descuenta su stock');
ok(cli.length === 1 && cli[0].marketing && cli[0].datos?.dir && /^[0-9a-f]{64}$/.test(cli[0].clave), 'la cuenta guarda consentimiento, datos de envío y la contraseña cifrada (no en claro)');
ok(/incorrectos/.test(malTxt) && vuelve === 'Lucía', 'entrar: falla con la contraseña mala y entra con la buena');
ok(/Usuarios registrados/.test(csv.t) && /1\s*Aceptan ofertas por correo/.test(csv.t), 'portal: pestaña Usuarios con quien se registra y cuántos aceptan ofertas');
ok(/Regalo/.test(csv.pd) && /Cliente con cuenta/.test(csv.pd) && /Calle Mayor 12/.test(csv.pd), 'portal: el pedido enseña el regalo, que es cliente con cuenta y su dirección');
ok(!errs.length, `sin errores de JavaScript ${errs.join(' | ')}`);
console.log(`${bien + mal} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
