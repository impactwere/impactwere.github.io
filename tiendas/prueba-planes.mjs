// Planes personalizados: en AJ7 se preguntan por WhatsApp (no van al carrito). Con la compra por la web (otras tiendas, o si AJ7 la
// vuelve a activar) se compran sin envío y llegan a «Planes» del portal: eso se prueba quitando `serviciosWhatsapp` en esta página.
//   CHROME=<ruta> node tiendas/prueba-planes.mjs <carpeta para capturas>
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms)); const O = process.argv[2];
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
{ // AJ7 tal cual: el plan abre WhatsApp con el mensaje y no toca el carrito
  const q = await b.newPage(); await q.setViewport({ width: 1366, height: 860 }); await q.goto('http://localhost:8766/propuestas/aj7/#p=p38', { waitUntil: 'networkidle0' }); await e(1200);
  const href = await q.evaluate(() => document.querySelector('#modal [data-serv-wa]')?.href || '');
  ok(/^https:\/\/wa\.me\/34\d{9}\?text=/.test(href) && /Rutina Entrenamiento Hombre/.test(decodeURIComponent(href)), 'AJ7: el plan tiene «Preguntar por WhatsApp» con el plan en el mensaje');
  await q.evaluate(() => { const x = document.createElement('button'); x.dataset.add = 'p38'; x.hidden = true; document.body.append(x); x.click(); x.remove(); }); await e(400);
  ok(!(await q.evaluate(() => JSON.parse(localStorage.getItem('carro-aj7') || '[]').length)), 'AJ7: un plan no entra en el carrito'); await q.close(); }
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 860 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.evaluateOnNewDocument(() => { let T; Object.defineProperty(window, 'TIENDA', { configurable: true, get: () => T, set: (v) => { if (v) delete v.serviciosWhatsapp; T = v; } }); }); /* compra por la web, como en las demás tiendas */
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(400);
const n0 = await p.evaluate(() => window.TO.E().pedidos.length);
await p.evaluate(() => { const x = document.createElement('button'); x.dataset.add = 'p38'; x.hidden = true; document.body.append(x); x.click(); x.remove(); }); await e(300);
await p.evaluate(() => document.querySelector('[data-comprar]').click()); await e(400);
ok(await p.evaluate(() => !document.querySelector('#fDatos [name=dir]') && /plan personalizado/i.test(document.querySelector('#fDatos').innerText) && document.querySelectorAll('.pasos li').length === 2), 'comprar solo un plan: sin dirección ni paso de envío');
await p.evaluate(() => { const f = document.getElementById('fDatos'); f.nombre.value = 'Sergio Plan'; f.email.value = 'sergio@correo.es'; f.tel.value = '611 222 333'; f.requestSubmit(); }); await e(400);
ok(await p.evaluate(() => !!document.getElementById('fPago') && !document.querySelector('#fPago [value=reembolso]')), 'pasa directo al pago, sin contra reembolso');
await p.evaluate(() => { const f = document.getElementById('fPago'); f.querySelector('[value=bizum]')?.click(); f.legal.checked = true; f.requestSubmit(); }); await e(500);
await p.evaluate(() => document.querySelector('[data-pagar]')?.click()); await e(2500);
ok(await p.evaluate(() => /te escribe al 611 222 333/.test(document.getElementById('modal').innerText)), 'la confirmación dice que el equipo le escribirá');
const est = await p.evaluate(() => { const S = window.TO.E(); const ped = S.pedidos[0]; return { n: S.pedidos.length, servicio: ped.servicio, estado: ped.estado, gastos: ped.gastos, planes: (S.planes || []).length, plan: S.planes?.[0] }; });
ok(est.n === n0 + 1 && est.servicio && est.estado === 'entregado' && est.gastos === 0, `el pedido no entra en preparar/enviar (${est.estado}, envío ${est.gastos})`);
ok(est.planes === 1 && est.plan.estado === 'nuevo' && est.plan.cliente.tel === '611 222 333', 'el plan llega a «Planes» como «Por escribirle»');
const q = await b.newPage(); await q.setViewport({ width: 1366, height: 860 }); q.on('pageerror', (x) => errs.push('portal ' + x.message));
await q.goto('http://localhost:8766/propuestas/aj7-gestion/#p=planes', { waitUntil: 'networkidle0' }); await e(700);
ok(await q.evaluate(() => /Sergio Plan/.test(document.getElementById('cont').innerText) && /Planes/.test(document.getElementById('pest').innerText)), 'el portal tiene la pestaña «Planes» con el cliente');
const wa = await q.evaluate(() => decodeURIComponent(document.querySelector('.plan a.wa')?.href || ''));
ok(/wa\.me\/34611222333\?text=Hola Sergio/.test(wa), 'botón de WhatsApp con el primer mensaje escrito');
await q.screenshot({ path: O + '/pl1.jpg', type: 'jpeg', quality: 80 });
await q.evaluate(() => document.querySelector('[data-plan-e="contacto"]').click()); await e(300);
await q.evaluate(() => { const t = document.querySelector('[data-nota-plan]'); t.value = 'Ganar músculo, 4 días'; t.dispatchEvent(new Event('change', { bubbles: true })); }); await e(300);
ok(await q.evaluate(() => { const pl = window.TO.E().planes[0]; return pl.estado === 'contacto' && pl.notas === 'Ganar músculo, 4 días'; }), 'se marca «hablando» y se guardan los apuntes');
ok(!errs.length, 'sin errores ' + errs.join(' | ')); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
