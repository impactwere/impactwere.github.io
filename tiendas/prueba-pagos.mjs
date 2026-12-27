// Prueba de los pagos y los envíos de una tienda: cada forma de pago con envío a domicilio y con recogida,
// comprobando el total, los gastos, el estado en que nace el pedido, el stock y que aparece en el panel.
//   CHROME=<ruta de Chrome> node tiendas/prueba-pagos.mjs http://localhost:8766/propuestas/aj7
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const base = process.argv[2];
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0, bien = 0; const ok = (c, n) => { c ? bien++ : mal++; if (!c) console.log(`✗ ${n}`); };
const p = await b.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
await p.setViewport({ width: 1366, height: 800 });
await p.goto(`${base}/`, { waitUntil: 'networkidle2' });
await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle2' });
const cfg = await p.evaluate(() => ({ pagos: TO.C.pagos, envio: TO.C.envio, tienda: !!TO.C.tiendaFisica, prefijo: TO.C.prefijo,
  barato: TO.C.productos.find((x) => !x.servicio && x.precio < TO.C.envio.gratisDesde - 1 && TO.stock(x.id) > 12 && !x.variantes)?.id,
  caro: TO.C.productos.find((x) => !x.servicio && x.precio >= TO.C.envio.gratisDesde && TO.stock(x.id) > 12 && !x.variantes)?.id }));
console.log(`Pagos de la tienda: ${cfg.pagos.join(', ')} · envío ${cfg.envio.coste} € (gratis desde ${cfg.envio.gratisDesde} €)`);
const casos = [];
for (const pago of cfg.pagos) for (const envio of cfg.tienda ? ['mrw', 'tienda'] : ['mrw']) for (const prod of [cfg.barato, cfg.caro]) if (prod) casos.push({ pago, envio, prod });
for (const c of casos) {
  const nombre = `${c.pago} · ${c.envio === 'tienda' ? 'recogida' : 'a domicilio'} · ${c.prod === cfg.barato ? 'pedido pequeño' : 'pedido con envío gratis'}`;
  const antes = await p.evaluate((id) => ({ stock: TO.stock(id), precio: TO.prodCfg(id).precio, pedidos: TO.E().pedidos.length }), c.prod);
  await p.evaluate((id) => { document.querySelector('#modal [data-cerrar]')?.click(); const t = document.createElement('button'); t.dataset.add = id; t.hidden = true; document.body.append(t); t.click(); t.remove(); document.querySelector('.ficha [data-add]')?.click(); }, c.prod); await espera(250);
  await p.evaluate(() => document.querySelector('[data-comprar]').click()); await espera(250);
  await p.evaluate(() => { (() => { const x = document.createElement('button'); x.dataset.ejemplo = ''; x.hidden = true; document.body.append(x); x.click(); x.remove(); })(); }); await espera(150);
  await p.evaluate(() => document.querySelector('#fDatos .btn').click()); await espera(250);
  await p.evaluate((e) => { document.querySelector(`#fEnvio [name=envio][value=${e}]`).click(); document.querySelector('#fEnvio .btn').click(); }, c.envio); await espera(250);
  // sin aceptar las condiciones no se puede pagar
  await p.evaluate((k) => { document.querySelector(`#fPago [name=pago][value=${k}]`).click(); document.querySelector('#fPago .btn').click(); }, c.pago); await espera(200);
  ok(await p.$eval('#ePago', (e) => !e.hidden).catch(() => false), `${nombre}: sin aceptar las condiciones no deja pagar`);
  const esperado = antes.precio + (c.envio === 'tienda' || antes.precio >= cfg.envio.gratisDesde ? 0 : cfg.envio.coste);
  const boton = await p.$eval('#fPago .btn', (e) => e.textContent);
  ok(boton.includes(esperado.toFixed(2).replace('.', ',')), `${nombre}: el botón dice el total correcto (${boton} / esperado ${esperado.toFixed(2)})`);
  await p.evaluate(() => { document.querySelector('#fPago [name=legal]').checked = true; document.querySelector('#fPago .btn').click(); }); await espera(350);
  const conPasarela = ['tarjeta', 'bizum', 'movil', 'paypal'].includes(c.pago);
  ok(!!(await p.$('.tpv')) === conPasarela, `${nombre}: ${conPasarela ? 'abre su pasarela' : 'no pide pasarela'}`);
  if (conPasarela) {
    ok((await p.$eval('.tpv .imp-t', (e) => e.textContent)).includes(esperado.toFixed(2).replace('.', ',')), `${nombre}: la pasarela cobra el mismo total`);
    ok(await p.evaluate(() => TO.E().pedidos.length) === antes.pedidos, `${nombre}: no hay pedido hasta que el banco autoriza`);
    await p.evaluate(() => document.querySelector('[data-pagar]').click()); await espera(1700);
  }
  const d = await p.evaluate((id) => { const x = TO.E().pedidos[0]; return { n: TO.E().pedidos.length, ped: x, stock: TO.stock(id), carro: document.querySelector('#nCarro').textContent, gracias: document.querySelector('.gracias .num')?.textContent }; }, c.prod);
  ok(d.n === antes.pedidos + 1 && d.gracias === d.ped.id, `${nombre}: se crea un pedido y se enseña su número`);
  ok(Math.abs(d.ped.total - esperado) < 0.005 && d.ped.pago === c.pago && d.ped.envio === c.envio, `${nombre}: total, pago y envío guardados (${d.ped.total})`);
  ok(d.ped.estado === (c.pago === 'transferencia' ? 'pendiente' : 'pagado'), `${nombre}: nace en el estado correcto (${d.ped.estado})`);
  ok(d.stock === antes.stock - 1, `${nombre}: descuenta el stock (${antes.stock} → ${d.stock})`);
  ok(d.carro === '0', `${nombre}: el carrito queda vacío`);
  await p.evaluate(() => document.querySelector('#modal [data-cerrar]')?.click()); await espera(150);
}
// en el panel: el pedido por transferencia espera el ingreso y el de contra reembolso avisa de que se cobra al entregar
const q = await b.newPage(); await q.setViewport({ width: 1366, height: 800 });
await q.evaluateOnNewDocument(() => { for (const id of ['aj7', 'suplementos', 'moda', 'perfumeria', 'alimentacion']) sessionStorage.setItem(`acceso-panel-${id}`, JSON.stringify({ nombre: 'Prueba', rol: 'admin' })); }); await q.goto(`${base}/panel.html`, { waitUntil: 'networkidle2' }); await q.click('[data-p="pedidos"]'); await espera(400);
const tabla = await q.$eval('#cont', (e) => e.innerText);
if (cfg.pagos.includes('transferencia')) ok(/Pendiente de pago/.test(tabla), 'panel: la transferencia aparece como pendiente de pago');
if (cfg.pagos.includes('reembolso')) ok(/Se cobra al entregar/.test(tabla), 'panel: el contra reembolso avisa de que se cobra al entregar');
const filas = await q.$$eval('#cont tbody tr, #cont .ped', (l) => l.length);
ok(filas >= casos.length, `panel: están todos los pedidos (${filas})`);
ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(`${casos.length} compras probadas · ${bien} comprobaciones bien · ${mal} mal`);
process.exit(mal ? 1 : 0);
