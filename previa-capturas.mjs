// Fotografía y graba las webs de ejemplo para el escaparate de Plantillas (previa/).
//   node previa-capturas.mjs <base de las webs por oficio> <base de esta web> [--video | --movil | --pantallas | --compartir] [oficio…]
// Las bases son servidores locales: <base>/oficios-web/gimnasio/, <base>/dental-web/, <base>/autoescuela-web/ y <esta web>/tiendas/moda/.
// De cada una salen previa/<oficio>.webp (1440×756), previa/<oficio>-m.webp (780×3800, el móvil) y, con --video, previa/<oficio>.mp4
// (diez segundos bajando por la web y volviendo arriba, sin sonido). Con --pantallas, previa/<oficio>-m1, -m2 y -m3.webp (780×1386): lo que
// cabe en un móvil al abrirla y al llegar a otras dos secciones; son las que se pasan con el dedo en Plantillas y en las páginas por sector.
// La base de las webs puede ser https://impactwere.com. Con --compartir, en su lugar,
// marca/compartir-<página>.jpg (1200×630): el edificio de cada página, que es lo que sale al mandarla por WhatsApp. Necesita Chrome, ffmpeg y python con Pillow.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { requiere, espera } from './pruebas/barrido.mjs';

const [BASE, AQUI, ...resto] = process.argv.slice(2);
const video = resto.includes('--video'), soloMovil = resto.includes('--movil'), solo = resto.filter((x) => !x.startsWith('--'));
const OFICIOS = ['gimnasio', 'restaurante', 'peluqueria', 'estetica', 'fisioterapia', 'veterinaria', 'clinica', 'academia', 'optica', 'taller', 'escuela-infantil', 'inmobiliaria', 'asesoria'];
const WEBS = [...OFICIOS.map((o) => [o, `${BASE}/oficios-web/${o}/`]), ['dental', `${BASE}/dental-web/`], ['autoescuela', `${BASE}/autoescuela-web/`],
  ...['suplementos', 'moda', 'perfumeria', 'alimentacion'].map((t) => [`tienda-${t}`, `${AQUI}/tiendas/${t}/`])].filter(([n]) => !solo.length || solo.includes(n));
