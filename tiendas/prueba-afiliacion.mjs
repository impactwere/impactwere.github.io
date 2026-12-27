// Cuenta de cliente de principio a fin («afiliación»): regalo según el importe, puntos que suman y se canjean bien (el envío no cuenta,
// un pedido anulado los quita, el canje no se resta dos veces), estados del pedido, favoritos, avisos, estados vacíos y que otra cuenta no ve nada de esta.
//   CHROME=<ruta> node tiendas/prueba-afiliacion.mjs [http://localhost:8766]
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const U = (process.argv[2] || 'http://localhost:8766').replace(/\/$/, ''); const e = (ms) => new Promise((r) => setTimeout(r, ms));
let bien = 0, mal = 0; const ok = (c, t) => { if (c) { bien++; console.log('✓', t); } else { mal++; console.log('✗', t); } };
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto(`${U}/propuestas/aj7/`, { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(600);

const boton = (k, v) => p.evaluate((k, v) => { const t = document.createElement('button'); t.dataset[k] = v; t.hidden = true; document.body.append(t); t.click(); t.remove(); }, k, v);
const anade = async (id) => { await boton('add', id); await e(150); await p.evaluate(() => document.querySelector('.ficha [data-add]')?.click()); await e(300); }; // si lleva sabor, se abre su ficha: se queda con el que viene marcado
const carro = () => p.$eval('#carroCuerpo', (x) => x.innerText);
const cierra = async () => { await p.evaluate(() => { document.querySelector('[data-cierra-modal]')?.click(); document.getElementById('carro')?.classList.remove('abierto'); document.getElementById('velo')?.classList.remove('ver'); }); await e(300); };
const saldo = (mail) => p.evaluate((m) => window.TO.puntosDe(m).saldo, mail);
const pedidosDe = (mail) => p.evaluate((m) => window.TO.E().pedidos.filter((x) => x.cliente?.email === m).map((x) => ({ id: x.id, estado: x.estado, total: x.total, gastos: x.gastos, envio: x.envio, canje: x.canje || null, lineas: x.lineas })), mail);
async function compra({ envio = '', pago = 'tarjeta' } = {}) {   // por la interfaz, como un cliente. Con tarjeta queda pagado: los puntos se dan al pagar
  await p.evaluate(() => document.querySelector('[data-comprar]').click()); await e(500);
  await p.evaluate(() => { const f = document.getElementById('fDatos'); if (!f.tel.value) f.tel.value = '612 345 678'; if (!f.dir.value) f.dir.value = 'Calle Mayor 12'; if (!f.cp.value) f.cp.value = '19001'; if (!f.ciudad.value) f.ciudad.value = 'Guadalajara'; f.requestSubmit(); }); await e(450);
  await p.evaluate((en) => { const f = document.getElementById('fEnvio'); if (en) f.querySelector(`[value="${en}"]`)?.click(); f.requestSubmit(); }, envio); await e(450);
  await p.evaluate((pg) => { const f = document.getElementById('fPago'); f.querySelector(`[value="${pg}"]`).click(); f.legal.checked = true; f.requestSubmit(); }, pago); await e(900); if (pago === 'tarjeta') { await p.evaluate(() => document.querySelector('[data-pagar]')?.click()); await e(1700); }
  const ganados = await p.evaluate(() => document.querySelector('.gracias .pts-ganados b')?.textContent.replace(/\D/g, '') || '');
  const ped = await p.evaluate(() => { const x = window.TO.E().pedidos[0]; return { id: x.id, total: x.total, gastos: x.gastos, estado: x.estado, lineas: x.lineas, canje: x.canje || null, envio: x.envio }; });
  await e(1500); const ganadosFin = await p.evaluate(() => document.querySelector('.gracias .pts-ganados b')?.textContent.replace(/\D/g, '') || '');
  await cierra(); return { ...ped, aviso: ganadosFin || ganados };
}
async function crea(nombre, mail) { await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); await p.evaluate(() => document.querySelector('[data-cu-modo="crear"]').click()); await e(300);
  await p.evaluate((n, m) => { const f = document.getElementById('fCuenta'); f.nombre.value = n; f.email.value = m; f.clave.value = 'Gimnasio2026'; f.legal.checked = true; f.requestSubmit(); }, nombre, mail); await e(900); await cierra(); }
async function entra(mail, clave = 'Gimnasio2026') { await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); await p.evaluate((m, k) => { const f = document.getElementById('fCuenta'); f.email.value = m; f.clave.value = k; f.requestSubmit(); }, mail, clave); await e(900); await cierra(); }
async function sale() { await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(500); await p.evaluate(() => document.querySelector('[data-cu-sale]')?.click()); await e(600); await cierra(); }
async function pestana(t) { if (!(await p.$('[data-cu-tab]'))) { await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(600); } await p.evaluate((x) => document.querySelector(`[data-cu-tab="${x}"]`)?.click(), t); await e(1700); return p.$eval('#modal .modal-c', (x) => x.innerText); }
const A = 'afi.a@correo.es', B = 'afi.b@correo.es';

