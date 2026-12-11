// Capturas de las webs de ejemplo para la previa de plantillas.html (sección #web).
//   CHROME="C:/…/msedge.exe" node previa-capturas.mjs [nombre …]
// Por cada web publicada saca dos capturas largas (escritorio 1280 px y móvil 390 px) en previa/<nombre>-e.webp y
// previa/<nombre>-m.webp, y escribe js/previa-webs.js con sus medidas y dónde están el botón de pedir cita y los
// servicios (en % de la captura), que es lo que usa js/previa.js para mover el cursor y desplazar la página.
// Solo lee las webs: no escribe nada en sus chats ni envía formularios.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const requiere = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = requiere('puppeteer-core');

const OF = 'https://impactwere.com/oficios-web/';
const WEBS = {
  peluqueria: OF + 'peluqueria/', estetica: OF + 'estetica/', fisioterapia: OF + 'fisioterapia/', veterinaria: OF + 'veterinaria/',
  clinica: OF + 'clinica/', academia: OF + 'academia/', optica: OF + 'optica/', taller: OF + 'taller/', 'escuela-infantil': OF + 'escuela-infantil/',
  restaurante: OF + 'restaurante/', gimnasio: OF + 'gimnasio/',
  dental: 'https://impactwere.com/dental-web/', autoescuela: 'https://impactwere.com/autoescuela-web/',
};
const VISTAS = { e: { width: 1280, height: 800, dsf: 1, alto: 2700, calidad: 62 }, m: { width: 390, height: 780, dsf: 2, alto: 1900, calidad: 50 } };
const PESO_MAX = 250e3;

const cuales = process.argv.slice(2).filter((a) => WEBS[a]);
const lista = cuales.length ? cuales : Object.keys(WEBS);
const salida = path.join(AQUI, 'js', 'previa-webs.js');
let datos = {};
if (fs.existsSync(salida)) { try { datos = JSON.parse(fs.readFileSync(salida, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch { datos = {}; } }
fs.mkdirSync(path.join(AQUI, 'previa'), { recursive: true });

const nav = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--hide-scrollbars'] });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
for (const nombre of lista) {
  datos[nombre] = {};
  for (const [v, V] of Object.entries(VISTAS)) {
    const p = await nav.newPage();
    await p.setViewport({ width: V.width, height: V.height, deviceScaleFactor: V.dsf, isMobile: v === 'm', hasTouch: v === 'm' });
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.goto(WEBS[nombre], { waitUntil: 'networkidle0', timeout: 60000 });
    // se recorre la página para que carguen las fotos perezosas y aparezca lo que entra al verlo
    const total = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(total, V.alto + V.height); y += V.height * 0.8) { await p.evaluate((yy) => scrollTo({ top: yy, behavior: 'instant' }), y); await espera(260); }
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await espera(500);
    await p.addStyleTag({ content: '#chatFlotante,.chat-flotante,.wa-flotante,[data-flotante]{display:none!important}*{animation:none!important;transition:none!important;scroll-behavior:auto!important}' });
    await espera(200);
    const alto = Math.min(total, V.alto);
    const m = await p.evaluate((alto) => {
      const visible = (e) => e && e.offsetParent && e.getBoundingClientRect().width > 40;
      const cta = [...document.querySelectorAll('.hero [data-chat], .hero .btn-p, .hero-acc a, .hero a.btn, .hero button')].find(visible);
      const srv = document.querySelector('#servicios, #tratamientos, #tarifas, main section:nth-of-type(2)');
      const W = document.documentElement.clientWidth;
      const r = cta ? cta.getBoundingClientRect() : null;
      const pc = (n, d) => Math.round(n / d * 10000) / 100;
      return {
        cta: r ? [pc(r.left, W), pc(r.top + scrollY, alto), pc(r.width, W), pc(r.height, alto)] : null,
        srv: srv ? pc(srv.getBoundingClientRect().top + scrollY, alto) : 30,
      };
    }, alto);
    const archivo = path.join(AQUI, 'previa', `${nombre}-${v}.webp`);
    let calidad = V.calidad;
    for (;;) {
      await p.screenshot({ path: archivo, type: 'webp', quality: calidad, clip: { x: 0, y: 0, width: V.width, height: alto }, captureBeyondViewport: true });
      if (fs.statSync(archivo).size <= PESO_MAX || calidad <= 30) break;
      calidad -= 8;
    }
    datos[nombre][v] = { w: V.width * V.dsf, h: alto * V.dsf, ...m };
    console.log(nombre, v, `${V.width * V.dsf}×${alto * V.dsf}`, `${Math.round(fs.statSync(archivo).size / 1024)} KB`, `q${calidad}`, JSON.stringify(m));
    await p.close();
  }
}
await nav.close();
fs.writeFileSync(salida, `/* Generado por previa-capturas.mjs: medidas de las capturas de previa/ (no editar a mano). */\nwindow.PV_WEBS = ${JSON.stringify(datos, null, 1)};\n`);
console.log('Escrito', salida);
