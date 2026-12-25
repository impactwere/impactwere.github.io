// Dibujos del camión para los correos del pedido (los correos no admiten SVG ni animación): saca de viaje.js cada estado, ya quieto, en PNG.
//   CHROME=<ruta> node tiendas/dibujos-correo.mjs http://localhost:8766/propuestas/aj7 propuestas/aj7/arte/correo      y después: python -X utf8 tiendas/crear.py
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const [U, D] = process.argv.slice(2); fs.mkdirSync(D, { recursive: true }); const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true }); const p = await b.newPage();
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.setViewport({ width: 600, height: 400, deviceScaleFactor: 2 }); await p.goto(`${U}/`, { waitUntil: 'load' });
for (const [n, envio, estado] of [['recibido', 'mrw', 'hecho'], ['pagado', 'mrw', 'pagado'], ['preparado', 'mrw', 'preparado'], ['enviado', 'mrw', 'enviado'], ['entregado', 'mrw', 'entregado'], ['tienda-recibido', 'tienda', 'hecho'], ['tienda-pagado', 'tienda', 'pagado'], ['tienda-preparado', 'tienda', 'preparado'], ['tienda-listo', 'tienda', 'listo'], ['tienda-entregado', 'tienda', 'entregado']]) {
  await p.evaluate(async (envio, estado) => { document.body.innerHTML = `<div id="dib" style="width:600px;height:240px;overflow:hidden;display:flex;align-items:flex-end;background:#04121f">${window.TO.viaje.escena({ id: '', envio, estado }, estado)}</div>`; const v = document.querySelector('.viaje'); v.style.cssText += 'border-radius:0;width:100%'; await document.fonts.ready; }, envio, estado);
  const el = await p.$('#dib'); await el.screenshot({ path: path.join(D, `${n}.png`) }); console.log(n, Math.round(fs.statSync(path.join(D, `${n}.png`)).size / 1024), 'KB');
}
await b.close(); process.exit(0);