// ------------------------------------------------------------ sin cuenta
await anade('p399'); await anade('p387');                                   // 34,90 + 25,00 = 59,90 €
let t = await carro();
ok(/regalo/i.test(t) && !(await p.$('#carro [data-regalo]')), 'sin cuenta: avisa de que hay un regalo, pero no deja elegirlo');
ok(/59 puntos/.test(t), 'sin cuenta: dice los puntos que daría el pedido (59, sin céntimos)');
await cierra();

// ------------------------------------------------------------ cuenta A: regalo según el importe
await crea('Ana Afiliada', A);
ok((await p.$eval('#cuentaBtn', (x) => x.textContent.trim())) === 'Ana', 'cuenta creada: la cabecera saluda por el nombre');
await p.evaluate(() => document.getElementById('carroBtn').click()); await e(500);
const nReg = await p.$$eval('#carro [data-regalo]', (l) => l.length);
const nStock = await p.evaluate(() => window.TO.C.cuentas.regalos.filter((id) => window.TO.stock(id) > 0).length);
ok(nReg > 0 && nReg === nStock, `con cuenta y 59,90 €: deja elegir entre los ${nStock} regalos que tienen stock`);
ok((await p.$eval('#carro .pts-mas', (x) => x.textContent.trim())) === '+59', 'la bolsa enseña «+59» puntos');
await p.evaluate(() => document.querySelector('#carro [data-regalo="p236"]').click()); await e(400);
// baja de 50 €: el regalo se va
await p.evaluate(() => { const q = [...document.querySelectorAll('#carro .lineas button')].filter((x) => /quitar/i.test(x.textContent)); q[q.length - 1].click(); }); await e(500);
t = await carro(); ok(!(await p.$('#carro [data-regalo]')) && /34,90/.test(t), 'al bajar de 50 € (34,90 €) ya no se puede elegir regalo');
await anade('p387'); await p.evaluate(() => document.querySelector('#carro [data-regalo="p236"]')?.click()); await e(400);
const stockReg = await p.evaluate(() => window.TO.stock('p236'));
const p1 = await compra();
ok(p1.total === 59.9 && p1.gastos === 0 && p1.lineas.some((l) => l.id === 'p236' && l.precio === 0), 'pedido 1: 59,90 €, envío gratis y el shaker de regalo a 0 €');
ok((await p.evaluate(() => window.TO.stock('p236'))) === stockReg - 1, 'el regalo descuenta su stock');
ok((await saldo(A)) === 59 && p1.aviso === '59', `pedido 1: suma 59 puntos y la confirmación lo dice (+${p1.aviso})`);

// ------------------------------------------------------------ el envío no da puntos
await anade('p457'); const p2 = await compra();                              // 14,70 € + envío
ok(p2.gastos > 0 && p2.total === Math.round((14.7 + p2.gastos) * 100) / 100, `pedido 2: por debajo del envío gratis paga ${p2.gastos} € de envío`);
ok((await saldo(A)) === 59 + 14 && p2.aviso === '14', 'pedido 2: suma 14 puntos (el envío no cuenta) y la confirmación dice +14');
ok(!p2.lineas.some((l) => l.precio === 0), 'pedido 2: sin regalo (no llega a 50 €)');

// ------------------------------------------------------------ Mis puntos
t = await pestana('puntos');
ok(/\b73\b/.test(t) && /Próximo premio/i.test(t) && /te faltan 27/.test(t), '«Mis puntos»: saldo 73, próximo premio y «te faltan 27»');
ok((await p.$eval('.pts-barra i', (x) => parseFloat(x.style.width))) === 73, 'la barra hacia el próximo premio marca el 73 %');
ok((await p.$$eval('.pts-prem li.si', (l) => l.length)) === 0, 'con 73 puntos no hay ningún premio disponible');
await cierra();

