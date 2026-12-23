// Registro: no se puede registrar un correo antiguo de otra cuenta ni el de una cuenta de Google, el doble envío no duplica, correos raros fuera.
//   CHROME=<ruta> node tiendas/prueba-registro.mjs
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const p = await b.newPage(); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() })); }); await p.reload({ waitUntil: 'networkidle0' }); await e(400);
const clic = (s) => p.evaluate((s) => document.querySelector(s)?.click(), s);
const sub = (id, v, dos) => p.evaluate((id, v, dos) => { const f = document.getElementById(id); for (const [k, x] of Object.entries(v)) { const el = f.elements[k]; if (el.type === 'checkbox') el.checked = x; else el.value = x; } f.requestSubmit(); if (dos) f.requestSubmit(); }, id, v, dos);
const sesion = () => p.evaluate(() => JSON.parse(localStorage.getItem('cuenta-aj7')));
const crear = async (v, dos) => { await clic('#cuentaBtn'); await e(250); await clic('[data-cu-modo="crear"]'); await e(250); await sub('fCuenta', { legal: true, ...v }, dos); await e(700); };
const salir = async () => { await clic('[data-cierra-modal]'); await clic('#cuentaBtn'); await e(250); await clic('[data-cu-tab="datos"]'); await e(150); await clic('[data-cu-sale]'); await e(250); };
// 1) correo abandonado tras un cambio
await crear({ nombre: 'Gema Luna', email: 'gema@ejemplo.es', clave: 'ClaveBuena1234' });
await clic('#cuentaBtn'); await e(250); await clic('[data-cu-tab="datos"]'); await e(150);
await p.evaluate(() => { const f = document.getElementById('fPerfilCuenta'); f.email.value = 'gema2@ejemplo.es'; f.email.dispatchEvent(new Event('input', { bubbles: true })); });
ok(await p.evaluate(() => !document.querySelector('.cu-solo-correo').hidden), 'al escribir otro correo aparece «contraseña actual» sin tener que enviar');
await sub('fPerfilCuenta', { email: 'gema2@ejemplo.es', clave: 'ClaveBuena1234' }); await e(600); await salir();
await crear({ nombre: 'Intruso', email: 'gema@ejemplo.es', clave: 'Intruso123' });
ok(!(await sesion()) && /Ya hay una cuenta/.test(await p.evaluate(() => document.getElementById('eCuenta')?.textContent)), 'registrar el correo antiguo de otra cuenta se rechaza (no entra en su cuenta)');
await clic('[data-cierra-modal]'); await e(200);
// 2) doble envío
await crear({ nombre: 'Irene', email: 'irene@ejemplo.es', clave: 'IreneBuena1234' }, true);
ok(await p.evaluate(() => window.TO.E().clientes.filter((x) => x.email === 'irene@ejemplo.es').length === 1), 'doble envío del registro: una sola cuenta');
await salir();
// 3) cuenta de Google
await clic('#cuentaBtn'); await e(250); await clic('[data-cu-google]'); await e(250); await sub('fGoogle', { nombre: 'Lucía Martín', email: 'lucia.martin@gmail.com' }); await e(600); await salir();
await crear({ nombre: 'Otra Persona', email: 'lucia.martin@gmail.com', clave: 'OtraBuena98765' });
ok(await p.evaluate(() => { const c = window.TO.E().clientes.find((x) => x.email === 'lucia.martin@gmail.com'); return c.via === 'google' && !c.clave && c.nombre === 'Lucía Martín'; }) && /Google/.test(await p.evaluate(() => document.getElementById('eCuenta')?.textContent)), 'registrarse con el correo de una cuenta de Google se rechaza y la cuenta queda intacta');
await clic('[data-cierra-modal]'); await e(150);
// 4) correo con < >
await crear({ nombre: 'Raro', email: 'a<b>@x.com', clave: 'RaroBueno12345' });
ok(!(await sesion()), 'correo con < > no se acepta');
ok(!errs.length, 'sin errores ' + errs.join(' | ')); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
