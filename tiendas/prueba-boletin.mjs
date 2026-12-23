// Boletín de ofertas y bajas en el portal (Usuarios): asunto con «Publicidad», solo correos de quien aceptó y «Dar de baja».
//   CHROME=<ruta> node tiendas/prueba-boletin.mjs [http://localhost:8766]
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const U = process.argv[2] || 'http://localhost:8766'; let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms));
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 900 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto(`${U}/propuestas/aj7/`, { waitUntil: 'networkidle0' }); await p.evaluate(() => localStorage.clear());
await p.goto(`${U}/propuestas/aj7-gestion/#p=usuarios`, { waitUntil: 'networkidle0' }); await e(1200);
await p.evaluate(() => { const E = window.TO.E(); E.clientes = [...(E.clientes || []), { email: 'si.ofertas@example.com', nombre: 'Sí Ofertas', via: 'correo', alta: Date.now(), marketing: true }, { email: 'no.ofertas@example.com', nombre: 'No Ofertas', via: 'correo', alta: Date.now(), marketing: false }]; window.TO.cambio(); });
await p.reload({ waitUntil: 'networkidle0' }); await e(1200);
ok(/^Publicidad/.test(await p.$eval('[name="bolAsunto"]', (x) => x.value)), 'el asunto del boletín empieza por «Publicidad»');
const cuerpo = await p.$eval('[name="bolCuerpo"]', (x) => x.value); ok(/BAJA/.test(cuerpo) && /aceptaste/.test(cuerpo), 'el texto explica por qué le llega y cómo darse de baja');
const correos = await p.evaluate(() => (window.TO.E().clientes || []).filter((c) => c.marketing).map((c) => c.email));
ok(correos.includes('si.ofertas@example.com') && !correos.includes('no.ofertas@example.com'), 'en la lista solo está quien aceptó');
ok(await p.$('[data-a="baja-ofertas"][data-email="si.ofertas@example.com"]') !== null && await p.$('[data-a="baja-ofertas"][data-email="no.ofertas@example.com"]') === null, '«Dar de baja» solo aparece en quien recibe ofertas');
await p.$eval('[data-a="baja-ofertas"][data-email="si.ofertas@example.com"]', (x) => x.click()); await e(600);
ok(await p.evaluate(() => (window.TO.E().clientes || []).find((c) => c.email === 'si.ofertas@example.com')?.marketing === false), 'tras «Dar de baja», ya no recibe ofertas');
ok(!errs.length, `sin errores ${errs.join(' | ').slice(0, 200)}`); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