// ------------------------------------------------------------ canje de un producto y de un descuento
await anade('p13'); const p3 = await compra();                               // 135 €
ok((await saldo(A)) === 73 + 135, 'pedido 3 (135 €): saldo 208');
await anade('p399'); await p.evaluate(() => document.getElementById('carroBtn').click()); await e(400);
ok(await p.$eval('#carro [data-canje="d10"]', (x) => x.disabled), 'con 208 puntos, el premio de 450 está desactivado');
await p.evaluate(() => document.querySelector('#carro [data-canje="d3"]').click()); await e(400);
ok((await p.$eval('#carro .pts-mas', (x) => x.textContent.trim())) === '+31', 'con el descuento de 3 € canjeado, la bolsa dice «+31» (34,90 − 3)');
const p4 = await compra();
ok(p4.total === 31.9 && p4.canje?.id === 'd3', 'pedido 4: 31,90 € con el canje de 3 €');
ok((await saldo(A)) === 208 + 31 - 150, 'pedido 4: saldo 208 + 31 − 150 = 89');
ok(p4.aviso === '31', `pedido 4: la confirmación dice +31, lo mismo que suma de verdad (dice +${p4.aviso})`);
await anade('p399'); await p.evaluate(() => document.getElementById('carroBtn').click()); await e(400);
ok(await p.$$eval('#carro [data-canje]', (l) => l.every((x) => x.disabled)), 'con 89 puntos no se puede canjear nada');
await cierra();
// premio en producto: hace falta saldo; un pedido grande y canje de la barrita
await anade('p13'); const p5 = await compra();                               // 34,90 + 135 = 169,90 → +169 → 258
ok((await saldo(A)) === 89 + 169, 'pedido 5 (169,90 €): saldo 258');
await anade('p457'); await p.evaluate(() => document.getElementById('carroBtn').click()); await e(400);
await p.evaluate(() => document.querySelector('#carro [data-canje="barrita"]').click()); await e(400);
const p6 = await compra();
ok(p6.lineas.some((l) => l.id === 'p461' && l.precio === 0 && l.canje) && p6.canje?.puntos === 100, 'pedido 6: la barrita canjeada entra a 0 €');
ok((await saldo(A)) === 258 + 14 - 100, 'pedido 6: saldo 258 + 14 − 100 = 172');

// ------------------------------------------------------------ anular quita los puntos; estados en «Mis pedidos»
await p.evaluate((id) => window.TO.estadoPedido(id, 'anulado'), p2.id); await e(300);
ok((await saldo(A)) === 172 - 14, 'al anular el pedido 2 se van sus 14 puntos (saldo 158)');
const barra = (id) => p.evaluate((id) => { const li = [...document.querySelectorAll('.cu-peds2 > li')].find((x) => x.textContent.includes(id)); return li && { txt: li.querySelector('.cu-e').textContent, anul: !!li.querySelector('.cu-anul'), estados: /Preparad|En camino|Listo para|Entregado|Confirmado|Pagado|Pendiente/i.test(li.innerText) || !!li.querySelector('.cu-prog') }; }, id);
await pestana('pedidos');
ok((await p.$$eval('.cu-peds2 > li', (l) => l.length)) === 6, '«Mis pedidos» enseña los 6 pedidos');
let br = await barra(p1.id); ok(br?.txt === 'Pedido realizado' && !br.estados, 'pedido recién hecho: solo «Pedido realizado»');
ok((await barra(p2.id))?.anul, 'el pedido anulado sí lo dice');
for (const est of ['preparado', 'enviado', 'entregado']) {
  await p.evaluate((id, es) => window.TO.estadoPedido(id, es), p1.id, est); await cierra(); await pestana('pedidos'); br = await barra(p1.id);
  ok(br?.txt === 'Pedido realizado' && !br.estados, `pedido «${est}» en el panel: el cliente sigue leyendo solo «Pedido realizado»`);
}
await cierra();
// recogida en tienda
await anade('p457'); const p7 = await compra({ envio: 'tienda', pago: 'transferencia' });
ok(p7.envio === 'tienda' && p7.gastos === 0 && p7.total === 14.7, 'pedido 7: recogida en tienda, sin gastos de envío (14,70 €)');
await p.evaluate((id) => { window.TO.estadoPedido(id, 'pagado'); window.TO.estadoPedido(id, 'preparado'); window.TO.estadoPedido(id, 'listo'); }, p7.id);
await pestana('pedidos'); br = await barra(p7.id);
ok(br?.txt === 'Pedido realizado' && !br.estados, 'recogida en tienda: también solo «Pedido realizado»');
await cierra();

