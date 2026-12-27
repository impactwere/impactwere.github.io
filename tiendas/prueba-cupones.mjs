// Prueba de lo que pidió AJ7: cupones (uno por pedido, sin sumarse a ofertas, personales, caducados, desactivados),
// unidades escritas a mano y «Sin stock» desde el panel, y la promo de todo el catálogo de golpe.
//   CHROME=<chrome> node tiendas/prueba-cupones.mjs http://localhost:8766/propuestas/aj7 [carpeta de capturas]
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
const t = await b.newPage(); t.on('pageerror', (e) => errores.push('tienda: ' + e.message)); await t.setViewport({ width: 1366, height: 860 });
await t.goto(`${base}/`, { waitUntil: 'networkidle2' }); await t.evaluate(() => localStorage.clear()); await t.reload({ waitUntil: 'networkidle2' }); await espera(300);
const panel = await b.newPage(); panel.on('dialog', (d) => d.accept()); /* la rebaja a más de 40 productos pide confirmación */ panel.on('pageerror', (e) => errores.push('panel: ' + e.message)); await panel.setViewport({ width: 1440, height: 900 });
await panel.evaluateOnNewDocument(() => sessionStorage.setItem('acceso-panel-aj7', JSON.stringify({ nombre: 'Chechu', rol: 'admin' })));
await panel.goto(`${base}/panel.html#p=productos`, { waitUntil: 'networkidle2' }); await espera(300);
const ev = (pg, f, ...a) => pg.evaluate(f, ...a);
const clic = (pg, sel) => pg.$eval(sel, (e) => e.click());
const pone = (pg, sel, v) => pg.$eval(sel, (e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
const foto = async (pg, nom) => { if (salida) await pg.screenshot({ path: path.join(salida, `cup-${nom}.png`) }); };

// ---- carrito: un producto normal y uno de oferta
const [normal, oferta] = await ev(t, () => [TO.C.productos.find((p) => !p.antes && !p.servicio && !p.variantes && p.precio > 20 && TO.stock(p.id) > 5).id, TO.C.productos.find((p) => p.antes && !p.servicio && TO.stock(p.id) > 5).id]);
const [pn, po] = await ev(t, (a, c) => [TO.prodCfg(a).precio, TO.prodCfg(c).precio], normal, oferta);
for (const id of [normal, oferta]) await ev(t, (i) => { const x = document.createElement('button'); x.dataset.add = i; x.hidden = true; document.body.append(x); x.click(); x.remove(); document.querySelector('.ficha [data-add]')?.click(); }, id);
await espera(300); await ev(t, () => document.querySelector('#modal [data-cerrar]')?.click());
await ev(t, () => document.getElementById('carro').classList.add('abierto'));
ok(await t.$('#fCupon'), 'el carrito tiene el campo «Código de descuento»');
await pone(t, '#cuponCod', 'NOEXISTE'); await ev(t, () => document.getElementById('fCupon').requestSubmit()); await espera(250);
ok(/no existe/.test(await t.$eval('.cupon-msg', (e) => e.textContent)), 'un código inventado se rechaza y lo dice');
await pone(t, '#cuponCod', 'demo10'); await ev(t, () => document.getElementById('fCupon').requestSubmit()); await espera(250);
const msg = await t.$eval('.cupon-msg', (e) => e.textContent);
const dtoEsperado = Math.round(pn * 10) / 100;
ok(/demo10/.test(msg) && /no se acumula/.test(msg), `DEMO10 se acepta (en minúsculas también) y avisa de que no se suma a la oferta: «${msg.trim().slice(0, 70)}…»`);
ok((await t.$eval('#carroPie', (e) => e.innerText)).includes(dtoEsperado.toFixed(2).replace('.', ',')), `el descuento es el 10 % solo del producto sin oferta (−${dtoEsperado.toFixed(2)} €)`);
await foto(t, '1-carrito');
// ---- compra con cupón
await ev(t, () => document.querySelector('[data-comprar]').click()); await espera(250);
await ev(t, () => (() => { const x = document.createElement('button'); x.dataset.ejemplo = ''; x.hidden = true; document.body.append(x); x.click(); x.remove(); })()); await espera(100);
await ev(t, () => document.querySelector('#fDatos .btn').click()); await espera(250);
await ev(t, () => { document.querySelector('#fEnvio [name=envio][value=mrw]').click(); document.querySelector('#fEnvio .btn').click(); }); await espera(250);
const sub = pn + po - dtoEsperado; const total = sub + (sub >= 29.9 ? 0 : 5.5);
ok((await t.$eval('.resumen', (e) => e.innerText)).includes('Descuento (demo10)'), 'el resumen de la compra muestra el descuento');
ok((await t.$eval('#fPago .btn', (e) => e.textContent)).includes(total.toFixed(2).replace('.', ',')), `el total a pagar ya lleva el descuento (${total.toFixed(2)} €)`);
await ev(t, () => { document.querySelector('#fPago [name=pago][value=tarjeta]').click(); document.querySelector('#fPago [name=legal]').checked = true; document.querySelector('#fPago .btn').click(); }); await espera(350);
ok((await t.$eval('.tpv .imp-t', (e) => e.textContent)).includes(total.toFixed(2).replace('.', ',')), 'la pasarela cobra el total con descuento');
await ev(t, () => document.querySelector('[data-pagar]').click()); await espera(1700);
const ped = await ev(t, () => TO.E().pedidos[0]);
ok(ped.cupon?.codigo === 'DEMO10' && Math.abs(ped.total - total) < 0.01, `el pedido guarda el cupón y el total (${ped.id}: ${ped.total} €)`);
ok(await ev(t, () => TO.cupones().find((c) => c.codigo === 'DEMO10').usos) === 1, 'el cupón suma un uso');
ok(!(await ev(t, () => localStorage.getItem('cupon-aj7'))), 'tras comprar, el código ya no queda puesto');
await espera(300); await clic(panel, '[data-p="pedidos"]'); await espera(300);
ok(/Cupón DEMO10/.test(await panel.$eval('#cont', (e) => e.innerText)), 'el panel enseña el cupón en el pedido');
await clic(panel, '[data-p="productos"]'); await espera(300);

// ---- crear un cupón personal y uno de un solo uso desde el panel
await clic(panel, '[data-p="ofertas"]'); await espera(300);
ok(await panel.$('#fCuponAdm') && /DEMO10/.test(await panel.$eval('.cup-t', (e) => e.innerText)), 'el panel lista los cupones');
await pone(panel, '#fCuponAdm [name=codigo]', 'marta15'); await pone(panel, '#fCuponAdm [name=pct]', '15'); await pone(panel, '#fCuponAdm [name=para]', 'marta@correo.es'); await pone(panel, '#fCuponAdm [name=max]', '1');
await ev(panel, () => document.getElementById('fCuponAdm').requestSubmit()); await espera(350);
ok(/MARTA15/.test(await panel.$eval('.cup-t', (e) => e.innerText)), 'crear el cupón MARTA15 (personal, un uso, 15 %)');
await foto(panel, '2-panel');
await panel.waitForFunction(() => !document.querySelector('#fCuponAdm [name=codigo]')?.value, { timeout: 3000 }).catch(() => {}); await espera(200); /* tras crear MARTA15 el formulario se vuelve a pintar: esperar antes de escribir (con carga fallaba) */ await ev(panel, () => { const f = document.getElementById('fCuponAdm'); f.codigo.value = 'DEMO10'; f.pct.value = '5'; f.requestSubmit(); }); /* de una vez: entre una escritura y otra el panel se podía repintar */
await panel.waitForFunction(() => /Ya hay un cupón/.test(document.getElementById('cupErr')?.textContent || ''), { timeout: 3000 }).catch(() => {}); /* espera al aviso (antes 250 ms fijos: fallaba a veces) */
ok(/Ya hay un cupón/.test(await panel.$eval('#cupErr', (e) => e.textContent)), 'no deja repetir un código');
await espera(300);
const r1 = await ev(t, (i) => TO.validarCupon('MARTA15', [{ id: i, cant: 1, precio: TO.prodCfg(i).precio }], { email: 'otra@correo.es' }), normal);
ok(!r1.ok && /personal/.test(r1.msg), 'un cupón personal no vale para otro cliente');
const r2 = await ev(t, (i) => TO.validarCupon('MARTA15', [{ id: i, cant: 1, precio: TO.prodCfg(i).precio }], { email: 'marta@correo.es' }), normal);
ok(r2.ok && Math.abs(r2.descuento - Math.round(pn * 15) / 100) < 0.011, 'y sí para la clienta a la que se le dio');
const r3 = await ev(t, (i) => TO.validarCupon('DEMO10', [{ id: i, cant: 1, precio: TO.prodCfg(i).precio }], {}), oferta);
ok(!r3.ok && /ya está de oferta/.test(r3.msg), 'con todo el carrito en oferta, DEMO10 no se aplica');
// desactivar
await clic(panel, '[data-adm="cup-activo"][data-cod="DEMO10"]'); let r4 = { ok: true }; /* la otra pestaña lo recibe en unos cientos de ms; con la batería entera puede tardar más */
for (let k = 0; k < 15 && r4.ok; k++) { await espera(200); r4 = await ev(t, (i) => TO.validarCupon('DEMO10', [{ id: i, cant: 1, precio: TO.prodCfg(i).precio }], {}), normal); }
ok(!r4.ok && /no está activo/.test(r4.msg), 'desactivar un cupón hace que deje de valer al momento');

// ---- unidades escritas a mano y «Sin stock»
await clic(panel, '[data-p="productos"]'); await espera(300); await pone(panel, '#qProd', ''); await espera(200);
const idU = await ev(panel, () => document.querySelector('.adm-t [data-uds]').dataset.uds);
await pone(panel, `.adm-t [data-uds="${idU}"]`, '100'); await t.waitForFunction((i) => TO.stock(i) === 100, { timeout: 8000 }, idU).catch(() => {});
ok(await ev(t, (i) => TO.stock(i), idU) === 100, 'escribir 100 en unidades lo deja en 100 (la tienda lo ve)');
await clic(panel, `.adm-t [data-adm="sin-stock"][data-id="${idU}"]`); await espera(300);
ok(await ev(t, (i) => TO.estadoStock(i)[0], idU) === 'agotado', '«Sin stock» lo deja agotado en la tienda');
ok(!(await panel.$('[data-p="stock"]')) && !!(await panel.$('#cont .adm-t [data-a="mas"]')), 'productos y stock van en una sola pestaña (con − y + en cada fila)');

// ---- promo: todo al 10 % de golpe
await clic(panel, '[data-p="ofertas"]'); await espera(300);
await ev(panel, () => { const f = document.getElementById('fRebaja'); f.ambito.value = 'todo'; f.pct.value = '10'; f.requestSubmit(); }); await espera(300);
ok(!!(await panel.$('#pideDlg[open]')), 'rebajar todo el catálogo pide confirmación antes');
await ev(panel, () => document.querySelector('#pideDlg [type=submit]').click()); await espera(400);
const todo = await ev(t, () => TO.C.productos.filter((p) => !p.servicio));
const rebajados = todo.filter((p) => p.previo); const pack = await ev(t, () => TO.prodCfg('pack-def'));
ok(rebajados.length > 100 && rebajados.every((p) => Math.abs(p.precio - Math.round(p.antes * 90) / 100) < 0.011), `promo de todo el catálogo al 10 %: ${rebajados.length} precios cambiados de golpe`);
ok(pack.precio === 90 && pack.antes === 116, 'la promo no sube el precio de lo que ya tenía una oferta mejor (Pack sigue a 90 €)');
await ev(panel, () => document.querySelector('[data-adm="quitar-rebajas"]').click()); await espera(400);
ok(await ev(t, () => TO.C.productos.filter((p) => p.previo).length) === 0, 'y se quita también de golpe');
ok(await ev(t, () => { const p = TO.prodCfg('pack-def'); return p.precio === 90 && p.antes === 116; }), 'al quitar la promo, las ofertas que ya había siguen como estaban');

// ---- invitado: no puede crear cupones ni tocar unidades
const g = await b.newPage(); await g.evaluateOnNewDocument(() => sessionStorage.setItem('acceso-panel-aj7', JSON.stringify({ nombre: 'Invitado', rol: 'invitado' })));
await g.goto(`${base}/panel.html?acceso=1#p=productos`, { waitUntil: 'networkidle2' }); await espera(300);
const idG = await ev(g, () => document.querySelector('.adm-t [data-uds]').dataset.uds); const antesG = await ev(g, (i) => TO.stock(i), idG);
await pone(g, `.adm-t [data-uds="${idG}"]`, '777'); await espera(250);
ok(await ev(g, (i) => TO.stock(i), idG) === antesG && await g.$('#pideAcceso.ver'), 'un invitado no puede cambiar unidades (se le pide entrar)');
ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(`${n} comprobaciones · ${mal} mal`);
process.exit(mal ? 1 : 0);
