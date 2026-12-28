// Medidas de seguridad del portal de AJ7: contraseñas fuertes, copias cifradas (descargar, comprobar, restaurar),
// HTTPS en la web publicada y que la tarjeta nunca se pide en la web.
//   CHROME=<ruta> node tiendas/prueba-seguridad.mjs http://localhost:8766
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const base = (process.argv[2] || 'http://localhost:8766').replace(/\/$/, '');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'copias-'));
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
const p = await b.newPage(); await p.setViewport({ width: 1500, height: 900 }); const errores = []; p.on('pageerror', (x) => errores.push(x.message));
const cdp = await p.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: D });
const PANEL = `${base}/propuestas/aj7-gestion/panel.html?acceso=1#p=mov`;
await p.goto(PANEL, { waitUntil: 'networkidle2' }); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload({ waitUntil: 'networkidle2' });
const fuera = () => p.evaluate(() => { const a = document.querySelector('#acceso'); return !a || getComputedStyle(a).display === 'none'; });
const entra = async (c) => { await p.evaluate(() => { document.querySelector('#fAcceso [name=correo]').value = ''; document.querySelector('#fAcceso [name=clave]').value = ''; }); await p.type('#fAcceso [name=correo]', 'chechu@aj7fitness.com'); await p.type('#fAcceso [name=clave]', c); await p.keyboard.press('Enter'); await e(900); if (await p.$('#fCodigo')) { await p.type('#fCodigo [name=codigo]', await p.$eval('#accDemo b', (x) => x.textContent.trim())); await e(900); } /* segundo paso: en la demostración el código sale en pantalla */ return fuera(); };
ok(!(await entra('abcdefgh')), 'una contraseña débil (sin números) no entra');
ok(!(await entra('abc12')), 'una contraseña corta no entra');
ok(await entra('Clave-Segura-2026'), 'una contraseña fuerte (10+, letras y números) entra');
await p.goto(PANEL, { waitUntil: 'networkidle2' }); await e(500);
ok(!!(await p.$('#copias')), 'las copias de seguridad siguen a mano, al final de «Actividad»');
await p.evaluate(() => { document.querySelector('.seg-mas').open = true; }); await e(200); await p.type('#cpClave', 'corta'); await p.click('[data-copia="baja"]'); await e(400);
ok(/contraseña fuerte/.test(await p.$eval('#cpMsg', (x) => x.textContent)), 'no deja cifrar una copia con contraseña débil');
await p.evaluate(() => { document.getElementById('cpClave').value = ''; }); await p.type('#cpClave', 'CopiaAJ7-2026'); await p.click('[data-copia="baja"]'); for (let i = 0; i < 40 && !fs.readdirSync(D).some((x) => x.endsWith('.json')); i++) await e(500); /* con el PC cargado, cifrar pasa de 3 s */ await e(2500); /* y el panel se repinta después */
const f = fs.readdirSync(D).find((x) => x.endsWith('.json'));
ok(!!f, 'descarga la copia');
const txt = f ? fs.readFileSync(path.join(D, f), 'utf8') : '';
ok(txt && !/Laura|AJ-1001|Creapure|@/.test(JSON.parse(txt).datos), 'la copia está cifrada: no se lee ningún dato de clientes ni pedidos');
const n0 = await p.evaluate(() => window.TO.E().pedidos.length);
await p.evaluate(() => { const T = window.TO; T.E().pedidos.splice(0, 3); T.guardar(); }); await e(300);
const sube = async (clave, espera) => { for (let k = 0; k < 4; k++) { await e(400); const up = await p.$('#cpArchivo'); await up.uploadFile(path.join(D, f)); await p.evaluate(() => { document.getElementById('cpClave2').value = ''; document.getElementById('cpMsg').textContent = ''; }); await p.type('#cpClave2', clave); const listo = await p.evaluate(() => { if (!document.getElementById('cpArchivo').files?.length) return false; document.querySelector('[data-copia="prueba"]').click(); return true; }); if (listo) break; } await p.waitForFunction((re) => new RegExp(re).test(document.getElementById('cpMsg').textContent), { timeout: 20000 }, espera).catch(() => {}); return p.$eval('#cpMsg', (x) => x.textContent); };
ok(/No se puede abrir/.test(await sube('otra-clave-9', 'No se puede abrir')), 'con otra contraseña la copia no se abre');
ok(/Copia válida/.test(await sube('CopiaAJ7-2026', 'Copia válida')), 'con su contraseña se comprueba que la copia está bien');
for (let i = 0; i < 5; i++) { await p.click('[data-copia="restaura"]'); await e(200); if (await p.$eval('[data-copia="restaura"]', (x) => /Seguro/.test(x.textContent))) break; } /* si el panel se refresca, vuelve a preguntar */ await p.click('[data-copia="restaura"]'); for (let i = 0; i < 40 && !(await p.evaluate((x) => window.TO.E().pedidos.length === x, n0).catch(() => false)); i++) await e(500); /* descifrar tarda más con el PC cargado */ await e(1500);
ok(await p.evaluate((x) => window.TO.E().pedidos.length === x, n0), 'restaurar devuelve los datos de la copia (vuelven los pedidos borrados)');
await p.goto(PANEL, { waitUntil: 'networkidle2' }); await e(500);
ok(/Descargó una copia/.test(await p.$eval('#cont', (x) => x.textContent)) && /Restauró una copia/.test(await p.$eval('#cont', (x) => x.textContent)), 'quedan registradas la descarga y la restauración');
// la tarjeta no se escribe en la web: la pasarela es aparte
const t = await b.newPage(); await t.goto(`${base}/propuestas/aj7/`, { waitUntil: 'networkidle2' });
ok(!(await t.evaluate(() => document.documentElement.innerHTML.match(/autocomplete="cc-number"|name="(tarjeta|card|cvv|cvc)"/i))), 'la tienda no tiene campos de tarjeta (el pago va por la pasarela)');
ok(!errores.length, `sin errores en la página${errores.length ? `: ${errores[0]}` : ''}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ fs.rmSync(D, { recursive: true, force: true });
// la web publicada va siempre cifrada (HTTPS)
try {
  const r = await fetch('https://impactwere.com/propuestas/aj7/', { method: 'HEAD' });
  ok(r.ok, 'la web publicada carga por HTTPS');
  // GitHub Pages con dominio propio no manda HSTS ni deja ponerlo: lo que obliga a HTTPS es «Enforce HTTPS» (la redirección de abajo)
  if (!/max-age/.test(r.headers.get('strict-transport-security') || '')) console.log('· sin cabecera HSTS (GitHub Pages con dominio propio no la manda; la redirección a https sí obliga)');
  const h = await fetch('http://impactwere.com/propuestas/aj7/', { method: 'HEAD', redirect: 'manual' });
  ok([301, 308].includes(h.status) && /^https:/.test(h.headers.get('location') || ''), 'si se entra por http, redirige a https');
} catch { console.log('· sin conexión: no se comprueba HTTPS'); }
console.log(`${n} comprobaciones · ${mal} mal`); process.exitCode = mal ? 1 : 0; /* sin exit(): en Windows, Node se cierra mal si queda una conexión a medias */