const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((x) => fs.existsSync(x));
const nav = await requiere('puppeteer-core').launch({ timeout: 120000, executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--hide-scrollbars', '--use-angle=d3d11', '--ignore-gpu-blocklist'], protocolTimeout: 180000 });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capturas-'));
const webp = (de, a, ancho) => execFileSync('python', ['-c', `import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGB');w=int(sys.argv[3]);im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if im.width!=w else im;im.save(sys.argv[2],quality=80,method=6)`, de, a, String(ancho)]);
const abre = async (url, w, h, movil) => {
  const p = await nav.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil });
  if (movil) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);   // así las escenas ancladas se ven seguidas, sin huecos
  await p.goto(url, { waitUntil: 'load', timeout: 60000 }); await p.evaluate(() => document.fonts.ready); await espera(url.includes("asesoria") ? 7000 : 1200);   // en Matriz, los tiques tienen que caer
  // se quita lo que taparía la web: el aviso de cookies de las tiendas y el juego de graduar la vista de la óptica
  await p.evaluate(() => { for (const b of document.querySelectorAll('button, a')) if (/^(rechazar opcionales|ya lo veo bien)$/i.test(b.textContent.trim())) b.click(); document.activeElement?.blur(); }); await espera(900); return p;
};
if (resto.includes('--compartir')) {
  const solo = resto.filter((r) => !r.startsWith('--'));   // nombres de página sin .html; ninguno, todas
  const LOGO = `data:image/png;base64,${fs.readFileSync('marca/icono-192.png').toString('base64')}`;
  for (const n of fs.readdirSync('.').filter((f) => f.endsWith('.html') && !/^(404|contacto|legal)\./.test(f) && /class="b-hero|id="calle"/.test(fs.readFileSync(f, 'utf8')) && (!solo.length || solo.includes(f.replace('.html', ''))))) {
    const p = await nav.newPage(); await p.setBypassCSP(true); await p.setViewport({ width: 1200, height: 630 });
    const inicio = n === 'index.html'; await p.goto(`${AQUI}/${n}${inicio ? '?sinintro' : ''}`, { waitUntil: 'load', timeout: 90000 }); await p.evaluate(() => document.fonts.ready.then(() => 0)); await espera(1800);
    if (inicio) { await p.evaluate(() => scrollTo({ top: innerHeight * 2, behavior: 'instant' })); await espera(7000); }   // la de Inicio, a las 23:40 y con la conversación
    await p.addStyleTag({ content: '.cab,.muelle,.b-baja,.b-hero .acciones,.b-hero .b-acc,.pl-elige,.pl-flecha{display:none!important}body>:not(main),main>:not(.b-hero,.c-calle,.firma),.c-reloj{display:none!important}main::before{display:none!important}' });
    await p.evaluate((logo, lado) => { const d = document.createElement('div'); d.className = 'firma'; d.innerHTML = `<img src="${logo}" alt="" style="width:54px;height:54px;border-radius:13px"><b style="font:800 30px/1 'Bricolage Grotesque',sans-serif;letter-spacing:-.02em;color:#fff">ImpactWere</b>`; d.style.cssText = `position:fixed;${lado};bottom:30px;z-index:99;display:flex;align-items:center;gap:14px;filter:drop-shadow(0 2px 8px #0009)`; document.querySelector('main').append(d); }, LOGO, inicio ? 'right:40px' : 'left:32px');   // en las interiores, a la izquierda: a la derecha está el edificio
    await espera(400); await p.screenshot({ path: `marca/compartir-${inicio ? 'calle' : n.replace('.html', '')}.jpg`, type: 'jpeg', quality: 84 }); console.log(n); await p.close();
  }
  await Promise.race([nav.close(), espera(4000)]); process.exit(0);
}
for (const [n, url] of WEBS) {
  const f = path.join(tmp, `${n}.png`);
  if (resto.includes('--pantallas')) {
    const p = await abre(url, 390, 693, true);   // 9:16, como los vídeos de pie: más o menos lo que deja ver un móvil con sus barras
    await p.evaluate(() => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); for (const e of document.querySelectorAll('body *')) if (getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().top > innerHeight * .6) e.style.visibility = 'hidden'; });
    await p.screenshot({ path: f }); webp(f, `previa/${n}-m1.webp`, 780);
    // se recorre entera una vez, para que lo que se carga al verse esté puesto, y se para al principio de una sección
    await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } });
    const sitios = await p.evaluate(() => {
      const h = innerHeight, fin = document.documentElement.scrollHeight - h, tops = [...document.querySelectorAll('main section, main > div, main > article, body > section')].filter((e) => e.offsetHeight > 260).map((e) => Math.round(e.getBoundingClientRect().top + scrollY)).sort((a, b) => a - b);
      const uno = tops.find((y) => y >= h * .75 && y <= fin) ?? h, dos = tops.find((y) => y >= uno + h * .75 && y <= fin) ?? Math.min(fin, uno + h); return [uno, dos];
    });
    for (const [i, y] of sitios.entries()) {
      await p.evaluate((alto) => { scrollTo(0, alto); for (const e of document.querySelectorAll('body *')) if (/fixed|sticky/.test(getComputedStyle(e).position) && e.offsetHeight < 200) e.style.visibility = 'hidden'; }, y); await espera(900);
      await p.screenshot({ path: f }); webp(f, `previa/${n}-m${i + 2}.webp`, 780);
    }
    console.log(n, sitios.join(' '), [1, 2, 3].map((i) => `${fs.statSync(`previa/${n}-m${i}.webp`).size >> 10} KB`).join(' · ')); await p.close(); continue;
  }
  if (!video) {
    let p;
    if (!soloMovil) { p = await abre(url, 1440, 756, false); await p.screenshot({ path: f }); webp(f, `previa/${n}.webp`, 1440); await p.close(); }
    // el móvil se fotografía pantalla a pantalla, como lo ve quien baja, y se cose: 1900 px de alto
    p = await abre(url, 390, 844, true); const trozos = [];
    for (const y of [0, 844, 1688]) {
      await p.evaluate((alto) => scrollTo({ top: alto, behavior: 'instant' }), y); await espera(y ? 1300 : 300);
      // lo fijo sale una vez, arriba; las barras de abajo, nunca: en la imagen larga quedarían en medio
      await p.evaluate((baja) => { for (const e of document.querySelectorAll('body *')) { const c = getComputedStyle(e); if (c.position === 'fixed' && (baja || e.getBoundingClientRect().top > innerHeight * .6)) e.style.visibility = 'hidden'; else if (baja && c.position === 'sticky' && e.matches('header, nav, [class*=cab], [class*=barra]')) e.style.visibility = 'hidden'; } }, y);
      trozos.push(path.join(tmp, `${n}-${y}.png`)); await p.screenshot({ path: trozos.at(-1) });
    }
    execFileSync('python', ['-c', "import sys;from PIL import Image;o=Image.new('RGB',(780,3800))\nfor i,f in enumerate(sys.argv[2:]): o.paste(Image.open(f).convert('RGB'),(0,i*1688))\no.save(sys.argv[1],quality=80,method=6)", `previa/${n}-m.webp`, ...trozos]); await p.close();
    console.log(n, fs.statSync(`previa/${n}.webp`).size >> 10, 'KB ·', fs.statSync(`previa/${n}-m.webp`).size >> 10, 'KB');
    continue;
  }
  const p = await abre(url, 1280, 672, false), FPS = 24, N = 10 * FPS, suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; }, d = path.join(tmp, n); fs.mkdirSync(d);
  await p.evaluate(() => document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'));   // por CSSOM: la CSP de las plantillas no deja añadir estilos
  const fondo = await p.evaluate(() => Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * 5));
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const t = i / FPS, e = suave((t - .9) / 6.8) - suave((t - 8.4) / 1.2);   // baja despacio, para y vuelve arriba: así el bucle no salta
    await p.evaluate((y) => scrollTo(0, y), fondo * e);
    fs.writeFileSync(path.join(d, `${String(i).padStart(4, '0')}.jpg`), await p.screenshot({ type: 'jpeg', quality: 88, optimizeForSpeed: true }));
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(d, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '31', '-vf', 'scale=1120:-2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `previa/${n}.mp4`]);
  console.log(n, fs.statSync(`previa/${n}.mp4`).size >> 10, 'KB', Math.round((Date.now() - t0) / 1000), 's'); await p.close();
}
fs.rmSync(tmp, { recursive: true, force: true });
await Promise.race([nav.close(), espera(4000)]); process.exit(0);
