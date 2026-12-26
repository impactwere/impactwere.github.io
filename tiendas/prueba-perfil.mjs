// Perfil: cambiar nombre, correo (pide contraseña) y contraseña; entrar con el correo antiguo; misma altura en todas las secciones; listados sin productos repetidos.
//   CHROME=<ruta> node tiendas/prueba-perfil.mjs <carpeta para capturas>
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms)); const O = process.argv[2];
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 860 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(400);
const click = (sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
const sub = (id, vals) => p.evaluate((id, vals) => { const f = document.getElementById(id); for (const [k, v] of Object.entries(vals)) { if (f[k].type === 'checkbox') f[k].checked = v; else f[k].value = v; } f.requestSubmit(); }, id, vals);
await click('#cuentaBtn'); await e(300); await click('[data-cu-modo="crear"]'); await e(300);
await sub('fCuenta', { nombre: 'Lucía Martín', email: 'lucia@correo.es', clave: 'Gimnasio2026', legal: true }); await e(700);
// un pedido para ver que se mueve con el correo
await p.evaluate(() => window.TO.crearPedido({ origen: 'web', cliente: { nombre: 'Lucía Martín', email: 'lucia@correo.es', tel: '600000000', canal: 'web' }, lineas: [{ id: 'p396', cant: 1, precio: 56.9 }], envio: 'mrw', pago: 'tarjeta' })); await e(200);
await click('#cuentaBtn'); await e(1200); // que acabe la animación de apertura antes de medir
const alt = []; for (const t of ['datos', 'pedidos', 'favoritos', 'avisos']) { await click(`[data-cu-tab="${t}"]`); await e(250); alt.push(await p.evaluate(() => Math.round(document.querySelector('#modal .modal-c').getBoundingClientRect().height))); }
ok(new Set(alt).size === 1, `la ventana mide lo mismo en todas las secciones (${alt.join(', ')})`);
await click('[data-cu-tab="datos"]'); await e(250);
await sub('fPerfilCuenta', { nombre: 'Carlos Rodríguez' }); await e(500);
ok(await p.evaluate(() => /Carlos/.test(document.querySelector('#cuentaBtn').textContent) && /Hola, Carlos/i.test(document.getElementById('mTit').textContent)), 'cambiar el nombre actualiza la cabecera y el saludo');
await sub('fPerfilCuenta', { email: 'carlos@correo.es' }); await e(400);
ok(await p.evaluate(() => /contraseña actual/i.test(document.getElementById('ePerfilCuenta').textContent) && !document.querySelector('.cu-solo-correo').hidden), 'cambiar el correo pide la contraseña');
await sub('fPerfilCuenta', { email: 'carlos@correo.es', clave: 'Mala1234' }); await e(400);
ok(await p.evaluate(() => /no es correcta/.test(document.getElementById('ePerfilCuenta').textContent)), 'con contraseña mala no cambia');
await sub('fPerfilCuenta', { email: 'carlos@correo.es', clave: 'Gimnasio2026' }); await e(600);
ok(await p.evaluate(() => { const S = window.TO.E(); return S.clientes[0].email === 'carlos@correo.es' && S.pedidos[0].cliente.email === 'carlos@correo.es' && /carlos@correo\.es/.test(document.querySelector('.cu-sub').textContent); }), 'el correo cambia y sus pedidos siguen en su cuenta');
await sub('fPerfilClave', { actual: 'Gimnasio2026', nueva: 'NuevaClave99', repite: 'NuevaClave99' }); await e(500);
await click('[data-cu-sale]'); await e(300); await click('#cuentaBtn'); await e(300);
await sub('fCuenta', { email: 'lucia@correo.es', clave: 'NuevaClave99' }); await e(700);
ok(await p.evaluate(() => /Carlos/.test(document.querySelector('#cuentaBtn').textContent)), 'entrar con el correo antiguo y la contraseña nueva lleva a la misma cuenta');
await click('#cuentaBtn'); await e(300); await click('[data-cu-tab="pedidos"]'); await e(250);
ok(await p.evaluate(() => document.querySelectorAll('.cu-peds2>li').length === 1), 've su pedido en «Mis pedidos»');
await click('[data-cierra-modal]'); await e(200);
// ningún listado repite productos
const dup = await p.evaluate(async () => { const r = []; for (const b of document.querySelectorAll('.cats button')) { b.click(); await new Promise((z) => setTimeout(z, 250)); const ids = [...document.querySelectorAll('#grid .prod[data-p]')].map((x) => x.dataset.p); if (new Set(ids).size !== ids.length) r.push(b.textContent.trim()); } return r; });
ok(!dup.length, `ningún listado repite un producto ${dup.join(', ')}`);
ok(!errs.length, 'sin errores ' + errs.join(' | ')); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
