// Saca la «imagen de reserva» de cada modelo 3D tal como se ve en la web (fondo transparente): es lo que se enseña
// mientras el modelo carga y lo que se queda si el aparato no puede con el 3D (sin WebGL, three.js bloqueado…).
//   CHROME=<chrome.exe> node 3d/reservas.mjs http://127.0.0.1:8793 [carpeta de salida en PNG]
// Deja render/modelo-<nombre>.webp. Después hay que poner (una vez) dentro de cada caja:
//   <img class="obj-reserva" src="render/modelo-<nombre>.webp" alt="" width="…" height="…" decoding="async">
// Repetir cuando cambie un .glb o su encuadre (data-zoom, data-alto, data-angulo).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { navegador, pestana, espera } from '../pruebas/barrido.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8793').replace(/\/$/, '');
const tmp = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'reservas-'));
// página, selector de la caja, nombre de la imagen
const CAJAS = [
  ['servicios', '.hero-p .obj3d', 'servicios'], ['seguridad', '.hero-p .obj3d', 'escudo'], ['mantenimiento', '.hero-p .obj3d', 'engranajes'],
  ['trabajos', '.hero-p .obj3d', 'portatil'], ['contratar', '.obj-contrata', 'contratar'], ['contacto', '.obj-mensaje', 'mensaje'],
  ['nosotros', '.obj-robot', 'robot'], ['contacto', '.charla-robot', 'robot-charla'],
];
const b = await navegador();
const solo = process.env.SOLO?.split(',');
for (const [pag, sel, nombre] of CAJAS) {
  if (solo && !solo.includes(nombre)) continue;
  const p = await pestana(b, { ancho: 1366, alto: 768, movimientoReducido: true });
  await p.setViewport({ width: 1366, height: 768, deviceScaleFactor: 2 });
  await p.goto(`${base}/${pag}.html`, { waitUntil: 'load' });
  await p.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), sel);
  await p.waitForFunction((s) => document.querySelector(s)?.classList.contains('en3d'), { timeout: 30000 }, sel).catch(() => {});
  await espera(1800);
  // solo la caja: todo lo demás se vuelve invisible (y el fondo, transparente)
  await p.addStyleTag({ content: `html,body{background:transparent!important}*{visibility:hidden!important;animation:none!important;transition:none!important}${sel},${sel} canvas{visibility:visible!important}` });
  await espera(500);
  const caja = await p.$(sel); const png = path.join(tmp, `${nombre}.png`);
  if (!caja || !(await p.$eval(sel, (e) => e.classList.contains('en3d')))) { console.log(`✗ ${nombre}: el modelo no ha cargado`); await p.close(); continue; }
  await caja.screenshot({ path: png, omitBackground: true });
  const destino = path.join('render', `modelo-${nombre}.webp`);
  // recorta el aire que sobra y lo deja a 900 px de lado como mucho
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', "scale='min(900,iw)':-2", '-c:v', 'libwebp', '-q:v', '78', '-compression_level', '6', destino]);
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', destino]).toString().trim().split(',');
  console.log(`✓ ${destino} ${w}×${h} ${(fs.statSync(destino).size / 1e3).toFixed(0)} KB`);
  await p.close();
}
await b.close();
