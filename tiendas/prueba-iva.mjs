// IVA desglosado en el resumen del pago: solo en tiendas con sus tipos configurados (C.iva); las demás dicen «IVA incluido».
//   CHROME=<ruta> node tiendas/prueba-iva.mjs [http://localhost:8766]
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const U = process.argv[2] || 'http://localhost:8766'; let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const e = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = [];
async function nota(ruta) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 }); p.on('pageerror', (x) => errs.push(x.message));
  await p.goto(`${U}${ruta}`, { waitUntil: 'networkidle0' }); await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle0' }); await e(600);
  const id = await p.evaluate(() => { const C = window.TIENDA; const x = C.productos.find((q) => !q.variantes && !q.servicio && q.precio > 0 && window.TO.stock(q.id) > 0); const t = document.createElement('button'); t.dataset.add = x.id; t.hidden = true; document.body.append(t); t.click(); t.remove(); return x; });
  await e(500); await p.evaluate(() => document.querySelector('[data-comprar]')?.click()); await e(800);
  const r = { prod: id, nota: await p.$eval('.resumen .nota', (x) => x.textContent).catch(() => ''), total: await p.evaluate(() => [...document.querySelectorAll('.resumen .tot')].pop()?.textContent || '') }; await p.close(); return r;
}
const moda = await nota('/tiendas/moda/');
const m = moda.nota.match(/21 %: ([\d.,]+) €/); const totalN = Number((moda.total.match(/([\d.,]+) €/) || [])[1]?.replace('.', '').replace(',', '.'));
const esperado = Math.round((totalN - totalN / 1.21) * 100) / 100;
ok(!!m && Math.abs(Number(m[1].replace(',', '.')) - esperado) < 0.02, `tienda con tipos de IVA: desglosa el 21 % (${m?.[1]} € de ${totalN} €; esperado ${esperado.toFixed(2)})`);
const aj7 = await nota('/propuestas/aj7/');
ok(/^IVA incluido\.$/.test(aj7.nota.trim()), `AJ7 (sin tipos confirmados por su gestoría): solo «IVA incluido» (${aj7.nota.trim()})`);
ok(!errs.length, `sin errores ${errs.join(' | ').slice(0, 200)}`); console.log(`${n} comprobaciones · ${mal} mal`); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
