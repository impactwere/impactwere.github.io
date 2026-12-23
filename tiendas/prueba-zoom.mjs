// Ficha: zoom tipo Amazon con ratón (lupa y ampliación al lado), sin ventana aparte; etiqueta de sabor solo con sabores.
//   CHROME=<ruta> node tiendas/prueba-zoom.mjs <carpeta para capturas>
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms)); const O = process.argv[2];
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 860 }); const errs = []; p.on('pageerror', (x) => errs.push(x.message));
await p.goto('http://localhost:8766/propuestas/aj7/', { waitUntil: 'networkidle0' }); await p.evaluate(() => localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() }))); await p.reload({ waitUntil: 'networkidle0' }); await e(400);
const abre = (id) => p.evaluate((id) => { const x = document.createElement('button'); x.dataset.ver = id; x.hidden = true; document.body.append(x); x.click(); x.remove(); }, id);
const cam = await p.evaluate(() => window.TO.C.productos.find((q) => /camiseta/i.test(q.nombre) && q.variantes)?.id);
await abre(cam); await e(800);
console.log('camiseta: etiqueta abajo', await p.evaluate(() => !!document.querySelector('.ficha .f-sabor')), '· texto:', await p.evaluate(() => document.querySelector('.f-ref')?.textContent));
await p.screenshot({ path: O + '/z1.jpg', type: 'jpeg', quality: 80 });
await abre('pack-def'); await e(900);
const r = await p.evaluate(() => { const i = document.querySelector('.ficha-img img').getBoundingClientRect(); return [i.left + i.width * 0.35, i.top + i.height * 0.45]; });
await p.mouse.move(r[0] - 40, r[1] - 40); await p.mouse.move(r[0], r[1], { steps: 5 }); await e(300);
console.log('zoom:', await p.evaluate(() => ({ panel: !!document.querySelector('.zoom-panel'), lente: !!document.querySelector('.zoom-lente') })));
await p.screenshot({ path: O + '/z2.jpg', type: 'jpeg', quality: 80 });
await p.mouse.move(5, 5); await e(200); console.log('fuera:', await p.evaluate(() => !document.querySelector('.zoom-panel')), 'lupa abierta:', await p.evaluate(() => !!document.getElementById('lupa')), errs);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(0);
