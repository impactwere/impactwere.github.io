// Portal de gestión de AJ7 (otra web distinta de la tienda): acceso, WhatsApp visto desde la tienda con el asistente
// que se pausa cuando escribe una persona, pedidos sin duplicados, aviso si falta un número y pedidos nuevos en directo.
//   CHROME=<ruta> node tiendas/prueba-portal.mjs http://localhost:8766
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const base = (process.argv[2] || 'http://localhost:8766').replace(/\/$/, '');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const errores = [];
const p = await b.newPage(); await p.setViewport({ width: 1600, height: 900 }); p.on('pageerror', (x) => errores.push(x.message));
await p.goto(`${base}/propuestas/aj7/`, { waitUntil: 'networkidle2' }); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
ok(!(await p.$('a[href="asistente.html"]')), 'la tienda no enlaza al portal de gestión (son dos webs)');
await p.goto(`${base}/propuestas/aj7/asistente.html`, { waitUntil: 'networkidle2' }); await e(500);
ok(p.url().includes('/propuestas/aj7-gestion/'), 'la dirección antigua lleva al portal nuevo');
ok(!(await p.$('#acceso')), 'el portal no pide contraseña: quien entra es del equipo');
ok(await p.evaluate(() => /Equipo/.test(document.querySelector('#usuario')?.textContent || '') && /Acceso completo/.test(document.querySelector('#usuario')?.textContent || '')), 'entra con acceso completo');
ok(await p.evaluate(() => !document.querySelector('[data-acc-salir]')), 'sin botones de iniciar o cerrar sesión');
// AJ7 no lleva bot de WhatsApp: el portal es solo el panel
ok(!(await p.$('#fMovil')) && !(await p.$('#contactos')) && !(await p.$('#soloPanel')), 'el portal no tiene chats ni móvil de WhatsApp simulados');
ok(await p.evaluate(() => !/WhatsApp/.test(document.querySelector('.barra')?.textContent || '')), 'la cabecera del portal no habla de WhatsApp');
// pedidos: sin duplicados aunque se repita la compra
const d = await p.evaluate(() => { const T = window.TO; const n0 = T.E().pedidos.length; const lin = [{ id: T.C.productos[0].id, cant: 1, precio: T.C.productos[0].precio }]; const cli = { nombre: 'Prueba Doble', tel: '600000000', canal: 'web' };
  const a = T.crearPedido({ clave: 'clave-prueba-1', origen: 'web', cliente: cli, lineas: lin, envio: 'tienda', pago: 'tarjeta' }); const b2 = T.crearPedido({ clave: 'clave-prueba-1', origen: 'web', cliente: cli, lineas: lin, envio: 'tienda', pago: 'tarjeta' });
  return { mismo: a.id === b2.id, mas: T.E().pedidos.length - n0, huella: !!a.huella }; });
ok(d.mismo && d.mas === 1, 'la misma compra repetida (doble clic, recarga) crea un solo pedido');
ok(d.huella, 'cada pedido lleva su huella para detectar cambios hechos por fuera');
await p.click('[data-p="pedidos"]'); await e(400);
ok(/todo en orden/.test(await p.$eval('.control', (x) => x.textContent)), 'el control de pedidos dice que la numeración está completa');
// un pedido que «se salta»: se borra uno a mano del almacenamiento y el panel lo detecta
await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x === 'tienda-aj7-v4'); const s = JSON.parse(localStorage.getItem(k)); s.pedidos.splice(5, 1); localStorage.setItem(k, JSON.stringify(s)); });
await e(5000); await p.click('[data-p="pedidos"]'); await e(400);
const ctl = await p.$eval('.control', (x) => ({ cl: x.className, t: x.textContent }));
ok(ctl.cl.includes('mal') && /falta el AJ-\d+/.test(ctl.t), 'si falta un número de pedido (1935 → 1937), el panel lo avisa en rojo');
// pedido nuevo desde la tienda (otra pestaña): llega solo al panel
const t = await b.newPage(); await t.goto(`${base}/propuestas/aj7/`, { waitUntil: 'networkidle2' });
await t.evaluate(() => window.TO.crearPedido({ clave: 'desde-la-tienda', origen: 'web', cliente: { nombre: 'Cliente En Directo', tel: '600123123', canal: 'web' }, lineas: [{ id: window.TO.C.productos[1].id, cant: 1, precio: window.TO.C.productos[1].precio }], envio: 'mrw', pago: 'tarjeta' }));
await e(1500);
ok(/Pedido nuevo/.test(await p.$eval('#toast', (x) => x.textContent)), 'un pedido hecho en la tienda salta en el panel al momento');
ok(/En directo/.test(await p.$eval('#vivo', (x) => x.textContent)), 'el panel enseña que está en directo');
// buscador de productos del panel (la pestaña del panel vuelve al frente: en segundo plano Chrome no atiende el clic y la prueba se colgaba)
await t.close(); await p.bringToFront();
await p.click('[data-p="productos"]'); await e(400); await p.type('#qProd', 'protiena'); await e(500);
ok(/corregido/.test(await p.$eval('.res-busca', (x) => x.textContent)) && (await p.$$eval('.adm-t tbody tr', (l) => l.length)) > 3, 'el buscador de productos entiende faltas («protiena»)');
await p.click('[data-adm="limpia-busca"]'); await e(300); await p.select('#fMarcaProd', 'Sauzero'); await e(400);
ok(await p.$$eval('.adm-t tbody tr', (l) => l.length > 0 && l.every((r) => /Sauzero/i.test(r.innerText))), 'filtra por marca');
ok(!errores.length, `sin errores en la página${errores.length ? `: ${errores[0]}` : ''}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(`${n} comprobaciones · ${mal} mal`); process.exit(mal ? 1 : 0);
