// Cuentas: favoritos y avisos de reposición por correo (piden entrar si no hay sesión), perfil y pestaña «Usuarios» del portal, sin repintar la tienda.
//   CHROME=<ruta> node tiendas/prueba-usuarios.mjs <carpeta para capturas>
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms)); const O = process.argv[2];
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 860 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(600);
const marca = () => p.evaluate(() => { const t = document.querySelector('.prod[data-p]'); t.__marca = 1; return true; }); const sigue = () => p.evaluate(() => document.querySelector('.prod[data-p]').__marca === 1);
await p.evaluate(() => scrollTo(0, 900)); await e(300); await marca();
const id = await p.evaluate(() => document.querySelector('.prod [data-fav]').dataset.fav);
await p.evaluate(() => document.querySelector('.prod [data-fav]').click()); await e(400);
ok(await p.evaluate(() => !!document.getElementById('fCuenta') && /favoritos/.test(document.querySelector('.cu-aviso')?.textContent || '')), 'sin sesión, la estrella abre el inicio de sesión');
await p.evaluate(() => document.querySelector('[data-cu-google]').click()); await e(300); ok(await p.evaluate(() => [...document.querySelectorAll('#fGoogle input:not([type=checkbox])')].every((x) => !x.value)), 'el formulario de Google de la muestra sale vacío, sin datos de nadie'); await p.evaluate(() => { const f = document.getElementById('fGoogle'); f.nombre.value = 'Lucía Martín'; f.email.value = 'lucia.martin@correo.example'; f.requestSubmit(); }); await e(600);
ok(await p.evaluate((id) => document.querySelector(`.prod [data-fav="${id}"]`)?.getAttribute('aria-pressed') === 'true', id), 'al entrar se guarda el favorito que pidió');
ok(await sigue(), 'entrar no vuelve a pintar los productos');
// aviso en un agotado
const ag = await p.evaluate(() => { const S = window.TO.E(); const x = window.TO.C.productos.find((q) => !q.servicio && S.productos[q.id].stock <= 0); return x?.id; });
await p.evaluate((ag) => window.TO.abreFicha ? 0 : 0, ag);
await p.evaluate((ag) => { const x = document.createElement('button'); x.dataset.ver = ag; x.hidden = true; document.body.append(x); x.click(); x.remove(); }, ag); await e(500);
const r = await p.evaluate(() => { const b = document.querySelector('.ficha [data-avisa]'); if (!b) return 'sin botón'; b.click(); return 'ok'; }); await e(400);
if (r === 'ok') ok(await p.evaluate((ag) => document.querySelector('.ficha [data-avisa]')?.getAttribute('aria-pressed') === 'true', ag), 'con sesión, «Avísame» queda activado por correo'); else console.log('(agotado no visible en portada:', r, ')');
ok(await p.evaluate((ag) => window.TO.E().espera.some((x) => x.correo === 'lucia.martin@correo.example' && x.producto === ag), ag), 'el aviso entra en la lista de espera con el correo');
ok(await sigue(), 'pedir aviso no repinta la página');
await p.screenshot({ path: O + '/u0.jpg', type: 'jpeg', quality: 80 });
await p.evaluate(() => document.querySelector('[data-cierra-modal]').click()); await e(300);
// perfil
await p.evaluate(() => document.getElementById('cuentaBtn').click()); await e(400);
await p.screenshot({ path: O + '/u1.jpg', type: 'jpeg', quality: 80 });
await p.evaluate(() => document.querySelector('[data-cu-tab="favoritos"]').click()); await e(300); ok(await p.evaluate(() => document.querySelectorAll('.cu-lista .cu-prod').length === 1), 'favoritos en el perfil');
await p.screenshot({ path: O + '/u2.jpg', type: 'jpeg', quality: 80 });
await p.evaluate(() => document.querySelector('[data-cu-tab="avisos"]').click()); await e(300); ok(await p.evaluate(() => document.querySelectorAll('.cu-lista .cu-prod').length >= 1), 'avisos en el perfil');
await p.evaluate(() => document.querySelector('[data-cu-tab="datos"]').click()); await e(300);
await p.evaluate(() => document.querySelector('[data-cu-marketing]').click()); await e(400);
ok(await sigue(), 'marcar ofertas por correo no repinta la página');
ok(await p.evaluate(() => scrollY > 500), 'la página no salta arriba');
await p.screenshot({ path: O + '/u3.jpg', type: 'jpeg', quality: 80 });
// ha llegado → aviso por correo
await p.evaluate((ag) => window.TO.ponerStock(ag, 10), ag); await e(300);
ok(await p.evaluate(() => (window.TO.E().clientes[0].llegados || []).length === 1 && window.TO.E().mov.some((m) => /Aviso de reposición por correo/.test(m.txt))), 'al reponer, se le avisa por correo y queda en su perfil');
// portal
const q = await b.newPage(); await q.setViewport({ width: 1366, height: 860 }); q.on('pageerror', (x) => errs.push('portal ' + x.message));
await q.goto('http://localhost:8766/propuestas/aj7-gestion/#p=usuarios', { waitUntil: 'networkidle0' }); await e(800);
ok(await q.evaluate(() => /lucia.martin@correo.example/.test(document.getElementById('cont').innerText) && /Usuarios/.test(document.getElementById('pest').innerText)), 'el portal tiene «Usuarios» con quien se registra');
await q.screenshot({ path: O + '/u4.jpg', type: 'jpeg', quality: 80 });
ok(!errs.length, 'sin errores ' + errs.join(' | ')); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