// ------------------------------------------------------------ favoritos y avisos
await boton('fav', 'p396'); await e(300); await boton('fav', 'p397'); await e(300);
t = await pestana('favoritos'); ok((await p.$$eval('#modal .cu-lista > li', (l) => l.length)) === 2, 'dos favoritos guardados');
await p.evaluate(() => document.querySelector('#modal .cu-lista [data-fav]').click()); await e(600);
ok((await p.$$eval('#modal .cu-lista > li', (l) => l.length)) === 1, 'quitar un favorito desde el perfil');
await cierra();
const agot = await p.evaluate(() => window.TO.C.productos.find((x) => !x.servicio && window.TO.estadoStock(x.id)[0] === 'agotado')?.id);
await boton('avisa', agot); await e(500);
t = await pestana('avisos'); ok((await p.$$eval('#modal .cu-lista > li', (l) => l.length)) === 1, 'aviso de stock apuntado');
await p.evaluate(() => document.querySelector('#modal .cu-lista [data-avisa]').click()); await e(700);
ok((await p.$$eval('#modal .cu-lista > li', (l) => l.length).catch(() => 0)) === 0, 'quitar el aviso lo borra de la lista');
await cierra(); await boton('avisa', agot); await e(400);

// ------------------------------------------------------------ otra cuenta no ve nada de esta
await sale();
ok(/entrar/i.test(await p.$eval('#cuentaBtn', (x) => x.textContent)), 'cerrar sesión');
await crea('Berto Nuevo', B);
t = await pestana('pedidos'); ok(!(await p.$('.cu-peds2')) && /ning[uú]n pedido/i.test(t), 'cuenta B: no ve los pedidos de A');
ok(await p.$eval('#modal .cu-ilu', (x) => x.complete && x.naturalWidth > 0).catch(() => false), 'el estado vacío de pedidos enseña su ilustración');
t = await pestana('favoritos'); ok(!(await p.$('#modal .cu-lista')) && await p.$eval('#modal .cu-ilu', (x) => x.complete && x.naturalWidth > 0).catch(() => false), 'cuenta B: sin favoritos, con su ilustración');
t = await pestana('avisos'); ok(!(await p.$('#modal .cu-lista')), 'cuenta B: sin avisos');
ok((await saldo(B)) === 0, 'cuenta B: 0 puntos');
await cierra(); await sale();
// A vuelve y todo sigue
ok(/entrar/i.test(await p.$eval('#cuentaBtn', (x) => x.textContent)), 'sin sesión no queda nombre en la cabecera');
await entra(A, 'ClaveMala123'); ok(/entrar/i.test(await p.$eval('#cuentaBtn', (x) => x.textContent)), 'A con contraseña mala: no entra');
await cierra(); await entra(A);
ok((await p.$eval('#cuentaBtn', (x) => x.textContent.trim())) === 'Ana', 'A vuelve a entrar');
await pestana('pedidos'); ok((await p.$$eval('.cu-peds2 > li', (l) => l.length)) === 7, 'A sigue viendo sus 7 pedidos');
await pestana('favoritos'); ok((await p.$$eval('#modal .cu-lista > li', (l) => l.length)) === 1, 'A conserva su favorito');
await pestana('avisos'); ok((await p.$$eval('#modal .cu-lista > li', (l) => l.length)) === 1, 'A conserva su aviso');
t = await pestana('puntos'); ok(new RegExp(`\\b${158 + 14}\\b`).test(t), 'A ve su saldo final (172: 158 + 14 del pedido 7)');
ok((await p.$$eval('.pts-prem li.si', (l) => l.length)) === 3, 'con 172 puntos puede canjear tres premios (barrita, shaker y 3 €)');
ok(errs.length === 0, `sin errores de JavaScript ${errs.join(' | ')}`);
console.log(`${bien + mal} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
