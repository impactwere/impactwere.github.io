// Simulación larga de clientes en la tienda de AJ7 (con el ratón, en la web real): registro o Google, favoritos, avisos,
// bolsa (añadir, + / −, quitar), compra con pago al azar, planes, cambios de perfil, salir y volver a entrar.
// Tras cada cliente comprueba que cuadren total, stock, regalo, planes, perfil y numeración de pedidos.
//   CHROME=<ruta> node tiendas/simulacion-clientes.mjs [clientes=40] [semilla=7]
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const N = Number(process.argv[2] || 40); let semilla = Number(process.argv[3] || 7);
const r = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }; const elige = (l) => l[Math.floor(r() * l.length)];
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((z) => setTimeout(z, ms));
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 860 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message)); p.on('dialog', (d) => d.accept());
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(500);
let fallos = 0; const fallo = (u, t) => { fallos++; console.log(`✗ cliente ${u}: ${t}`); };
const ev = (f, ...a) => p.evaluate(f, ...a); const clic = (sel) => ev((s) => { const x = document.querySelector(s); if (x) x.click(); return !!x; }, sel);
const boton = (ds) => ev((ds) => { const x = document.createElement('button'); Object.assign(x.dataset, ds); x.hidden = true; document.body.append(x); x.click(); x.remove(); if (ds.add) document.querySelector('.ficha [data-add]')?.click(); }, ds); // si lleva sabor o talla se abre su ficha: se queda con el que viene marcado
const envia = (id, v) => ev((id, v) => { const f = document.getElementById(id); if (!f) return false; for (const [k, x] of Object.entries(v)) { const el = f.elements[k]; if (!el) continue; if (el.type === 'checkbox') el.checked = x; else el.value = x; } f.requestSubmit(); return true; }, id, v);
const NOM = ['Ana', 'Luis', 'Marta', 'Jorge', 'Sara', 'Pablo', 'Elena', 'Diego', 'Nuria', 'Iván', 'Clara', 'Raúl'];
const resumen = { pedidos: 0, planes: 0, regalos: 0, favs: 0, avisos: 0, cambiosCorreo: 0, cambiosClave: 0, pagos: {} };
for (let u = 1; u <= N; u++) {
  const nombre = `${elige(NOM)} Prueba${u}`; let email = `cliente${u}@correo.es`; let clave = `Clave${u}abc1`; const google = r() < 0.3;
  const S0 = await ev(() => { const S = window.TO.E(); return { stock: Object.fromEntries(Object.entries(S.productos).map(([k, v]) => [k, v.stock])), npe: S.pedidos.length, npl: (S.planes || []).length }; });
  // 1) cuenta
  await clic('#cuentaBtn'); await e(250);
  if (google) { await clic('[data-cu-google]'); await e(250); await envia('fGoogle', { nombre, email, marketing: r() < 0.5 }); }
  else { await clic('[data-cu-modo="crear"]'); await e(250); await envia('fCuenta', { nombre, email, clave, legal: true, marketing: r() < 0.5 }); }
  await e(600);
  if (!(await ev(() => !!localStorage.getItem('cuenta-aj7')))) { fallo(u, 'no ha podido crear la cuenta'); continue; }
  // 2) favoritos y avisos
  for (let k = 0; k < 1 + Math.floor(r() * 3); k++) { const id = await ev((i) => { const l = [...document.querySelectorAll('.prod [data-fav]')]; const x = l[Math.floor(i * l.length)]; x?.click(); return x?.dataset.fav; }, r()); if (id) resumen.favs++; await e(150); }
  if (r() < 0.4) { const ag = await ev(() => { const S = window.TO.E(); return window.TO.C.productos.filter((q) => !q.servicio && S.productos[q.id].stock <= 0).map((q) => q.id); }); if (ag.length) { const id = elige(ag); await boton({ ver: id }); await e(300); await clic('.ficha [data-avisa]'); await e(300); if (!(await ev((id) => window.TO.E().espera.some((x) => x.producto === id && x.correo), id))) fallo(u, `aviso de ${id} no apuntado`); else resumen.avisos++; await clic('[data-cierra-modal]'); await e(150); } }
  // 3) bolsa
  const plan = r() < 0.15; const solo = plan && r() < 0.6;
  const disp = await ev(() => { const S = window.TO.E(); return window.TO.C.productos.filter((q) => !q.servicio && S.productos[q.id].stock >= 3).map((q) => q.id); });
  if (!solo) for (let k = 0; k < 1 + Math.floor(r() * 4); k++) { await boton({ add: elige(disp) }); await e(150); }
  if (plan) { await boton({ add: elige(['p38', 'p37']) }); await e(150); }
  await ev(() => document.querySelector('#carro')?.classList.remove('abierto'));
  if (!solo && r() < 0.5) { const ids = await ev(() => JSON.parse(localStorage.getItem('carro-aj7') || '[]').map((l) => l.id)); const id = elige(ids); if (id) { await boton({ pasoMas: id }); await e(120); if (r() < 0.5) { await boton({ pasoMenos: id }); await e(120); } } }
  const carro = await ev(() => JSON.parse(localStorage.getItem('carro-aj7') || '[]'));
  if (!carro.length) { fallo(u, 'bolsa vacía tras añadir'); continue; }
  // 4) compra
  await clic('#carroBtn'); await e(200); await clic('[data-comprar]'); await e(350);
  await envia('fDatos', { nombre, email, tel: `6${String(10000000 + u * 37).slice(-8)}`, dir: `Calle Prueba ${u}`, cp: '19005', ciudad: 'Guadalajara' }); await e(350);
  const soloServ = carro.every((l) => ['p38', 'p37'].includes(l.id));
  if (!soloServ) { const env = r() < 0.3 ? 'tienda' : 'mrw'; await ev((env) => { const f = document.getElementById('fEnvio'); f?.querySelector(`[value=${env}]`)?.click(); f?.requestSubmit(); }, env); await e(350); }
  const pagos = await ev(() => [...document.querySelectorAll('#fPago [name=pago]')].map((x) => x.value)); const pago = elige(pagos);
  if (soloServ && pagos.includes('reembolso')) fallo(u, 'un plan se puede pagar contra reembolso');
  resumen.pagos[pago] = (resumen.pagos[pago] || 0) + 1;
  await ev((pago) => { const f = document.getElementById('fPago'); f.querySelector(`[value=${pago}]`).click(); f.legal.checked = true; f.requestSubmit(); }, pago); await e(500);
  await clic('[data-pagar]'); try { await p.waitForFunction(() => !!document.querySelector('.gracias'), { timeout: 8000 }); } catch { fallo(u, `sin confirmación de pedido (pago ${pago})`); continue; }
  const ped = await ev(() => window.TO.E().pedidos[0]); resumen.pedidos++;
  // comprobaciones del pedido
  const S1 = await ev(() => { const S = window.TO.E(); return { stock: Object.fromEntries(Object.entries(S.productos).map(([k, v]) => [k, v.stock])), npe: S.pedidos.length, planes: (S.planes || []).slice(0, 3), ctl: window.TO.controlPedidos() }; });
  if (S1.npe !== S0.npe + 1) fallo(u, `se han creado ${S1.npe - S0.npe} pedidos`);
  if (ped.cliente.email !== email) fallo(u, `pedido con otro correo (${ped.cliente.email})`);
  const lin = ped.lineas.filter((l) => !l.regalo).reduce((t, l) => t + l.precio * l.cant, 0); const esperado = Math.round((lin - (ped.cupon?.descuento || 0) + ped.gastos) * 100) / 100;
  if (Math.abs(esperado - ped.total) > 0.01) fallo(u, `total ${ped.total} ≠ ${esperado}`);
  const vend = {}; for (const l of ped.lineas) if (!['p38', 'p37'].includes(l.id)) vend[l.id] = (vend[l.id] || 0) + l.cant; // un regalo que también se compra cuenta dos veces
  for (const [id, cant] of Object.entries(vend)) { const antes = S0.stock[id]; const desp = S1.stock[id]; if (antes - desp !== cant && !(antes < cant && desp === 0)) fallo(u, `stock de ${id}: ${antes} → ${desp} con ${cant} vendidas`); }
  if (ped.lineas.some((l) => l.regalo)) resumen.regalos++;
  else if (lin >= 50 && await ev(() => (window.TO.C.cuentas?.regalos || []).some((id) => window.TO.stock(id) > 0))) fallo(u, `pedido de ${lin} € con cuenta y sin regalo`);
  const nPlanes = ped.lineas.filter((l) => ['p38', 'p37'].includes(l.id)).reduce((t, l) => t + l.cant, 0);
  if (nPlanes) { resumen.planes += nPlanes; const nuevos = await ev((id) => (window.TO.E().planes || []).filter((x) => x.pedido === id).length, ped.id); if (nuevos !== nPlanes) fallo(u, `${nPlanes} planes pagados y ${nuevos} en «Planes»`); }
  if (soloServ && (ped.gastos || ped.estado === 'pagado')) fallo(u, `plan con envío o pendiente de enviar (${ped.gastos} €, ${ped.estado})`);
  if (!S1.ctl.ok && S1.ctl.ok !== undefined) fallo(u, `control de pedidos: ${JSON.stringify(S1.ctl).slice(0, 120)}`);
  await clic('[data-cierra-modal]'); await e(200);
  // 5) perfil: cambios
  await clic('#cuentaBtn'); await e(300);
  const peds = await ev(() => { document.querySelector('[data-cu-tab="pedidos"]').click(); return document.querySelectorAll('.cu-peds2>li').length; });
  const mios = await ev((em) => window.TO.E().pedidos.filter((x) => x.cliente.email === em).length, email);
  if (peds !== mios) fallo(u, `perfil con ${peds} pedidos y tiene ${mios}`);
  await clic('[data-cu-tab="datos"]'); await e(200);
  if (r() < 0.4) { const nuevo = `nuevo${u}@correo.es`; await envia('fPerfilCuenta', { email: nuevo }); await e(300); if (!google) { await envia('fPerfilCuenta', { email: nuevo, clave }); await e(500); } else await e(300);
    if (await ev(() => window.TO.E().pedidos[0].cliente.email) !== nuevo) fallo(u, 'al cambiar el correo, el pedido no le sigue'); else { resumen.cambiosCorreo++; email = nuevo; } }
  if (!google && r() < 0.4) { const nueva = `Otra${u}clave9`; await envia('fPerfilClave', { actual: clave, nueva, repite: nueva }); await e(500); clave = nueva; resumen.cambiosClave++; }
  // 6) salir y volver a entrar (con correo)
  await clic('[data-cu-sale]'); await e(250);
  if (!google) { await clic('#cuentaBtn'); await e(250); await envia('fCuenta', { email: r() < 0.3 ? `cliente${u}@correo.es` : email, clave }); await e(600);
    if (!(await ev(() => !!localStorage.getItem('cuenta-aj7')))) fallo(u, 'no puede volver a entrar'); await clic('[data-cierra-modal]'); await clic('#cuentaBtn'); await e(250); await clic('[data-cu-tab="datos"]'); await e(150); await clic('[data-cu-sale]'); await e(200); }
  if (errs.length) { fallo(u, `errores en la página: ${[...new Set(errs)].join(' | ').slice(0, 200)}`); errs.length = 0; }
  if (u % 10 === 0) console.log(`… ${u} clientes`);
}
const fin = await ev(() => { const S = window.TO.E(); return { clientes: (S.clientes || []).length, ctl: window.TO.controlPedidos() }; });
console.log(JSON.stringify({ ...resumen, clientesRegistrados: fin.clientes, controlPedidos: fin.ctl.ok ?? fin.ctl }));
console.log(`${N} clientes simulados · ${fallos} fallos`); await b.close();
